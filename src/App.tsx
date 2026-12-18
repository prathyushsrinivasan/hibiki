import {
  isLanguage,
  languageName,
  languages,
  legacyLanguages,
  type LearningLanguage,
} from "./languages.ts";
import {
  ArrowRight,
  ChartNoAxesColumnIncreasing,
  ChevronDown,
  CircleHelp,
  Flag,
  BookCopy,
  Sprout,
  Mic,
  Pause,
  Play,
  Plus,
  Settings2,
  Square,
  X,
} from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { Analysis, Comparison } from "./audio";
import { compare, decodeAudio, encodeWav } from "./audio";
import { recordingQuality } from "./recordingQuality";
import { bundledClips, audioManifest } from "./bundledAudio";
import {
  installedClips,
  isWordAvailable,
  optionalPacks,
} from "./optionalContent";
import { wordById } from "./curriculum";
import { wordExampleById } from "./wordExamples";
import { wordAudioFor } from "./wordAudio";
import { issueContext } from "./feedback";
import type { IssueContext } from "./feedback";
import {
  loadPacks,
  packChangeEvent,
  packNotificationSource,
} from "./packStore";
import Dialog from "./components/Dialog";
import { dailyCatPose } from "./components/catPoses";
import OfflineStatus from "./components/OfflineStatus";
import { usePreference } from "./preferences";
import type { Attempt, Clip } from "./storage";
import { all, put, remove } from "./storage";

import type { VoiceRange } from "./analysisClient";
import { ANALYSIS_VERSION, analyzeInWorker } from "./analysisClient";
import { downloadBlob } from "./backup";
import { probeDuration } from "./media";
import { isNative, useNativeApp } from "./native";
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
import type { PlaybackOptions } from "./usePlayback";
import { sentencePlaybackBlob } from "./sentencePlayback";
import { useRecorder } from "./useRecorder";
import { useLearning } from "./useLearning";
import {
  activateSession,
  activeSession,
  advanceLesson,
  endLesson,
  hasPausedStarter,
  dailyLearning,
  dueWords,
  startDailyLesson,
  startLesson,
} from "./learning";
import type { LearningEvent } from "./learning";

import type { Setup } from "./components/Onboarding";
import LearningHub, {
  LearningEvidence,
  RecentSessions,
  LessonSummary,
} from "./components/LearningHub";

const Lesson = lazy(() => import("./components/Lesson"));

const LibraryView = lazy(() => import("./components/LibraryView"));
const ProgressView = lazy(() => import("./components/ProgressView"));
const Settings = lazy(() => import("./components/Settings"));
const PracticeStudio = lazy(() => import("./components/PracticeStudio"));
const UploadDialog = lazy(() => import("./components/UploadDialog"));
const Guide = lazy(() => import("./components/Guide"));
const Onboarding = lazy(() => import("./components/Onboarding"));
const ReportIssue = lazy(() => import("./components/ReportIssue"));
const FestivalPreview = lazy(() => import("./components/FestivalPreview"));

const bundledAssets: Record<string, { hash: string; duration: number }> =
  audioManifest;
