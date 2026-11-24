import { readdir, readFile, stat, mkdir, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const bytes = { total: 0, audio: 0, fonts: 0, code: 0, other: 0, codeGzip: 0 };
async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) await collect(path);
    else {
      const size = (await stat(path)).size;
      const category = path.startsWith("dist/audio/")
        ? "audio"
        : path.startsWith("dist/fonts/")
          ? "fonts"
          : /\.(js|css)$/.test(path)
            ? "code"
            : "other";
      bytes.total += size;
      bytes[category] += size;
      if (category === "code")
        bytes.codeGzip += gzipSync(await readFile(path)).length;
    }
  }
}
await collect("dist");
const baselinePath = "scripts/size-baseline.json";
let baseline;
try {
  baseline = JSON.parse(await readFile(baselinePath, "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const report = {
  generated: new Date().toISOString(),
  unit: "bytes",
  baselineRevision: baseline?.revision ?? null,
  bytes,
  delta: baseline
    ? Object.fromEntries(
        Object.keys(bytes).map((key) => [
          key,
          bytes[key] - baseline.bytes[key],
        ]),
      )
    : null,
};
await mkdir("artifacts", { recursive: true });
await writeFile(
  "artifacts/size-report.json",
  JSON.stringify(report, null, 2) + "\n",
);
const mib = (size) => (size / 1048576).toFixed(2) + " MiB";
console.log(
  `App size: ${mib(bytes.total)} offline web bundle; audio ${mib(bytes.audio)}, fonts ${mib(bytes.fonts)}, JS/CSS ${mib(bytes.code)} (${mib(bytes.codeGzip)} gzip).`,
);
if (report.delta)
  console.log(
    `Change from ${baseline.revision}: ${report.delta.total >= 0 ? "+" : ""}${(report.delta.total / 1024).toFixed(1)} KiB. Details: artifacts/size-report.json`,
  );
