import { analyzeAudio, compare } from "../src/audio.ts";
import { decodePcmWav } from "../src/wav.ts";
import { recordingQuality } from "../src/recordingQuality.ts";
import { wordAudioFor } from "../src/wordAudio.ts";
import { bundledClips } from "../src/bundledAudio.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { words, wordSets, expressions } from "../src/curriculum.ts";

const read = (path: string) =>
  readFileSync(new URL("../" + path, import.meta.url));
const pack = JSON.parse(read("src/frequency-pack.json").toString());
const contextClips = [
  ...pack.clips,
  ...JSON.parse(read("src/card-examples.json").toString()).clips,
];
const attribution = JSON.parse(
  read("source-audio/frequency-attribution.json").toString(),
);
const validation = JSON.parse(
  read("source-audio/frequency-audio-validation.json").toString(),
);

test("mixed sets include verbs, adjectives, and adverbs backed by native context", () => {
  for (const set of wordSets.filter((set) =>
    ["ja-actions", "ja-describe", "zh-actions"].includes(set.id),
  )) {
    const selected = set.wordIds.map(
      (id) => words.find((word) => word.id === id)!,
    );
    for (const part of ["verb", "adjective", "adverb"])
      assert.ok(
        selected.some((word) => word.partOfSpeech === part),
        `${set.id}: ${part}`,
      );
    for (const word of selected) {
      assert.ok(
        contextClips.some(
          (clip: { id: string }) => clip.id === word.exampleClipId,
        ),
      );
      assert.ok(
        expressions.some(
          (e) => e.clipId === word.exampleClipId && e.wordIds.includes(word.id),
        ),
      );
    }
  }
  for (const word of words.filter((word) => word.curated)) {
    const clip = contextClips.find(
      (clip: { id: string }) => clip.id === word.exampleClipId,
    );
    const form = word.note?.match(/uses (.+), a form/)?.[1] ?? word.text;
    assert.ok(clip.text.includes(form), `${word.text}: ${form}`);
  }
});

test("each language adds 100 distinct frequency-ranked words with complete contextual recordings", () => {
  for (const language of ["ja", "zh"]) {
    const additions = words.filter(
      (word) => word.language === language && word.frequencyRank,
    );
    assert.equal(additions.length, 100);
    assert.equal(new Set(additions.map((word) => word.text)).size, 100);
    assert.equal(
      new Set(
        words
          .filter((word) => word.language === language)
          .map((word) => word.text),
      ).size,
      language === "ja" ? 124 : 108,
    );
    assert.equal(
      wordSets.filter(
        (set) => set.language === language && set.id.includes("-frequency-"),
      ).length,
      10,
    );
    assert.ok(
      additions.every(
        (word, i) =>
          word.frequencyRank! <= 1500 &&
          (!i || word.frequencyRank! > additions[i - 1].frequencyRank!),
      ),
    );
    for (const word of additions) {
      const clip = contextClips.find(
        (clip: { id: string }) => clip.id === word.exampleClipId,
      );
      assert.ok(clip, word.id);
      assert.equal(clip.language, word.language);
      assert.ok(clip.text.length > word.text.length);
      assert.ok(word.reading && word.meaning && word.dictionarySource);
      assert.ok(
        expressions.some(
          (expression) =>
            expression.clipId === clip.id &&
            expression.wordIds.includes(word.id),
        ),
      );
      if (language === "zh")
        assert.equal(word.tones!.length, [...word.text].length);
    }
  }
});

