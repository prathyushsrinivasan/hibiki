import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  optionalPacks,
  installedPackIds,
  canonicalWordId,
  packEdition,
  activatePack,
  deactivatePack,
  installedClips,
  isWordAvailable,
  optionalWordAudio,
  packAliases,
} from "../src/optionalContent.ts";
import {
  availableWords,
  availableSets,
  words,
  wordById,
} from "../src/curriculum.ts";
import {
  emptyLearning,
  startLesson,
  advanceLesson,
  validateLearning,
  wordMemory,
  dueWords,
  mergeLearning,
} from "../src/learning.ts";
import { unpack, downloadPack } from "../src/packArchive.ts";
import { bundledClips } from "../src/bundledAudio.ts";
import { wordExampleById } from "../src/wordExamples.ts";

test("all eighteen optional archives verify every recording and keep full longer examples", async () => {
  const levels = optionalPacks.filter((p) => p.level !== "theme");
  assert.equal(levels.length, 18);
  for (const pack of levels) {
    const buffer = readFileSync(
      new URL(`../artifacts/optional-packs/${pack.filename}`, import.meta.url),
    );
    const bytes = Uint8Array.from(buffer).buffer;
    const audio = await unpack(bytes, pack);
    assert.equal(audio.size, 80);
    assert.equal(pack.entries.length, 40);
    assert.equal(pack.wordCount, 40);
    for (const entry of pack.entries) {
      assert.ok(
        entry.clip.text &&
          entry.clip.reading &&
          entry.clip.meaning &&
          entry.wordAudio?.licenseUrl,
      );
      assert.ok(entry.clip.duration! < 60);
      assert.ok(audio.get(entry.clip.id)!.size > 100);
      assert.equal(wordById.get(entry.word.id)?.language, pack.language);
    }
    if (pack.level.startsWith("advanced"))
      assert.ok(pack.longestSentence > (pack.language === "fr" ? 5 : 8));
    if (pack.language === "fr") {
      for (const { word, clip } of pack.entries) {
        assert.ok(
          word.pronunciation && clip.text.toLowerCase().includes(word.text),
        );
        assert.match(word.reading, /^[a-zü-]+$/);
        assert.match(clip.reading, /^[a-zü .,\-]+$/);
      }
    }
    const fallback = packEdition(pack, true);
    assert.notEqual(fallback.filename, pack.filename);
    const wavBytes = Uint8Array.from(
      readFileSync(
        new URL(
          `../artifacts/optional-packs/${fallback.filename}`,
          import.meta.url,
        ),
      ),
    ).buffer;
    const wavAudio = await unpack(wavBytes, fallback);
    assert.equal(wavAudio.size, 80);
    assert.ok(
      [...wavAudio.values()].every((blob) => blob.type === "audio/wav"),
    );
    new Uint8Array(bytes)[bytes.byteLength - 1] ^= 1;
    await assert.rejects(unpack(bytes, pack), /verification failed/);
    await assert.rejects(
      unpack(bytes.slice(0, -1), pack),
      /verification failed/,
    );
  }
});

test("optional words only enter sessions when installed; overlapping words share recall and backups survive removal", () => {
  const pack = optionalPacks[0];
  const overlap = pack.entries.find(
    (e) => canonicalWordId(e.word.id) !== e.word.id,
  )!;
  assert.equal(availableWords().length, words.length);
  assert.throws(() => startLesson(emptyLearning(), pack.id), /Install/);
  installedPackIds.add(pack.id);
  try {
    assert.ok(availableSets().some((s) => s.id === pack.id));
    const available = availableWords();
    assert.equal(
      new Set(available.map((word) => canonicalWordId(word.id))).size,
      available.length,
    );
    const now = Date.now() - 1000;
    let state = startLesson(emptyLearning(), pack.id, now, "pack-session");
    state = advanceLesson(state, "correct", now, false, "good");
    assert.ok(validateLearning(state));
    const event = {
      ...state.events[0],
      id: "alias-review",
      targetId: overlap.word.id,
    };
    assert.equal(
      wordMemory([event], canonicalWordId(event.targetId)).seen,
      true,
    );
    assert.equal(
      wordMemory([event], event.targetId).due,
      wordMemory([event], canonicalWordId(event.targetId)).due,
    );
    installedPackIds.delete(pack.id);
    assert.ok(validateLearning(state));
    assert.ok(mergeLearning(emptyLearning(), state));
    assert.ok(!dueWords(state, "ja", now + 86400000 * 2).some((w) => w.packId));
    installedPackIds.add(pack.id);
    assert.ok(
      dueWords(state, "ja", now + 86400000 * 2).some(
        (w) => w.id === state.events[0].targetId,
      ),
    );
  } finally {
    installedPackIds.delete(pack.id);
  }
});

