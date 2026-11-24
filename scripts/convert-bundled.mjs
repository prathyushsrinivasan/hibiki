import { chromium } from "@playwright/test";
import { readFile, writeFile, readdir, access } from "node:fs/promises";
const samples = JSON.parse(await readFile("src/samples.json", "utf8"));
const originals = await readdir("source-audio");
const force = process.argv.includes("--force");
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:5189/");
  for (const clip of samples) {
    // Composite exercises are rebuilt by assemble-exchanges.ts from their sources.
    if (clip.segments?.length) continue;
    const next = "/audio/" + clip.id + ".wav";
    const prepared = await access("public" + next).then(() => true).catch(() => false);
    if (prepared && clip.url.endsWith(".wav") && !force) continue;
    const source = originals.find(name => name.startsWith(clip.id + ".") && /\.(ogg|oga|mp3|wav)$/.test(name));
    const original = await readFile(source ? "source-audio/" + source : "public" + clip.url);
    const pcm = await page.evaluate(async ({ bytes, dehum }) => {
      const { decodeAudio, encodeWav } = await import("/src/audio.ts");
      const blob = new Blob([new Uint8Array(bytes)]);
      let buffer = await decodeAudio(blob);
      if (dehum) {
        const context = new OfflineAudioContext(1, buffer.length, buffer.sampleRate);
        const input = context.createBufferSource(); input.buffer = buffer;
        const first = context.createBiquadFilter(), second = context.createBiquadFilter();
        first.type = second.type = "notch"; first.frequency.value = second.frequency.value = 60;
        first.Q.value = second.Q.value = 5;
        input.connect(first); first.connect(second); second.connect(context.destination); input.start();
        buffer = await context.startRendering();
      }
      return Array.from(new Uint8Array(await encodeWav(buffer).arrayBuffer()));
    }, { bytes: Array.from(original), dehum: clip.id === "ja-thanks" });
    await writeFile("public" + next, Buffer.from(pcm));
    clip.url = next;
    clip.note = clip.id === "ja-thanks"
      ? "Human recording; 60 Hz background hum reduced; PCM conversion"
      : clip.source.includes("tatoeba.org")
        ? "Human sentence recording from Tatoeba; noncommercial audio; PCM conversion"
        : clip.source.includes("commons.wikimedia.org") ? "Human recording from Wikimedia Commons; PCM conversion" : clip.note || "Human recording; PCM conversion";
    console.log("Converted", clip.id);
  }
  await writeFile("src/samples.json", JSON.stringify(samples, null, 2) + "\n");
} finally {
  await browser.close();
}
