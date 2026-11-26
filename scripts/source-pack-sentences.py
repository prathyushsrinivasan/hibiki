"""Resolve editorial selections to exact human-recorded corpus utterances.

Every reference is checked against a downloaded source inventory; search links
and authored but unrecorded scripts can never satisfy this preparation step.
"""
import collections
import json
import pathlib
import runpy
import urllib.parse
import re

ROOT = pathlib.Path(__file__).resolve().parents[1]
CACHE = ROOT / "artifacts/pack-sourcing"
OUT = ROOT / "content/level-packs"
prep = runpy.run_path(str(ROOT / "scripts/create-level-packs.py"))
words = json.loads((CACHE / "planned-words.json").read_text(encoding="utf-8"))
choices = json.loads((OUT / "sentence-source-selections.json").read_text(encoding="utf-8"))
expansion_path = OUT / "expansion-examples.json"
if expansion_path.exists():
    for language, selections in json.loads(expansion_path.read_text(encoding="utf-8")).items():
        choices[language].update(selections)
original = {(w["language"], w["text"]): w for path in OUT.glob("*.json") if path.name.startswith(("ja-", "zh-")) for w in json.loads(path.read_text(encoding="utf-8"))["entries"]}
app = {clip["id"]: clip for clip in json.loads((CACHE / "app-clips.json").read_text(encoding="utf-8"))["clips"]}
evidence = {}
native_index = json.loads((CACHE / "native-sentences.json").read_text(encoding="utf-8")) if (CACHE / "native-sentences.json").exists() else {}
native_audio = {str(audio["audioId"]): audio for rows in native_index.values() for row in rows for audio in row.get("audio", [])}
native_pairs = {}
for filename in ("frequency-attribution.json", "unique-card-attribution.json"):
    for row in json.loads((ROOT / "source-audio" / filename).read_text(encoding="utf-8"))["entries"]:
        evidence[row["clipId"]] = row
kokoro = {s["id"]: s for s in json.loads((CACHE / "kokoro-sentences.json").read_text(encoding="utf-8"))}
fleurs = json.loads((CACHE / "fleurs-sentences.json").read_text(encoding="utf-8"))
aishell = {}
for line in (ROOT / "artifacts/content-cache/aishell-full-content").read_text(encoding="utf-8").splitlines():
    filename, transcript = line.split("\t")
    units = transcript.split()
    aishell[filename[:-4]] = {"text": "".join(units[::2]), "sourceUnits": units[::2], "sourcePinyin": units[1::2], "sourceTranscript": transcript}
