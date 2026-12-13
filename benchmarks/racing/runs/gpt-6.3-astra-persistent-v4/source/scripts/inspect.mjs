import {browser,open} from './browser.mjs'
import {serve} from './serve.mjs'
const b=await browser(),server=await serve()
try{
 const p=await open(b,server.url+'/output/stage.html',1280,720)
 await p.waitForFunction(()=>!!window.stage)
 console.log(await p.evaluate(()=>{
   let {pipe,w}=stage,{scene,screen,camera,sky,gpu}=pipe
   const road=scene.getObjectByName('Tarmac'),land=scene.getObjectByName('Land')
   const details=o=>({v:o.visible,pos:o.position.toArray(),s:o.scale.toArray(),tris:o.geometry.index.count/3,n:o.geometry.attributes.normal.array.slice(0,12).join(' '),bounds:JSON.stringify(o.geometry.boundingSphere),m:o.material.name})
   return {road:details(road),land:details(land),cam:camera.position.toArray(),xy:w.ground(8),cascades:pipe.csm.lights.map(l=>l.shadow.map?.width),sky:sky.renderOrder}
 }))
 for(let tag of ['nosky','basic','direct']){
   console.log(await p.evaluate(tag=>{
     let {pipe,w,cars}=stage,{scene,screen,camera,sky,gpu}=pipe
     let road=scene.getObjectByName('Tarmac'),land=scene.getObjectByName('Land')
     sky.visible=false
     if(tag==='basic'){road.material=cars[0].k.day;land.material=cars[0].k.stop}
     if(tag==='direct')gpu.render(scene,camera)
     else pipe.render(1)
     return gpu.info.render
   },tag))
   await p.screenshot({path:'output/'+tag+'.png'})
 }
}finally{await b.close();server.close()}
