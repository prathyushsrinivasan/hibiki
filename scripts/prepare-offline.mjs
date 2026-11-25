import { readFile, writeFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
const files = [];
async function collect(directory) {
  for (const entry of await readdir(`dist/${directory}`, { withFileTypes: true })) {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) await collect(path);
    else if (directory === "licenses" || !entry.name.endsWith(".txt")) files.push(path);
  }
}
await collect("assets"); await collect("audio"); await collect("fonts"); await collect("licenses");
const shell = ["/", "/icon.svg", "/icon-192.png", "/icon-512.png", "/manifest.webmanifest", ...files.map(file => "/" + file)].sort();
const hash = createHash("sha256");
for (const path of [...shell, "/sw.js"]) hash.update(path).update(await readFile("dist/" + (path === "/" ? "index.html" : path.slice(1))));
const revision = hash.digest("hex").slice(0, 12);
const source = (await readFile("public/sw.js", "utf8"))
  .replace(/const CACHE = [^;]+;/, `const CACHE = ${JSON.stringify("hibiki-" + revision)};`)
  .replace(/const SHELL = [^;]+;/, `const SHELL = ${JSON.stringify(shell)};`);
await writeFile("dist/sw.js", source);
console.log(`Offline shell prepared: ${shell.length} resources, revision ${revision}.`);
