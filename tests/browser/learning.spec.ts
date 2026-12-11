import { setupLegacyLearning } from "./helpers";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { frequencyPack } from "./helpers";

async function setup(page: Page) {
  await setupLegacyLearning(page);
  await expect(
    page.getByRole("button", { name: "Start today’s session", exact: true }),
  ).toBeVisible();
}
async function start(page: Page) {
  await setup(page);
  await page
    .getByRole("button", { name: "Start today’s session", exact: true })
    .click();
  await expect(page.locator(".card-word-front h2")).toHaveText("こんにちは");
}
async function compareAndReveal(
  page: Page,
  file = "public/audio/ja-context-greeting.wav",
) {
  await expect(page.locator(".sentence-practice")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Repeat sentence", exact: true }),
  ).toBeEnabled();
  await page
    .getByLabel("Import a sentence recording", { exact: true })
    .setInputFiles(file);
  await expect(
    page.getByRole("status", { name: "Delivery feedback", exact: true }),
  ).toContainText("100");
  await expect(page.locator(".card-back")).toHaveCount(0);
  await page.getByText("See the pitch comparison", { exact: true }).click();
  const chart = page.locator(".card-comparison .pitch-chart");
  await expect(chart.getByLabel("Pitch chart legend")).toContainText(
    "Native example",
  );
  await expect(chart.getByLabel("Pitch chart legend")).toContainText(
    "Your voice",
  );
  await expect(chart.locator('path[stroke="#b85d37"]')).not.toHaveAttribute(
    "stroke-dasharray",
  );
  const note = page.locator(".card-comparison .pitch-gap-note");
  await expect(note).toBeHidden();
  await page.getByText("How scoring works", { exact: true }).click();
  await expect(note).toContainText("Gaps mark pauses");
  await page.getByRole("button", { name: "Show meaning", exact: true }).click();
  await expect(page.locator(".card-back")).toBeVisible();
}
test("a card has human audio, native context, optional comparison, and four ratings", async ({
  page,
}) => {
  await start(page);
  await expect(page.locator(".quiz-choices")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Show meaning", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Listen to word", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Stop word audio", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Listen to native sentence", exact: true })
    .click();
  await compareAndReveal(page);
  await expect(page.locator(".card-back")).toContainText(
    "Hello, Mr. Matsushima, how are you?",
  );
  await expect(page.locator(".anki-ratings button")).toHaveCount(4);
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.locator(".card-word-front h2")).toHaveText("ありがとう");
  await compareAndReveal(page, "public/audio/ja-sentence-12210.wav");
  await page.getByRole("button", { name: /^Easy/ }).click();
  await expect(page.locator(".card-word-front h2")).toHaveText("本当");
  await expect(page.locator(".example-unavailable")).toHaveCount(0);
  await expect(page.locator(".sentence-practice")).toBeVisible();
  await page
    .getByRole("button", { name: "Listen to native sentence", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Stop sentence audio", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Reveal sentence", exact: true })
    .click();
  await expect(page.locator(".card-example-text")).toHaveText(
    "これは本当の話です。",
  );
  await page
    .getByRole("button", { name: "Listen to word", exact: true })
    .click();
  await page.getByRole("button", { name: "Show meaning", exact: true }).click();
  await expect(page.locator(".card-back")).toContainText("really / true");
  await page.getByRole("button", { name: /^Hard/ }).click();
  await expect(
    page.getByRole("heading", { name: "Daily goal complete.", exact: true }),
  ).toBeVisible();
  const state = await page.evaluate(async () =>
    (await import("/src/storage.ts")).loadLearning(),
  );
  expect(state.events.filter((e) => e.kind === "imitation")).toHaveLength(2);
  expect(state.events.filter((e) => e.kind === "comprehension")).toHaveLength(
    0,
  );
  expect(state.sessions).toHaveLength(1);
});

