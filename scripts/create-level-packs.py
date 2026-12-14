"""Prepare six editorial levels per language outside all shipped app assets.

Uses the existing cached dictionary, sentence-pair and audio-index sources.
Install scripts/catalogue-requirements.txt first. No app imports these files.
Run research-level-pack-audio.py afterwards, then rerun this script to merge
verified Commons word-audio metadata. Nothing is release-ready without review.
"""
import collections
import argparse
import copy
import csv
import gzip
import hashlib
import io
import json
import pathlib
import re
import runpy
import sys
import tarfile
import urllib.parse
import zipfile
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[1]
for folder in ("artifacts/catalogue-deps", "artifacts/python-deps", "artifacts/level-pack-deps"):
    sys.path.insert(0, str(ROOT / folder))
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from pypinyin import lazy_pinyin, Style
from pypinyin.contrib.tone_convert import to_tone

helpers = runpy.run_path(str(ROOT / "scripts/create-content-catalogue.py"))
audio_checks = runpy.run_path(str(ROOT / "scripts/verify-pack-audio.py"))
OUT = ROOT / "content/level-packs"
SOURCE_VERSION = json.loads((OUT / "release.json").read_text(encoding="utf-8")).get("sourceVersion", "0.3.0")
CACHE = ROOT / "artifacts/content-cache"
SELECTIONS = json.loads((OUT / "selections.json").read_text(encoding="utf-8"))
AUTHORED = json.loads((OUT / "authored-examples.json").read_text(encoding="utf-8"))
ALIASES = {"いい": "良い", "たぶん": "多分", "せっかく": "折角", "一緒に": "一緒", "徐々に": "徐々", "必然的に": "必然的", "把握する": "把握", "検証する": "検証"}
READINGS = {"人": "ひと", "家": "いえ", "本": "ほん", "認める": "みとめる", "行く": "いく", "来る": "くる", "今日": "きょう", "明日": "あした", "いい": "いい", "たぶん": "たぶん", "せっかく": "せっかく", "何": "なに"}
READINGS.update({"入る": "はいる", "避ける": "さける", "覆う": "おおう", "歪む": "ゆがむ"})
GLOSSES = {
    "ja": {"いい": "good", "人": "person", "家": "home; house", "本": "book", "聞く": "to listen; to hear", "時間": "time", "仕事": "work; job", "大切": "important; precious", "自由": "free; unrestricted", "曖昧": "vague; ambiguous", "必ずしも": "not necessarily (with a negative)", "一概に": "uniformly; without distinction (often with a negative)", "一緒に": "together", "徐々に": "gradually", "必然的に": "inevitably", "把握する": "to grasp; to understand", "検証する": "to verify; to examine", "いかに": "how; to what extent"},
    "zh": {"老": "old (of people)", "好": "good", "还": "still; yet", "一定": "definitely; certainly", "特别": "especially", "自由": "free; unrestricted", "比较": "to compare", "立足": "to establish oneself; to base oneself on", "专门": "specially; specifically", "勉强": "barely; with difficulty", "究竟": "actually; after all (in a question)", "工作": "work; job", "生活": "life; daily living", "约定": "appointment; agreement", "必要": "necessary"},
}
ZH_READINGS = {"还": "hai2", "好": "hao3", "大": "da4", "看": "kan4", "读": "du2", "说": "shuo1", "便宜": "pian2 yi5", "重要": "zhong4 yao4", "勉强": "mian3 qiang3"}
GLOSSES["ja"].update({"たぶん": "probably; perhaps", "せっかく": "after taking the trouble; with a rare opportunity", "認める": "to acknowledge; to recognize", "高い": "expensive; high", "見直す": "to reconsider; to review", "緻密": "meticulous; detailed", "ひいては": "by extension; in turn"})
GLOSSES["zh"].update({"水": "water", "家": "home; family", "书": "book", "吃": "to eat", "来": "to come", "去": "to go", "看": "to look; to watch", "大": "big; large", "小": "small", "新": "new", "很": "very", "读": "to read", "说": "to speak; to say", "听": "to listen; to hear", "热": "hot", "调查": "to investigate; to survey", "帮助": "to help", "依据": "basis; evidence", "挑战": "challenge", "妥协": "compromise", "必然": "inevitably; certainly", "偶然": "by chance; accidentally", "一起": "together", "一概": "in all cases; without exception", "新颖": "novel; original", "不可或缺": "indispensable; essential"})
GLOSSES["ja"].update({"いかに": "how; no matter how (いかに…ても/でも)", "一緒": "together (usually 一緒に)", "徐々": "gradually (usually 徐々に)", "もっぱら": "entirely; exclusively; mainly", "克明": "meticulous; scrupulous", "固有": "inherent; unique to"})
GLOSSES["zh"].update({"约会": "appointment; date", "优先": "with priority; before others", "警惕": "vigilant; on guard", "自由": "free; freedom", "必然": "inevitable; inevitably", "纯粹": "pure; purely", "举足轻重": "pivotal; critically important", "却": "yet; nevertheless"})
expansion_glosses = OUT / "expansion-glosses.json"
if expansion_glosses.exists():
    for language, glosses in json.loads(expansion_glosses.read_text(encoding="utf-8")).items():
        GLOSSES[language].update(glosses)


