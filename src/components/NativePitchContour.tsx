import { useEffect, useState } from "react";
import { analyzeInWorker } from "../analysisClient";
import type { VoiceRange } from "../analysisClient";
import { decodeAudio } from "../audio";
import type { Analysis } from "../audio";
import PitchChart from "./PitchChart";

export default function NativePitchContour({
  url,
  range,
  cursor = 0,
  label = "Native sentence",
  onSeek,
  selection,
  onDuration,
}: {
  url: string;
  range: VoiceRange;
  cursor?: number;
  label?: string;
  onSeek?: (time: number) => void;
  selection?: {
    start: number;
    end: number;
    onChange: (start: number, end: number) => void;
  };
  onDuration?: (duration: number) => void;
}) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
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
        if (!controller.signal.aborted) {
          onDuration?.(buffer.duration);
          setAnalysis({
            ...result,
            // Comparison analysis trims quiet edges. Restore the recording's
            // timeline so the playhead stays aligned through those pauses.
            points: result.points.map((point) => ({
              ...point,
              t: point.t + (result.offset ?? 0),
            })),
            duration: buffer.duration,
            offset: 0,
          });
        }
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
  }, [url, range, retry]);
  return (
    <div className="native-pitch-contour">
      <strong>{label} pitch</strong>
      {analysis ? (
        <PitchChart
          reference={analysis}
          attempt={null}
          live={[]}
          absolute={false}
          cursor={cursor}
          showCursor
          cursorColor="#9b4b83"
          referenceLabel={label}
          onSeek={onSeek}
          selection={selection}
        />
      ) : (
        <div role="status">
          <p>{error || "Preparing the pitch contour…"}</p>
          {error && (
            <button
              className="learning-link"
              onClick={() => setRetry((value) => value + 1)}
            >
              Retry pitch
            </button>
          )}
        </div>
      )}
      <details className="pitch-explanation">
        <summary>About this pitch</summary>
        <p>
          Measured pitch across the{" "}
          {label === "Native word" ? "word" : "sentence"}. This shows this
          speaker’s delivery; it is not a dictionary accent pattern.
        </p>
      </details>
    </div>
  );
}
