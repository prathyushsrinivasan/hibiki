# App size

Every `npm run build` now prints total offline web size, audio/fonts/JS/CSS
breakdowns, gzip size for code, and the change from the pulled `6f87be4` revision.
`npm run size` repeats the report for the existing `dist/` output. The machine
readable report is `artifacts/size-report.json`; CI retains it and adds the
summary to the run. `scripts/size-baseline.json` holds the comparison baseline.

| November 24, 2026 build | Bytes | MiB |
|---|---:|---:|
| Pulled revision `6f87be4`, complete offline web bundle | 13,924,074 | 13.28 |
| Updated complete offline web bundle | 13,933,510 | 13.29 |
| Growth | 9,436 | 0.009 |
| Audio (unchanged) | 13,026,794 | 12.42 |
| Fonts | 86,160 | 0.08 |
| Updated JS/CSS | 815,651 | 0.78 |
| Updated JS/CSS, gzip | 196,407 | 0.19 |
| Updated signed debug APK | 17,412,469 | 16.61 |

The changes add 16 Japanese teaching entries and three mixed vocabulary sets
using existing recordings. The audio payload stays at 13,026,794 bytes (192 WAV
files). Current total size and exact growth are recorded after verification in
`CHANGE_REQUESTS.md`; subsequent builds report their own delta automatically.

Total counts the files in `dist/`, once each, before transport compression. Code
gzip sums each JS/CSS file compressed separately; it is not the whole offline
download size. Browser storage can also contain recordings, indexes, an older
offline cache, and other overhead. APK download size and installed device storage
are separate measurements. Android builds print the resulting APK size; a web
build does not imply an APK was rebuilt.
