import {X,Y,O,unit,len,add,sub,mul,mad,cross,dot,dist,clamp,approachState} from '../math.js'
import {advance,attract} from './orbits.js'

// Predict with the same kick-drift-kick integrator, in an isolated copy. Long
// interplanetary shots also use a shooting correction before the mouse is
// released. No steering forces are stored in the launched body.
export function intercept(app,source,target,speed,sine,side){
  const g=app.gravity
  const rel=sub(source.p,target.p),d=len(rel)
  const axis=unit(rel)
  const mu=g*(source.mu+target.mu),r=source.r+target.r
  const impact=Math.sqrt(Math.max(.000001,speed*speed+2*mu*(1/r-1/Math.max(d,r))))
  const angle=Math.asin(clamp(sine,-.97,.97))
  const vt=clamp(impact*r*Math.sin(angle)/Math.max(d,r),-.97*speed,.97*speed)
  const v=add(target.v,mad(mul(axis,-Math.sqrt(Math.max(0,speed*speed-vt*vt))),side,vt))
  return {v,target,source,sine,speed,impact,angle,side,axis}
}
// Universal-variable two-point transfer around a dominant mass. This only
// supplies an initial guess. The final targeting residual uses all bodies.
function lambert(r1,r2,mu,time,sign){
  const r=len(r1),s=len(r2)
  const A=sign*Math.sqrt(Math.max(0,r*s+dot(r1,r2)))
  if(Math.abs(A)<.0001)return
  const target=Math.sqrt(mu)*time
  let lo=-80,hi=39.46,y=0
  for(let i=0;i<52;i++){
    const z=(lo+hi)*.5,x=Math.sqrt(Math.abs(z))
    const C=x<1e-4?.5:(1-(z>0?Math.cos(x):Math.cosh(x)))/z
    const S=x<1e-4?1/6:(x-(z>0?Math.sin(x):Math.sinh(x)))/(x*z)
    y=r+s+A*(z*S-1)/Math.sqrt(C)
    const dt=y>0?(y/C)**1.5*S+A*Math.sqrt(y):0
    if(dt<target)lo=z
    else hi=z
  }
  if(y<=0)return
  return mul(mad(r2,r1,y/r-1),Math.sqrt(mu/y)/A)
}
function estimate(app,shot,range){
  const {source,target,speed}=shot
  const host=app.bodies.filter(b=>b!==source&&b!==target).sort((a,b)=>b.mu-a.mu)[0]
  let best={v:shot.v,seconds:range/speed}
  if(!host||host.mu<12*(source.mu+target.mu)||!app.gravity)return best
  const R=sub(source.p,host.p),q=sub(target.p,host.p)
  if(range<.003*len(R))return best
  const evaluate=(time,sign)=>{
    const moving={p:[...q],v:sub(target.v,host.v),mu:target.mu,r:target.r}
    const fixed={p:[...O],v:[...O],mu:host.mu,r:host.r}
    const pair=[fixed,moving]
    const n=192
    for(let i=0;i<n;i++)advance(pair,time/n,app.gravity)
    const vel=lambert(R,sub(moving.p,fixed.p),host.mu*app.gravity,time,sign)
    if(!vel)return
    const v=add(vel,host.v)
    const s=len(sub(v,target.v))
    return {v,seconds:time,error:s-speed}
  }
  let cost=Infinity
  for(const sign of [1,-1]){
    let last
    for(let i=0;i<24;i++){
      const seconds=range/Math.max(1,speed)*.145*1.17**i
      if(seconds>3.1e7)break
      const guess=evaluate(seconds,sign)
      if(!guess)continue
      if(last&&Math.sign(guess.error)!==Math.sign(last.error)){
        let x=last,y=guess
        for(let j=0;j<22;j++){
          const mid=evaluate(.5*(x.seconds+y.seconds),sign)
          if(!mid)break
          if(mid.error*x.error>0)x=mid
          else y=mid
        }
        const score=Math.abs(x.error)+.008*speed*x.seconds/(range/speed)
        if(score<cost){best=x;cost=score}
      }else if(Math.abs(guess.error)<cost){
        best=guess;cost=Math.abs(guess.error)
      }
      last=guess
    }
  }
  return best
}
function tidalKick(bodies,delta,h,g){
  const a=bodies[0]
  for(let i=1;i<bodies.length;i++){
    const b=bodies[i],mu=i===1?b.mu+a.mu:b.mu
    const x=b.p[0]-a.p[0],y=b.p[1]-a.p[1],z=b.p[2]-a.p[2]
    const d2=Math.max(x*x+y*y+z*z,(a.r+b.r)**2)
    const scale=h*g*mu/(d2*Math.sqrt(d2))
    for(const d of delta){
      const c=3*(x*d[0]+y*d[1]+z*d[2])/d2
      d[3]+=scale*(x*c-d[0]);d[4]+=scale*(y*c-d[1]);d[5]+=scale*(z*c-d[2])
    }
  }
}
export function previewShot(app,solution){
  const {source,target,speed}=solution
  const range=dist(target.p,source.p)
  if(range<120*(source.r+target.r)||!app.gravity||speed<1||app.bodies.length<3)return solution.v
  return estimate(app,solution,range).v
}
export function solveShot(app,solution){
  const {target,source,speed,side,impact,sine}=solution
  const radius=source.r+target.r
  const range=dist(target.p,source.p)
  if(range<120*radius||!app.gravity||speed<1||app.bodies.length<3)return solution.v
  const start=estimate(app,solution,range)
  let guess=start.v,best=guess,miss=Infinity
  const clone=b=>({p:[...b.p],v:[...b.v],mu:b.mu,r:b.r})
  const others=app.bodies.filter(b=>b!==target&&b!==source)
  for(let iteration=0;iteration<4;iteration++){
    const a=clone(source),b=clone(target)
    a.v=[...guess]
    const axis=unit(sub(guess,target.v))
    const iHat=unit(cross(axis,Math.abs(axis[1])<.88?Y:X)),jHat=cross(axis,iHat)
    const delta=[iHat,jHat].map(u=>[0,0,0,...u])
    const bodies=[a,b,...others.map(clone)]
    let time=0
    // Propagate two tangent vectors along the shot. Their projections onto
    // the encounter plane give a 2 by 2 aiming Jacobian at closest approach.
    for(let i=0;i<110000&&time<start.seconds*1.28;i++){
      const pos=sub(a.p,b.p),vel=sub(a.v,b.v)
      const d=len(pos)
      if(d<radius*3.75 || (time>start.seconds*.68&&dot(pos,vel)>0))break
      const step=Math.min(300,.11*d/Math.max(.1,len(vel)))
      tidalKick(bodies,delta,step*.5,app.gravity)
      advance(bodies,step,app.gravity)
      for(const v of delta){v[0]+=step*v[3];v[1]+=step*v[4];v[2]+=step*v[5]}
      tidalKick(bodies,delta,step*.5,app.gravity)
      time+=step
    }
    const rel=sub(a.p,b.p),v=sub(a.v,b.v)
    const normal=unit(v)
    const u=unit(mad(side,normal,-dot(side,normal)),iHat),w=cross(normal,u)
    const missX=dot(rel,u)-radius*sine*impact/Math.max(.01,len(v)),missY=dot(rel,w)
    const error=Math.hypot(missX,missY)
    if(error<miss){best=guess;miss=error}
    if(miss<.034*radius)break
    const m=dot(u,delta[0]),n=dot(u,delta[1]),j=dot(w,delta[0]),k=dot(w,delta[1]),det=m*k-n*j
    if(Math.abs(det)<1e-6)break
    const correction=mad(mul(iHat,(n*missY-k*missX)/det),jHat,(j*missX-m*missY)/det)
    guess=mad(target.v,unit(add(sub(guess,target.v),correction)),speed)
  }
  return best
}
export function path(app,source,velocity,target){
  const p=[...source.p],v=[...velocity],q=target?[...target.p]:null,u=target?[...target.v]:null
  const a={p,v,r:source.r,mu:source.mu}
  const b=target?{p:q,v:u,r:target.r,mu:target.mu}:null
  const scene=[a,...(b?[b]:[])]
  const chart=app.camera.chart
  const others=app.bodies.filter(v=>v!==source&&v!==target)
  const chartStart=chart.get(source)?.p??chart.at(source.p)
  const chartEnd=target&&chart.get(target)?.p
  const v0=target?len(sub(velocity,u)):len(velocity)
  const range=target?dist(p,q):app.camera.range
  const dt=range/(Math.max(.1,v0)*55)
  const points=[chartStart]
  for(let i=0;i<92;i++){
    const d=target?dist(p,q):range
    const step=Math.min(dt,Math.max(.00001,d/(Math.max(.01,v0)*7)))
    const acc=attract(a.p,others,app.gravity)
    a.v=mad(a.v,acc,step)
    if(b)b.v=mad(b.v,attract(b.p,others,app.gravity),step)
    advance(scene,step,app.gravity)
    const current=target?add(target.p,sub(p,q)):p
    const cp=chart.at(current)
    const f=clamp(1-d/range)
    const ds=sub(chartStart,chart.at(source.p))
    let point=mad(cp,ds,1-f)
    if(target&&chartEnd)point=mad(point,sub(chartEnd,chart.at(target.p)),f)
    points.push(point)
    if(target&&d<=source.r+target.r)break
  }
  return points
}