import { joint, fade, path, oval, line } from "./scene.mjs";

const milk = "#fffcf5",
  apricot = "#ffb369",
  charcoal = "#594d50",
  ink = "#392521",
  red = "#fa5950",
  berry = "#ab4032";

function ear(head, side) {
  const e = joint("ear" + side, head, side * 111, -66, { scaleX: side });
  const dark = side === 1;
  path(e, "M-65 -29 Q-46 -81 11 -111 C34 -124 45 -112 49 -90 Q57 -40 43 13Z", dark ? charcoal : apricot, 7, dark ? "#533b34" : "#b36a36");
  path(e, "M-19 -83 Q20 -117 32 -106 Q35 -104 32 -101 Q16 -103 -19 -83Z", dark ? "#837274" : "#ffda99");
  path(e, "M-39 -40 Q-10 -77 18 -88 C36 -97 36 -51 30 -24Z", "#ffb0a0", 5, dark ? "#463238" : "#dc7749");
  path(e, "M-29 -45 Q-5 -73 19 -83 Q28 -82 28 -70 Q15 -75 -29 -45Z", "#f48c80");
  path(e, "M-30 -27 C-31 -38 -20 -47 -8 -45 Q-9 -60 11 -62 L8 -51 C24 -59 31 -49 26 -38 Q38 -36 33 -20Z", milk, 4, "#d89466");
}

// The same round, five-petal motif is embroidered on the happi.
export function blossom(parent, name, x, y, scale, color, center) {
  const flower = joint(name, parent, x, y, { scaleX: scale, scaleY: scale, rotation: -9 });
  for (let i = 0; i < 5; i++) {
    const petal = joint(name + "-petal" + i, flower, 0, 0, { rotation: i * 72 });
    path(petal, "M0 1 C-16 -5 -17 -26 -5 -27 Q-1 -27 0 -24 Q5 -30 10 -24 C17 -17 10 -4 0 1Z", color);
  }
  oval(flower, 0, 0, 8, 8, center);
}

function hachimaki(head) {
  const band = joint("hachimaki", head, 0, -96);
  const cord = "M-157 30 C-87 -7 88 -7 157 30";
  line(band, cord, 39, "#954432");
  line(band, cord, 28, "#dd413f");
  line(band, "M-157 27 C-87 -10 88 -10 157 27", 21, red);
  for (let i = -5; i <= 5; i++) {
    const x = i * 28;
    const twist = joint("cord" + i, band, x, 2 + 0.00108 * x * x, { rotation: x * 0.14 });
    path(twist, "M-16 11 C-7 7 -8 -10 3 -13 Q9 -15 17 -11 C8 -6 11 8 -2 13 Q-10 15 -16 11Z", milk);
    path(twist, "M-16 11 Q-12 9 -10 6 Q-5 10 5 8 Q0 16 -16 11Z", "#ffd6b6");
  }
  const knot = joint("knot", band, -141, 23);
  const upper = joint("upper-tie", knot);
  path(upper, "M-7 3 C-37 1 -71 -28 -69 -42 Q-51 -46 -42 -60 Q-19 -61 3 -8Z", red, 6, berry);
  path(upper, "M-58 -40 Q-47 -45 -42 -52 L-36 -47 Q-41 -39 -52 -34Z", milk);
  path(upper, "M-5 1 Q-24 -26 -43 -29 Q-32 -13 -5 1Z", "#d83b39");
  const lower = joint("lower-tie", knot);
  path(lower, "M-5 -9 C-36 -24 -78 3 -76 14 Q-60 18 -51 35 Q-25 17 2 16Z", red, 6, berry);
  path(lower, "M-68 12 L-62 6 Q-51 11 -44 23 L-51 29 Q-56 18 -68 12Z", milk);
  line(lower, "M-39 10 Q-28 3 -11 5", 4, "#c73b3a");
  oval(knot, 0, 0, 31, 31, "#e34c4d", 6, berry);
  blossom(knot, "sakura", 0, 0, 1, "#fff0e6", "#ffb72e");
  oval(knot, -2, -3, 3, 2, "#fff1a1");
}

function eye(face, side) {
  const x = side * 73;
  const lid = joint("lid" + side, face, x, 12);
  const e = joint("eye" + side, lid);
  oval(e, 0, 0, 15, 20, fade("#291b19", "#532d22", 2, 18));
  oval(e, -4, -7, 4.5, 5, "#fffdf5");
  const blink = joint("blink" + side, face, x, 12, { opacity: 0 });
  line(blink, "M-16 0 Q-1 7 16 0", 6, ink);
  const smile = joint("smile" + side, face, x, 10, { opacity: 0, scaleX: side });
  path(smile, "M-23 4 C-17 -17 14 -20 24 6 Q25 11 20 9 C6 -4 -7 -5 -18 8 Q-25 12 -23 4Z", ink);
  const brow = joint("brow" + side, face, x, -37, { scaleX: side });
  line(brow, "M-8 6 Q0 1 9 5", 5, "#dca16d");
}

