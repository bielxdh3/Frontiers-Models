import Delaunator from 'delaunator'
import {route,clamp,mix,mod,seed,smooth} from './route.js'

const cell=8, key=(x,z)=>x+8192*z
// Indexed triangles and shared upward-facing height query. Tests and game
// both use the same Float32 coordinates submitted to the GPU.
class Sheet {
  constructor(positions,indices,attrs){
    this.xyz=new Float32Array(positions)
    this.index=new Uint32Array(indices)
    this.attr=new Float32Array(attrs)
    this.bins=new Map()
    const v=this.xyz
    for(let i=0;i<indices.length;i+=3){
      let a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
      const x1=Math.floor(Math.min(v[a],v[b],v[c])/cell),x2=Math.floor(Math.max(v[a],v[b],v[c])/cell)
      const z1=Math.floor(Math.min(v[a+2],v[b+2],v[c+2])/cell),z2=Math.floor(Math.max(v[a+2],v[b+2],v[c+2])/cell)
      for(let z=z1;z<=z2;z++)for(let x=x1;x<=x2;x++){
        const k=key(x,z)
        let bin=this.bins.get(k)
        if(!bin)this.bins.set(k,bin=[])
        bin.push(i)
      }
    }
  }
  // Downward ray/triangle intersection, returning the highest hit.
  ray(x,z){
    let bin=this.bins.get(key(Math.floor(x/cell),Math.floor(z/cell)))
    if(!bin)return -Infinity
    let v=this.xyz,ii=this.index,y=-Infinity
    for(let j=0;j<bin.length;j++){
      const t=bin[j],a=ii[t]*3,b=ii[t+1]*3,c=ii[t+2]*3
      const ax=v[a],az=v[a+2],bx=v[b]-ax,bz=v[b+2]-az,cx=v[c]-ax,cz=v[c+2]-az
      const det=bx*cz-bz*cx
      const u=((x-ax)*cz-(z-az)*cx)/det
      if(u<-.00001||u>1.00001)continue
      const w=((z-az)*bx-(x-ax)*bz)/det
      if(w<-.00001||u+w>1.00001)continue
      y=Math.max(y,v[a+1]+u*(v[b+1]-v[a+1])+w*(v[c+1]-v[a+1]))
    }
    return y
  }
}

