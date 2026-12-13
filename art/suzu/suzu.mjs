import { joint, path, line, save } from "./scene.mjs";
import { portrait, honey, milk, soot } from "./portrait.mjs";
import { timelines } from "./motion.mjs";

const blue = "#8cbcd6",
  seam = "#58698c",
  indigo = "#49597a";
const red = "#f8684c",
  edge = "#b8492f";

function tail(body) {
  const t = joint("tail", body, 74, -72);
  const plume =
    "M-5 -12 C21 -24 67 -10 77 -47 C79 -53 78 -63 84 -72 Q83 -98 102 -111 C124 -130 157 -113 160 -94 Q175 -78 166 -55 C175 -34 152 1 135 8 Q126 25 101 26 Q85 39 60 34 C39 41 10 28 -1 16Z";
  path(t, plume, milk);
  path(t, "M82 -66 Q83 -100 102 -111 C124 -130 157 -113 160 -94 Q171 -82 168 -64 Q153 -67 145 -61 C131 -70 124 -60 117 -56 Q101 -69 82 -66Z", soot);
  path(t, "M30 -14 Q57 -14 76 -41 Q98 -40 108 -18 Q119 -16 125 17 Q115 26 101 26 Q81 41 60 34 C59 9 48 -6 30 -14Z", honey);
  line(t, plume, 7.3);
  line(t, "M166 -50 L178 -57 M168 -44 L177 -43 M101 27 L106 31", 5);
  line(t, "M112 -117 Q113 -121 118 -124 M120 -116 L128 -122", 5.5, "#a56e46");
  path(t, "M86 -47 C83 -55 87 -60 93 -55 C98 -48 93 -45 86 -47Z", soot);
}

function feet(body) {
  const left = joint("foot-1", body, -54, -65);
  path(left, "M-21 -17 Q-38 0 -33 21 Q-55 27 -51 46 C-55 60 -39 70 -28 66 C-15 76 -2 69 3 66 Q23 69 27 52 Q36 40 31 18 L25 -10Z", milk, 7);
  path(left, "M-31 15 Q-13 33 28 29 L25 -1 L-29 0Z", "#ffedd0");
  line(left, "M-29 65 Q-37 59 -30 50 M3 66 Q-7 63 -5 55", 5);
  const heel = joint("foot1", body, 49, -67);
  path(heel, "M-30 -15 Q-34 13 -30 33 C-37 56 -21 68 -8 66 Q2 73 15 67 C26 71 41 66 44 58 C56 53 56 30 34 24 Q38 13 28 -10Z", milk, 7.3);
  path(heel, "M-28 11 L30 6 L32 23 Q12 32 -27 32Z", "#ffedd0");
  line(heel, "M17 66 Q20 59 15 54 M44 58 Q45 51 40 48", 4.6);
  line(heel, "M-27 34 L-33 31", 4.6);
}

// As the knee lifts, the sole swings in front of the hem of the coat.
function kickingPaw(body) {
  const kick = joint("kick", body, 72, -26);
  path(kick, "M-19 -33 C-16 -47 -1 -53 8 -43 C25 -48 32 -37 33 -26 Q46 -19 42 1 Q46 18 34 30 C24 49 3 54 -12 47 Q-32 45 -37 18 L-43 0 Q-45 -25 -19 -33Z", milk, 6.7);
  path(
    kick,
    "M-13 6 C-10 -12 8 -12 10 -2 C19 14 3 18 -6 16 Q-15 15 -13 6Z M-21 -16 C-18 -25 -8 -22 -10 -14 Q-16 -5 -21 -16Z M-7 -28 Q-4 -35 2 -29 Q6 -19 -3 -19 Q-8 -21 -7 -28Z M9 -24 C10 -35 22 -32 20 -21 Q15 -13 9 -24Z M20 -10 Q24 -19 29 -13 Q33 -6 24 -4 Q19 -4 20 -10Z",
    "#dd8857",
  );
}

