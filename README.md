# Hibiki

A mobile-first, installable speaking practice app for Japanese and Mandarin Chinese. Listen to a human recording, shadow it, and compare the pitch movement and speaking pace of your own voice.

## Run locally

Requires Node.js 22.18+ (tested on Node 24).

```powershell
cd hibiki
npm ci
npm run dev
```

Open the printed localhost URL. Microphone recording works on localhost or HTTPS. Opening an HTTP LAN address on a phone does not provide a secure microphone context; use the hosted HTTPS app for phone recording.

```powershell
npm test
npm run build
npm run preview
```

The production output is in `dist/`. It can be hosted on any HTTPS static host. `.openai/hosting.json` retains this app's private Sites identity.

## Use it

1. Choose Japanese or Mandarin.
2. Listen to the original, optionally looping or slowing playback without shifting pitch.
3. Start recording. There is a short countdown; tap again to stop.
4. Compare the original and your recording visually and with A/B playback. Retry as often as you like.
5. Open the audio library to add your own audio and trim a 0.3–30 second passage from a source under ten minutes and 40 MB. Supported formats depend on the browser's audio decoder.

The app includes three attributed human recordings: Japanese こんにちは, Mandarin 你好, and Mandarin 下雨. The library is intentionally a small starter set; longer conversations, podcast passages, and other material can be imported. All bundled playback assets use PCM WAV for broad browser support. Original downloaded OGG files are retained for provenance and tests.

On iPhone, open the hosted URL in Safari and choose **Share → Add to Home Screen**. On Android, use the browser's **Install app / Add to Home screen** action. Desktop Chromium browsers also support app installation. This is a progressive web app; no App Store or native application package is included.

## Audio comparison

- Web Audio decodes and mixes the source to mono; pitch analysis runs locally at 16 kHz.
- YIN estimates the fundamental frequency for 64 ms frames at 20 ms intervals in a 65–550 Hz range.
- Silence and uncertain frames remain gaps. Leading and trailing quiet are trimmed from the comparison and playback. Isolated octave jumps are suppressed.
- Relative mode centers each voice on its median frequency and displays semitones. Absolute mode displays actual hertz.
- Pitch shape is compared at normalized phrase positions, with penalties for voiced/unvoiced mismatches. Pace is scored separately from the ratio of active durations.
- The combined estimate weights pitch shape at 75% and pace at 25%. This is a practice heuristic, not a validated assessment. It cannot verify words or assess articulation, lexical correctness, or fluency. Different accents, microphone quality, music, overlapping speakers, creaky voice, and voices outside the supported range affect results.
- Japanese practice concerns pitch accent and intonation; Mandarin practice concerns lexical tones and intonation. No phoneme alignment, transcript recognition, or syllable-level tone labeling is implemented.

## Storage and privacy

Microphone audio, imported clips, and attempts are processed in the browser and stored in IndexedDB. Audio is never uploaded to an application server. The chosen language is stored in localStorage. There is no account system or cross-device sync. Clearing browser storage deletes saved material; download important recordings as WAV. Storage failures are reported without discarding a visible comparison.

The production service worker caches the app shell and bundled audio for offline use after a successful initial load. Browser storage may be evicted. Fonts use Google Fonts with system fallbacks; the audio pipeline does not use an external service.

## Verification

`npm test` exercises low/high pitch detection, silence rejection, vocal-register invariance, contour and pace differences, silence trimming, and WAV encoding.

With the development server running on port 5173, `npm run test:browser` uses an installed Google Chrome and Playwright to check reference playback, a 100% identical-audio comparison, persisted history, clip upload/deletion, microphone recording through Chromium's synthetic audio device, Mandarin playback, mobile layout, modal behavior, and progress deletion. Screenshots go to `artifacts/`. The microphone test uses synthetic input; physical microphone quality and real iOS/Android devices require hands-on verification.

## Source layout

- `src/App.tsx`: practice studio, library, progress, recording, upload controls.
- `src/audio.ts`: YIN detection, silence trimming, comparison, PCM WAV encoding.
- `src/storage.ts`: IndexedDB storage for clips and attempts.
- `src/samples.json`: audio metadata, attribution, source and license links.
- `public/sw.js` and `scripts/prepare-offline.mjs`: production offline shell.
- `scripts/`: asset provenance and preparation helpers. Asset discovery is not required to run or build the app. Wikimedia can rate-limit downloads; bundled files do not depend on its availability at runtime.

## Audio licensing

Built-in recordings retain their own Creative Commons licenses. Full artist, source, and license links appear in the app guide and `src/samples.json`. WAV assets are format conversions with no editorial changes. The audio's Creative Commons licensing is separate from the app's source code.

| Recording | Credit | License |
| --- | --- | --- |
| [こんにちは](https://commons.wikimedia.org/wiki/File:Ja-konnichiwa.ogg) | Spesco | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [你好](https://commons.wikimedia.org/wiki/File:LL-Q9192_(cmn)-Luilui6666-%E4%BD%A0%E5%A5%BD.wav) | Luilui6666 (speaker and recorder) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [下雨](https://commons.wikimedia.org/wiki/File:Zh-xi%C3%A0y%C7%94.ogg) | Sjors Provoost | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
