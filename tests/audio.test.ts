import test from "node:test";
import assert from "node:assert/strict";
import {
  detectPitch,
  compare,
  semitones,
  analyzeAudio,
  encodeWav,
} from "../src/audio.ts";
import type { Analysis } from "../src/audio.ts";
const sine = (hz: number, length = 1024, rate = 16000) =>
  Float32Array.from(
    { length },
    (_, i) => Math.sin((2 * Math.PI * hz * i) / rate) * 0.4,
  );
const analysis = (hz: number[], duration = 1): Analysis => ({
  points: hz.map((hz, i) => ({ t: (i / hz.length) * duration, hz, rms: 0.2 })),
  duration,
  median: [...hz].sort((a, b) => a - b)[Math.floor(hz.length / 2)],
  voiced: hz.length,
  waveform: [],
});
test("YIN finds low and high voice fundamentals, within 1%", () => {
  for (const hz of [75, 100, 150, 220, 300, 440, 520]) {
    const actual = detectPitch(sine(hz), 16000);
    assert.ok(
      actual && Math.abs(actual - hz) / hz < 0.01,
      `${hz} Hz was detected as ${actual}`,
    );
  }
});
test("silence is unvoiced and never receives a comparison score", () => {
  assert.equal(detectPitch(new Float32Array(1024), 16000), null);
  const quiet = { ...analysis(Array(50).fill(180)), voiced: 0 };
  assert.equal(compare(quiet, quiet), null);
});
test("relative contours are invariant to a different vocal register", () => {
  const ref = analysis(
    Array.from({ length: 60 }, (_, i) => 150 + Math.sin(i / 12) * 35),
  );
  const higher = analysis(ref.points.map((p) => p.hz! * 1.5));
  assert.equal(compare(ref, higher)?.pitch, 100);
  assert.ok(
    semitones(ref).every(
      (p, i) => Math.abs(p! - semitones(higher)[i]!) < 0.0001,
    ),
  );
});
test("wrong contour and speaking pace lower separate scores", () => {
  const contour = Array.from({ length: 100 }, (_, i) => 150 + i * 1.5),
    ref = analysis(contour);
  assert.equal(compare(ref, ref)?.overall, 100);
  const reverse = compare(ref, analysis([...contour].reverse()));
  assert.ok(reverse && reverse.pitch < 65);
  const slower = compare(ref, analysis(contour, 2));
  assert.equal(slower?.pitch, 100);
  assert.ok(slower && slower.timing < 40);
});
test("analysis trims surrounding silence and WAV export contains correct PCM duration", async () => {
  const rate = 16000,
    pcm = new Float32Array(rate * 2);
  pcm.set(sine(200, rate, rate), rate / 2);
  const buffer = {
    sampleRate: rate,
    length: pcm.length,
    numberOfChannels: 1,
    duration: 2,
    getChannelData: () => pcm,
  } as unknown as AudioBuffer;
  const result = await analyzeAudio(buffer);
  assert.ok(result.voiced > 40);
  assert.ok(result.duration > 1 && result.duration < 1.15);
  assert.ok(Math.abs(result.median - 200) < 2);
  const blob = encodeWav(buffer, 0.5, 1.5);
  assert.equal(blob.size, 44 + rate * 2);
  const bytes = new DataView(await blob.arrayBuffer());
  assert.equal(bytes.getUint32(24, true), rate);
  assert.equal(bytes.getUint32(40, true), rate * 2);
});
