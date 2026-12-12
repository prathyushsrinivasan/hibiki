import { joint, fade, path, oval, line, save } from "./scene.mjs";
import { portrait } from "./portrait.mjs";
import { timelines, sparks } from "./motion.mjs";

const milk = "#fffcf6",
  red = "#f34042",
  border = "#28263f";
const blue = fade("#4182e5", "#3052b0", -45, 48);

function tail(body) {
  const t = joint("tail", body, 86, -79);
  path(t, "M6 28 Q56 56 125 12 Q162 -12 159 -64 C155 -106 100 -109 98 -67 Q103 -20 48 -22 L0 -30Z", milk, 7);
  path(t, "M68 33 Q79 3 56 -19 Q81 -19 92 -37 Q120 -28 123 9 Q98 26 68 33Z", "#ff9d39");
  path(t, "M95 -43 Q101 -55 101 -68 C101 -102 151 -103 156 -64 Q158 -47 154 -34 Q134 -52 95 -43Z", "#504357");
  path(t, "M12 15 Q105 42 154 -37 Q141 57 10 28Z", "#40402848");
  line(t, "M115 -74 Q121 -86 134 -81", 5, "#887484");
}

function foot(body, side) {
  const leg = joint("foot" + side, body, side * 48, -84, { scaleX: side });
  path(leg, "M-31 -5 L32 -12 L32 36 Q53 47 49 68 Q48 85 17 85 L-9 85 Q-32 85 -32 64Z", milk, 7);
  path(leg, "M-28 3 L28 1 L29 36 Q7 42 -28 31Z", "#e4dce3");
  path(leg, "M-28 65 Q1 81 45 67 Q42 82 17 82 L-8 82 Q-28 81 -28 65Z", "#e4dce3");
  line(leg, "M12 83 Q10 76 14 71 M31 81 Q31 74 34 71", 4.5, "#a58282");
}

function happi(torso) {
  const coat = "M-68 -118 C-103 -95 -84 -53 -96 -16 L-116 32 Q-120 42 -105 45 Q0 64 105 45 Q120 42 116 32 L96 -16 C84 -53 103 -95 68 -118Z";
  path(torso, coat, blue, 7, border);
  path(torso, "M-88 -72 Q-80 -40 -62 -20 L-93 -13 Q-86 -58 -88 -72 M88 -72 Q80 -40 62 -20 L93 -13 Q86 -58 88 -72Z", "#234083");
  // Seigaiha trim and dark woven lapels.
  for (const side of [-1, 1]) {
    const half = joint("coat" + side, torso, 0, 0, { scaleX: side });
    line(half, "M27 40 L104 34", 4.5, "#88dadd");
    for (let i = 0; i < 2; i++) {
      const wave = joint("wave" + side + "-" + i, half, 55 + i * 33, 30 - i * 3);
      for (const r of [6, 12, 18]) line(wave, `M${-r} 0 Q${-r} ${-r} 0 ${-r} Q${r} ${-r} ${r} 0`, 3.5, "#bde9e7");
    }
    path(half, "M10 -19 L33 -18 L42 49 L13 51Z", "#222440", 3, border);
  }
  path(torso, "M-53 -111 L54 -111 L25 -22 L-25 -22Z", milk);
  for (const side of [-1, 1]) {
    const lapel = joint("lapel" + side, torso, 0, 0, { scaleX: side });
    path(lapel, "M38 -111 L71 -106 L42 -19 L9 -19Z", "#262844", 3, border);
    line(lapel, "M36 -97 L11 -29", 4, "#80c6ff");
    path(lapel, "M36 -68 L44 -54 L30 -47 L24 -59Z", milk);
    line(lapel, "M26 -40 L35 -37", 4, milk);
  }
  path(
    torso,
    "M-98 -38 Q0 -27 98 -38 Q106 -37 106 -26 L106 -5 Q106 2 95 3 Q0 13 -95 3 Q-106 2 -106 -5 L-106 -26 Q-106 -37 -98 -38Z",
    fade("#ff5c43", "#d4213c", -29, 0),
    6,
  );
  line(torso, "M-100 -24 Q0 -11 100 -24", 4, "#ffb358");
  const bow = joint("obi", torso, -59, -15);
  path(bow, "M-9 -5 Q-37 3 -53 34 L-32 31 L-24 44 Q-21 21 6 5Z", red, 5);
  path(bow, "M-5 -14 Q18 -37 24 -20 L29 -3 Q29 13 1 4 Q-17 19 -27 11 L-33 -8 Q-33 -24 -5 -14Z", red, 5);
  oval(bow, -4, -5, 11, 14, "#ff6946", 4);
  const bell = joint("bell", torso, 0, -74);
  line(bell, "M0 4 L0 16", 9);
  oval(bell, 0, 22, 21, 20, fade("#ffec6a", "#f78a20", 5, 35), 5);
  path(bell, "M-18 22 L17 22 Q13 35 -5 35 Q-16 32 -18 22Z", "#ffca2f");
  line(bell, "M-21 21 Q0 15 21 21", 5);
  oval(bell, 0, 30, 4.5, 4.5, border);
  line(bell, "M0 33 L0 40", 4);
  oval(bell, -8, 11, 5, 3, "#fffccc");
}

