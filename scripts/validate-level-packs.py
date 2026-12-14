"""Check draft curriculum completeness, provenance fields and inventory hashes."""
import hashlib
import json
import pathlib
import urllib.parse
import argparse
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "content/level-packs"


def https_url(value):
    parsed = urllib.parse.urlparse(value)
    return parsed.scheme == "https" and bool(parsed.netloc)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--require-audio", action="store_true")
    args = parser.parse_args()
    manifest = json.loads((OUT / "manifest.json").read_text(encoding="utf-8"))
    release = json.loads((OUT / "release.json").read_text(encoding="utf-8"))
    words_per_pack = release["wordsPerPack"]
    total = words_per_pack * 18
    expected = {lang + "-" + level for lang in ("ja", "zh", "fr") for level in ("beginner-1", "beginner-2", "intermediate-1", "intermediate-2", "advanced-1", "advanced-2")}
    assert {p["id"] for p in manifest["packs"]} == expected
    assert len(manifest["packs"]) == len(expected)
    ids, sentences = set(), {"ja": set(), "zh": set(), "fr": set()}
    word_audio = example_audio = prepared_audio = 0
    pending = set()
    audio_hashes = {"word": set(), "sentence": set()}
    for inventory in manifest["packs"]:
        path = OUT / inventory["path"]
        assert path.resolve().parent == OUT.resolve()
        assert hashlib.sha256(path.read_bytes()).hexdigest() == inventory["sha256"], path
        pack = json.loads(path.read_text(encoding="utf-8"))
        assert pack["id"] == inventory["id"] and len(pack["entries"]) == inventory["wordCount"] == words_per_pack
        assert "draft" in pack["status"] or "optional preview" in pack["status"]
        assert (OUT / (pack["id"] + ".csv")).is_file()
        for word in pack["entries"]:
            assert word["id"] not in ids, word["id"]
            ids.add(word["id"])
            fields = ("text", "reading", "meaning", "partOfSpeech", "releaseBlockers")
            if pack["language"] == "fr":
                fields += ("pronunciation",)
                assert word["text"] in word["example"]["text"].lower()
                assert word["example"]["translationAuthor"]
            else:
                fields += ("dictionaryId", "dictionarySource", "dictionaryLicense", "recordingBrief")
            assert all(word[key] for key in fields), word["text"]
            assert word["language"] == pack["language"]
            example = word["example"]
            assert all(example[key] for key in ("text", "reading", "meaning", "source", "reviewStatus")), word["text"]
            normalized = "".join(c for c in unicodedata.normalize("NFKC", example["text"]) if not unicodedata.category(c).startswith(("P", "Z")) and not c.isspace())
            assert normalized not in sentences[word["language"]], word["text"]
            sentences[word["language"]].add(normalized)
            assert word["wordAudio"] and example["audio"], "Recording source missing: " + word["text"]
            for kind, audio in (("word", word["wordAudio"]), ("sentence", example["audio"])):
                if audio:
                    assert all(audio[key] for key in ("author", "source", "license", "status")), word["text"]
                    assert https_url(audio["downloadUrl"]), word["text"]
                    assert audio.get("voiceType") == "human", word["text"]
                    assert not any(token in audio["status"] for token in ("not recorded", "commission", "needs sourcing")), word["text"]
                    if audio.get("localPath"):
                        assert audio.get("placeholder") is False, word["text"]
                        local = (OUT / audio["localPath"]).resolve()
                        assert local.is_relative_to(OUT.resolve()) and local.is_file(), word["text"]
                        assert hashlib.sha256(local.read_bytes()).hexdigest() == audio["preparedSha256"], word["text"]
                        assert local.stat().st_size == audio["preparedBytes"], word["text"]
                        assert audio["pcmSha256"] not in audio_hashes[kind], "Duplicate recording: " + word["text"]
                        audio_hashes[kind].add(audio["pcmSha256"])
                        assert audio["duration"] > 0.12
                        prepared_audio += 1
                    elif args.require_audio:
                        raise AssertionError("Prepared recording missing: " + word["text"] + " " + kind)
                    else:
                        assert audio.get("placeholder") is True and audio.get("preparationNote"), "Unfinished audio must be an explicit placeholder: " + word["text"]
                        pending.add((word["id"], kind))
            word_audio += bool(word["wordAudio"])
            example_audio += bool(example["audio"])
        assert inventory["wordAudioSources"] == sum(bool(w["wordAudio"]) for w in pack["entries"])
        assert inventory["exampleAudioSources"] == sum(bool(w["example"]["audio"]) for w in pack["entries"])
        assert inventory["preparedWordAudio"] == sum(bool(w["wordAudio"].get("localPath")) for w in pack["entries"])
        assert inventory["preparedSentenceAudio"] == sum(bool(w["example"]["audio"].get("localPath")) for w in pack["entries"])
        assert inventory["audioBytes"] == sum(a.get("preparedBytes", 0) for w in pack["entries"] for a in (w["wordAudio"], w["example"]["audio"]))
        assert pack["placeholderCount"] == sum(bool(a.get("placeholder")) for w in pack["entries"] for a in (w["wordAudio"], w["example"]["audio"]))
    assert len(ids) == total
    assert (OUT / "hibiki-level-packs.xlsx").is_file()
    assert word_audio == example_audio == total
    placeholders = json.loads((OUT / "placeholders.json").read_text(encoding="utf-8"))
    assert placeholders["count"] == len(placeholders["items"]) == total * 2 - prepared_audio
    assert {(p["id"], p["role"]) for p in placeholders["items"]} == pending
    assert manifest["placeholderCount"] == placeholders["count"]
    assert manifest["preparedAudioCount"] == prepared_audio
    print(f"Validated 18 packs, {total} distinct words/examples, {total} human word recording sources and {total} human sentence recording sources.")
    print(f"Recording source gaps: 0. Prepared audio verified: {prepared_audio}/{total * 2}. Native editorial/listening review remains separate from source and file verification.")


if __name__ == "__main__":
    main()
