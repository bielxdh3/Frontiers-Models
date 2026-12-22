import {STRIDE,Solver,solid,initSolver,settle} from '../src/physics/solver'
import {sub,mad,add,len,mul,dot,DEG,approachState,escapeSpeed} from '../src/math'
import {gpuDevice,shader,group} from '../src/gpu'

const device=await gpuDevice()
const core=await initSolver(device)
const canvas=document.querySelector('canvas'), context=canvas.getContext('webgpu')
const format=navigator.gpu.getPreferredCanvasFormat()
context.configure({device,format})
const module=await shader(device,`
struct Vertex { @builtin(position) p:vec4f, @location(0) c:vec3f }
@group(0) @binding(0) var<storage,read> sites:array<vec4f>;
@vertex fn vs(@builtin(vertex_index) i:u32)->Vertex{
 let p=sites[i*5u];
 let c=select(vec3f(0.21,0.51,0.81),vec3f(0.88,0.42,0.16), sites[i*5u+3u].x>1.5);
 let hot=sites[i*5u+1u].w;
 return Vertex(vec4f((p.x-3000)/39000,p.y/21937.5,0.5,1),c+vec3f(hot,hot*0.3,hot*0.07));
}
@fragment fn fs(a:Vertex)->@location(0) vec4f {return vec4f(a.c,1);}
`,'Physics diagnostic')
const pipeline=device.createRenderPipeline({layout:'auto',vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:'fs',targets:[{format}]},primitive:{topology:'point-list'}})
const start=performance.now()
const earth=await settle(core,20480)
const mars=await settle(core,4352)
console.log('Settled ms',performance.now()-start)
function stats(data,body,time){
  let com=[0,0,0],v=[0,0,0],mass=0,heat=0,hot=0,coord=0,speeds=0,escaped=0
  const radii=[]
  for(let i=0;i<data.length;i+=STRIDE){
    if(data[i+12]!==body)continue
    const m=data[i+3]
    com=mad(com,data.subarray(i,i+3),m)
    v=mad(v,data.subarray(i+4,i+7),m)
    mass+=m;heat+=m*data[i+7];coord+=m*data[i+19]
    hot+=data[i+7]>.8?m:0
  }
  com=mul(com,1/mass);v=mul(v,1/mass)
  for(let i=0;i<data.length;i+=STRIDE){
    if(data[i+12]!==body)continue
    const p=sub(data.subarray(i,i+3),com),u=sub(data.subarray(i+4,i+7),v)
    if(dot(u,u)>2*mass/len(p))escaped+=data[i+3]
    radii.push(len(p));speeds+=data[i+3]*dot(u,u)
  }
  radii.sort((a,b)=>a-b)
  return {body,t:time.toFixed(0),center:com.map(Math.round),speed:v.map(x=>+x.toFixed(2)),r:[.5,.975,.999].map(f=>Math.round(radii[Math.floor(f*radii.length)])),rms:+Math.sqrt(speeds/mass).toFixed(2),hot:+(hot/mass*100).toFixed(1),e:+(heat/mass).toFixed(3),esc:+(escaped/mass*100).toFixed(1),coord:+(coord/mass).toFixed(2)}
}
const result={}
for(const [name,f,angle,stop] of [['rest',0,0,4800],['slow',1,0,6600],['grazing',2,55,3100],['fast',5,0,2600],['birth',1,45,10000]]){
 const a={id:1,r:6371,mu:398600,p:[0,0,0],v:[0,0,0]}
 const b={id:2,r:3389.5,mu:42828}
 const v=f*escapeSpeed(a,b)
 if(f)Object.assign(b,approachState(a.mu+b.mu,a.r+b.r,28800,v,angle*DEG))
 const sim=new Solver(core,26000)
 sim.append(solid(earth,a))
 if(f)sim.append(solid(mars,b))
 let time=0, index=0, t=performance.now(),n=0
 const dt=Math.min(sim.dt,.35*sim.h/Math.max(v,1))
 const records=result[name]=[]
 while(time<stop){
   const enc=device.createCommandEncoder()
   const steps=Math.min(32,Math.ceil((stop-time)/dt))
   sim.evolve(enc,steps,dt,{summary:false})
   const pass=enc.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:[.01,.015,.025,1]}]})
   pass.setPipeline(pipeline);pass.setBindGroup(0,group(device,pipeline,[sim.data]));pass.draw(sim.count);pass.end()
   device.queue.submit([enc.finish()])
   time+=dt*steps;n+=steps
   if(time>=index*stop/5 || time>=stop){
     const data=await sim.read()
     const first=stats(data,1,time),second=f?stats(data,2,time):null
     console.log(name,JSON.stringify([first,second]))
     records.push([first,second])
     document.querySelector('pre').textContent=name+' at '+Math.round(time)+' s'
     await new Promise(requestAnimationFrame)
     if(window.frameReady)await window.frameReady(name,index)
     index++
   }
 }
 console.log(name,'ms/step with diagnostic',((performance.now()-t)/n).toFixed(2),'dt',dt)
 sim.destroy()
}
document.body.dataset.ready='true'
document.querySelector('pre').textContent=JSON.stringify(result)
