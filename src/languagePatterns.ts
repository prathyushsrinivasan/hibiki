export type AccentPattern = {
  word: string;
  morae: string[];
  drop: number;
  context: string;
  lookup?: string;
};
// Standard Tokyo citation patterns are listening guides, not forced sentence targets.
// Numeric accents count morae up to the drop; 0 means no lexical drop.
const pattern = (
  word: string,
  morae: string[],
  drop: number,
  context: string,
  lookup = word,
): AccentPattern => ({ word, morae, drop, context, lookup });
export const accentPatterns: Record<string, AccentPattern[]> = {
  "ja-thanks": [
    pattern(
      "ありがとう",
      ["あ", "り", "が", "と", "う"],
      2,
      "Keep both beats of と・う after the drop following り.",
      "",
    ),
  ],
  "ja-sentence-1682": [
    pattern(
      "何",
      ["な", "に"],
      1,
      "The citation word starts high and drops after な. Listen to how the casual question reshapes the ending.",
    ),
  ],
  "ja-sentence-1684": [
    pattern(
      "心配",
      ["し", "ん", "ぱ", "い"],
      0,
      "There is no lexical drop inside しんぱい. The following しないで forms its own movement.",
    ),
  ],
  "ja-sentence-1685": [
    pattern(
      "本当",
      ["ほ", "ん", "と", "う"],
      0,
      "The citation word has no lexical drop. A surprised question may add a strong final rise.",
    ),
  ],
  "ja-sentence-1686": [
    pattern(
      "急いで",
      ["い", "そ", "い", "で"],
      2,
      "Listen for a drop after そ in this request. The two い sounds belong to separate beats.",
      "急ぐ",
    ),
  ],
  "ja-sentence-1688": [
    pattern(
      "何",
      ["な", "に"],
      1,
      "In 何か, follow the early drop. Then listen to the polite request as a longer phrase.",
    ),
  ],
  "ja-sentence-1690": [
    pattern(
      "一晩",
      ["ひ", "と", "ば", "ん"],
      2,
      "Listen for the drop after と, then keep ん as a full beat before the next word.",
    ),
  ],
  "ja-sentence-12196": [
    pattern(
      "冷蔵庫",
      ["れ", "い", "ぞ", "う", "こ"],
      3,
      "The drop follows ぞ. Keep the long vowels in れい and ぞう.",
    ),
    pattern(
      "自由",
      ["じ", "ゆ", "う"],
      2,
      "Listen for the drop after ゆ within ご自由に, while keeping the long vowel.",
    ),
  ],
  "ja-sentence-12197": [
    pattern(
      "旅行",
      ["りょ", "こ", "う"],
      0,
      "りょ is one mora; the long こう takes two. The topic particle は continues the word's high level before the next phrase.",
    ),
  ],
  "ja-sentence-12210": [
    pattern(
      "本当",
      ["ほ", "ん", "と", "う"],
      0,
      "Keep the two long vowels and connect the word to に.",
    ),
    pattern(
      "ありがとう",
      ["あ", "り", "が", "と", "う"],
      2,
      "Listen for the drop after り and the long final vowel.",
      "",
    ),
  ],
};
export function moraPitch(index: number, drop: number): "H" | "L" {
  return drop === 1
    ? index === 0
      ? "H"
      : "L"
    : index === 0 || (drop > 0 && index >= drop)
      ? "L"
      : "H";
}
