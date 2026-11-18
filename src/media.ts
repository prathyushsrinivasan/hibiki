// Metadata is checked before decode so long compressed files cannot bypass duration limits.
export function probeDuration(
  file: Blob,
  signal?: AbortSignal,
): Promise<number | null> {
  return new Promise((resolve, reject) => {
    const audio = new Audio(),
      url = URL.createObjectURL(file);
    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
      const duration = Number.isFinite(audio.duration) ? audio.duration : null;
      audio.removeAttribute("src");
      audio.load();
      URL.revokeObjectURL(url);
      error ? reject(error) : resolve(duration);
    };
    const abort = () => finish(new DOMException("Cancelled", "AbortError"));
    const timeout = setTimeout(() => finish(), 10000);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => finish();
    audio.onerror = () => finish(); // Some decoders support files whose container metadata is unavailable.
    if (signal?.aborted) {
      abort();
      return;
    }
    signal?.addEventListener("abort", abort, { once: true });
    audio.src = url;
  });
}
