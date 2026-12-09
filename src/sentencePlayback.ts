import { decodeAudio, encodeWav } from "./audio.ts";

// Boost quiet reference recordings in memory. Installed/source bytes, timing,
// pitch analysis, and user recordings remain untouched.
export function quietPlaybackGain(buffer: AudioBuffer): number {
  let peak = 0;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    for (const sample of buffer.getChannelData(channel)) {
      if (!Number.isFinite(sample)) return 1;
      peak = Math.max(peak, Math.abs(sample));
    }
  }
  return peak >= 0.002 && peak < 0.25 ? Math.min(20, 0.8 / peak) : 1;
}

const prepared = new Map<string, Promise<Blob>>();
export function sentencePlaybackBlob(url: string): Promise<Blob> {
  const cached = prepared.get(url);
  if (cached) return cached;
  const pending = (async () => {
    const response = await fetch(url);
    if (!response.ok)
      throw new Error("The sentence audio could not be loaded. Try again.");
    const original = await response.blob();
    try {
      const buffer = await decodeAudio(original);
      const gain = quietPlaybackGain(buffer);
      return gain === 1
        ? original
        : encodeWav(buffer, 0, buffer.duration, gain);
    } catch {
      // Preserve playback on browsers that can play a format but cannot decode it.
      return original;
    }
  })();
  prepared.set(url, pending);
  if (prepared.size > 8) prepared.delete(prepared.keys().next().value!);
  void pending.catch(() => {
    if (prepared.get(url) === pending) prepared.delete(url);
  });
  return pending;
}
