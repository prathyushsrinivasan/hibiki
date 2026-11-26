# App size

November 27 learning setup: the production offline web payload is 22,249,947 bytes
(21.22 MiB). Audio remains 20,057,850 bytes across 269 WAVs; fonts are 86,160 bytes.
JavaScript/CSS total 2,086,892 bytes (466,704 bytes gzip). Optional audio remains
outside the app shell and APK. The signed debug APK is 24,918,196 bytes (23.76 MiB),
with all 312 production files verified against `dist/`. No recordings, raster
artwork, or animation library were added. Earlier figures below are historical.

November 26 optional-pack integration: the production web shell is approximately
20.67 MiB, including metadata for optional packs. Optional audio stays outside
the shell and APK: 8.25 MiB for all AAC editions, or 39.23 MiB for the WAV
compatibility editions. The app downloads only the chosen edition of each pack.
The per-build report remains authoritative; figures below describe earlier builds.

November 25 audio completion: 77 new complete sentence recordings bring the
offline web bundle to 21,091,273 bytes (20.11 MiB). Audio totals 20,057,850 bytes
(19.13 MiB) across 269 WAVs, including the original 16 isolated word recordings.
The 77 new WAVs add 7,031,056 bytes (6.71 MiB). JS/CSS totals 928,562 bytes
(210,609 bytes gzip). The older measurements below precede these additions.
The rebuilt signed debug APK is 24,540,712 bytes (23.40 MiB).

November 25 screenshot follow-up: the complete offline web bundle is 13,936,685
bytes (13.29 MiB), including 818,825 bytes of JS/CSS (197,350 bytes gzip).
Audio remains 13,026,794 bytes across 192 WAVs. The rebuilt signed debug APK is
17,565,985 bytes (16.75 MiB). Unique-example enforcement changes which word cards
expose existing recordings; it adds no recordings. The table below records the
previous build.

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
