import { chromium } from 'playwright';
import path from 'node:path';
import { startServer } from './serve.mjs';
const {server,port}=await startServer(path.resolve('.'));
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:800,height:450}});
page.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,160)));
await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'domcontentloaded'});
await page.evaluate(()=>window.__raceReady);
await page.waitForTimeout(1000);
await page.mouse.click(400,225); await page.waitForTimeout(300);
await page.evaluate(()=>window.__race.ensureAudio());
await page.evaluate(()=>{ window.__race.startRace({quick:true,autopilot:true,quality:'low'}); });
await page.waitForFunction(()=>window.__race.mode()==='racing',null,{timeout:120000,polling:400}).catch(()=>{});
const capP=page.evaluate(()=>window.__race.captureAudio(6)).then(r=>({peak:r.peakDbFS,sec:r.seconds})).catch(e=>({err:String(e).slice(0,200)}));
for(let i=0;i<7;i++){
  await page.waitForTimeout(1000);
  const s=await page.evaluate(()=>window.__race.audioStats());
  console.log('poll',i,'chunks',s.capChunks,'samples',s.capSamples,'state',s.ctxState,'peak',s.peakDbFS?.toFixed?.(1));
}
console.log('CAP',JSON.stringify(await capP));
await browser.close(); server.close(); console.log('DONE');
