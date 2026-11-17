import type { Analysis, Comparison } from "./audio";
export type Clip = {
  id: string;
  language: "ja" | "zh";
  text: string;
  reading: string;
  meaning: string;
  category: string;
  url?: string;
  blob?: Blob;
  author?: string;
  source?: string;
  license?: string;
  licenseUrl?: string;
  note?: string;
  duration?: number;
};
export type Attempt = {
  id: string;
  clipId: string;
  clipText: string;
  language: string;
  date: number;
  blob: Blob;
  analysis: Analysis;
  result: Comparison | null;
};
let dbPromise: Promise<IDBDatabase> | null = null;
function db() {
  return (dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("hibiki", 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("clips", { keyPath: "id" });
      req.result.createObjectStore("attempts", { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}
export async function all<T>(store: "clips" | "attempts"): Promise<T[]> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = d.transaction(store).objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function put(store: "clips" | "attempts", value: Clip | Attempt) {
  const d = await db();
  return new Promise<void>((resolve, reject) => {
    const tx = d.transaction(store, "readwrite");
    tx.objectStore(store).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
export async function remove(store: "clips" | "attempts", id: string) {
  const d = await db();
  return new Promise<void>((resolve, reject) => {
    const tx = d.transaction(store, "readwrite");
    tx.objectStore(store).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
