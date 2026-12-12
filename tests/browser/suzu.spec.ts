import { test, expect, type Page } from "@playwright/test";
import { setupLegacyLearning } from "./helpers";

async function pose(page: Page, selector = ".suzu-stage canvas") {
  return page.locator(selector).evaluate((node: HTMLCanvasElement) => {
    const context = node.getContext("2d")!;
    const alpha = (x: number, y: number) =>
      context.getImageData(
        (node.width * x) / 600,
        (node.height * y) / 640,
        1,
        1,
      ).data[3];
    // No scenery or floor shadow. The right foot clears this row at the apex.
    if (alpha(10, 10) || alpha(300, 580)) return "background";
    if (alpha(300, 320) < 200) return "empty";
    return alpha(350, 551) > 200 ? "standing" : "jumping";
  });
}

async function openLearn(page: Page, offline: boolean) {
  await setupLegacyLearning(page);
  if (offline) {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.context().setOffline(true);
    await page.reload();
  }
}

test("Japanese preview plays, pauses and closes without changing the lesson", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await openLearn(page, testInfo.project.name === "offline");

  const open = page.getByRole("button", { name: "Meet Suzu" });
  await expect(
    page.locator(".today-session").getByRole("button", { name: "Meet Suzu" }),
  ).toBeVisible();
  const session = page.getByLabel("Words in your next session");
  const words = await session.innerText();
  await open.click();
  const dialog = page.getByRole("dialog", { name: /Suzu/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".suzu")).toHaveCSS("background-image", "none");
  const tap = dialog.getByRole("button", { name: /festival cheer/ });
  await expect(tap).toBeEnabled();
  await expect.poll(() => pose(page)).toBe("standing");
  await tap.click();
  await expect.poll(() => pose(page), { intervals: [50] }).toBe("jumping");
  await expect.poll(() => pose(page)).toBe("standing");
  await dialog.getByLabel("Pause animation").click();
  await expect(dialog.getByLabel("Play animation")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(session).toHaveText(words, { useInnerText: true });
  await open.click();
  await expect(tap).toBeEnabled();
  await dialog.getByLabel("Close dialog").click();
  await page.getByRole("button", { name: "Mandarin", exact: true }).click();
  await expect(open).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Japanese summaries celebrate inline and respect reduced motion", async ({
  page,
}, testInfo) => {
  await openLearn(page, testInfo.project.name === "offline");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".today-session .primary").click();
  for (let i = 0; i < 3; i++) {
    await page
      .getByRole("button", { name: "Show meaning", exact: true })
      .click();
    await page.getByRole("button", { name: /^Good/ }).click();
  }
  const summary = ".lesson-summary canvas";
  await expect.poll(() => pose(page, summary)).toBe("jumping");
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(page.locator(summary)).toBeInViewport();
  await expect.poll(() => pose(page, summary)).toBe("jumping");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect.poll(() => pose(page, summary)).toBe("standing");
  await page
    .getByRole("button", { name: "Back to learning", exact: true })
    .click();
  await expect(page.locator(summary)).toHaveCount(0);
  await expect(page.locator(".today-session")).toContainText(
    "3 of 3 words practiced today",
  );
});

test("direct preview works before setup and reduced motion switches still poses", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/#suzu");
  const tap = page.getByRole("button", { name: /switch poses/ });
  await expect(tap).toBeEnabled();
  await expect.poll(() => pose(page)).toBe("standing");
  await tap.press("Enter");
  await expect.poll(() => pose(page)).toBe("jumping");
  await tap.click();
  await expect.poll(() => pose(page)).toBe("standing");
  await page.setViewportSize({ width: 640, height: 320 });
  await expect(page.getByText("Tap Suzu to switch poses")).toBeInViewport();
  await page.getByLabel("Play animation").click();
  await expect(page.getByLabel("Pause animation")).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(page.locator(".path-onboarding")).toBeVisible();
});
