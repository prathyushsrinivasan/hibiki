import { joint, fade, path, oval, line, save } from "./scene.mjs";
import { portrait, blossom } from "./portrait.mjs";
import { timelines, sparks } from "./motion.mjs";

const milk = "#fffcf5",
  cream = "#ffe8cf",
  red = "#ff6352",
  berry = "#aa4031",
  indigo = "#3f4163",
  blue = fade("#689ade", "#5076bd", -45, 50);

function tail(body) {
  const t = joint("tail", body, 86, -79);
  const shape =
    "M2 29 Q39 57 91 40 Q107 44 116 29 C146 21 170 -12 163 -40 Q172 -59 159 -71 C157 -97 125 -110 108 -95 Q87 -91 91 -68 Q81 -55 88 -45 Q77 -12 17 -31Z";
  path(t, shape, milk);
  path(t, "M29 30 Q117 46 158 -37 Q162 5 112 26 Q106 40 90 36 Q62 46 29 30Z", cream);
  path(t, "M55 43 Q75 12 52 -25 Q74 -23 84 -39 Q118 -32 129 19 Q90 43 55 43Z", "#ffb068");
  path(t, "M88 -45 Q81 -55 91 -68 Q87 -91 108 -95 C125 -110 157 -97 159 -71 Q172 -59 163 -40 Q150 -50 134 -44 Q116 -53 88 -45Z", "#594d50");
  line(t, "M107 -73 Q108 -82 116 -83 M126 -86 Q133 -88 140 -82", 5, "#857478");
  line(t, shape, 7);
}

function foot(body, side) {
  const leg = joint("foot" + side, body, side * 49, -84, { scaleX: side });
  const shape = "M-28 -3 L32 -6 Q38 20 33 39 Q46 43 45 53 C57 64 48 86 29 84 Q19 91 7 85 Q-12 91 -22 80 Q-38 72 -30 54 Q-36 38 -28 -3Z";
  path(leg, shape, milk);
  path(leg, "M-28 13 L30 13 L31 39 Q6 53 -28 44Z", cream);
  path(leg, "M-29 65 Q3 81 45 66 Q41 84 28 81 Q19 87 7 82 C-15 87 -30 75 -29 65Z", cream);
  line(leg, shape, 7);
  line(leg, "M7 85 Q3 77 8 72 M29 84 Q25 77 30 71", 4, "#bb7952");
}

function happi(torso) {
  const coat = "M-63 -119 C-99 -88 -81 -57 -94 -14 L-113 26 Q-122 42 -97 44 Q0 61 97 44 Q122 42 113 26 L94 -14 C81 -57 99 -88 63 -119Z";
  path(torso, coat, blue, 7, indigo);
  path(torso, "M-55 -106 L55 -106 L24 -25 L-24 -25Z", milk);
  // Wide indigo lapels, flower print and a line of pale stitching.
  for (const side of [-1, 1]) {
    const half = joint("coat" + side, torso, 0, 0, { scaleX: side });
    path(half, "M39 -109 L73 -107 L40 -27 L51 49 L19 51 L9 -22Z", indigo, 3, indigo);
    line(half, "M37 -90 L16 -31 M22 10 L27 46", 4, "#accdf3");
    line(half, "M62 38 L98 32", 4, "#a6d8ed");
    blossom(half, "print" + side, 75, 18, 0.52, "#ffe9d8", "#ffb549");
    oval(half, 95, 20, 3.5, 3.5, "#a6d8ed");
    oval(half, 57, 28, 3, 3, "#a6d8ed");
  }
  path(torso, "M-94 -36 Q0 -26 94 -36 Q102 -36 102 -26 L102 -6 Q102 1 94 2 Q0 14 -94 2 Q-102 1 -102 -6 L-102 -26 Q-102 -36 -94 -36Z",
    fade("#ff7352", "#ed4d49", -28, 1), 6, berry);
  line(torso, "M-98 -20 Q0 -8 98 -20", 5, "#ffbd69");
  const bow = joint("obi", torso, -46, -12);
  path(bow, "M-9 -5 Q-39 8 -45 41 L-29 34 L-18 45 Q-18 20 6 5Z", red, 5, berry);
  path(bow, "M-5 -10 Q18 -36 24 -20 L27 -2 Q29 14 1 4 Q-17 19 -27 11 L-32 -8 Q-34 -24 -5 -10Z", red, 5, berry);
  oval(bow, -4, -3, 10, 13, "#ff8955", 4, berry);
  const bell = joint("bell", torso, 0, -79);
  line(bell, "M0 4 L0 16", 9);
  oval(bell, 0, 22, 20, 20, fade("#ffe97e", "#ffae32", 5, 36), 5);
  line(bell, "M-20 21 Q0 15 20 21", 4.5);
  oval(bell, 0, 29, 4.5, 4.5, "#88502d");
  line(bell, "M0 33 L0 40", 4);
  oval(bell, -7, 10, 5, 3, "#fffccc");
}

