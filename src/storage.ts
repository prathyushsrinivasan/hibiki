import { type LearningLanguage } from "./languages.ts";
import type { Analysis, Comparison } from "./audio";
import { emptyLearning, mergeLearning, validateLearning } from "./learning";
import type { LearningState } from "./learning";
export type Clip = {
  packId?: string;
  id: string;
  language: LearningLanguage;
  text: string;
  reading: string;
  meaning: string;
  category: string;
  url?: string;
  blob?: Blob;
  local?: boolean;
  author?: string;
  source?: string;
  sources?: { text: string; url: string; author: string }[];
  license?: string;
  licenseUrl?: string;
  note?: string;
  duration?: number;
  revision?: string;
  tags?: string[];
  difficulty?: "Beginner" | "Intermediate" | "Advanced";
  annotation?: string;
  textAuthor?: string;
  textLicense?: string;
  textLicenseUrl?: string;
  segments?: {
    text: string;
    reading?: string;
    start: number;
    end: number;
    note?: string;
  }[];
};
export type Attempt = {
  id: string;
  clipId: string;
  clipText: string;
  language: string;
  date: number;
  blob?: Blob;
  analysis: Analysis;
  result: Comparison | null;
  saved?: boolean;
  version?: number;
};
export function attemptSummary(attempt: Attempt): Attempt {
  const { blob: _blob, ...value } = attempt;
  const result = value.result;
  return {
    ...value,
    analysis: {
      duration: value.analysis.duration,
      voiced: value.analysis.voiced,
      median: value.analysis.median,
      points: [],
      waveform: [],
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
  };
}
export async function getAttemptAnalysis(attempt: Attempt): Promise<Analysis> {
  if (attempt.analysis.points.length) return attempt.analysis;
  const stored = await get<{ analysis: Analysis }>(
    "analyses",
    "attempt:" + attempt.id,
  );
  if (!stored)
    throw new Error(
      "Pitch data is missing. Restore this attempt from a backup.",
    );
  return stored.analysis;
}
type Store = "clips" | "attempts" | "recordings" | "analyses" | "learning";
let dbPromise: Promise<IDBDatabase> | null = null;
export function storageMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === "QuotaExceededError")
    return "Device storage is full. Export a backup, then remove recordings you no longer need.";
  return error instanceof Error && error.message.includes("other Hibiki")
    ? error.message
    : "Device storage is unavailable. Check browser storage permissions and retry.";
}
function db(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  const opening = new Promise<IDBDatabase>((resolve, reject) => {
    let abandoned = false;
    const req = indexedDB.open("hibiki", 4);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains("learning"))
        d.createObjectStore("learning", { keyPath: "id" });
      if (!d.objectStoreNames.contains("clips"))
        d.createObjectStore("clips", { keyPath: "id" });
      const attempts = d.objectStoreNames.contains("attempts")
        ? req.transaction!.objectStore("attempts")
        : d.createObjectStore("attempts", { keyPath: "id" });
      if (!attempts.indexNames.contains("date"))
        attempts.createIndex("date", "date");
      if (!attempts.indexNames.contains("dateId"))
        attempts.createIndex("dateId", ["date", "id"]);
      if (!attempts.indexNames.contains("clipId"))
        attempts.createIndex("clipId", "clipId");
      const recordings = d.objectStoreNames.contains("recordings")
        ? req.transaction!.objectStore("recordings")
        : d.createObjectStore("recordings", { keyPath: "id" });
      const analyses = d.objectStoreNames.contains("analyses")
        ? req.transaction!.objectStore("analyses")
        : d.createObjectStore("analyses", { keyPath: "id" });
      req.transaction!.objectStore("clips").openCursor().onsuccess = (
        event,
      ) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>)
          .result;
        if (!cursor) return;
        const { blob, ...clip } = cursor.value;
        if (blob) {
          recordings.put({ id: "clip:" + clip.id, blob });
          cursor.update({ ...clip, local: true });
        }
        cursor.continue();
      };
      attempts.openCursor().onsuccess = (e) => {
        const cursor = (e.target as IDBRequest<IDBCursorWithValue | null>)
          .result;
        if (!cursor) return;
        const { blob, ...value } = cursor.value;
        if (blob) recordings.put({ id: value.id, blob });
        if (value.analysis?.points.length)
          analyses.put({ id: "attempt:" + value.id, analysis: value.analysis });
        cursor.update(attemptSummary({ ...value, saved: true }));
        cursor.continue();
      };
    };
    req.onsuccess = () => {
      if (abandoned) {
        req.result.close();
        return;
      }
      req.result.onversionchange = () => {
        req.result.close();
        dbPromise = null;
      };
      req.result.onclose = () => {
        dbPromise = null;
      };
      resolve(req.result);
    };
    req.onerror = () => {
      abandoned = true;
      reject(req.error);
    };
    req.onblocked = () => {
      abandoned = true;
      reject(new Error("Close other Hibiki tabs, then retry storage."));
    };
  });
  dbPromise = opening;
  opening.catch(() => {
    if (dbPromise === opening) dbPromise = null;
  });
  return opening;
}
function complete(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = (event) =>
      reject(
        (event.target as IDBRequest)?.error ??
          tx.error ??
          new Error("Storage write failed."),
      );
    tx.onabort = () =>
      reject(tx.error ?? new Error("Storage transaction was cancelled."));
  });
}
export async function all<T>(store: Store): Promise<T[]> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store),
      req = tx.objectStore(store).getAll();
    tx.oncomplete = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.onabort = () =>
      reject(tx.error ?? new Error("Storage transaction was cancelled."));
  });
}
export async function get<T>(store: Store, id: string): Promise<T | undefined> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store),
      req = tx.objectStore(store).get(id);
    tx.oncomplete = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.onabort = () =>
      reject(tx.error ?? new Error("Storage transaction was cancelled."));
  });
}
type StoredAudio = { blob?: Blob; bytes?: ArrayBuffer; type?: string };
function audioFrom(value: StoredAudio | undefined): Blob | undefined {
  return (
    value?.blob ??
    (value?.bytes
      ? new Blob([value.bytes], { type: value.type ?? "audio/wav" })
      : undefined)
  );
}
export async function getClipBlob(clip: Clip): Promise<Blob> {
  const blob =
    clip.blob ??
    audioFrom(await get<StoredAudio>("recordings", "clip:" + clip.id));
  if (!blob)
    throw new Error("This clip's audio is missing. Restore it from a backup.");
  return blob;
}
export async function getAttemptBlob(attempt: Attempt): Promise<Blob> {
  const blob =
    attempt.blob ?? audioFrom(await get<StoredAudio>("recordings", attempt.id));
  if (!blob)
    throw new Error(
      "This recording is missing. Restore it from a backup if available.",
    );
  return blob;
}
async function write(stores: Store[], action: (tx: IDBTransaction) => void) {
  const d = await db(),
    tx = d.transaction(stores, "readwrite"),
    done = complete(tx);
  try {
    action(tx);
  } catch (error) {
    try {
      tx.abort();
    } catch {
      /* The browser may have aborted already. */
    }
    await done.catch(() => {});
    throw error;
  }
  await done;
}
export async function put(store: "clips" | "attempts", value: Clip | Attempt) {
  const { blob, ...metadata } = value;
  const bytes = blob ? await blob.arrayBuffer() : undefined;
  await write([store, "recordings", "analyses"], (tx) => {
    tx.objectStore(store).put(
      store === "attempts"
        ? attemptSummary({ ...metadata, saved: true } as Attempt)
        : { ...metadata, local: true },
    );
    if (store === "attempts")
      tx.objectStore("analyses").put({
        id: "attempt:" + value.id,
        analysis: (value as Attempt).analysis,
      });
    if (bytes)
      tx.objectStore("recordings").put({
        id: store === "clips" ? "clip:" + value.id : value.id,
        bytes,
        type: blob!.type,
      });
  });
}
export async function remove(store: "clips" | "attempts", id: string) {
  await write(
    store === "attempts" ? ["attempts", "recordings", "analyses"] : [store],
    (tx) => {
      tx.objectStore(store).delete(id);
      if (store === "attempts") {
        tx.objectStore("recordings").delete(id);
        tx.objectStore("analyses").delete("attempt:" + id);
      }
    },
  );
}
export async function deleteClipAndAttempts(id: string): Promise<void> {
  await write(["clips", "attempts", "recordings", "analyses"], (tx) => {
    tx.objectStore("clips").delete(id);
    tx.objectStore("analyses").delete(id);
    tx.objectStore("recordings").delete("clip:" + id);
    tx
      .objectStore("attempts")
      .index("clipId")
      .openCursor(IDBKeyRange.only(id)).onsuccess = (e) => {
      try {
        const cursor = (e.target as IDBRequest<IDBCursorWithValue | null>)
          .result;
        if (!cursor) return;
        tx.objectStore("recordings").delete(cursor.value.id);
        tx.objectStore("analyses").delete("attempt:" + cursor.value.id);
        cursor.delete();
        cursor.continue();
      } catch {
        tx.abort();
      }
    };
  });
}
export async function attemptPage(
  limit = 30,
  before?: [number, string],
  filter?: { language?: string; clipId?: string },
): Promise<Attempt[]> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const values: Attempt[] = [],
      tx = d.transaction("attempts");
    const req = tx
      .objectStore("attempts")
      .index("dateId")
      .openCursor(
        before === undefined ? null : IDBKeyRange.upperBound(before, true),
        "prev",
      );
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor || values.length >= limit) {
        return;
      }
      const value = cursor.value as Attempt;
      if (
        (!filter?.language || value.language === filter.language) &&
        (!filter?.clipId || value.clipId === filter.clipId)
      )
        values.push(value);
      cursor.continue();
    };
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => resolve(values);
    tx.onabort = () =>
      reject(tx.error ?? new Error("Storage transaction was cancelled."));
  });
}
export async function cacheAnalysis(
  id: string,
  revision: string,
  analysis: Analysis,
  blob?: Blob,
) {
  const bytes = blob ? await blob.arrayBuffer() : undefined;
  await write(["analyses"], (tx) => {
    tx.objectStore("analyses").put({
      id,
      revision,
      analysis,
      bytes,
      type: blob?.type,
    });
  });
}
export async function cachedAnalysis(
  id: string,
  revision: string,
): Promise<{ analysis: Analysis; blob?: Blob } | null> {
  const value = await get<
    { revision: string; analysis: Analysis } & StoredAudio
  >("analyses", id);
  return value?.revision === revision
    ? { analysis: value.analysis, blob: audioFrom(value) }
    : null;
}
export async function loadLearning(): Promise<LearningState> {
  const value = await get<LearningState>("learning", "profile");
  return value ? validateLearning(value) : emptyLearning();
}
export async function saveLearning(
  value: LearningState,
  expectedRevision: number,
) {
  validateLearning(value);
  if (value.revision !== expectedRevision + 1)
    throw new Error("Learning progress has an invalid save revision.");
  let conflict: Error | undefined;
  try {
    await write(["learning"], (tx) => {
      const store = tx.objectStore("learning");
      const request = store.get("profile");
      request.onsuccess = () => {
        if ((request.result?.revision ?? 0) !== expectedRevision) {
          conflict = new Error(
            "Learning progress changed in another tab. Reload progress before continuing.",
          );
          tx.abort();
        } else {
          try {
            store.put(value);
          } catch (error) {
            conflict =
              error instanceof Error
                ? error
                : new Error("Learning progress could not be saved.");
            try {
              tx.abort();
            } catch {
              /* The store may already have aborted. */
            }
          }
        }
      };
    });
  } catch (error) {
    throw conflict ?? error;
  }
}
export async function restoreRecords(
  clips: Clip[],
  attempts: Attempt[],
  learning?: LearningState,
) {
  const clipData = await Promise.all(
    clips.map(async ({ blob, ...clip }) => ({
      clip,
      bytes: blob ? await blob.arrayBuffer() : undefined,
      type: blob?.type,
    })),
  );
  const attemptData = await Promise.all(
    attempts.map(async ({ blob, ...attempt }) => ({
      attempt,
      bytes: blob ? await blob.arrayBuffer() : undefined,
      type: blob?.type,
    })),
  );
  await write(
    ["clips", "attempts", "recordings", "analyses", "learning"],
    (tx) => {
      if (learning) {
        const store = tx.objectStore("learning"),
          request = store.get("profile");
        request.onsuccess = () => {
          try {
            store.put(
              mergeLearning(
                request.result
                  ? validateLearning(request.result)
                  : emptyLearning(),
                learning,
              ),
            );
          } catch {
            tx.abort();
          }
        };
      }
      for (const { clip, bytes, type } of clipData) {
        tx.objectStore("clips").put({ ...clip, local: true });
        tx.objectStore("analyses").delete(clip.id);
        if (bytes)
          tx.objectStore("recordings").put({
            id: "clip:" + clip.id,
            bytes,
            type,
          });
      }
      for (const { attempt, bytes, type } of attemptData) {
        tx.objectStore("attempts").put(
          attemptSummary({ ...attempt, saved: true }),
        );
        tx.objectStore("analyses").put({
          id: "attempt:" + attempt.id,
          analysis: attempt.analysis,
        });
        if (bytes)
          tx.objectStore("recordings").put({ id: attempt.id, bytes, type });
      }
    },
  );
}
