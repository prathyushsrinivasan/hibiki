# Requested changes

## November 25 unique audio completion

- [x] Fill all 77 missing unique examples with new complete native human
  recordings: 27 Japanese and 50 Mandarin. Reject normalized sentence and audio
  duplicates against the existing library and between replacements.
- [x] Preserve stable word IDs, review history, old library audio, and isolated
  word recordings. Add 16 Tatoeba, 11 JSUT, and 50 AISHELL-3 examples with transcripts,
  English meanings, reading aids, speaker evidence, source hashes, and license
  notices. Keep the different audio/text terms visible in credits.
- [x] Bundle all replacements and license notices for offline use. Current
  coverage is 232/232 cards; `content/missing-word-examples.json` is empty.

Audio validation: 38 unit/audio/content checks passed, along with TypeScript,
production build, formatting, Android compilation/lint, and APK signature
verification. All 305 packaged production files match `dist/`. The new APK is
23.40 MiB. Source/playback hashes and detected speech are checked for all additions.
All 39 desktop/mobile and five production-offline checks passed. The offline
suite caught and verified a fix to serve cached license notices offline.

## November 25 screenshot review

- [x] Remove the persistent “Ready for offline practice” banner; retain actual
  offline, update, and setup-failure notices.
- [x] Explain and rename “Your audio” to “Audio library”: it contains bundled
  references and imports. Add explicit All audio/My uploads filters, source
  labels, an empty state, and a pointer to repeat recordings in Progress.
- [x] Show each sentence on one word card and mark other examples as unavailable,
  as requested after the coverage audit. Apply the same rule in the vocabulary
  browser. Preserve word audio, readings, meanings, reviews, and historical data.
  Text normalization and audio hashes catch duplicates under different IDs.
  Current coverage: 232 unique examples for 232 words. The former 77 gaps now
  have distinct new native recordings; `content/missing-word-examples.json` is empty.
- [x] Replace the native language dropdown with Japanese/Mandarin toggle buttons.
- [x] Put a visible native-example/your-voice/past-attempt legend inside the
  shared chart so it appears in lessons and detailed speaking practice.
- [x] Render the user's contour with a solid stroke. The former dashed stroke
  was intentional styling, unrelated to recording quality. Keep real gaps for
  pauses, unvoiced sounds, and undetected pitch; explain them beneath comparisons.
- [x] Extend `AUDIO_SOURCES.md` with FLEURS, AISHELL-3, AISHELL-1, Common Voice,
  JSUT, and a native-speaker recording proposal. Prioritize a curated FLEURS pilot
  for both languages and AISHELL-3 for Mandarin. This is source research; new
  recordings are not part of this change.

Validation: 37 unit/audio/content tests passed. All 43 distinct browser, WebKit
phone, offline, and simulated-native checks passed across the full run and a
focused six-test rerun; one history page reload exceeded the initial timeout
and passed on rerun. Production build, TypeScript, formatting, and whitespace
checks passed. Phone screenshots cover 320 px and 390 px layouts. Android debug
compilation and lint passed; the APK signature verifies and all 225 production
files match `dist/`, including 192 WAVs. APK size: 17,565,985 bytes (16.75 MiB).
Physical-phone testing remains pending. This change adds no audio payload.

The sections below record the previous review.

Recorded November 24, 2026.

Implemented and researched November 24, 2026 after pulling GitHub revision
`6f87be4`. All requested software changes and the audio-source research below
are complete. Implementation evidence and verification follow the checklist.

## 1. Frontpage

- [x] Make Learning preferences visibly clickable and expandable. Move it to
  the right side of the page and adjust its size, font, and color accordingly.
- [x] Clarify what the starting points actually do: what happens when a user
  chooses "I'm starting out" versus "I know a little"?
- [x] Remove this text: "Your next session uses up to this many words. Sets may
  contain fewer words."

## 2. Session page

- [x] Keep the current word and romaji/Chinese-equivalent presentation, while
  making the native sentence audio a listen-first experience. Let users hear
  the audio before revealing the sentence, reading, and meaning.
- [x] Make speaking practice a visible part of the main session experience
  instead of hiding it in an optional section. Participation must remain
  optional.
- [x] Show the pitch/tone visualization automatically during the first audio
  playback, close it when playback finishes, and let the user reopen it.
- [x] Make the main intended experience the default. Users tend to follow
  defaults; let them explicitly enable or disable features when they want
  something different.
