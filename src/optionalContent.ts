import themeCatalogue from "./theme-catalogue.json" with { type: "json" };
import catalogue from "./optional-pack-catalogue.json" with { type: "json" };
import type {
  Word,
  WordSet,
  Expression,
  LearningLanguage,
} from "./curriculum.ts";
import type { Clip } from "./storage.ts";
import { correctJapaneseReading } from "./japaneseReadings.ts";

export type PackFile = {
  id: string;
  offset: number;
  bytes: number;
  sha256: string;
  type: string;
  sourceSha256?: string;
};
export type WordAudio = {
  url: string;
  author: string;
  source: string;
  license: string;
  licenseUrl: string;
  kind: string;
  duration?: number;
};
export type OptionalPack = {
  id: string;
  version: string;
  language: LearningLanguage;
  level: string;
  title: string;
  description?: string;
  filename: string;
  bytes: number;
  sha256: string;
  wordCount: number;
  longestSentence: number;
  files: PackFile[];
  compatibility?: {
    filename: string;
    bytes: number;
    sha256: string;
    files: PackFile[];
  };
  entries: { word: Word; clip: Clip; wordAudio?: Omit<WordAudio, "url"> }[];
};
export const optionalPacks = [
  ...catalogue.packs,
  ...themeCatalogue.packs,
] as OptionalPack[];
export const themeBaseUrl = themeCatalogue.baseUrl;
export const packBaseUrl = catalogue.baseUrl;
export const packEdition = (pack: OptionalPack, wav: boolean): OptionalPack =>
  wav && pack.compatibility
    ? { ...pack, ...pack.compatibility, compatibility: undefined }
    : pack;
export const packAliases: Record<string, string> = catalogue.aliases;
export const canonicalWordId = (id: string) => packAliases[id] ?? id;
export const installedPackIds = new Set<string>();
export const optionalWords = optionalPacks.flatMap((pack) =>
  pack.entries.map((e) => e.word),
);
export const optionalExpressions: Expression[] = optionalPacks.flatMap((pack) =>
  pack.entries.map((entry) => ({
    id: `${entry.word.id}-context`,
    language: pack.language,
    clipId: entry.clip.id,
    wordIds: [entry.word.id],
    usage: entry.clip.meaning,
  })),
);
export const optionalSets: WordSet[] = optionalPacks.map((pack) => ({
  id: pack.id,
  language: pack.language,
  title: pack.title,
  subtitle: "Downloaded vocabulary pack",
  description:
    pack.description ??
    `${pack.wordCount} words with separate human word and complete sentence recordings.`,
  wordIds: pack.entries.map((e) => e.word.id),
  expressionIds: pack.entries.map((e) => `${e.word.id}-context`),
  packId: pack.id,
}));
export const installedClips: Clip[] = [];
export const optionalWordAudio: Record<string, WordAudio> = {};
const urls = new Map<string, string[]>();
const installedWords = new Map<string, Set<string>>();

// Only verified, committed media reaches the playback registries. The metadata
// remains known after removal, so old reviews and backups still validate.
export function activatePack(pack: OptionalPack, audio: Map<string, Blob>) {
  const created: string[] = [];
  const clips: Clip[] = [];
  const wordAudio: Record<string, WordAudio> = {};
  try {
    for (const entry of pack.entries) {
      const word = audio.get(`${entry.word.id}-word`),
        sentence = audio.get(entry.clip.id);
      if (!sentence || (pack.level !== "theme" && (!word || !entry.wordAudio)))
        throw new Error("Pack audio is incomplete. Reinstall this pack.");
      if (word && entry.wordAudio) {
        const wordUrl = URL.createObjectURL(word);
        created.push(wordUrl);
        wordAudio[entry.word.id] = { ...entry.wordAudio, url: wordUrl };
      }
      const sentenceUrl = URL.createObjectURL(sentence);
      created.push(sentenceUrl);
      clips.push({
        ...entry.clip,
        reading:
          pack.language === "ja"
            ? correctJapaneseReading(entry.clip.text, entry.clip.reading)
            : entry.clip.reading,
        packId: pack.id,
        revision: pack.files.find((file) => file.id === entry.clip.id)!.sha256,
        url: sentenceUrl,
      });
    }
  } catch (error) {
    created.forEach((url) => URL.revokeObjectURL(url));
    throw error;
  }
  deactivatePack(pack);
  urls.set(pack.id, created);
  Object.assign(optionalWordAudio, wordAudio);
  installedClips.push(...clips);
  installedWords.set(
    pack.id,
    new Set(pack.entries.map((entry) => entry.word.id)),
  );
  installedPackIds.add(pack.id);
}
export function deactivatePack(pack: OptionalPack) {
  urls.get(pack.id)?.forEach((url) => URL.revokeObjectURL(url));
  urls.delete(pack.id);
  for (const id of installedWords.get(pack.id) ??
    pack.entries.map((entry) => entry.word.id)) {
    delete optionalWordAudio[id];
  }
  for (let index = installedClips.length - 1; index >= 0; index--)
    if (installedClips[index].packId === pack.id)
      installedClips.splice(index, 1);
  installedWords.delete(pack.id);
  installedPackIds.delete(pack.id);
}
export const isWordAvailable = (word: Word) =>
  !word.packId ||
  (installedPackIds.has(word.packId) &&
    (!installedWords.has(word.packId) ||
      installedWords.get(word.packId)!.has(word.id)));
export const isSetAvailable = (set: WordSet) =>
  !set.packId || installedPackIds.has(set.packId);
