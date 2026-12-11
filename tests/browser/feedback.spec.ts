import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { openLibrary, setupLegacyLearning } from "./helpers";

const endpoint = "https://feedback.test/issues";

test("phone report fills the keyboard viewport and tapping its lower padding keeps the draft open", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await openReport(page);
  await page
    .getByLabel("Describe the issue", { exact: true })
    .fill("Keep this keyboard draft.");
  await page.setViewportSize({ width: 390, height: 400 });
  const dialog = page.getByRole("dialog");
  await expect
    .poll(async () => (await dialog.boundingBox())!.height)
    .toBeCloseTo(400, 0);
  const box = (await dialog.boundingBox())!;
  expect(box.y).toBeCloseTo(0, 0);
  await page.mouse.click(box.x + box.width - 8, box.y + box.height - 8);
  await expect(dialog).toBeVisible();
  await expect(
    page.getByLabel("Describe the issue", { exact: true }),
  ).toHaveValue("Keep this keyboard draft.");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(async () => (await dialog.boundingBox())!.height)
    .toBeCloseTo(844, 0);
});
async function openReport(page: Page) {
  await page
    .getByRole("button", { name: "Report an issue", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
}
async function startCard(page: Page, language: "ja" | "zh" = "ja") {
  await setupLegacyLearning(page);
  if (language === "zh")
    await page
      .getByRole("group", { name: "Practice language", exact: true })
      .getByRole("button", { name: "Mandarin", exact: true })
      .click();
  await page
    .getByRole("button", { name: "Start today’s session", exact: true })
    .click();
  await expect(page.locator(".card-word-front h2")).toBeVisible();
}

test("setup and all pages have accessible reporting with an accurate page context", async ({
  page,
}) => {
  await page.goto("/");
  await openReport(page);
  await expect(page.locator(".issue-target")).toHaveText(
    "Page: Learning setup",
  );
  const results = await new AxeBuilder({ page })
    .include("dialog")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await setupLegacyLearning(page);
  for (const name of ["Words", "Progress"] as const) {
    await page.getByRole("button", { name, exact: true }).click();
    await openReport(page);
    await expect(page.locator(".issue-target")).toHaveText(`Page: ${name}`);
    await page
      .getByRole("button", { name: "Close dialog", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Report an issue", exact: true }),
    ).toBeFocused();
  }
  await page
    .getByRole("button", { name: "Help and sources", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Report an issue on this page", exact: true })
    .click();
  await expect(page.locator(".issue-target")).toHaveText(
    "Page: Help and sources",
  );
});

for (const language of ["ja", "zh"] as const) {
  test(`${language} card submission includes the exact card and audio, with no account or recordings`, async ({
    page,
  }) => {
    await startCard(page, language);
    await openReport(page);
    const target = page.getByRole("dialog");
    await expect(target.locator(".issue-target")).toContainText(
      language === "ja" ? "こんにちは" : "你",
    );
    await page.getByLabel("What is the issue about?").selectOption("audio");
    await page
      .getByLabel("Describe the issue", { exact: true })
      .fill("This sentence sounds different from its displayed text.");
    let payload: any;
    await page.route(endpoint, async (route) => {
      payload = route.request().postDataJSON();
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        headers: { "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify({ number: 42, reportId: payload.id }),
      });
    });
    await page
      .getByRole("button", { name: "Submit issue", exact: true })
      .click();
    await expect(target.getByRole("status")).toContainText(
      "Issue #42 submitted",
    );
    expect(payload.context.word.id).toBe(
      language === "ja" ? "ja-hello" : "zh-you",
    );
    expect(payload.context.sentence.id).toBeTruthy();
    expect(payload.context.sentence.audio).toBeTruthy();
    expect(payload.context.wordAudio).toBeTruthy();
    expect(payload.context.setId).toBeTruthy();
    expect(payload.context.build).toMatch(/^[\da-f]{40}$/);
    expect(payload.context.language).toBe(language);
    expect(Object.keys(payload).sort()).toEqual([
      "category",
      "context",
      "createdAt",
      "description",
      "id",
    ]);
    expect(JSON.stringify(payload)).not.toMatch(
      /blob:|"email"|"recording"|"events"|"attempts"/,
    );
    const drafts = await page.evaluate(() =>
      Object.keys(localStorage).filter((key) =>
        key.startsWith("hibiki:issue-draft:"),
      ),
    );
    expect(drafts).toHaveLength(0);
  });
}

test("failed delivery preserves the draft across reloads and confirms success only after a receipt", async ({
  page,
}) => {
  await startCard(page);
  await openReport(page);
  await page.getByLabel("What is the issue about?").selectOption("meaning");
  await page.getByLabel("Describe the issue", { exact: true }).fill("音");
  await page.reload();
  await expect(page.locator(".card-word-front h2")).toBeVisible();
  await openReport(page);
  await expect(
    page.getByLabel("Describe the issue", { exact: true }),
  ).toHaveValue("音");
  await expect(page.getByLabel("What is the issue about?")).toHaveValue(
    "meaning",
  );
  await page
    .getByLabel("Describe the issue", { exact: true })
    .fill("The meaning seems incorrect for this sentence.");
  let count = 0;
  let originalId = "";
  await page.route(endpoint, async (route) => {
    const data = route.request().postDataJSON();
    count++;
    originalId ||= data.id;
    expect(data.id).toBe(originalId);
    await route.fulfill({
      status: count === 1 ? 503 : 201,
      contentType: "application/json",
      body: JSON.stringify({ number: 17, reportId: data.id }),
    });
  });
  await page.getByRole("button", { name: "Submit issue", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("couldn't accept");
  await expect(page.locator(".issue-success")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".card-word-front h2")).toBeVisible();
  await openReport(page);
  await expect(
    page.getByLabel("Describe the issue", { exact: true }),
  ).toHaveValue("The meaning seems incorrect for this sentence.");
  await expect(page.getByLabel("What is the issue about?")).toHaveValue(
    "meaning",
  );
  await page.getByRole("button", { name: "Submit issue", exact: true }).click();
  await expect(page.locator(".issue-success")).toContainText(
    "Issue #17 submitted",
  );
  expect(count).toBe(2);
});

test("offline drafts survive reloads and require an explicit submission after reconnecting", async ({
  page,
  context,
}, testInfo) => {
  await startCard(page);
  if (testInfo.project.name === "offline") {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  }
  await openReport(page);
  await page
    .getByLabel("Describe the issue", { exact: true })
    .fill("Please check this card's translation.");
  let count = 0;
  await page.route(endpoint, async (route) => {
    count++;
    const data = route.request().postDataJSON();
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ number: 18, reportId: data.id }),
    });
  });
  await context.setOffline(true);
  await expect(
    page.getByRole("button", { name: "Submit issue", exact: true }),
  ).toBeDisabled();
  await expect(page.locator(".issue-note")).toContainText("You're offline");
  if (testInfo.project.name === "offline") {
    await page.reload();
    await expect(page.locator(".card-word-front h2")).toBeVisible();
    await openReport(page);
    await expect(
      page.getByLabel("Describe the issue", { exact: true }),
    ).toHaveValue("Please check this card's translation.");
  }
  await context.setOffline(false);
  await expect(
    page.getByRole("button", { name: "Submit issue", exact: true }),
  ).toBeEnabled();
  expect(count).toBe(0);
  await page.getByRole("button", { name: "Submit issue", exact: true }).click();
  await expect(page.locator(".issue-success")).toContainText(
    "Issue #18 submitted",
  );
});

test("audio cards attach their own context and report form fits narrow screens", async ({
  page,
}) => {
  await setupLegacyLearning(page);
  await openLibrary(page);
  const first = page.locator(".library-card").first();
  const text = await first.locator("h2").innerText();
  await first.getByRole("button", { name: /^Report an issue with/ }).click();
  await expect(page.locator(".issue-target")).toHaveText(`Audio: ${text}`);
  await page.setViewportSize({ width: 320, height: 740 });
  const overflows = await page.evaluate(() => ({
    page: document.documentElement.scrollWidth > innerWidth,
    dialog:
      document.querySelector("dialog")!.scrollWidth >
      document.querySelector("dialog")!.clientWidth,
  }));
  expect(overflows).toEqual({ page: false, dialog: false });
  await page.screenshot({ path: "artifacts/feedback-mobile.png" });
});

test("blocked storage retains an in-memory draft and discloses the reload limitation", async ({
  page,
}) => {
  await startCard(page);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Full", "QuotaExceededError");
    };
  });
  await openReport(page);
  await page
    .getByLabel("Describe the issue", { exact: true })
    .fill("Please check this translation again.");
  await expect(page.locator(".issue-note")).toContainText(
    "Device storage is unavailable",
  );
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await openReport(page);
  await expect(
    page.getByLabel("Describe the issue", { exact: true }),
  ).toHaveValue("Please check this translation again.");
  await expect(page.locator(".issue-note")).toContainText(
    "Device storage is unavailable",
  );
});

test("a submission resists double clicks and dialog dismissal, and rejects a mismatched receipt", async ({
  page,
}) => {
  await startCard(page);
  await openReport(page);
  await page
    .getByLabel("Describe the issue", { exact: true })
    .fill("The audio appears to be for another sentence.");
  let requests = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(endpoint, async (route) => {
    requests++;
    await gate;
    const data = route.request().postDataJSON();
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        number: 99,
        reportId: requests === 1 ? "wrong-report" : data.id,
      }),
    });
  });
  const submit = page.getByRole("button", {
    name: "Submit issue",
    exact: true,
  });
  await submit.evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
  });
  await expect.poll(() => requests).toBe(1);
  await expect(
    page.getByRole("button", { name: "Close dialog", exact: true }),
  ).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  release();
  await expect(page.getByRole("alert")).toContainText(
    "Delivery couldn't be confirmed",
  );
  await expect(page.locator(".issue-success")).toHaveCount(0);
  await page.getByRole("button", { name: "Submit issue", exact: true }).click();
  await expect(page.locator(".issue-success")).toContainText(
    "Issue #99 submitted",
  );
  expect(requests).toBe(2);
});