function jacket(torso) {
  // The fluffy belly peeks out where the two coat hems part.
  path(torso, "M-77 -56 C-105 0 -87 55 -46 57 Q-36 65 -16 60 Q4 70 22 58 C63 62 90 21 65 -52Z", milk, 6.8);
  const outer =
    "M-62 -124 C-98 -108 -104 -79 -102 -52 Q-98 -23 -113 5 Q-122 22 -123 28 C-119 39 -84 51 -49 53 Q-29 55 -24 43 L-6 8 Q3 6 8 13 Q16 44 44 52 C72 52 108 37 119 24 Q123 19 111 0 Q99 -22 96 -50 C103 -88 87 -114 45 -133Z";
  path(torso, outer, blue, 6.8, seam);
  path(torso, "M-67 -99 Q-23 -71 2 -36 L45 -102Z", milk);
  path(torso, "M-71 -106 Q-47 -52 -20 -19 Q-28 10 -50 49 L-29 48 L-2 -20 Q-28 -78 -49 -109Z", indigo);
  path(torso, "M34 -106 C13 -71 11 -58 -13 -34 Q-8 11 29 45 Q37 51 53 48 C40 27 22 5 14 -27 Q43 -57 58 -102Z", indigo);
  line(torso, "M33 -82 Q27 -67 10 -47 M14 -1 Q21 14 32 27 M-20 8 L-32 34", 4, milk);
  // A single hand-painted plum blossom and two loose petals, no repeating tile.
  path(torso, "M-83 16 C-99 16 -100 2 -90 1 Q-83 1 -81 7 C-79 -8 -64 -5 -67 6 Q-68 10 -71 12 C-55 7 -57 24 -69 23 C-60 37 -79 39 -79 26 C-86 40 -101 26 -83 16Z", milk);
  path(torso, "M-83 14 Q-81 9 -76 11 Q-71 13 -75 20 Q-85 24 -83 14Z", "#ffbb52");
  path(torso, "M64 21 Q61 8 73 7 Q83 13 64 21Z M75 26 Q87 13 92 22 Q90 31 75 26Z", milk);

  // A loose knot sits on the hip opposite the lower paw.
  path(torso, "M-97 -33 C-37 -14 39 -25 94 -40 Q103 -34 102 -13 Q53 10 -20 9 Q-69 12 -101 -2Z", red, 6, edge);
  line(torso, "M-82 -15 Q-28 -2 46 -17", 4, "#ffbf74");
  const bow = joint("obi", torso, 67, -24);
  path(bow, "M-9 0 Q-18 14 -9 40 L3 31 L13 32 Q5 17 9 -3Z", red, 5.8, edge);
  path(bow, "M-4 -6 C-25 -29 -37 -20 -26 6 Q-21 15 -6 6 C19 20 39 16 31 0 Q31 -24 7 -12Z", red, 5.6, edge);
  path(bow, "M-9 -6 Q-8 -16 3 -13 C15 -14 9 7 5 8 Q-12 14 -9 -6Z", "#ff9364", 4.8, edge);
  const bell = joint("bell", torso, -8, -87);
  line(bell, "M-4 0 L-2 20", 9, edge);
  path(bell, "M-17 28 C-17 8 15 3 18 25 C21 44 -14 53 -17 28Z", "#ffca52", 5, "#aa6230");
  line(bell, "M-16 28 Q-2 23 17 24 M2 35 L3 41", 4, "#ab602a");
  path(bell, "M-3 32 C0 28 7 30 6 35 Q2 40 -2 36Z", "#a0532a");
}

function pads(paw, side) {
  const beans = joint("pads" + side, paw, 0, 0, { opacity: 0 });
  path(
    beans,
    "M-12 10 C-16 1 -2 -12 6 -7 C17 -1 15 14 7 14 Q-10 18 -12 10Z M-25 -7 C-26 -16 -16 -17 -15 -8 C-15 -2 -23 -1 -25 -7Z M-13 -20 C-13 -29 -4 -30 -4 -22 C-2 -13 -13 -12 -13 -20Z M4 -20 C3 -30 15 -29 14 -21 C12 -14 4 -13 4 -20Z M18 -8 Q17 -16 24 -15 C31 -11 25 -1 20 -4Z",
    "#e48f69",
  );
}

