# Done and remaining

Version 1.8.4 (Android versionCode 28) keeps Learn, Words and Progress
above the gesture area on lesson cards. Learn places **Browse words**
below the first screen on shorter phones. Progress makes room for the
empty Practice journal by resizing the weekly chart and rearranging the
counts on small screens. Longer content still scrolls. Physical Android
testing is pending.

Version 1.8.3 (Android versionCode 27) shows up to three words per card
in Word sets and Downloaded sets. Tap the remaining count to see the
rest or **Show fewer** to collapse the list. Study set still uses the
full set. Physical Android testing is pending.

Version 1.8.2 (Android versionCode 26) cleans up the Japanese cat's headband,
paws and festival props, the French cat's beret tip, resting paw and tail,
and both Mandarin portrait outlines. The [offline gallery](../app-images/)
shows the same artwork as the app. The daily goals and pose order are unchanged.

Version 1.8.1 (Android versionCode 25) collects the [app images](../app-images/)
in one folder. Open `app-images/index.html` locally to browse the artwork
and icons offline. The app still uses its original files and components.

Version 1.8.0 (Android versionCode 24) puts **Change level** on Learn and
Words. The picker shows all six levels for the current language and offers
missing audio before switching. Tapping a pack title previews words before
download and starts or resumes practice after installation. **Study set**
also works directly in Word packs. Switching from a paused lesson asks for
confirmation and keeps ratings and recordings. Manual practice uses only
the chosen set. Daily reviews still span sets. See the
[pack guide](OPTIONAL_PACKS.md). Physical Android testing is pending.

Version 1.7.1 (Android versionCode 23) measures Report and Help together
in the browser test so a card resizing between measurements cannot produce
a false alignment failure. The dialogue catalogue and interface are unchanged.

Version 1.7.0 (Android versionCode 22) adds optional [YouTube dialogue](DIALOGUE.md)
to selected Japanese word cards after **Show meaning**. Lessons and reviews
share the same clips. Video requires a connection. Ratings, saved progress,
recordings and installed packs work as before. Physical Android testing is pending.

Version 1.6.3 (Android versionCode 21) cleans up all four poses for
each cat. The [French cat](../src/components/FrenchCat.tsx) has clearer
paws, scarf folds and tail outlines. The [Japanese festival cat](../src/components/JapaneseCat.tsx)
now uses inline SVG with a shared face and headband. The rays and ink
stroke animate independently of the cat. Daily goals, saved progress
and the Mandarin artwork are unchanged. Physical Android review is pending.

Version 1.6.2 (Android versionCode 20) limits bundled vocabulary to
Beginner 1 in all three languages. Older profiles without a level keep
the offline starter. Higher levels use installed vocabulary in daily
lessons, reviews, Word sets and All words. A missing starting pack can
be installed from Learn. Previously saved sessions and history are intact.
The status area follows the [page colors](COLORS.md) while scrolling.
Physical Android testing is pending.

Version 1.6.1 (Android versionCode 19) gives the Japanese festival cat
four poses. Learn, Progress and the lesson summary use the same count
of distinct Japanese words as today's stars. Setup and the first card
tour start with a bow.

| Daily goal | Bow | Calligraphy | Reach for a star | Play the taiko |
| --- | --- | --- | --- | --- |
| 3 words | 0 | 1 | 2 | 3 or more |
| 5 words | 0 | 1–2 | 3–4 | 5 or more |
| 8 words | 0 | 1–3 | 4–7 | 8 or more |

Tap the cat on Learn or open `/#festival` (also `/#suzu`). Tap or press
Enter to cycle through the poses. Reopening the preview returns to
today's pose. Previewing is independent of practice and works offline.
Reduced motion starts the preview paused and keeps the summary still.
French and Mandarin retain their artwork. Physical-device review is pending.

Version 1.6.0 (Android versionCode 18) addresses three learner requests.

