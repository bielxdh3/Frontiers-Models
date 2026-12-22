import {buffer,group,shader,compute,readback} from '../gpu.js'
import {O,Y,sub,mul,mad,cross,add,len,rotate,TAU,random} from '../math.js'
import code from './grain.wgsl?raw'

export const STRIDE=20, BATCH=64, MAX_STEP=32
export const MATERIAL=['rock','iron','ice','lava','gas','dust']
const PARAMETERS=512
const speedFactors=[1.92,2.3,1.78,1.65,1.36,1.55]
function spread(x){
  x=(x|(x<<16))&0x030000ff
  x=(x|(x<<8))&0x0300f00f
  x=(x|(x<<4))&0x030c30c3
  return (x|(x<<2))&0x09249249
}
function key(p){
  return spread(512+Math.floor(p[0]*470)) | (spread(512+Math.floor(p[1]*470))<<1) | (spread(512+Math.floor(p[2]*470))<<2)
}

// Equal-area shells with alternating seed longitudes. The interior is denser
// than the mantle. A damped solve in dimensionless units prepares rest states.
export function seed(n,material=0){
  const data=new Float32Array(n*STRIDE)
  const rng=random(392)
  const spacing=Math.cbrt(4*Math.PI*Math.SQRT2/(3*n))
  const sites=[]
  const rings=Math.round(1/(.825*spacing))
  let mass=0
  for(let k=1;k<=rings;k++){
    const r=(k-.5)/rings
    const count=Math.round(n*(k/rings)**3)-sites.length
    const start=TAU*rng()
    for(let j=0;j<count;j++){
      const y=1-2*(j+.5)/count, d=Math.sqrt(1-y*y)
      const theta=start+j*2.399963229728653
      const p=mul([Math.sin(theta)*d,y,Math.cos(theta)*d],r)
      const m=material===4?.25+1.6*(1-r*r):r<.50?1.93:1
      sites.push({p,m,key:key(p)})
      mass+=m
    }
  }
  sites.sort((a,b)=>a.key-b.key)
  for(let i=0;i<n;i++){
    const {p,m}=sites[i]
    data.set([...p,m/mass,0,0,0,0,...p,spacing*1.034,0,material,speedFactors[material],0],i*STRIDE)
  }
  return data
}

export function solid(template,b,origin=O,velocity=O){
  const data=template.slice(), vscale=Math.sqrt(b.mu/b.r)
  const center=sub(b.p,origin),bulk=sub(b.v,velocity)
  const mat=b.mat??0, speed=speedFactors[mat]*vscale
  const spin=mul(b.axis??Y,b.spin||0)
  for(let i=0;i<data.length;i+=STRIDE){
    const r=mul(data.subarray(i,i+3),b.r)
    const v=add(bulk,cross(spin,r))
    const local=rotate(rotate(mul(r,1/b.r),b.axis??Y,-(b.angle||0)),[0,0,1],-(b.tilt||0))
    data.set([...add(center,r),data[i+3]*b.mu,...v,b.heat??0,...local,data[i+11]*b.r,b.id,mat,speed,0],i)
  }
  return data
}
export async function initSolver(device){
  const mod=await shader(device,code,'Material solver')
  const [moments,step]=await Promise.all(['moments','step'].map(n=>compute(device,mod,n)))
  return {device,moments,step}
}

