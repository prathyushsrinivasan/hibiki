# Audio-source research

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

For the current build, expand vocabulary through already attributed recordings.
This adds teaching variety without increasing the audio payload. Research results
are separate from a decision to add an external service.
