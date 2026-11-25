import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const pack = JSON.parse(await readFile('src/card-examples.json', 'utf8'));
const provenance = JSON.parse(await readFile('source-audio/unique-card-attribution.json', 'utf8'));
const evidencePath = 'source-audio/unique-card-audio-validation.json';
const validation = await readFile(evidencePath, 'utf8').then(JSON.parse).catch(() => ({}));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  await page.goto((process.env.BASE_URL || 'http://127.0.0.1:5173') + '/icon.svg');
  const previous = JSON.parse(await readFile('src/audio-manifest.json', 'utf8'));
  const newIds = new Set(pack.clips.map(clip => clip.id));
  const recordings = new Set(Object.entries(previous).filter(([id]) => !newIds.has(id)).map(([, value]) => value.hash));
  for (const clip of pack.clips) {
    const entry = provenance.entries.find(entry => entry.clipId === clip.id);
    const original = await readFile('source-audio/' + entry.original);
    if (hash(original) !== entry.audioSha256) throw Error('Source hash changed: ' + clip.id);
    let wav = await readFile('public' + clip.url).catch(() => null);
    if (!wav || validation[clip.id]?.originalSha256 !== hash(original) || validation[clip.id]?.playbackSha256 !== hash(wav)) {
      const result = await page.evaluate(async input => {
        const { decodeAudio, encodeWav, analyzeAudio } = await import('/src/audio.ts');
        const buffer = await decodeAudio(new Blob([new Uint8Array(input)]));
        if (buffer.duration < .3 || buffer.duration > 30) throw Error('Unsupported complete sentence duration.');
        const analysis = await analyzeAudio(buffer);
        if (analysis.voiced < 8) throw Error('Insufficient detected speech.');
        return { bytes: [...new Uint8Array(await encodeWav(buffer).arrayBuffer())], duration: buffer.duration, voicedFrames: analysis.voiced, sampleRate: buffer.sampleRate };
      }, [...original]);
      wav = Buffer.from(result.bytes);
      validation[clip.id] = { originalSha256: hash(original), playbackSha256: hash(wav), duration: result.duration, voicedFrames: result.voicedFrames, sampleRate: result.sampleRate, processing: 'Complete human utterance; mono PCM conversion. No cuts, synthesized speech, or timing changes.' };
      await writeFile('public' + clip.url, wav);
      await writeFile(evidencePath, JSON.stringify(validation, null, 2) + '\n');
    }
    const identity = hash(wav).slice(0, 16);
    if (recordings.has(identity)) throw Error('Duplicate playback recording: ' + clip.id);
    recordings.add(identity);
    console.log('Validated', clip.id, validation[clip.id].duration.toFixed(2) + 's', validation[clip.id].voicedFrames + ' voiced frames');
  }
  await writeFile(evidencePath, JSON.stringify(Object.fromEntries(pack.clips.map(clip => [clip.id, validation[clip.id]])), null, 2) + '\n');
  console.log(`Prepared ${pack.clips.length} unique complete human recordings.`);
} finally {
  await browser.close();
}
execFileSync(process.execPath, ['scripts/validate-assets.mjs'], { stdio: 'inherit' });
const { words } = await import('../src/curriculum.ts');
const { wordExampleById } = await import('../src/wordExamples.ts');
const missing = words.filter(word => wordExampleById.get(word.id) === null).map(word => ({
  id: word.id, language: word.language, text: word.text, reading: word.reading,
  meaning: word.meaning, sharedCandidateClipId: word.exampleClipId ?? word.clipId,
}));
await writeFile('content/missing-word-examples.json', JSON.stringify(missing, null, 2) + '\n');
console.log(`Word cards: ${words.length - missing.length}/${words.length} unique examples; ${missing.length} awaiting audio.`);