const edge=1.38
function roadway(r){
  const xyz=[],indices=[],attr=[],sides=[[],[]]
  for(let i=0;i<=r.count;i++){
    const p=r.at(i),s=i*r.ds,w=p.w,curb=r.village(s)*.125
    let base=xyz.length/3,j=0
    for(const l of [-w-edge,-w-.18,-w-.041,-w,0,w,w+.041,w+.18,w+edge]){
      let offset=Math.abs(l)-w
      let x=p.x+p.rx*l,y=p.y+p.b*l+curb*clamp((offset-.04)/.138),z=p.z+p.rz*l
      xyz.push(x,y,z)
      attr.push(l,s,w,offset>0.02?1:0)
      if((j===0||j===8)&&i<r.count) sides[j===0?0:1].push({x,y,z,s,p})
      if(j&&i){
        const n=base+j
        indices.push(n-10,n-9,n,n-10,n,n-1)
      }
      j++
    }
  }
  const road=new Sheet(xyz,indices,attr)
  road.sides=sides
  return road
}
function land(r,road){
  const {z2,z3,z4,length,bridge,span}=r
  let rand=seed(r.cfg.seed),xz=[],xyz=[],splat=[],boundary=[]
  let box={x0:Infinity,z0:Infinity,x1:-Infinity,z1:-Infinity}
  for(const [side,strip] of road.sides.entries())for(const q of strip){
    let p=q.p,d=Math.abs(q.s-bridge),v=q.y
    if(d<span/2)v-=smooth(span/2,span/2-15,d)*15
    xz.push(q.x,q.z);xyz.push(q.x,v,q.z);boundary.push(side)
    const beach=1-smooth(z2-22,z2+80,q.s>length-115?q.s-length:q.s)
    splat.push(beach*(1-side*.58),0,r.village(q.s),0)
    box.x0=Math.min(box.x0,q.x);box.z0=Math.min(box.z0,q.z)
    box.x1=Math.max(box.x1,q.x);box.z1=Math.max(box.z1,q.z)
  }
  function terrainPoint(x,z,step){
    const p=r.near(x,z),{s,w,l}=p,d=p.dist-w-edge
    if(d<1.05)return
    const near=step<=3.1
    if(near&&d>69||!near&&d<68)return
    const sign=l>0?1:-1,base=p.y+(w+edge)*sign*p.b+r.village(s)*.125
    const along=s>length-115?s-length:s
    const coast=(1-smooth(z2-22,z2+80,along))*smooth(-116,-45,along)
    const cliff=smooth(z2-18,z2+88,s)*(1-smooth(z3-68,z3+15,s))
    const town=r.village(s)
    const a=Math.sin(s*.042),b=Math.sin(s*.013+1.8),c=Math.sin(s*.19+1)
    const wave=Math.sin(x*.057+z*.031)*Math.sin(z*.073)+.36*Math.sin(z*.28-x*.09)
    const noise=wave*.74+.23*c+.19*(rand()-.5)
    const slope=smooth(0,8,d),bank=p.b*sign*Math.min(d,3)
    const hillside=base+bank+slope*(.23*noise+Math.max(0,d-4)*.13)
    const roadHill=base+bank+slope*(clamp(d-2,0,54)*(.21+.11*b)+1.8*noise +1.65*a)
    // Coastal shelf, from dunes to the intertidal zone. Sea level = 0.
    let shore=base+bank+(noise*.31-.012*d)*slope
    const beachWidth=31+5*b+3*a
    shore=mix(shore,1.35+noise*.16,smooth(0,beachWidth*.57,d))
    shore=mix(shore,.08*(beachWidth-d)+.08*wave,smooth(beachWidth*.45,beachWidth*.76,d))
    shore-=Math.max(0,d-beachWidth)*.11
    let hill=roadHill
    if(sign===1){
      const wall=base+bank+slope*(noise*2.4+Math.max(0,Math.min(26,d-3.6))*1.37*(.85+.20*b)+2.2*a)
      hill=mix(hill,wall,cliff)
      hill=mix(hill,hillside,town)
      hill=mix(hill,base+bank+slope*(noise*.64+.072*d),coast)
    }else{
      const ravels=2.7*Math.sin(s*.231)+1.64*Math.sin(s*.488+1.3)
      const ledge=3.01+1.833*Math.sin(s*.15)+.65*Math.sin(s*.393)
      const drop=smooth(ledge,36+10*b+7*a+ravels,d)
      const faults=.75*Math.sin(x*.29+z*.14)+.55*Math.cos(z*.39-x*.064)+1.83*wave
      const cliffY=mix(base+bank,-5,drop)+(noise*1.75+faults*1.631)*slope*(1-drop)
      hill=mix(hill,cliffY,cliff)
      hill=mix(hill,base+bank-slope*(.06*d-.27*wave),town)
      hill=mix(hill,shore,coast)
    }
    // Basin and inland ridges tied to the route envelope.
    const ox=(x-box.x0)/(box.x1-box.x0),oz=(z-box.z0)/(box.z1-box.z0)
    const high=24+49*smooth(.01,.47,ox)+12*Math.sin(11*ox+oz*3)+12*Math.sin(19*oz+1.4)+6*Math.sin(x*.036+2*Math.sin(z*.029))+2.6*wave
    const far=mix(-12,high+32*Math.sin(ox*10),smooth(.39,.74,ox)*smooth(-.14,.11,oz)*smooth(1.32,.98,oz))
    const interior=p.l>0?high:far
    hill=mix(hill,interior,smooth(37,129+21*Math.sin(.017*z+.011*x),d))
    const ravine=1-smooth(span*.5-15,span*.5+6,Math.abs(s-bridge)+wave*2.7)
    hill-=ravine*(1-smooth(21,85,d))*15
    let stone=cliff*smooth(1.15,6.5,d)
    xz.push(x,z);xyz.push(x,hill,z)
    splat.push(coast*(sign<0?1:.42*(1-smooth(0,18,d))),stone,town*(1-smooth(4,14,d)),d)
  }
  for(let step of [3,11]){
    let pad=step===3?75:620
    for(let x=box.x0-pad;x<box.x1+pad;x+=step)for(let z=box.z0-pad;z<box.z1+pad;z+=step){
      terrainPoint(x+(rand()-.5)*step*.66,z+(rand()-.5)*step*.66,step)
    }
  }
  const indices=[],tri=new Delaunator(new Float64Array(xz)).triangles
  for(let i=0;i<tri.length;i+=3){
    let a=tri[i],b=tri[i+1],c=tri[i+2]
    if(a<boundary.length&&b<boundary.length&&c<boundary.length){
      if(boundary[a]!==boundary[b]||boundary[c]!==boundary[a]){
        let s=r.at(a).s
        if(!r.deck(s))continue
      }else{
        let p=r.at(a)
        let dx=(xz[2*a]+xz[2*b]+xz[2*c])/3,dz=(xz[2*a+1]+xz[2*b+1]+xz[2*c+1])/3
        const q=r.near(dx,dz,p.s)
        if(q.dist<q.w+edge&&!r.deck(q.s))continue
      }
    }
    indices.push(a,b,c)
  }
  const terrain=new Sheet(xyz,indices,splat)
  terrain.box=box
  return terrain
}

