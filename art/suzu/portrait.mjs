import { joint, path, oval, line } from "./scene.mjs";

export const milk = "#fffbef",
  honey = "#ffc67e",
  soot = "#655453";
const ink = "#24160e",
  peach = "#ffb094";

// A low, out-turned ear on the knot side and a tall, curled tip opposite it.
function ears(head) {
  const near = joint("left-ear", head, -102, -68);
  path(near, "M-41 48 C-54 32 -64 10 -67 -15 Q-70 -21 -69 -30 C-77 -77 -74 -99 -49 -94 Q-20 -90 12 -62 Q28 -54 41 -33Z", honey, 7.4);
  path(near, "M-44 5 C-53 -11 -58 -66 -50 -67 Q-35 -69 -3 -34 L-26 4Z", peach);
  line(near, "M-53 -34 Q-57 -68 -50 -67 Q-44 -68 -32 -60", 5.4, "#d98552");
  path(near, "M-54 -6 Q-63 -25 -48 -22 Q-48 -41 -35 -32 Q-33 -40 -25 -36 L-13 -3Z", milk);
  const far = joint("right-ear", head, 93, -75);
  path(far, "M-50 -15 C-43 -36 -13 -74 9 -82 C20 -91 35 -94 43 -79 Q51 -68 53 -51 Q59 -39 55 -18 Q60 4 49 38Z", soot, 7.2, "#855538");
  path(far, "M-17 -37 C-8 -53 21 -75 27 -64 Q39 -47 34 -11Z", "#ffaf96");
  line(far, "M-8 -49 Q15 -71 24 -66", 5.1, "#ca7758");
  path(far, "M-11 -21 Q4 -46 13 -35 Q29 -55 27 -31 Q47 -35 33 -10Z", milk);
  line(far, "M12 -35 L16 -41 M33 -26 L39 -28", 3.6, "#da9b67");
}

function headband(head) {
  // The folds change width as the cloth travels around the head.
  const band = joint("hachimaki", head, 0, -82);
  const red = "#f46149",
    edge = "#b34b32";
  path(band, "M-154 23 C-120 1 -88 -3 -51 -6 Q-26 -10 -3 -9 C40 -11 119 5 151 25 Q165 38 148 51 C116 32 47 20 9 20 Q-13 18 -33 21 Q-100 22 -146 44Z", red, 5.7, edge);
  path(
    band,
    "M-118 4 Q-109 2 -98 0 Q-91 7 -94 26 L-111 30 Q-106 17 -118 4Z M-76 -1 Q-63 6 -64 21 L-44 19 Q-44 3 -56 -2Z M-23 -6 Q-8 5 -10 16 L11 17 Q8 2 -3 -6Z M31 -4 Q46 10 43 19 L62 23 Q65 11 50 0Z M82 7 Q96 16 91 29 L108 32 Q115 21 99 12Z M130 22 Q137 32 130 39 L145 46 Q151 36 145 25Z",
    milk,
  );
  line(band, "M9 -2 L20 0 M-91 4 L-85 2", 3.7, "#ffae7b");

  const knot = joint("knot", band, -134, 23);
  const upper = joint("upper-tie", knot);
  path(upper, "M-2 3 C-21 1 -55 -16 -67 -37 Q-54 -40 -46 -54 Q-41 -61 -30 -53 Q-8 -37 5 -10Z", red, 6, edge);
  path(upper, "M-56 -36 Q-46 -41 -40 -50 L-33 -45 Q-35 -38 -49 -30Z", milk);
  line(upper, "M-26 -23 Q-17 -16 -13 -9", 4.5, edge);
  const lower = joint("lower-tie", knot);
  path(lower, "M3 -10 C-24 -15 -59 -3 -74 15 Q-59 18 -52 34 Q-37 33 -25 22 Q-12 13 0 13Z", red, 6, edge);
  path(lower, "M-61 11 Q-50 14 -46 28 L-38 22 Q-40 13 -53 6Z", milk);
  line(lower, "M-31 9 L-17 4", 4, edge);
  path(knot, "M-18 12 Q-25 -2 -15 -14 Q-10 -22 4 -19 Q22 -18 20 -7 L15 10 Q9 26 -9 20 Q-17 19 -18 12Z", red, 6, edge);
  path(knot, "M-16 1 Q-11 9 11 11 L15 1 Q-9 0 -13 -8Z", milk);
}