- [x] Remove this text: "How well did you remember the meaning before revealing?
  Your rating schedules this word; the audio estimate describes delivery."

## 3. Content

- [x] Review the vocabulary mix, which currently feels dominated by nouns.
  Include verbs, adjectives, adverbs, and other parts of speech.
- [x] Research different APIs for free audio from anime, dramas, movies, or
  similar sources.
- [x] Provide updates on the app's size as it changes so that growth and
  potential bloat remain visible.

## 4. Other changes

- [x] Review and improve the placement of Help and sources in the web UI.
  Placement in the app has not yet been assessed.
- [x] Make the landing page more engaging while keeping it simple; the current
  page feels too plain.
- [x] Check users' audio input quality and provide feedback on whether the
  recording is sufficient, too quiet, too distorted, or otherwise unsuitable.
- [x] Remove this line: "COMMON WORDS IN CONTEXT".
- [x] Remove this line: "Build on common words through full sentences and real
  voices."

## Implementation and verification

- Frontpage: right-aligned, bordered Learning preferences with settings and
  expansion icons; both onboarding choices explain their effect on revealed
  readings. A small preview of the actual upcoming words and a simple listening
  flow give the home page more character. Onboarding uses the language's accent
  color. No removed copy remains in the interface.
- Sessions: the word and its reading remain visible. Sentence text and reading
  wait for Reveal sentence; meaning waits for Show meaning. Speaking controls
  are visible by default, and recording is never required to reveal or rate.
  Session options persist switches for speaking and automatic pitch/tone panels,
  including in backups. First playback opens the panel; stopping/completion
  closes it; the pattern button reopens it. Japanese entries without verified
  accent patterns use a measured sentence contour instead.
- Content: added 16 curated Japanese entries (six verbs, five adjectives, five
  adverbs), plus three mixed vocabulary sets across the two languages. There
  are now 232 words in 28 sets. All additions reuse existing attributed complete
  recordings; no sentence cuts are presented as isolated word recordings.
  Teaching labels identify the selected part of speech. The existing frequency
  ranks and starter sets are preserved. See `src/mixedVocabulary.ts`.
- Audio APIs: compared Immersion Kit, Tatoeba, Wikimedia Commons, Internet
  Archive, and OpenSubtitles using provider documentation. Findings, endpoints,
  reuse limitations, and integration decisions are in [AUDIO_SOURCES.md](AUDIO_SOURCES.md).
  Research completion does not imply that an external provider was integrated.
- Size: each build prints a payload breakdown and the change from `6f87be4`;
  CI retains `artifacts/size-report.json` and prints the summary. Final offline
  web payload: 13,933,510 bytes (13.29 MiB), up 9,436 bytes (9.2 KiB, about 0.07%).
  Audio remains 13,026,794 bytes (12.42 MiB), with 192 WAVs. Code gzip grows by
  2,626 bytes. See [APP_SIZE.md](APP_SIZE.md) for measurement boundaries.
- Help and sources: moved to the global web header, beside Settings and the
  language picker; accessible on desktop and phone layouts. Per-card credits
  remain available. Physical app placement/usability remains part of device
  testing rather than a claimed phone result.
- Input quality: recorded and imported takes report sufficient signal/speech,
  too-quiet input, clipping/distortion, or insufficient clear speech. Quiet and
  insufficient takes ask for a retry; clipping warns alongside any comparison.
  Frame levels and detected voiced speech are heuristics, not a noise or
  pronunciation certification. Synthetic quiet/clipped/noisy signals and normal
  audio are covered by automated tests.

Validation: 35 unit/audio/content tests; all 41 browser checks across Chromium,
WebKit phone emulation, simulated Android bridge, and production offline mode;
then 18 focused learning/mobile/offline checks after final session refinements.
TypeScript, production build/asset validation, formatting, and Git whitespace
checks passed. Mobile home/session layouts were visually inspected at 390 x 844;
automated overflow checks include 320-pixel widths. Physical-device acceptance
checks remain in [DEVICE_TESTING.md](DEVICE_TESTING.md).

Android: `assembleDebug` and `lintDebug` passed using the portable JDK 21.
The updated `artifacts/hibiki-debug.apk` is 17,412,469 bytes (16.61 MiB), its
signature verifies, and all 225 packaged production files match `dist/`
byte-for-byte, including the 192 WAVs. No physical-phone results are claimed.
