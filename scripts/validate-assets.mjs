import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const pack = JSON.parse(await readFile("src/frequency-pack.json", "utf8"));
const replacements = JSON.parse(await readFile("src/card-examples.json", "utf8"));
const french = JSON.parse(await readFile("src/french.json", "utf8"));
const clips = [...JSON.parse(await readFile("src/samples.json", "utf8")), ...pack.clips, ...replacements.clips, ...french.flatMap(set => set.cards.map(card => card.clip))];
const manifest = {}, ids = new Set();
for (const clip of clips) {
  if (ids.has(clip.id)) throw Error(`Duplicate clip: ${clip.id}`);
  ids.add(clip.id);
  if (!/^\/audio\/[a-z0-9-]+\.wav$/.test(clip.url)) throw Error(`Convert ${clip.id} to WAV before building.`);
  if (!clip.author || !clip.source?.startsWith("https://") || !clip.licenseUrl?.startsWith("https://")) throw Error(`Missing attribution: ${clip.id}`);
  const bytes = await readFile("public" + clip.url);
  if (bytes.toString("ascii",0,4)!=="RIFF" || bytes.toString("ascii",8,12)!=="WAVE") throw Error(`Invalid WAV: ${clip.id}`);
  let rate=0,channels=0,bits=0,length=0;
  for(let offset=12;offset+8<=bytes.length;){const tag=bytes.toString("ascii",offset,offset+4),size=bytes.readUInt32LE(offset+4),start=offset+8;if(tag==="fmt "){channels=bytes.readUInt16LE(start+2);rate=bytes.readUInt32LE(start+4);bits=bytes.readUInt16LE(start+14);}if(tag==="data")length=size;offset=start+size+(size%2);}
  const duration=length/(rate*channels*bits/8);
  if (!Number.isFinite(duration) || duration<0.3 || duration>30) throw Error(`Unsupported duration: ${clip.id}`);
  manifest[clip.id]={hash:createHash("sha256").update(bytes).digest("hex").slice(0,16),duration};
}
await writeFile("src/audio-manifest.json",JSON.stringify(manifest,null,2)+"\n");
console.log(`Validated ${clips.length} attributed WAV recordings.`);
const words = JSON.parse(await readFile("src/word-audio.json", "utf8"));
for (const [id, word] of Object.entries(words)) {
  if (word.kind !== "human" || !word.author || !word.source.startsWith("https://") || !word.licenseUrl.startsWith("https://")) throw Error(`Missing human word provenance: ${id}`);
  if (!/^\/audio\/words\/[a-z0-9-]+\.wav$/.test(word.url)) throw Error(`Invalid word audio path: ${id}`);
  const bytes = await readFile("public" + word.url);
  if (bytes.toString("ascii",0,4) !== "RIFF" || bytes.toString("ascii",8,12) !== "WAVE" || bytes.length < 1000) throw Error(`Missing or invalid isolated audio: ${id}`);
}
console.log(`Validated ${Object.keys(words).length} isolated human word recordings.`);
