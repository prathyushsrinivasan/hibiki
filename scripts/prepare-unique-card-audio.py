"""Prepare the 77 reviewed replacements in card-example-selections.json.

Human recordings only. Keeps complete utterances, source transcripts, licenses,
speaker evidence, and SHA-256 hashes. Run convert-card-audio.mjs afterwards.
Uses the same preparation dependencies/cache as prepare-frequency-pack.py.
"""
import concurrent.futures
import csv
import hashlib
import importlib.util
import io
import json
import pathlib
import re
import subprocess
import sys
import tarfile
import unicodedata
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('frequency', ROOT/'scripts/prepare-frequency-pack.py')
prep = importlib.util.module_from_spec(spec)
spec.loader.exec_module(prep)
sys.stdout.reconfigure(encoding='utf-8')

JSUT = 'https://sites.google.com/site/shinnosuketakamichi/publication/jsut'
AISHELL = 'https://www.openslr.org/93/'
SOURCE_URLS = {
    'aishell-content': 'https://huggingface.co/datasets/AISHELL/AISHELL-3/resolve/main/train/content.txt',
    'aishell-full-content': 'https://huggingface.co/datasets/shenyunhang/AISHELL-3/resolve/main/train/content.txt',
    'aishell-speakers': 'https://huggingface.co/datasets/AISHELL/AISHELL-3/resolve/main/spk-info.txt',
    'jsut-transcripts': 'https://raw.githubusercontent.com/sarulab-speech/jsut-label/master/text_kana/basic5000.yaml',
    'jsut-metadata': 'https://huggingface.co/datasets/sin2piusc/jsut_ver1.1/resolve/main/metadata.csv',
    'user-languages': 'https://downloads.tatoeba.org/exports/user_languages.tar.bz2',
    'jsut-terms': JSUT,
    'aishell-terms': AISHELL,
    'jsut-license': 'https://huggingface.co/datasets/FluidInference/JSUT-basic5000/resolve/main/LICENCE.txt',
    'apache-license': 'https://www.apache.org/licenses/LICENSE-2.0.txt',
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def normalized(text):
    return ''.join(c for c in unicodedata.normalize('NFKC', text)
                   if not unicodedata.category(c).startswith(('P', 'Z')) and not c.isspace())


def main():
    selections = json.loads((ROOT/'scripts/card-example-selections.json').read_text('utf-8'))
    assert len(selections) == 77 and len({s['wordId'] for s in selections}) == 77
    words = json.loads(subprocess.check_output([
        'node', '--experimental-strip-types', '--input-type=module', '-e',
        "import {words} from './src/curriculum.ts'; process.stdout.write(JSON.stringify(words))",
    ], cwd=ROOT, encoding='utf-8'))
    words = {word['id']: word for word in words}
    sources = {name: prep.download(url, prep.CACHE/name, 15*1024*1024)
               for name, url in SOURCE_URLS.items()}
    with tarfile.open(fileobj=io.BytesIO(sources['user-languages']), mode='r:bz2') as archive:
        languages = archive.extractfile('user_languages.csv').read().decode('utf-8').splitlines()
    native = {(p[0], p[2]) for line in languages if len(p := line.split('\t')) >= 3 and p[1] == '5'}
    with tarfile.open(fileobj=io.BytesIO(prep.source('audio-index')), mode='r:bz2') as archive:
        lines = archive.extractfile('sentences_with_audio.csv').read().decode('utf-8').splitlines()
    audio = {p[0]: p for line in lines if len(p := line.split('\t')) == 5
             and p[3] in ['CC BY-NC 4.0', 'CC BY 4.0', 'CC BY-SA 4.0', 'CC0 1.0']
             and ('jpn', p[2]) in native}
    with zipfile.ZipFile(io.BytesIO(prep.source('pairs-ja'))) as archive:
        rows = archive.read('jpn.txt').decode('utf-8').splitlines()
    pairs = {}
    for row in rows:
        meaning, text, credit = row.split('\t')
        ids = re.findall(r'#(\d+) \(([^)]*)\)', credit)
        pairs.setdefault(ids[1][0], {'text': text, 'meaning': meaning, 'textOwner': ids[1][1],
                                    'translationId': ids[0][0], 'translationOwner': ids[0][1], 'credit': credit})
    jsut = dict(re.findall(r'^(BASIC5000_\d+):\n  text_level0: (.+)$', sources['jsut-transcripts'].decode('utf-8'), re.M))
    mirror_transcripts = {pathlib.PurePosixPath(row['file_name']).stem: row['sentence']
                          for row in csv.DictReader(io.StringIO(sources['jsut-metadata'].decode('utf-8')))}
    aishell = {}
    for line in sources['aishell-content'].decode('utf-8').splitlines():
        name, transcript = line.split('\t'); parts = transcript.split()
        aishell[name[:-4]] = {'text': ''.join(parts[::2]), 'pinyin': parts[1::2], 'units': parts[::2], 'sourceTranscript': transcript}
    speakers = {p[0]: {'ageGroup': p[1], 'gender': p[2], 'accent': p[3]}
                for line in sources['aishell-speakers'].decode('utf-8').splitlines()
                if len(p := line.split()) == 4 and p[0].startswith('SSB')}
    full_transcripts = dict(line.split('\t') for line in sources['aishell-full-content'].decode('utf-8').splitlines())
    previous_evidence_path = ROOT/'source-audio/unique-card-attribution.json'
    previous_entries = {e['wordId']: e for e in json.loads(previous_evidence_path.read_text('utf-8'))['entries']} if previous_evidence_path.exists() else {}
    old_clips = json.loads((ROOT/'src/samples.json').read_text('utf-8')) + json.loads((ROOT/'src/frequency-pack.json').read_text('utf-8'))['clips']
    used = {(c['language'], normalized(c['text'])) for c in old_clips}
    original_hashes = {digest(f.read_bytes()) for f in (ROOT/'source-audio').iterdir() if f.suffix in ['.mp3', '.wav', '.ogg', '.oga'] and not f.name.startswith(('ja-card-', 'zh-card-'))}
    pack = {'assignments': [], 'clips': []}
    evidence = {'retrieved': '2026-11-25', 'selection': '77 manually selected complete human utterances, each new to the existing library. English meanings for JSUT/AISHELL-3 are Hibiki translations. No audio is synthesized or cut into isolated words.',
                'sources': [{'name': name, 'url': SOURCE_URLS[name], 'sha256': digest(data)} for name, data in sources.items()],
                'entries': []}
    tokenizer = prep.Tokenizer(); romanizer = prep.kakasi()
    from pypinyin.contrib.tone_convert import to_tone
    for selected in selections:
        word = words[selected['wordId']]; lang = word['language']; sid = selected['id']; corpus = selected['corpus']
        clip_id = f"{lang}-card-{corpus}-{sid.lower().replace('_', '-')}"
        clip = {'id': clip_id, 'language': lang, 'url': f'/audio/{clip_id}.wav', 'category': 'Unique word card examples',
                'difficulty': 'Intermediate', 'tags': ['sentence', 'human-audio', 'word-cards'],
                'annotation': 'Listen to the complete sentence. Optional comparison estimates pitch and pace only.'}
        entry = {'wordId': word['id'], 'word': word['text'], 'previousCandidateClipId': word.get('exampleClipId', word['clipId']),
                 'corpus': corpus, 'utteranceId': sid, 'clipId': clip_id}
        if word['id'] in previous_entries:
            entry['previousCandidateClipId'] = previous_entries[word['id']]['previousCandidateClipId']
        if corpus == 'tatoeba':
            row = pairs[sid]; a = audio[sid]; text = row['text']; meaning = row['meaning']
            url = 'https://tatoeba.org/en/audio/download/' + a[1]
            extension = 'mp3'
            clip.update({'author': a[2], 'source': 'https://tatoeba.org/en/sentences/show/' + sid,
                         'license': a[3], 'licenseUrl': 'https://creativecommons.org/licenses/' + {'CC BY-NC 4.0': 'by-nc/4.0/', 'CC BY 4.0': 'by/4.0/', 'CC BY-SA 4.0': 'by-sa/4.0/'}[a[3]],
                         'textAuthor': row['textOwner'], 'textLicense': 'CC BY 2.0 FR', 'textLicenseUrl': 'https://creativecommons.org/licenses/by/2.0/fr/',
                         'sources': [{'text': 'English translation · CC BY 2.0 FR', 'url': 'https://tatoeba.org/en/sentences/show/' + row['translationId'], 'author': row['translationOwner']}],
                         'note': 'Complete human sentence by a self-identified native Japanese speaker. Noncommercial audio; mono PCM conversion. Reading aid generated from text.'})
            entry.update({'sentence': row, 'audioIndexRow': a, 'speakerEvidence': {'author': a[2], 'language': 'jpn', 'selfReportedLevel': 5, 'source': SOURCE_URLS['user-languages']}})
        elif corpus == 'jsut':
            text = jsut[sid]; meaning = selected['meaning']; extension = 'wav'
            # The mirror preserves the original BASIC5000 utterance identifiers.
            assert mirror_transcripts[sid] == text, 'JSUT mirror transcript differs: ' + sid
            url = 'https://huggingface.co/datasets/sin2piusc/jsut_ver1.1/resolve/main/data/train/' + sid + '.wav'
            clip.update({'author': 'JSUT native Japanese female speaker · Saruwatari Lab, University of Tokyo', 'source': JSUT,
                         'license': 'JSUT audio terms · personal / noncommercial research use', 'licenseUrl': JSUT,
                         'textAuthor': 'JSUT corpus contributors; underlying Tanaka Corpus / Wikipedia / original texts',
                         'textLicense': 'JSUT basic5000 text terms (CC BY 2.0 / CC BY-SA 3.0 / CC BY-SA 4.0)',
                         'textLicenseUrl': 'https://huggingface.co/datasets/FluidInference/JSUT-basic5000/blob/main/LICENCE.txt',
                         'sources': [{'text': 'JSUT transcript and utterance ID', 'url': 'https://github.com/sarulab-speech/jsut-label/blob/master/text_kana/basic5000.yaml', 'author': 'Saruwatari Lab'}],
                         'note': 'Complete native Japanese human recording from JSUT basic5000. Personal-use audio terms apply; audio is not CC licensed. English meaning translated by Hibiki. Mono PCM conversion; reading aid generated from text.'})
            entry['speakerEvidence'] = {'language': 'jpn', 'native': True, 'source': JSUT}
        elif corpus == 'aishell3':
            row = aishell[sid]; text = row['text']; meaning = selected['meaning']; extension = 'wav'; speaker = sid[:7]
            assert ''.join(full_transcripts[sid + '.wav'].split()[::2]) == text
            url = f'https://huggingface.co/datasets/shenyunhang/AISHELL-3/resolve/main/train/wav/{speaker}/{sid}.wav'
            clip.update({'author': f'AISHELL-3 native Mandarin speaker {speaker} · Beijing Shell Shell Technology Co., Ltd.',
                         'source': AISHELL, 'license': 'Apache-2.0', 'licenseUrl': 'https://www.apache.org/licenses/LICENSE-2.0',
                         'textAuthor': 'Beijing Shell Shell Technology Co., Ltd.', 'textLicense': 'Apache-2.0', 'textLicenseUrl': 'https://www.apache.org/licenses/LICENSE-2.0',
                         'sources': [{'text': 'AISHELL-3 transcript and speaker metadata', 'url': SOURCE_URLS['aishell-content'], 'author': 'Beijing Shell Shell Technology Co., Ltd.'}],
                         'note': 'Complete native Mandarin human recording from AISHELL-3, not synthesized speech. English meaning translated by Hibiki. Source character-level pinyin retained; mono PCM conversion.'})
            entry.update({'sourceTranscript': row['sourceTranscript'], 'sourcePinyin': row['pinyin'], 'sourceUnits': row['units'],
                          'speakerEvidence': {'id': speaker, 'language': 'cmn', 'native': True, 'source': AISHELL, **speakers[speaker]}})
        else:
            raise ValueError(corpus)
        key = lang, normalized(text)
        if key in used: raise ValueError('Repeated sentence: ' + word['id'])
        used.add(key)
        if lang == 'ja':
            tokens = list(tokenizer.tokenize(text))
            token = next(t for t in tokens if t.base_form == word['text'] or t.surface == word['text'])
            surface = token.surface
            if surface != word['text']:
                for following in tokens[tokens.index(token) + 1:]:
                    if following.part_of_speech.startswith('助動詞') or following.surface in ['て', 'で'] or following.part_of_speech.startswith('動詞,非自立'):
                        surface += following.surface
                    else:
                        break
            reading = ' '.join(x['hepburn'] for x in romanizer.convert(text))
        else:
            assert word['text'] in text
            surface = word['text']; reading = ' '.join(to_tone(s) for s in row['pinyin'])
            offset = text.index(surface)
            unit_offset = 0
            matched = []
            for unit, pinyin in zip(row['units'], row['pinyin']):
                if unit_offset < offset + len(surface) and unit_offset + len(unit) > offset:
                    matched.append(pinyin)
                unit_offset += len(unit)
            entry['matchedPinyin'] = matched
        entry.update({'text': text, 'matchedSurface': surface, 'meaning': selected.get('meaning', meaning),
                      'translationAdapter': 'Hibiki' if corpus != 'tatoeba' or selected.get('meaning') else None,
                      'downloadUrl': url, 'original': f'{clip_id}.{extension}'})
        clip.update({'text': text, 'reading': reading, 'meaning': selected.get('meaning', meaning)})
        note = selected.get('note') or (f'The sentence uses {surface}, a form of {word["text"]}.' if surface != word['text'] else '')
        pack['assignments'].append({'wordId': word['id'], 'clipId': clip_id, 'note': note})
        pack['clips'].append(clip); evidence['entries'].append(entry)

    def fetch(entry):
        data = prep.download(entry['downloadUrl'], ROOT/'source-audio'/entry['original'], 3*1024*1024)
        if len(data) < 1000 or b'<html' in data[:100].lower(): raise ValueError('Invalid audio: ' + entry['wordId'])
        hash_value = digest(data)
        if hash_value in original_hashes: raise ValueError('Repeated recording: ' + entry['wordId'])
        entry['audioSha256'] = hash_value
        print('Downloaded', entry['wordId'], entry['utteranceId'], len(data), flush=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(fetch, evidence['entries']))
    hashes = [e['audioSha256'] for e in evidence['entries']]
    assert len(set(hashes)) == len(hashes)
    for name in ['audio-index', 'pairs-ja']:
        evidence['sources'].append({'name': name, 'url': prep.SOURCES[name][0], 'sha256': digest(prep.source(name))})
    licenses = ROOT/'source-audio/licenses'; licenses.mkdir(exist_ok=True)
    for name in ['apache-license', 'jsut-license']:
        (licenses/(name + '.txt')).write_bytes(sources[name])
    public_licenses = ROOT/'public/licenses'; public_licenses.mkdir(exist_ok=True)
    (public_licenses/'aishell-3-LICENSE.txt').write_bytes(sources['apache-license'])
    (public_licenses/'jsut-text-LICENCE.txt').write_bytes(sources['jsut-license'])
    for path, data in [('src/card-examples.json', pack), ('source-audio/unique-card-attribution.json', evidence)]:
        (ROOT/path).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', 'utf-8')
    print('Prepared', len(pack['clips']), 'new complete human recordings.', flush=True)


if __name__ == '__main__':
    main()
