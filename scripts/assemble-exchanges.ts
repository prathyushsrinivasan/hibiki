// Run with Node 24 after converting the individual recordings to PCM WAV.
import { readFile, writeFile } from "node:fs/promises";
import { analyzeAudio, encodeWav } from "../src/audio.ts";
import { decodePcmWav } from "../src/wav.ts";
import type { Clip } from "../src/storage.ts";

const samples: Clip[] = JSON.parse(await readFile("src/samples.json", "utf8"));
const selections = [
  {
    id: "ja-exchange-reassurance",
    language: "ja",
    turns: ["ja-sentence-1684", "ja-sentence-12210"],
    annotation:
      "Two separately recorded turns assembled for practice: reassurance, then thanks. 心配 [0] has no lexical drop; ありがとう [2] drops after り. Keep each speaker's rhythm and the pause between turns.",
  },
  {
    id: "zh-exchange-married",
    language: "zh",
    turns: ["zh-sentence-988877", "zh-sentence-988883"],
    annotation:
      "Two separately recorded turns assembled for practice: a polite question, then an affirmative reply. Le, ma and de are neutral syllables; keep them light. Contrast rising rán with falling shì in the reply.",
  },
] as const;
const evidence = [];
for (const selection of selections) {
  const clips = selection.turns.map((id) => {
    const clip = samples.find((c) => c.id === id);
    if (!clip) throw new Error(`Prepare ${id} before assembling exchanges.`);
    return clip;
  });
  const frames: Float32Array[] = [],
    segments: NonNullable<Clip["segments"]> = [];
  const rate = 16000;
  let length = 0;
  for (const [i, clip] of clips.entries()) {
    if (clip.license !== "CC BY-NC 4.0" || clip.textLicense !== "CC BY 2.0 FR")
      throw new Error(`Review ${clip.id}'s licenses before combining.`);
    const bytes = await readFile("public" + clip.url!);
    const buffer = decodePcmWav(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    );
    if (buffer.sampleRate !== rate)
      throw new Error("Convert sources to 16 kHz first.");
    const analysis = await analyzeAudio(buffer);
    const start = Math.floor((analysis.offset ?? 0) * rate);
    const pcm = buffer
      .getChannelData(0)
      .slice(start, start + Math.round(analysis.duration * rate));
    segments.push({
      text: clip.text,
      reading: clip.reading,
      start: length / rate,
      end: (length + pcm.length) / rate,
      note: `Turn ${i + 1}: ${clip.meaning}`,
    });
    frames.push(pcm);
    length += pcm.length;
    if (i < clips.length - 1) {
      const gap = new Float32Array(rate * 0.4);
      frames.push(gap);
      length += gap.length;
    }
  }
  const pcm = new Float32Array(length);
  let offset = 0;
  for (const frame of frames) {
    pcm.set(frame, offset);
    offset += frame.length;
  }
  const buffer = {
    sampleRate: rate,
    length,
    duration: length / rate,
    numberOfChannels: 1,
    getChannelData: () => pcm,
  } as unknown as AudioBuffer;
  const blob = encodeWav(buffer);
  await writeFile(
    `public/audio/${selection.id}.wav`,
    new Uint8Array(await blob.arrayBuffer()),
  );
  const clip: Clip = {
    id: selection.id,
    language: selection.language,
    text: clips.map((c) => c.text).join(" / "),
    reading: clips.map((c) => c.reading).join(" / "),
    meaning: clips.map((c) => c.meaning).join(" / "),
    category: "Short exchanges",
    difficulty: "Intermediate",
    tags: ["exchange", "conversation", "noncommercial-audio"],
    url: `/audio/${selection.id}.wav`,
    author: [...new Set(clips.map((c) => c.author))].join(", "),
    source: clips[0].source,
    sources: clips.map((c) => ({
      text: c.text,
      url: c.source!,
      author: c.author!,
    })),
    license: "CC BY-NC 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-nc/4.0/",
    textAuthor: [...new Set(clips.map((c) => c.textAuthor))].join(", "),
    textLicense: "CC BY 2.0 FR",
    textLicenseUrl: "https://creativecommons.org/licenses/by/2.0/fr/",
    note: "Assembled practice exchange from independently recorded human turns; silence trimmed and a 0.4-second turn gap added. Noncommercial audio.",
    annotation: selection.annotation,
    segments,
  };
  const existing = samples.findIndex((c) => c.id === clip.id);
  if (existing >= 0) samples[existing] = clip;
  else samples.push(clip);
  evidence.push({
    id: clip.id,
    originalClipIds: selection.turns,
    sources: clip.sources,
    license: clip.license,
    processing: clip.note,
  });
  console.log("Assembled", clip.id);
}
await writeFile("src/samples.json", JSON.stringify(samples, null, 2) + "\n");
await writeFile(
  "source-audio/exchange-attribution.json",
  JSON.stringify(evidence, null, 2) + "\n",
);
