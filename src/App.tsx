import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Ear,
  Flame,
  Headphones,
  Library,
  LoaderCircle,
  Mic,
  Pause,
  Play,
  Plus,
  Repeat2,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import {
  analyzeAudio,
  compare,
  decodeAudio,
  detectPitch,
  encodeWav,
  median,
  semitones,
} from "./audio";
import type { Analysis, Comparison } from "./audio";
import { all, put, remove } from "./storage";
import type { Attempt, Clip } from "./storage";
import samples from "./samples.json";

const nativeClips = samples as Clip[];
const fmt = (n: number) => `${n.toFixed(1)}s`;
const shortDate = (n: number) =>
  new Date(n).toLocaleDateString(undefined, { month: "short", day: "numeric" });
function Wave({
  values,
  active = false,
}: {
  values?: number[];
  active?: boolean;
}) {
  const bars =
    values ??
    Array.from(
      { length: 65 },
      (_, i) => 0.14 + Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)) * 0.7,
    );
  const peak = Math.max(...bars, 0.001);
  return (
    <div className={`wave ${active ? "wave-active" : ""}`} aria-hidden="true">
      {bars.map((v, i) => (
        <i
          key={i}
          style={{
            height: `${Math.max(8, Math.min(100, (v / peak) * 92))}%`,
            animationDelay: `${i * 19}ms`,
          }}
        />
      ))}
    </div>
  );
}
function PitchChart({
  reference,
  attempt,
  live,
  absolute,
  cursor,
}: {
  reference: Analysis | null;
  attempt: Analysis | null;
  live: number[];
  absolute: boolean;
  cursor: number;
}) {
  const [compact, setCompact] = useState(() => window.innerWidth <= 760);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 760px)"),
      update = () => setCompact(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const width = compact ? 450 : 870,
    left = compact ? 48 : 52,
    right = width - 28,
    plot = right - left;
  const r = reference
      ? absolute
        ? reference.points.map((p) => p.hz)
        : semitones(reference)
      : [],
    a = attempt
      ? absolute
        ? attempt.points.map((p) => p.hz)
        : semitones(attempt)
      : [];
  const values = [...r, ...a].filter((v): v is number => v !== null),
    lo = absolute
      ? Math.max(50, Math.floor(Math.min(...values, 100) / 50) * 50)
      : -10,
    hi = absolute ? Math.ceil(Math.max(...values, 300) / 50) * 50 : 10;
  const maxTime = Math.max(reference?.duration ?? 2, attempt?.duration ?? 0);
  const path = (arr: (number | null)[], duration: number) => {
    let d = "",
      open = false;
    arr.forEach((v, i) => {
      if (v === null) {
        open = false;
        return;
      }
      const x =
          left +
          (((i / Math.max(1, arr.length - 1)) * duration) / maxTime) * plot,
        y = 170 - ((v - lo) / (hi - lo)) * 140;
      d += `${open ? "L" : "M"}${x.toFixed(1)},${Math.max(15, Math.min(186, y)).toFixed(1)} `;
      open = true;
    });
    return d;
  };
  return (
    <div className="pitch-chart">
      <svg
        viewBox={`0 0 ${width} 221`}
        role="img"
        aria-label="Pitch over time. Green is the reference speaker and orange is your recording."
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line
              x1={left}
              x2={right}
              y1={30 + i * 35}
              y2={30 + i * 35}
              stroke="#e7eae3"
              strokeDasharray="3 5"
            />
            <text x={left - 13} y={34 + i * 35} textAnchor="end">
              {Math.round(hi - ((hi - lo) * i) / 4)}
              {absolute ? "" : " st"}
            </text>
          </g>
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <text key={i} x={left + (i * plot) / 4} y="208" textAnchor="middle">
            {((maxTime * i) / 4).toFixed(1)}s
          </text>
        ))}
        {reference && (
          <path
            d={path(r, reference.duration)}
            fill="none"
            stroke="#4a8063"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {attempt && (
          <path
            d={path(a, attempt.duration)}
            fill="none"
            stroke="#d98260"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {!!live.length && (
          <path
            d={path(
              live.map((v) => (absolute ? v : 12 * Math.log2(v / (median(live) || 180)))),
              Math.min(maxTime, live.length * 0.075),
            )}
            fill="none"
            stroke="#d98260"
            strokeWidth="3"
          />
        )}
        {cursor > 0 && (
          <line
            x1={left + Math.min(1, cursor / maxTime) * plot}
            x2={left + Math.min(1, cursor / maxTime) * plot}
            y1="20"
            y2="185"
            stroke="#193e33"
            strokeWidth="1.5"
          />
        )}
      </svg>
      {!reference && (
        <div className="chart-placeholder">
          <AudioLines size={28} />
          <span>Select a clip to see its pitch contour</span>
        </div>
      )}
    </div>
  );
}
export default function App() {
  const [view, setView] = useState<"practice" | "library" | "progress">(
    "practice",
  );
  const [language, setLanguage] = useState<"ja" | "zh">(() => {
    try { return localStorage.getItem("hibiki-language") === "zh" ? "zh" : "ja"; }
    catch { return "ja"; }
  });
  const [clips, setClips] = useState<Clip[]>(nativeClips),
    [attempts, setAttempts] = useState<Attempt[]>([]);
  const [selected, setSelected] = useState<Clip>(
    nativeClips.find((c) => c.language === language) ?? nativeClips[0],
  );
  const [reference, setReference] = useState<Analysis | null>(null),
    [recorded, setRecorded] = useState<Analysis | null>(null),
    [result, setResult] = useState<Comparison | null>(null),
    [takeUrl, setTakeUrl] = useState(""),
    [refUrl, setRefUrl] = useState("");
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [status, setStatus] = useState(""),
    [playing, setPlaying] = useState(""),
    [cursor, setCursor] = useState(0),
    [speed, setSpeed] = useState(1),
    [loop, setLoop] = useState(false),
    [absolute, setAbsolute] = useState(false);
  const [recordState, setRecordState] = useState<
      "idle" | "requesting" | "countdown" | "recording" | "analyzing"
    >("idle"),
    [countdown, setCountdown] = useState(3),
    [elapsed, setElapsed] = useState(0),
    [live, setLive] = useState<number[]>([]);
  const [modal, setModal] = useState<"upload" | "help" | null>(null),
    [search, setSearch] = useState(""),
    [filter, setFilter] = useState<"all" | "native" | "mine">("all");
  const [file, setFile] = useState<File | null>(null),
    [uploadBuffer, setUploadBuffer] = useState<AudioBuffer | null>(null),
    [uploadBusy, setUploadBusy] = useState(false),
    [uploadError, setUploadError] = useState(""),
    [uploadTitle, setUploadTitle] = useState(""),
    [uploadReading, setUploadReading] = useState(""),
    [uploadMeaning, setUploadMeaning] = useState(""),
    [trimStart, setTrimStart] = useState(0),
    [trimEnd, setTrimEnd] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null),
    recorderRef = useRef<MediaRecorder | null>(null),
    streamRef = useRef<MediaStream | null>(null),
    liveContext = useRef<AudioContext | null>(null),
    session = useRef(0),
    loadId = useRef(0),
    timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const busy = recordState !== "idle";
  const visibleClips = clips.filter(
    (c) =>
      c.language === language &&
      (filter === "all" || (filter === "mine" ? !!c.blob : !c.blob)) &&
      `${c.text} ${c.reading} ${c.meaning}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const today = new Date().toLocaleDateString(),
    todayAttempts = attempts.filter(
      (a) => new Date(a.date).toLocaleDateString() === today,
    ),
    clipAttempts = attempts.filter((a) => a.clipId === selected?.id);
  const best = clipAttempts.reduce(
      (v, a) => Math.max(v, a.result?.overall ?? 0),
      0,
    ),
    dailyGoal = 5;
  useEffect(() => {
    Promise.all([all<Clip>("clips"), all<Attempt>("attempts")])
      .then(([saved, history]) => {
        setClips([...nativeClips, ...saved]);
        setAttempts(history.sort((a, b) => b.date - a.date));
      })
      .catch(() =>
        setError(
          "Device storage is unavailable. You can still practice, but new recordings may not be saved.",
        ),
      );
  }, []);
  useEffect(() => {
    try { localStorage.setItem("hibiki-language", language); } catch { /* Practice remains available without preferences. */ }
  }, [language]);
  useEffect(() => {
    if (!selected) return;
    const id = ++loadId.current;
    let objectUrl = "";
    setLoading(true);
    setReference(null);
    setRecorded(null);
    setResult(null);
    setTakeUrl("");
    setRefUrl("");
    setError("");
    setStatus("");
    setCursor(0);
    audioRef.current?.pause();
    setPlaying("");
    (async () => {
      try {
        const response = selected.blob ? null : await fetch(selected.url!);
        if (response && !response.ok)
          throw Error("Audio file could not be loaded.");
        const blob = selected.blob ?? (await response!.blob()),
          buffer = await decodeAudio(blob);
        const analysis = await analyzeAudio(buffer);
        if (id !== loadId.current) return;
        if (analysis.voiced < 8)
          throw Error(
            "This clip has too little clear speech to analyze. Try a cleaner voice recording.",
          );
        objectUrl = URL.createObjectURL(
          encodeWav(
            buffer,
            analysis.offset ?? 0,
            Math.min(
              buffer.duration,
              (analysis.offset ?? 0) + analysis.duration,
            ),
          ),
        );
        setRefUrl(objectUrl);
        setReference(analysis);
      } catch (e) {
        if (id === loadId.current)
          setError(
            e instanceof Error
              ? e.message
              : "Unable to open this audio. Try another clip.",
          );
      } finally {
        if (id === loadId.current) setLoading(false);
      }
    })();
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selected]);
  useEffect(
    () => () => {
      if (takeUrl) URL.revokeObjectURL(takeUrl);
    },
    [takeUrl],
  );
  useEffect(
    () => () => {
      session.current++;
      loadId.current++;
      timers.current.forEach(clearTimeout);
      recorderRef.current?.state === "recording" && recorderRef.current.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      void liveContext.current?.close();
      audioRef.current?.pause();
    },
    [],
  );
  useEffect(() => {
    if (!modal) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !uploadBusy) setModal(null);
    };
    document.addEventListener("keydown", handler);
    const previous = document.activeElement as HTMLElement;
    const modalNode = document.querySelector<HTMLElement>(".modal");
    modalNode?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const nodes = modalNode?.querySelectorAll<HTMLElement>(
        "button:not(:disabled),input:not(:disabled),select,a[href]",
      );
      if (!nodes?.length) return;
      const first = nodes[0],
        last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => {
      document.removeEventListener("keydown", handler);
      document.removeEventListener("keydown", trap);
      previous?.focus();
    };
  }, [modal, uploadBusy]);
  function choose(clip: Clip) {
    if (busy) return;
    setSelected(clip);
    setLanguage(clip.language);
    setView("practice");
  }
  function changeLanguage(lang: "ja" | "zh") {
    if (busy) return;
    setLanguage(lang);
    const clip = clips.find((c) => c.language === lang);
    if (clip) setSelected(clip);
  }
  function stopAudio() {
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.pause();
    }
    setPlaying("");
    setCursor(0);
  }
  function play(url: string, name: string, then?: () => void) {
    if (!url || busy) return;
    if (playing === name) {
      stopAudio();
      return;
    }
    stopAudio();
    const audio = new Audio(url);
    audio.playbackRate = speed;
    audio.preservesPitch = true;
    audioRef.current = audio;
    audio.ontimeupdate = () => setCursor(audio.currentTime);
    audio.onended = () => {
      setPlaying("");
      setCursor(0);
      if (then) then();
      else if (loop && name === "reference") {
        audio.currentTime = 0;
        void audio
          .play()
          .then(() => setPlaying(name))
          .catch(() => setPlaying(""));
      }
    };
    setPlaying(name);
    void audio.play().catch(() => {
      setPlaying("");
      setError("Playback was blocked. Tap Listen to try again.");
    });
  }
  function comparePlayback() {
    if (!takeUrl) return;
    play(refUrl, "comparison", () => {
      const audio = new Audio(takeUrl);
      audio.playbackRate = speed;
      audioRef.current = audio;
      setPlaying("your comparison");
      audio.onended = () => {
        setPlaying("");
        setCursor(0);
      };
      audio.ontimeupdate = () => setCursor(audio.currentTime);
      void audio.play().catch(() => setPlaying(""));
    });
  }
  function clearRecordResources() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void liveContext.current?.close();
    liveContext.current = null;
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }
  async function record() {
    if (recordState === "requesting" || recordState === "countdown") {
      session.current++;
      clearRecordResources();
      setRecordState("idle");
      return;
    }
    if (recordState === "recording") {
      recorderRef.current?.stop();
      return;
    }
    if (busy || !reference) return;
    stopAudio();
    setError("");
    setStatus("");
    setRecordState("requesting");
    const token = ++session.current;
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
        throw Error(
          "Recording needs a supported browser on HTTPS or localhost. You can also import a recording below.",
        );
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      if (token !== session.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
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
      recorderRef.current = recorder;
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        clearRecordResources();
        setRecordState("idle");
        setError("The microphone stopped unexpectedly. Try recording again.");
      };
      recorder.onstop = () => {
        clearRecordResources();
        if (token === session.current)
          void processTake(new Blob(chunks, { type: recorder.mimeType }));
      };
      setRecordState("countdown");
      for (let i = 3; i > 0; i--) {
        setCountdown(i);
        await new Promise<void>((resolve) => {
          timers.current.push(setTimeout(resolve, 700));
        });
        if (token !== session.current) {
          clearRecordResources();
          return;
        }
      }
      const ctx = new AudioContext();
      liveContext.current = ctx;
      await ctx.resume();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Float32Array(analyser.fftSize);
      setLive([]);
      setRecorded(null);
      setResult(null);
      setRecordState("recording");
      setElapsed(0);
      recorder.start();
      const start = performance.now();
      const tick = () => {
        if (recorder.state !== "recording") return;
        setElapsed((performance.now() - start) / 1000);
        analyser.getFloatTimeDomainData(data);
        const hz = detectPitch(data, ctx.sampleRate);
        if (hz) setLive((v) => [...v.slice(-500), hz]);
        timers.current.push(setTimeout(tick, 75));
      };
      tick();
      timers.current.push(
        setTimeout(
          () => {
            if (recorder.state === "recording") recorder.stop();
          },
          Math.min(45000, (reference.duration * 2 + 3) * 1000),
        ),
      );
    } catch (e) {
      if (token !== session.current) return;
      clearRecordResources();
      setRecordState("idle");
      const name = e instanceof DOMException ? e.name : "";
      setError(
        name === "NotAllowedError"
          ? "Microphone access was declined. Enable it in your browser’s site settings, or import a recording."
          : name === "NotFoundError"
            ? "No microphone was found. Connect one or import a recording."
            : e instanceof Error
              ? e.message
              : "Could not start the microphone.",
      );
    }
  }
  async function processTake(blob: Blob) {
    setRecordState("analyzing");
    setLive([]);
    const token = session.current;
    try {
      if (blob.size < 100)
        throw Error("That recording was empty. Please try again.");
      const buffer = await decodeAudio(blob);
      if (buffer.duration > 60)
        throw Error("Use a recording under 60 seconds for each attempt.");
      const analysis = await analyzeAudio(buffer);
      if (token !== session.current) return;
      const trimmedBlob = encodeWav(
        buffer,
        analysis.offset ?? 0,
        Math.min(buffer.duration, (analysis.offset ?? 0) + analysis.duration),
      );
      setRecorded(analysis);
      setTakeUrl(URL.createObjectURL(trimmedBlob));
      const score = reference ? compare(reference, analysis) : null;
      setResult(score);
      if (!score) {
        setStatus(
          "Not enough clear, voiced speech to compare. Move closer to your microphone and try again.",
        );
        return;
      }
      const attempt: Attempt = {
        id: crypto.randomUUID(),
        clipId: selected.id,
        clipText: selected.text,
        language: selected.language,
        date: Date.now(),
        blob: trimmedBlob,
        analysis,
        result: score,
      };
      setAttempts((v) => [attempt, ...v]);
      try {
        await put("attempts", attempt);
        setStatus("Attempt saved on this device.");
      } catch {
        setError(
          "Your comparison is ready, but device storage is full. This attempt was not saved.",
        );
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "This audio format could not be decoded. Try a WAV, MP3, M4A, or WebM file.",
      );
    } finally {
      setRecordState("idle");
    }
  }
  async function importTake(file: File | undefined) {
    if (!file || busy) return;
    stopAudio();
    if (file.size > 20 * 1024 * 1024) {
      setError("Choose an attempt smaller than 20 MB.");
      return;
    }
    session.current++;
    await processTake(file);
  }
  async function openFile(file: File | undefined) {
    if (!file) return;
    setUploadError("");
    setUploadBuffer(null);
    setFile(file);
    setUploadBusy(true);
    if (file.size > 40 * 1024 * 1024) {
      setUploadError("Choose an audio file smaller than 40 MB.");
      setUploadBusy(false);
      return;
    }
    try {
      const buffer = await decodeAudio(file);
      if (buffer.duration < 0.3)
        throw Error(
          "This clip is too short. Choose at least 0.3 seconds of speech.",
        );
      if (buffer.duration > 600)
        throw Error(
          "Choose a source under 10 minutes, then trim a short passage.",
        );
      setUploadBuffer(buffer);
      setTrimStart(0);
      setTrimEnd(Math.min(15, Math.floor(buffer.duration * 10) / 10));
    } catch (e) {
      setUploadError(
        e instanceof Error
          ? e.message
          : "Unable to decode this file. Try MP3, M4A, WAV, or OGG.",
      );
    } finally {
      setUploadBusy(false);
    }
  }
  async function saveUpload() {
    if (!uploadBuffer || !file) return;
    if (
      !Number.isFinite(trimStart) ||
      !Number.isFinite(trimEnd) ||
      trimStart < 0 ||
      trimEnd > uploadBuffer.duration ||
      trimEnd - trimStart < 0.3 ||
      trimEnd - trimStart > 30
    ) {
      setUploadError(
        "Select between 0.3 and 30 seconds within your source audio.",
      );
      return;
    }
    setUploadBusy(true);
    setUploadError("");
    try {
      const clip: Clip = {
        id: crypto.randomUUID(),
        language,
        text: uploadTitle.trim() || file.name.replace(/\.[^.]+$/, ""),
        reading: uploadReading.trim(),
        meaning: uploadMeaning.trim(),
        category: "Your collection",
        blob: encodeWav(uploadBuffer, trimStart, trimEnd),
        duration: trimEnd - trimStart,
        note: "Imported by you · saved on this device",
      };
      const analysis = await analyzeAudio(uploadBuffer, trimStart, trimEnd);
      if (analysis.voiced < 8)
        throw Error(
          "No clear speech was detected in this selection. Adjust the trim or choose a cleaner recording.",
        );
      await put("clips", clip);
      setClips((v) => [...v, clip]);
      setModal(null);
      choose(clip);
      setFile(null);
      setUploadBuffer(null);
      setUploadTitle("");
      setUploadReading("");
      setUploadMeaning("");
    } catch (e) {
      setUploadError(
        e instanceof Error
          ? e.message
          : "This clip could not be saved. Device storage may be full.",
      );
    } finally {
      setUploadBusy(false);
    }
  }
  async function deleteClip(clip: Clip) {
    try {
      await remove("clips", clip.id);
      const related = attempts.filter((a) => a.clipId === clip.id);
      for (const a of related) await remove("attempts", a.id);
      setAttempts((v) => v.filter((a) => a.clipId !== clip.id));
      setClips((v) => v.filter((c) => c.id !== clip.id));
      if (selected.id === clip.id)
        setSelected(
          nativeClips.find((c) => c.language === language) ?? nativeClips[0],
        );
    } catch {
      setError("Unable to delete this clip from device storage.");
    }
  }
  async function deleteAttempt(id: string) {
    try {
      await remove("attempts", id);
      setAttempts((v) => v.filter((a) => a.id !== id));
    } catch {
      setError("Unable to delete this attempt.");
    }
  }
  function downloadTake() {
    if (!takeUrl) return;
    const link = document.createElement("a");
    link.href = takeUrl;
    link.download = `hibiki-${selected.id}-${Date.now()}.wav`;
    link.click();
  }
  const navItems = [
    { id: "practice" as const, label: "Practice studio", icon: AudioLines },
    { id: "library" as const, label: "Audio library", icon: Library },
    {
      id: "progress" as const,
      label: "My progress",
      icon: ChartNoAxesCombined,
    },
  ];
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            if (!busy) setView("practice");
          }}
        >
          <span className="brand-icon">
            <AudioLines size={26} />
          </span>
          hibiki<span className="brand-dot">.</span>
        </a>
        <div className="workspace-label">YOUR LISTENING SPACE</div>
        <nav>
          {navItems.map((item) => (
            <button
              key={item.id}
              disabled={busy}
              className={`nav-item ${view === item.id ? "selected" : ""}`}
              onClick={() => setView(item.id)}
            >
              <item.icon size={20} />
              {item.label}
              {view === item.id && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="daily-card">
            <div>
              <span className="daily-icon">
                <Flame size={18} />
              </span>
              <strong>A little, every day.</strong>
            </div>
            <p>
              {Math.min(todayAttempts.length, dailyGoal)} of {dailyGoal} daily
              attempts
            </p>
            <div className="goal-track">
              <i
                style={{
                  width: `${Math.min(100, (todayAttempts.length / dailyGoal) * 100)}%`,
                }}
              />
            </div>
            <small>
              {todayAttempts.length >= dailyGoal
                ? "Daily goal complete. Nice work!"
                : "Small repetitions. Real progress."}
            </small>
          </div>
          <button className="help-button" onClick={() => setModal("help")}>
            <CircleHelp size={18} /> A guide to shadowing{" "}
            <ArrowRight size={16} />
          </button>
          <div className="device-note">
            <span className="avatar">Y</span>
            <div>
              <strong>Your personal studio</strong>
              <span>
                <i /> Saved on this device
              </span>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            Your workspace <span>/</span>{" "}
            <strong>
              {view === "practice"
                ? "Practice studio"
                : view === "library"
                  ? "Audio library"
                  : "My progress"}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="local-badge">
              <ShieldCheck size={14} /> Private by design
            </span>
            <label className="language-picker">
              <span>{language === "ja" ? "🇯🇵" : "🇨🇳"}</span>
              <select
                aria-label="Practice language"
                value={language}
                disabled={busy}
                onChange={(e) => changeLanguage(e.target.value as "ja" | "zh")}
              >
                <option value="ja">Japanese</option>
                <option value="zh">Mandarin</option>
              </select>
              <ChevronDown size={14} />
            </label>
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span /> LISTEN CLOSELY. SPEAK NATURALLY.
              </div>
              <h1>
                {view === "practice" ? (
                  <>
                    Find your voice<span>.</span>
                  </>
                ) : view === "library" ? (
                  <>
                    A world to listen to<span>.</span>
                  </>
                ) : (
                  <>
                    Every repetition counts<span>.</span>
                  </>
                )}
              </h1>
              <p>
                {view === "practice"
                  ? "Let your ears lead. Your voice will follow."
                  : view === "library"
                    ? "Real voices. Small moments. Make them your own."
                    : "Notice the small improvements. Keep showing up."}
              </p>
            </div>
            <button
              className="button secondary upload-top"
              disabled={busy}
              onClick={() => setModal("upload")}
            >
              <Plus size={17} /> Add your audio
            </button>
          </div>
          {error && (
            <div role="alert" className="error-banner">
              <CircleHelp size={18} />
              <span>{error}</span>
              <button aria-label="Dismiss error" onClick={() => setError("")}>
                <X size={16} />
              </button>
            </div>
          )}
          {view === "practice" && (
            <>
              <div className="studio-grid">
                <section className="practice-main">
                  <div className="phrase-card">
                    <div className="phrase-top">
                      <span className="tag">
                        <i /> EVERYDAY ESSENTIALS
                      </span>
                      <span className="clip-number">
                        {selected?.blob
                          ? "YOUR AUDIO"
                          : `${language === "ja" ? "日本語" : "普通话"} · HUMAN RECORDING`}
                      </span>
                    </div>
                    <div className="phrase-content">
                      <div>
                        <h2 lang={language}>{selected?.text}</h2>
                        {selected?.reading && (
                          <p className="romanization">{selected.reading}</p>
                        )}
                        <p className="translation">
                          {selected?.meaning || "Your own listening material"}
                        </p>
                      </div>
                      <div className="phrase-decoration" aria-hidden="true">
                        <span>響</span>
                        <i />
                        <i />
                      </div>
                    </div>
                    <div className="phrase-footer">
                      <span>
                        <Headphones size={15} />
                        {loading
                          ? "Preparing audio…"
                          : reference
                            ? `${fmt(reference.duration)} · ${language === "ja" ? "Pitch & intonation" : "Tone & intonation"}`
                            : "Audio unavailable"}
                      </span>
                      {best > 0 ? (
                        <span className="best">
                          <Sparkles size={14} /> Personal best: {best}%
                        </span>
                      ) : (
                        <span>One phrase. As many tries as you need.</span>
                      )}
                    </div>
                  </div>
                  <div className="audio-card">
                    <div className="section-label">
                      <span className="step-number">01</span>
                      <h3>Listen & absorb</h3>
                      <span className="tiny-label">THE ORIGINAL</span>
                    </div>
                    <div className="audio-player">
                      <button
                        className="round-play"
                        aria-label={
                          playing === "reference"
                            ? "Pause reference"
                            : "Play reference"
                        }
                        disabled={!refUrl || busy || loading}
                        onClick={() => play(refUrl, "reference")}
                      >
                        {loading ? (
                          <LoaderCircle className="spin" size={21} />
                        ) : playing === "reference" ? (
                          <Pause size={20} fill="currentColor" />
                        ) : (
                          <Play size={20} fill="currentColor" />
                        )}
                      </button>
                      <Wave
                        values={reference?.waveform}
                        active={playing === "reference"}
                      />
                      <span className="audio-duration">
                        {reference ? fmt(reference.duration) : "—"}
                      </span>
                    </div>
                    <div className="player-footer">
                      <p>Listen for the melody, not just the words.</p>
                      <div className="player-options">
                        <label>
                          <span className="sr-only">Playback speed</span>
                          <select
                            value={speed}
                            disabled={busy}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              setSpeed(v);
                              if (audioRef.current)
                                audioRef.current.playbackRate = v;
                            }}
                          >
                            <option value="0.6">0.6× speed</option>
                            <option value="0.8">0.8× speed</option>
                            <option value="1">1× speed</option>
                          </select>
                        </label>
                        <button
                          className={loop ? "option active" : "option"}
                          aria-label="Loop reference audio"
                          aria-pressed={loop}
                          onClick={() => setLoop(!loop)}
                        >
                          <Repeat2 size={17} />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="comparison-card">
                    <div className="section-label">
                      <span className="step-number">02</span>
                      <h3>See the melody</h3>
                      <button
                        className="info-button"
                        aria-label="About pitch comparison"
                        onClick={() => setModal("help")}
                      >
                        <CircleHelp size={16} />
                      </button>
                      <label className="chart-mode">
                        <input
                          type="checkbox"
                          checked={absolute}
                          onChange={(e) => setAbsolute(e.target.checked)}
                        />{" "}
                        Absolute Hz
                      </label>
                    </div>
                    <div className="chart-legend">
                      <span>
                        <i className="reference-dot" />
                        Original voice
                      </span>
                      <span>
                        <i className="attempt-dot" />
                        {recorded
                          ? "Your voice"
                          : "Your voice will appear here"}
                      </span>
                      <span className="chart-unit">
                        {absolute
                          ? "FREQUENCY · Hz"
                          : "RELATIVE PITCH · SEMITONES"}
                      </span>
                    </div>
                    <PitchChart
                      reference={reference}
                      attempt={recorded}
                      live={live}
                      absolute={absolute}
                      cursor={cursor}
                    />
                    <div className="chart-caption">
                      <AudioLines size={15} />
                      <span>
                        {recorded
                          ? "Compare the rises, falls, and pauses. Each voice is centered on its own median pitch."
                          : "Follow the green line. Notice where the speaker’s voice rises and falls."}
                      </span>
                    </div>
                  </div>
                  <div
                    className={`record-card ${recordState === "recording" ? "is-recording" : ""}`}
                  >
                    <div className="section-label">
                      <span className="step-number">03</span>
                      <h3>Make it yours</h3>
                      {recordState === "recording" && (
                        <span className="recording-indicator">
                          <i /> RECORDING {elapsed.toFixed(1)}s
                        </span>
                      )}
                    </div>
                    <div className="record-content">
                      <div>
                        <strong>
                          {recordState === "requesting"
                            ? "Connecting your microphone…"
                            : recordState === "countdown"
                              ? `Get ready… ${countdown}`
                              : recordState === "recording"
                                ? "You’re on. Follow the rhythm."
                                : recordState === "analyzing"
                                  ? "Finding the shape of your voice…"
                                  : recorded
                                    ? "Listen back. Notice. Try again."
                                    : "Your turn. Echo what you heard."}
                        </strong>
                        <p>
                          {recordState === "recording" ? (
                            "Tap stop when you finish."
                          ) : (
                            <>
                              Match the pace and pitch movement.{" "}
                              <span>Headphones help.</span>
                            </>
                          )}
                        </p>
                      </div>
                      <button
                        className={`button record-button ${recordState === "recording" ? "stop-button" : ""}`}
                        disabled={
                          loading || !reference || recordState === "analyzing"
                        }
                        onClick={() => void record()}
                      >
                        {recordState === "recording" ? (
                          <Square size={17} fill="currentColor" />
                        ) : busy ? (
                          <LoaderCircle className="spin" size={18} />
                        ) : (
                          <Mic size={18} />
                        )}{" "}
                        {recordState === "recording"
                          ? "Stop recording"
                          : recordState === "requesting"
                            ? "Cancel"
                          : recordState === "countdown"
                            ? `Cancel (${countdown})`
                            : recordState === "analyzing"
                              ? "Analyzing…"
                              : recorded
                                ? "Record again"
                                : "Start recording"}
                      </button>
                    </div>
                    {takeUrl && (
                      <div className="take-actions">
                        <button
                          disabled={busy}
                          onClick={() => play(takeUrl, "your take")}
                        >
                          <Volume2 size={16} />
                          {playing === "your take"
                            ? "Stop playback"
                            : "Hear your voice"}
                        </button>
                        <button disabled={busy} onClick={comparePlayback}>
                          <Repeat2 size={16} />
                          Compare A → B
                        </button>
                        <button
                          disabled={busy}
                          onClick={downloadTake}
                          aria-label="Download your recording"
                        >
                          <ArrowDownToLine size={16} />
                        </button>
                      </div>
                    )}
                    <div className="record-footnote">
                      <ShieldCheck size={13} />
                      <span>Audio stays on your device.</span>
                      <label
                        className={
                          busy ? "text-button disabled" : "text-button"
                        }
                      >
                        Import an attempt
                        <input
                          type="file"
                          accept="audio/*,.m4a,.webm"
                          disabled={busy || !reference}
                          onChange={(e) => {
                            void importTake(e.target.files?.[0]);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  {result && (
                    <div className="result-card" role="status">
                      <div className="result-heading">
                        <span className="score-circle">
                          {result.overall}
                          <small>%</small>
                        </span>
                        <div>
                          <span className="eyebrow">
                            YOUR LATEST COMPARISON
                          </span>
                          <h3>
                            {result.overall >= 85
                              ? "The melody is coming together."
                              : result.overall >= 60
                                ? "You’re finding the shape."
                                : "A little closer with every listen."}
                          </h3>
                          <p>
                            {result.pace > 1.15
                              ? "Try speaking a little faster to match the original."
                              : result.pace < 0.85
                                ? "Give the phrase more room. Try a slightly slower pace."
                                : result.pitch < 75
                                  ? "Listen once more for the biggest rise or fall."
                                  : "Keep listening for the small rises, falls, and pauses."}
                          </p>
                        </div>
                      </div>
                      <div className="score-details">
                        <span>
                          Pitch shape <strong>{result.pitch}%</strong>
                        </span>
                        <span>
                          Speaking pace <strong>{result.timing}%</strong>
                        </span>
                        <span>
                          Your duration{" "}
                          <strong>
                            {recorded ? fmt(recorded.duration) : "—"}
                          </strong>
                        </span>
                      </div>
                      <small>
                        A practice estimate of pitch and timing. It does not
                        assess words, pronunciation, or fluency.
                      </small>
                    </div>
                  )}
                  {status && (
                    <p className="save-status" role="status">
                      <Check size={14} />
                      {status}
                    </p>
                  )}
                </section>
                <aside className="studio-aside">
                  <div className="session-card">
                    <div className="aside-title">
                      <h3>In your rotation</h3>
                      <BookOpen size={17} />
                    </div>
                    <p>A few everyday sounds to start with.</p>
                    <div className="rotation-list">
                      {clips
                        .filter((c) => c.language === language)
                        .slice(0, 4)
                        .map((clip, i) => (
                          <button
                            key={clip.id}
                            disabled={busy}
                            onClick={() => choose(clip)}
                            className={
                              selected?.id === clip.id
                                ? "rotation-item current"
                                : "rotation-item"
                            }
                          >
                            <span className="rotation-index">
                              {selected?.id === clip.id ? (
                                <AudioLines size={17} />
                              ) : (
                                String(i + 1).padStart(2, "0")
                              )}
                            </span>
                            <span>
                              <strong lang={language}>{clip.text}</strong>
                              <small>
                                {clip.meaning || clip.reading || "Your audio"}
                              </small>
                            </span>
                            {selected?.id === clip.id ? (
                              <span className="now-dot" />
                            ) : (
                              <Play size={13} />
                            )}
                          </button>
                        ))}
                    </div>
                    <button
                      className="browse-link"
                      disabled={busy}
                      onClick={() => setView("library")}
                    >
                      Explore audio library <ArrowRight size={16} />
                    </button>
                  </div>
                  <div className="tip-card">
                    <span className="tip-icon">
                      <Ear size={24} />
                    </span>
                    <span className="eyebrow">A NOTE FOR YOUR PRACTICE</span>
                    <h3>Borrow the melody.</h3>
                    <p>
                      Before you say the words, try humming the phrase. Feel its
                      rhythm. Then let the words follow.
                    </p>
                    <div className="tip-lines" aria-hidden="true">
                      <svg viewBox="0 0 220 40">
                        <path
                          d="M0 29 Q25 30 43 16 T80 21 T120 12 T160 24 T220 8"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        />
                        <path
                          d="M0 34 Q25 35 43 21 T80 26 T120 17 T160 29 T220 13"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1"
                          opacity=".25"
                        />
                      </svg>
                    </div>
                  </div>
                  <div className="session-mini">
                    <span>
                      <Clock3 size={16} /> THIS PHRASE
                    </span>
                    <div>
                      <strong>{clipAttempts.length}</strong>
                      <p>
                        practice{" "}
                        {clipAttempts.length === 1 ? "attempt" : "attempts"}
                      </p>
                    </div>
                    <small>
                      {clipAttempts.length
                        ? "You’re building familiarity, one listen at a time."
                        : "Your first attempt is a fresh beginning."}
                    </small>
                  </div>
                </aside>
              </div>
              <div className="studio-footer">
                <span className="mini-brand">
                  <AudioLines size={16} /> A listening practice, not a
                  perfection test.
                </span>
                <button onClick={() => setModal("help")}>
                  How it works <ArrowRight size={14} />
                </button>
              </div>
            </>
          )}
          {view === "library" && (
            <>
              <div className="library-toolbar">
                <div className="filter-tabs">
                  {(["all", "native", "mine"] as const).map((f) => (
                    <button
                      key={f}
                      className={filter === f ? "active" : ""}
                      onClick={() => setFilter(f)}
                    >
                      {f === "all"
                        ? "All audio"
                        : f === "native"
                          ? "Native recordings"
                          : "My uploads"}
                    </button>
                  ))}
                </div>
                <label className="search-box">
                  <Search size={17} />
                  <input
                    aria-label="Search audio"
                    placeholder="Find a word or phrase…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
              </div>
              <div className="library-grid">
                {visibleClips.map((clip, i) => (
                  <article className="library-card" key={clip.id}>
                    <div className="library-card-top">
                      <span className="tag">
                        {clip.blob ? "YOUR COLLECTION" : "NATIVE RECORDING"}
                      </span>
                      {clip.blob ? (
                        <button
                          aria-label={`Delete ${clip.text} and its attempts`}
                          className="delete-button"
                          onClick={() => void deleteClip(clip)}
                        >
                          <Trash2 size={16} />
                        </button>
                      ) : (
                        <span className="library-index">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                      )}
                    </div>
                    <h2 lang={language}>{clip.text}</h2>
                    <p className="romanization">{clip.reading}</p>
                    <p>{clip.meaning || "Your imported audio"}</p>
                    <div className="library-card-bottom">
                      <span>
                        <Headphones size={14} />
                        {clip.blob ? "On your device" : "Human voice"}
                      </span>
                      <button
                        className="button secondary"
                        onClick={() => choose(clip)}
                      >
                        Practice <ArrowRight size={15} />
                      </button>
                    </div>
                  </article>
                ))}
                <button className="add-card" onClick={() => setModal("upload")}>
                  <span>
                    <Plus size={24} />
                  </span>
                  <strong>Your world. Your material.</strong>
                  <p>
                    Bring a clip from a conversation,
                    <br />
                    podcast, or favorite scene.
                  </p>
                  <span className="text-button">
                    Import audio <ArrowRight size={14} />
                  </span>
                </button>
              </div>
              {!visibleClips.length && (
                <div className="empty-inline">
                  No clips match this search. Try another phrase or add your own
                  audio.
                </div>
              )}
              <div className="source-note">
                <ShieldCheck size={17} />
                <p>
                  Built-in recordings are from Wikimedia Commons. Source and
                  license details are in{" "}
                  <button onClick={() => setModal("help")}>
                    the app guide
                  </button>
                  . Your uploads stay on this device.
                </p>
              </div>
            </>
          )}
          {view === "progress" && (
            <>
              <div className="progress-stats">
                <div>
                  <span>
                    <Mic size={18} /> TOTAL ATTEMPTS
                  </span>
                  <strong>{attempts.length}</strong>
                  <p>Every try is time well spent.</p>
                </div>
                <div>
                  <span>
                    <Sparkles size={18} /> BEST COMPARISON
                  </span>
                  <strong>
                    {attempts.length
                      ? Math.max(
                          ...attempts.map((a) => a.result?.overall ?? 0),
                        ) + "%"
                      : "—"}
                  </strong>
                  <p>Your closest pitch and pace match.</p>
                </div>
                <div>
                  <span>
                    <Flame size={18} /> TODAY’S PRACTICE
                  </span>
                  <strong>
                    {todayAttempts.length}
                    <small> / 5</small>
                  </strong>
                  <p>A small daily goal. A lasting habit.</p>
                </div>
              </div>
              <div className="history-panel">
                <div className="aside-title">
                  <h3>Your practice journal</h3>
                  <span>{attempts.length} saved recordings</span>
                </div>
                {!attempts.length ? (
                  <div className="empty-state">
                    <span>
                      <AudioLines size={35} />
                    </span>
                    <h3>Your voice belongs here.</h3>
                    <p>
                      Record your first phrase and start a little collection of
                      progress.
                    </p>
                    <button
                      className="button primary"
                      onClick={() => setView("practice")}
                    >
                      Start practicing <ArrowRight size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="history-list">
                    {attempts.map((a) => (
                      <div className="history-row" key={a.id}>
                        <span className="history-lang">
                          {a.language === "ja" ? "日" : "中"}
                        </span>
                        <div>
                          <strong>{a.clipText}</strong>
                          <small>
                            {shortDate(a.date)} · {fmt(a.analysis.duration)} ·{" "}
                            {new Date(a.date).toLocaleTimeString(undefined, {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </small>
                        </div>
                        <span className="history-score">
                          {a.result?.overall ?? "—"}
                          <small>% match</small>
                        </span>
                        <button
                          className="icon-button"
                          aria-label={`Play attempt for ${a.clipText}`}
                          onClick={() => {
                            const url = URL.createObjectURL(a.blob);
                            play(url, a.id);
                            const current = audioRef.current;
                            if (current)
                              current.addEventListener(
                                "ended",
                                () => URL.revokeObjectURL(url),
                                { once: true },
                              );
                          }}
                        >
                          <Play size={17} />
                        </button>
                        <button
                          className="icon-button delete-button"
                          aria-label={`Delete attempt for ${a.clipText}`}
                          onClick={() => void deleteAttempt(a.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="source-note">
                <ShieldCheck size={17} />
                <p>
                  Your journal is stored in this browser on this device.
                  Download recordings you want to keep before clearing browser
                  data.
                </p>
              </div>
            </>
          )}
        </main>
      </div>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navItems.map((item) => (
          <button
            disabled={busy}
            key={item.id}
            className={view === item.id ? "active" : ""}
            onClick={() => setView(item.id)}
          >
            <item.icon size={21} />
            <span>
              {item.id === "practice"
                ? "Practice"
                : item.id === "library"
                  ? "Library"
                  : "Progress"}
            </span>
          </button>
        ))}
      </nav>
      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !uploadBusy) setModal(null);
          }}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            tabIndex={-1}
          >
            <button
              className="modal-close icon-button"
              disabled={uploadBusy}
              aria-label="Close dialog"
              onClick={() => setModal(null)}
            >
              <X size={21} />
            </button>
            {modal === "upload" ? (
              <>
                <span className="modal-illustration">
                  <Upload size={27} />
                </span>
                <div className="eyebrow">BUILD YOUR LISTENING COLLECTION</div>
                <h2 id="modal-title">Bring your own sounds.</h2>
                <p>
                  Choose a clear voice recording, then take a small piece to
                  practice. No upload to a server is needed.
                </p>
                <label className="file-drop">
                  <Upload size={24} />
                  <strong>{file?.name || "Choose an audio file"}</strong>
                  <span>MP3, M4A, WAV, OGG, WebM · up to 40 MB</span>
                  <input
                    type="file"
                    disabled={uploadBusy}
                    accept="audio/*,.m4a,.webm"
                    onChange={(e) => void openFile(e.target.files?.[0])}
                  />
                </label>
                {uploadBusy && !uploadBuffer && (
                  <p className="processing">
                    <LoaderCircle size={16} className="spin" /> Opening your
                    audio…
                  </p>
                )}
                {uploadBuffer && (
                  <>
                    <div className="trim-fields">
                      <label>
                        Start (seconds)
                        <input
                          type="number"
                          min="0"
                          max={uploadBuffer.duration}
                          step="0.1"
                          value={trimStart}
                          onChange={(e) => setTrimStart(Number(e.target.value))}
                        />
                      </label>
                      <label>
                        End (seconds)
                        <input
                          type="number"
                          min="0.3"
                          max={uploadBuffer.duration}
                          step="0.1"
                          value={trimEnd}
                          onChange={(e) => setTrimEnd(Number(e.target.value))}
                        />
                      </label>
                    </div>
                    <div className="trim-preview">
                      <span>
                        Source: {fmt(uploadBuffer.duration)} · selection:{" "}
                        {fmt(trimEnd - trimStart)}
                      </span>
                      <button
                        disabled={
                          uploadBusy ||
                          trimEnd - trimStart < 0.3 ||
                          trimStart < 0 ||
                          trimEnd > uploadBuffer.duration ||
                          trimEnd - trimStart > 30
                        }
                        onClick={() => {
                          const url = URL.createObjectURL(
                            encodeWav(
                              uploadBuffer,
                              Math.max(0, trimStart),
                              Math.min(uploadBuffer.duration, trimEnd),
                            ),
                          );
                          play(url, "trim preview");
                          audioRef.current?.addEventListener(
                            "ended",
                            () => URL.revokeObjectURL(url),
                            { once: true },
                          );
                        }}
                      >
                        <Play size={14} /> Preview selection
                      </button>
                    </div>
                  </>
                )}
                <label className="form-field">
                  Language
                  <select
                    value={language}
                    disabled={uploadBusy}
                    onChange={(e) =>
                      changeLanguage(e.target.value as "ja" | "zh")
                    }
                  >
                    <option value="ja">Japanese</option>
                    <option value="zh">Mandarin Chinese</option>
                  </select>
                </label>
                <label className="form-field">
                  Phrase or title <span>optional</span>
                  <input
                    placeholder={
                      language === "ja"
                        ? "e.g. おはようございます"
                        : "e.g. 早上好"
                    }
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                  />
                </label>
                <div className="trim-fields">
                  <label>
                    Reading <span>optional</span>
                    <input
                      placeholder="Romanization or pinyin"
                      value={uploadReading}
                      onChange={(e) => setUploadReading(e.target.value)}
                    />
                  </label>
                  <label>
                    Translation <span>optional</span>
                    <input
                      placeholder="What does it mean?"
                      value={uploadMeaning}
                      onChange={(e) => setUploadMeaning(e.target.value)}
                    />
                  </label>
                </div>
                {uploadError && (
                  <div className="error-banner" role="alert">
                    {uploadError}
                  </div>
                )}
                <button
                  className="button primary full-width"
                  disabled={!uploadBuffer || uploadBusy}
                  onClick={() => void saveUpload()}
                >
                  {uploadBusy ? (
                    <LoaderCircle className="spin" size={17} />
                  ) : (
                    <Plus size={17} />
                  )}{" "}
                  Add to my library
                </button>
                <small className="modal-footnote">
                  Pick a 0.3–30 second passage. Use audio you have permission to
                  use.
                </small>
              </>
            ) : (
              <>
                <span className="modal-illustration">
                  <Ear size={28} />
                </span>
                <div className="eyebrow">A SMALL GUIDE</div>
                <h2 id="modal-title">Listen. Echo. Notice.</h2>
                <p>
                  Shadowing is a listening practice. Start with one short phrase
                  and make its rhythm familiar.
                </p>
                <ol className="guide-steps">
                  <li>
                    <strong>Listen a few times.</strong>
                    <p>
                      Use slow playback to notice the melody, then return to 1×
                      before matching the pace.
                    </p>
                  </li>
                  <li>
                    <strong>Record the same phrase.</strong>
                    <p>
                      Use headphones and a quiet room. Follow the speaker’s pace
                      and pitch movement.
                    </p>
                  </li>
                  <li>
                    <strong>Compare, then repeat.</strong>
                    <p>
                      Green is the original; orange is your voice. Gaps
                      represent unvoiced speech or uncertain pitch. Relative
                      pitch centers each voice on its median; Absolute Hz shows
                      the actual frequency.
                    </p>
                  </li>
                </ol>
                <div className="guide-note">
                  <strong>A useful mirror, not an exam.</strong>
                  <p>
                    The estimate compares pitch shape and duration using local
                    signal processing. It cannot tell whether you said the
                    correct words or assess pronunciation. Short, clean speech
                    works best; music and overlapping voices can distort the
                    graph.
                  </p>
                  <p>
                    Japanese practice focuses on pitch accent and intonation.
                    Mandarin practice focuses on lexical tones and intonation.
                    Listen to the actual speaker: accents and context vary.
                  </p>
                </div>
                <h3 className="credits-heading">Make room for a daily practice</h3>
                <p>On iPhone, open this app in Safari and choose Share → Add to Home Screen. On Android or desktop, choose Install app from your browser’s menu.</p>
                <h3 className="credits-heading">Audio credits</h3>
                {nativeClips.map((c) => (
                  <div className="credit" key={c.id}>
                    <strong>{c.text}</strong>
                    <p>
                      {c.author} ·{" "}
                      <a href={c.source} target="_blank" rel="noreferrer">
                        Original recording
                      </a>{" "}
                      ·{" "}
                      <a href={c.licenseUrl} target="_blank" rel="noreferrer">
                        {c.license}
                      </a>
                    </p>
                    <small>
                      Original audio bundled without content edits. Playback is
                      decoded locally; graphs are computed from the recording.
                    </small>
                  </div>
                ))}
                <p className="privacy-note">
                  <ShieldCheck size={16} /> Your recordings, uploads, and
                  progress stay in this browser. They do not sync across
                  devices.
                </p>
                <button
                  className="button primary full-width"
                  onClick={() => setModal(null)}
                >
                  Let’s practice <ArrowRight size={16} />
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
