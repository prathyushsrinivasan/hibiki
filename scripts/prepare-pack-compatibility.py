"""Prepare a PCM WAV edition for browser engines without AAC support.

These optional containers stay outside the app bundle. The Node pack builder
checks their AAC source identities before including them in a release.
"""
import hashlib
import argparse
import base64
import io
import json
import pathlib
import shutil
import struct
import subprocess
import sys
import wave

root = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "artifacts/media-deps"))
ffmpeg = shutil.which("ffmpeg")
if not ffmpeg:
    import imageio_ffmpeg
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
source = root / "content/level-packs"
release = json.loads((source / "release.json").read_text(encoding="utf-8"))
output = source / "compatibility"
output.mkdir(exist_ok=True)
manifest = json.loads((source / "manifest.json").read_text(encoding="utf-8"))
parser = argparse.ArgumentParser()
parser.add_argument("--probe-only", action="store_true")
parser.add_argument("--pack", choices=[item["id"] for item in manifest["packs"]])
args = parser.parse_args()
for item in ([] if args.probe_only else manifest["packs"]):
    if args.pack and item["id"] != args.pack:
        continue
    pack = json.loads((source / item["path"]).read_text(encoding="utf-8"))
    version = release.get("packVersions", {}).get(pack["id"], release["version"])
    files, payload, offset = [], [], 0
    for entry in pack["entries"]:
        for kind, audio in (("word", entry["wordAudio"]), ("sentence", entry["example"]["audio"])):
            path = source / audio["localPath"]
            if hashlib.sha256(path.read_bytes()).hexdigest() != audio["preparedSha256"]:
                raise ValueError("Changed AAC source: " + str(path))
            pcm = subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
            buffer = io.BytesIO()
            with wave.open(buffer, "wb") as wav:
                wav.setnchannels(1)
                wav.setsampwidth(2)
                wav.setframerate(16000)
                wav.writeframes(pcm)
            data = buffer.getvalue()
            files.append({"id": entry["id"] + "-" + kind, "offset": offset, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(), "type": "audio/wav", "sourceSha256": audio["preparedSha256"]})
            payload.append(data)
            offset += len(data)
    header = json.dumps({"schemaVersion": 1, "id": pack["id"], "version": version, "files": files}, separators=(",", ":")).encode()
    data = b"HBPK0001" + struct.pack("<I", len(header)) + header + b"".join(payload)
    if len(data) > release["maxPackBytes"]:
        raise ValueError("Compatibility pack exceeds the app's bounded install size")
    (output / (pack["id"] + "-" + version + "-wav.hibikipack")).write_bytes(data)
    print(pack["id"], len(data), "PCM WAV compatibility bytes verified", flush=True)

probe = root / "artifacts/aac-probe.m4a"
subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=16000:cl=mono", "-t", "0.2", "-c:a", "aac", "-movflags", "+faststart", str(probe)], check=True)
(root / "src/aac-probe.json").write_text(json.dumps({"description": "Silent AAC decoding capability probe; no speech", "base64": base64.b64encode(probe.read_bytes()).decode()}, indent=2) + "\n", encoding="utf-8", newline="\n")
