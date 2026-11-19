import { useEffect, useRef, useState } from "react";
import type { VoiceRange } from "./analysisClient";
import { voiceRanges } from "./analysisClient";
import type { PitchPoint } from "./audio";
import { detectPitch } from "./audio";
import { backgroundEvent, isNative } from "./native";
export type RecordState =
  | "idle"
  | "requesting"
  | "countdown"
  | "recording"
  | "analyzing";
export function useRecorder(options: {
  duration: number;
  deviceId: string;
  range: VoiceRange;
  onTake: (blob: Blob, signal: AbortSignal) => Promise<void>;
  onError: (message: string) => void;
  beforeRecord: () => void;
}) {
  const [state, setState] = useState<RecordState>("idle");
  const [countdown, setCountdown] = useState(3),
    [elapsed, setElapsed] = useState(0);
  const [live, setLive] = useState<PitchPoint[]>([]),
    [level, setLevel] = useState(0),
    [clipping, setClipping] = useState(false);
  const current = useRef(options);
  current.current = options;
  const active = useRef<{
    controller: AbortController;
    stream?: MediaStream;
    context?: AudioContext;
    recorder?: MediaRecorder;
    worker?: Worker;
    timer?: ReturnType<typeof setTimeout>;
  } | null>(null);
  function release() {
    const run = active.current;
    if (run?.timer) clearTimeout(run.timer);
    run?.worker?.terminate();
    run?.stream?.getTracks().forEach((t) => t.stop());
    if (run?.context && run.context.state !== "closed")
      void run.context.close();
    setLevel(0);
  }
  function cancel() {
    const run = active.current;
    active.current = null;
    run?.controller.abort();
    run?.worker?.terminate();
    if (run?.timer) clearTimeout(run.timer);
    if (run?.recorder?.state === "recording") run.recorder.stop();
    run?.stream?.getTracks().forEach((t) => t.stop());
    if (run?.context && run.context.state !== "closed")
      void run.context.close();
    setState("idle");
    setLive([]);
    setLevel(0);
  }
  async function record() {
    const existing = active.current;
    if (existing) {
      if (existing.recorder?.state === "recording") existing.recorder.stop();
      else cancel();
      return;
    }
    current.current.beforeRecord();
    const run: NonNullable<typeof active.current> = {
      controller: new AbortController(),
    };
    active.current = run;
    const signal = run.controller.signal;
    setState("requesting");
    setLive([]);
    setClipping(false);
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
        throw new Error(
          isNative
            ? "Recording is unavailable. Update Android System WebView, or import an attempt instead."
            : "Recording needs HTTPS or localhost and a browser with microphone support. You can import an attempt instead.",
        );
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          ...(current.current.deviceId
            ? { deviceId: { exact: current.current.deviceId } }
            : {}),
        },
      });
      if (signal.aborted) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      run.stream = stream;
      setState("countdown");
      for (let i = 3; i > 0; i--) {
        setCountdown(i);
        await new Promise<void>((resolve, reject) => {
          const aborted = () => {
            clearTimeout(timer);
            reject(new DOMException("Cancelled", "AbortError"));
          };
          const timer = setTimeout(() => {
            signal.removeEventListener("abort", aborted);
            resolve();
          }, 1000);
          signal.addEventListener("abort", aborted, { once: true });
        });
        if (signal.aborted) return;
      }
      const ctx = new AudioContext();
      run.context = ctx;
      await ctx.resume();
      if (signal.aborted) {
        run.stream?.getTracks().forEach((t) => t.stop());
        if (ctx.state !== "closed") void ctx.close();
        return;
      }
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      let pitchPending = false;
      try {
        run.worker = new Worker(new URL("./live.worker.ts", import.meta.url), {
          type: "module",
        });
        run.worker.onmessage = ({ data }: MessageEvent<PitchPoint>) => {
          pitchPending = false;
          if (
            !signal.aborted &&
            active.current === run &&
            run.recorder?.state === "recording"
          )
            setLive((points) => [...points.slice(-599), data]);
        };
        run.worker.onerror = () => {
          run.worker?.terminate();
          run.worker = undefined;
          pitchPending = false;
        };
      } catch {
        /* Older engines can use the short-frame fallback. */
      }
      const type = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/webm",
        "audio/ogg;codecs=opus",
      ].find((t) => MediaRecorder.isTypeSupported(t));
      const recorder = new MediaRecorder(
        stream,
        type ? { mimeType: type } : undefined,
      );
      run.recorder = recorder;
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        current.current.onError(
          "The microphone stopped unexpectedly. Try again.",
        );
        cancel();
      };
      recorder.onstop = () => {
        if (signal.aborted || active.current !== run) return;
        release();
        setLive([]);
        setState("analyzing");
        void current.current
          .onTake(new Blob(chunks, { type: recorder.mimeType }), signal)
          .catch((error) => {
            if (!signal.aborted)
              current.current.onError(
                error instanceof Error
                  ? error.message
                  : "Unable to analyze recording.",
              );
          })
          .finally(() => {
            if (active.current === run) {
              active.current = null;
              setState("idle");
            }
          });
      };
      stream.getAudioTracks().forEach((track) =>
        track.addEventListener(
          "ended",
          () => {
            if (recorder.state === "recording") recorder.stop();
          },
          { once: true },
        ),
      );
      recorder.start();
      setState("recording");
      setElapsed(0);
      const start = performance.now(),
        max = Math.min(45, current.current.duration * 2 + 3);
      const tick = () => {
        if (signal.aborted || recorder.state !== "recording") return;
        const elapsed = (performance.now() - start) / 1000;
        setElapsed(elapsed);
        analyser.getFloatTimeDomainData(samples);
        let energy = 0,
          peak = 0;
        for (const x of samples) {
          energy += x * x;
          peak = Math.max(peak, Math.abs(x));
        }
        const rms = Math.sqrt(energy / samples.length);
        setLevel(Math.min(1, rms * 5));
        if (peak > 0.98) setClipping(true);
        if (run.worker) {
          if (!pitchPending) {
            const frame = samples.slice();
            pitchPending = true;
            run.worker.postMessage(
              {
                samples: frame,
                rate: ctx.sampleRate,
                range: voiceRanges[current.current.range],
                t: elapsed,
                rms,
              },
              [frame.buffer],
            );
          }
        } else {
          const hz = detectPitch(
            samples,
            ctx.sampleRate,
            voiceRanges[current.current.range],
          );
          setLive((points) => [...points.slice(-599), { t: elapsed, hz, rms }]);
        }
        if (elapsed >= max) recorder.stop();
        else run.timer = setTimeout(tick, 100);
      };
      tick();
    } catch (error) {
      if (signal.aborted || active.current !== run) return;
      const name = error instanceof DOMException ? error.name : "";
      current.current.onError(
        name === "NotAllowedError"
          ? isNative
            ? "Microphone access was declined. Enable Microphone in Android Settings > Apps > Hibiki > Permissions, or import an attempt."
            : "Microphone access was declined. Enable it in your browser settings, or import an attempt."
          : name === "NotFoundError"
            ? "No microphone was found. Connect one or import an attempt."
            : error instanceof Error
              ? error.message
              : "Microphone could not start.",
      );
      cancel();
    }
  }
  useEffect(() => {
    const background = () => {
      const run = active.current;
      if (!run) return;
      if (run.recorder?.state === "recording") {
        run.recorder.stop();
        // Release capture now; the final data/stop events may run later when
        // Android resumes this WebView.
        release();
      } else if (!run.recorder) cancel();
    };
    const hidden = () => {
      if (document.hidden) background();
    };
    window.addEventListener(backgroundEvent, background);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener(backgroundEvent, background);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
  useEffect(
    () => () => {
      const run = active.current;
      run?.controller.abort();
      run?.worker?.terminate();
      if (run?.timer) clearTimeout(run.timer);
      if (run?.recorder?.state === "recording") run.recorder.stop();
      run?.stream?.getTracks().forEach((t) => t.stop());
      if (run?.context && run.context.state !== "closed")
        void run.context.close();
    },
    [],
  );
  return {
    recordState: state,
    countdown,
    elapsed,
    live,
    level,
    clipping,
    record,
    cancel,
  };
}