selected, errors = {}, []
used = {"ja": set(), "zh": set()}
for word in words:
    lang, text = word["language"], word["text"]
    choice = choices[lang].get(text)
    existing = original.get((lang, text), {}).get("example")
    if not choice and existing and existing.get("audio"):
        sentence = {**existing}
        sentence["audio"] = {**sentence["audio"], "language": lang, "voiceType": "human"}
        sentence["audio"]["licenseUrl"] = "https://creativecommons.org/licenses/" + ("by-nc" if "NC" in sentence["audio"]["license"] else "by-sa" if "SA" in sentence["audio"]["license"] else "by") + "/4.0/"
    elif choice:
        provider, source_id = choice[:2]
        meaning = choice[2] if len(choice) > 2 else None
        if provider == "fleurs":
            candidates = [s for s in fleurs[lang] if s["id"] == source_id]
            if not candidates:
                errors.append(f"Missing FLEURS ID {lang} {text}: {source_id}")
                continue
            previous_filename = existing.get("audio", {}).get("filename") if existing else None
            source = sorted(candidates, key=lambda s: (s["filename"] != previous_filename, s["split"] != "dev", s["split"] != "test", s["filename"]))[0]
            sentence = {"text": source["text"], "meaning": meaning or source["meaning"], "source": source["source"], "sourceSentenceId": source_id, "author": source["author"], "textLicense": "CC BY 4.0", "textLicenseUrl": source["licenseUrl"], "translationAuthor": "FLORES / FLEURS parallel English source", "translationStatus": "parallel English reference; compare source translations in native review", "audio": {**source, "language": lang, "voiceType": "human", "status": "Exact filename, sentence ID, transcript, licence, and split verified in official FLEURS index", "downloadUrl": source["archiveUrl"], "downloadKind": "tar.gz archive; extract archiveMember before playback"}}
        elif provider == "tatoeba":
            source = next(s for s in native_index["jpn" if lang == "ja" else "cmn"] if s["id"] == source_id)
            audio = sorted(source["audio"], key=lambda a: ("NC" in a["license"], a["audioId"]))[0]
            if lang not in native_pairs:
                native_pairs[lang] = {s["sourceSentenceId"]: s for s in prep["sentence_candidates"](lang)}
            pair = native_pairs[lang].get(source_id, {})
            license = audio["license"]
            version = re.search(r"\d\.\d", license).group() if re.search(r"\d\.\d", license) else "4.0"
            subtype = "by-nc" if "NC" in license else "by-sa" if "SA" in license else "by"
            sentence = {"text": source["text"], "meaning": meaning or pair.get("meaning"), "sourceSentenceId": source_id, "source": f"https://tatoeba.org/en/sentences/show/{source_id}", "author": pair.get("author", "Tatoeba sentence contributors; see linked sentence history"), "textLicense": "CC BY 2.0 FR", "textLicenseUrl": "https://creativecommons.org/licenses/by/2.0/fr/", "translationAuthor": pair.get("translationAuthor") if pair.get("meaning") == meaning else "Hibiki", "translationStatus": "Tatoeba parallel translation" if pair.get("meaning") == meaning else "Hibiki translation; editorial review pending", "audio": {"provider": "Tatoeba", "language": lang, "voiceType": "human", "audioId": audio["audioId"], "author": audio["author"], "source": f"https://tatoeba.org/en/audio/show/{audio['audioId']}", "license": license, "licenseUrl": f"https://creativecommons.org/licenses/{subtype}/{version}/", "downloadUrl": f"https://tatoeba.org/audio/download/{audio['audioId']}", "nativeSpeakerEvidence": audio["nativeEvidence"], "status": "Exact recorded sentence, credited native speaker, transcript, and explicit reuse terms verified in Tatoeba source indexes"}}
        elif provider == "kokoro":
            source = kokoro.get(source_id)
            if not source:
                errors.append(f"Missing Kokoro region {text}: {source_id}")
                continue
            sentence = {"text": source["text"], "meaning": meaning, "source": source["textSource"], "author": source["book"], "textLicense": "Public domain Japanese original", "translationAuthor": "Hibiki", "translationStatus": "Hibiki translation; editorial review pending", "style": "literary narration; historical wording/spellings retained", "audio": {**source, "language": lang, "voiceType": "human", "author": "LibriVox Japanese reader; book-specific credits at source page", "status": "Complete sentence region and exact chapter/sample boundaries located in Kokoro alignment index", "downloadKind": "chapter audio; use startSample/endSample to prepare the complete sentence excerpt"}}
        elif provider == "aishell":
            source = aishell.get(source_id)
            if not source:
                errors.append(f"Missing AISHELL utterance {text}: {source_id}")
                continue
            speaker = source_id[:7]
            sentence = {"text": source["text"], "meaning": meaning, "source": "https://www.openslr.org/93/", "sourceSentenceId": source_id, "author": "Beijing Shell Shell Technology Co., Ltd.", "textLicense": "Apache-2.0", "textLicenseUrl": "https://www.apache.org/licenses/LICENSE-2.0", "translationAuthor": "Hibiki", "translationStatus": "Hibiki translation; editorial review pending", "audio": {**source, "id": source_id, "provider": "AISHELL-3", "language": lang, "voiceType": "human", "author": "AISHELL-3 native Mandarin speaker " + speaker, "source": "https://www.openslr.org/93/", "license": "Apache-2.0", "licenseUrl": "https://www.apache.org/licenses/LICENSE-2.0", "nativeSpeakerEvidence": "Official corpus describes 218 native Mandarin speakers; speaker ID retained", "downloadUrl": f"https://huggingface.co/datasets/shenyunhang/AISHELL-3/resolve/main/train/wav/{speaker}/{source_id}.wav", "status": "Exact complete recorded utterance and original character/pinyin transcript located in AISHELL-3 index"}}
        elif provider == "app":
            clip = app[source_id]
            if not clip["license"].startswith(("CC BY", "Apache")):
                errors.append("Clip has restricted provider terms: " + source_id)
                continue
            audit = evidence.get(source_id, {})
            download_url = audit.get("downloadUrl")
            if not download_url:
                errors.append("No original source download URL: " + source_id)
                continue
            sentence = {"text": clip["text"], "meaning": meaning or clip["meaning"], "reading": clip["reading"], "source": clip["source"], "author": clip.get("textAuthor", clip["author"]), "textLicense": clip.get("textLicense", clip["license"]), "translationAuthor": "See existing Hibiki source attribution", "audio": {"provider": "AISHELL-3" if "aishell" in source_id else "Tatoeba", "id": source_id, "language": lang, "voiceType": "human", "author": clip["author"], "source": clip["source"], "license": clip["license"], "licenseUrl": clip["licenseUrl"], "downloadUrl": download_url, "cachedOriginal": "public" + clip["url"], "originalSha256": audit.get("audioSha256"), "speakerEvidence": audit.get("speakerEvidence"), "status": "Existing attributed complete recording; original source and local WAV retained"}}
        else:
            errors.append("Unknown provider " + provider)
            continue
    else:
        errors.append("No recorded sentence chosen: " + lang + " " + text)
        continue
    if not sentence.get("meaning"):
        errors.append("Missing translation: " + lang + " " + text)
    if sentence["text"] in used[lang]:
        errors.append("Duplicate complete sentence: " + lang + " " + text)
    used[lang].add(sentence["text"])
    sentence.setdefault("reading", prep["helpers"]["sentence_reading"](sentence["text"], lang))
    sentence["readingStatus"] = "Generated reading aid; verify against the located human recording"
    sentence["reviewStatus"] = "Recorded source located; native editorial/listening review still required"
    if sentence["audio"].get("provider") == "Tatoeba":
        audio_id = sentence["audio"]["downloadUrl"].rstrip("/").rsplit("/", 1)[-1]
        speaker = native_audio.get(audio_id)
        if speaker and speaker["author"] == sentence["audio"]["author"]:
            sentence["audio"]["nativeSpeakerEvidence"] = speaker.get("nativeEvidence", "Speaker language remains unverified")
        for clip_id, audit in evidence.items():
            url = audit.get("downloadUrl", "")
            if "tatoeba.org" in url and url.rstrip("/").rsplit("/", 1)[-1] == audio_id:
                sentence["audio"]["cachedOriginal"] = "public" + app[clip_id]["url"]
                break
    selected[word["id"]] = {"language": lang, "word": text, **sentence}
path = OUT / "sentence-recording-sources.json"
path.write_text(json.dumps(selected, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("Located", len(selected), "recorded sentence sources", dict(collections.Counter(s["audio"].get("provider", "Tatoeba") for s in selected.values())), flush=True)
for error in errors:
    print("FIX:", error, flush=True)
if errors:
    raise SystemExit(1)
