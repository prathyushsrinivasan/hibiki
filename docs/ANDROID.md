# Hibiki for Android

Version 1.8.4 (versionCode 28) keeps the mobile tabs fixed during lessons.
Layout uses the larger of the browser and Capacitor bottom insets to clear
gesture navigation. Learn and Progress size their first view around the tabs.
Physical Android checks are [pending](DEVICE_TESTING.md).

Version 1.8.3 (versionCode 27) shortens word set previews to three words.
The full list opens offline on the same card. See the
[phone checklist](DEVICE_TESTING.md) for pending checks.

Version 1.8.2 (versionCode 26) includes the corrected cat artwork for all
three languages. The separate gallery stays outside the APK. Physical
phone checks are [pending](DEVICE_TESTING.md).

Version 1.8.1 (versionCode 25) keeps the [image collection](../app-images/)
outside the APK. The launcher and in-app artwork are unchanged.

Version 1.8.0 (versionCode 24) adds a level picker on Learn and Words,
pack previews and direct practice from installed packs. The package ID,
signing configuration and saved data format are unchanged. See the
[device checklist](DEVICE_TESTING.md) for pending phone checks.

Version 1.7.1 (versionCode 23) follows the mobile WebKit alignment test fix.
Use the 1.7.0 device checklist for this build.

Version 1.7.0 (versionCode 22) adds [Japanese dialogue clips](DIALOGUE.md)
to selected cards. A tap opens the YouTube player. Android Back closes it.
The APK contains the clip index only. The signing identity, package ID,
WebView origin and saved data are unchanged. Physical-device review is pending.

Version 1.6.3 (versionCode 21) bundles all eight French and Japanese cat
poses as inline SVG. Both previews work in airplane mode. See the
[phone checklist](DEVICE_TESTING.md) for the remaining visual checks.

Version 1.6.2 (versionCode 20) keeps controls below the notification area.
Capacitor supplies system insets in CSS pixels. The app uses the larger of
that top inset and the browser safe area, then paints a fixed strip in the
[current page color](COLORS.md). Older WebViews that reserve space natively
report zero to the page. See [device checks](DEVICE_TESTING.md) for the
remaining physical tests.

Version 1.6.1 (versionCode 19) bundles the four [Japanese cat poses](STATUS.md)
for offline use. Tap the cat on Japanese Learn to preview all four. The app
ID, signing configuration and saved data are unchanged. Physical-device
acceptance remains pending.

Version 1.6.0 (versionCode 18) adds a first-card tour, ordered core lessons
and [optional Japanese collections](OPTIONAL_PACKS.md). The two collections
use full human sentence recordings. Their WAV packs stay outside the APK.
Existing saved lessons, reviews, recordings, downloads, app ID and signing
configuration are unchanged. Physical-device acceptance remains pending.

Version 1.5.1 (Android versionCode 17) includes the French cat and its
four [daily poses](STATUS.md) in the offline app. Tap the cat on French
Learn to preview each pose. No extra download or storage migration is
needed. The app ID and signing configuration are unchanged.
Physical-device acceptance remains pending.

Version 1.5.0 (Android versionCode 16) bundles the festival cat and Fredoka
font for offline use. The Japanese preview and summary use the same artwork
as Learn. The APK no longer loads the Rive runtime. The app ID, signing
configuration, progress, installed packs and recordings are unchanged.
The Progress tab keeps backup controls below the practice journal.
Physical-device acceptance remains pending.

Version 1.4.0 (Android versionCode 15) includes French sound guides, a
level picker, a vocabulary check and 17 bundled French sets. The six
additional French packs download on request and stay outside the APK.
Package ID, signing identity and saved progress are unchanged. Physical
device acceptance remains pending.

Version 1.3.1 (Android versionCode 14) keeps the Japanese and Mandarin
starting-level explanation in learning preferences alongside the French
IPA guidance. French recordings and saved progress are unchanged.

Version 1.3.0 (versionCode 13) adds French foundations with 24 bundled
recordings and no French download. The app ID and signing identity are unchanged.
Physical-device acceptance remains pending.

Version 1.2.8 (versionCode 12) updates Suzu's artwork, Learn card icon
and cheer. The new Rive model still runs offline. Android package ID,
signing identity and saved data are unchanged. Physical-device checks
remain pending.