test("Mandarin replacement examples play in cards and vocabulary while reviews still save", async ({
  page,
}) => {
  await setup(page);
  await page
    .getByRole("group", { name: "Practice language", exact: true })
    .getByRole("button", { name: "Mandarin", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Start today’s session", exact: true })
    .click();
  await expect(page.locator(".card-word-front h2")).toHaveText("你");
  await page.getByRole("button", { name: "Show meaning", exact: true }).click();
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.locator(".card-word-front h2")).toHaveText("好");
  await expect(page.locator(".example-unavailable")).toHaveCount(0);
  await expect(page.locator(".sentence-practice")).toBeVisible();
  await page
    .getByRole("button", { name: "Listen to native sentence", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Listen to word", exact: true }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Show meaning", exact: true }).click();
  await expect(page.locator(".card-back")).toContainText("good");
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.locator(".card-word-front h2")).toHaveText("谢谢");
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();
  await page.getByRole("button", { name: "Words", exact: true }).click();
  await page.getByRole("button", { name: /^All words/ }).click();
  await page
    .locator(".collection-word-toggle")
    .filter({ has: page.getByText("好", { exact: true }) })
    .click();
  const word = page
    .locator(".collection-word")
    .filter({ has: page.getByText("好", { exact: true }) });
  await expect(word.locator(".example-unavailable")).toHaveCount(0);
  await expect(word.getByRole("button", { name: /^Listen to / })).toHaveCount(
    2,
  );
  const state = await page.evaluate(async () =>
    (await import("/src/storage.ts")).loadLearning(),
  );
  expect(
    state.events.some((e) => e.targetId === "zh-good" && e.kind === "recall"),
  ).toBe(true);
});
test("Japanese and Chinese keep separate paused cards and starter sets stay available", async ({
  page,
}) => {
  await start(page);
  await compareAndReveal(page);
  await page.getByRole("button", { name: /^Good/ }).click();
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();
  await page
    .getByRole("group", { name: "Practice language", exact: true })
    .getByRole("button", { name: "Mandarin", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Continue your session", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Words", exact: true }).click();
  await page.getByRole("button", { name: "Word sets", exact: true }).click();
  await page
    .getByRole("button", { name: "Study First connections", exact: true })
    .click();
  await expect(page.locator(".card-word-front h2")).toHaveText("你");
  await page
    .getByRole("button", { name: "Pitch / tone pattern", exact: true })
    .click();
  await expect(page.locator(".tone-context")).toContainText("nǐ → ní ↗");
  await compareAndReveal(page, "public/audio/zh-context-well-thanks.wav");
  await page.getByRole("button", { name: /^Good/ }).click();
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
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();
  await page
    .getByRole("group", { name: "Practice language", exact: true })
    .getByRole("button", { name: "Mandarin", exact: true })
    .click();
  await page.reload();
  await expect(page.locator(".card-word-front h2")).toHaveText("好");
  await expect(
    page
      .getByRole("group", { name: "Practice language", exact: true })
      .getByRole("button", { name: "Mandarin", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
test("failed card saves retain the revealed answer and retry without duplicate evidence", async ({
  page,
}) => {
  await start(page);
  await compareAndReveal(page);
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    let failed = false;
    IDBObjectStore.prototype.put = function (
      ...args: Parameters<IDBObjectStore["put"]>
    ) {
      if (this.name === "learning" && !failed) {
        failed = true;
        this.transaction.abort();
        throw new DOMException("Device is full", "QuotaExceededError");
      }
      return original.apply(this, args);
    };
  });
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.getByRole("alert")).toContainText("Progress was not saved");
  await expect(page.locator(".card-back")).toBeVisible();
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.locator(".card-word-front h2")).toHaveText("ありがとう");
  const state = await page.evaluate(async () =>
    (await import("/src/storage.ts")).loadLearning(),
  );
  expect(state.events.filter((e) => e.kind === "recall")).toHaveLength(1);
});
test("real recording cancellation releases the microphone and leaves the meaning hidden", async ({
  page,
}) => {
  await start(page);
  await page
    .getByRole("button", { name: "Repeat sentence", exact: true })
    .click();
  await page.getByRole("button", { name: /^Cancel ·/ }).click();
  await expect(
    page.getByRole("button", { name: "Repeat sentence", exact: true }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Show meaning", exact: true }),
  ).toBeEnabled();
  await expect(page.locator(".card-back")).toHaveCount(0);
});
test("backups retain both language sessions and reject invalid paused-session data atomically", async ({
  page,
}) => {
  await start(page);
  const result = await page.evaluate(async () => {
    const { loadLearning, saveLearning } = await import("/src/storage.ts");
    const { startLesson, activeSession } = await import("/src/learning.ts");
    const { exportBackup, importBackup } = await import("/src/backup.ts");
    const state = await loadLearning();
    await saveLearning(
      {
        ...startLesson(state, "zh-first-connections"),
        revision: state.revision + 1,
      },
      state.revision,
    );
    const backup = JSON.parse(await (await exportBackup([])).text());
    const before = await loadLearning();
    const bad = {
      ...backup,
      learning: {
        ...backup.learning,
        paused: { ja: { ...backup.learning.paused.ja, index: 999 } },
      },
    };
    let rejected = false;
    try {
      await importBackup(new File([JSON.stringify(bad)], "broken.json"), []);
    } catch {
      rejected = true;
    }
    const after = await loadLearning();
    await importBackup(new File([JSON.stringify(backup)], "valid.json"), []);
    const restored = await loadLearning();
    return {
      rejected,
      unchanged: JSON.stringify(before) === JSON.stringify(after),
      ja: activeSession(restored, "ja")?.id,
      zh: activeSession(restored, "zh")?.id,
    };
  });
  expect(result.rejected && result.unchanged).toBe(true);
  expect(result.ja).toBeTruthy();
  expect(result.zh).toBeTruthy();
  expect(result.ja).not.toBe(result.zh);
});
test("language treatments and prosody cards fit phones and pass accessibility checks", async ({
  page,
}) => {
  await setup(page);
  const japanese = await page
    .locator(".today-session .primary")
    .evaluate((e) => getComputedStyle(e).backgroundColor);
  await page
    .getByRole("group", { name: "Practice language", exact: true })
    .getByRole("button", { name: "Mandarin", exact: true })
    .click();
  const chinese = await page
    .locator(".today-session .primary")
    .evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(chinese).not.toBe(japanese);
  await page
    .getByRole("button", { name: "Start today’s session", exact: true })
    .click();
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    audit.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    ),
  ).toEqual([]);
});

