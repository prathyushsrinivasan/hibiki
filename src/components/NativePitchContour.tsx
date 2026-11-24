import { useEffect, useState } from "react";
import { analyzeInWorker } from "../analysisClient";
import type { VoiceRange } from "../analysisClient";
import { decodeAudio } from "../audio";
import type { Analysis } from "../audio";
import PitchChart from "./PitchChart";

export default function NativePitchContour({
  url,
  range,
}: {
  url: string;
  range: VoiceRange;
}) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setAnalysis(null);
    setError("");
    void (async () => {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok)
          throw new Error(
            "The sentence pitch could not be loaded. Replay the audio to try again.",
          );
        const buffer = await decodeAudio(await response.blob());
        const result = await analyzeInWorker(
          buffer,
          0,
          buffer.duration,
          range,
          controller.signal,
        );
        if (!controller.signal.aborted) setAnalysis(result);
      } catch (error) {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error
              ? error.message
              : "Sentence pitch is unavailable.",
          );
      }
    })();
    return () => controller.abort();
  }, [url, range]);
  return (
    <div className="native-pitch-contour">
      <strong>Native sentence pitch</strong>
      {analysis ? (
        <PitchChart
          reference={analysis}
          attempt={null}
          live={[]}
          absolute={false}
          cursor={0}
          normalized
        />
      ) : (
        <p role="status">{error || "Preparing the pitch contour…"}</p>
      )}
      <p>
        Measured pitch across the sentence. This shows this speaker’s delivery;
        it is not a dictionary accent pattern.
      </p>
    </div>
  );
}
