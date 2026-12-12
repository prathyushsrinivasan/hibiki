// Drawing units are artboard pixels. Each group places the origin at its joint.
// Convert the path notation to editable cubic vertices before writing the .riv.
import { importSvg } from "rive-mcp-server/dist/svgImport.js";
import { createRiv } from "rive-mcp-server/dist/rivWriter.js";
import { writeFileSync } from "node:fs";

const shapes = [],
  groups = [];
export function joint(id, parent, x = 0, y = 0, options = {}) {
  groups.push({ id, parent, x, y, ...options });
  return id;
}
export function fade(top, bottom, y1, y2) {
  return { type: "linear", start: { x: 0, y: y1 }, end: { x: 0, y: y2 }, stops: [{ color: top }, { color: bottom }] };
}
function paint(parent, shape, color, thickness, ink) {
  const id = parent + "-" + shapes.length;
  const fill = typeof color === "string" ? { color } : color && { gradient: color };
  const stroke = thickness && { color: ink ?? "#38263b", thickness, cap: "round", join: "round" };
  shapes.push({ ...shape, id, parent, fill, stroke });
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

export function save(animations) {
  const { bytes, warnings } = createRiv({
    artboard: { name: "Suzu", width: 600, height: 640 },
    groups,
    shapes,
    animations,
  });
  if (warnings.length) throw Error(warnings.join("\n"));
  writeFileSync(new URL("../../src/suzu.riv", import.meta.url), bytes);
  console.log(`Suzu: ${shapes.length} shapes, ${groups.length} joints, ${bytes.length} bytes`);
}
