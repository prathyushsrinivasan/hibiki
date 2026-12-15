import type { OptionalPack, PackFile } from "./optionalContent.ts";

export async function sha256(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
export async function unpack(
  bytes: ArrayBuffer,
  pack: OptionalPack,
): Promise<Map<string, Blob>> {
  if (
    bytes.byteLength !== pack.bytes ||
    bytes.byteLength > 16 * 1024 * 1024 ||
    (await sha256(bytes)) !== pack.sha256
  )
    throw new Error("Pack verification failed. Download the pack again.");
  if (new TextDecoder().decode(bytes.slice(0, 8)) !== "HBPK0001")
    throw new Error("Unsupported pack format.");
  const length = new DataView(bytes).getUint32(8, true);
  if (length < 1 || length > 65536 || length + 12 > bytes.byteLength)
    throw new Error("Invalid pack header.");
  const header = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(
      bytes.slice(12, 12 + length),
    ),
  ) as {
    schemaVersion: number;
    id: string;
    version: string;
    files: PackFile[];
  };
  if (
    header.schemaVersion !== 1 ||
    header.id !== pack.id ||
    header.version !== pack.version ||
    JSON.stringify(header.files) !== JSON.stringify(pack.files)
  )
    throw new Error("The pack is incompatible with this app version.");
  const audio = new Map<string, Blob>();
  let offset = 0;
  for (const file of header.files) {
    if (
      !Number.isSafeInteger(file.bytes) ||
      file.bytes <= 0 ||
      file.offset !== offset ||
      !["audio/mp4", "audio/wav"].includes(file.type) ||
      audio.has(file.id)
    )
      throw new Error("Invalid pack audio index.");
    const start = 12 + length + file.offset;
    if (start + file.bytes > bytes.byteLength)
      throw new Error("Pack audio is truncated.");
    const content = bytes.slice(start, start + file.bytes);
    if ((await sha256(content)) !== file.sha256)
      throw new Error("Pack audio verification failed.");
    audio.set(file.id, new Blob([content], { type: file.type }));
    offset += file.bytes;
  }
  if (
    12 + length + offset !== bytes.byteLength ||
    audio.size !== pack.wordCount * (pack.level === "theme" ? 1 : 2)
  )
    throw new Error("Pack audio is incomplete.");
  return audio;
}

export async function downloadPack(
  pack: OptionalPack,
  baseUrl: string,
  signal: AbortSignal,
  progress: (received: number) => void,
): Promise<ArrayBuffer> {
  const url = new URL(
    pack.filename,
    baseUrl.endsWith("/") ? baseUrl : baseUrl + "/",
  );
  if (
    url.protocol !== "https:" &&
    !(
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(url.hostname)
    )
  )
    throw new Error("Pack downloads need an HTTPS address.");
  const response = await fetch(url, {
    signal,
    credentials: "omit",
    cache: "no-store",
  });
  if (!response.ok)
    throw new Error(
      `Pack download failed (${response.status}). Retry when connected.`,
    );
  const length = response.headers.get("content-length");
  if (length && Number(length) !== pack.bytes)
    throw new Error("The pack download size does not match its catalogue.");
  const reader = response.body?.getReader();
  if (!reader)
    throw new Error(
      "Streaming downloads are unavailable. Use Install from file instead.",
    );
  const bytes = new Uint8Array(pack.bytes);
  let received = 0;
  try {
    for (;;) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      if (done) break;
      if (received + value.length > pack.bytes)
        throw new Error("The pack download exceeds its expected size.");
      bytes.set(value, received);
      received += value.length;
      progress(received);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  signal.throwIfAborted();
  if (received !== pack.bytes)
    throw new Error("Pack download was interrupted. Please retry.");
  return bytes.buffer;
}