def word_id(lang, text):
    # Based on lexical identity, not pack membership: safe to move between levels.
    return lang + "-lex-" + hashlib.sha256(text.encode()).hexdigest()[:12]


def dictionaries():
    desired = {ALIASES.get(w, w) for groups in SELECTIONS["ja"].values() for words in groups.values() for w in words.split()}
    japanese = collections.defaultdict(list)
    for _, entry in ET.iterparse(io.BytesIO(gzip.decompress((CACHE / "jmdict").read_bytes())), events=["end"]):
        if entry.tag != "entry":
            continue
        writings = [f.text for f in entry.findall("k_ele/keb")]
        forms = writings + [f.text for f in entry.findall("r_ele/reb")]
        for text in desired.intersection(forms):
            for reading in entry.findall("r_ele"):
                restrictions = [x.text for x in reading.findall("re_restr")]
                kana = reading.findtext("reb")
                if text not in writings and text != kana:
                    continue
                if restrictions and text not in restrictions and text != kana:
                    continue
                senses = [s for s in entry.findall("sense") if (not s.findall("stagk") or text in [x.text for x in s.findall("stagk")]) and (not s.findall("stagr") or kana in [x.text for x in s.findall("stagr")])]
                glosses = [g.text for s in senses[:1] for g in s.findall("gloss") if g.text and g.get("{http://www.w3.org/XML/1998/namespace}lang", "eng") == "eng"]
                if glosses:
                    japanese[text].append({"kana": kana, "meaning": "; ".join(glosses[:3]), "dictionary_id": entry.findtext("ent_seq")})
        entry.clear()
    return {
        "ja": japanese,
        "zh": helpers["chinese_dictionary"]((CACHE / "cedict").read_bytes()),
    }


