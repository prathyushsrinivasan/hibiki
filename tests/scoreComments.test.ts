import test from "node:test";
import assert from "node:assert/strict";
import { scoreComment } from "../src/scoreComments.ts";
import type { Comparison } from "../src/audio.ts";

const result = (pitch: number, timing: number, pace = 1): Comparison => ({
  pitch,
  timing,
  overall: Math.round(pitch * 0.75 + timing * 0.25),
  pace,
  error: 0,
});
const pool = (value: Comparison, language: "ja" | "zh" | "fr" = "ja") =>
  new Set(
    Array.from({ length: 200 }, (_, i) =>
      scoreComment(value, language, `take-${i}`),
    ),
  );

test("score comments distinguish pitch/pace mismatches, speed direction, and uneven sections", () => {
  const poorPitch = pool(result(30, 95));
  const slow = pool(result(90, 40, 1.8));
  const fast = pool(result(90, 40, 0.55));
  const excellent = pool(result(98, 98));
  assert.equal(poorPitch.size, 8);
  assert.equal(slow.size, 8);
  assert.equal(fast.size, 8);
  assert.equal(excellent.size, 8);
  for (const comment of poorPitch) assert.ok(!excellent.has(comment));
  for (const comment of slow) assert.ok(!fast.has(comment));
  const sections = [0, 1].map((i) => ({
    start: i,
    end: i + 1,
    attemptStart: i,
    attemptEnd: i + 1,
    difference: i ? 1 : 6,
    note: "Different movement",
  }));
  const uneven = pool({ ...result(70, 80), sections });
  assert.equal(uneven.size, 8);
  for (const comment of uneven) assert.ok(!pool(result(70, 80)).has(comment));
});

test("all score ranges have varied comments, stable per take and appropriate language names", () => {
  for (const score of [20, 50, 65, 80, 98])
    assert.equal(pool(result(score, score)).size, 8);
  const value = result(20, 20);
  assert.equal(
    scoreComment(value, "ja", "same-take"),
    scoreComment(value, "ja", "same-take"),
  );
  assert.ok([...pool(value)].some((text) => text.includes("Japanese")));
  assert.ok([...pool(value, "fr")].some((text) => text.includes("French")));
  assert.ok([...pool(value, "zh")].some((text) => text.includes("Chinese")));
  assert.ok(
    [...pool(value, "zh")].every(
      (text) => !text.includes("Japanese") && !text.includes("{language}"),
    ),
  );
});
