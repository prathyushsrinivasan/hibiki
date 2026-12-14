import { isLanguage } from "./languages.ts";
import type { Attempt, Clip } from "./storage";
import { isNative } from "./native";
import { validateLearning } from "./learning";
import {
  all,
  getAttemptAnalysis,
  getAttemptBlob,
  getClipBlob,
  loadLearning,
  restoreRecords,
} from "./storage";
function base64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
export async function downloadBlob(blob: Blob, filename: string) {
  if (isNative) {
    const { exportNativeFile } = await import("./nativeExport");
    await exportNativeFile(blob, filename);
    return;
  }
  const url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export async function exportBackup(visibleAttempts: Attempt[]) {
  const learning = await loadLearning();
  const clips = await all<Clip>("clips"),
    attempts = new Map((await all<Attempt>("attempts")).map((a) => [a.id, a]));
  visibleAttempts.forEach((a) => attempts.set(a.id, a));
  const records = [];
  let estimatedBytes = 0;
  function reserve(blob: Blob) {
    estimatedBytes += Math.ceil((blob.size * 4) / 3) + 20000;
    if (estimatedBytes > 125 * 1024 * 1024)
      throw new Error(
        "This collection exceeds the 128 MB backup limit. Download individual recordings from Progress to archive them separately.",
      );
  }
  for (const attempt of attempts.values()) {
    const { blob: _blob, ...metadata } = attempt,
      blob = await getAttemptBlob(attempt);
    reserve(blob);
    records.push({
      ...metadata,
      analysis: await getAttemptAnalysis(attempt),
      audio: await base64(blob),
    });
  }
  const material = [];
  for (const clip of clips) {
    const { blob: _blob, ...metadata } = clip;
    const blob = await getClipBlob(clip);
    reserve(blob);
    material.push({ ...metadata, audio: await base64(blob) });
  }
  const preferences: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)!;
      if (key.startsWith("hibiki-"))
        preferences[key] = localStorage.getItem(key)!;
    }
  } catch {
    /* Backups remain available when preferences are blocked. */
  }
  const backup = new Blob(
    [
      JSON.stringify({
        app: "hibiki",
        format: 1,
        exported: new Date().toISOString(),
        clips: material,
        attempts: records,
        preferences,
        learning,
      }),
    ],
    { type: "application/json" },
  );
  if (backup.size > 128 * 1024 * 1024)
    throw new Error(
      "This collection exceeds the 128 MB backup limit. Download individual recordings from Progress.",
    );
  return backup;
}
const finite = (n: unknown, min: number, max: number): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
function decode(value: unknown): Blob {
  if (
    typeof value !== "string" ||
    value.length > 25 * 1024 * 1024 ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(value)
  )
    throw new Error("Backup contains invalid audio.");
  const text = atob(value),
    bytes = Uint8Array.from(text, (c) => c.charCodeAt(0));
  if (
    bytes.length < 44 ||
    String.fromCharCode(...bytes.slice(0, 4)) !== "RIFF" ||
    String.fromCharCode(...bytes.slice(8, 12)) !== "WAVE"
  )
    throw new Error("Backup audio must be WAV.");
  return new Blob([bytes], { type: "audio/wav" });
}
function text(value: unknown, max = 10000) {
  if (typeof value !== "string" || value.length > max)
    throw new Error("Backup contains invalid text.");
  return value;
}
function id(value: unknown) {
  const result = text(value, 100);
  if (!/^[a-zA-Z0-9-]+$/.test(result))
    throw new Error("Backup contains an invalid identifier.");
  return result;
}
export async function importBackup(
  file: File,
  builtInIds: string[],
): Promise<{ clips: number; attempts: number }> {
  if (file.size > 128 * 1024 * 1024)
    throw new Error(
      "Choose a backup under 128 MB. Keep larger collections in separate backups.",
    );
  const data = JSON.parse(await file.text());
  if (
    data?.app !== "hibiki" ||
    data.format !== 1 ||
    !Array.isArray(data.clips) ||
    !Array.isArray(data.attempts) ||
    data.clips.length > 2000 ||
    data.attempts.length > 10000
  )
    throw new Error("This is not a supported Hibiki backup.");
  const clips: Clip[] = data.clips.map((c: Record<string, unknown>) => {
    const clipId = id(c.id);
    if (builtInIds.includes(clipId))
      throw new Error("Backup cannot replace a built-in clip.");
    if (!isLanguage(c.language)) throw new Error("Invalid clip language.");
    return {
      id: clipId,
      language: c.language,
      text: text(c.text),
      reading: text(c.reading),
      meaning: text(c.meaning),
      category: text(c.category),
      blob: decode(c.audio),
      revision: crypto.randomUUID(),
      ...(Array.isArray(c.tags) &&
      c.tags.every((t) => typeof t === "string" && t.length < 100)
        ? { tags: c.tags.slice(0, 30) }
        : {}),
      ...(["Beginner", "Intermediate", "Advanced"].includes(
        c.difficulty as string,
      )
        ? { difficulty: c.difficulty as Clip["difficulty"] }
        : {}),
      ...(finite(c.duration, 0.3, 30) ? { duration: c.duration } : {}),
    };
  });
  const known = new Set([
    ...builtInIds,
    ...clips.map((c) => c.id),
    ...(await all<Clip>("clips")).map((c) => c.id),
  ]);
  const attempts: Attempt[] = data.attempts.map((a: Record<string, any>) => {
    if (
      !known.has(id(a.clipId)) ||
      !finite(a.date, 0, Date.now() + 86400000) ||
      !isLanguage(a.language)
    )
      throw new Error("Backup contains an invalid attempt.");
    const analysis = a.analysis;
    if (
      !analysis ||
      !finite(analysis.duration, 0.05, 60) ||
      !finite(analysis.median, 0, 2000) ||
      !Array.isArray(analysis.points) ||
      analysis.points.length > 4000 ||
      !Array.isArray(analysis.waveform) ||
      analysis.waveform.length > 1000
    )
      throw new Error("Backup contains invalid pitch analysis.");
    let previous = -1;
    for (const p of analysis.points) {
      if (
        !finite(p.t, 0, 60) ||
        p.t < previous ||
        !(p.hz === null || finite(p.hz, 20, 2000)) ||
        !finite(p.rms, 0, 2)
      )
        throw new Error("Backup contains invalid pitch points.");
      previous = p.t;
    }
    if (!analysis.waveform.every((v: unknown) => finite(v, 0, 2)))
      throw new Error("Invalid waveform.");
    const result = a.result;
    if (
      result &&
      (![result.pitch, result.timing, result.overall].every((v) =>
        finite(v, 0, 100),
      ) ||
        !finite(result.error, 0, 100) ||
        !finite(result.pace, 0.001, 1000))
    )
      throw new Error("Invalid comparison.");
    return {
      id: id(a.id),
      clipId: a.clipId,
      clipText: text(a.clipText),
      language: a.language,
      date: a.date,
      blob: decode(a.audio),
      analysis: {
        points: analysis.points.map((p: any) => ({
          t: p.t,
          hz: p.hz,
          rms: p.rms,
        })),
        duration: analysis.duration,
        median: analysis.median,
        voiced: analysis.points.filter((p: any) => p.hz !== null).length,
        waveform: analysis.waveform,
      },
      result: result
        ? {
            pitch: result.pitch,
            timing: result.timing,
            overall: result.overall,
            error: result.error,
            pace: result.pace,
          }
        : null,
      saved: true,
      version: typeof a.version === "number" ? a.version : 1,
    };
  });
  if (
    new Set(clips.map((c) => c.id)).size !== clips.length ||
    new Set(attempts.map((a) => a.id)).size !== attempts.length
  )
    throw new Error("Backup contains duplicate identifiers.");
  const learning =
    data.learning === undefined ? undefined : validateLearning(data.learning);
  await restoreRecords(clips, attempts, learning);
  // Restore only known preference keys. Every preference is independently validated on load.
  for (const key of [
    "speed",
    "loop",
    "absolute",
    "normalized",
    "voice-range",
    "goal",
    "goal-mode",
    "favorites",
    "welcome-dismissed",
    "session-speaking",
    "session-prosody",
  ]) {
    const value = data.preferences?.[`hibiki-${key}`];
    if (typeof value === "string" && value.length < 100000)
      try {
        localStorage.setItem(`hibiki-${key}`, value);
      } catch {
        /* Recordings have already been restored; preferences are optional. */
      }
  }
  return { clips: clips.length, attempts: attempts.length };
}
