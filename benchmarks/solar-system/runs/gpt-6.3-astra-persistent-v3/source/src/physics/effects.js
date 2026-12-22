import {O,X,Y,Z,PI,TAU,AU,unit,random,ball,cross,add,sub,mul,mad,dot,len,dist,mix,clamp,smooth} from '../math.js'
import {body,isHole,isStar,special,types} from '../catalog.js'
import {Field} from './field.js'
import {STRIDE,BATCH} from './solver.js'
import {attract,strongest} from './orbits.js'
import {text as t} from '../interface/ui.js'

const rng=random(9537871)
export class Effects{
  constructor(app){
    this.app=app
    this.anti=[]
  }
  clear(){
    this.anti=[];this.painting=null
    this.app.world.nova=null
    this.app.debris?.clear()
  }
  clone(b,chunk){
    const a=this.app
    const copy=a.world.create(b.key,b.p,b.v)
    const id=copy.id
    const {field,...properties}=b
    Object.assign(copy,structuredClone(properties),{id})
    if(copy.ring)a.debris.ring(copy,...copy.ring)
    if(!field)return copy
    if(chunk?.data){
      copy.mu=chunk.mu;copy.r=chunk.r;copy.p=[...chunk.p];copy.v=[...chunk.v]
      copy.dispersed=false
      const f=new Field(a,field.p,field.v)
      for(let i=0;i<chunk.data.length;i+=STRIDE)chunk.data[i+12]=id
      f.add(copy,null,chunk.data)
      f.alive=chunk.live
      return copy
    }
    const m=field.members.find(v=>v.b===b)
    if(!m)return copy
    const f=new Field(a,field.p,field.v)
    const count=m.count
    const enc=a.device.createCommandEncoder()
    enc.copyBufferToBuffer(field.solver.data,m.start*STRIDE*4,f.solver.data,0,count*STRIDE*4)
    a.device.queue.submit([enc.finish()])
    f.solver.count=count;f.solver.dt=field.solver.dt;f.solver.h=field.solver.h
    f.members.push({start:0,count,b:copy})
    copy.field=f;f.alive=count
    f.sleep=field.sleep?structuredClone(field.sleep):null
    a.edit(f,'transform',{body:copy,values:[1,1,id,chunk?1:0],hit:chunk?.p,radius:chunk?chunk.r*1.4:-1})
    if(chunk){
      copy.r=chunk.r;copy.p=[...chunk.p];copy.mu*=Math.min(1,64/count)
    }
    return copy
  }
  // The brush deposits samples from a single FCC lattice. Repainting a voxel
  // cannot add a second particle on top of it or inject pressure on release.
  paint(x,y,start){
    const a=this.app,c=a.camera
    if(!this.painting){
      const b=a.world.create('vesta',c.pivot)
      const width=c.range*.684
      b.mu=0;b.sculpted=true;b.r=width*.13;b.noLabel=true;b.spin=0;b.modified=true;b.dispersed=true
      const f=new Field(a,b.p,O,32768)
      this.painting={f,b,width,cells:new Set(),right:c.right,up:c.up,normal:c.dir,h:width/106}
    }
    a.paused=true
    const s=this.painting,f=s.f,brush=a.tools.values.brush*.01*s.width
    const prev=!start&&s.last?s.last:[x,y]
    const n=Math.max(1,Math.ceil(Math.hypot(x-prev[0],y-prev[1])/(brush/s.width*c.height*.62)))
    const sites=[]
    const pitch=s.h/Math.SQRT2
    const u=brush/pitch
    const mu=s.h**3*.70710678*3.43e-7
    let remaining=f.solver.capacity-f.solver.count
    for(let step=1;step<=n;step++){
      const cx=(mix(prev[0],x,step/n)-c.width*.5)*s.width/c.height/pitch
      const cy=((.5-c.offset*.5)*c.height-mix(prev[1],y,step/n))*s.width/c.height/pitch
      for(let i=Math.floor(cx-u);i<=cx+u;i++)
        for(let j=Math.floor(cy-u);j<=cy+u;j++)
          for(let k=Math.ceil(-u);k<=u;k++){
            if((i+j+k)&1||(i-cx)**2+(j-cy)**2+k*k>u*u||remaining<=0)continue
            const key=i*1048576+j*1024+k
            if(s.cells.has(key))continue
            s.cells.add(key)
            const p=add(add(mul(s.right,i*pitch),mul(s.up,j*pitch)),mul(s.normal,k*pitch))
            sites.push(...p,mu,0,0,0,.04,...mul(p,1/s.b.r),s.h,s.b.id,0,Math.max(.21,s.width*.000189),1,0,0,0,9)
            remaining--
            s.b.mu+=mu
          }
    }
    s.last=[x,y]
    if(!sites.length)return
    const live=sites.length/STRIDE
    const padded=new Float32Array(Math.ceil(live/BATCH)*BATCH*STRIDE)
    padded.set(sites)
    if(!f.members.length)f.add(s.b,null,padded)
    else{
      f.solver.append(padded)
      f.members[0].count=f.solver.count
    }
    f.alive=s.cells.size
    if(!remaining)a.ui.notice(t('This sculpture is full. Release it to continue.','A escultura está cheia. Solte para continuar.'))
  }
  releasePaint(){
    const s=this.painting
    if(!s)return
    const a=this.app
    s.b.r=Math.cbrt(s.b.mu/(4.18879*3.43e-7))
    a.world.action(s.b,510,16)
    this.painting=null
    a.paused=false
    a.tools.select('hand')
  }
  antimatter(b,p){
    const a=this.app
    const r=(b?.r||Math.max(40,a.camera.range*.029))*a.tools.values.anti*.01
    if(b)this.anti.push({b,r,p,anchor:sub(p,b.p),progress:0})
    else{
      const pellet=a.world.create('iron',p,strongest(p,a.bodies)?.v)
      pellet.r=r;pellet.heat=4;pellet.mu=Math.max(.0001,r**3*1e-12)
      pellet.ejecta=true;pellet.noLabel=true
      this.anti.push({pellet,r,progress:0})
    }
  }
  flare(star,p,strength,hole=null){
    const a=this.app
    const axis=unit(sub(p,star.p))
    star.event={dir:axis,age:0,power:Math.min(5,(star.event?.power||0)+strength)}
    if(!hole&&star.nextGas>a.world.clock)return
    star.nextGas=a.world.clock+.48
    const n=hole?960:256
    const scale=star.r,delta=scale*.016
    const speed=Math.sqrt(star.mu/star.r)
    const mass=star.mu*(hole?.057:.000006)
    const u=unit(cross(axis,Math.abs(axis[1])<.9?Y:X))
    const v=cross(axis,u)
    const sites=new Float32Array(n*STRIDE)
    let b=a.bodies.find(x=>x.parentEmitter===star.id)
    if(!b||b.field.solver.count+n>b.field.solver.capacity){
      b=a.world.create('comet',p,star.v)
      b.noLabel=true;b.ejecta=true;b.parentEmitter=star.id;b.dispersed=true
      b.r=.075*scale;b.mu=0;b.mat=4;b.heat=0
      b.field=new Field(a,star.p,star.v,16384)
    }
    const f=b.field
    for(let i=0;i<n;i++){
      const alpha=TAU*rng(),r=Math.sqrt(rng())*(hole?.16:.056)
      const tangent=add(mul(u,r*Math.sin(alpha)),mul(v,r*Math.cos(alpha)))
      const launch=add(mad(axis,tangent,1),mul(axis,.024+rng()*.066))
      const offset=mad(sub(star.p,f.p),launch,scale)
      const velocity=mad(sub(star.v,f.v),mad(mul(axis,.48+rng()*.37),tangent,2.25),speed)
      sites.set([...offset,mass/n,...velocity,4+rng()*5,...launch,delta,b.id,4,speed*.17,1,0,0,0,3],i*STRIDE)
    }
    if(!f.members.length)f.add(b,null,sites)
    else{f.solver.append(sites);f.members[0].count=f.solver.count;f.alive+=n}
    star.mu-=mass;b.mu+=mass
    if(hole)star.r*=Math.cbrt(.943)
  }
  supernova(star,p){
    const a=this.app
    if(!a.bodies.some(isStar)){
      const b=a.world.create('sun',p)
      a.camera.fly(b,a.bodies,1.4)
      a.ui.notice(t('Click the star to trigger the collapse.','Clique na estrela para iniciar o colapso.'))
      return
    }
    if(!isStar(star)||a.world.nova)return
    const far=a.bodies.some(b=>b!==star&&dist(b.p,star.p)>.08*AU)
    const rate=far?1240:128
    a.elapsed=0
    a.world.nova={star,rate,age:0,r:0,original:star.r,gm:star.mu,hit:new Set(),time:0}
    a.world.user=0
    if(!a.camera.manual){
      a.camera.frame(star.p,unit([.05,.48,1]),far?6.3e9:star.r*23,1.15)
    }
  }
  updateSupernova(dt){
    const a=this.app,n=a.world.nova
    const b=n.star
    n.age+=a.elapsed/n.rate
    if(n.age<.81){
      b.r=n.original*(1.-.887*smooth(0,.81,n.age))
      b.event={power:4*n.age,dir:unit(sub(a.camera.eye,b.p)),age:0}
      return
    }
    if(!n.r){
      b.r=14;b.mu=n.gm*.19
      b.key='remnant';b.en=types.remnant.en;b.pt=types.remnant.pt
      b.wide=9;b.event={power:6,dir:unit(sub(a.camera.eye,b.p)),age:.2}
      n.r=n.original*.12
    }
    n.time+=a.elapsed
    n.r+=a.elapsed*14800
    for(const target of a.bodies){
      if(target===b||special(target)||n.hit.has(target.id)||target.ejecta)continue
      const r=dist(b.p,target.p)
      if(r>n.r+target.r)continue
      n.hit.add(target.id)
      const f=a.world.materialize(target,target.host||target.r<1500?'small':'medium')
      const axis=unit(sub(target.p,b.p))
      const power=clamp(3.3*(AU/Math.max(.04*AU,r))**1.48,.015,9)
      a.edit(f,'shell',{body:target,power,axis})
    }
    if(n.r>45*AU||n.age>130)a.world.nova=null
  }
  update(dt){
    const a=this.app
    if(a.paused)return
    if(a.world.nova)this.updateSupernova(dt)
    for(const piece of this.anti){
      if(!piece.b){
        const pellet=piece.pellet
        const host=a.bodies.find(b=>!isHole(b)&&b!==pellet&&dist(b.p,pellet.p)<b.r+piece.r)
        if(host){
          piece.b=host;piece.anchor=mul(unit(sub(pellet.p,host.p)),host.r)
          a.world.remove(pellet)
        }else continue
      }
      const {b,anchor,r}=piece
      if(!a.bodies.includes(b)){piece.progress=1;continue}
      const old=piece.progress
      piece.progress=clamp(old+dt*.76)
      const radius=r*Math.cbrt(piece.progress)
      if(isStar(b)){
        b.mu*=1.-(piece.progress-old)*clamp((r/b.r)**3,.01,.92)
        b.r*=1.-(piece.progress-old)*.12
        b.event={dir:unit(anchor),age:.1,power:5}
      }else{
        const f=a.world.materialize(b)
        const esc=Math.sqrt(2*b.mu/b.r)
        a.edit(f,'anti',{body:b,hit:add(b.p,anchor),radius,power:esc*dt*.81,values:[b.r*.15]})
      }
      a.world.action(b,110,4)
    }
    this.anti=this.anti.filter(p=>p.progress<1)
  }
}