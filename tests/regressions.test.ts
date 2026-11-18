import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  analyzeAudio,
  compare,
  detectPitch,
  encodeWav,
  median,
} from "../src/audio.ts";
import type { Analysis } from "../src/audio.ts";
import { reviewQueue, practiceStats } from "../src/practice.ts";
import type { Attempt, Clip } from "../src/storage.ts";
import { decodePcmWav } from "../src/wav.ts";
import { accentPatterns, moraPitch } from "../src/languagePatterns.ts";
function buffer(
  pcm: Float32Array,
  rate: number,
  channels = [pcm],
): AudioBuffer {
  return {
    sampleRate: rate,
    length: pcm.length,
    duration: pcm.length / rate,
    numberOfChannels: channels.length,
    getChannelData: (ch: number) => channels[ch],
  } as AudioBuffer;
}
function contour(values: (number | null)[], duration = 1): Analysis {
  const voiced = values.filter((v): v is number => v !== null);
  return {
    points: values.map((hz, i) => ({
      t: (i / values.length) * duration,
      hz,
      rms: hz ? 0.2 : 0,
    })),
    duration,
    voiced: voiced.length,
    median: median(voiced),
    waveform: [],
  };
}
test("different audio sample rates preserve a harmonic voice contour", async () => {
  for (const rate of [16000, 44100, 48000]) {
    const pcm = Float32Array.from(
      { length: rate },
      (_, i) =>
        0.22 * Math.sin((2 * Math.PI * 185 * i) / rate) +
        0.08 * Math.sin((2 * Math.PI * 370 * i) / rate),
    );
    const result = await analyzeAudio(buffer(pcm, rate));
    assert.ok(Math.abs(result.median - 185) < 3, `${rate}: ${result.median}`);
    assert.ok(result.voiced > 40);
  }
});
test("wide and high ranges detect voices beyond the previous 550 Hz ceiling", () => {
  for (const hz of [60, 700, 760, 950]) {
    const pcm = Float32Array.from(
      { length: 2048 },
      (_, i) => Math.sin((2 * Math.PI * hz * i) / 16000) * 0.2,
    );
    const detected = detectPitch(
      pcm,
      16000,
      hz > 800 ? [100, 1000] : [55, 800],
    );
    assert.ok(
      detected && Math.abs(detected - hz) / hz < 0.02,
      `${hz}: ${detected}`,
    );
  }
});
test("noise and very quiet signals are not mistaken for a stable voice", () => {
  let seed = 1234567;
  const noise = Float32Array.from({ length: 2048 }, () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 4294967296 - 0.5) * 0.4;
  });
  assert.equal(detectPitch(noise, 16000), null);
  const quiet = Float32Array.from(
    { length: 2048 },
    (_, i) => Math.sin((2 * Math.PI * 200 * i) / 16000) * 0.001,
  );
  assert.equal(detectPitch(quiet, 16000), null);
});
test("constrained alignment tolerates local pacing changes without hiding reversed pitch", () => {
  const values = Array.from(
    { length: 100 },
    (_, i) => 180 + Math.sin(i / 22) * 70,
  );
  const ref = contour(values);
  const local = contour(
    Array.from(
      { length: 100 },
      (_, i) =>
        values[
          Math.min(
            99,
            Math.max(0, Math.round(i + 5 * Math.sin((i * Math.PI) / 100))),
          )
        ],
    ),
  );
  assert.ok(compare(ref, local)!.pitch > 90);
  const reverse = compare(ref, contour([...values].reverse()))!;
  assert.ok(reverse.pitch < compare(ref, local)!.pitch);
  assert.equal(compare(ref, contour(values, 2))!.pitch, 100);
  assert.ok(compare(ref, contour(values, 2))!.timing < 40);
});
test("feedback replay ranges stay inside both recordings", () => {
  const reference = contour(Array.from({ length: 100 }, (_, i) => 150 + i));
  const attempt = contour(
    Array.from({ length: 100 }, (_, i) => 200 - i * 0.6),
    1.8,
  );
  const score = compare(reference, attempt)!;
  assert.ok(score.sections!.length > 0);
  for (const section of score.sections!) {
    assert.ok(
      section.start >= 0 &&
        section.end <= reference.duration &&
        section.start < section.end,
    );
    assert.ok(
      section.attemptStart >= 0 &&
        section.attemptEnd <= attempt.duration &&
        section.attemptStart < section.attemptEnd,
    );
  }
});

