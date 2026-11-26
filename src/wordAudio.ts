import bundled from "./word-audio.json" with { type: "json" };
import { optionalWordAudio } from "./optionalContent.ts";
import type { WordAudio } from "./optionalContent.ts";
export function wordAudioFor(id: string): WordAudio | undefined {
  return optionalWordAudio[id] ?? (bundled as Record<string, WordAudio>)[id];
}
