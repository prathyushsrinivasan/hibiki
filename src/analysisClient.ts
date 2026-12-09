import type { Analysis } from "./audio";
import { analyzeAudio } from "./audio";
export const ANALYSIS_VERSION = 4;
export type VoiceRange = "wide" | "low" | "high";
export const voiceRanges: Record<VoiceRange, [number, number]> = {
  wide: [55, 800],
  low: [55, 400],
  high: [100, 1000],
};
// A separate worker per job makes cancellation terminate expensive computation immediately.
export function analyzeInWorker(
  buffer: AudioBuffer,
  from = 0,
  to = buffer.duration,
  range: VoiceRange = "wide",
  signal?: AbortSignal,
): Promise<Analysis> {
  if (signal?.aborted)
    return Promise.reject(new DOMException("Cancelled", "AbortError"));
  if (typeof Worker === "undefined")
    return analyzeAudio(buffer, from, to, voiceRanges[range]);
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL("./analysis.worker.ts", import.meta.url),
      { type: "module" },
    );
    const finish = () => {
      worker.terminate();
      signal?.removeEventListener("abort", abort);
      clearTimeout(timeout);
    };
    const abort = () => {
      finish();
      reject(new DOMException("Cancelled", "AbortError"));
    };
    const timeout = setTimeout(() => {
      finish();
      reject(new Error("Analysis took too long. Try a shorter clip."));
    }, 90000);
    signal?.addEventListener("abort", abort, { once: true });
    worker.onmessage = ({ data }) => {
      finish();
      data.error ? reject(new Error(data.error)) : resolve(data.analysis);
    };
    worker.onerror = () => {
      finish();
      reject(new Error("Audio analysis could not start. Reload and retry."));
    };
    try {
      const start = Math.floor(from * buffer.sampleRate),
        end = Math.min(buffer.length, Math.floor(to * buffer.sampleRate));
      const pcm = new Float32Array(end - start);
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const input = buffer.getChannelData(ch);
        for (let i = start; i < end; i++)
          pcm[i - start] += input[i] / buffer.numberOfChannels;
      }
      worker.postMessage(
        {
          id: 1,
          pcm,
          sampleRate: buffer.sampleRate,
          from,
          range: voiceRanges[range],
        },
        [pcm.buffer],
      );
    } catch (error) {
      finish();
      reject(error);
    }
  });
}
