"""Build exhaustive cached source indexes for human pack recordings.

Research only: this does not install content or label candidate matches reviewed.
"""
import bz2
import hashlib
import html
import io
import json
import pathlib
import re
import ssl
import sys
import tarfile
import time
import urllib.parse
import urllib.request
import urllib.error

ROOT = pathlib.Path(__file__).resolve().parents[1]
CACHE = ROOT / "artifacts/pack-sourcing"
CACHE.mkdir(parents=True, exist_ok=True)
CONTEXT = ssl.create_default_context()
if hasattr(ssl, "VERIFY_X509_STRICT"):
    CONTEXT.verify_flags &= ~ssl.VERIFY_X509_STRICT


def get(url, name=None):
    path = CACHE / (name or hashlib.sha256(url.encode()).hexdigest())
    if not path.exists():
        req = urllib.request.Request(url, headers={"User-Agent": "HibikiContentResearch/1.1 (human pronunciation and sentence source inventory)"})
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, context=CONTEXT, timeout=50) as response:
                    data = response.read(70 * 1024 * 1024)
                break
            except urllib.error.HTTPError as error:
                if error.code != 429 or attempt == 3:
                    raise
                delay = min(45, max(15, int(error.headers.get("Retry-After", "20"))))
                print("Provider rate limit; waiting", delay, "seconds before retry.", flush=True)
                time.sleep(delay)
        path.write_bytes(data)
        time.sleep(3)
    return path.read_bytes()


def commons(params):
    return json.loads(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"format": "json", **params})))


def categories():
    output = {}
    for category in ("Japanese pronunciation", "Lingua Libre pronunciation-jpn", "Mandarin pronunciation", "Lingua Libre pronunciation-cmn", "Lingua Libre pronunciation-zho"):
        files, children = [], []
        params = {"action": "query", "list": "categorymembers", "cmtitle": "Category:" + category, "cmlimit": 500}
        while True:
            data = commons(params)
            for member in data.get("query", {}).get("categorymembers", []):
                (files if member["ns"] == 6 else children).append(member["title"])
            if "continue" not in data:
                break
            params.update(data["continue"])
        output[category] = {"files": files, "children": children}
        (CACHE / "commons-categories.json").write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
        print(category, len(files), "files", len(children), "children", flush=True)
    (CACHE / "commons-categories.json").write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")


def sentences():
    content = ROOT / "artifacts/content-cache"
    with tarfile.open(content / "user-languages", "r:bz2") as archive:
        native = {(p[0], p[2]) for line in archive.extractfile("user_languages.csv") if len(p := line.decode().strip().split("\t")) >= 3 and p[1] == "5"}
    audios = {"jpn": {}, "cmn": {}}
    with tarfile.open(content / "audio-index", "r:bz2") as archive:
        for line in archive.extractfile("sentences_with_audio.csv"):
            parts = line.decode().rstrip("\r\n").split("\t")
            if len(parts) != 5 or not parts[3].startswith(("CC BY", "CC0")):
                continue
            for lang in audios:
                if (lang, parts[2]) in native:
                    audios[lang].setdefault(parts[0], []).append({"audioId": int(parts[1]), "author": parts[2], "license": parts[3], "source": parts[4], "nativeEvidence": "Tatoeba user_languages export: self-reported level 5"})
    result = {}
    for lang in audios:
        data = (content / "all-cmn").read_bytes() if lang == "cmn" else get("https://downloads.tatoeba.org/exports/per_language/jpn/jpn_sentences.tsv.bz2", "all-jpn.bz2")
        rows = []
        for line in bz2.decompress(data).decode().splitlines():
            parts = line.split("\t")
            if len(parts) == 3 and parts[0] in audios[lang]:
                rows.append({"id": int(parts[0]), "text": parts[2], "audio": audios[lang][parts[0]]})
        result[lang] = rows
        print(lang, len(rows), "licensed native sentence texts", flush=True)
    (CACHE / "native-sentences.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    if "--fleurs" in sys.argv:
        for url in ("https://huggingface.co/api/datasets/google/fleurs/tree/main", "https://huggingface.co/api/datasets/google/fleurs/tree/refs%2Fconvert%2Fparquet/ja_jp", "https://huggingface.co/datasets/google/fleurs/resolve/main/data/ja_jp/train.tsv"):
            try:
                print(url, get(url)[:1800].decode(), flush=True)
            except Exception as error:
                print(url, str(error), flush=True)
    elif "--sentences" in sys.argv:
        sentences()
    else:
        categories()