function fur(head) {
  const crown =
    "M-157 -25 C-157 -65 -138 -88 -117 -98 Q-107 -115 -89 -116 C-79 -133 -49 -135 -38 -131 Q-18 -145 5 -135 C29 -142 47 -136 59 -125 Q85 -129 103 -107 C129 -102 158 -68 154 -29";
  const right = "M154 -29 Q168 -19 166 -5 C185 3 195 25 185 43 C194 56 182 79 165 82 C161 99 137 108 124 103 Q111 119 85 115";
  const chin = "M85 115 C67 127 40 129 24 124 Q5 134 -12 126 C-32 131 -61 124 -73 116 Q-98 119 -111 106";
  const left = "M-111 106 C-137 111 -160 98 -163 82 Q-177 81 -179 69 Q-194 61 -185 42 Q-197 17 -172 1 C-176 -8 -166 -21 -157 -25";
  const continuation = (segment) => segment.slice(segment.search(/[CQ]/));
  path(head, crown + continuation(right) + continuation(chin) + continuation(left) + "Z", milk);
  path(
    head,
    "M-157 -25 C-157 -65 -138 -88 -117 -98 Q-107 -115 -89 -116 C-79 -133 -49 -135 -38 -131 Q-30 -136 -22 -136 C-35 -117 -16 -97 -36 -74 C-35 -60 -55 -44 -76 -42 Q-84 -38 -95 -41 C-113 -34 -108 -18 -131 -14 Q-154 -11 -171 3 Q-176 -8 -157 -25Z",
    honey,
  );
  path(
    head,
    "M70 -123 Q91 -122 103 -107 C129 -102 158 -68 154 -29 Q168 -19 166 -5 Q153 1 137 -11 C119 -10 110 -33 108 -42 Q94 -45 89 -64 C81 -78 85 -110 70 -123Z",
    soot,
  );
  path(head, "M-113 -20 Q-112 -25 -104 -26 Q-98 -23 -102 -17 C-108 -12 -114 -15 -113 -20Z M-98 -28 Q-94 -33 -91 -28 Q-94 -21 -98 -28Z", honey);
  path(head, "M-155 -34 Q-144 -36 -136 -31 Q-130 -27 -139 -26 L-158 -25Z M-149 -53 Q-129 -50 -124 -43 Q-124 -39 -153 -44Z", "#e99a57");

  // Leave paper between clusters of fur. A second sweep thickens the side
  // that bears the weight of each cheek, like the downstroke of a brush.
  line(head, "M-157 -25 C-157 -65 -138 -88 -117 -98 Q-107 -115 -89 -116 M-82 -124 Q-66 -138 -38 -131 Q-18 -145 4 -135", 6.1);
  line(head, "M15 -137 Q43 -141 59 -125 Q85 -129 103 -107 C129 -102 158 -68 154 -29", 7.8);
  line(head, "M154 -29 Q165 -21 166 -12 M169 -3 C185 3 195 25 185 43 C194 56 182 79 165 82 C161 99 137 108 124 103 Q111 119 87 115", 6.4);
  line(head, chin, 6);
  line(head, left, 7);
  path(
    head,
    "M165 -8 C192 -4 204 29 186 45 C193 25 184 4 165 -8Z M-171 1 C-194 7 -202 30 -185 44 Q-193 17 -171 1Z M-112 107 Q-146 121 -164 80 Q-143 106 -112 107Z",
    "#bf7847",
  );
  line(head, "M-92 -116 Q-97 -119 -98 -123 M-85 -118 L-88 -128 M5 -136 L2 -144 M11 -136 Q15 -144 19 -144", 5.7);
  line(head, "M-177 0 L-185 -3 M166 -6 L177 -11 M164 -13 L168 -21", 5.2);
  line(head, "M78 119 L80 125 M87 117 L93 123 M-80 117 L-85 121", 4.2);
}

