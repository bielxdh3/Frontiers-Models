import {shader,compute,buffer,group} from '../gpu.js'
import {clamp,lerp,mix} from '../math.js'
import {STRIDE} from './solver.js'
import {$,text as t,num} from '../interface/ui.js'

// Positions, velocity, provenance, energy, damage and layers all stay on
// the GPU. A replay uses separate storage, leaving the live solver untouched.
const blend=`
struct Grain {pos:vec4f,vel:vec4f,rest:vec4f,prop:vec4f,aux:vec4f}
@group(0) @binding(0) var<storage,read> a:array<Grain>;
@group(0) @binding(1) var<storage,read> b:array<Grain>;
@group(0) @binding(2) var<storage,read_write> output:array<Grain>;
@group(0) @binding(3) var<uniform> f:vec4f;
@compute @workgroup_size(128)
fn interpolate(@builtin(global_invocation_id) inv:vec3u){
 let i=inv.x;
 if(i>=u32(f.y)){return;}
 let x=a[i];
 let y=b[i];
 var g=x;
 if(x.prop.x==y.prop.x && x.pos.w>0. && y.pos.w>0.){
   g.pos=mix(x.pos,y.pos,f.x);
   g.vel=mix(x.vel,y.vel,f.x);
   g.prop=mix(x.prop,y.prop,f.x);
   g.aux=mix(x.aux,y.aux,f.x);
 }
 output[i]=g;
}`
const LIMIT=310*1024*1024
function cloneBody(b){
  const {field,...plain}=b
  return structuredClone(plain)
}
export class History{
  constructor(app){
    this.app=app
    this.clock=0
    this.frames=[]
    this.bytes=0
    this.cache=[]
  }
  async init(){
    this.pipeline=await compute(this.app.device,await shader(this.app.device,blend,'State interpolation'),'interpolate')
  }
  drop(){
    const old=this.frames.shift()
    this.bytes-=old.size
    for(const f of old.fields)f.buf.destroy()
    for(const p of old.dust)p.buf.destroy()
  }
  clear(){
    this.close()
    while(this.frames.length)this.drop()
    this.clock=0
    this.next=0
  }
  record(enc,dt){
    const a=this.app
    if(a.paused||a.playback||a.pointer.drag?.held)return
    this.clock+=dt
    if(this.clock<(this.next||0))return
    const dust=a.debris.pools
    const size=a.fields.reduce((x,f)=>x+f.solver.bytes,0)+dust.reduce((x,p)=>x+p.count*48,0)
    this.next=this.clock+clamp(10.5*size/LIMIT,.055,.52)
    while(this.frames.length&&(this.clock-this.frames[0].time>10.2||this.bytes+size>LIMIT))this.drop()
    const usage=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC
    const store=(src,size)=>{
      const buf=buffer(a.device,size,usage,'Replay sample')
      if(size)enc.copyBufferToBuffer(src,0,buf,0,size)
      return buf
    }
    const frames=a.fields.map(f=>({
      buf:store(f.solver.data,f.solver.bytes),count:f.solver.count,alive:f.alive,
      members:f.members.map(m=>({id:m.b.id,heat:m.heat,count:m.count})),
      cool:f.cool,sleep:f.sleep?structuredClone(f.sleep):null,p:[...f.p],v:[...f.v]
    }))
    const samples=dust.map(p=>({buf:store(p.buf,p.count*48),live:p.live,count:p.count,kind:p.kind,
      mat:p.mat,shift:[...p.shift],id:p.b?.id,dynamic:p.dynamic}))
    const n=a.world.nova
    const nova=n?{r:n.r,id:n.star.id}:null
    this.bytes+=size
    this.frames.push({time:this.clock,sim:a.time,fields:frames,dust:samples,bodies:a.bodies.map(cloneBody),
      gravity:a.gravity,pivot:[...a.camera.pivot],range:a.camera.range,cut:structuredClone(a.cut),nova,size})
  }
  toggle(){
    const a=this.app
    if(a.playback)return this.close()
    if(this.frames.length<2){a.ui.notice(t('Run the simulation to record a replay.','Inicie a simulação para gravar uma repetição.'));return}
    a.pointer.cancel()
    a.playback={saved:{...a.camera,keys:new Set()},t:this.frames[0].time,paused:false,index:0,debug:a.debug,live:a.paused,speed:.36}
    a.camera.stop(false);a.camera.focus=0;a.camera.free=null
    a.camera.keys.clear()
    $('popup').hidden=true
    $('ui').classList.add('watching')
    $('replay').classList.add('recorded')
    $('replay').lastChild.textContent=t('Back to live','Voltar ao presente')
    $('replay').dataset.tip=t('Close replay · Esc','Fechar repetição · Esc')
    $('scenarios').disabled=true
    $('pace').disabled=true
    $('panel').hidden=true
    $('guide').hidden=true
    $('names').hidden=true
    $('leaders').style.display='none'
    for(const el of document.querySelectorAll('#dock button,#actions button'))el.disabled=true
  }
  close(){
    const a=this.app
    if(!a.playback)return
    for(const f of this.cache){f.uniform?.destroy();f.mix?.destroy();f.buf?.destroy()}
    this.cache=[]
    Object.assign(a.camera,a.playback.saved)
    a.paused=a.playback.live;a.debug=a.playback.debug
    a.playback=null
    $('ui').classList.remove('watching')
    $('panel').hidden=false;$('names').hidden=false
    $('leaders').style.display=''
    for(const el of document.querySelectorAll('#dock button,#actions button'))el.disabled=false
    a.tools.lastId=-1
    a.ui.clock()
  }
  draw(dt){
    const a=this.app,c=a.camera,p=a.playback,d=a.device
    const last=this.frames.at(-1)
    if(!p.paused)p.t=Math.min(last.time,p.t+dt*p.speed)
    if(p.t>=last.time)p.paused=true
    while(this.frames[p.index+1]?.time<=p.t)p.index++
    const f=this.frames[p.index],g=this.frames[p.index+1]||f
    const u=f===g?0:clamp((p.t-f.time)/(g.time-f.time))
    const bodies=f.bodies.map((b,i)=>{
      const next=g.bodies[i]?.id===b.id?g.bodies[i]:b
      return {...b,p:lerp(b.p,next.p,u),angle:Math.abs(next.angle-b.angle)>Math.PI?b.angle:mix(b.angle,next.angle,u)}
    })
    const find=id=>bodies.find(b=>b.id===id)
    const enc=d.createCommandEncoder()
    const fields=f.fields.map((row,i)=>{
      const item=this.cache[i]??={}
      const next=g.fields[i]
      const end=next?.count===row.count && next?.members[0]?.id===row.members[0]?.id?next:row
      if(!item.buf||item.buf.size<row.buf.size){
        item.buf?.destroy();item.uniform?.destroy();item.uniform=null
        item.buf=buffer(d,row.buf.size,GPUBufferUsage.STORAGE,'Interpolated state')
        item.mix??=buffer(d,16,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,'Replay fraction')
      }
      d.queue.writeBuffer(item.mix,0,new Float32Array([u,row.count,0,0]))
      const pass=enc.beginComputePass()
      pass.setPipeline(this.pipeline)
      pass.setBindGroup(0,group(d,this.pipeline,[row.buf,end.buf,item.buf,item.mix]))
      pass.dispatchWorkgroups(Math.ceil(row.count/128));pass.end()
      item.solver={count:row.count,buffers:[item.buf],side:0}
      item.members=row.members.map(m=>({...m,b:find(m.id)})).filter(m=>m.b)
      for(const {b} of item.members)b.field=item
      item.p=lerp(row.p,end.p,u);item.alive=row.alive;item.sleep=row.sleep;item.cool=row.cool
      return item
    }).filter(x=>x.members.length)
    const dust=a.debris.historic(f.dust,find)
    if(!c.free){
      c.pivot=lerp(f.pivot,g.pivot,u)
      if(!c.manual)c.range=c.goal=mix(f.range,g.range,u)
    }
    c.step(dt,bodies,true)
    const nova=f.nova?{star:find(f.nova.id),r:f.nova.r}:null
    const state={camera:c,bodies,fields,debris:dust,sandbox:true,world:{nova},time:mix(f.sim,g.sim,u),
      elapsed:0,cut:f.cut,gravity:f.gravity,debug:a.debug}
    a.renderer.render(state,dt,enc)
    $('ui').hidden=a.hidden
    $('rate').textContent=num(p.t-this.frames[0].time,1)+' s  ·  '+num(p.speed,2)+'×'
    if(p.toggled!==p.paused){
      p.toggled=p.paused
      a.paused=p.paused
      a.ui.updateClock()
    }
    const liveCount=fields.reduce((n,x)=>n+x.alive,0)+f.dust.reduce((n,x)=>n+x.live,0)
    $('readout').hidden=!a.debug
    $('readout').textContent=num(liveCount,0)+' '+t('particles','partículas')+' · '+Math.round(a.fps)+' fps'
  }
}