test("a compact card can be reviewed without requesting the microphone", async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as any).microphoneRequests = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      (window as any).microphoneRequests++;
      throw new Error("Microphone access should be optional");
    };
  });
  await start(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".mobile-nav button")).toHaveCount(3);
  await expect(page.locator(".sentence-practice")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Repeat sentence", exact: true }),
  ).toBeInViewport();
  await expect(
    page.getByRole("button", { name: "Show meaning", exact: true }),
  ).toBeInViewport();
  const wordAudio = page.getByRole("button", {
    name: "Listen to word",
    exact: true,
  });
  await expect(wordAudio).toHaveText("");
  await expect(page.locator(".card-practice-step .card-prosody")).toHaveCount(
    1,
  );
  await page.getByRole("button", { name: "Show meaning", exact: true }).click();
  await expect(page.locator(".card-practice-step")).toBeHidden();
  await expect(page.locator(".card-word-meaning")).toHaveText("hello");
  for (const rating of ["Again", "Hard", "Good", "Easy"]) {
    const button = page.getByRole("button", { name: new RegExp(`^${rating}`) });
    await expect(button).toBeInViewport();
    await expect(button.locator("svg")).toHaveCount(0);
  }
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.locator(".card-word-front h2")).toHaveText("ありがとう");
  expect(await page.evaluate(() => (window as any).microphoneRequests)).toBe(0);
  const state = await page.evaluate(async () =>
    (await import("/src/storage.ts")).loadLearning(),
  );
  expect(
    state.events.filter((event) => event.kind === "imitation"),
  ).toHaveLength(0);
});

test("the daily goal celebrates Again ratings, waits for reviews, and resets tomorrow", async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 10, 26, 9) });
  await start(page);
  for (const rating of ["Again", "Again", "Good"]) {
    await page
      .getByRole("button", { name: "Show meaning", exact: true })
      .click();
    await page.getByRole("button", { name: new RegExp(`^${rating}`) }).click();
  }
  await expect(page.locator(".lesson-summary h2")).toHaveText(
    "Daily goal complete.",
  );
  await expect(page.locator(".lesson-summary")).toContainText(
    "Saved for review",
  );
  await page
    .getByRole("button", { name: "Back to learning", exact: true })
    .click();
  const today = page.locator(".today-session");
  await expect(today).toContainText("3 of 3 words practiced today");
  await expect(today).toContainText("Your next review is in 10 minutes");
  await expect(today.locator(".session-preview")).toHaveCount(0);
  await expect(today.locator(".primary")).toHaveCount(0);
  await page.reload();
  await expect(today.getByRole("heading")).toHaveText("Daily goal complete.");
  await expect(today.locator(".primary")).toHaveCount(0);
  await page.clock.fastForward(601000);
  await page
    .getByRole("button", { name: "Review 2 words", exact: true })
    .click();
  await expect(page.locator(".lesson-toolbar")).toContainText("Card 1 of 2");
  for (let i = 0; i < 2; i++) {
    await page
      .getByRole("button", { name: "Show meaning", exact: true })
      .click();
    await page.getByRole("button", { name: /^Good/ }).click();
  }
  await page
    .getByRole("button", { name: "Back to learning", exact: true })
    .click();
  await expect(today).toContainText("3 of 3 words practiced today");
  await expect(today.locator(".primary")).toHaveCount(0);
  await page.clock.fastForward(86400000);
  await expect(today).toContainText("0 of 3 words practiced today");
  await expect(
    page.getByRole("button", { name: "Start today’s session", exact: true }),
  ).toBeVisible();
});

