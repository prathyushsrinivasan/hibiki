import { test, expect, type Page } from "@playwright/test";
import { setupLegacyLearning } from "./helpers";

async function pose(page: Page) {
  return page.locator(".festival-pose").evaluate((node) => {
    const stage = node.parentElement!.getBoundingClientRect();
    const bounds = node.getBoundingClientRect();
    const center = (bounds.top + bounds.bottom) / 2 - stage.top;
    return center < 0.4 * stage.height ? "jumping" : "resting";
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

  const open = page.getByRole("button", { name: "Meet the festival cat" });
  await expect(
    page
      .locator(".today-session")
      .getByRole("button", { name: "Meet the festival cat" }),
  ).toBeVisible();
  const session = page.getByLabel("Words in your next session");
  const words = await session.innerText();
  await open.click();
  const dialog = page.getByRole("dialog", { name: /Festival cat/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".festival")).toHaveCSS(
    "background-image",
    "none",
  );
  const tap = dialog.getByRole("button", { name: /festival cheer/ });
  await expect(tap).toBeEnabled();
  await expect.poll(() => pose(page)).toBe("resting");
  // A phone can finish most of the jump before the input command returns.
  // Hold the animation at its apex to check the actual rendered position.
  const drawing = dialog.locator(".festival-pose");
  await drawing.evaluate((node) => {
    node.addEventListener("animationstart", (event) => {
      if (event.target !== node) return;
      const jump = node.getAnimations()[0];
      jump.pause();
      jump.currentTime = Number(jump.effect!.getTiming().duration) * 0.49;
    });
  });
  await tap.click();
  await expect.poll(() => pose(page)).toBe("jumping");
  await drawing.evaluate((node) => node.getAnimations()[0].play());
  await expect.poll(() => pose(page)).toBe("resting");
  await dialog.getByLabel("Pause animation").click();
  await expect(dialog.getByLabel("Play animation")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(session).toHaveText(words, { useInnerText: true });
  await open.click();
  await expect(tap).toBeEnabled();
  await dialog.getByLabel("Close dialog").click();
  await page
    .getByRole("combobox", { name: "Practice language" })
    .selectOption({ label: "Mandarin" });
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
  const summary = ".lesson-summary .calico";
  const drawing = page.locator(summary);
  await expect(drawing).toBeVisible();
  await expect(drawing).toHaveCSS("animation-name", "none");
  await expect(drawing.locator("image").first()).toHaveAttribute(
    "href",
    /festival-cat.*\.png/,
  );
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(drawing).toBeInViewport();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(drawing).toHaveCSS("animation-name", "festival-jump");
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
  await expect.poll(() => pose(page)).toBe("resting");
  await tap.press("Enter");
  await expect.poll(() => pose(page)).toBe("jumping");
  await tap.click();
  await expect.poll(() => pose(page)).toBe("resting");
  await page.setViewportSize({ width: 640, height: 320 });
  await expect(page.getByText("Tap to switch poses")).toBeInViewport();
  await page.getByLabel("Play animation").click();
  await expect(page.getByLabel("Pause animation")).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(page.locator(".path-onboarding")).toBeVisible();
});
