# Hibiki

An offline Japanese, Mandarin and French learning app for web and Android. Learn useful
words through complete sentences and expressions recorded by people, reveal their
meanings, and schedule the next review. Audio processing and progress stay on your
device. No account, server API, or generated speech is required.

## The app

**French** includes 124 cards in 17 offline sets. Start with greetings or
try a topic like shopping, travel or family. Sound guides use familiar
English spellings. For example, *bonjour* is **bohn-zhoor**, with the “zh”
sound in “measure”. Hyphens separate beats. For “ü”, round your lips while
saying “ee”. Use the recordings for French vowels, linking and rhythm.

Choose a level or take the vocabulary check. Six optional packs add another
240 cards, each with a separate word and sentence recording. Skip downloads
to start offline. Words and Audio library accept unaccented French.
See [French audio credits](AUDIO_SOURCES.md#french-foundations).

On Japanese Learn, **Meet Suzu** opens the fluffy festival calico beside
today's words. Suzu stands on two legs in a blue happi, head tilted and
paws curled up toward her cheeks. She jumps and kicks one paw forward
when you finish a Japanese session. Reduced motion shows a still pose
on the summary. During a lesson,
choose **Save and exit** to return to Learn. On the web, open
`/#suzu` directly to try the preview even before setup. Move a pointer or drag
a finger to guide Suzu's gaze. Tap, click or press Enter on the character for
a silent festival cheer. Pause freezes the animation and lets you tap between
two still poses. Reduced motion starts paused. The preview works offline and
has no effect on lessons or progress. See [Suzu's art and animation](art/suzu/README.md).

The December 10 follow-up adds safe-area spacing to setup reporting, consistent
practice checkboxes, and phone dialogs that follow the visible keyboard viewport.
Sentence playback brings its graph and any revealed sentence into view. Graph
scrubbing commits once on release; vertical scrolling and cancelled gestures do
not seek. Comparison explanations are collapsed under How scoring works.
Existing Japanese packs also display corrected August/February readings without
reinstallation. The current-slang bundle is tracked in
[its sourced recording brief](content/themed-packs/ja-gen-z-plan.json); licensed
native recordings are still required before it can ship.
The optional Intermediate 1 update replaces the noisy 生活 example; install its
1.1.1 update in Words to hear the new sentence.

For all three languages, setup offers a starting level or a short vocabulary
check. Six levels map to the actual optional packs; reading support, speaking,
prosody, and daily goal are separate preferences. Setup fills the screen with a
centered leaf icon, without the main navigation, enclosing card, numbered step
labels, or extra introductory copy. Download the selected pack and automatically
start its lessons, or use bundled starters offline while retaining the chosen
route. The download page shows the pack, size, optional label, and download/skip
actions; explanations and file installation are under Pack details. Installed
packs hide file installation unless an update is available. A single language
shows Add language outside active cards; two or three active languages show the switch,
including on cards. Routes, paused sessions, and recall schedules survive
reloads/backups.
The check suggests a vocabulary starting point, not a JLPT/HSK score. Existing
profiles remain usable. See [the product proposals](IDEAS.md#november-26-product-requests)
for future contexts, gamification, profiles, and artwork.

- **Learn:** one recommended session, due reviews, and one daily word goal.
- **Words:** browse word sets, search vocabulary/due words, or open Audio library.
- **Progress:** words reviewed, due reviews, completed/recent sessions, and a local
  recording journal with playback, export, deletion, and failed-save recovery.

Cards include a unique complete native sentence where available and word audio
where an isolated recording exists. All 356 bundled cards have their own complete human
sentence or expression recording, with no shared sentence text or playback recordings.
**Show meaning is available without recording.** Speaking
practice is optional and visible inside the card by default. Again, Hard, Good, and Easy
schedule recall independently of acoustic scores. Sessions prioritize due words,
advance through unseen words, and share one word limit. All three languages
retain separate paused sessions across reloads and backups.

Sentence text, reading, and meaning start hidden until explicitly revealed.
Starting out shows the reading with the revealed sentence; I know a little keeps
the reading hidden until requested. Both preserve the word and its reading on
the card front. The pitch/tone panel opens during audio playback,
closes when playback stops unless selecting a section, and can be reopened.
Sentence playback shows the
measured complete sentence contour in all three languages, with a purple playhead
following the audio time and resetting on stop/end. Isolated word playback uses
Japanese accent references, Mandarin dictionary tones or French pronunciation tips.
Cards offer 0.6×, 0.8×, and normal playback speed before and after revealing
meaning. Tap or drag the sentence pitch graph to scrub playback. Choose a section
opens draggable start/end bars on that graph, with keyboard controls and optional
repetition. Sections stay selected when revealing meaning and reset on changing
cards. Words and detailed practice use the same graph controls. Quiet reference
sentences receive a bounded playback boost without changing installed files or
personal recordings.
Browsers that cannot play the prepared audio fall back to the original recording.
The pitch panel appears below the sentence, so listening keeps revealed text in
place. Its explanatory note is available under About this pitch.
Session options persist switches for speaking controls and automatic prosody.
No microphone is requested until the user chooses to record. Successful comparisons
show playful roast comments chosen from 72 lines for low, medium, high, mixed
pitch/pace, and uneven results. Each take keeps its comment during playback and
save retries. Recording errors retain practical guidance; How scoring works
explains that these are delivery estimates, without word recognition.

More practice options opens the detailed audio tools. Playback speed, looping,
recording/importing, and pitch feedback remain. Absolute Hz, time normalization,
past-attempt overlays remain advanced options. There is no separate
studio review queue, attempt/minute goal, library favorite, or filter toolbar.

Audio library is a searchable, paginated list of bundled reference audio and
imports, with explicit All audio and My uploads filters. Repeat recordings live
in Progress. Imports retain
waveform trimming, numeric boundaries, previews, quiet-edge snapping, metadata
editing, and atomic deletion. Trimming preserves the original. Source limits:
40 MB/10 minutes, with a 0.3–30 second selection. Attempt imports: 20 MB/60 seconds.

## Vocabulary and recording sources

**356 bundled words in 45 sets** include 124 Japanese, 108 Mandarin and 124 French.
Japanese and Mandarin each add 100
frequency-ranked entries beyond their original eight starter words/chunks. Every
addition has a gloss, reading aid, original frequency rank/count, dictionary
attribution, and a candidate sentence link. Each sentence is displayed on one
word card only: all 356 words have unique examples. The former 77 gaps now have
new recordings (27 Japanese and 50 Mandarin); `content/missing-word-examples.json`
is empty. Another 16 curated Japanese
verbs, adjectives, and adverbs add useful teaching senses. Three mixed
vocabulary sets combine actions, descriptions, and connecting words in both
languages. Teaching part-of-speech labels describe the selected sense, rather
than every grammatical use. These additions live in `src/mixedVocabulary.ts`.

[Audio-source research](AUDIO_SOURCES.md) compares anime/drama discovery and other
audio APIs. [App size](APP_SIZE.md) explains the per-build payload/growth report.
The [content catalogue](IDEAS.md#content-catalogue) adds 6,160 planning entries
across both languages in Excel and CSV, with source credits and preparation
status. It is separate from the 356 words currently shipped in the app.

[Six level packs each for Japanese, Mandarin and French](content/level-packs/README.md) contain 720 preview
entries in Excel, CSV, and JSON, available through optional downloads in Words. Each has a word,
reading, meaning, teaching part of speech, complete example, and separate audio
provenance. All 1,440 word/sentence recordings are prepared and file-verified;
native editorial/listening review remains pending. The app includes pack metadata;
audio downloads only on request and works offline after installation. With every
pack installed there are 1,019 distinct words, with shared reviews for 57 overlaps.
Each pack now contains 40 words; existing 20-word installations remain playable
until the user updates, preserving their original entries and saved reviews.
See the [optional-pack guide](OPTIONAL_PACKS.md) for downloads, file installation,
removal, backups, hosting, and longer complete sentence recordings.

Japanese and Mandarin frequency selection follows [FrequencyWords / OpenSubtitles 2018](https://github.com/hermitdave/FrequencyWords)
token ranks, constrained to dictionary headwords with suitable licensed native
audio. Punctuation, incomplete tokens, proper names, existing words, and words
without eligible context are skipped. This is a high-frequency expansion, not
ranks 1–100 or a universal frequency curriculum.

Japanese dictionary extracts are the property of the Electronic Dictionary
Research and Development Group, used under the [EDRDG licence](https://www.edrdg.org/edrdg/licence.html)
(CC BY-SA 4.0). Mandarin definitions/readings use [CC-CEDICT](https://cc-cedict.org/editor/editor.php?handler=Download)
(CC BY-SA 4.0). Definitions are shortened/adapted for context; corrections live in
`scripts/frequency-sense-overrides.json`. Derived frequency/dictionary data retain
CC BY-SA 4.0 terms, separately from app code and recordings.

Sentence text/translations come from [Tatoeba](https://tatoeba.org/) and
[ManyThings](https://www.manythings.org/anki/), with individual authors retained
under CC BY 2.0 FR. Added complete recordings are by Mizu (Japanese), GlossaMatik,
and zhoucantd (Mandarin); their profiles identify the respective language as
native. **Their CC BY-NC 4.0 audio requires noncommercial use.** Clips without reuse
terms are excluded. New sentence reading aids are generated from text and are not
verified pronunciation transcripts.

The original 16 starter words and all 124 bundled French words have separate audio.
The 200 frequency additions use full
sentences; no sentence cuts are presented as isolated word audio. Original
provider recordings retain separate terms; no open redistribution licence is
claimed for JapanesePod101/ChineseClass101 material. Commons recordings retain
their individual CC terms. All sources are available in Help and sources/on cards.

The 77 replacement examples add 16 Tatoeba recordings (Mizu and huizi99,
CC BY-NC 4.0), 11 JSUT recordings (personal-use audio terms, separate CC text
terms), and 50 AISHELL-3 recordings (Apache 2.0). These are complete native human
recordings. JSUT/AISHELL English meanings are translated by Hibiki. The current
personal/noncommercial use restrictions still apply. Credits, source transcripts,
speaker evidence, hashes, and processing details are retained in
`source-audio/unique-card-attribution.json` and
`source-audio/unique-card-audio-validation.json`; offline license notices ship in
`public/licenses/`. Card IDs and existing review data are preserved.
`src/card-examples.json` contains the replacement recordings and card assignments.

`src/frequency-pack.json` holds the additional curriculum/clips.
`source-audio/frequency-attribution.json` retains source hashes, dictionary entries,
sentence/translation identities, native-language evidence, and original audio
hashes. `source-audio/frequency-audio-validation.json` records PCM hashes,
durations, and voiced frames. Originals are excluded from the shipped cache.

Reproduce preparation with Python 3 and Node.js 24:

```powershell
python -m pip install -r scripts/content-requirements.txt
python scripts/prepare-frequency-pack.py --download
# With Vite running on localhost:5173:
node scripts/convert-frequency-audio.mjs
# To reproduce the 77 reviewed replacement examples:
python scripts/prepare-unique-card-audio.py
node scripts/convert-card-audio.mjs
npm run format
npm run build
```

Downloads cache under `artifacts/content-cache/`. Running/building the app never
fetches external speech. Existing preparation helpers and original credits remain
in `scripts/` and `source-audio/`.

## Run and check

Use Node.js 24:

```powershell
npm ci
npm run dev
npm run check
npx playwright install webkit
npm run test:all-browsers
```

Builds validate local assets and create `dist/`. Production precaches app chunks,
both analysis workers, every bundled WAV, fonts, and install icons. Offline audio
supports byte ranges. The interface reports readiness/updates. Microphone capture
requires localhost or HTTPS.

Recording/import feedback checks quiet input, signal clipping, and sufficient
detected speech. Quiet or insufficient input asks for another take; a clipped
take includes a warning alongside any comparison. These checks do not certify
noise-free audio or recognize what was said.

Playwright starts development/production servers on strict ports automatically.
`BASE_URL` and `OFFLINE_BASE_URL` can target existing servers. Individual projects:
`test:browser`, `test:mobile`, `test:offline`. Local Chromium uses installed Chrome;
CI installs Chromium and WebKit. Reports/traces/screenshots are ignored under
`playwright-report/`, `test-results/`, and `artifacts/`.

## Storage, feedback, and Android

Use the flag beside Help to report a problem with the current card or page.
Choose text/reading, meaning/translation, audio, page/controls, or another issue,
describe it, and select **Submit issue**. No learner account or email is needed.
Reports include relevant card/page details and reach the maintainer's private
GitHub tracker through a free Cloudflare relay. Drafts survive reloads and failed
delivery; offline drafts can be submitted after reconnecting. Recordings and
learning history are not attached. See [feedback setup and triage](FEEDBACK.md).

Database version 4 keeps audio, analyses, and learning state. Old data and paused
sessions migrate without deletion. Revision checks prevent stale-tab overwrites.
JSON backups validate before an atomic merge and support older backups. Unsaved
takes stay visible, retryable/downloadable, and do not count as durable evidence.
Clearing browser/app data removes local material; export important backups.

Local YIN pitch detection, relative contours, and constrained time alignment
estimate pitch/pace similarity. These heuristics do not recognize words, grade
lexical accuracy, or establish proficiency. Noise/music/overlap affect results.

Pitch shape centers each voice on its own median and allows local timing shifts
within 8% of phrase progress; it does not identify or align syllables. Missing
pitch is excluded from accuracy rather than deducted as a wrong note. A score
requires shared pitch across at least 25% of each phrase and half of each
detected contour. The outer 10% of the phrase has tapered influence, and repeated
alignment of one frame does not count as independent evidence. Pace still uses
trimmed recording durations; the overall estimate is 75% pitch and 25% pace.
Brief pitch spikes become gaps without filling pauses or flattening sustained
changes. The graph shows phrase progress before the timing shifts used by the
score, with semitones relative to each speaker. How scoring works explains this
on the card. Existing recordings, saved progress, and installed packs remain
compatible; new reference analyses use analysis version 4.

Android: [build and install](ANDROID.md). `npm run android:apk` bundles the same
interface, curriculum, audio, fonts, and workers. Physical microphones, Bluetooth,
interruptions, and installation still need hands-on [device checks](DEVICE_TESTING.md).
Browser/bridge simulations do not replace those checks.

Existing private Sites identity remains in `.openai/hosting.json`. Local builds
and GitHub pushes do not publish a hosted deployment.
