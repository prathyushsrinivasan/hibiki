import {
  activatePack,
  deactivatePack,
  optionalPacks,
  installedPackIds,
} from "./optionalContent.ts";
import type { OptionalPack } from "./optionalContent.ts";
import { unpack } from "./packArchive.ts";

type StoredPack = { id: string; pack: OptionalPack; bytes: ArrayBuffer };
let database: Promise<IDBDatabase> | undefined;
function open() {
  if (!database) {
    database = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("hibiki-packs", 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore("packs", { keyPath: "id" });
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close();
          database = undefined;
        };
        request.result.onclose = () => {
          database = undefined;
        };
        resolve(request.result);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () =>
        reject(new Error("Close other Hibiki tabs and retry pack storage."));
    });
    database.catch(() => {
      database = undefined;
    });
  }
  return database;
}
const versions = new Map<string, string>();
const formats = new Map<string, string>();
export const installedPackVersion = (id: string) => versions.get(id);
export const installedPackFormat = (id: string) => formats.get(id);
export const packChangeEvent = "hibiki-packs-changed";
export const packNotificationSource = crypto.randomUUID();
let generation = 0;
const notify = () => {
  generation++;
  window.dispatchEvent(new Event(packChangeEvent));
};
function announce() {
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel("hibiki-packs");
    channel.postMessage({ type: "changed", source: packNotificationSource });
    channel.close();
  }
  notify();
}
export async function loadPacks(): Promise<string[]> {
  const token = ++generation;
  const db = await open();
  const records = await new Promise<StoredPack[]>((resolve, reject) => {
    const tx = db.transaction("packs"),
      request = tx.objectStore("packs").getAll();
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
  const valid = new Set<string>();
  const errors: string[] = [];
  for (const row of records) {
    const current = optionalPacks.find((pack) => pack.id === row.id);
    if (!current) continue;
    try {
      // The previous verified version remains playable until an explicit update
      // commits successfully. Never replace it with a partially downloaded pack.
      const audio = await unpack(row.bytes, row.pack);
      if (token !== generation) return [];
      activatePack(row.pack, audio);
      versions.set(row.id, row.pack.version);
      formats.set(row.id, row.pack.files[0].type);
      valid.add(row.id);
    } catch {
      errors.push(
        `${current.title} could not be verified. Reinstall it to restore offline audio.`,
      );
    }
  }
  if (token !== generation) return [];
  for (const pack of optionalPacks)
    if (!valid.has(pack.id) && installedPackIds.has(pack.id)) {
      deactivatePack(pack);
      versions.delete(pack.id);
      formats.delete(pack.id);
    }
  return errors;
}
async function write(id: string, row?: StoredPack) {
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction("packs", "readwrite"),
      store = tx.objectStore("packs");
    if (row) store.put(row);
    else store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Pack storage failed."));
    tx.onabort = () =>
      reject(tx.error ?? new Error("Pack installation was cancelled."));
  });
}
export async function installPack(
  pack: OptionalPack,
  bytes: ArrayBuffer,
  signal?: AbortSignal,
) {
  const audio = await unpack(bytes, pack);
  signal?.throwIfAborted();
  await write(pack.id, { id: pack.id, pack, bytes });
  // Cancellation is disabled during the short atomic commit.
  activatePack(pack, audio);
  versions.set(pack.id, pack.version);
  formats.set(pack.id, pack.files[0].type);
  announce();
  void navigator.storage?.persist?.().catch(() => {});
}
export async function removePack(pack: OptionalPack) {
  await write(pack.id);
  deactivatePack(pack);
  versions.delete(pack.id);
  formats.delete(pack.id);
  announce();
}
