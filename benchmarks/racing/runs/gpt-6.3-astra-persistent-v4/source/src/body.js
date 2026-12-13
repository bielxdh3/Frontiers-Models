import * as T from 'three'
import {Batch,group,geometry,surface,flat} from './kit.js'
import {clamp,mix,smooth} from './route.js'

// Monotone Hermite curves through design stations, with a zero derivative
// at extrema. A station between peaks cannot bulge beyond the endpoints.
function profile(points){
 const slopes=points.map(([z,y],i)=>{
   let l=points[i-1],r=points[i+1]
   let a=l?(y-l[1])/(z-l[0]):0,b=r?(r[1]-y)/(r[0]-z):0
   return !l?b:!r?a:a*b>0?2*a*b/(a+b):0
 })
 return z=>{
   let i=0
   while(i<points.length-2&&points[i+1][0]<z)i++
   const [a,p]=points[i],[b,q]=points[i+1],t=clamp((z-a)/(b-a))
   return mix(p,q,smooth(0,1,t))+(b-a)*t*(1-t)*((1-t)*slopes[i]-t*slopes[i+1])
 }
}
const pi=Math.PI, sides=[-1,1],arch=.424
function design(m,rs){
  const front=-m.length/2+.178,back=m.length/2-.142,F=-m.front,R=m.rear
  const sill=profile(rs?[[front,.76],[F,.897],[-.88,.879],[.02,.891],[R,.959],[back,.977]]:
    [[front,.642],[F,.843],[-.8,.83],[0,.826],[R,.939],[1.84,.911],[back,.864]])
  const deck=profile(rs?[[front,.747],[F,.813],[-.97,.854],[0,.863],[R,.939],[back,.953]]:
    [[front,.586],[F,.733],[-.84,.802],[-.22,.82],[.65,.859],[1.69,.89],[back,.866]])
  const width=profile([[front,rs?.838:.824],[front+.049,rs?.897:.897],[front+.185,.945],[F,.988],[-.75,.942],[0,.922],[R,1.002],[back-.155,.961],[back-.038,.924],[back,rs?.869:.882]])
  const flare=z=>Math.max(Math.exp(-((z-F)**2)/.193),Math.exp(-((z-R)**2)/.198))
  const wheel=z=>Math.min(Math.abs(z-F),Math.abs(z-R))
  const contour=(z,y)=>{
    const h=clamp((y-.145)/(sill(z)-.145))
    return width(z)-.049*(1-h)**2-.018*Math.sin(h*pi*1.97)**2*(1-.81*flare(z))+.007*Math.sin(h*pi)
  }
  const hood=(z,q)=>{
    const from=deck(z),to=sill(z)
    let y=mix(from,to,smooth(.61,.955,q))
    y+=Math.sin(q*3.11)*.014-.017*smooth(.954,1,q)
    if(!rs)y+=.016*smooth(.24,.42,q)*(1-smooth(.42,.55,q))*smooth(front,front+.31,z)*smooth(-.61,-1.,z)
    else y+=.014*smooth(.54,.6,q)*smooth(.72,.62,q)
    return y
  }
  const edge=(z,q,side)=>{
    const x=width(z)*q
    const face=-.178*smooth(front+.58,front,z)*(1-q**5)
    const tail=.142*smooth(back-.43,back,z)*(1-q**5)
    return [side*x,hood(z,q),z+face+tail,q*side,z]
  }
  const roof=rs?1.445:1.289
  const glassFront=rs?-.997:-.897,glassRear=rs?1.87:1.69
  const topFront=rs?-.416:-.194,topRear=rs?1.412:.731
  return {m,rs,front,back,F,R,sill,deck,width,flare,wheel,contour,hood,edge,roof,glassFront,glassRear,topFront,topRear}
}
function sidePanels(b,d,k,side){
  const {front,back,F,R,sill,contour,width,rs,flare}=d
  function shell(z,y,extra=0){
    return [side*(contour(z,y)+extra),y,z,z,y]
  }
  function panel(start,end,n,archCenter=null){
    const over=archCenter!==null
    const station=u=>over?archCenter-arch*Math.cos(u*pi):mix(start,end,u)
    const bottom=u=>over?.348+arch*Math.sin(u*pi):.147
    const patch=(min,max,nv,extra=0)=>b.patch(k.paint,n,nv,(u,v)=>{
      const z=station(u),yt=sill(z)-.0165,t=mix(min,max,v)
      let y=mix(bottom(u),yt,t)
      return shell(z,y,extra*t*(1-t))
    },side>0)
    patch(0,.6,5);patch(.6,1,6)
  }
  panel(front,F-arch,9)
  panel(F-arch,F+arch,42,F)
  panel(F+arch,-.783,6)
  panel(-.778,.735,26)
  panel(.74,R-arch,6)
  panel(R-arch,R+arch,42,R)
  panel(R+arch,back,10)
  for(const z of [-.781,.737]){
    b.tube(k.seam,Array.from({length:12},(_,i)=>shell(z,mix(.168,sill(z)-.01,i/11),-.001)),.0043,5,12)
  }
  for(const z0 of [F,R]){
    // Rolled edge, return into the wheel tub and recessed inner wall.
    const lip=(u,rad,depth)=>{
      let a=u*pi,z=z0-rad*Math.cos(a),y=.348+rad*Math.sin(a)
      return shell(z,y,depth)
    }
    b.patch(k.paint,44,5,(u,v)=>lip(u,arch+.023*v,.005*(1-v)+.005*Math.sin(v*pi)),side>0)
    b.patch(k.shadow,44,3,(u,v)=>lip(u,arch,-v*.59),side<0)
    b.patch(k.shadow,44,2,(u,v)=>lip(u,arch*(1-v),-.589),side>0)
    for(let n of [-1,1]){
      const z=z0+n*arch
      b.patch(k.shadow,3,3,(u,v)=>shell(z,mix(.147,.35,v),-.58*u),side*n<0)
      b.tube(k.paint,[shell(z,.149),shell(z,.246),shell(z,.35)],.006,7,6)
    }
  }
  b.patch(k.trim,24,5,(u,v)=>{
    let z=mix(F+arch+.012,R-arch-.012,u)
    return shell(z,.115+.094*v,.018+.023*Math.cos(v*2.75)+.021*(2*u-1)**2)
  },side>0)
  b.patch(k.accent,18,1,(u,v)=>{
    let z=mix(F+arch+.03,R-arch-.03,u)
    return shell(z,.126+v*.013,.047+.024*(2*u-1)**2)
  },side>0)
  b.patch(k.paint,30,3,(u,v)=>{
    const z=mix(F+arch+.02,R-arch-.02,u)
    return shell(z,.204+.063*u**2+.045*v,.003+.016*Math.sin(pi*v)*Math.sin(pi*u))
  },side>0)
  // Scalloped side inlet and flush pull.
  const slat=(u,v)=>{
    let z=mix(.34+.251*v,.79-.031*v,u)
    let y=.273+.374*v+.097*(1-u)
    return shell(z,y,.006)
  }
  if(!rs){
    b.patch(k.shadow,12,7,slat,side>0)
    for(let i=0;i<3;i++){
      let p=.16+i*.25
      b.tube(k.trim,[slat(.05,p),slat(.53,p),slat(.99,p)],.009)
    }
    b.tube(k.paint,[slat(.97,0),slat(.97,.46),slat(.97,1)],.019)
  }
  let [x,y,z]=shell(.46,sill(.46)-.114,.011)
  b.box(k.trim,x,y,z,.023,.036,.173,.011)
  b.box(k.chrome,x+side*.011,y+.003,z,.012,.013,.137,.005)
  const stroke=(t,h)=>{
    let z=mix(-.72,.668,t)
    return shell(z,.292+.195*t+h*mix(.068,.007,t),.003)
  }
  if(rs)b.patch(k.accent,24,2,stroke,side>0)
}
function canopy(b,d,k,side){
 const {roof,topFront,topRear,glassFront,glassRear,rs,hood,sill,width}=d
 const rail=(q,t)=>{
   let z=mix(topFront+.092*q*q,topRear-.116*q*q,t)
   return [side*q*(.637+.036*Math.sin(pi*t)+(rs?.025:0)),roof-.048*q*q+.027*Math.sin(pi*t),z,q,t]
 }
 const glass=(q,v,rear=false)=>{
    const edge=rear?glassRear:glassFront
    let z=edge+(rear?-.136:.154)*q*q
    const a=rail(q,rear?1:0)
    let x=q*(rs?.805:.789)
    return [mix(side*x,a[0],v),mix(hood(z,x/width(z))+.005,a[1],v)+.018*Math.sin(pi*v),
      mix(z,a[2],v)+(rear?1:-1)*.026*Math.sin(pi*v),q,v]
 }
 // Laminated glass held by separate roof rails and window surrounds.
 b.patch(k.paint,18,14,(u,v)=>rail(v,u),side<0)
 for(let j of [0,1]){
   const pane=(u,v)=>glass(u,v,j)
   b.patch(k.glass,20,9,pane,j?side<0:side>0)
   for(let t of [0,1])b.tube(k.seam,Array.from({length:11},(_,i)=>pane(i/10,t)),t?.014:.023,7,18)
   let path=Array.from({length:9},(_,i)=>pane(1,i/8))
   for(const pos of [path[0],path.at(-1)])b.ball(k.paint,pos[0]+side*.008,pos[1],pos[2],j?.053:.042,j?.04:.033,j?.062:.047)
   b.ball(k.trim,path[0][0],path[0][1]-.015,path[0][2],.055,.041,.073)
   b.tube(k.trim,path,j?.052:.035,9,12)
   b.tube(k.paint,path.map(([x,y,z])=>[x+side*.012,y+.008,z]),j?.042:.03,9,12)
 }
 const window=(u,v)=>{
   const a=glass(1,v),c=glass(1,v,true),r=rail(1,u),z=mix(a[2],c[2],u)
   let y=mix(a[1],c[1],u)
   y+=Math.sin(pi*u)*(.021*v-.007*(1-v))
   return [mix(a[0],c[0],u)+side*Math.sin(pi*u)*(.032+.009*(1-v)),y,z,u,v]
 }
 for(const [start,end,mat] of [[0,.634,k.glass],[.634,.683,k.trim],[.683,rs?.87:.84,k.glass],[rs?.87:.84,1,k.paint]]){
    b.patch(mat,10,7,(u,v)=>window(mix(start,end,u),v),side>0)
 }
 for(let v of [0,1])b.tube(k.trim,Array.from({length:21},(_,i)=>window(i/20,v)),.024,7,24)
 // Fill the sail panel and the strip down to the main belt.
 b.patch(k.paint,32,6,(u,v)=>{
   let p=window(u,0),z=p[2]
   return [mix(p[0],width(z)*side*.967,v),mix(p[1],hood(z,.967),v)-.002*Math.sin(v*pi),z,z,v]
 },side>0)
 b.tube(k.chrome,Array.from({length:15},(_,i)=>{let [x,y,z]=window(i/14,0);return [x+side*.016,y,z]}),.006,6,22)
 const p=window(.119,.1),mx=side*1.018,my=p[1]+.077,mz=p[2]-.021
 b.beam(k.trim,p,[mx,my,mz],.032,.022)
 b.ball(k.trim,mx,my,mz,.123,.063,.085)
 b.ball(k.paint,mx,my+.021,mz-.013,.124,.055,.076)
 b.ball(k.mirror,mx,my,mz+.074,.103,.043,.014,28)
 if(!rs){
  b.patch(k.paint,16,6,(u,v)=>{
    let a=window( .831+.169*v,1-u),q=mix(.718,.91,v)
    let z=mix(topRear-.11,glassRear+.07,u)
    let e=[side*q*width(z),hood(z,q)+.006,z]
    return [mix(a[0],e[0],v),mix(a[1],e[1],v),mix(a[2],e[2],v)]
  },side<0)
 }
}
function upper(b,d,k,side){
 const {front,back,edge,glassFront,glassRear}=d
 for(const [a,c,n] of [[front,glassFront,23],[glassFront,glassRear,34],[glassRear,back,10]]){
  for(const [l,h,nv] of [[0,.664,12],[.664,.936,9],[.936,1,5]]){
    if(a===glassFront&&l===0)continue
    if(a===glassFront&&l===.664){
      b.patch(k.hide,n,4,(u,v)=>edge(mix(a,c,u),mix(l,.824,v),side),side<0)
      b.patch(k.paint,n,6,(u,v)=>edge(mix(a,c,u),mix(.824,h,v),side),side<0)
    }else b.patch(k.paint,n,nv,(u,v)=>edge(mix(a,c,u),mix(l,h,v),side),side<0)
  }
 }
 const seam=(q,a,c)=>b.tube(k.seam,Array.from({length:21},(_,j)=>edge(mix(a,c,j/20),q,side)),.0037,5,24)
 seam(.664,front+.026,glassFront+.136)
 seam(.713,glassRear-.11,back-.03)
 b.tube(k.seam,Array.from({length:12},(_,j)=>edge(front+.02,j*.061,side)),.004)
 for(let [a,c] of [[front+.03,glassFront+.07],[glassRear-.14,back-.013]]){
   for(let [lo,hi,mat] of [[.047,.132,k.stripe],[.143,.159,k.accent]]){
     b.patch(mat,27,2,(u,v)=>{
       const p=edge(mix(a,c,u),mix(lo,hi,v),side)
       p[1]+=.0019;return p
     },side<0)
   }
 }
 // Air extraction slots near the raised outer shoulder.
 if(!d.rs){
  const vent=(u,v)=>{
    let p=edge(mix(-1.514+.065*v,-1.032-.019*v,u),mix(.492,.616,v),side)
    p[1]+=.0024;return p
  }
  b.patch(k.trim,13,4,vent,side<0)
  for(let i=0;i<5;i++)b.beam(k.rim,vent(.16+.158*i,.09),vent(.16+.158*i,.91),.006)
 }
}
export function coachwork(parent,m,k,type){
 const b=new Batch(),d=design(m,!!type)
 for(let side of sides){
   sidePanels(b,d,k,side);upper(b,d,k,side)
   canopy(b,d,k,side)
 }
 b.box(k.shadow,0,.376,.31,1.458,.104,1.995,.04)
 b.box(k.hide,0,.712,1.178,1.433,.247,1.08,.068)
 b.box(k.hide,0,d.roof-.048,d.rs?.418:.282,1.227,.036,d.rs?1.46:.732,.016)
 b.box(k.shadow,0,.205,0,1.53,.115,1.775,.03)
 b.box(k.shadow,0,.27,0,.916,.219,m.length-.32,.037)
 b.build(parent,'Body and glazing')
 return d
}
