import {clamp,mix,mod,angle,smooth} from './route.js'
import {spawn,drive,bounds,snapshot,axisFor,STEP,models} from './drive.js'

const names=['You','M. Vale','S. Ito','I. Serra','R. Costa','N. Park']
const pace=[1,.951,.978,1.016,1.037,1.058]
export function field(config){
 const {type,livery}=config
 return Array.from({length:6},(_,i)=>({name:names[i],type:(type+i)%2,livery:(livery+i)%6,id:i}))
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function planSpeed(w){
 if(w.speeds)return
 const r=w.r,l=r.points.length
 let speeds=new Float32Array(l)
 for(let i=0;i<l;i++){
   let k=Math.abs(r.at(i).k)
   speeds[i]=Math.min(43.861,Math.max(21.42,Math.sqrt(9.287/Math.max(.0001,k))))
 }
 for(let i=2*l-1;i>=0;i--){
   speeds[i%l]=Math.min(speeds[i%l],Math.sqrt(2*7.22*r.ds+speeds[(i+1)%l]**2))
 }
 w.speeds=speeds
}
function traffic(w,car,cars,difficulty,time){
 const {r}=w
 const me=car.brain,v=Math.max(car.v,0),priority=difficulty*.5
 const meters=car.odo-r.cfg.finish
 const start=1-smooth(22,167,meters)
 let ideal=mix(clamp(w.line[car.i].target*.44,-1.12,1.12),me.grid,start)
 if(me.until>time)ideal=me.pass
 let closest=Infinity,ahead=null,left=Infinity,right=Infinity
 for(let other of cars){
   if(other===car||other.finished)continue
   const d=r.delta(other.s,car.s),shift=other.l-car.l
   if(d<-12||d>46)continue
   if(d>0&&Math.abs(shift)<2.52&&d<closest){closest=d;ahead=other}
   if(other.l<.02)left=Math.min(left,Math.abs(d))
   else right=Math.min(right,Math.abs(d))
   if(Math.abs(d)<9.81+Math.max(0,(v-other.v)*.344)&&Math.abs(shift)<2.79){
      const sign=shift>0?1:shift<0?-1:other.id<car.id?1:-1
      let limit=other.l-sign*2.88
      ideal=sign>0?Math.min(ideal,limit):Math.max(ideal,limit)
   }
 }
 if(ahead&&closest<24+priority*7&&me.until<=time&&meters>26){
   let sign=ahead.l>0?-1:1
   if((sign<0?left:right)>8.5&&car.v>ahead.v-2.74){
      me.pass=sign*(2.31+.41*priority);me.until=time+2.71
      ideal=me.pass;me.attempts++
   }
 }
 me.lane+=clamp(clamp(ideal,-3.3,3.3)-me.lane,-.055,.055)
 let look=5.976+v*.37
 const target=r.pose(car.s+look,me.lane)
 const bearing=angle(Math.atan2(target.x-car.x,car.z-target.z)-car.h)
 const steer=Math.atan(2*(car.m.front+car.m.rear)*Math.sin(bearing)/look)*(1.03+v*v*.00011)+.046*bearing
 let limit=w.speeds[mod(car.i+Math.round(v*.31/r.ds),r.count)]*pace[car.id]*[.854,.968,1.018][difficulty]
 if(ahead&&closest<17){
    const margin=6.69+(1-priority)*1.362+Math.max(0,v-ahead.v)*.252
    limit=Math.min(limit,Math.max(1.29,ahead.v+(closest-margin)*.963))
 }
 let diff=limit-v
 const release=clamp((time-.115*(6-car.id))/.34)
 return {axis:axisFor(steer,v),throttle:release*clamp(.537+.52*diff),brake:clamp(-diff*.48),boost:difficulty===2&&limit>44&&v>32&&diff>2.8&&closest>28&&car.tank>.33}
}
function resolve(w,a,b){
 if(Math.abs(a.x-b.x)>5.1||Math.abs(a.z-b.z)>5.1)return
 const ca=Math.cos(a.h),sa=Math.sin(a.h),cb=Math.cos(b.h),sb=Math.sin(b.h)
 let penetration=0,nx=0,nz=0,leverA,leverB
 for(let u of [-1,0,1])for(let v of [-1,0,1]){
    const ax=u*(a.m.length*.5-.946),bx=v*(b.m.length*.5-.946)
    let x=a.x+ax*sa-b.x-bx*sb,z=a.z-ax*ca-b.z+bx*cb,d=Math.hypot(x,z)
    if(1.932-d>penetration){
      penetration=1.932-d;nx=x/(d||1);nz=z/(d||1);leverA=ax;leverB=bx
    }
 }
 if(!penetration)return
 const va=nx*sa-nz*ca,la=nx*ca+nz*sa,vb=nx*sb-nz*cb,lb=nx*cb+nz*sb
 const approach=(a.v*va+(a.side+a.yaw*leverA)*la)-(b.v*vb+(b.side+b.yaw*leverB)*lb)
 const corr=Math.min(.164,penetration*.503)
 a.x+=nx*corr;a.z+=nz*corr;b.x-=nx*corr;b.z-=nz*corr
 if(approach<0){
   const j=-approach*1.257/(2+(.072*(la*leverA)**2+.072*(lb*leverB)**2))
   a.v+=j*va;a.side+=j*la;b.v-=j*vb;b.side-=j*lb
   a.yaw+=clamp(j*la*leverA*.072,-.376,.376)
   b.yaw-=clamp(j*lb*leverB*.072,-.376,.376)
   if(j>.66)for(let c of [a,b])if(!c.hit){c.hit=.254;c.impact=j;c.contacts++}
 }
 bounds(w,a);bounds(w,b)
}
export function rules(c,prev,w,time,laps){
 if(c.finished||c.odo<=prev)return
 const r=w.r,g=w.gates,spacing=r.length/g.length
 const target=r.cfg.finish+c.next*spacing
 if(c.odo>=target&&prev<target){
   const gate=g[c.next%g.length],dx=c.x-gate.x,dz=c.z-gate.z
   if(Math.abs(dx*gate.rx+dz*gate.rz)>gate.w||Math.abs(dx*gate.rz-dz*gate.rx)>1.2||Math.cos(gate.h-c.h)<.025){
     c.missed=true
     return
   }
   c.missed=false;c.next++
   if(c.next===1){return}
   if((c.next-1)%g.length===0){
     const lap=time-c.lapStart
     c.lapTimes.push(lap);c.best=Math.min(c.best,lap);c.lapStart=time
     if(c.lapTimes.length>=laps)c.finished=time
   }
 }
}
function rankDistance(c,w){
 return Math.min(c.odo,w.r.cfg.finish+c.next*w.r.length/w.gates.length)
}
export class Race{
 constructor(w,config){
   this.cfg={...config};this.w=w
   planSpeed(w)
   this.time=0;this.turn=0;this.crosses=[];this.passes=[];this.order=[]
   this.cars=field(config).map(({name,id,type,livery})=>{
     let [s,l]=w.r.cfg.grid[id===0?5:id-1]
     let c=spawn(w,s,l,id,type)
     Object.assign(c,{name,livery,next:0,lapStart:0,lapTimes:[],finished:0,best:Infinity,missed:false,maxOff:0,maxStuck:0})
     c.brain={grid:l,lane:l,pass:l,attempts:0,until:0}
     c.previous=snapshot(c)
     return c
   })
   this.me=this.cars[0]
   this.updateOrder()
   this.trail=new Map()
   for(let a of this.cars)for(let b of this.cars)if(a!==b&&a.odo+3<b.odo)this.trail.set(a.id*10+b.id,true)
 }
 updateOrder(){
   this.order=this.cars.slice().sort((a,b)=>a.finished||b.finished?(a.finished||Infinity)-(b.finished||Infinity):rankDistance(b,this.w)-rankDistance(a,this.w))
   this.position=this.order.indexOf(this.me)+1
 }
 step(controls){
   if(this.me.finished)return
   const {w,cars}=this
   this.turn++;this.time=this.turn*STEP
   for(let c of cars){
     c.previous=snapshot(c);c.before=c.odo
     if(c.id&&(!c.control||this.turn%3===0))c.control=traffic(w,c,cars,this.cfg.difficulty,this.time)
     drive(w,c,c.id?c.control:controls)
   }
   for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
     let a=cars[i],b=cars[j]
     if(a.finished||b.finished)continue
     resolve(w,a,b)
     if(this.turn%8===0&&this.time>1.01)for(let [x,y] of [[a,b],[b,a]]){
       const key=x.id*10+y.id
       if(x.odo<y.odo-4.6)this.trail.set(key,true)
       if(x.odo>y.odo+4.6&&this.trail.get(key)){
          if(x.odo-y.odo<8&&Math.abs(x.l-y.l)>1.54&&x.v>y.v&&x.v>7){
            this.passes.push({by:x.id,of:y.id,at:this.time,s:x.s,speed:x.v,otherSpeed:y.v,gap:Math.abs(x.l-y.l)})
          }
          this.trail.delete(key)
       }
     }
   }
   for(let c of cars){
     if(c.finished)continue
     c.maxOff=Math.max(c.maxOff,c.off);c.maxStuck=Math.max(c.maxStuck,c.stuck)
     rules(c,c.before,w,this.time,this.cfg.laps)
   }
   if(this.turn%8===0||this.me.finished)this.updateOrder()
 }
 results(){
   this.updateOrder()
   return this.order.map(c=>({id:c.id,name:c.name,type:c.type,livery:c.livery,best:c.best,projected:!c.finished,
    time:c.finished||Math.max(this.time+.001,this.time*(this.cfg.laps*this.w.r.length+this.w.r.cfg.finish)/Math.max(1,rankDistance(c,this.w)))}))
 }
 audit(){
   return {time:this.time,passes:this.passes,results:this.results(),cars:this.cars.map(c=>({id:c.id,odo:c.odo,checkpoint:c.next,lapTimes:c.lapTimes,best:c.best,
     resets:c.events,maxOff:c.maxOff,maxStuck:c.maxStuck,maxWheelError:c.worst,minimumClearance:c.minClear,wheelChecks:c.checks,barriers:c.barriers,contacts:c.contacts,attempts:c.brain.attempts}))}
 }
}
