import test from "node:test";
import { wordSets } from "../src/curriculum.ts";
import assert from "node:assert/strict";
import {
  placementProgress,
  placementQuestion,
  learningStages,
} from "../src/placement.ts";
import {
  emptyLearning,
  dueWords,
  learningSets,
  learningWords,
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
  for (const language of ["ja", "zh", "fr"] as const) {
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

test("changing levels hides starter reviews without losing their schedule", () => {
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
  assert.equal(recommendedSet(state, "ja"), undefined);
  assert.equal(startDailyLesson(state, "ja").active, undefined);
  installedPackIds.add(pack.id);
  try {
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
    const now = 1000 + 11 * 60000;
    state.events = bundled.events;
    assert.deepEqual(dueWords(state, "ja", now), []);
    const rated = advanceLesson(session, "again", 1000, false, "again");
    const next = startDailyLesson(
      { ...state, events: [...state.events, ...rated.events] },
      "ja",
      now,
      "review",
    );
    assert.equal(next.active!.steps[0].targetId, pack.entries[0].word.id);
    assert.equal(next.active!.steps[0].review, true);
    state.onboarding.paths!.ja!.packId = "ja-beginner-1";
    assert.equal(dueWords(state, "ja", now)[0].id, "ja-hello");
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

for (const language of ["ja", "zh", "fr"] as const) {
  test(
    language + " skips bundled vocabulary at every level above Beginner 1",
    () => {
      const packs = optionalPacks.filter((p) => p.language === language);
      packs.forEach((p) => installedPackIds.add(p.id));
      try {
        for (const [stage] of learningStages.slice(1)) {
          const pack = packs.find((p) => p.id === `${language}-${stage}`)!;
          const state = emptyLearning();
          state.onboarding = {
            level: "starting",
            dailyWords: 3,
            paths: {
              [language]: {
                packId: pack.id,
                placement: "quiz",
                readingSupport: true,
              },
            },
          };
          assert.ok(learningSets(state, language).every((set) => set.packId));
          assert.ok(
            learningWords(state, language).every((word) => word.packId),
          );
          const lesson = startDailyLesson(state, language).active!;
          assert.equal(lesson.setId, pack.id);
          assert.deepEqual(
            lesson.steps.map((s) => s.targetId),
            pack.entries.slice(0, 3).map((e) => e.word.id),
          );
        }
      } finally {
        packs.forEach((p) => installedPackIds.delete(p.id));
      }
    },
  );
  test(
    language +
      " Beginner 1 introduces every core word in order before the optional level",
    () => {
      const packs = optionalPacks.filter((p) => p.language === language);
      const pack = packs.find((p) => p.id.endsWith("beginner-1"))!;
      const core = wordSets.filter((set) => set.language === language);
      const ids = [...new Set(core.flatMap((set) => set.wordIds))];
      const state = emptyLearning();
      state.onboarding = {
        level: "some",
        dailyWords: 3,
        languages: [language],
        paths: {
          [language]: {
            packId: pack.id,
            placement: "self",
            readingSupport: false,
          },
        },
      };
      const now = new Date(2026, 11, 16, 12).getTime();
      const yesterday = now - 86400000;
      packs.forEach((p) => installedPackIds.add(p.id));
      try {
        const first = advanceLesson(
          startDailyLesson(state, language, yesterday, "first"),
          "correct",
          yesterday,
          false,
          "easy",
        ).events[0];
        for (const [i, id] of ids.entries()) {
          const session = startDailyLesson(
            state,
            language,
            now,
            "core",
          ).active!;
          assert.equal(session.steps[0].targetId, id);
          assert.deepEqual(
            session.steps.map((step) => step.targetId),
            ids.slice(i, i + session.steps.length),
          );
          assert.equal(
            session.setId,
            core.find((set) => set.wordIds.includes(id))!.id,
          );
          state.events.push({
            ...first,
            id: "learned-" + i,
            targetId: id,
            setId: session.setId,
          });
        }
        const next = startDailyLesson(state, language, now, "optional").active!;
        assert.equal(next.setId, pack.id);
        assert.equal(
          next.steps[0].targetId,
          pack.entries.find(
            (entry) => !ids.includes(canonicalWordId(entry.word.id)),
          )!.word.id,
        );
      } finally {
        packs.forEach((p) => installedPackIds.delete(p.id));
      }
    },
  );
}