export function portrait(torso) {
  const neck = joint("neck", torso, 0, -110);
  const head = joint("head", neck, 0, -87);
  for (const side of [-1, 1]) ear(head, side);
  const skull =
    "M-166 -25 C-166 -86 -119 -128 -57 -134 Q-45 -144 -28 -138 C-17 -153 5 -149 11 -141 Q26 -151 43 -136 Q62 -140 74 -128 C134 -118 167 -69 166 -25 " +
    "Q185 -16 182 2 C201 7 204 32 189 40 Q202 60 176 70 C174 88 149 96 135 91 Q122 105 101 101 C72 116 22 106 9 113 Q-7 119 -22 111 " +
    "C-52 116 -82 111 -99 104 Q-122 108 -136 92 C-155 98 -174 86 -176 71 Q-201 65 -191 42 C-210 31 -202 6 -183 3 Q-188 -12 -166 -25Z";
  path(head, skull, milk);
  path(head, "M-188 43 Q-167 65 -145 59 Q-137 79 -111 73 C-94 93 -51 82 -36 90 Q-17 99 4 92 C37 97 72 84 97 84 Q125 85 137 71 Q166 78 188 42 Q194 60 172 68 Q165 91 133 87 Q119 102 99 97 Q76 108 23 106 Q-3 118 -20 107 C-62 111 -92 102 -99 100 Q-122 103 -134 88 Q-162 94 -173 68 Q-195 62 -188 43Z", "#ffe9d4");
  path(head, "M-166 -25 C-166 -86 -119 -128 -57 -134 Q-45 -144 -28 -138 Q-16 -121 -27 -102 C-40 -77 -56 -62 -89 -60 Q-107 -57 -112 -36 Q-116 -19 -134 -19 Q-144 -6 -181 2 Q-185 -13 -166 -25Z", apricot);
  path(head, "M-162 -34 Q-137 -41 -133 -30 Q-141 -27 -164 -22 M-174 -15 Q-146 -22 -148 -14 L-181 -4Z", "#ee8c47");
  path(head, "M43 -136 Q62 -140 74 -128 C134 -118 167 -69 166 -25 Q182 -15 182 1 C160 4 156 -6 145 -7 Q131 -5 124 -23 Q108 -29 110 -45 C104 -65 77 -54 62 -74 Q48 -88 54 -106Z", charcoal);
  line(head, "M-101 -114 Q-81 -124 -66 -124", 5, "#ffdb98");
  line(head, "M82 -116 Q93 -114 101 -108", 5, "#82706e");
  line(head, skull, 7);
  line(head, "M-31 -119 Q-28 -128 -21 -130 M-14 -123 L-12 -129", 5, "#e8ae72");
  hachimaki(head);

  const face = joint("face", head);
  for (const side of [-1, 1]) {
    const cheek = joint("cheek" + side, face, side * 103, 39, { scaleX: side });
    const blush = joint("blush" + side, cheek, 0, 0, { scaleY: 0.55 });
    oval(blush, 0, 0, 42, 42, {
      type: "radial", start: { x: 0, y: 0 }, end: { x: 42, y: 0 },
      stops: [{ color: "#ffb0a0" }, { color: "#bcffb6a6" }, { color: "#00ffb6a6" }],
    });
    line(cheek, "M-15 4 L-10 -5 M-3 5 L2 -6 M9 4 L14 -4", 3.8, "#fa8d80");
    const whiskers = joint("whiskers" + side, head, side * 162, 24, { scaleX: side });
    line(whiskers, "M3 0 Q26 -6 51 -5 M4 13 Q24 17 41 25", 5.5, "#ac6f4c");
    eye(face, side);
  }
  const mouth = joint("mouth", face, 0, 35);
  const laugh = joint("laugh", mouth, 0, 0, { scaleY: 0.05, opacity: 0 });
  path(laugh, "M-32 0 Q-13 5 0 -6 Q15 5 32 0 C30 58 -22 65 -32 0Z", "#bd5241", 5, ink);
  path(laugh, "M-23 21 Q-2 9 25 18 C17 46 -9 51 -23 21Z", "#ff8b78");
  line(mouth, "M-35 -2 C-27 7 -11 4 0 -6 C11 4 27 7 35 -2", 5.5, ink);
  path(mouth, "M-11 -22 C-11 -30 11 -30 11 -22 Q11 -18 2 -14 Q0 -13 -3 -14 Q-11 -18 -11 -22Z", ink);
}