function sleeve(torso, side) {
  const arm = joint("arm" + side, torso, side * 76, -78, { scaleX: side });
  const sleeve = joint("sleeve" + side, arm);
  path(sleeve, "M-7 7 Q-9 -26 18 -34 L81 -20 Q94 0 95 50 Q90 68 60 72 L26 78 Q7 76 6 57Z", blue, 6, border);
  path(sleeve, "M6 30 Q11 56 39 58 L90 45 Q90 66 55 70 L27 75 Q12 74 10 57Z", "#243e8f");
  path(sleeve, "M-3 3 Q21 25 85 4 L94 24 Q38 47 0 22Z", "#1d2441", 4, border);
  line(sleeve, "M2 12 Q32 30 88 12", 6, milk);
  line(sleeve, "M22 46 L24 54 M37 46 L39 54", 5, "#77aefe");

  const paw = joint("paw" + side, arm, 47, -15);
  path(paw, "M-30 20 Q-44 10 -39 -10 Q-35 -24 -24 -26 C-22 -42 -2 -47 7 -38 Q20 -42 28 -30 Q46 -26 43 -2 Q42 17 29 23 Q-4 32 -30 20Z", milk, 6);
  path(paw, "M-34 9 Q-15 21 36 10 Q32 23 18 22 Q-15 29 -34 16Z", "#e4dce3");

  const curl = joint("curl" + side, paw, 0, 0, { opacity: 0 });
  line(curl, "M-11 -31 Q-15 -25 -11 -19 M10 -34 Q6 -28 10 -22", 4, "#906969");
  const beans = joint("pads" + side, paw, 0, -5);
  path(beans, "M-15 10 C-22 3 -10 -9 0 -10 C11 -11 24 5 16 11 Q12 15 2 12 Q-10 16 -15 10Z", "#ff9a9b");
  for (const [x, y] of [
    [-22, -9],
    [-7, -21],
    [10, -21],
    [25, -9],
  ])
    oval(beans, x, y, 5, 6, "#ff9a9b");
}

const ground = joint("ground", undefined, 300, 580);
oval(ground, 0, 0, 152, 20, "#40311f5d");
oval(ground, 0, 0, 108, 12, "#60291b4e");
const body = joint("jump", undefined, 300, 580);
tail(body);
for (const side of [-1, 1]) foot(body, side);
const torso = joint("torso", body, 0, -103);
happi(torso);
portrait(torso);
for (const side of [-1, 1]) sleeve(torso, side);
sparks();
save(timelines());