test("local feedback names reversed rising and falling movement", () => {
  const reference = contour(
    Array.from({ length: 100 }, (_, i) => 110 * 2 ** (i / 100)),
  );
  const attempt = contour(
    Array.from({ length: 100 }, (_, i) => 220 * 2 ** (-i / 100)),
  );
  const score = compare(reference, attempt)!;
  assert.ok(
    score.sections?.some((section) =>
      section.note.includes("reference rises while your pitch falls"),
    ),
  );
});
test("real bundled recordings produce valid analysis and exact self comparisons", async () => {
  const clips = JSON.parse(
    readFileSync(new URL("../src/samples.json", import.meta.url), "utf8"),
  ) as { url: string }[];
  for (const filename of clips.map((c) => c.url.split("/").at(-1)!)) {
    const bytes = readFileSync(
      new URL(`../public/audio/${filename}`, import.meta.url),
    );
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let offset = 12,
      rate = 0,
      channels = 0,
      bits = 0,
      format = 0,
      pcm: Float32Array | undefined;
    while (offset + 8 <= bytes.length) {
      const id = bytes.toString("ascii", offset, offset + 4),
        size = view.getUint32(offset + 4, true),
        start = offset + 8;
      if (id === "fmt ") {
        format = view.getUint16(start, true);
        channels = view.getUint16(start + 2, true);
        rate = view.getUint32(start + 4, true);
        bits = view.getUint16(start + 14, true);
      }
      if (id === "data") {
        assert.equal(format, 1);
        assert.equal(bits, 16);
        pcm = new Float32Array(size / 2 / channels);
        for (let i = 0; i < pcm.length; i++)
          for (let ch = 0; ch < channels; ch++)
            pcm[i] +=
              view.getInt16(start + (i * channels + ch) * 2, true) /
              32768 /
              channels;
        break;
      }
      offset = start + size + (size % 2);
    }
    assert.ok(pcm && rate);
    const analysis = await analyzeAudio(buffer(pcm, rate));
    assert.ok(analysis.voiced >= 8, filename);
    assert.equal(compare(analysis, analysis)?.overall, 100, filename);
  }
});
test("invalid selections fail predictably instead of allocating invalid buffers", async () => {
  const audio = buffer(new Float32Array(16000), 16000);
  await assert.rejects(analyzeAudio(audio, -1, 0.2), /Invalid audio selection/);
  assert.throws(() => encodeWav(audio, 0.8, 0.2), /Invalid WAV selection/);
  assert.throws(() => encodeWav(audio, NaN, 0.5), /Invalid WAV selection/);
});
test("review ordering prioritizes new material and overdue difficult phrases", () => {
  const clips = ["new", "recent", "overdue"].map(
    (id) =>
      ({
        id,
        language: "ja",
        text: id,
        reading: "",
        meaning: "",
        category: "test",
      }) as Clip,
  );
  const now = Date.now(),
    analysis = contour(Array(50).fill(180));
  const history = [
    { id: "a", clipId: "recent", date: now, result: { overall: 95 }, analysis },
    {
      id: "b",
      clipId: "overdue",
      date: now - 10 * 86400000,
      result: { overall: 40 },
      analysis,
    },
  ] as Attempt[];
  const queue = reviewQueue(clips, history, now);
  assert.equal(queue.at(-1)!.id, "recent");
  assert.ok(
    queue.findIndex((c) => c.id === "overdue") <
      queue.findIndex((c) => c.id === "recent"),
  );
});
test("weekly activity uses local calendar days and includes days without practice", () => {
  const now = new Date(2026, 10, 18, 12),
    analysis = contour(Array(50).fill(180), 2);
  const attempts = [
    { date: new Date(2026, 10, 18, 1).getTime(), analysis },
    { date: new Date(2026, 10, 17, 23).getTime(), analysis },
  ] as Attempt[];
  const days = practiceStats(attempts, now);
  assert.equal(days.length, 7);
  assert.equal(days[6].count, 1);
  assert.equal(days[5].count, 1);
  assert.equal(days[0].count, 0);
  assert.equal(days[6].seconds, 2);
});

