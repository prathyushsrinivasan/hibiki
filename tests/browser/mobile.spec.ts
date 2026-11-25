import { test, expect } from "@playwright/test";
import { importAttempt, uploadClip, visit } from "./helpers";
test("WebKit phone layout keeps controls visible and supports imports, history and dialogs", async ({
  page,
}) => {
  await visit(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const bar = page.locator(".mobile-record-bar");
  await expect(bar).toBeVisible();
  const box = await bar.boundingBox();
  expect(box!.y).toBeLessThan(844);
  expect(box!.y).toBeGreaterThan(0);
  await uploadClip(page);
  await importAttempt(page);
  await page.getByRole("button", { name: "Progress", exact: true }).click();
  await expect(page.locator(".history-row")).toHaveCount(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Practice settings", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("small and large text layouts remain usable", async ({ page }) => {
  await visit(page);
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await expect(page.locator(".mobile-record-bar .record-button")).toBeVisible();
});

test("guided learning supports a phone session, pausing, and resuming across language browsing", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /I know a little/ }).click();
  await page
    .getByRole("button", { name: "Start learning", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Start today’s session", exact: true })
    .click();
  await expect(page.locator(".card-word-front h2")).toHaveText("こんにちは");
  await page
    .getByRole("button", { name: "Reveal sentence", exact: true })
    .click();
  await page.getByRole("button", { name: "Show reading", exact: true }).click();
  await expect(page.locator(".card-example-reading")).toContainText(
    "Konnichiwa",
  );
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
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
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();
  await page
    .getByRole("group", { name: "Practice language", exact: true })
    .getByRole("button", { name: "Mandarin", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Start today’s session", exact: true })
    .click();
  await expect(
    page
      .getByRole("group", { name: "Practice language", exact: true })
      .getByRole("button", { name: "Mandarin", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".card-word-front h2")).toHaveText("你");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();
  await page
    .getByRole("group", { name: "Practice language", exact: true })
    .getByRole("button", { name: "Japanese", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Continue your session", exact: true })
    .click();
  await expect(page.locator(".card-word-front h2")).toHaveText("ありがとう");
});
