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
