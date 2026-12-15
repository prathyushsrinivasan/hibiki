import french from "./french.json" with { type: "json" };
import frequencyPack from "./frequencyPack.ts";
import cardExamples from "./card-examples.json" with { type: "json" };
import { additions, mixedSets, teachingParts } from "./mixedVocabulary.ts";
import {
  optionalWords,
  optionalSets,
  optionalExpressions,
  isWordAvailable,
  isSetAvailable,
  canonicalWordId,
} from "./optionalContent.ts";
import type { LearningLanguage } from "./languages.ts";
export type { LearningLanguage } from "./languages.ts";
export type Word = {
  packId?: string;
  id: string;
  language: LearningLanguage;
  text: string;
  reading: string;
  meaning: string;
  clipId: string;
  exampleClipId?: string;
  note?: string;
  pronunciation?: string;
  frequencyRank?: number;
  frequencyCount?: number;
  frequencySource?: string;
  dictionarySource?: string;
  dictionaryId?: string;
  kana?: string;
  tones?: number[];
  partOfSpeech?: string;
  curated?: boolean;
};
export type Expression = {
  id: string;
  language: LearningLanguage;
  clipId: string;
  wordIds: string[];
  usage: string;
};
export type WordSet = {
  packId?: string;
  id: string;
  language: LearningLanguage;
  title: string;
  subtitle: string;
  description: string;
  wordIds: string[];
  expressionIds: string[];
};

// A curated common-use starter selection, not a corpus-ranked frequency list.
// Words have stable identities across sets and recordings. Audio is a whole
// attributed expression; we do not claim unaligned snippets are isolated words.
export const words: Word[] = [
  {
    id: "ja-hello",
    language: "ja",
    text: "こんにちは",
    reading: "konnichiwa",
    meaning: "hello",
    clipId: "ja-hello",
    exampleClipId: "ja-context-greeting",
  },
  {
    id: "ja-thanks",
    language: "ja",
    text: "ありがとう",
    reading: "arigatō",
    meaning: "thank you",
    clipId: "ja-thanks",
    exampleClipId: "ja-sentence-12210",
  },
  {
    id: "ja-really",
    language: "ja",
    text: "本当",
    reading: "hontō",
    meaning: "really / true",
    clipId: "ja-sentence-1685",
    exampleClipId: "ja-sentence-12210",
  },
  {
    id: "ja-worry",
    language: "ja",
    text: "心配",
    reading: "shinpai",
    meaning: "worry",
    clipId: "ja-sentence-1684",
  },
  {
    id: "ja-do",
    language: "ja",
    text: "する",
    reading: "suru",
    meaning: "to do",
    clipId: "ja-sentence-1682",
    note: "Listen for してる (shiteru), a casual form of this verb.",
  },
  {
    id: "ja-what",
    language: "ja",
    text: "何",
    reading: "nani / nan",
    meaning: "what",
    clipId: "ja-sentence-1682",
    note: "The reading changes with the expression. Hear nani in this example.",
  },
  {
    id: "ja-drink",
    language: "ja",
    text: "飲む",
    reading: "nomu",
    meaning: "to drink",
    clipId: "ja-sentence-1688",
    note: "The example uses お飲みになります, a respectful form of 飲む.",
  },
  {
    id: "ja-hurry",
    language: "ja",
    text: "急ぐ",
    reading: "isogu",
    meaning: "to hurry",
    clipId: "ja-sentence-1686",
    exampleClipId: "ja-context-please-hurry",
    note: "急いで (isoide) is the request form: hurry!",
  },
  {
    id: "zh-you",
    language: "zh",
    text: "你",
    reading: "nǐ",
    meaning: "you",
    clipId: "zh-hello",
    exampleClipId: "zh-context-well-thanks",
  },
  {
    id: "zh-good",
    language: "zh",
    text: "好",
    reading: "hǎo",
    meaning: "good",
    clipId: "zh-hello",
    exampleClipId: "zh-context-well-thanks",
    note: "你好 combines you + good to make a greeting.",
  },
  {
    id: "zh-thanks",
    language: "zh",
    text: "谢谢",
    reading: "xièxie",
    meaning: "thank you",
    clipId: "zh-thanks",
    exampleClipId: "zh-context-well-thanks",
  },
  {
    id: "zh-want",
    language: "zh",
    text: "想",
    reading: "xiǎng",
    meaning: "to want / would like",
    clipId: "zh-sentence-988881",
  },
  {
    id: "zh-eat",
    language: "zh",
    text: "吃",
    reading: "chī",
    meaning: "to eat",
    clipId: "zh-sentence-988881",
  },
  {
    id: "zh-what",
    language: "zh",
    text: "什么",
    reading: "shénme",
    meaning: "what",
    clipId: "zh-sentence-988881",
  },
  {
    id: "zh-please",
    language: "zh",
    text: "请",
    reading: "qǐng",
    meaning: "please",
    clipId: "zh-sentence-988880",
  },
  {
    id: "zh-sit",
    language: "zh",
    text: "坐",
    reading: "zuò",
    meaning: "to sit",
    clipId: "zh-sentence-988880",
  },
];

