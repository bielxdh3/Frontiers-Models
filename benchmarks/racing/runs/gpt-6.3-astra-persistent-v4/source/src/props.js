import * as T from 'three'
import {Batch,group,geometry,V,shade,flat,surface} from './kit.js'
import {seed,mod,clamp,mix,smooth} from './route.js'
const pi=Math.PI
export function palette(pipe){
 const m=pipe.lib.pbr
 const paint=(name,color,rough=.69,metal=.36)=>{
   let a=m(name,'hide',color,rough,metal,.047,{side:T.DoubleSide})
   a.color.multiplyScalar(2.56);return a
 }
 const stone=m('Coastal masonry','stone',0xf3eee3,1,0,1.02,{side:T.DoubleSide})
 stone.color.multiplyScalar(1.18)
 const cap=m('Limestone header','curb',0xd9dae0,.98,0,.6,{side:T.DoubleSide})
 const iron=paint('Enamel teal',0x0b2430),rail=paint('Galvanized steel',0xa5aaad,.54,.66)
 const orange=paint('Vermilion',0xf3310c,.88,.09),cream=paint('Ivory print',0xfcf2d9,.88,.12)
 const wood=m('Untreated timber','planks',0xfff1dc,.89,0,.69,{side:T.DoubleSide})
 const rubber=m('Rubber cap','rubber')
 const glass=flat('Luminaire',0xffe8ad,1.31)
 const bright=flat('Gantry letters',0xfff3dd,1.72),marker=flat('Reflective amber',0xff9809,1.26)
 return {paint,stone,cap,iron,rail,orange,cream,wood,rubber,glass,bright,marker}
}
export function record(w,p,kind,extra={}){
 const item={...p,id:kind+w.props.length,kind,...extra}
 w.props.push(item)
 return item
}
export function obstacle(w,p,kind,radius=.18){
 const item=record(w,p,kind,{rigid:true,radius})
 w.obstacles.push(item)
 return item
}
export const along=(p,l,h=0,z=0)=>[p.x+p.rx*l-p.rz*z,p.y+h,p.z+p.rz*l+p.rx*z]
export function placed(g,p){
 return g.rotateY(-p.h).translate(p.x,p.y,p.z)
}
export function oriented(b,mat,p,x,y,z,a,h,d,r=0){
 return b.box(mat,...along(p,x,y,z),a,h,d,r,[0,-p.h,0])
}
// Extrude a profile along the surveyed boundary. The curb and rail follow
// grade, width and crossfall even at the approach to a bridge.
export function strip(w,b,mat,s0,s1,side,profile,repeat=2,steps=1.75){
 const n=Math.ceil((s1-s0)/steps),rows=[]
 for(let i=0;i<=n;i++){
   const s=mix(s0,s1,i/n),width=w.r.pose(s).w
   rows.push(profile.map(([a,h,t])=>{
     const p=w.ground(s,side*(width+a))
     return [p.x,p.y+h,p.z,s/repeat,t]
   }))
 }
 for(let j=0;j<profile.length-1;j++){
   b.patch(mat,n,1,(u,v,i,k)=>rows[i][j+k],side<0)
 }
}
const font={A:'064086 2464',B:'060070818372037475768606',C:'8170100105167685',D:'06006081856606',E:'80000686 0353',F:'800006 0353',G:'8101700606868343',H:'0006 8086 0383',I:'000680 8606',L:'000686',M:'0600438086',N:'06008680',O:'107081857616050110',P:'06007081827303',R:'06007081827303 4386',S:'81100102137384857606',T:'0080 4046',U:'000516768580',V:'004680',X:'0086 0680',Z:'00800686',"'":'3022'}
// A compact cut-metal alphabet, in local X/Y with +Z facing the approach.
export function letters(b,mat,p,text,x,y,z,h,aspect=.68){
 const step=h*aspect*1.36
 for(let [i,ch] of [...text].entries()){
   const lines=font[ch]
   if(!lines)continue
   for(let line of lines.split(' ')){
     let prev
     for(let j=0;j+1<line.length;j+=2){
       let a=+line[j]/8-.5,c=.5-line[j+1]/6
       let point=along(p,x+step*(i-(text.length-1)/2)+a*h*aspect,y+c*h,z)
       if(prev)b.beam(mat,prev,point,.055*h,.055*h,6)
       prev=point
     }
   }
 }
}
function gantry(pipe,m){
 let {w}=pipe,p=w.ground(w.r.cfg.finish),b=new Batch(),parent=group(pipe.scene,'Grid arch')
 record(w,p,'gantry')
 for(let s of [-1,1]){
   const q=w.ground(p.s,9.68*s)
   obstacle(w,q,'mast',.55)
   oriented(b,m.cap,q,0,.383,0,1.18,1.23,1.58,.062)
   for(let t of [-1,1]){
     for(let x of [-.347,.347])b.beam(m.iron,along(q,x,.25,t*.48),along(q,x,7.4,t*.48),.091,.091,8)
     for(let i=0;i<8;i++){
       let a=(i%2?1:-1)*.345
       b.beam(m.rail,along(q,a,.79+.81*i,t*.48),along(q,-a,.79+.81*(i+1),t*.48),.043)
     }
     b.beam(m.iron,along(q,0,3.64,t*.44),along(p,s*6.35,6.37,t*.44),.092)
     oriented(b,m.orange,q,0,2.7,t*.525,.696,3.68,.082,.03)
     for(let i=0;i<4;i++)oriented(b,m.cream,q,0,1.33+.88*i,t*.579,.713,.115,.037)
   }
 }
 for(let a of [-1,1]){
  for(let y of [5.81,7.25])b.beam(m.iron,along(p,-10.22,y,a*.522),along(p,10.22,y,a*.522),.113)
  for(let j=0;j<22;j++){
   let x=(j-11)*.927
   b.beam(m.rail,along(p,x,5.86,a*.512),along(p,x+.91,7.26,a*.512),.049)
  }
  oriented(b,m.iron,p,0,6.552,a*.599,15.6,1.48,.12,.053)
  oriented(b,m.orange,p,0,5.835,a*.632,15.7,.137,.184)
  for(let s of [-1,1]){
    oriented(b,m.orange,p,s*6.19,6.584,a*.68,3.18,1.349,.092)
    for(let j=0;j<5;j++){
     let x=s*(5.08+j*.52)
     b.beam(m.cream,along(p,x-.26,5.989,a*.743),along(p,x+.26,7.175,a*.743),.093)
    }
    for(let j=0;j<3;j++){
      oriented(b,m.iron,p,s*(6.35+j*.67),7.664,a*.412,.604,.466,.31,.047)
      oriented(b,m.glass,p,s*(6.35+j*.67),7.666,a*.594,.536,.344,.034)
    }
  }
 }
 letters(b,m.bright,p,"CALA D'ORO",0,6.61,.694,.851)
 oriented(b,m.iron,p,0,5.48,0,3.51,.615,.585,.06)
 for(let i=0;i<5;i++){
   b.beam(m.rubber,along(p,(i-2)*.64,5.484,.25),along(p,(i-2)*.64,5.484,.488),.236)
   b.beam(m.marker,along(p,(i-2)*.64,5.484,.488),along(p,(i-2)*.64,5.484,.508),.183)
 }
 b.build(parent,'Grid')
 pipe.lamps??=[]
 for(let s of [-1,1])pipe.lamps.push({...p,x:p.x+s*6,y:p.y+7.61,type:'grid'})
}
function pennant(b,m,p,side,flip){
 const y=5.16
 b.beam(m.rail,along(p,0,-.25),along(p,0,y),.046,.028)
 b.ball(m.rail,...along(p,0,y),.054,.054,.054,8)
 const fn=(u,v)=>{
   let x=side*(.13+.91*u*(1-.37*v*v))
   return [...along(p,x,y-3.82+v*(3.76-.274*u**3),.268*Math.sin(v*5+u*1.472)*u+.312*u),u,v]
 }
 b.patch(flip?m.orange:m.iron,5,12,fn,side>0)
 for(let i=0;i<3;i++){
    let line=t=>fn(.097+.79*t,.42+.117*i+.112*t)
    let pts=Array.from({length:6},(_,j)=>line(j/5))
    b.tube(m.cream,pts,.049,5,8)
 }
}
function seafront(pipe,m){
 const w=pipe.w,r=w.r,R=seed(2382)
 const groupEdge=group(pipe.scene,'Waterfront')
 for(let start=-68;start<r.z2;start+=74){
   let end=Math.min(r.z2,start+74),b=new Batch()
   strip(w,b,m.stone,start,end,-1,[[1.22,-.31,0],[1.22,.52,.56],[1.664,.52,.89],[1.664,-.52,0]],1.9)
   strip(w,b,m.cap,start,end,-1,[[1.185,.49,0],[1.185,.624,.15],[1.729,.624,.75],[1.729,.491,.89]],1.44)
   for(let s=start;s<end;s+=3.46){
     let p=w.ground(s,-r.pose(s).w-1.435)
     oriented(b,m.cap,p,0,.27,0,.526,.917,.39)
     oriented(b,m.stone,p,0,.764,0,.573,.116,.466)
     oriented(b,m.marker,p,.265,.533,0,.023,.16,.084)
     record(w,p,'wall post')
   }
   const n=Math.ceil((end-start)/17)
   for(let i=0;i<n;i++){
     const s=mix(start,end,(i+.34)/n)
     for(let side of [-1,1]){
       let p=w.ground(s,side*(r.pose(s).w+(side<0?1.43:3.54)))
       if(s<145&&Math.abs(s-10)>3.6){
        pennant(b,m,p,side,i%2);record(w,p,'race flag')
       }
     }
   }
   // A sand fence on the inner verge and a windbreak further down the beach.
   for(let side of [-1,1]){
     let last
     for(let s=start;s<end;s+=side<0?.668:1.68){
        const d=r.pose(s).w+(side<0?9+.072*(s%47)+1.19*Math.sin(s*.176):2.8)
        let p=w.ground(s,d*side),h=.817+R()*.27
        if(side<0&&Math.sin(s*.094)<-.371){last=null;continue}
        b.beam(m.wood,along(p,0,-.21),along(p,(R()-.5)*.126,h),.069,.046,5)
        if(last)for(let y of [.294,.71])b.beam(side>0?m.wood:m.iron,along(p,0,y),along(last,0,y),side>0?.062:.012)
        last=p
        record(w,p,'dune fence')
     }
   }
   // Erosion-control posts, utility crossarms, insulators and sagging cable.
   let prev
   for(let s=start;s<=end+.05;s+=(end-start)/2){
     const p=w.ground(s,r.pose(s).w+5.41)
     if(s<end-.01||end===r.z2){
       obstacle(w,p,'service pole',.26)
       b.beam(m.wood,along(p,0,-.41),along(p,0,8.72),.151,.103)
       oriented(b,m.wood,p,0,8.213,0,2.43,.17,.18)
       for(let i of [-1,1]){
        b.beam(m.rail,along(p,0,7.34),along(p,i*.786,8.16),.032)
        b.beam(m.cream,along(p,i*.983,8.28),along(p,i*.983,8.51),.087)
       }
     }
     if(prev)for(let i of [-1,1]){
       let a=along(prev,i*.983,8.488),c=along(p,i*.983,8.488)
       b.tube(m.iron,Array.from({length:7},(_,j)=>[mix(a[0],c[0],j/6),mix(a[1],c[1],j/6)-.85*Math.sin(pi*j/6),mix(a[2],c[2],j/6)]),.016,4,10)
     }
     prev=p
   }
   b.build(groupEdge,'Coast '+start)
 }
}
export function coastProps(pipe){
 pipe.palette=palette(pipe)
 gantry(pipe,pipe.palette);seafront(pipe,pipe.palette)
}
