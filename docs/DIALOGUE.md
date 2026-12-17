# Japanese dialogue on word cards

Choose **Show meaning** in a lesson or review. On supported cards, tap a
scene under **Hear it on YouTube**, then press Play. **Open on YouTube**
starts at the same point if the embedded player is unavailable. The external
player can continue beyond the clip. The card tour skips videos.

Hibiki looks up a local [list of scenes](../src/dialogue.ts) by Japanese word
ID, including aliases for downloaded words. No search, thumbnail or player
request goes to YouTube when a card appears. Choosing a scene loads a
YouTube privacy-enhanced embed. YouTube receives the player request and
controls playback and captions. Closing the dialog, backgrounding Hibiki or
going offline removes the player. Offline study still uses the original
recordings. Videos never enter the app bundle, audio packs or backups.

## Initial selections

The links below lead to the original uploads. The times come from creator
chapters or the duration of a short. They cover the exchange, so the
target word may occur partway through. The labels in Hibiki describe
the situations in our own words.

| Source | Time | Words | Evidence |
| --- | --- | --- | --- |
| [Hanamaru Japanese, greetings](https://www.youtube.com/watch?v=cDsiokUind4&t=318s) | 5:18–5:49 and 7:23–7:43 | こんにちは, ありがとう, どうぞ | Second conversation and its listening replay in the video description. [Publisher dialogue](https://www.hanamarujapanese.com/en/episodes/sorry-and-thank-you-in-japanese) |
| [KODAWARI Sensei](https://www.youtube.com/watch?v=7NlM0x4A3jw) | 0:00–0:23 | 本当, ありがとう, 何, ちょっと, 待つ | Creator's casual and polite responses, including the request form 待って |
| [Hanamaru Japanese, possessions](https://www.youtube.com/watch?v=Hpg1DE0IlM8&t=373s) | 6:13–6:41 | あの, 帽子, 本 | [Sibling conversation](https://www.hanamarujapanese.com/en/episodes/this-umbrella-and-that-one-too-in-japanese) |
| [Hanamaru Japanese, questions](https://www.youtube.com/watch?v=lhR69bCwxMw&t=48s) | 0:48–1:20 | 何 | Creator's chapter on asking what something is |
| [Hanamaru Japanese, lost items](https://www.youtube.com/watch?v=lhR69bCwxMw&t=442s) | 7:22–8:05 | あの, 明日, どうぞ, ありがとう | [Returning belongings](https://www.hanamarujapanese.com/en/episodes/pointing-at-things-and-asking-whose-in-japanese) |
| [Hanamaru Japanese, introductions](https://www.youtube.com/watch?v=zgPyz2_IERc&t=362s) | 6:02–6:47 | 先生, 名前 | [School introductions](https://www.hanamarujapanese.com/en/episodes/saying-who-you-are-and-asking-who-someone-is-in-japanese) |

## Adding a scene

1. Find the word in `wordById`. Search for the word or an inflected form
   in publisher dialogue or a service such as YouGlish. Check the sense,
   speaker and timing against the same YouTube upload. A match in another
   edition can have different timestamps.
2. Check the original upload's embed permissions and country availability.
   On 17 December 2026 the selected uploads returned YouTube oEmbed players
   and listed both India and Japan in their region metadata. Availability can
   change. Test the actual embed as well. Country metadata cannot confirm
   playback on a particular phone or network.
3. Add one entry per scene with the canonical Japanese IDs, creator, original
   scene label, video ID and absolute start and end seconds. Record the source
   here. The first release stores no subtitle text. Only include a subtitle
   when redistribution is authorized, with its credit and permission URL.
   Leave other captions in the player.
4. Run `npm run check` and `npm run test:all-browsers`. The automated
   browser checks use a stand-in for YouTube. Verify live playback separately
   using the [device checklist](DEVICE_TESTING.md).
