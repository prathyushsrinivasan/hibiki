import {
  ArrowRight,
  AudioLines,
  ChartNoAxesCombined,
  ChevronDown,
  CircleHelp,
  Flame,
  Library,
  Sprout,
  Mic,
  Pause,
  Play,
  Plus,
  Settings2,
  ShieldCheck,
  Square,
  X,
} from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { Analysis, Comparison } from "./audio";
import { compare, decodeAudio, encodeWav } from "./audio";
import audioManifest from "./audio-manifest.json";
import Dialog from "./components/Dialog";
import OfflineStatus from "./components/OfflineStatus";
import { stringArray, usePreference } from "./preferences";
import samples from "./samples.json";
import type { Attempt, Clip } from "./storage";
import { all, put, remove } from "./storage";

import type { VoiceRange } from "./analysisClient";
import { ANALYSIS_VERSION, analyzeInWorker } from "./analysisClient";
import { downloadBlob } from "./backup";
import { probeDuration } from "./media";
import { reviewQueue } from "./practice";
import { useNativeApp } from "./native";
import {
  attemptSummary,
  cacheAnalysis,
  cachedAnalysis,
  deleteClipAndAttempts,
  getAttemptAnalysis,
  getAttemptBlob,
  getClipBlob,
  storageMessage,
} from "./storage";
import { usePlayback } from "./usePlayback";
import { useRecorder } from "./useRecorder";
import { useLearning } from "./useLearning";
import {
  activateSession,
  activeSession,
  advanceLesson,
  endLesson,
  startLesson,
} from "./learning";
import type { LearningEvent } from "./learning";
import LearningHub, {
  LearningEvidence,
  LessonSummary,
} from "./components/LearningHub";

const Lesson = lazy(() => import("./components/Lesson"));

const LibraryView = lazy(() => import("./components/LibraryView"));
const ProgressView = lazy(() => import("./components/ProgressView"));
const Settings = lazy(() => import("./components/Settings"));
const PracticeStudio = lazy(() => import("./components/PracticeStudio"));
const UploadDialog = lazy(() => import("./components/UploadDialog"));
const Guide = lazy(() => import("./components/Guide"));

const bundledAssets: Record<string, { hash: string; duration: number }> =
  audioManifest;
