import {clamp,mix,smooth,mod,angle} from './route.js'

export const STEP=1/120
export const models=[
  {name:'Veloce',trim:'GT • 4.2',front:1.34,rear:1.31,track:.821,radius:.348,length:4.54,top:48.3,thrust:6.12,grip:1},
  {name:'Rivale',trim:'RS • 2.8',front:1.29,rear:1.27,track:.803,radius:.343,length:4.23,top:47.4,thrust:6.46,grip:1.035}
]
const atan=Math.atan,abs=Math.abs
const gearEnds=[0,14.5,22.6,30.1,37.2,43.7,50.6]
export const maxLock=speed=>mix(.529,.052,smooth(12,41,abs(speed))) * (1-.16*smooth(42,54,abs(speed)))
export const steering=(input,speed)=>Math.sign(input)*Math.pow(abs(input),1.34)*maxLock(speed)
export const axisFor=(yaw,speed)=>Math.sign(yaw)*Math.pow(clamp(abs(yaw)/maxLock(speed)),1/1.34)
export const keyAxes=keys=>({
  throttle:+(keys.has('KeyW')||keys.has('ArrowUp')),
  brake:+(keys.has('KeyS')||keys.has('ArrowDown')),
  axis:+(keys.has('KeyD')||keys.has('ArrowRight'))-+(keys.has('KeyA')||keys.has('ArrowLeft')),
  boost:keys.has('ShiftLeft')||keys.has('ShiftRight')
})
export function spawn(world,s=0,l=0,id=0,type=0){
  const p=world.ground(s,l)
  const car={...p,id,type,m:models[type],v:0,side:0,yaw:0,steer:0,axis:0,roll:0,pitch:0,bank:0,grade:0,spin:0,travel:[0,0,0,0],
    gear:1,rpm:975,shift:0,boost:0,tank:1,empty:false,throttle:0,brake:0,slip:0,slide:0,
    hit:0,impact:0,scrape:0,off:0,stuck:0,air:0,valid:s,odo:s,slow:0,distToEdge:0,events:[],checks:0,worst:0,minClear:Infinity,
    steerTime:0,contacts:0,barriers:0,ground:'asphalt'}
  contact(world,car)
  return car
}
function reset(world,c,reason){
  const p=world.ground(c.valid,0)
  Object.assign(c,p,{v:0,side:0,yaw:0,steer:0,axis:0,off:0,stuck:0,spin:0,pitch:0,roll:0})
  c.events.push({type:'reset',reason,s:c.valid})
}

