# Audio-source research

## Japanese themed phrases

The ten full sentences in [Gen Z & slang](../content/themed-packs/ja-gen-z.json)
and [Anime dialogue](../content/themed-packs/ja-anime.json) are read by
[yomi on Tatoeba](https://tatoeba.org/en/audio/of/yomi) under
[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
Each entry credits the Japanese sentence contributor under
[CC BY 2.0 France](https://creativecommons.org/licenses/by/2.0/fr/)
and records original and converted hashes. Hibiki supplied readings, translations
and register or scene notes. Each complete source was converted with FFmpeg
7.1 to 24 kHz mono 16-bit PCM WAV. No recordings were taken from anime.
The speaker profile does not list native languages. Native listening and
editorial review remain pending.

The separate reading notes draw on [Simeji’s 2026 survey](https://simeji.me/blog/details/16125)
and [Sanseido’s 2025 discussion of ビジュ](https://dictionary.sanseido-publ.co.jp/shingo/2026/archive/2025/Preference02.html).
The [recording brief](../content/themed-packs/ja-gen-z-plan.json) remains
open for licensed human recordings of those terms and examples.

## French foundations

The three original beginner sets use 12 full word recordings and 12 distinct expressions
from [Lingua Libre on Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Lingua_Libre_pronunciation-fra).
LoquaxFR recorded the words and ten expressions. WikiLucas00 recorded
*Bonne chance !* and Mecanautes recorded *À quelle heure ?* Each file keeps
its own terms (CC BY-SA 4.0, CC BY 4.0 or CC0). See
[the recording ledger](../source-audio/french-attribution.json) for individual
source pages, speaker names, license links, original transcripts, file hashes
and playback durations. The same credits and licenses are available on the
cards. English glosses, punctuation, usage notes and sound guides are
editorial additions. Native listening and editorial review remain pending.

To reproduce one of these 24 playback files, check the source WAV against its original
SHA-256 and convert the complete recording using FFmpeg 7.1 with
`-ar 16000 -ac 1 -map_metadata -1 -bitexact`. Keep the resulting WAV under
`public/audio/words/` for a word or `public/audio/` for an expression.
The ledger uses the corresponding word or clip ID as its key.
`src/french.json` defines the sets and their word and expression pairs.
`src/word-audio.json` maps each word to its independent recording.
`npm run check` verifies the playback hashes and compares each complete
expression with itself using the app’s pitch and timing analysis.

### French expansion

The next 112 bundled cards and 240 optional cards use full isolated
recordings by Vion Nicolas (© 2006, Shtooka Project, CC BY 2.0 FR).
The [French vocabulary archive](https://downloadcenter.wimsedu.info/download/shtooka/fra-balm-voc_ogg.tar)
includes the recording index. Complete sentence recordings come from
[Tatoeba](https://tatoeba.org/en/downloads), with individual CC BY-NC 4.0
or CC BY-SA 4.0 terms. Sentence text and linked English translations via
[ManyThings](https://www.manythings.org/anki/) retain their CC BY 2.0 FR
credits. Other translations, word meanings and sound guides are by Hibiki.

For the bundled cards see the French ledger and `src/french.json`. For each
download see `content/level-packs/fr-*.json`. Match the archive member or
sentence download to its original SHA-256. FFmpeg 7.1 decodes the full
recording to 16 kHz mono signed 16-bit PCM. Multiply samples by the recorded
gain and round to the nearest integer. Bundled files use PCM WAV. Optional
files use AAC at 48 kbps and a WAV edition decoded from that AAC. Keep the
archive and original downloads outside the shipped app.

Reviewed November 24, 2026 against provider documentation. This is a documentation
review, not a production integration or an availability/load test of each API.

| Source | Access and material | Fit for Hibiki |
|---|---|---|
| [Immersion Kit](https://docs.immersionkit.com/public%20api/search/) | Public sentence search at `https://api.immersionkit.com/look_up_dictionary`; keyword, anime/drama/game/literature category, length, and level filters. Its [site](https://v2.immersionkit.com/) describes anime examples with audio, pictures, and translations. | Closest match for Japanese anime/drama discovery. The reviewed API documentation does not establish redistribution or offline-bundling rights for the underlying recordings. Treat it as a discovery candidate pending explicit reuse terms and service limits. Mandarin coverage was not established. |
| [Tatoeba downloads](https://tatoeba.org/en/downloads) | Sentence/audio manifest lists audio IDs, contributors, licences, and attribution URLs. Download a recording with `https://tatoeba.org/audio/download/{audioId}`. Empty licence fields prohibit reuse outside Tatoeba. | Already used by Hibiki for both languages. Keep checking each recording's terms; existing additions include noncommercial audio. Useful native sentences, rather than film/TV dialogue. |
| [Wikimedia Commons API](https://commons.wikimedia.org/wiki/Commons:API/MediaWiki) | File metadata via `action=query&prop=imageinfo&iiprop=url%7Cextmetadata`; [videoinfo](https://www.mediawiki.org/wiki/Extension:TimedMediaHandler/API) also exposes audio/video derivatives and timed text. | Suitable for individually licensed pronunciation/media files. Preserve author, licence, source, and any adaptation notes. Coverage of natural dialogue needs separate curation. |
| [Internet Archive metadata API](https://archive.org/developers/md-read.html) | `https://archive.org/metadata/{identifier}` returns item metadata and file lists. | A candidate for discovering older films or openly licensed media. Item-level rights, language, speaker separation, and usable sentence boundaries require review before importing anything. The presence of a downloadable file alone does not establish reuse rights. |
| [OpenSubtitles REST API](https://opensubtitles.tawk.help/article/about-the-api) | Search/download subtitle text for films and TV. | Can help locate sentence timing in separately obtained media. It does not supply the corresponding spoken recording, so it cannot serve as Hibiki's audio provider by itself. |

The strongest anime/drama candidate from this review is Immersion Kit. The
documentation reviewed did not establish a free, generally reusable anime/drama
audio catalogue suitable for bundling in this offline app. A follow-up integration
would first need confirmed content permissions, authentication/rate limits, and
download/cache terms. No provider calls, remote tracking, or additional media were
added to the running app by this research.

## Additional candidates reviewed November 25, 2026

| Source | Verified material and terms | Suggested use |
|---|---|---|
| [Google FLEURS](https://huggingface.co/datasets/google/fleurs) | Recorded speech and transcripts covering Japanese and Mandarin among 102 languages; dataset card lists CC BY 4.0 and supports streaming individual samples for preparation. | First dataset to pilot for both languages. Select short, useful sentences and review their readings, translations, audio quality, and attribution before bundling. Much of the text is informational rather than everyday dialogue. |
| [AISHELL-3](https://www.openslr.org/93/) | Roughly 85 hours, 218 native Mandarin speakers, and 88,035 utterances; character and pinyin transcripts. OpenSLR lists Apache 2.0. | Strong Mandarin candidate for tone practice. Match missing words to complete recordings and check pinyin against the actual delivery. Curate a small subset rather than shipping the 19 GB archive. |
| [AISHELL-1](https://www.openslr.org/33/) | Mandarin recordings and transcripts from 400 speakers. OpenSLR lists Apache 2.0 but its description also frames the data as free for academic use. | Useful secondary candidate; reconcile the archive's licence and provider wording before product distribution. |
| [Mozilla Common Voice Japanese](https://mozilladatacollective.com/datasets/cmu5xbhnf00fmnq07z9p3aa70) and [language catalogue](https://commonvoice.mozilla.org/ja/datasets) | Japanese and Chinese datasets are available. The Japanese card labels the data CC0 but also expressly prohibits re-hosting/re-sharing the dataset and identifying speakers. | Potential preparation or evaluation resource. Do not assume the CC0 label alone settles permission to bundle selected clips; clarify the distribution terms first. Validation votes are useful quality signals, not proof of native pronunciation. |
| [JSUT](https://sites.google.com/site/shinnosuketakamichi/publication/jsut) | Ten hours of native Japanese speech, including coverage of daily-use kanji pronunciations. Audio terms limit permitted uses and prohibit redistribution, with a limited website/blog excerpt allowance. | Relevant coverage reference. Offline-app bundling needs explicit permission; the text licence does not automatically cover the recordings. |

My recommended order is FLEURS for shared Japanese/Mandarin preparation, followed
by AISHELL-3 for Mandarin gaps. This is a fit assessment from provider documents,
not a completed import or listening review. No new provider is contacted by the
running app.

For exact beginner vocabulary, commission native speakers to record the missing
sentences and isolated words from an original script, with explicit permission
for offline redistribution. This is a proposed production approach, not a claim
that a free recording service exists. A small community contribution workflow
could collect the same material with speaker consent and human review.

## Unique-example policy

Word cards and the vocabulary browser use `src/wordExamples.ts` to assign each
sentence to one word. Duplicate sentence text (ignoring spacing/punctuation) and
duplicate recording hashes are rejected even when clip IDs differ. The existing
curriculum links remain as provenance; they are not fallback playback links.

The original 232 cards have distinct complete human sentence examples. The former
77 gaps are filled with 27 new Japanese and 50 new Mandarin recordings, excluded
against the entire previous library by normalized sentence text and recording
hashes. `content/missing-word-examples.json` is empty. Existing word IDs, isolated
word audio, and review histories are preserved.

The reviewed selections are in `scripts/card-example-selections.json`:

- 16 Tatoeba recordings by Mizu and huizi99: CC BY-NC 4.0 audio and CC BY 2.0 FR
  text, with authors and native-language evidence retained.
- 11 JSUT basic5000 recordings by the corpus's native Japanese female speaker:
  personal-use / noncommercial research audio terms, separately attributed CC
  text terms. These recordings are not described as CC-licensed audio.
- 50 AISHELL-3 recordings by identified native Mandarin corpus speakers: Apache
  2.0. Source character/pinyin annotations and speaker metadata are retained.

JSUT/AISHELL English meanings are Hibiki translations. Full originals are kept;
playback is mono 16 kHz PCM with no sentence cuts. Corpus documentation, original
and playback SHA-256 hashes, durations, and detected voiced frames are recorded in
`source-audio/unique-card-attribution.json` and
`source-audio/unique-card-audio-validation.json`. License copies/notices ship
offline in `public/licenses/`.

Before adding a replacement, match the intended reading and sense, listen to the
complete recording, retain transcript and audio provenance, and check uniqueness
against all cards. Keep full sentence audio distinct from isolated word audio.
