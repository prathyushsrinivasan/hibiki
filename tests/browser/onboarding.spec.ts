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

test("language-first setup downloads the chosen level and starts it with consistent playback controls", async ({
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
    page.getByRole("group", { name: "Practice language" }),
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

test("quiz advances after four of five, stops at a block, and offers an offline starter", async ({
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
  await page.getByRole("button", { name: /^Download/ }).click();
  await expect(page.locator(".pack-error")).toBeVisible();
  if (test.info().project.name === "offline") {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
  }
  await page
    .getByRole("button", { name: "Use bundled starter for now", exact: true })
    .click();
  await expect(page.locator(".card-word-front h2")).toHaveText("こんにちは");
  expect((await savedLearning(page)).onboarding.paths.ja).toMatchObject({
    packId: "ja-beginner-2",
    placement: "quiz",
    readingSupport: false,
  });
  await page.reload();
  await expect(page.locator(".card-word-front h2")).toHaveText("こんにちは");
});

test("adding a second language retains the first path and paused lesson", async ({
  page,
}) => {
  await chooseLanguage(page, "Mandarin");
  await readyForPack(page);
  await page
    .getByRole("button", { name: "Use bundled starter for now", exact: true })
    .click();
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
    .getByRole("group", { name: "Practice language", exact: true })
    .getByRole("button", { name: "Mandarin", exact: true })
    .click();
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
  await chooseLanguage(page);
  for (let stage = 0; stage < 6; stage++) {
    await page.locator(".stage-options > button").nth(stage).click();
    await readyForPack(page);
    await expect(page.getByRole("button", { name: /^Download/ })).toBeEnabled();
    await expect(page.locator(".pack-card")).toContainText("Optional download");
    await expect(
      page.getByRole("button", {
        name: "Use bundled starter for now",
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
