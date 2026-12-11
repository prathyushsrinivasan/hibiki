import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decodeAudio, encodeWav } from "../src/audio.ts";
import {
  quietPlaybackGain,
  sentencePlaybackBlob,
} from "../src/sentencePlayback.ts";
import { optionalPacks, packEdition } from "../src/optionalContent.ts";
import { unpack } from "../src/packArchive.ts";

test("the replacement for noisy 生活 retains speech with much lower quiet-frame energy", async () => {
  const pack = packEdition(
    optionalPacks.find((pack) => pack.id === "ja-intermediate-1")!,
    true,
  );
  const bytes = Uint8Array.from(
    readFileSync(
      new URL(`../artifacts/optional-packs/${pack.filename}`, import.meta.url),
    ),
  ).buffer;
  const blob = (await unpack(bytes, pack)).get("ja-lex-15d208d1b4c9-sentence")!;
  const replacement = await decodeAudio(blob);
  const old = readFileSync(
    new URL(
      "../content/level-packs/compatibility/ja-intermediate-1-1.1.0-wav.hibikipack",
      import.meta.url,
    ),
  );
  const headerLength = old.readUInt32LE(8);
  const header = JSON.parse(old.subarray(12, 12 + headerLength).toString());
  const entry = header.files.find(
    (file: { id: string }) => file.id === "ja-lex-15d208d1b4c9-sentence",
  );
  const original = await decodeAudio(
    new Blob([
      old.subarray(
        12 + headerLength + entry.offset,
        12 + headerLength + entry.offset + entry.bytes,
      ),
    ]),
  );
  const quietDb = (buffer: AudioBuffer) => {
    const samples = buffer.getChannelData(0),
      rms = [];
    for (let start = 0; start + 1024 <= samples.length; start += 512) {
      let sum = 0;
      for (let i = start; i < start + 1024; i++) sum += samples[i] ** 2;
      rms.push(Math.sqrt(sum / 1024));
    }
    rms.sort((a, b) => a - b);
    return 20 * Math.log10(rms[Math.floor(rms.length * 0.1)]);
  };
  assert.ok(quietDb(replacement) < quietDb(original) - 15);
  assert.ok(replacement.duration > 2.4 && replacement.duration < 2.6);
  assert.ok(
    replacement.getChannelData(0).some((sample) => Math.abs(sample) > 0.2),
  );
});

test("reported quiet advanced sentence becomes audible without clipping or changing timing/source bytes", async () => {
  const pack = packEdition(
    optionalPacks.find((pack) => pack.id === "ja-advanced-1")!,
    true,
  );
  const bytes = Uint8Array.from(
    readFileSync(
      new URL(`../artifacts/optional-packs/${pack.filename}`, import.meta.url),
    ),
  ).buffer;
  const original = (await unpack(bytes, pack)).get(
    "ja-lex-f3c91499f53c-sentence",
  )!;
  assert.ok(
    original,
    "Reported sentence must exist in the installed pack edition",
  );
  const buffer = await decodeAudio(original);
  const before = Float32Array.from(buffer.getChannelData(0));
  const gain = quietPlaybackGain(buffer);
  assert.ok(gain > 10, `Expected a substantial boost, got ${gain}`);
  const output = await decodeAudio(encodeWav(buffer, 0, buffer.duration, gain));
  let peak = 0;
  for (const sample of output.getChannelData(0))
    peak = Math.max(peak, Math.abs(sample));
  assert.ok(peak > 0.5 && peak <= 0.801, `Output peak ${peak}`);
  assert.equal(output.length, buffer.length);
  assert.equal(output.duration, buffer.duration);
  assert.deepEqual(buffer.getChannelData(0), before);
});

test("playback boost leaves normal audio and silence alone and caps very quiet gain", async () => {
  for (const [sample, expected] of [
    [0, 1],
    [0.0001, 1],
    [0.005, 20],
    [0.5, 1],
    [0.99, 1],
  ]) {
    const buffer = {
      numberOfChannels: 1,
      getChannelData: () => new Float32Array([sample]),
    } as unknown as AudioBuffer;
    assert.equal(quietPlaybackGain(buffer), expected);
  }
  const stereo = {
    numberOfChannels: 2,
    getChannelData: (channel: number) =>
      new Float32Array([channel ? 0.9 : 0.04]),
  } as unknown as AudioBuffer;
  assert.equal(
    quietPlaybackGain(stereo),
    1,
    "Loud channels must constrain the gain",
  );
});

test("sentence playback retries fetch failures, shares preparation, and preserves undecodable playable files", async () => {
  const fetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return calls === 1
      ? new Response("Unavailable", { status: 503 })
      : new Response("browser-playable-only", {
          headers: { "Content-Type": "audio/mp4" },
        });
  };
  try {
    await assert.rejects(
      sentencePlaybackBlob("https://test/retry"),
      /could not be loaded/,
    );
    const first = sentencePlaybackBlob("https://test/retry");
    assert.equal(first, sentencePlaybackBlob("https://test/retry"));
    assert.equal(await (await first).text(), "browser-playable-only");
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = fetch;
  }
});