test("each frequency expansion has playable native context and no fabricated isolated audio", async ({
  page,
}) => {
  await setup(page);
  for (const language of ["ja", "zh"]) {
    await page
      .getByRole("group", { name: "Practice language", exact: true })
      .getByRole("button", {
        name: language === "ja" ? "Japanese" : "Mandarin",
        exact: true,
      })
      .click();
    await page.getByRole("button", { name: "Words", exact: true }).click();
    await page
      .getByRole("button", { name: "Study Frequent words 1–10", exact: true })
      .click();
    const word = frequencyPack.words.find(
      (word) => word.language === language,
    )!;
    await expect(page.locator(".card-word-front h2")).toHaveText(word.text);
    await expect(
      page.getByRole("button", { name: "Listen to word", exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: "Listen to native sentence", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Stop sentence audio", exact: true }),
    ).toBeVisible();
    if (language === "ja") {
      const pattern = page.getByRole("button", {
        name: "Pitch / tone pattern",
        exact: true,
      });
      await expect(pattern).toHaveAttribute("aria-expanded", "true");
      await page
        .getByRole("button", { name: "Stop sentence audio", exact: true })
        .click();
      await expect(pattern).toHaveAttribute("aria-expanded", "false");
      await pattern.click();
      await expect(
        page.locator(".native-pitch-contour .pitch-chart"),
      ).toBeVisible();
    }
    await page
      .getByRole("button", { name: "Show meaning", exact: true })
      .click();
    await expect(page.locator(".card-back")).toContainText(word.meaning);
    await page.getByRole("button", { name: /^Good/ }).click();
    await page
      .getByRole("button", { name: "Save and exit", exact: true })
      .click();
  }
});

test("listening keeps sentence help hidden and playback opens then closes prosody", async ({
  page,
}) => {
  await start(page);
  await expect(
    page.locator(".card-example-text, .card-example-reading, .card-back"),
  ).toHaveCount(0);
  const pattern = page.getByRole("button", {
    name: "Pitch / tone pattern",
    exact: true,
  });
  await expect(pattern).toHaveAttribute("aria-expanded", "false");
  await page
    .getByRole("button", { name: "Listen to native sentence", exact: true })
    .click();
  await expect(pattern).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.locator(".card-example-text, .card-example-reading, .card-back"),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: "Listen to native sentence",
      exact: true,
    }),
  ).toBeVisible();
  await expect(pattern).toHaveAttribute("aria-expanded", "false");
  await pattern.click();
  await expect(page.locator(".native-pitch-contour")).toBeVisible();
  await page
    .getByRole("button", { name: "Reveal sentence", exact: true })
    .click();
  await expect(page.locator(".card-example-text")).toBeVisible();
  await expect(page.locator(".card-example-reading")).toBeVisible();
  await expect(page.locator(".card-back")).toHaveCount(0);
});

