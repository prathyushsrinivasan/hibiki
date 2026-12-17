import { test, expect, type Page } from "@playwright/test";
import { setupLegacyLearning } from "./helpers";

async function startCard(page: Page, language = "Japanese") {
  await setupLegacyLearning(page);
  await page
    .getByRole("combobox", { name: "Practice language", exact: true })
    .selectOption({ label: language });
  await page
    .getByRole("button", { name: "Start today’s session", exact: true })
    .click();
  await expect(page.locator(".word-study-card")).toBeVisible();
}

test("Japanese dialogue loads one timed player on request and releases it on close, background or offline", async ({
  page,
  context,
}) => {
  const requests: string[] = [];
  await page.route("https://www.youtube-nocookie.com/**", (route) => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: "Player" });
  });
  await startCard(page);
  await page.getByRole("button", { name: "Show meaning" }).click();
  const scene = page.getByRole("button", { name: /Yuki runs into Kenji/ });
  await expect(scene).toBeVisible();
  expect(requests).toEqual([]);
  const frame = page.locator("iframe");
  await expect(frame).toHaveCount(0);
  await scene.click();
  await expect.poll(() => requests.length).toBe(1);
  const url = new URL(requests[0]);
  expect(url.pathname).toBe("/embed/cDsiokUind4");
  expect(url.searchParams.get("start")).toBe("318");
  expect(url.searchParams.get("end")).toBe("349");
  await expect(
    page.getByRole("link", { name: "Open on YouTube" }),
  ).toHaveAttribute(
    "href",
    "https://www.youtube.com/watch?v=cDsiokUind4&t=318s",
  );
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(frame).toHaveCount(0);
  await page.getByRole("button", { name: /Same scene without text/ }).click();
  await expect(frame).toHaveAttribute("src", /start=443&end=463/);
  await page.evaluate(() =>
    window.dispatchEvent(new Event("hibiki-background")),
  );
  await expect(frame).toHaveCount(0);
  await scene.click();
  await expect(frame).toBeVisible();
  await context.setOffline(true);
  await expect(frame).toHaveCount(0);
  await expect(scene).toBeDisabled();
  await page.getByRole("button", { name: /^Good/ }).click();
  await page.getByRole("button", { name: "Show meaning" }).click();
  const next = page.getByRole("button", { name: /Friends and strangers/ });
  await expect(next).toBeDisabled();
  await context.setOffline(false);
  await expect(next).toBeEnabled();
  await expect(frame).toHaveCount(0);
});

