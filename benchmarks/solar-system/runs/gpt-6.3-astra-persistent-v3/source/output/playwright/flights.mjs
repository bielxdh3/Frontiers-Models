import {Camera} from '../../src/camera.js'
import {solarSystem,observe} from '../../src/catalog.js'
import {dist} from '../../src/math.js'
const w=solarSystem()
for(const key of ['earth','moon','jupiter','saturn','pluto','uranus','io','halley','enceladus']){
 const cam=new Camera()
 cam.skip();cam.update(0,w,1920,1080)
 const b=w.bodies.find(t=>t.key===key)
 cam.fly(b,w)
 const log=[]
 let prev=[0,0,0],bad=0,cross=0,min=Infinity,big=0
 for(let j=0;j<=165;j++){
   cam.update(1/60,w,1920,1080)
   const f=cam.byId.get(b.id)
   if(f.z<0||!f.visible||f.rad<prev[2]*.98)bad++
   for(const a of cam.frames){
      const d=dist(a.p,cam.eye)
      if(d/a.r<1.046)cross++
      min=Math.min(min,d/a.r)
   }
   if(j%12===0)log.push([Math.round(f.x),Math.round(f.y),+f.rad.toFixed(1)])
   big=Math.max(big,j?Math.hypot(f.x-prev[0],f.y-prev[1]):0)
   prev=[f.x,f.y,f.rad]
 }
 console.log(key,'shrink/off',bad,'close',cross,'max-step',Math.round(big),JSON.stringify(log))
}