import {Race} from '../src/competition.js'
import {spawn,snapshot,chase,STEP} from '../src/drive.js'
import {mod,clamp} from '../src/route.js'
import {robot} from './test-driver.js'

// Locations and longitudinal offsets are in metres along the very same
// spline used in competition. Only the test runner changes camera poses.
function begin(g,night=false,low=false){
 if(g.config.low!==low){g.config.low=low;g.change('low')}
 if(g.config.night!==night){g.config.night=night;g.change('night')}
 Object.assign(g.config,{type:0,livery:0,difficulty:1,laps:3})
 g.command('start');g.state('race');g.acc=STEP*.999
}
const base=[[0,0],[16,2.185],[27,-2.272],[38,1.5],[-13.81,-1.51],[-36,2.36]]
function setField(g,s,v,offsets=base){
 const {race,w}=g,r=w.r
 const elapsed=s/31.75+3.56
 race.turn=Math.round(elapsed/STEP);race.time=race.turn*STEP
 g.time=31.435+s/51
 for(let i=0;i<6;i++){
   const c=race.cars[i],[ds,l]=offsets[i]
   const fresh=spawn(w,s+ds,l,i,c.type),p=r.pose(s+ds)
   Object.assign(c,fresh,{v,spin:s/.35,odo:s+ds,steer:Math.atan(2.65*p.k),axis:Math.sign(p.k)*.38,yaw:v*p.k,
     next:Math.max(0,1+Math.floor((s+ds-r.cfg.finish)/r.length*w.gates.length)),gear:v>37?5:v>30?4:v>22?3:2,rpm:v>35?6942:5893,
     tank:.673,throttle:.69,roll:clamp(.00289*v*v*p.k,-.047,.047),contacts:0,control:null})
   c.previous=snapshot(c);c.brain.lane=l;c.brain.grid=l
 }
 race.updateOrder();g.camState={}
}
function frame(g,at,look,fov,overlay=true,cam=g.cam){
 if(cam===g.cam){
   cam.position.set(at.x,at.y,at.z);cam.lookAt(look.x,look.y,look.z);cam.fov=fov
   cam.updateProjectionMatrix()
 }
 g.pipe.nightRig.update(g.shown)
 g.pipe.render(g.time,0,false,cam)
 if(overlay)g.hud.draw(g)
 else g.hud.ctx.clearRect(0,0,g.hud.w,g.hud.h)
}
export function shot(g,n){
 const {w,pipe}=g,r=w.r
 const night=n===13||n===14
 begin(g,night,n===10)
 const coords={1:[98,37.7],2:[3.62,0],3:[264,34.7],4:[1072,31.34],5:[1693,28.3],6:[3311,34.4],7:[r.bridge-61,35.4],8:[135,38],9:[614,32],10:[1693,28.3],11:[1777,0],12:[0,0],13:[114,36],14:[1684,28],15:[785,22.3]}
 let [s,v]=coords[n]
 let pack=n===8?[[0,-.585],[5.49,1.964],[9.782,-2.461],[16.8,.85],[-.45,-3.594],[3.12,4.01]]:n===2?[[0,0],[-8.8,2.32],[-10.34,-2.27],[-17,2.6],[-19,-2.31],[-26,2.41]]:
  n===4?[[0,0],[8.491,2.23],[-12.71,-2.139],[44.15,2],[-39.1,1],[-54.27,-2.4]]:n===15?[[0,-.376],[10.819,1.62],[15.47,-1.79],[28,1.44],[-10,2],[-26,-2.1]]:base
 let door
 if(n===11){
    let candidates=w.buildings.filter(p=>p.tier===0&&p.door&&p.front>9.1&&Math.abs(p.door.y-w.ray(p.door.x,p.door.z))<.41)
    door=candidates.sort((a,b)=>Math.abs(a.s-1953)-Math.abs(b.s-1953))[0]
    let nearest=r.near(door.door.x,door.door.z)
    s=nearest.s+2.22;pack=[[0,door.side*5.708],...base.slice(1)]
 }
 setField(g,s,v,pack)
 const race=g.race,c=race.me
 if(n===15){
    g.cockpit=true
    c.steer=-.115;c.previous=snapshot(c)
 }
 if(n===8){
   c.boost=.9;c.tank=.734
   g.fx.clear()
 }
 g.render(.016)
 if(n===2){
   g.pose(g.shown[0],2.85,.966,-4.88,31,.636,-.371)
   pipe.render(g.time);g.hud.ctx.clearRect(0,0,g.hud.w,g.hud.h)
 }
 if(n===3){
   const p=w.ground(261,-29.8),q=w.ground(292,-42)
   frame(g,{...p,y:1.64},{...q,y:-4.5},58)
 }
 if(n===4){
   const p=w.ground(s+4,6.76),q=w.ground(s-5,-12)
   frame(g,{...p,y:p.y+6.3},{...q,y:p.y-4.553},68)
 }
 if(n===9){
   const p=w.ground(s-6.23,-4.976),q=w.ground(s+3.741,-4.26)
   frame(g,{...p,y:p.y+.556},{...q,y:q.y-.629},56)
 }
 if(n===11){
   const p=w.ground(s-3.15,-door.side*2.18),q=w.ground(s-1,door.side*7.86)
   frame(g,{...p,y:p.y+1.837},{...q,y:c.y+1.92},41,false)
 }
 if(n===12){
   let fog=pipe.scene.fog
   pipe.scene.fog=null;pipe.sky.visible=false
   frame(g,null,null,0,false,g.mapCam())
   pipe.scene.fog=fog;pipe.sky.visible=true
 }
 return {pose:g.cam.position.toArray(),direction:g.cam.quaternion.toArray(),fov:g.cam.fov,lighting:night?'night':'golden hour',
     preset:g.config.low?'low':'high',stats:pipe.gpu.info.render,car:{s:c.s,v:c.v,steer:c.steer},door:door?.id}
}
export function sweep(g,s,low){
 if(!s)begin(g,false,low)
 setField(g,s,31,[[0,0],...base.slice(1)])
 const race=g.race
 for(let [i,actor] of g.shown.entries()){
   actor.root.visible=actor.patch.visible=i===0
   if(!i)actor.sync(race.me,g.w,false,false)
 }
 g.trackCamera(race.me,.016,true)
 g.pipe.nightRig.update(g.shown)
 g.pipe.render(g.time,.63)
 if(!window.sweepCanvas){
   let c=window.sweepCanvas=document.createElement('canvas');c.width=512;c.height=288
 }
 let d=window.sweepCanvas.getContext('2d')
 d.drawImage(g.gpu.domElement,0,0,512,288)
 return {zone:g.w.r.zone(s),height:race.me.y,image:window.sweepCanvas.toDataURL('image/jpeg',.91).split(',')[1]}
}
export async function fps(g,night,low,seconds=6){
 begin(g,night,low)
 const frame=()=>new Promise(done=>requestAnimationFrame(()=>done(performance.now())))
 let sample=[],start=0,prev=0
 setField(g,1571,27.41)
 for(let i=0;i<70;i++){
   g.advance(1/60,()=>robot(g.race,false));g.render(1/60)
   await frame()
 }
 const from=g.race.me.s
 start=prev=performance.now()
 while(prev-start<seconds*1000){
    const dt=clamp((sample.at(-1)||16.67)/1000,1/240,.1)
    g.advance(dt,()=>robot(g.race,false))
    g.render(dt)
    let time=await frame()
    sample.push(time-prev);prev=time
 }
 const sorted=sample.slice().sort((a,b)=>b-a),slow=sorted.slice(0,Math.ceil(.01*sample.length))
 return {night,low,average:1000*sample.length/(prev-start),low1:1000*slow.length/slow.reduce((a,b)=>a+b),frames:sample.length,duration:(prev-start)/1000,
      width:g.gpu.domElement.width,height:g.gpu.domElement.height,from,to:g.race.me.s,players:g.race.cars.filter(o=>!o.finished).length,draws:g.gpu.info.render.calls,triangles:g.gpu.info.render.triangles,ms:sample}
}
