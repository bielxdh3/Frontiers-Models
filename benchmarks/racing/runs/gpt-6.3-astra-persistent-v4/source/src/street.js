import {Batch,group,V} from './kit.js'
import {along,oriented,record} from './props.js'
import {seed,mix} from './route.js'
export function furniture(pipe,grove){
 const {w,palette:m}=pipe
 const r=w.r,R=seed(89158)
 const parent=group(pipe.scene,'Festa della costa')
 const terracotta=m.paint('Fired clay',0xd25a35,.85,.01)
 const blue=m.paint('Sea blue fabric',0x077e94,.94,0)
 const cloth=[m.orange,m.cream,blue,m.cream,terracotta]
 let b=new Batch()
 for(let i=0;i<9;i++){
    const s=r.z3+37+i*73.5
    let p=w.ground(s)
    const line=t=>along(p,(t-.5)*18.236,6.56-1.036*Math.sin(t*Math.PI),1.85*(t-.5))
    for(let e of [0,1]){
      let x=line(e),y=w.ray(x[0],x[2])
      b.beam(m.iron,[x[0],y-.3,x[2]],x,.046)
      record(w,{...p,x:x[0],y,z:x[2]},'festival post')
    }
    b.tube(m.iron,Array.from({length:16},(_,i)=>line(i/15)),.013,4,20)
    for(let j=1;j<=27;j++){
      let t=j/29,h=.34+.27*R(),flow=.18*R()
      b.patch(cloth[(j+i)%5],2,2,(u,v)=>{
        let a=line(t+.0186*v*(u-.5))
        return [a[0],a[1]-h*(1-v),a[2]+flow*(1-v)+.056*Math.sin(u*3.14)]
      })
      b.ball(m.glass,...line(t-.011),.036,.061,.036,5)
    }
 }
 b.build(parent,'Garlands')
 for(let start=r.z3;start<r.z4;start+=78){
   b=new Batch()
   for(let side of [-1,1]){
     for(let j=0;j<5;j++){
       let s=start+R()*78
       if(s>r.z4-4)continue
       let l=r.pose(s).w+2.933,p=w.ground(s,l*side)
       if(j===1){
         b.beam(m.iron,along(p,0,.031),along(p,0,.916),.242,.285)
         b.beam(m.rail,along(p,0,.918),along(p,0,.987),.308,.276)
         b.beam(m.rubber,along(p,0,.985),along(p,0,.99),.163)
         record(w,p,'bin')
       }else{
         let mat=R()<.75?terracotta:blue
         b.beam(mat,along(p,0,.061),along(p,0,.58),.216,.359,12)
         b.beam(mat,along(p,0,.566),along(p,0,.664),.393,.397,12)
         let q={...p,y:p.y+.494}
         // Small ornamental branches must start inside the planter.
         for(let i=0;i<19;i++){
           const a=R()*6.28,x=Math.cos(a)*.234,z=Math.sin(a)*.234,h=.359+R()*.48
           b.beam(m.iron,along(q,x*.56,.01,z*.56),along(q,x,h,z),.019,.009,4)
           b.ball(i%2?m.orange:m.cream,...along(q,x,h,z),.073,.064,.079,6)
         }
         record(w,p,'flower urn')
       }
     }
   }
   b.build(parent,'Street pots')
 }
}
