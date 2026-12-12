# Suzu すず

Suzu is a white calico in an indigo happi coat, a twisted hachimaki and a
red sash. The small bell and the loose ends of the headband settle a few
frames after the paws. The first pass focuses on one silent “Wasshoi!” jump.

## Try it

Run `npm run dev` and open `http://localhost:5173/#suzu`, or choose **Meet
Suzu** from Japanese Learn. Pause and tap to compare the resting pose and
the top of the jump. Move or drag across the scene while playing to check
the gaze. The preview closes with Escape, Android Back or the close button.

## Edit and rebuild

The source is the artwork and keyframes in this directory. The app loads
[`src/suzu.riv`](../../src/suzu.riv) with Rive's
[low-level Canvas API](https://rive.app/docs/runtimes/web/low-level-api-usage).
The [official CLI](https://rive.app/docs/cli/overview) supports RML authoring
and headless previews. Its export step needs a Rive account. For this
prototype a separate local writer produces the binary from vector paths
and timeline data. There is no Rive Editor `.rev` project or cloud dependency.

Canvas Lite handles Suzu's paths, gradients and transforms without a WebGL
context. The WASM in this build is 923,020 bytes. Rive's
[renderer comparison](https://rive.app/docs/runtimes/web/canvas-vs-webgl)
is worth revisiting if the artwork starts using effects such as feathering.
The character's poses live in the Rive timelines. Hibiki controls the mix
and maps pointer positions to those timelines, so opening the binary alone
in a player won't reproduce the app's tap and drag controls.

Only when editing the character, install the pinned
[scene writer](https://www.npmjs.com/package/rive-mcp-server/v/0.13.1)
under this directory. From the repository root with Node 24, run

```sh
npm install --prefix art/suzu --no-save --ignore-scripts rive-mcp-server@0.13.1
node art/suzu/suzu.mjs
npx playwright test suzu.spec.ts
```

The writer runs locally without starting a server. Normal builds use the
checked-in binary. Keep the source and the regenerated binary together.

- `portrait.mjs` draws the face, patches, ears and headband. The Learn button
  uses a small static render of the portrait in `src/suzu-icon.png`.
- `suzu.mjs` draws the body and clothing and assembles the 600 × 640 artboard.
  `scene.mjs` turns paths into cubic vertices and groups them around joints.
- `motion.mjs` keys a nine-second **Idle** and a 90-frame **Wasshoi** at
  60 fps. Check frames 10 (crouch), 27 (apex), 46 (landing) and 80 (settling).
  **Look x** and **Look y** are one-second timelines sampled by position.
- `src/suzu.ts` mixes the jump over the idle and smooths pointer input. If
  timing changes, update the duration and paused pose there too. The
  lantern scene is a separate decorative SVG in `src/components/matsuri.svg`.

Vite emits the character, runtime and matching WASM as local assets.
The service worker precaches them for the web. Capacitor packages them
directly. The preview releases its renderer, timelines and artboard on close.
