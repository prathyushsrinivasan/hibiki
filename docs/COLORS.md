# Hibiki page colors

These are the base colors for version 1.6.2. The status area uses each
page's background. Setup, Learn and lesson cards also have a soft radial
highlight from `#FFFFFF30` at the center to transparent at 72%.

| Page | Background | Surface | Accents |
| --- | --- | --- | --- |
| Setup | `#FFE964` | White choices, selected `#080E31` with white text | Vocabulary check `#E7D5FF`, sprout `#B6E981` |
| Learn | `#FFE964` | White next card | Stack `#FF7166` and `#CFB1FF`, Start shadow `#4672FF` |
| Word card | `#D8BAFF` | White card, shadow `#1944FF` | Pitch line `#143EFF`, playback marker `#FF524C` |
| Session summary | `#FFE964` | White card | Totals `#EEE4FF` |
| Words and packs | `#F1E9FF` | White cards | Selected tab `#FFE449`, alternating icons `#FFE449` and `#CFB1FF`, chip border `#D6BAFF` |
| Audio library | `#FAF9FF` | White panels | Play `#FFE449`, tags `#F1E9FF` |
| Speaking practice | `#D8BAFF` | White cards | Reference `#35704E`, earlier take `#416BA2`, current take `#B85D37`, stop `#B12343` |
| Progress | `#FFFFFF` | Language blue with white text for Words reviewed | Bars `#CFB1FF` and `#FFE449`, empty journal `#F6F0FF` |
| Help, settings and report dialogs | `#FFFEFA` | White fields | Illustration `#FFE449`, border `#080E31` |
| Card tour | `#050A25` at 72% over the card | Panel `#FFFDF3` | Highlight `#FFE449` |

## Shared combinations

| Use | Foreground | Background |
| --- | --- | --- |
| Headings, text and outlines | `#080E31` | White `#FFFFFF` or the page background |
| Secondary text | `#45496B` | White or the page background |
| Primary buttons | `#FFFFFF` | Japanese `#103AE8`, Mandarin `#3731CE`, French `#124FCF` |
| Active navigation | `#080E31` | `#FFE449` |
| Again / Hard / Good / Easy | `#080E31` | `#FF9B8D` / `#FFE558` / `#B3EA96` / `#B5CAFF` |

## Where to edit

- [festival.css](../src/festival.css) defines the shared colors, language
  overrides for `--blue`, page backgrounds in `--canvas`, navigation, Learn
  and Progress. The fixed strip in [app.css](../src/app.css) uses `--canvas`.
- [study.css](../src/study.css) defines setup, cards, ratings, Words,
  the studio and dialogs. [card-tour.css](../src/components/card-tour.css)
  controls the guided tour.
- [PitchChart.tsx](../src/components/PitchChart.tsx) and
  [NativePitchContour.tsx](../src/components/NativePitchContour.tsx) set
  chart colors separately from the language blue.
- The launch color also appears in [index.html](../index.html) and
  [capacitor.config.ts](../capacitor.config.ts).
