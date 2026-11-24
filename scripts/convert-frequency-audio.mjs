import { chromium } from '@playwright/test';
import { readFile, writeFile, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const pack=JSON.parse(await readFile('src/frequency-pack.json','utf8'));
const availableOnly=process.argv.includes('--available');
const evidencePath='source-audio/frequency-audio-validation.json';
const validation=await readFile(evidencePath,'utf8').then(JSON.parse).catch(()=>({}));
const browser=await chromium.launch({ channel:'chrome' });
try {
 const page=await browser.newPage();
 await page.goto((process.env.BASE_URL || 'http://127.0.0.1:5173')+'/icon.svg');
 for (const clip of pack.clips) {
  const original='source-audio/'+clip.id+'.mp3';
  if (availableOnly && !await access(original).then(()=>true).catch(()=>false)) continue;
  const bytes=await readFile(original);
  const originalHash=createHash('sha256').update(bytes).digest('hex');
  const existing=await readFile('public'+clip.url).catch(()=>null);
  if (existing && validation[clip.id]?.originalSha256===originalHash && validation[clip.id]?.playbackSha256===createHash('sha256').update(existing).digest('hex')) continue;
  const result=await page.evaluate(async input=> {
   const { decodeAudio, encodeWav, analyzeAudio }=await import('/src/audio.ts');
   const buffer=await decodeAudio(new Blob([new Uint8Array(input)]));
   if(buffer.duration<.3 || buffer.duration>30) throw Error('Sentence duration is outside supported bounds.');
   const analysis=await analyzeAudio(buffer);
   if(analysis.voiced<8) throw Error('No usable speech found in the complete recording.');
   return { bytes:[...new Uint8Array(await encodeWav(buffer).arrayBuffer())],duration:buffer.duration,voicedFrames:analysis.voiced,sampleRate:buffer.sampleRate };
  },[...bytes]);
  const wav=Buffer.from(result.bytes);
  await writeFile('public'+clip.url,wav);
  validation[clip.id]={originalSha256:originalHash,playbackSha256:createHash('sha256').update(wav).digest('hex'),duration:result.duration,voicedFrames:result.voicedFrames,sampleRate:result.sampleRate,processing:'Complete sentence, no clipping or synthesized speech; mono PCM conversion.'};
  await writeFile(evidencePath,JSON.stringify(validation,null,2)+'\n');
  console.log('Validated',clip.id,result.duration.toFixed(2)+'s',result.voicedFrames+' voiced frames');
 }
 const current=Object.fromEntries(pack.clips.filter(c=>validation[c.id]).map(c=>[c.id,validation[c.id]]));
 await writeFile(evidencePath,JSON.stringify(current,null,2)+'\n');
 console.log(`Prepared ${Object.keys(current).length}/${pack.clips.length} complete native sentences.`);
} finally { await browser.close(); }
