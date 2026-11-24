import { test, expect } from "@playwright/test";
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
  ).toBeVisible();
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
    .getByLabel("Practice language", { exact: true })
    .selectOption("zh");
  await expect(page.locator(".record-card .record-button")).toBeEnabled();
  await page.getByRole("button", { name: "Library", exact: true }).click();
  await expect(page.locator(".library-card").first()).toBeVisible();
  await page.getByRole("button", { name: "Progress", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "Your voice belongs here.",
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
  ).toBeVisible();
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
