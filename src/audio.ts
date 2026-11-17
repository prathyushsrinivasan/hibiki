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
};
export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
}
// YIN: cumulative mean normalized difference, followed by parabolic interpolation.
export function detectPitch(
  frame: Float32Array,
  sampleRate: number,
): number | null {
  let energy = 0,
    mean = 0;
  for (const x of frame) {
    energy += x * x;
    mean += x;
  }
  if (Math.sqrt(energy / frame.length) < 0.009) return null;
  mean /= frame.length;
  const minLag = Math.floor(sampleRate / 550),
    maxLag = Math.min(
      Math.floor(sampleRate / 65),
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
    if (diff[tau] < 0.15) {
      while (tau + 1 <= maxLag && diff[tau + 1] < diff[tau]) tau++;
      break;
    }
  if (tau >= maxLag || diff[tau] > 0.25) return null;
  const a = diff[tau - 1],
    b = diff[tau],
    c = diff[tau + 1] ?? b;
  const offset = a - 2 * b + c ? (a - c) / (2 * (a - 2 * b + c)) : 0;
  const hz = sampleRate / (tau + offset);
  return hz >= 65 && hz <= 550 ? hz : null;
}
export async function decodeAudio(blob: Blob): Promise<AudioBuffer> {
  const context = new AudioContext();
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
): Promise<Analysis> {
  const rate = 16000,
    start = Math.floor(from * buffer.sampleRate),
    end = Math.min(buffer.length, Math.floor(to * buffer.sampleRate));
  const input = new Float32Array(end - start);
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const channel = buffer.getChannelData(ch);
    for (let i = start; i < end; i++)
      input[i - start] += channel[i] / buffer.numberOfChannels;
  }
  // Linear resampling is sufficient for voice fundamental frequency analysis.
  const signal = new Float32Array(
    Math.floor((input.length * rate) / buffer.sampleRate),
  );
  for (let i = 0; i < signal.length; i++) {
    const p = (i * buffer.sampleRate) / rate,
      j = Math.floor(p),
      f = p - j;
    signal[i] = (input[j] ?? 0) * (1 - f) + (input[j + 1] ?? 0) * f;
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
      hz: detectPitch(frame, rate),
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
  const points =
    first >= 0
      ? raw.slice(first, last + 1).map((p) => ({ ...p, t: p.t - origin }))
      : raw;
  // Suppress isolated octave jumps without bridging unvoiced regions.
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1].hz,
      b = points[i].hz,
      c = points[i + 1].hz;
    if (
      a &&
      b &&
      c &&
      Math.abs(12 * Math.log2(a / c)) < 3 &&
      Math.abs(12 * Math.log2(b / a)) > 7
    )
      points[i].hz = (a + c) / 2;
  }
  const pitches = points.flatMap((p) => (p.hz ? [p.hz] : []));
  const waveform = Array.from({ length: 150 }, (_, i) => {
    const a = Math.floor((i * signal.length) / 150),
      b = Math.floor(((i + 1) * signal.length) / 150);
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
  let error = 0,
    count = 0,
    missing = 0;
  for (let i = 0; i < 100; i++) {
    const x = a[Math.min(a.length - 1, Math.floor((i * a.length) / 100))],
      y = b[Math.min(b.length - 1, Math.floor((i * b.length) / 100))];
    if (x !== null && y !== null) {
      error += Math.min(Math.abs(x - y), 12);
      count++;
    } else if ((x === null) !== (y === null)) missing++;
  }
  if (count < 15) return null;
  const avg = error / count,
    pitch = Math.max(
      0,
      Math.round(100 * Math.exp(-avg / 5) * (1 - missing / 180)),
    );
  const pace = attempt.duration / reference.duration,
    timing = Math.round(100 * Math.exp(-Math.abs(Math.log(pace)) * 1.8));
  return {
    pitch,
    timing,
    overall: Math.round(pitch * 0.75 + timing * 0.25),
    error: avg,
    pace,
  };
}
export function encodeWav(
  buffer: AudioBuffer,
  from = 0,
  to = buffer.duration,
): Blob {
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
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
  }
  return new Blob([out], { type: "audio/wav" });
}
