import { defineConfig, devices } from "@playwright/test";
const external = process.env.BASE_URL;
export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  expect: { timeout: 15000 },
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      testMatch:
        /(app|native|learning|packs|onboarding|feedback|playback|festival)\.spec\.ts/,
      use: {
        baseURL: external || "http://127.0.0.1:5191",
        browserName: "chromium",
        channel: process.env.CI ? undefined : "chrome",
        launchOptions: {
          args: [
            "--use-fake-ui-for-media-stream",
            "--use-fake-device-for-media-stream",
          ],
        },
      },
    },
    {
      name: "webkit-mobile",
      testMatch:
        /(mobile|packs|onboarding|feedback|playback|festival)\.spec\.ts/,
      use: {
        ...devices["iPhone 13"],
        baseURL: external || "http://127.0.0.1:5191",
        browserName: "webkit",
      },
    },
    {
      name: "offline",
      testMatch:
        /(offline|packs|onboarding|feedback|playback|festival)\.spec\.ts/,
      use: {
        ...devices["Pixel 7"],
        baseURL: process.env.OFFLINE_BASE_URL || "http://127.0.0.1:5192",
        browserName: "chromium",
        channel: process.env.CI ? undefined : "chrome",
      },
    },
  ],
  webServer: [
    ...(!external
      ? [
          {
            command:
              "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5191 --strictPort",
            url: "http://127.0.0.1:5191",
            reuseExistingServer: false,
            env: { VITE_FEEDBACK_URL: "https://feedback.test/issues" },
            timeout: 60000,
          },
        ]
      : []),
    ...(!process.env.OFFLINE_BASE_URL
      ? [
          {
            command:
              "npm run build && node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5192 --strictPort",
            url: "http://127.0.0.1:5192",
            reuseExistingServer: false,
            env: { VITE_FEEDBACK_URL: "https://feedback.test/issues" },
            timeout: 120000,
          },
        ]
      : []),
  ],
});
