# Hibiki

Learn Japanese, Mandarin, and French offline on Android or the web. Listen to
a word in a complete sentence or expression, reveal its meaning, and decide
when to review it. People recorded every example. You can study without an
account or microphone, and your recordings and progress stay on your device.

**[Download the latest Android debug APK](https://github.com/prathyushsrinivasan/hibiki/releases/latest/download/hibiki-debug.apk)**
· [Release notes and checksum](https://github.com/prathyushsrinivasan/hibiki/releases/latest)
· [Run locally](#run-and-check)
· [Project status](STATUS.md)

## Start learning

Pick a language and a starting level, or take a short vocabulary check for a
recommendation. Set a daily word goal and choose how much reading help you
want. You can skip the download and start with the bundled words. Hibiki
remembers your chosen level.

- **Learn** starts with due reviews, then introduces new words up to your
  session limit. Use **Save and exit** to pause. Each language keeps its own
  place, so you can switch languages without losing a session.
- **Words** lets you browse sets, search vocabulary, install packs, and open
  the Audio library. French searches work with or without accents.
- **Progress** shows recent sessions, due reviews, and a recording
  journal where you can replay, export, or delete your attempts.

On a card, listen first. Reveal the sentence, reading, and meaning when
you're ready. Rate your recall with **Again**, **Hard**, **Good**, or **Easy**.
That rating schedules the next review independently of any speaking score.

In Japanese, open **Meet Suzu** on Learn to preview the festival cat who
cheers at the end of a session. See [Suzu’s art and animation](art/suzu/README.md).

## Vocabulary and recordings

Hibiki includes **356 words in 45 sets**. Every bundled card has a unique
recorded example. Some cards also have a separate recording of the word.

| Language | Bundled words | Optional packs | Pronunciation help |
| --- | ---: | ---: | --- |
| Japanese | 124 | 6 × 40 words | Readings and pitch accent |
| Mandarin | 108 | 6 × 40 words | Pinyin and tones |
| French | 124 | 6 × 40 words | English-style sound guides |

French has 17 bundled sets covering topics like greetings, shopping, family,
and travel. For example, *bonjour* sounds roughly like **bohn-zhoor**. Say
“zh” like the “s” in “measure”. Hyphens separate beats. For “ü”, round your
lips while saying “ee”. Listen to the recording for the vowels and rhythm.

Under **Words → Optional vocabulary packs**, choose from Beginner 1 through
Advanced 2. Each entry has separate word and sentence recordings. Packs
download only on request and work offline once installed. With all 18 packs
installed, you get **1,019 distinct words**. The 57 words that overlap with
bundled sets share their review history.

See the [pack guide](OPTIONAL_PACKS.md) for installation, updates, and removal,
or browse the [level catalogues](content/level-packs/README.md). Pack files
have passed automated checks. Native speakers still need to review the audio
and text.

## Listening and speaking

Slow playback to 0.8× or 0.6×. Tap or drag on the sentence pitch graph to
jump to a sound. To repeat a tricky phrase, select **Choose a section**,
adjust the start and end markers, and turn on repetition.

Recording is optional. Hibiki asks for microphone access only when you
choose to record. On the web, recording requires HTTPS or localhost.
**More practice options** lets you import audio and compare earlier attempts.
You can also trim a clip in the Audio library while keeping the original.

Hibiki compares pitch and pace on your device. The score estimates how
closely your delivery follows the recording. It cannot tell which words you
said or assess fluency. Noise, music, and overlapping voices can affect the
result. Open **How scoring works** on a card for details.

## Backups and feedback

Before clearing app data or uninstalling, go to **Progress → Backup and
settings → Export backup**. Save the JSON file outside Hibiki. Use **Restore
backup** to recover progress and recordings, then reinstall optional packs
separately. If a recording fails to save, retry or download it before leaving.

Use the flag beside Help to report a problem. **Reports appear in public
[GitHub issues](https://github.com/prathyushsrinivasan/hibiki/issues).**
Leave out personal details. The preview shows which card and page details
will be sent. Recordings and learning history stay on your device. Drafts
saved offline can be submitted after reconnecting.
See the [feedback guide](FEEDBACK.md) for setup and triage.

## Run and check

Use Node.js 24. Install dependencies and start the web app.

```powershell
npm ci
npm run dev
```

Run the checks in a separate terminal.

```powershell
npm run check
npx playwright install webkit
npm run test:all-browsers
```

Playwright starts its own servers. Local Chromium tests use installed Chrome.
Set `BASE_URL` and `OFFLINE_BASE_URL` to target existing servers. To run one
suite, use `npm run test:browser`, `npm run test:mobile`, or `npm run test:offline`.

`npm run build` validates local assets and creates `dist/`. The production
web app caches bundled audio, fonts, workers, and interface files for offline
use. If offline setup fails, reconnect and reload the page.
See [App size](APP_SIZE.md) for the build report.

For Android, follow the [build and install guide](ANDROID.md) and run
`npm run android:apk`. Physical microphones, Bluetooth, and interruptions
still need [device testing](DEVICE_TESTING.md).

## Sources and licences

**Some recordings are restricted to personal or noncommercial use.** Check
the individual credits on each card, in Help, and in the [offline licence
notices](public/licenses/) before reusing material.

- Japanese and Mandarin vocabulary draws on [FrequencyWords / OpenSubtitles 2018](https://github.com/hermitdave/FrequencyWords).
  Japanese dictionary extracts belong to the Electronic Dictionary Research
  and Development Group and use the [EDRDG licence](https://www.edrdg.org/edrdg/licence.html).
  Mandarin readings and definitions use [CC-CEDICT](https://cc-cedict.org/editor/editor.php?handler=Download).
  Derived frequency and dictionary data retain CC BY-SA 4.0 terms.
- Sentence text and translations from [Tatoeba](https://tatoeba.org/) and
  [ManyThings](https://www.manythings.org/anki/) retain individual CC BY 2.0 FR
  credits. Audio by Mizu, GlossaMatik, zhoucantd, and huizi99 uses CC BY-NC 4.0.
  JSUT audio is for personal use, with separate text terms. AISHELL-3 uses
  Apache 2.0. Hibiki translated the JSUT and AISHELL-3 examples.
- [French audio credits](AUDIO_SOURCES.md#french-foundations) cover Lingua Libre,
  Vion Nicolas (© 2006, Shtooka Project, CC BY 2.0 FR), and Tatoeba.
  Wikimedia Commons recordings retain individual licences. Hibiki claims no
  open redistribution licence for JapanesePod101 or ChineseClass101 audio.

[Source records](source-audio/) include speaker credits, transcripts, hashes,
and validation results. Generated reading aids are approximate.
See [audio research](AUDIO_SOURCES.md) for additional credits.

### Prepare Japanese and Mandarin examples

To reproduce the frequency additions and 77 replacement examples, use Python 3
and Node.js 24 with Vite running on `localhost:5173`. These steps are optional
for local development. Downloads are cached in `artifacts/content-cache/`.

```powershell
python -m pip install -r scripts/content-requirements.txt
python scripts/prepare-frequency-pack.py --download
node scripts/convert-frequency-audio.mjs
python scripts/prepare-unique-card-audio.py
node scripts/convert-card-audio.mjs
npm run format
npm run build
```
