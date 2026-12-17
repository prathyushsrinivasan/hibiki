import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bundledClips } from "../src/bundledAudio.ts";
import {
  words,
  wordSets,
  expressions,
  expressionById,
  wordById,
} from "../src/curriculum.ts";
import {
  activateSession,
  activeSession,
  advanceLesson,
  dueWords,
  dailyLearning,
  weekPractice,
  emptyLearning,
  endLesson,
  learningEvidence,
  mergeLearning,
  ratingDelay,
  recommendedSet,
  startLesson,
  startDailyLesson,
  validateLearning,
  wordMemory,
} from "../src/learning.ts";
import type { LearningEvent } from "../src/learning.ts";
import {
  accentLevels,
  japaneseAccents,
  mandarinTones,
} from "../src/prosody.ts";
const DAY = 86400000,
  now = Date.now() - 60 * DAY;
function event(
  date: number,
  rating: NonNullable<LearningEvent["rating"]> = "good",
): LearningEvent {
  return {
    id: `event-${date}-${rating}`,
    sessionId: "test-session",
    setId: "ja-small-connections",
    targetId: "ja-thanks",
    targetType: "word",
    kind: "recall",
    outcome: rating === "again" ? "again" : "correct",
    source: "self",
    date,
    rating,
  };
}
test("every starter word has its own human audio and a distinct complete contextual example", () => {
  const audio = JSON.parse(
    readFileSync(new URL("../src/word-audio.json", import.meta.url), "utf8"),
  );
  const clips = new Map(bundledClips.map((clip) => [clip.id, clip]));
  assert.equal(
    Object.keys(audio).length,
    words.filter((word) => !word.frequencyRank && !word.curated).length,
  );
  for (const word of words.filter(
    (word) => !word.frequencyRank && !word.curated,
  )) {
    const isolated = audio[word.id];
    assert.equal(isolated.kind, "human");
    assert.match(isolated.source, /^https:\/\//);
    const bytes = readFileSync(
      new URL("../public" + isolated.url, import.meta.url),
    );
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
    const clip = clips.get(word.exampleClipId ?? word.clipId) as {
      language: string;
      text: string;
      url: string;
    };
    assert.equal(clip.language, word.language);
    assert.notEqual(clip.url, isolated.url);
    assert.ok(clip.text.length > word.text.length, word.id);
    assert.ok(
      expressions.some(
        (e) =>
          e.clipId === (word.exampleClipId ?? word.clipId) &&
          e.wordIds.includes(word.id),
      ),
    );
  }
});
test("new sessions contain straightforward word cards with no quiz stages", () => {
  let state = startLesson(
    emptyLearning(),
    "ja-small-connections",
    now,
    "cards-session",
  );
  assert.deepEqual(
    state.active!.steps.map((step) => step.kind),
    ["card", "card", "card"],
  );
  state = advanceLesson(
    state,
    "correct",
    now + 1,
    true,
    "good",
    "ja-context-greet",
  );
  assert.equal(state.active!.index, 1);
  assert.equal(state.events[0].kind, "recall");
  assert.equal(state.events[0].source, "self");
  assert.equal(state.events[1].kind, "imitation");
  assert.equal(state.events[1].source, "recording");
  assert.equal(learningEvidence(state, "ja").understood, 0);
  while (state.active)
    state = advanceLesson(
      state,
      "correct",
      now + state.events.length + 2,
      false,
      "good",
    );
  assert.equal(state.sessions.length, 1);
  assert.equal(learningEvidence(state, "ja").recalled, 3);
  assert.equal(learningEvidence(state, "zh").encountered, 0);
});
test("Japanese and Mandarin sessions retain their own positions and never block each other", () => {
  let state = startLesson(
    emptyLearning(),
    "ja-small-connections",
    now,
    "japanese-session",
  );
  state = advanceLesson(state, "correct", now + 1, false, "good");
  state = startLesson(
    state,
    "zh-first-connections",
    now + 2,
    "mandarin-session",
  );
  assert.equal(activeSession(state, "zh")!.index, 0);
  assert.equal(activeSession(state, "ja")!.index, 1);
  state = advanceLesson(state, "again", now + 3, false, "again");
  state = activateSession(state, "ja");
  assert.equal(state.active!.id, "japanese-session");
  assert.equal(state.active!.index, 1);
  assert.equal(activeSession(state, "zh")!.index, 1);
  const restored = validateLearning(JSON.parse(JSON.stringify(state)));
  assert.equal(activeSession(restored, "zh")!.id, "mandarin-session");
  state = endLesson(restored, "ja");
  assert.equal(activeSession(state, "ja"), undefined);
  assert.equal(activeSession(state, "zh")!.index, 1);
});
test("Anki ratings schedule Again, Hard, Good, and Easy separately without same-day inflation", () => {
  assert.equal(wordMemory([event(now)], "ja-thanks").due, now + DAY);
  assert.equal(
    wordMemory([event(now, "again")], "ja-thanks").due,
    now + 600000,
  );
  assert.equal(wordMemory([event(now, "hard")], "ja-thanks").due, now + DAY);
  assert.equal(
    wordMemory([event(now, "easy")], "ja-thanks").due,
    now + 3 * DAY,
  );
  const events = [event(now), event(now + 1000), event(now + 2000)];
  assert.equal(wordMemory(events, "ja-thanks").streak, 1);
  assert.equal(
    wordMemory([...events, event(now + DAY)], "ja-thanks").due,
    now + 4 * DAY,
  );
  assert.equal(ratingDelay(emptyLearning(), "ja-thanks", "good", now), "1 day");
  assert.equal(
    ratingDelay(emptyLearning(), "ja-thanks", "easy", now),
    "3 days",
  );
});
test("review sessions only contain due words in the chosen language", () => {
  const state = { ...emptyLearning(), events: [event(now)] };
  assert.equal(dueWords(state, "ja", now).length, 0);
  assert.equal(dueWords(state, "ja", now + 2 * DAY).length, 1);
  assert.equal(dueWords(state, "zh", now + 2 * DAY).length, 0);
  const set = recommendedSet(state, "ja", now + 2 * DAY)!;
  const review = startLesson(
    state,
    set.id,
    now + 2 * DAY,
    "review-session",
    true,
  );
  assert.deepEqual(review.active!.steps, [
    { kind: "card", targetId: "ja-thanks", review: true },
  ]);
});
test("pitch diagrams preserve mora count and distinguish a final drop from heiban", () => {
  for (const word of words.filter(
    (word) => !word.frequencyRank && !word.curated,
  )) {
    if (word.language === "ja") {
      const pattern = japaneseAccents[word.id];
      assert.ok(pattern);
      assert.ok(pattern.drop >= 0 && pattern.drop <= pattern.morae.length);
      assert.equal(
        accentLevels(pattern.morae, pattern.drop, true).length,
        pattern.morae.length + 1,
      );
    } else if (word.language === "zh") {
      assert.equal(
        mandarinTones[word.id].tones.length,
        mandarinTones[word.id].syllables.length,
      );
    }
  }
  assert.deepEqual(accentLevels(["は", "し"], 2, true), ["L", "H", "L"]);
  assert.deepEqual(accentLevels(["あ", "め"], 0, true), ["L", "H", "H"]);
  assert.deepEqual(mandarinTones["zh-you"].tones, [3]);
});
test("legacy quiz sessions migrate to word cards while retaining their previous evidence", () => {
  const legacy = {
    ...emptyLearning(),
    version: 1,
    events: [event(now)],
    active: {
      id: "old-session",
      setId: "ja-small-connections",
      startedAt: now,
      index: 1,
      steps: [
        { kind: "word", targetId: "ja-hello" },
        { kind: "recognize", targetId: "ja-hello" },
      ],
    },
  };
  const upgraded = validateLearning(legacy);
  assert.equal(upgraded.version, 2);
  assert.equal(upgraded.active!.id, "old-session-cards");
  assert.ok(upgraded.active!.steps.every((step) => step.kind === "card"));
  assert.equal(upgraded.events.length, 1);
  assert.throws(
    () =>
      validateLearning({ ...legacy, active: { ...legacy.active, index: 99 } }),
    /invalid/,
  );
});
test("backup merging retains both languages and advances a stale card cursor past saved ratings", () => {
  const old = startLesson(
    emptyLearning(),
    "ja-small-connections",
    now,
    "paused-session",
  );
  const advanced = advanceLesson(old, "correct", now + 1, false, "good");
  const chinese = startLesson(
    advanced,
    "zh-first-connections",
    now + 2,
    "chinese-session",
  );
  const merged = mergeLearning(old, chinese);
  assert.equal(activeSession(merged, "ja")!.index, 1);
  assert.equal(activeSession(merged, "zh")!.index, 0);
  assert.equal(merged.events.length, 1);
  assert.equal(
    new Set(merged.events.map((e) => e.id)).size,
    merged.events.length,
  );
});
test("restored cards reject invalid IDs, wrong-language paused sessions, and duplicate evidence", () => {
  const state = startLesson(
    emptyLearning(),
    "ja-small-connections",
    now,
    "valid-session",
  );
  for (const invalid of [
    { ...state, active: { ...state.active, index: 999 } },
    {
      ...state,
      active: {
        ...state.active,
        steps: [{ kind: "card", targetId: "zh-you" }],
      },
    },
    { ...state, paused: { zh: state.active } },
    { ...state, events: [event(now), event(now)] },
    { ...state, events: [{ ...event(now), rating: "invented" }] },
  ])
    assert.throws(() => validateLearning(invalid), /invalid/);
  for (const set of wordSets)
    for (const id of set.wordIds)
      assert.equal(wordById.get(id)!.language, set.language);
  for (const expression of expressions)
    for (const id of expression.wordIds)
      assert.ok(expressionById.has(expression.id) && wordById.has(id));
});

test("new ten-word sets advance to unseen words and respect one word goal including due reviews", () => {
  let state = {
    ...emptyLearning(),
    onboarding: { level: "starting" as const, dailyWords: 3 as const },
  };
  const set = wordSets.find((set) => set.id === "ja-frequency-01")!;
  state = startLesson(state, set.id, now, "frequency-first");
  const first = state.active!.steps.map((step) => step.targetId);
  for (let i = 0; i < 3; i++)
    state = advanceLesson(state, "correct", now + i, false, "good");
  state = startLesson(state, set.id, now + 1000, "frequency-second");
  assert.equal(state.active!.steps.length, 3);
  assert.ok(
    state.active!.steps.every((step) => !first.includes(step.targetId)),
  );
  state = endLesson(state, "ja");
  state = startLesson(state, set.id, now + 2 * DAY, "frequency-review");
  assert.equal(state.active!.steps.length, 3);
  assert.ok(state.active!.steps.every((step) => step.review));
});

test("manual set study leaves other sets' due reviews for the daily lesson", () => {
  const state = { ...emptyLearning(), events: [event(now)] };
  const later = now + 2 * DAY;
  const set = wordSets.find((set) => set.id === "ja-frequency-01")!;
  const lesson = startLesson(state, set.id, later, "manual");
  assert.deepEqual(
    lesson.active!.steps.map((step) => step.targetId),
    set.wordIds.slice(0, 3),
  );
  const daily = startDailyLesson(endLesson(lesson, "ja"), "ja", later, "daily");
  assert.deepEqual(daily.active!.steps, [
    { kind: "card", targetId: "ja-thanks", review: true },
  ]);
});

test("finishing the daily goal with Again ratings stops new words and offers only due reviews", () => {
  const morning = new Date(2026, 10, 26, 9).getTime();
  let state = startDailyLesson(emptyLearning(), "ja", morning, "daily-goal");
  const targets = state.active!.steps.map((step) => step.targetId);
  for (const rating of ["again", "again", "good"] as const)
    state = advanceLesson(
      state,
      rating === "again" ? "again" : "correct",
      morning,
      false,
      rating,
    );
  assert.equal(state.active, undefined);
  assert.deepEqual(dailyLearning(state, "ja", morning), {
    goal: 3,
    practiced: 3,
    remaining: 0,
    complete: true,
    nextReviewAt: morning + 600000,
  });
  assert.throws(
    () => startDailyLesson(state, "ja", morning + 1000),
    /daily goal is complete/,
  );
  state = startDailyLesson(state, "ja", morning + 600000, "daily-review");
  assert.deepEqual(
    state.active!.steps.map((step) => step.targetId).sort(),
    targets.slice(0, 2).sort(),
  );
  assert.ok(state.active!.steps.every((step) => step.review));
  for (let i = 0; i < 2; i++)
    state = advanceLesson(state, "correct", morning + 600000, false, "good");
  assert.equal(dailyLearning(state, "ja", morning + 600000).practiced, 3);
  assert.throws(
    () => startDailyLesson(state, "ja", morning + 601000),
    /daily goal is complete/,
  );
  const tomorrow = startDailyLesson(state, "ja", morning + DAY, "tomorrow");
  assert.equal(dailyLearning(state, "ja", morning + DAY).complete, false);
  assert.equal(tomorrow.active!.steps.length, 1);
  assert.equal(tomorrow.active!.steps[0].review, true);
});

test("the daily session uses only the remaining goal and keeps languages independent", () => {
  const morning = new Date(2026, 10, 26, 9).getTime();
  let state = startDailyLesson(emptyLearning(), "ja", morning, "partial");
  state = advanceLesson(state, "correct", morning, false, "good");
  state = endLesson(state, "ja");
  state = startDailyLesson(state, "ja", morning + 1000, "remaining");
  assert.equal(state.active!.steps.length, 2);
  assert.ok(state.active!.steps.every((step) => step.targetId !== "ja-hello"));
  assert.equal(dailyLearning(state, "zh", morning).practiced, 0);
  const chinese = startDailyLesson(state, "zh", morning + 1000, "chinese");
  assert.equal(chinese.active!.steps.length, 3);
});

test("French setup and reviews merge with both legacy sessions without inventing a pack", () => {
  let legacy = startDailyLesson(emptyLearning(), "ja", now, "japanese");
  legacy.onboarding = { level: "some", dailyWords: 3 };
  legacy = startDailyLesson(legacy, "zh", now, "mandarin");
  let french = startDailyLesson(emptyLearning(), "fr", now, "french");
  french.onboarding = {
    level: "starting",
    dailyWords: 3,
    languages: ["fr"],
    paths: { fr: { placement: "self", readingSupport: true } },
  };
  french = advanceLesson(french, "again", now, false, "again");
  const merged = mergeLearning(
    legacy,
    validateLearning(JSON.parse(JSON.stringify(french))),
  );
  assert.deepEqual(merged.onboarding?.languages, ["ja", "zh", "fr"]);
  assert.equal(activeSession(merged, "fr")?.index, 1);
  assert.equal(activeSession(merged, "ja")?.id, "japanese");
  assert.equal(activeSession(merged, "zh")?.id, "mandarin");
  assert.equal(dueWords(merged, "fr", now + 600000)[0].id, "fr-bonjour");
  assert.equal(dueWords(merged, "zh", now + 600000).length, 0);
  const path = merged.onboarding!.paths!.fr!;
  for (const bad of [
    { packId: "fr-advanced-3" },
    { packId: "ja-advanced-1" },
    { placement: "quiz" },
    { readingSupport: "true" },
  ]) {
    assert.throws(() =>
      validateLearning({
        ...merged,
        onboarding: {
          ...merged.onboarding,
          paths: { fr: { ...path, ...bad } },
        },
      }),
    );
  }
});

test("practice week counts distinct words per local date, starting Monday across a year boundary", () => {
  const monday = new Date(2026, 11, 28, 0, 1).getTime();
  const sunday = new Date(2027, 0, 3, 23, 59).getTime();
  const state = {
    ...emptyLearning(),
    events: [
      event(monday - 120000),
      event(monday),
      event(monday + 60000, "again"),
      { ...event(monday + 120000), targetId: "ja-hello" },
      {
        ...event(monday + 600000),
        outcome: "skipped" as const,
        targetId: "ja-water",
      },
      event(sunday),
      event(sunday + 120000),
    ],
  };
  const days = weekPractice(state, "ja", sunday);
  assert.deepEqual(
    days.map((day) => day.count),
    [2, 0, 0, 0, 0, 0, 1],
  );
  assert.equal(days[0].date.getDay(), 1);
  assert.equal(days[6].date.getDay(), 0);
  assert.ok(weekPractice(state, "zh", monday).every((day) => day.count === 0));
});
