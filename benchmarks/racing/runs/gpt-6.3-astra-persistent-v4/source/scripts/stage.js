import * as T from 'three'
import {createWorld,validateWorld} from '../src/ground.js'
import {chase,spawn,keyAxes,drive,contact} from '../src/drive.js'
import {geometry as mesh} from '../src/kit.js'
import {geometry,positionCam,overview} from '../src/views.js'
import {makeCar,carAudit,driverCam} from '../src/car.js'
import {Pipeline} from '../src/render.js'
import {library} from '../src/library.js'
const w=createWorld(await (await fetch('/track.json')).json())
const gpu=new T.WebGLRenderer({powerPreference:'high-performance',preserveDrawingBuffer:true})
document.body.append(gpu.domElement)
const lib=await library(gpu,()=>{})
const pipe=new Pipeline(gpu,lib,w),{scene,camera}=pipe
import {makePavement} from '../src/pavement.js'
makePavement(pipe)
import {ocean} from '../src/sea.js'
ocean(pipe)
import {Grove,createCoastalSpecies,beachGarden} from '../src/green.js'
import {coastProps} from '../src/props.js'
coastProps(pipe)
const grove=new Grove(pipe);createCoastalSpecies(grove);beachGarden(grove)
import {trees,descent} from '../src/woods.js'
import {rockyCoast,bridgeAndFences} from '../src/viaduct.js'
import {village} from '../src/village.js'
trees(grove)
rockyCoast(pipe,grove)
bridgeAndFences(pipe)
village(pipe,grove)
import {furniture} from '../src/street.js'
furniture(pipe,grove)
descent(grove)
grove.finish()
const cars=[makeCar(scene,lib,0,0),makeCar(scene,lib,1,2)]
import {installNight} from '../src/light.js'
installNight(pipe);pipe.install()
window.frame=(tag,params={})=>{
 const {type=0,night=false,s=({cockpit:792,chase:102,start:-21,cliff:1072,turn:812,town:1693,church:1735,shops:1902,woods:3276,bridge:w.r.bridge-68,forest:2313,aus:1645})[tag]??8,at=1.4,l=0,steer=tag==='cockpit'?-.104:0}=params
 if(night!==pipe.night)pipe.timeOfDay(night)
 const car=cars[type],c=spawn(w,s,l,0,type)
 c.steer=steer;c.rpm=5920;c.v=23.5;c.gear=3;c.tank=.67
 for(let i=0;i<cars.length;i++)cars[i].root.visible=cars[i].patch.visible=i===type
 const cockpit=tag==='cockpit'
 car.sync(c,w,cockpit,night)
 if(tag==='cliff'){
   const p=w.ground(s+4,6.76),q=w.ground(s-5,-12)
   positionCam(camera,{x:p.x,y:p.y+6.3,z:p.z,tx:q.x,ty:p.y-4.553,tz:q.z,fov:68})
 }else if(tag==='shore'){const p=w.ground(261,-29.8),t=w.ground(292,-42);positionCam(camera,{x:p.x,y:1.64,z:p.z,tx:t.x,ty:-4.5,tz:t.z,fov:58})}else if(cockpit)driverCam(camera,car,c,at)
 else if(['chase','start','turn','town','woods','bridge','shops','church','forest','aus'].includes(tag))positionCam(camera,chase(w,c,{},.016,true))
 else {
   let [x,y,z,fov,y0,z0]=params.view??({
     hero:[2.85,.966,-4.88,31,.636,-.371],
     rear:[-3.77,.826,4.86,29,.65,.2],
     side:[7,.72,.0,24,.67,0],
     top:[0,5.8,-1.25,51,.72,0]
   })[tag]
   let t=car.root.localToWorld(new T.Vector3(0,y0,z0)),p=car.root.localToWorld(new T.Vector3(x,y,z))
   positionCam(camera,{...p,fov,tx:t.x,ty:t.y,tz:t.z})
 }
 pipe.nightRig.update([car]);pipe.render(at,0,cockpit)
 return {stats:gpu.info.render,car:carAudit(car)}
}
window.stage={w,pipe,cars,lib,validation:validateWorld(w)}
window.clearanceTest=()=>{
 const rows=[]
 for(const car of cars){
   let worst=Infinity,tests=0,c=spawn(w,20,0,0,car.type)
   for(let steer of [-.529,0,.529])for(let pitch of [-.041,.028])for(let roll of [-.05,.05])for(let compression of [0,.078]){
      Object.assign(c,{steer,pitch,roll,travel:[compression,compression,compression,compression]})
      car.sync(c,w,true)
      const inv=car.body.matrixWorld.clone().invert()
      for(let {hub} of car.hubs)hub.traverse(o=>{
        if(o.material!==car.k.rubber)return
        let pos=o.geometry.attributes.position,v=new T.Vector3(),mx=inv.clone().multiply(o.matrixWorld)
        for(let j=0;j<pos.count;j++){
          v.fromBufferAttribute(pos,j).applyMatrix4(mx)
          const gap=.424-Math.hypot(Math.max(0,v.y-.348),v.z-hub.position.z)
          tests++;worst=Math.min(worst,gap)
        }
      })
      if(car.cab.steering.rotation.z*steer>0)throw Error('inverted wheel')
   }
   rows.push({...carAudit(car),wheelVerticesTested:tests,minGap:worst})
 }
 return rows
}
window.frame('hero')