Version 1.2.7 (versionCode 11) shows Suzu on the Japanese session card and
plays one silent cheer on the summary. The character has a transparent
artboard and uses the bundled Rive runtime offline. Android reduced motion
starts the preview paused and shows a still cheer on the summary. Package
ID and signing identity are unchanged. Physical-device checks remain pending.

Version 1.2.6 (versionCode 10) adds **Meet Suzu** on the Japanese Learn home.
The APK includes the Rive character and matching Canvas Lite WebAssembly
runtime for offline use. The preview opens in a dialog and closes with Back.
Package ID, signing identity and stored data are unchanged. Physical-device
acceptance remains pending.

December 10 phone feedback: version 1.2.5 (versionCode 9) adds safe-area spacing
for the setup flag, equal practice checkbox styling, and phone dialogs sized to
the visible viewport as the keyboard opens. Sentence playback scrolls its graph
and already revealed sentence into view. Dragging the chart seeks once on release;
vertical or cancelled gestures do not seek. The comparison note is under How
scoring works. Existing installed packs receive the month-reading correction
without a download. Package and signing identity are unchanged. Physical status
bar, keyboard, and gesture acceptance remains pending in DEVICE_TESTING.md.
Japanese Intermediate 1 version 1.1.1 is a separate optional download: choose
Update Intermediate 1 in Words for the cleaner 生活 sentence. Its audio stays
outside the APK; old pack installations and personal recordings remain usable.

December 10 learner interface follow-up: version 1.2.4 (versionCode 8) simplifies
starting-pack setup and automatically enters learning after installation. Add
language is hidden during cards; profiles with both languages retain the switch.
Sentence graphs support scrubbing and draggable section boundaries on cards,
in Words, and in detailed practice. Selections survive meaning reveal and reset
on card changes. Successful comparisons show varied playful score comments.
The package, signing identity, stored progress, recordings, and installed packs
remain compatible. Physical-phone acceptance remains pending.

December 10 tone comparison follow-up: version 1.2.3 (versionCode 7) addresses
learner report #9. Missing pitch reduces available evidence rather than directly
deducting accuracy; insufficient shared pitch produces no score. Recording edges
have less influence and brief detection outliers become gaps. The existing
speaker-relative pitch and constrained timing alignment remain. Cards explain
scoring and phrase-progress charts, with room for the rightmost phone label.
Package ID, signing identity, recordings, progress, and installed packs remain
compatible. Physical-phone acceptance is pending; see DEVICE_TESTING.md.

December 9 learner follow-up: version 1.2.2 (versionCode 6) addresses reports
#2–#6: keeps Report beside Help, adds card sentence speed/section controls,
boosts quiet sentence playback, places pitch below the sentence, and collapses
the pitch explanation. Existing installed packs work without downloading them
again. Browsers unable to play prepared audio fall back to the original source.
The package and original signing identity are unchanged. The Android workflow
publishes the matching debug APK and checksum in GitHub Releases; physical-phone
acceptance of these changes remains pending.

December 9 update signing fix: version 1.2.1 (versionCode 4) keeps the original
`app.hibiki.studio` package and development signing certificate. GitHub Release
builds restore the original private key from an Actions secret and verify the
APK certificate before publication. See the update troubleshooting below.

November 27 learning setup: `artifacts/hibiki-debug.apk` includes language-first
setup, vocabulary placement, selected-pack installation, and the requested card
playback/recording-feedback fixes. It is 24,918,196 bytes (23.76 MiB). Android
compilation/lint and signature verification passed; all 312 production assets
match `dist/` byte-for-byte, and optional audio archives remain excluded. APK
SHA-256: `3085e73841e927607dfda9cc06454a84dc7774ab192f02000b9cb26dcf19d647`.
Browser/mobile/offline verification is detailed in STATUS.md. Physical-phone
acceptance remains pending; earlier build measurements below are historical.

November 26 optional-pack integration: `artifacts/hibiki-debug.apk` is version
1.1.0 (versionCode 2), 24,767,768 bytes (23.62 MiB). It includes the optional-pack
catalogue and installer, with separate persistent downloaded media. The twelve
AAC/WAV pack editions are excluded from the APK. All 309 production files match
`dist/`, all 269 bundled WAVs remain included, Android compilation/lint passed,
and the APK signature verifies. See [OPTIONAL_PACKS.md](OPTIONAL_PACKS.md) for
downloads, file installation, updates, and review preservation. Physical-device
acceptance remains pending. Earlier build figures below are historical.

