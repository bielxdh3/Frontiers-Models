import {AU,O,add,sub,mul,mad,lerp,len,dist,smooth,clamp,mix} from './math.js'

export const HOME=9e9, FOV=.342
// A chart is a drawing, rebuilt from double-precision positions every frame.
// The origin is fixed in inertial space even if someone removes the Sun.
export class Chart {
  constructor(range,amount,bodies){
    this.range=range
    this.alpha=amount
    this.wide=amount*smooth(16.6,21.5,Math.log(range))
    this.map=new Map()
    for(const b of bodies){
      const center=this.at(b.p)
      const exponent=Math.log(Math.max(1,b.wide*HOME*FOV/(540*b.r)))/Math.log(HOME/(19*b.r))
      const spread=b.field?Math.max(b.r,...b.field.members.map(m=>m.radius||0)):b.r
      const k=Math.pow(Math.max(1,range/(19*spread)),clamp(exponent,0,.997))
      const scale=1+amount*(k-1)
      this.map.set(b.id,{body:b,p:center,linear:center,r:b.r*scale,scale})
    }
    const drawn=[...this.map.values()]
    if(amount>0){
      for(const d of drawn){
        const b=d.body,host=this.map.get(b.host)
        if(!host)continue
        const v=sub(b.p,host.body.p),r=len(v)
        const w=smooth(1,3,host.scale)*(1-smooth(.012,.045,r/AU))
        const spacing=(host.body.ring?2.6:1.3)+Math.log1p(r/host.body.r)*.59
        const gap=Math.max(r,spacing*host.r)
        d.p=lerp(d.p,mad(host.p,v,gap/Math.max(r,1)),w)
      }
      // A close pair and its local debris occupy one affine patch. Scale their
      // actual separation along with the radii. A smooth transition starts
      // before separate, enlarged drawings could touch.
      for(let i=0;i<drawn.length;i++)for(let j=0;j<i;j++){
        let a=drawn[j],b=drawn[i]
        if(b.body.r>a.body.r)[a,b]=[b,a]
        if(b.body.host===a.body.id&&!a.body.field&&!b.body.field)continue
        const same=a.body.field&&a.body.field===b.body.field
        const delta=sub(b.body.p,a.body.p),distance=len(delta)
        const ratio=dist(a.p,b.p)/(a.r+b.r)
        const w=same?1:1-smooth(1.12,2.25,ratio)
        if(!w)continue
        const common=Math.min(a.scale,b.scale)
        const k=1+(common-1)/(1+distance/(5*(a.body.r+b.body.r)))
        a.scale=mix(a.scale,k,w);a.r=a.body.r*a.scale
        b.scale=mix(b.scale,k,w);b.r=b.body.r*b.scale
        b.p=lerp(b.p,mad(a.p,delta,k),w)
      }
    }
    this.bodies=drawn
  }
  get(body){return this.map.get(body?.id??body)}
  at(p){
    if(!this.wide)return [...p]
    const r=Math.max(.00001,len(p))
    const mag=.097*HOME*Math.asinh(r/(.6*AU))/r
    return mul(p,1+this.wide*(mag-1))
  }
  unmap(p){
    if(!this.wide)return [...p]
    const r=Math.max(1e-9,len(p))
    let a=0,b=r*2
    for(let i=0;i<18&&len(this.at([b,0,0]))<r;i++)b*=2
    for(let i=0;i<45;i++){
      const k=(a+b)*.5
      if(len(this.at([k,0,0]))<r)a=k
      else b=k
    }
    return mul(p,(a+b)*.5/r)
  }
  local(p,b){
    const d=this.get(b)
    return d?mad(d.p,sub(p,b.p),d.scale):this.at(p)
  }
}
export function bounds(bodies){
  if(!bodies.length)return {center:[...O],range:54000}
  const b=bodies[0]
  const center=[...b.p]
  let r=b.r*1.35
  for(const v of bodies.slice(1)){
    const d=dist(v.p,center)
    if(d+v.r<=r)continue
    if(v.r>=r+d){center.splice(0,3,...v.p);r=v.r;continue}
    const size=(d+v.r+r)*.5
    for(let k=0;k<3;k++)center[k]+=(v.p[k]-center[k])*(size-r)/d
    r=size
  }
  return {center,range:Math.max(1,r)*4.34}
}