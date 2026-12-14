import { languageName, type LearningLanguage } from "./languages.ts";
import type { Comparison } from "./audio";

const comments = {
  low: [
    "Are we practicing {language}, or did karaoke just crash the lesson?",
    "The native speaker drew a melody. You submitted modern art.",
    "That contour has entered witness protection.",
    "Your pitch and pace have agreed to disagree with the recording.",
    "The reference called. It would like its entire melody back.",
    "Bold remix. The original is still waiting for a cover version.",
    "The melody left the group chat. Play it once more and invite it back.",
    "That take went sightseeing. The sentence stayed home.",
  ],
  developing: [
    "Somewhere in there, {language} is trying to get a word in.",
    "The melody is playing hide-and-seek. Currently winning.",
    "Your voice took the scenic route. Try following the green line home.",
    "A few familiar turns. Several unauthorized exits.",
    "The reference ordered a cover. You delivered a reboot.",
    "The melody is loading. Please do not close this lesson.",
    "There’s a resemblance. The reference would still ask for ID.",
    "An ambitious first draft. The rises and falls want a second meeting.",
  ],
  middle: [
    "Recognizable melody. A few notes are freelancing.",
    "You’ve got the route. Stop taking little detours.",
    "Close enough to wave at the original. Not quite close enough to borrow money.",
    "The melody showed up. It just forgot a few things.",
    "A respectable cover with some suspicious creative choices.",
    "The green line is nodding. Occasionally wincing.",
    "Your {language} melody has a plot. The ending needs editing.",
    "Decent resemblance. The pitch police have downgraded this to a warning.",
  ],
  high: [
    "The reference is getting nervous. You’re learning its tricks.",
    "That melody understood the assignment. Mostly.",
    "A solid cover. Just a few notes trying to launch solo careers.",
    "The green line approves. Reluctantly, to protect its ego.",
    "You’re close enough that the original has started checking over its shoulder.",
    "The rises and falls are behaving. Suspiciously well.",
    "That sounded like a plan instead of a pitch-related incident.",
    "Your contour has stopped improvising and started paying attention.",
  ],
  excellent: [
    "The reference would like to know who gave you its homework.",
    "That contour is practically wearing the original’s clothes.",
    "Pitch and pace both showed up dressed for the occasion.",
    "The green line has filed a complaint about identity theft.",
    "That melody has receipts. Keep them.",
    "The reference called. Apparently you’re competition now.",
    "A very convincing cover. The original is requesting royalties.",
    "Your voice followed the route so closely it deserves loyalty points.",
  ],
  pitchNeedsWork: [
    "Pace: punctual. Pitch: attending a completely different lesson.",
    "You caught the train. The melody got on the wrong one.",
    "Excellent schedule. Questionable altitude choices.",
    "Your timing brought a watch. Your pitch brought a kazoo.",
    "Same journey time. Dramatically different roller coaster.",
    "The pace is on payroll. The pitch is an unpaid intern.",
    "Your rhythm knows {language}. Your contour is exploring other opportunities.",
    "Right length, surprise melody. Listen for the biggest rise and fall.",
  ],
  slow: [
    "The melody arrived. Eventually. It stopped for coffee on the way.",
    "Good pitch shape. That sentence does not need an intermission.",
    "Your contour has the map. Your pace is walking in flip-flops.",
    "Nice rises and falls. Now release the sentence from slow motion.",
    "The melody matches. The reference has aged while waiting.",
    "Pitch understood the assignment. Pace asked for an extension.",
    "A lovely contour with a generous sightseeing budget.",
    "You found the melody. Bring it home before the next season starts.",
  ],
  fast: [
    "The melody is there. Why is it fleeing the scene?",
    "Good pitch. This is {language} practice, not a speedrun.",
    "Your contour got the memo. Your pace ate three espressos.",
    "Nice rises and falls. Let them breathe between appointments.",
    "You found the melody and immediately put it on an express train.",
    "Pitch is doing well. Pace appears to have a flight to catch.",
    "That contour is promising. Give the reference time to recognize it.",
    "The tune is right. The fast-forward button is getting carried away.",
  ],
  uneven: [
    "Some sections nailed it. Others appear to have sent a substitute.",
    "That contour has a star employee and a department under investigation.",
    "A few excellent turns. A few turns that need legal representation.",
    "Parts of that melody deserve applause. Parts owe them an apology.",
    "Your contour has a highlight reel and a blooper reel in the same take.",
    "Some rises and falls are loyal. Others are plotting a spin-off.",
    "The melody keeps switching between lead actor and confused extra.",
    "A promising contour with a few unsupervised sections.",
  ],
};

// These are delivery jokes, never speech-recognition or proficiency judgments.
// A take's seed keeps its comment stable through playback and save retries.
export function scoreComment(
  result: Comparison,
  language: LearningLanguage,
  seed: string,
): string {
  let category: keyof typeof comments;
  if (result.pitch < 60 && result.timing >= 80) category = "pitchNeedsWork";
  else if (result.pitch >= 75 && result.timing < 65)
    category = result.pace > 1 ? "slow" : "fast";
  else if (
    result.pitch >= 60 &&
    result.pitch < 90 &&
    result.sections &&
    result.sections.length >= 2 &&
    Math.max(...result.sections.map((s) => s.difference)) >= 4 &&
    Math.max(...result.sections.map((s) => s.difference)) -
      Math.min(...result.sections.map((s) => s.difference)) >=
      2
  )
    category = "uneven";
  else
    category =
      result.overall < 40
        ? "low"
        : result.overall < 60
          ? "developing"
          : result.overall < 75
            ? "middle"
            : result.overall < 90
              ? "high"
              : "excellent";
  let hash = 2166136261;
  for (const char of seed)
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const pool = comments[category];
  return pool[(hash >>> 0) % pool.length].replaceAll(
    "{language}",
    language === "zh" ? "Chinese" : languageName(language),
  );
}
