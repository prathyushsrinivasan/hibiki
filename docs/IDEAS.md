# Ideas

## November 26 product requests

Reviewed November 27, 2026. These ideas are proposals, rather than features
enabled in this update. Effort ranges assume one developer familiar with this
codebase and include implementation and regression checks; they are estimates.

### Setup flow and placement

The requested language → starting point → optional quiz → preferences → pack →
lesson flow is now implemented. Two adjustments make it easier to understand:

1. Explain the actual starting pack beside every experience choice. "I'm
   starting out" selects Beginner 1; "I know a little" selects Beginner 2;
   four further choices cover Intermediate 1/2 and Advanced 1/2. Reading hints
   are a separate preference. Previously the choices only changed hints, which
   explains why they appeared to give the same words.
2. Show the download size and let the learner start with bundled words if the
   network is unavailable. Keep the selected route for later. After downloading,
   Start learning enters that level. Existing paused lessons and due reviews
   retain priority.

"Not sure" runs a randomized vocabulary recognition check from Beginner 1. Each
stage samples five words without repetition within the stage; four correct
answers advance, and two misses stop early. The first stage not passed is the
suggested starting pack. The maximum is 30 questions; learners can stop and
choose manually. With four choices, independent random guesses pass a full stage
with probability 1/64 (about 1.56%). "I don't know" counts as a miss. This routing
rule needs learner trials and item review; it is not a calibrated proficiency
test, an assessment of speaking/listening, or a JLPT/HSK classification. All-pass
results stay at Advanced 2, the current content ceiling. Quiz answers never create
recall ratings or evidence that a word is mastered.

Language-specific paths survive reloads and backups. One selected language shows
Add language; adding the second restores the toggle. Existing profiles retain
both languages and earlier sessions. Downloaded/bundled overlaps share canonical
word identities, preserving history without renaming sets or rewriting events.
Earlier sets remain manually available. Optional packs still await native
editorial/listening review, so their vocabulary levels are provisional.

### More contexts and meanings for a word

Keep the first encounter short, then offer "Another use" after Remember or during
a later review. A verb with everyday and figurative senses could have Practice →
Remember → Another context → Recall in context. Show the selected sense and
reading explicitly; Japanese readings and Mandarin pronunciations can change
with meaning.

Use stable lexical IDs plus explicit sense IDs, each connected to a unique
complete native sentence, translation, reading, and audio credits. A context
queue can introduce one sense at a time while the word scheduler receives one
rating per word per session. Do not treat every English gloss as a new sense or
mark a second context learned because the first was easy. This needs content
review, more licensed recordings, backup migration, and resumable variable-length
lesson steps. Start with ten reviewed words. The data model/UI are medium effort;
verified content preparation is the main ongoing cost. Current two-stage cards
stay in place until those examples exist.

### Gamification concepts

| Concept | Placement | Benefit and tradeoff | Feasibility |
|---|---|---|---|
| Practice streak with one free rest day each week | Learn and session completion | Encourages returning; rigid resets can punish illness/travel | Small to medium: qualifying local calendar days from saved recall events; define timezone and backup behavior |
| Weekly rhythm: practice on 4 of 7 days | Progress | More forgiving than a daily streak; less immediately exciting | Small: dated learning events already exist |
| Word garden growing through spaced recall | Progress collection | Makes retention visible; same-day repeats must not inflate growth | Medium: use recall across distinct days |
| One quest, such as "review 3 due words" | Beneath today's session | Encourages useful review; extra tasks can clutter home | Small: cap at one and never require recording |
| First-session, 25-word, and 7-day milestones | Summary and Progress | Recognizes achievements; too many badges distract | Small: committed events and canonical IDs prevent duplicate rewards |
| Pack journey showing completed/next sets | Words | Makes the next step visible; completion does not imply proficiency | Small to medium: existing set/session data |

