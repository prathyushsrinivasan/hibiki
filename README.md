# Hibiki

Work status: [done and remaining checklist](STATUS.md).

Android app: [build, install, and device notes](ANDROID.md). `npm run android:apk`
builds an installable APK with the bundled lessons and offline practice engine.
The Android app uses the shared interface inside Capacitor's native runtime.

An Android and web app for private Japanese and Mandarin speaking practice. Listen to
a human voice, record or import your own attempt, compare pitch and pace, and
revisit your progress. Processing and storage stay on your device.

Use Node.js 24, then:

```powershell
npm ci
npm run dev
```

Microphone capture needs HTTPS or localhost. An HTTP LAN address on a phone is
not a secure microphone context. `npm run build` creates static hosting output in
`dist/`; no server API, accounts, or cloud services are required. Existing private
Sites hosting identity remains in `.openai/hosting.json`. These changes do not
publish a new deployment.

The studio supports pitch-preserving speed controls, live input levels and
clipping guidance, whole-clip or section loops, seeking, actual-time and
normalized chart views, replayable local feedback, and past-attempt overlays.
The phone layout keeps listen/record controls above the bottom navigation.

The library includes 26 attributed practice clips in Japanese and Mandarin,
from short words to longer sentences and two assembled exchanges. The exchanges
combine independently recorded human turns, with separate replay buttons and
source credits. Japanese notes show mora-by-mora high/low citation patterns;
Mandarin notes explain lexical tones, neutral syllables, and contextual changes.
Browse by favorite, tag, level, duration, or review priority. Imports
accept browser-decodable audio up to 40 MB and ten minutes, with a 0.3–30 second
selection. The waveform editor supports range handles, numeric boundaries,
previews, and quiet-edge snapping. Editing a trim saves a new passage so the
original clip and history remain available. Imported attempts are limited to
20 MB and 60 seconds. Engines without Web Audio can still use supported PCM WAV
files through the local fallback decoder.

Progress includes a weekly activity view, pitch/pace trends, per-phrase
first/latest/best comparisons, practice time, and a paginated journal. Review
sessions prioritize new material and overdue or difficult phrases. Daily goals
can measure attempts or minutes of speech. Playback, chart, voice-range,
microphone, goal, and favorite preferences persist locally.

Settings includes a timed microphone check, input-device selection, backup and
restore, storage estimates, and a browser persistence request. Failed saves stay
visibly **unsaved** and can be retried or downloaded individually.
Unsaved attempts remain available through storage refreshes. Daily goals,
activity, trends, best scores, and review scheduling advance only after a save
succeeds. Backups are versioned JSON files containing imported clips, recordings, full pitch analyses,
metadata, and preferences. Restore validates the entire file before one atomic
merge; matching IDs are replaced. Keep backups under 128 MB. Clearing browser
data removes local material; browser persistence is not a replacement for a
backup.

Audio and full pitch arrays are stored separately from lightweight journal
summaries and load on demand. Database version 3 migrates earlier recordings and
clips without dropping their audio. Date/ID and clip indexes support stable
pagination, including attempts with identical timestamps. Clip deletion removes
related recordings and analyses in the same transaction.

Offline pitch analysis runs in a cancellable Web Worker at 16 kHz after filtered
resampling. YIN detects periodic voice within the chosen range; relative pitch
centers each voice on its median. Silence and uncertain frames stay as gaps.
Banded dynamic time warping allows limited local timing differences, while the
ratio of active durations supplies a separate pace score. The combined estimate
weights pitch shape at 75% and pace at 25%.

These are practice heuristics, not validated language assessments. They do not
recognize words or evaluate articulation, lexical correctness, or fluency.
Directional feedback and language notes help guide listening; their replay
boundaries are approximate and are not phoneme alignment. Music, noise,
overlapping speakers, vocal fry, and unusual registers affect results. Changing
the scoring algorithm can change scores; old saved results are retained, while
opening a past attempt recalculates its comparison against the current reference.

Production precaches every app chunk, both analysis workers, playback WAVs,
local font subsets, and install icons. The interface reports offline readiness
and available updates. Static assets use cache-first loading; navigation falls
back to the cached shell after a network timeout. Cache revisions hash content,
audio byte ranges support seeking, and one previous shell is retained for older
tabs. Originals in `source-audio/` are not included in the shipped offline cache.

Run the checks with:

```powershell
npm test
npm run check
npx playwright install webkit
npm run test:all-browsers
```

`npm run test:browser`, `npm run test:mobile`, and `npm run test:offline` run
individual projects. Playwright starts its own development and production
servers on strict ports, so no manually running server is needed. Set `BASE_URL`
or `OFFLINE_BASE_URL` to use an existing server instead. Local Chromium checks use
installed Google Chrome; CI installs Chromium and WebKit. Reports, traces,
screenshots, and failed-test videos go to `playwright-report/`, `test-results/`,
and `artifacts/`. CI also runs unit tests and formatting checks. TypeScript rejects
unused source imports, variables, and parameters.

Unit checks cover real bundled speech, low/high pitch, noise rejection, multiple
sample rates, vocal-register invariance, local alignment, pace differences,
silence trimming, replay bounds, WAV encoding, review ordering, and calendar
activity. Browser checks cover recording/cancellation, dynamic looping, failed
saves, backup round-trips and validation, atomic deletion rollback, version-one
migration, indexed pagination, past comparisons, settings, keyboard/modal
behavior, accessibility, WebKit phone layouts, and production offline operation.

Physical iOS/Android microphones, Bluetooth, audio interruptions, and home-screen
installation still need hands-on validation. Use [DEVICE_TESTING.md](DEVICE_TESTING.md).
Emulation does not establish physical-device compatibility.

The implementation map for the original review is in
[IMPLEMENTATION.md](IMPLEMENTATION.md). Components live in `src/components/`;
audio algorithms, workers, playback/recording hooks, storage, backups, and review
logic have separate modules. `npm run format` formats source and tests.

Each bundled recording retains its own license, author, and source link in
`src/samples.json` and the in-app guide. Commons recordings use their individual
CC BY/CC BY-SA licenses. **The additional Tatoeba sentence recordings use
CC BY-NC 4.0 audio and require noncommercial use.** Their text has separate
CC BY 2.0 FR attribution. The app's code and each recording's terms are separate.
Original metadata is retained in `source-audio/tatoeba-attribution.json`.

The `ja-thanks` playback WAV has 60 Hz background hum reduced; this processing
is disclosed in its note and its unchanged original remains in `source-audio/`.
Other playback assets are PCM conversions. Local DM Sans and Manrope subsets
retain their OFL notices in `public/fonts/`; Japanese/Chinese use device fonts.

Optional preparation helpers are `scripts/expand-library.py`,
`scripts/add-sentences.py`, and `scripts/convert-bundled.mjs`. The Python download
helpers use the standard library. Downloads check individual source licenses;
missing or restricted files are skipped, and source rate limits may prevent
further expansion. With the development server running, set `BASE_URL` before
conversion if it is not on port 5189. `npm run assets:prepare` validates prepared
WAVs and regenerates content hashes and durations; normal builds run it
automatically. Running or building the app never needs those external sources.

`python scripts/add-mandarin.py` prepares the Mandarin sentence pack with its
original API evidence. After converting sources to WAV, run
`node --experimental-strip-types scripts/assemble-exchanges.ts` to reproduce the
two exchange exercises. Each exchange retains the authors, licenses, original
source links, turn boundaries, and an explicit assembly note.
