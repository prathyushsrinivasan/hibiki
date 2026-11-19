import { test, expect } from "@playwright/test";
import { visit } from "./helpers";

// Exercise the web/native boundary without claiming physical Android coverage.
// The real Java/Kotlin plugins are compiled and linted by android:apk.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    type Listener = (data: unknown) => void;
    const listeners = new Map<string, { event: string; callback: Listener }>();
    const files = new Map<string, string>();
    const directories = new Set<string>();
    let sequence = 0;
    const state = {
      minimized: 0,
      shares: [] as string[],
      failShare: false,
      emit(event: string, data: unknown = {}) {
        for (const listener of listeners.values()) {
          if (listener.event === event) listener.callback(data);
        }
      },
      listenerCount: () => listeners.size,
      files: () => Object.fromEntries(files),
    };
    Object.assign(window, {
      androidBridge: {},
      __native: state,
      Capacitor: {
        PluginHeaders: [
          {
            name: "App",
            methods: [
              { name: "addListener", rtype: "callback" },
              { name: "removeListener", rtype: "promise" },
              { name: "minimizeApp", rtype: "promise" },
            ],
          },
          {
            name: "Filesystem",
            methods: [
              "mkdir",
              "stat",
              "readdir",
              "writeFile",
              "appendFile",
              "getUri",
              "rmdir",
            ].map((name) => ({ name, rtype: "promise" })),
          },
          { name: "Share", methods: [{ name: "share", rtype: "promise" }] },
        ],
        nativeCallback(
          _plugin: string,
          _method: string,
          options: { eventName: string },
          callback: Listener,
        ) {
          const id = String(++sequence);
          listeners.set(id, { event: options.eventName, callback });
          return id;
        },
        async nativePromise(
          plugin: string,
          method: string,
          options: Record<string, string | string[]>,
        ) {
          if (method === "removeListener")
            listeners.delete(String(options.callbackId));
          if (method === "minimizeApp") state.minimized++;
          if (plugin === "Filesystem") {
            const path = String(options.path);
            if (method === "mkdir") {
              if (directories.has(path))
                throw new Error("Directory already exists");
              directories.add(path);
            }
            if (method === "stat") return { type: "directory" };
            if (method === "readdir") return { files: [] };
            if (method === "writeFile")
              files.set(path, atob(String(options.data)));
            if (method === "appendFile")
              files.set(
                path,
                (files.get(path) ?? "") + atob(String(options.data)),
              );
            if (method === "getUri") return { uri: `file:///cache/${path}` };
            if (method === "rmdir") {
              for (const key of files.keys())
                if (key.startsWith(path + "/")) files.delete(key);
            }
          }
          if (plugin === "Share") {
            if (state.failShare) throw new Error("Export cancelled");
            state.shares.push(String(options.files[0]));
          }
          return {};
        },
      },
    });
  });
  await visit(page);
  await expect
    .poll(() => page.evaluate(() => (window as any).__native.listenerCount()))
    .toBe(2);
});

test("Android Back closes a dialog, returns to practice, then minimizes", async ({
  page,
}) => {
  await expect(page.locator("html")).toHaveAttribute("data-native", "true");
  await expect(
    page.getByRole("status").filter({ hasText: "Ready for offline practice" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Practice settings", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.evaluate(() => (window as any).__native.emit("backButton"));
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Audio library", exact: true })
    .click();
  await expect(page).toHaveURL(/#library$/);
  await page.evaluate(() => (window as any).__native.emit("backButton"));
  await expect(page).toHaveURL(/#practice$/);
  await page.evaluate(() => (window as any).__native.emit("backButton"));
  await expect
    .poll(() => page.evaluate(() => (window as any).__native.minimized))
    .toBe(1);
});

test("backgrounding cancels countdown and stops the microphone check", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Start recording", exact: true })
    .click();
  await page.getByRole("button", { name: "Cancel (3)", exact: true }).waitFor();
  await page.evaluate(() =>
    (window as any).__native.emit("appStateChange", { isActive: false }),
  );
  await expect(
    page.getByRole("button", { name: "Start recording", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Practice settings", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Check microphone", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Stop microphone check", exact: true }),
  ).toBeVisible();
  await page.evaluate(() =>
    (window as any).__native.emit("appStateChange", { isActive: false }),
  );
  await expect(
    page.getByRole("button", { name: "Check microphone", exact: true }),
  ).toBeVisible();
});

test("backgrounding finishes a recording and allows another attempt", async ({
  page,
}) => {
  await page.evaluate(async () => {
    const context = new AudioContext();
    const audio = await fetch("/audio/ja-hello.wav");
    const buffer = await context.decodeAudioData(await audio.arrayBuffer());
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const destination = context.createMediaStreamDestination();
    source.connect(destination);
    source.start();
    navigator.mediaDevices.getUserMedia = async () => {
      await context.resume();
      return destination.stream;
    };
    Object.assign(window, {
      __captureContext: context,
      __captureStream: destination.stream,
    });
  });
  await page
    .getByRole("button", { name: "Start recording", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Stop recording", exact: true })
    .waitFor();
  await page.waitForTimeout(1200);
  const releasedImmediately = await page.evaluate(() => {
    (window as any).__native.emit("appStateChange", { isActive: false });
    return (window as any).__captureStream
      .getTracks()
      .every((track: MediaStreamTrack) => track.readyState === "ended");
  });
  expect(releasedImmediately).toBe(true);
  await expect(
    page.getByRole("button", { name: "Record again", exact: true }),
  ).toBeEnabled();
  await expect(page.locator(".result-card")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      (window as any).__captureStream
        .getTracks()
        .every((track: MediaStreamTrack) => track.readyState === "ended"),
    ),
  ).toBe(true);
  await page.evaluate(() => (window as any).__captureContext.close());
});

test("native export preserves binary chunk boundaries and cleans up failures", async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const { downloadBlob } = await import("/src/backup.ts");
    const bytes = Uint8Array.from({ length: 700000 }, (_, i) => i % 256);
    const native = (window as any).__native;
    await downloadBlob(new Blob([bytes]), "test.wav");
    const file = Object.values(native.files())[0] as string;
    const intact =
      file.length === bytes.length &&
      Array.from(file).every((char, i) => char.charCodeAt(0) === bytes[i]);
    native.failShare = true;
    let error = "";
    try {
      await downloadBlob(new Blob(["cancelled export"]), "cancelled.json");
    } catch (e) {
      error = (e as Error).message;
    }
    return {
      intact,
      error,
      shares: native.shares,
      retained: Object.keys(native.files()),
    };
  });
  expect(result.intact).toBe(true);
  expect(result.error).toBe("Export cancelled");
  expect(result.shares).toHaveLength(1);
  expect(result.shares[0]).toMatch(
    /^file:\/\/\/cache\/hibiki-exports\/[^/]+\/test.wav$/,
  );
  expect(result.retained).toHaveLength(1);
  expect(result.retained[0]).toMatch(/\/test.wav$/);
});
