import { chromium } from 'playwright';
import path from 'node:path';
import { startServer } from './serve.mjs';
const {server,port}=await startServer(path.resolve('.'));
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:800,height:450}});
page.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,200)));
await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'domcontentloaded'});
await page.evaluate(()=>window.__raceReady);
await page.waitForTimeout(1000);
await page.mouse.click(400,225);
await page.waitForTimeout(300);
const r=await page.evaluate(async()=>{
  await window.__race.ensureAudio();
  const ae=window.__audio;
  // access via stats + scene probe: recreate capture manually using exposed stats only; use captureAudio internals via __race
  return {stats:window.__race.audioStats()};
});
console.log('initial',JSON.stringify(r.stats).slice(0,200));
await page.evaluate(()=>{ window.__race.startRace({quick:true,autopilot:true,quality:'low'}); });
await page.waitForFunction(()=>window.__race.mode()==='racing',null,{timeout:120000,polling:400}).catch(()=>{});
const states=[];
for(let i=0;i<6;i++){
  const s=await page.evaluate(async()=>{
    // reach the AudioEngine through a fresh capture stats probe: use media stream recorder existence
    return {mode:window.__race.mode(), audio:window.__race.audioStats()};
  });
  states.push(s); console.log('t',i,JSON.stringify(s).slice(0,220));
  await page.waitForTimeout(1000);
}
// Manual ScriptProcessor tap test
const tap=await page.evaluate(async()=>{
  const res=await new Promise(resolve=>{
    // find AudioEngine via __race internals not exposed; use captureAudio with short duration and report ctx state before/after through a second call
    resolve('skip');
  });
  return res;
});
console.log('tap',tap);
const capP=page.evaluate(()=>window.__race.captureAudio(5));
await page.waitForTimeout(6000);
const cap=await capP;
console.log('CAP peak',cap.peakDbFS,'sec',cap.seconds);
await browser.close(); server.close(); console.log('DONE');
