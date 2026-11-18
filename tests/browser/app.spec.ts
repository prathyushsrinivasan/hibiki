import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { clipFile, importAttempt, ready, uploadClip, visit } from "./helpers";

test.beforeEach(async ({ page }) => {
  await visit(page);
});

test("unavailable database initialization can be retried without reloading", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = IDBFactory.prototype.open;
    let failed = false;
    IDBFactory.prototype.open = function (
      ...args: Parameters<IDBFactory["open"]>
    ) {
      if (!failed) {
        failed = true;
        throw new DOMException("Storage denied", "SecurityError");
      }
      return original.apply(this, args);
    };
  });
  await page.reload();
  const retry = page.getByRole("button", {
    name: "Retry storage",
    exact: true,
  });
  await expect(retry).toBeVisible();
  await retry.click();
  await expect(retry).toHaveCount(0);
  await ready(page);
  await importAttempt(page);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("read transactions reject if they abort after request success", async ({
  page,
}) => {
  await importAttempt(page);
  const messages = await page.evaluate(async () => {
    const { all, get } = await import("/src/storage.ts");
    const originalAll = IDBObjectStore.prototype.getAll,
      originalGet = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.getAll = function (
      ...args: Parameters<IDBObjectStore["getAll"]>
    ) {
      const request = originalAll.apply(this, args),
        tx = this.transaction;
      request.addEventListener("success", () => tx.abort());
      return request;
    };
    IDBObjectStore.prototype.get = function (
      ...args: Parameters<IDBObjectStore["get"]>
    ) {
      const request = originalGet.apply(this, args),
        tx = this.transaction;
      request.addEventListener("success", () => tx.abort());
      return request;
    };
    try {
      return await Promise.all(
        [all("attempts"), get("clips", "missing")].map((promise) =>
          promise.then(
            () => "incorrectly resolved",
            (error) => error.message,
          ),
        ),
      );
    } finally {
      IDBObjectStore.prototype.getAll = originalAll;
      IDBObjectStore.prototype.get = originalGet;
    }
  });
  expect(messages).toEqual([
    "Storage transaction was cancelled.",
    "Storage transaction was cancelled.",
  ]);
});

test("waveform handles support dragging and keyboard selection", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Add your audio", exact: true })
    .click();
  await page.locator(".file-drop input").setInputFiles(clipFile);
  const handle = page.getByRole("slider", {
    name: "Trim start handle",
    exact: true,
  });
  await expect(handle).toBeVisible();
  await handle.focus();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(page.getByLabel("Start (seconds)", { exact: true })).toHaveValue(
    "0.1",
  );
  const box = (await handle.boundingBox())!,
    visual = (await page.locator(".trim-visual").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    visual.x + visual.width * 0.25,
    box.y + box.height / 2,
    { steps: 5 },
  );
  await page.mouse.up();
  expect(
    Number(
      await page.getByLabel("Start (seconds)", { exact: true }).inputValue(),
    ),
  ).toBeGreaterThan(0.1);
  const accessibility = await new AxeBuilder({ page })
    .include(".modal")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    accessibility.violations.filter(
      (violation) =>
        violation.impact === "serious" || violation.impact === "critical",
    ),
  ).toEqual([]);
});

test("both languages include progressive sentences and replayable exchanges", async ({
  page,
}) => {
  await page.evaluate(() => {
    const original = HTMLMediaElement.prototype.play;
    (window as any).playedSections = [];
    HTMLMediaElement.prototype.play = function () {
      (window as any).playedSections.push(this.dataset.name);
      return original.call(this);
    };
  });
  for (const language of ["ja", "zh"]) {
    await page
      .getByLabel("Practice language", { exact: true })
      .selectOption(language);
    await ready(page);
    await page
      .getByRole("button", { name: "Audio library", exact: true })
      .click();
    await page.getByLabel("Search audio", { exact: true }).fill("exchange");
    await expect(page.locator(".library-card")).toHaveCount(1);
    await page
      .locator(".library-card")
      .getByRole("button", { name: "Practice", exact: true })
      .click();
    await ready(page);
    await page.locator(".language-notes summary").click();
    await expect(page.locator(".language-notes .syllable-button")).toHaveCount(
      2,
    );
    await page.locator(".language-notes .syllable-button").first().click();
    await expect
      .poll(() => page.evaluate(() => (window as any).playedSections.at(-1)))
      .toBe("turn-0");
    await expect(page.getByRole("alert")).toHaveCount(0);
  }
});

