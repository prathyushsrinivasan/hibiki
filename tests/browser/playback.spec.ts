import { test, expect, type Page } from "@playwright/test";
import { setupLegacyLearning } from "./helpers";

async function startCard(page: Page, language = "Japanese") {
  await setupLegacyLearning(page);
  await page
    .getByRole("group", { name: "Practice language", exact: true })
    .getByRole("button", { name: language, exact: true })
    .click();
  await page
    .getByRole("button", { name: "Start today’s session", exact: true })
    .click();
  await expect(page.locator(".word-study-card")).toBeVisible();
}

for (const [language, file] of [
  ["Japanese", "public/audio/ja-context-greeting.wav"],
  ["Mandarin", "public/audio/zh-context-well-thanks.wav"],
]) {
  test(`${language} comparison explains scoring and keeps chart labels inside narrow phones`, async ({
    page,
    context,
  }, testInfo) => {
    await startCard(page, language);
    await expect(
      page.getByRole("button", { name: "Repeat sentence", exact: true }),
    ).toBeEnabled();
    if (testInfo.project.name === "offline") {
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      await context.setOffline(true);
    }
    await page
      .getByLabel("Import a sentence recording", { exact: true })
      .setInputFiles(file);
    const result = page.getByRole("status", {
      name: "Delivery feedback",
      exact: true,
    });
    await expect(result.locator(".comparison-score strong")).toHaveText("100%");
    await result.getByText("See the pitch comparison", { exact: true }).click();
    await result.getByText("How scoring works", { exact: true }).click();
    await expect(result).toContainText(
      "too little shared pitch produces no score",
    );
    await expect(result.locator(".pitch-gap-note")).toContainText(
      "Each voice is centered on its own median",
    );
    await expect(result.locator(".pitch-gap-note")).toContainText(
      "before the small timing shifts used for scoring",
    );
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      const labels = await result
        .locator(".pitch-chart svg")
        .evaluate((svg) => {
          const view = (svg as SVGSVGElement).viewBox.baseVal;
          return [...svg.querySelectorAll("text")].every((text) => {
            const box = text.getBBox();
            return box.x >= view.x && box.x + box.width <= view.x + view.width;
          });
        });
      expect(labels).toBe(true);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await result.screenshot({
      path: `artifacts/${testInfo.project.name}-${language}-comparison.png`,
    });
  });
}