test("installing every pack preserves unique sentence ownership across the entire vocabulary", () => {
  for (const pack of optionalPacks) installedPackIds.add(pack.id);
  try {
    const clips = new Map(
      [
        ...bundledClips,
        ...optionalPacks.flatMap((pack) =>
          pack.entries.map((entry) => entry.clip),
        ),
      ].map((clip) => [clip.id, clip]),
    );
    const sentences = new Set<string>();
    for (const word of availableWords()) {
      const clip = clips.get(wordExampleById.get(word.id)!)!;
      const key = `${word.language}:${clip.text.normalize("NFKC").replace(/[\p{P}\p{Z}\s]/gu, "")}`;
      assert.ok(!sentences.has(key), `Duplicate sentence on ${word.id}`);
      sentences.add(key);
    }
    assert.equal(
      sentences.size,
      new Set(
        [
          ...words,
          ...optionalPacks.flatMap((pack) =>
            pack.entries.map((entry) => entry.word),
          ),
        ].map((word) => canonicalWordId(word.id)),
      ).size,
    );
  } finally {
    installedPackIds.clear();
  }
});

test("a 20-word installation stays playable until the 40-word update commits", async () => {
  const pack = optionalPacks[0];
  const bytes = Uint8Array.from(
    readFileSync(
      new URL(`../artifacts/optional-packs/${pack.filename}`, import.meta.url),
    ),
  ).buffer;
  const audio = await unpack(bytes, pack);
  const legacy = { ...pack, entries: pack.entries.slice(0, 20), wordCount: 20 };
  try {
    activatePack(legacy, audio);
    assert.equal(
      availableSets().find((set) => set.id === pack.id)!.wordIds.length,
      20,
    );
    assert.ok(isWordAvailable(pack.entries[0].word));
    assert.ok(!isWordAvailable(pack.entries[20].word));
    assert.ok(
      !availableWords().some((word) => word.id === pack.entries[20].word.id),
    );
    const session = startLesson(emptyLearning(), pack.id);
    assert.ok(
      session.active!.steps.every((step) =>
        legacy.entries.some((entry) => entry.word.id === step.targetId),
      ),
    );
    activatePack(pack, audio);
    assert.equal(
      availableSets().find((set) => set.id === pack.id)!.wordIds.length,
      40,
    );
    assert.ok(isWordAvailable(pack.entries[20].word));
    deactivatePack(legacy);
    assert.ok(!installedClips.some((clip) => clip.packId === pack.id));
    assert.ok(!pack.entries.some((entry) => optionalWordAudio[entry.word.id]));
  } finally {
    deactivatePack(pack);
  }
});