const nativeClips: Clip[] = (samples as Clip[]).map((clip) => ({
  ...clip,
  revision: bundledAssets[clip.id]?.hash,
  duration: bundledAssets[clip.id]?.duration,
}));
export default function App() {
  const [view, setView] = useState<
    "learn" | "practice" | "library" | "progress"
  >(() =>
    location.hash === "#library"
      ? "library"
      : location.hash === "#progress"
        ? "progress"
        : location.hash === "#practice"
          ? "practice"
          : "learn",
  );
  const learning = useLearning();
  const [lessonOpen, setLessonOpen] = useState(true);
  const [summaryId, setSummaryId] = useState("");
  const [learningNow, setLearningNow] = useState(Date.now);
  const [lessonAudioBusy, setLessonAudioBusy] = useState(false);
  useEffect(() => {
    history.replaceState(null, "", `#${view}`);
  }, [view]);
  const [language, setLanguage] = useState<"ja" | "zh">(() => {
    try {
      return localStorage.getItem("hibiki-language") === "zh" ? "zh" : "ja";
    } catch {
      return "ja";
    }
  });
  const [clips, setClips] = useState<Clip[]>(nativeClips),
    [attempts, setAttempts] = useState<Attempt[]>([]);
  const languageSession = activeSession(learning.state, language);
  const visibleLearning = { ...learning.state, active: languageSession };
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
    [importing, setImporting] = useState(false);
  const [speed, setSpeed] = usePreference(
    "speed",
    1,
    (v): v is number => typeof v === "number" && [0.6, 0.8, 1].includes(v),
  );
  const [loop, setLoop] = usePreference(
    "loop",
    false,
    (v): v is boolean => typeof v === "boolean",
  );
  const [absolute, setAbsolute] = usePreference(
    "absolute",
    false,
    (v): v is boolean => typeof v === "boolean",
  );
  const [normalized, setNormalized] = usePreference(
    "normalized",
    true,
    (v): v is boolean => typeof v === "boolean",
  );
  const [voiceRange, setVoiceRange] = usePreference<VoiceRange>(
    "voice-range",
    "wide",
    (v): v is VoiceRange => ["wide", "low", "high"].includes(v as string),
  );
  const [deviceId, setDeviceId] = usePreference(
    "microphone",
    "",
    (v): v is string => typeof v === "string",
  );
  const [goal, setGoal] = usePreference(
    "goal",
    5,
    (v): v is number => typeof v === "number" && v >= 1 && v <= 120,
  );
  const [goalMode, setGoalMode] = usePreference<"attempts" | "minutes">(
    "goal-mode",
    "attempts",
    (v): v is "attempts" | "minutes" => v === "attempts" || v === "minutes",
  );
  const [favorites, setFavorites] = usePreference<string[]>(
    "favorites",
    [],
    stringArray,
  );
  const [baseline, setBaseline] = useState<Analysis | null>(null);
  const [reload, setReload] = useState(0);
  const [referenceClip, setReferenceClip] = useState("");
  const [pendingAttempt, setPendingAttempt] = useState<Attempt | null>(null);
  const [editing, setEditing] = useState<Clip | null>(null);
  const [uploadTags, setUploadTags] = useState("");
  const [uploadDifficulty, setUploadDifficulty] =
    useState<NonNullable<Clip["difficulty"]>>("Beginner");
  const [welcomeDismissed, setWelcomeDismissed] = usePreference(
    "welcome-dismissed",
    false,
    (v): v is boolean => typeof v === "boolean",
  );
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [sectionStart, setSectionStart] = useState(0),
    [sectionEnd, setSectionEnd] = useState(0);
  const [storageReady, setStorageReady] = useState(false);
  const {
    audioRef,
    playing,
    cursor,
    play: startPlayback,
    playBlob,
    stopAudio,
    seek,
  } = usePlayback(speed, loop, setError);
  useEffect(() => {
    stopAudio();
  }, [view, stopAudio]);
  const [modal, setModal] = useState<"upload" | "help" | "settings" | null>(
    null,
  );
  const [file, setFile] = useState<File | null>(null),
    [uploadBuffer, setUploadBuffer] = useState<AudioBuffer | null>(null),
    [uploadBusy, setUploadBusy] = useState(false),
    [uploadError, setUploadError] = useState(""),
    [uploadTitle, setUploadTitle] = useState(""),
    [uploadReading, setUploadReading] = useState(""),
    [uploadMeaning, setUploadMeaning] = useState(""),
    [trimStart, setTrimStart] = useState(0),
    [trimEnd, setTrimEnd] = useState(0);
  const session = useRef(0),
    loadId = useRef(0),
    modalOpener = useRef<HTMLElement | null>(null);
  const {
    recordState,
    countdown,
    elapsed,
    live,
    level,
    clipping,
    record: startRecording,
    cancel: cancelRecording,
  } = useRecorder({
    duration: reference?.duration ?? 2,
    deviceId,
    range: voiceRange,
    beforeRecord: () => {
      stopAudio();
      setError("");
      setStatus("");
    },
    onError: setError,
    onTake: processTake,
  });
  const busy = recordState !== "idle" || importing || lessonAudioBusy;
  useNativeApp(() => {
    const dialog = document.querySelector("dialog[open]");
    if (dialog) {
      dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
      return true;
    }
    if (recordState !== "idle") {
      cancelRecording();
      stopAudio();
      return true;
    }
    if (importing) return true;
    if (view !== "learn") {
      setView("learn");
      return true;
    }
    if (languageSession && lessonOpen) {
      setLessonOpen(false);
      stopAudio();
      return true;
    }
    stopAudio();
    return false;
  });
  const queuedClips = useMemo(
    () =>
      reviewQueue(
        clips.filter((c) => c.language === language),
        attempts,
      ),
    [clips, language, attempts],
  );
  const [day, setDay] = useState(() => new Date().toLocaleDateString());
  useEffect(() => {
    const timer = setInterval(() => {
      setDay(new Date().toLocaleDateString());
      setLearningNow(Date.now());
    }, 60000);
    return () => clearInterval(timer);
  }, []);
  const todayAttempts = useMemo(
    () =>
      attempts.filter(
        (a) =>
          a.saved !== false && new Date(a.date).toLocaleDateString() === day,
      ),
    [attempts, day],
  );
  const clipAttempts = useMemo(
    () => attempts.filter((a) => a.clipId === selected?.id),
    [attempts, selected],
  );
  const best = clipAttempts.reduce(
      (v, a) => (a.saved === false ? v : Math.max(v, a.result?.overall ?? 0)),
      0,
    ),
    dailyGoal = goal;
  const todayValue =
    goalMode === "minutes"
      ? todayAttempts.reduce((n, a) => n + a.analysis.duration, 0) / 60
      : todayAttempts.length;
  const todayLearningWords = new Set(
    learning.state.events
      .filter(
        (event) =>
          event.targetType === "word" &&
          event.outcome !== "skipped" &&
          new Date(event.date).toLocaleDateString() === day &&
          event.setId.startsWith(`${language}-`),
      )
      .map((event) => event.targetId),
  ).size;
  const sidebarGoal =
    view === "learn" ? (learning.state.onboarding?.dailyWords ?? 3) : dailyGoal;
  const sidebarValue = view === "learn" ? todayLearningWords : todayValue;
  useEffect(() => {
    void refreshStorage();
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("hibiki-language", language);
    } catch {
      /* Practice remains available without preferences. */
    }
  }, [language]);
  useEffect(() => {
    if (!selected || view !== "practice") return;
    const id = ++loadId.current;
    let objectUrl = "";
    const controller = new AbortController();
    setLoading(true);
    setReference(null);
    setReferenceClip("");
    setRecorded(null);
    setResult(null);
    setTakeUrl("");
    setRefUrl("");
    setError("");
    setStatus("");
    stopAudio();
    setBaseline(null);
    baselineJob.current++;
    (async () => {
      try {
        const revision = `${ANALYSIS_VERSION}:${voiceRange}:${selected.revision ?? selected.url ?? selected.id}`;
        const cached = await cachedAnalysis(selected.id, revision).catch(
          () => null,
        );
        let analysis: Analysis, playbackBlob: Blob;
        if (cached?.blob) {
          analysis = cached.analysis;
          playbackBlob = cached.blob;
        } else {
          const response =
            selected.blob || selected.local
              ? null
              : await fetch(selected.url!, { signal: controller.signal });
          if (response && !response.ok)
            throw Error("Audio file could not be loaded.");
          const blob =
            selected.blob || selected.local
              ? await getClipBlob(selected)
              : await response!.blob();
          const buffer = await decodeAudio(blob);
          analysis = await analyzeInWorker(
            buffer,
            0,
            buffer.duration,
            voiceRange,
            controller.signal,
          );
          if (analysis.voiced < 8)
            throw new Error(
              "This clip has too little clear speech. Try a cleaner recording or another voice range.",
            );
          playbackBlob = encodeWav(
            buffer,
            analysis.offset ?? 0,
            Math.min(
              buffer.duration,
              (analysis.offset ?? 0) + analysis.duration,
            ),
          );
          void cacheAnalysis(
            selected.id,
            revision,
            analysis,
            playbackBlob,
          ).catch(() => {});
        }
        if (id !== loadId.current || controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(playbackBlob);
        setRefUrl(objectUrl);
        setReference(analysis);
        setReferenceClip(selected.id);
        setSectionStart(0);
        setSectionEnd(analysis.duration);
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
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selected, voiceRange, reload, stopAudio, view]);
  useEffect(
    () => () => {
      if (takeUrl) URL.revokeObjectURL(takeUrl);
    },
    [takeUrl],
  );
  useEffect(() => {
    if (
      !pendingAttempt ||
      !reference ||
      referenceClip !== pendingAttempt.clipId
    )
      return;
    const a = pendingAttempt;
    let cancelled = false;
    void Promise.all([getAttemptBlob(a), getAttemptAnalysis(a)])
      .then(([blob, analysis]) => {
        if (cancelled) return;
        stopAudio();
        setRecorded(analysis);
        setTakeUrl(URL.createObjectURL(blob));
        setResult(compare(reference, analysis));
        setStatus(
          "Past attempt opened. Comparison recalculated against this reference.",
        );
        setPendingAttempt(null);
      })
      .catch((error) => {
        if (!cancelled) {
          setError(error.message);
          setPendingAttempt(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pendingAttempt, reference, referenceClip, stopAudio]);
  const baselineJob = useRef(0);
  async function loadBaseline(id: string) {
    const job = ++baselineJob.current,
      attempt = clipAttempts.find((a) => a.id === id);
    if (!attempt) {
      setBaseline(null);
      return;
    }
    try {
      const analysis = await getAttemptAnalysis(attempt);
      if (job === baselineJob.current) setBaseline(analysis);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not load pitch data.",
      );
    }
  }
  async function refreshStorage() {
    try {
      const [saved, history] = await Promise.all([
        all<Clip>("clips"),
        all<Attempt>("attempts"),
      ]);
      setClips([...nativeClips, ...saved]);
      setAttempts((current) => {
        const merged = new Map(history.map((a) => [a.id, a]));
        // Preserve unsaved takes and saves completed while the read was in flight.
        for (const attempt of current)
          if (!merged.has(attempt.id)) merged.set(attempt.id, attempt);
        return [...merged.values()].sort(
          (a, b) => b.date - a.date || b.id.localeCompare(a.id),
        );
      });
      setStorageReady(true);
      setError("");
    } catch (error) {
      setStorageReady(false);
      setError(storageMessage(error));
    }
  }
  function openAttempt(attempt: Attempt) {
    const clip = clips.find((c) => c.id === attempt.clipId);
    if (!clip) {
      setError(
        "This clip is no longer in your library. Restore the clip from a backup.",
      );
      return;
    }
    choose(clip);
    setPendingAttempt(attempt);
  }
  async function retrySave(attempt: Attempt) {
    try {
      await put("attempts", attempt);
      setAttempts((v) =>
        v.map((a) =>
          a.id === attempt.id ? attemptSummary({ ...a, saved: true }) : a,
        ),
      );
      setStatus("Attempt saved on this device.");
      setError("");
    } catch (error) {
      setError(storageMessage(error));
    }
  }
  async function editClip(clip: Clip) {
    if (!clip.blob && !clip.local) return;
    setEditing(clip);
    setUploadBusy(true);
    setUploadError("");
    setModal("upload");
    try {
      const blob = await getClipBlob(clip);
      const buffer = await decodeAudio(blob);
      setFile(new File([blob], `${clip.text}.wav`, { type: "audio/wav" }));
      setUploadBuffer(buffer);
      setTrimStart(0);
      setTrimEnd(buffer.duration);
      setUploadTitle(clip.text);
      setUploadReading(clip.reading);
      setUploadMeaning(clip.meaning);
      setUploadTags((clip.tags ?? []).join(", "));
      setUploadDifficulty(clip.difficulty ?? "Beginner");
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Could not edit this clip.",
      );
    } finally {
      setUploadBusy(false);
    }
  }
  function startQueue() {
    const ids = queuedClips.map((c) => c.id);
    setQueueIds(ids);
    setQueueIndex(0);
    if (ids.length) choose(queuedClips[0], true);
  }
  function nextQueue() {
    const index = queueIndex + 1;
    if (index >= queueIds.length) {
      setQueueIds([]);
      setStatus(
        "Review session complete. Come back tomorrow for another round.",
      );
      return;
    }
    setQueueIndex(index);
    const clip = clips.find((c) => c.id === queueIds[index]);
    if (clip) choose(clip, true);
  }
  useEffect(() => {
    if (modal !== "upload") {
      setUploadBuffer(null);
      setFile(null);
      setEditing(null);
    }
  }, [modal]);
  function newImport() {
    stopAudio();
    setEditing(null);
    setUploadBuffer(null);
    setFile(null);
    setUploadTitle("");
    setUploadReading("");
    setUploadMeaning("");
    setUploadTags("");
    setUploadDifficulty("Beginner");
    setUploadError("");
    setModal("upload");
  }
  function choose(clip: Clip, keepQueue = false) {
    if (busy) return;
    if (!keepQueue) {
      setQueueIds([]);
      setQueueIndex(0);
    }
    session.current++;
    if (clip !== selected) {
      setLoading(true);
      setReference(null);
      setReferenceClip("");
    }
    setSelected(clip);
    setLanguage(clip.language);
    setView("practice");
  }
  function changeLanguage(lang: "ja" | "zh") {
    if (busy) return;
    setQueueIds([]);
    setQueueIndex(0);
    setLanguage(lang);
    setLessonOpen(false);
    setSummaryId("");
    const clip = clips.find((c) => c.language === lang);
    if (clip && clip !== selected) {
      setLoading(true);
      setReference(null);
      setReferenceClip("");
      setSelected(clip);
    }
  }
  function play(url: string, name: string, then?: () => void) {
    if (!busy) startPlayback(url, name, { then });
  }
  function comparePlayback() {
    if (takeUrl && !busy)
      startPlayback(refUrl, "comparison", {
        then: () => startPlayback(takeUrl, "your comparison"),
      });
  }
  function record() {
    if (reference && !importing) void startRecording();
  }
  async function processTake(blob: Blob, signal?: AbortSignal) {
    const token = session.current;
    try {
      if (blob.size < 100)
        throw Error("That recording was empty. Please try again.");
      const duration = await probeDuration(blob, signal);
      if (duration !== null && duration > 60)
        throw new Error("Use an attempt under 60 seconds.");
      if (signal?.aborted) return;
      const buffer = await decodeAudio(blob);
      if (buffer.duration > 60)
        throw Error("Use a recording under 60 seconds for each attempt.");
      const analysis = await analyzeInWorker(
        buffer,
        0,
        buffer.duration,
        voiceRange,
        signal,
      );
      if (token !== session.current || signal?.aborted) return;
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
        saved: false,
        version: ANALYSIS_VERSION,
      };
      try {
        await put("attempts", attempt);
        setAttempts((v) => [attemptSummary({ ...attempt, saved: true }), ...v]);
        setStatus("Attempt saved on this device.");
      } catch (error) {
        setAttempts((v) => [{ ...attempt, saved: false }, ...v]);
        setError(
          `Your comparison is ready. This attempt is unsaved. ${storageMessage(error)}`,
        );
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "This audio format could not be decoded. Try a WAV, MP3, M4A, or WebM file.",
      );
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
    setImporting(true);
    try {
      await processTake(file);
    } finally {
      setImporting(false);
    }
  }
  async function openFile(file: File | undefined) {
    if (!file) return;
    setUploadError("");
    setEditing(null);
    setUploadBuffer(null);
    setFile(file);
    setUploadBusy(true);
    if (file.size > 40 * 1024 * 1024) {
      setUploadError("Choose an audio file smaller than 40 MB.");
      setUploadBusy(false);
      return;
    }
    try {
      const duration = await probeDuration(file);
      if (duration !== null && duration > 600)
        throw new Error(
          "Choose a source under 10 minutes, then trim a short passage.",
        );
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
        id:
          editing &&
          trimStart === 0 &&
          Math.abs(trimEnd - uploadBuffer.duration) < 0.001
            ? editing.id
            : crypto.randomUUID(),
        language,
        text: uploadTitle.trim() || file.name.replace(/\.[^.]+$/, ""),
        reading: uploadReading.trim(),
        meaning: uploadMeaning.trim(),
        category: "Your collection",
        tags: [
          ...new Set(
            uploadTags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean),
          ),
        ],
        difficulty: uploadDifficulty,
        revision: crypto.randomUUID(),
        blob: encodeWav(uploadBuffer, trimStart, trimEnd),
        duration: trimEnd - trimStart,
        note: "Imported by you · saved on this device",
      };
      const analysis = await analyzeInWorker(
        uploadBuffer,
        trimStart,
        trimEnd,
        voiceRange,
      );
      if (analysis.voiced < 8)
        throw Error(
          "No clear speech was detected in this selection. Adjust the trim or choose a cleaner recording.",
        );
      await put("clips", clip);
      const storedClip = { ...clip, blob: undefined, local: true };
      setClips((v) => [...v.filter((c) => c.id !== clip.id), storedClip]);
      setEditing(null);
      setModal(null);
      choose(storedClip);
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
      if (
        !window.confirm(
          `Delete “${clip.text}” and all its attempts? Export a backup first if you want to keep them.`,
        )
      )
        return;
      await deleteClipAndAttempts(clip.id);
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
      if (!window.confirm("Delete this recording? This cannot be undone."))
        return;
      stopAudio();
      await remove("attempts", id);
      setAttempts((v) => v.filter((a) => a.id !== id));
    } catch {
      setError("Unable to delete this attempt.");
    }
  }
  function downloadTake() {
    if (!takeUrl) return;
    void fetch(takeUrl)
      .then((response) => response.blob())
      .then((blob) =>
        downloadBlob(blob, `hibiki-${selected.id}-${Date.now()}.wav`),
      )
      .catch((error) => setError(error.message));
  }
  function listenInLesson(clipId: string, done?: () => void) {
    const clip = clips.find((c) => c.id === clipId);
    if (clip?.url && !busy)
      startPlayback(clip.url, `lesson:${clipId}`, {
        then: done,
        repeat: false,
      });
  }
  async function beginLesson(setId: string, reviewOnly = false) {
    const saved = await learning.commit((state) =>
      startLesson(state, setId, Date.now(), crypto.randomUUID(), reviewOnly),
    );
    if (saved) {
      stopAudio();
      setSummaryId("");
      setLessonOpen(true);
      setView("learn");
    }
  }
  async function finishCard(
    rating: NonNullable<LearningEvent["rating"]>,
    attempt: Attempt | null,
    expressionId: string,
  ) {
    const sessionId = languageSession?.id;
    const last =
      !!languageSession &&
      languageSession.index === languageSession.steps.length - 1;
    const saved = await learning.commit((state) =>
      advanceLesson(
        activateSession(state, language),
        rating === "again" ? "again" : "correct",
        Date.now(),
        !!attempt && attempt.saved !== false,
        rating,
        expressionId,
      ),
    );
    if (saved && last && sessionId) setSummaryId(sessionId);
    setLearningNow(Date.now());
  }
  const navItems = [
    { id: "learn" as const, label: "Learn", icon: Sprout },
    { id: "practice" as const, label: "Practice studio", icon: AudioLines },
    { id: "library" as const, label: "Audio library", icon: Library },
    {
      id: "progress" as const,
      label: "My progress",
      icon: ChartNoAxesCombined,
    },
  ];
  return (
    <Suspense
      fallback={
        <div className="app-loading" role="status">
          Opening Hibiki...
        </div>
      }
    >
      <div
        className="app-shell"
        data-language={language}
        onClickCapture={(event) => {
          if (!modal) {
            const node = (event.target as Element).closest<HTMLElement>(
              "button,a,input",
            );
            if (node) modalOpener.current = node;
          }
        }}
      >
        <aside className="sidebar">
          <a
            className="brand"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              if (!busy) {
                setView("learn");
                setLessonOpen(false);
              }
            }}
          >
            <span className="brand-icon">
              <AudioLines size={26} />
            </span>
            hibiki<span className="brand-dot">.</span>
          </a>
          <div className="workspace-label">WORDS INTO YOUR WORLD</div>
          <nav>
            {navItems.map((item) => (
              <button
                key={item.id}
                disabled={busy || learning.saving}
                aria-current={view === item.id ? "page" : undefined}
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
                {Math.min(Math.floor(sidebarValue), sidebarGoal)} of{" "}
                {sidebarGoal} daily{" "}
                {view === "learn" ? "words revisited or introduced" : goalMode}
              </p>
              <div className="goal-track">
                <i
                  style={{
                    width: `${Math.min(100, (sidebarValue / sidebarGoal) * 100)}%`,
                  }}
                />
              </div>
              <small>
                {sidebarValue >= sidebarGoal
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
                <strong>Your learning space</strong>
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
                {view === "learn"
                  ? "Your learning path"
                  : view === "practice"
                    ? "Practice studio"
                    : view === "library"
                      ? "Audio library"
                      : "My progress"}
              </strong>
            </div>
            <div className="topbar-right">
              <button
                className="icon-button"
                aria-label="Practice settings"
                disabled={busy || learning.saving}
                onClick={() => setModal("settings")}
              >
                <Settings2 size={20} />
              </button>
              <span className="local-badge">
                <ShieldCheck size={14} /> Private by design
              </span>
              <label className="language-picker">
                <span>{language === "ja" ? "🇯🇵" : "🇨🇳"}</span>
                <select
                  aria-label="Practice language"
                  value={language}
                  disabled={busy || learning.saving}
                  onChange={(e) =>
                    changeLanguage(e.target.value as "ja" | "zh")
                  }
                >
                  <option value="ja">Japanese</option>
                  <option value="zh">Mandarin</option>
                </select>
                <ChevronDown size={14} />
              </label>
            </div>
          </header>
          <OfflineStatus busy={busy} />
          <main>
            <div
              className={`page-heading ${view === "learn" && languageSession && lessonOpen ? "lesson-page-heading" : ""}`}
            >
              <div>
                <div className="eyebrow">
                  <span /> LISTEN CLOSELY. SPEAK NATURALLY.
                </div>
                <h1>
                  {view === "learn" ? (
                    <>
                      {languageSession && lessonOpen
                        ? "One useful step at a time"
                        : "Make it familiar"}
                      <span>.</span>
                    </>
                  ) : view === "practice" ? (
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
                  {view === "learn"
                    ? "Common words. Meaningful moments. A little more language, every day."
                    : view === "practice"
                      ? "Let your ears lead. Your voice will follow."
                      : view === "library"
                        ? "Real voices. Small moments. Make them your own."
                        : "See what you recognize, remember, understand, and practice."}
                </p>
              </div>
              {view !== "learn" && (
                <button
                  className="button secondary upload-top"
                  disabled={busy}
                  onClick={newImport}
                >
                  <Plus size={17} /> Add your audio
                </button>
              )}
            </div>
            {!welcomeDismissed && view === "practice" && (
              <section className="welcome-card" aria-label="Getting started">
                <div>
                  <strong>Your first phrase, in three steps</strong>
                  <p>
                    1. Listen to the original. 2. Record your voice. 3. Compare
                    the rises and falls.
                  </p>
                  <p>
                    Scores describe pitch and pace, not word accuracy. Use
                    headphones for the clearest comparison.
                  </p>
                </div>
                <div className="welcome-actions">
                  <button
                    className="button secondary"
                    onClick={() => setModal("settings")}
                  >
                    Check microphone
                  </button>
                  <button
                    className="button primary"
                    onClick={() => setWelcomeDismissed(true)}
                  >
                    Got it
                  </button>
                </div>
              </section>
            )}
            {error && (
              <div role="alert" className="error-banner">
                <CircleHelp size={18} />
                <span>{error}</span>
                <button aria-label="Dismiss error" onClick={() => setError("")}>
                  <X size={16} />
                </button>
                {!storageReady && (
                  <button
                    className="button secondary"
                    onClick={() => void refreshStorage()}
                  >
                    Retry storage
                  </button>
                )}
                {!reference && (
                  <button
                    className="button secondary"
                    onClick={() => setReload((n) => n + 1)}
                  >
                    Retry clip
                  </button>
                )}
              </div>
            )}
            {learning.error && (view === "learn" || view === "progress") && (
              <div role="alert" className="error-banner">
                <CircleHelp size={18} />
                <span>{learning.error}</span>
                <button
                  className="button secondary"
                  disabled={learning.saving}
                  onClick={() => void learning.reload()}
                >
                  Reload progress
                </button>
              </div>
            )}
            {view === "learn" &&
              (!learning.ready ? (
                <div className="learning-empty" role="status">
                  {learning.error
                    ? "Learning progress could not be opened. Use Reload progress to retry."
                    : "Opening your learning path…"}
                </div>
              ) : summaryId ? (
                <LessonSummary
                  state={learning.state}
                  sessionId={summaryId}
                  onDone={() => {
                    setSummaryId("");
                    setLessonOpen(false);
                  }}
                />
              ) : languageSession && lessonOpen ? (
                <Lesson
                  state={visibleLearning}
                  clips={clips}
                  saving={learning.saving}
                  busy={busy}
                  playing={playing}
                  range={voiceRange}
                  deviceId={deviceId}
                  speed={speed}
                  onListen={listenInLesson}
                  onWordListen={(url, id) => {
                    if (!busy) startPlayback(url, `word:${id}`);
                  }}
                  onStop={stopAudio}
                  onRate={(rating, attempt, expressionId) =>
                    void finishCard(rating, attempt, expressionId)
                  }
                  onAttempt={(attempt) =>
                    setAttempts((current) => [
                      attempt,
                      ...current.filter((a) => a.id !== attempt.id),
                    ])
                  }
                  onBusyChange={setLessonAudioBusy}
                  onAttemptListen={(blob, id) => {
                    if (!busy) void playBlob(blob, `card-attempt:${id}`);
                  }}
                  onExit={() => {
                    stopAudio();
                    setLessonOpen(false);
                  }}
                />
              ) : (
                <LearningHub
                  state={visibleLearning}
                  language={language}
                  saving={learning.saving}
                  clips={clips}
                  now={learningNow}
                  onStart={(id, reviewOnly) => void beginLesson(id, reviewOnly)}
                  onResume={() => {
                    void learning
                      .commit((state) => activateSession(state, language))
                      .then((saved) => {
                        if (saved) {
                          setLessonOpen(true);
                          setSummaryId("");
                        }
                      });
                  }}
                  onEnd={() => {
                    void learning.commit((state) => endLesson(state, language));
                  }}
                  onSetup={(level, dailyWords) => {
                    void learning.commit((state) => ({
                      ...state,
                      onboarding: { level, dailyWords },
                    }));
                  }}
                  onListen={listenInLesson}
                  onWordListen={(url, id) => {
                    if (!busy) startPlayback(url, `word:${id}`);
                  }}
                />
              ))}
            {view === "practice" && languageSession && (
              <div className="resume-notice">
                <span>
                  <strong>Practice is part of your learning session.</strong>{" "}
                  Return when you’re ready to try recalling and responding.
                </span>
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={() => {
                    setView("learn");
                    setLessonOpen(true);
                  }}
                >
                  Return to lesson <ArrowRight size={16} />
                </button>
              </div>
            )}
            {view === "practice" && (
              <PracticeStudio
                {...{
                  queueIds,
                  queueIndex,
                  busy,
                  nextQueue,
                  setQueueIds,
                  startQueue,
                  selected,
                  language,
                  loading,
                  reference,
                  best,
                  setModal,
                  playing,
                  refUrl,
                  play,
                  cursor,
                  speed,
                  setSpeed,
                  audioRef,
                  loop,
                  setLoop,
                  sectionStart,
                  setSectionStart,
                  sectionEnd,
                  setSectionEnd,
                  startPlayback,
                  seek,
                  absolute,
                  setAbsolute,
                  normalized,
                  setNormalized,
                  clipAttempts,
                  loadBaseline,
                  baseline,
                  recorded,
                  live,
                  result,
                  recordState,
                  countdown,
                  elapsed,
                  record,
                  importing,
                  level,
                  clipping,
                  takeUrl,
                  comparePlayback,
                  downloadTake,
                  importTake,
                  status,
                  clips,
                  choose,
                  setView,
                }}
              />
            )}
            {view === "library" && (
              <LibraryView
                clips={clips}
                language={language}
                attempts={attempts}
                favorites={favorites}
                onFavorite={(id) =>
                  setFavorites((v) =>
                    v.includes(id) ? v.filter((x) => x !== id) : [...v, id],
                  )
                }
                onChoose={choose}
                onPreview={(clip) => {
                  if (clip.blob || clip.local)
                    void playBlob(getClipBlob(clip), clip.id);
                  else play(clip.url!, clip.id);
                }}
                onEdit={(clip) => void editClip(clip)}
                onDelete={(clip) => void deleteClip(clip)}
                onImport={newImport}
                onGuide={() => setModal("help")}
              />
            )}
            {view === "progress" && (
              <>
                {learning.ready && (
                  <LearningEvidence
                    state={learning.state}
                    language={language}
                  />
                )}
                <ProgressView
                  attempts={attempts}
                  goal={goal}
                  goalMode={goalMode}
                  onPlay={(a) => void playBlob(getAttemptBlob(a), a.id)}
                  onOpen={openAttempt}
                  onDownload={(a) => {
                    void getAttemptBlob(a)
                      .then((blob) => downloadBlob(blob, `hibiki-${a.id}.wav`))
                      .catch((e) => setError(e.message));
                  }}
                  onDelete={(id) => void deleteAttempt(id)}
                  onRetrySave={(a) => void retrySave(a)}
                  onStart={() => setView("practice")}
                  onSettings={() => setModal("settings")}
                />
              </>
            )}
          </main>
        </div>
        {view === "practice" && !modal && (
          <div className="mobile-record-bar">
            <button
              className="button secondary"
              disabled={!refUrl || busy}
              onClick={() => play(refUrl, "reference")}
            >
              {playing === "reference" ? (
                <Pause size={18} />
              ) : (
                <Play size={18} />
              )}
              Listen
            </button>
            <button
              className={`button record-button ${recordState === "recording" ? "stop-button" : ""}`}
              disabled={
                loading ||
                !reference ||
                recordState === "analyzing" ||
                importing
              }
              onClick={record}
            >
              {recordState === "recording" ? (
                <Square size={18} />
              ) : (
                <Mic size={18} />
              )}{" "}
              {recordState === "recording"
                ? `Stop | ${elapsed.toFixed(1)}s`
                : recordState === "countdown"
                  ? `Cancel | ${countdown}`
                  : recordState === "requesting"
                    ? "Cancel"
                    : recordState === "analyzing" || importing
                      ? "Analyzing..."
                      : "Record"}
            </button>
          </div>
        )}
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {navItems.map((item) => (
            <button
              disabled={busy || learning.saving}
              key={item.id}
              aria-current={view === item.id ? "page" : undefined}
              className={view === item.id ? "active" : ""}
              onClick={() => setView(item.id)}
            >
              <item.icon size={21} />
              <span>
                {item.id === "learn"
                  ? "Learn"
                  : item.id === "practice"
                    ? "Practice"
                    : item.id === "library"
                      ? "Library"
                      : "Progress"}
              </span>
            </button>
          ))}
        </nav>
        {modal && (
          <Dialog
            returnFocus={modalOpener.current}
            busy={uploadBusy}
            onClose={() => {
              stopAudio();
              setModal(null);
            }}
          >
            {modal === "settings" ? (
              <Settings
                attempts={attempts}
                builtInIds={nativeClips.map((c) => c.id)}
                goal={goal}
                setGoal={setGoal}
                goalMode={goalMode}
                setGoalMode={setGoalMode}
                range={voiceRange}
                setRange={setVoiceRange}
                deviceId={deviceId}
                setDeviceId={setDeviceId}
                onRestore={async () => {
                  await refreshStorage();
                  await learning.reload();
                  setSummaryId("");
                }}
              />
            ) : modal === "upload" ? (
              <UploadDialog
                {...{
                  editing,
                  file,
                  uploadBusy,
                  uploadBuffer,
                  uploadError,
                  uploadTitle,
                  uploadReading,
                  uploadMeaning,
                  uploadTags,
                  uploadDifficulty,
                  trimStart,
                  trimEnd,
                  language,
                  openFile,
                  saveUpload,
                  changeLanguage,
                  setUploadTitle,
                  setUploadReading,
                  setUploadMeaning,
                  setUploadTags,
                  setUploadDifficulty,
                  setTrimStart,
                  setTrimEnd,
                  playBlob,
                }}
              />
            ) : (
              <Guide
                nativeClips={nativeClips}
                onClose={() => {
                  stopAudio();
                  setModal(null);
                }}
              />
            )}
          </Dialog>
        )}
      </div>
    </Suspense>
  );
}