test("sentence pitch follows playback and resets for both languages", async ({
  page,
}) => {
  await setup(page);
  for (const language of ["Japanese", "Mandarin"]) {
    await page
      .getByRole("group", { name: "Practice language", exact: true })
      .getByRole("button", { name: language, exact: true })
      .click();
    await page
      .getByRole("button", { name: "Start today’s session", exact: true })
      .click();
    const contour = page.locator(".card-prosody .native-pitch-contour");
    const playhead = contour.locator(".pitch-playhead");
    // Analysis starts with the card, before the first playback.
    await expect(playhead).toBeAttached();
    const recordingDuration = await page.evaluate(async (language) => {
      const { bundledClips } = await import("/src/bundledAudio.ts");
      const { wordExampleById } = await import("/src/wordExamples.ts");
      const { decodeAudio } = await import("/src/audio.ts");
      const id = wordExampleById.get(
        language === "Japanese" ? "ja-hello" : "zh-you",
      );
      const clip = bundledClips.find((clip) => clip.id === id)!;
      return (await decodeAudio(await (await fetch(clip.url)).blob())).duration;
    }, language);
    // The axis covers the complete recording, including quiet edges that are
    // removed for voice comparison. This keeps playback and pitch aligned.
    await expect(contour.locator("svg > text").last()).toHaveText(
      `${recordingDuration.toFixed(1)}s`,
    );
    await page
      .getByRole("button", { name: "Listen to native sentence", exact: true })
      .click();
    await expect(contour).toBeVisible();
    await expect(page.locator(".word-prosody")).toHaveCount(0);
    await expect(playhead).toHaveAttribute("stroke", "#9b4b83");
    await expect
      .poll(async () => Number(await playhead.getAttribute("x1")))
      .toBeGreaterThan(110);
    await page
      .getByRole("button", { name: "Stop sentence audio", exact: true })
      .click();
    await expect(playhead).toHaveAttribute("x1", "100");
    await page
      .getByRole("button", { name: "Pitch / tone pattern", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Listen to native sentence", exact: true })
      .click();
    await expect
      .poll(async () => Number(await playhead.getAttribute("x1")))
      .toBeGreaterThan(110);
    await expect(
      page.getByRole("button", {
        name: "Listen to native sentence",
        exact: true,
      }),
    ).toBeVisible();
    await expect(playhead).toHaveAttribute("x1", "100");
    await expect(contour).toBeHidden();
    await page
      .getByRole("button", { name: "Pitch / tone pattern", exact: true })
      .click();
    await expect(contour).toBeVisible();
    await page
      .getByRole("button", { name: "Listen to word", exact: true })
      .click();
    await expect(contour).toBeHidden();
    await expect(page.locator(".word-prosody")).toBeVisible();
    await page
      .getByRole("button", { name: "Save and exit", exact: true })
      .click();
  }
});

test("session defaults can be disabled and preferences survive reload", async ({
  page,
}) => {
  await setupLegacyLearning(page, "some");
  await page.locator(".learning-preferences > summary").click();
  await expect(page.locator(".learning-preferences")).toContainText(
    "your starting level chooses which new words come first",
  );
  await page
    .getByRole("button", { name: "Start today’s session", exact: true })
    .click();
  await expect(page.locator(".sentence-practice")).toBeVisible();
  await page
    .getByRole("button", { name: "Reveal sentence", exact: true })
    .click();
  await expect(page.locator(".card-example-reading")).toBeHidden();
  await page.getByRole("button", { name: "Show reading", exact: true }).click();
  await expect(page.locator(".card-example-reading")).toBeVisible();
  await page.locator(".session-options > summary").click();
  await page
    .getByRole("checkbox", { name: "Show speaking practice", exact: true })
    .uncheck();
  await page
    .getByRole("checkbox", {
      name: "Show pitch / tone during playback",
      exact: true,
    })
    .uncheck();
  await page.reload();
  await expect(page.locator(".card-word-front h2")).toHaveText("こんにちは");
  await expect(page.locator(".sentence-practice")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Listen to native sentence", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Pitch / tone pattern", exact: true }),
  ).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "Show meaning", exact: true }).click();
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.locator(".card-word-front h2")).toHaveText("ありがとう");
});

test("quiet and clipped imports give actionable recording quality feedback", async ({
  page,
}) => {
  await start(page);
  const samples = 16000;
  const wav = (amplitude: number) => {
    const data = Buffer.alloc(44 + samples * 2);
    data.write("RIFF");
    data.writeUInt32LE(data.length - 8, 4);
    data.write("WAVEfmt ", 8);
    data.writeUInt32LE(16, 16);
    data.writeUInt16LE(1, 20);
    data.writeUInt16LE(1, 22);
    data.writeUInt32LE(16000, 24);
    data.writeUInt32LE(32000, 28);
    data.writeUInt16LE(2, 32);
    data.writeUInt16LE(16, 34);
    data.write("data", 36);
    data.writeUInt32LE(samples * 2, 40);
    for (let i = 0; i < samples; i++)
      data.writeInt16LE(
        Math.round(
          Math.max(
            -1,
            Math.min(1, amplitude * Math.sin((i * Math.PI * 2 * 180) / 16000)),
          ) * 32767,
        ),
        44 + i * 2,
      );
    return data;
  };
  await expect(
    page.getByRole("button", { name: "Repeat sentence", exact: true }),
  ).toBeEnabled();
  await page
    .getByLabel("Import a sentence recording", { exact: true })
    .setInputFiles({
      name: "quiet.wav",
      mimeType: "audio/wav",
      buffer: wav(0.001),
    });
  await expect(page.getByRole("alert")).toContainText("too quiet");
  await expect(
    page.getByText("Recording too quiet.", { exact: false }),
  ).toHaveCount(1);
  await expect(page.locator(".card-comparison")).toHaveCount(0);
  await page
    .getByLabel("Import a sentence recording", { exact: true })
    .setInputFiles({
      name: "clipped.wav",
      mimeType: "audio/wav",
      buffer: wav(1.8),
    });
  await expect(
    page.getByRole("status", { name: "Recording quality", exact: true }),
  ).toContainText("clipping");
});
