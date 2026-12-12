import { joint, path } from "./scene.mjs";
import { blossom } from "./portrait.mjs";

const idle = { name: "Idle", fps: 60, duration: 540, loop: "loop", tracks: [] };
const cheer = { name: "Wasshoi", fps: 60, duration: 90, loop: "oneShot", tracks: [] };
const out = "ease-out",
  into = "ease-in",
  smooth = "ease-in-out";

// Times in frames at 60 fps. The easing on a key describes the approach to it.
function key(clip, target, property, poses) {
  clip.tracks.push({ target, property, keyframes: poses.map(([frame, value, easing = smooth]) => ({ frame, value, easing })) });
}
function breathe(target, property, ...poses) {
  key(idle, target, property, poses);
}
function act(target, property, ...poses) {
  key(cheer, target, property, poses);
}

export function sparks() {
  // A short flurry of blossoms and glints follows the raised paws.
  for (const side of [-1, 1]) {
    for (const [i, x, y, size] of [
      [0, 250, 155, 15],
      [1, 240, 55, 17],
      [2, 275, 200, 8],
    ]) {
      const star = joint("spark" + side + "." + i, undefined, 300 + side * x, y, { opacity: 0 });
      if (i % 2) blossom(star, "petal" + side + "." + i, 0, 0, size / 26, "#ffada5", "#ffcf4c");
      else path(star, `M0 -${size * 1.4} Q2 -3 ${size} 0 Q2 3 0 ${size * 1.4} Q-2 3 -${size} 0 Q-2 -3 0 -${size * 1.4}Z`, "#ffb62e");
      const t = 16 + i * 3 + (side === 1 ? 0 : 3);
      act(star, "opacity", [0, 0], [t, 0], [t + 5, 1], [t + 20, 1], [t + 36, 0]);
      act(star, "x", [t, 300 + side * (x - 12)], [t + 35, 300 + side * x, out]);
      act(star, "y", [t, y + 78], [t + 18, y, out], [t + 36, y + 28, into]);
      act(star, "rotation", [t, -30 * side], [t + 35, 55 * side, out]);
      for (const axis of ["scaleX", "scaleY"]) act(star, axis, [t, 0.05], [t + 9, 1.2, out], [t + 36, 0.05]);
    }
  }
}

