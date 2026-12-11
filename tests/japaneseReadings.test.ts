import test from "node:test";
import assert from "node:assert/strict";
import { correctJapaneseReading } from "../src/japaneseReadings.ts";
import {
  optionalPacks,
  activatePack,
  deactivatePack,
  installedClips,
} from "../src/optionalContent.ts";

test("calendar month readings repair both reported and audited errors without changing durations or correct aids", () => {
  assert.equal(
    correctJapaneseReading("8月に決めた。", "8 tsuki ni kime ta ."),
    "hachigatsu ni kime ta .",
  );
  assert.equal(
    correctJapaneseReading("2月初旬", "2 tsuki shojun"),
    "nigatsu shojun",
  );
  assert.equal(
    correctJapaneseReading("４月・７月・９月", "4 tsuki 7 tsuki 9 tsuki"),
    "shigatsu shichigatsu kugatsu",
  );
  for (const text of ["月", "2ヶ月", "2月間", "22月", "12月"]) {
    assert.equal(correctJapaneseReading(text, "2 tsuki"), "2 tsuki");
  }
  assert.equal(correctJapaneseReading("8月", "hachigatsu"), "hachigatsu");
});

test("old installed metadata is corrected while archive metadata, IDs, and bytes stay intact", () => {
  const original = optionalPacks.find(
    (pack) => pack.id === "ja-intermediate-1",
  )!;
  const pack = structuredClone(original);
  const entry = pack.entries.find(
    (entry) => entry.word.id === "ja-lex-ab2b1fa8a68b",
  )!;
  entry.clip.reading = entry.clip.reading.replace("hachigatsu", "8 tsuki");
  const before = structuredClone(pack);
  const blobs = new Map(
    pack.files.map((file) => [file.id, new Blob(["verified by pack store"])]),
  );
  try {
    activatePack(pack, blobs);
    assert.match(
      installedClips.find((clip) => clip.id === entry.clip.id)!.reading,
      /^hachigatsu /,
    );
    assert.deepEqual(pack, before);
  } finally {
    deactivatePack(pack);
  }
});

test("all catalogue examples with calendar month tokenizer errors are corrected", () => {
  for (const pack of optionalPacks.filter((pack) => pack.language === "ja")) {
    for (const { clip } of pack.entries) {
      assert.doesNotMatch(
        correctJapaneseReading(clip.text, clip.reading),
        /\b\d+ tsuki\b/,
      );
    }
  }
});
