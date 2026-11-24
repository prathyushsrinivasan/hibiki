# Requested changes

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
