"""Cache official Japanese human audio archives for selected pack examples.

These large preparation archives remain in ignored artifacts/, never app assets.
The final pack keeps only the chosen complete utterances.
"""
import concurrent.futures
import hashlib
import json
import pathlib
import runpy
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
r = runpy.run_path(str(ROOT / "scripts/research-pack-corpus.py"))
FILES = {
    "dev": (179387192, "2547f19203e1272aeba99c2235326fea525d6cfb9348bafbea2c3a7929e8e441"),
    "test": (448762391, "5de465fa7aaafc4e2c13aba44771550b8cd2dd29bb9b265daeb6d92ca8e0c136"),
    "train": (1332680503, "9a67e38bff0077e74dded7c7b735f7958f1d1d2075e330e62f95c9e18deb30a7"),
}


def download(job):
    lang, config, split, expected_size, expected_hash = job
    path = r["CACHE"] / ("fleurs-" + lang + "-" + split + ".tar.gz")
    if path.exists() and path.stat().st_size == expected_size:
        print(split, "already cached", flush=True)
        return
    url = f"https://huggingface.co/datasets/google/fleurs/resolve/main/data/{config}/audio/{split}.tar.gz"
    temp = path.with_suffix(".part")
    total = 0
    digest = hashlib.sha256()
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "HibikiContentPreparation/1.1"}), context=r["CONTEXT"], timeout=120) as response, temp.open("wb") as output:
        while block := response.read(4 * 1024 * 1024):
            output.write(block)
            digest.update(block)
            total += len(block)
            if total % (64 * 1024 * 1024) == 0:
                print(lang, split, total // (1024 * 1024), "MiB cached", flush=True)
    if total != expected_size or digest.hexdigest() != expected_hash:
        raise ValueError("Official archive hash/size mismatch: " + split)
    temp.replace(path)
    print(split, "verified", total, "bytes", flush=True)


if __name__ == "__main__":
    if "--selected" in sys.argv:
        sources = json.loads((ROOT / "content/level-packs/sentence-recording-sources.json").read_text(encoding="utf-8"))
        required = {(s["language"], s["audio"]["config"], s["audio"]["split"]) for s in sources.values() if s["audio"].get("provider") == "Google FLEURS"}
        jobs = []
        for lang, config, split in sorted(required):
            files = json.loads(r["get"](f"https://huggingface.co/api/datasets/google/fleurs/tree/main/data/{config}/audio"))
            file = next(f for f in files if f["path"].endswith("/" + split + ".tar.gz"))
            jobs.append((lang, config, split, file["size"], file["lfs"]["oid"]))
    else:
        jobs = [("ja", "ja_jp", split, *FILES[split]) for split in (sys.argv[1:] or ("dev", "test", "train"))]
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        list(pool.map(download, jobs))
