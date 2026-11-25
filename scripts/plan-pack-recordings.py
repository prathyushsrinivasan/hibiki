"""Create a working lexical inventory without writing unfinished pack exports."""
import json
import pathlib
import runpy

ROOT = pathlib.Path(__file__).resolve().parents[1]
prep = runpy.run_path(str(ROOT / "scripts/create-level-packs.py"))
dictionary = prep["dictionaries"]()
words = []
for lang, levels in prep["SELECTIONS"].items():
    for level, groups in levels.items():
        for group, text_list in groups.items():
            for text in text_list.split():
                word = prep["prepare_word"](lang, text, group, dictionary)
                word["pack"] = lang + "-" + level
                word["wordAudio"] = None
                words.append(word)
path = ROOT / "artifacts/pack-sourcing/planned-words.json"
path.write_text(json.dumps(words, ensure_ascii=False, indent=2), encoding="utf-8")
print("Prepared", len(words), "working word records")
