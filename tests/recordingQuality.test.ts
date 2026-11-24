import test from "node:test";
import assert from "node:assert/strict";
import { recordingQuality } from "../src/recordingQuality.ts";
import { analyzeAudio } from "../src/audio.ts";

async function quality(amplitude: number, noise = false, silence = 0) {
  const rate = 16000;
  const samples = new Float32Array(rate * (1 + silence));
  let seed = 123;
  for (let i = 0; i < rate; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    samples[i] = noise
      ? ((seed / 4294967296) * 2 - 1) * amplitude
      : Math.max(
          -1,
          Math.min(1, Math.sin((i * 2 * Math.PI * 180) / rate) * amplitude),
        );
  }
  const buffer = {
    sampleRate: rate,
    length: samples.length,
    duration: samples.length / rate,
    numberOfChannels: 1,
    getChannelData: () => samples,
  } as unknown as AudioBuffer;
  return recordingQuality(buffer, await analyzeAudio(buffer));
}

test("input checks distinguish quiet, clipped, unpitched, and sufficient recordings", async () => {
  assert.equal((await quality(0)).kind, "quiet");
  assert.equal((await quality(0.005)).kind, "quiet");
  assert.equal((await quality(1.8)).kind, "distorted");
  assert.equal((await quality(0.3, true)).kind, "insufficient");
  assert.equal((await quality(0.2)).kind, "suitable");
});

test("surrounding silence does not turn a sufficient spoken segment into a quiet warning", async () => {
  assert.equal((await quality(0.2, false, 10)).kind, "suitable");
});
