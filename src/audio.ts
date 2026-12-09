import { decodePcmWav } from "./wav.ts";
export type PitchPoint = { t: number; hz: number | null; rms: number };
export type Analysis = {
  points: PitchPoint[];
  duration: number;
  voiced: number;
  median: number;
  waveform: number[];
  offset?: number;
};
export type Comparison = {
  pitch: number;
  timing: number;
  overall: number;
  error: number;
  pace: number;
  alignment?: [number, number][];
  sections?: {
    start: number;
    end: number;
    attemptStart: number;
    attemptEnd: number;
    difference: number;
    note: string;
  }[];
};
export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
}
// Treat isolated outliers and brief, large jumps as uncertain. Work from the
// original points so filtering does not propagate, and never fill an unvoiced gap.
export function cleanPitchPoints(points: PitchPoint[]): PitchPoint[] {
  const cleaned = points.map((point) => ({ ...point }));
  const phraseCenter = median(
    points.flatMap((point) => (point.hz ? [point.hz] : [])),
  );
  let start = 0;
  while (start < points.length) {
    if (points[start].hz === null) {
      start++;
      continue;
    }
    let end = start + 1;
    while (
      end < points.length &&
      points[end].hz !== null &&
      points[end].t - points[end - 1].t <= 0.03
    )
      end++;
    for (let i = start; i < end; i++) {
      if (end - start < 3) {
        if (Math.abs(12 * Math.log2(points[i].hz! / phraseCenter)) > 7)
          cleaned[i].hz = null;
        continue;
      }
      const neighbors = points
        .slice(Math.max(start, i - 3), Math.min(end, i + 4))
        .filter((point) => Math.abs(point.t - points[i].t) <= 0.065)
        .map((point) => point.hz!);
      const center = median(neighbors);
      const stable = neighbors.filter(
        (hz) => Math.abs(12 * Math.log2(hz / center)) < 3,
      );
      if (
        neighbors.length >= 4 &&
        stable.length >= Math.ceil(neighbors.length * 0.7) &&
        Math.abs(12 * Math.log2(points[i].hz! / center)) > 7
      )
        cleaned[i].hz = null;
    }
    start = end;
  }
  return cleaned;
}
// YIN: cumulative mean normalized difference, followed by parabolic interpolation.
export function detectPitch(
  frame: Float32Array,
  sampleRate: number,
  range: [number, number] = [55, 800],
): number | null {
  let energy = 0,
    mean = 0;
  for (const x of frame) {
    energy += x * x;
    mean += x;
  }
  if (Math.sqrt(energy / frame.length) < 0.009) return null;
  mean /= frame.length;
  const minLag = Math.floor(sampleRate / range[1]),
    maxLag = Math.min(
      Math.floor(sampleRate / range[0]),
      Math.floor(frame.length / 2) - 1,
    );
  const diff = new Float32Array(maxLag + 1),
    n = frame.length - maxLag;
  for (let tau = 1; tau <= maxLag; tau++) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const d = frame[i] - mean - (frame[i + tau] - mean);
      sum += d * d;
    }
    diff[tau] = sum;
  }
  let running = 0;
  diff[0] = 1;
  for (let tau = 1; tau <= maxLag; tau++) {
    running += diff[tau];
    diff[tau] = running ? (diff[tau] * tau) / running : 1;
  }
  let tau = minLag;
  for (; tau < maxLag; tau++)
    if (diff[tau] < 0.2) {
      while (tau + 1 <= maxLag && diff[tau + 1] < diff[tau]) tau++;
      break;
    }
  if (tau >= maxLag) {
    tau = minLag;
    for (let lag = minLag + 1; lag < maxLag; lag++)
      if (diff[lag] < diff[tau]) tau = lag;
  }
  if (tau >= maxLag || diff[tau] > 0.3) return null;
  const a = diff[tau - 1],
    b = diff[tau],
    c = diff[tau + 1] ?? b;
  const offset = a - 2 * b + c ? (a - c) / (2 * (a - 2 * b + c)) : 0;
  const hz = sampleRate / (tau + offset);
  return hz >= range[0] && hz <= range[1] ? hz : null;
}
export async function decodeAudio(blob: Blob): Promise<AudioBuffer> {
  const Constructor =
    globalThis.AudioContext ??
    (
      globalThis as typeof globalThis & {
        webkitAudioContext?: typeof AudioContext;
      }
    ).webkitAudioContext;
  if (!Constructor) return decodePcmWav(await blob.arrayBuffer());
  let context: AudioContext;
  try {
    context = new Constructor({ sampleRate: 16000 });
  } catch {
    context = new Constructor();
  }
  try {
    return await context.decodeAudioData(await blob.arrayBuffer());
  } finally {
    await context.close();
  }
}
export async function analyzeAudio(
  buffer: AudioBuffer,
  from = 0,
  to = buffer.duration,
  range: [number, number] = [55, 800],
): Promise<Analysis> {
  if (
    !Number.isFinite(from) ||
    !Number.isFinite(to) ||
    from < 0 ||
    to <= from ||
    to > buffer.duration + 0.001
  )
    throw new Error("Invalid audio selection.");
  const rate = 16000,
    start = Math.floor(from * buffer.sampleRate),
    end = Math.min(buffer.length, Math.floor(to * buffer.sampleRate));
  const input = new Float32Array(end - start);
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const channel = buffer.getChannelData(ch);
    for (let i = start; i < end; i++)
      input[i - start] += channel[i] / buffer.numberOfChannels;
  }
  // Windowed-sinc low-pass resampling avoids aliasing when reducing 44.1/48 kHz audio.
  const signal = new Float32Array(
    Math.floor((input.length * rate) / buffer.sampleRate),
  );
  const cutoff = Math.min(1, rate / buffer.sampleRate) * 0.9;
  for (let i = 0; i < signal.length; i++) {
    const position = (i * buffer.sampleRate) / rate,
      center = Math.floor(position);
    let value = 0,
      weight = 0;
    for (let k = -12; k <= 12; k++) {
      const j = center + k;
      if (j < 0 || j >= input.length) continue;
      const distance = position - j,
        x = Math.PI * cutoff * distance;
      const coefficient =
        (Math.abs(x) < 1e-8 ? 1 : Math.sin(x) / x) *
        (0.5 + 0.5 * Math.cos((Math.PI * distance) / 13));
      value += input[j] * coefficient;
      weight += coefficient;
    }
    signal[i] = weight ? value / weight : 0;
  }
  const frameSize = 1024,
    hop = 320,
    raw: PitchPoint[] = [];
  for (let i = 0; i + frameSize <= signal.length; i += hop) {
    const frame = signal.subarray(i, i + frameSize);
    let e = 0;
    for (const v of frame) e += v * v;
    raw.push({
      t: i / rate,
      hz: detectPitch(frame, rate, range),
      rms: Math.sqrt(e / frameSize),
    });
    if (raw.length % 35 === 0)
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
  const peak = Math.max(...raw.map((p) => p.rms), 0),
    threshold = Math.max(0.009, peak * 0.06);
  const first = raw.findIndex((p) => p.rms > threshold);
  let last = raw.length - 1;
  while (last >= 0 && raw[last].rms <= threshold) last--;
  const origin = first >= 0 ? raw[first].t : 0;
  const points = cleanPitchPoints(
    first >= 0
      ? raw.slice(first, last + 1).map((p) => ({ ...p, t: p.t - origin }))
      : raw,
  );
  const pitches = points.flatMap((p) => (p.hz ? [p.hz] : []));
  const waveform = Array.from({ length: 150 }, (_, i) => {
    const activeStart = Math.floor(origin * rate),
      activeEnd =
        first >= 0
          ? Math.min(
              signal.length,
              Math.floor((raw[last].t + frameSize / rate) * rate),
            )
          : signal.length;
    const a = activeStart + Math.floor((i * (activeEnd - activeStart)) / 150),
      b = activeStart + Math.floor(((i + 1) * (activeEnd - activeStart)) / 150);
    let max = 0;
    for (let j = a; j < b; j++) max = Math.max(max, Math.abs(signal[j]));
    return max;
  });
  return {
    points,
    duration: points.length
      ? points[points.length - 1].t + frameSize / rate
      : to - from,
    voiced: pitches.length,
    median: median(pitches),
    waveform,
    offset: from + origin,
  };
}
export function semitones(analysis: Analysis): (number | null)[] {
  return analysis.points.map((p) =>
    p.hz && analysis.median ? 12 * Math.log2(p.hz / analysis.median) : null,
  );
}
export function compare(
  reference: Analysis,
  attempt: Analysis,
): Comparison | null {
  if (reference.voiced < 8 || attempt.voiced < 8 || attempt.duration < 0.2)
    return null;
  const a = semitones(reference),
    b = semitones(attempt);
  const n = 100;
  // The outer 10% receives less weight, without ignoring genuine edge tones.
  const weight = (i: number) =>
    0.35 + 0.65 * Math.min(1, (i + 0.5) / 10, (n - i - 0.5) / 10);
  const sample = (values: (number | null)[], i: number) =>
    values[Math.min(values.length - 1, Math.floor((i * values.length) / n))] ??
    null;
  const grid = Array.from({ length: n + 1 }, () =>
    new Float64Array(n + 1).fill(Infinity),
  );
  const direction = Array.from({ length: n + 1 }, () => new Uint8Array(n + 1));
  grid[0][0] = 0;
  for (let i = 1; i <= n; i++)
    for (let j = Math.max(1, i - 8); j <= Math.min(n, i + 8); j++) {
      const x = sample(a, i - 1),
        y = sample(b, j - 1);
      const cost =
        x === null || y === null
          ? x === y
            ? 0
            : 1
          : Math.min(12, Math.abs(x - y)) *
            Math.min(weight(i - 1), weight(j - 1));
      const choices = [
        grid[i - 1][j - 1],
        grid[i - 1][j] + 0.6,
        grid[i][j - 1] + 0.6,
      ];
      const best = choices.indexOf(Math.min(...choices));
      grid[i][j] = cost + choices[best];
      direction[i][j] = best;
    }
  const alignment: [number, number][] = [];
  let row = n,
    col = n;
  while (row > 0 && col > 0) {
    alignment.push([row - 1, col - 1]);
    const dir = direction[row][col];
    if (dir !== 2) row--;
    if (dir !== 1) col--;
  }
  alignment.reverse();
  let error = 0,
    totalWeight = 0;
  const matchedReference = new Set<number>(),
    matchedAttempt = new Set<number>();
  const referenceUses = new Uint8Array(n),
    attemptUses = new Uint8Array(n);
  for (const [i, j] of alignment) {
    if (sample(a, i) !== null && sample(b, j) !== null) {
      referenceUses[i]++;
      attemptUses[j]++;
    }
  }
  for (const [i, j] of alignment) {
    const x = sample(a, i),
      y = sample(b, j);
    if (x !== null && y !== null) {
      // A stretched frame must not count as several independent observations.
      const pairWeight =
        Math.min(weight(i), weight(j)) /
        Math.max(referenceUses[i], attemptUses[j]);
      error += Math.min(12, Math.abs(x - y)) * pairWeight;
      totalWeight += pairWeight;
      matchedReference.add(i);
      matchedAttempt.add(j);
    }
  }
  const voicedSamples = (values: (number | null)[]) =>
    Array.from({ length: n }, (_, i) => sample(values, i)).filter(
      (v) => v !== null,
    ).length;
  // Gaps lower the available evidence, not pitch accuracy. Withhold a score
  // when overlap covers too little of either phrase or its detected contour.
  if (
    matchedReference.size < Math.max(25, voicedSamples(a) * 0.5) ||
    matchedAttempt.size < Math.max(25, voicedSamples(b) * 0.5)
  )
    return null;
  const feedback: NonNullable<Comparison["sections"]> = [];
  const buckets = Math.min(6, Math.max(1, Math.ceil(reference.duration / 0.5)));
  for (let bucket = 0; bucket < buckets; bucket++) {
    const pairs = alignment.filter(
      ([i]) => i >= (bucket * n) / buckets && i < ((bucket + 1) * n) / buckets,
    );
    const differences = pairs.flatMap(([i, j]) => {
      const x = sample(a, i),
        y = sample(b, j);
      return x !== null && y !== null ? [y - x] : [];
    });
    if (differences.length < 4) continue;
    const difference =
      differences.reduce((v, x) => v + Math.abs(x), 0) / differences.length;
    const signed = differences.reduce((v, x) => v + x, 0) / differences.length;
    const voicedPairs = pairs.flatMap(([i, j]) => {
      const original = sample(a, i),
        learner = sample(b, j);
      return original !== null && learner !== null
        ? [{ original, learner }]
        : [];
    });
    const edge = Math.max(1, Math.floor(voicedPairs.length / 3));
    const movement = (key: "original" | "learner") =>
      median(voicedPairs.slice(-edge).map((pair) => pair[key])) -
      median(voicedPairs.slice(0, edge).map((pair) => pair[key]));
    const originalMovement = movement("original"),
      learnerMovement = movement("learner");
    const directionalNote =
      originalMovement > 0.8 && learnerMovement < -0.8
        ? "The reference rises while your pitch falls here."
        : originalMovement < -0.8 && learnerMovement > 0.8
          ? "The reference falls while your pitch rises here."
          : originalMovement > 0.8 && Math.abs(learnerMovement) < 0.4
            ? "The reference rises while your pitch stays fairly level here."
            : originalMovement < -0.8 && Math.abs(learnerMovement) < 0.4
              ? "The reference falls while your pitch stays fairly level here."
              : Math.abs(originalMovement) < 0.4 &&
                  Math.abs(learnerMovement) > 1.2
                ? `The reference stays fairly level while your pitch ${learnerMovement > 0 ? "rises" : "falls"} here.`
                : null;
    feedback.push({
      start: (bucket * reference.duration) / buckets,
      end: ((bucket + 1) * reference.duration) / buckets,
      attemptStart: (pairs[0][1] * attempt.duration) / n,
      attemptEnd: Math.min(
        attempt.duration,
        ((pairs[pairs.length - 1][1] + 1) * attempt.duration) / n,
      ),
      difference,
      note:
        directionalNote ??
        (difference < 1.5
          ? "Pitch movement is close here."
          : Math.abs(signed) < 1
            ? "Listen for the rise and fall in this section."
            : signed > 0
              ? "Your relative pitch is higher here."
              : "Your relative pitch is lower here."),
    });
  }
  const avg = error / totalWeight,
    pitch = Math.round(100 * Math.exp(-avg / 5));
  const pace = attempt.duration / reference.duration,
    timing = Math.round(100 * Math.exp(-Math.abs(Math.log(pace)) * 1.8));
  return {
    pitch,
    timing,
    overall: Math.round(pitch * 0.75 + timing * 0.25),
    error: avg,
    pace,
    alignment,
    sections: feedback.sort((a, b) => b.difference - a.difference),
  };
}
export function encodeWav(
  buffer: AudioBuffer,
  from = 0,
  to = buffer.duration,
  gain = 1,
): Blob {
  if (
    !Number.isFinite(from) ||
    !Number.isFinite(to) ||
    from < 0 ||
    to <= from ||
    to > buffer.duration + 0.001
  )
    throw new Error("Invalid WAV selection.");
  const start = Math.floor(from * buffer.sampleRate),
    length =
      Math.min(buffer.length, Math.floor(to * buffer.sampleRate)) - start;
  const out = new ArrayBuffer(44 + length * 2),
    view = new DataView(out);
  const text = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++)
      view.setUint8(offset + i, value.charCodeAt(i));
  };
  text(0, "RIFF");
  view.setUint32(4, 36 + length * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, length * 2, true);
  for (let i = 0; i < length; i++) {
    let sample = 0;
    for (let ch = 0; ch < buffer.numberOfChannels; ch++)
      sample += buffer.getChannelData(ch)[start + i] / buffer.numberOfChannels;
    view.setInt16(
      44 + i * 2,
      Math.max(-1, Math.min(1, sample * gain)) * 32767,
      true,
    );
  }
  return new Blob([out], { type: "audio/wav" });
}
