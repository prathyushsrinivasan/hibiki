"""Download verified Commons recordings with attribution. Never invent a voice or license."""
import json, pathlib, re, time, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
HEADERS = {"User-Agent": "HibikiLanguagePractice/2.0 (educational audio attribution)"}
ENTRIES = [
    ("ja-thanks", "ja", "ありがとう", "Arigatō", "Thank you", "Ja-arigato.oga"),
    ("ja-welcome", "ja", "いらっしゃい", "Irasshai", "Welcome", "Ja-irasshai.ogg"),
    ("ja-name", "ja", "名前", "Namae", "Name", "Ja-namae.ogg"),
    ("ja-cat", "ja", "猫", "Neko", "Cat", "Ja-neko.ogg"),
    ("ja-dog", "ja", "犬", "Inu", "Dog", "Ja-inu.ogg"),
    ("ja-water", "ja", "水", "Mizu", "Water", "Ja-mizu.ogg"),
    ("ja-rain", "ja", "雨", "Ame", "Rain", "Ja-ame.ogg"),
    ("ja-yes", "ja", "はい", "Hai", "Yes", "Ja-hai.ogg"),
    ("ja-no", "ja", "いいえ", "Iie", "No", "Ja-iie.ogg"),
    ("ja-goodbye", "ja", "さようなら", "Sayōnara", "Goodbye", "Ja-sayounara.ogg"),
    ("ja-morning", "ja", "おはようございます", "Ohayō gozaimasu", "Good morning", "Ja-ohayougozaimasu.ogg"),
    ("ja-excuse", "ja", "すみません", "Sumimasen", "Excuse me", "Ja-sumimasen.ogg"),
    ("zh-thanks", "zh", "谢谢", "Xièxie", "Thank you", "Zh-xièxie.ogg"),
    ("zh-bye", "zh", "再见", "Zàijiàn", "Goodbye", "Zh-zàijiàn.ogg"),
    ("zh-eat", "zh", "吃饭", "Chī fàn", "To eat", "Zh-chīfàn.ogg"),
    ("zh-rest", "zh", "休息", "Xiūxi", "To rest", "Zh-xiūxi.ogg"),
    ("zh-china", "zh", "中国", "Zhōngguó", "China", "Zh-zhōngguó.ogg"),
    ("zh-mother", "zh", "妈", "Mā", "Mother", "Zh-mā.ogg"),
    ("zh-hemp", "zh", "麻", "Má", "Hemp", "Zh-má.ogg"),
    ("zh-horse", "zh", "马", "Mǎ", "Horse", "Zh-mǎ.ogg"),
    ("zh-scold", "zh", "骂", "Mà", "To scold", "Zh-mà.ogg"),
]

def api(params):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"format": "json", **params})
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=20) as response:
        return json.load(response)

def main():
    (ROOT / "source-audio").mkdir(exist_ok=True)
    samples = json.loads((ROOT / "src/samples.json").read_text(encoding="utf-8"))
    pages = api({"action": "query", "titles": "|".join("File:" + e[5] for e in ENTRIES), "prop": "imageinfo", "iiprop": "url|extmetadata"})["query"]["pages"].values()
    by_title = {p["title"]: p for p in pages}
    for clip_id, lang, text, reading, meaning, filename in ENTRIES:
        if any(s["id"] == clip_id for s in samples):
            continue
        info = by_title.get("File:" + filename, {}).get("imageinfo", [{}])[0]
        if not info.get("url"):
            print("No exact recording:", clip_id, flush=True)
            continue
        meta = info["extmetadata"]
        license_name = meta.get("LicenseShortName", {}).get("value", "")
        license_url = meta.get("LicenseUrl", {}).get("value", "")
        if not license_name.startswith(("CC BY", "CC0")) or not license_url:
            print("License needs review:", clip_id, flush=True)
            continue
        suffix = pathlib.PurePosixPath(urllib.parse.urlparse(info["url"]).path).suffix
        target = ROOT / "source-audio" / (clip_id + suffix)
        try:
            with urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/wiki/Special:Redirect/file/" + urllib.parse.quote(filename), headers=HEADERS), timeout=20) as response:
                data = response.read(10 * 1024 * 1024 + 1)
            if len(data) > 10 * 1024 * 1024:
                raise ValueError("Recording too large")
            if not data.startswith((b"OggS", b"RIFF", b"ID3")):
                raise ValueError("Not an audio file")
            target.write_bytes(data)
        except Exception as error:
            print("Download failed:", clip_id, str(error), flush=True)
            continue
        samples.append({"id": clip_id, "language": lang, "text": text, "reading": reading, "meaning": meaning,
            "category": "Everyday essentials" if lang == "ja" or "zh-m" not in clip_id else "Tone contrasts",
            "url": "/audio/" + target.name, "author": re.sub("<[^>]*>", "", meta.get("Artist", {}).get("value", "Wikimedia contributor")),
            "source": info["descriptionurl"], "license": license_name, "licenseUrl": license_url,
            "originalFile": "File:" + filename, "note": "Human recording · Wikimedia Commons", "difficulty": "Beginner",
            "tags": ["word" if len(text) <= 2 else "phrase", "tone" if lang == "zh" else "pitch-accent"]})
        (ROOT / "src/samples.json").write_text(json.dumps(samples, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("Added", clip_id, license_name, flush=True)
        time.sleep(0.3)
    print("Library recordings:", len(samples), flush=True)

if __name__ == "__main__":
    main()
