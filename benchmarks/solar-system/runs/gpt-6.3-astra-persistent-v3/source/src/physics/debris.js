import {buffer,shader,compute,group} from '../gpu.js'
import {O,X,Y,Z,AU,PI,TAU,cross,mul,add,mad,sub,dot,dist,len,unit,clamp,ball,random} from '../math.js'
import {attract,strongest} from './orbits.js'
import {beamDust} from '../render/paths.js'
import shared from '../render/scene.wgsl?raw'
import solver from './debris.wgsl?raw'
import render from '../render/debris.wgsl?raw'

const rnd=random(7646)
const BYTES=1552
export async function dustPipelines(r){
  const d=r.d
  const dust=await compute(d,await shader(d,solver,'Ring dynamics'),'coast')
  const bindings=d.createBindGroupLayout({entries:[
    {binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:'read-only-storage'}},
    {binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:'uniform'}}
  ]})
  const layout=d.createPipelineLayout({bindGroupLayouts:[r.layout,bindings]})
  const grain=await r.pipeline(await shader(d,shared+'\n'+render,'Ice and asteroids'),'pebble','shard',undefined,true,layout)
  return {dust,grain}
}

class Population{
  constructor(app,b,kind,cap,material=0){
    this.app=app;this.b=b;this.kind=kind;this.count=0;this.cap=cap
    this.shift=b?[...b.p]:[...app.camera.pivot]
    this.velocity=b?[...b.v]:[...O]
    this.time=0;this.mat=material;this.live=0
    this.startMu=b?.mu
    this.startR=b?.r
    this.dynamic=kind==='swarm'
    const u=GPUBufferUsage,d=app.device
    this.buf=buffer(d,cap*48,u.STORAGE|u.COPY_DST|u.COPY_SRC,'Orbiting grains')
    this.cfg=buffer(d,2048,u.UNIFORM|u.COPY_DST,'Orbit update')
    this.model=buffer(d,64,u.UNIFORM|u.COPY_DST,'Grain projection')
    this.output=buffer(d,BYTES,u.STORAGE|u.COPY_SRC|u.COPY_DST,'Small impacts')
    this.read=buffer(d,BYTES,u.MAP_READ|u.COPY_DST,'Grain telemetry')
    const {grain,dust}=app.renderer.dust
    this.sim=group(d,dust,[this.buf,this.cfg,this.output])
    this.draw=group(d,grain,[this.buf,this.model],1)
    this.par=new Float32Array(512)
  }
  append(arr){
    if(arr.length>12*(this.cap-this.count))return
    this.app.device.queue.writeBuffer(this.buf,48*this.count,arr)
    this.count+=arr.length/12
    this.live+=arr.length/12
  }
  before(){
    const a=this.app,b=this.b
    if(b&&a.bodies.includes(b)){
      this.shift=[...b.p];this.velocity=[...b.v]
      if(a.gravity!==1||this.startMu!==b.mu||this.startR!==b.r||b.field)this.dynamic=true
      if(this.kind==='ring'){
        if(a.bodies.some(v=>v!==b&&dist(b.p,v.p)<b.r*b.ring[1]*1.12+v.r))this.dynamic=true
        b.ringField=this.dynamic
      }
      if(this.kind==='belt'&&a.bodies.some(v=>v!==b&&v.mu>38000&&dist(v.p,b.p)>2*AU&&dist(v.p,b.p)<3.42*AU))this.dynamic=true
    }else if(b){this.b=null;this.dynamic=true}
    if(this.kind==='belt'&&!b)this.b=null
    if(!this.dynamic)return Infinity
    return this.kind==='belt'?4000:this.kind==='swarm'?104:310
  }
  encode(encoder,seconds){
    const a=this.app
    if(!this.count||seconds<=0)return
    this.time+=seconds
    const bodies=a.bodies.slice(0,48)
    const acc=this.b?attract(this.shift,bodies,a.gravity,this.b):O
    const steps=this.dynamic?Math.max(1,Math.min(64,Math.ceil(seconds/(this.kind==='belt'?120:6)))):0
    this.par.fill(0)
    this.par.set([this.count,this.dynamic?seconds:this.time,a.gravity,bodies.length,...(this.kind==='belt'?Y:this.b?.axis||Y),this.b?.mu||0,...acc,steps])
    if(this.brush){
      this.par.set(this.brush,12);this.brush=null
    }
    bodies.forEach((body,i)=>this.par.set([...sub(body.p,this.shift),body.mu,...sub(body.v,this.velocity),body.r],20+i*8))
    a.device.queue.writeBuffer(this.cfg,0,this.par)
    encoder.clearBuffer(this.output)
    const pass=encoder.beginComputePass()
    pass.setPipeline(a.renderer.dust.dust);pass.setBindGroup(0,this.sim)
    pass.dispatchWorkgroups(Math.ceil(this.count/128));pass.end()
    if(!this.pending&&this.dynamic){
      encoder.copyBufferToBuffer(this.output,0,this.read,0,BYTES)
      this.toRead=bodies
    }
    if(!this.b)this.shift=mad(this.shift,this.velocity,seconds)
  }
  after(){
    if(!this.toRead||this.pending)return
    const targets=this.toRead
    this.toRead=null;this.pending=true
    this.read.mapAsync(GPUMapMode.READ).then(()=>{
      if(this.dead)return
      const data=this.read.getMappedRange()
      const counts=new Uint32Array(data),hits=new Float32Array(data)
      this.live=counts[0]
      for(let i=0;i<Math.min(96,counts[1]);i++){
        const k=4+i*4
        const b=targets[hits[k+3]]
        if(!b)continue
        b.event={dir:Array.from(hits.subarray(k,k+3)),age:0,power:Math.min(6,.48+(b.event?.power||0))}
        if(this.kind==='swarm'&&b.map!==0)b.heat=Math.min(2.8,b.heat+.00059)
      }
      this.read.unmap()
    }).catch(e=>{if(!this.dead)console.error(e)}).finally(()=>this.pending=false)
  }
  render(pass){
    const a=this.app,c=a.camera,draw=c.chart.get(this.b)
    if(this.kind!=='swarm'&&!a.debug&&!this.dynamic)return
    const p=draw?.p??c.chart.at(this.shift)
    const size=draw?.scale||1
    const data=new Float32Array([...sub(p,c.eye),size,this.mat===2?1:0,draw?.slot??0,this.kind==='belt'?-1:this.kind==='ring'&&draw?1:0,this.b?.id??9,
      ...this.shift,this.kind==='belt'?c.chart.wide:0,...c.eye,0])
    a.device.queue.writeBuffer(this.model,0,data)
    pass.setBindGroup(1,this.draw)
    pass.draw(6,this.count)
  }
  destroy(){
    this.dead=true
    for(const buf of [this.buf,this.output,this.read,this.cfg,this.model])buf.destroy()
  }
}

