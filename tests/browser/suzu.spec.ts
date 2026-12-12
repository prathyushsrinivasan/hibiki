import { test, expect, type Page } from "@playwright/test";
import { setupLegacyLearning } from "./helpers";

async function pose(page: Page) {
  return page
    .locator(".suzu-stage canvas")
    .evaluate((node: HTMLCanvasElement) => {
      const context = node.getContext("2d")!;
      const opaque = (x: number, y: number) =>
        context.getImageData(
          (node.width * x) / 600,
          (node.height * y) / 640,
          1,
          1,
        ).data[3] > 200;
      // The face stays in frame. The space between the right foot and its
      // shadow clears at the apex, regardless of antialiasing or screen scale.
      if (!opaque(300, 320)) return "empty";
      return opaque(350, 551) ? "standing" : "jumping";
    });
}

test("Japanese preview plays, pauses and closes without changing the lesson", async ({
  page,
  context,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await setupLegacyLearning(page);
  if (testInfo.project.name === "offline") {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
    await page.reload();
  }

  const open = page.getByRole("button", { name: "Meet Suzu" });
  const session = page.getByLabel("Words in your next session");
  const words = await session.innerText();
  await open.click();
  const dialog = page.getByRole("dialog", { name: /Suzu/ });
  await expect(dialog).toBeVisible();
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
