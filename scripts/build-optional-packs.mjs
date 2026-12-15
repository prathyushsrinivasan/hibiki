import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { format } from "prettier";
import { words as bundledWords } from "../src/curriculum.ts";
import { correctJapaneseReading } from "../src/japaneseReadings.ts";

// HBPK0001 + uint32 little-endian JSON length + JSON + concatenated AAC files.
// Bounded single-pack containers avoid ZIP extraction and path traversal on phones.
const root = "content/level-packs";
const output = "artifacts/optional-packs";
await mkdir(output, { recursive: true });
const source = JSON.parse(await readFile(`${root}/manifest.json`, "utf8"));
const release = JSON.parse(await readFile(`${root}/release.json`, "utf8"));
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const packs = [];
function makeArchive(id, version, files, media) {
  const header = Buffer.from(
    JSON.stringify({ schemaVersion: 1, id, version, files }),
  );
  const prefix = Buffer.alloc(12);
  prefix.write("HBPK0001");
  prefix.writeUInt32LE(header.length, 8);
  const archive = Buffer.concat([prefix, header, ...media]);
  if (archive.length > release.maxPackBytes)
    throw new Error(`Pack exceeds the bounded install size: ${id}`);
  return archive;
}
const aliases = {};
const normalized = (text) => text.normalize("NFKC");
for (const item of source.packs) {
  const pack = JSON.parse(await readFile(`${root}/${item.path}`, "utf8"));
  if (pack.entries.length !== release.wordsPerPack)
    throw new Error(`Expected ${release.wordsPerPack} words in ${pack.id}`);
  const files = [];
  const media = [];
  const entries = [];
  let offset = 0;
  for (const entry of pack.entries) {
    const existing = bundledWords.find(
      (word) =>
        word.language === entry.language &&
        normalized(word.text) === normalized(entry.text),
    );
    if (existing) aliases[entry.id] = existing.id;
    for (const [kind, audio] of [
      ["word", entry.wordAudio],
      ["sentence", entry.example.audio],
    ]) {
      if (audio.placeholder || !audio.localPath || !audio.preparedSha256)
        throw new Error(`Unprepared ${entry.id} ${kind}`);
      const bytes = await readFile(`${root}/${audio.localPath}`);
      if (
        digest(bytes) !== audio.preparedSha256 ||
        bytes.length !== audio.preparedBytes
      )
        throw new Error(`Changed ${audio.localPath}`);
      const id = `${entry.id}-${kind}`;
      files.push({
        id,
        offset,
        bytes: bytes.length,
        sha256: digest(bytes),
        type: "audio/mp4",
      });
      media.push(bytes);
      offset += bytes.length;
    }
    entries.push({
      word: {
        id: entry.id,
        language: pack.language,
        text: entry.text,
        reading: entry.reading,
        meaning: entry.meaning,
        kana: entry.kana ?? undefined,
        tones: entry.tones ?? undefined,
        partOfSpeech: entry.partOfSpeech,
        pronunciation: entry.pronunciation,
        dictionarySource: entry.dictionarySource,
        dictionaryId: entry.dictionaryId,
        clipId: `${entry.id}-sentence`,
        exampleClipId: `${entry.id}-sentence`,
        packId: pack.id,
        note: entry.example.style || undefined,
      },
      clip: {
        id: `${entry.id}-sentence`,
        language: pack.language,
        text: entry.example.text,
        reading:
          pack.language === "ja"
            ? correctJapaneseReading(entry.example.text, entry.example.reading)
            : entry.example.reading,
        meaning: entry.example.meaning,
        category: "sentences",
        author: entry.example.audio.author,
        source: entry.example.source,
        license: entry.example.audio.license,
        licenseUrl: entry.example.audio.licenseUrl,
        textAuthor: entry.example.author,
        sources: entry.example.sources,
        textLicense: entry.example.textLicense,
        textLicenseUrl: entry.example.textLicenseUrl,
        duration: entry.example.audio.duration,
        revision: entry.example.audio.preparedSha256,
        difficulty: pack.level.startsWith("beginner")
          ? "Beginner"
          : pack.level.startsWith("intermediate")
            ? "Intermediate"
            : "Advanced",
        note:
          entry.example.style ||
          (pack.language === "fr"
            ? "Approximate sound guide by Hibiki. Listen for linked sounds."
            : "Generated reading aid; contextual pronunciation may vary."),
      },
      wordAudio: {
        author: entry.wordAudio.author,
        source: entry.wordAudio.source,
        license: entry.wordAudio.license,
        licenseUrl: entry.wordAudio.licenseUrl,
        kind: "word",
        duration: entry.wordAudio.duration,
      },
    });
  }
  const version = release.packVersions?.[pack.id] ?? release.version;
  const archive = makeArchive(pack.id, version, files, media);
  const filename = `${pack.id}-${version}.hibikipack`;
  await writeFile(`${output}/${filename}`, archive);
  await copyFile(`${root}/${item.path}`, `${output}/${item.path}`);
  const fallbackName = `${pack.id}-${version}-wav.hibikipack`;
  const fallbackBytes = await readFile(`${root}/compatibility/${fallbackName}`);
  const fallbackHeader = JSON.parse(
    fallbackBytes.subarray(12, 12 + fallbackBytes.readUInt32LE(8)).toString(),
  );
  if (
    fallbackHeader.id !== pack.id ||
    fallbackHeader.version !== version ||
    fallbackHeader.files.length !== files.length ||
    fallbackBytes.length > release.maxPackBytes
  )
    throw new Error(`Invalid WAV compatibility edition: ${pack.id}`);
  const fallbackStart = 12 + fallbackBytes.readUInt32LE(8);
  for (const file of fallbackHeader.files) {
    const original = files.find((audio) => audio.id === file.id);
    const content = fallbackBytes.subarray(
      fallbackStart + file.offset,
      fallbackStart + file.offset + file.bytes,
    );
    if (
      !original ||
      original.sha256 !== file.sourceSha256 ||
      content.length !== file.bytes ||
      digest(content) !== file.sha256 ||
      content.toString("ascii", 0, 4) !== "RIFF"
    )
      throw new Error(`Stale or corrupt compatibility audio: ${file.id}`);
  }
  await copyFile(
    `${root}/compatibility/${fallbackName}`,
    `${output}/${fallbackName}`,
  );
  packs.push({
    id: pack.id,
    version,
    language: pack.language,
    level: pack.level,
    title: pack.title,
    filename,
    bytes: archive.length,
    sha256: digest(archive),
    wordCount: entries.length,
    longestSentence: Math.max(...entries.map((e) => e.clip.duration)),
    files,
    compatibility: {
      filename: fallbackName,
      bytes: fallbackBytes.length,
      sha256: digest(fallbackBytes),
      files: fallbackHeader.files,
    },
    entries,
  });
}
const catalogue = {
  schemaVersion: 1,
  version: release.version,
  baseUrl: release.baseUrl,
  aliases,
  packs,
};
await writeFile(
  "src/optional-pack-catalogue.json",
  await format(JSON.stringify(catalogue), { parser: "json" }),
);
await writeFile(
  `${output}/catalogue.json`,
  JSON.stringify(catalogue, null, 2) + "\n",
);
await copyFile("scripts/content-repository-README.md", `${output}/README.md`);
await copyFile("scripts/content-repository-NOTICE.md", `${output}/NOTICE.md`);
console.log(
  `Prepared ${packs.length} optional packs, ${packs.reduce((n, p) => n + p.bytes, 0)} bytes. App bundle contains metadata only.`,
);

