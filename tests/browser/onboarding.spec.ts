import { expectCatInFrame, setupLegacyLearning } from "./helpers";
import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import catalogue from "../../src/optional-pack-catalogue.json" with { type: "json" };

test("phone practice preferences use equal controls and readable label styling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await chooseLanguage(page);
  await page
    .getByRole("button", { name: "Continue with Beginner 1", exact: true })
    .click();
  const styles = await page
    .locator(".setup-toggles label")
    .evaluateAll((labels) =>
      labels.map((label) => {
        const input = label.querySelector("input")!;
        const box = input.getBoundingClientRect();
        const style = getComputedStyle(label);
        return {
          size: [box.width, box.height],
          font: style.fontSize,
          weight: style.fontWeight,
          height: label.getBoundingClientRect().height,
        };
      }),
    );
  expect(styles).toHaveLength(3);
  for (const style of styles) {
    expect(style.size).toEqual([20, 20]);
    expect(style.font).toBe(styles[0].font);
    expect(style.weight).toBe(styles[0].weight);
    expect(style.height).toBeGreaterThanOrEqual(44);
  }
  const checkboxes = page.locator(".setup-toggles input");
  for (let index = 0; index < 3; index++) {
    const checked = await checkboxes.nth(index).isChecked();
    await checkboxes.nth(index).click();
    expect(await checkboxes.nth(index).isChecked()).toBe(!checked);
  }
});

async function chooseLanguage(page: Page, language = "Japanese") {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Which language do you want to learn?",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .locator(".path-onboarding")
    .getByRole("button", { name: new RegExp(language) })
    .first()
    .click();
  await page
    .getByRole("button", { name: `Continue with ${language}`, exact: true })
    .click();
}
async function readyForPack(page: Page) {
  await page
    .getByRole("button", {
      name: /^Continue with (Beginner|Intermediate|Advanced)/,
    })
    .click();
  await page
    .getByRole("button", {
      name: "Continue to your starting pack",
      exact: true,
    })
    .click();
}
async function savedLearning(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("hibiki", 4);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<{
        onboarding: {
          languages: string[];
          paths: Record<
            string,
            { packId: string; placement: string; readingSupport: boolean }
          >;
        };
        active: { setId: string };
        paused?: Record<string, { setId: string }>;
        events: unknown[];
      }>((resolve, reject) => {
        const request = db
          .transaction("learning")
          .objectStore("learning")
          .get("profile");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  });
}

