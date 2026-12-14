import { existsSync, mkdirSync, copyFileSync, statSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = fileURLToPath(new URL("../", import.meta.url));
const android = join(root, "android");
const env = { ...process.env };
const defaultSdk = env.LOCALAPPDATA
  ? join(env.LOCALAPPDATA, "Android", "Sdk")
  : undefined;
if (
  !env.ANDROID_HOME &&
  !env.ANDROID_SDK_ROOT &&
  defaultSdk &&
  existsSync(defaultSdk)
) {
  env.ANDROID_HOME = defaultSdk;
}
if (
  !env.ANDROID_HOME &&
  !env.ANDROID_SDK_ROOT &&
  !existsSync(join(android, "local.properties"))
) {
  console.error(
    "Android SDK not found. Install Android SDK Platform 36 and Build Tools 35.0.0 with Android Studio, then set ANDROID_HOME to the SDK directory. See docs/ANDROID.md.",
  );
  process.exit(1);
}
const windows = process.platform === "win32";
const result = spawnSync(
  windows ? "cmd.exe" : "sh",
  windows
    ? [
        "/d",
        "/c",
        "gradlew.bat",
        "assembleDebug",
        "lintDebug",
        "--console=plain",
      ]
    : ["./gradlew", "assembleDebug", "lintDebug", "--console=plain"],
  { cwd: android, env, stdio: "inherit" },
);
if (result.error) console.error(result.error.message);
if (result.status !== 0) process.exit(result.status ?? 1);
const output = resolve(root, "artifacts", "hibiki-debug.apk");
mkdirSync(join(root, "artifacts"), { recursive: true });
copyFileSync(
  join(android, "app", "build", "outputs", "apk", "debug", "app-debug.apk"),
  output,
);
console.log(`Installable debug APK: ${output}`);
console.log(
  `APK download size: ${(statSync(output).size / 1048576).toFixed(2)} MiB (${statSync(output).size} bytes). Installed storage is device-dependent.`,
);
