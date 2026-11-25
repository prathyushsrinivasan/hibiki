"""Cross-reference actual pronunciation inventories and full human sentences."""
import csv
import io
import json
import pathlib
import re
import runpy
import sys
import urllib.parse
import functools

ROOT = pathlib.Path(__file__).resolve().parents[1]
for folder in ("artifacts/python-deps", "artifacts/level-pack-deps"):
    sys.path.insert(0, str(ROOT / folder))
from opencc import OpenCC
from janome.tokenizer import Tokenizer

CACHE = ROOT / "artifacts/pack-sourcing"
SIMPLIFIED = OpenCC("t2s")
TOKENIZER = Tokenizer()


@functools.lru_cache(maxsize=20000)
def sentence_tokens(text):
    return list(TOKENIZER.tokenize(text))


def pronunciation_index():
    result = {"ja": {}, "zh": {}}
    categories = json.loads((CACHE / "commons-categories.json").read_text(encoding="utf-8"))
    for category, data in categories.items():
        lang = "ja" if "Japanese" in category or "-jpn" in category else "zh"
        for filename in data["files"]:
            match = re.match(r"File:LL-[^-]+\s*\([^)]+\)-(.+)-([^-]+)\.(?:wav|ogg|oga|flac)$", filename)
            if match:
                text = SIMPLIFIED.convert(match[2]) if lang == "zh" else match[2]
                result[lang].setdefault(text, []).append({"provider": "Wikimedia Commons", "filename": filename, "source": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(filename.replace(" ", "_")), "speaker": match[1]})
    tree = json.loads((CACHE / "tofugu-tree.json").read_text(encoding="utf-8"))["tree"]
    for item in tree:
        match = re.fullmatch(r"(.+)【(.+)】\.mp3", item["path"])
        if not match:
            continue
        text, kana = match.groups()
        result["ja"].setdefault(text, []).append({"provider": "Tofugu / WaniKani", "filename": item["path"], "kana": kana, "gitBlobSha": item["sha"], "bytes": item["size"], "downloadUrl": "https://raw.githubusercontent.com/tofugu/japanese-vocabulary-pronunciation-audio/master/lib/mp3/" + urllib.parse.quote(item["path"]), "source": "https://github.com/tofugu/japanese-vocabulary-pronunciation-audio", "author": "Tofugu and WaniKani; native Japanese male (Tokyo) / female (Kansai) speakers", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/", "nativeSpeakerEvidence": "Provider README identifies both speakers as Japanese native speakers"})
    for row in csv.DictReader(io.StringIO((CACHE / "kanji-alive.csv").read_text(encoding="utf-8"))):
        examples = json.loads(row["examples"])
        for index, (display, gloss) in enumerate(examples):
            match = re.fullmatch(r"(.+)（(.+)）", display)
            if not match:
                continue
            text, kana = match.groups()
            filename = row["kname"] + "_06_" + chr(97 + index) + ".mp3"
            result["ja"].setdefault(text, []).append({"provider": "Kanji alive", "filename": filename, "kana": kana, "meaning": gloss, "source": "https://github.com/kanjialive/kanji-data-media", "downloadUrl": "https://media.kanjialive.com/examples_audio/audio-mp3/" + urllib.parse.quote(filename), "archiveUrl": "https://media.kanjialive.com/examples_audio/audio-mp3.zip", "author": "Kanji alive; Harumi Hibino Lory and Arno Bosse; native Japanese speakers", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "nativeSpeakerEvidence": "Provider Examples Audio documentation: male and female native Japanese speakers"})
    return result


def kokoro_sentences():
    folder = CACHE / "kokoro"
    books = json.loads((folder / "index.json").read_text(encoding="utf-8"))
    results = []
    for book in books:
        path = folder / (book["id"] + ".metadata.txt")
        if not path.exists():
            continue
        pending, start, current_file = [], 0, ""
        archive_id = urllib.parse.urlparse(book["archive_url"]).path.strip("/").split("/")[-2]
        for line in path.read_text(encoding="utf-8").splitlines():
            parts = line.split("|")
            if len(parts) != 6:
                continue
            clip_id, filename, begin, end, spaced, phonemes = parts
            text = spaced.replace(" ", "")
            if filename != current_file:
                pending = []
                current_file = filename
            if not pending:
                start = int(begin)
            pending.append(text)
            if not re.search(r"[。！？][」』]*$", text):
                continue
            combined = "".join(pending)
            pending = []
            if len(combined) > 90 or len(combined) < 5 or (int(end) - start) / 22050 > 22:
                continue
            if re.search(r"自殺|殺|死|強姦|淫|乞食|気違|屠|奴隷", combined):
                continue
            results.append({"provider": "Kokoro Speech Dataset / LibriVox", "id": clip_id, "text": combined, "book": book["name"], "source": book["librivox_url"], "textSource": book["aozora_url"].replace("http:", "https:"), "downloadUrl": "https://archive.org/download/" + archive_id + "/" + urllib.parse.quote(filename), "sourceFilename": filename, "startSample": start, "endSample": int(end), "sampleRate": 22050, "duration": (int(end) - start) / 22050, "license": "Public domain dedication (LibriVox recording); public-domain Japanese original text", "licenseUrl": "https://librivox.org/pages/public-domain/", "boundaryEvidence": "Consecutive original alignment regions merged from a sentence boundary through final sentence punctuation; review exact acoustic edges"})
    return results


def main():
    pronunciations = pronunciation_index()
    kokoro = kokoro_sentences()
    native = json.loads((CACHE / "native-sentences.json").read_text(encoding="utf-8"))
    fleurs = json.loads((CACHE / "fleurs-sentences.json").read_text(encoding="utf-8")) if (CACHE / "fleurs-sentences.json").exists() else {"ja": [], "zh": []}
    app_clips = json.loads((CACHE / "app-clips.json").read_text(encoding="utf-8"))["clips"] if (CACHE / "app-clips.json").exists() else []
    app_clips = [clip for clip in app_clips if clip.get("license", "").startswith(("CC BY", "Apache")) and len(clip["text"]) >= 7]
    aishell = []
    for line in (ROOT / "artifacts/content-cache/aishell-full-content").read_text(encoding="utf-8").splitlines():
        filename, transcript = line.split("\t")
        units = transcript.split()
        text = "".join(units[::2])
        if 7 <= len(text) <= 36 and not re.search(r"杀|尸|死|强奸|自杀|暴力|色情|习近平|共产党", text):
            aishell.append({"id": filename[:-4], "text": text, "units": units[::2], "pinyin": units[1::2]})
    report = []
    plans = CACHE / "planned-words.json"
    for path, word_list in ([(None, json.loads(plans.read_text(encoding="utf-8")))] if plans.exists() else [(p, json.loads(p.read_text(encoding="utf-8"))["entries"]) for p in sorted((ROOT / "content/level-packs").glob("*.json")) if p.name.startswith(("ja-", "zh-"))]):
        for word in word_list:
            text, lang = word["text"], word["language"]
            aliases = {"たぶん": "多分", "せっかく": "折角", "もっぱら": "専ら", "むしろ": "寧ろ", "おのずと": "自ずと", "かろうじて": "辛うじて", "あらかじめ": "予め", "あえて": "敢えて"}
            pronunciation = pronunciations[lang].get(text, []) or pronunciations[lang].get(aliases.get(text), [])
            if lang == "ja":
                pronunciation = pronunciation or pronunciations[lang].get(word["kana"], [])
            forms = [text, aliases.get(text, text)]
            if lang == "ja":
                forms.append(word["kana"])
            if lang == "ja" and word["partOfSpeech"] == "verb":
                forms += [text[:-1]]
                if text.endswith("する"):
                    forms += [text[:-2]]
            def matches(sentence):
                if not any(f and f in sentence["text"] for f in forms):
                    return False
                if lang == "ja" and word["partOfSpeech"] == "verb":
                    tokens = sentence_tokens(sentence["text"])
                    if text.endswith("する"):
                        return any(t.surface == text[:-2] and i + 1 < len(tokens) and tokens[i + 1].base_form == "する" for i, t in enumerate(tokens))
                    return any(t.base_form in (text, word["kana"]) for t in tokens)
                return True
            ts = [s for s in native["jpn" if lang == "ja" else "cmn"] if matches(s)]
            ks = sorted([s for s in kokoro if matches(s)], key=lambda s: (len(s["text"]), s["duration"]))[:12] if lang == "ja" else []
            ac = sorted([s for s in aishell if matches(s)], key=lambda s: len(s["text"]))[:12] if lang == "zh" else []
            fs = sorted([s for s in fleurs[lang] if matches(s)], key=lambda s: len(s["text"]))[:12]
            existing_clips = sorted([s for s in app_clips if s["language"] == lang and matches(s)], key=lambda s: len(s["text"]))[:12]
            report.append({"pack": word.get("pack", path.stem if path else ""), "word": text, "part": word["partOfSpeech"], "existingWordAudio": bool(word["wordAudio"]), "wordCandidates": pronunciation, "nativeTatoeba": ts, "kokoro": ks, "aishell": ac, "fleurs": fs, "existingClips": existing_clips})
    for name, obj in (("pronunciations.json", pronunciations), ("kokoro-sentences.json", kokoro), ("recording-coverage.json", report)):
        (CACHE / name).write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Pronunciation words:", {lang: len(words) for lang, words in pronunciations.items()}, "Kokoro complete sentence regions:", len(kokoro))
    for r in report:
        if not r["existingWordAudio"] and not r["wordCandidates"] or not any(r[k] for k in ("nativeTatoeba", "kokoro", "aishell", "fleurs")):
            print(r["pack"], r["word"], "word candidates", len(r["wordCandidates"]), "sentences", len(r["nativeTatoeba"]), len(r["kokoro"]), len(r["aishell"]), len(r["fleurs"]))


if __name__ == "__main__":
    main()
