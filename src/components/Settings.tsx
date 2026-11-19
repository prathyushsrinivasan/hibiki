import { useEffect, useRef, useState } from "react";
import type { VoiceRange } from "../analysisClient";
import { downloadBlob, exportBackup, importBackup } from "../backup";
import type { Attempt } from "../storage";
import { backgroundEvent, isNative } from "../native";
type Props = {
  attempts: Attempt[];
  builtInIds: string[];
  goal: number;
  setGoal: (v: number) => void;
  goalMode: "attempts" | "minutes";
  setGoalMode: (v: "attempts" | "minutes") => void;
  range: VoiceRange;
  setRange: (v: VoiceRange) => void;
  deviceId: string;
  setDeviceId: (v: string) => void;
  onRestore: () => Promise<void>;
};
export default function Settings(p: Props) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]),
    [checking, setChecking] = useState(false),
    [level, setLevel] = useState(0),
    [clipping, setClipping] = useState(false),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [usage, setUsage] = useState("");
  const active = useRef<{
    stream?: MediaStream;
    ctx?: AudioContext;
    timer?: ReturnType<typeof setTimeout>;
    cancelled: boolean;
  } | null>(null);
  function stop() {
    const run = active.current;
    active.current = null;
    if (run) {
      run.cancelled = true;
      clearTimeout(run.timer);
      run.stream?.getTracks().forEach((t) => t.stop());
      if (run.ctx && run.ctx.state !== "closed") void run.ctx.close();
    }
    setChecking(false);
    setLevel(0);
  }
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) stop();
    };
    window.addEventListener(backgroundEvent, stop);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener(backgroundEvent, stop);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
  useEffect(() => {
    void navigator.storage
      ?.estimate()
      .then((s) =>
        setUsage(
          `${((s.usage ?? 0) / 1048576).toFixed(1)} MB used of approximately ${((s.quota ?? 0) / 1048576).toFixed(0)} MB available`,
        ),
      )
      .catch(() => {});
    return () => {
      const run = active.current;
      if (run) {
        run.cancelled = true;
        clearTimeout(run.timer);
        run.stream?.getTracks().forEach((t) => t.stop());
        if (run.ctx && run.ctx.state !== "closed") void run.ctx.close();
      }
    };
  }, []);
  async function check() {
    if (checking) {
      stop();
      return;
    }
    const run: NonNullable<typeof active.current> = { cancelled: false };
    active.current = run;
    setChecking(true);
    setClipping(false);
    setMessage("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: p.deviceId ? { deviceId: { exact: p.deviceId } } : true,
      });
      if (run.cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      run.stream = stream;
      setDevices(
        (await navigator.mediaDevices.enumerateDevices()).filter(
          (d) => d.kind === "audioinput",
        ),
      );
      const ctx = new AudioContext();
      run.ctx = ctx;
      await ctx.resume();
      if (run.cancelled) return;
      const node = ctx.createAnalyser();
      node.fftSize = 2048;
      ctx.createMediaStreamSource(stream).connect(node);
      const data = new Float32Array(node.fftSize);
      const start = performance.now();
      const tick = () => {
        if (run.cancelled) return;
        node.getFloatTimeDomainData(data);
        let sum = 0,
          peak = 0;
        for (const x of data) {
          sum += x * x;
          peak = Math.max(peak, Math.abs(x));
        }
        setLevel(Math.min(1, Math.sqrt(sum / data.length) * 5));
        if (peak > 0.98) setClipping(true);
        if (performance.now() - start > 15000) {
          stop();
          setMessage(
            "Microphone check complete. You can test again at any time.",
          );
        } else run.timer = setTimeout(tick, 100);
      };
      tick();
    } catch (error) {
      stop();
      setMessage(
        error instanceof Error ? error.message : "Microphone check failed.",
      );
    }
  }
  return (
    <div className="settings-panel">
      <h2 id="modal-title">Your practice settings</h2>
      <fieldset>
        <legend>Daily goal</legend>
        <div className="trim-fields">
          <label>
            Goal
            <input
              type="number"
              min="1"
              max="120"
              value={p.goal}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (n >= 1 && n <= 120) p.setGoal(n);
              }}
            />
          </label>
          <label>
            Measure
            <select
              aria-label="Measure"
              value={p.goalMode}
              onChange={(e) =>
                p.setGoalMode(e.target.value as Props["goalMode"])
              }
            >
              <option value="attempts">Attempts</option>
              <option value="minutes">Minutes of speech</option>
            </select>
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Microphone and voice</legend>
        <label className="form-field">
          Voice range
          <select
            aria-label="Voice range"
            value={p.range}
            onChange={(e) => p.setRange(e.target.value as VoiceRange)}
          >
            <option value="wide">Wide · 55–800 Hz</option>
            <option value="low">Lower voice · 55–400 Hz</option>
            <option value="high">Higher voice · 100–1,000 Hz</option>
          </select>
        </label>
        <label className="form-field">
          Microphone
          <select
            aria-label="Microphone"
            value={p.deviceId}
            onChange={(e) => {
              stop();
              p.setDeviceId(e.target.value);
            }}
          >
            <option value="">System default</option>
            {devices.map((d, i) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || `Microphone ${i + 1}`}
              </option>
            ))}
          </select>
        </label>
        <button className="button secondary" onClick={() => void check()}>
          {checking ? "Stop microphone check" : "Check microphone"}
        </button>
        {checking && (
          <div>
            <label>
              Input level <meter min="0" max="1" value={level} />
            </label>
            <p role="status">
              {clipping
                ? "Input is clipping. Move back or lower your microphone gain."
                : level < 0.03
                  ? "Speak a phrase. Move closer if the meter stays low."
                  : "Your microphone is picking up sound."}
            </p>
          </div>
        )}
        <p>
          Speak normally in a quiet room. This check uses the microphone locally
          and does not save a recording.
        </p>
      </fieldset>
      <fieldset>
        <legend>Backup and device storage</legend>
        <p>{usage || "Your recordings stay on this device."}</p>
        <p>
          Backups contain your imported clips, recordings, progress, and
          settings. Restore merges matching IDs and replaces their saved
          versions.
        </p>
        <div className="settings-actions">
          <button
            className="button primary"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              setMessage("Preparing backup…");
              void exportBackup(p.attempts)
                .then(async (blob) => {
                  await downloadBlob(
                    blob,
                    `hibiki-backup-${new Date().toISOString().slice(0, 10)}.json`,
                  );
                  setMessage(
                    isNative
                      ? "File handed to Android. Finish saving it in the app you selected."
                      : "Backup downloaded. Keep it somewhere safe.",
                  );
                })
                .catch((e) => setMessage(e.message))
                .finally(() => setBusy(false));
            }}
          >
            Export backup
          </button>
          <label className="button secondary file-button">
            Restore backup
            <input
              type="file"
              accept="application/json,.json"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (
                  !window.confirm(
                    "Merge this backup into your library? Entries with matching IDs will be replaced.",
                  )
                )
                  return;
                setBusy(true);
                setMessage("Checking backup…");
                void importBackup(file, p.builtInIds)
                  .then(async (result) => {
                    await p.onRestore();
                    setMessage(
                      `Restored ${result.clips} clips and ${result.attempts} recordings. Display settings apply after reload.`,
                    );
                  })
                  .catch((error) => setMessage(error.message))
                  .finally(() => setBusy(false));
              }}
            />
          </label>
          {!isNative && (
            <button
              className="button secondary"
              onClick={() => {
                void (
                  navigator.storage?.persist?.() ?? Promise.resolve(false)
                ).then((granted) =>
                  setMessage(
                    granted
                      ? "Browser persistence granted. Keep backups as well."
                      : "The browser did not grant persistence. Export important recordings.",
                  ),
                );
              }}
            >
              Keep storage on this device
            </button>
          )}
        </div>
      </fieldset>
      {message && (
        <p role="status" className="settings-message">
          {message}
        </p>
      )}
    </div>
  );
}
