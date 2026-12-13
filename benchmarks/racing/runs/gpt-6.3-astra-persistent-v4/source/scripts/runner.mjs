import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {browser} from './browser.mjs'
import {serve} from './serve.mjs'
export const folder='verification/'
export const write=(file,v)=>fs.writeFileSync(folder+file,JSON.stringify(v,null,2))
export async function launch(){
 const injection=await build({entryPoints:['scripts/harness.js'],bundle:true,write:false,format:'iife',target:'es2022'})
 const b=await browser(),server=await serve('dist')
 const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
 const issues=[]
 const remote=[]
 p.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==server.url)remote.push(r.url())})
 p.on('pageerror',e=>{issues.push(e.stack);console.error(e.stack)})
 p.on('console',m=>{if(['error','warning'].includes(m.type())){issues.push(m.type()+' '+m.text());console.warn(m.text().slice(0,880))}})
 p.on('requestfailed',r=>issues.push('failed '+r.url()))
 p.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url())})
 await p.addInitScript({content:injection.outputFiles[0].text})
 try{
   await p.goto(server.url)
   await p.waitForFunction(()=>window.bench||document.getElementById('phase').textContent.includes('failed'),undefined,{timeout:90000})
   assert(await p.evaluate(()=>!!window.bench),'Game must be ready')
 }catch(e){await b.close();server.close();throw e}
 return {p,b,issues,remote,close:async()=>{await b.close();server.close()}}
}
export const go=(p,key)=>p.locator('[data-go="'+key+'"]').click()
export const choose=(p,key,v)=>p.locator('[data-field="'+key+'"][data-value="'+v+'"]').click()
export const status=p=>p.evaluate(()=>bench.status())
export const step=(p,x)=>p.evaluate(n=>bench.advance(n),x)
async function saveClip(p,i,n,name){
 const f=fs.openSync(folder+name,'w')
 try{
  for(let j=0;j<n;j+=2**21){
    let encoded=await p.evaluate(async ([i,j])=>{
      const blob=window.clips[i].slice(j,j+2**21)
      return new Promise((done,fail)=>{
        const r=new FileReader();r.onerror=fail;r.onload=()=>done(r.result.split(',')[1]);r.readAsDataURL(blob)
      })
    },[i,j])
    fs.writeSync(f,Buffer.from(encoded,'base64'))
  }
 }finally{fs.closeSync(f)}
 assert.equal(fs.statSync(folder+name).size,n)
}
export async function recordLap(p){
 await p.evaluate(()=>bench.record())
 await p.waitForFunction(()=>window.recorded||window.captureError,undefined,{timeout:320000,polling:1000})
 let results=await p.evaluate(()=>window.recorded||{error:window.captureError})
 assert(!results.error,results.error)
 write('audio.json',results)
 console.log('bus and video',JSON.stringify({...results,events:[...new Set(results.events.map(e=>e.name))]}))
 await saveClip(p,0,results.bytes[0],'volta.webm');await saveClip(p,1,results.bytes[1],'audio-volta.wav')
 await p.evaluate(()=>{window.clips=[]})
 assert(results.peakDB<=-1&&results.rmsDB>-48)
 assert(results.length+1>=results.lap&&results.length<160&&results.frames>600)
 for(let name of ['nitro','shift','pass-by','bridge','impact','slip'])assert(results.events.some(e=>e.name===name),'missing bus event '+name)
 return results
}
export async function raceStart(p){
 assert.equal((await status(p)).phase,'main')
 await p.evaluate(()=>app.render())
 await go(p,'garage');assert.equal((await status(p)).phase,'garage')
 await p.waitForFunction(()=>app.audio.ready)
 await p.evaluate(()=>app.render())
 await go(p,'setup')
 assert.equal((await status(p)).phase,'setup')
}
export async function grid(p){
 await go(p,'start')
 assert.equal((await status(p)).phase,'intro')
 assert.equal(await step(p,2.42),'intro')
 assert.equal(await step(p,2.688),'countdown')
 await p.keyboard.down('w')
 assert.equal(await step(p,2.25),'countdown')
 assert.equal(await p.evaluate(()=>app.race.me.v),0)
 await p.keyboard.up('w')
 assert.equal(await step(p,.581),'race')
}
function audit(summary,laps){
 assert.equal(summary.phase,'results')
 assert.equal(summary.audit.cars[0].lapTimes.length,laps)
 assert.equal(summary.audit.results.length,6)
 assert.equal(summary.camera.clips,0)
 assert(summary.audit.passes.some(e=>e.by&&e.of))
 for(let c of summary.audit.cars){
    assert.equal(c.resets.length,0)
    assert(c.maxOff<=5&&c.maxStuck<=5&&c.minimumClearance>=0&&c.maxWheelError<1.5)
 }
}
export async function races(p,record=true){
 await raceStart(p)
 assert.deepEqual((await status(p)).settings,{type:0,livery:0,night:false,low:false,laps:3,difficulty:1})
 await grid(p)
 if(record)await recordLap(p)
 await p.keyboard.down('w');await p.keyboard.down('Shift')
 await step(p,.14)
 await p.keyboard.up('Shift');await p.keyboard.up('w')
 await p.keyboard.press('c')
 assert.equal((await status(p)).cockpit,true)
 await step(p,.062)
 await p.keyboard.press('c')
 assert.equal((await status(p)).cockpit,false)
 const normal=await p.evaluate(()=>bench.run())
 normal.history=(await status(p)).history
 normal.table=await p.locator('table').innerText()
 await p.screenshot({path:folder+'results.png',animations:'disabled'})
 write('three-laps.json',normal)
 audit(normal,3)
 console.log('Golden hour',normal.audit.time,'s',normal.audit.passes.length,'changes of order')
 await go(p,'restart')
 assert.equal((await status(p)).phase,'intro')
 await p.keyboard.press('Escape');await go(p,'main')
 await raceStart(p)
 await go(p,'garage');await choose(p,'type',1);await choose(p,'livery',3);await go(p,'setup')
 await choose(p,'night',true);await choose(p,'laps',6)
 await grid(p)
 const lights=await p.evaluate(()=>{
   const rig=app.pipe.nightRig
   return {streetlamps:rig.flares.filter(o=>o.p.type==='village').length,spots:rig.spots.map(s=>s.intensity),lit:rig.lamps.filter(l=>l.intensity>0).length,sky:app.pipe.u.panorama.value.name}
 })
 assert(lights.streetlamps>15&&lights.spots.every(v=>v>0)&&lights.lit>0)
 const night=await p.evaluate(()=>bench.run())
 night.lights=lights;night.history=(await status(p)).history
 write('six-laps.json',night)
 audit(night,6)
 console.log('Night',night.audit.time,'s',night.audit.passes.length,'changes of order')
 await go(p,'main')
}
export async function controls(p){
 await raceStart(p)
 await choose(p,'night',false);await choose(p,'laps',3)
 await grid(p)
 let steering={}
 for(let key of ['d','a','ArrowRight','ArrowLeft','Control','ShiftLeft','ShiftRight']){
   await p.evaluate(()=>bench.stationary())
   await p.keyboard.down('w')
   await step(p,2.85)
   if(key!=='Control')await p.keyboard.down(key)
   steering[key]=await p.evaluate(()=>bench.steering())
   if(key!=='Control')await p.keyboard.up(key)
   await p.keyboard.up('w')
 }
 const antiCut=await p.evaluate(()=>bench.antiCut())
 const pad=await p.evaluate(()=>{
   const input=app.input
   function read(x,keys){
     input.pad({axes:[x],buttons:Array.from({length:16},(_,i)=>({value:keys.includes(i)?1:0,pressed:keys.includes(i)}))})
     return input.read()
   }
   const right=read(.8,[7,0]),left=read(-.8,[6,2]),rb=read(0,[5])
   read(0,[3]);const inside=app.cockpit
   read(0,[]);read(0,[3]);read(0,[9]);const paused=app.phase
   read(0,[]);read(0,[9]);const resumed=app.phase
   input.pad(null)
   return {right,left,rb,inside,paused,resumed}
 })
 write('controls.json',{steering,antiCut,pad})
 assert(pad.right.axis>0&&pad.left.axis<0&&pad.right.throttle===1&&pad.left.brake===1)
 assert(pad.right.boost&&pad.left.boost&&pad.rb.boost&&pad.inside&&pad.paused==='pause'&&pad.resumed==='race')
 for(let [name,i] of [['d',1],['a',-1],['ArrowRight',1],['ArrowLeft',-1]]){
   const r=steering[name]
   assert(r.lateral*i>.35&&r.clockwise*i>.04&&r.wheel*i<0)
 }
 for(let k of ['ShiftLeft','ShiftRight'])assert(steering[k].speed>steering.Control.speed&&steering[k].amount<1&&steering[k].boost>.7)
 assert.equal(antiCut.cut.laps,0);assert.equal(antiCut.legal,1)
 await p.keyboard.press('Escape');await go(p,'main')
}
export async function hygiene(p){
 const samples=[]
 for(let i=0;i<3;i++){
   await raceStart(p);await grid(p)
   await p.keyboard.down('w');await step(p,1.8);await p.keyboard.up('w')
   await p.keyboard.press('Escape')
   assert.equal((await status(p)).phase,'pause')
   const t=await p.evaluate(()=>app.race.time)
   await go(p,'resume');await step(p,.17)
   assert(await p.evaluate(()=>app.race.time)>t)
   await p.keyboard.press('Escape')
   const before=(await status(p)).voices
   await go(p,'restart');await step(p,8.1)
   const fresh=await p.evaluate(()=>({seconds:app.race.time,meter:app.race.me.tank,lap:app.race.me.lapTimes.length,cam:app.cockpit,voices:app.audio.stats().loops}))
   assert(fresh.seconds<.24&&fresh.lap===0&&fresh.meter===1&&!fresh.cam)
   await p.keyboard.press('Escape');await go(p,'main')
   await p.evaluate(()=>app.render())
   await p.waitForTimeout(380)
   await p.requestGC()
   const clean=await p.evaluate(()=>({heap:performance.memory.usedJSHeapSize,voices:app.audio.active.size,bank:app.bank.size,phase:app.phase,raceCleared:!app.race,loops:app.audio.stats().loops}))
   samples.push({before,fresh,clean})
   assert(clean.raceCleared&&clean.phase==='main'&&before===fresh.voices&&clean.loops===before&&clean.voices===clean.loops)
 }
 write('hygiene.json',samples)
 assert(samples[2].clean.heap<samples[0].clean.heap*1.13+2000000)
 assert.equal(samples[0].clean.voices,samples[2].clean.voices)
 console.log('Controls, anti-cut, restart and return passed',samples.map(s=>s.clean.heap))
}