test("scroll and cancelled touch gestures on the graph never start playback", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = async function () {};
  });
  await startCard(page);
  await page.locator(".sentence-section > summary").click();
  const graph = page.locator(".native-pitch-contour svg");
  await expect(graph).toBeVisible();
  await graph.scrollIntoViewIfNeeded();
  const box = (await graph.boundingBox())!;
  const pointer = {
    pointerId: 1,
    pointerType: "touch",
    button: 0,
    clientX: box.x + box.width / 2,
    clientY: box.y + 30,
  };
  await graph.dispatchEvent("pointerdown", pointer);
  await expect(
    page.getByRole("button", { name: "Play section", exact: true }),
  ).toBeVisible();
  await graph.dispatchEvent("pointermove", {
    ...pointer,
    clientY: pointer.clientY + 50,
  });
  await graph.dispatchEvent("pointerup", {
    ...pointer,
    clientY: pointer.clientY + 50,
  });
  await expect(
    page.getByRole("button", { name: "Play section", exact: true }),
  ).toBeVisible();
  await graph.dispatchEvent("pointerdown", pointer);
  await graph.dispatchEvent("pointercancel", pointer);
  await graph.dispatchEvent("pointerup", pointer);
  await expect(
    page.getByRole("button", { name: "Play section", exact: true }),
  ).toBeVisible();
});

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
      page.getByRole("button", { name: "Try speaking", exact: true }),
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
    await expect(result.locator(".score-comment")).not.toBeEmpty();
    const comment = await result.locator(".score-comment").innerText();
    await result.getByText("See the pitch comparison", { exact: true }).click();
    await expect(result.locator(".pitch-gap-note")).toBeHidden();
    await result.getByText("How scoring works", { exact: true }).click();
    await expect(result).toContainText(
      "too little shared pitch produces no score",
    );
    await expect(result).toContainText("does not check which words you said");
    await expect(result.locator(".score-comment")).toHaveText(comment);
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
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );
    // The card can reflow as the font loads. Measure both controls in
    // the same layout pass so a shared vertical shift is not a mismatch.
    const report = page.getByRole("button", {
      name: "Report an issue",
      exact: true,
    });
    const guide = page.getByRole("button", {
      name: "Help and sources",
      exact: true,
    });
    await expect(report).toBeVisible();
    await expect(guide).toBeVisible();
    const [flag, help] = await report
      .or(guide)
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getBoundingClientRect().toJSON()),
      );
    expect(
      Math.abs(flag.y + flag.height / 2 - (help.y + help.height / 2)),
    ).toBeLessThan(2);
    expect(help.x - flag.x - flag.width).toBeLessThan(10);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("the pitch graph seeks, drags both section bars, clamps keyboard edits, and loops the full selection after a scrub", async ({
  page,
  context,
}, testInfo) => {
  await page.addInitScript(() => {
    const state = window as typeof window & { played: HTMLAudioElement[] };
    state.played = [];
    HTMLMediaElement.prototype.play = async function () {
      if (
        this instanceof HTMLAudioElement &&
        this.dataset.name?.startsWith("lesson:")
      ) {
        // This test drives time explicitly. Real codec failures are covered by
        // the source-fallback regression, not by this simulated player.
        this.onerror = null;
        Object.defineProperty(this, "currentTime", {
          configurable: true,
          writable: true,
          value: this.currentTime,
        });
        state.played.push(this);
      }
    };
  });
  await startCard(page);
  await page.setViewportSize({ width: 390, height: 844 });
  if (testInfo.project.name === "offline") {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
  }
  await page.locator(".sentence-section > summary").click();
  const start = page.getByLabel("Sentence section start", { exact: true });
  const end = page.getByLabel("Sentence section end", { exact: true });
  await expect(start).toBeVisible();
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const graph = page.locator(".native-pitch-contour svg");
  await graph.scrollIntoViewIfNeeded();
  const box = (await graph.boundingBox())!;
  const duration = Number(await end.getAttribute("max"));
  const x = (fraction: number) =>
    box.x + (box.width * (100 + 510 * fraction)) / 650;
  const y = box.y + box.height * 0.45;
  await page.mouse.move(x(0), y);
  await page.mouse.down();
  await page.mouse.move(x(0.2), y, { steps: 5 });
  await page.mouse.up();
  expect(Number(await start.inputValue())).toBeCloseTo(duration * 0.2, 1);
  await page.mouse.move(x(1), y);
  await page.mouse.down();
  await page.mouse.move(x(0.8), y, { steps: 5 });
  await page.mouse.up();
  expect(Number(await end.inputValue())).toBeCloseTo(duration * 0.8, 1);
  await page.locator(".sentence-playback-controls").screenshot({
    path: `artifacts/${testInfo.project.name}-graph-section.png`,
  });
  await start.fill(String(duration));
  expect(Number(await start.inputValue())).toBeCloseTo(
    Number(await end.inputValue()) - 0.1,
    2,
  );
  await start.fill("0.3");
  await end.fill("0.9");
  await start.focus();
  await start.press("ArrowRight");
  await expect(start).toHaveValue("0.31");
  await page
    .getByRole("checkbox", { name: "Repeat section", exact: true })
    .check();
  // The graph's keyboard scrubber also works between closely spaced handles.
  await page
    .getByLabel("Sentence playback position", { exact: true })
    .fill("0.6");
  const time = () =>
    page.evaluate(
      () =>
        (window as typeof window & { played: HTMLAudioElement[] }).played.at(-1)
          ?.currentTime,
    );
  await expect.poll(time).toBeCloseTo(0.6, 1);
  await page.evaluate(() => {
    (window as typeof window & { played: HTMLAudioElement[] }).played.at(
      -1,
    )!.currentTime = 0.95;
  });
  await expect.poll(time).toBe(0.31);
  await page.evaluate(() =>
    window.dispatchEvent(new Event("hibiki-background")),
  );
  await expect(
    page.getByRole("button", { name: "Play section", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show meaning", exact: true }).click();
  await expect(
    page
      .locator(".card-back")
      .getByLabel("Sentence section start", { exact: true }),
  ).toHaveValue("0.31");
  await expect(
    page
      .locator(".card-back")
      .getByRole("checkbox", { name: "Repeat section", exact: true }),
  ).toBeChecked();
  await page
    .getByRole("button", { name: "Back to practice", exact: true })
    .click();
  await page.locator(".sentence-section > summary").click();
  // A normal replay opens the graph without section handles; dragging it seeks.
  await page
    .getByRole("button", { name: "Listen to native sentence", exact: true })
    .click();
  await expect(start).toHaveCount(0);
  await graph.scrollIntoViewIfNeeded();
  const seekBox = (await graph.boundingBox())!;
  await page.mouse.move(
    seekBox.x + seekBox.width * 0.4,
    seekBox.y + seekBox.height * 0.5,
  );
  await page.mouse.down();
  const beforeSeek = await time();
  await page.mouse.move(
    seekBox.x + seekBox.width * 0.6,
    seekBox.y + seekBox.height * 0.5,
    { steps: 4 },
  );
  expect(await time()).toBe(beforeSeek);
  await page.mouse.up();
  await expect.poll(time).toBeCloseTo(duration * ((0.6 * 650 - 100) / 510), 1);
});

test("Words and detailed practice use the same graph section controls", async ({
  page,
}) => {
  await startCard(page);
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();
  await page.getByRole("button", { name: "Words", exact: true }).click();
  await page.getByRole("button", { name: /^All words/ }).click();
  await page.locator(".collection-word-toggle").first().click();
  await page.locator(".sentence-section > summary").click();
  await expect(
    page.getByLabel("Sentence section start", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Sentence section start", { exact: true }).fill("0.2");
  await page
    .getByRole("button", { name: "Audio library", exact: true })
    .click();
  await page
    .locator(".library-card")
    .first()
    .getByRole("button", { name: "Practice", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Choose a section", exact: true })
    .click();
  await expect(
    page.getByLabel("Sentence section start", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Sentence section start", { exact: true }).fill("0.2");
  await page.getByLabel("Sentence section end", { exact: true }).fill("0.6");
  await expect(page.locator(".section-loop output")).toHaveText("0.2–0.6s");
  await expect(
    page.getByRole("button", { name: "Loop selection", exact: true }),
  ).toBeEnabled();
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
    await expect(page.locator(".card-prosody .pitch-plot")).toBeInViewport({
      ratio: 1,
    });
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

test("home stars, next words and weekly totals follow the selected language on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setupLegacyLearning(page);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(page.locator(".goal-stars svg")).toHaveCount(3);
  await expect(button("Browse words")).toBeInViewport({ ratio: 1 });
  await button("Start today’s session").click();
  await expect(
    page.getByRole("progressbar", { name: "Session progress" }),
  ).toHaveAttribute("aria-valuenow", "1");
  await button("Show meaning").click();
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(
    page.getByRole("progressbar", { name: "Session progress" }),
  ).toHaveAttribute("aria-valuenow", "2");
  await button("Save and exit").click();
  await expect(page.locator('.goal-stars svg[fill="var(--blue)"]')).toHaveCount(
    1,
  );
  await expect(page.locator(".session-preview")).toContainText("ありがとう");
  await button("Progress").click();
  await expect(page.locator(".review-ticket strong")).toHaveText("1");
  await expect(page.locator(".week li")).toHaveCount(7);
  await expect(page.locator('.week [aria-current="date"] b')).toHaveText("1");
  await page
    .getByRole("combobox", { name: "Practice language" })
    .selectOption("zh");
  await expect(page.locator(".review-ticket strong")).toHaveText("0");
  await expect(page.locator(".week .day-bar b")).toHaveCount(0);
  await button("Journal filters").click();
  await expect(page.locator(".library-selects select")).toHaveCount(2);
  await button("Words").click();
  await button("Word packs").click();
  await expect(page.locator(".pack-manager>summary")).toBeInViewport();
});