test("setup starts on Mandarin Beginner 2 with consistent playback controls", async ({
  page,
}) => {
  const pack = catalogue.packs.find((pack) => pack.id === "zh-beginner-2")!;
  await page.route("**/*.hibikipack", async (route) => {
    const filename = new URL(route.request().url()).pathname.split("/").pop()!;
    await route.fulfill({
      status: 200,
      contentType: "application/octet-stream",
      body: readFileSync(`artifacts/optional-packs/${filename}`),
    });
  });
  await chooseLanguage(page, "Mandarin");
  await expect(
    page.getByRole("combobox", { name: "Practice language" }),
  ).toHaveCount(0);
  await expect(page.locator(".path-onboarding")).not.toContainText(
    "MAKE YOURSELF AT HOME",
  );
  await page.getByRole("button", { name: /I know a little/ }).click();
  await page
    .getByRole("button", { name: "Continue with Beginner 2", exact: true })
    .click();
  await page
    .getByRole("checkbox", {
      name: "Show optional speaking practice",
      exact: true,
    })
    .uncheck();
  await page
    .getByRole("button", {
      name: "Continue to your starting pack",
      exact: true,
    })
    .click();
  await expect(page.locator(".pack-card")).toHaveCount(1);
  await page
    .getByRole("button", { name: `Download ${pack.title}`, exact: true })
    .click();
  await expect(page.getByRole("dialog", { name: "Card tour" })).toContainText(
    "1 of 5",
  );
  await page.getByRole("button", { name: "Skip tour" }).click();
  await expect(page.locator(".card-word-front h2")).toHaveText(
    pack.entries[0].word.text,
  );
  await expect(page.locator(".sentence-practice")).toHaveCount(0);
  await expect(page.locator(".card-sentence-hidden")).toContainText(
    "Listen first",
  );
  const wordIcon = await page
    .getByRole("button", { name: "Listen to word", exact: true })
    .locator("svg")
    .getAttribute("class");
  expect(
    await page
      .getByRole("button", { name: "Listen to native sentence", exact: true })
      .locator("svg")
      .getAttribute("class"),
  ).toBe(wordIcon);
  await page.getByRole("button", { name: "Show meaning", exact: true }).click();
  const replay = page
    .getByRole("region", { name: "Card meaning", exact: true })
    .getByRole("button", { name: "Listen to native sentence", exact: true });
  await expect(replay).toBeEnabled();
  if (await page.evaluate(() => typeof AudioContext !== "undefined")) {
    await replay.click();
    await expect(
      page.getByRole("button", { name: "Stop sentence audio", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Stop sentence audio", exact: true })
      .click();
  } else {
    // Windows WebKit cannot play installed Blob audio. Keep the UI/storage
    // assertions here; Chromium and production-offline exercise actual replay.
    test.info().annotations.push({
      type: "environment",
      description:
        "Installed audio replay requires physical Safari acceptance; this WebKit build has no Web Audio decoder.",
    });
  }
  const state = await savedLearning(page);
  expect(state.onboarding.languages).toEqual(["zh"]);
  expect(state.onboarding.paths.zh.packId).toBe(pack.id);
  expect(state.active.setId).toBe(pack.id);
  expect(state.events).toEqual([]);
  await page.reload();
  await expect(page.locator(".card-word-front h2")).toHaveText(
    pack.entries[0].word.text,
  );
  await expect(
    page.getByRole("button", {
      name: "Manage learning languages",
      exact: true,
    }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Manage learning languages",
      exact: true,
    }),
  ).toContainText("Mandarin");
  await page.getByRole("button", { name: "Words", exact: true }).click();
  const installedPack = page.getByRole("article", {
    name: `${pack.title} pack`,
    exact: true,
  });
  await expect(installedPack).toContainText("Available offline");
  await expect(
    installedPack.getByText("Install from file", { exact: true }),
  ).toHaveCount(0);
});

test("quiz placement survives a failed download and offline restart without falling back to Beginner 1", async ({
  page,
  context,
}) => {
  await chooseLanguage(page);
  await page.getByRole("button", { name: /Not sure/ }).click();
  const firstPack = catalogue.packs.find(
    (pack) => pack.id === "ja-beginner-1",
  )!;
  for (let index = 0; index < 5; index++) {
    if (index === 2) {
      await page
        .getByRole("button", { name: "I don’t know this word", exact: true })
        .click();
    } else {
      const text = await page
        .locator(".placement-word")
        .evaluate((element) => element.childNodes[0].textContent);
      const entry = firstPack.entries.find(
        (entry) => entry.word.text === text,
      )!;
      await page
        .getByRole("button", { name: entry.word.meaning, exact: true })
        .click();
    }
  }
  await expect(page.locator(".path-onboarding")).toContainText(
    "Beginner 2 · Question 1",
  );
  await page
    .getByRole("button", { name: "I don’t know this word", exact: true })
    .click();
  await page
    .getByRole("button", { name: "I don’t know this word", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Suggested starting point" }),
  ).toContainText("Beginner 2");
  await page
    .getByRole("button", {
      name: "Continue to your starting pack",
      exact: true,
    })
    .click();
  await page.route("**/*.hibikipack", (route) => route.abort());
  await page
    .getByRole("button", { name: "Download Beginner 2", exact: true })
    .click();
  await expect(page.locator(".pack-error")).toBeVisible();
  if (test.info().project.name === "offline") {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
  }
  await page
    .getByRole("button", { name: "Download later", exact: true })
    .click();
  await expect(page.locator(".today-session")).toContainText(
    "Download Beginner 2",
  );
  await expect(page.locator(".session-preview")).toHaveCount(0);
  expect((await savedLearning(page)).onboarding.paths.ja).toMatchObject({
    packId: "ja-beginner-2",
    placement: "quiz",
    readingSupport: false,
  });
  await page.reload();
  await expect(page.locator(".today-session")).toContainText(
    "Download Beginner 2",
  );
  await page.getByRole("button", { name: "Words", exact: true }).click();
  await expect(page.locator(".word-set-card")).toHaveCount(0);
  await page.getByRole("button", { name: /All words/ }).click();
  await expect(page.locator(".collection-word")).toHaveCount(0);
  await context.setOffline(false);
  await page.unroute("**/*.hibikipack");
  await page.route("**/*.hibikipack", (route) =>
    route.fulfill({
      path:
        "artifacts/optional-packs/" +
        new URL(route.request().url()).pathname.split("/").pop(),
    }),
  );
  await page.getByRole("button", { name: "Learn", exact: true }).click();
  await page
    .getByRole("button", { name: "Download Beginner 2", exact: true })
    .click();
  await expect(page.locator(".session-preview")).toContainText("友達");
});

test("changing levels keeps the saved starter out of the new preview until explicitly resumed", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await chooseLanguage(page);
  await readyForPack(page);
  await button("Use bundled starter for now").click();
  await button("Skip tour").click();
  await button("Save and exit").click();
  const saved = await savedLearning(page);
  await button("Manage learning languages").click();
  await button("Continue with Japanese").click();
  await page.getByRole("button", { name: /I want a challenge/ }).click();
  await readyForPack(page);
  await button("Download later").click();
  await expect(page.locator(".resume-notice")).toContainText("Advanced 2");
  await page.reload();
  await expect(button("Resume lesson")).toBeVisible();
  await expect(page.locator(".session-preview, .lesson")).toHaveCount(0);
  await button("Resume lesson").click();
  await expect(page.locator(".card-word-front h2")).toHaveText("こんにちは");
  expect((await savedLearning(page)).active).toEqual(saved.active);
  await button("Save and exit").click();
  await button("End session").click();
  await expect(button("Download Advanced 2")).toBeVisible();
});

test("adding a second language retains the first path and paused lesson", async ({
  page,
}) => {
  await chooseLanguage(page, "Mandarin");
  await readyForPack(page);
  await page
    .getByRole("button", { name: "Use bundled starter for now", exact: true })
    .click();
  await page.getByRole("button", { name: "Skip tour" }).click();
  await expect(page.locator(".lesson")).toBeVisible();
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Manage learning languages", exact: true })
    .click();
  await page
    .locator(".path-onboarding")
    .getByRole("button", { name: /Japanese/ })
    .first()
    .click();
  await page
    .getByRole("button", { name: "Continue with Japanese", exact: true })
    .click();
  await readyForPack(page);
  await page
    .getByRole("button", { name: "Use bundled starter for now", exact: true })
    .click();
  await expect(page.locator(".card-word-front h2")).toHaveText("こんにちは");
  const state = await savedLearning(page);
  expect(state.onboarding.languages).toEqual(["zh", "ja"]);
  expect(state.onboarding.paths.zh.packId).toBe("zh-beginner-1");
  expect(state.onboarding.paths.ja.packId).toBe("ja-beginner-1");
  expect(state.paused!.zh).toBeTruthy();
  await page
    .getByRole("combobox", { name: "Practice language", exact: true })
    .selectOption({ label: "Mandarin" });
  await page
    .getByRole("button", { name: "Continue your session", exact: true })
    .click();
  await expect(page.locator(".lesson")).toBeVisible();
});

test("setup supports narrow screens, keyboard focus, and accessible controls", async ({
  page,
}) => {
  await chooseLanguage(page);
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: `artifacts/onboarding-${test.info().project.name}.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: /Not sure/ }).click();
  await expect(
    page.getByRole("heading", {
      name: "Japanese vocabulary check",
      exact: true,
    }),
  ).toBeFocused();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("every starting level keeps downloads optional and explanations tucked away", async ({
  page,
}) => {
  test.slow(); // Six complete setup paths and 18 viewport changes on mobile WebKit.
  await chooseLanguage(page);
  for (let stage = 0; stage < 6; stage++) {
    await page.locator(".stage-options > button").nth(stage).click();
    await readyForPack(page);
    await expect(
      page.locator(".pack-card").getByRole("button", { name: /^Download/ }),
    ).toBeEnabled();
    await expect(page.locator(".pack-card")).toContainText("Optional download");
    await expect(
      page.getByRole("button", {
        name: stage === 0 ? "Use bundled starter for now" : "Download later",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.locator(".pack-card details")).not.toHaveAttribute(
      "open",
      "",
    );
    expect(
      (await page.locator(".path-onboarding").innerText()).split(/\s+/).length,
    ).toBeLessThan(45);
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    await page.getByText("Pack details", { exact: true }).click();
    await expect(page.getByLabel(/Install .* from file/)).toBeVisible();
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await page.getByRole("button", { name: "Back", exact: true }).click();
  }
});

test("the French cat follows today's words and previews all four poses independently", async ({
  page,
  context,
}, info) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  await expect(page.locator(".path-onboarding")).toBeVisible();
  if (info.project.name === "offline") {
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
    await page.reload();
  }
  await page.getByRole("button", { name: /^French/ }).click();
  await expect(page.locator(".onboarding-icon .french-cat")).toBeVisible();
  await button("Continue with French").click();
  await readyForPack(page);
  await button("Use bundled starter for now").click();
  await button("Skip tour").click();
  const cat = button("Meet the French cat");
  const drawing = cat.locator(".french-cat");
  for (const pose of ["greeting", "baguette", "thanks"]) {
    await button("Save and exit").click();
    await expect(drawing).toHaveAttribute("data-pose", pose);
    await expect(drawing).toBeInViewport();
    await button("Continue your session").click();
    await button("Show meaning").click();
    await page.getByRole("button", { name: /^Good/ }).click();
  }
  const heart = page.locator(".lesson-summary .cat-heart");
  await expect(heart).toHaveCSS("animation-name", "heart-pop");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(heart).toHaveCSS("animation-name", "none");
  await button("Back to learning").click();
  await expect(drawing).toHaveAttribute("data-pose", "lounge");
  await cat.click();
  const dialog = page.getByRole("dialog", { name: "French cat" });
  const preview = dialog.locator(".french-cat");
  await expect(preview).toHaveAttribute("data-pose", "lounge");
  await expect(dialog.locator(".curled-tail")).toHaveCSS(
    "animation-name",
    "none",
  );
  for (const pose of ["greeting", "baguette", "thanks", "lounge"]) {
    await button("Tap to switch poses").press("Enter");
    await expect(preview).toHaveAttribute("data-pose", pose);
    await expectCatInFrame(preview);
  }
  await button("Play animation").click();
  await button("Tap to switch poses").click();
  await expect(dialog.locator(".beret")).toHaveCSS(
    "animation-name",
    "beret-tip",
  );
  await button("Close dialog").click();
  await expect(drawing).toHaveAttribute("data-pose", "lounge");

  // The same three words cross halfway for five, but not for eight.
  await page.locator(".learning-preferences summary").click();
  for (const [goal, pose] of [
    ["5", "thanks"],
    ["8", "baguette"],
  ]) {
    await page.getByLabel("Daily word goal").selectOption(goal);
    await button("Save learning preferences").click();
    await expect(drawing).toHaveAttribute("data-pose", pose);
  }
  await button("Progress").click();
  await expect(page.locator(".review-ticket .french-cat")).toBeVisible();
  await page.clock.setFixedTime(new Date(Date.now() + 86400000));
  await page.reload();
  await button("Learn").click();
  await expect(drawing).toHaveAttribute("data-pose", "greeting");
});

test("French supports placement and an offline start and saves a spoken review", async ({
  page,
  context,
}, info) => {
  test.slow();
  await page.setViewportSize({ width: 320, height: 760 });
  await chooseLanguage(page, "French");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.getByRole("button", { name: /check my vocabulary/ }).click();
  await expect(page.locator(".placement-word")).toHaveAttribute("lang", "fr");
  await button("I don’t know this word").click();
  await button("I don’t know this word").click();
  await expect(page.locator(".path-onboarding")).toContainText(
    "Suggested starting point: Beginner 1 in French",
  );
  await button("Back").click();
  await button("Back").click();
  await button("Continue with French").click();
  if (info.project.name === "offline") {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
  }
  await readyForPack(page);
  await button("Use bundled starter for now").click();
  await button("Skip tour").click();
  const title = page.locator(".card-word-front h2");
  await expect(title).toHaveText("bonjour");
  await expect(title).toHaveAttribute("lang", "fr");
  await button("French pronunciation").click();
  await expect(page.locator(".word-prosody")).toContainText("nasal vowel");
  await button("Listen to word").click();
  await expect(button("Stop word audio")).toBeVisible();
  await button("Reveal sentence").click();
  await expect(page.locator(".card-example-text")).toHaveText(
    "Bien le bonjour !",
  );
  await expect(page.locator(".card-example-reading")).toContainText(
    "bohn-zhoor",
  );
  await button("Listen to native sentence").click();
  await expect(button("Stop sentence audio")).toBeVisible();
  await expect(button("Try speaking")).toBeEnabled();
  await page
    .getByLabel("Import a sentence recording")
    .setInputFiles("public/audio/fr-bonjour-context.wav");
  await expect(page.locator(".card-comparison")).toContainText("100");
  await button("Show meaning").click();
  await expect(page.locator(".card-back")).toContainText(
    "A very good day to you!",
  );
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(title).toHaveText("comment");
  await page.reload();
  await expect(title).toHaveText("comment");
  const state = await savedLearning(page);
  expect(state.onboarding.languages).toEqual(["fr"]);
  expect(state.onboarding.paths.fr.packId).toBe("fr-beginner-1");
  expect(state.events).toHaveLength(2);
  await button("Save and exit").click();
  await button("Words").click();
  await expect(page.locator(".word-set-card")).toHaveCount(17);
  await expect(page.locator(".pack-card")).toHaveCount(6);
  await page.getByRole("button", { name: /All words/ }).click();
  await page.getByLabel("Search your words").fill("bientot");
  await expect(page.locator(".collection-word")).toHaveCount(1);
  await expect(page.locator(".collection-word")).toContainText("bientôt");
  await button("Audio library").click();
  await expect(page.locator(".library-card")).toHaveCount(20);
  await page.getByLabel("Search audio").fill("ca va");
  await expect(page.locator(".library-card")).toHaveCount(2);
  await page
    .locator(".library-card")
    .first()
    .getByRole("button", { name: "Practice", exact: true })
    .click();
  await expect(page.locator(".language-notes")).toContainText(
    "Pronunciation and rhythm",
  );
  await expect(page.locator(".phrase-card")).toContainText("Français");
  await button("Progress").click();
  await button("Journal filters").click();
  await page.locator(".library-selects select").first().selectOption("fr");
  await expect(page.locator(".history-row")).toContainText("Bien le bonjour !");
});

test("French Advanced 2 starts with its own words and can be studied manually offline", async ({
  page,
  context,
}, info) => {
  const pack = catalogue.packs.find((item) => item.id === "fr-advanced-2")!;
  test.slow();
  await page.route("**/*.hibikipack", async (route) => {
    const file = new URL(route.request().url()).pathname.split("/").pop()!;
    expect([pack.filename, pack.compatibility.filename]).toContain(file);
    await route.fulfill({ path: "artifacts/optional-packs/" + file });
  });
  await chooseLanguage(page, "French");
  await page.getByRole("button", { name: /I want a challenge/ }).click();
  await readyForPack(page);
  await page
    .getByRole("button", { name: "Download Advanced 2", exact: true })
    .click();
  const front = page.locator(".card-word-front");
  await page.getByRole("button", { name: "Skip tour" }).click();
  await expect(front).toContainText("améliorer");
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();
  await page.getByRole("button", { name: "Words", exact: true }).click();
  await page.getByRole("button", { name: "End session", exact: true }).click();
  await expect(page.locator(".word-set-card")).toHaveCount(1);
  await page.getByRole("button", { name: /All words/ }).click();
  await expect(page.locator(".collection-word")).toHaveCount(
    pack.entries.length,
  );
  await page.getByRole("button", { name: "Word sets", exact: true }).click();
  await page
    .getByRole("button", { name: "Study Advanced 2", exact: true })
    .click();
  await expect(front).toContainText("améliorer");
  await expect(front).toContainText("ah-may-lyoh-ray");
  expect((await savedLearning(page)).active.setId).toBe(pack.id);
  if (info.project.name === "offline") {
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
  }
  await page.reload();
  await expect(front).toContainText("améliorer");
  await page
    .getByRole("button", { name: "Reveal sentence", exact: true })
    .click();
  await expect(page.locator(".card-example-reading")).toBeHidden();
  await page.getByRole("button", { name: "Show reading", exact: true }).click();
  await expect(page.locator(".card-example-reading")).toHaveText(
    pack.entries[0].clip.reading,
  );
  if (await page.evaluate(() => typeof AudioContext !== "undefined")) {
    await page
      .getByRole("button", { name: "Listen to native sentence", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Stop sentence audio", exact: true }),
    ).toBeVisible();
  } else {
    // Windows WebKit cannot play Blob audio. Exercise the decoded WAV after
    // reload by comparing the same sentence against its installed reference.
    const wav = pack.compatibility;
    const archive = readFileSync("artifacts/optional-packs/" + wav.filename);
    const file = wav.files.find((f) => f.id === pack.entries[0].clip.id)!;
    const offset = 12 + archive.readUInt32LE(8) + file.offset;
    await page.getByLabel("Import a sentence recording").setInputFiles({
      name: "sentence.wav",
      mimeType: "audio/wav",
      buffer: archive.subarray(offset, offset + file.bytes),
    });
    await expect(page.locator(".card-comparison")).toContainText("100");
  }
});

test("a two-language profile can add French and resume each language independently", async ({
  page,
}) => {
  test.slow();
  await setupLegacyLearning(page);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  for (const language of ["Japanese", "Mandarin"]) {
    await page
      .getByRole("combobox", { name: "Practice language" })
      .selectOption({ label: language });
    await button("Start today’s session").click();
    await button("Save and exit").click();
  }
  await button("Manage learning languages").click();
  await page
    .locator(".language-options")
    .getByRole("button", { name: /French/ })
    .click();
  await button("Continue with French").click();
  await readyForPack(page);
  await button("Use bundled starter for now").click();
  await expect(page.locator(".card-word-front h2")).toHaveText("bonjour");
  await page.reload();
  await expect(page.locator(".card-word-front h2")).toHaveText("bonjour");
  await expect(page.locator(".language-control option")).toHaveCount(3);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(() => new Promise(requestAnimationFrame));
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  for (const [lang, word] of [
    ["Japanese", "こんにちは"],
    ["Mandarin", "你"],
    ["French", "bonjour"],
  ]) {
    await page
      .getByRole("combobox", { name: "Practice language" })
      .selectOption({ label: lang });
    await expect(page.locator(".session-overview .french-cat")).toHaveCount(
      lang === "French" ? 1 : 0,
    );
    await button("Continue your session").click();
    await expect(page.locator(".card-word-front h2")).toHaveText(word);
  }
});

test("first card tour highlights real controls, previews ratings and replays without progress", async ({
  page,
  context,
}, info) => {
  test.slow();
  await page.setViewportSize({ width: 320, height: 650 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await chooseLanguage(page, "French");
  await readyForPack(page);
  if (info.project.name === "offline") {
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
  }
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.evaluate(() =>
    document.documentElement.style.setProperty("--safe-area-inset-top", "32px"),
  );
  await button("Use bundled starter for now").click();
  const tour = page.getByRole("dialog", { name: "Card tour" });
  await expect(tour.locator(".french-cat")).toBeVisible();
  const original = await savedLearning(page);
  for (const [index, title] of [
    "Hear the word",
    "Listen in context",
    "Follow the pitch",
    "Try speaking",
    "Check your guess",
    "Rate your recall",
  ].entries()) {
    await expect(tour.getByRole("heading")).toHaveText(title);
    if (index === 2) await page.setViewportSize({ width: 740, height: 360 });
    if (index === 3) await page.setViewportSize({ width: 320, height: 650 });
    await expect
      .poll(() =>
        tour.evaluate((node) => {
          const spot = node
              .querySelector(".tour-ring")!
              .getBoundingClientRect(),
            box = node.querySelector(".tour-panel")!.getBoundingClientRect();
          return (
            spot.width > 20 &&
            spot.height > 20 &&
            spot.top >= 32 &&
            box.top >= 32 &&
            spot.bottom <= innerHeight &&
            (box.top >= spot.bottom || box.bottom <= spot.top) &&
            box.left >= 0 &&
            box.right <= innerWidth &&
            box.bottom <= innerHeight
          );
        }),
      )
      .toBe(true);
    if (index === 0) {
      await button("Play audio").click();
      await expect(button("Stop audio")).toBeVisible();
    }
    if (index === 2) {
      await button("Back").click();
      await expect(tour).toContainText("Listen in context");
      await button("Next").click();
    }
    if (index === 5) await expect(page.locator(".anki-ratings")).toBeVisible();
    if (index === 4)
      await tour.getByRole("button", { name: "Show meaning" }).click();
    else await button(index === 5 ? "Finish" : "Next").click();
  }
  await expect(tour).toHaveCount(0);
  await expect(button("Show meaning")).toBeVisible();
  expect(await savedLearning(page)).toEqual(original);
  await page.reload();
  await expect(button("Show meaning")).toBeVisible();
  await expect(tour).toHaveCount(0);
  await button("Help and sources").click();
  await button("Replay card tour").click();
  await expect(tour).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tour).toHaveCount(0);
  expect(await savedLearning(page)).toEqual(original);
});
