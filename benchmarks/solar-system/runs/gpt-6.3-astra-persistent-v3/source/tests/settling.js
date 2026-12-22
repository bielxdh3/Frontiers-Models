import {gpuDevice} from '../src/gpu'
import {initSolver,settle,STRIDE} from '../src/physics/solver'
import {Universe} from '../src/physics/universe'
import {createEditor} from '../src/physics/edit'
import {body} from '../src/catalog'
import {len,sub,dot,cross,approachState,escapeSpeed,DEG,rotate,X,Y} from '../src/math'
const device=await gpuDevice()
const solver=await initSolver(device),edit=await createEditor(device)
const templates=new Map([['large',await settle(solver,20480)],['medium',await settle(solver,4352)]])
const results={}
for(const [name,factor,degrees,azimuth] of [['slow',1,0,.51],['grazing',2,55,-.69],['fast',5,0,.51],['birth',1,45,0]]){
 const a=body('earth',1),b=body('mars',2)
 const r=a.r+b.r
 a.angle=.32;b.angle=-.24
 const axis=rotate(X,Y,azimuth)
 const initialMu=a.mu+b.mu
 Object.assign(b,approachState(initialMu,r,2.95*r,factor*escapeSpeed(a,b),degrees*DEG,axis,rotate(axis,Y,Math.PI/2)))
 const app={bodies:[a,b],device,edit,solver,templates,fields:[],gravity:1,camera:{}}
 const world=app.world=new Universe(app)
 const f=world.join(a,b)
 let t=0
 const points=results[name]=[]
 const times={fast:[1800,3800,8800,17500],grazing:[1600,3100,6100],slow:[6800,13000,20000],birth:[6800,13000,20000,32000,48000]}
 for(const goal of times[name]){
   while(t<goal&&!f.sleep){
     const enc=device.createCommandEncoder()
     const dt=world.step(Math.min(goal-t,f.limit*20),.1,enc)
     device.queue.submit([enc.finish()]);await f.after()
     t+=dt
     if(!dt)throw Error('clock stall')
   }
   const data=await f.solver.read()
   const mu=initialMu
   const anchor=f.sleep?.center||f.members[0].center
   const bulk=f.members[0].velocity||[0,0,0]
   let distant=0,bound=0,unbound=0,total=0,max=0,near=0
   for(let i=0;i<data.length;i+=STRIDE){
     const p=sub(data.subarray(i,i+3),anchor)
     const v=sub(data.subarray(i+4,i+7),bulk),d=len(p)
     const mass=data[i+3]/mu
     if(d>1.36*a.r){
       distant+=mass
       if(dot(v,v)<2*mu/d){
         const h=cross(p,v)
         if(dot(h,h)/mu>a.r)bound+=mass
       }
     }else near+=mass
     if(dot(v,v)>=2*mu/Math.max(a.r,d))unbound+=mass
     total+=mass;max=Math.max(d,max)
   }
   if(!Number.isFinite(total)||Math.abs(total-1)>.0001||!Number.isFinite(bound+unbound)||f.alive!==24832)throw Error('Unexpected particle count or GM')
   const sample={t:Math.round(t),asleep:!!f.sleep,count:f.alive,total,near,distant,bound,unbound,max,
     separation:f.members.length===2?len(sub(a.p,b.p)):0}
   points.push(sample)
   console.log(name,JSON.stringify(sample,(k,v)=>typeof v==='number'?Number(v.toFixed(5)):v))
   if(f.sleep){
     world.wake(f)
     const enc=device.createCommandEncoder()
     world.step(28,.05,enc);device.queue.submit([enc.finish()]);await f.after()
     if(f.sleep||f.alive!==24832)throw Error('rewake failure')
     sample.reawakened=true
     break
   }
 }
 f.destroy()
}
document.body.textContent=JSON.stringify(results)
document.body.dataset.done='true'