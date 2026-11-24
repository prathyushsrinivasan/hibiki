import type { Analysis } from "./audio.ts";

export type RecordingQuality = {
  kind: "suitable" | "quiet" | "distorted" | "insufficient";
  message: string;
};

// Inspect 20 ms frames so leading/trailing silence does not dilute speech level.
// These are input checks; they do not identify words or certify noise-free audio.
export function recordingQuality(
  buffer: Pick<AudioBuffer, "getChannelData" | "sampleRate" | "length">,
  analysis: Analysis,
): RecordingQuality {
  const samples = buffer.getChannelData(0);
  const frameSize = Math.max(1, Math.round(buffer.sampleRate * 0.02));
  let strongest = 0,
    clipped = 0;
  for (let start = 0; start < samples.length; start += frameSize) {
    const end = Math.min(samples.length, start + frameSize);
    let energy = 0;
    for (let i = start; i < end; i++) {
      energy += samples[i] ** 2;
      if (Math.abs(samples[i]) >= 0.98) clipped++;
    }
    strongest = Math.max(strongest, Math.sqrt(energy / (end - start)));
  }
  if (strongest < 0.012)
    return {
      kind: "quiet",
      message:
        "Recording too quiet. Move closer or increase microphone input, then try again.",
    };
  if (clipped / Math.max(1, samples.length) > 0.005)
    return {
      kind: "distorted",
      message:
        "Recording may be distorted: the signal is clipping. Move back or lower microphone gain, then record again.",
    };
  const voiced = analysis.points.filter((point) => point.hz !== null).length;
  if (voiced < 8 || voiced / Math.max(1, analysis.points.length) < 0.15)
    return {
      kind: "insufficient",
      message:
        "Not enough clear speech for a reliable comparison. Try a quieter room, check the selected microphone, and repeat the full sentence.",
    };
  return {
    kind: "suitable",
    message:
      "Recording level and detected speech are sufficient for pitch comparison.",
  };
}