November 25 audio completion: `artifacts/hibiki-debug.apk` now includes 77 new
native sentence recordings (27 Japanese, 50 Mandarin), covering all 232 cards
with unique examples. Audio and license notices are bundled for offline use.
The rebuilt debug APK is 24,540,712 bytes (23.40 MiB). The older build figures
below predate the audio additions. Physical-device testing remains pending.

November 25 update: `artifacts/hibiki-debug.apk` includes the Audio library,
Japanese/Mandarin toggle, chart legends and solid user contour, and explicit
unique-example gaps. Debug build, lint, signature verification, and byte-for-byte
comparison of all 225 packaged production files passed. Size: 16.75 MiB.
Physical-device testing remains pending.

Hibiki has an installable Android app using Capacitor 8. It packages the word-card
learning flow, 45 word sets with 356 words, all attributed context clips, 140 isolated human word
recordings, fonts, audio workers, and local storage inside
the APK. It does not load a hosted website and works offline from its first
launch. The interface uses React inside Android System WebView; the Android
project supplies the launcher, permissions, lifecycle, and file sharing.

## Build an APK

Requirements: Node.js 24, JDK 21, Android SDK Platform 36, and Android SDK Build
Tools 35.0.0. Android Studio 2025.2.1 or newer provides the IDE and SDK Manager.
An emulator or physical phone is needed to run the app, not to compile it.

Install the Android SDK with Android Studio's SDK Manager and review/accept
Google's SDK license. Set `ANDROID_HOME` to the SDK folder, or let Android Studio
write `android/local.properties`. On Windows, the build script also checks
`%LOCALAPPDATA%\Android\Sdk`. Point `JAVA_HOME` to JDK 21 if Java is not on PATH.

From the repository root:

```powershell
npm ci
npm run android:apk
```

This builds the current interface, syncs the native plugins and bundled assets,
then runs Gradle `assembleDebug` and `lintDebug`. The installable APK is copied to
`artifacts/hibiki-debug.apk`. Gradle's original is at
`android/app/build/outputs/apk/debug/app-debug.apk`. The first build downloads
Gradle and Maven dependencies; later builds reuse the local caches.

On a managed Windows PC, if Java reports `PKIX path building failed` while
downloading dependencies, use the Windows certificate store for that shell:

```powershell
$env:JAVA_TOOL_OPTIONS = "-Djavax.net.ssl.trustStoreType=Windows-ROOT -Djavax.net.ssl.trustStore=NONE"
npm run android:apk
```

To open the synced project in Android Studio or run on a connected device:

```powershell
npm run android:open
npm run android:run
```

`android:run` asks you to select a connected device/emulator. Alternatively,
enable USB debugging on your Android phone, connect it, and install the APK with
`adb install -r artifacts/hibiki-debug.apk`, or copy the APK to your phone and open
it, allowing installation from that source when Android asks.

## App behavior

- The report flag sends card/page feedback through the free Cloudflare relay
  without a learner account or email. Drafts stay local until **Submit issue**;
  offline and failed reports remain editable. Setup and token rotation are
  documented in [FEEDBACK.md](FEEDBACK.md). No GitHub credential ships in the APK.

- App name: **Hibiki**. Package ID: `app.hibiki.studio`.
- Minimum Android version: 7 (API 24). Keep Android System WebView up to date.
- Android requests microphone permission when a recording or microphone check
  starts. Denied permission leaves attempt importing available. Re-enable it in
  Android Settings > Apps > Hibiki > Permissions > Microphone.
- Back closes the current dialog, cancels an active recording/countdown, returns
  from the studio/library/progress to Learn, then pauses an open lesson before
  minimizing from the learning home. Completed lesson steps remain saved.
- Leaving the foreground stops playback and microphone checks, cancels a
  countdown/pending microphone request, and finishes an active recording for
  analysis. Returning never automatically starts the microphone or playback.
- Bundled assets load directly from the APK. Android skips the browser service
  worker so an older cache cannot override an installed APK update.
- Backups and recording downloads open Android's share chooser. Choose a file
  manager, Drive, or another compatible app, then complete the save there. The
  share chooser does not itself guarantee a file has been saved. Temporary
  exports remain in the app's cache for recipients to read; exports older than
  one day are cleaned up on the next export. Imports/restores use Android's
  system file picker. Broad storage permission is not requested.