test("report and Help stay together when phone headers wrap", async ({
  page,
}) => {
  await startCard(page);
  for (const width of [320, 390, 760, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const flag = await page
      .getByRole("button", { name: "Report an issue", exact: true })
      .boundingBox();
    const help = await page
      .getByRole("button", { name: "Help and sources", exact: true })
      .boundingBox();
    expect(flag).toBeTruthy();
    expect(help).toBeTruthy();
    expect(
      Math.abs(flag!.y + flag!.height / 2 - (help!.y + help!.height / 2)),
    ).toBeLessThan(2);
    expect(help!.x - flag!.x - flag!.width).toBeLessThan(10);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

for (const language of ["Japanese", "Mandarin"]) {
  test(`${language} playback keeps the sentence still and pitch guidance collapsed`, async ({
    page,
  }) => {
    // Hold audio open so layout assertions do not depend on speaker/codec timing.
    await page.addInitScript(() => {
      HTMLMediaElement.prototype.play = async function () {};
    });
    await startCard(page, language);
    await page.setViewportSize({ width: 390, height: 844 });
    await page
      .getByRole("button", { name: "Reveal sentence", exact: true })
      .click();
    const sentence = page.locator(".card-example-text");
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await sentence.scrollIntoViewIfNeeded();
    // WebKit can scroll slightly when the listening button takes focus. Measure
    // the sentence in the document to detect card reflow independently of that.
    const top = () =>
      sentence.evaluate(
        (element) => element.getBoundingClientRect().top + window.scrollY,
      );
    const before = await top();
    await page
      .getByRole("button", { name: "Listen to native sentence", exact: true })
      .click();
    await expect(page.locator(".card-prosody")).toBeVisible();
    expect(Math.abs((await top()) - before)).toBeLessThan(2);
    await expect(sentence).toBeInViewport({ ratio: 1 });
    const explanation = page.locator(".pitch-explanation");
    await expect(explanation).not.toHaveAttribute("open", "");
    await expect(explanation.locator("p")).toBeHidden();
    await explanation.locator("summary").click();
    await expect(explanation.locator("p")).toBeVisible();
    await page
      .getByRole("button", { name: "Stop sentence audio", exact: true })
      .click();
    await expect(page.locator(".card-prosody")).toBeHidden();
  });
}

test("card speed persists and selected sections stop, repeat, and reset safely", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const playbackWindow = window as typeof window & {
      played: HTMLAudioElement[];
    };
    playbackWindow.played = [];
    HTMLMediaElement.prototype.play = async function () {
      if (
        this instanceof HTMLAudioElement &&
        this.dataset.name?.startsWith("lesson:")
      ) {
        Object.defineProperty(this, "currentTime", {
          configurable: true,
          writable: true,
          value: this.currentTime,
        });
        playbackWindow.played.push(this);
      }
    };
  });
  await startCard(page);
  const speed = page.getByRole("combobox", {
    name: "Sentence playback speed",
    exact: true,
  });
  await speed.selectOption("0.6");
  await page.locator(".sentence-section > summary").click();
  const start = page.getByLabel("Sentence section start", { exact: true });
  const end = page.getByLabel("Sentence section end", { exact: true });
  await expect(start).toBeVisible();
  await start.fill("0.3");
  await end.fill("0.8");
  await page.getByRole("button", { name: "Play section", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Stop playback", exact: true }),
  ).toBeVisible();
  const playback = () =>
    page.evaluate(() => {
      const played = (window as typeof window & { played: HTMLAudioElement[] })
        .played;
      return {
        count: played.length,
        time: played.at(-1)!.currentTime,
        speed: played.at(-1)!.playbackRate,
        pitch: played.at(-1)!.preservesPitch,
      };
    });
  expect(await playback()).toMatchObject({
    time: 0.3,
    speed: 0.6,
    pitch: true,
  });
  await speed.selectOption("0.8");
  expect((await playback()).speed).toBe(0.8);
  await page.evaluate(() => {
    (window as typeof window & { played: HTMLAudioElement[] }).played.at(
      -1,
    )!.currentTime = 0.81;
  });
  await expect(
    page.getByRole("button", { name: "Play section", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("checkbox", { name: "Repeat section", exact: true })
    .check();
  await page.getByRole("button", { name: "Play section", exact: true }).click();
  const previousCount = (await playback()).count;
  await page.evaluate(() => {
    (window as typeof window & { played: HTMLAudioElement[] }).played.at(
      -1,
    )!.currentTime = 0.81;
  });
  await expect
    .poll(async () => (await playback()).count)
    .toBeGreaterThan(previousCount);
  expect((await playback()).time).toBe(0.3);
  await page.evaluate(() =>
    window.dispatchEvent(new Event("hibiki-background")),
  );
  await expect(
    page.getByRole("button", { name: "Play section", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("combobox", {
      name: "Sentence playback speed",
      exact: true,
    }),
  ).toHaveValue("0.8");
  await page.getByRole("button", { name: "Show meaning", exact: true }).click();
  await expect(
    page.getByRole("combobox", {
      name: "Sentence playback speed",
      exact: true,
    }),
  ).toHaveValue("0.8");
  await page.getByRole("button", { name: /^Good/ }).click();
  // Wait for the next card's reveal state to reset before finding its controls.
  await expect(page.locator(".card-back")).toHaveCount(0);
  await page.locator(".sentence-section > summary").click();
  await expect(
    page.getByLabel("Sentence section start", { exact: true }),
  ).toHaveValue("0");
  await expect(
    page.getByRole("checkbox", { name: "Repeat section", exact: true }),
  ).not.toBeChecked();
});

test("unavailable Blob playback falls back once to the original sentence with its selected speed and bounds", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const playbackWindow = window as typeof window & {
      sources: { src: string; time: number; speed: number }[];
    };
    playbackWindow.sources = [];
    HTMLMediaElement.prototype.play = async function () {
      if (!this.dataset.name?.startsWith("lesson:")) return;
      playbackWindow.sources.push({
        src: this.src,
        time: this.currentTime,
        speed: this.playbackRate,
      });
      if (this.src.startsWith("blob:"))
        throw new DOMException("Blob audio unavailable", "NotSupportedError");
    };
  });
  await startCard(page);
  await page
    .getByRole("combobox", { name: "Sentence playback speed" })
    .selectOption("0.6");
  await page.locator(".sentence-section > summary").click();
  await page.getByLabel("Sentence section start", { exact: true }).fill("0.3");
  await page.getByLabel("Sentence section end", { exact: true }).fill("0.8");
  await page.getByRole("button", { name: "Play section", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Stop playback", exact: true }),
  ).toBeVisible();
  const sources = await page.evaluate(
    () =>
      (
        window as typeof window & {
          sources: { src: string; time: number; speed: number }[];
        }
      ).sources,
  );
  expect(sources).toHaveLength(2);
  expect(sources[0].src).toMatch(/^blob:/);
  expect(sources[1].src).toContain("/audio/ja-context-greeting.wav");
  expect(sources[1]).toMatchObject({ time: 0.3, speed: 0.6 });
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Stop playback", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Play section", exact: true }),
  ).toBeVisible();
});
