import Rive from "@rive-app/canvas-advanced-lite";
import wasm from "@rive-app/canvas-advanced-lite/rive.wasm?url";
import character from "./suzu.riv?url";

// Vite emits both files into the precached assets directory. The module is
// loaded with the preview or Japanese summary, outside the word card flow.
let runtime: ReturnType<typeof Rive> | undefined;
export async function openSuzu(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  paused: boolean,
  mode: "preview" | "celebrate" = "preview",
) {
  runtime ??= Rive({ locateFile: () => wasm }).catch((error) => {
    runtime = undefined;
    throw error;
  });
  const [rive, response] = await Promise.all([
    runtime,
    fetch(character, { signal }),
  ]);
  if (!response.ok) throw Error("Could not load Suzu");
  const file = await rive.load(
    new Uint8Array(await response.arrayBuffer()),
    undefined,
    false,
  );
  if (signal.aborted) {
    file.unref();
    return;
  }

  const board = file.defaultArtboard();
  const renderer = rive.makeRenderer(canvas);
  const clip = (name: string) =>
    new rive.LinearAnimationInstance(board.animationByName(name), board);
  const idle = clip("Idle");
  const cheer = clip("Wasshoi");
  const horizontal = clip("Look x");
  const vertical = clip("Look y");
  let gazeX = 0.5,
    gazeY = 0.5;
  let last = 0,
    pending: number | undefined;
  const duration = 90 / 60;
  const peak = 27 / 60;
  let elapsed = mode === "celebrate" ? (paused ? peak : 0) : -1;

  function request() {
    if (!document.hidden && pending === undefined)
      pending = rive.requestAnimationFrame(draw);
  }

  function draw(now: number) {
    pending = undefined;
    const dt = paused || !last ? 0 : Math.min((now - last) / 1000, 0.05);
    last = now;
    idle.advance(dt);
    idle.apply(1);
    // Blend through the anticipation and recovery without restarting the
    // breath cycle. The middle of the jump is entirely the authored pose.
    if (elapsed >= 0) {
      elapsed += dt;
      if (elapsed >= duration) elapsed = -1;
      else {
        cheer.time = elapsed;
        cheer.advance(0);
        cheer.apply(Math.min(1, elapsed / 0.1, (duration - elapsed) / 0.28));
      }
    }
    const follow = 1 - Math.exp(-dt * 12);
    for (const [look, target] of [
      [horizontal, gazeX],
      [vertical, gazeY],
    ] as const) {
      look.time += ((elapsed >= 0 ? 0.5 : target) - look.time) * follow;
      look.advance(0);
      look.apply(1);
    }
    board.advance(dt);
    renderer.beginFrame();
    renderer.save();
    renderer.align(
      rive.Fit.contain,
      rive.Alignment.center,
      { minX: 0, minY: 0, maxX: canvas.width, maxY: canvas.height },
      board.bounds,
    );
    board.draw(renderer);
    renderer.restore();
    if (!paused && (mode === "preview" || elapsed >= 0)) request();
  }

  function resize() {
    const scale = Math.min(devicePixelRatio, 3);
    canvas.width = Math.round(canvas.clientWidth * scale);
    canvas.height = Math.round(canvas.clientHeight * scale);
    request();
  }
  function visibility() {
    last = 0;
    if (pending !== undefined) rive.cancelAnimationFrame(pending);
    pending = undefined;
    request();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  document.addEventListener("visibilitychange", visibility);
  signal.addEventListener(
    "abort",
    () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      if (pending !== undefined) rive.cancelAnimationFrame(pending);
      for (const clip of [idle, cheer, horizontal, vertical]) clip.delete();
      board.delete();
      renderer.delete();
      file.unref();
    },
    { once: true },
  );
  horizontal.time = vertical.time = 0.5;
  resize();

  return {
    look(x = 0.5, y = 0.5) {
      gazeX = Math.min(1, Math.max(0, x));
      gazeY = Math.min(1, Math.max(0, y));
    },
    pause(value: boolean) {
      paused = value;
      last = 0;
      request();
    },
    tap() {
      if (paused) elapsed = elapsed === peak ? -1 : peak;
      else if (elapsed < 0) elapsed = 0;
      request();
    },
  };
}
