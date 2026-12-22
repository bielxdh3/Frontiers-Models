import {Solver,solid,STRIDE,BATCH,MAX_STEP} from './solver.js'
import {attract} from './orbits.js'
import {buffer} from '../gpu.js'
import {isStar,isHole} from '../catalog.js'
import {O,X,Y,Z,rotate,add,sub,len,unit,cross,mul,mad,dot,dist,clamp,TAU} from '../math.js'

export const FIELD_SIZE=65536
export class Field {
  constructor(app,p,v=O,capacity=FIELD_SIZE){
    this.app=app
    this.p=[...p];this.v=[...v]
    this.solver=new Solver(app.solver,capacity)
    this.members=[]
    this.age=0;this.time=0;this.alive=0
    this.stepLimit=Infinity
    this.extent=0;this.calm=0
    this.pending=false;this.dead=false
    this.staging=buffer(app.device,Math.max(this.solver.summary.size,262144),GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ,'Telemetry')
    app.fields.push(this)
  }
  reserve(count){
    if(count<=this.solver.capacity)return true
    if(count>262144)return false
    const old=this.solver,d=this.app.device
    const s=this.solver=new Solver(this.app.solver,2**Math.ceil(Math.log2(count)))
    const encoder=d.createCommandEncoder()
    encoder.copyBufferToBuffer(old.data,0,s.data,0,old.bytes)
    s.count=old.count;s.h=old.h;s.dt=old.dt
    d.queue.submit([encoder.finish()])
    old.destroy();this.uniform?.destroy();this.uniform=null;this.groups=null
    return true
  }
  add(b,template,custom){
    const data=custom??solid(this.app.templates.get(template),b,this.p,this.v)
    const count=data.length/STRIDE
    if(count%64!==0||!this.reserve(count+this.solver.count))return false
    const solver=this.solver
    this.members.push({b,start:solver.count,count})
    b.field=this
    this.alive+=count
    solver.append(data)
    this.extent=Math.max(this.extent,b.r)
    this.age=0
    return true
  }
  get limit(){
    if(this.sleep)return Infinity
    return Math.min(this.solver.dt,this.stepLimit)
  }
  get size(){return this.members[0].b.r}
  // The GPU frame coasts under the external acceleration of its origin. Each
  // site feels the difference between that value and its own acceleration.
  turn(b,axis,angle){
    if(!b.pose||!angle)return
    b.pose=b.pose.map(v=>rotate(v,axis,angle))
  }
  coast(seconds){
    this.sleep.angle=(this.sleep.angle+seconds*this.sleep.rate)%TAU
    this.cool=(this.cool??1)*Math.exp(-.000066*seconds)
    this.turn(this.members[0].b,this.sleep.axis,seconds*this.sleep.rate)
  }
  integrate(encoder,seconds){
    if(this.sleep){
      this.coast(seconds)
      return
    }
    const s=this.solver,app=this.app
    const steps=Math.min(MAX_STEP,Math.ceil(seconds/this.limit))
    if(!steps||!s.count)return
    const dt=seconds/steps
    this.age+=seconds
    this.time+=seconds
    for(const m of this.members){
      const b=m.b
      if(!b.pose)b.pose=[rotate(rotate(X,Z,b.tilt),b.axis,b.angle),[...b.axis],rotate(Z,b.axis,b.angle)]
      this.turn(b,m.pole||b.axis,seconds*(m.rate??b.spin))
    }
    const outside=app.bodies.filter(b=>b.field!==this&&b.mu>0)
    const acc=attract(this.p,outside,app.gravity)
    const sources=outside.map(b=>({p:sub(b.p,this.p),v:sub(b.v,this.v),mu:b.mu,capture:isStar(b)||isHole(b)?b.r:0}))
    s.evolve(encoder,steps,dt,{gravity:app.gravity,acceleration:acc,sources,summary:!this.pending})
    this.p=mad(mad(this.p,this.v,seconds),acc,.5*seconds*seconds)
    this.v=mad(this.v,acc,seconds)
    if(!this.pending){
      this.capture={time:this.time,p:[...this.p],v:[...this.v],members:this.members.slice()}
      encoder.copyBufferToBuffer(s.summary,0,this.staging,0,s.blocks*64)
    }
  }
  after(){
    const snap=this.capture
    if(!snap||this.pending||this.dead)return
    this.capture=null;this.pending=true
    return this.staging.mapAsync(GPUMapMode.READ).then(()=>{
      if(this.dead)return
      const data=new Float32Array(this.staging.getMappedRange())
      this.measure(data,snap)
      this.staging.unmap()
    }).catch(e=>{if(!this.dead)console.error(e)}).finally(()=>{this.pending=false})
  }
  measure(data,snapshot){
    if(this.sleep||this.dead)return
    const lag=this.time-snapshot.time
    let alive=0
    this.clusters=[]
    for(const member of snapshot.members){
      const {b,start,count}=member
      if(b.field!==this)continue
      let m=0,heat=0,kin=0,degree=0
      const x=[0,0,0],v=[0,0,0],spin=[0,0,0]
      let span=0,total=0,r2=0,angular=[0,0,0]
      for(let k=start/BATCH;k<(start+count)/BATCH;k++){
        const i=k*16,w=data[i+3]
        if(w<=0)continue
        const p=data.subarray(i,i+3),u=data.subarray(i+4,i+7)
        this.clusters.push({b,p:Array.from(p),v:Array.from(u),mu:w,spin:Array.from(data.subarray(i+12,i+15)),live:data[i+10],
          location:add(snapshot.p,p),r:Math.max(this.solver.h,Math.sqrt(data[i+7]))})
        m+=w;heat+=data[i+8]*w;kin+=dot(u,u)*w;span=Math.max(span,data[i+11])
        r2+=(dot(p,p)+.6*data[i+7])*w
        total+=data[i+10];degree+=data[i+15]*w
        angular=mad(angular,cross(p,u),w)
        for(let j=0;j<3;j++){
          x[j]+=w*p[j];v[j]+=w*u[j];spin[j]+=w*data[i+12+j]
        }
      }
      alive+=total
      member.countLive=total
      if(m<=1e-21){
        member.empty=true
        const sink=this.app.bodies.find(k=>(isStar(k)||isHole(k))&&dist(k.p,b.p)<3*k.r+b.r)
        if(sink&&!this.editing&&b.mu>0){
          sink.v=mul(mad(mul(sink.v,sink.mu),b.v,b.mu),1/(sink.mu+b.mu))
          sink.mu+=b.mu;sink.event={dir:unit(sub(b.p,sink.p)),age:0,power:3}
        }
        b.mu=0;b.noLabel=true;continue
      }
      const pos=mul(x,1/m),vel=mul(v,1/m)
      const variance=Math.max(0,r2/m-dot(pos,pos))
      member.radius=Math.sqrt(variance*5/3)
      member.span=span
      member.heat=heat/m;member.degree=degree/m
      member.rms=Math.sqrt(Math.max(0,kin/m-dot(vel,vel)))
      member.angular=sub(mul(add(angular,spin),1/m),cross(pos,vel))
      member.center=pos;member.velocity=vel
      member.pole=unit(member.angular,b.axis);member.rate=1.5*len(member.angular)/Math.max(1,variance)
      const loss=b.mu-m
      if(loss>b.mu*.0001&&!this.editing){
        const sink=this.app.bodies.filter(v=>isStar(v)||isHole(v)).sort((a,c)=>dist(b.p,a.p)-dist(b.p,c.p))[0]
        if(sink&&dist(sink.p,b.p)<sink.r*5+member.radius){
          sink.v=mul(mad(mul(sink.v,sink.mu),b.v,loss),1/(sink.mu+loss))
          sink.mu+=loss
          sink.event={dir:unit(sub(b.p,sink.p)),age:0,power:clamp(loss/sink.mu*4e5,.2,6)}
        }
      }
      if(!this.editing){
        b.mu=m
        b.v=add(snapshot.v,vel)
        b.p=mad(add(snapshot.p,pos),b.v,lag)
        b.dispersed=member.radius>b.r*2.3&&member.degree<2.5
      }
    }
    this.alive=alive+this.members.slice(snapshot.members.length).reduce((n,m)=>n+m.count,0)
    this.editing=false
  }
  destroy(){
    this.dead=true
    this.solver.destroy();this.staging.destroy();this.uniform?.destroy()
    this.app.fields=this.app.fields.filter(f=>f!==this)
    for(const {b} of this.members)if(b.field===this)delete b.field
  }
}
export function template(b,reference){
  if(b.mat===4)return 'gas'
  const ratio=b.r/(reference?.r||b.r)
  return ratio<.31?'small':ratio<.74?'medium':'large'
}
export function resolve(app,a,b){
  if(a.r<b.r)[a,b]=[b,a]
  const f=a.field||b.field||new Field(app,a.p,a.v)
  if(!a.field)f.add(a,template(a))
  if(!b.field)f.add(b,template(b,a))
  f.stepLimit=Math.min(f.stepLimit,.35*f.solver.h/Math.max(.01,len(sub(a.v,b.v))))
  return f
}