import { expect, type Page } from "@playwright/test";
export const clipFile = "public/audio/ja-hello.wav";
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
export async function uploadClip(page: Page, title = "My practice clip") {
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
