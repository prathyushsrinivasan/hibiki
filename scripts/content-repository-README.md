# Hibiki optional content

Eighteen optional Japanese, Mandarin and French vocabulary packs for Hibiki: Beginner 1/2,
Intermediate 1/2, and Advanced 1/2 in each language. Each pack contains 40 entries,
40 isolated human word recordings, and 40 complete human sentence recordings.
Longer intermediate/advanced examples are preserved in full.

This repository contains content only. Hibiki application source is maintained
separately and is not published here.

## Japanese collections

Hibiki 1.6.0 adds Gen Z & slang (four phrases) and Anime dialogue (six).
Open Japanese Words → Word packs to download them. Each card plays a complete
human sentence. The two WAV packs and `theme-catalogue.json` are pinned to
`themes-v1.0.0`. See `ja-gen-z.json` and `ja-anime.json` for credits and hashes.
The four recent slang reading notes in the app are text only.

## Use

In Hibiki, open Words → Optional vocabulary packs and download a level. It becomes
available in Word sets and works offline once installed. Alternatively download
the corresponding `.hibikipack` file from the `packs-v1.2.0` release and choose
Install from file. These archives require the updated Hibiki app catalogue that
includes the 40-word packs.
The app checks actual AAC decoding support and selects a PCM WAV edition when
needed. For manual transfer to a browser without AAC, choose `-wav.hibikipack`.

Downloads are pinned to the `packs-v1.2.0` Git tag. Japanese Intermediate 1 is
version 1.1.1, replacing the noisy 生活 sentence with a shorter recording by yomi;
the other Japanese and Mandarin packs retain their existing 1.1.0 bytes.
French adds six 1.1.0 archives and matching WAV editions. The app also corrects the August
and February reading aids without requiring a download. Published files are immutable;
future versions use a new tag and matching app catalogue. `catalogue.json` gives
actual archive sizes, SHA-256 hashes, file indexes, and playback metadata. The
eighteen language/level JSON files retain full individual recording, dictionary,
text, and translation provenance. They are the source export revision, which is
versioned separately from the installable archive format.
The earlier `packs-v1` and `packs-v1.0.1` previews remain available for existing
installations. Current apps offer the explicit 1.1.0 update while preserving
saved reviews. Each pack retains its original 20 entries in their original order;
the additional 20 unlock only after the update succeeds.

## Review status

All 1,440 recordings are checked for decoding, duration, signal,
and matching hashes. Text review corrected five Japanese examples that previously
matched the wrong sense or reading. Fourteen additional examples were replaced
to preserve unique sentence ownership in the earlier release. The expansion
also uses distinct sentence examples for its additional words.
These are **preview packs**: native editorial
and listening review is still pending. The levels are teaching groupings, not
certified JLPT or HSK levels. Reading aids may need contextual corrections.

## Attribution and terms

There is no single licence covering every recording. Read `NOTICE.md` and each
entry's separate source/author/licence fields. Some Tatoeba audio is CC BY-NC 4.0
and must remain noncommercial. Dictionary derivatives retain CC BY-SA 4.0 terms.
Public access does not remove individual licence conditions.

Audio is human recorded; no generated speech is used. Prepared files are mono
AAC-LC (16 kHz French, 24 kHz Japanese and Mandarin) at 48 kbps, with optional mono 16 kHz PCM WAV compatibility editions.
Complete isolated words and complete sentence regions
are used; words are not cut from sentence recordings. Original masters remain
with their named providers; source hashes and excerpt boundaries are retained.
