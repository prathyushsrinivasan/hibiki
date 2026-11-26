import { canonicalWordId, optionalPacks } from "./optionalContent.ts";
import type { LearningLanguage } from "./curriculum.ts";

export const learningStages = [
  ["beginner-1", "Beginner 1"],
  ["beginner-2", "Beginner 2"],
  ["intermediate-1", "Intermediate 1"],
  ["intermediate-2", "Intermediate 2"],
  ["advanced-1", "Advanced 1"],
  ["advanced-2", "Advanced 2"],
] as const;

export type LearningPath = {
  packId: string;
  placement: "self" | "quiz";
  readingSupport: boolean;
};
export const languageName = (language: LearningLanguage) =>
  language === "ja" ? "Japanese" : "Mandarin";

// Five samples per stage; four correct to advance. Two misses make passing
// impossible, so stop early. Recommend the first stage not yet passed.
// This is a vocabulary routing check, not a calibrated proficiency exam.
export function placementProgress(answers: boolean[]) {
  let offset = 0;
  for (let stage = 0; stage < learningStages.length; stage++) {
    const batch = answers.slice(offset, offset + 5);
    const correct = batch.filter(Boolean).length;
    if (batch.length - correct >= 2)
      return { stage, question: batch.length, done: true };
    if (batch.length < 5) return { stage, question: batch.length, done: false };
    if (stage === learningStages.length - 1)
      return { stage, question: 5, done: true };
    offset += 5;
  }
  throw new Error("Invalid placement answers.");
}

export function placementQuestion(
  language: LearningLanguage,
  answers: boolean[],
  seed = 0,
) {
  const progress = placementProgress(answers);
  if (progress.done) return undefined;
  const pack = optionalPacks.find(
    (p) => p.id === `${language}-${learningStages[progress.stage][0]}`,
  )!;
  const score = (index: number) => {
    let value = (seed + (index + 1) * 0x9e3779b9) >>> 0;
    value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
    value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
    return (value ^ (value >>> 15)) >>> 0;
  };
  const samples = pack.entries
    .map((entry, index) => ({
      word: entry.word,
      score: score(index + progress.stage * 40),
    }))
    .sort((a, b) => a.score - b.score);
  const word = samples[progress.question].word;
  const distractors = pack.entries
    .map((entry) => entry.word)
    .filter(
      (other) =>
        canonicalWordId(other.id) !== canonicalWordId(word.id) &&
        other.text !== word.text,
    )
    .map((other) => other.meaning)
    .filter((meaning) => meaning !== word.meaning);
  const choices = [word.meaning, ...[...new Set(distractors)].slice(0, 3)]
    .map((meaning, index) => ({
      meaning,
      score: score(300 + answers.length * 4 + index),
    }))
    .sort((a, b) => a.score - b.score)
    .map((choice) => choice.meaning);
  return { word, choices, correct: word.meaning };
}