function rest() {
  breathe("torso", "y", [0, -103], [89, -108], [173, -103], [247, -107], [350, -103], [440, -109], [540, -103]);
  breathe("torso", "scaleY", [0, 1], [89, 1.018], [173, 1], [247, 1.012], [350, 1], [440, 1.021], [540, 1]);
  breathe("neck", "rotation", [0, -3], [96, -1], [129, 3], [230, 2], [263, 0], [367, -1], [392, -6], [446, -5], [540, -3]);
  breathe("head", "y", [0, -87], [100, -89], [144, -84], [255, -89], [360, -86], [450, -89], [540, -87]);
  breathe("bell", "rotation", [0, -3], [98, 4], [142, -8], [175, 4], [255, -2], [364, 2], [406, 9], [453, -6], [540, -3]);
  breathe("tail", "rotation", [0, 5], [62, -9], [136, 7], [198, -8], [244, -3], [284, -10], [351, 6], [436, -9], [501, 1], [540, 5]);
  breathe("upper-tie", "rotation", [0, 3], [114, -2], [137, 7], [182, 0], [267, 4], [389, -4], [406, 6], [450, -3], [540, 3]);
  breathe("lower-tie", "rotation", [0, 1], [121, 6], [146, -1], [241, 4], [385, -7], [413, 4], [540, 1]);
  breathe("ear1", "rotation", [0, 0], [103, 0], [110, 15, out], [119, -4], [127, 2], [142, 0], [371, 0], [383, 9], [401, -3], [416, 0], [540, 0]);
  breathe("ear-1", "rotation", [0, 0], [194, 0], [200, -13], [209, 2], [221, 0], [378, 0], [388, -6], [407, 0], [540, 0]);
  for (const side of [-1, 1]) {
    const left = side === -1;
    breathe(
      "lid" + side,
      "scaleY",
      [0, 1],
      [88, 1],
      [93, 0.08],
      [95, 0.08],
      [102, 1, out],
      [280, 1],
      [285, 0.08],
      [290, 0.08],
      [298, 1],
      [309, 1],
      [313, 0.09],
      [320, 1],
      [540, 1],
    );
    const blink = [
      [0, 0],
      [90, 0],
      [93, 1],
      [96, 1],
      [99, 0],
      [282, 0],
      [285, 1],
      [291, 1],
      [295, 0],
      [311, 0],
      [313, 1],
      [315, 1],
      [318, 0],
      [540, 0],
    ];
    breathe("lid" + side, "opacity", ...blink.map(([t, v]) => [t, 1 - v]));
    breathe("blink" + side, "opacity", ...blink);
    breathe("brow" + side, "y", [0, -37], [104, -37], [131, left ? -42 : -36], [220, -37], [369, -37], [391, -42], [441, -39], [540, -37]);
    breathe(
      "arm" + side,
      "rotation",
      [0, left ? -16 : 2],
      [102, left ? -13 : 6],
      [189, left ? -16 : 2],
      [353, left ? -13 : 4],
      [382, left ? -10 : -6],
      [401, left ? -15 : 7],
      [424, left ? -16 : -2],
      [450, left ? -15 : 4],
      [540, left ? -16 : 2],
    );
    breathe(
      "arm" + side,
      "y",
      [0, left ? -65 : -78],
      [86, left ? -63 : -76],
      [171, left ? -65 : -78],
      [367, left ? -64 : -77],
      [395, left ? -68 : -86],
      [458, left ? -63 : -77],
      [540, left ? -65 : -78],
    );
    breathe(
      "paw" + side,
      "rotation",
      [0, left ? 8 : 9],
      [370, left ? 8 : 9],
      [391, left ? 1 : 20],
      [410, left ? 10 : 4],
      [434, left ? 7 : 13],
      [477, left ? 8 : 9],
      [540, left ? 8 : 9],
    );
    breathe("pads" + side, "opacity", [0, left ? 0 : 1]);
    breathe("curl" + side, "opacity", [0, left ? 1 : 0]);
    breathe("paw" + side, "x", [0, left ? 31 : 51]);
    breathe("paw" + side, "y", [0, left ? -10 : -15]);
  }
}

