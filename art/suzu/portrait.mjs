import { joint, fade, path, oval, line } from "./scene.mjs";

const milk = "#fffcf3",
  honey = "#ffac49",
  soot = "#474053";
const pink = "#ff988a",
  red = "#ef3643";

function ear(head, side) {
  const e = joint("ear" + side, head, side * 113, -64, { scaleX: side });
  path(e, "M-74 -28 Q-48 -88 5 -112 C21 -120 31 -119 38 -101 Q58 -47 40 26Z", side === 1 ? soot : honey, 7);
  path(e, "M-55 -47 Q-28 -88 10 -105 Q25 -112 32 -98 Q23 -103 11 -97 Q-17 -84 -55 -47Z", side === 1 ? "#76667a" : "#ffda87");
  path(e, "M-37 -42 Q-20 -74 11 -89 Q20 -94 23 -82 Q33 -45 20 -18Z", pink, 4.5);
  path(e, "M-31 -44 Q-12 -71 13 -83 Q19 -62 4 -41Z", "#ed636c");
  path(e, "M-39 -20 Q-32 -44 -7 -58 L-11 -44 Q-2 -52 16 -53 L7 -37 Q19 -40 26 -35 L18 -13Z", milk);
}

function hachimaki(head) {
  const band = joint("hachimaki", head, 0, -89);
  // Paired twists follow the curved crown.
  const cord = "M-150 19 C-84 -12 80 -12 149 18";
  line(band, cord, 37);
  line(band, cord, 26, "#bd243b");
  line(band, "M-150 16 C-84 -15 80 -15 149 15", 20, red);
  for (let i = -5; i <= 5; i++) {
    const x = i * 26.4;
    const twist = joint("cord" + i, band, x, -4 + 0.00098 * x * x, { rotation: x * 0.12 });
    path(twist, "M-15 11 C-6 7 -9 -9 3 -13 Q9 -15 17 -11 C6 -6 11 7 -3 13 Q-10 15 -15 11Z", milk);
    path(twist, "M-15 11 Q-11 9 -9 6 Q-4 10 4 8 Q-1 16 -15 11Z", "#e6ced0");
  }
  const knot = joint("knot", band, -131, 9);
  const upper = joint("upper-tie", knot);
  path(upper, "M-7 2 Q-47 1 -76 -42 Q-52 -46 -41 -63 Q-16 -56 4 -8Z", red, 6);
  path(upper, "M-65 -43 Q-51 -48 -43 -57 L-35 -51 Q-44 -39 -59 -35Z", milk);
  path(upper, "M-6 -5 Q-26 -28 -47 -33 Q-34 -14 -6 -5Z", "#b51e42");
  const lower = joint("lower-tie", knot);
  path(lower, "M-5 -9 Q-48 -14 -74 24 Q-58 27 -45 45 Q-29 20 2 16Z", red, 6);
  path(lower, "M-66 23 L-60 16 Q-46 21 -39 31 L-45 39 Q-52 28 -66 23Z", milk);
  line(lower, "M-35 13 Q-23 3 -8 3", 5, "#ba2242");
  path(knot, "M-23 9 Q-28 -4 -16 -19 Q-9 -26 10 -19 Q29 -13 20 9 Q14 27 -6 22 Q-22 18 -23 9Z", milk, 5.5);
  path(knot, "M-21 -3 L-15 -15 Q-7 -9 10 -7 L20 -5 Q21 3 16 9 Q-3 9 -21 -3Z", red);
  line(knot, "M-12 12 L1 16", 3, "#e8cbd3");
}

