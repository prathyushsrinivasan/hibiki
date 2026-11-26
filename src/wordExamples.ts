import { words } from "./curriculum.ts";
import { bundledClips, audioManifest } from "./bundledAudio.ts";
import { optionalPacks } from "./optionalContent.ts";

type Candidate = { id: string; clipId: string; exampleClipId?: string };
type Example = { id: string; language: string; text: string; url: string };

// Card order gives existing starter cards priority. A whole sentence belongs to
// one word only, even if it has another clip ID, spelling punctuation, or speaker.
// Keep the curriculum's candidate links for provenance and saved progress.
export function assignWordExamples(
  candidates: Candidate[],
  clips: Example[],
  hashes: Record<string, { hash: string }>,
): Map<string, string | null> {
  const byId = new Map(clips.map((clip) => [clip.id, clip]));
  const sentences = new Set<string>();
  const recordings = new Set<string>();
  const result = new Map<string, string | null>();
  for (const word of candidates) {
    const clip = byId.get(word.exampleClipId ?? word.clipId);
    if (!clip) {
      result.set(word.id, null);
      continue;
    }
    const sentence = `${clip.language}:${clip.text.normalize("NFKC").replace(/[\p{P}\p{Z}\s]/gu, "")}`;
    const recording = hashes[clip.id]?.hash ?? clip.url;
    if (sentences.has(sentence) || recordings.has(recording)) {
      result.set(word.id, null);
      continue;
    }
    result.set(word.id, clip.id);
    sentences.add(sentence);
    recordings.add(recording);
  }
  return result;
}

export const wordExampleById = assignWordExamples(
  words,
  bundledClips,
  audioManifest,
);
for (const pack of optionalPacks)
  for (const entry of pack.entries)
    wordExampleById.set(entry.word.id, entry.clip.id);
