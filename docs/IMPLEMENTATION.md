Implementation status for the 40-item review. Local automated checks cover code
behavior; physical microphone and device checks remain separate.

Audited on November 19, 2026. All software items (1–39) are implemented. The
final local run passed 19 unit/audio tests and 23 Playwright checks across
Chromium, WebKit phone emulation, and the production offline build. TypeScript,
production asset validation/build, formatting, and whitespace checks passed.
Physical-device checks in item 40 remain pending; no real phone or Bluetooth
microphone was available to this session. See `DEVICE_TESTING.md` for the
hands-on protocol.

| # | Improvement | Implementation |
|---|---|---|
| 1 | Loop changes during playback | Playback hook reads current loop/speed settings; regression checked. |
| 2 | Saved versus unsaved attempts | Explicit unsaved journal rows, accurate saved totals, retry save, and individual downloads. Unsaved takes survive storage refreshes and do not advance goals, trends, activity, best scores, or review scheduling. |
| 3 | Atomic deletion | One transaction deletes the clip, recordings, analyses, and related attempts; destructive actions are confirmed. |
| 4 | Temporary audio cleanup | Playback owns and revokes preview/history URLs on stop, switch, error, and completion. |
| 5 | Live timing | Timestamped voiced and unvoiced frames preserve gaps; live pitch processing runs in a worker. |
| 6 | Correct chart descriptions | Absolute Hz, relative pitch, and normalized/actual-time labels describe the displayed data. |
| 7 | Storage recovery | Failed opens can be retried, read and write transactions wait for completion and reject on abort, unexpected database closures reset the connection, and quota errors have specific recovery guidance. |
| 8 | Starter material | Expanded from 3 to 26 attributed practice clips in both languages: progressive sentences and two explicitly assembled, replayable exchanges from licensed human recordings. |
| 9 | Language annotations | Japanese mora-by-mora H/L patterns and lexical drops, with contextual guidance and OJAD lookups; Mandarin tone/sandhi and neutral-tone notes; separate exchange-turn replay. |
| 10 | Specific feedback | Replayable local sections name reversed rises/falls, flattened movements, and relative high/low differences. |
| 11 | Phrase alignment | Banded dynamic time warping allows limited local pace variation; overall pace remains a separate score. |
| 12 | Past comparisons | Journal entries reopen their full audio, pitch contour, and recalculated comparison. |
| 13 | First/latest/best | Per-phrase history offers first/latest/best opening and a past-attempt chart overlay. |
| 14 | Review queue | New, overdue, and difficult phrases are ordered using score-dependent review intervals; sessions advance through a queue. |
| 15 | Trends | Weekly activity, practice time, and pitch/pace trends can be filtered by language and phrase. |
| 16 | Clip editing | Edit and persist title, reading, translation, tags, and difficulty; audio revisions invalidate cached analyses; re-trimming creates a new passage and preserves the original history. |
| 17 | Backup/restore | Validated JSON backups include clips, recordings, full analyses, metadata, and preferences; restoration merges atomically. |
| 18 | Configurable goals | Attempt or speech-minute goals, saved locally. |
| 19 | Mobile controls | Sticky listen/record controls remain reachable above mobile navigation and safe-area insets. |
| 20 | Readable text | Larger typography and darker text; serious/critical WCAG A/AA findings are checked in browser tests. |
| 21 | Touch targets | Primary and secondary interactive controls use at least 44px target dimensions. |
| 22 | Visual trimming | Source waveform with draggable edge handles, keyboard arrows/Home/End, accessible range controls, numeric boundaries, previews, and quiet-edge snapping. |
| 23 | Seeking/section loops | Playback-position slider, chart seeking, adjustable section loops, and feedback A/B replay. |
| 24 | Chart time modes | Fit both voices to phrase length or inspect actual elapsed seconds; line styles supplement color. |
| 25 | Accessibility | Keyboard-accessible file inputs, live recording status, selected navigation/filter states, and native modal focus management. |
| 26 | Onboarding/microphone | Dismissible three-step introduction, input meter, clipping guidance, microphone selection, and a timed local microphone check. |
| 27 | Library browsing | Favorites, tags, difficulty, duration, sorting, normalized-text search, and previews. |
| 28 | Accurate metadata | Practice cards use the selected clip's actual category and imported/native status. |
| 29 | Analysis worker | Offline analysis runs in a cancellable worker; live pitch uses a separate bounded worker queue. |
| 30 | Render cost | Live pitch median is computed once, waveform/chart values are memoized, playback updates are throttled, and review priorities are precomputed. |
| 31 | Reference cache | IndexedDB caches reference analysis and trimmed playback by algorithm version, voice range, and audio content revision. |
| 32 | Incremental journal | Indexed pagination with stable date/id cursors; journal summaries exclude WAVs and pitch arrays, which load on demand. |
| 33 | Import memory | Container metadata is checked before full decoding, decoded Web Audio targets 16kHz, and modal buffers are released on close. |
| 34 | Offline assets/fonts | Local Latin/extended-Latin font subsets with OFL licenses; original OGG/MP3 files live outside the shipped public directory. |
| 35 | Service worker | Static cache-first loading, timed navigation fallback, content-hashed revisions, audio ranges, and offline/update indicators. |
| 36 | Component boundaries | Studio, library, progress, upload, guide, settings, chart, dialog, playback, and recording are separate modules. |
| 37 | Regressions | Tests cover loop changes, unsaved retries, cancellation, atomic rollback, backup validation, migration, pagination, and history reopening. |
| 38 | Reproducible checks | Self-starting Playwright servers with configurable URLs, Chrome/WebKit/offline projects, strict unused checks, formatting, and CI. |
| 39 | Audio validation | All 26 real-speech clips plus real speech mixed with deterministic background noise, simulated breathy harmonic voices, multiple sample rates, wider voice ranges, silence, alignment, and feedback bounds. Breathy simulation is not a claim of clinical or speaker-population validation. |
| 40 | Physical phones | **Pending hands-on testing.** WebKit phone emulation and Chromium mobile/offline checks pass; physical iOS/Android, Bluetooth, interruptions, and installation need real devices. |

Practice estimates remain unvalidated as a language assessment. Approximate
listening-section boundaries are not syllable or phoneme alignment. No speech
recognition, accounts, server uploads, or cloud sync were added.

Audio terms are per recording. The additional Tatoeba sentence pack includes
CC BY-NC 4.0 audio; see source metadata and the in-app credits before reuse.
