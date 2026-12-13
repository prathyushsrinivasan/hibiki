// One-time export into a new directory. The exported project belongs to
// the artist from then on, including its Rive IDs and any Editor changes.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { EASING_BEZIER, parseColor } from "rive-mcp-server/dist/rivWriter.js";

const radians = (degrees) => (degrees * Math.PI) / 180;
const argb = (color) => parseColor(color).toString(16).padStart(8, "0");
const props = {
  x: 13,
  y: 14,
  rotation: 15,
  scaleX: 16,
  scaleY: 17,
  opacity: 18,
};

function vertex({ x, y, cubic }) {
  const pos = `x="${x}" y="${y}"`;
  if (!cubic) return `<StraightVertex ${pos}/>`;
  const a = radians(cubic.rotation);
  const b =
    cubic.inRotation === undefined ? a + Math.PI : radians(cubic.inRotation);
  return `<CubicDetachedVertex ${pos} inRotation="${b}" inDistance="${cubic.inDistance ?? cubic.distance ?? 0}" outRotation="${a}" outDistance="${cubic.outDistance ?? cubic.distance ?? 0}"/>`;
}

function paint({ color, gradient }) {
  if (!gradient) return `<SolidColor colorValue="${argb(color)}"/>`;
  const { type, start, end, stops } = gradient;
  const tag = type === "radial" ? "RadialGradient" : "LinearGradient";
  return `<${tag} startX="${start.x}" startY="${start.y}" endX="${end.x}" endY="${end.y}">
    ${stops.map((stop, i) => `<GradientStop colorValue="${argb(stop.color)}" position="${i / (stops.length - 1)}"/>`).join("\n")}
  </${tag}>`;
}

function geometry({ type, width, height, subpaths, fill, stroke }) {
  const path =
    type === "ellipse"
      ? `<Ellipse width="${width}" height="${height}"/>`
      : subpaths
          .map(
            ({ points, closed }) => `<PointsPath isClosed="${closed}">
        ${points.map(vertex).join("\n")}
      </PointsPath>`,
          )
          .join("\n");
  return `${path}
    ${fill ? `<Fill>${paint(fill)}</Fill>` : ""}
    ${stroke ? `<Stroke cap="round" join="round" thickness="${stroke.thickness}">${paint(stroke)}</Stroke>` : ""}`;
}

function track({ property, keyframes }) {
  const keys = keyframes.map(({ frame, value }, i) => {
    const number = property === "rotation" ? radians(value) : value;
    // RML stores the easing on the preceding key.
    const easing = keyframes[i + 1]?.easing;
    const curve = EASING_BEZIER[easing];
    const key = `<KeyFrameDouble frame="${frame}" value="${number}"`;
    if (easing === "hold") return key + ' interpolationType="hold"/>';
    if (!curve) return key + ' interpolationType="linear"/>';
    const [x1, y1, x2, y2] = curve;
    return `${key} interpolationType="cubic">
      <CubicEaseInterpolator x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>
    </KeyFrameDouble>`;
  });
  return `<KeyedProperty propertyKey="${props[property]}">${keys.join("\n")}</KeyedProperty>`;
}

export function exportProject(dir, layers, animations) {
  if (!dir) throw Error("Use --project followed by a new folder name");
  const ids = new Map(layers.map(({ id }, i) => [id, `0:${100 + i}`]));
  // RML draws siblings front to back. Keep the original joint hierarchy.
  const children = Map.groupBy(layers.toReversed(), (layer) => layer.parent);
  function draw(layer) {
    const tag = layer.type ? "Shape" : "Node";
    const transform = Object.keys(props)
      .filter((k) => layer[k] != null)
      .map((k) => `${k}="${k === "rotation" ? radians(layer[k]) : layer[k]}"`)
      .join(" ");
    return `<${tag} id="${ids.get(layer.id)}" name="${layer.id}" ${transform}>
      ${layer.type ? geometry(layer) : children.get(layer.id).map(draw).join("\n")}
    </${tag}>`;
  }
  const clips = animations.map(({ name, fps, duration, loop, tracks }, i) => {
    const objects = Map.groupBy(tracks, (t) => t.target);
    return `<LinearAnimation id="0:${20 + i}" name="${name}" fps="${fps}" duration="${duration}" loopValue="${loop}">
      ${Array.from(
        objects,
        ([target, channels]) =>
          `<KeyedObject objectId="${ids.get(target)}">${channels.map(track).join("\n")}</KeyedObject>`,
      ).join("\n")}
    </LinearAnimation>`;
  });
  const scene = `<Rive version="1" kind="fragment">
  <Artboard id="0:2" name="Suzu" width="600" height="640" styleId="0:5" defaultStateMachineId="0:7">
    <LayoutComponentStyle id="0:5"/>
    ${children.get(undefined).map(draw).join("\n")}
    <StateMachine id="0:7" name="Suzu">
      <StateMachineTrigger id="0:8" name="Cheer"/>
      <StateMachineListenerSingle targetId="${ids.get("jump")}" listenerTypeValue="click">
        <ListenerTriggerChange inputId="0:8"/>
      </StateMachineListenerSingle>
      <StateMachineLayer name="Pose">
        <AnyState x="200" y="-120"/>
        <ExitState x="400" y="-120"/>
        <EntryState><StateTransition stateToId="0:10"/></EntryState>
        <AnimationState id="0:10" animationId="0:20" x="200">
          <StateTransition stateToId="0:11" duration="100"><TransitionTriggerCondition inputId="0:8"/></StateTransition>
        </AnimationState>
        <AnimationState id="0:11" animationId="0:21" x="400">
          <StateTransition stateToId="0:10" enableExitTime="true" exitTime="1220" duration="280"/>
        </AnimationState>
      </StateMachineLayer>
    </StateMachine>
    ${clips.join("\n")}
  </Artboard>
</Rive>
`;
  mkdirSync(dir);
  writeFileSync(join(dir, "rive.yaml"), "name: suzu\n");
  writeFileSync(join(dir, "scene.rml"), scene);
}
