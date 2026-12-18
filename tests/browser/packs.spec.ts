import { setupLegacyLearning } from "./helpers";
import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import catalogue from "../../src/optional-pack-catalogue.json" with { type: "json" };
import type { LearningState } from "../../src/learning";

async function savedLearning(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("hibiki", 4);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<LearningState>((resolve, reject) => {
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

async function showMeaning(page: Page) {
  const proceed = page.getByRole("button", {
    name: "Show meaning",
    exact: true,
  });
  await expect(proceed).toBeVisible();
  // The first CJK card can start a font download and change the button's position.
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await proceed.click();
  await expect(
    page.getByRole("region", { name: "Card meaning", exact: true }),
  ).toBeVisible();
}

async function openPacks(page: Page) {
  await setupLegacyLearning(page);
  await page.getByRole("button", { name: "Words", exact: true }).click();
  await expect(page.locator(".pack-card:not(.theme-pack)")).toHaveCount(6);
  await expect(page.locator(".theme-pack")).toHaveCount(2);
  await expect(
    page.locator(".pack-card > p").filter({ hasText: /^40 words/ }),
  ).toHaveCount(6);
}
const packFile = (filename: string) => `artifacts/optional-packs/${filename}`;
const edition = (pack: (typeof catalogue.packs)[number]) =>
  test.info().project.name === "webkit-mobile"
    ? { ...pack, ...pack.compatibility }
    : pack;
const language = async (page: Page, name: string) =>
  page
    .getByRole("combobox", { name: "Practice language", exact: true })
    .selectOption({ label: name });

test("word sets preview three words and expand independently", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openPacks(page);
  if (testInfo.project.name === "offline") {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.context().setOffline(true);
    await page.reload();
  }
  const cards = page.locator(".word-set-card");
  const starter = cards.filter({ hasText: "Small connections" });
  await expect(starter.locator(".word-preview span")).toHaveText([
    "こんにちは",
    "ありがとう",
    "本当",
  ]);
  await expect(starter.locator(".word-preview button")).toHaveCount(0);

  const card = cards.filter({ hasText: "Frequent words 1–10" });
  const words = card.locator(".word-preview span");
  const toggle = card.locator(".word-preview button");
  await expect(words).toHaveCount(3);
  await expect(toggle).toHaveText("+7 more");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(words).toHaveCount(10);
  await expect(
    cards
      .filter({ hasText: "Frequent words 11–20" })
      .locator(".word-preview span"),
  ).toHaveCount(3);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(words).toHaveCount(3);
});

test("the cleaner Intermediate 1 sentence and corrected month reading work offline with stable reviews", async ({
  page,
  context,
}, testInfo) => {
  const pack = {
    ...catalogue.packs.find((pack) => pack.id === "ja-intermediate-1")!,
  };
  const wav = { ...pack, ...pack.compatibility };
  const file = readFileSync(packFile(wav.filename));
  const length = file.readUInt32LE(8);
  const audio = wav.files.find(
    (file) => file.id === "ja-lex-15d208d1b4c9-sentence",
  )!;
  const recording = file.subarray(
    12 + length + audio.offset,
    12 + length + audio.offset + audio.bytes,
  );
  await openPacks(page);
  await page
    .getByLabel("Install Intermediate 1 from file", { exact: true })
    .setInputFiles(packFile(wav.filename));
  await expect(
    page.getByRole("article", { name: "Intermediate 1 pack", exact: true }),
  ).toContainText("Available offline");
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("hibiki", 4);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("learning", "readwrite");
      const store = tx.objectStore("learning");
      const request = store.get("profile");
      request.onsuccess = () =>
        store.put({
          ...request.result,
          revision: request.result.revision + 1,
          active: {
            id: "feedback-card",
            setId: "ja-intermediate-1",
            startedAt: Date.now(),
            index: 0,
            steps: ["ja-lex-15d208d1b4c9", "ja-lex-ab2b1fa8a68b"].map(
              (targetId) => ({ kind: "card", targetId }),
            ),
          },
        });
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  });
  if (testInfo.project.name === "offline") {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
  }
  await page.reload();
  await page.getByRole("button", { name: "Learn", exact: true }).click();
  await expect(page.locator(".card-word-front h2")).toHaveText("生活");
  await page
    .getByRole("button", { name: "Reveal sentence", exact: true })
    .click();
  await expect(page.locator(".card-example-text")).toHaveText(
    "ドイツでの生活はどう？",
  );
  await expect(
    page.getByRole("button", { name: "Try speaking", exact: true }),
  ).toBeEnabled();
  await page
    .getByLabel("Import a sentence recording", { exact: true })
    .setInputFiles({
      name: "seikatsu.wav",
      mimeType: "audio/wav",
      buffer: recording,
    });
  await expect(page.locator(".comparison-score strong")).toHaveText("100%");
  await showMeaning(page);
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.locator(".card-word-front h2")).toHaveText("決める");
  await page
    .getByRole("button", { name: "Reveal sentence", exact: true })
    .click();
  await expect(page.locator(".card-example-reading")).toContainText(
    "hachigatsu",
  );
  expect(
    (await savedLearning(page)).events.some(
      (event) =>
        event.targetId === "ja-lex-15d208d1b4c9" && event.rating === "good",
    ),
  ).toBe(true);
});

