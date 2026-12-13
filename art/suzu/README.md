# Suzu すず

Suzu is a white calico standing on two legs in a blue happi with indigo
lapels, a striped red and white hachimaki and a red obi. A plum blossom
and two petals decorate the hem. The 600 × 640 artboard is transparent,
including the space below the feet.

The opening drawing is also the Design pose in Rive. Suzu tilts her head
into a laugh and curls her paws toward her cheeks. During **Idle** she
opens her eyes for short glances. In **Wasshoi** her forepaws turn outward
and one hind paw kicks forward. The sole appears above the hem from frame
18 through 37. Both foot drawings use hold keys so only one is visible
at a time.

## In Hibiki

Choose **Meet Suzu** beside today's Japanese session or run `npm run dev`
and open `http://localhost:5173/#suzu`. Tap or press Enter for a silent
“Wasshoi!” jump. Move a pointer or drag to guide the eyes. Pause to compare
the two poses. Escape, Android Back and the close button dismiss the preview.

Japanese summaries play the cheer once and stop drawing after the landing.
Reduced motion holds a still cheer and starts the interactive preview paused.
The Learn card uses a transparent 240 × 256 render of the first idle frame in
`src/suzu-icon.png`. The same still backs up the summary if Rive fails to load.
Neither screen needs a network connection.

## Reuse the model

Load [suzu.riv](../../src/suzu.riv) and play the **Suzu** state machine. It
idles until a click on the cat or a **Cheer** trigger, then plays **Wasshoi**
and returns to **Idle**. Forward pointer events to the state machine when
using the low-level API.

[Hibiki's player](../../src/suzu.ts) instead mixes the four timelines
directly with [Rive Canvas Lite](https://rive.app/docs/runtimes/web/low-level-api-usage).
This gives the app precise control over pausing, gaze and the summary pose.
Vite bundles the matching WASM and model. The web service worker precaches
them and Capacitor packages them directly. Closing the preview or leaving
the summary releases the artboard, renderer and animation instances.

## Edit and build

Normal app builds use the checked-in binary. To edit Suzu, install the pinned
[local scene writer](https://www.npmjs.com/package/rive-mcp-server/v/0.13.1)
in this directory only. From the repository root with Node 24, run

```sh
npm install --prefix art/suzu --no-save --ignore-scripts rive-mcp-server@0.13.1
node art/suzu/suzu.mjs
npx playwright test suzu.spec.ts
```

Keep the source and regenerated binary together. The writer runs locally
without starting a server. To make an independent, editable project for the
[official Rive CLI](https://rive.app/cli), pick a new directory and run

```sh
node art/suzu/suzu.mjs --project suzu-work
rive suzu-work --verify
rive suzu-work --screenshot=cheer.png --pointer=click@300,300 --advance=27
rive suzu-work
```

The export writes `rive.yaml` and `scene.rml` with native shapes, joints,
timelines and a click listener. It refuses to overwrite an existing directory.
Edit that copy directly in Rive. Changes to the copy do not flow back to the
JavaScript source. The CLI can preview locally while signed out. Its own
signed export (`--publish`) requires an account. Keep working copies and
preview images outside source control.

- `portrait.mjs` draws the calico patches, face, ears and headband.
- `suzu.mjs` draws the body, paws, tail and clothing. `scene.mjs` places
  joint origins and converts the paths to cubic vertices.
- `motion.mjs` keys a nine-second **Idle** and a 90-frame **Wasshoi** at
  60 fps. Check frames 10 (crouch), 27 (apex), 46 (landing) and 80 (settling).
  **Look x** and **Look y** are one-second timelines sampled by position.
- `project.mjs` exports the same layers and keyframes to RML. If timing
  changes, update the transitions in both exports and the player in
  `src/suzu.ts`.
