export const catPoses = {
  ja: ["bow", "calligraphy", "star", "taiko"],
  fr: ["greeting", "baguette", "thanks", "lounge"],
} as const;

export type JapanesePose = (typeof catPoses.ja)[number];
export type FrenchPose = (typeof catPoses.fr)[number];
export type CatPose = JapanesePose | FrenchPose;

export const poseDescription: Record<CatPose, string> = {
  bow: "The festival cat bows with its paws together.",
  calligraphy: "The festival cat paints a stroke with a calligraphy brush.",
  star: "The festival cat reaches for a golden star.",
  taiko: "The festival cat celebrates on a taiko drum.",
  greeting: "The cat winks and tips its beret.",
  baguette: "The cat strolls by with a baguette.",
  thanks: "The cat sits with a little red heart overhead.",
  lounge: "The cat rests its chin on one paw.",
};

export function isJapanesePose(pose: CatPose): pose is JapanesePose {
  return catPoses.ja.some((name) => name === pose);
}

export function dailyCatPose(
  language: keyof typeof catPoses,
  { practiced, goal }: { practiced: number; goal: number },
): CatPose {
  const [start, practicing, halfway, complete] = catPoses[language];
  if (practiced === 0) return start;
  if (practiced < goal / 2) return practicing;
  if (practiced < goal) return halfway;
  return complete;
}
