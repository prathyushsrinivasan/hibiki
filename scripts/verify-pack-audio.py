"""Download selected source files, decode/check speech, and prepare small assets.

Source masters stay in ignored artifacts/. Prepared optional audio stays under
content/level-packs/audio/, outside the application bundle.
"""
import argparse
import concurrent.futures
import hashlib
import json
import math
import pathlib
import runpy
import struct
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request
import urllib.error

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "artifacts/media-deps"))
r = runpy.run_path(str(ROOT / "scripts/research-pack-corpus.py"))
OUT = ROOT / "content/level-packs"
CACHE = r["CACHE"] / "audio-originals"
CACHE.mkdir(exist_ok=True)
lock = threading.Lock()
last_commons = 0.0


def digest(path):
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def source_fingerprint(source):
    fields = ("downloadUrl", "archiveMember", "startSample", "endSample", "sampleRate")
    identity = {key: source[key] for key in fields if key in source}
    return hashlib.sha256(json.dumps(identity, sort_keys=True).encode()).hexdigest()


def reusable(item, validation, exported_source=None, *, out=None):
    word_id, lang, kind, source = item
    if not source or not validation or "error" in validation or validation.get("kind") != kind:
        return False
    expected = f"audio/{lang}/{'words' if kind == 'word' else 'sentences'}/{word_id}.m4a"
    if validation.get("localPath") != expected:
        return False
    fingerprint = validation.get("sourceFingerprint")
    if not fingerprint and exported_source and exported_source.get("placeholder") is not True:
        fingerprint = source_fingerprint(exported_source)
    path = (out if out is not None else OUT) / expected
    return (fingerprint == source_fingerprint(source) and path.is_file()
            and digest(path) == validation.get("preparedSha256"))


def checkpoint(path, results):
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for attempt in range(5):
        try:
            temp.replace(path)
            break
        except PermissionError:
            if attempt == 4:
                raise
            # Windows file watchers can briefly hold a file without delete sharing.
            time.sleep(0.05 * (attempt + 1))


def download(url):
    global last_commons
    suffix = pathlib.PurePosixPath(urllib.parse.urlparse(url).path).suffix
    path = CACHE / (hashlib.sha256(url.encode()).hexdigest() + suffix)
    if path.exists():
        return path
    if "wikimedia.org" in url:
        with lock:
            delay = 8.0 - (time.monotonic() - last_commons)
            if delay > 0:
                time.sleep(delay)
            last_commons = time.monotonic()
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "HibikiContentPreparation/1.1 (licensed human audio excerpts)"})
            with urllib.request.urlopen(req, context=r["CONTEXT"], timeout=75) as response:
                data = response.read(64 * 1024 * 1024 + 1)
            if not 100 < len(data) <= 64 * 1024 * 1024 or b"<html" in data[:200].lower():
                raise ValueError("Unexpected audio response")
            path.write_bytes(data)
            if "wikimedia.org" in url:
                last_commons = time.monotonic()
            return path
        except urllib.error.HTTPError as error:
            if error.code == 429:
                delay = min(60, max(25, int(error.headers.get("Retry-After", "30"))))
                print("Provider rate limit; pausing this download", delay, "seconds", flush=True)
                time.sleep(delay)
            if attempt == 2:
                raise
        except Exception:
            if attempt == 2:
                raise
            time.sleep(3 + 3 * attempt)