test("every shipped new recording has native-speaker evidence, reuse terms, complete PCM and verified source hashes", () => {
  assert.equal(attribution.entries.length, 200);
  assert.equal(
    new Set(pack.clips.map((clip: { id: string }) => clip.id)).size,
    pack.clips.length,
  );
  for (const clip of pack.clips) {
    const evidence = attribution.entries.find(
      (entry: { clipId: string }) => entry.clipId === clip.id,
    );
    const speaker = attribution.speakers.find(
      (speaker: { author: string }) => speaker.author === clip.author,
    );
    assert.equal(speaker.selfReportedLevel, 5);
    assert.equal(speaker.language, clip.language === "ja" ? "jpn" : "cmn");
    assert.equal(clip.license, "CC BY-NC 4.0");
    assert.ok(clip.textAuthor && evidence.sentence.translationOwner);
    const original = read("source-audio/" + clip.id + ".mp3");
    const playback = read("public" + clip.url);
    assert.equal(
      createHash("sha256").update(original).digest("hex"),
      evidence.audioSha256,
    );
    assert.equal(playback.toString("ascii", 0, 4), "RIFF");
    assert.equal(playback.toString("ascii", 8, 12), "WAVE");
    assert.equal(playback.readUInt16LE(22), 1);
    assert.equal(
      createHash("sha256").update(playback).digest("hex"),
      validation[clip.id].playbackSha256,
    );
    assert.ok(
      validation[clip.id].duration >= 0.3 && validation[clip.id].duration <= 30,
    );
    assert.ok(validation[clip.id].voicedFrames >= 8);
  }
});

test("context-sensitive readings avoid misleading dictionary homographs", () => {
  const lookup = (language: string, text: string) =>
    words.find((word) => word.language === language && word.text === text)!;
  assert.equal(lookup("ja", "人").reading, "hito");
  assert.equal(lookup("ja", "本").reading, "hon");
  assert.equal(lookup("zh", "的").reading, "de");
  assert.equal(lookup("zh", "了").reading, "le");
  assert.equal(lookup("zh", "会").reading, "huì");
  assert.equal(lookup("zh", "还").reading, "hái");
  assert.equal(lookup("ja", "月").reading, "gatsu");
  assert.equal(lookup("ja", "形").reading, "kei");
  assert.equal(
    pack.clips.find(
      (clip: { id: string }) => clip.id === "zh-frequency-13829038",
    ).meaning,
    "Please keep this book with you.",
  );
});

test("French sets pair each word with a credited, usable beginner recording", async () => {
  const sources = JSON.parse(
    read("source-audio/french-attribution.json").toString(),
  );
  const sets = wordSets.filter((s) => s.language === "fr");
  const french = words.filter((w) => w.language === "fr");
  assert.equal(sets.length, 17);
  assert.equal(french.length, 124);
  assert.equal(new Set(french.map((w) => w.text)).size, 124);
  assert.deepEqual(
    sets.flatMap((s) => s.wordIds),
    french.map((w) => w.id),
  );
  for (const word of french) {
    const clip = bundledClips.find((c) => c.id === word.clipId)!;
    assert.equal(clip.language, "fr");
    assert.equal(clip.difficulty, "Beginner");
    assert.ok(clip.text.toLowerCase().includes(word.text));
    assert.ok(word.pronunciation && word.note);
    for (const entry of [word, clip]) {
      assert.match(entry.reading, /^[a-zü .,\-]+$/);
      const asset = entry === word ? wordAudioFor(word.id)! : clip;
      const source = sources[entry.id];
      assert.equal(asset.source, source.source);
      assert.equal(asset.licenseUrl, source.licenseUrl);
      assert.match(source.originalSha256, /^[a-f0-9]{64}$/);
      assert.equal(
        entry.text.toLowerCase().replace(/[ .!?]+$/, ""),
        source.transcript,
      );
      const bytes = read("public" + asset.url);
      assert.equal(
        createHash("sha256").update(bytes).digest("hex"),
        source.playbackSha256,
      );
      const pcm = decodePcmWav(
        bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength,
        ),
      );
      assert.equal(pcm.duration, source.duration);
      assert.ok(
        pcm.getChannelData(0).some((sample) => Math.abs(sample) > 0.03),
      );
      if (entry === clip) {
        const analysis = await analyzeAudio(pcm);
        assert.equal(
          recordingQuality(pcm, analysis).kind,
          "suitable",
          entry.id,
        );
        assert.equal(compare(analysis, analysis)?.overall, 100, entry.id);
      }
    }
  }
});
