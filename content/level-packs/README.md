# Six vocabulary levels

Prepared November 25, 2026. These packs stay **outside the app bundle**. They do
not add vocabulary, downloads, or audio to the installed app.

Open [hibiki-level-packs.xlsx](hibiki-level-packs.xlsx) for twelve sheets: six
levels each for Japanese and Mandarin, with 20 words per level (240 total).
Each level mixes nouns, verbs, adjectives, and adverbs/modifiers. Temporal nouns
used adverbially are labelled separately. Levels are editorial, not certified
JLPT/HSK mappings.

## Current completion and review

All **240 isolated-word and 240 sentence recording sources** are referenced,
with source URLs, authors, licences, transcripts, and archive/excerpt information
where needed. All 480 local clips are now prepared and file-verified.

| Audio | Prepared and file-verified | Explicit placeholders |
|---|---:|---:|
| Isolated words | 240 | 0 |
| Complete sentences | 240 | 0 |
| Total | 480 | 0 |

The previous handoff contained 116 explicit placeholders: 79 isolated words and
37 sentences. Those recordings are now prepared from the retained human sources,
and [placeholders.json](placeholders.json) is empty. No vocabulary or examples
were replaced during this continuation. Future missing, corrupt, or changed
recordings are exported as `placeholder: true`, with no local playback path and
a preparation note. A future importer must keep such entries unavailable until
their actual recordings are prepared and verified.

Prepared AAC files are under `audio/` (8,501,320 bytes; 8.11 MiB total), with duration,
signal checks, source/prepared hashes, and local paths in the validation ledgers.
Checks establish decoding, duration, and signal presence; they do not certify
native pronunciation, exact acoustic alignment, reading aids, or translation
quality. All 480 prepared AAC files also pass an independent decode/signal check,
with source duration preserved within 43 ms. Strict `--require-audio` validation
passes. Native editorial/listening review remains outstanding for the packs.

## Content and changes

JSON/CSV exports contain stable lexical IDs, word readings/meanings, teaching
parts of speech, complete examples with readings/translations, and separate
word/sentence provenance. Mandarin entries include numeric pinyin and tones.
Word IDs do not depend on level; existing app IDs still need an alias map if
packs are integrated later.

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
