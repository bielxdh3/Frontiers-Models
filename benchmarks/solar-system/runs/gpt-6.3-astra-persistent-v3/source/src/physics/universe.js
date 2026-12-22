import {coalesce} from './coalesce.js'
import {Field,template,resolve} from './field.js'
import {MAX_STEP,BATCH} from './solver.js'
import {isStar,isHole,special,types,body} from '../catalog.js'
import {advance,encounter} from './orbits.js'
import {O,X,Y,Z,DAY,AU,TAU,unit,len,dist,add,sub,cross,mul,mad,lerp,dot,clamp,smooth,mix,escapeSpeed} from '../math.js'

const nearest=(arr,field,skip)=>arr.filter(b=>b.field===field&&b!==skip)
const front=unit([-.11,.14,1])

// Switches resolution, never assigns an outcome. Each field is independent of
// the camera. Body positions used in the rest of the system are mass moments
// of the very same sites that are integrated and displayed by the GPU.
export class Universe{
  constructor(app){
    this.app=app
    this.clock=0;this.user=0
    this.limit=Infinity;this.base=600
    this.nextId=30;this.engaged=null
    app.fields=[]
  }
  reset(){
    const a=this.app
    for(const f of [...a.fields])f.destroy()
    this.engaged=null;this.command=null;this.nova=null;this.clock=0;this.holdUntil=0
    this.limit=Infinity;this.base=600;this.user=0
    a.fields=[];a.bodies=[];a.time=0;a.gravity=1;a.userRate=0;a.selected=null;a.cut=null;a.aim=null
    a.debug=false;a.paused=false;a.camera.stop(false);a.camera.focus=0
    a.camera.free=null
    a.target=600
  }
  create(key,p,v=O){
    const a=body(key,this.nextId++,p,v)
    this.app.bodies.push(a)
    return a
  }
  remove(b){
    const a=this.app
    a.bodies=a.bodies.filter(v=>v!==b)
    if(a.selected===b)a.selected=null
    if(a.camera.focus===b.id)a.camera.focus=0
    if(a.cut?.id===b.id)a.cut=null
  }
  wake(f){
    if(!f?.sleep)return
    const s=f.sleep,b=f.members[0].b
    this.app.edit(f,'wake',{center:s.center,axis:s.axis,power:s.rate,values:[s.angle]})
    f.p=[...b.p];f.v=[...b.v];f.sleep=null;f.nextFit=0;f.calm=0
  }
  materialize(b,mode){
    if(!b||special(b))return
    if(b.field){
      this.wake(b.field)
      return b.field
    }
    const a=this.app
    const f=new Field(a,b.p,b.v)
    f.add(b,mode||template(b))
    return f
  }
  join(a,b){
    const app=this.app
    for(const member of [a,b])if(member.field)this.wake(member.field)
    if(a.field&&b.field&&a.field!==b.field){
      let x=a.field,y=b.field
      if(y.solver.count>x.solver.count)[x,y]=[y,x]
      const count=x.solver.count+y.solver.count
      if(!x.reserve(count))return null
      app.edit(y,'transform',{shift:sub(y.p,x.p),motion:sub(y.v,x.v)})
      const enc=app.device.createCommandEncoder()
      enc.copyBufferToBuffer(y.solver.data,0,x.solver.data,x.solver.bytes,y.solver.bytes)
      app.device.queue.submit([enc.finish()])
      for(const row of y.members){
        row.b.field=x
        x.members.push({...row,start:row.start+x.solver.count})
      }
      x.solver.dt=Math.min(x.solver.dt,y.solver.dt)
      x.solver.h=Math.max(x.solver.h,y.solver.h)
      x.solver.count=count
      x.alive+=y.alive
      x.stepLimit=Math.min(x.stepLimit,y.stepLimit,x.solver.h*.30/Math.max(.001,len(sub(a.v,b.v))))
      y.destroy();x.age=0
      return x
    }
    return resolve(app,a,b)
  }
  frameInteraction(a,b,u=front){
    const app=this.app,cam=app.camera
    const session=this.engaged
    const heading=unit(u)
    const anchor=b?r=>this.shot(a,b,heading):()=>({pivot:a.p,range:Math.max(a.r*5.2,cam.range),dir:heading})
    if(cam.manual)return
    cam.focus=0;cam.flight=null;cam.free=null
    cam.auto=()=>{
      if(this.engaged!==session||!app.bodies.includes(a))return null
      if(!b||!app.bodies.includes(b))return {pivot:a.p,range:a.r*5.25,dir:heading}
      return anchor()
    }
  }
  shot(a,b,dir=front){
    const d=dist(a.p,b.p)
    const r=Math.max(a.r,b.r)
    const f=a.field||b.field
    const spread=Math.max(0,...(f?.members.map(m=>m.radius??0)??[]))
    const opening=clamp(.5+.5*(b.r-a.r)/Math.max(1,d),.15,.85)
    const fraction=mix(opening,b.mu/Math.max(.001,a.mu+b.mu),smooth(1.6*r,4*r,spread)*.76)
    let center=lerp(a.p,b.p,fraction)
    const up=unit(cross(dir,unit(cross(Y,dir))))
    const vertical=Math.abs(dot(sub(a.p,b.p),up))
    // The measured spread is an RMS radius. Leave headroom for the
    // expanding front, including the smaller vertical area above the dock.
    const envelope=spread*mix(3.25,4.82,smooth(1.08*r,2.3*r,spread))
    let range=Math.max(5.44*r,d*1.18+2.83*r,envelope,(vertical+a.r+b.r)*2.46)
    if(isHole(a)||isHole(b)){
      const target=isHole(a)?b:a
      const hole=isHole(a)?a:b
      const length=Math.max(target.r,spread)
      const radial=unit(sub(target.p,hole.p))
      const axis=unit(cross(radial,sub(target.v,hole.v)),Z)
      const tangent=unit(cross(axis,radial))
      dir=unit(mad(mad(radial,tangent,.375),axis,.34))
      const projected=unit(mad(mul(radial,-1),dir,dot(radial,dir)))
      range=Math.max(15*target.r,length*10.6,d*.14)
      center=mad(target.p,projected,range*.13)
      return {pivot:center,range,dir,k:32}
    }
    if(isStar(a)||isStar(b))range=Math.max(4.4*r,d*1.46+1.6*r)
    return {pivot:center,range,dir,k:mix(6.1,11.2,smooth(r,2*r,spread))}
  }
  watch(a,b,{dir,instant=false,force=false}={}){
    const app=this.app,c=app.camera
    if(force){c.stop(false);this.user=0}
    const d=dist(a.p,b.p)
    const v=Math.max(.001,len(sub(a.v,b.v)))
    const size=a.r+b.r
    const velocity=Math.sqrt(Math.max(.01,v*v+2*app.gravity*(a.mu+b.mu)*(1/size-1/d)))
    const base=clamp(size/(2.91*velocity),.5,1600)
    const fallback=unit(c.dir,front)
    let angle=dir||fallback
    const separation=unit(sub(b.p,a.p))
    if(Math.abs(dot(angle,separation))>.89)angle=unit(cross(Y,separation),Z)
    this.engaged={a,b,base,velocity,start:this.clock,initial:d,nearest:d,age:0}
    this.command=null
    this.frameInteraction(a,b,angle)
    if(instant){
      const shot=this.shot(a,b,angle)
      c.restore({...shot,focus:0,explore:c.explore})
      this.frameInteraction(a,b,angle)
    }
  }
  action(b,rate=280,seconds=7){
    const a=this.app,c=a.camera
    this.user=0
    this.command={b,rate,until:this.clock+seconds}
    if(!b||c.manual||c.focus===b.id||this.engaged&&b.field&&this.engaged.a.field===b.field)return
    if(c.flight?.focus!==b.id&&c.chart?.get(b)?.px<88)c.fly(b,a.bodies,1.25)
  }
  rate(normal){
    const app=this.app
    if(this.user)return this.user
    if(this.nova)return this.nova.rate
    if(this.command&&this.clock<this.command.until)return this.command.rate
    const e=this.engaged
    if(!e)return app.fields.some(f=>!f.sleep)?clamp(normal,280,940):normal
    const {a,b,base}=e
    if(!app.bodies.includes(a)||!app.bodies.includes(b)){this.engaged=null;return normal}
    const d=dist(a.p,b.p),r=a.r+b.r
    const speed=Math.max(.05,len(sub(a.v,b.v)))
    e.nearest=Math.min(d,e.nearest)
    if(d<r*1.07||d>e.nearest*1.015)e.contact??=this.clock
    if(isHole(a)||isHole(b)){
      const other=isHole(a)?b:a
      const tidal=other.r*Math.cbrt((a.mu+b.mu)/other.mu)*2.44
      return clamp(d/Math.max(10,speed)*.31,24,3800)*mix(.91,1.66,smooth(.9,3,d/tidal))
    }
    if(e.contact!==undefined){
      const elapsed=this.clock-e.contact
      if(elapsed>28&&!a.field&&!b.field){this.engaged=null;return normal}
      return mix(base,Math.max(base,840),smooth(2.9,9,elapsed))
    }
    const transit=Math.max(0,d-r*1.35)/(Math.max(speed,Math.sqrt(2*app.gravity*(a.mu+b.mu)/d)*.62)*1.23)
    return clamp(Math.max(base,transit*mix(1,3.6,smooth(10,80,d/r))),base,100*DAY)
  }
  // Use the smallest approach time to keep entire transits from skipping
  // a contact. Frame speed increases only the number of these substeps.
  prepare(){
    const a=this.app,bodies=a.bodies
    let safe=300
    for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
      let p=bodies[i],q=bodies[j]
      if(p.field&&p.field===q.field||!p.mu||!q.mu||p.ejecta||q.ejecta)continue
      if(q.r>p.r)[p,q]=[q,p]
      const d=dist(p.p,q.p),r=p.r+q.r
      const speed=len(sub(p.v,q.v))
      const tidal=2.45*Math.max(q.r*Math.cbrt(p.mu/q.mu),p.r*Math.cbrt(q.mu/p.mu))
      if(d>Math.max(tidal*6,r*18,speed*1800))continue
      const s=encounter(p,q,a.gravity)
      if(special(p)&&special(q)){
        if(isHole(p)!==isHole(q)){
          const star=isStar(p)?p:q,hole=isHole(p)?p:q
          if(d<s.tidal*1.4&&this.clock>(star.nextStrip||0)){
            star.nextStrip=this.clock+.24
            a.flare(star,mad(star.p,unit(sub(hole.p,star.p)),star.r),1.38,hole)
          }
        }
        if(s.capture){this.mergeStars(p,q);return this.prepare()}
        if(s.inward>0)safe=Math.min(safe,.18*d/Math.max(speed,.001))
        continue
      }
      const specialPair=special(p)||special(q)
      const fieldBody=special(p)?q:p
      const edge=Math.max(s.edge,r*2.15)
      const transit=s.inward>0&&(s.peri<1.4*r||s.peri<s.tidal)
      if(transit||d<edge)safe=Math.min(safe,.125*d/Math.max(speed,.01))
      if((transit&&d<Math.max(6*r,edge*1.26)||d<r*1.1)&&
        !this.engaged&&!this.command&&!p.dispersed&&!q.dispersed&&q.r>p.r*.001){
        this.watch(p,q)
      }
      if(d<edge&&(transit||d<1.39*r||d<s.tidal)){
        if(specialPair){
          if(!fieldBody.field)this.materialize(fieldBody)
        }else this.join(p,q)
      }
    }
    for(const f of a.fields)safe=Math.min(safe,f.limit*MAX_STEP)
    this.limit=safe
    return safe
  }
  mergeStars(p,q){
    if(isHole(q)||!isHole(p)&&q.mu>p.mu)[p,q]=[q,p]
    const t=q.mu/(q.mu+p.mu)
    p.p=lerp(p.p,q.p,t);p.v=lerp(p.v,q.v,t)
    if(!isHole(p))p.r=Math.cbrt(p.r**3+q.r**3)
    p.mu+=q.mu
    p.event={dir:unit(sub(q.p,p.p)),age:0,power:6}
    this.remove(q)
  }
  step(wanted,dt,encoder){
    const a=this.app
    if(wanted<=0)return 0
    this.clock+=dt
    if(this.command&&this.clock>=this.command.until)this.command=null
    let elapsed=0
    for(const f of [...a.fields]){
      if(!f.alive&&!f.pending){
        for(const m of f.members)this.remove(m.b)
        f.destroy()
      }else coalesce(f)
    }
    let safe=this.prepare()
    const active=()=>a.fields.some(f=>!f.sleep)
    if(active()){
      elapsed=Math.min(wanted,safe,...a.fields.map(f=>f.limit*20))
      for(const f of a.fields)f.integrate(encoder,elapsed)
      advance(a.bodies,elapsed,a.gravity)
    }else{
      for(let i=0;i<190&&elapsed<wanted;i++){
        if(i>0&&i%4===0){
          safe=this.prepare()
          if(active())break
          if(this.engaged&&elapsed>this.rate(wanted/dt)*dt)break
        }
        const h=Math.min(safe,wanted-elapsed)
        if(h<.000001)break
        advance(a.bodies,h,a.gravity)
        for(const f of a.fields)if(f.sleep)f.coast(h)
        elapsed+=h
      }
    }
    for(const b of a.bodies){
      if(b.event){
        b.event.age+=elapsed/Math.max(180,b.r*.018)
        b.event.power*=Math.exp(-elapsed/Math.max(1100,b.r*.025))
        if(b.event.power<.009)delete b.event
      }
    }
    return elapsed
  }
  after(){
    for(const f of this.app.fields)f.after()
  }
}