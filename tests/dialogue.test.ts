import assert from "node:assert/strict";
import test from "node:test";
import { wordById } from "../src/curriculum.ts";
import { dialogueFor, dialogues } from "../src/dialogue.ts";
import { canonicalWordId } from "../src/optionalContent.ts";

test("dialogue catalogue has bounded unique scenes and existing Japanese words", () => {
  const seen = new Set<string>();
  for (const clip of dialogues) {
    assert.match(clip.videoId, /^[a-zA-Z0-9_-]{11}$/);
    assert.ok(Number.isInteger(clip.start) && clip.start >= 0);
    assert.ok(Number.isInteger(clip.end) && clip.end > clip.start);
    const key = `${clip.videoId}:${clip.start}`;
    assert.ok(!seen.has(key), key);
    seen.add(key);
    assert.ok(clip.channel.trim() && clip.scene.trim());
    assert.ok(clip.wordIds.length > 0);
    assert.equal(new Set(clip.wordIds).size, clip.wordIds.length);
    for (const id of clip.wordIds) {
      assert.equal(wordById.get(id)?.language, "ja", id);
      assert.equal(canonicalWordId(id), id);
    }
    if (clip.subtitle) {
      assert.ok(clip.subtitle.text.trim() && clip.subtitle.credit.trim());
      assert.equal(new URL(clip.subtitle.permissionUrl).protocol, "https:");
    }
  }
});

test("dialogue follows the studied word and its pack aliases only", () => {
  const book = dialogueFor(wordById.get("ja-freq-0181")!);
  assert.ok(book.length);
  assert.deepEqual(dialogueFor(wordById.get("ja-lex-83831c3f910c")!), book);
  assert.deepEqual(dialogueFor(wordById.get("ja-freq-0082")!), []);
  assert.deepEqual(dialogueFor({ language: "fr", id: "ja-hello" }), []);
  assert.deepEqual(dialogueFor(wordById.get("zh-thanks")!), []);
});