function blush(face, x, y, side) {
  const cheek = joint(side + "-cheek", face, x, y, { rotation: side === "left" ? -7 : -13 });
  const wash = joint(side + "-blush", cheek, 0, 0, { scaleY: 0.49 });
  oval(wash, 0, 0, 38, 38, {
    type: "radial",
    start: { x: 0, y: 0 },
    end: { x: 38, y: 0 },
    stops: [{ color: "#baff9483" }, { color: "#77ffa18c" }, { color: "#00ffae94" }],
  });
  path(
    cheek,
    side === "left"
      ? "M-17 4 Q-15 -5 -10 -6 Q-12 0 -17 4Z M-6 6 Q-4 -3 1 -7 Q0 1 -6 6Z M6 6 Q8 -4 14 -5 Q13 0 6 6Z"
      : "M-13 6 Q-12 -3 -7 -6 Q-8 3 -13 6Z M-3 5 Q0 -4 5 -7 Q4 1 -3 5Z M10 4 Q13 -4 17 -5 Q16 1 10 4Z",
    "#ccf18473",
  );
}

function expression(head) {
  const face = joint("face", head);
  blush(face, -92, 41, "left");
  blush(face, 105, 34, "right");

  const eyes = joint("laughing-eyes", face);
  path(eyes, "M-87 17 C-85 2 -61 -13 -47 0 Q-43 5 -48 7 C-56 7 -68 0 -81 18 Q-87 25 -87 17Z", ink);
  path(eyes, "M51 7 C56 -12 91 -11 96 12 C80 -1 68 -1 56 10 Q49 14 51 7Z", ink);
  const glance = joint("glance", face, 0, 0, { opacity: 0 });
  const l = joint("eye-1", glance);
  const r = joint("eye1", glance);
  path(l, "M-74 0 C-63 -11 -54 0 -56 13 C-59 31 -80 28 -77 9 Q-76 3 -74 0Z", ink);
  path(r, "M68 -5 C80 -10 86 7 81 16 C72 30 60 17 62 7 Q63 -3 68 -5Z", ink);
  oval(l, -70, 4, 3, 3.5, milk);
  oval(r, 69, 3, 3.5, 3.3, milk);

  path(face, "M-8 13 C-7 5 11 3 15 9 Q17 15 7 22 Q4 24 -4 19 Q-10 16 -8 13Z", ink);
  const mouth = joint("laugh", face, 4, 35);
  path(mouth, "M-38 2 C-21 9 -9 0 -2 -3 Q13 3 37 -2 C35 26 19 56 -1 56 C-19 57 -34 28 -38 2Z", "#cb5944");
  path(mouth, "M-28 25 C-17 14 12 12 30 22 Q19 53 -1 54 Q-17 54 -28 25Z", "#ff8573");
  line(mouth, "M-37 4 C-34 27 -18 56 -1 56 C20 56 36 25 37 0", 4.6, ink);
  path(face, "M-41 33 C-17 42 -9 29 3 29 C12 32 31 33 47 28 Q50 32 40 36 Q25 41 3 35 C-9 38 -26 50 -41 33Z", ink);
  const whiskers = joint("whiskers", head);
  path(
    whiskers,
    "M-145 22 Q-157 22 -171 16 Q-175 13 -170 12 Q-148 16 -145 22Z M-146 37 Q-161 41 -177 39 Q-181 35 -175 35 Q-158 33 -146 37Z M149 22 Q156 16 172 14 Q178 16 173 19 Q163 19 149 22Z M149 38 Q167 33 182 40 Q186 44 180 44 Q163 39 149 38Z",
    "#cf9056",
  );
}

export function portrait(torso) {
  const neck = joint("neck", torso, -4, -121);
  const head = joint("head", neck, 0, -87);
  ears(head);
  fur(head);
  headband(head);
  expression(head);
}
