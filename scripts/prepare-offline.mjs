import { readFile, writeFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
const index = await readFile("dist/index.html", "utf8");
const assets = [...index.matchAll(/(?:src|href)="(\/assets\/[^"\s]+)"/g)].map(
  (m) => m[1],
);
const audio = (await readdir("dist/audio")).map((file) => "/audio/" + file);
const shell = [
  "/",
  "/icon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/manifest.webmanifest",
  ...assets,
  ...audio,
];
const revision = createHash("sha256").update(index).digest("hex").slice(0, 10);
const source = (await readFile("public/sw.js", "utf8"))
  .replace(/const CACHE = [^;]+;/, `const CACHE = ${JSON.stringify("hibiki-" + revision)};`)
  .replace(/cache\.addAll\(\[[\s\S]*?\]\)/, `cache.addAll(${JSON.stringify(shell)})`);
if (!source.includes(assets[0]) || !source.includes(audio[0])) {
  throw new Error("Offline shell was not injected into the service worker.");
}
await writeFile("dist/sw.js", source);
console.log(`Offline shell prepared: ${shell.length} assets.`);
