const idle = { name: "Idle", fps: 60, duration: 540, loop: "loop", tracks: [] };
const cheer = { name: "Wasshoi", fps: 60, duration: 90, loop: "oneShot", tracks: [] };
const out = "ease-out",
  into = "ease-in";

// Frame numbers at 60 fps. The easing on each key describes the approach to it.
function key(clip, target, property, poses) {
  clip.tracks.push({ target, property, keyframes: poses.map(([frame, value, easing = "ease-in-out"]) => ({ frame, value, easing })) });
}
function rest(target, property, ...poses) {
  key(idle, target, property, poses);
}
function act(target, property, ...poses) {
  key(cheer, target, property, poses);
}

function breathe() {
  rest("torso", "x", [0, -6], [75, -1], [163, 3], [265, -4], [370, 1], [425, -9], [540, -6]);
  rest("torso", "y", [0, -103], [62, -108], [150, -101], [237, -107], [332, -103], [408, -108], [540, -103]);
  rest("torso", "rotation", [0, -3], [104, 1], [165, 2], [277, -2], [387, 0], [444, -4], [540, -3]);
  rest("neck", "rotation", [0, -11], [94, -7], [126, 4], [195, 2], [242, -6], [356, -3], [394, -13], [458, -9], [540, -11]);
  rest("head", "y", [0, -87], [90, -89], [127, -82], [229, -87], [272, -83], [344, -88], [459, -83], [540, -87]);
  rest("tail", "rotation", [0, 6], [59, -9], [134, 8], [186, -11], [238, -4], [302, -13], [358, 6], [436, -10], [505, 3], [540, 6]);
  rest("bell", "rotation", [0, -6], [89, 4], [139, -12], [183, 6], [278, -1], [375, 2], [408, 11], [472, -4], [540, -6]);
  rest("upper-tie", "rotation", [0, 4], [118, -5], [139, 9], [178, 1], [267, 5], [391, -6], [412, 8], [480, -2], [540, 4]);
  rest("lower-tie", "rotation", [0, -3], [124, 7], [150, -2], [243, 3], [385, -8], [417, 4], [540, -3]);
  rest("right-ear", "rotation", [0, 0], [98, 0], [106, 13, out], [116, -4], [125, 1], [142, 0], [371, 0], [383, 9], [401, -3], [416, 0], [540, 0]);
  rest("left-ear", "rotation", [0, 0], [194, 0], [200, -11], [209, 2], [221, 0], [378, 0], [388, -6], [407, 0], [540, 0]);

  // Laugh, catch a breath, look up, then tuck back into the smile.
  const look = [
    [0, 0],
    [80, 0],
    [85, 1],
    [173, 1],
    [179, 0],
    [184, 0],
    [190, 1],
    [217, 1],
    [222, 0],
    [292, 0],
    [297, 1],
    [364, 1],
    [369, 0],
    [540, 0],
  ];
  rest("glance", "opacity", ...look);
  rest("glance", "scaleY", ...look.map(([frame, v]) => [frame, v || 0.08]));
  rest("laughing-eyes", "opacity", ...look.map(([frame, v]) => [frame, 1 - v]));
  rest(
    "laugh",
    "scaleY",
    [0, 1],
    [43, 0.88],
    [57, 1.04],
    [93, 0.34],
    [209, 0.34],
    [233, 1],
    [273, 0.91],
    [306, 0.34],
    [358, 0.34],
    [384, 1.04],
    [418, 0.77],
    [438, 1.02],
    [540, 1],
  );
  rest("arm-1", "rotation", [0, 16], [70, 20], [123, 3], [218, 8], [257, 17], [333, 9], [402, 24], [438, 18], [540, 16]);
  rest("arm1", "rotation", [0, -5], [72, -10], [138, 4], [182, 17], [210, 8], [254, -4], [324, 5], [407, -9], [443, 0], [540, -5]);
  rest("paw-1", "rotation", [0, -17], [89, -13], [133, 1], [220, -5], [262, -18], [311, -10], [413, -23], [540, -17]);
  rest("paw1", "rotation", [0, 18], [103, 7], [168, 19], [207, 9], [289, 20], [375, 14], [438, 22], [540, 18]);
}