test("the expansion preserves original entries, recordings, and aliases except the documented feedback replacement", () => {
  const correction = JSON.parse(
    readFileSync(
      new URL(
        "../content/level-packs/feedback-corrections.json",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  const baseline = JSON.parse(
    readFileSync(
      new URL(
        "../content/level-packs/expansion-baseline.json",
        import.meta.url,
      ),
      "utf8",
    ),
  ) as {
    packs: Record<
      string,
      { id: string; wordSha256: string; sentenceSha256: string }[]
    >;
    aliases: Record<string, string>;
  };
  assert.equal(Object.keys(baseline.packs).length, 12);
  for (const pack of optionalPacks.filter(
    (p) => p.language !== "fr" && p.level !== "theme",
  )) {
    const previous = baseline.packs[pack.id];
    assert.equal(previous.length, 20);
    assert.deepEqual(
      pack.entries.slice(0, 20).map((entry) => entry.word.id),
      previous.map((entry) => entry.id),
    );
    for (const entry of previous) {
      assert.equal(
        pack.files.find((file) => file.id === `${entry.id}-word`)!.sha256,
        entry.wordSha256,
      );
      assert.equal(
        pack.files.find((file) => file.id === `${entry.id}-sentence`)!.sha256,
        pack.id === correction.packId && entry.id === correction.wordId
          ? correction.replacementValidation.preparedSha256
          : entry.sentenceSha256,
      );
      if (pack.id === correction.packId && entry.id === correction.wordId) {
        assert.equal(
          entry.sentenceSha256,
          correction.previousValidation.preparedSha256,
        );
        assert.equal(pack.version, correction.packVersion);
      }
    }
  }
  for (const [alias, canonical] of Object.entries(baseline.aliases))
    assert.equal(packAliases[alias], canonical);
});

test("pack downloads enforce bounds, cancellation, HTTPS, and anonymous requests", async () => {
  const pack = optionalPacks[0];
  const fetchOriginal = globalThis.fetch;
  const controller = new AbortController();
  try {
    globalThis.fetch = async (_url, options) => {
      assert.equal(options?.credentials, "omit");
      return new Response(new Uint8Array(pack.bytes + 1));
    };
    await assert.rejects(
      downloadPack(pack, "https://example.com/", controller.signal, () => {}),
      /exceeds/,
    );
    globalThis.fetch = async () => new Response(new Uint8Array(100));
    await assert.rejects(
      downloadPack(pack, "https://example.com/", controller.signal, () => {}),
      /interrupted/,
    );
    await assert.rejects(
      downloadPack(pack, "http://example.com/", controller.signal, () => {}),
      /HTTPS/,
    );
    controller.abort();
    await assert.rejects(
      downloadPack(pack, "https://example.com/", controller.signal, () => {}),
      { name: "AbortError" },
    );
  } finally {
    globalThis.fetch = fetchOriginal;
  }
});

test("Japanese theme packs verify complete WAV phrases and preserve ratings after removal", async () => {
  const themes = optionalPacks.filter((p) => p.level === "theme");
  assert.deepEqual(
    themes.map((p) => p.id),
    ["ja-gen-z", "ja-anime"],
  );
  for (const pack of themes) {
    const bytes = Uint8Array.from(
      readFileSync(
        new URL(
          `../artifacts/optional-packs/${pack.filename}`,
          import.meta.url,
        ),
      ),
    ).buffer;
    const audio = await unpack(bytes, pack);
    assert.equal(audio.size, pack.entries.length);
    assert.equal(pack.wordCount, pack.id === "ja-gen-z" ? 4 : 6);
    for (const { word, clip } of pack.entries) {
      assert.equal(audio.get(clip.id)?.type, "audio/wav");
      assert.ok(
        clip.text.includes(word.text) &&
          clip.reading &&
          clip.meaning &&
          word.note,
      );
      assert.equal(clip.author, "yomi");
      assert.equal(clip.license, "CC BY-NC 4.0");
      assert.equal(clip.textLicense, "CC BY 2.0 FR");
      assert.ok(clip.textAuthor);
    }
    try {
      activatePack(pack, audio);
      const session = startLesson(emptyLearning(), pack.id);
      const entry = pack.entries[0];
      assert.equal(optionalWordAudio[entry.word.id], undefined);
      assert.equal(session.active!.steps[0].targetId, entry.word.id);
      const rated = advanceLesson(
        session,
        "correct",
        Date.now(),
        false,
        "good",
      );
      deactivatePack(pack);
      assert.equal(isWordAvailable(entry.word), false);
      assert.equal(validateLearning(rated).events[0].targetId, entry.word.id);
    } finally {
      deactivatePack(pack);
    }
    new Uint8Array(bytes)[bytes.byteLength - 1] ^= 1;
    await assert.rejects(unpack(bytes, pack), /verification failed/);
  }
});
