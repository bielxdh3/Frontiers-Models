import {O,Y,add,mad,sub,mul,unit,cross,dot,len,dist} from '../math.js'

// A rigid aggregate may sleep only when it is compact and its internal
// velocity is explained by a bulk translation and a single measured spin.
// No impact classification or assumption about the bodies' identities.
export function rigidFit(blocks,radius){
  let p=[...O],v=[...O],mass=0,count=0
  for(const b of blocks){
    if(!b.mu)continue
    mass+=b.mu;count+=b.live
    p=mad(p,b.p,b.mu);v=mad(v,b.v,b.mu)
  }
  if(!mass)return
  p=mul(p,1/mass);v=mul(v,1/mass)
  const scale=Math.sqrt(mass/radius)
  let momentum=[...O],size=0
  for(const b of blocks){
    const q=sub(b.p,p),u=sub(b.v,v)
    if(len(q)+.35*b.r>radius*1.68)return
    momentum=mad(momentum,add(cross(q,u),b.spin),b.mu)
    size+=b.mu*(dot(q,q)+.6*b.r*b.r)
  }
  if(size/mass>radius*radius*.89)return
  const axis=unit(momentum,Y)
  let inertia=0
  for(const b of blocks){
    const q=cross(axis,sub(b.p,p))
    inertia+=(dot(q,q)+.4*b.r*b.r)*b.mu
  }
  const rate=len(momentum)/Math.max(inertia,1e-12)
  let err=0
  for(const b of blocks){
    const vRigid=mad(v,cross(axis,sub(b.p,p)),rate)
    const u=sub(b.v,vRigid)
    err+=dot(u,u)*b.mu
  }
  const residual=Math.sqrt(err/mass)
  if(residual>scale*.078||rate>scale/radius*.9)return
  return {mass,count,p,v,axis,rate,residual}
}

export function coalesce(f){
  if(f.sleep||f.pending||f.editing||!f.clusters?.length||f.app.gravity!==1)return
  const a=f.app
  const primary=f.members.reduce((x,y)=>x.b.mu>=y.b.mu?x:y).b
  if(primary.ejecta||primary.dispersed)return
  const r=Math.cbrt(f.members.reduce((sum,m)=>sum+m.b.r**3,0))
  if(f.age<Math.max(4800,11*Math.sqrt(r**3/primary.mu))||f.age<(f.nextFit||0))return
  f.nextFit=f.age+570
  // A lone escapee contributes almost nothing to the block mean. A block
  // longer than the entire body is direct evidence that it is still loose.
  if(f.members.some(m=>m.span>2.12*r||m.radius>1.18*r)){f.calm=0;return}
  const state=rigidFit(f.clusters,r)
  if(!state){f.calm=0;return}
  f.calm=(f.calm||0)+1
  if(f.calm<2)return
  const base=add(f.p,state.p)
  primary.p=base
  primary.v=add(f.v,state.v)
  primary.mu=state.mass
  primary.r=r
  primary.spin=state.rate
  primary.dispersed=false
  primary.noLabel=false
  primary.fragment=false
  const heat=f.members.reduce((sum,m)=>sum+m.heat*m.count,0)/f.solver.count
  for(const m of f.members){
    if(m.b===primary)continue
    if(a.camera.focus===m.b.id)a.camera.focus=primary.id
    if(a.selected===m.b)a.selected=primary
    a.world.remove(m.b)
  }
  f.members=[{b:primary,count:f.solver.count,heat,start:0}]
  f.sleep={center:state.p,axis:state.axis,rate:state.rate,angle:0}
  f.stepLimit=Infinity
  f.cool=1
  const encounter=a.world.engaged
  if(encounter&&(encounter.a.field===f||encounter.b.field===f)){
    a.world.engaged=null
    if(!a.camera.manual){a.camera.auto=null;a.camera.focus=primary.id}
  }
}