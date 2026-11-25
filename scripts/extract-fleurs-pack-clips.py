"""Extract only selected complete utterances from verified preparation archives."""
import collections
import json
import pathlib
import tarfile
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "content/level-packs"
CACHE = ROOT / "artifacts/pack-sourcing"
path = OUT / "sentence-recording-sources.json"
sources = json.loads(path.read_text(encoding="utf-8"))
groups = collections.defaultdict(dict)
for key, entry in sources.items():
    audio = entry["audio"]
    if audio.get("provider") == "Google FLEURS":
        groups[(entry["language"], audio["split"])][audio["archiveMember"]] = key
pending = []
for (lang, split), members in groups.items():
    archive = CACHE / f"fleurs-{lang}-{split}.tar.gz"
    if not archive.exists():
        pending.append(str(archive))
        continue
    folder = CACHE / "fleurs-clips" / lang
    folder.mkdir(parents=True, exist_ok=True)
    needed = {name: key for name, key in members.items() if not (folder / name).exists()}
    if needed:
        with tarfile.open(archive, mode="r|gz") as stream:
            for member in stream:
                name = pathlib.PurePosixPath(member.name).name
                if name not in needed or not member.isfile():
                    continue
                if not 1000 < member.size < 8 * 1024 * 1024:
                    raise ValueError("Unexpected recorded utterance size: " + name)
                target = folder / name
                target.write_bytes(stream.extractfile(member).read())
                del needed[name]
                if not needed:
                    break
        if needed:
            raise ValueError("Official archive lacks selected filenames: " + str(needed))
    for name, key in members.items():
        sources[key]["audio"]["cachedOriginal"] = (folder / name).relative_to(ROOT).as_posix()
    print(lang, split, len(members), "complete utterances extracted", flush=True)
path.write_text(json.dumps(sources, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
if pending:
    print("Pending preparation archives:", pending, flush=True)
    if "--available" not in sys.argv:
        raise SystemExit(1)
