import {browser,open} from './browser.mjs'
import {serve} from './serve.mjs'
import {preview} from './compare.mjs'
const b=await browser(),server=await serve()
try{
 const p=await open(b,server.url+'/output/stage.html',1200,675)
 await p.waitForFunction(()=>!!window.stage)
 for(let tag of ['depth','foam','offaxis']){
   console.log(await p.evaluate(tag=>{
     let {pipe,w,cars}=stage,{camera,sea}=pipe
     const a=w.ground(253,-35),q=w.ground(273,-58)
     camera.position.set(a.x,a.y+2.2,a.z);camera.lookAt(q.x,-1.02,q.z)
     let mat=sea.water.material
     if(!window.glsl)window.glsl=mat.fragmentShader
     const color=tag==='depth'?'vec4(vec3(depth/6.,max(0.,bottom(p)),step(0.01,depth)),1.)':tag==='foam'?'vec4(vec3(foam,fresnel,pow(glint,180.)),1.)':'vec4(c,clamp(alpha,0.,1.))'
     mat.fragmentShader=window.glsl.replace('vec4(c,clamp(alpha,0.,1.))',color)
     mat.needsUpdate=true
     pipe.render(3)
     return [a.y,q.y,...[-37,-38,-39,-40,-41,-42,-43,-44,-45,-50,-55].map(l=>+w.ground(256,l).y.toFixed(2))]
   },tag))
   await p.screenshot({path:'output/tmp.png'})
   await preview('output/tmp.png','output/'+tag+'.png',640)
 }
}finally{await b.close();server.close()}
