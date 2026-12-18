Physical-device validation remains pending. Record the device, OS version,
browser version, date, and observed result for each check below. Automated WebKit
and Chromium checks are useful regressions, not proof of native Safari or
physical microphone behavior.

| Device/browser | Built-in mic | Wired headset | Bluetooth | Installed PWA | Offline | Interruptions |
|---|---|---|---|---|---|---|
| iPhone / Safari | Pending | Pending | Pending | Pending | Pending | Pending |
| Android / Chrome | Pending | Pending | Pending | Pending | Pending | Pending |
| Android / Hibiki APK | Pending | Pending | Pending | N/A (APK) | Pending | Pending |

For 1.8.4, start a Mandarin lesson with gesture navigation enabled. Check
that all three tabs and labels stay above the gesture bar when you open
a card, reveal its meaning and scroll. Save and exit. **Browse words**
should be fully visible or entirely below the first screen. On Progress,
check that the empty Practice journal and **Start learning** fit above
the tabs. Scroll to **Backup and settings**. Repeat with three-button
navigation and check that journal filters and recordings remain reachable.

For 1.8.3, open a downloaded 40-word set in airplane mode on Learn and
in Words. Check that **+37 more** reveals all 40 words, **Show fewer**
restores the first three and **Study set** still opens the lesson.

For 1.8.2, check the Mandarin portrait on setup and Progress for a smooth
cheek and chin. In the French preview, watch the paw as the beret tips
and the tail as it curls. In the Japanese preview, check the grip on the
brush and drumsticks and the paw pads by the star. Rotate the phone and
check the same poses with animation paused.

For 1.8.0, save and exit a Japanese starter lesson. On Learn, tap **Change
level**, choose Beginner 2 and download it. Press Android Back and check
that the starter resumes. Return to the picker and confirm **Use Beginner 2**.
Check the level after restart. In **Browse words → Word packs**, tap
Intermediate 1 to see sample words. Download it, tap its title and rate a
card. Install both Japanese collections. In airplane mode, try **Study set**
on each, cancel one switch and confirm the next. Check that the previous
rating remains and both collections play sentence audio.

For 1.7.0, study こんにちは in Japanese and tap **Show meaning**. Play the
sentence, open the first YouTube clip and check that the sentence stops.
Start the player. Check the scene boundaries against the [clip list](DIALOGUE.md)
and confirm that the alternate version has no on-screen dialogue text.
Rotate the phone. Try Android Back, switching apps and losing connectivity.
Check that audio stops and the same card remains ready to rate. In airplane
mode, play the bundled example and rate it. Reconnect and try a clip on
ありがとう. Test the time link in the YouTube app or browser if embedding fails.
Record region and any player error along with the device details.

For 1.6.3, tap the cat on French and Japanese Learn in airplane mode.
Cycle through each set of four poses with motion on and paused. Check
that the raised paw follows the beret, the resting paw supports the chin,
and the baguette, brush and drumsticks sit in the paws. Check the ears,
tails, star, ink and drum edges in portrait and landscape.

For 1.6.2, check the setup flag, language selector, Help and lesson controls
on a phone with a display cutout. Scroll Learn, Words and a long card. The
area behind the notification icons should stay yellow, pale lilac and purple,
respectively. Rotate, open a report, show the keyboard and check Close.

On a clean profile, select and download an advanced level,
and verify the first word from that pack appears with the cat tour. Check the highlighted
controls in both orientations, play both audio examples, use Back and Skip,
then replay from Help. Check that the preview saves no ratings, never requests
the microphone and does not recur after restarting or adding a language.
On upgrade, resume a paused lesson. In Japanese Words, install both themed
packs, read the four text notes, restart in airplane mode and practise a
recorded phrase from each set. Check ratings and reviews after removal and
reinstallation.

1. Open the HTTPS build, allow the microphone, and run the input check. Confirm
   that normal speech moves the meter and excessive gain shows clipping advice.
