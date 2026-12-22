import {shader,group,buffer} from '../gpu.js'
import {isStar,curve} from '../catalog.js'
import {AU,DAY,TAU,O,add,sub,mul,lerp,mad,dot,len,dist,clamp,smooth,random} from '../math.js'
import scene from './scene.wgsl?raw'
import paths from './paths.wgsl?raw'

export function beamDust(){
  const rnd=random(3162617)
  const belt=[]
  for(let i=0;i<5100;i++){
    const a=2.07+.79*rnd()+.52*rnd()
    if([2.5,2.82,2.95,3.28].some(t=>Math.abs(a-t)<.035))continue
    belt.push([a,rnd()*TAU,(rnd()-.5)*(rnd()+.33)*.31,rnd(),rnd()*TAU])
  }
  return belt
}

export async function makePaths(r,alpha){
  const d=r.d,module=await shader(d,scene+'\n'+paths,'Orbital tracks')
  const binding=d.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:'read-only-storage'}}]})
  const layout=d.createPipelineLayout({bindGroupLayouts:[r.layout,binding]})
  const [lines,rocks]=await Promise.all(['path','belt'].map(v=>r.pipeline(module,v,'thread',alpha,false,layout)))
  const points=new Float32Array(8*22000)
  const buf=buffer(d,points.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,'Track samples')
  const slots=group(d,lines,[buf],1)
  const belt=beamDust()
  function draw(pass,state){
    const {camera:cam,bodies,gravity=1}=state
    const {chart}=cam,star=bodies.find(v=>v.key==='sun')
    let n=0
    const fade=smooth(16.3,19.3,Math.log(cam.range))
    const eye=cam.eye
    function put(a,b,opacity){
      if(n>=points.length-8)return
      points[n++]=a[0]-eye[0];points[n++]=a[1]-eye[1];points[n++]=a[2]-eye[2];points[n++]=opacity
      points[n++]=b[0]-eye[0];points[n++]=b[1]-eye[1];points[n++]=b[2]-eye[2];points[n++]=0
    }
    if(gravity>0&&cam.range>100000){
      for(const b of bodies){
        if(isStar(b)||b.field||b.map===19)continue
        const h=b.host?bodies.find(a=>a.id===b.host):star
        if(!h||h===b||h.field)continue
        const alpha=b.host?(1.-fade)*smooth(4,16,cam.range/h.r):fade
        if(alpha<.005)continue
        const el=curve(b,h,gravity)
        if(!el)continue
        const N=b.host?160:420
        const {u,v,center}=el
        const hd=chart.get(h),bd=chart.get(b)
        if(!hd||!bd)continue
        const scale=dist(hd.p,bd.p)/Math.max(1,dist(b.p,h.p))
        let prev
        for(let j=0;j<=N;j++){
          const angle=j*TAU/N
          const point=mad(mad(center,u,Math.cos(angle)),v,Math.sin(angle))
          const p=b.host?mad(hd.p,sub(point,h.p),scale):chart.at(point)
          if(prev){
            const range=dist(p,eye)
            const depth=clamp(cam.range/range,.15,1.3)
            const weight=dist(p,bd.p)/Math.max(1,len(u))
            put(prev,p,alpha*depth*(.039+.048*Math.exp(-weight*1.6))*(b.key==='comet'?.53:1))
          }
          prev=p
        }
      }
    }
    const aim=state.aim
    if(aim){
      for(let j=1;j<aim.length;j++)put(aim[j-1],aim[j],-.74*(1-.7*j/aim.length))
    }
    const count=n/8
    if(!state.debris?.pools.some(p=>p.dynamic&&p.kind==='belt')&&star&&bodies.some(b=>b.key==='vesta')&&fade>.01){
      for(const [a,initial,elev,size,incl] of belt){
        const t=initial+state.time*.0000001991/(a**1.5)
        const pos=mad(star.p,[Math.cos(t),elev*Math.sin(t+incl),-Math.sin(t)],a*AU)
        const v=sub(chart.at(pos),eye)
        if(n>=points.length-8)break
        points.set([...v,fade*(.059+size**3*.33),.33,.314,.275,.45+size*.64],n)
        n+=8
      }
    }
    if(!n)return
    d.queue.writeBuffer(buf,0,points,0,n)
    pass.setBindGroup(1,slots)
    if(count){pass.setPipeline(lines);pass.draw(6,count)}
    if(n/8>count){pass.setPipeline(rocks);pass.draw(6,n/8-count,0,count)}
  }
  return {draw}
}