export const expressions: Expression[] = [
  {
    id: "ja-context-greet",
    language: "ja",
    clipId: "ja-context-greeting",
    wordIds: ["ja-hello"],
    usage: "Greet someone by name and ask how they are.",
  },
  {
    id: "zh-context-well",
    language: "zh",
    clipId: "zh-context-well-thanks",
    wordIds: ["zh-you", "zh-good", "zh-thanks"],
    usage: "Answer someone asking how you are, thank them, and ask about them.",
  },
  {
    id: "ja-context-hurry",
    language: "ja",
    clipId: "ja-context-please-hurry",
    wordIds: ["ja-hurry"],
    usage: "Ask someone to hurry politely.",
  },
  {
    id: "ja-greet",
    language: "ja",
    clipId: "ja-hello",
    wordIds: ["ja-hello"],
    usage: "Greet someone during the day.",
  },
  {
    id: "ja-thank",
    language: "ja",
    clipId: "ja-thanks",
    wordIds: ["ja-thanks"],
    usage: "Thank someone in a casual, familiar setting.",
  },
  {
    id: "ja-thank-warmly",
    language: "ja",
    clipId: "ja-sentence-12210",
    wordIds: ["ja-really", "ja-thanks"],
    usage: "Add 本当に to make your thanks more emphatic.",
  },
  {
    id: "ja-reassure",
    language: "ja",
    clipId: "ja-sentence-1684",
    wordIds: ["ja-worry", "ja-do"],
    usage: "Reassure a friend who is worried.",
  },
  {
    id: "ja-ask-really",
    language: "ja",
    clipId: "ja-sentence-1685",
    wordIds: ["ja-really"],
    usage: "Check surprising news with a familiar person.",
  },
  {
    id: "ja-ask-doing",
    language: "ja",
    clipId: "ja-sentence-1682",
    wordIds: ["ja-what", "ja-do"],
    usage: "Ask a friend what they are doing. This is casual speech.",
  },
  {
    id: "ja-offer-drink",
    language: "ja",
    clipId: "ja-sentence-1688",
    wordIds: ["ja-what", "ja-drink"],
    usage: "Offer a guest a drink respectfully. Learn this as a useful chunk.",
  },
  {
    id: "ja-ask-hurry",
    language: "ja",
    clipId: "ja-sentence-1686",
    wordIds: ["ja-hurry"],
    usage: "Urge someone familiar to hurry. Tone and situation matter.",
  },
  {
    id: "zh-greet",
    language: "zh",
    clipId: "zh-hello",
    wordIds: ["zh-you", "zh-good"],
    usage: "Greet someone with 你好.",
  },
  {
    id: "zh-thank",
    language: "zh",
    clipId: "zh-thanks",
    wordIds: ["zh-thanks"],
    usage: "Thank someone for helping you.",
  },
  {
    id: "zh-ask-food",
    language: "zh",
    clipId: "zh-sentence-988881",
    wordIds: ["zh-you", "zh-want", "zh-eat", "zh-what"],
    usage: "Ask someone what they would like to eat.",
  },
  {
    id: "zh-invite-seat",
    language: "zh",
    clipId: "zh-sentence-988880",
    wordIds: ["zh-please", "zh-sit"],
    usage: "Invite someone to sit down for a moment.",
  },
];

export const wordSets: WordSet[] = [
  {
    id: "ja-small-connections",
    language: "ja",
    title: "Small connections",
    subtitle: "Hello, thanks, and a little warmth",
    description:
      "Start with everyday greetings and turn a simple thank-you into something warmer.",
    wordIds: ["ja-hello", "ja-thanks", "ja-really"],
    expressionIds: ["ja-greet", "ja-thank", "ja-thank-warmly"],
  },
  {
    id: "ja-being-there",
    language: "ja",
    title: "Being there",
    subtitle: "Check in and reassure a friend",
    description:
      "Reuse 本当 and ありがとう while learning to ask about someone and put them at ease.",
    wordIds: ["ja-worry", "ja-do", "ja-really"],
    expressionIds: ["ja-ask-doing", "ja-reassure", "ja-thank-warmly"],
  },
  {
    id: "ja-everyday-requests",
    language: "ja",
    title: "Everyday requests",
    subtitle: "Ask, offer, and get moving",
    description:
      "Recognize question words and hear how verbs change inside useful expressions.",
    wordIds: ["ja-what", "ja-drink", "ja-hurry"],
    expressionIds: ["ja-ask-doing", "ja-offer-drink", "ja-ask-hurry"],
  },
  {
    id: "zh-first-connections",
    language: "zh",
    title: "First connections",
    subtitle: "Greet someone and say thanks",
    description:
      "Learn the pieces of 你好 and use 谢谢 when someone helps you.",
    wordIds: ["zh-you", "zh-good", "zh-thanks"],
    expressionIds: ["zh-greet", "zh-thank"],
  },
  {
    id: "zh-around-the-table",
    language: "zh",
    title: "Around the table",
    subtitle: "Ask what someone would like to eat",
    description:
      "Connect want, eat, and what in a question you can reuse with different people.",
    wordIds: ["zh-want", "zh-eat", "zh-what", "zh-please", "zh-sit"],
    expressionIds: ["zh-ask-food", "zh-invite-seat"],
  },
];