def sentence_candidates(lang):
    code = "jpn" if lang == "ja" else "cmn"
    with zipfile.ZipFile(CACHE / ("pairs-" + lang)) as archive:
        lines = archive.read(code + ".txt").decode("utf-8").splitlines()
    sentences = {}
    for line in lines:
        meaning, text, credit = line.split("\t")
        ids = re.findall(r"#(\d+) \(([^)]*)\)", credit)
        if len(ids) != 2 or re.search(r"\b(kill|murder|suicide|rape|sex|drunk|smok\w*)\b", meaning, re.I):
            continue
        if not 3 <= len(text) <= 85:
            continue
        sid = int(ids[1][0])
        sentences.setdefault(sid, {
            "text": helpers["SIMPLIFIED"].convert(text) if lang == "zh" else text,
            "originalText": text, "meaning": meaning, "sourceSentenceId": sid,
            "source": "https://tatoeba.org/en/sentences/show/" + str(sid),
            "author": ids[1][1], "translationId": int(ids[0][0]),
            "translationAuthor": ids[0][1], "attribution": credit,
            "textLicense": "CC BY 2.0 FR",
            "textLicenseUrl": "https://creativecommons.org/licenses/by/2.0/fr/",
            "audio": [],
        })
    with tarfile.open(CACHE / "audio-index", "r:bz2") as archive:
        for raw in archive.extractfile("sentences_with_audio.csv"):
            parts = raw.decode("utf-8").rstrip("\n\r").split("\t")
            if len(parts) != 5 or not parts[0].isdigit():
                continue
            sid = int(parts[0])
            if sid not in sentences or not parts[3]:
                continue
            # Retain only recognizable explicit reuse terms. Noncommercial
            # material is identified separately from a public product release.
            if not parts[3].startswith(("CC BY", "CC0")):
                continue
            sentences[sid]["audio"].append({
                "provider": "Tatoeba", "audioId": int(parts[1]),
                "downloadUrl": "https://tatoeba.org/audio/download/" + parts[1],
                "author": parts[2], "source": parts[4] or sentences[sid]["source"],
                "license": parts[3], "status": "audio-index metadata verified; listening review required",
                "nativeSpeakerEvidence": "existing Hibiki speaker evidence" if parts[2] in ("Mizu", "GlossaMatik", "zhoucantd", "huizi99") else "verify speaker language before release",
            })
    return list(sentences.values())


def choose_example(word, sentences, used):
    text = word["text"]
    # Surface matching first, then Japanese lemma matching for inflected verbs.
    forms = [text]
    if word["language"] == "ja" and word["partOfSpeech"] == "verb":
        stem = ALIASES.get(text, text)
        forms.append(stem[:-1] if stem.endswith(("る", "う", "く", "む", "ぶ", "ぐ", "す", "つ", "ぬ")) else stem)
    matches = [s for s in sentences if s["sourceSentenceId"] not in used and any(f in s["text"] for f in forms)]
    matches.sort(key=lambda s: (not bool(s["audio"]), len(s["text"]), s["sourceSentenceId"]))
    for sentence in matches:
        matched = text
        if word["language"] == "ja" and word["partOfSpeech"] == "verb":
            tokens = list(helpers["TOKENIZER"].tokenize(sentence["text"]))
            matched = next((t.surface for t in tokens if t.base_form == text), "")
            if text.endswith("する") and text[:-2] in sentence["text"]:
                matched = text[:-2]
            if not matched:
                continue
        used.add(sentence["sourceSentenceId"])
        audio = sentence["audio"]
        audio.sort(key=lambda a: ("NC" in a["license"], a["nativeSpeakerEvidence"].startswith("verify"), a["audioId"]))
        return {
            **{k: v for k, v in sentence.items() if k != "audio"},
            "reading": helpers["sentence_reading"](sentence["text"], word["language"]),
            "readingStatus": "generated reading aid; verify against recording",
            "matchedForm": matched, "audio": audio[0] if audio else None,
            "reviewStatus": "verify sense, naturalness, pronunciation, and level",
        }
    return None


