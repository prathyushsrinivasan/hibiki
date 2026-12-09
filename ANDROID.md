# Hibiki for Android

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
learning flow, 28 word sets with 232 words, all attributed context clips, 16 isolated human word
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

The current APK is rebuilt with the simplified three-tab interface, 25 word
sets, and the frequency expansion. Physical Android device testing remains pending.
See the build output for local compilation/lint results.

November 24, 2026 validation: debug compilation, Android lint, and APK signature
verification passed. The APK includes all 192 WAVs (176 library/context clips and
16 isolated starter words), and every packaged web file matches `dist/` exactly.

The generated APK uses Android's development signing key. For Google Play,
configure your own release signing key in Android Studio and use Build > Generate
Signed App Bundle / APK. Keep that key private and backed up. Increment
`versionCode` and `versionName` in `android/app/build.gradle` for updates. Install
updates using the same application ID and signing key to retain local data.

The bundled Tatoeba sentence audio is licensed CC BY-NC 4.0. Its noncommercial
restriction still applies to Android distribution. Audio credits are preserved
in the app and `src/samples.json`.

Official references: [Capacitor Android](https://capacitorjs.com/docs/android),
[Android SDK tools and license](https://developer.android.com/studio#command-tools).
