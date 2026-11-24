export type LearningLanguage = "ja" | "zh";
export type Word = {
  id: string;
  language: LearningLanguage;
  text: string;
  reading: string;
  meaning: string;
  clipId: string;
  exampleClipId?: string;
  note?: string;
};
export type Expression = {
  id: string;
  language: LearningLanguage;
  clipId: string;
  wordIds: string[];
  usage: string;
};
export type WordSet = {
  id: string;
  language: LearningLanguage;
  title: string;
  subtitle: string;
  description: string;
  wordIds: string[];
  expressionIds: string[];
  situation: string;
  contextExpressionId: string;
  question: string;
  choices: string[];
  answer: string;
  responsePrompt: string;
  responseExpressionId: string;
  responseNote: string;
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
    situation:
      "A friend has gone out of their way to help you. Listen to how you could thank them.",
    contextExpressionId: "ja-thank-warmly",
    question: "What does the speaker mean?",
    choices: ["Thank you so much.", "What are you doing?", "Don't worry."],
    answer: "Thank you so much.",
    responsePrompt:
      "Your friend brings back something you lost. Thank them warmly.",
    responseExpressionId: "ja-thank-warmly",
    responseNote:
      "ありがとう is also a possible response. 本当にありがとう adds warmth. These are casual expressions; polite settings often call for ありがとうございます.",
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
    situation:
      "A friend is anxious about a small mistake. Listen to what another friend says to reassure them.",
    contextExpressionId: "ja-reassure",
    question: "What is the speaker trying to do?",
    choices: [
      "Ask their friend to hurry.",
      "Reassure their friend.",
      "Offer their friend a drink.",
    ],
    answer: "Reassure their friend.",
    responsePrompt:
      "A friend is worried about keeping you waiting. Tell them not to worry.",
    responseExpressionId: "ja-reassure",
    responseNote:
      "心配しないで is one way to reassure a friend. Compare with the model for meaning; you do not have to copy its exact pitch.",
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
    situation:
      "You are visiting someone. Your host speaks politely. Listen for what they are offering.",
    contextExpressionId: "ja-offer-drink",
    question: "What does the host offer?",
    choices: [
      "A place to stay.",
      "Something to drink.",
      "Help finding a ticket.",
    ],
    answer: "Something to drink.",
    responsePrompt:
      "You and a close friend need to leave now to catch your train. Ask them to hurry.",
    responseExpressionId: "ja-ask-hurry",
    responseNote:
      "急いで is a direct request suited to someone familiar. This exercise practices that expression; a real conversation allows other answers.",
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
    situation:
      "Someone holds the door for you. Listen to a short response you could use.",
    contextExpressionId: "zh-thank",
    question: "Why does the speaker say this?",
    choices: [
      "To thank someone.",
      "To ask someone to sit.",
      "To ask about food.",
    ],
    answer: "To thank someone.",
    responsePrompt: "A neighbor helps you carry a bag. Thank them.",
    responseExpressionId: "zh-thank",
    responseNote:
      "谢谢 is a simple, useful response. Other ways of expressing thanks can also fit this situation.",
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
    situation:
      "You are deciding what to eat with a friend. Listen to their question.",
    contextExpressionId: "zh-ask-food",
    question: "What would a suitable answer describe?",
    choices: [
      "Your name.",
      "Food you would like to eat.",
      "The price of a ticket.",
    ],
    answer: "Food you would like to eat.",
    responsePrompt:
      "A guest arrives at your home. Invite them to sit down for a moment.",
    responseExpressionId: "zh-invite-seat",
    responseNote:
      "请坐一下 is one possible invitation. Listen to how 请 makes the request polite.",
  },
];

export const wordById = new Map(words.map((word) => [word.id, word]));
export const expressionById = new Map(
  expressions.map((expression) => [expression.id, expression]),
);
export const setById = new Map(wordSets.map((set) => [set.id, set]));