def prepare_word(lang, text, group, dictionary):
    base = ALIASES.get(text, text) if lang == "ja" else text
    options = dictionary[lang].get(base, [])
    if not options:
        raise ValueError("No dictionary entry: " + lang + " " + text)
    if lang == "zh":
        options.sort(key=lambda e: e["traditional"] != text)
    preferred = READINGS.get(text) if lang == "ja" else ZH_READINGS.get(text, " ".join(lazy_pinyin(text, style=Style.TONE3, neutral_tone_with_five=True)))
    entry = next((e for e in options if e.get("kana", e.get("reading_numeric")) == preferred), options[0])
    reading = READINGS.get(text, entry.get("kana")) if lang == "ja" else (" ".join(to_tone(s) for s in ZH_READINGS[text].split()) if text in ZH_READINGS else entry["reading"])
    if lang == "ja" and text in ("一緒に", "徐々に", "必然的に"):
        reading += "に"
    if lang == "ja" and text.endswith("する"):
        reading += "する"
    part = "temporal noun (adverbial use)" if text in ("今", "今日", "明日", "现在", "今天", "明天") else group
    numeric = ZH_READINGS.get(text, entry.get("reading_numeric", "")) if lang == "zh" else None
    return {"id": word_id(lang, text), "language": lang, "text": text,
            "reading": ("hiite wa" if text == "ひいては" else helpers["romaji"](reading)) if lang == "ja" else reading,
            "kana": reading if lang == "ja" else None, "pinyinNumeric": numeric,
            "tones": [int(s[-1]) % 5 for s in numeric.split() if s[-1:].isdigit()] if numeric else None,
            "meaning": GLOSSES[lang].get(text, entry["meaning"]),
            "partOfSpeech": part, "dictionaryId": entry["dictionary_id"],
            "dictionarySource": "https://www.edrdg.org/edrdg/licence.html" if lang == "ja" else "https://cc-cedict.org/editor/editor.php?handler=Download",
            "dictionaryLicense": "CC BY-SA 4.0", "dictionaryAttribution": "JMdict / James William Breen and EDRDG" if lang == "ja" else "CC-CEDICT contributors / MDBG",
            "reviewStatus": "editorial level and selected sense need native review"}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--refresh-audio", action="store_true", help="Preserve exported vocabulary and source snapshots; refresh audio ledgers and exports without corpus caches")
    args = parser.parse_args()
    previous = json.loads((OUT / "manifest.json").read_text(encoding="utf-8")) if (OUT / "manifest.json").exists() else None
    if args.refresh_audio and not previous:
        parser.error("--refresh-audio requires existing exported packs and their manifest")
    existing = {w["id"]: w for p in previous["packs"] for w in json.loads((OUT / p["path"]).read_text(encoding="utf-8"))["entries"]} if previous else {}
    editorial_path = OUT / "editorial-overrides.json"
    editorial = json.loads(editorial_path.read_text(encoding="utf-8")) if editorial_path.exists() else {}
    dictionary = None if args.refresh_audio else dictionaries()
    sourced_words = json.loads((OUT / "isolated-recording-sources.json").read_text(encoding="utf-8")) if (OUT / "isolated-recording-sources.json").exists() else {}
    sourced_sentences = json.loads((OUT / "sentence-recording-sources.json").read_text(encoding="utf-8")) if (OUT / "sentence-recording-sources.json").exists() else {}
    word_validation = json.loads((OUT / "word-audio-validation.json").read_text(encoding="utf-8")) if (OUT / "word-audio-validation.json").exists() else {}
    sentence_validation = json.loads((OUT / "sentence-audio-validation.json").read_text(encoding="utf-8")) if (OUT / "sentence-audio-validation.json").exists() else {}
    research_file = OUT / "word-audio-research.json"
    research = {(r["language"], r["word"]): r["candidates"] for r in json.loads(research_file.read_text(encoding="utf-8"))} if research_file.exists() else {}
    workbook = Workbook()
    workbook.remove(workbook.active)
    snapshots = previous["sourceSnapshots"] if args.refresh_audio else {name: hashlib.sha256((CACHE / name).read_bytes()).hexdigest() for name in ("jmdict", "cedict", "pairs-ja", "pairs-zh", "audio-index")}
    manifest = {"schemaVersion": 1, "version": SOURCE_VERSION, "preparedOn": "2026-12-14", "status": "all recordings sourced; optional preview integration; native editorial review pending", "packs": [], "sourceSnapshots": snapshots}
    all_entries = []
    # French is hand-authored directly in the six source JSON files.
    # Reuse the same inventory and spreadsheet exports without running
    # Japanese/Mandarin dictionary or reading generation on French.
    french = {level: {} for level in SELECTIONS["ja"]}
    for lang, levels in {**SELECTIONS, "fr": french}.items():
        sentences = [] if args.refresh_audio or lang == "fr" else sentence_candidates(lang)
        used = set()
        for level, groups in levels.items():
            entries = []
            if lang == "fr":
                entries = json.loads((OUT / f"fr-{level}.json").read_text(encoding="utf-8"))["entries"]
            for group, text_list in groups.items():
                for text in text_list.split():
                    word = copy.deepcopy(existing[word_id(lang, text)]) if args.refresh_audio else prepare_word(lang, text, group, dictionary)
                    word.update(editorial.get(lang, {}).get(text, {}))
                    candidates = research.get((lang, text), [])
                    word["wordAudio"] = sourced_words.get(word["id"]) or (candidates[0] if candidates else None)
                    old = existing.get(word["id"], {})
                    if audio_checks["reusable"]((word["id"], lang, "word", word["wordAudio"]), word_validation.get(word["id"]), old.get("wordAudio"), out=OUT):
                        word["wordAudio"] = {**word["wordAudio"], **word_validation[word["id"]], "placeholder": False, "preparationStatus": "prepared and file-verified"}
                    elif word["wordAudio"]:
                        word["wordAudio"] = {**word["wordAudio"], "placeholder": True, "localPath": None, "preparationStatus": "placeholder: source located, local audio unfinished", "preparationNote": word_validation.get(word["id"], {}).get("error", "Run verify-pack-audio.py --words to prepare the current source and verify its local file.")}
                    word["alternativeWordAudio"] = candidates[1:]
                    word["wordAudioDiscovery"] = "https://commons.wikimedia.org/w/index.php?" + urllib.parse.urlencode({"search": text + (" Japanese pronunciation" if lang == "ja" else " Mandarin pronunciation"), "title": "Special:MediaSearch", "type": "audio"})
                    word["example"] = sourced_sentences.get(word["id"]) or (word["example"] if args.refresh_audio else choose_example(word, sentences, used))
                    if word["example"] and word["example"].get("audio") and audio_checks["reusable"]((word["id"], lang, "sentence", word["example"]["audio"]), sentence_validation.get(word["id"]), old.get("example", {}).get("audio"), out=OUT):
                        word["example"] = {**word["example"], "audio": {**word["example"]["audio"], **sentence_validation[word["id"]], "placeholder": False, "preparationStatus": "prepared and file-verified"}}
                    elif word["example"] and word["example"].get("audio"):
                        word["example"] = {**word["example"], "audio": {**word["example"]["audio"], "placeholder": True, "localPath": None, "preparationStatus": "placeholder: source located, local audio unfinished", "preparationNote": sentence_validation.get(word["id"], {}).get("error", "Run verify-pack-audio.py to prepare the current source and verify its local file.")}}
                    if not word["example"]:
                        draft_text, draft_meaning = AUTHORED[lang][text]
                        word["example"] = {"text": draft_text, "meaning": draft_meaning,
                                           "reading": helpers["sentence_reading"](draft_text, lang),
                                           "readingStatus": "generated aid; verify before recording",
                                           "source": "Hibiki original recording script", "author": "Hibiki project",
                                           "textLicense": "unpublished original draft; set project release terms",
                                           "reviewStatus": "original draft; native review required", "audio": None}
                    word["example"]["audioDiscovery"] = "https://tatoeba.org/en/sentences/search?" + urllib.parse.urlencode({"from": "jpn" if lang == "ja" else "cmn", "to": "eng", "query": text, "has_audio": "yes"})
                    word["recordingBrief"] = {"speaker": "native Japanese" if lang == "ja" else "native Standard Mandarin", "wordScript": text, "sentenceScript": word["example"]["text"] if word["example"] else None, "deliverables": "Separate human isolated word and complete sentence recordings", "status": "fulfilled by the located recordings" if word["wordAudio"] and word["example"].get("audio") else "sourcing incomplete"}
                    word["releaseBlockers"] = []
                    if not word["wordAudio"]:
                        word["releaseBlockers"].append("source or commission isolated word recording")
                    if not word["example"]:
                        word["releaseBlockers"].append("author example sentence, reading, translation, and source or commission its audio")
                    elif not word["example"]["audio"]:
                        word["releaseBlockers"].append("source or commission complete example recording")
                    elif "NC" in word["example"]["audio"]["license"]:
                        word["releaseBlockers"].append("noncommercial example audio: replace or obtain permission for commercial use")
                    word["releaseBlockers"].append("native editorial and listening review; verify redistribution terms")
                    if word["wordAudio"].get("placeholder") or word["example"]["audio"].get("placeholder"):
                        word["releaseBlockers"].append("unfinished audio placeholders: prepare and verify files before enabling playback")
                    entries.append(word)
            pack_id = lang + "-" + level
            pack = {"schemaVersion": 1, "id": pack_id, "version": SOURCE_VERSION, "language": lang, "level": level, "title": level.replace("-", " ").title(), "status": "all recordings file-verified; optional preview; native editorial review pending", "levelBasis": "authored teaching progression; not a JLPT/HSK certification", "entries": entries}
            if lang == "fr":
                pack["levelBasis"] = "Hibiki teaching progression"
            pack["placeholderCount"] = sum(bool(a.get("placeholder")) for w in entries for a in (w["wordAudio"], w["example"]["audio"]))
            if pack["placeholderCount"]:
                pack["status"] = "draft outside app bundle; unfinished audio is explicitly marked as placeholders"
            if existing and lang != "fr":
                previous_order = {word_id: index for index, word_id in enumerate(existing)}
                entries.sort(key=lambda word: previous_order.get(word["id"], len(previous_order)))
            filename = pack_id + ".json"
            (OUT / filename).write_text(json.dumps(pack, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\r\n")
            manifest["packs"].append({"id": pack_id, "path": filename, "wordCount": len(entries), "wordAudioSources": sum(bool(w["wordAudio"]) for w in entries), "exampleSentences": sum(bool(w["example"]) for w in entries), "exampleAudioSources": sum(bool(w["example"] and w["example"]["audio"]) for w in entries), "sha256": hashlib.sha256((OUT / filename).read_bytes()).hexdigest()})
            manifest["packs"][-1].update({"preparedWordAudio": sum(bool(w["wordAudio"].get("localPath")) for w in entries), "preparedSentenceAudio": sum(bool(w["example"]["audio"].get("localPath")) for w in entries), "audioBytes": sum(a.get("preparedBytes", 0) for w in entries for a in (w["wordAudio"], w["example"]["audio"])), "noncommercialSentenceRecordings": sum("NC" in w["example"]["audio"]["license"] for w in entries)})
            rows = []
            for w in entries:
                e, a = w["example"] or {}, w["wordAudio"] or {}
                ea = e.get("audio") or {}
                rows.append({"id": w["id"], "word": w["text"], "reading": w["reading"], "kana": w.get("kana", ""), "meaning": w["meaning"], "part_of_speech": w["partOfSpeech"], "word_audio_source": a.get("source", "Hibiki native-speaker recording brief; not yet recorded"), "word_audio_download": a.get("downloadUrl", ""), "word_audio_author": a.get("author", ""), "word_audio_license": a.get("license", ""), "word_audio_status": a.get("status", "needs sourcing or recording"), "word_audio_discovery": w.get("wordAudioDiscovery", ""), "example": e.get("text", ""), "example_reading": e.get("reading", ""), "example_meaning": e.get("meaning", ""), "example_text_source": e.get("source", ""), "example_audio_source": ea.get("source", "Hibiki native-speaker recording brief; not yet recorded"), "example_audio_download": ea.get("downloadUrl", ""), "example_audio_author": ea.get("author", ""), "example_audio_license": ea.get("license", ""), "example_audio_status": ea.get("status", "needs sourcing or recording"), "example_audio_discovery": e.get("audioDiscovery", ""), "dictionary_source": w.get("dictionarySource", "Hibiki"), "release_blockers": "; ".join(w["releaseBlockers"])})
                rows[-1].update({"word_audio_local_file": a.get("localPath", ""), "word_audio_sha256": a.get("preparedSha256", ""), "word_audio_seconds": a.get("duration", ""), "example_audio_local_file": ea.get("localPath", ""), "example_audio_sha256": ea.get("preparedSha256", ""), "example_audio_seconds": ea.get("duration", ""), "example_audio_archive_member": ea.get("archiveMember", ""), "example_audio_start_seconds": ea.get("startSample", 0) / ea.get("sampleRate", 1) if "startSample" in ea else "", "example_audio_end_seconds": ea.get("endSample", 0) / ea.get("sampleRate", 1) if "endSample" in ea else "", "pinyin_numeric": w.get("pinyinNumeric", "")})
                rows[-1].update({"word_audio_preparation": a.get("preparationStatus", ""), "word_audio_placeholder": a.get("placeholder", False), "example_audio_preparation": ea.get("preparationStatus", ""), "example_audio_placeholder": ea.get("placeholder", False)})
            with (OUT / (pack_id + ".csv")).open("w", encoding="utf-8-sig", newline="") as handle:
                writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
                writer.writeheader()
                writer.writerows(rows)
            sheet = workbook.create_sheet(pack_id)
            sheet.append(list(rows[0]))
            for row in rows:
                sheet.append(list(row.values()))
            sheet.freeze_panes = "D2"
            sheet.auto_filter.ref = sheet.dimensions
            for cell in sheet[1]:
                cell.fill = PatternFill("solid", fgColor="193E33")
                cell.font = Font(color="FFFFFF", bold=True)
            for column in sheet.columns:
                sheet.column_dimensions[column[0].column_letter].width = min(55, max(16, max(len(str(c.value or "")) for c in column) // 2))
                for cell in column:
                    cell.alignment = Alignment(vertical="top", wrap_text=True)
                    if isinstance(cell.value, str) and cell.row > 1 and (cell.value.startswith("https://") or cell.value.startswith("audio/")):
                        cell.hyperlink = cell.value
                        cell.font = Font(color="2B6F52", underline="single")
            all_entries.extend(entries)
            print(pack_id, manifest["packs"][-1]["exampleAudioSources"], "/", len(entries), "sentence audio sources", flush=True)
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\r\n")
    pending = [{"id": w["id"], "language": w["language"], "word": w["text"], "role": role, "status": "placeholder", "source": audio["source"], "downloadUrl": audio["downloadUrl"], "note": audio["preparationNote"]} for w in all_entries for role, audio in (("word", w["wordAudio"]), ("sentence", w["example"]["audio"])) if audio.get("placeholder")]
    manifest.update({"placeholderCount": len(pending), "preparedAudioCount": 2 * len(all_entries) - len(pending), "status": "unfinished audio explicitly marked as placeholders" if pending else "all audio file-verified; available as optional preview packs; native editorial/listening review pending"})
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\r\n")
    (OUT / "placeholders.json").write_text(json.dumps({"status": "Explicit unfinished audio placeholders, authorized by user on 2026-11-25" if pending else "No unfinished audio placeholders; native editorial/listening review remains pending", "count": len(pending), "items": pending}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\r\n")
    workbook.save(OUT / "hibiki-level-packs.xlsx")
    print("Prepared", len(all_entries), "words;", sum(bool(w["wordAudio"]) for w in all_entries), "isolated audio sources")


if __name__ == "__main__":
    main()
