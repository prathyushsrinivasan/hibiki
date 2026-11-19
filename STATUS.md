# Done and remaining

Updated November 19, 2026. The software work in review items 1–39 is implemented.
Item 40 requires hands-on testing with physical phones. The detailed
implementation map is in [IMPLEMENTATION.md](IMPLEMENTATION.md).

## Done

### Android app

- [x] Add a Capacitor 8 Android project with bundled lessons, offline workers, microphone permissions, Hibiki launcher icons, and a splash screen.
- [x] Handle Android Back navigation, foreground/background audio cleanup, file sharing for WAV/JSON exports, and native-specific storage guidance.
- [x] Add reproducible APK build scripts, Android build/lint CI, setup documentation, and native device acceptance checks.
- [x] Install the Android SDK after license approval, compile and lint the debug APK, and verify its signature and bundled content. Local output: `artifacts/hibiki-debug.apk`.
- [x] Cover native Back, countdown/check cancellation, immediate microphone release with completed recording analysis, and chunked binary exports with four simulated bridge regressions.

### Reliability

- [x] 1. Apply Loop changes to audio already playing.
- [x] 2. Distinguish saved and unsaved attempts; count only saved attempts toward goals, activity, trends, best scores, and review scheduling. Preserve unsaved takes through storage refreshes and allow retries/downloads.
- [x] 3. Delete clips and their history atomically, with confirmation and rollback on failure.
- [x] 4. Revoke temporary playback URLs on stop, switching, completion, and errors.
- [x] 5. Preserve timestamps and unvoiced gaps in live pitch data.
- [x] 6. Match chart explanations to absolute/relative pitch and time modes.
- [x] 7. Retry failed database initialization, handle aborted reads/writes and unexpected closures, and distinguish full storage from unavailable storage.

### Learning and progress

- [x] 8. Expand the library to 26 attributed clips across both languages, including progressive sentences and two explicitly assembled exchanges with separate turn replay.
- [x] 9. Add Japanese mora/pitch-accent patterns and contextual Mandarin tone notes.
- [x] 10. Identify local pitch differences, including opposing rises/falls and flattened movements, with section replay.
- [x] 11. Use constrained phrase alignment with a separate timing score.
- [x] 12. Reopen past attempts with their audio, graphs, and detailed comparisons.
- [x] 13. Open first/latest/best attempts and overlay past contours.
- [x] 14. Add practice queues and score/recency-based spaced review.
- [x] 15. Show per-phrase pitch/pace trends, practice time, and weekly activity.
- [x] 16. Edit imported titles, readings, translations, tags, difficulty, and trims; preserve original history when creating a new trimmed passage.
- [x] 17. Export and atomically restore clips, recordings, analyses, metadata, preferences, and progress.
- [x] 18. Configure attempt-based or speech-minute daily goals.

### Interface and accessibility

- [x] 19. Keep recording and listening controls within reach with a sticky mobile bar.
- [x] 20. Improve small text and contrast, including progress units.
- [x] 21. Enlarge playback, loop, help, and history touch targets.
- [x] 22. Add visual waveform trimming with draggable/keyboard edge handles, numeric controls, previews, and quiet-edge snapping.
- [x] 23. Add seeking and adjustable section loops.
- [x] 24. Offer normalized phrase-position and actual-time chart views.
- [x] 25. Make attempt importing keyboard accessible, announce recording/countdown states, expose selected states, and manage dialog focus.
- [x] 26. Add first-use guidance, microphone selection/check, an input meter, and clipping advice.
- [x] 27. Add library favorites, tags, difficulty, duration, sorting, search, and previews.
- [x] 28. Show the selected clip's actual category and source status.

### Performance and storage

- [x] 29. Move offline and live pitch analysis into workers, with cancellation and a bounded live queue.
- [x] 30. Calculate the live median once, memoize static/live contours separately, and throttle playback updates.
- [x] 31. Cache reference analyses by audio revision, analysis version, and voice range.
- [x] 32. Paginate journal rows and load audio/full pitch data on demand.
- [x] 33. Preflight import duration where possible and release decoded modal buffers.
- [x] 34. Keep provenance originals outside shipped assets and self-host font subsets.
- [x] 35. Cache static assets first and expose offline readiness/update status; support cached audio ranges.

### Maintainability and automated verification

- [x] 36. Extract studio, library, progress, upload, settings, recording, playback, chart, and other modules.
- [x] 37. Cover looping, failed saves, cancellation races, URL cleanup, deletion rollback, history, migration, and backup behavior with regressions.
- [x] 38. Start browser-test servers automatically, accept configurable URLs, and include mobile/offline checks in package scripts and CI.
- [x] 39. Validate bundled speech, speech mixed with background noise, simulated breathy voices, multiple sample rates, pitch boundaries, silence, alignment, and feedback bounds.

## Left

- [ ] 40. Test on physical iPhone/Safari, Android/Chrome, and installed Hibiki APK devices.
  - [ ] Built-in and wired microphones, permission denial, cancellation, and repeated recording.
  - [ ] Bluetooth microphones and audio routing/disconnection/reconnection.
  - [ ] Calls, alarms, backgrounding, screen lock, and other interruptions.
  - [ ] Home-screen installation, safe-area spacing, and portrait/landscape layouts.
  - [ ] Installed offline use, updates with older tabs, and preservation of saved audio.
  - [ ] Device storage/private-mode behavior and backup/restore on actual phones.

Record device models, OS/browser versions, dates, and observed outcomes using
[DEVICE_TESTING.md](DEVICE_TESTING.md). No physical-phone results are claimed;
browser emulation does not replace these checks.

## Verification completed

- 19 unit/audio tests passed.
- 27 Playwright checks passed across Chromium, the simulated Android bridge, WebKit phone emulation, and the production offline build.
- Android `assembleDebug` and `lintDebug` passed with JDK 21, SDK 36, and Build Tools 35.0.0. APK signature verified; package `app.hibiki.studio`, version `1.0.0`, minimum Android 7 (API 24). The APK includes all 26 WAV lessons and both audio workers.
- TypeScript, production build/asset validation, formatting, and Git whitespace checks passed.
- Mobile trim and pitch-pattern layouts were visually inspected at 390 × 844, with no horizontal overflow.

Pitch/pace scores remain practice heuristics rather than validated language
assessments. Breathy-voice coverage includes simulation. Per-recording credits
and license terms are retained; the Tatoeba audio pack is noncommercial.