function wasshoi() {
  // Weight into the feet, take off, an arc with a soft apex, then impact.
  act("jump", "y", [0, 580], [12, 580], [27, 523, out], [42, 580, into], [90, 580]);
  act("torso", "y", [0, -103], [10, -83, into], [17, -110, out], [29, -105], [40, -108], [46, -82, out], [56, -108], [67, -101], [80, -103]);
  act("torso", "scaleY", [0, 1], [10, 0.9], [17, 1.05, out], [28, 1], [42, 1.025], [46, 0.9], [56, 1.018], [73, 1]);
  act("torso", "scaleX", [0, 1], [10, 1.055], [17, 0.97], [29, 1], [42, 0.99], [46, 1.055], [58, 0.99], [72, 1]);
  act("neck", "rotation", [0, -3], [11, 2], [24, -8], [38, -6], [48, 4], [62, -5], [83, -3]);
  act("head", "y", [0, -87], [12, -80], [23, -90], [42, -90], [49, -79], [62, -90], [77, -87]);
  act("tail", "rotation", [0, 5], [12, -5], [20, 14], [31, 3], [44, -14], [55, 12], [70, -6], [88, 5]);
  act("obi", "rotation", [0, 0], [13, 10], [22, -18], [42, 27], [49, -20], [62, 8], [78, 0]);
  act("bell", "rotation", [0, -3], [12, 8], [25, -17], [42, 19], [55, -13], [66, 10], [79, -5], [89, -3]);
  act("upper-tie", "rotation", [0, 3], [12, 14], [21, -18], [37, 9], [45, 22], [54, -13], [67, 7], [84, 3]);
  act("lower-tie", "rotation", [0, 1], [13, 20], [23, -22], [39, 13], [46, 29], [56, -19], [69, 8], [88, 1]);
  act("laugh", "opacity", [0, 0], [13, 0], [16, 1], [55, 1], [61, 0]);
  act("laugh", "scaleY", [0, 0.05], [13, 0.05], [21, 1.1, out], [32, 1], [45, 0.86], [52, 1], [62, 0.05]);
  for (const side of [-1, 1]) {
    const left = side === -1,
      lag = left ? 2 : 0;
    act(
      "ear" + side,
      "rotation",
      [0, 0],
      [11, side * 12],
      [21, -side * 3],
      [41, side * 3],
      [47, side * 18],
      [56, -side * 5],
      [67, side * 2],
      [78, 0],
    );
    act("foot" + side, "rotation", [0, 0], [13, 0], [28, -side * (left ? 9 : 19)], [41, 0]);
    act("shoulder" + side, "scaleX", [0, side * 0.35], [11, side * 0.35], [24 + lag, side], [36, side], [48, side * 0.35]);
    act("shoulder" + side, "rotation", [0, 0], [11, 0], [24 + lag, -side * 30], [36, -side * 27], [48, 0]);
    act("lid" + side, "scaleY", [0, 1], [5, 1], [11, 0.08], [59, 0.08], [66, 1, out]);
    act("blink" + side, "opacity", [0, 0]);
    act("lid" + side, "opacity", [0, 1], [8, 1], [11, 0], [58, 0], [62, 1]);
    act("whiskers" + side, "rotation", [0, 0], [12, side * 9], [24, -side * 6], [41, -side * 3], [48, side * 7], [60, -side * 3], [76, 0]);
    act("smile" + side, "opacity", [0, 0], [8, 0], [11, 1], [59, 1], [62, 0]);
    act("brow" + side, "y", [0, -37], [10, -32], [20, -41], [42, -39], [49, -34], [64, -37]);
    act("cheek" + side, "scaleX", [0, 1], [19, 1.2], [47, 1.2], [68, 1]);
    act(
      "arm" + side,
      "x",
      [0, side * 76],
      [11, side * 69],
      [24 + lag, side * 135, out],
      [36, side * 133],
      [48, side * 73],
      [63, side * 79],
      [80, side * 76],
    );
    act(
      "arm" + side,
      "y",
      [0, left ? -65 : -78],
      [12, -62],
      [24 + lag, -144, out],
      [36, -141],
      [48, -56, out],
      [59, -86],
      [69, left ? -62 : -74],
      [82, left ? -65 : -78],
    );
    act(
      "arm" + side,
      "rotation",
      [0, left ? -16 : 2],
      [10, side * 14],
      [24 + lag, side * 27],
      [36, side * 21],
      [50, side * 9],
      [63, side * 1],
      [79, left ? -16 : 2],
    );
    act("paw" + side, "x", [0, left ? 31 : 51], [10, 34], [24, 56], [42, 51], [62, left ? 31 : 51]);
    act("paw" + side, "y", [0, left ? -10 : -15], [12, -7], [22, -26], [40, -23], [49, -9], [62, left ? -10 : -15]);
    act(
      "paw" + side,
      "rotation",
      [0, left ? 8 : 9],
      [11, -side * 9],
      [25, side * 6],
      [38, side * 14],
      [50, -side * 13],
      [63, side * 9],
      [81, left ? 8 : 9],
    );
  }
  act("pads-1", "opacity", [0, 0], [13, 0], [18, 1], [48, 1], [56, 0]);
  act("curl-1", "opacity", [0, 1], [13, 1], [18, 0], [48, 0], [56, 1]);
}

export function timelines() {
  rest();
  wasshoi();
  // Supply the resting value for every channel so a blend always starts
  // from an explicit pose, including when a paused preview is stepped.
  for (const t of cheer.tracks) {
    if (!idle.tracks.some((i) => i.target === t.target && i.property === t.property)) breathe(t.target, t.property, [0, t.keyframes[0].value]);
  }
  const gaze = ["x", "y"].map((axis) => {
    const clip = { name: "Look " + axis, fps: 60, duration: 60, loop: "oneShot", tracks: [] };
    for (const [target, distance] of [
      ["face", axis === "x" ? 11 : 7],
      ["eye1", 4],
      ["eye-1", 4],
    ]) {
      key(clip, target, axis, [
        [0, -distance],
        [60, distance, "linear"],
      ]);
    }
    return clip;
  });
  return [idle, cheer, ...gaze];
}
