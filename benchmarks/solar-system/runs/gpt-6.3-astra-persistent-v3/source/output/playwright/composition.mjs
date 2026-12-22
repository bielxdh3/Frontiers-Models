import {solarSystem} from '../../src/catalog.js'
import {Camera} from '../../src/camera.js'
const cam=new Camera()
cam.skip()
let best=-1e6, chosen
for(let d=0;d<15500;d+=7){
 const world=solarSystem(d*86400)
 cam.update(0,world,1440,810)
 const major=[...cam.frames.slice(0,10),cam.frames.at(-1)]
 let score=0
 for(let j=0;j<major.length;j++){
  const b=major[j]
  const h=b.body.key==='saturn'?55:28
  const boundary=Math.min(b.y-68,729-b.y,b.x-80,1360-b.x)
  score+=Math.min(0,boundary-h)*3
  for(const a of major.slice(0,j)){
    const sep=Math.hypot(b.x-a.x,(b.y-a.y)*1.24)-b.rad-a.rad-h
    score+=Math.min(0,sep)*4+Math.min(80,sep)*.1
  }
 }
 const sat=major[6],jup=major[5]
 if(sat.x>720&&jup.x>720||sat.x<720&&jup.x<720)score-=170
 score+=Math.min(300,Math.abs(major[8].x-major[7].x))*.12
 if(Math.abs(world.bodies[3].p[0])<5e7)score+=10
 if(score>best){best=score;chosen=[d,major.map(b=>[b.body.key,Math.round(b.x),Math.round(b.y)])]}
}
console.log(best,chosen)