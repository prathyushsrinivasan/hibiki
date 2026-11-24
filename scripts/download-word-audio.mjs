import { chromium } from "@playwright/test";
import { readFile, writeFile, access } from "node:fs/promises";
import { createHash } from "node:crypto";
const words = JSON.parse(await readFile("src/word-audio.json", "utf8"));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.goto("https://upload.wikimedia.org/favicon.ico");
  for (const [id, word] of Object.entries(words)) {
    const path = "source-audio/" + word.original;
    const exists = await access(path).then(() => true).catch(() => false);
    if (!exists || (id === "ja-do" && (await readFile(path)).length > 20000)) {
      let bytes;
      if (word.downloadUrl.includes("wikimedia.org")) {
        const result = await page.evaluate(async (url) => {
          const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
          if (!response.ok) throw new Error("Source returned " + response.status);
          return [...new Uint8Array(await response.arrayBuffer())];
        }, word.downloadUrl);
        bytes = Buffer.from(result);
      } else {
        await page.goto(new URL(word.downloadUrl).origin + "/favicon.ico");
        bytes = Buffer.from(await page.evaluate(async (url) => {
          const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
          if (!response.ok) throw new Error("Source returned " + response.status);
          return [...new Uint8Array(await response.arrayBuffer())];
        }, word.downloadUrl));
      }
      if (bytes.length < 100 || bytes.length > 2000000) throw new Error("Unexpected audio response: " + id);
      await writeFile(path, bytes);
      console.log("Downloaded human audio:", id);
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    word.sha256 = createHash("sha256").update(await readFile(path)).digest("hex");
  }
  await writeFile("src/word-audio.json", JSON.stringify(words, null, 2) + "\n");
} finally { await browser.close(); }
