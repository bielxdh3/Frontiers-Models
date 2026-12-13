import {shot,sweep,fps} from './poses.js'
import {audit} from './audit.js'
import {robot} from './test-driver.js'
import {prepare} from './capture.js'
import {rules,Race} from '../src/competition.js'
import {spawn,drive,STEP,chase,snapshot,contact} from '../src/drive.js'
import {angle} from '../src/route.js'
import {validateWorld} from '../src/ground.js'


function run(g,seconds=999,contact=false){
 let manuallyDriven=seconds<10,race=g.race,cam={}
 let start=race.time
 for(let i=0;i<seconds/STEP;i++){
   if(g.phase==='results')break
   let controls=manuallyDriven?g.input.read():robot(race,contact)
   g.fixed(controls)
   if(i%4===0&&g.phase==='race'){
     const p=race.me
     let q=chase(g.w,p,cam,STEP*4)
     g.cameraStats.chase++
     g.cameraStats.minGround=Math.min(g.cameraStats.minGround,q.clearance)
     if(q.clearance<.25||!Number.isFinite(q.y))g.cameraStats.clips++
   }
   if(i%300===299){g.time+=STEP*300;g.camState={};g.render(.04)}
 }
 g.time+=(race.time-start)%2.5;g.acc=STEP*.999;g.camState={};g.render(.016)
 return {phase:g.phase,audit:race.audit(),camera:g.cameraStats,sound:g.audio.stats().loops}
}
function stationary(g){
 const c=g.race.me
 Object.assign(c,spawn(g.w,66,0,0,c.type))
 c.previous=snapshot(c)
 for(let i=1;i<6;i++){
   const o=g.race.cars[i]
   Object.assign(o,spawn(g.w,510+15*i,0,i,o.type))
   o.previous=snapshot(o)
 }
 g.race.time=0;g.race.turn=0;g.timer=0;g.acc=0;g.state('race')
}
function steering(g){
   const c=g.race.me
   g.advance(.6,g.input.read());g.acc=STEP*.999;g.render()
   return {lateral:c.l,clockwise:angle(c.h-g.w.r.pose(c.s).h),wheel:g.shown[0].cab.steering.rotation.z,speed:c.v,amount:c.tank,boost:c.boost,resets:c.events}
}
function antiCut(g){
   let w=g.w,c=spawn(w,0)
   Object.assign(c,{lapTimes:[],best:Infinity,lapStart:0,next:w.gates.length,finished:0})
   let s=w.r.cfg.finish+w.r.length,p=w.r.pose(s+.1,6.56)
   Object.assign(c,p,{odo:s+.1})
   rules(c,s-.1,w,101,3)
   const cut={laps:c.lapTimes.length,next:c.next,missed:c.missed}
   Object.assign(c,w.r.pose(s+.1,0))
   rules(c,s-.1,w,102,3)
   return {cut,legal:c.lapTimes.length}
}
window.__ALBA_TEST__=g=>{
 g.manual=true;window.app=g
 window.bench={ scene:()=>audit(g),shot:n=>shot(g,n),sweep:(s,l)=>sweep(g,s,l),fps:(n,l,t)=>fps(g,n,l,t),
   run:(seconds,contact)=>run(g,seconds,contact),
   stationary:()=>stationary(g),steering:()=>steering(g),antiCut:()=>antiCut(g),
   record:async()=>{const start=await prepare(g);g.control=()=>robot(g.race,true);start()},
   validation:()=>validateWorld(g.w),carAudit:()=>g.carStats(),
   status:()=>({phase:g.phase,settings:g.config,cockpit:g.cockpit,voices:g.audio.stats().loops,history:g.history}),
   advance:(dt)=>{g.advance(dt,g.input.read());g.render(.033);return g.phase},
   fullSample:()=>{g.render(.033);return g.gpu.info.render}
 }
}