test("late microphone permission results cannot keep a cancelled stream alive", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["microphone"]);
  await page.evaluate(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    let calls = 0;
    (window as any).lateStreams = [];
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      const call = ++calls,
        stream = await original(constraints);
      (window as any).lateStreams.push(stream);
      if (call === 1) await new Promise((resolve) => setTimeout(resolve, 600));
      return stream;
    };
  });
  await page
    .getByRole("button", { name: "Start recording", exact: true })
    .click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page
    .getByRole("button", { name: "Start recording", exact: true })
    .click();
  await page.getByRole("button", { name: "Cancel (3)", exact: true }).waitFor();
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as any).lateStreams.map(
          (s: MediaStream) => s.getAudioTracks()[0].readyState,
        ),
      ),
    )
    .toEqual(["ended", "live"]);
  await page.getByRole("button", { name: /^Cancel \(/ }).click();
  await expect(
    page.getByRole("button", { name: "Start recording", exact: true }),
  ).toBeEnabled();
});

test("history audio URLs are released on stop and navigation", async ({
  page,
}) => {
  await importAttempt(page);
  await page.evaluate(() => {
    const create = URL.createObjectURL.bind(URL),
      revoke = URL.revokeObjectURL.bind(URL);
    (window as any).audioUrls = [];
    (window as any).revokedUrls = [];
    URL.createObjectURL = (blob) => {
      const url = create(blob);
      (window as any).audioUrls.push(url);
      return url;
    };
    URL.revokeObjectURL = (url) => {
      (window as any).revokedUrls.push(url);
      revoke(url);
    };
  });
  await page.getByRole("button", { name: "My progress", exact: true }).click();
  await page.getByRole("button", { name: /^Play attempt/ }).click();
  await expect
    .poll(() => page.evaluate(() => (window as any).audioUrls.length))
    .toBe(1);
  await page.getByRole("button", { name: /^Play attempt/ }).click();
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as any).revokedUrls.includes((window as any).audioUrls[0]),
      ),
    )
    .toBe(true);
  await page.getByRole("button", { name: /^Play attempt/ }).click();
  await expect
    .poll(() => page.evaluate(() => (window as any).audioUrls.length))
    .toBe(2);
  await page
    .getByRole("button", { name: "Audio library", exact: true })
    .click();
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as any).revokedUrls.includes((window as any).audioUrls[1]),
      ),
    )
    .toBe(true);
});

test("upload, settings, and guide dialogs meet serious accessibility checks", async ({
  page,
}) => {
  for (const name of [
    "Add your audio",
    "Practice settings",
    "About pitch comparison",
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    const results = await new AxeBuilder({ page })
      .include("dialog")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      results.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      ),
    ).toEqual([]);
    await page
      .getByRole("button", { name: "Close dialog", exact: true })
      .click();
  }
});

test("version-one recordings migrate without losing audio or pitch data", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  await page.goto(new URL("/icon.svg", baseURL!).href);
  await page.evaluate(async () => {
    const { decodeAudio, analyzeAudio } = await import("/src/audio.ts");
    const blob = await (await fetch("/audio/ja-hello.wav")).blob();
    const analysis = await analyzeAudio(await decodeAudio(blob));
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("hibiki", 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("clips", { keyPath: "id" });
        request.result.createObjectStore("attempts", { keyPath: "id" });
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result,
          tx = db.transaction(["clips", "attempts"], "readwrite");
        tx.objectStore("clips").put({
          id: "legacy-clip",
          language: "ja",
          text: "Legacy clip",
          reading: "",
          meaning: "",
          category: "Your collection",
          blob,
        });
        tx.objectStore("attempts").put({
          id: "legacy-take",
          clipId: "legacy-clip",
          clipText: "Legacy clip",
          language: "ja",
          date: Date.now(),
          blob,
          analysis,
          result: { overall: 100, pitch: 100, timing: 100, error: 0, pace: 1 },
        });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onabort = () => reject(tx.error);
      };
    });
  });
  await visit(page);
  await page.getByRole("button", { name: "My progress", exact: true }).click();
  await expect(page.locator(".history-row")).toHaveCount(1);
  await page.locator(".history-open").click();
  await ready(page);
  await expect(page.locator(".score-circle")).toContainText("100");
  expect(
    await page.evaluate(async () => {
      const storage = await import("/src/storage.ts");
      const clips = await storage.all("clips"),
        attempts = await storage.all("attempts");
      return (
        !clips[0].blob &&
        !attempts[0].blob &&
        attempts[0].analysis.points.length === 0
      );
    }),
  ).toBe(true);
  await context.close();
});

