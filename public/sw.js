const CACHE = "hibiki-dev";
const SHELL = ["/", "/icon.svg", "/manifest.webmanifest"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
});
self.addEventListener("message", event => { if (event.data?.type === "ACTIVATE_UPDATE") self.skipWaiting(); });
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = (await caches.keys()).filter(key => key.startsWith("hibiki-"));
    // Keep one previous shell for tabs still running the previous version.
    const keep = new Set([CACHE, ...keys.filter(key => key !== CACHE).slice(-1)]);
    await Promise.all(keys.filter(key => !keep.has(key)).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
async function ranged(response, request) {
  const header = request.headers.get("range");
  if (!header || !response.ok) return response;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match) return response;
  const blob = await response.blob();
  const start = match[1] ? Number(match[1]) : Math.max(0, blob.size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(blob.size - 1, Number(match[2])) : blob.size - 1;
  if (start > end || start >= blob.size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${blob.size}` } });
  return new Response(blob.slice(start, end + 1), { status: 206, headers: { "Content-Type": blob.type || "audio/wav", "Content-Length": String(end - start + 1), "Content-Range": `bytes ${start}-${end}/${blob.size}`, "Accept-Ranges": "bytes" } });
}
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  const navigation = event.request.mode === "navigate";
  if (!navigation && !/^\/(assets|audio|fonts|licenses)\//.test(url.pathname) && !url.pathname.startsWith("/icon") && url.pathname !== "/manifest.webmanifest") return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(navigation ? "/" : url.href, { ignoreVary: true });
    if (!navigation && cached) return ranged(cached, event.request);
    const controller = new AbortController();
    const timer = navigation ? setTimeout(() => controller.abort(), 2500) : null;
    try {
      const response = await fetch(event.request, { signal: controller.signal });
      if (response.ok && response.status !== 206) event.waitUntil(cache.put(navigation ? "/" : event.request, response.clone()));
      if (!response.ok && cached) return cached;
      return response;
    } catch {
      return cached || Response.error();
    } finally { if (timer) clearTimeout(timer); }
  })());
});
