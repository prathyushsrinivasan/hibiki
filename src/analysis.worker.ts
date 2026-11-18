import { analyzeAudio } from "./audio";
self.onmessage = async (
  event: MessageEvent<{
    id: number;
    pcm: Float32Array;
    sampleRate: number;
    from: number;
    range: [number, number];
  }>,
) => {
  const { id, pcm, sampleRate, from, range } = event.data;
  try {
    const buffer = {
      length: pcm.length,
      sampleRate,
      duration: pcm.length / sampleRate,
      numberOfChannels: 1,
      getChannelData: () => pcm,
    } as unknown as AudioBuffer;
    const analysis = await analyzeAudio(buffer, 0, buffer.duration, range);
    analysis.offset = from + (analysis.offset ?? 0);
    self.postMessage({ id, analysis });
  } catch (error) {
    self.postMessage({
      id,
      error: error instanceof Error ? error.message : "Audio analysis failed.",
    });
  }
};
