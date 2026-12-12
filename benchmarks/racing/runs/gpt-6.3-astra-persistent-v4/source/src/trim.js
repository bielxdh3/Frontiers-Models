import * as T from 'three'
import {Batch,group,geometry,surface,flat} from './kit.js'
import {clamp,mix,smooth} from './route.js'
const pi=Math.PI
function endcap(b,d,k,rear,side){
 const {front,back,rs,edge,contour,hood}=d
 const z=rear?back:front,s=rear?1:-1,bottom=.143
 // Horizontal sections of both fascias. Each corresponding vertex shares
 // the plan curvature and crown of the bonnet or the rear deck.
 function face(q,y,proud=0){
   const top=edge(z,q,side),yt=top[1],t=clamp((y-bottom)/(yt-bottom))
   const z0=top[2]+s*(.021*Math.sin(t*pi)-.005*(1-t))*(1-q*q)
   const width=mix(contour(z,y),Math.abs(top[0])/Math.max(.0001,q),smooth(.8,1,t))
   return [q*side*width,y,z0+s*proud,q*side,y]
 }
 const at=(q,t,extra=0)=>face(q,mix(bottom,edge(z,q,side)[1],t),extra)
 for(let [a,c] of [[0,.17],[.17,.58],[.58,.88],[.88,1]])b.patch(k.paint,32,6,(u,v)=>at(u,mix(a,c,v)),s*side<0)
 // Wraparound sill and a thin carbon blade.
 b.patch(k.trim,34,6,(u,v)=>face(u,.105+.052*v,.034*smooth(1,.88,u)+.027*Math.sin(pi*v)),side*s<0)
 b.patch(k.accent,30,1,(u,v)=>face(u,.108+.011*v,.052*smooth(1,.94,u)),side*s<0)
 const path=(mat,fn,r=.006,n=14)=>b.tube(mat,Array.from({length:n+1},(_,i)=>fn(i/n)),r,6,n+1)
 const mask=(mat,fn,reverse=side*s<0)=>b.patch(mat,19,6,fn,reverse)
 if(!rear){
    const intake=(u,v,o=.005)=>face(u*(.515-.123*v),.174+v*(rs?.267:.226)+.013*u*u,o)
    mask(k.shadow,(u,v)=>intake(u,v))
    for(let i=0;i<13;i++)path(k.trim,t=>intake((i+.5)/13,t,.009),.003,5)
    for(let i=1;i<6;i++)path(k.trim,t=>intake(t,i/6,.01),.004)
    path(k.rim,t=>intake(t,1,.011),.008)
    path(k.trim,t=>intake(1,t,.01),.013)
    const air=(u,v,o=.009)=>face(mix(.59-.11*v,.947-.029*v,u),.192+v*(rs?.248:.199)+.032*u,o)
    mask(k.shadow,(u,v)=>air(u,v))
    for(let i=1;i<=3;i++)path(k.rim,t=>air(t,i/4,.012),.009)
    path(k.trim,t=>air(0,t,.008),.017)
    path(k.trim,t=>air(t,1,.01),.012)
    for(let i of [0,1])path(k.paint,t=>air(t,i,.013),.008)
    const lamp=(u,v,g=.012)=>{
      let q=mix(rs?.363:.344,rs?.941:.934,u)-.027*v
      const h=rs?.513:.43
      return face(q,h+.027*u+.025*u*u+v*(rs?.146:.125)*(.74+.26*Math.sin(u*pi)),g)
    }
    if(rs){
      mask(k.shadow,(u,v)=>face(.96*u,.485+.181*v,.009))
      for(let q of [.528,.746]){
        const [x,y,z]=face(q,.577,.024),rr=q<.6?.064:.084
        b.beam(k.rim,[x,y,z+.033],[x,y,z-.012],rr,rr,32)
        b.ball(k.lens,x,y,z-.01,rr*.872,rr*.872,.028,24)
        b.ball(k.head,x,y,z-.033,rr*.41,rr*.41,.012)
        b.push(k.day,new T.TorusGeometry(rr*.788,.004,6,32).translate(x,y,z-.035))
      }
      path(k.amber,t=>face(.881,.512+.114*t,.03),.014)
    }else{
    mask(k.shadow,(u,v)=>lamp(u,v))
    for(let v of [0,1])path(k.rim,t=>lamp(t,v,.014),.009)
    for(let u of [0,1])path(k.chrome,t=>lamp(u,t,.014),.005,5)
    for(let i=0;i<(rs?2:3);i++){
      let x=(rs?.365:.322)+(rs?.34:.215)*i,[a,y,h]=lamp(x,.466,.022),r=rs?.035:.025
      b.ball(k.chrome,a,y,h,r*1.32,r,r*.62).ball(k.lens,a,y,h-.007,r*1.01,r*.78,r*.72)
      b.ball(k.head,a,y,h-.019,r*.58,r*.57,r*.25)
    }
    b.patch(k.glass,24,6,(u,v)=>lamp(u,v,.041+.007*Math.sin(v*pi)),side>0)
    path(k.day,t=>lamp(.052+.91*t,.838,.028),.0085)
    path(k.day,t=>lamp(.07+.134*t,.82-t*.62,.028),.008)
    path(k.amber,t=>lamp(.953,.18+t*.55,.023),.006,4)
    }
    path(k.trim,t=>face(t*.995,edge(z,t*.995,side)[1]-.013,.004),.003)
    if(rs){
      const strip=(u,v)=>face(u*.39,.516+v*.119,.008)
      mask(k.trim,strip)
      path(k.chrome,t=>face(t*.39,.589,.018),.009)
    }
    const crest=[face(0,rs?.565:.493,.031),face(.064,rs?.614:.534,.031)]
    b.beam(k.chrome,...crest,.009)
    b.beam(k.chrome,crest[1],face(.016,rs?.606:.531,.03),.007)
 }else{
    const diffuser=(u,v,o=.009)=>face(u*(.964-.092*v),.14+.221*v+.069*Math.sin(u*1.57)**2,o)
    mask(k.trim,(u,v)=>diffuser(u,v))
    path(k.shadow,t=>diffuser(t,1,.014),.019)
    for(let i=0;i<4;i++){
      let q=(i+.55)*.144
      const [x,,z]=diffuser(q,0)
      b.box(k.shadow,x,.192,z,.025,.165,.242,.006,[.17,0,0])
    }
    const lamp=(u,v,o=.012)=>{
      const q=u*.979,h=rs?.647:.606
      return face(q,h-.021*u+.064*u*u+v*(rs?.143:.106),o)
    }
    mask(k.shadow,(u,v)=>lamp(u,v))
    for(let t of [0,1])path(k.trim,u=>lamp(u,t,.016),.012,24)
    path(k.tail,t=>lamp(t,.776,.02),.009,24)
    for(let j=0;j<(rs?2:3);j++){
      let x=(rs?.58:.53)+j*(rs?.171:.137)
      path(k.stop,t=>lamp(x+t*.089,.16+t*.46,.021),.016,7)
      path(k.stop,t=>lamp(x+.083*t,.181,.021),.01,6)
    }
    path(k.reverse,t=>lamp(.327+.13*t,.33,.019),.01)
    path(k.tail,t=>face(t*.185+.659,.462+t*.026,.024),.01)
    path(k.trim,t=>face(t*.965,edge(z,t*.965,side)[1]-.036,.016),.012)
    const pipe=rs?.784:.71
    for(let i=0;i<(rs?1:2);i++){
       const [x,y,h]=face(pipe+i*.141,.263+.016*i,.039)
       const rad=rs?.077:.055
       b.beam(k.chrome,[x,y,h-.129],[x,y,h+.028],rad*1.12,rad,24)
       b.beam(k.shadow,[x,y,h+.027],[x,y,h+.03],rad*.83,rad*.86,24)
    }
    b.beam(k.chrome,face(0,rs?.875:.763,.019),face(.088,rs?.833:.722,.019),.009)
    b.beam(k.chrome,face(.088,rs?.833:.722,.019),face(.046,rs?.842:.727,.017),.008)
 }
}
function wing(b,d,k){
  const {rs,back,roof}=d
  const y=rs?roof+.014:1.085,z=rs?1.536:back-.085,w=rs?.794:.994
  for(const s of [-1,1]){
   const x=s*(rs?.604:.55)
   if(!rs){
     b.box(k.trim,x,y-.111,z-.044,.042,.244,.097,.014,[.22,0,0])
     b.beam(k.rim,[x,y-.19,z-.178],[x,y,z-.03],.018)
     b.box(k.trim,x,y-.178,z-.109,.102,.032,.246,.011)
   }
   b.box(k.trim,w*s,y+.035,z,.019,.119,.274,.009,[-.142,0,0])
   b.box(k.accent,w*s,y+.093,z,.021,.009,.245,.003,[-.142,0,0])
  }
  for(let s of [-1,1])b.patch(rs?k.paint:k.trim,32,9,(u,v)=>{
    const x=(u*2-1)*w
    return [x,y+.037*(x/w)**2+.038*(v-.36)**2+s*(.006+.014*Math.sin(v*pi)),z+.243*(v-.55)-.076*(x/w)**2]
  },s>0)
  b.box(k.stop,0,rs?1.372:.823,rs?1.558:back+.145,.324,.017,.019,.006)
}
export function trim(parent,d,k){
 const b=new Batch()
 for(let s of [-1,1])for(let r of [0,1])endcap(b,d,k,!!r,s)
 wing(b,d,k)
 b.build(parent,'Aero and lights')
}
function tire(k,m){
 const b=new Batch(),r=m.radius
 const cross=[[-.101,-.101],[-.12,-.079],[-.134,-.049],[-.132,-.036],[-.125,-.022],[-.111,-.008],[-.096,-.002],[-.077,0],[-.068,0],[-.064,-.009],[-.058,-.009],[-.054,0],[-.017,0],[-.014,-.009],[-.01,-.009],[-.007,0],[.028,0],[.031,-.009],[.036,-.009],[.039,0],[.067,0],[.071,-.008],[.075,-.008],[.079,0],[.099,-.003],[.113,-.01],[.125,-.022],[.132,-.039],[.132,-.05],[.131,-.051],[.133,-.054],[.128,-.075],[.117,-.091],[.101,-.105]]
 b.patch(k.rubber,56,cross.length-1,(u,v,i,j)=>{
   const [x,h]=cross[j],a=u*2*pi
   return [x,Math.sin(a)*(r+h),Math.cos(a)*(r+h),u*3,v]
 },true)
 const circular=(mat,x,rad,tube,n=48)=>b.push(mat,new T.TorusGeometry(rad,tube,6,n).rotateY(pi/2).translate(x,0,0))
 circular(k.rim,.112,.257,.015)
 circular(k.chrome,.127,.256,.005)
 circular(k.rubber,.13,.286,.0024)
 circular(k.shadow,.111,.233,.019)
 b.beam(k.shadow,[-.118,0,0],[-.104,0,0],.26,.26,42)
 b.beam(k.rim,[.068,0,0],[.123,0,0],.071,.057,32)
 b.beam(k.shadow,[.12,0,0],[.13,0,0],.033,.03,24)
 circular(k.chrome,.126,.031,.003,24)
 for(let i=0;i<5;i++){
   const a=i*2*pi/5,c=Math.cos(a),s=Math.sin(a)
   b.beam(k.chrome,[.119,.047*c,.047*s],[.13,.047*c,.047*s],.008,.007,6)
   for(let j of [-1,1]){
     const root=[.1,.056*c,.056*s],spoke=t=>{
       const f=a+j*.049+j*t*.163+t*.1,rad=.054+.203*t
       return [.101+.02*Math.sin(1.98*t),rad*Math.cos(f),rad*Math.sin(f)]
     }
     const face=(t,v)=>{
       const [x,y,z]=spoke(t),th=.015-.005*t
       return [x+th*Math.cos(v*2*pi),y-th*s*Math.sin(v*2*pi),z+th*c*Math.sin(v*2*pi),t,v]
     }
     b.patch(k.rim,6,7,face,false)
     b.tube(k.chrome,[0,.4,.74,.974].map(t=>{let [x,y,z]=spoke(t);return [x+.013,y,z]}),.0045,4,5)
   }
 }
 // Face detail on the sidewall and molded shoulder sipes.
 for(let i=0;i<44;i++){
   let a=i*2*pi/44
   for(let s of [-1,1]){
    let f=t=>[s*(.081+.032*t),(r+.0005-.01*t*t)*Math.cos(a-.052*t),(r+.0005-.01*t*t)*Math.sin(a-.052*t)]
    b.beam(k.shadow,f(0),f(1),.0027,.0022,3)
   }
 }
 return b
}
export function rollingGear(root,m,k){
 const hubs=[],wheel=tire(k,m),brake=new Batch()
 brake.beam(k.disc,[.026,0,0],[.045,0,0],.207,.207,40)
 brake.beam(k.rim,[.043,0,0],[.08,0,0],.083,.083,24)
 brake.box(k.caliper,.049,.013,.167,.062,.198,.066,.022)
 brake.box(k.chrome,.082,.018,.164,.005,.078,.017,.002)
 for(let i=0;i<30;i++){
   let a=i*pi/15,y=.178*Math.cos(a),z=.178*Math.sin(a)
   brake.beam(k.shadow,[.045,y,z],[.046,y,z],.006,.006,5)
 }
 let baseWheel,baseBrake
 for(let i=0;i<4;i++){
   const s=i%2?1:-1
   const hub=group(root,'Hub '+['FL','FR','RL','RR'][i],s*m.track,m.radius,i<2?-m.front:m.rear)
   let spindle=group(hub,'Axle'),inner=group(spindle,'Outboard')
   let anchor=group(hub,'Fixed caliper')
   inner.scale.x=s;anchor.scale.x=s
   if(!i){
     baseWheel=wheel.build(inner,'Wheel');baseBrake=brake.build(anchor,'Brake')
   }else{
     for(let o of baseWheel.children)inner.add(o.clone())
     for(let o of baseBrake.children)anchor.add(o.clone())
   }
   hubs.push({hub,spindle})
 }
 return hubs
}
