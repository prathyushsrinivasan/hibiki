# Ideas

## Content catalogue

The [Excel content catalogue](content/catalogue/hibiki-content-catalogue.xlsx)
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
are recorded in [the catalogue manifest](content/catalogue/manifest.json).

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