- Audio and progress remain in app-local WebView storage. Automatic Android
  cloud backup is disabled. Uninstalling Hibiki or clearing its app data removes
  local recordings. Export a backup first.
- A website installation has separate storage. To migrate existing web practice,
  export a JSON backup from the website and restore it in the Android app.

## Verification and distribution

`npm run check` verifies the shared audio code, TypeScript, production build, and
formatting. `npm run test:all-browsers` covers the existing browser/mobile/offline
flows and simulated native bridge regressions for Back, background capture, and
chunked export. Bridge simulation does not test Android permissions or plugins
on a real phone. The Android CI job builds and lints the native project and
uploads a debug APK artifact. Each push to `main` also publishes a new
[GitHub Release](https://github.com/prathyushsrinivasan/hibiki/releases) with
`hibiki-debug.apk` and its SHA-256 checksum attached. Open the latest release and
download the APK directly from its assets to install it; the source-code ZIP is
not the installer. Each unique `build-<run>.<attempt>` tag identifies the exact
source commit and retains its APK. Pull-request builds retain Actions artifacts
without creating a Release. See `DEVICE_TESTING.md` for device acceptance.

Physical Android device testing remains pending.
See the build output for local compilation/lint results.

November 24, 2026 validation: debug compilation, Android lint, and APK signature
verification passed. The APK includes all 192 WAVs (176 library/context clips and
16 isolated starter words), and every packaged web file matches `dist/` exactly.

### Signing and updates

Published debug APKs must reuse the original Hibiki development key, not a newly
generated debug key. Its public certificate SHA-256 fingerprint is:

```text
803c0cca0f8ba24a68f3c635313a2ee4d25e0975c62f12556d3682dabfda97f2
```

The original key is stored privately in the maintainer's
`~/.android/debug.keystore`. Back it up securely and never replace it or commit
it. For an update-compatible local build, restore that same key at this path.
Verify the APK with the SDK's `apksigner verify --print-certs` before distribution.
An ordinary fresh developer machine generates a different key automatically.

Main-branch release builds restore the key using the repository Actions secret
`HIBIKI_ANDROID_DEBUG_KEYSTORE_BASE64`, containing the base64-encoded original
keystore. Configure it through GitHub Settings > Secrets and variables > Actions,
or pipe the encoded bytes to `gh secret set` without printing them. The workflow
restores it under the runner's private temporary directory and sets
`HIBIKI_ANDROID_DEBUG_KEYSTORE_PATH` so Gradle explicitly uses that file. Local
builds can also use this variable to select the original key outside the default
location. The workflow fails if the secret is missing, the restored certificate
differs, or the built APK does not match the pinned public certificate.
Pull-request/other-branch builds use disposable keys and their
Actions artifacts are for testing; they cannot update the distributed app.
Private signing material is not included in source, logs, APKs, or release assets.

Increment `versionCode` and `versionName` in `android/app/build.gradle` for app
updates. Keep the application ID and signing key unchanged to retain local data.
For Google Play distribution, plan signing separately before publishing there;
the current downloads remain development debug builds.

### Android reports a package conflict

Android requires the installed APK and its update to have matching signing
certificates. GitHub Releases `build-17.1` and `build-18.1` were accidentally
signed with different keys generated on their disposable CI runners. Neither
matches the original locally built APKs. Version 1.2.1 and later release builds
reuse the original key, so the original local installations can update normally.
Raising the version number alone cannot fix a certificate mismatch.

If an installed copy came from either affected Release or another signing key:

1. Keep the installed app. Open Progress > Backup and settings > Export backup.
2. Finish saving the JSON file to Downloads, Drive, or another location outside
   Hibiki, and check that the file exists and is nonempty. Sharing alone is not
   confirmation that it was saved.
3. Only after preserving the backup, uninstall the incompatible copy, install
   the latest APK, and use Restore backup. Reinstall optional audio packs; their
   downloaded recordings are not embedded in the JSON backup.

Uninstalling or clearing app data without a backup removes saved progress,
recordings, and installed packs. If a backup cannot be exported, keep the old app
and investigate its installed signing certificate before attempting removal.

The bundled Tatoeba sentence audio is licensed CC BY-NC 4.0. Its noncommercial
restriction still applies to Android distribution. Audio credits are preserved
in the app and `src/samples.json`.

Official references: [Capacitor Android](https://capacitorjs.com/docs/android),
[Android SDK tools and license](https://developer.android.com/studio#command-tools).
