import type { Word } from "./curriculum";
export type JapaneseAccent = { morae: string[]; drop: number; source: string };
export const japaneseAccents: Record<string, JapaneseAccent> = {
  "ja-hello": {
    morae: ["こ", "ん", "に", "ち", "は"],
    drop: 5,
    source: "https://en.wiktionary.org/wiki/今日は#Pronunciation",
  },
  "ja-thanks": {
    morae: ["あ", "り", "が", "と", "う"],
    drop: 2,
    source: "https://en.wiktionary.org/wiki/ありがとう#Pronunciation",
  },
  "ja-really": {
    morae: ["ほ", "ん", "と", "う"],
    drop: 0,
    source: "https://en.wiktionary.org/wiki/本当#Pronunciation",
  },
  "ja-worry": {
    morae: ["し", "ん", "ぱ", "い"],
    drop: 0,
    source: "https://en.wiktionary.org/wiki/心配#Pronunciation",
  },
  "ja-do": {
    morae: ["す", "る"],
    drop: 0,
    source: "https://www.gavo.t.u-tokyo.ac.jp/ojad/search/index/word:する",
  },
  "ja-what": {
    morae: ["な", "に"],
    drop: 1,
    source: "https://en.wiktionary.org/wiki/何#Pronunciation",
  },
  "ja-drink": {
    morae: ["の", "む"],
    drop: 1,
    source: "https://www.gavo.t.u-tokyo.ac.jp/ojad/search/index/word:飲む",
  },
  "ja-hurry": {
    morae: ["い", "そ", "ぐ"],
    drop: 2,
    source: "https://www.gavo.t.u-tokyo.ac.jp/ojad/search/index/word:急ぐ",
  },
};
export const mandarinTones: Record<
  string,
  { syllables: string[]; tones: number[]; characters: string[] }
> = {
  "zh-you": { syllables: ["nǐ"], tones: [3], characters: ["你"] },
  "zh-good": { syllables: ["hǎo"], tones: [3], characters: ["好"] },
  "zh-thanks": {
    syllables: ["xiè", "xie"],
    tones: [4, 0],
    characters: ["谢", "谢"],
  },
  "zh-want": { syllables: ["xiǎng"], tones: [3], characters: ["想"] },
  "zh-eat": { syllables: ["chī"], tones: [1], characters: ["吃"] },
  "zh-what": {
    syllables: ["shén", "me"],
    tones: [2, 0],
    characters: ["什", "么"],
  },
  "zh-please": { syllables: ["qǐng"], tones: [3], characters: ["请"] },
  "zh-sit": { syllables: ["zuò"], tones: [4], characters: ["坐"] },
};
export const toneNames: Record<number, string> = {
  0: "Light / neutral",
  1: "High and level",
  2: "Rising",
  3: "Low / dipping",
  4: "Falling",
};
export const toneArrows: Record<number, string> = {
  0: "·",
  1: "→",
  2: "↗",
  3: "∨",
  4: "↘",
};
export function accentLevels(morae: string[], drop: number, particle = false) {
  const levels = morae.map((_, index) =>
    drop === 1
      ? index === 0
        ? "H"
        : "L"
      : index === 0 || (drop > 0 && index >= drop)
        ? "L"
        : "H",
  );
  if (particle) levels.push(drop === 0 ? "H" : "L");
  return levels;
}
export function accentDescription(word: Word) {
  const pattern = japaneseAccents[word.id];
  if (!pattern) return "";
  return pattern.drop === 0
    ? "Heiban · rises, then stays high"
    : pattern.drop === 1
      ? "Atamadaka · high → low"
      : pattern.drop === pattern.morae.length
        ? "Odaka · drops after the word"
        : "Nakadaka · rises, then drops inside the word";
}