test("the additional words in each language have playable word and sentence audio and save reviews", async ({
  page,
}) => {
  await openPacks(page);
  for (const lang of ["ja", "zh"] as const) {
    await language(page, lang === "ja" ? "Japanese" : "Mandarin");
    const pack = edition(
      catalogue.packs.find((item) => item.id === `${lang}-beginner-1`)!,
    );
    await page
      .getByLabel(`Install ${pack.title} from file`, { exact: true })
      .setInputFiles(packFile(pack.filename));
    await expect(
      page
        .getByRole("article", { name: `${pack.title} pack`, exact: true })
        .getByText("Available offline", { exact: true }),
    ).toBeVisible();
    await page.evaluate(async (pack) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("hibiki", 4);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const now = Date.now();
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction("learning", "readwrite");
          const store = tx.objectStore("learning");
          const request = store.get("profile");
          request.onsuccess = () => {
            const state = request.result as LearningState;
            store.put({
              ...state,
              revision: state.revision + 1,
              events: [
                ...state.events,
                ...pack.entries.slice(0, 20).map((entry, index) => ({
                  id: `previous-${pack.id}-${index}`,
                  sessionId: `previous-${pack.id}`,
                  setId: pack.id,
                  targetId: entry.word.id,
                  targetType: "word" as const,
                  kind: "recall" as const,
                  outcome: "correct" as const,
                  source: "self" as const,
                  date: now,
                  rating: "good" as const,
                })),
              ],
            });
          };
          tx.oncomplete = () => resolve();
          tx.onabort = () => reject(tx.error);
          tx.onerror = () => reject(tx.error);
        });
      } finally {
        db.close();
      }
    }, pack);
    await page.reload();
    const card = page.locator(".word-set-card").filter({
      has: page.getByRole("heading", { name: pack.title, exact: true }),
    });
    await expect(card).toContainText("40 words");
    await card
      .getByRole("button", { name: `Study ${pack.title}`, exact: true })
      .click();
    const added = pack.entries[20];
    await expect(page.locator(".card-word-front h2")).toHaveText(
      added.word.text,
    );
    const playbackAvailable = await page.evaluate(
      () => typeof AudioContext !== "undefined",
    );
    for (const [listen, stop] of [
      ["Listen to word", "Stop word audio"],
      ["Listen to native sentence", "Stop sentence audio"],
    ]) {
      const button = page.getByRole("button", { name: listen, exact: true });
      await expect(button).toBeEnabled();
      if (playbackAvailable) {
        await button.click();
        await expect(
          page.getByRole("button", { name: stop, exact: true }),
        ).toBeVisible();
      }
    }
    await showMeaning(page);
    await expect(page.locator(".card-back")).toContainText(added.clip.meaning);
    await page.getByRole("button", { name: /^Good/ }).click();
    await page
      .getByRole("button", { name: "Save and exit", exact: true })
      .click();
    const reviewed = (await savedLearning(page)).events.map(
      (event) => event.targetId,
    );
    expect(reviewed).toContain(added.word.id);
    await page.getByRole("button", { name: "Words", exact: true }).click();
  }
});