def prepare(item):
    import imageio_ffmpeg
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    word_id, lang, kind, source = item
    if source.get("cachedOriginal") and (ROOT / source["cachedOriginal"]).is_file():
        original = ROOT / source["cachedOriginal"]
    elif source.get("archiveUrl") and source.get("downloadKind", "").startswith("tar.gz"):
        cache_name = source.get("cachedOriginal")
        if not cache_name or not (ROOT / cache_name).is_file():
            return word_id, {"error": "Selected archive member not extracted yet", "kind": kind}
        original = ROOT / cache_name
    else:
        original = download(source["downloadUrl"])
    segment = []
    if "startSample" in source:
        segment = ["-ss", str(source["startSample"] / source["sampleRate"]), "-t", str((source["endSample"] - source["startSample"]) / source["sampleRate"])]
    command = [ffmpeg, "-hide_banner", "-loglevel", "error", *segment, "-i", str(original), "-vn", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"]
    pcm = subprocess.run(command, check=True, capture_output=True).stdout
    samples = struct.unpack("<" + "h" * (len(pcm) // 2), pcm)
    duration = len(samples) / 16000
    peak = max(abs(v) for v in samples) / 32768 if samples else 0
    rms = math.sqrt(sum(v * v for v in samples) / max(1, len(samples))) / 32768
    if not 0.12 <= duration <= (12 if kind == "word" else 45) or rms < 0.0005 or peak < 0.004:
        raise ValueError(f"Audio duration/signal invalid: {word_id} {kind} {duration} {rms}")
    relative = f"audio/{lang}/{'words' if kind == 'word' else 'sentences'}/{word_id}.m4a"
    output = OUT / relative
    output.parent.mkdir(parents=True, exist_ok=True)
    temp_output = output.with_suffix(".tmp.m4a")
    subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-y", *segment, "-i", str(original), "-vn", "-ac", "1", "-ar", "24000", "-c:a", "aac", "-b:a", "48k", "-movflags", "+faststart", str(temp_output)], check=True, capture_output=True)
    temp_output.replace(output)
    validation = {"kind": kind, "originalSha256": digest(original), "preparedSha256": digest(output), "pcmSha256": hashlib.sha256(pcm).hexdigest(), "originalBytes": original.stat().st_size, "preparedBytes": output.stat().st_size, "duration": duration, "peak": round(peak, 5), "rms": round(rms, 5), "localPath": relative, "status": "source downloaded; complete selected region decoded; signal and duration checks passed", "processing": "Complete word/utterance; mono 24 kHz AAC-LC at 48 kbps. No generated speech or word extraction from sentences."}
    validation["sourceFingerprint"] = source_fingerprint(source)
    print(kind, word_id, round(duration, 2), "seconds verified", flush=True)
    return word_id, validation


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--words", action="store_true")
    parser.add_argument("--force", action="store_true", help="Reprepare even files whose source and output hashes still match")
    args = parser.parse_args()
    sources = json.loads((OUT / "isolated-recording-sources.json").read_text(encoding="utf-8")) if args.words else {key: {**s["audio"], "language": s["language"]} for key, s in json.loads((OUT / "sentence-recording-sources.json").read_text(encoding="utf-8")).items()}
    items = [(key, source["language"], "word" if args.words else "sentence", source) for key, source in sources.items()]
    path = OUT / ("word-audio-validation.json" if args.words else "sentence-audio-validation.json")
    results = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    exported = {}
    for pack_path in OUT.glob("*.json"):
        if pack_path.name.startswith(("ja-", "zh-")):
            for word in json.loads(pack_path.read_text(encoding="utf-8"))["entries"]:
                exported[word["id"]] = word["wordAudio"] if args.words else word["example"]["audio"]
    pending = [item for item in items if args.force or not reusable(item, results.get(item[0]), exported.get(item[0]))]
    print("Reusing", len(items) - len(pending), "verified files; preparing", len(pending), flush=True)
    results = {key: value for key, value in results.items() if key in sources}
    errors = []
    def safe(item):
        try:
            return prepare(item)
        except Exception as error:
            print("RETRY NEEDED", item[0], str(error), flush=True)
            return item[0], {"error": str(error), "kind": item[2]}
    with concurrent.futures.ThreadPoolExecutor(max_workers=1 if args.words else 3) as pool:
        for key, result in pool.map(safe, pending):
            results[key] = result
            if "error" in result:
                errors.append(key)
            checkpoint(path, results)
    checkpoint(path, results)
    print("Verified", len(results) - len(errors), "/", len(results), "audio files; unresolved:", errors, flush=True)
    if errors:
        sys.exit(1)


if __name__ == "__main__":
    main()
