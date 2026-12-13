// Drawing units are artboard pixels. Each group places the origin at its joint.
// Convert the path notation to editable cubic vertices before writing the .riv.
import { importSvg } from "rive-mcp-server/dist/svgImport.js";
import { createRiv } from "rive-mcp-server/dist/rivWriter.js";
import { writeFileSync } from "node:fs";

const shapes = [],
  groups = [],
  layers = [];
export function joint(id, parent, x = 0, y = 0, options = {}) {
  const group = { id, parent, x, y, ...options };
  groups.push(group);
  layers.push(group);
  return id;
}
const furInk = "#bf7847";
function paint(parent, shape, color, thickness, ink) {
  const id = parent + "-" + shapes.length;
  const fill = typeof color === "string" ? { color } : color && { gradient: color };
  const stroke = thickness && { color: ink ?? furInk, thickness, cap: "round", join: "round" };
  const layer = { ...shape, id, parent, fill, stroke };
  shapes.push(layer);
  layers.push(layer);
  return id;
}
export function path(parent, d, color, thickness, ink) {
  const {
    shapes: [shape],
  } = importSvg(`<svg width="600" height="640"><path d="${d}"/></svg>`, {});
  // Keep gradients and vertices in their parent joint's coordinates.
  for (const { points } of shape.subpaths)
    for (const p of points) {
      p.x += shape.x;
      p.y += shape.y;
    }
  shape.x = shape.y = 0;
  return paint(parent, shape, color, thickness, ink);
}
export function oval(parent, x, y, rx, ry, color, thickness, ink) {
  return paint(parent, { type: "ellipse", x, y, width: rx * 2, height: ry * 2 }, color, thickness, ink);
}
export const line = (parent, d, width, color) => path(parent, d, null, width, color);

export async function save(animations) {
  // Rive's Design tab shows the unkeyed rig. Match the opening drawing
  // exactly, including the head tilt and the different angles of the paws.
  const byName = new Map(groups.map((group) => [group.id, group]));
  for (const { target, property, keyframes } of animations.find((clip) => clip.name === "Idle").tracks) {
    byName.get(target)[property] = keyframes[0].value;
  }
  if (process.argv[2] === "--project") {
    const { exportProject } = await import("./project.mjs");
    return exportProject(process.argv[3], layers, animations);
  }
  const { bytes, warnings } = createRiv({
    artboard: { name: "Suzu", width: 600, height: 640 },
    groups,
    shapes,
    animations,
    // Standalone players can run the same tap interaction without Hibiki.
    stateMachine: {
      name: "Suzu",
      inputs: [{ name: "Cheer", type: "trigger" }],
      states: ["Idle", "Wasshoi"].map((name) => ({ name, animation: name })),
      transitions: [
        { from: "entry", to: "Idle" },
        { from: "Idle", to: "Wasshoi", durationMs: 100, condition: { input: "Cheer" } },
        { from: "Wasshoi", to: "Idle", exitTimeMs: 1220, durationMs: 280 },
      ],
      listeners: [{ target: "jump", type: "click", actions: [{ input: "Cheer" }] }],
    },
  });
  if (warnings.length) throw Error(warnings.join("\n"));
  writeFileSync(new URL("../../src/suzu.riv", import.meta.url), bytes);
  console.log(`Suzu: ${shapes.length} shapes, ${groups.length} joints, ${bytes.length} bytes`);
}
