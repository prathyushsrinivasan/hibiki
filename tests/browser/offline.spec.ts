import { openLibrary } from "./helpers";
import { test, expect } from "@playwright/test";
import { frequencyPack } from "./helpers";
import cardExamples from "../../src/card-examples.json" with { type: "json" };
test("production shell, worker, lazy screens, local fonts and audio work offline", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/#practice");
  await expect(page.locator(".record-card .record-button")).toBeEnabled();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await expect(
    page.getByRole("status").filter({ hasText: "Ready for offline practice" }),
  ).toHaveCount(0);
  const cached = await page.evaluate(async () => {
    const keys = await caches.keys();
    const cache = await caches.open(keys.find((k) => k.startsWith("hibiki-"))!);
    return (await cache.keys()).map((r) => new URL(r.url).pathname);
  });
  expect(cached.some((p) => p.includes("analysis.worker"))).toBe(true);
  expect(cached.some((p) => p.endsWith(".woff2"))).toBe(true);
  expect(cached.filter((p) => /\.(ogg|oga)$/.test(p))).toHaveLength(0);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".record-card .record-button")).toBeEnabled();
  await page
    .getByRole("group", { name: "Practice language", exact: true })
    .getByRole("button", { name: "Mandarin", exact: true })
    .click();
  await expect(page.locator(".record-card .record-button")).toBeEnabled();
  await openLibrary(page);
  await expect(page.locator(".library-card").first()).toBeVisible();
  await page.getByRole("button", { name: "Progress", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "No recordings yet.",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Practice settings", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your practice settings", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.screenshot({
    path: "artifacts/offline-settings.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
test("cached audio supports byte ranges for seeking", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const response = await page.evaluate(async () => {
    const r = await fetch("/audio/ja-hello.wav", {
      headers: { Range: "bytes=0-43" },
    });
    return {
      status: r.status,
      bytes: (await r.arrayBuffer()).byteLength,
      range: r.headers.get("content-range"),
    };
  });
  expect(response.status).toBe(206);
  expect(response.bytes).toBe(44);
  expect(response.range).toMatch(/^bytes 0-43\//);
});

test("all 77 replacement recordings and their license notices are available offline", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  const urls = [
    ...cardExamples.clips.map((clip) => clip.url),
    "/licenses/NOTICE.txt",
    "/licenses/aishell-3-LICENSE.txt",
    "/licenses/jsut-text-LICENCE.txt",
  ];
  const responses = await page.evaluate(
    async (urls) =>
      Promise.all(
        urls.map(async (url) => {
          const response = await fetch(url);
          const bytes = new Uint8Array(await response.arrayBuffer());
          return {
            url,
            ok: response.ok,
            length: bytes.length,
            header: String.fromCharCode(...bytes.slice(0, 4)),
          };
        }),
      ),
    urls,
  );
  expect(responses).toHaveLength(80);
  for (const response of responses) {
    expect(response.ok, response.url).toBe(true);
    expect(response.length, response.url).toBeGreaterThan(100);
    if (response.url.endsWith(".wav"))
      expect(response.header, response.url).toBe("RIFF");
  }
});

test("guided word learning, audio, and saved lesson position work offline", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Start learning", exact: true })
    .click();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await expect(
    page.getByRole("status").filter({ hasText: "Ready for offline practice" }),
  ).toHaveCount(0);
  await context.setOffline(true);
  await page.reload();
  await page
    .getByRole("button", { name: "Start today’s session", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Listen to word", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Stop word audio", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".sentence-practice")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Repeat sentence", exact: true }),
  ).toBeEnabled();
  await page
    .getByLabel("Import a sentence recording")
    .setInputFiles("public/audio/ja-context-greeting.wav");
  await expect(page.locator(".card-comparison")).toContainText("100");
  await page.getByRole("button", { name: "Show meaning", exact: true }).click();
  await page.getByRole("button", { name: /^Good/ }).click();
  await page.reload();
  await expect(page.locator(".card-word-front h2")).toHaveText("ありがとう");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("both frequency expansions play their bundled full native sentences offline", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Start learning", exact: true })
    .click();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  for (const language of ["ja", "zh"]) {
    await page
      .getByRole("group", { name: "Practice language", exact: true })
      .getByRole("button", {
        name: language === "ja" ? "Japanese" : "Mandarin",
        exact: true,
      })
      .click();
    await page.getByRole("button", { name: "Words", exact: true }).click();
    await page
      .getByRole("button", { name: "Study Frequent words 1–10", exact: true })
      .click();
    const word = frequencyPack.words.find(
      (word) => word.language === language,
    )!;
    await expect(page.locator(".card-word-front h2")).toHaveText(word.text);
    await page
      .getByRole("button", { name: "Listen to native sentence", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Stop sentence audio", exact: true }),
    ).toBeVisible();
    const asset = frequencyPack.clips.find((clip) => clip.id === word.clipId)!;
    expect(
      await page.evaluate(async (url) => (await fetch(url)).ok, asset.url),
    ).toBe(true);
    await page
      .getByRole("button", { name: "Save and exit", exact: true })
      .click();
  }
});