// Phrase packs use one complete human recording per card. These small WAVs
// work on both playback paths, including devices without an AAC decoder.
const themes = [];
for (const id of ["ja-gen-z", "ja-anime"]) {
  const path = `content/themed-packs/${id}.json`;
  const source = JSON.parse(await readFile(path, "utf8"));
  const { version, entries, ...info } = source;
  const files = [],
    media = [];
  let offset = 0;
  for (const { word, clip, provenance } of entries) {
    const bytes = await readFile(`content/themed-packs/audio/${clip.id}.wav`);
    if (
      source.id !== id ||
      word.packId !== id ||
      word.clipId !== clip.id ||
      clip.id !== word.id + "-sentence" ||
      !clip.text.includes(word.text) ||
      !clip.author ||
      !clip.textAuthor ||
      !clip.licenseUrl ||
      !clip.textLicenseUrl ||
      !provenance.originalSha256 ||
      digest(bytes) !== clip.revision ||
      bytes.toString("ascii", 0, 4) !== "RIFF" ||
      bytes.toString("ascii", 8, 12) !== "WAVE"
    )
      throw new Error(`Unverified theme card ${word.id}`);
    files.push({
      id: clip.id,
      offset,
      bytes: bytes.length,
      sha256: clip.revision,
      type: "audio/wav",
    });
    media.push(bytes);
    offset += bytes.length;
  }
  const archive = makeArchive(id, version, files, media);
  const filename = `${id}-${version}-wav.hibikipack`;
  await writeFile(`${output}/${filename}`, archive);
  await copyFile(path, `${output}/${id}.json`);
  themes.push({
    ...info,
    version,
    filename,
    bytes: archive.length,
    sha256: digest(archive),
    wordCount: entries.length,
    longestSentence: Math.max(...entries.map((e) => e.clip.duration)),
    files,
    entries: entries.map(({ word, clip }) => ({ word, clip })),
  });
}
const themeCatalogue = {
  baseUrl:
    "https://raw.githubusercontent.com/prathyushsrinivasan/hibiki-content/themes-v1.0.0/",
  packs: themes,
};
const themeJson = await format(JSON.stringify(themeCatalogue), {
  parser: "json",
});
await writeFile("src/theme-catalogue.json", themeJson);
await writeFile(`${output}/theme-catalogue.json`, themeJson);
console.log("Prepared two optional Japanese phrase packs.");
