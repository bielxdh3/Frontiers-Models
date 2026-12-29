import { chromium } from 'playwright';
import path from 'node:path';
import { startServer } from './serve.mjs';
const {server,port}=await startServer(path.resolve('.'));
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1920,height:1080}});
page.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,200)));
await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'domcontentloaded'});
await page.evaluate(()=>window.__raceReady);
await page.waitForTimeout(1500);
await page.evaluate(async()=>{ await window.__race.pose('s5-vila-rua'); });
await page.screenshot({path:'verification/probe-big2-base.png'});
console.log('passes:',await page.evaluate(()=>window.__race.composer().passes.map(p=>p.constructor.name+':'+p.enabled+':'+(p.renderToScreen||''))));
for(const name of ['UnrealBloomPass','SMAAPass','SSAOPass','OutputPass']){
  const r=await page.evaluate((n)=>{
    const c=window.__race.composer(); if(!c) return 'no composer';
    const p=c.passes.find(x=>x.constructor.name===n); if(!p) return 'missing '+n;
    p.enabled=false; return 'disabled '+n+':'+p.enabled;
  },name);
  console.log(r);
  await page.waitForTimeout(2500);
  await page.screenshot({path:`verification/probe-big2-no-${name}.png`});
  await page.evaluate((n)=>{ const p=window.__race.composer().passes.find(x=>x.constructor.name===n); if(p)p.enabled=true; },name);
}
// direct renderer (no composer) via low quality
await page.evaluate(async()=>{ window.__race.setQuality('low'); await window.__race.pose('s5-vila-rua'); });
await page.waitForTimeout(1000);
await page.screenshot({path:'verification/probe-big2-low.png'});
await browser.close(); server.close(); console.log('DONE');
