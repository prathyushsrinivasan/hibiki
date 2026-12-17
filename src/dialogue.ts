import type { Word } from "./curriculum.ts";
import { canonicalWordId } from "./optionalContent.ts";

export type Dialogue = {
  videoId: string;
  start: number;
  end: number;
  wordIds: string[];
  channel: string;
  scene: string;
  subtitle?: { text: string; credit: string; permissionUrl: string };
};

// Seconds from the start of the original video. See docs/DIALOGUE.md for
// the publisher's timing and dialogue evidence for each selection.
export const dialogues: Dialogue[] = [
  {
    videoId: "cDsiokUind4",
    start: 318,
    end: 349,
    wordIds: ["ja-hello", "ja-thanks", "ja-lex-5041f23aecc8"],
    channel: "Hanamaru Japanese",
    scene: "Yuki runs into Kenji",
  },
  {
    videoId: "cDsiokUind4",
    start: 443,
    end: 463,
    wordIds: ["ja-hello", "ja-thanks", "ja-lex-5041f23aecc8"],
    channel: "Hanamaru Japanese",
    scene: "Same scene without text",
  },
  {
    videoId: "7NlM0x4A3jw",
    start: 0,
    end: 23,
    wordIds: [
      "ja-really",
      "ja-thanks",
      "ja-what",
      "ja-lex-35c96e698019",
      "ja-lex-522bf697a5f8",
    ],
    channel: "KODAWARI Sensei",
    scene: "Friends and strangers",
  },
  {
    videoId: "Hpg1DE0IlM8",
    start: 373,
    end: 401,
    wordIds: ["ja-freq-0028", "ja-freq-0780", "ja-freq-0181"],
    channel: "Hanamaru Japanese",
    scene: "Whose hat and book?",
  },
  {
    videoId: "lhR69bCwxMw",
    start: 48,
    end: 80,
    wordIds: ["ja-what"],
    channel: "Hanamaru Japanese",
    scene: "Asking what something is",
  },
  {
    videoId: "lhR69bCwxMw",
    start: 442,
    end: 485,
    wordIds: [
      "ja-freq-0028",
      "ja-freq-0151",
      "ja-lex-5041f23aecc8",
      "ja-thanks",
    ],
    channel: "Hanamaru Japanese",
    scene: "Returning a dictionary",
  },
  {
    videoId: "zgPyz2_IERc",
    start: 362,
    end: 407,
    wordIds: ["ja-freq-0169", "ja-freq-0067"],
    channel: "Hanamaru Japanese",
    scene: "Meeting a teacher",
  },
];

export function dialogueFor(word: Pick<Word, "id" | "language">) {
  if (word.language !== "ja") return [];
  const id = canonicalWordId(word.id);
  return dialogues.filter((clip) => clip.wordIds.includes(id));
}
