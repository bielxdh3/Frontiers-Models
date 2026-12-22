import {O,Y,add,sub,len,unit,cross,mul,mad,dot,TAU,clamp} from '../math.js'
import {special,isHole,isStar} from '../catalog.js'

// A drift between two half kicks. No changes to speed control influence
// the bound on step length. Both members of an interacting pair get a kick.
function kick(bodies,h){
  for(let i=0;i<bodies.length;i++){
    const a=bodies[i],p=a.p,u=a.v
    if(a.mu<=0)continue
    for(let j=i+1;j<bodies.length;j++){
      const b=bodies[j],q=b.p,w=b.v
      if(b.mu<=0||a.field&&a.field===b.field)continue
      const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2]
      const soft=.97*(a.r+b.r)
      const s=Math.max(x*x+y*y+z*z,soft*soft)
      const k=h/(s*Math.sqrt(s))
      const a1=k*b.mu,b1=k*a.mu
      u[0]+=a1*x;u[1]+=a1*y;u[2]+=a1*z
      w[0]-=b1*x;w[1]-=b1*y;w[2]-=b1*z
    }
  }
}
export function advance(bodies,dt,g=1){
  if(g)kick(bodies,dt*.5*g)
  for(const b of bodies){
    b.p[0]+=b.v[0]*dt;b.p[1]+=b.v[1]*dt;b.p[2]+=b.v[2]*dt
    b.angle=(b.angle+b.spin*dt)%TAU
  }
  if(g)kick(bodies,dt*.5*g)
}
export function attract(p,bodies,g=1,skip){
  const acc=[0,0,0]
  for(const b of bodies){
    if(b===skip||b.field&&b.field===skip)continue
    const v=sub(b.p,p)
    const r2=Math.max(b.r*b.r,dot(v,v))
    const f=b.mu*g/(r2*Math.sqrt(r2))
    acc[0]+=v[0]*f;acc[1]+=v[1]*f;acc[2]+=v[2]*f
  }
  return acc
}
export function strongest(p,bodies,skip){
  let source=null,best=0
  for(const b of bodies){
    if(b===skip)continue
    const d=sub(b.p,p)
    const strength=b.mu/Math.max(dot(d,d),b.r*b.r)
    if(strength>best){source=b;best=strength}
  }
  return source
}
export function orbitVelocity(p,bodies,skip,g=1,axis=Y){
  const b=strongest(p,bodies,skip)
  if(!b)return [...O]
  const d=sub(p,b.p)
  return mad(b.v,unit(cross(axis,d)),Math.sqrt(g*b.mu/Math.max(len(d),b.r)))
}
export function evolveOrbits(bodies,seconds,g=1){
  let left=seconds
  for(let i=0;i<180&&left>1e-8;i++){
    const h=Math.min(300,left)
    advance(bodies,h,g);left-=h
  }
  return seconds-left
}
// Time of closest approach of the linear sweep, used to refine integration
// before either tides or physical contact require a material solve.
export function encounter(a,b,g=1){
  const r=sub(a.p,b.p),v=sub(a.v,b.v),d=len(r)
  const mu=g*(a.mu+b.mu),speed=len(v),contact=a.r+b.r
  const inward=-dot(r,v)/Math.max(.001,d)
  const h=cross(r,v),h2=dot(h,h)
  const ecc2=mu>0?1+(speed*speed-2*mu/d)*h2/(mu*mu):0
  const peri=mu>0?h2/(mu*(1+Math.sqrt(Math.max(0,ecc2)))):Math.sqrt(h2)/Math.max(.001,speed)
  const tidal=g?Math.max(2.4*a.r*Math.cbrt(b.mu/a.mu),2.4*b.r*Math.cbrt(a.mu/b.mu)):0
  const edge=Math.max(contact*1.65,tidal*1.33)
  const capture=d<=contact&&special(a)&&special(b)
  return {d,speed,inward,contact,peri,tidal,edge,capture}
}