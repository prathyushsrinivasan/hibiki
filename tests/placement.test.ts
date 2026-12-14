import test from "node:test";
import assert from "node:assert/strict";
import {
  placementProgress,
  placementQuestion,
  learningStages,
} from "../src/placement.ts";
import {
  emptyLearning,
  validateLearning,
  recommendedSet,
  mergeLearning,
  startDailyLesson,
  advanceLesson,
} from "../src/learning.ts";
import {
  optionalPacks,
  installedPackIds,
  canonicalWordId,
} from "../src/optionalContent.ts";

test("placement stops at the first blocked stage and has a thirty-question ceiling", () => {
  assert.deepEqual(placementProgress([false, false]), {
    stage: 0,
    question: 2,
    done: true,
  });
  assert.deepEqual(placementProgress([true, true, false, true, true]), {
    stage: 1,
    question: 0,
    done: false,
  });
  assert.deepEqual(
    placementProgress([true, true, true, true, false, true, false, false]),
    { stage: 1, question: 3, done: true },
  );
  assert.deepEqual(placementProgress(Array(30).fill(true)), {
    stage: 5,
    question: 5,
    done: true,
  });
  assert.equal(placementQuestion("ja", [false, false]), undefined);
  assert.equal(placementQuestion("fr", []), undefined);
  for (const language of ["ja", "zh"] as const) {
    const ids = new Set<string>();
    for (let index = 0; index < 30; index++) {
      const question = placementQuestion(
        language,
        Array(index).fill(true),
        1234,
      )!;
      assert.equal(question.choices.length, 4);
      assert.equal(new Set(question.choices).size, 4);
      assert.equal(
        question.choices.filter((choice) => choice === question.correct).length,
        1,
      );
      assert.equal(question.word.language, language);
      const stageKey = `${Math.floor(index / 5)}-${question.word.id}`;
      assert.ok(!ids.has(stageKey));
      ids.add(stageKey);
    }
  }
  assert.notEqual(
    placementQuestion("ja", [], 1234)!.word.id,
    placementQuestion("ja", [], 9876)!.word.id,
  );
});

test("paths change new-word order, preserve due reviews, and fall back offline", () => {
  const pack = optionalPacks.find((p) => p.id === "ja-intermediate-1")!;
  const state = emptyLearning();
  state.onboarding = {
    level: "some",
    dailyWords: 3,
    languages: ["ja"],
    paths: {
      ja: { packId: pack.id, placement: "self", readingSupport: false },
    },
  };
  assert.equal(recommendedSet(state, "ja").packId, undefined);
  installedPackIds.add(pack.id);
  try {
    assert.equal(recommendedSet(state, "ja").id, pack.id);
    const session = startDailyLesson(state, "ja", 1000, "placed");
    assert.equal(session.active!.setId, pack.id);
    assert.equal(session.active!.steps[0].targetId, pack.entries[0].word.id);
    assert.equal(
      state.events.length,
      0,
      "placement never invents remembered words",
    );
    const bundled = advanceLesson(
      startDailyLesson(emptyLearning(), "ja", 1000, "old"),
      "again",
      1000,
      false,
      "again",
    );
    const next = startDailyLesson(
      { ...state, events: bundled.events },
      "ja",
      1000 + 11 * 60000,
      "review",
    );
    assert.equal(
      canonicalWordId(next.active!.steps[0].targetId),
      canonicalWordId(bundled.events[0].targetId),
    );
    assert.equal(next.active!.steps[0].review, true);
  } finally {
    installedPackIds.delete(pack.id);
  }
});

test("path data survives validation and backup merge without losing the other language", () => {
  const a = emptyLearning(),
    b = emptyLearning();
  a.onboarding = {
    level: "starting",
    dailyWords: 3,
    languages: ["ja"],
    paths: {
      ja: { packId: "ja-beginner-2", placement: "quiz", readingSupport: true },
    },
  };
  b.onboarding = {
    level: "some",
    dailyWords: 5,
    languages: ["zh"],
    paths: {
      zh: { packId: "zh-advanced-1", placement: "self", readingSupport: false },
    },
  };
  const restored = validateLearning(JSON.parse(JSON.stringify(a)));
  const merged = mergeLearning(restored, b);
  assert.deepEqual(merged.onboarding!.languages, ["ja", "zh"]);
  assert.equal(merged.onboarding!.paths!.ja!.packId, "ja-beginner-2");
  assert.equal(merged.onboarding!.paths!.zh!.packId, "zh-advanced-1");
  for (const paths of [
    { ja: { ...a.onboarding.paths!.ja, packId: "zh-beginner-1" } },
    { xx: a.onboarding.paths!.ja },
    { ja: null },
    [],
  ]) {
    assert.throws(() =>
      validateLearning({ ...a, onboarding: { ...a.onboarding, paths } }),
    );
  }
  for (const languages of [[], ["ja", "ja"], ["ko"], "ja"])
    assert.throws(() =>
      validateLearning({ ...a, onboarding: { ...a.onboarding, languages } }),
    );
  for (const [stage] of learningStages)
    assert.doesNotThrow(() =>
      validateLearning({
        ...a,
        onboarding: {
          ...a.onboarding,
          paths: { ja: { ...a.onboarding!.paths!.ja!, packId: `ja-${stage}` } },
        },
      }),
    );
});