test("journal pages handle more than thirty recordings with equal timestamps", async ({
  page,
}) => {
  await page.evaluate(async () => {
    const { put } = await import("/src/storage.ts");
    const { decodeAudio, analyzeAudio } = await import("/src/audio.ts");
    const blob = await (await fetch("/audio/ja-hello.wav")).blob(),
      analysis = await analyzeAudio(await decodeAudio(blob)),
      date = Date.now();
    for (let i = 0; i < 63; i++)
      await put("attempts", {
        id: `page-${String(i).padStart(3, "0")}`,
        clipId: "ja-hello",
        clipText: "Page test",
        language: "ja",
        date,
        blob,
        analysis,
        result: { overall: 100, pitch: 100, timing: 100, error: 0, pace: 1 },
      });
  });
  await page.reload();
  await ready(page);
  await page.getByRole("button", { name: "My progress", exact: true }).click();
  await expect(page.locator(".history-row")).toHaveCount(30);
  await page
    .getByRole("button", { name: "Show 30 more recordings", exact: true })
    .click();
  await expect(page.locator(".history-row")).toHaveCount(60);
  await page
    .getByRole("button", { name: "Show 30 more recordings", exact: true })
    .click();
  await expect(page.locator(".history-row")).toHaveCount(63);
});
test("loop changes apply immediately, and stopping releases playback", async ({
  page,
}) => {
  await page.getByLabel("Playback speed", { exact: true }).selectOption("0.6");
  await page
    .getByRole("button", { name: "Play reference", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Loop reference audio", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Pause reference", exact: true }),
  ).toBeVisible();
  await page.waitForTimeout(2200);
  await expect(
    page.getByRole("button", { name: "Pause reference", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Loop reference audio", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Play reference", exact: true }),
  ).toBeVisible();
});
test("exact audio scores 100 and history can be reopened and overlaid", async ({
  page,
}) => {
  await importAttempt(page);
  await expect(page.locator(".score-circle")).toContainText("100");
  await expect(
    page.getByText("Attempt saved on this device.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "My progress", exact: true }).click();
  await expect(page.locator(".history-row")).toHaveCount(1);
  await page.locator(".history-open").click();
  await ready(page);
  await expect(page.locator(".result-card")).toBeVisible();
  await page.getByLabel("Past attempt overlay").selectOption({ index: 1 });
  await expect(page.locator(".pitch-chart path")).toHaveCount(3);
  await page.reload();
  await ready(page);
  await page.getByRole("button", { name: "My progress", exact: true }).click();
  await expect(page.locator(".history-row")).toHaveCount(1);
});
test("failed writes stay visibly unsaved, retry saves without duplicating", async ({
  page,
}) => {
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    (window as any).restorePut = () => {
      IDBObjectStore.prototype.put = original;
    };
    IDBObjectStore.prototype.put = function (
      ...args: Parameters<IDBObjectStore["put"]>
    ) {
      if (this.name === "attempts")
        throw new DOMException("Simulated full storage", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  await importAttempt(page);
  await expect(page.getByRole("alert")).toContainText("unsaved");
  await expect(page.locator(".daily-card")).toContainText("0 of 5");
  await page.getByRole("button", { name: "My progress", exact: true }).click();
  await expect(page.locator(".history-panel .aside-title")).toContainText(
    "0 saved recordings",
  );
  await expect(page.locator(".history-row")).toContainText("Unsaved");
  await expect(page.locator(".trend-card").first()).toContainText(
    "0 attempts this week",
  );
  await expect(page.locator(".progress-stats")).toContainText("0.0");
  // Restore triggers a storage refresh; session-only takes must survive it.
  await page
    .getByRole("button", { name: "Practice settings", exact: true })
    .click();
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .locator('input[type=file][accept="application/json,.json"]')
    .setInputFiles({
      name: "empty.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({ app: "hibiki", format: 1, clips: [], attempts: [] }),
      ),
    });
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Restored 0 clips and 0 recordings" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await expect(page.locator(".history-row")).toContainText("Unsaved");
  await page.evaluate(() => (window as any).restorePut());
  await page.getByRole("button", { name: "Retry save", exact: true }).click();
  await expect(page.locator(".history-panel .aside-title")).toContainText(
    "1 saved recordings",
  );
  await expect(page.locator(".history-row")).toHaveCount(1);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Practice studio", exact: true })
    .click();
  await expect(page.locator(".daily-card")).toContainText("1 of 5");
});
test("microphone countdown cancellation stops tracks and a fresh recording works", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["microphone"]);
  await page.evaluate(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    (window as any).streams = [];
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      const stream = await original(constraints);
      (window as any).streams.push(stream);
      return stream;
    };
  });
  await page
    .getByRole("button", { name: "Start recording", exact: true })
    .click();
  await page.getByRole("button", { name: "Cancel (3)", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Start recording", exact: true }),
  ).toBeEnabled();
  expect(
    await page.evaluate(() =>
      (window as any).streams.every((s: MediaStream) =>
        s.getTracks().every((t) => t.readyState === "ended"),
      ),
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Start recording", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Stop recording", exact: true })
    .waitFor();
  await page.waitForTimeout(1200);
  await page
    .getByRole("button", { name: "Stop recording", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Record again", exact: true }),
  ).toBeEnabled();
  await expect(page.getByRole("alert")).toHaveCount(0);
});
test("import, favorite, edit metadata, and re-trim preserve the original", async ({
  page,
}) => {
  await uploadClip(page);
  await page
    .getByRole("button", { name: "Audio library", exact: true })
    .click();
  await page.getByRole("button", { name: "My uploads", exact: true }).click();
  await page
    .getByRole("button", { name: "Favorite My practice clip", exact: true })
    .click();
  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  await expect(page.locator(".library-card")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Edit My practice clip", exact: true })
    .click();
  await page
    .getByLabel("Phrase or title", { exact: false })
    .fill("Renamed clip");
  await page.getByLabel("Tags", { exact: true }).fill("travel, greeting");
  await page.getByLabel("Difficulty", { exact: true }).selectOption("Advanced");
  await page
    .getByRole("button", { name: "Save clip changes", exact: true })
    .click();
  await ready(page);
  await page
    .getByRole("button", { name: "Audio library", exact: true })
    .click();
  await page.getByRole("button", { name: "My uploads", exact: true }).click();
  await page
    .getByRole("button", { name: "Edit Renamed clip", exact: true })
    .click();
  await expect(page.getByLabel("Tags", { exact: true })).toHaveValue(
    "travel, greeting",
  );
  await expect(page.getByLabel("Difficulty", { exact: true })).toHaveValue(
    "Advanced",
  );
  await expect(
    page.getByLabel("Selection start", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Start (seconds)", { exact: true }).fill("0.1");
  await page
    .getByRole("button", { name: "Save as a new passage", exact: true })
    .click();
  await ready(page);
  await page
    .getByRole("button", { name: "Audio library", exact: true })
    .click();
  await page.getByRole("button", { name: "My uploads", exact: true }).click();
  await expect(page.locator(".library-card")).toHaveCount(2);
});
test("clip deletion is confirmed and rolls back when a related delete aborts", async ({
  page,
}) => {
  await uploadClip(page);
  await importAttempt(page);
  await page
    .getByRole("button", { name: "Audio library", exact: true })
    .click();
  await page.getByRole("button", { name: "My uploads", exact: true }).click();
  page.once("dialog", (d) => d.dismiss());
  await page
    .getByRole("button", {
      name: "Delete My practice clip and its attempts",
      exact: true,
    })
    .click();
  await expect(page.locator(".library-card")).toHaveCount(1);
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.delete;
    (window as any).restoreDelete = () => {
      IDBObjectStore.prototype.delete = original;
    };
    IDBObjectStore.prototype.delete = function (key) {
      if (this.name === "recordings") {
        this.transaction.abort();
        throw new Error("Injected deletion failure");
      }
      return original.call(this, key);
    };
  });
  page.once("dialog", (d) => d.accept());
  await page
    .getByRole("button", {
      name: "Delete My practice clip and its attempts",
      exact: true,
    })
    .click();
  await expect(page.getByRole("alert")).toContainText("Unable to delete");
  await page.reload();
  await page.getByRole("button", { name: "My uploads", exact: true }).click();
  await expect(page.locator(".library-card")).toHaveCount(1);
  await page.getByRole("button", { name: "My progress", exact: true }).click();
  await expect(page.locator(".history-row")).toHaveCount(1);
});
test("backup round-trip restores clips, audio and attempts into an empty device", async ({
  page,
  browser,
}) => {
  await uploadClip(page);
  await importAttempt(page);
  const backup = await page.evaluate(async () => {
    const { exportBackup } = await import("/src/backup.ts");
    return await (await exportBackup([])).text();
  });
  const fresh = await browser.newPage();
  await visit(fresh);
  await fresh
    .getByRole("button", { name: "Practice settings", exact: true })
    .click();
  fresh.once("dialog", (d) => d.accept());
  await fresh
    .locator('input[type=file][accept="application/json,.json"]')
    .setInputFiles({
      name: "backup.json",
      mimeType: "application/json",
      buffer: Buffer.from(backup),
    });
  await expect(
    fresh
      .getByRole("status")
      .filter({ hasText: "Restored 1 clips and 1 recordings" }),
  ).toBeVisible();
  await fresh
    .getByRole("button", { name: "Close dialog", exact: true })
    .click();
  await fresh.getByRole("button", { name: "My progress", exact: true }).click();
  await expect(fresh.locator(".history-row")).toHaveCount(1);
  await fresh.locator(".history-open").click();
  await ready(fresh);
  await expect(fresh.locator(".score-circle")).toContainText("100");
  await fresh.close();
});
test("malformed backups cannot replace existing material", async ({ page }) => {
  await page
    .getByRole("button", { name: "Practice settings", exact: true })
    .click();
  page.once("dialog", (d) => d.accept());
  await page
    .locator('input[type=file][accept="application/json,.json"]')
    .setInputFiles({
      name: "broken.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        '{"app":"hibiki","format":1,"clips":[{"id":"ja-hello"}],"attempts":[]}',
      ),
    });
  await expect(
    page.getByRole("status").filter({ hasText: "cannot replace a built-in" }),
  ).toBeVisible();
});
test("goals and chart settings persist, review queue advances", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Practice settings", exact: true })
    .click();
  await page.getByLabel("Goal", { exact: true }).fill("10");
  await page.getByLabel("Measure", { exact: true }).selectOption("minutes");
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await page.getByLabel("Absolute Hz", { exact: true }).check();
  await page.reload();
  await ready(page);
  await expect(page.getByLabel("Absolute Hz", { exact: true })).toBeChecked();
  await expect(page.locator(".daily-card")).toContainText("10 daily minutes");
  await page.getByRole("button", { name: "Start review", exact: true }).click();
  await expect(page.locator(".review-session")).toContainText("Review 1 of");
  await ready(page);
  await page.getByRole("button", { name: "Next phrase", exact: true }).click();
  await expect(page.locator(".review-session")).toContainText("Review 2 of");
  await page
    .getByLabel("Practice language", { exact: true })
    .selectOption("zh");
  await ready(page);
  await expect(
    page.getByRole("button", { name: "Start review", exact: true }),
  ).toBeVisible();
});
test("dialog focus stays inside, returns on Escape, and views have no serious accessibility violations", async ({
  page,
}) => {
  for (const name of ["Practice studio", "Audio library", "My progress"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(
      page.locator(
        name === "Practice studio"
          ? ".studio-grid"
          : name === "Audio library"
            ? ".library-toolbar"
            : ".progress-stats",
      ),
    ).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      results.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      ),
    ).toEqual([]);
  }
  const settings = page.getByRole("button", {
    name: "Practice settings",
    exact: true,
  });
  await settings.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Shift+Tab");
  expect(await dialog.evaluate((e) => e.contains(document.activeElement))).toBe(
    true,
  );
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(settings).toBeFocused();
});