export function contact(w,c){
  const {ray}=w,{x,z,h,m}=c,rx=Math.cos(h),rz=Math.sin(h)
  const center=ray(x,z)
  let average=0,front=0,right=0
  for(let i=0;i<4;i++){
    let a=i>1?-m.rear:m.front,b=i%2?m.track:-m.track
    let y=ray(x+rz*a+rx*b,z-rx*a+rz*b)
    if(!Number.isFinite(y)){reset(w,c,'outside');return}
    average+=y*.25;front+=i>1?-y:y;right+=i%2?y:-y
    c.travel[i]=y
  }
  let g=front/(2*(m.front+m.rear)),bank=right/(4*m.track)
  c.grade=Math.atan(g);c.bank=Math.atan(bank)
  const base=average-g*(m.front-m.rear)*.5
  c.y=base
  let closest=base+.124-center
  for(let i=0;i<4;i++){
    let delta=c.travel[i]-base-g*(i>1?-m.rear:m.front)-bank*(i%2?m.track:-m.track)
    c.travel[i]=clamp(delta,-.078,.078)
    c.worst=Math.max(c.worst,abs(c.travel[i]-delta))
    closest=Math.min(closest,.124-delta)
  }
  c.checks+=4;c.minClear=Math.min(c.minClear,closest)
  if(!Number.isFinite(closest)||closest<-.005)reset(w,c,'penetration')
}
export function bounds(w,c,dt=STEP){
  const p=w.r.near(c.x,c.z,c.s),side=Math.sign(p.l)||1,rel=angle(c.h-p.h)
  const ca=Math.cos(rel),sn=Math.sin(rel),extent=.963*abs(ca)+c.m.length*.5*abs(sn)
  const wall=w.limit(p.s,side),excess=abs(p.l)+extent-wall
  c.distToEdge=p.w-abs(p.l);c.scrape=0
  if(excess>0){
    if(excess>1.1){reset(w,c,'tunnel');return}
    c.x-=side*p.rx*excess;c.z-=side*p.rz*excess;p.l-=side*excess
    let toward=(c.v*sn+c.side*ca)*side
    if(toward>0){
      const impulse=toward*1.18
      c.v-=side*sn*impulse
      c.side-=side*ca*impulse
      c.yaw-=side*Math.sign(c.v)*Math.sign(rel*side||1)*Math.min(.58,toward*.19)
      c.v*=1-.68*dt
      c.barriers++
      c.scrape=clamp(abs(c.v)*.06)
      if(toward>1.25&&c.hit<=0){c.impact=toward;c.hit=.27}
    }
  }
  c.odo+=w.r.delta(p.s,c.s)
  c.s=p.s;c.l=p.l;c.i=p.i
  c.ground=c.distToEdge>.45?'asphalt':c.distToEdge>-.25||w.r.zone(p.s)===3?'curb':w.r.zone(p.s)===1?'sand':'dirt'
  if(c.distToEdge<-.1)c.off+=dt
  else{c.off=0;if(c.distToEdge>1.2&&abs(rel)<.24)c.valid=c.s}
  if(abs(c.v)<.28&&c.throttle>.78)c.stuck+=dt
  else c.stuck=0
  if(c.off>3||c.stuck>3||abs(c.bank+c.roll)>1.65)reset(w,c,c.off>3?'offtrack':c.stuck>3?'stuck':'flipped')
  contact(w,c)
}
// Dynamic bicycle with lateral velocities at each contact patch, rolling
// constraint at very low speed, saturated axle forces and inertial yaw.
export function drive(w,c,input,dt=STEP){
  const m=c.m,L=m.front+m.rear,speed=abs(c.v),thr=clamp(input.throttle),brk=clamp(input.brake)
  const axis=clamp(input.axis,-1,1)
  c.axis+=clamp(axis-c.axis,-1,1)*(1-Math.exp(-dt*(axis===0?13:mix(8,5.5,smooth(14,40,speed)))))
  c.steer=steering(c.axis,speed)
  c.throttle=thr;c.brake=brk
  c.impact=0;c.hit=Math.max(0,c.hit-dt)
  const off=clamp((.82-c.distToEdge)/1.65)
  if(!input.boost||c.tank>.13)c.empty=false
  const boosting=input.boost&&!c.empty&&c.tank>0&&thr>.1&&brk<.05&&c.v>=0
  c.tank=clamp(c.tank+dt*(boosting?-.235:c.hit===0&&!off?(.026*smooth(17,31,c.v)+.091*c.slide):0))
  if(c.tank===0)c.empty=true
  c.boost=mix(c.boost,boosting?1:0,1-Math.exp(-dt*21))
  const dir=c.v<-.15?-1:1
  let gear=c.gear
  if(c.shift<=0){
    if(speed>gearEnds[gear]-.8&&gear<6)gear++
    if(gear>1&&speed<gearEnds[gear-1]*.82)gear--
    if(gear!==c.gear){c.gear=gear;c.shift=.148}
  }
  c.shift=Math.max(0,c.shift-dt)
  const rpm=clamp(speed/gearEnds[gear]*8150+thr*260,920+thr*980,8190)
  c.rpm=mix(c.rpm,rpm,1-Math.exp(-dt*13))
  const engine=m.thrust*(1+.19*c.boost)*(1-.34*speed/m.top)
  const power=engine*(1-smooth(m.top-12+5*c.boost,m.top+1.45+5*c.boost,speed))*(c.shift>.066?.22:1)
  const drag=.00064*c.v*speed+Math.sin(c.grade)*9.81
  let force=thr*(dir===1?power:13)-brk*(c.v>.12?14.4:4.9*clamp(1-speed/12))
  let ax=force*(1-.39*off)-drag-c.v*off*.25
  let resistance=(.39+.64*(1-Math.max(thr,brk))+.72*off)*dt
  c.v+=dt*ax
  c.v=Math.sign(c.v)*Math.max(0,abs(c.v)-resistance)
  const slipF=c.steer*dir-atan((c.side+c.yaw*m.front)/Math.max(3,speed))
  const slipR=-atan((c.side-c.yaw*m.rear)/Math.max(3,speed))
  const load=smooth(6,17,speed),tight=smooth(.065,.25,abs(c.steer))
  const weight=load*clamp(brk*abs(c.axis)*1.7+tight*thr*smooth(.5,.95,abs(c.axis))*.42)
  const grip=17.7*m.grip*(1-.46*off)
  const af=grip*(1-.085*brk),ar=grip*(1.08-.36*weight)
  let front=af*Math.tanh(slipF*224/af)*m.rear/L
  let rear=ar*Math.tanh(slipR*251/ar)*m.front/L
  const lat=front*Math.cos(c.steer)+rear-9.81*Math.sin(c.bank)
  let moment=(front*m.front*Math.cos(c.steer)-rear*m.rear)/1.56
  const drift=smooth(.035,.19,abs(slipR))*load
  const wheelYaw=c.v*Math.tan(c.steer)/L
  const maxYaw=grip/Math.max(3,speed)*1.28
  const stabilizer=drift*Math.max(0,abs(c.side)-.4)
  moment+=-c.yaw*(.32+drift*1.7)+Math.sign(c.side)*stabilizer*.31
  const dynamic=smooth(3.4,9.6,speed)
  c.yaw=mix(wheelYaw,clamp(c.yaw+moment*dt,-maxYaw,maxYaw),dynamic)
  c.side=mix(c.yaw*m.rear,c.side+(lat-c.v*c.yaw)*dt,dynamic)
  c.v+=dynamic*(c.side*c.yaw-front*Math.sin(c.steer))*dt
  c.slide=drift
  c.slip=load*clamp(Math.max(abs(slipF),abs(slipR))/.147-.35+brk*.21)
  let mid=c.h+.5*c.yaw*dt
  c.h=angle(c.h+c.yaw*dt)
  c.x+=dt*(Math.sin(mid)*c.v+Math.cos(mid)*c.side)
  c.z+=dt*(-Math.cos(mid)*c.v+Math.sin(mid)*c.side)
  c.roll=mix(c.roll,clamp(.003*lat,-.05,.05),1-Math.exp(-dt*7.9))
  c.pitch=mix(c.pitch,clamp(ax*.0031,-.041,.028),1-Math.exp(-dt*8.1))
  c.spin=mod(c.spin+c.v*dt/m.radius,Math.PI*2)
  bounds(w,c,dt)
}
export function snapshot(c){
  return {x:c.x,y:c.y,z:c.z,h:c.h,bank:c.bank,grade:c.grade,roll:c.roll,pitch:c.pitch,steer:c.steer,spin:c.spin,travel:c.travel.slice()}
}
export function interpolate(a,c,t){
  const p={...c,travel:c.travel.map((b,i)=>mix(a.travel[i],b,t))}
  for(let k of ['x','y','z','bank','grade','roll','pitch','steer'])p[k]=mix(a[k],c[k],t)
  p.h=a.h+angle(c.h-a.h)*t;p.spin=a.spin+angle(c.spin-a.spin)*t
  return p
}