export class Debris{
  constructor(app){
    this.app=app;this.pools=[]
  }
  init(){
    const a=this.app
    for(const b of a.bodies)if(b.ring)this.ring(b,...b.ring)
    const sun=a.bodies.find(b=>b.key==='sun')
    if(sun&&a.bodies.find(b=>b.key==='vesta')){
      const belt=beamDust()
      const pool=new Population(a,sun,'belt',belt.length)
      const data=new Float32Array(belt.length*12)
      belt.forEach(([r,start,el,size,incl],i)=>{
        const omega=Math.sqrt(sun.mu/(r*AU)**3)
        const theta=start+omega*a.time
        const p=mul([Math.cos(theta),el*Math.sin(theta+incl),-Math.sin(theta)],r*AU)
        const v=mul(cross(Y,p),omega)
        data.set([...p,7+size*110,...v,0,omega,...p],i*12)
      })
      pool.append(data)
      this.pools.push(pool)
    }
  }
  ring(b,inner,outer,mat){
    const prev=this.pools.find(p=>p.b===b&&p.kind==='ring')
    if(prev){prev.destroy();this.pools=this.pools.filter(p=>p!==prev)}
    b.ring=[inner,outer,mat];b.ringField=false
    const count=45056
    const pool=new Population(this.app,b,'ring',count,mat)
    const data=new Float32Array(12*count)
    const axis=b.axis,base=unit(cross(axis,Z)),side=cross(axis,base)
    for(let i=0;i<count;i++){
      const f=rnd(),angle=rnd()*TAU
      const r=(inner+(outer-inner)*f)*b.r
      const p=add(mul(base,r*Math.cos(angle)),mul(side,r*Math.sin(angle)))
      const omega=Math.sqrt(b.mu/(r*r*r))
      const v=mul(cross(axis,p),omega)
      const rad=b.r*(.0011+.0062*rnd()**2)
      data.set([...p,rad,...v,0,omega,...p],i*12)
    }
    pool.append(data)
    this.pools.push(pool)
  }
  swarm(x,y,d){
    const a=this.app,c=a.camera,v=a.tools.values
    if(d&&d.sampleTime&&performance.now()-d.sampleTime<42)return
    if(d)d.sampleTime=performance.now()
    const point=c.onPlane(x,y)
    const host=strongest(point,a.bodies)
    const direct=c.pick(x,y,0)
    let aim=direct?c.ray(x,y):unit(mul(sub(host?.p||c.pivot,point),1),c.right)
    if(d)aim=unit(add(mul(c.right,x-d.x),mul(c.up,d.y-y)),aim)
    const origin=direct&&!d?mad(point,c.dir,direct.body.r*2.1):point
    this.scatter(host,origin,aim,c.range*.684*v.cloud*.01,v.swarm,d?96:416)
    a.world.action(host,352)
  }
  scatter(host,point,dir,width,speed,n){
    const a=this.app
    let pool=this.pools.find(p=>p.kind==='swarm'&&p.b===host&&p.count+n<=p.cap)
    if(!pool){
      pool=new Population(a,host,'swarm',16384)
      this.pools.push(pool)
    }
    const data=new Float32Array(12*n)
    for(let i=0;i<n;i++){
      const offset=mul(ball(rnd),width*Math.cbrt(rnd()))
      const p=add(sub(point,pool.shift),offset)
      const v=mad(mul(dir,speed*(.86+.28*rnd())),ball(rnd),speed*.058)
      data.set([...p,width*(.003+.021*rnd()**4),...v,0,0,0,0,0],i*12)
    }
    pool.append(data)
  }
  before(){
    let limit=Infinity,count=0
    for(const pool of this.pools){limit=Math.min(limit,pool.before());count+=pool.live}
    this.app.ringCount=count
    return limit
  }
  encode(encoder,dt){for(const pool of this.pools)pool.encode(encoder,dt)}
  after(){
    for(const p of this.pools)p.after()
    this.pools=this.pools.filter(p=>{if(!p.live){p.destroy();return false}return true})
  }
  historic(samples,find){
    this.ghosts??=[]
    const pools=samples.map((s,i)=>{
      const a=this.app
      const p=this.ghosts[i]??={app:a,model:buffer(a.device,64,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,'Recorded grains')}
      Object.assign(p,{...s,b:find(s.id)})
      p.draw=group(a.device,a.renderer.dust.grain,[s.buf,p.model],1)
      return p
    })
    return {pools,render:pass=>{
      pass.setPipeline(this.app.renderer.dust.grain)
      pass.setBindGroup(0,this.app.renderer.scene)
      for(const p of pools)Population.prototype.render.call(p,pass)
    }}
  }
  render(pass){
    pass.setPipeline(this.app.renderer.dust.grain)
    pass.setBindGroup(0,this.app.renderer.scene)
    for(const pool of this.pools)pool.render(pass)
  }
  clear(){
    for(const p of this.pools)p.destroy()
    for(const p of this.ghosts||[])p.model.destroy()
    this.ghosts=[]
    this.pools=[];this.app.ringCount=0
  }
}