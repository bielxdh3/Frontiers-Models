import {audit} from './audit.mjs';import {open} from './open.mjs';
import {writeFileSync as save,appendFileSync as append} from 'node:fs';
import assert from 'node:assert/strict';
const file='verification/journey.json';
const log={};
export async function journey(page,errors,video=true){
 const click=a=>page.locator('[data-action="'+a+'"]').first().click();
 const pick=(a,i)=>page.locator('[data-opt="'+a+'"][data-index="'+i+'"]').click();
 const advance=(s,render=false)=>page.evaluate(([s,r])=>dev.advance(s,r),[s,render]);
 const stats=()=>page.evaluate(()=>dev.status);
 const freeze=()=>page.evaluate(()=>dev.freeze(true));
 const render=()=>page.evaluate(()=>dev.paint());
 const key=k=>page.keyboard.press(k);
 const report=(name,result)=>{
  log[name]=result;save(file,JSON.stringify(log,null,2));console.log(name,JSON.stringify(result).slice(0,322))
 };
 const confirm=async m=>assert.equal((await stats()).mode,m);
 const raceStart=async()=>{
  await advance(5.01,true);await confirm('count');
  await advance(3.02,true);await confirm('race');
 };
 const onTrack=async()=>{
  await click('garage');await confirm('garage');await click('setup');await confirm('setup')
 };
 const go=async()=>{await click('start');await raceStart()};
 const finish=async n=>{
  let result=await stats();
  for(let i=0;i<Math.ceil(155*n/9)&&result.mode==='race';i++)result=await advance(9,i%4===0);
  report('race'+n,result);
  assert.equal(result.mode,'results');assert.equal(result.vehicles[0].lap,n);assert(result.boost);assert(result.passes.some(e=>e.passer&&e.passed));
  assert(result.peakOff<5&&result.vehicles.every(v=>!v.resets.length)&&!result.cameraErrors.length)
 };
 await freeze();await confirm('menu');await render();
 await page.screenshot({path:'verification/menu.png'});
 await onTrack();await go();
 await page.evaluate(()=>dev.live.audio.loaded);
 await audit(page);
 const controls={};
 for(let action of ['KeyD','KeyA','none','ShiftLeft']){
  await page.evaluate(()=>{dev.reset();dev.placePlayer()});
  await page.keyboard.down('w');await advance(3.15);
  if(action!=='none')await page.keyboard.down(action);
  await advance(.6,true);
  controls[action]=await page.evaluate(()=>dev.control());
  if(action!=='none')await page.keyboard.up(action);await page.keyboard.up('w')
 }
 report('keys',controls);
 assert(controls.KeyD.yaw>0&&controls.KeyA.yaw<0&&controls.KeyD.lane>0&&controls.KeyA.lane<0);
 assert(controls.ShiftLeft.speed>controls.none.speed&&controls.ShiftLeft.charge<1);
 let cut=await page.evaluate(()=>dev.cut());report('cut',cut);assert.deepEqual(cut,{laps:0,invalid:1});
 await key('Escape');await click('menu');await onTrack();
 await render();
 await page.screenshot({path:'verification/setup.png'});
 await go();await key('c');await render();assert((await stats()).inside);
 await key('c');assert(!(await stats()).inside);
 await page.evaluate(()=>dev.auto(true));
 if(video){
  await page.keyboard.down('w');await page.keyboard.down('Shift');
  await page.evaluate(async()=>{await dev.beginRecording();dev.auto(false)});
  await page.waitForFunction(()=>dev.live.r.state.time>=3.35,null,{timeout:15000});
  await page.evaluate(()=>dev.auto(true));await page.keyboard.up('Shift');await page.keyboard.up('w');
  await page.waitForFunction(()=>dev.live.r.state.cars[0].lap>=1,null,{timeout:210000,polling:250});
  const a=await page.evaluate(()=>dev.endRecording());report('audio',a);
  for(let [name,dest] of [['wav','audio-volta.wav'],['video','volta.webm']]){
   const path='verification/'+dest;save(path,'');
   for(let i=0;;i+=524288){
    let content=await page.evaluate(([n,k])=>dev.bytes(n,k),[name,i]);
    if(!content)break;
    append(path,Buffer.from(content,'base64'))
   }
  }
  assert(a.peakDB<=-1&&a.peakDB>-65&&a.seconds>100&&a.bytes>1e6&&a.bands>=4)
 }
 await finish(3);await click('restart');await confirm('intro');await raceStart();
 await key('Escape');await click('menu');
 await onTrack();await pick('night',1);await pick('distance',1);await go();
 await page.evaluate(()=>dev.auto(true));await advance(3,true);
 const night=await page.evaluate(()=>({night:dev.cfg.night,headlights:dev.live.lights.beams.filter(l=>l.intensity>0).length,lamps:dev.live.lights.pools.filter(l=>l.intensity>0).length}));
 report('night',night);assert(night.night&&night.headlights===6&&night.lamps>0);
 await finish(6);
 await click('menu');
 const cycles=[];
 const cdp=await page.context().newCDPSession(page);
 async function memory(){
  await page.waitForTimeout(800);await cdp.send('HeapProfiler.collectGarbage');const s=await stats();
  return {heap:(await cdp.send('Runtime.getHeapUsage')).usedSize,voices:s.audio.voices,loops:s.audio.loops}
 }
 cycles.push(await memory());
 for(let i=0;i<3;i++){
  await onTrack();await go();await advance(3,true);
  await key('Escape');await confirm('pause');let s=await stats();await advance(1);assert.equal((await stats()).time,s.time);
  await click('resume');await advance(.15);assert((await stats()).time>s.time);
  await key('Escape');await click('restart');await raceStart();assert.equal((await stats()).time,0);
  await key('Escape');await click('menu');await confirm('menu');cycles.push(await memory());
 }
 report('cycles',cycles);assert(cycles.every(c=>c.loops===cycles[0].loops&&c.heap<cycles[0].heap*1.2+2e6));
 report('browserErrors',errors);assert.equal(errors.length,0);return log
}
if(process.argv[1]?.endsWith('journey.mjs')){
 const {page,errors,close}=await open('still');
 try{await page.waitForFunction(()=>window.dev,null,{timeout:50000});await journey(page,errors,process.argv[2]!=='short')}finally{await close()}
}