2. Listen, cancel during permission/countdown, record again, and stop. Verify
   that the browser microphone indicator clears after every cancellation/stop.
3. Test each microphone/headset. Disconnect it during capture, reconnect, and
   confirm the app recovers or offers an understandable error and a retry.
4. Interrupt playback/recording with an incoming call, an alarm, backgrounding,
   screen lock, and a change of audio output. Confirm resources stop and retries
   do not leave a second microphone session running.
5. Compare two different speakers, quiet speech, and a phrase with pauses.
   Check that uncertain pitch stays as gaps and the live chart retains pauses.
6. Import WAV and platform-native M4A/WebM, preview a trimmed selection, edit its
   metadata, and re-trim it. Confirm the original history remains accessible.
7. Install from Safari's Share → Add to Home Screen or Chrome's install menu.
   Confirm safe-area spacing and sticky controls in portrait and landscape.
8. Wait for the offline-ready message, enable airplane mode, reload the installed
   app, switch languages, and open library, history, settings, and bundled clips.
9. Export a backup, restore it into a fresh browser profile, and reopen a past
   comparison. Test storage-denied/private mode and verify failures say unsaved.
10. Leave an older tab open during an update. Accept the update while idle,
    verify saved audio survives, and check that capture cannot be interrupted by
    an automatic application reload.

For the Android APK, also check:

- In 1.6.1, open Japanese Learn in airplane mode with a three-word goal.
  Return after each new word and check the bow, brush, star and drum in
  order. Check the matching cat on Progress and the drum on the completed
  goal summary. Tap the cat on Learn, cycle through four poses, tilt it,
  rotate the phone and close with Back. Reopen and verify today's pose,
  stars and session are intact. With reduced motion, the preview should
  start paused and the summary should stay still. Switch to French and
  Mandarin to check their original artwork.

- In 1.5.1, select French in airplane mode. Check the beret and mustache
  on the setup and Progress portraits. With a three-word goal, return to
  Learn after each new word. Look for the beret tip, baguette, heart and
  lounging cat in order. Tap to preview all four, rotate the phone and
  close with Back. Check the count and lesson are intact. With reduced
  motion enabled, check that the preview opens paused and the summary
  heart stays still. Switch languages and check the original artwork.

- Start French in airplane mode. Choose Beginner 1 and skip the download.
  Verify 17 sets in Words. End the session and switch to a higher level.
  Choose Download later and verify the bundled sets disappear. With network access,
  install a French level and check it again after an offline restart.
  Play an isolated word and the whole expression, reveal the sound guide, import or record
  a take and rate a card. Verify the French journal filter, search for bientôt
  with and without the accent, switch between all three languages and check
  each paused lesson after restart and backup restore.

- In 1.5.0, open Japanese Learn in airplane mode. Tap the festival cat, drag
  to tilt and tap for a cheer. Pause, switch still poses and resume. Repeat
  with reduced motion and rotate the phone. Close with Android Back. Finish a
  session and check the cat cheers once or stays still with reduced motion.
  Confirm the next words, stars and weekly totals reflect your practice.
  Change languages and confirm each language keeps its own counts.
- On a narrow device, verify the language selector, learning preferences,
  Words and word packs remain reachable. Play a sentence at reduced speed,
  seek on the graph and check the highlight follows the measured pitch.
  Confirm Try speaking asks for microphone access only on request. Open
  Progress, filter the journal and play and stop a recording.

- In version 1.2.5, open setup on a phone with a cutout/status bar and confirm
  the report flag is comfortably tappable. All three practice preferences should
  use equal checkbox sizes and label styling. Open a report, show/hide the
  keyboard, rotate, and tap near the lower edge: the dialog must fill the visible
  area and retain its draft. Back and the close button should still dismiss it.
- Play short and long Japanese/Mandarin sentences from both card sides. The
  graph should scroll into view together with revealed text where space permits,
  respecting hidden reading/sentence preferences. Swipe vertically on the graph
  to scroll; drag horizontally and confirm a single seek when released. Cancel
  a gesture by switching apps and confirm no unexpected replay. Open the pitch
  comparison and confirm its explanation stays hidden until How scoring works.
