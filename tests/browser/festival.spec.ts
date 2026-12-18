import { test, expect, type Page } from "@playwright/test";
import { expectCatInFrame, setupLegacyLearning } from "./helpers";

test("the status area keeps the page color and clears controls across scrolling and rotation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await setupLegacyLearning(page);
  const shell = page.locator(".app-shell");
  const inset = async (px: number) =>
    page.evaluate((size) => {
      document.documentElement.style.setProperty(
        "--safe-area-inset-top",
        size + "px",
      );
    }, px);
  async function checkBar(px: number) {
    const bar = await shell.evaluate((node) => {
      const style = getComputedStyle(node, "::before");
      return [
        style.position,
        style.top,
        style.height,
        style.backgroundColor,
        getComputedStyle(node).backgroundColor,
      ];
    });
    expect(bar).toEqual(["fixed", "0px", px + "px", bar[4], bar[4]]);
    expect(bar[4]).not.toBe("rgb(255, 255, 255)");
  }
  const help = page.getByRole("button", { name: "Help and sources" });
  await inset(48);
  await checkBar(48);
  expect((await help.boundingBox())!.y).toBeGreaterThanOrEqual(48);
  await help.click();
  const close = page.getByRole("button", { name: "Close dialog" });
  await expect(close).toBeVisible();
  expect((await close.boundingBox())!.y).toBeGreaterThanOrEqual(48);
  await close.click();
  await page.getByRole("button", { name: "Words", exact: true }).click();
  await expect(page.locator(".word-set-card").first()).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 350));
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(200);
  await checkBar(48);
  await page.setViewportSize({ width: 700, height: 390 });
  await inset(24);
  await checkBar(24);
  await inset(0);
  await checkBar(0);
});

async function openLearn(page: Page, offline: boolean) {
  await setupLegacyLearning(page);
  if (offline) {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.context().setOffline(true);
    await page.reload();
  }
}

