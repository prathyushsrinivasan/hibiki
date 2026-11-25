"""Prefer Commons' published compact audio derivatives over large source WAVs."""
import json
import pathlib
import runpy
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parents[1]
path = ROOT / "content/level-packs/isolated-recording-sources.json"
items = json.loads(path.read_text(encoding="utf-8"))
r = runpy.run_path(str(ROOT / "scripts/research-pack-corpus.py"))
titles = sorted({item["filename"] for item in items.values() if "wikimedia.org" in item["downloadUrl"]})
metadata = {}
for offset in range(0, len(titles), 30):
    data = r["commons"]({"action": "query", "titles": "|".join(titles[offset:offset + 30]), "prop": "videoinfo", "viprop": "derivatives|url|size", "vilimit": 1})
    for page in data.get("query", {}).get("pages", {}).values():
        metadata[page["title"]] = page
    print("Derivative metadata", min(offset + 30, len(titles)), "/", len(titles), flush=True)
for item in items.values():
    page = metadata.get(item.get("filename"))
    if not page or not page.get("videoinfo"):
        continue
    media = page["videoinfo"][0]
    mp3 = next((d for d in media.get("derivatives", []) if d["type"] == "audio/mpeg"), None)
    if mp3:
        item.setdefault("originalDownloadUrl", item["downloadUrl"])
        item["downloadUrl"] = mp3["src"]
        item["downloadVariant"] = "Commons-published MP3 derivative of the complete original pronunciation"
        item["sourceDuration"] = media.get("duration")
path.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
(path.parent / "provenance/commons-audio-derivatives.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