export function chase(w,c,cam,dt,snap=false){
  const speed=abs(c.v),f=1-Math.exp(-9*dt),pose=w.r.pose(c.s)
  let heading=c.h+clamp(Math.atan2(c.side,speed+1),-.31,.31)*.52
  if(!snap&&cam.h!==undefined)heading=cam.h+angle(heading-cam.h)*f
  let boom=5.95+.35*smooth(5,45,speed)
  let height=2.14+.26*smooth(15,41,speed)
  const rx=Math.cos(heading),rz=Math.sin(heading)
  let x,z,y
  const eye=c.y+.92
  // Sweep a camera sphere along the boom, shorten before any barrier,
  // and lift its end for convex terrain. Return slowly to full distance.
  for(let d=1;d<=boom+.19;d+=.2){
    x=c.x-rz*d;z=c.z+rx*d
    const q=w.r.near(x,z,c.s-d)
    if(abs(q.l)>w.limit(q.s,Math.sign(q.l))-.31){boom=Math.max(.45,d-.3);break}
    const h=w.ray(x,z)
    height=Math.max(height,(h+.32-eye)*boom/d+.92+boom*Math.sin(c.grade))
  }
  if(!snap&&cam.boom)boom=Math.min(boom,cam.boom+dt*5)
  x=c.x-rz*boom;z=c.z+rx*boom
  y=c.y+height-boom*Math.sin(c.grade)
  if(!snap&&Number.isFinite(cam.y))y=mix(cam.y,y,1-Math.exp(-dt*14))
  const ground=w.ray(x,z)
  y=Math.max(ground+.45,y)
  Object.assign(cam,{x,y,z,boom,h:heading,tx:c.x+rz*11,ty:c.y+.64+11*Math.sin(c.grade),tz:c.z-rx*11,
    fov:60+11*smooth(6,49,speed)+4*c.boost,clearance:y-ground})
  return cam
}
