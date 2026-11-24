Original downloaded recordings are retained here for provenance and conversion.
Only the PCM WAV playback versions in `public/audio/` ship in the offline shell.

`src/samples.json` records each file's author, source page, and license. Tatoeba
sentence recordings have independent audio and text licenses; their original
API metadata is retained in `tatoeba-attribution.json`. These sentence recordings
use CC BY-NC 4.0 audio and are for noncommercial use. Their text is CC BY 2.0 FR.
The Commons recordings retain their individual CC BY or CC BY-SA licenses.

`word-attribution.json` retains the 16 isolated-word sources and hashes. Eleven
are Commons recordings (including one CC0 recording); five are native Japanese
dictionary recordings from JapanesePod101 under separate provider terms, used
for the owner's personal project. No synthetic or sentence-cut substitutes are
used for isolated words. `card-example-attribution.json` records three added full
sentence examples: one Tatoeba CC BY-NC recording and two publicly available
JapanesePod101/ChineseClass101 native examples under provider terms. These
provider assets are not claimed to be openly licensed for redistribution.

The Japanese `ja-thanks` playback WAV has a 60 Hz background-hum notch applied.
Its original OGA remains unchanged here; its CC BY-SA 3.0 license and credit remain
attached to the playback version. Individual sentence playback versions are PCM
conversions. The two exchanges are assembled from attributed Tatoeba recordings,
with edge silence trimmed and 0.4-second gaps between turns. Their source clip
IDs and processing are recorded in `exchange-attribution.json`; source MP3s
remain unchanged here. Both turns retain their original noncommercial audio and
text credits in the in-app guide.

To refresh prepared playback assets, start the development server, run an asset
fetch script when needed, and then run `node scripts/convert-bundled.mjs` with
`BASE_URL` pointing to that server. `npm run assets:prepare` validates attribution
and builds deterministic content hashes and duration metadata.

The frequency expansion is described in `frequency-attribution.json`: 100 new
words per language, with original subtitle ranks/counts, dictionary entries,
sentence and English translation authors, source hashes, and native-language
profile evidence. Complete native recordings are by Mizu, GlossaMatik, and
zhoucantd and retain CC BY-NC 4.0 terms. Text remains CC BY 2.0 FR; adapted
translations retain original wording, attribution, and correction notes.
FrequencyWords, JMdict/EDRDG, and CC-CEDICT extracts retain CC BY-SA 4.0 terms.
No new isolated words are claimed: additions use full sentence recordings.
Preparation: `python scripts/prepare-frequency-pack.py --download`, followed by
`node scripts/convert-frequency-audio.mjs` with the dev server running.
`frequency-audio-validation.json` records full PCM hashes, durations, and voiced
frames. Reading aids are generated from text, not synthesized audio. Original
source datasets cache under the ignored `artifacts/content-cache/` directory.
