import { isLanguage, type LearningLanguage } from "./languages.ts";
import type { Word } from "./curriculum.ts";
import type { Clip } from "./storage.ts";

export const issueCategories = {
  text: "Text or reading",
  meaning: "Meaning or translation",
  audio: "Audio",
  page: "Page or controls",
  other: "Something else",
} as const;
export type IssueCategory = keyof typeof issueCategories;
export type IssueContext = {
  page: string;
  language: LearningLanguage;
  appVersion: string;
  build: string;
  platform: "web" | "android";
  setId?: string;
  word?: Pick<Word, "id" | "text" | "reading" | "meaning" | "packId">;
  sentence?: Pick<
    Clip,
    "id" | "text" | "reading" | "meaning" | "packId" | "revision"
  > & {
    audio?: string;
    source?: string;
  };
  wordAudio?: string;
};
export type IssueReport = {
  id: string;
  createdAt: string;
  category: IssueCategory;
  description: string;
  context: IssueContext;
};

// Select fields explicitly: never attach recordings, progress, blobs, device
// identifiers, imported file names, or the rest of the learning profile.
export function issueContext(
  base: Omit<IssueContext, "word" | "sentence">,
  word?: Word,
  clip?: Clip,
): IssueContext {
  return {
    ...base,
    wordAudio: base.wordAudio?.startsWith("blob:")
      ? word?.packId
        ? `pack:${word.packId}/word:${word.id}`
        : undefined
      : base.wordAudio,
    ...(word && {
      word: {
        id: word.id,
        text: word.text,
        reading: word.reading,
        meaning: word.meaning,
        packId: word.packId,
      },
    }),
    ...(clip &&
      !clip.local && {
        sentence: {
          id: clip.id,
          text: clip.text,
          reading: clip.reading,
          meaning: clip.meaning,
          packId: clip.packId,
          audio: clip.url?.startsWith("blob:")
            ? clip.packId
              ? `pack:${clip.packId}/clip:${clip.id}`
              : undefined
            : clip.url,
          revision: clip.revision,
          source: clip.source,
        },
      }),
  };
}

export function reportText(report: IssueReport): string {
  return [
    `Hibiki issue: ${issueCategories[report.category]}`,
    "",
    report.description,
    "",
    "Included details:",
    JSON.stringify(
      { reportId: report.id, createdAt: report.createdAt, ...report.context },
      null,
      2,
    ),
  ].join("\n");
}

// The relay validates the same limits as the app. Unknown fields are rejected
// so an accidentally attached profile/recording cannot reach GitHub.
export function validReport(
  value: unknown,
  draft = false,
): value is IssueReport {
  const object = (v: unknown): v is Record<string, unknown> =>
    !!v && typeof v === "object" && !Array.isArray(v);
  const text = (v: unknown, limit: number) =>
    typeof v === "string" && v.length > 0 && v.length <= limit;
  const keys = (v: Record<string, unknown>, allowed: string[]) =>
    Object.keys(v).every((key) => allowed.includes(key));
  if (
    !object(value) ||
    !keys(value, ["id", "createdAt", "category", "description", "context"])
  )
    return false;
  if (
    typeof value.id !== "string" ||
    !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(
      value.id,
    ) ||
    !text(value.createdAt, 30) ||
    !Number.isFinite(Date.parse(value.createdAt as string)) ||
    typeof value.category !== "string" ||
    !Object.hasOwn(issueCategories, value.category) ||
    typeof value.description !== "string" ||
    value.description.length > 4000 ||
    (!draft && !value.description.trim()) ||
    !object(value.context)
  )
    return false;
  const c = value.context;
  if (
    !keys(c, [
      "page",
      "language",
      "appVersion",
      "build",
      "platform",
      "setId",
      "word",
      "sentence",
      "wordAudio",
    ]) ||
    !text(c.page, 100) ||
    !isLanguage(c.language) ||
    !text(c.appVersion, 30) ||
    !text(c.build, 100) ||
    !["web", "android"].includes(c.platform as string) ||
    (c.setId !== undefined && !text(c.setId, 200)) ||
    (c.wordAudio !== undefined && !text(c.wordAudio, 1000))
  )
    return false;
  for (const kind of ["word", "sentence"]) {
    const entry = c[kind];
    if (entry === undefined) continue;
    if (
      !object(entry) ||
      !keys(entry, [
        "id",
        "text",
        "reading",
        "meaning",
        "packId",
        ...(kind === "sentence" ? ["audio", "source", "revision"] : []),
      ]) ||
      !text(entry.id, 200) ||
      !text(entry.text, 2000) ||
      typeof entry.reading !== "string" ||
      entry.reading.length > 2000 ||
      typeof entry.meaning !== "string" ||
      entry.meaning.length > 2000 ||
      (entry.packId !== undefined && !text(entry.packId, 200)) ||
      (entry.audio !== undefined && !text(entry.audio, 1000)) ||
      (entry.source !== undefined && !text(entry.source, 1000)) ||
      (entry.revision !== undefined && !text(entry.revision, 100))
    )
      return false;
  }
  return true;
}