const nativeClips: Clip[] = (bundledClips as Clip[]).map((clip) => ({
  ...clip,
  revision: bundledAssets[clip.id]?.hash,
  duration: bundledAssets[clip.id]?.duration,
}));
export default function App() {
  const [view, setView] = useState<
    "learn" | "words" | "practice" | "library" | "progress"
  >(() =>
    location.hash === "#words"
      ? "words"
      : location.hash === "#library"
        ? "library"
        : location.hash === "#progress"
          ? "progress"
          : location.hash === "#practice"
            ? "practice"
            : "learn",
  );
  const learning = useLearning();
  const [packsReady, setPacksReady] = useState(false);
  const [openOverride, setLessonOpen] = useState<boolean>();
  const [cardTour, setCardTour] = useState(false);
  const [summaryId, setSummaryId] = useState("");
  const [setupOpen, setSetupOpen] = useState(false);
  const [learningNow, setLearningNow] = useState(Date.now);
  const [lessonAudioBusy, setLessonAudioBusy] = useState(false);
  const [language, setLanguage] = useState<LearningLanguage>(() => {
    try {
      const saved = localStorage.getItem("hibiki-language");
      return isLanguage(saved) ? saved : "ja";
    } catch {
      return "ja";
    }
  });
  useEffect(() => {
    const languages = learning.state.onboarding?.languages;
    if (view === "learn" && languages && !languages.includes(language))
      setLanguage(languages[0]);
  }, [learning.state.onboarding?.languages, language, view]);
  const [clips, setClips] = useState<Clip[]>(nativeClips),
    [attempts, setAttempts] = useState<Attempt[]>([]);
  const enabledLanguages: readonly LearningLanguage[] =
    learning.state.onboarding?.languages ?? legacyLanguages;
  const languageSession = activeSession(learning.state, language);
  // A starter saved before a level change or upgrade needs an explicit resume.
  const lessonOpen =
    openOverride ?? !hasPausedStarter(learning.state, language);
  const sessionAvailable =
    !languageSession ||
    languageSession.steps.slice(languageSession.index).every((step) => {
      const word = wordById.get(step.targetId);
      return !word || isWordAvailable(word);
    });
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
  const [baseline, setBaseline] = useState<Analysis | null>(null);
  const [reload, setReload] = useState(0);
  const [referenceClip, setReferenceClip] = useState("");
  const [pendingAttempt, setPendingAttempt] = useState<Attempt | null>(null);
  const [editing, setEditing] = useState<Clip | null>(null);
  const [uploadTags, setUploadTags] = useState("");
  const [uploadDifficulty, setUploadDifficulty] =
    useState<NonNullable<Clip["difficulty"]>>("Beginner");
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
  const [issueBusy, setIssueBusy] = useState(false);
  const [reportContext, setReportContext] = useState<IssueContext | null>(null);
  const [modal, setModal] = useState<
    "upload" | "help" | "settings" | "issue" | "festival" | "french-cat" | null
  >(() => {
    if (location.hash === "#french-cat") return "french-cat";
    return ["#suzu", "#festival"].includes(location.hash) ? "festival" : null;
  });
  const previewingCat = modal === "festival" || modal === "french-cat";
  const catLanguage = modal === "french-cat" ? "fr" : "ja";
  const route = previewingCat ? modal : view;
  useEffect(() => {
    history.replaceState(null, "", `#${route}`);
  }, [route]);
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
  useEffect(() => {
    const timer = setInterval(() => setLearningNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const clipAttempts = useMemo(
    () => attempts.filter((a) => a.clipId === selected?.id),
    [attempts, selected],
  );
  useEffect(() => {
    void refreshStorage();
  }, []);
  useEffect(() => {
    const changed = () => {
      stopAudio();
      setClips((current) => [
        ...nativeClips,
        ...installedClips,
        ...current.filter((clip) => clip.local),
      ]);
      setSelected((current) =>
        current.id.includes("-lex-")
          ? (nativeClips.find((clip) => clip.language === language) ??
            nativeClips[0])
          : current,
      );
    };
    window.addEventListener(packChangeEvent, changed);
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("hibiki-packs")
        : null;
    let disposed = false;
    if (channel)
      channel.onmessage = (event) => {
        if (event.data?.source === packNotificationSource) return;
        // Stop users of old object URLs before refreshing another tab's changes.
        stopAudio();
        setPacksReady(false);
        void loadPacks()
          .then((errors) => {
            if (!disposed) {
              changed();
              if (errors.length) setError(errors.join(" "));
            }
          })
          .catch((error) => {
            if (!disposed) setError(storageMessage(error));
          })
          .finally(() => {
            if (!disposed) setPacksReady(true);
          });
      };
    return () => {
      disposed = true;
      window.removeEventListener(packChangeEvent, changed);
      channel?.close();
    };
  }, [stopAudio, language]);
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
      const [saved, history, packErrors] = await Promise.all([
        all<Clip>("clips"),
        all<Attempt>("attempts"),
        loadPacks().catch(() => [
          "Optional pack storage could not be opened. Bundled lessons remain available; retry pack installation when storage is available.",
        ]),
      ]);
      setClips([...nativeClips, ...installedClips, ...saved]);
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
      setError(packErrors.join(" "));
    } catch (error) {
      setStorageReady(false);
      setError(storageMessage(error));
    } finally {
      setPacksReady(true);
    }
  }
  function openAttempt(attempt: Attempt) {
    const clip = clips.find((c) => c.id === attempt.clipId);
    if (!clip) {
      setError(
        optionalPacks.some((pack) =>
          pack.entries.some((entry) => entry.clip.id === attempt.clipId),
        )
          ? "Reinstall this vocabulary pack in Words to open its past comparisons. Your recordings are still saved."
          : "This clip is no longer in your library. Restore the clip from a backup.",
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
  function choose(clip: Clip) {
    if (busy) return;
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
  function changeLanguage(lang: LearningLanguage) {
    if (busy) return;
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
  async function completeSetup(setup: Setup) {
    const firstSetup = !learning.state.onboarding;
    const saved = await learning.commit((state) => {
      const languages = state.onboarding
        ? (state.onboarding.languages ?? legacyLanguages)
        : [];
      let next = {
        ...state,
        onboarding: {
          level: setup.path.readingSupport
            ? ("starting" as const)
            : ("some" as const),
          dailyWords: setup.dailyWords,
          languages: [...new Set([...languages, setup.language])],
          paths: { ...state.onboarding?.paths, [setup.language]: setup.path },
        },
      };
      // Changing a route preserves any lesson already in progress.
      next = activateSession(next, setup.language) as typeof next;
      if (
        !next.active &&
        (!dailyLearning(next, setup.language).complete ||
          dueWords(next, setup.language).length)
      )
        next = startDailyLesson(next, setup.language) as typeof next;
      return next;
    });
    if (saved) {
      try {
        localStorage.setItem(
          "hibiki-session-speaking",
          JSON.stringify(setup.speaking),
        );
        localStorage.setItem(
          "hibiki-session-prosody",
          JSON.stringify(setup.prosody),
        );
      } catch {
        /* Learning state is already saved; optional display preferences may be unavailable. */
      }
      // The saved profile marks first use, even across reloads and languages.
      if (firstSetup) setCardTour(true);
      changeLanguage(setup.language);
      setSetupOpen(false);
      setLessonOpen(undefined);
      setView("learn");
    }
    return saved;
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
      const quality = recordingQuality(buffer, analysis);
      const trimmedBlob = encodeWav(
        buffer,
        analysis.offset ?? 0,
        Math.min(buffer.duration, (analysis.offset ?? 0) + analysis.duration),
      );
      setRecorded(analysis);
      setTakeUrl(URL.createObjectURL(trimmedBlob));
      const score = reference ? compare(reference, analysis) : null;
      setResult(score);
      if (
        !score ||
        quality.kind === "quiet" ||
        quality.kind === "insufficient"
      ) {
        setResult(null);
        setStatus(
          !score && quality.kind !== "quiet" && quality.kind !== "insufficient"
            ? "Not enough shared pitch to compare reliably. Listen back, then repeat the full sentence in a quieter place."
            : quality.message,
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
        setStatus(`Attempt saved on this device. ${quality.message}`);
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
  function listenInLesson(
    clipId: string,
    done?: () => void,
    options: PlaybackOptions = {},
  ) {
    const clip = clips.find((c) => c.id === clipId);
    if (clip?.url && !busy)
      void playBlob(sentencePlaybackBlob(clip.url), `lesson:${clipId}`, {
        ...options,
        then: done,
        fallbackUrl: clip.url,
      });
  }
  async function changeLevel(packId: string) {
    const saved = await learning.commit((state) => {
      const profile = state.onboarding!;
      return {
        ...endLesson(state, language),
        onboarding: {
          ...profile,
          paths: {
            ...profile.paths,
            [language]: {
              packId,
              placement: "self",
              readingSupport:
                profile.paths?.[language]?.readingSupport ??
                profile.level === "starting",
            },
          },
        },
      };
    });
    if (saved) {
      stopAudio();
      setSummaryId("");
      setLessonOpen(false);
      setView("learn");
    }
  }
  async function beginLesson(setId?: string, replace = false) {
    if (!learning.state.onboarding) {
      setView("learn");
      setSetupOpen(true);
      return;
    }
    const saved = await learning.commit((state) => {
      const current = {
        ...state,
        onboarding: state.onboarding ?? {
          level: "starting" as const,
          dailyWords: 3 as const,
        },
      };
      return setId
        ? startLesson(replace ? endLesson(current, language) : current, setId)
        : startDailyLesson(current, language);
    });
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
    { id: "words" as const, label: "Words", icon: BookCopy },
    {
      id: "progress" as const,
      label: "Progress",
      icon: ChartNoAxesColumnIncreasing,
    },
  ];
  const activeView =
    view === "library" ? "words" : view === "practice" ? "learn" : view;
  const onboardingActive =
    view === "learn" && (!learning.state.onboarding || setupOpen);
  const studying =
    view === "learn" &&
    !onboardingActive &&
    !summaryId &&
    !!languageSession &&
    lessonOpen &&
    sessionAvailable;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view, studying, onboardingActive, summaryId, language]);
  function manageLanguages() {
    setView("learn");
    setSetupOpen(true);
  }
  function openIssue(
    options: { wordId?: string; page?: string; clip?: Clip } = {},
  ) {
    const cardVisible =
      !options.page &&
      view === "learn" &&
      !onboardingActive &&
      !summaryId &&
      lessonOpen &&
      sessionAvailable;
    const wordId =
      options.wordId ??
      (cardVisible
        ? languageSession?.steps[languageSession.index]?.targetId
        : undefined);
    const word = wordId ? wordById.get(wordId) : undefined;
    const clip =
      options.clip ??
      (word
        ? clips.find((c) => c.id === wordExampleById.get(word.id))
        : !options.page && view === "practice"
          ? selected
          : undefined);
    setReportContext(
      issueContext(
        {
          page:
            options.page ??
            (onboardingActive
              ? "Learning setup"
              : word && view === "learn"
                ? "Word card"
                : {
                    learn: "Learn",
                    words: "Words",
                    practice: "Speaking practice",
                    library: "Audio library",
                    progress: "Progress",
                  }[view]),
          language: word?.language ?? clip?.language ?? language,
          appVersion: __APP_VERSION__,
          build: __BUILD_COMMIT__,
          platform: isNative ? "android" : "web",
          setId: cardVisible ? languageSession?.setId : undefined,
          wordAudio: word ? wordAudioFor(word.id)?.url : undefined,
        },
        word,
        clip,
      ),
    );
    stopAudio();
    setModal("issue");
  }
  return (
    <Suspense
      fallback={
        <div className="app-loading" role="status">
          Opening Hibiki...
        </div>
      }
    >
      <div
        className={`app-shell${onboardingActive ? " onboarding-shell" : ""}`}
        data-language={language}
        data-view={studying ? "lesson" : view}
        onClickCapture={(event) => {
          if (!modal) {
            const node = (event.target as Element).closest<HTMLElement>(
              "button,a,input",
            );
            if (node) modalOpener.current = node;
          }
        }}
      >
        <div className="main-shell">
          {onboardingActive && (
            <button
              className="icon-button onboarding-report"
              aria-label="Report an issue"
              title="Report an issue"
              disabled={busy || learning.saving}
              onClick={() => openIssue()}
            >
              <Flag size={20} />
            </button>
          )}
          {!onboardingActive && (
            <header className="topbar">
              <a
                className="brand"
                href="#learn"
                onClick={(event) => {
                  event.preventDefault();
                  if (!busy) {
                    setView("learn");
                    setLessonOpen(false);
                  }
                }}
              >
                hibiki.
              </a>
              {(view === "progress" || view === "words") && (
                <h1>{view === "progress" ? "Progress" : "Words"}</h1>
              )}
              <nav className="desktop-nav" aria-label="Main navigation">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    disabled={busy || learning.saving}
                    aria-current={activeView === item.id ? "page" : undefined}
                    onClick={() => setView(item.id)}
                  >
                    <item.icon size={24} />
                    {item.label}
                  </button>
                ))}
              </nav>
              <div className="app-tools">
                <div className="topbar-support">
                  <button
                    className="icon-button"
                    aria-label="Report an issue"
                    title="Report an issue"
                    disabled={busy || learning.saving}
                    onClick={() => openIssue()}
                  >
                    <Flag size={20} />
                  </button>
                  <button
                    className="help-button topbar-help"
                    aria-label="Help and sources"
                    disabled={busy || learning.saving}
                    onClick={() => setModal("help")}
                  >
                    <CircleHelp size={18} />
                    <span>Help and sources</span>
                  </button>
                </div>
                <button
                  className="icon-button"
                  aria-label="Practice settings"
                  disabled={busy || learning.saving}
                  onClick={() => setModal("settings")}
                >
                  <Settings2 size={20} />
                </button>
                {learning.state.onboarding &&
                  enabledLanguages.length === 2 &&
                  !studying && (
                    <button
                      className="icon-button"
                      title="Add language"
                      aria-label="Manage learning languages"
                      disabled={busy || learning.saving}
                      onClick={manageLanguages}
                    >
                      <Plus size={20} />
                    </button>
                  )}
              </div>
              {enabledLanguages.length > 1 ? (
                <div className="language-control">
                  <select
                    aria-label="Practice language"
                    value={language}
                    disabled={busy || learning.saving}
                    onChange={(event) => {
                      const id = event.target.value;
                      if (isLanguage(id)) changeLanguage(id);
                    }}
                  >
                    {languages
                      .filter((id) => enabledLanguages.includes(id))
                      .map((id) => (
                        <option key={id} value={id}>
                          {languageName(id)}
                        </option>
                      ))}
                  </select>
                  <ChevronDown aria-hidden="true" size={21} />
                </div>
              ) : (
                !studying && (
                  <button
                    className="language-control"
                    title="Add language"
                    aria-label="Manage learning languages"
                    disabled={busy || learning.saving}
                    onClick={manageLanguages}
                  >
                    {languageName(language)}
                    <ChevronDown size={21} />
                  </button>
                )
              )}
            </header>
          )}
          <OfflineStatus busy={busy} />
          <main
            className={
              onboardingActive
                ? "learn-page onboarding-page"
                : view === "learn"
                  ? "learn-page"
                  : undefined
            }
          >
            {view === "learn" && !onboardingActive && (
              <h1 className="sr-only">{studying ? "Word card" : "Learn"}</h1>
            )}
            {(view === "practice" || view === "library") && (
              <div className="page-heading">
                <h1>
                  {view === "practice" ? "Speaking practice" : "Audio library"}
                </h1>
                {view === "practice" && (
                  <button
                    className="button secondary"
                    disabled={busy}
                    onClick={() => setView("learn")}
                  >
                    Back to learning
                  </button>
                )}
                {view === "library" && (
                  <button
                    className="button secondary upload-top"
                    disabled={busy}
                    onClick={newImport}
                  >
                    <Plus size={17} /> Add your audio
                  </button>
                )}
              </div>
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
            {learning.error &&
              (view === "learn" || view === "words" || view === "progress") && (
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
            {(view === "learn" || view === "words") &&
              (!learning.ready || !packsReady ? (
                <div className="learning-empty" role="status">
                  {learning.error
                    ? "Learning progress could not be opened. Use Reload progress to retry."
                    : "Opening your learning path…"}
                </div>
              ) : view === "learn" &&
                (!learning.state.onboarding || setupOpen) ? (
                <Onboarding
                  state={learning.state}
                  initialLanguage={language}
                  saving={learning.saving}
                  onComplete={completeSetup}
                  onCancel={
                    learning.state.onboarding
                      ? () => setSetupOpen(false)
                      : undefined
                  }
                />
              ) : view === "learn" && summaryId ? (
                <LessonSummary
                  state={learning.state}
                  sessionId={summaryId}
                  onDone={() => {
                    setSummaryId("");
                    setLessonOpen(false);
                  }}
                />
              ) : view === "learn" &&
                languageSession &&
                lessonOpen &&
                sessionAvailable ? (
                <Lesson
                  tour={cardTour}
                  onCloseTour={() => setCardTour(false)}
                  state={visibleLearning}
                  clips={clips}
                  saving={learning.saving}
                  busy={busy}
                  playing={playing}
                  cursor={cursor}
                  range={voiceRange}
                  deviceId={deviceId}
                  speed={speed}
                  onSpeed={setSpeed}
                  onSeek={seek}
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
                  onMorePractice={choose}
                  onExit={() => {
                    stopAudio();
                    setLessonOpen(false);
                  }}
                />
              ) : (
                <>
                  {!sessionAvailable && (
                    <p role="status" className="resume-notice">
                      Install or update the vocabulary pack in Words to continue
                      this paused session.
                    </p>
                  )}
                  <LearningHub
                    key={language}
                    playing={playing}
                    cursor={cursor}
                    range={voiceRange}
                    speed={speed}
                    onSpeed={setSpeed}
                    onStop={stopAudio}
                    browse={view === "words"}
                    onMeetCat={() =>
                      setModal(language === "fr" ? "french-cat" : "festival")
                    }
                    onBrowse={() => setView("words")}
                    onAudio={() => setView("library")}
                    state={visibleLearning}
                    language={language}
                    saving={busy || learning.saving}
                    clips={clips}
                    onReportWord={(wordId) => openIssue({ wordId })}
                    now={learningNow}
                    onStart={(id, replace) => void beginLesson(id, replace)}
                    onChangeLevel={(id) => void changeLevel(id)}
                    onStartToday={() => void beginLesson()}
                    onResume={() => {
                      void learning
                        .commit((state) => activateSession(state, language))
                        .then((saved) => {
                          if (saved) {
                            setView("learn");
                            setLessonOpen(true);
                            setSummaryId("");
                          }
                        });
                    }}
                    onEnd={() => {
                      void learning.commit((state) =>
                        endLesson(state, language),
                      );
                    }}
                    onSetup={(level, dailyWords) => {
                      void learning.commit((state) => ({
                        ...state,
                        onboarding: {
                          ...state.onboarding,
                          level,
                          dailyWords,
                          paths: state.onboarding?.paths?.[language]
                            ? {
                                ...state.onboarding.paths,
                                [language]: {
                                  ...state.onboarding.paths[language]!,
                                  readingSupport: level === "starting",
                                },
                              }
                            : state.onboarding?.paths,
                        },
                      }));
                    }}
                    onConfigure={() => {
                      setView("learn");
                      setSetupOpen(true);
                    }}
                    onSeek={seek}
                    onListen={listenInLesson}
                    onWordListen={(url, id) => {
                      if (!busy) startPlayback(url, `word:${id}`);
                    }}
                  />
                </>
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
                  busy,
                  selected,
                  language,
                  loading,
                  reference,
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
                  stopAudio,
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
                }}
              />
            )}
            {view === "library" && (
              <LibraryView
                clips={clips}
                language={language}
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
                onReport={(clip) => openIssue({ clip })}
              />
            )}
            {view === "progress" && (
              <>
                <ProgressView
                  playing={playing}
                  attempts={attempts}
                  onPlay={(a) => void playBlob(getAttemptBlob(a), a.id)}
                  onOpen={openAttempt}
                  onDownload={(a) => {
                    void getAttemptBlob(a)
                      .then((blob) => downloadBlob(blob, `hibiki-${a.id}.wav`))
                      .catch((e) => setError(e.message));
                  }}
                  onDelete={(id) => void deleteAttempt(id)}
                  onRetrySave={(a) => void retrySave(a)}
                  onStart={() => setView("learn")}
                  onSettings={() => setModal("settings")}
                >
                  {learning.ready && (
                    <LearningEvidence
                      now={learningNow}
                      state={learning.state}
                      language={language}
                    />
                  )}
                </ProgressView>
                {learning.ready && (
                  <RecentSessions state={learning.state} language={language} />
                )}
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
              aria-current={activeView === item.id ? "page" : undefined}
              className={activeView === item.id ? "active" : ""}
              onClick={() => setView(item.id)}
            >
              <item.icon size={29} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        {modal && (
          <Dialog
            className={previewingCat ? "festival-dialog" : undefined}
            returnFocus={modalOpener.current}
            busy={uploadBusy || issueBusy}
            onReport={
              modal === "issue" || previewingCat
                ? undefined
                : () =>
                    openIssue({
                      page:
                        modal === "help"
                          ? "Help and sources"
                          : modal === "settings"
                            ? "Practice settings"
                            : "Audio import",
                    })
            }
            onClose={() => {
              stopAudio();
              setModal(null);
            }}
          >
            {previewingCat ? (
              <Suspense
                fallback={
                  <h2 id="modal-title">
                    {modal === "french-cat" ? "French cat" : "Festival cat"}
                  </h2>
                }
              >
                <FestivalPreview
                  dailyPose={dailyCatPose(
                    catLanguage,
                    dailyLearning(learning.state, catLanguage, learningNow),
                  )}
                />
              </Suspense>
            ) : modal === "issue" && reportContext ? (
              <ReportIssue
                context={reportContext}
                onBusyChange={setIssueBusy}
              />
            ) : modal === "settings" ? (
              <Settings
                attempts={attempts}
                builtInIds={[
                  ...nativeClips.map((c) => c.id),
                  ...optionalPacks.flatMap((pack) =>
                    pack.entries.map((entry) => entry.clip.id),
                  ),
                ]}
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
                onTour={() => {
                  stopAudio();
                  setModal(null);
                  setCardTour(true);
                  if (languageSession && sessionAvailable) {
                    setSummaryId("");
                    setView("learn");
                    setLessonOpen(true);
                  }
                }}
                hasCard={!!languageSession && sessionAvailable}
                nativeClips={[...nativeClips, ...installedClips]}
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
