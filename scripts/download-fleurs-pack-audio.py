"""Cache official human audio archives for selected Japanese/Mandarin examples.

These large preparation archives remain in ignored artifacts/, never app assets.
The final pack keeps only the chosen complete utterances.
"""
import concurrent.futures
import argparse
import hashlib
import json
import pathlib
import runpy
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
r = runpy.run_path(str(ROOT / "scripts/research-pack-corpus.py"))
FILES = {
    "dev": (179387192, "2547f19203e1272aeba99c2235326fea525d6cfb9348bafbea2c3a7929e8e441"),
    "test": (448762391, "5de465fa7aaafc4e2c13aba44771550b8cd2dd29bb9b265daeb6d92ca8e0c136"),
    "train": (1332680503, "9a67e38bff0077e74dded7c7b735f7958f1d1d2075e330e62f95c9e18deb30a7"),
}


def file_hash(path):
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        while block := handle.read(4 * 1024 * 1024):
            digest.update(block)
    return digest


def download(job, connections=1):
    lang, config, split, expected_size, expected_hash = job
    path = r["CACHE"] / ("fleurs-" + lang + "-" + split + ".tar.gz")
    if path.exists() and path.stat().st_size == expected_size and file_hash(path).hexdigest() == expected_hash:
        print(split, "already cached", flush=True)
        return
    url = f"https://huggingface.co/datasets/google/fleurs/resolve/main/data/{config}/audio/{split}.tar.gz"
    temp = path.with_suffix(".part")
    total = temp.stat().st_size if temp.exists() else 0
    if total == expected_size and file_hash(temp).hexdigest() == expected_hash:
        temp.replace(path)
        print(split, "verified", total, "bytes", flush=True)
        return
    if total >= expected_size:
        total = 0
    headers = {"User-Agent": "HibikiContentPreparation/1.1"}
    if total:
        headers["Range"] = f"bytes={total}-"
    if connections > 1:
        digest = file_hash(temp) if total else hashlib.sha256()
        with temp.open("ab" if total else "wb") as output:
            append_ranges(url, output, digest, total, expected_size, lang, split, connections)
    else:
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), context=r["CONTEXT"], timeout=120) as response:
            if response.status == 206:
                if not response.headers.get("Content-Range", "").startswith(f"bytes {total}-"):
                    raise ValueError("Unexpected archive resume range: " + split)
            else:
                total = 0
            digest = file_hash(temp) if total else hashlib.sha256()
            with temp.open("ab" if total else "wb") as output:
                stream_archive(response, output, digest, total, expected_size, lang, split)
    if temp.stat().st_size != expected_size or digest.hexdigest() != expected_hash:
        raise ValueError("Official archive hash/size mismatch: " + split)
    temp.replace(path)
    print(split, "verified", expected_size, "bytes", flush=True)


def append_ranges(url, output, digest, total, size, lang, split, connections, chunk_size=16 * 1024 * 1024):
    def fetch(bounds):
        start, end = bounds
        headers = {"User-Agent": "HibikiContentPreparation/1.1", "Range": f"bytes={start}-{end}"}
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), context=r["CONTEXT"], timeout=120) as response:
            if response.status != 206 or response.headers.get("Content-Range") != f"bytes {start}-{end}/{size}":
                raise ValueError("Provider did not return the requested archive range; retry with --connections 1")
            data = response.read(end - start + 2)
        if len(data) != end - start + 1:
            raise ValueError("Incomplete archive range; rerun to resume")
        return data

    with concurrent.futures.ThreadPoolExecutor(max_workers=connections) as pool:
        while total < size:
            ranges = [(start, min(start + chunk_size, size) - 1) for start in range(total, min(total + connections * chunk_size, size), chunk_size)]
            for data in pool.map(fetch, ranges):
                previous = total
                output.write(data)
                digest.update(data)
                total += len(data)
                if previous // (64 * 1024 * 1024) != total // (64 * 1024 * 1024):
                    print(lang, split, total // (1024 * 1024), "MiB cached", flush=True)


def stream_archive(response, output, digest, total, expected_size, lang, split):
    while block := response.read(4 * 1024 * 1024):
        if total + len(block) > expected_size:
            raise ValueError("Official archive exceeds expected size: " + split)
        output.write(block)
        digest.update(block)
        total += len(block)
        if total % (64 * 1024 * 1024) == 0:
            print(lang, split, total // (1024 * 1024), "MiB cached", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--selected", action="store_true")
    parser.add_argument("--connections", type=int, choices=(1, 2, 4, 8), default=4, help="Bounded range requests per archive; use 1 if the host does not support ranges")
    parser.add_argument("splits", nargs="*", choices=("dev", "test", "train"))
    args = parser.parse_args()
    if args.selected:
        sources = json.loads((ROOT / "content/level-packs/sentence-recording-sources.json").read_text(encoding="utf-8"))
        required = {(s["language"], s["audio"]["config"], s["audio"]["split"]) for s in sources.values() if s["audio"].get("provider") == "Google FLEURS"}
        jobs = []
        for lang, config, split in sorted(required):
            files = json.loads(r["get"](f"https://huggingface.co/api/datasets/google/fleurs/tree/main/data/{config}/audio"))
            file = next(f for f in files if f["path"].endswith("/" + split + ".tar.gz"))
            jobs.append((lang, config, split, file["size"], file["lfs"]["oid"]))
    else:
        jobs = [("ja", "ja_jp", split, *FILES[split]) for split in (args.splits or ("dev", "test", "train"))]
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        list(pool.map(lambda job: download(job, connections=args.connections), jobs))
