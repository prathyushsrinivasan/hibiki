# Six vocabulary levels

December 10 correction for learner report #19: Japanese Intermediate 1 archive
version 1.1.1 replaces the noisy 生活 example with ドイツでの生活はどう？ by yomi
(CC BY-NC 4.0 audio; tommy_san text under CC BY 2.0 FR; Hibiki translation).
The lexical ID and separate isolated-word recording are retained. Other archives
remain 1.1.0 under the immutable `packs-v1.1.1` snapshot. The original FLEURS
provenance, hashes, and the replacement's validation are retained in
`feedback-corrections.json`. Quiet-frame energy is substantially lower; this
signal check does not certify intelligibility or physical-phone playback.

The application also corrects calendar-month reading aids in 決める and 検証する,
including older installed metadata. Source reading aids remain available for
audit; the app catalogue builder applies the correction and future sentence
preparation keeps numeric month readings intact. See the [pack guide](../../docs/OPTIONAL_PACKS.md).

Updated December 14, 2026. All 18 packs are available as optional
downloads in Words. The app ships metadata. Audio downloads on request
and works offline after installation. See the
[integration guide](../../docs/OPTIONAL_PACKS.md).

[The workbook](hibiki-level-packs.xlsx) contains six levels each for
Japanese, Mandarin and French, with 40 words per level (720 total).
Levels are editorial teaching groups. French includes English-style
sound guides, usage notes and human word and sentence recordings.
See [French sources](../../docs/AUDIO_SOURCES.md#french-expansion).
Edit French entries in the six source JSON files. The export script
preserves them during refresh and regenerates the inventory, CSV and
workbook alongside the dictionary-based Japanese and Mandarin levels.

## Current completion and review

All **720 isolated-word and 720 sentence recording sources** are referenced,
with source URLs, authors, licences, transcripts, and archive/excerpt information
where needed. All 1,440 local clips are prepared and file-verified for release.

| Audio | Prepared and file-verified | Explicit placeholders |
|---|---:|---:|
| Isolated words | 720 | 0 |
| Complete sentences | 720 | 0 |
| Total | 1,440 | 0 |

The earlier 20-word-pack handoff contained 116 explicit placeholders: 79 isolated words and
37 sentences. Those recordings are now prepared from the retained human sources,
and [placeholders.json](placeholders.json) is empty. No vocabulary or examples
were replaced during this continuation. Future missing, corrupt, or changed
recordings are exported as `placeholder: true`, with no local playback path and
a preparation note. A future importer must keep such entries unavailable until
their actual recordings are prepared and verified.

Prepared AAC files are under `audio/`, with exact byte counts in the manifest, duration,
signal checks, source/prepared hashes, and local paths in the validation ledgers.
Checks establish decoding, duration, and signal presence; they do not certify
native pronunciation, exact acoustic alignment, reading aids, or translation
quality. The release validates prepared recordings against their source and audio hashes;
complete source durations are preserved. Strict `--require-audio` validation
passes. Native editorial/listening review remains outstanding for the packs.

## Content and changes

JSON/CSV exports contain stable lexical IDs, word readings/meanings, teaching
parts of speech, complete examples with readings/translations, and separate
word/sentence provenance. Mandarin entries include numeric pinyin and tones.
Word IDs do not depend on level. The generated app catalogue maps overlapping
words to their existing learning identities, sharing recall without deleting or
rewriting saved events. With every pack installed, 57 overlaps share reviews and
the vocabulary browser shows 1,019 distinct available words;
all 720 pack entries retain their own examples and audio.

Five Japanese examples were corrected during text review: 人 now uses the reading
ひと, 家 refers to a house, 本 refers to a book, 聞く means listening, and いつも
means always/as usual. Intermediate and advanced complete sentences are retained,
including longer intermediate and advanced examples. These corrections and file
checks do not substitute for native listening review.

In the earlier 1.0.1 release, fourteen sentences were replaced to avoid sharing examples with
other bundled words. The expanded installed vocabulary also has unique sentence
ownership. A PCM WAV compatibility edition is prepared for each level; the app
selects it only when its AAC decoding probe fails. These optional containers live
under `compatibility/` and remain outside both the app shell and APK.

Version 1.1.0 adds 20 entries to every pack, retaining each original entry's order,
identity, reading, meaning, example, and recording. The additions are recorded in
`expansion-selections.json`, `expansion-glosses.json`, and `expansion-examples.json`.
Existing 20-word installations remain usable until an explicit update succeeds;
uninstalled additional words stay out of lessons. See `release.json` for the
archive version, entry count, and bounded maximum installation size.

The user authorized replacements only for recording gaps. The 54 replacements
are recorded in [recording-gap-replacements.json](recording-gap-replacements.json);
[original-selections.json](original-selections.json) preserves the original list.
Existing app vocabulary and review data are unchanged. Historical unrecorded
scripts in `authored-examples.json` are retained as planning history, not used to
claim a recorded source.

## Sources and terms

- Vocabulary/readings: JMdict / James William Breen and EDRDG under the
  [EDRDG licence](https://www.edrdg.org/edrdg/licence.html), and
  [CC-CEDICT](https://cc-cedict.org/editor/editor.php?handler=Download) contributors
  / MDBG, CC BY-SA 4.0. Teaching glosses select or adapt a dictionary sense.
- Isolated speech: [Tofugu / WaniKani](https://github.com/tofugu/japanese-vocabulary-pronunciation-audio)
  (CC BY-SA 4.0), [Kanji alive](https://github.com/kanjialive/kanji-data-media)
  (CC BY 4.0), and individually licensed Wikimedia Commons recordings. Published
  Commons MP3 derivatives are preferred where available; original file links and
  licence metadata are retained in `provenance/`.
- Sentences: [Tatoeba](https://tatoeba.org/en/downloads),
  [Google FLEURS](https://huggingface.co/datasets/google/fleurs) (CC BY 4.0),
  [AISHELL-3](https://www.openslr.org/93/) (Apache-2.0), and
  [Kokoro Speech Dataset](https://github.com/kaiidams/Kokoro-Speech-Dataset)
  alignments of [LibriVox](https://librivox.org/pages/public-domain/) human
  recordings of public-domain Japanese literature. Literary examples retain
  historical wording. Book links and chapter/sample boundaries identify excerpts.
- Tatoeba recordings retain their individual audio terms, including
  noncommercial restrictions. Public access does not remove those restrictions;
  commercial distribution needs replacements or separate permission for affected
  clips. Sentence text/translation credits are separate from audio credits.
- FLEURS uses its parallel English reference. Other new corpus meanings are
  Hibiki translations and still need editorial review. Generated reading aids
  are not verified pronunciation transcripts.

The source catalogues, validation ledgers, and [manifest.json](manifest.json)
retain provenance and hashes. Large preparation downloads stay in ignored
`artifacts/`; they are not committed or included in the APK. No generated speech
or word cuts from sentence recordings are substituted for isolated words.

## Resume preparation

Install `scripts/pack-source-requirements.txt` if needed. Audio preparation uses
the checked-in recording sources and downloads cached under
`artifacts/pack-sourcing/`. Refreshing the audio exports preserves the existing
vocabulary, examples, stable IDs, and dictionary/corpus snapshot hashes; it does
not require the previous machine's dictionary/corpus cache. No network work runs
when building the app.

```powershell
# Optional: complete remaining source downloads and archive extraction first.
python scripts/download-fleurs-pack-audio.py --selected
python scripts/extract-fleurs-pack-clips.py
python scripts/verify-pack-audio.py --words
python scripts/verify-pack-audio.py
# Regenerate exports and verify prepared clips plus explicit placeholders:
python scripts/create-level-packs.py --refresh-audio
python scripts/validate-level-packs.py
# Require every clip to be prepared before a playable release:
python scripts/validate-level-packs.py --require-audio
# Offline regression checks for preparation and export refresh:
python -m unittest discover -s tests -p test_pack_preparation.py
```

Archive downloads resume partial files and verify the full SHA-256 before
extraction. They use bounded parallel range requests; add `--connections 1` if
the host does not support ranges. Audio preparation reuses only verified local
files whose selected source still matches, and checkpoints progress after each
result. Add `--force` to reprepare verified files. Missing, corrupt, or changed
recordings remain explicit placeholders when refreshing exports.

To rebuild the vocabulary selections themselves, use
`python scripts/create-level-packs.py` without `--refresh-audio`; that full rebuild
requires `artifacts/content-cache/` dictionary/corpus snapshots and the research
indexes described above.

Edit source selections/overrides before regenerating; CSV/Excel changes do not
merge back automatically. Source research/indexing helpers remain in `scripts/`.
See [DOWNLOADS.md](DOWNLOADS.md) for the proposed optional GitHub download design.
