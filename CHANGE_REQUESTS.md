# Requested changes

Implemented/reviewed November 27, 2026 after pulling `e015ebb`.

- [x] Remove the requested onboarding slogans and device-progress paragraph.
- [x] Use matching speaker/stop icons for word and sentence playback. Add
  sentence replay beside the revealed meaning.
- [x] Replace unexplained sentence dots with a listen/reveal instruction.
- [x] Show quiet/insufficient-recording failures once; retain distinct storage
  failures and clipping feedback.
- [x] Ask for a language first, then show six starting levels and their actual
  pack. Keep reading support separate from vocabulary placement.
- [x] Add an optional check: five randomized words per stage, four correct to
  advance, two misses to stop, at most thirty questions.
- [x] Save language-specific routes, offer practice preferences and the selected
  pack's verified download/file installation, and enter the selected set.
  Offline learners can use bundled starters while retaining the chosen route.
- [x] Show Add language for a single language; restore the toggle when the second
  is added. Preserve existing profiles, paused sessions, due reviews, and backups.
- [x] Address future multi-context stages, gamification, profile tradeoffs, and
  illustration/animation placement in [IDEAS.md](IDEAS.md#november-26-product-requests).
  These requested proposals are documented; profiles, gamification, and extra
  senses are not enabled features.

Final verification results are recorded in STATUS.md.

The original requests follow.

## November 26 

- Remove the "Make yourself at home"
- Remove Learn common words, hear them in useful expressions, then try them in everyday situations."
- Remove Your progress stays on this device...."
- Have the same icon for both the word and Sentence to play, its confusing when both do the same but different icons
- The 3 dots in the sentence portion are a bit weird, it took me a bit of time to understand the purpose.
- Recording too quiet. Move closer or increase microphone input, then try again. That shows up twice not once, like 2 of those boxes one below the other
- For the second stage after reveal clicking reveal meaning I like that we can hear the word again, but in the top corner of sentence meaning I would like to give the same icon for them to listen to the sentence
- Future purpose, but words that can be used in different contexts/multiple meaning could have multiple stages not just 2
- I don't understand what changes if user clicks I'm new vs I know a little, to me atleast its showning the same set
- The app asks what level is a user but its not very clear to which language, because the app does not ask which language are they mainly trying to learn. 
- If the user selects only 1 language no need the toggle, instead it could be another button
- New user flow, tell me if any edits is needed:
Which language do you want to learn
Chooses 1 initially
Starting point: I'm starting out/I know a little/few more categories/Not sure
If not sure clicked then we go through a quiz of words from beginner-1, then beginner-2 and so on until they hit a block. Use a good algo to detect where to stop the quiz and what level to give them and change the starting set of theirs accordingly. 
Let them choose their learning preferences other than whats done so far
Bring them into learning that level's set
Download the optional set for it and merge the main set maybe renaming it and stuff


- Give me some gamification concepts I can eventually add like streaks
- Give me the ups, downs and feasibility of letting the user create profiles 
- Give ideas for where to add good animations, pngs, gifs - like how duolingo does it



