import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decodePcmWav } from "../src/wav.ts";
import {
  detectPitch,
  compare,
  semitones,
  analyzeAudio,
  encodeWav,
  cleanPitchPoints,
  median,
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
const withGaps = (values: (number | null)[], duration = 2): Analysis => {
  const pitches = values.filter((value): value is number => value !== null);
  return {
    points: values.map((hz, i) => ({
      t: (i * duration) / values.length,
      hz,
      rms: 0.2,
    })),
    duration,
    median: median(pitches),
    voiced: pitches.length,
    waveform: [],
  };
};
test("missing detections reduce evidence without a direct pitch penalty", () => {
  const ref = withGaps(Array(100).fill(180));
  const gaps = withGaps(
    Array.from({ length: 100 }, (_, i) => (i % 5 === 0 ? null : 270)),
  );
  assert.equal(compare(ref, gaps)?.pitch, 100);
  assert.equal(compare(gaps, ref)?.pitch, 100);
  const rising = Array.from({ length: 100 }, (_, i) => 110 * 2 ** (i / 100));
  const reversed = rising.map((_, i) => (i % 5 === 0 ? null : rising[99 - i]));
  assert.ok(compare(withGaps(rising), withGaps(reversed))!.pitch < 65);
});
test("sparse or nonoverlapping contours receive no score, even with enough raw frames", () => {
  const sparse = withGaps(
    Array.from({ length: 100 }, (_, i) => (i < 20 ? 180 : null)),
  );
  assert.equal(compare(sparse, sparse), null);
  const start = withGaps(
    Array.from({ length: 100 }, (_, i) => (i < 45 ? 180 : null)),
  );
  const end = withGaps(
    Array.from({ length: 100 }, (_, i) => (i > 55 ? 180 : null)),
  );
  assert.equal(compare(start, end), null);
  assert.equal(compare(end, start), null);
});
test("recording edges influence pitch less than the same error inside the phrase", () => {
  const shape = Array.from(
    { length: 100 },
    (_, i) => 180 * 2 ** (Math.sin((i * Math.PI) / 50) / 3),
  );
  const ref = withGaps(shape);
  const displaced = (edge: boolean) =>
    withGaps(
      shape.map((hz, i) =>
        (edge ? i < 6 || i >= 94 : i >= 44 && i < 56) ? hz * 2 ** 0.5 : hz,
      ),
    );
  const edge = compare(ref, displaced(true))!,
    middle = compare(ref, displaced(false))!;
  assert.ok(edge.pitch > middle.pitch, `${edge.pitch} vs ${middle.pitch}`);
  assert.ok(
    edge.pitch < 100,
    "real edge differences must still affect the score",
  );
});
test("brief spikes become gaps without flattening sustained changes or joining pauses", () => {
  const pitches: (number | null)[] = Array(50).fill(180);
  pitches[0] = 720;
  pitches[20] = pitches[21] = 90;
  pitches[47] = null;
  pitches[48] = pitches[49] = 720;
  const source = withGaps(pitches, 1).points;
  const cleaned = cleanPitchPoints(source);
  for (const i of [0, 20, 21, 47, 48, 49])
    assert.equal(cleaned[i].hz, null, `${i}`);
  assert.equal(cleaned[19].hz, 180);
  assert.equal(cleaned[22].hz, 180);
  assert.equal(source[20].hz, 90, "leave stored/source analyses untouched");
  const sustained = withGaps(
    Array.from({ length: 50 }, (_, i) => (i >= 20 && i < 30 ? 360 : 180)),
    1,
  ).points;
  assert.deepEqual(cleanPitchPoints(sustained), sustained);
  const short = withGaps([null, 180, 185, null, 180, 180, 180], 0.14).points;
  assert.deepEqual(
    cleanPitchPoints(short),
    short,
    "short plausible detections remain usable",
  );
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
test("reported 水 sentence retains a usable contour and exact self comparison", async () => {
  const pack = readFileSync(
    new URL(
      "../content/level-packs/compatibility/ja-beginner-1-1.1.0-wav.hibikipack",
      import.meta.url,
    ),
  );
  const length = pack.readUInt32LE(8);
  const header = JSON.parse(pack.toString("utf8", 12, 12 + length)) as {
    files: { id: string; offset: number; bytes: number }[];
  };
  const file = header.files.find(
    (file) => file.id === "ja-lex-327b54d04f71-sentence",
  )!;
  const bytes = pack.subarray(
    12 + length + file.offset,
    12 + length + file.offset + file.bytes,
  );
  const reference = await analyzeAudio(
    decodePcmWav(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    ),
  );
  assert.ok(reference.voiced >= 8);
  assert.equal(compare(reference, reference)?.overall, 100);
});
