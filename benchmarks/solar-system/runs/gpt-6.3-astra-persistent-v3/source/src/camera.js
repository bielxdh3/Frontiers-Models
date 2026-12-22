import {X,Y,Z,O,DEG,TAU,unit,add,sub,mul,mad,cross,dot,len,dist,rotate,clamp,mix,lerp,slerp,smooth,approach} from './math.js'
import {HOME,FOV,Chart,bounds} from './chart.js'
import {facing,isStar} from './catalog.js'

export const HOME_DIR=unit([.07,.50,1])
export const CLOSE=4.56
const defaultFrame=()=>({pivot:[...O],dir:[...HOME_DIR],range:HOME,focus:0})
const logLerp=(a,b,t)=>Math.exp(mix(Math.log(a),Math.log(b),t))
export class Camera{
  constructor(){
    Object.assign(this,defaultFrame())
    this.goal=this.range
    this.scale=1;this.explore=true
    this.keys=new Set()
    this.vel=[0,0,0]
    this.intro=0;this.manual=false
    this.width=1920;this.height=1080
    this.offset=0
  }
  get opening(){return this.intro<10}
  resize(w,h){this.width=w;this.height=h;this.aspect=w/h}
  save(){
    const {pivot,dir,range,focus,explore}=this
    return {pivot:[...pivot],dir:[...dir],range,focus,explore}
  }
  restore(s){
    this.stop(false);this.free=false
    Object.assign(this,s);this.goal=this.range;this.scale=this.explore?1:0
  }
  stop(manual=true){
    this.intro=10;this.flight=null;this.auto=null
    this.manual=manual
    this.vel=[0,0,0]
    this.goal=this.range
  }
  skip(){
    this.stop(false)
    Object.assign(this,defaultFrame())
    this.goal=this.range
  }
  frame(pivot,dir,range,time=1.4,focus=0){
    if(this.free)this.exitFree()
    this.stop(false)
    this.flight={from:this.save(),pivot,dir,range,time,focus,t:0}
    this.focus=0
  }
  fly(b,bodies,time){
    const sun=bodies.find(isStar)
    const dir=facing(b,sun===b?null:sun)
    const range=b.r*(b.ring?Math.max(5.3,b.ring[1]*2.22):b.key==='enceladus'?5.1:b.key==='comet'?10.5:CLOSE)
    this.frame(b.p,dir,range,time??clamp(1.25+.17*Math.log(Math.max(1,dist(b.p,this.pivot)/range)),1.45,3.65),b.id)
  }
  home(bodies){
    const {range,center}=bounds(bodies)
    if(range>1e8&&bodies.length>5)this.frame([...O],HOME_DIR,HOME,2.35)
    else this.frame(center,unit([0,.39,1]),range,1.5)
  }
  cancel(){
    if(this.opening){this.skip();return}
    if(this.free)this.exitFree()
    this.stop()
  }
  orbit(x,y){
    if(this.opening)return this.skip()
    this.stop()
    const sign=this.free?1:-1
    this.dir=rotate(this.dir,Y,x*.004*sign)
    const lat=Math.asin(clamp(this.dir[1],-1,1))
    const angle=clamp(lat-sign*.004*y,-1.564,1.564)-lat
    this.dir=unit(rotate(this.dir,unit(cross(this.dir,Y)),angle))
  }
  zoom(delta){
    if(this.free)this.exitFree()
    const previous=this.goal
    this.stop()
    this.goal=clamp(previous*Math.exp(clamp(delta*.0015,-1.45,1.45)),.002,5e10)
  }
  runIntro(bodies,t){
    const b=bodies.find(v=>v.key==='earth')
    if(!b){this.skip();return}
    const u=unit(sub(b.p,bodies[0].p))
    const up=unit(mad(Y,cross(u,Y),-.18))
    const wide=smooth(3.6,10,t)
    const arc=smooth(0,5,t)
    const range=logLerp(1.31,1.47,arc)
    const angle=Math.asin(1/range)+mix(-.045,.067,arc)
    const eye=unit(mad(mul(u,Math.cos(angle)),up,Math.sin(angle)))
    const turn=smooth(3,6.4,t)
    const near=slerp(eye,facing(b,bodies[0]),turn)
    this.dir=slerp(near,HOME_DIR,smooth(5.1,10,t))
    this.range=logLerp(b.r*range,HOME,wide)
    this.goal=this.range
    this.pivot=lerp(b.p,O,smooth(7.22,9.88,t))
    const center=unit(mad(mad(u,up,.06),unit(cross(u,Y)),-.105))
    return slerp(center,this.dir,smooth(2.85,5.85,t))
  }
  step(dt,bodies,sandbox=false){
    this.scale=approach(this.scale,+this.explore,dt*6)
    if(Math.abs(this.scale-(+this.explore))<.001)this.scale=+this.explore
    this.offset=approach(this.offset,sandbox?.127:0,dt*5)
    let pointing=null
    if(this.opening){
      this.intro+=dt
      pointing=this.runIntro(bodies,this.intro)
      if(this.intro>=10)this.skip()
    }else if(this.flight){
      const f=this.flight
      const dest=bodies.find(v=>v.id===f.focus)
      const pivot=dest?.p??f.pivot
      const source=bodies.find(v=>v.id===f.from.focus)?.p??f.from.pivot
      const u=clamp(f.t+=dt/f.time)
      const t=smooth(0,1,u)
      const lift=.74*dist(source,pivot)
      const depart=lift>f.from.range
      const approach=lift>f.range
      const travel=smooth(depart?.34:0,approach?.59:1,u)
      const layover=Math.max(lift,Math.sqrt(f.range*f.from.range))
      this.range=depart&&u<.42?logLerp(f.from.range,layover,smooth(0,.42,u)):
        depart?logLerp(layover,f.range,smooth(.42,1,u)):
        logLerp(f.from.range,f.range,smooth(approach?.34:0,1,u))
      this.goal=this.range
      this.dir=slerp(f.from.dir,f.dir,t)
      this.pivot=lerp(source,pivot,travel)
      if(u===1){
        this.flight=null;this.focus=dest?.id||0
      }
    }else if(this.auto&&!this.manual){
      const target=this.auto()
      if(target){
        const w=1-Math.exp(-dt*(target.k||5))
        this.pivot=lerp(this.pivot,target.pivot,w)
        this.range=this.goal=logLerp(this.range,target.range,w)
        if(target.dir)this.dir=slerp(this.dir,target.dir,w)
      }else this.auto=null
    }else if(!this.free){
      const b=bodies.find(v=>v.id===this.focus)
      if(b){
        this.pivot=[...b.p]
        this.goal=Math.max(b.r*1.065,this.goal)
        if(b.ring&&this.goal!==this.range&&this.range<b.r*2.95&&this.goal<this.range){
          const blend=smooth(2.95,2.19,this.range/b.r)
          this.dir=unit(mad(this.dir,b.axis,(-dot(this.dir,b.axis)+.0022)*blend*.27))
        }
      }
      this.range=logLerp(this.range,this.goal,1-Math.exp(-dt*10))
    }
    const chart=this.chart=new Chart(this.range,this.scale,bodies)
    if(this.free)this.move(dt,bodies)
    const center=chart.get(this.focus)?.p??chart.at(this.pivot)
    this.eye=this.free?chart.at(this.free):mad(center,this.dir,this.range)
    // Resolve the nearest surface even if manual movement interrupted a flight.
    for(const d of chart.bodies){
      if(d.body.field&&d.body.dispersed)continue
      const delta=sub(this.eye,d.p)
      if(len(delta)<d.r*1.055){
        this.eye=mad(d.p,unit(delta,this.dir),d.r*1.055)
        if(this.free)this.free=chart.unmap(this.eye)
      }
    }
    this.forward=mul(pointing??this.dir,-1)
    this.right=unit(cross(this.forward,Y))
    this.up=unit(cross(this.right,this.forward))
    for(const d of chart.bodies){
      d.screen=this.project(d.p)
      d.height=dist(d.p,this.eye)/d.r
      d.px=d.screen.z>0?d.r*this.height/(2*FOV*Math.sqrt(Math.max(.001,d.screen.z*d.screen.z-d.r*d.r))):0
    }
    return chart
  }
  project(p){
    const v=sub(p,this.eye)
    const z=dot(v,this.forward),k=.5*this.height/(z*FOV)
    return {x:.5*this.width+dot(v,this.right)*k,y:(.5-this.offset*.5)*this.height-dot(v,this.up)*k,z}
  }
  ray(x,y){
    const sx=(x*2-this.width)/this.height*FOV,sy=(1-y*2/this.height-this.offset)*FOV
    return unit(mad(mad(this.forward,this.right,sx),this.up,sy))
  }
  onPlane(x,y,through=this.pivot,normal=this.forward){
    const p=this.chart.at(through),ray=this.ray(x,y)
    const k=dot(ray,normal)
    if(Math.abs(k)<.00001)return [...through]
    return this.chart.unmap(mad(this.eye,ray,dot(sub(p,this.eye),normal)/k))
  }
  pick(x,y,min=13){
    let result,score=Infinity
    for(const d of this.chart.bodies){
      if(d.body.dispersed||d.screen.z<0)continue
      const delta=Math.hypot(x-d.screen.x,y-d.screen.y)
      const rank=delta<=d.px?d.screen.z:1e15+delta
      if(delta<Math.max(min,d.px+4)&&rank<score){result=d;score=rank}
    }
    return result
  }
  exitFree(){
    if(!this.free)return
    this.pivot=this.chart.unmap(mad(this.chart.at(this.free),this.dir,-this.range))
    this.free=null;this.coast=null
  }
  startFree(){
    if(this.free)return
    this.stop()
    this.free=this.chart.unmap(this.eye)
    this.focus=0;this.coast=null
  }
  move(dt,bodies){
    const v=k=>+this.keys.has(k)
    const move=add(add(mul(this.forward,v('KeyW')-v('KeyS')),mul(this.right,v('KeyD')-v('KeyA'))),mul(this.up,v('KeyE')-v('KeyQ')))
    let h=Infinity,nearest
    for(const b of bodies){
      const k=dist(this.free,b.p)-b.r
      if(k<h){h=k;nearest=b}
    }
    if(nearest&&h<8*nearest.r){
      if(this.coast?.id===nearest.id)this.free=add(this.free,sub(nearest.p,this.coast.p))
      this.coast={id:nearest.id,p:[...nearest.p]}
    }else this.coast=null
    const speed=clamp(h,nearest?nearest.r*.1:1,Math.max(this.range,20000))*(v('ShiftLeft')?3:.74)
    this.vel=lerp(this.vel,mul(move,speed),1-Math.exp(-dt*8))
    this.free=mad(this.free,this.vel,dt)
    this.range=clamp(Math.min(h+(nearest?.r||0),this.range*1.05),.002,5e10)
  }
}