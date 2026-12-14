import french from "./french.json" with { type: "json" };
import samples from "./samples.json" with { type: "json" };
import frequencyPack from "./frequencyPack.ts";
import cardExamples from "./card-examples.json" with { type: "json" };
export { default as audioManifest } from "./audio-manifest.json" with { type: "json" };

export const bundledClips = [
  ...samples,
  ...frequencyPack.clips,
  ...cardExamples.clips,
  ...french.flatMap((set) => set.cards.map((card) => card.clip)),
];
