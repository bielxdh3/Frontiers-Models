import {Batch,group,geometry,join,shade,V} from './kit.js'
import {seed,mix,smooth} from './route.js'
import {clearance} from './ground.js'
import {record,obstacle,strip,oriented,along} from './props.js'
import {boulder} from './sea.js'
const pi=Math.PI
function guard(w,b,m,a,c,side){
 const stage=(a+c)*.5,lim=w.limit(stage,side)-w.r.pose(stage).w
 const cap=lim-.012
 strip(w,b,m.rail,a,c,side,[[cap+.088,.366,0],[cap,.41,.16],[cap,.47,.27],[cap+.073,.532,.41],[cap,.591,.56],[cap,.649,.79],[cap+.066,.702,1]],3.4)
 strip(w,b,m.rail,a,c,side,[[cap+.111,.778,0],[cap+.04,.781,.26],[cap+.041,.856,.51],[cap+.11,.857,.78],[cap+.113,.779,1]],2.71)
 const n=Math.ceil((c-a)/3.67)
 for(let j=0;j<n;j++){
   let s=mix(a,c,j/n),p=w.ground(s,side*(w.r.pose(s).w+lim+.127))
   record(w,p,'crash barrier')
   oriented(b,m.cap,p,0,-.067,0,.243,.553,.304)
   oriented(b,m.iron,p,0,.48,0,.085,.766,.107)
   if(j%3===0)oriented(b,m.marker,p,-.095*side,.686,.046,.064,.123,.072)
 }
}
function chevron(w,b,m,s,side){
 let p=w.ground(s,(w.r.pose(s).w+3.46)*side)
 if(p.y<.8)return
 p={...p,h:p.h+side*.32,rx:Math.cos(p.h+side*.32),rz:Math.sin(p.h+side*.32)}
 obstacle(w,p,'bend board',.102)
 b.beam(m.rail,along(p,0,-.214),along(p,0,2.39),.041)
 oriented(b,m.cream,p,0,1.942,0,1.039,1.18,.081)
 oriented(b,m.iron,p,0,1.942,.055,.965,1.113,.036)
 for(let n of [-1,1]){
    b.patch(m.marker,1,1,(u,v)=>along(p,(u*.312+v*.393-.34)*side,1.94+v*n*.506,.082),n*side<0)
 }
}
export function rockyCoast(pipe,grove){
 const {w,scene,lib,palette:m}=pipe,r=w.r,rand=seed(19311),parent=group(scene,'Capo alto')
 const bluff=seed(97523)
 const rock=lib.pbr('Cliff scree','limestone',0xfaf1dc,1,0,.93)
 rock.color.multiplyScalar(1.91)
 for(let a=r.z2;a<r.z3;a+=92){
   const end=Math.min(a+92,r.z3),b=new Batch(),stones=[]
   guard(w,b,m,a,end,-1)
   if(a<r.z3-54)guard(w,b,m,a,end,1)
   for(let s=a+2;s<end;s+=3.8){
     if(Math.abs(r.pose(s).k)>.012&&Math.floor(s/4)%3===0)chevron(w,b,m,s,-Math.sign(r.pose(s).k))
     if(rand()<.28){
       const p=w.ground(s,-r.pose(s).w-1.08)
       oriented(b,m.cream,p,0,.5,0,.174,1.051,.21)
       oriented(b,m.iron,p,0,.872,0,.181,.173,.225)
       oriented(b,m.marker,p,0,.872,.135,.103,.082,.037)
       record(w,p,'distance post')
     }
     for(let i=0;i<3;i++){
       let size=.23+rand()**1.7*3.33,side=rand()<.82?1:-1
       const d=r.pose(s).w+3.32+size*1.53+rand()**1.32*18
       const p=w.ground(s+rand()*3,side*d)
       if(p.y<.31||(side<0&&d>12.5))continue
       const o={...p,id:'capo'+w.obstacles.length,kind:'rock',rigid:true,radius:size*1.48}
       if(clearance(r,o)<3.01)continue
       w.obstacles.push(o)
       stones.push(boulder(p,size,size*(.68+.72*rand()),rand,1))
     }
     if(s<r.z3-14)for(let i=0;i<7;i++){
       let p=w.ground(s+rand()*3.3,r.pose(s).w+.61+rand()*3.56)
       let t=.041+rand()**2*.262
       stones.push(boulder(p,t,t*.671,rand,.74))
     }
   }
   // The seaward face of the upper road is visible across the inlet.
   // Sculpt separate irregular limestone spurs tied to that face.
   if(a<r.knots[12])for(let s=Math.max(a,r.knots[8]-23);s<end;s+=2.25+3.67*bluff()){
     let radius=1.43+bluff()**.83*4.36
     let station=r.pose(s),setback=4+radius*1.56+bluff()*10.61
     let p=w.ground(s,-station.w-setback)
     if(p.y< -1.5||p.y>station.y-1.62)continue
     const o={...p,id:'spur'+w.obstacles.length,kind:'rock',rigid:true,radius:radius*1.54}
     if(clearance(r,o)<3.12)continue
     const height=Math.min(radius*2.16,station.y-p.y)
     w.obstacles.push(o)
     stones.push(boulder(p,radius,height,bluff,.739+bluff()*.35))
   }
   if(stones.length)geometry(parent,join(stones),rock,'Scree '+a)
   b.build(parent,'Parapet '+a)
 }
 for(let j=0;j<1880;j++){
   let s=mix(r.z2,r.z3-8,rand()),side=rand()<.7?1:-1
   grove.plant('Beach grass',w.ground(s,side*(6.126+rand()**1.6*9.1)),.31+rand()*.543)
   if(j%2===0)grove.plant('Lentisk',w.ground(s,side*(8.83+rand()**1.47*21.55)),.64+.98*rand())
 }
}
export function bridgeAndFences(pipe){
 const {w,scene,palette:m}=pipe,r=w.r,parent=group(scene,'Descent'),{span,bridge}=r
 let deck=new Batch(),a=bridge-span/2,z=bridge+span/2
 const oxide=m.paint('Adriatic bridge blue',0x465e62,.68,.65)
 for(let side of [-1,1]){
   guard(w,deck,m,a-6,z+6,side)
   strip(w,deck,m.stone,a-2,z+2,side,[[.15,-1.245,0],[1.45,-1.245,.56],[1.45,-.012,1],[.31,-.012,1.2]],2.56,1.12)
   strip(w,deck,m.cap,a-2,z+2,side,[[1.593,-.34,0],[1.594,-.012,.25],[1.243,-.012,.51]],1.97)
   function top(t,h=0){
     const s=mix(a,z,t),p=w.ground(s,side*(r.pose(s).w+1.258))
     return along(p,0,4*t*(1-t)*12.45+.012+h)
   }
   const arch=Array.from({length:31},(_,i)=>top(i/30))
   deck.tube(oxide,arch,.314,8,48)
   for(let t of [0,1]){
     const s=t?z:a
     let p=w.ground(s,side*6.73)
     oriented(deck,m.stone,p,0,-3.7,0,1.82,8.92,4.12)
     oriented(deck,m.cap,p,0,.81,0,1.92,.29,4.37)
     let anchor=w.ground(s,side*6.69)
     oriented(deck,m.stone,anchor,0,.835,0,1.52,3.33,1.834)
     oriented(deck,m.cap,anchor,0,2.525,0,1.72,.24,2.043)
     oriented(deck,m.glass,anchor,0,2.74,0,.79,.28,.892)
     record(w,anchor,'bridge abutment')
   }
   for(let j=1;j<20;j++){
     let t=j/20,s=mix(a,z,t),p=w.ground(s,side*(r.pose(s).w+1.258))
     deck.beam(m.rail,along(p,0,-.42),top(t),.045)
     deck.beam(oxide,along(p,0,-.473),along(p,0,.59),.108)
     deck.beam(m.rail,along(p,0,-1),along(p,-side*7,-1),.235)
     if(j%2===0&&side===1&&j>=4&&j<=16){
       let pt=top(t)
       const q=w.ground(s,-(r.pose(s).w+1.258))
       deck.beam(oxide,pt,along(q,0,4*t*(1-t)*12.45),.143)
       if(j<16){
         const v=t+.1,next=w.ground(mix(a,z,v),-6.958)
         deck.beam(m.rail,pt,along(next,0,4*v*(1-v)*12.45),.082)
       }
     }
   }
 }
 // Keep the carriageway free across the span. Supports are outside the
 // road envelope except below the structural deck.
 deck.build(parent,'Viaduct')
 for(let [u,v] of [[r.z4,a-6],[z+6,r.length-68]]){
   for(let start=u;start<v;start+=82){
     let b=new Batch(),end=Math.min(v,start+82)
     guard(w,b,m,start,end,-1)
     let last
     for(let s=start;s<=end;s+=2.15){
       let p=w.ground(s,r.pose(s).w+2.759)
       b.beam(m.wood,along(p,0,-.35),along(p,0,.816),.117,.081,5)
       if(last)for(let y of [.347,.702])b.beam(m.wood,along(p,0,y),along(last,0,y),.068)
       if(Math.abs(r.pose(s).k)>.012&&Math.floor(s/2)%6===0)chevron(w,b,m,s,-Math.sign(r.pose(s).k))
       last=p;record(w,p,'split rail')
     }
     b.build(parent,'Forest guard '+start)
   }
 }
}
