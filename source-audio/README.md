Original downloaded recordings are retained here for provenance and conversion.
Only the PCM WAV playback versions in `public/audio/` ship in the offline shell.

`src/samples.json` records each file's author, source page, and license. Tatoeba
sentence recordings have independent audio and text licenses; their original
API metadata is retained in `tatoeba-attribution.json`. These sentence recordings
use CC BY-NC 4.0 audio and are for noncommercial use. Their text is CC BY 2.0 FR.
The Commons recordings retain their individual CC BY or CC BY-SA licenses.

The Japanese `ja-thanks` playback WAV has a 60 Hz background-hum notch applied.
Its original OGA remains unchanged here; its CC BY-SA 3.0 license and credit remain
attached to the playback version. Other playback versions are PCM conversions.

To refresh prepared playback assets, start the development server, run an asset
fetch script when needed, and then run `node scripts/convert-bundled.mjs` with
`BASE_URL` pointing to that server. `npm run assets:prepare` validates attribution
and builds deterministic content hashes and duration metadata.
