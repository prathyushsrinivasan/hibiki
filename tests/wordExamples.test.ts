import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { words } from "../src/curriculum.ts";
import { assignWordExamples, wordExampleById } from "../src/wordExamples.ts";
import { bundledClips } from "../src/bundledAudio.ts";

test("every word card has unique sentence text and recording bytes", () => {
  const clips = new Map(bundledClips.map((c) => [c.id, c]));
  const sentences = new Set<string>(),
    recordings = new Set<string>();
  for (const word of words) {
    assert.ok(wordExampleById.has(word.id), word.id);
    const id = wordExampleById.get(word.id);
    if (id === null) continue;
    const clip = clips.get(id)!;
    assert.equal(clip.language, word.language);
    const sentence = `${clip.language}:${clip.text.normalize("NFKC").replace(/[\p{P}\p{Z}\s]/gu, "")}`;
    const bytes = readFileSync(
      new URL("../public" + clip.url, import.meta.url),
    );
    const hash = createHash("sha256").update(bytes).digest("hex");
    assert.ok(!sentences.has(sentence), word.id);
    assert.ok(!recordings.has(hash), word.id);
    sentences.add(sentence);
    recordings.add(hash);
  }
  assert.equal(sentences.size, words.length);
  assert.equal(recordings.size, words.length);
  const isolated = JSON.parse(
    readFileSync(new URL("../src/word-audio.json", import.meta.url), "utf8"),
  );
  const wordRecordings = Object.values(isolated).map((audio) =>
    createHash("sha256")
      .update(
        readFileSync(
          new URL(
            "../public" + (audio as { url: string }).url,
            import.meta.url,
          ),
        ),
      )
      .digest("hex"),
  );
  assert.equal(new Set(wordRecordings).size, wordRecordings.length);
  const missing = JSON.parse(
    readFileSync(
      new URL("../content/missing-word-examples.json", import.meta.url),
      "utf8",
    ),
  );
  assert.deepEqual(
    missing.map((w: { id: string }) => w.id),
    words.filter((w) => wordExampleById.get(w.id) === null).map((w) => w.id),
  );
});

test("all 77 replacements are new to the library and retain human source and playback evidence", () => {
  const read = (path: string) =>
    readFileSync(new URL("../" + path, import.meta.url));
  const replacements = JSON.parse(read("src/card-examples.json").toString());
  const provenance = JSON.parse(
    read("source-audio/unique-card-attribution.json").toString(),
  );
  const validation = JSON.parse(
    read("source-audio/unique-card-audio-validation.json").toString(),
  );
  const baseline = [
    ...JSON.parse(read("src/samples.json").toString()),
    ...JSON.parse(read("src/frequency-pack.json").toString()).clips,
  ];
  const normalized = (text: string) =>
    text.normalize("NFKC").replace(/[\p{P}\p{Z}\s]/gu, "");
  const oldSentences = new Set(
    baseline.map((clip) => `${clip.language}:${normalized(clip.text)}`),
  );
  const oldAudio = new Set(
    baseline.map((clip) =>
      createHash("sha256")
        .update(read("public" + clip.url))
        .digest("hex"),
    ),
  );
  assert.equal(replacements.assignments.length, 77);
  assert.equal(replacements.clips.length, 77);
  assert.equal(
    new Set(replacements.assignments.map((a: { wordId: string }) => a.wordId))
      .size,
    77,
  );
  assert.equal(provenance.entries.length, 77);
  for (const assignment of replacements.assignments) {
    const clip = replacements.clips.find(
      (c: { id: string }) => c.id === assignment.clipId,
    );
    const entry = provenance.entries.find(
      (e: { wordId: string }) => e.wordId === assignment.wordId,
    );
    assert.equal(
      wordExampleById.get(assignment.wordId),
      clip.id,
      assignment.wordId,
    );
    assert.ok(
      !oldSentences.has(`${clip.language}:${normalized(clip.text)}`),
      assignment.wordId,
    );
    const playbackHash = createHash("sha256")
      .update(read("public" + clip.url))
      .digest("hex");
    assert.ok(!oldAudio.has(playbackHash), assignment.wordId);
    assert.equal(playbackHash, validation[clip.id].playbackSha256);
    assert.equal(
      createHash("sha256")
        .update(read("source-audio/" + entry.original))
        .digest("hex"),
      entry.audioSha256,
    );
    assert.equal(entry.audioSha256, validation[clip.id].originalSha256);
    assert.ok(
      entry.speakerEvidence.native ||
        entry.speakerEvidence.selfReportedLevel === 5,
    );
    assert.ok(clip.text.includes(entry.matchedSurface), assignment.wordId);
    assert.ok(
      clip.author &&
        clip.source &&
        clip.license &&
        clip.licenseUrl &&
        clip.textLicense,
    );
    assert.ok(validation[clip.id].voicedFrames >= 8);
    assert.ok(
      validation[clip.id].duration >= 0.3 && validation[clip.id].duration <= 30,
    );
    if (entry.corpus === "aishell3") {
      assert.equal(entry.sourceUnits.join(""), clip.text);
      assert.equal(entry.sourcePinyin.length, entry.sourceUnits.length);
    }
  }
});

test("renamed clips, punctuation variants, and duplicate recordings cannot bypass ownership", () => {
  const clips = [
    { id: "a", language: "ja", text: "こんにちは。", url: "/a.wav" },
    { id: "b", language: "ja", text: "こんにちは！", url: "/b.wav" },
    { id: "c", language: "ja", text: "違う表記", url: "/c.wav" },
  ];
  const result = assignWordExamples(
    [
      { id: "one", clipId: "a" },
      { id: "two", clipId: "b" },
      { id: "three", clipId: "c" },
      { id: "missing", clipId: "absent" },
    ],
    clips,
    { a: { hash: "same" }, c: { hash: "same" } },
  );
  assert.deepEqual(
    [...result],
    [
      ["one", "a"],
      ["two", null],
      ["three", null],
      ["missing", null],
    ],
  );
});
