import { chromium } from 'playwright';
import path from 'node:path';
import { startServer } from './serve.mjs';
const root=path.resolve('.');
const {server,port}=await startServer(root);
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:960,height:540}});
page.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,400)));
page.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE-ERR',m.text().slice(0,250)); });
await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'domcontentloaded'});
await page.evaluate(()=>window.__raceReady);
await page.waitForTimeout(1200);
const t0=Date.now();
await page.evaluate(()=>{ window.__race.setQuality('low'); window.__race.startRace({quick:true,autopilot:false,quality:'low',laps:3}); });
await page.waitForFunction(()=>window.__race.mode()==='racing',null,{timeout:90000});
console.log('racing after',((Date.now()-t0)/1000).toFixed(1),'s');
await page.evaluate(()=>{ window.__race.teleport(180,0,0); });
await page.waitForTimeout(300);
const s0=await page.evaluate(()=>window.__race.getState());
console.log('start',JSON.stringify(s0));
// accelerate straight
await page.keyboard.down('w');
await page.waitForTimeout(2200);
let s1=await page.evaluate(()=>window.__race.getState());
console.log('after W 2.2s speed',s1.speedKmh,'fwd',s1.fwdSpeed,'lat',s1.lateral,'s',s1.s);
// press D (right) 0.6s
await page.keyboard.down('d');
await page.waitForTimeout(650);
await page.keyboard.up('d');
let sD=await page.evaluate(()=>window.__race.getState());
console.log('after D: lat',sD.lateral,'(Δ',+(sD.lateral-s1.lateral).toFixed(2),') yaw',sD.yaw,'yawΔ',+(sD.yaw-s1.yaw).toFixed(3),'speed',sD.speedKmh);
// reset straight, test A
await page.keyboard.up('w');
await page.evaluate(()=>{ window.__race.teleport(180,0,0); });
await page.waitForTimeout(250);
await page.keyboard.down('w');
await page.waitForTimeout(2200);
let s2=await page.evaluate(()=>window.__race.getState());
await page.keyboard.down('a');
await page.waitForTimeout(650);
await page.keyboard.up('a');
let sA=await page.evaluate(()=>window.__race.getState());
console.log('after A: lat',sA.lateral,'(Δ',+(sA.lateral-s2.lateral).toFixed(2),') yawΔ',+(sA.yaw-s2.yaw).toFixed(3),'speed',sA.speedKmh);
// nitro test: from rolling speed, hold W+Shift vs W only measured accel
await page.keyboard.up('w');
await page.evaluate(()=>{ window.__race.teleport(60,0,18); });
await page.waitForTimeout(200);
const n0=await page.evaluate(()=>window.__race.getState());
await page.keyboard.down('w'); await page.keyboard.down('Shift');
await page.waitForTimeout(1500);
const n1=await page.evaluate(()=>window.__race.getState());
console.log('nitro: nitro',n0.nitro.toFixed(2),'->',n1.nitro.toFixed(2),'speed',n0.fwdSpeed.toFixed(1),'->',n1.fwdSpeed.toFixed(1),'active',n1.nitroActive);
await page.keyboard.up('Shift'); await page.keyboard.up('w');
// camera toggle
await page.keyboard.press('c');
await page.waitForTimeout(400);
console.log('camera after C:',await page.evaluate(()=>window.__race.getState().camMode));
await page.keyboard.press('c');
await page.waitForTimeout(300);
// autopilot one lap timing (timescale 6)
await page.evaluate(()=>{ window.__race.setAutopilot(true); window.__race.setTimescale(6); window.__race.teleport(40,0,15); });
const lapStart=Date.now();
let lastRel=0, lapsDone=0;
for(let i=0;i<70;i++){
  await page.waitForTimeout(2000);
  const st=await page.evaluate(()=>window.__race.getState());
  const cars=await page.evaluate(()=>window.__race.getCars());
  console.log(`t=${raceT(st)} player rel=${st.rel} s=${st.s} speed=${st.speedKmh} lap=${st.lap} zone=${st.zone} mode=${st.mode}`);
  function raceT(x){return x.raceTime;}
  if(st.mode==='results'){ lapsDone=st.lap; break; }
  if(Date.now()-lapStart>150000) { console.log('TIMEOUT autopilot'); break; }
}
await page.screenshot({path:'verification/probe-drive-end.png'});
const fin=await page.evaluate(()=>({state:window.__race.getState(),cars:window.__race.getCars(),mode:window.__race.mode()}));
console.log('FINAL',JSON.stringify(fin,null,1).slice(0,2000));
await browser.close(); server.close(); console.log('DONE');