Recommended first experiment: weekly rhythm and a quiet first-session/25-word
celebration, followed by an optional streak. Tie rewards to saved study activity,
independently of acoustic scores or recording quality. Leave leaderboards and
currencies for later: they require balancing, abuse handling, and potentially a
backend. Duolingo describes streaks and milestone animation supporting return
habits; that is inspiration, not evidence of the same effect in Hibiki. See
[Duolingo's streak design](https://blog.duolingo.com/how-duolingo-streak-builds-habit/).

### Learner profiles: benefits, costs, and feasibility

| Approach | Upsides | Downsides | Feasibility in Hibiki |
|---|---|---|---|
| One profile, separate language paths (now available) | Simple, offline, no account; independent sessions | Cannot separate people sharing a device | Implemented for language paths |
| Multiple local named profiles | Separate goals, histories, recordings, and placement; no server | Device loss still needs backup; switching can confuse; names are not passwords | Medium, roughly 3–7 developer days plus device checks |
| Accounts with cross-device synchronization | Recovery and continuity across web/Android; optional social features | Authentication, hosting, sync conflicts, deletion, support, and recurring costs; audio can be large | Large, roughly 3–6 weeks for a limited pilot plus operation/hardening |

Recommendation: keep language selection separate from identity. If shared-device
use is confirmed, add local profiles before cloud accounts. A name/avatar alone
is easy, but cosmetic; call it personalization unless data is actually separated.

Local profiles need profile-scoped learning, attempts, imported clips, settings,
and backups instead of the single `learning/profile` record. Migrate existing
data into Default without changing word, clip, or review IDs. Share immutable
bundled/downloaded audio across profiles. Stop playback/capture and handle unsaved
recordings before switching. Bind tabs and pending writes to a specific profile;
test failed saves, deletion, exports, restores, and concurrent tabs. Browser
storage supports offline structured records; the app must enforce ownership.
See [IndexedDB's storage and transactions](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB).

A later cloud pilot could sync progress/preferences first, with audio uploads
opt-in separately. It needs stable profile IDs, event deduplication, explicit
conflict rules, and recoverable offline writes. Local profiles provide UI
separation on a shared device, not secure access control between people.

### Animation, PNG, and GIF placement

| Moment | Suggested treatment | Format / scope |
|---|---|---|
| Language selection | Small original character with a greeting bubble | Transparent PNG/WebP, static; keep labels as real text |
| First sentence listen | Soft ring around the active speaker | CSS tied to actual playback, stopping at audio end |
| Reveal sentence / meaning | Brief fade and slight upward movement, 150–200 ms | CSS; immediate focus and selectable text |
| Recording | Input meter responding only to microphone level | Existing meter; keep decoration away from the pitch trace |
| Saved rating | Small check and progress advancement | CSS after the storage commit; Again gets a calm retry cue |
| Daily goal / milestone | One 600–900 ms character nod or small burst | Optional WebP/APNG/sprite; still pose for reduced motion |
| Pack installation | Existing progress bar settling into a check | Actual byte progress |
| Empty Progress | Friendly illustration beside one next action | Small static PNG/WebP |

Start with CSS feedback and one original illustration before commissioning a
mascot animation set. Use CSS/SVG for simple effects and bitmaps for painted art.
GIF is easy to share but offers poor playback control and can be large; a
controlled sprite or modern animated image is a better in-app candidate after
WebView testing. Reserve artwork space to avoid layout shifts and bundle assets
for offline use. A proposed initial art budget is 150–300 KiB total, tracked by
the size report. Honor `prefers-reduced-motion` with a still image; celebrations
must not hide sentences or delay ratings. See [web.dev's animation guide](https://web.dev/learn/css/animations)
and [accessible motion guidance](https://web.dev/learn/accessibility/motion).

No raster artwork or animation library is added in this update.

## Content catalogue

The [Excel content catalogue](../content/catalogue/hibiki-content-catalogue.xlsx)
contains **6,160 entries** for review. The same data is available in eight CSV
files under `content/catalogue/`.

| Content | Japanese | Mandarin |
|---|---:|---:|
| Vocabulary candidates, with readings and English definitions | 2,000 | 2,000 |
| Translated sentence candidates, with generated reading aids | 1,000 | 1,000 |
| Original two-turn conversation drafts | 60 | 60 |
| Pitch, timing, or tone practice targets | 20 | 20 |
| Total entries | 3,080 | 3,080 |

Vocabulary covers verbs, descriptive words, adverbs, function words, expressions,
and nouns/other entries, arranged in 100 review batches per language. Japanese
word types come from JMdict; Mandarin teaching groups combine curated selections
and dictionary-gloss heuristics. They are editorial aids rather than certified
part-of-speech annotations. Japanese alternative spellings of the same dictionary
entry are counted once. Current-app matches have explicit IDs, so existing words
can be filtered out.

Sentence topics include introductions, clarification, food, shopping, transport,
directions, home, work, study, relationships, routines, weather, feelings,
entertainment, technology, invitations, requests, opinions, nature, and
comparisons. Short/medium/longer bands refer to English sentence length; they
are not JLPT or HSK levels. Mandarin sentence display uses Simplified Chinese,
with original spellings and conversion flags retained.

Conversation drafts cover practical exchanges such as checking in, ordering,
returning an item, asking for repetition, inviting someone, discussing work,
and making suggestions. Separate Japanese and Mandarin prosody lists provide
specific material for vowel/consonant timing, word accent, lexical tones,
connected speech, neutral tones, focus, and phrase grouping.

The workbook includes filters, frozen headers, source credits, and editorial and
audio status. New entries need contextual/native review and audio preparation
before becoming playable lessons. Generated readings need checking, especially
Japanese context-sensitive readings and Mandarin polyphones and tone changes.
No new speech recordings were downloaded for this catalogue. These planning
files are outside the app assets and add no content to the installed APK.

Vocabulary/readings derive from [EDRDG JMdict](https://www.edrdg.org/edrdg/licence.html)
and [CC-CEDICT](https://cc-cedict.org/editor/editor.php?handler=Download), with
[FrequencyWords / OpenSubtitles 2018](https://github.com/hermitdave/FrequencyWords)
ranking evidence, under CC BY-SA 4.0. Japanese dictionary copyright belongs to
James William Breen and the Electronic Dictionary Research and Development
Group; CC-CEDICT credits belong to its contributors and MDBG. Sentence text
comes from [Tatoeba via ManyThings](https://www.manythings.org/anki/), with both
sentence owners and source IDs retained under CC BY 2.0 FR. Original dialogue
and practice-target drafts are labelled separately. Source hashes and counts
are recorded in [the catalogue manifest](../content/catalogue/manifest.json).

Recreate the catalogue with:

```powershell
python -m pip install -r scripts/catalogue-requirements.txt
python scripts/create-content-catalogue.py --download
```

Downloads cache under `artifacts/catalogue-cache/`. Edit the authored dialogue
and practice targets in `content/catalogue-drafts.json`, then rerun the script.

## Further ideas

- Expand the curated starter curriculum with a corpus-backed frequency list and more licensed audio.
- Add new contexts and acceptable responses for existing words and expressions.
- **Pitch accent**
