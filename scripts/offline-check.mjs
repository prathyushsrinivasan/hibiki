import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:390,height:844}});
const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://localhost:4173/');
 await page.waitForFunction(()=>document.querySelector('.record-button') && !document.querySelector('.record-button').disabled);
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
 const cached=await page.evaluate(async()=>{const keys=await caches.keys();const cache=await caches.open(keys.find(k=>k.startsWith('hibiki-')));return(await cache.keys()).map(r=>new URL(r.url).pathname);});
 assert.ok(cached.some(p=>p.startsWith('/assets/')&&p.endsWith('.js')));assert.ok(cached.includes('/audio/zh-rain.wav'));
 await context.setOffline(true);await page.reload();await page.waitForFunction(()=>document.querySelector('.record-button') && !document.querySelector('.record-button').disabled);await expect(page.locator('h1')).toBeVisible();
 await page.getByLabel('Practice language').selectOption('zh');await page.waitForFunction(()=>document.querySelector('.record-button') && !document.querySelector('.record-button').disabled);await expect(page.getByRole('alert')).toHaveCount(0);
 await page.screenshot({path:'artifacts/production-mobile-offline.png',fullPage:true});
 const icon=await page.evaluate(async()=>{const i=new Image();i.src='/icon-192.png';await i.decode();return[i.naturalWidth,i.naturalHeight];});assert.deepEqual(icon,[192,192]);assert.deepEqual(errors,[]);
 console.log(`PASS: production app and language switching work offline; ${cached.length} resources cached; install icon verified.`);
}catch(e){console.log('Diagnostics:',errors,await page.locator('body').innerText());await page.screenshot({path:'artifacts/offline-failure.png'});throw e;}finally{await browser.close();}