function eye(face, side) {
  const lid = joint("lid" + side, face, side * 78, 10);
  const e = joint("eye" + side, lid);
  oval(e, 0, 0, 24, 31, fade("#251c30", "#58343c", -23, 21), 2, "#322333");
  path(e, "M-18 10 C-9 21 9 21 18 10 C17 31 -17 32 -18 10Z", "#b76638");
  path(e, "M-10 21 Q0 25 10 21 Q1 30 -10 21Z", "#ffc567");
  oval(e, -7, -12, 8.5, 9.5, "#fff");
  oval(e, 11, 5, 4, 4, "#fff9e5");
  const blink = joint("blink" + side, face, side * 78, 10, { opacity: 0 });
  line(blink, "M-21 1 Q-1 6 21 0", 6.5);
  const smile = joint("smile" + side, face, side * 78, 10, { opacity: 0 });
  line(smile, "M-21 5 Q0 -23 21 5", 10);
  const brow = joint("brow" + side, face, side * 78, -37, { scaleX: side });
  line(brow, "M-9 0 Q1 -6 10 0", 5, "#704136");
}

export function portrait(torso) {
  const neck = joint("neck", torso, 0, -110);
  const head = joint("head", neck, 0, -87);
  for (const side of [-1, 1]) ear(head, side);
  const skull =
    "M-163 -5 C-163 -97 -85 -136 2 -136 C103 -136 167 -80 164 -8 Q182 6 184 24 L174 21 Q186 33 184 43 L169 42 C154 91 83 108 0 108 C-85 108 -152 91 -169 43 L-184 43 Q-186 33 -174 21 L-184 24 Q-182 6 -163 -5Z";
  path(head, skull, fade("#fff7de", "#fffef9", -131, -36));
  path(head, "M-169 43 Q-124 90 4 91 Q126 91 169 42 C154 91 83 108 0 108 C-85 108 -152 91 -169 43Z", "#e7dfe7");
  path(head, "M-165 -3 C-163 -97 -85 -136 -1 -136 C-25 -128 -23 -95 -40 -78 C-65 -50 -91 -64 -105 -36 C-121 -6 -145 -15 -165 -3Z", honey);
  path(head, "M-163 -9 Q-154 -65 -118 -84 L-72 -79 Q-117 -69 -122 -42 Q-128 -22 -163 -9Z", "#ff913a");
  path(head, "M-151 -51 Q-132 -47 -128 -41 Q-128 -33 -157 -34 M-160 -26 Q-141 -24 -144 -20 L-163 -13Z", "#df632e");
  path(head, "M29 -134 C110 -130 166 -78 164 -8 C148 1 115 -14 110 -38 C104 -65 70 -54 58 -71 C45 -92 58 -117 29 -134Z", soot);
  path(head, "M-82 -119 Q-60 -130 -25 -131 Q-53 -126 -77 -113Z", "#ffd58c");
  path(head, "M66 -121 Q101 -110 123 -89 Q92 -110 66 -113Z", "#706074");
  line(head, skull, 7);
  hachimaki(head);
  const face = joint("face", head);
  for (const side of [-1, 1]) {
    const cheek = joint("cheek" + side, face, side * 115, 40, { scaleX: side });
    oval(cheek, 0, 0, 25, 13, fade("#ffab9d", "#ffc7b0", -5, 11));
    line(cheek, "M-11 1 L-8 -4 M0 2 L3 -4 M10 2 L13 -3", 3.7, "#f47772");
    const whiskers = joint("whiskers" + side, head, side * 148, 25, { scaleX: side });
    line(whiskers, "M3 1 Q28 -6 53 -8 M1 12 Q24 15 45 23", 5.5);
    eye(face, side);
  }
  const mouth = joint("mouth", face, 0, 35);
  const laugh = joint("laugh", mouth, 0, 0, { opacity: 0, scaleY: 0.05 });
  path(laugh, "M-23 1 Q0 -10 23 1 C21 47 -21 47 -23 1Z", "#672d41", 5);
  path(laugh, "M-15 17 Q-4 8 14 15 C10 34 -9 35 -15 17Z", "#ff7c81");
  line(mouth, "M-30 -1 C-26 10 -8 9 0 -4 C8 9 26 10 30 -1 M0 -5 L0 -13", 5.8);
  path(mouth, "M-10 -17 C-13 -24 13 -24 10 -17 Q0 -4 -10 -17Z", "#f58370", 4.5);
  oval(mouth, -3, -18, 2.5, 1.4, "#ffe0b6");
}
