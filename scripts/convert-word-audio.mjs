import { chromium } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const words = JSON.parse(await readFile("src/word-audio.json", "utf8"));
await mkdir("public/audio/words", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.goto((process.env.BASE_URL || "http://127.0.0.1:5189") + "/icon.svg");
  for (const [id, word] of Object.entries(words)) {
    const bytes = [...await readFile("source-audio/" + word.original)];
    const prepared = await page.evaluate(async (bytes) => {
      const { decodeAudio, encodeWav, analyzeAudio } = await import("/src/audio.ts");
      const buffer = await decodeAudio(new Blob([new Uint8Array(bytes)]));
      const analysis = await analyzeAudio(buffer);
      if (buffer.duration < .1 || buffer.duration > 4) throw new Error("Word audio needs review.");
      return { duration: buffer.duration, voiced: analysis.voiced, bytes: [...new Uint8Array(await encodeWav(buffer).arrayBuffer())] };
    }, bytes);
    await writeFile("public" + word.url, Buffer.from(prepared.bytes));
    word.duration = prepared.duration;
    console.log(`${id}: ${prepared.duration.toFixed(2)}s, ${prepared.voiced} voiced frames`);
  }
  await writeFile("src/word-audio.json", JSON.stringify(words, null, 2) + "\n");
} finally { await browser.close(); }
