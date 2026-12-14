# Optional content downloads

November 26 expansion: version 1.1.0 contains 40 words per set across all twelve
sets, with 480 entries and 960 verified word/sentence recordings. Existing
20-word installations remain playable until their explicit update succeeds.

November 26 implementation: optional downloads and file installation are now
integrated in Words. See [OPTIONAL_PACKS.md](../../docs/OPTIONAL_PACKS.md) for the
implemented format, storage, review preservation, and public hosting. The
original proposal below records the design research; ZIP archives and a native
filesystem downloader were replaced by bounded binary packs in persistent
IndexedDB, shared across web and Android.

Proposal reviewed November 25, 2026. This document does not add a downloader,
change existing offline behavior, or publish any repository/content.

Yes: keep the starter experience inside the app and download each language/level
only when the user chooses it. After a pack is installed, all of its lessons and
audio should work offline. The current production web payload is about 20.12 MiB,
of which about 19.13 MiB is WAV audio. Those are web asset sizes, not an APK size
measurement. Optional packs avoid increasing the initial download with every
new level; migrating existing bundled expansions later could reduce it further.

## Hosting recommendation

Use a public GitHub content repository for source metadata and **GitHub Release
assets** for versioned pack archives. A separate content repository is convenient:
making the app source public is not required for publicly accessible content
downloads. Do not embed a personal token in the app. Anonymous clients cannot
fetch a private repository without an authentication arrangement.

[GitHub's release documentation](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases)
supports distributable binary assets; it currently permits up to 1,000 assets per
release and files below 2 GiB, with no stated total release size or bandwidth cap.
These small packs fit comfortably. This is a starting hosting choice, not an
availability guarantee. GitHub Pages is another option for a tiny catalogue,
but its [published site and bandwidth limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
make it less attractive as the long-term audio archive.

Suggested release: `packs-v1`, with `catalogue.json` plus twelve archives such as
`ja-beginner-1-v1.0.0.zip`. A public asset's URL has this shape:

```text
https://github.com/OWNER/hibiki-content/releases/download/packs-v1/ja-beginner-1-v1.0.0.zip
```

`OWNER` is a placeholder. Use immutable version-specific asset names/URLs, publish
updates as new versions, and keep the host configurable for a future CDN move.

## User experience

1. Show available language packs with word counts, download sizes, and a short
   level description. Display actual prepared sizes rather than these estimates.
2. On the user's download action, show progress, cancellation, and retry. Preserve
   any working installed version if a download or update fails.
3. Once installed, mark the pack available offline. Let users remove downloaded
   media and reinstall it later while retaining their learning history.
4. Offer updates explicitly and show the size before downloading. Never fetch all
   packs or large updates automatically at startup.

## Size approach

Prepare mono compressed audio and retain original masters outside the app.
Pilot AAC-LC `.m4a` around 40–48 kbps; compare listening and pitch analysis with
the masters on target phones/browser engines before choosing the final codec.
Opus is another candidate if the supported device matrix decodes it reliably.
ZIP compresses already-compressed audio very little: the codec matters more.

An illustrative 20-word pack with a 1.5-second word and a 4.5-second example per
entry contains 120 seconds of audio. At 40 kbps that is about 600,000 bytes
(0.57 MiB) before container overhead, metadata, and credits. At 48 kbps it is
about 0.69 MiB. These are arithmetic estimates, not measured packs. Longer
advanced sentences increase the size. Allow optional sub-packs of 20–50 words
if the curriculum later grows into hundreds of words per level.

## Implementation shape

The remote catalogue should describe pack ID, language, version, schema version,
minimum app version, word count, actual archive bytes, HTTPS download URL, and
SHA-256. Each archive should contain a manifest, vocabulary/examples, separate
word/sentence audio files, per-recording provenance, and licence notices.

On Android, download to app-private persistent storage using a native download
path. Verify archive bytes/hash and every required asset, validate the manifest,
then atomically mark that version installed. Reject absolute/traversal paths,
unexpected media types, incompatible schemas, and excessive extracted sizes.
An interrupted download must not appear as a playable installed pack. File
checksums detect damage; they do not establish recording rights or native quality.

Keep review state in the existing learning database, independent of media files.
Resolve a pack's local file URL when playing or analyzing audio. Audio and pitch
workers should use the same installed bytes. Preserve existing word IDs with an
explicit alias/migration map where a pack overlaps the bundled curriculum.
Uninstalling content should remove its media/index entries, not recall history.
Avoid extracting a full ZIP into JavaScript memory on low-memory devices.

For the web app, use persistent IndexedDB/Cache Storage for downloaded content
and handle browser storage eviction. Verify **CORS, redirects, range requests,
and offline playback on the actual host before selecting it**. A successful
native Android download does not prove that browser `fetch()` can access the
same GitHub release URL. If browser fetch is blocked, use a CORS-enabled object
store/CDN for web pack bytes while retaining GitHub as the source of releases.
Keep optional packs outside the app shell's blanket service-worker precache.

At the time of this proposal, the original 480 recordings were prepared and
file-verified, and the draft manifest lacked release archive URLs and checksums.
The implemented preview releases now include those archive details and hashes;
see [OPTIONAL_PACKS.md](../../docs/OPTIONAL_PACKS.md) for the current format and the
native editorial/listening review status. Future unfinished clips must remain
explicitly marked and unavailable for playback.
