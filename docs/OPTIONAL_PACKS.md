# Optional vocabulary packs

## Change your level or study one set

On Learn or Words, tap **Change level** beside the current level. Choose
the new level for this language, download it if needed and tap **Use
Beginner 2** (or the level you chose). Beginner 1 is ready offline.
The daily goal and reading preferences stay the same. Due reviews still
come first. Cancelling keeps the previous level and any completed download.

To practise one set without changing your level, open **Browse words**.
Tap an installed set's title or **Study set**. In **Word packs**, a title
shows sample words before download. After download, you can study directly
from the same pack. Manual practice includes reviews from that set only.

Opening the same paused set resumes it. To start another set, confirm
**Switch and study**. Switching sets or confirming a level change ends
the current lesson in that language. Ratings and recordings stay saved.
Cancel to keep your place.

## Japanese collections

In Japanese **Words → Word packs**, choose **Gen Z & slang** for four
conversational expressions or **Anime dialogue** for six lines with scene
notes. The latter uses independently recorded dialogue. Each card plays
one full human sentence and supports pitch, optional speaking, recall and
reviews. These cards have sentence audio only. Both small WAV
archives work offline. The four Gen Z reading notes can also be opened before
downloading. These recent terms have written examples only.

[themes-v1.0.0](https://github.com/prathyushsrinivasan/hibiki-content/tree/themes-v1.0.0)
pins the two downloads and the separate theme catalogue. Their source metadata
and full WAVs live under `content/themed-packs/`. Run `npm run packs:build`
to reproduce both archives alongside the regular levels. Theme packs use
one WAV per entry, while level packs still require both recordings per entry.
The installer verifies each archive and each recording against the matching
catalogue. The APK and offline web shell exclude downloaded media.

## Level packs

December 10 reading correction: the app fixes the generated numeric-month aid
in 決める (8月 → hachigatsu) and 検証する (2月 → nigatsu), including metadata
retained by older installations. Verified archive bytes, hashes, versions, and
audio remain unchanged; no pack reinstallation is needed. The builder applies
the same correction to new catalogues. The preparation helper now preserves
numeric calendar months as whole readings, including irregular April/July/September.
Other generated number/counter readings still need contextual listening review.

The `packs-v1.1.1` snapshot also contains Japanese Intermediate 1 version 1.1.1.
Its 生活 card now uses the complete 2.45-second human recording
ドイツでの生活はどう？, replacing the reported noisy FLEURS example. In Words,
choose **Update Intermediate 1** to receive it. Other packs remain version 1.1.0.
An existing installation keeps playing until the verified update commits; reviews
and personal recordings retain their word identities. Previous sentence provenance
and validation remain in `content/level-packs/feedback-corrections.json`.

Words → Optional vocabulary packs offers Beginner 1/2, Intermediate 1/2, and
Advanced 1/2 for Japanese, Mandarin and French. Each of the 18 packs
contains 40 entries and 80 separate human recordings. That makes 720
entries and 1,440 recordings. Complete intermediate and advanced examples
can be longer.

The 356 bundled words are available in Beginner 1 without downloading. Optional packs
add 663 distinct words (57 overlap bundled vocabulary), for 1,019 distinct
words with every pack installed. French adds 240 distinct words on top of
124 bundled words. The `packs-v1.2.0` snapshot adds the six French packs
and keeps all Japanese and Mandarin archive bytes unchanged.

Overlaps share recall scheduling through an explicit alias map; existing events
and word IDs are preserved. Optional sets retain their own words and examples.

## Starting-pack setup

Setup presents the selected pack's name, size, and **Optional download** label.
Downloading the pack opens learning. In Beginner 1, **Use bundled starter
for now** starts offline. Beginner 1 introduces the bundled words in order
before moving on to the downloaded levels. Older profiles with no selected
level keep this behavior.

From Beginner 2 through Advanced 2, **Download later** saves the level.
Learn offers the missing pack when there is no session or review waiting.
After installation, new words start at the chosen level. Words lists
installed sets and excludes the bundled starter. Reviews for bundled-only
words return when you switch back to Beginner 1. Words shared with an
installed pack keep their review schedule. A previously paused lesson can
still be finished, or choose **Words → End session** to leave it.

Use Words to study any installed set. Explanations and
manual installation are under **Pack details**. In Words, installed packs hide
**Install from file**; **Update from file** is available when an update is needed.
Download failures and cancellation leave existing installed audio and reviews
available.

## Install and use

Select Download beside a level. The app shows exact size, progress, cancellation,
and errors with retry. A successful install adds the set to Word sets and its
vocabulary to All words. The full cards support word/sentence playback, measured
pitch, optional recording, ratings, paused sessions, journal entries, and backups.
Installed content works offline after restarting the web app or Android app.

The 1.1.0 content release expands every level from 20 to 40 words. Existing
20-word downloads remain playable until an explicit update succeeds. Only their
installed words enter lessons or appear in downloaded-set previews; updating
unlocks the extra 20 words without resetting reviews or paused lessons. The
original 20 entries keep their order, IDs, readings, meanings, examples, and audio.

Install from file accepts the matching `.hibikipack` archive, including on
Android's file picker. It is useful for offline transfer or restricted networks.
The app rejects unsupported versions, altered bytes, and incomplete media. An
embedded silent probe checks actual AAC decoding without a network request or
microphone. Engines without AAC automatically use the larger PCM WAV edition;
the displayed download size changes accordingly. For file installation in those
browsers, choose the `-wav.hibikipack` edition.

Removal deletes downloaded audio only. Recall events and personal recordings
remain in the main learning database. Finish or end a paused session before
removing the pack it needs. A restored session whose pack is missing waits for
reinstallation. Optional media is not duplicated into JSON learning backups;
reinstall it after restoring. Another open tab refreshes installed content when
packs change. Browser/app data clearing still removes local data.

## Hosting and versions

Public content repository: `prathyushsrinivasan/hibiki-content`. App source stays
private. Versioned archives and full per-recording source JSON are published
separately. The updated app catalogue uses the `packs-v1.2.0` Git tag on `raw.githubusercontent.com` for
anonymous CORS-enabled downloads; matching GitHub Release assets provide manual
downloads. No personal token is embedded in the application.

The app's catalogue pins expected bytes, SHA-256, schema, pack version, and every
audio hash. Changing a published file cannot silently change installed content.
The initial `packs-v1` preview remains immutable. Version 1.0.1 replaces fourteen
sentences that collided with bundled word examples and adds compatible audio
editions, keeping one sentence per distinct word across the installed vocabulary.
The 1.1.0 release adds 20 words and their separate recordings to each pack. The
older tags remain immutable and available to older app builds. A future content
version ships with an updated app catalogue and a new immutable
tag. Updates are explicit; the prior verified archive stays installed until the
replacement transaction succeeds. `VITE_PACK_BASE_URL` can select a different
HTTPS host at build time; it must serve these exact versioned bytes with CORS.

Each archive is bounded below 16 MiB and contains `HBPK0001`, a little-endian
32-bit JSON header length, its manifest, and concatenated AAC or WAV files. No paths are
extracted. Downloads stream into a bounded single-pack buffer. Verification
precedes one atomic IndexedDB transaction in the separate `hibiki-packs` database.
Both web and Android persist the exact verified media and play local Blob URLs;
workers analyze those same bytes. Packs are excluded from service-worker shell
precache and APK assets. Android initially includes metadata, not optional audio.

## Reproduce

```powershell
python scripts/validate-level-packs.py --require-audio
npm run packs:build
npm run check
npm run test:all-browsers
```

`packs:build` verifies all source AAC hashes and the prepared WAV editions,
produces eighteen AAC and eighteen compatible WAV archives plus
catalogue/source JSON under `artifacts/optional-packs/`, and regenerates
`src/optional-pack-catalogue.json`. It does not download audio or publish anything.
Only the selected edition downloads. `release.json` can pin a patch version for
an individual pack; unchanged packs retain their existing archive bytes. Use
`python scripts/prepare-pack-compatibility.py --pack ja-intermediate-1` to rebuild
only that pack's WAV edition after a source correction. JSON exports use the
CRLF representation pinned by `.gitattributes`, so inventory hashes agree across
Windows and CI. Exact sizes are recorded in the generated
catalogue and shown before download. These files
are excluded from the production app shell and APK. To regenerate WAV editions
after changing AAC sources, run `python scripts/prepare-pack-compatibility.py`
with FFmpeg (or the preparation environment's `imageio_ffmpeg`) available.
Publish only the generated content artifacts and notices, never source caches or
the private app repository. See each entry's separate audio, dictionary, text,
and translation attribution; some audio permits noncommercial use only.

All 1,440 files must pass preparation and verification before building the release.
They remain preview content:
native listening/editorial review and physical-phone acceptance remain pending.
The Windows WebKit test runtime has no Web Audio decoder; its checks cover PCM
decoding, full-sentence comparison, layouts, and storage. Actual playback is
verified in Chromium and the production offline build, and still needs the
physical iPhone/Safari and Android checks in `DEVICE_TESTING.md`.
