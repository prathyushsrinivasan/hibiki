"""Choose a real isolated human recording for every planned vocabulary entry."""
import html
import json
import pathlib
import re
import runpy

ROOT = pathlib.Path(__file__).resolve().parents[1]
CACHE = ROOT / "artifacts/pack-sourcing"
OUT = ROOT / "content/level-packs"
r = runpy.run_path(str(ROOT / "scripts/research-pack-corpus.py"))
words = json.loads((CACHE / "planned-words.json").read_text(encoding="utf-8"))
inventory = json.loads((CACHE / "pronunciations.json").read_text(encoding="utf-8"))
existing = {(w["language"], w["word"]): w["candidates"] for w in json.loads((OUT / "word-audio-research.json").read_text(encoding="utf-8"))}
aliases = {"たぶん": "多分", "せっかく": "折角", "もっぱら": "専ら", "むしろ": "寧ろ", "あらかじめ": "予め", "あえて": "敢えて"}
selected, titles = {}, set()
prepared_sources = json.loads((OUT / "isolated-recording-sources.json").read_text(encoding="utf-8")) if (OUT / "isolated-recording-sources.json").exists() else {}
for word in words:
    lang, text = word["language"], word["text"]
    if word["id"] in prepared_sources:
        selected[word["id"]] = prepared_sources[word["id"]]
        continue
    candidates = inventory[lang].get(text, []) or inventory[lang].get(aliases.get(text), [])
    if lang == "ja":
        candidates = candidates or inventory[lang].get(word["kana"], [])
        candidates = [c for c in candidates if not c.get("kana") or c["kana"] == word["kana"]]
    candidates.sort(key=lambda c: {"Tofugu / WaniKani": 0, "Kanji alive": 1}.get(c["provider"], 2))
    options = candidates or existing.get((lang, text), [])
    if lang == "zh" and text == "已经":
        options = [{"provider": "Wikimedia Commons", "filename": "File:Zh-yǐjing.ogg"}]
    if not options:
        raise ValueError("No real word audio source: " + lang + " " + text)
    selected[word["id"]] = {"language": lang, "word": text, **options[0]}
    if not selected[word["id"]].get("downloadUrl"):
        titles.add(selected[word["id"]]["filename"])
metadata = {}
titles = sorted(titles)
for start in range(0, len(titles), 40):
    data = r["commons"]({"action": "query", "titles": "|".join(titles[start:start + 40]), "prop": "imageinfo", "iiprop": "url|extmetadata|size"})
    for page in data.get("query", {}).get("pages", {}).values():
        metadata[page["title"]] = page
    print("Commons metadata", min(start + 40, len(titles)), "/", len(titles), flush=True)
for key, item in selected.items():
    if item.get("downloadUrl"):
        continue
    info = metadata[item["filename"]]["imageinfo"][0]
    meta = info["extmetadata"]
    clean = lambda field: html.unescape(re.sub("<[^>]+>", "", meta.get(field, {}).get("value", "")))
    item.update({"downloadUrl": info["url"].split("?")[0], "source": info["descriptionurl"], "author": clean("Artist"), "license": clean("LicenseShortName"), "licenseUrl": clean("LicenseUrl"), "bytes": info.get("size"), "description": clean("ImageDescription")})
for item in selected.values():
    if not item["license"].startswith(("CC BY", "CC0", "Public domain")):
        raise ValueError("Unusable word licence: " + item["word"])
    item["voiceType"] = "human"
    item["status"] = "published isolated recording and explicit reuse terms located; file validation follows"
    if item.get("provider") == "Wikimedia Commons":
        item["speakerEvidence"] = "Human pronunciation contribution; language/transcription reported on the linked Commons file page. Independent native/accent review not claimed."
(OUT / "isolated-recording-sources.json").write_text(json.dumps(selected, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
folder = OUT / "provenance"
folder.mkdir(exist_ok=True)
(folder / "commons-word-metadata.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("Sourced", len(selected), "isolated human word recordings")