- [#24](https://github.com/prathyushsrinivasan/hibiki/issues/24) Daily lessons
  introduce core words in set order across Japanese, Mandarin and French.
  Due reviews still take priority. After the core, the chosen optional level
  and later installed levels lead, followed by remaining downloads. A short
  set ends at its last new card. Manual practice and paused lessons stay intact.
- [#25](https://github.com/prathyushsrinivasan/hibiki/issues/25) On first
  setup, the cat guides a skippable tour on the real card. The tour lets you
  play recordings and preview the rating buttons without recording or saving a
  rating. Replay it from Help and sources. Existing profiles can opt in there.
- [#21](https://github.com/prathyushsrinivasan/hibiki/issues/21) Japanese
  Words → Word packs now offers Gen Z & slang and Anime dialogue. Ten recorded
  phrases work offline after download. Four additional [reading notes](../src/trend-notes.json)
  cover recent slang. They have no audio. Native review, separate recordings
  for those four expressions and physical Android testing remain pending.

Version 1.5.1 (Android versionCode 17) adds a white cat in a beret, red
scarf and striped dress to French setup, Learn, Progress and lesson summaries.
The pose on Learn follows the same distinct French words as the daily stars.

| Daily goal | Beret tip | Baguette walk | Seated with a heart | Lounging |
| --- | --- | --- | --- | --- |
| 3 words | 0 | 1 | 2 | 3 or more |
| 5 words | 0 | 1–2 | 3–4 | 5 or more |
| 8 words | 0 | 1–3 | 4–7 | 8 or more |

Tap the cat on Learn or open `/#french-cat` to preview all four poses.
Changing the preview leaves the word count and lesson untouched. The
[drawing](../src/components/FrenchCat.tsx) works offline. Reduced motion
starts the preview paused and keeps the heart still on the summary.
Japanese and Mandarin retain their existing artwork and interactions.
Physical-device review is pending.

Version 1.5.0 (Android versionCode 16) brings the festival cat and a new
layout to setup, Learn, Words, lesson cards and Progress. Learn previews
the next words and shows a star for each step toward the daily goal.
Progress counts distinct words by local calendar day, Monday through Sunday,
for the selected language. Journal filters and backup controls remain
available below the chart. The Japanese preview opens from Learn or
`/#festival`. Older `/#suzu` links still work.

On native pitch graphs, a coral highlight follows playback along the measured
contour. The marker tracks time along the bottom during gaps (#22). Starting
level choices use short descriptions without repeating the level and pack
size (#23). No storage migration is needed. Physical-device review is pending.

Version 1.4.0 (Android versionCode 15) replaces French IPA with approximate
English sound guides and adds 112 bundled words in 14 themed sets. Six
optional levels add 240 more words. French uses the shared placement check
and level picker. Existing French profiles without a starting pack remain
valid. Native listening and physical-device review remain pending.

Version 1.3.1 (Android versionCode 14) keeps the Japanese and Mandarin
starting-level explanation in learning preferences alongside the French
IPA guidance. French recordings and saved progress are unchanged.

December 14, version 1.3.0 (Android versionCode 13) adds French foundations.
Three bundled beginner sets cover 12 words with separate human word and
expression recordings. Setup skips levels, placement and downloads for French.
The existing profile and backup formats support all three paused sessions.
Japanese and Mandarin optional packs are unchanged. Native listening review
and physical Android acceptance remain pending.

December 13, version 1.2.8 (Android versionCode 12) redraws
[Suzu](../art/suzu/README.md) with warm brown outlines, uneven tufts and
a tilted laugh. The Learn icon and Rive Design pose match the first
frame. The cheer turns both forepaws outward and lifts one hind paw.
The model remains transparent and works offline. The Rive CLI verified
the editable project, and the standalone model played two consecutive
cheers. Physical Android acceptance is pending.

December 12, version 1.2.7 (Android versionCode 11) places the full-body
[Suzu](../art/suzu/README.md) beside the next Japanese session and adds one
silent cheer to its summary. The transparent calico has a fluffy silhouette,
a twisted headband with a blossom, and matching embroidery. The preview has
no scenery. Reduced motion holds the summary at the top of the cheer.
The interactive Rive model also works independently of the app. Mandarin,
lesson scheduling, progress, recordings and pack storage are unchanged.
Rive CLI 1.14.1 verified the editable project. The standalone model played
two successive tap-triggered cheers. All 70 unit checks and 148 Chromium,
WebKit phone and offline tests passed locally. Physical Android acceptance
is pending.

December 12, version 1.2.6 (Android versionCode 10) adds a standalone
[Suzu preview](../art/suzu/README.md) on Japanese Learn and at `/#suzu`.
One original bipedal white calico has a breathing idle, pointer gaze and a
tap-triggered festival jump. The offline shell includes the art and runtime.
No lesson events, scoring, rewards, storage or microphone access are involved.
Automated coverage includes reopening, offline first use after caching,
keyboard activation, reduced motion, orientation changes and the language
boundary. Physical Android acceptance remains pending.

December 11 follow-up for learner reports #14–#20: Android 1.2.5 (versionCode 9)
adds safe-area spacing to the setup report flag, equal practice-preference
controls, and phone dialogs that fill the visible viewport when the keyboard
opens. Sentence playback scrolls the graph and already revealed sentence into
view. Graph dragging previews position and seeks once on release; vertical and
cancelled gestures leave playback position alone. The comparison's explanatory
note is collapsed under How scoring works.

Calendar-month readings are corrected in 決める (hachigatsu) and 検証する
(nigatsu), including metadata from older installations. Preparation also keeps
numeric calendar readings intact. Japanese Intermediate 1 version 1.1.1 replaces
the reported noisy 生活 sentence with the complete 2.45-second human recording
ドイツでの生活はどう？ by yomi. The lexical ID and isolated recording stay the
same. Quiet-frame energy is substantially lower, and the new recording compares
with itself at 100%; these checks do not certify native intelligibility. Choose
Update Intermediate 1 in Words to receive it. The immutable content snapshot is
[packs-v1.1.1](https://github.com/prathyushsrinivasan/hibiki-content/releases/tag/packs-v1.1.1);
both new audio editions download with their expected sizes and hashes. All 960
prepared recordings pass strict inventory validation. Eleven preparation tests
and two new month-generation tests pass. Native listening and physical-device
acceptance remain pending.

Report #21 remains open for the requested current Japanese slang collection with
newly sourced audio. The sourced four-term brief is
`content/themed-packs/ja-gen-z-plan.json`. Appropriate redistributable native
expression/example recordings have not been located; the draft is excluded from
the shipped curriculum, audio downloads, and APK.

Validation covers 139 distinct browser/mobile/offline cases across the full run
and focused reruns. The full run passed 135/139; the new content regression first
used the wrong resume control for the persisted Words page, then imported before
the reference analysis was ready. It now navigates to Learn and waits for Repeat
sentence to become enabled. That regression passes in all three projects,
including offline comparison, corrected readings, and saving the original review
ID. The header-layout regression now waits a frame after viewport resizing; it
passes in all three projects. Physical phones and native microphones remain
unverified.

December 10 learner interface follow-up addresses reports
[#7](https://github.com/prathyushsrinivasan/hibiki/issues/7),
[#8](https://github.com/prathyushsrinivasan/hibiki/issues/8),
[#10](https://github.com/prathyushsrinivasan/hibiki/issues/10),
[#11](https://github.com/prathyushsrinivasan/hibiki/issues/11),
[#12](https://github.com/prathyushsrinivasan/hibiki/issues/12), and
[#13](https://github.com/prathyushsrinivasan/hibiki/issues/13), with the user's
clarifications. Starting-pack setup shows the name, size, Optional download,
download/skip actions, and collapsed Pack details. Successful installation
automatically opens learning; failures leave skipping available. Installed packs
hide Install from file, with Update from file retained for outdated editions.
Active cards hide Add language while keeping the existing two-language switch.

Sentence pitch graphs support pointer scrubbing and draggable start/end bars,
plus keyboard control and optional repetition, on cards, in Words, and in detailed
practice. Selection survives meaning reveal and resets with the next card.
Scrubbing into a repeated passage keeps its original loop start. Existing
playback boosting, source fallback, cancellation, and offline audio remain.
Successful comparisons use 72 playful comments covering low, medium, high,
mixed pitch/pace, speed direction, and uneven sections. Comments stay stable
through replay/save retries; recording and storage errors retain useful advice.
How scoring works retains the delivery-estimate limitations. No scoring,
storage schema, vocabulary IDs, recording bytes, or attribution changed.
Android is 1.2.4 (versionCode 8), retaining package and signing identity.
Physical-device acceptance remains pending; see DEVICE_TESTING.md.

Validation: `npm run check` passed all 66 unit/audio/content/relay tests,
TypeScript, production build, and formatting. All 127 distinct browser/mobile/
offline cases passed across the full run and focused reruns. The first full run
passed 121/127: it exposed missing graph preloading, an inherited range-input
width overriding the scrubber, and narrow-phone interaction issues. Preloading
and explicit scrubber sizing restore immediate contours and prevent page overflow.
The new graph regression uses its keyboard scrubber between closely spaced
handles; separate pointer checks cover both boundaries and ordinary graph seeking.
The 31-case rerun passed 30/31; its simulated WebKit player was then isolated from
background codec failures, and that regression passed in all three projects.
Original-source fallback is covered separately and passed in all three projects.
The checks include six starting levels, automatic entry after download, installed
file-control removal, both language paths, safe pack updates, backups, section
repetition/reveal/reset/backgrounding, and narrow-screen layout. Physical phones
and microphones remain unverified.

December 10 tone comparison review of learner report
[#9](https://github.com/prathyushsrinivasan/hibiki/issues/9) and nine phone
screenshots: the previous algorithm already centered speakers independently and
used constrained dynamic time warping, rather than comparing identical times.
It did penalize missing pitch directly and gave recording edges full weight.
Missing detections now reduce evidence instead of directly deducting accuracy.
Scoring requires shared pitch over at least 25% of both phrase timelines and
half of each detected contour; repeated alignment of one frame does not count
as independent evidence. The outer 10% has tapered influence without ignoring
initial/final pitch differences. Pace and the 75/25 pitch/pace mix are unchanged.

Brief, large detection outliers become gaps, retaining short plausible Mandarin
detections, sustained changes, and unvoiced regions. New reference analyses use
analysis version 4. Cards explain median-relative pitch, semitones, and scoring;
the graph remains a phrase-progress view before local timing alignment. The
rightmost chart label now fits narrow phones. Input quality describes suitability
for analysis rather than promising a successful comparison. Android is 1.2.3
(versionCode 7), retaining package/signing identity and existing local data.

`npm run check` passed all 64 unit/audio/content/relay tests, app/relay TypeScript,
production build, and formatting. Regressions cover gaps, insufficient overlap,
edge weighting, outliers, vocal registers, local pacing, and reversed contours.
All 118 distinct browser/mobile/offline cases passed across the initial run and
focused reruns. The initial run was interrupted after a concurrent verification
build replaced files served by the offline test server; all 29 offline cases
passed on a consistent rebuild. An existing WebKit playback test also queried
both old-card section controls before an asynchronous rating advanced the card.
It now waits for the revealed card to close; that regression passed in all three
browser projects. All six new Japanese/Mandarin comparison checks passed,
including 320/390/1440-pixel chart labels and production offline imports.
The reported 水 sentence's WAV compatibility recording retains 36 voiced frames
and scores 100% against itself. Screenshots cannot establish whether a learner
said the correct tones; original learner audio and physical-phone microphone
acceptance remain unverified. Reports #7 (setup copy), #8 (pitch scrubbing), and
#10 (Add language on cards) remain open as separate interface work.

December 9 learner reports [#2](https://github.com/prathyushsrinivasan/hibiki/issues/2),
[#3](https://github.com/prathyushsrinivasan/hibiki/issues/3),
[#4](https://github.com/prathyushsrinivasan/hibiki/issues/4),
[#5](https://github.com/prathyushsrinivasan/hibiki/issues/5), and
[#6](https://github.com/prathyushsrinivasan/hibiki/issues/6): Report and Help now
wrap together on phones. Cards offer persistent 0.6×/0.8×/normal speed and
start/end selection with optional section repetition before and after revealing
meaning. Selections reset for each card; stopping/backgrounding cancels playback.
Pitch opens below the sentence so revealed text stays in place. The explanation
is available under the initially collapsed About this pitch control.

Quiet reference sentences receive a bounded in-memory playback boost; installed
pack bytes, source attribution, personal recordings, and review data are unchanged.
The reported Advanced 1 傾向 AAC sentence rises from −26.0 dB peak/−45.7 dB RMS
to −1.9 dB peak/−21.6 dB RMS with the same 13.32-second duration. A failed prepared
audio playback retries once from the original source, retaining speed, bounds,
repeat behavior, cancellation, and URL cleanup. Windows WebKit can play bundled
WAV URLs but rejects Blob playback; the fallback retains bundled listening there.
Its existing installed-pack playback limitation remains; emulation does not
certify physical Safari or Android playback. Android is 1.2.2 (versionCode 6),
with the original package and signing configuration preserved.

Validation: `npm run check` passed with 59 unit/audio/content/relay tests,
app/relay TypeScript, production build, and formatting. Eleven preparation
regressions and strict verification of all 960 optional recordings passed.
All 112 distinct browser/mobile/offline cases passed across the full run and
focused reruns. The initial full run passed 106/109; the three new Windows WebKit
playback cases exposed its Blob limitation. After adding the original-source
fallback and a forced-failure regression, all 15 playback cases passed across
Chromium, mobile WebKit, and production offline mode. An additional real Chromium
probe confirmed a 0.3–1.8-second selection at 0.6× preserves pitch and stops at
the boundary. Physical-phone acceptance remains pending.

The first CI run passed 110/112 cases. Linux WebKit scrolled by 13 pixels when
the listening button took focus, causing both sentence-position assertions to
fail despite the text staying above the graph and in view. The regression now
compares document position, waits for fonts, and requires the entire sentence
to remain visible, so browser scrolling cannot masquerade as card reflow.

December 9 Android update signing: diagnosed package conflicts by comparing
the original local APK with GitHub Releases `build-17.1` and `build-18.1`.
All three had different signing certificates because CI generated new debug
keys on its disposable runners. Release builds now restore the original key
from a private Actions secret, fail if it is absent, and verify the finished
APK against the pinned original certificate before publication. PR and other
branch artifacts remain disposable test builds. Android is version 1.2.1,
versionCode 4; package `app.hibiki.studio` and the original signing identity are
preserved. No private key is committed or included in release assets.

Local validation: `npm run check` passed (56 unit/audio/content/relay tests,
TypeScript, production build, and formatting). `npm run android:apk` passed
Android compilation and lint. The new APK passes the exact workflow signing
check, matches the original local certificate, and contains all 313 production
files byte-for-byte with no optional archives or private keys. Workflow YAML
and shell syntax checks passed; a missing secret blocks publication, the
original APK passes the certificate check, and both incompatible Release APKs
are rejected. The first CI run caught a certificate mismatch despite restoring
the default keystore, so publication was blocked. Gradle now explicitly selects
the restored keystore through `HIBIKI_ANDROID_DEBUG_KEYSTORE_PATH`, and CI also
checks its public certificate before compilation. Physical installation/update
testing remains pending. ANDROID.md
documents backup-first recovery for copies installed from the affected Releases.

December 9 learner feedback: added a report flag beside Help for the current
card/page, plus setup, expanded-word, audio-card, and dialog actions. Reports
cover text/readings, meanings/translations, audio, controls, and other problems.
Learners type their message and select Submit issue without an account or email.
The free Cloudflare relay creates private GitHub issues with the `user-feedback`
label and exact word/sentence/pack/audio and app-build details. Recordings and
learning history are excluded; local drafts survive closing, reloads, offline
use, and delivery failures. Short Japanese/Mandarin messages are accepted.

The relay is deployed and its repository-scoped GitHub credential is stored as a
Cloudflare secret. A fresh browser without GitHub authentication submitted live
[verification issue #1](https://github.com/prathyushsrinivasan/hibiki/issues/1);
its matching receipt and card context were verified, then the synthetic issue
was closed. No learner reports were open at completion. Future issue review and
completion reporting are recorded in [AGENTS.md](../AGENTS.md); setup/rotation is in FEEDBACK.md.
Android is version 1.2.0, versionCode 3; application ID and signing configuration
are unchanged.

Validation: `npm run check` passed with 56 unit/audio/content/relay tests,
TypeScript for the app and relay, production/offline build, and formatting.
All 97 distinct browser/mobile/offline cases passed across the full run and a
focused 30-case rerun. The initial run was 93/97: four phone layout checks caught
header overflow after adding the flag. The header now wraps controls, and all
four checks passed on rerun. Draft recovery, unavailable storage, duplicate
clicks, receipt validation, and both languages passed. Worker bundle/deployment
and Git whitespace checks passed. Physical Android validation remains pending.

December 9 onboarding cleanup: language, starting level, preferences, and pack
setup now share a fullscreen layout without the Learn heading, main navigation,
or enclosing card. Removed numbered step labels and the introductory language
and level paragraphs. Level/preferences headings remain available to screen
readers and keyboard focus without appearing on screen. The leaf and its icon
container are centered. Layout checks passed at 320, 390, and 1440 pixels; the
eight focused Chromium/mobile WebKit onboarding checks passed.

Pack JSON checkout line endings are pinned to CRLF to preserve the existing
inventory hashes on Linux and Windows; recording bytes and hashes are unchanged.

November 27 learning setup and card review after pulling `e015ebb`: completed
the November 26 software requests in [CHANGE_REQUESTS.md](CHANGE_REQUESTS.md).
Setup now asks for a language, offers six starting levels or a short randomized
vocabulary check, separates reading hints from level selection, offers practice
preferences and the selected pack installer, then enters a lesson. Offline
learners can use bundled starters while retaining the selected route. Paths are
stored per language and included in validated backups; existing profiles,
paused lessons, due reviews, and canonical word identities are preserved.
One language shows Add language, with the toggle returning after adding both.

Removed the requested onboarding copy, unified playback icons, explained the
hidden sentence, added sentence replay beside the revealed meaning, removed
duplicate recording-quality errors, and corrected mobile navigation contrast.
Future multi-context stages, gamification, local/cloud profiles, and artwork
placement are proposals in [IDEAS.md](IDEAS.md#november-26-product-requests).
Placement is a provisional vocabulary routing check, not a proficiency score;
native content review and physical-phone acceptance remain pending.

Validation: 49 unit/audio/content checks, 11 preparation regressions, strict
validation of all 960 optional recordings, TypeScript, production build,
formatting, and whitespace checks passed. All 73 distinct browser/mobile/offline
cases passed across the full run and a focused WebKit rerun. The initial full
run was 72/73: the new replay assertion assumed audio support in Windows WebKit,
which has no Web Audio decoder and cannot play installed Blob audio. Its test
now explicitly annotates that environment limit, checks the controls/storage,
and passes on rerun. Actual replay passes in Chromium and production offline;
physical Safari playback is not certified by the WebKit emulation. Additional
browser probes verified atomic setup-save failure/retry and changing a route
after completing the daily goal without losing ratings or adding a lesson.

Android compilation and lint passed. The signed debug APK is
`artifacts/hibiki-debug.apk`, 24,918,196 bytes (23.76 MiB), SHA-256
`3085e73841e927607dfda9cc06454a84dc7774ab192f02000b9cb26dcf19d647`.
All 312 production files match `dist/` byte-for-byte; optional archives remain
excluded. The offline web payload is 22,249,947 bytes (21.22 MiB), including the
same 20,057,850 audio bytes. This update adds no recordings or raster artwork.

November 26 optional-pack expansion: all twelve Japanese/Mandarin sets now have
40 entries, giving 480 entries and 960 separate human word/sentence recordings.
The original 20 entries in each set retain their order, IDs, readings, meanings,
examples, and recordings. Fifty-seven overlaps share existing recall identities;
installing every pack gives 655 distinct words, with the 232 bundled words
unchanged. Existing 20-word installations remain usable until an explicit update
succeeds, and only their installed words can enter lessons. Updates preserve
saved reviews and paused sessions.

The 1.1.0 preview is published in the public content repository at immutable tag
[`packs-v1.1.0`](https://github.com/prathyushsrinivasan/hibiki-content/releases/tag/packs-v1.1.0),
commit `caa5e1c`, with 24 AAC/WAV archives plus the catalogue and notice as release
assets. Older tags and archives remain unchanged. The twelve AAC packs total
17,396,810 bytes; WAV editions total 82,614,522 bytes. The largest archive is
12,352,184 bytes, within the 16 MiB bound. The production app shell is 21.21 MiB
and still includes no optional audio. The updated app catalogue is required to
offer these 40-word downloads.

Validation passed: 46 unit/audio/content tests, 11 preparation regression tests,
strict verification of all 960 recordings, TypeScript, production build,
formatting, and all 15 pack browser tests across Chromium, mobile WebKit, and
production offline mode. Browser coverage includes the new words, 20-to-40-word
updates, failed updates, cancellation, removal/reinstall, review preservation,
and cross-tab refresh. A real production-app GitHub download also passed,
followed by offline reload, word/sentence playback, and saving a rating.
All 24 hosted archives and the live catalogue were fetched anonymously and
verified against their pinned sizes, full recording indexes, hashes, and CORS
headers after publication.
These remain preview packs pending native editorial/listening review and
physical-phone acceptance checks.

The earlier integration record follows.

November 26 optional-pack integration: all twelve 20-entry Japanese/Mandarin
packs are available in Words as optional downloads and file installs. The app
ships metadata only; installed media persists separately and works offline.
Downloads have progress, cancellation, retry, pinned file/hash checks, and atomic
installation/update/removal. Failed updates retain the working installed edition.
Review history and personal recordings survive removal and reinstall; restored
sessions wait for missing packs. Other tabs refresh pack availability without
restarting the tab performing an install.

The 240 pack entries and all 480 human recordings are prepared. Thirty-three
overlaps share existing recall identities, giving 439 distinct words when all
packs are installed. Five Japanese sense/reading mismatches and fourteen examples
shared with other bundled words were corrected. All 439 installed word cards
have distinct sentence text. Intermediate/advanced complete examples are retained,
including audio up to 17.58 seconds.

Public content hosting is separate from the private app source:
`prathyushsrinivasan/hibiki-content`, immutable tag `packs-v1.0.1`. Twelve AAC
archives total 8.25 MiB. Browsers whose real AAC decoding probe fails automatically
select optional PCM WAV editions (39.23 MiB across all twelve). Neither edition
is included in the app shell or APK. Source attribution and individual terms are
retained. These are preview packs: native listening/editorial review and the
physical-phone acceptance checks remain pending.

Validation: 42 unit/audio/content checks, 11 preparation regression checks, strict
480/480 audio validation, TypeScript, production build, formatting, and whitespace
checks passed. Browser validation combined the existing suite with focused
reruns: storage initialization passed after correction, and all twelve new pack
scenarios passed across Chromium, WebKit phone emulation, and production offline
mode, including a focused WebKit rerun. Coverage includes installing every pack,
long-sentence comparison, failed version updates, retry, cancellation, removal,
reinstall, recall preservation, and synchronization with another tab. The Windows
WebKit build lacks Web Audio, so its PCM decoding/comparison and storage checks
do not certify installed audio playback on physical Safari.

All 24 published AAC/WAV archives were downloaded anonymously and independently
checked against their expected hashes, file indexes, and CORS response headers.
The production app also passed a real GitHub download followed by offline
restart, complete-sentence decoding, and playback. The public preview release is
https://github.com/prathyushsrinivasan/hibiki-content/releases/tag/packs-v1.0.1
with 26 assets (24 audio archives, catalogue, and notices).

Android 1.1.0 (versionCode 2): debug compilation and lint passed. The signed debug
APK is 24,767,768 bytes (23.62 MiB). All 309 packaged production files match the
final `dist/` bytes, all 269 bundled WAVs remain included, and optional archives
are excluded. APK SHA-256:
`097fbfcda02bf51887c17c601cde24035d8c12a20766b112fb531ec379e7884c`.

November 25 optional-pack continuation after pulling `e62772f`: completed the
remaining 79 isolated words and 37 sentences. All 240 isolated words and 240
sentences are now prepared and file-verified (480/480 total), with no audio
placeholders. The twelve draft packs contain 8,501,320 bytes (8.11 MiB) of AAC
audio outside the application bundle. Stable lexical IDs, readings, senses,
levels, and sentence examples match the pulled revision. The production web
bundle remains 20.12 MiB; this work adds no installed app content.

Preparation now resumes partial archives, verifies cached archive hashes, reuses
unchanged verified audio, and checkpoints results without dropping prior work.
`create-level-packs.py --refresh-audio` regenerates JSON/CSV/Excel without the
previous machine's dictionary/corpus caches; missing, corrupt, or changed sources
remain explicit placeholders. Eleven preparation regression checks, 38 app unit
checks, all 45 browser/mobile/offline/native-simulation checks, production build,
formatting, whitespace, and strict `--require-audio` checks passed. All 480
prepared AAC files decode with non-silent signal and source duration within
43 ms. Native editorial/listening review and optional-download implementation
remain outstanding for these packs.

November 25 audio follow-up: all 77 cards awaiting a unique recording now have
new complete native human sentences (27 Japanese, 50 Mandarin). Coverage is
232/232 cards with no shared sentence text or playback bytes. The additions use
16 Tatoeba, 11 JSUT, and 50 AISHELL-3 recordings with source and license evidence.
The missing-example list is empty. Stable word IDs and saved reviews are retained.
The production web bundle is 20.11 MiB with 269 WAVs, including isolated words.
The rebuilt debug APK is 23.40 MiB; Android compilation and lint passed.
The earlier coverage/build figures below are implementation history.

Audio validation: 38 unit/audio/content checks, TypeScript, production build,
formatting, Android compilation/lint, and APK signature verification passed.
All 39 desktop/mobile checks and all five production-offline checks passed,
including offline retrieval of all 77 replacements and their license notices.
All 305 packaged production files match `dist/`, including all 77 replacements.
The installable debug APK is `artifacts/hibiki-debug.apk`; physical-device testing
is pending.

November 25 screenshot follow-up: removed the readiness banner, clarified the
Audio library, replaced the language dropdown with toggle buttons, and added
chart legends and a solid user contour. Unique-example enforcement now exposes
155 sentence examples and marks 77 words as awaiting a distinct recording, while
preserving all 232 cards and their review data. See [CHANGE_REQUESTS.md](CHANGE_REQUESTS.md)
and [AUDIO_SOURCES.md](AUDIO_SOURCES.md). The statements about full sentence
coverage below describe the earlier shared-example design.

Follow-up verification: 37 unit checks and 43 distinct browser/mobile/offline/
native-simulation checks passed (one reload timeout passed on focused rerun).
Build, formatting, Android compilation/lint, and APK signature verification
passed. All 225 packaged production files match `dist/`. The updated debug APK
is `artifacts/hibiki-debug.apk` (16.75 MiB); physical-device testing is pending.

Updated November 24, 2026. The guided learning flow and the software work in the
original review items 1–39 are implemented.
Item 40 requires hands-on testing with physical phones. The detailed
implementation map is in [IMPLEMENTATION.md](IMPLEMENTATION.md).

## Current simplification and content update

November 24 follow-up: [CHANGE_REQUESTS.md](CHANGE_REQUESTS.md) records the
listen-first session, visible optional speaking, automatic prosody, clearer
preferences, mixed vocabulary, recording-quality feedback, and audio API research.
Current counts are 232 words (124 Japanese, 108 Mandarin) in 28 sets, with the
same 192 bundled WAVs. Builds now report payload growth; see [APP_SIZE.md](APP_SIZE.md).
The earlier simplification decisions below are implementation history; the
follow-up supersedes the collapsed speaking controls and the 216-word count.

Follow-up validation: 35 unit/audio/content tests and 41 browser checks passed,
with 18 focused learning/mobile/offline checks repeated after the final session
refinements. TypeScript, production build, formatting, and whitespace checks
passed. Android debug compilation and lint passed with JDK 21; the 16.61 MiB APK
signature verifies and all 225 production files match the final web build.
Physical-device testing remains pending.

- [x] Reduce navigation to Learn, Words, and Progress; keep the detailed studio as a secondary tool.
- [x] Remove decorative heroes, repeated slogans, the phrase queue, attempt/minute goals, library favorites/filter toolbars, score trends, and obsolete quiz code/styles.
- [x] Make recording optional before meaning reveal; collapse prosody, speaking, and advanced comparison tools.
- [x] Add 100 frequency-ranked vocabulary items per language, full licensed native human sentence audio, dictionary/frequency provenance, and per-source credits.
- [x] Advance through unseen words in ten-word sets while respecting a single word limit including due reviews.

The checklist below records earlier implementation history. Features intentionally
removed or simplified above are superseded by this update.

Local validation: 32 unit/content tests and 38 browser/mobile/offline cases passed
(including focused reruns after updating navigation selectors). Production build,
formatting, Android debug compilation, lint, and APK signature verification passed.
Every packaged production file matches `dist/`; all 192 WAVs are included.

## Done

### Words, expressions, context, and practice

- [x] Make Learn the default entry point, with support preferences, a word goal, recommended sessions, word-set browsing, and a searchable personal word collection.
- [x] Add stable word and expression identities across five curated starter sets: three Japanese and two Mandarin, covering 16 common-use words/chunks, each with an isolated human recording and a separate native sentence example.
- [x] Replace the quiz stages with Anki-style cards: word audio, pitch/tone visual, native sentence, inline recording/comparison, meaning reveal, and Again/Hard/Good/Easy ratings.
- [x] Allow meaning reveal without recording and keep acoustic estimates separate from recall ratings; only saved recordings award imitation evidence.
- [x] Save each step and its evidence atomically; resume paused lessons, keep completed-step evidence when ending early, and prevent stale tabs from overwriting newer learning progress.
- [x] Add due-word review and daily recommendations, with intervals that grow across days and earlier re-exposure after a miss or supported retrieval.
- [x] Save sentence repetitions in the existing recording journal; retain microphone choice, worker-based analysis, source credits, and replayable pitch feedback on cards.
- [x] Add Japanese mora-level high/low/drop diagrams, Mandarin tone curves and 你好 sandhi cues, and distinct green/copper visual treatments.
- [x] Keep independent Japanese and Mandarin paused sessions, migrate earlier learning data, and retain both sessions across reload and backup merges.
- [x] Migrate to database version 4 without dropping existing audio, include learning state in validated atomic backup merges, and support older backups without learning data.
- [x] Verify guided learning, resumed sessions, failed-save retries, backup behavior, mobile layouts, accessibility, and production offline audio/lesson operation.

The original starter words remain curated. The additional 200 words follow
OpenSubtitles 2018 ranks, constrained by dictionary and licensed native audio
coverage (Japanese ranks through 920; Mandarin through 1020). There are 216 words
in 25 sets, 176 library/context clips, and 16 isolated starter recordings.
New entries use complete sentence audio; verified Japanese accent diagrams are
not invented for entries without references. Reading aids are generated from
text. Card ratings track self-assessed recall; audio estimates describe delivery.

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

- [x] 8. Expand the library to 29 attributed clips across both languages, including progressive sentences and two explicitly assembled exchanges with separate turn replay.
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

- 28 unit/audio/learning tests passed.
- Browser checks passed across Chromium, the simulated Android bridge, WebKit phone emulation, and the production offline build, including the guided learning flow and its storage/backup behavior.
- Android `assembleDebug` and `lintDebug` passed with JDK 21, SDK 36, and Build Tools 35.0.0. APK signature verified; package `app.hibiki.studio`, version `1.0.0`, minimum Android 7 (API 24). The APK includes 29 library/context WAV clips, 16 isolated human words, and both audio workers.
- TypeScript, production build/asset validation, formatting, and Git whitespace checks passed.
- Mobile trim and pitch-pattern layouts were visually inspected at 390 × 844, with no horizontal overflow.

Pitch/pace scores remain practice heuristics rather than validated language
assessments. Breathy-voice coverage includes simulation. Per-recording credits
and license terms are retained; the Tatoeba audio pack is noncommercial.
