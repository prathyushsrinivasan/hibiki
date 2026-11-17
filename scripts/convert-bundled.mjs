import { chromium } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
const samples = JSON.parse(await readFile("src/samples.json", "utf8"));
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  await page.goto("http://localhost:5173/");
  for (const clip of samples) {
    if (clip.url.endsWith(".wav")) continue;
    const pcm = await page.evaluate(async (url) => {
      const { decodeAudio, encodeWav } = await import("/src/audio.ts");
      const blob = await (await fetch(url)).blob();
      const buffer = await decodeAudio(blob);
      return Array.from(new Uint8Array(await encodeWav(buffer).arrayBuffer()));
    }, clip.url);
    const next = "/audio/" + clip.id + ".wav";
    await writeFile("public" + next, Buffer.from(pcm));
    clip.url = next;
    clip.note = "Human recording · Wikimedia Commons · PCM conversion";
    console.log("Converted", clip.id);
  }
  await writeFile("src/samples.json", JSON.stringify(samples, null, 2) + "\n");
} finally {
  await browser.close();
}