function wasshoi() {
  // Wind up over the right foot. Let the near elbow lead, then the hind paw
  // and finally the loose ends of the headband follow through on landing.
  act("jump", "y", [0, 580], [12, 580], [27, 521, out], [42, 580, into], [90, 580]);
  act("torso", "x", [0, -6], [10, 5], [23, -11], [39, -6], [48, 0], [62, -8], [83, -6]);
  act("torso", "y", [0, -103], [10, -84, into], [17, -109, out], [29, -103], [41, -106], [46, -81, out], [56, -108], [67, -100], [80, -103]);
  act("torso", "scaleY", [0, 1], [10, 0.91], [17, 1.03, out], [28, 1], [42, 1.025], [46, 0.91], [56, 1.018], [73, 1]);
  act("torso", "scaleX", [0, 1], [10, 1.043], [17, 0.98], [29, 1], [42, 0.99], [46, 1.05], [58, 0.99], [72, 1]);
  act("torso", "rotation", [0, -3], [10, 4], [27, -8], [41, -2], [51, 3], [68, -5], [85, -3]);
  act("neck", "rotation", [0, -11], [11, 1], [24, -9], [38, -6], [48, 3], [62, -13], [83, -11]);
  act("head", "y", [0, -87], [12, -78], [23, -87], [42, -89], [49, -77], [62, -90], [77, -87]);
  act("tail", "rotation", [0, 6], [12, -5], [20, 14], [31, 3], [44, -14], [55, 12], [70, -6], [88, 6]);
  act("obi", "rotation", [0, 0], [12, 10], [22, -16], [42, 23], [49, -19], [62, 7], [78, 0]);
  act("bell", "rotation", [0, -6], [12, 10], [25, -18], [42, 20], [55, -14], [66, 10], [79, -6]);
  act("upper-tie", "rotation", [0, 4], [12, 14], [21, -18], [37, 9], [45, 23], [54, -13], [67, 7], [84, 4]);
  act("lower-tie", "rotation", [0, -3], [13, 20], [23, -22], [39, 13], [46, 29], [56, -19], [69, 8], [88, -3]);
  act("laugh", "scaleY", [0, 1], [10, 0.2], [20, 1.08, out], [32, 1], [46, 0.77], [56, 1], [67, 0.86], [81, 1]);
  act("glance", "opacity", [0, 0]);
  act("laughing-eyes", "opacity", [0, 1]);
  act("whiskers", "rotation", [0, 0], [12, 3], [26, -2], [46, 4], [62, -1], [78, 0]);
  act("foot-1", "rotation", [0, 0], [13, 0], [27, 15], [42, 0]);
  act("foot1", "rotation", [0, 0], [15, 0], [29, -32], [41, 0]);
  act("foot1", "y", [0, -67], [15, -67], [29, -82], [41, -67]);
  // Switch drawings on the frame, even on displays faster than 60 Hz.
  act("foot1", "opacity", [0, 1], [18, 0, "hold"], [38, 1, "hold"]);
  act("kick", "opacity", [0, 0], [18, 1, "hold"], [38, 0, "hold"]);
  act("kick", "rotation", [0, 36], [17, 36], [28, 17], [38, 44], [60, 36]);
  act("kick", "x", [0, 62], [17, 62], [27, 86], [38, 62]);
  act("kick", "y", [0, -43], [17, -43], [29, -64], [38, -43]);
  act("kick", "scaleY", [0, 0.57], [17, 0.57], [24, 1], [31, 1], [38, 0.57]);
  for (const side of [-1, 1]) {
    const left = side === -1,
      lag = left ? 0 : 3;
    act(left ? "left-ear" : "right-ear", "rotation", [0, 0], [11, side * 12], [21, -side * 3], [41, side * 3], [47, side * 16], [56, -side * 4], [78, 0]);
    act(
      "arm" + side,
      "rotation",
      [0, left ? 16 : -5],
      [10, left ? 24 : -14],
      [22 + lag, left ? -47 : 58, out],
      [34, side * 48],
      [50, left ? 17 : -11],
      [61, left ? 4 : 3],
      [80, left ? 16 : -5],
    );
    act("arm" + side, "x", [0, side * 83], [10, side * 76], [22 + lag, side * 96], [34, side * 96], [48, side * 79], [68, side * 83]);
    act("arm" + side, "y", [0, left ? -66 : -78], [10, -58], [24 + lag, left ? -100 : -111], [36, -97], [48, -57], [62, left ? -70 : -84], [83, left ? -66 : -78]);
    act("paw" + side, "rotation", [0, left ? -17 : 18], [12, -side * 10], [25, -side * 30], [38, -side * 21], [52, side * 12], [79, left ? -17 : 18]);
    act("pads" + side, "opacity", [0, 0], [12 + lag, 0], [18 + lag, 1], [40, 1], [47 + lag, 0]);
    act("curl" + side, "opacity", [0, 1], [12 + lag, 1], [18 + lag, 0], [40, 0], [47 + lag, 1]);
  }
}

export function timelines() {
  breathe();
  wasshoi();
  for (const t of cheer.tracks) {
    if (!idle.tracks.some((i) => i.target === t.target && i.property === t.property)) rest(t.target, t.property, [0, t.keyframes[0].value]);
  }
  const gaze = ["x", "y"].map((axis) => {
    const clip = { name: "Look " + axis, fps: 60, duration: 60, loop: "oneShot", tracks: [] };
    for (const [target, distance] of [
      ["face", axis === "x" ? 10 : 6],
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