- Open the existing Japanese Intermediate 1 決める and Advanced 2 検証する packs
  offline: their month aids should read hachigatsu and nigatsu, respectively,
  while saved recordings, recall dates, and installed pack versions stay intact.

- In version 1.2.4, choose several starting levels in both languages. Confirm the
  pack download is clearly optional, details begin closed, a failed/cancelled
  download leaves skipping available, and successful installation enters the
  lesson automatically. Installed packs must hide Install from file. Add language
  belongs outside the card; the two-language switch remains usable on cards.
- Open Choose a section before/after revealing a sentence. Drag both bars on the
  graph with a finger, scrub within the selection, change speed, repeat the
  section, and background the app. Check the loop returns to its original start,
  reveal retains the selection, a new card resets it, and Words/detailed practice
  offer the same controls. Verify the ends remain reachable on narrow phones.
- Compare several Japanese/Mandarin takes with high, low, and mixed pitch/pace
  results. Comments should fit the score and remain stable during replay and
  save retries. Quiet input, insufficient pitch, and storage errors should retain
  useful guidance. Jokes are not evidence of word or pronunciation recognition.

- Repeat Japanese 水をください。 and several Mandarin sentences in version 1.2.3.
  Compare a normal take, a different vocal register, small local pacing changes,
  and deliberately reversed rises/falls. Check gaps remain gaps, sparse traces
  ask for another take, the 100% chart label fits, and How scoring works opens.
  Replay the actual recordings when assessing feedback: screenshots alone do
  not establish score accuracy. Update without uninstalling and confirm saved
  recordings, progress, and optional packs survive.

- On a narrow phone, confirm the report flag stays beside Help. Reveal a
  Japanese/Mandarin sentence and play it: the text must stay still as pitch
  opens below it, with About this pitch initially collapsed. Change speed
  during playback, choose/repeat a short passage, background the app, and
  check that sound stops. Rate the card and confirm section boundaries reset.
  Check Advanced 1 傾向 at ordinary device volume; its quiet sentence should
  be clearer without crackling. Compare ordinary-volume examples as well.

- Open the report flag during setup, on both language cards, and on other pages.
  Check the included word/sentence/audio details, keyboard layout, and Back.
  Save a draft in airplane mode, reload, reconnect, and explicitly submit it.
  Confirm exactly one GitHub issue and its number in the app, with no recording
  or learning history attached. Test a failed submission and draft recovery.

1. Build/install using `ANDROID.md`. Launch for the first time in airplane mode;
   all three language libraries and bundled playback must work without visiting a site.
2. Allow, deny, and permanently deny microphone permission. Verify the Settings
   check and Practice request access consistently, stop all microphone tracks,
   and recover after permission is enabled in Android Settings.
3. Back closes dialogs before leaving a view; busy imports remain protected.
   Back during a countdown/recording cancels it. Back from Library/Progress opens
   Practice; Back from Practice minimizes the app.
4. Background during permission request, countdown, recording, playback, and
   microphone check. Verify no microphone remains active, a captured partial
   recording is finalized, and resuming does not restart capture or playback.
5. Export WAV and JSON through the Android share chooser, including cancellation
   and repeated exports. Save a backup in another app and restore it with the
   system picker. Confirm recordings can be imported from device storage.
6. Check status/navigation bars, display cutouts, keyboard, rotation, and system
   light/dark mode. Practice controls must remain visible and reachable.
7. Update an original local APK with the current GitHub Release APK without
   uninstalling. Verify saved progress, recordings, paused lessons, and installed
   packs survive, and the new version is shown. Confirm a subsequent Release APK
   updates the same installation. For installations from `build-17.1` or
   `build-18.1`, verify the documented export/save/reinstall/restore flow using a
   disposable test profile. Check that uninstall/clear-data removes app-local data.