function sleeve(torso, side) {
  const arm = joint("arm" + side, torso, side * 76, -78, { scaleX: side });
  const sleeve = joint("sleeve" + side, arm);
  path(sleeve, "M-10 7 Q-10 -26 18 -34 L78 -20 Q99 7 90 48 C86 69 55 75 26 73 Q6 71 0 44Z", blue, 6, indigo);
  path(sleeve, "M6 38 Q14 69 87 44 Q80 67 33 69 Q10 71 6 38Z", "#445c9c");
  path(sleeve, "M-7 2 Q23 24 84 -2 L90 22 Q35 49 -3 26Z", indigo, 5, indigo);
  line(sleeve, "M0 14 Q32 33 84 11", 5, milk);
  line(sleeve, "M24 45 L26 51 M38 45 L40 51", 5, "#aed2f7");

  const paw = joint("paw" + side, arm, 47, -15);
  const fluff = "M-38 9 Q-48 -2 -39 -15 C-42 -26 -34 -34 -24 -34 Q-15 -49 0 -42 Q14 -51 25 -36 Q40 -36 40 -20 Q51 -6 41 6 Q42 25 16 26 C-3 31 -33 26 -38 9Z";
  path(paw, fluff, milk);
  path(paw, "M-38 6 Q-6 24 41 4 Q39 24 15 25 Q-23 30 -38 6Z", cream);
  line(paw, fluff, 6.5);

  const curl = joint("curl" + side, paw, 0, 0, { opacity: 0 });
  line(curl, "M-23 -34 Q-24 -28 -19 -24 M0 -42 Q-3 -37 0 -31 M24 -35 Q19 -31 20 -26", 4, "#c6895b");
  const beans = joint("pads" + side, paw, 0, -5);
  path(beans, "M-17 8 C-18 1 -8 -11 0 -11 C9 -11 22 4 16 11 Q12 16 2 13 Q-14 18 -17 8Z", "#ff9686");
  for (const [x, y] of [[-23, -9], [-8, -22], [10, -22], [25, -9]])
    oval(beans, x, y, 5.5, 6.5, "#ff9f91");
}

function shoulder(torso, side) {
  // Unfold the back of the sleeve as the paw reaches past the cheek.
  const shoulder = joint("shoulder" + side, torso, side * 70, -72, { scaleX: side });
  path(shoulder, "M0 -35 Q42 -42 95 -32 L94 29 Q48 38 0 26", "#5076bd", 6, indigo);
}

const body = joint("jump", undefined, 300, 580);
tail(body);
for (const side of [-1, 1]) foot(body, side);
const torso = joint("torso", body, 0, -103);
happi(torso);
for (const side of [-1, 1]) shoulder(torso, side);
portrait(torso);
for (const side of [-1, 1]) sleeve(torso, side);
sparks();
await save(timelines());
