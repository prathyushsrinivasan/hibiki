import test from "node:test";
import assert from "node:assert/strict";
import { dailyCatPose } from "../src/components/catPoses.ts";

test("the festival cat reaches for the star at halfway and keeps drumming past the goal", () => {
  for (const [goal, halfway] of [
    [3, 2],
    [5, 3],
    [8, 4],
  ]) {
    const pose = (practiced: number) => dailyCatPose("ja", { practiced, goal });
    assert.equal(pose(0), "bow");
    assert.equal(pose(1), "calligraphy");
    assert.equal(pose(halfway - 1), "calligraphy");
    assert.equal(pose(halfway), "star");
    assert.equal(pose(goal - 1), "star");
    assert.equal(pose(goal), "taiko");
    assert.equal(pose(goal + 1), "taiko");
  }
});