test("phone overviews and card controls clear the tabs and gesture area", async ({
  page,
}) => {
  await setupLegacyLearning(page);
  await page
    .getByLabel("Practice language")
    .selectOption({ label: "Mandarin" });
  await expect(page.locator(".app-shell")).toHaveAttribute(
    "data-language",
    "zh",
  );

  async function checkScreen(selector: string) {
    const target = page.locator(selector);
    await expect(target).toBeVisible();
    for (const [width, height, top, bottom] of [
      [410, 908, 49, 24],
      [390, 844, 48, 34],
      [360, 800, 36, 24],
      [320, 640, 24, 16],
    ]) {
      await page.setViewportSize({ width, height });
      const layout = await target.evaluate(
        async (element, { top, bottom }) => {
          const root = document.documentElement;
          root.style.setProperty("--safe-area-inset-top", top + "px");
          root.style.setProperty("--safe-area-inset-bottom", bottom + "px");
          await document.fonts.ready;
          await new Promise(requestAnimationFrame);
          const nav = document.querySelector(".mobile-nav")!;
          const tabs = Array.from(nav.querySelectorAll("button"), (button) =>
            button.getBoundingClientRect(),
          );
          const bounds = nav.getBoundingClientRect();
          const browse = document
            .querySelector(".browse-link")
            ?.getBoundingClientRect();
          return {
            scroll: window.scrollY,
            navBottom: bounds.bottom,
            tabs: tabs.filter(
              (tab) =>
                tab.top >= bounds.top && tab.bottom <= innerHeight - bottom,
            ).length,
            clearance: bounds.top - element.getBoundingClientRect().bottom,
            browseFits:
              !browse ||
              browse.bottom <= bounds.top ||
              browse.top >= bounds.top,
          };
        },
        { top, bottom },
      );
      expect(layout.scroll).toBe(0);
      expect(layout.navBottom).toBeCloseTo(height, 0);
      expect(layout.tabs).toBe(3);
      expect(layout.clearance, selector + " at " + width).toBeGreaterThan(0);
      expect(layout.browseFits).toBe(true);
    }
  }

  await checkScreen(".next-stack");
  await page.locator(".today-session .primary").click();
  await checkScreen(".card-reveal");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page.locator(".app-tools")).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Progress", exact: true }).click();
  await checkScreen(".history-panel .empty-state");
  await page.getByRole("button", { name: "Backup and settings" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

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
  const tap = dialog.getByRole("button", { name: "Tap to switch poses" });
  const preview = dialog.locator(".japanese-cat");
  await expect(preview).toHaveAttribute("data-pose", "bow");
  await expect(preview.locator(".cat-accent")).toHaveCSS(
    "animation-name",
    "festival-rays",
  );
  await tap.click();
  await expect(preview).toHaveAttribute("data-pose", "calligraphy");
  await expect(preview.locator(".cat-accent")).toHaveCSS(
    "animation-name",
    "ink-stroke",
  );
  await expect(dialog.locator("[aria-live]")).toHaveText(/calligraphy/);
  await dialog.getByLabel("Pause animation").click();
  await expect(preview.locator(".cat-accent")).toHaveCSS(
    "animation-name",
    "none",
  );
  await tap.press("Enter");
  await expect(preview).toHaveAttribute("data-pose", "star");
  await expect(dialog.getByLabel("Play animation")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(session).toHaveText(words, { useInnerText: true });
  await open.click();
  await expect(preview).toHaveAttribute("data-pose", "bow");
  await dialog.getByLabel("Close dialog").click();
  await page
    .getByRole("combobox", { name: "Practice language" })
    .selectOption({ label: "Mandarin" });
  await expect(open).toHaveCount(0);
  await expect(page.locator(".session-overview img.calico")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Japanese poses follow daily stars on Learn, summary and Progress", async ({
  page,
}, testInfo) => {
  await openLearn(page, testInfo.project.name === "offline");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".today-session .primary").click();
  const cat = page.getByRole("button", { name: "Meet the festival cat" });
  const pose = cat.locator(".japanese-cat");
  for (const name of ["bow", "calligraphy", "star"]) {
    await page.getByRole("button", { name: "Save and exit" }).click();
    await expect(pose).toHaveAttribute("data-pose", name);
    await expect(pose).toBeInViewport();
    await page.getByRole("button", { name: "Continue your session" }).click();
    await page
      .getByRole("button", { name: "Show meaning", exact: true })
      .click();
    await page.getByRole("button", { name: /^Good/ }).click();
  }
  const summary = ".lesson-summary .japanese-cat";
  const drawing = page.locator(summary);
  await expect(drawing).toBeVisible();
  await expect(drawing).toHaveAttribute("data-pose", "taiko");
  await expect(drawing.locator(".cat-accent")).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(drawing.locator(".cat-accent")).toBeVisible();
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(drawing).toBeInViewport();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(drawing.locator(".cat-accent")).toHaveCSS(
    "animation-name",
    "drum-beat",
  );
  await page
    .getByRole("button", { name: "Back to learning", exact: true })
    .click();
  await expect(page.locator(summary)).toHaveCount(0);
  await expect(page.locator(".today-session")).toContainText(
    "3 of 3 words practiced today",
  );
  await expect(pose).toHaveAttribute("data-pose", "taiko");
  await cat.click();
  const preview = page.locator(".festival-stage .japanese-cat");
  await expect(preview).toHaveAttribute("data-pose", "taiko");
  await page.getByRole("button", { name: "Tap to switch poses" }).click();
  await expect(preview).toHaveAttribute("data-pose", "bow");
  await page.getByLabel("Close dialog").click();
  await expect(pose).toHaveAttribute("data-pose", "taiko");

  await page.getByRole("button", { name: "Progress", exact: true }).click();
  await expect(page.locator(".review-ticket .japanese-cat")).toHaveAttribute(
    "data-pose",
    "taiko",
  );
  await page.clock.setFixedTime(new Date(Date.now() + 86400000));
  await page.reload();
  await page.getByRole("button", { name: "Learn", exact: true }).click();
  await expect(pose).toHaveAttribute("data-pose", "bow");
});

test("direct preview works before setup and reduced motion switches still poses", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/#suzu");
  const tap = page.getByRole("button", { name: /switch poses/ });
  await expect(tap).toBeEnabled();
  const preview = tap.locator(".japanese-cat");
  for (const name of ["bow", "calligraphy", "star", "taiko"]) {
    await expect(preview).toHaveAttribute("data-pose", name);
    await expectCatInFrame(preview);
    await expect(preview.locator(".cat-accent")).toHaveCSS(
      "animation-name",
      "none",
    );
    await tap.press("Enter");
  }
  await expect(preview).toHaveAttribute("data-pose", "bow");
  await page.setViewportSize({ width: 640, height: 320 });
  await expect(page.getByText("Tap to switch poses")).toBeInViewport();
  await page.getByLabel("Play animation").click();
  await expect(page.getByLabel("Pause animation")).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(page.locator(".path-onboarding .japanese-cat")).toHaveAttribute(
    "data-pose",
    "bow",
  );
});
