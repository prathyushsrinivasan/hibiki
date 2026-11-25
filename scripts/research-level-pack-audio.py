"""Resolve possible pronunciation filenames against Commons in metadata batches.

Run create-level-packs.py first. Guessed filenames are never stored as audio
sources: only files returned by Commons with explicit licence/author metadata
become candidates. Nothing is downloaded or added to application assets.
"""
import hashlib
import html
import json
import pathlib
import re
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
CACHE = ROOT / "artifacts/level-pack-audio"
OUT = ROOT / "content/level-packs"
CACHE.mkdir(parents=True, exist_ok=True)
CONTEXT = ssl.create_default_context()
if hasattr(ssl, "VERIFY_X509_STRICT"):
    CONTEXT.verify_flags &= ~ssl.VERIFY_X509_STRICT


def request(titles):
    params = {"action": "query", "format": "json", "titles": "|".join(titles),
              "prop": "imageinfo", "iiprop": "url|extmetadata|size", "redirects": 1}
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    path = CACHE / (hashlib.sha256(url.encode()).hexdigest() + ".json")
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "HibikiContentPreparation/1.0 (vocabulary pronunciation research)"})
            with urllib.request.urlopen(req, context=CONTEXT, timeout=40) as response:
                data = json.load(response)
            if "error" in data:
                raise ValueError(data["error"])
            path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
            time.sleep(1.2)
            return data
        except urllib.error.HTTPError as error:
            if error.code != 429 or attempt == 2:
                raise
            time.sleep(min(45, max(10, int(error.headers.get("Retry-After", "15")))))


def possible_files(word):
    if word["language"] == "ja":
        roman = word["reading"].replace(" ", "")
        macron = roman.replace("ou", "ō").replace("uu", "ū").replace("oo", "ō")
        result = {"File:Ja-" + r + ext for r in (roman, macron) for ext in (".ogg", ".oga", ".wav")}
        result.update("File:LL-Q5287 (jpn)-Fukujinzuke-" + form + ".wav" for form in (word["text"], word["kana"]))
        return result
    return {"File:Zh-" + reading + ext for reading in (word["reading"].replace(" ", ""), word["reading"].replace(" ", "-")) for ext in (".ogg", ".oga")}


def main():
    words = [w for path in sorted(OUT.glob("*-*.json")) if path.name.startswith(("ja-", "zh-"))
             for w in json.loads(path.read_text(encoding="utf-8")).get("entries", [])]
    if len(words) != 240:
        raise ValueError("Run create-level-packs.py first; expected 240 entries")
    owners = {}
    for word in words:
        for filename in possible_files(word):
            owners.setdefault(filename, []).append((word["language"], word["text"]))
    titles = sorted(owners)
    results = {(w["language"], w["text"]): {"language": w["language"], "word": w["text"], "candidates": []} for w in words}
    errors = []
    for offset in range(0, len(titles), 40):
        batch = titles[offset:offset + 40]
        try:
            data = request(batch)
            aliases = {x["to"]: x["from"] for x in data.get("query", {}).get("redirects", [])}
            for page in data.get("query", {}).get("pages", {}).values():
                filename = page["title"]
                keys = owners.get(filename, owners.get(aliases.get(filename), []))
                for info in page.get("imageinfo", []):
                    meta = info.get("extmetadata", {})
                    clean = lambda key: html.unescape(re.sub("<[^>]+>", "", meta.get(key, {}).get("value", "")))
                    license_name = clean("LicenseShortName")
                    if not license_name.startswith(("CC BY", "CC0", "Public domain")) or not clean("Artist"):
                        continue
                    candidate = {"provider": "Wikimedia Commons", "filename": filename,
                                 "downloadUrl": info["url"].split("?")[0], "source": info["descriptionurl"],
                                 "author": clean("Artist"), "license": license_name,
                                 "licenseUrl": clean("LicenseUrl"), "bytes": info.get("size"),
                                 "description": clean("ImageDescription"),
                                 "status": "file and licence metadata verified; native pronunciation and selected sense need listening review"}
                    for key in keys:
                        results[key]["candidates"].append(candidate)
        except Exception as error:
            errors.append({"batch": offset // 40 + 1, "error": str(error)})
            if "429" in str(error):
                print("Rate limited; stopping remote lookups and retaining unresolved gaps.", flush=True)
                break
        print("Checked", min(offset + 40, len(titles)), "/", len(titles), "possible filenames;", sum(bool(r["candidates"]) for r in results.values()), "words with metadata", flush=True)
    (OUT / "word-audio-research.json").write_text(json.dumps(list(results.values()), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if errors:
        (OUT / "word-audio-research-errors.json").write_text(json.dumps(errors, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
