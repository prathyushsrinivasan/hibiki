import { Mic, Play, RotateCcw, Square, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Analysis } from "../audio";
import { compare, decodeAudio, encodeWav } from "../audio";
import { ANALYSIS_VERSION, analyzeInWorker } from "../analysisClient";
import type { VoiceRange } from "../analysisClient";
import { attemptSummary, put } from "../storage";
import type { Attempt, Clip } from "../storage";
import { useRecorder } from "../useRecorder";
import PitchChart from "./PitchChart";
import { scoreComment } from "../scoreComments";
import { recordingQuality } from "../recordingQuality";
import type { RecordingQuality } from "../recordingQuality";

type Props = {
  clip: Clip;
  range: VoiceRange;
  deviceId: string;
  onStop: () => void;
  onAttempt: (attempt: Attempt) => void;
  onCompared: (attempt: Attempt | null) => void;
  onBusyChange: (busy: boolean) => void;
  playing: string;
  onAttemptListen: (blob: Blob, id: string) => void;
};
export default function SentencePractice(p: Props) {
  const [reference, setReference] = useState<Analysis | null>(null);
  const [quality, setQuality] = useState<RecordingQuality | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [loading, setLoading] = useState(true),
    [importing, setImporting] = useState(false);
  const [error, setError] = useState(""),
    [reload, setReload] = useState(0),
    [retrying, setRetrying] = useState(false);
  const generation = useRef(0);
  const importedAnalysis = useRef<AbortController | null>(null);
  useEffect(() => () => importedAnalysis.current?.abort(), []);
  const notifyBusy = useRef(p.onBusyChange);
  notifyBusy.current = p.onBusyChange;
  useEffect(() => {
    const controller = new AbortController();
    generation.current++;
    setLoading(true);
    setReference(null);
    setError("");
    void (async () => {
      try {
        const response = await fetch(p.clip.url!, {
          signal: controller.signal,
        });
        if (!response.ok)
          throw new Error(
            "The native example could not be opened. Retry loading it.",
          );
        const buffer = await decodeAudio(await response.blob());
        const analysis = await analyzeInWorker(
          buffer,
          0,
          buffer.duration,
          p.range,
          controller.signal,
        );
        if (!controller.signal.aborted) setReference(analysis);
      } catch (e) {
        if (!controller.signal.aborted)
          setError(
            e instanceof Error
              ? e.message
              : "The example could not be analyzed.",
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => {
      controller.abort();
      generation.current++;
    };
  }, [p.clip.id, p.clip.url, p.range, reload]);
  const recorder = useRecorder({
    duration: reference?.duration ?? p.clip.duration ?? 3,
    deviceId: p.deviceId,
    range: p.range,
    beforeRecord: () => {
      p.onStop();
      setError("");
      setQuality(null);
    },
    onError: setError,
    onTake: processTake,
  });
  const busy = recorder.recordState !== "idle" || importing || retrying;
  useEffect(() => {
    notifyBusy.current(busy);
    return () => notifyBusy.current(false);
  }, [busy]);
  async function save(value: Attempt) {
    try {
      await put("attempts", value);
      const saved = attemptSummary({ ...value, saved: true });
      setAttempt({ ...value, saved: true });
      p.onAttempt(saved);
      p.onCompared(saved);
      setError("");
    } catch (e) {
      setAttempt(value);
      p.onAttempt(value);
      p.onCompared(value);
      setError(
        `The comparison is ready, but the recording is unsaved. ${e instanceof Error ? e.message : "Storage is unavailable."}`,
      );
    }
  }
  async function processTake(blob: Blob, signal?: AbortSignal) {
    setAttempt(null);
    p.onCompared(null);
    const token = generation.current;
    if (!reference)
      throw new Error("Wait for the native example to finish loading.");
    if (blob.size > 20 * 1024 * 1024)
      throw new Error("Choose a recording under 20 MB.");
    const buffer = await decodeAudio(blob);
    if (buffer.duration > 60)
      throw new Error("Choose a recording under 60 seconds.");
    const analysis = await analyzeInWorker(
      buffer,
      0,
      buffer.duration,
      p.range,
      signal,
    );
    if (signal?.aborted || token !== generation.current) return;
    const quality = recordingQuality(buffer, analysis);
    setQuality(quality);
    if (quality.kind === "quiet" || quality.kind === "insufficient")
      throw new Error(quality.message);
    const result = compare(reference, analysis);
    if (!result)
      throw new Error(
        "Not enough shared pitch to compare reliably. Repeat the full sentence in a quieter place.",
      );
    await save({
      id: crypto.randomUUID(),
      clipId: p.clip.id,
      clipText: p.clip.text,
      language: p.clip.language,
      date: Date.now(),
      blob: encodeWav(
        buffer,
        analysis.offset ?? 0,
        Math.min(buffer.duration, (analysis.offset ?? 0) + analysis.duration),
      ),
      analysis,
      result,
      version: ANALYSIS_VERSION,
      saved: false,
    });
  }
  return (
    <section className="sentence-practice" aria-label="Repeat and compare">
      <div className="inline-record-controls">
        <button
          className={`button ${recorder.recordState === "recording" ? "stop-button" : "primary"}`}
          disabled={
            loading ||
            !reference ||
            importing ||
            retrying ||
            recorder.recordState === "analyzing"
          }
          onClick={() => void recorder.record()}
        >
          {recorder.recordState === "recording" ? (
            <Square size={18} />
          ) : (
            <Mic size={18} />
          )}
          {recorder.recordState === "recording"
            ? `Stop recording · ${recorder.elapsed.toFixed(1)}s`
            : recorder.recordState === "countdown"
              ? `Cancel · ${recorder.countdown}`
              : recorder.recordState === "requesting"
                ? "Cancel microphone request"
                : recorder.recordState === "analyzing" || importing
                  ? "Comparing…"
                  : loading
                    ? "Preparing…"
                    : attempt
                      ? "Repeat again"
                      : "Try speaking"}
        </button>
        <label
          className="button secondary file-button"
          title="Import a recording"
        >
          <Upload size={18} />
          <span className="sr-only">Import a recording</span>
          <input
            aria-label="Import a sentence recording"
            type="file"
            accept="audio/*"
            disabled={busy || !reference}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              p.onStop();
              setQuality(null);
              setError("");
              setImporting(true);
              const controller = new AbortController();
              importedAnalysis.current = controller;
              void processTake(file, controller.signal)
                .catch((e) => {
                  if (!controller.signal.aborted) setError(e.message);
                })
                .finally(() => {
                  if (!controller.signal.aborted) setImporting(false);
                });
            }}
          />
        </label>
      </div>
      {recorder.recordState !== "idle" && (
        <div role="status" className="card-record-status">
          {recorder.recordState === "countdown" ? (
            `Get ready: ${recorder.countdown}`
          ) : recorder.recordState === "recording" ? (
            <>
              <meter
                aria-label="Microphone input"
                value={recorder.level}
                min="0"
                max="1"
              />
              {recorder.clipping
                ? "Your input is clipping. Move back a little."
                : "Listening to your voice…"}
            </>
          ) : recorder.recordState === "analyzing" ? (
            "Comparing your recording with the native example…"
          ) : (
            "Waiting for your microphone…"
          )}
        </div>
      )}
      {loading && (
        <p className="sr-only" role="status">
          Preparing the sentence for comparison…
        </p>
      )}
      {quality && quality.message !== error && (
        <p
          role="status"
          aria-label="Recording quality"
          className={`recording-quality quality-${quality.kind}`}
        >
          {quality.message}
        </p>
      )}
      {error && (
        <div className="card-audio-error" role="alert">
          <p>{error}</p>
          {!reference && !loading && (
            <button
              className="learning-link"
              onClick={() => setReload((n) => n + 1)}
            >
              <RotateCcw size={15} /> Retry example
            </button>
          )}
          {attempt?.saved === false && (
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => {
                setRetrying(true);
                void save(attempt).finally(() => setRetrying(false));
              }}
            >
              Retry saving recording
            </button>
          )}
        </div>
      )}
      {attempt?.result && (
        <div
          className="card-comparison"
          aria-label="Delivery feedback"
          role="status"
        >
          <div className="comparison-score">
            <strong>
              {Math.round(attempt.result.overall)}
              <small>%</small>
            </strong>
            <span>Pitch & pace similarity</span>
          </div>
          <div className="comparison-dimensions">
            <span>
              Pitch shape <strong>{Math.round(attempt.result.pitch)}%</strong>
            </span>
            <span>
              Pace <strong>{Math.round(attempt.result.timing)}%</strong>
            </span>
          </div>
          <p className="score-comment">
            {scoreComment(attempt.result, p.clip.language, attempt.id)}
          </p>
          <button
            className="learning-link"
            disabled={busy}
            onClick={() => {
              if (attempt.blob) p.onAttemptListen(attempt.blob, attempt.id);
            }}
          >
            <Play size={16} />
            {p.playing === `card-attempt:${attempt.id}`
              ? "Stop your recording"
              : "Listen to your recording"}
          </button>
          <details>
            <summary>See the pitch comparison</summary>
            <PitchChart
              reference={reference}
              attempt={attempt.analysis}
              live={[]}
              absolute={false}
              cursor={0}
              normalized
              explain={false}
            />
          </details>
          <details>
            <summary>How scoring works</summary>
            <p className="pitch-gap-note">
              Gaps mark pauses, unvoiced sounds, or uncertain pitch. Each voice
              is centered on its own median pitch; st means semitones. Positions
              show progress through each phrase, before the small timing shifts
              used for scoring.
            </p>
            <p>
              This estimates delivery similarity. It does not check which words
              you said. Pitch shape compares rises and falls around each voice’s
              median, allowing small timing shifts. Gaps are excluded; too
              little shared pitch produces no score. Recording edges have less
              influence. Pace compares phrase durations. This does not identify
              syllables or assess pronunciation.
            </p>
          </details>
        </div>
      )}
    </section>
  );
}