test("all optional packs install without growing the bundled library, survive offline reload, and play full advanced sentences", async ({
  page,
  context,
}) => {
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await openPacks(page);
  for (const lang of ["ja", "zh"] as const) {
    if (lang === "zh") await language(page, "Mandarin");
    for (const pack of catalogue.packs.filter(
      (pack) =>
        pack.language === lang &&
        (test.info().project.name !== "webkit-mobile" ||
          pack.level === "advanced-2"),
    )) {
      await expect(
        page.getByLabel(`Install ${pack.title} from file`, { exact: true }),
      ).toBeEnabled();
      await page
        .getByLabel(`Install ${pack.title} from file`, { exact: true })
        .setInputFiles(packFile(edition(pack).filename));
      await expect(
        page
          .getByRole("article", { name: `${pack.title} pack`, exact: true })
          .getByText("Available offline", { exact: true }),
      ).toBeVisible();
    }
    await expect(
      page.locator(".word-set-card").filter({
        has: page.getByRole("heading", { name: "Advanced 2", exact: true }),
      }),
    ).toBeVisible();
  }
  // Installed archives live independently from the service-worker shell.
  if (await page.evaluate(() => "serviceWorker" in navigator)) {
    const ready = await page.evaluate(() =>
      navigator.serviceWorker.getRegistration().then((r) => !!r),
    );
    if (ready) {
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    }
  }
  if (test.info().project.name === "offline") await context.setOffline(true);
  // Development servers cannot reload offline; production proves offline startup.
  if (test.info().project.name === "offline") await page.reload();
  else await page.getByRole("button", { name: "Learn", exact: true }).click();
  await page.getByRole("button", { name: "Words", exact: true }).click();
  await expect(page.locator(".pack-installed")).toHaveCount(
    test.info().project.name === "webkit-mobile" ? 1 : 6,
  );
  await language(page, "Japanese");
  const advanced = page.locator(".word-set-card").filter({
    has: page.getByRole("heading", { name: "Advanced 2", exact: true }),
  });
  await advanced
    .getByRole("button", { name: "Study Advanced 2", exact: true })
    .click();
  await expect(page.locator(".card-word-front h2")).toHaveText("概念");
  const playbackAvailable = await page.evaluate(
    () => typeof AudioContext !== "undefined",
  );
  if (playbackAvailable) {
    await page
      .getByRole("button", { name: "Listen to word", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Stop word audio", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Listen to native sentence", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Stop sentence audio", exact: true }),
    ).toBeVisible();
  } else {
    // This Windows WebKit build has no Web Audio decoder. Its installed Blob
    // playback cannot stand in for native Safari. Verify PCM decoding,
    // full-sentence comparison, and saving here; Chromium covers playback.
    test.info().annotations.push({
      type: "environment",
      description:
        "No Web Audio decoder; installed audio playback is covered by Chromium/offline and remains a physical Safari acceptance check.",
    });
    await expect(
      page.getByRole("button", { name: "Listen to word", exact: true }),
    ).toBeEnabled();
    await expect(
      page.getByRole("button", {
        name: "Listen to native sentence",
        exact: true,
      }),
    ).toBeEnabled();
  }
  await page
    .getByRole("button", { name: "Reveal sentence", exact: true })
    .click();
  await expect(page.locator(".card-example-text")).toHaveText(
    catalogue.packs.find((p) => p.id === "ja-advanced-2")!.entries[0].clip.text,
  );
  const source = edition(
    catalogue.packs.find((p) => p.id === "ja-advanced-2")!,
  );
  const container = readFileSync(packFile(source.filename));
  const start = 12 + container.readUInt32LE(8);
  const sentence = source.files.find(
    (file) => file.id === source.entries[0].clip.id,
  )!;
  await expect(
    page.getByRole("button", { name: "Try speaking", exact: true }),
  ).toBeEnabled();
  await page
    .getByLabel("Import a sentence recording", { exact: true })
    .setInputFiles({
      name:
        sentence.type === "audio/wav" ? "long-example.wav" : "long-example.m4a",
      mimeType: sentence.type,
      buffer: container.subarray(
        start + sentence.offset,
        start + sentence.offset + sentence.bytes,
      ),
    });
  await expect(
    page.getByRole("status", { name: "Delivery feedback", exact: true }),
  ).toContainText("100");
  await showMeaning(page);
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.locator(".card-word-front h2")).toHaveText("妥協");
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();
  await page.getByRole("button", { name: "Words", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Remove Advanced 2", exact: true }),
  ).toBeDisabled();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test("a failed version update keeps the previous offline pack and a successful retry keeps reviews", async ({
  page,
}) => {
  test.setTimeout(120000);
  const pack = edition(
    catalogue.packs.find((item) => item.id === "ja-beginner-2")!,
  );
  const file = readFileSync(packFile(pack.filename));
  const originalHeaderBytes = file.readUInt32LE(8);
  const header = JSON.parse(
    file.subarray(12, 12 + originalHeaderBytes).toString(),
  );
  const legacyEntries = pack.entries.slice(0, 20);
  const legacyIds = new Set(
    legacyEntries.flatMap((entry) => [`${entry.word.id}-word`, entry.clip.id]),
  );
  header.files = header.files.filter((file: { id: string }) =>
    legacyIds.has(file.id),
  );
  header.version = "1.0.1";
  const headerBytes = Buffer.from(JSON.stringify(header));
  const prefix = Buffer.alloc(12);
  prefix.write("HBPK0001");
  prefix.writeUInt32LE(headerBytes.length, 8);
  const legacyFile = Buffer.concat([
    prefix,
    headerBytes,
    file.subarray(
      12 + originalHeaderBytes,
      12 +
        originalHeaderBytes +
        header.files.at(-1).offset +
        header.files.at(-1).bytes,
    ),
  ]);
  const legacy = {
    ...pack,
    entries: legacyEntries,
    wordCount: legacyEntries.length,
    files: header.files,
    version: header.version,
    bytes: legacyFile.length,
    sha256: createHash("sha256").update(legacyFile).digest("hex"),
  };
  await openPacks(page);
  await page.evaluate(
    async ({ pack, audio }) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("hibiki-packs", 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction("packs", "readwrite");
        tx.objectStore("packs").put({
          id: pack.id,
          pack,
          bytes: Uint8Array.from(atob(audio), (char) => char.charCodeAt(0))
            .buffer,
        });
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
      db.close();
    },
    { pack: legacy, audio: legacyFile.toString("base64") },
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Update Beginner 2", exact: true }),
  ).toBeEnabled();
  await expect(
    page.locator(".word-set-card").filter({
      has: page.getByRole("heading", { name: "Beginner 2", exact: true }),
    }),
  ).toContainText("20 words");
  await page
    .locator(".word-set-card")
    .filter({
      has: page.getByRole("heading", { name: "Beginner 2", exact: true }),
    })
    .getByRole("button", { name: "Study Beginner 2", exact: true })
    .click();
  await showMeaning(page);
  await page.getByRole("button", { name: /^Good/ }).click();
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();
  await page.getByRole("button", { name: "Words", exact: true }).click();
  let fail = true;
  await page.route("**/hibiki-content/**", async (route) => {
    const filename = new URL(route.request().url()).pathname.split("/").pop()!;
    const bytes = readFileSync(packFile(filename));
    if (fail) bytes[bytes.length - 1] ^= 1;
    await route.fulfill({ body: bytes });
  });
  await page
    .getByRole("button", { name: "Update Beginner 2", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("verification failed");
  await expect(
    page
      .getByRole("article", { name: "Beginner 2 pack", exact: true })
      .locator(".pack-installed"),
  ).toContainText("Update available");
  fail = false;
  await page
    .getByRole("button", { name: "Update Beginner 2", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Update Beginner 2", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.locator(".word-set-card").filter({
      has: page.getByRole("heading", { name: "Beginner 2", exact: true }),
    }),
  ).toContainText("40 words");
  const reviewed = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("hibiki", 4);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const result = await new Promise<{ events: { targetId: string }[] }>(
      (resolve, reject) => {
        const request = db
          .transaction("learning")
          .objectStore("learning")
          .get("profile");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      },
    );
    db.close();
    return result.events.map((event) => event.targetId);
  });
  expect(reviewed).toContain(pack.entries[0].word.id);
});

test("download verification, cancellation, removal, reinstall, and review backup preserve working state", async ({
  page,
}) => {
  test.setTimeout(90000);
  const pack = edition(catalogue.packs.find((p) => p.id === "ja-advanced-1")!);
  const file = readFileSync(packFile(pack.filename));
  await openPacks(page);
  let requests = 0;
  await page.route("**/hibiki-content/**", async (route) => {
    requests++;
    const filename = new URL(route.request().url()).pathname.split("/").pop()!;
    await route.fulfill({
      body: readFileSync(packFile(filename)),
      contentType: "application/octet-stream",
    });
  });
  expect(requests).toBe(0);
  await page
    .getByRole("button", { name: "Download Advanced 1", exact: true })
    .click();
  const card = page.getByRole("article", {
    name: "Advanced 1 pack",
    exact: true,
  });
  await expect(
    card.getByText("Available offline", { exact: true }),
  ).toBeVisible();
  expect(requests).toBe(1);
  await expect(
    page.getByLabel("Install Advanced 1 from file", { exact: true }),
  ).toHaveCount(0);
  await expect(
    card.getByText("Available offline", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Remove Advanced 1", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm removal of Advanced 1", exact: true })
    .click();
  await expect(
    card.getByText("Available offline", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.locator(".word-set-card").filter({
      has: page.getByRole("heading", { name: "Advanced 1", exact: true }),
    }),
  ).toHaveCount(0);
  await page.unroute("**/hibiki-content/**");
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/hibiki-content/**", async (route) => {
    await hold;
    await route.abort().catch(() => {});
  });
  await page
    .getByRole("button", { name: "Download Advanced 1", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Cancel download", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Download cancelled" }),
  ).toBeVisible();
  release();
  await page
    .getByLabel("Install Advanced 1 from file", { exact: true })
    .setInputFiles(packFile(pack.filename));
  await expect(
    card.getByText("Available offline", { exact: true }),
  ).toBeVisible();
});

test("pack changes keep the installing screen mounted and refresh downloaded sets on Learn", async ({
  page,
  context,
}) => {
  test.setTimeout(120000);
  const pack = edition(
    catalogue.packs.find((item) => item.id === "ja-beginner-1")!,
  );
  await openPacks(page);
  const other = await context.newPage();
  await other.goto("/#learn", { waitUntil: "domcontentloaded" });
  const downloaded = other.getByRole("region", {
    name: "Downloaded sets",
    exact: true,
  });
  await expect(downloaded).toHaveCount(0);
  await expect(
    page.getByLabel("Install Beginner 1 from file", { exact: true }),
  ).toBeEnabled();
  await page
    .getByLabel("Install Beginner 1 from file", { exact: true })
    .setInputFiles(packFile(pack.filename));
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Beginner 1 is available offline" }),
  ).toBeVisible();
  await expect(downloaded.locator(".word-set-card")).toHaveCount(1, {
    timeout: 30000,
  });
  await expect(
    downloaded.getByRole("heading", { name: "Beginner 1", exact: true }),
  ).toBeVisible();
  await other.reload();
  await expect(downloaded).toBeVisible();
  const preview = downloaded.locator(".word-preview span");
  const words = pack.entries.map(({ word }) => word.text);
  await expect(preview).toHaveText(words.slice(0, 3));
  await downloaded.getByRole("button", { name: /\+37 more/ }).click();
  await expect(preview).toHaveText(words);
  await downloaded.getByRole("button", { name: /Show fewer/ }).click();
  await expect(preview).toHaveCount(3);
  await language(other, "Mandarin");
  await expect(downloaded).toHaveCount(0);
  await language(other, "Japanese");
  for (const width of [320, 1280]) {
    await other.setViewportSize({ width, height: 844 });
    expect(
      await other.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await downloaded
    .getByRole("button", { name: "Study Beginner 1", exact: true })
    .click();
  await expect(other.locator(".card-word-front h2")).toHaveText(
    pack.entries[0].word.text,
  );
  await other
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();
  await other.getByRole("button", { name: "Words", exact: true }).click();
  await other.getByRole("button", { name: "End session", exact: true }).click();
  await other
    .getByRole("button", { name: "Remove Beginner 1", exact: true })
    .click();
  await other
    .getByRole("button", { name: "Confirm removal of Beginner 1", exact: true })
    .click();
  await expect(page.locator(".pack-installed")).toHaveCount(0, {
    timeout: 30000,
  });
  await other.getByRole("button", { name: "Learn", exact: true }).click();
  await expect(downloaded).toHaveCount(0);
  await other.close();
});

test("change level from Learn and study Intermediate 1 by tapping its title in Words", async ({
  page,
  context,
}, info) => {
  test.slow();
  await page.setViewportSize({ width: 320, height: 710 });
  await setupLegacyLearning(page, "some");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.route("**/*.hibikipack", (route) =>
    route.fulfill({
      path: packFile(new URL(route.request().url()).pathname.split("/").pop()!),
    }),
  );
  await button("Start today’s session").click();
  await button("Save and exit").click();
  const original = await savedLearning(page);
  await button("Beginner 1 Change level").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator(".level-options button")).toHaveCount(6);
  await button("Beginner 2 Download needed").click();
  await dialog
    .getByRole("button", { name: "Download Beginner 2", exact: true })
    .click();
  await expect(dialog).toContainText("Switching ends");
  await button("Cancel").click();
  expect((await savedLearning(page)).active).toEqual(original.active);
  await button("Beginner 1 Change level").click();
  await button("Beginner 2 Ready offline").click();
  await button("Use Beginner 2").click();
  await expect(page.locator(".session-preview")).toContainText("友達");
  expect((await savedLearning(page)).onboarding?.paths?.ja).toEqual({
    packId: "ja-beginner-2",
    readingSupport: false,
    placement: "self",
  });
  await button("Browse words").click();
  await button("Word packs").click();
  const pack = page.getByRole("article", { name: "Intermediate 1 pack" });
  await pack
    .getByRole("button", { name: "Intermediate 1", exact: true })
    .click();
  await expect(pack).toContainText("Download this pack to study with audio");
  await button("Download Intermediate 1").click();
  await expect(pack).toContainText("Available offline");
  if (info.project.name === "offline") {
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
  }
  await page.reload();
  await expect(button("Beginner 2 Change level")).toBeVisible();
  await page
    .locator(".word-set-card")
    .getByRole("button", { name: "Intermediate 1", exact: true })
    .click();
  const intermediate = catalogue.packs.find(
    (p) => p.id === "ja-intermediate-1",
  )!;
  await expect(page.locator(".card-word-front h2")).toHaveText(
    intermediate.entries[0].word.text,
  );
  await button("Save and exit").click();
  await button("Words").click();
  const paused = (await savedLearning(page)).active;
  await pack
    .getByRole("button", { name: "Intermediate 1", exact: true })
    .click();
  await expect(page.locator(".lesson")).toBeVisible();
  expect((await savedLearning(page)).active).toEqual(paused);
  await button("Words").click();
  await button("Beginner 2 Change level").click();
  await button("Beginner 1 Ready offline").click();
  await button("Use Beginner 1").click();
  await expect(page.locator(".session-preview")).toContainText("こんにちは");
});

test("Japanese collections play human phrases offline and distinguish the reading notes", async ({
  page,
  context,
}, info) => {
  test.slow();
  await page.setViewportSize({ width: 360, height: 780 });
  await openPacks(page);
  await page.route("**/themes-v1.0.0/*.hibikipack", (route) =>
    route.fulfill({
      path: packFile(new URL(route.request().url()).pathname.split("/").pop()!),
    }),
  );
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const notes = page.locator(".trend-notes");
  await notes.locator("summary").first().click();
  await notes.getByText("メロい", { exact: true }).click();
  await expect(notes).toContainText("That smile has me smitten");
  await expect(notes).toContainText("Text only");
  for (const title of ["Gen Z & slang", "Anime dialogue"]) {
    await button("Download " + title).click();
    await expect(button("Study " + title)).toBeEnabled();
  }
  if (info.project.name === "offline") {
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
  }
  await page.reload();
  await button("Words").click();
  await button("Study Gen Z & slang").click();
  await expect(page.locator(".card-word-front h2")).toHaveText("マジで");
  await expect(button("Listen to word")).toHaveCount(0);
  await button("Reveal sentence").click();
  await expect(page.locator(".card-example-text")).toHaveText(
    "それ、マジで言ってる？",
  );
  if (await page.evaluate(() => typeof AudioContext !== "undefined")) {
    await button("Listen to native sentence").click();
    await expect(button("Stop sentence audio")).toBeVisible();
  }
  await showMeaning(page);
  await expect(page.locator(".lesson-credits")).toContainText("CC BY-NC 4.0");
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.locator(".card-word-front h2")).toHaveText("めっちゃ");
  await button("Save and exit").click();
  await button("Words").click();
  const paused = await savedLearning(page);
  await button("Study set Anime dialogue").click();
  await expect(page.getByRole("dialog")).toContainText("Gen Z & slang");
  await button("Cancel").click();
  expect((await savedLearning(page)).active).toEqual(paused.active);
  await button("Study Anime dialogue").click();
  await button("Switch and study").click();
  await expect(page.locator(".card-word-front h2")).toHaveText("静かに");
  expect((await savedLearning(page)).events).toEqual(paused.events);
  await button("Reveal sentence").click();
  await expect(page.locator(".card-example-text")).toHaveText("静かに！");
  if (await page.evaluate(() => typeof AudioContext !== "undefined")) {
    await button("Listen to native sentence").click();
    await expect(button("Stop sentence audio")).toBeVisible();
  }
});
