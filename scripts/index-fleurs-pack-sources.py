"""Index complete recorded FLEURS sentences and their parallel English text."""
import json
import pathlib
import runpy

ROOT = pathlib.Path(__file__).resolve().parents[1]
research = runpy.run_path(str(ROOT / "scripts/research-pack-corpus.py"))
get = research["get"]
CACHE = research["CACHE"]

english = {}
for split in ("train", "dev", "test"):
    url = f"https://huggingface.co/datasets/google/fleurs/resolve/main/data/en_us/{split}.tsv"
    for line in get(url, f"fleurs-en_us-{split}.tsv").decode().splitlines():
        parts = line.split("\t")
        if len(parts) >= 3:
            english.setdefault(parts[0], parts[2])
result = {}
for config, lang in (("ja_jp", "ja"), ("cmn_hans_cn", "zh")):
    rows = []
    for split in ("train", "dev", "test"):
        url = f"https://huggingface.co/datasets/google/fleurs/resolve/main/data/{config}/{split}.tsv"
        for line in get(url, f"fleurs-{config}-{split}.tsv").decode().splitlines():
            parts = line.split("\t")
            if len(parts) != 7:
                continue
            sid, filename, text, normalized, chars, samples, gender = parts
            rows.append({"provider": "Google FLEURS", "id": int(sid), "filename": filename,
                         "config": config, "split": split, "text": text,
                         "meaning": english.get(sid), "sourceTranscript": normalized,
                         "duration": int(samples) / 16000,
                         "gender": gender, "archiveMember": filename,
                         "archiveUrl": f"https://huggingface.co/datasets/google/fleurs/resolve/main/data/{config}/audio/{split}.tar.gz",
                         "source": "https://huggingface.co/datasets/google/fleurs",
                         "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
                         "author": "Google FLEURS contributors; Conneau et al. (2022)"})
    result[lang] = rows
    print(lang, len(rows), "recorded sentences indexed", flush=True)
    url = f"https://huggingface.co/api/datasets/google/fleurs/tree/main/data/{config}/audio"
    print(get(url).decode()[:1800], flush=True)
(CACHE / "fleurs-sentences.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
