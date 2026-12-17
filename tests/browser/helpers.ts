import { expect, type Locator, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
export const frequencyPack = JSON.parse(
  readFileSync(
    new URL("../../src/frequency-pack.json", import.meta.url),
    "utf8",
  ),
) as typeof import("../../src/frequency-pack.json");
export const clipFile = "public/audio/ja-hello.wav";

export async function expectCatInFrame(cat: Locator) {
  const margins = await cat.evaluate((svg: SVGSVGElement) => {
    const frame = svg.viewBox.baseVal;
    const art = svg.getBBox();
    const left = art.x - frame.x;
    const top = art.y - frame.y;
    return [
      left,
      top,
      frame.width - left - art.width,
      frame.height - top - art.height,
    ];
  });
  expect(Math.min(...margins)).toBeGreaterThanOrEqual(0);
}

// Existing card/pack regressions start from the supported pre-path profile.
// Fresh-user setup and downloads are exercised separately in onboarding.spec.ts.
export async function setupLegacyLearning(
  page: Page,
  level: "starting" | "some" = "starting",
) {
  await page.goto("/");
  await expect(page.locator(".path-onboarding")).toBeVisible();
  await page.evaluate(async (level) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("hibiki", 4);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction("learning", "readwrite");
        tx.objectStore("learning").put({
          id: "profile",
          version: 2,
          revision: 1,
          onboarding: { level, dailyWords: 3 },
          events: [],
          sessions: [],
        });
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  }, level);
  await page.reload();
  await expect(page.locator(".learning-hub")).toBeVisible();
}
export async function ready(page: Page) {
  await expect(page.locator(".record-card .record-button")).toBeEnabled();
}
export async function visit(page: Page) {
  await page.goto("/#practice");
  await ready(page);
  const gotIt = page.getByRole("button", { name: "Got it", exact: true });
  if (await gotIt.isVisible()) await gotIt.click();
}
export async function importAttempt(page: Page) {
  await page
    .locator(".record-footnote input[type=file]")
    .setInputFiles(clipFile);
  await expect(page.locator(".result-card")).toBeVisible();
}
export async function openLibrary(page: Page) {
  await page.getByRole("button", { name: "Words", exact: true }).click();
  await page
    .getByRole("button", { name: "Audio library", exact: true })
    .click();
  await expect(page.locator(".library-toolbar")).toBeVisible();
}
export async function uploadClip(page: Page, title = "My practice clip") {
  await openLibrary(page);
  await page
    .getByRole("button", { name: "Add your audio", exact: true })
    .click();
  await page.locator(".file-drop input").setInputFiles(clipFile);
  await expect(page.getByLabel("End (seconds)")).toBeVisible();
  await page.getByLabel("Phrase or title", { exact: false }).fill(title);
  await page
    .getByRole("button", { name: "Add to my library", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await ready(page);
}
