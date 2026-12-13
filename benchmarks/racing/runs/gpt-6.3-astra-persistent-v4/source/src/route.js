export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const mix=(a,b,t)=>a+(b-a)*t
export const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const mod=(x,n)=>((x%n)+n)%n
export const angle=x=>mod(x+Math.PI,2*Math.PI)-Math.PI
export function seed(s){return ()=>{s=Math.imul(1664525,s)+1013904223|0;return (s>>>0)/4294967296}}
export function route(cfg){
  let pts=cfg.points,n=pts.length,knots=[],raw=[],length=0,prev
  for(let i=0;i<=n*160;i++){
    let k=Math.floor(i/160),t=i/160-k,q=1-t
    let v=[q*q*q,4-6*t*t+3*t**3,1+3*t+3*t*t-3*t**3,t**3]
    let [x,y,z,w,b]=pts[0].map((_,c)=>v.reduce((s,m,j)=>s+m*pts[mod(k+j-1,n)][c]/6,0))
    if(prev) length+=Math.hypot(x-prev.x,y-prev.y,z-prev.z)
    if(i%160===0)knots.push(length)
    raw.push(prev={x,y,z,w:w/2,b:Math.tan(b*Math.PI/180),s:length})
  }
  const count=Math.ceil(length/1.05), ds=length/count, points=[]
  const at=i=>points[mod(i,count)]
  const delta=(s,v)=>mod(s-v+length*.5,length)-length*.5
  for(let i=0,j=0;i<count;i++){
    const s=i*ds
    while(raw[j+1].s<s)j++
    const a=raw[j],b=raw[j+1],p={s,i}
    for(let key of ['x','y','z','b','w'])p[key]=mix(a[key],b[key],(s-a.s)/(b.s-a.s))
    points.push(p)
  }
  for(let i=0;i<count;i++){
    const p=at(i),a=at(i-1),b=at(i+1)
    p.h=Math.atan2(b.x-a.x,a.z-b.z)
    p.rx=Math.cos(p.h);p.rz=Math.sin(p.h)
    p.grade=(b.y-a.y)/Math.hypot(b.x-a.x,b.z-a.z)
  }
  for(let i=0;i<count;i++)at(i).k=angle(at(i+2).h-at(i-2).h)/(4*ds)
  const zones=cfg.zones.map(([_,i])=>knots[i]),[,z2,z3,z4]=zones
  const bridge=knots[cfg.bridge.knot],span=cfg.bridge.span
  function zone(s){s=mod(s,length);return s<z2||s>length-68?1:s<z3?2:s<z4?3:4}
  function pose(d,l=0){
    let s=mod(d,length),u=s/ds,i=Math.floor(u),a=at(i),b=at(i+1),t=u-i
    const rx=mix(a.rx,b.rx,t),rz=mix(a.rz,b.rz,t),bank=mix(a.b,b.b,t)
    return {s,l,i:a.i,x:mix(a.x,b.x,t)+l*rx,y:mix(a.y,b.y,t)+l*bank,z:mix(a.z,b.z,t)+l*rz,rx,rz,h:Math.atan2(rz,rx),b:bank,w:mix(a.w,b.w,t),k:mix(a.k,b.k,t),grade:mix(a.grade,b.grade,t)}
  }
  // Project onto the nearest piece of the actual sampled centreline.
  function near(x,z,hint){
    let min=Infinity,j=0
    if(hint===undefined){
      for(let i=0;i<count;i+=6){
        let p=points[i],dd=(x-p.x)**2+(z-p.z)**2
        if(dd<min){min=dd;j=i}
      }
    }else j=Math.round(hint/ds)
    let best=Infinity,s
    for(let i=j-5;i<=j+5;i++){
      let p=at(i),q=at(i+1),u=q.x-p.x,v=q.z-p.z
      let t=clamp(((x-p.x)*u+(z-p.z)*v)/(u*u+v*v))
      let dd=(x-p.x-u*t)**2+(z-p.z-v*t)**2
      if(dd<best){best=dd;s=(i+t)*ds}
    }
    let p=pose(s);p.l=(x-p.x)*p.rx+(z-p.z)*p.rz;p.dist=Math.sqrt(best)
    return p
  }
  const village=s=>smooth(z3-18,z3+2,s)*(1-smooth(z4-6,z4+14,s))
  const deck=s=>Math.abs(s-bridge)<span/2
  return {cfg,pose,near,points,knots,at,delta,ds,count,length,zone,zones,z2,z3,z4,village,bridge,span,deck}
}