export function createWorld(data){
  const r=route(data),road=roadway(r),terrain=land(r,road)
  const ray=(x,z)=>{const h=road.ray(x,z);return Number.isFinite(h)?h:terrain.ray(x,z)}
  const ground=(s,l=0)=>{let p=r.pose(s,l);p.y=ray(p.x,p.z);return p}
  const limit=(s,side)=>{
    const p=r.pose(s)
    let limit=2.68
    if(r.zone(s)===1&&side<0)limit=1.22
    if((r.zone(s)===2&&side<0)||Math.abs(s-r.bridge)<r.span/2+6) limit=.98
    if(r.zone(s)===3)limit=2.65
    return p.w+limit
  }
  const gates=[],n=Math.ceil(r.length/data.gateSpacing)
  for(let i=0;i<n;i++)gates.push(ground(data.finish+i*r.length/n))
  const line=r.points.map(p=>({...p,target:clamp(-p.k*96,-2.6,2.6)}))
  const world={r,road,terrain,ray,ground,limit,gates,line,obstacles:[],buildings:[],props:[],edge}
  return world
}

export function overlap(a,b,gap=.08){
  for(const o of [a,b]){
    for(const [x,z] of [[o.rx,o.rz],[-o.rz,o.rx]]){
      const extent=p=>p.hx*Math.abs(p.rx*x+p.rz*z)+p.hz*Math.abs(p.rz*x-p.rx*z)
      if(Math.abs((a.x-b.x)*x+(a.z-b.z)*z)>=extent(a)+extent(b)+gap)return false
    }
  }
  return true
}
export function clearance(r,o){
  if(!o.hx){const q=r.near(o.x,o.z);return q.dist-q.w-(o.radius||0)}
  let min=Infinity
  const point=(u,v)=>{
    const x=o.x+o.rx*u-o.rz*v,z=o.z+o.rz*u+o.rx*v,p=r.near(x,z)
    min=Math.min(min,p.dist-p.w)
  }
  for(let i=0;i<=12;i++)for(let s of [-1,1]){
    point((i/6-1)*o.hx,s*o.hz)
    point(s*o.hx,(i/6-1)*o.hz)
  }
  return min
}
export function validateWorld(world){
  let {r,road,terrain,obstacles,buildings,gates,edge}=world
  let errors=[],stats={length:r.length,edgeStep:0,bank:0,grade:0,minRadius:Infinity,poke:0,baseError:0,groundTests:0,obstacles:obstacles.length,buildings:buildings.length,checkpoints:gates.length}
  const error=(message,at)=>{if(errors.length<25)errors.push(message+' at '+at)}
  for(let p of r.points){
    stats.bank=Math.max(stats.bank,Math.abs(Math.atan(p.b)*180/Math.PI))
    stats.grade=Math.max(stats.grade,Math.abs(p.grade))
    stats.minRadius=Math.min(stats.minRadius,1/Math.abs(p.k))
    for(let t of [0,.5]){
      const q=r.pose(p.s+t*r.ds)
      for(let a of [-1,-.6,0,.6,1]){
        let x=q.x+q.w*a*q.rx,z=q.z+q.w*a*q.rz,y=road.ray(x,z),h=terrain.ray(x,z)
        stats.groundTests++
        if(!Number.isFinite(y))error('road hole',q.s)
        if(h>y+.02)error('terrain penetration',q.s)
        stats.poke=Math.max(stats.poke,h-y)
      }
      for(let side of [-1,1]){
        if(Math.abs(q.s-r.bridge)<r.span/2+1.1)continue
        let rim=road.sides[side===-1?0:1],a=rim[p.i],b=rim[(p.i+1)%r.count]
        let x=mix(a.x,b.x,t)+q.rx*side*.001,z=mix(a.z,b.z,t)+q.rz*side*.001
        let gap=Math.abs(terrain.ray(x,z)-mix(a.y,b.y,t))
        if(!(gap<=.15))error('open terrain seam',q.s)
        stats.edgeStep=Math.max(stats.edgeStep,gap)
      }
    }
  }
  if(!(stats.length>=2500&&stats.length<=3500))error('track length',stats.length)
  if(stats.bank>12||stats.grade>.14||stats.minRadius<25)error('undrivable geometry',JSON.stringify(stats))
  for(let o of obstacles){
    if(o.rigid&&clearance(r,o)<3)error('rigid obstacle too close',o.id)
    if(!o.foundation&&o.kind!=='rock'){
      let gap=Math.abs(world.ray(o.x,o.z)-o.y)
      stats.baseError=Math.max(stats.baseError,gap)
      if(!(gap<=.30))error('bad ground contact',o.id)
    }
  }
  for(let [i,a] of buildings.entries())for(let j=0;j<i;j++)if(overlap(a,buildings[j]))error('building overlap',a.id+'/'+buildings[j].id)
  for(let [i,g] of gates.entries()){
    let q=r.near(g.x,g.z)
    if(q.dist>q.w||Math.abs(g.y-world.ray(g.x,g.z))>.02||Math.abs(r.delta(q.s,r.cfg.finish+i*r.length/gates.length))>.06)error('bad gate',i)
  }
  if(errors.length)throw Error(JSON.stringify({errors,stats}))
  return stats
}
