import {V,join,bar,surface} from './kit.js'
import {seed,mix,clamp} from './route.js'
import {botanical,radial} from './green.js'
const pi=Math.PI,tau=pi*2
// Branched, multi-tier crowns. Vertex normals point away from a cluster's
// interior so that adjacent alpha cutouts read as parts of one crown.
export function trees(grove){
 const pipe=grove.pipe,rand=seed(1715),lib=pipe.lib
 const bark=lib.pbr('Maritime bark','pine',0xccb199,1,0,.92)
 const moss=botanical(pipe,'Canopy','Spray',0x82935a,.13)
 const pine=botanical(pipe,'Umbrella pine','Needles',0x839573,.121)
 const cedar=botanical(pipe,'Cypress sprays','Needles',0x647866,.113)
 const olive=botanical(pipe,'Olive silver','Spray',0xa7b49b,.104)
 function crown(leaves,base,span,rise,count,angle=0,vertical=.67){
   for(let j=0;j<count;j++){
     let a=j*2.39996+angle,az=rand()*tau,tilt=vertical*(.5+.69*rand())
     let offset=span*(.13+rand()*.46)
     let w=span*(.739+rand()*.547),h=rise*(.68+rand()*.73)
     const center=base.clone().add(V(Math.sin(a)*offset,(rand()-.45)*rise*.78,Math.cos(a)*offset))
     const g=surface(1,1,(u,v)=>{
       let x=(u-.5)*w,z=(v-.5)*h*(1-tilt)*1.4
       return [center.x+x*Math.cos(az)+z*Math.sin(az),center.y+(v-.5)*h*tilt+(.5-u)*.26*w*Math.sin(az*3),center.z-x*Math.sin(az)+z*Math.cos(az),u,v]
     })
     leaves.push(radial(g,base,.36))
   }
 }
 for(let [name,h,mat] of [['Stone pine',9.8,pine],['Olive',5.43,olive],['Cypress',10.91,cedar],['Aleppo pine',11.7,moss]]){
    const isOlive=name==='Olive',narrow=name==='Cypress',umbrella=name==='Stone pine'
    const branches=[],leaves=[]
    const axis=t=>V(.374*Math.sin(t*3.69)+(isOlive?.353:0)*t*t,t*h,.283*Math.sin(t*5.18))
    let low=-.112
    for(let i=1;i<=6;i++){
      let x=i/6,max=isOlive?.468:narrow?.204:.315
      const part=bar(axis(low).toArray(),axis(x).toArray(),Math.max(.035,max*(1-low)),Math.max(.03,max*(1-x)),8)
      branches.push(part);low=x
    }
    let num=narrow?26:umbrella?14:isOlive?14:19
    for(let i=0;i<num;i++){
      const t=i/num,phase=i*2.39996
      let direction=V(Math.sin(phase),0,Math.cos(phase))
      let trunk=narrow?.118+t*.849:umbrella?.46+t*.483:isOlive?.209+t*.548:.215+t*.743
      let arm=narrow?.823*(1-.77*t*t):isOlive?2.31-.6*t:umbrella?3.76*(1-.53*t):3.19*(1-.68*t)
      let base=axis(trunk),fork=base.clone().addScaledVector(direction,arm*(.438+rand()*.143))
      fork.y+=narrow?.19:isOlive?.783:1.13
      const end=base.clone().addScaledVector(direction,arm*(rand()*.28+.774))
      end.y=narrow?fork.y+.48:umbrella?h*(.857+.208*t)+.27*rand():isOlive?h*(.617+.36*t)+rand()*.77:base.y+.62+rand()*.91
      branches.push(bar(base.toArray(),fork.toArray(),narrow?.042:.098,narrow?.034:.072,5),bar(fork.toArray(),end.toArray(),.067,.027,5))
      if(!narrow){
        const twig=end.clone().add(V(.65*Math.sin(phase+1.84),.364,.769*Math.cos(phase+1.84)))
        branches.push(bar(fork.toArray(),twig.toArray(),.046,.015,4))
        crown(leaves,twig,isOlive?1.76:2.31,1.35,4,phase)
      }
      const size=narrow?1.65-.721*t:isOlive?2.213:umbrella?3.443:3.183-.981*t
      crown(leaves,end,size,narrow?2.94-1.134*t:isOlive?2.71:umbrella?2.75:2.31,narrow?6:isOlive?11:12,phase,narrow?1.:umbrella?.56:.79)
    }
    crown(leaves,axis(1),narrow?.62:2.59,narrow?1.836:2.253,13,0,narrow?1:.89)
    grove.define(name,[[join(branches),bark],[join(leaves),mat]],'canopy')
 }
}
export function descent(grove){
 const {w}=grove.pipe,{r}=w,R=seed(54)
 for(let i=0;i<1410;i++){
   const s=mix(r.z4+3,r.length-58,R()),side=R()<.5?1:-1
   const d=10.34+Math.pow(R(),1.441)*82
   if(Math.abs(s-r.bridge)<r.span*.54&&d<25)continue
   let p=w.ground(s,d*side)
   let which=R()
   const name=which<.37?'Stone pine':which<.614?'Aleppo pine':which<.83?'Olive':which<.97?'Cypress':'Date palm'
   grove.plant(name,p,.64+R()*.634,R()*tau,.51)
 }
 for(let i=0;i<1020;i++){
   const s=mix(r.z4-6,r.length-61,R()),side=R()<.5?1:-1,d=side*(7.16+R()**2*30.1)
   if(Math.abs(s-r.bridge)<r.span*.52&&Math.abs(d)<11)continue
   for(let j=0;j<5;j++){
      let p=w.ground(s+R()*5.1,d+side*R()*4)
      grove.plant('Lentisk',p,.85+R()*1.06)
   }
 }
 for(let i=0;i<3166;i++){
   const s=mix(r.z4,r.length-64,R()),side=R()<.5?1:-1,d=side*(5.942+R()**2*8.61)
   if(Math.abs(s-r.bridge)<r.span*.57)continue
   for(let j=0;j<4;j++)grove.plant('Beach grass',w.ground(s+R()*2.719,d+side*R()*.951),.462+R()*.72)
 }
 for(let i=0;i<263;i++){
    const s=mix(r.z2-38,r.z3,R())
    const p=w.ground(s,9.73+R()**1.3*48)
    if(p.y<5||Math.abs(w.ray(p.x+.3,p.z)-w.ray(p.x-.3,p.z))>.75)continue
    grove.plant(R()<.5?'Cypress':R()<.64?'Olive':'Stone pine',p,.62+R()*.643)
 }
}
