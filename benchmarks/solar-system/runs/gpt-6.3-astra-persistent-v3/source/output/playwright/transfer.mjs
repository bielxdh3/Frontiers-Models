import {solarSystem} from '../../src/catalog.js'
import {Camera} from '../../src/camera.js'
import {solveTransfer} from '../../src/transfer.js'
import {approach,rigid} from '../../src/dynamics.js'
const c=new Camera();c.skip()
for(const [first,last,speed] of [['mars','earth',41],['venus','earth',35],['earth','jupiter',51],['earth','mars',55],['mercury','venus',49]]){
 const w=solarSystem();c.update(0,w,1920,1080)
 const a=c.frames.find(f=>f.body.key===first),b=c.frames.find(f=>f.body.key===last)
 const now=performance.now()
 const t=solveTransfer(w,a.body,b.body,speed,0,c.forward,true)
 const ms=performance.now()-now
 a.body.v=t.velocity;let d=1e16,l=0
 for(let i=0;i<1400;i++){
  l=rigid(w,28800,{15:new Float32Array(),8:new Float32Array(),6:new Float32Array(),11:new Float32Array()})
  const r=approach(a.body,b.body);d=Math.min(d,r.r)
  if(!l||w.bodies.some(b=>b.matter))break
 }
 const r=approach(a.body,b.body)
 console.log(first,last,'km/s',speed,t.speed.toFixed(1),'res',Math.round(t.residual),'ms',Math.round(ms),'min',Math.round(d),'peri',Math.round(r.peri),'rad',Math.round(r.touch),'secs',Math.round(w.time),'expected',Math.round(t.time),'active',w.bodies.filter(b=>b.matter).map(b=>b.key))
}