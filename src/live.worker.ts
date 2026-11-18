import { detectPitch } from "./audio";
self.onmessage = (
  event: MessageEvent<{
    samples: Float32Array;
    rate: number;
    t: number;
    rms: number;
    range: [number, number];
  }>,
) => {
  const { samples, rate, t, rms, range } = event.data;
  const targetRate = 16000,
    length = Math.floor((samples.length * targetRate) / rate);
  const frame = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const position = (i * rate) / targetRate,
      j = Math.floor(position),
      f = position - j;
    frame[i] = (samples[j] ?? 0) * (1 - f) + (samples[j + 1] ?? 0) * f;
  }
  self.postMessage({ t, rms, hz: detectPitch(frame, targetRate, range) });
};