export class Solver{
  constructor(core,capacity){
    const d=this.device=core.device
    this.core=core
    this.capacity=capacity
    const u=GPUBufferUsage
    const storage=u.STORAGE|u.COPY_DST|u.COPY_SRC
    this.buffers=[0,1].map(i=>buffer(d,capacity*STRIDE*4,storage,'Matter '+i))
    this.summary=buffer(d,Math.ceil(capacity/BATCH)*64,storage,'Local moments')
    this.heads=buffer(d,4*2**Math.ceil(Math.log2(capacity*3)),storage,'Cell heads')
    this.next=buffer(d,capacity*4,storage,'Cell links')
    this.cfg=buffer(d,PARAMETERS*4*(MAX_STEP+1),u.UNIFORM|u.COPY_DST,'Solver parameters')
    this.settings=new Float32Array(PARAMETERS*(MAX_STEP+1))
    this.bindings=[0,1].map(k=>Array.from({length:MAX_STEP+1},(_,s)=>{
      const base=[{buffer:this.cfg,offset:s*PARAMETERS*4,size:PARAMETERS*4},this.buffers[k],null,this.summary,this.heads,this.next]
      const reduce=group(d,core.moments,base)
      base[2]=this.buffers[1-k]
      return [reduce,group(d,core.step,base)]
    }))
    this.side=0
    this.count=0
    this.h=0
    this.dt=Infinity
  }
  get data(){return this.buffers[this.side]}
  get bytes(){return this.count*STRIDE*4}
  get blocks(){return Math.ceil(this.count/BATCH)}
  read(){return readback(this.device,this.data,this.bytes)}
  append(sites){
    const count=sites.length/STRIDE
    if(this.count+count>this.capacity)throw new RangeError('Matter capacity')
    for(let i=0;i<sites.length;i+=STRIDE){
      if(sites[i+3]<=0)continue
      const diam=sites[i+11]
      this.h=Math.max(this.h,diam)
      this.dt=Math.min(this.dt,.165*diam/sites[i+14])
    }
    this.device.queue.writeBuffer(this.data,this.bytes,sites)
    this.count+=count
  }
  evolve(encoder,steps,dt,{gravity=1,damping=1,cooling=1,acceleration=O,sources=[],summary=true}={}){
    if(!this.count || steps>MAX_STEP)throw new RangeError('Invalid solver batch')
    const params=this.settings
    const runs=steps+(summary?1:0)
    const count=Math.min(48,sources.length)
    params.set([this.count,dt,gravity,this.h*1.3601,...acceleration,count,damping,0,cooling,0])
    for(let i=0;i<count;i++){
      const b=sources[i]
      params.set([...b.p,b.mu,...b.v,b.capture||0],12+i*8)
    }
    for(let s=1;s<runs;s++){
      params.copyWithin(s*PARAMETERS,0,12+count*8)
      params[s*PARAMETERS+9]=s*dt
    }
    this.device.queue.writeBuffer(this.cfg,0,params,0,runs*PARAMETERS)
    for(let i=0;i<runs;i++){
      encoder.clearBuffer(this.heads)
      const pass=encoder.beginComputePass()
      const [reduce,update]=this.bindings[this.side][i]
      pass.setPipeline(this.core.moments);pass.setBindGroup(0,reduce)
      pass.dispatchWorkgroups(this.blocks)
      if(i<steps){
        pass.setPipeline(this.core.step);pass.setBindGroup(0,update)
        pass.dispatchWorkgroups(this.blocks)
        this.side=1-this.side
      }
      pass.end()
    }
  }
  destroy(){
    for(const b of [...this.buffers,this.cfg,this.summary,this.next,this.heads])b.destroy()
  }
}

export async function settle(core,n,material=0){
  const d=core.device
  const solver=new Solver(core,n)
  solver.append(seed(n,material))
  for(let i=0;i<15;i++){
    const enc=d.createCommandEncoder()
    solver.evolve(enc,32,solver.dt,{damping:i<12?.983:.94,summary:false})
    d.queue.submit([enc.finish()])
  }
  const data=await solver.read()
  solver.destroy()
  const com=[0,0,0],rad=[]
  for(let i=0;i<data.length;i+=STRIDE){
    for(let k=0;k<3;k++)com[k]+=data[i+k]*data[i+3]
  }
  for(let i=0;i<data.length;i+=STRIDE){
    for(let k=0;k<3;k++)data[i+k]-=com[k]
    rad.push(len(data.subarray(i,i+3)))
  }
  rad.sort((a,b)=>a-b)
  const factor=1/(rad[Math.floor(.975*n)]+.47*data[11])
  for(let i=0;i<data.length;i+=STRIDE){
    for(let k=0;k<3;k++)data[i+k]*=factor
    data[i+11]*=factor
  }
  return data
}