function sleeves(torso) {
  const l = joint("arm-1", torso, -83, -66);
  path(l, "M26 12 Q16 42 -9 46 C-22 56 -52 58 -61 39 Q-69 32 -64 15 Q-70 -6 -59 -32 C-52 -49 2 -50 22 -27Z", blue, 6.5, seam);
  path(l, "M-64 -12 Q-42 21 24 16 L23 -9 L-56 -34Z", indigo, 4, indigo);
  line(l, "M-58 -10 Q-43 6 -21 7", 4.2, milk);
  line(l, "M-49 14 L-51 20 M-41 19 Q-44 25 -41 30", 4.2, seam);
  const paw = joint("paw-1", l, -10, -21);
  path(
    paw,
    "M-41 6 Q-49 -6 -38 -19 Q-37 -30 -27 -33 C-21 -44 -3 -47 6 -42 Q25 -44 31 -29 C42 -26 46 -6 39 3 Q44 16 30 23 C29 31 17 36 10 34 C-1 47 -20 39 -23 33 Q-37 35 -41 22 Q-46 16 -41 6Z",
    milk,
  );
  line(
    paw,
    "M-38 25 Q-46 18 -41 6 Q-49 -6 -38 -19 Q-37 -30 -27 -33 C-21 -44 -3 -47 6 -42 Q25 -44 31 -29 C42 -26 46 -6 39 3 Q44 16 30 23 C29 31 17 36 10 34 C-1 47 -20 39 -23 33",
    6.6,
  );
  const curl = joint("curl-1", paw);
  line(curl, "M-23 33 L-26 29 M10 34 Q15 25 11 21 M30 23 Q34 18 29 11", 5.4);
  line(curl, "M-36 -22 L-43 -25 M-31 -28 L-34 -34", 4.8);
  pads(paw, -1);

  const r = joint("arm1", torso, 83, -78);
  path(r, "M-23 11 C-18 41 -4 38 11 48 C32 59 52 54 57 45 Q68 45 64 28 Q72 15 56 -34 C38 -52 4 -43 -10 -33Z", blue, 6.6, seam);
  path(r, "M-17 -21 Q31 -15 53 -41 L62 -22 Q46 -1 -18 5Z", indigo, 5.4, indigo);
  line(r, "M-8 -7 Q36 -7 56 -26", 4.4, milk);
  line(r, "M38 10 L42 18 M47 6 L49 10", 4, seam);
  const other = joint("paw1", r, 10, -43);
  path(
    other,
    "M-42 3 C-47 -6 -38 -19 -31 -22 C-27 -39 -12 -42 1 -40 Q14 -45 24 -33 C38 -27 45 -13 39 -3 Q46 5 37 17 Q35 29 22 31 C12 44 -2 40 -7 37 C-21 43 -40 28 -39 15Z",
    milk,
  );
  line(
    other,
    "M-42 3 C-47 -6 -38 -19 -31 -22 C-27 -39 -12 -42 1 -40 Q14 -45 24 -33 C38 -27 45 -13 39 -3 Q46 5 37 17 Q35 29 22 31 C12 44 -2 40 -7 37 C-21 43 -40 28 -39 15",
    6.8,
  );
  const tuck = joint("curl1", other);
  line(tuck, "M-7 37 Q-12 32 -6 24 M22 31 Q20 37 4 39", 5.4);
  line(tuck, "M39 -14 L44 -20 M37 -20 L39 -24", 4.4);
  pads(other, 1);
}

const body = joint("jump", undefined, 300, 580);
tail(body);
feet(body);
const torso = joint("torso", body, 0, -103);
jacket(torso);
portrait(torso);
sleeves(torso);
kickingPaw(body);
await save(timelines());
