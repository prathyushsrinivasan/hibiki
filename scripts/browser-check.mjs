import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
  ],
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 1100 },
  permissions: ["microphone"],
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
try {
  await page.goto("http://localhost:5173/");
  await page
    .getByRole("button", { name: "Start recording", exact: true })
    .waitFor();
  await page.waitForFunction(
    () => document.querySelector(".record-button") && !document.querySelector(".record-button").disabled,
  );
  assert.equal(await page.getByRole("alert").count(), 0);
  await mkdir("artifacts", { recursive: true });
  await page.screenshot({ path: "artifacts/desktop.png", fullPage: true });
  await page
    .getByRole("button", { name: "Play reference", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Pause reference", exact: true })
    .waitFor();
  await page
    .getByRole("button", { name: "Pause reference", exact: true })
    .click();
  await page
    .locator(".record-footnote input[type=file]")
    .setInputFiles("public/audio/ja-hello.ogg");
  await page.locator(".result-card").waitFor();
  assert.match(await page.locator(".score-circle").innerText(), /100/);
  await page
    .getByText("Attempt saved on this device.", { exact: true })
    .waitFor();
  await page.reload();
  await page.waitForFunction(
    () => document.querySelector(".record-button") && !document.querySelector(".record-button").disabled,
  );
  assert.equal(await page.locator(".session-mini strong").innerText(), "1");
  await page
    .getByRole("button", { name: "Add your audio", exact: true })
    .click();
  await page
    .locator(".file-drop input")
    .setInputFiles("public/audio/ja-hello.ogg");
  await page.getByLabel("End (seconds)").waitFor();
  await page
    .getByPlaceholder("e.g. おはようございます")
    .fill("My practice clip");
  await page
    .getByRole("button", { name: "Add to my library", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "My practice clip", exact: true })
    .waitFor();
  await page.waitForFunction(
    () => document.querySelector(".record-button") && !document.querySelector(".record-button").disabled,
  );
  await page
    .getByRole("button", { name: "Start recording", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Stop recording", exact: true })
    .waitFor({ timeout: 15000 });
  await page.waitForTimeout(1600);
  await page
    .getByRole("button", { name: "Stop recording", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Record again", exact: true })
    .waitFor({ timeout: 20000 });
  assert.equal(await page.getByRole("alert").count(), 0);
  await page
    .getByRole("button", { name: "Audio library", exact: true })
    .click();
  await page.getByRole("button", { name: "My uploads", exact: true }).click();
  await expect(page.locator(".library-card")).toHaveCount(1);
  await page
    .getByRole("button", {
      name: "Delete My practice clip and its attempts",
      exact: true,
    })
    .click();
  await expect(page.locator(".library-card")).toHaveCount(0);
  await page.getByLabel("Practice language").selectOption("zh");
  await page
    .getByRole("button", { name: "Practice studio", exact: true })
    .click();
  await page.waitForFunction(
    () => document.querySelector(".record-button") && !document.querySelector(".record-button").disabled,
  );
  assert.equal(await page.getByRole("alert").count(), 0);
  await page.screenshot({ path: "artifacts/mandarin.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "artifacts/mobile.png", fullPage: true });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    "Mobile page must not overflow",
  );
  await page
    .getByRole("button", { name: "About pitch comparison", exact: true })
    .click();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Progress", exact: true }).click();
  assert.equal(await page.locator(".history-row").count(), 1);
  await page.locator(".history-row .delete-button").click();
  await page
    .getByRole("heading", { name: "Your voice belongs here.", exact: true })
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS: native playback, exact-audio comparison, persistence, trimmed upload, microphone recording, deletion, Mandarin analysis, mobile layout, modal, and progress.",
  );
} finally {
  await browser.close();
}