words.push(...(frequencyPack.words as Word[]));
expressions.push(...(frequencyPack.expressions as Expression[]));
wordSets.push(...(frequencyPack.wordSets as WordSet[]));

for (const [
  id,
  text,
  reading,
  meaning,
  partOfSpeech,
  sentence,
  form,
] of additions) {
  const clipId = `ja-frequency-${sentence}`;
  words.push({
    id: `ja-extra-${id}`,
    language: "ja",
    text,
    reading,
    meaning,
    clipId,
    exampleClipId: clipId,
    partOfSpeech,
    curated: true,
    dictionarySource:
      "https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project",
    note:
      form !== text
        ? `The sentence uses ${form}, a form of ${text}.`
        : undefined,
  });
  const example = expressions.find(
    (expression) => expression.clipId === clipId,
  )!;
  example.wordIds.push(`ja-extra-${id}`);
}
for (const word of words) word.partOfSpeech ??= teachingParts[word.id];
// Put mixed teaching sets after the starter sets, while preserving ranked packs.
wordSets.splice(
  5,
  0,
  ...mixedSets.map(
    (set): WordSet => ({
      ...set,
      wordIds: [...set.wordIds],
      subtitle: "Actions, descriptions, and connecting words",
      description:
        "Mix verbs, adjectives, adverbs, and other useful words in native sentences.",
      expressionIds: [
        ...new Set(
          set.wordIds.map(
            (id) =>
              expressions.find((expression) => expression.wordIds.includes(id))!
                .id,
          ),
        ),
      ],
    }),
  ),
);

// Replace shared candidates without changing stable word IDs or saved reviews.
for (const replacement of cardExamples.assignments) {
  const word = words.find((word) => word.id === replacement.wordId)!;
  word.exampleClipId = replacement.clipId;
  word.note = replacement.note || undefined;
  expressions.push({
    id: `${word.id}-unique-context`,
    language: word.language,
    clipId: replacement.clipId,
    wordIds: [word.id],
    usage: cardExamples.clips.find((clip) => clip.id === replacement.clipId)!
      .meaning,
  });
}

// Each French starter pairs one word with a full, independently recorded utterance.
for (const set of french) {
  const wordIds: string[] = [];
  const expressionIds: string[] = [];
  for (const { word, clip } of set.cards) {
    words.push({ ...word, language: "fr", clipId: clip.id });
    expressions.push({
      id: clip.id,
      language: "fr",
      clipId: clip.id,
      wordIds: [word.id],
      usage: clip.meaning,
    });
    wordIds.push(word.id);
    expressionIds.push(clip.id);
  }
  wordSets.push({
    id: set.id,
    language: "fr",
    title: set.title,
    subtitle: set.subtitle,
    description: set.description,
    wordIds,
    expressionIds,
  });
}

export const wordById = new Map(
  [...words, ...optionalWords].map((word) => [word.id, word]),
);
export const expressionById = new Map(
  [...expressions, ...optionalExpressions].map((expression) => [
    expression.id,
    expression,
  ]),
);
export const setById = new Map(
  [...wordSets, ...optionalSets].map((set) => [set.id, set]),
);
export function availableWords() {
  const installed = optionalWords.filter(isWordAvailable);
  const replacements = new Set(
    installed.map((word) => canonicalWordId(word.id)),
  );
  return [...words.filter((word) => !replacements.has(word.id)), ...installed];
}
export const availableSets = () => [
  ...wordSets,
  ...optionalSets.filter(isSetAvailable).map((set) => {
    const wordIds = set.wordIds.filter((id) =>
      isWordAvailable(wordById.get(id)!),
    );
    return {
      ...set,
      wordIds,
      description:
        wordIds.length === set.wordIds.length
          ? set.description
          : `${wordIds.length} words with separate human word and complete sentence recordings.`,
      expressionIds: set.expressionIds.filter((id) =>
        expressionById
          .get(id)!
          .wordIds.every((wordId) => isWordAvailable(wordById.get(wordId)!)),
      ),
    };
  }),
];