test("unsaved attempts do not advance durable activity or review scheduling", () => {
  const now = Date.now(),
    clips = [{ id: "a" }, { id: "b" }] as Clip[];
  const attempts = [
    {
      id: "unsaved",
      clipId: "a",
      date: now,
      saved: false,
      result: { overall: 100 },
      analysis: contour(Array(50).fill(180)),
    },
  ] as Attempt[];
  assert.deepEqual(
    reviewQueue(clips, attempts, now).map((c) => c.id),
    ["a", "b"],
  );
  assert.equal(
    practiceStats(attempts).reduce((sum, day) => sum + day.count, 0),
    0,
  );
  assert.equal(
    practiceStats(attempts).reduce((sum, day) => sum + day.seconds, 0),
    0,
  );
});

test("curated packs cover both languages, difficulty levels, and bounded exchange turns", () => {
  const clips = JSON.parse(
    readFileSync(new URL("../src/samples.json", import.meta.url), "utf8"),
  ) as Clip[];
  assert.equal(new Set(clips.map((c) => c.id)).size, clips.length);
  for (const language of ["ja", "zh"]) {
    const pack = clips.filter((clip) => clip.language === language);
    assert.ok(pack.length >= 10);
    assert.deepEqual(
      new Set(pack.map((clip) => clip.difficulty ?? "Beginner")),
      new Set(["Beginner", "Intermediate", "Advanced"]),
    );
    const exchange = pack.find((clip) => clip.tags?.includes("exchange"))!;
    assert.equal(exchange.segments?.length, 2);
    assert.equal(exchange.sources?.length, 2);
    const bytes = readFileSync(
      new URL("../public" + exchange.url, import.meta.url),
    );
    const audio = decodePcmWav(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    );
    for (const segment of exchange.segments!)
      assert.ok(
        segment.start >= 0 &&
          segment.end > segment.start &&
          segment.end <= audio.duration,
      );
  }
  for (const patterns of Object.values(accentPatterns))
    for (const pattern of patterns) {
      assert.ok(pattern.drop >= 0 && pattern.drop <= pattern.morae.length);
      const levels = pattern.morae.map((_, i) => moraPitch(i, pattern.drop));
      assert.equal(
        levels.filter((level, i) => level === "H" && levels[i + 1] === "L")
          .length,
        pattern.drop > 0 && pattern.drop < pattern.morae.length ? 1 : 0,
      );
    }
});

test("real speech remains usable with moderate background noise", async () => {
  for (const filename of [
    "ja-hello.wav",
    "zh-sentence-988881.wav",
    "ja-sentence-12197.wav",
  ]) {
    const bytes = readFileSync(
      new URL(`../public/audio/${filename}`, import.meta.url),
    );
    const audio = decodePcmWav(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    );
    const clean = await analyzeAudio(audio),
      original = audio.getChannelData(0);
    let seed = 1234567;
    const rms = Math.sqrt(
      original.reduce((sum, value) => sum + value * value, 0) / original.length,
    );
    const noisy = Float32Array.from(original, (sample) => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return sample + (seed / 4294967296 - 0.5) * rms * 0.5;
    });
    const result = await analyzeAudio(buffer(noisy, audio.sampleRate));
    assert.ok(result.voiced >= clean.voiced * 0.65, filename);
    assert.ok(
      Math.abs(Math.log2(result.median / clean.median)) < 0.15,
      `${filename}: median drift`,
    );
  }
});

test("a simulated breathy harmonic voice retains pitch while unvoiced breath stays a gap", async () => {
  for (const rate of [16000, 44100, 48000]) {
    let seed = 814;
    const pcm = Float32Array.from({ length: rate * 2 }, (_, i) => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const breath = (seed / 4294967296 - 0.5) * 0.025;
      return i < rate
        ? breath +
            Math.sin((2 * Math.PI * 210 * i) / rate) * 0.12 +
            Math.sin((2 * Math.PI * 420 * i) / rate) * 0.04
        : breath;
    });
    const analysis = await analyzeAudio(buffer(pcm, rate));
    assert.ok(Math.abs(analysis.median - 210) < 4);
    assert.ok(
      analysis.points.filter((point) => point.t < 0.8 && point.hz).length > 20,
    );
    assert.ok(
      analysis.points
        .filter((point) => point.t > 1.2)
        .every((point) => point.hz === null),
    );
  }
});
