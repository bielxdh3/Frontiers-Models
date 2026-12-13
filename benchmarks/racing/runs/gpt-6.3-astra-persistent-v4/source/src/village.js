import * as T from 'three'
import {seed,clamp,mix,mod,smooth} from './route.js'
import {clearance,overlap} from './ground.js'
import {Batch,geometry,group,V,shade,flat,join} from './kit.js'
import {along,oriented,record,strip,letters} from './props.js'
const pi=Math.PI
const types=['Casa','Osteria','Loggia','Villa','Palazzo','Bottega']
const colors=[0xffd9b1,0xf1aa6c,0xffefda,0xc4d1c2,0xe8987e,0xb7d7de,0xf6be7e,0xffe5ad,0xf1f0e3,0xea7450,0xfff5db]
const tints=[0x16535a,0x294a44,0x385471,0x315f59,0x893c29,0x497175]
const arc=(p,a)=>({...p,h:p.h+a,rx:Math.cos(p.h+a),rz:Math.sin(p.h+a)})
function offset(p,x,y,z){
 let [a,b,c]=along(p,x,y,z)
 return {...p,x:a,y:b,z:c}
}
// A masonry builder that shares vertex buffers across every facade on a
// block. Units use local X for frontage and positive Z faces the street.
class Block {
 constructor(){this.batches=new Map()}
 quad(mat,tint,p,verts,u=1,v=1,repeat=1){
   if(!this.batches.has(mat))this.batches.set(mat,{positions:[],uv:[],color:[],index:[]})
   let b=this.batches.get(mat),i=b.positions.length/3
   let c=new T.Color(tint),a=c.r,d=c.g,e=c.b
   for(let [j,[x,y,z]] of verts.entries()){
     b.positions.push(p.x+p.rx*x-p.rz*z,p.y+y,p.z+p.rz*x+p.rx*z)
     const q=clamp(y*1.04,.39,1)
     b.color.push(a*q,d*q,e*q)
     b.uv.push((j===1||j===2?u:0)/repeat,(j>=2?v:0)/repeat)
   }
   b.index.push(i,i+1,i+2,i,i+2,i+3)
 }
 box(mat,tint,p,x,y,z,w,h,d,tile=2.625,sides=6){
   const a=x-w/2,b=x+w/2,c=y-h/2,f=y+h/2,g=z-d/2,k=z+d/2
   this.quad(mat,tint,p,[[a,c,k],[b,c,k],[b,f,k],[a,f,k]],w,h,tile)
   if(sides===1)return
   this.quad(mat,tint,p,[[b,c,k],[b,c,g],[b,f,g],[b,f,k]],d,h,tile)
   this.quad(mat,tint,p,[[a,c,g],[a,c,k],[a,f,k],[a,f,g]],d,h,tile)
   this.quad(mat,tint,p,[[a,f,k],[b,f,k],[b,f,g],[a,f,g]],w,d,tile)
   if(sides===4)return
   this.quad(mat,tint,p,[[b,c,g],[a,c,g],[a,f,g],[b,f,g]],w,h,tile)
   this.quad(mat,tint,p,[[a,c,g],[b,c,g],[b,c,k],[a,c,k]],w,d,tile)
 }
 finish(parent,label){
   for(let [mat,b] of this.batches){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(b.positions,3))
     g.setAttribute('color',new T.Float32BufferAttribute(b.color,3))
     g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
     g.setIndex(b.index);g.computeVertexNormals();g.computeBoundingSphere()
     let mesh=geometry(parent,g,mat,label+' '+mat.name)
     if(mat.userData.windows)mesh.castShadow=false
   }
 }
}
function urbanPalette(pipe){
 const m=pipe.lib.pbr
 const opts={vertexColors:true,side:T.DoubleSide}
 let plaster=m('Limewash','stucco',0xffffff,1,0,.545,opts)
 plaster.color.multiplyScalar(2.16)
 let facade=m('Coursed stone','facade',0xffffff,1,0,1,opts)
 facade.color.multiplyScalar(1.77)
 const tile=m('Barrel tiles','roof',0xffffff,.93,0,.91,opts)
 tile.color.multiplyScalar(1.84)
 const trim=m('Window surrounds','curb',0xffffff,.93,0,.51,opts)
 trim.color.multiplyScalar(2.91)
 const wood=m('Shutters','planks',0xffffff,.91,0,.24,opts)
 wood.color.multiplyScalar(3.56)
 let glass=m('Amber rooms','hide',0x628397,.36,.41,.01,opts)
 glass.userData.windows=true
 shade(glass,s=>{
    s.uniforms.dusk=pipe.u.night
    s.fragmentShader='uniform float dusk;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight=mix(outgoingLight*.46+vec3(.009,.013,.018),vColor.rgb*vec3(2.4,1.43,.516),dusk);
    #include <opaque_fragment>
    `)
 },'window glow')
 return {plaster,facade,tile,wood,trim,glass}
}
function unit(w,p,side,front,depth,kind,tier,id){
 const o={...arc(p,side*pi/2),id:'unit-'+id,rigid:true,kind:'building',radius:0,foundation:true,archetype:kind,tier,side,hx:front/2+.342,hz:depth/2+.35,front,depth}
 if(!Number.isFinite(p.y)||p.y<2||clearance(w.r,o)<3.13||w.buildings.some(a=>overlap(a,o,.12)))return null
 let high=-Infinity,low=Infinity,entrance=-Infinity
 for(let i=0;i<=5;i++)for(let j=0;j<=5;j++){
   let q=offset(o,front*(i/5-.5),0,depth*(j/5-.5))
   let h=w.ray(q.x,q.z)
   high=Math.max(high,h);low=Math.min(low,h)
   if(j===5)entrance=Math.max(entrance,h)
 }
 if(!Number.isFinite(low)||high-low>8.5)return null
 o.y=Math.max(entrance+.17,high-.16)
 o.low=low-.295
 w.obstacles.push(o);w.buildings.push(o)
 return o
}
const stoneTint=0xf4e7d6
function roof(block,detail,p,m,height,tint,near){
 let {front:f,depth:d}=p
 const a=f/2+.316,b=d/2+.363,rise=.222*d,y=height+.144
 block.box(m.trim,0xe3cdaf,p,0,y-.097,0,f+.38,.246,d+.46)
 block.box(m.trim,0xeadbc6,p,0,y+.036,0,f+.622,.136,d+.666)
 for(let t of [-1,1]){
   let verts=[[-a,y,t*b],[a,y,t*b],[a,y+rise,0],[-a,y+rise,0]]
   if(t<0)verts.reverse()
   block.quad(m.tile,tint,p,verts,f,b*1.094,2.58)
   let q=arc(offset(p,t*f/2,0,0),-t*pi/2)
   block.quad(m.plaster,0xf6dabc,q,[[-d/2,y,0],[d/2,y,0],[0,y+rise,0],[0,y+rise,0]],d,rise,3)
   if(near){
     for(let n=-a+.1;n<a;n+=.533)block.box(m.wood,0x9c714a,p,n,height-.136,t*(d/2+.124),.117,.178,.32)
     detail.beam(m.cap||m.common.cap,along(p,a*t,y,b),along(p,a*t,y+rise,0),.069,.069,5)
     detail.beam(m.common.cap,along(p,a*t,y,-b),along(p,a*t,y+rise,0),.069,.069,5)
   }
 }
 block.box(m.tile,tint,p,0,y+rise,.012,2*a,.166,.198)
 const x=f*.341
 block.box(m.facade,0xe3c29b,p,x,y+rise*.61,-.84,.76,rise+.793,.58)
 block.box(m.trim,stoneTint,p,x,y+rise*1.11+.432,-.84,.922,.19,.734)
 block.box(m.wood,0x3c2d23,p,x,y+rise*1.11+.54,-.84,.576,.083,.34)
}
function shopfront(block,detail,m,p,rand){
 const f=p.front,d=p.depth,kind=types.indexOf(p.archetype),near=p.tier===0
 const shop=kind===1||kind===5,palace=kind===4
 const rows=palace||kind===2||rand()>.68?3:2
 const floors=rows*3.076,tint=colors[Math.floor(rand()*colors.length)],shutter=tints[Math.floor(rand()*tints.length)]
 const main=kind===3||kind===0&&rand()>.5?m.facade:m.plaster
 p.stories=rows
 const baseTint=main===m.facade?0xe5cab2:tint
 block.box(m.facade,0xd9c6a7,p,0,(p.low-p.y)/2-.05,0,f+.175,p.y-p.low+.11,d+.197)
 const wall=.203
 block.box(main,baseTint,p,0,floors/2,-wall*.51,f-.01,floors,d-wall)
 block.box(m.trim,stoneTint,p,0,.105,0,f+.19,.21,d+.24)
 for(let s of [-1,1])block.box(m.trim,stoneTint,p,s*(f*.5-.162),floors/2,d/2-.026,.298,floors,.207)
 if(palace||kind===2)block.box(m.trim,stoneTint,p,0,3.09,0,f+.249,.189,d+.243)
 const cols=Math.max(2,Math.round(f/3.178)),door=Math.floor(rand()*cols)
 let spacing=(f-.722)/cols
 const z=d/2
 const box=(mat,t,x,y,a,w,h,l,n=4)=>block.box(mat,t,p,x,y,z+a,w,h,l,2.06,n)
 for(let j=0;j<rows;j++){
   let y=j*3.076
   for(let i=0;i<cols;i++){
     let x=spacing*(i-(cols-1)*.5),isDoor=j===0&&i===door
     let start=isDoor?.01:y+(j===0&&shop?.44:.835),end=y+(isDoor?2.308:2.391)
     let width=isDoor?1.24:j===0&&shop?spacing-.46:palace?1.31:1.046
     const h=end-start,mid=(end+start)/2
     if(start>y)box(main,baseTint,x,(y+start)/2,-.097,spacing,start-y,.194)
     box(main,baseTint,x,(end+y+3.076)/2,-.097,spacing,y+3.076-end,.194)
     for(let side of [-1,1]){
       box(main,baseTint,x+side*(spacing+width)/4,mid,-.097,(spacing-width)/2,h,.194)
       box(m.trim,stoneTint,x+side*(width*.5+.035),mid,.006,.117,h+.177,.117)
     }
     box(m.trim,stoneTint,x,end+.073,.034,width+.273,.142,.228)
     if(isDoor){
       box(m.wood,shutter,x,mid,-.116,width,h,.09)
       for(let side of [-1,1]){
         box(m.trim,0x97734e,x+side*.275,mid-.13,-.048,.453,1.577,.048)
         box(m.wood,shutter,x+side*.275,mid-.13,-.017,.375,1.459,.041)
         box(m.glass,0xffc98d,x+side*.266,2.089,-.067,.411,.27,.038,1)
       }
       box(m.trim,0xe1ae55,x-.074,.954,.025,.083,.135,.071)
       let q=offset(p,x,0,z+.577),h0=wFloor(p,q)
       let total=Math.max(.152,p.y-h0)
       const steps=Math.ceil(total/.186)
       for(let n=0;n<steps;n++)box(m.trim,0xc6b49b,x,-total*.5-n*total/steps,.154+n*.186,width+.466,total+.04,.422)
       p.door={x:q.x,y:p.y,z:q.z}
     }else{
       let lit=rand()>.49
       let color=lit?[0xffd9a1,0xc6b091,0xffb35e,0x967b68][Math.floor(rand()*4)]:0x181e29
       box(m.glass,color,x,mid,-.111,width,h,.088,1)
       box(m.wood,0xe0d7b5,x,mid,-.035,.053,h,.091)
       box(m.wood,0xe8e0cf,x,mid+.12,-.022,width,.056,.096)
       box(m.trim,stoneTint,x,start-.052,.049,width+.329,.124,.297)
       if(j||!shop)for(let side of [-1,1]){
         const sw=Math.min(.409,(spacing-width)*.31),cx=x+side*(width*.5+.172+sw*.5)
         box(m.wood,shutter,cx,mid,.069,sw,h+.034,.095)
         if(near)for(let t=0;t<6;t++)box(m.wood,shutter,cx,start+.132+t*.234,.13,sw*.863,.041,.069,1)
       }
       if(j&&((kind===2&&i%2===0)||kind===3&&i===0||kind===4||rand()<.13)){
         const span=width+.636
         box(m.trim,stoneTint,x,start-.21,.388,span,.19,.916)
         box(m.wood,0x293536,x,start+.526,.845,span,.064,.061)
         for(let n=0;n<=8;n++)box(m.wood,0x142d34,x+span*(n/8-.5),start+.187,.845,.035,.695,.036)
         for(let s of [-1,1])box(m.wood,0x273636,x+s*span*.48,start+.526,.462,.05,.064,.791)
       }else if(!j&&near&&!shop){
         box(m.tile,0xcd7652,x,start+.046,.132,width*.83,.223,.35)
         for(let n=0;n<5;n++)detail.ball(n%2?m.common.orange:m.common.cream,...along(p,x+(n-2)*.148,start+.221,z+.13),.121,.098,.103,6)
       }
     }
   }
 }
 for(let side of [-1,1]){
   const q=arc(offset(p,side*f*.5,0,0),-side*pi*.5)
   for(let j=0;j<rows;j++)for(let i=0;i<3;i++){
     let x=(i-1)*d*.284,y=1.631+j*3.076
     block.box(m.trim,stoneTint,q,x,y,.045,1.361,1.762,.116)
     block.box(m.glass,rand()<.49?0x202433:0xb49262,q,x,y,.112,1.143,1.568,.033,2,1)
     block.box(m.wood,shutter,q,x,y,.149,.062,1.626,.058,2,1)
     block.box(m.wood,shutter,q,x,y,.149,1.16,.062,.058,2,1)
   }
   if(near)detail.beam(m.common.iron,along(p,side*(f/2-.15),-.12,z+.173),along(p,side*(f/2-.15),floors,z+.173),.046)
 }
 if(shop){
   const n=Math.ceil(f/.478)
   for(let j=0;j<n;j++){
      let x=mix(-.454*f,.454*f,j/n),b=x+.908*f/n
      let color=j%2?0xffefda:kind===1?0xec4421:0x37665d
      block.quad(m.plaster,color,p,[[x,2.399,z+1.52],[b,2.399,z+1.52],[b,2.834,z],[x,2.834,z]],.4,1.64)
      box(m.plaster,color,(x+b)/2,2.309,1.514,b-x,.204,.042,1)
   }
   box(m.wood,shutter,0,3.071,.212,f*.65,.587,.179)
   letters(detail,m.common.cream,p,kind===1?'PORTO':'CASA',0,3.069,z+.333,.383)
 }
 roof(block,detail,p,m,floors,[0xffeee2,0xf7b498,0xd18e71][Math.floor(rand()*3)],near)
}
function wFloor(p,q){return p.height(q.x,q.z)}
function landmark(block,b,m,p,pipe){
 const {front:f,depth:d}=p,base=10.44,z=d/2
 block.box(m.facade,0xe1c099,p,0,(p.low-p.y)/2,0,f+.26,p.y-p.low+.1,d+.21)
 block.box(m.plaster,0xffdb99,p,0,base/2,0,f,base,d)
 for(let s of [-1,1]){
  for(let x of [f/2-.42,2.87]){
    block.box(m.trim,0xe8bc86,p,x*s,base*.5,z+.108,.529,base,.41)
    block.box(m.trim,stoneTint,p,x*s,.535,z+.203,.893,1.26,.71)
    block.box(m.trim,stoneTint,p,x*s,base-.243,z+.205,.886,.495,.69)
  }
 }
 block.box(m.wood,0x784b38,p,0,1.827,z+.11,3.24,3.651,.17)
 for(let s of [-1,1]){
    block.box(m.trim,stoneTint,p,s*1.672,1.865,z+.266,.347,3.716,.324)
    block.box(m.wood,0x3c261b,p,s*.753,1.595,z+.254,1.246,2.564,.129)
 }
 for(let j=0;j<4;j++)block.box(m.trim,stoneTint,p,0,-.113-.12*j,z+.443+.446*j,5.1+j*.64,1.88,1.062)
 const path=Array.from({length:29},(_,i)=>along(p,1.68*Math.cos(pi*i/28),3.691+1.68*Math.sin(pi*i/28),z+.36))
 b.tube(m.common.cap,path,.18,9,32)
 b.beam(m.common.iron,along(p,0,3.672,z+.056),along(p,0,3.672,z+.144),1.582,1.57,36)
 b.beam(m.common.iron,along(p,0,7.643,z+.073),along(p,0,7.643,z+.187),1.347,1.351,36)
 for(let j=0;j<12;j++){
   let a=pi*j/6
   b.beam(m.common.cap,along(p,0,7.643,z+.23),along(p,1.361*Math.cos(a),7.643+1.36*Math.sin(a),z+.23),.054)
 }
 b.tube(m.common.cap,Array.from({length:25},(_,j)=>along(p,1.37*Math.cos(j*pi/12),7.643+1.37*Math.sin(j*pi/12),z+.256)),.124,8,32)
 roof(block,b,p,m,base,0xe9ab8a,true)
 const tower=offset(p,-f/2+2.02,0,z-2)
 block.box(m.facade,0xffdec1,tower,0,8.195,0,4.178,16.39,4.23)
 for(let y of [10.481,15.86,16.344,21.279,21.64])block.box(m.trim,stoneTint,tower,0,y,0,4.694,.314,4.735)
 for(let a of [-1,1])for(let c of [-1,1]){
   block.box(m.plaster,0xffddaa,tower,a*1.739,18.794,c*1.739,.77,4.7,.77)
   block.box(m.trim,stoneTint,tower,a*1.739,20.795,c*1.739,.914,.395,.914)
 }
 b.beam(m.common.iron,along(tower,0,18.115),along(tower,0,20.158),1.024,.378,20)
 b.beam(m.common.glass,along(tower,0,17.926),along(tower,0,18.155),1.131,1.114,20)
 for(let s of [-1,1]){
   b.beam(m.common.cream,along(tower,s*2.064,13.513,0),along(tower,s*2.174,13.513,0),1.124,1.124,30)
   b.beam(m.common.iron,along(tower,s*2.185,13.513,0),along(tower,s*2.185,14.37,.34),.07)
   b.beam(m.common.iron,along(tower,s*2.185,13.513,0),along(tower,s*2.185,13.333,-.65),.07)
 }
 for(let j=0;j<4;j++){
   let q=arc(tower,j*pi*.5)
   block.quad(m.tile,0xfed2bf,q,[[-2.374,21.793,2.374],[2.374,21.793,2.374],[0,27.111,0],[0,27.111,0]],4.75,5.77,2.55)
 }
 b.beam(m.common.rail,along(tower,0,26.924),along(tower,0,29.262),.096)
 b.beam(m.common.rail,along(tower,-.784,28.426),along(tower,.784,28.426),.096)
 pipe.lamps.push({...tower,y:tower.y+18.67,type:'tower'})
 pipe.tower=tower
}
function pavement(pipe,parent,grove,plaza){
 const {w,palette:m}=pipe,r=w.r
 const cobble=pipe.lib.pbr('Setts','cobble',0xffffff,.922,0,.67,{side:T.DoubleSide})
 cobble.color.multiplyScalar(1.68)
 for(let a=r.z3-1;a<r.z4;a+=68){
   let b=new Batch(),end=Math.min(a+68,r.z4)
   for(let side of [-1,1]){
     strip(w,b,m.cap,a,end,side,[[.066,-.014,0],[.193,.028,.16],[.421,.031,.41],[.421,.009,.44]],1.533,1.1)
     let pathEnd=3.83
     strip(w,b,cobble,a,end,side,[[.399,.016,0],[1.38,.021,.41],[2.44,.069,.79],[pathEnd,.114,1.39]],2.338,1.048)
     for(let s=a+1.42;s<end;s+=3.987){
       let p=w.ground(s,side*(r.pose(s).w+1.863))
       b.beam(m.iron,along(p,0,.007),along(p,0,.704),.06,.043,7)
       b.beam(m.cream,along(p,0,.61),along(p,0,.656),.049,.049,7)
       record(w,p,'bollard')
     }
   }
   b.build(parent,'Paving')
 }
 const b=new Batch()
 for(let j=0,s=r.z3-3;s<r.z4;s+=14.5,j++){
   const side=j%2?1:-1
   let p=w.ground(s,side*(r.pose(s).w+2.73))
   record(w,p,'streetlight')
   const arm=(a,y)=>along(p,-side*a,y)
   b.beam(m.iron,arm(0,-.13),arm(0,5.64),.092,.048,9)
   b.beam(m.iron,arm(0,-.16),arm(0,.835),.166,.14,8)
   b.tube(m.iron,[arm(0,4.77),arm(.28,5.32),arm(1.127,5.97),arm(1.957,5.929),arm(2.241,5.64)],.05,7,12)
   b.beam(m.iron,arm(2.242,5.365),arm(2.242,5.688),.416,.076,10)
   b.ball(m.glass,...arm(2.24,5.351),.292,.151,.293,12)
   pipe.lamps.push({...p,x:arm(2.24,5.291)[0],z:arm(2.24,5.291)[2],y:p.y+5.291,type:'village'})
 }
 for(let s of [r.z3+79,r.z3+332,r.z3+505,plaza]){
    let half=s===plaza?25:3.88
    for(let side of [-1,1]){
      if(s===plaza&&side===1)continue
      const d=side>0?1:-1,n=s===plaza?13.24:29.37
      b.patch(cobble,Math.ceil(half*2),Math.ceil(n),(u,v)=>{
        const a=s+(u-.5)*half*2
        let p=w.ground(a,d*(r.pose(a).w+3.73+n*v))
        return [p.x,p.y+.114,p.z,u*half*.779,v*n*.464]
      },side>0)
    }
 }
 for(let s of [plaza-19,plaza-12,plaza+12,plaza+19]){
    let p=w.ground(s,-12.271)
    grove.plant('Olive',p,1.1)
    b.beam(m.stone,along(p,0,-.57),along(p,0,.448),1.15,1.065,12)
    b.beam(m.cap,along(p,0,.443),along(p,0,.572),1.191,1.176,12)
    let q=w.ground(s,-9.678)
    for(let i=0;i<3;i++)oriented(b,m.wood,q,-.21+i*.17,.611,0,.146,.059,1.98)
    for(let j of [-1,1])oriented(b,m.iron,q,-.09,.312,.817*j,.495,.592,.079)
    oriented(b,m.wood,q,-.254,.914,0,.048,.225,1.916)
    record(w,q,'piazza bench')
 }
 b.build(parent,'Square and lights')
}
export function village(pipe,grove){
 const w=pipe.w,r=w.r,parent=group(pipe.scene,'Borgo'),rand=seed(44),m=urbanPalette(pipe)
 m.common=pipe.palette
 const plaza=r.z3+216,alley=[r.z3+79,r.z3+332,r.z3+505]
 const church=unit(w,w.ground(plaza,-24.91),-1,15.68,13.27,'Campanile',1,0)
 if(!church)throw Error('Landmark site blocked')
 let b=new Batch(),block=new Block()
 landmark(block,b,m,church,pipe)
 b.build(parent,'Campanile fittings');block.finish(parent,'San Mauro')
 pipe.square=plaza
 for(let tier=0;tier<3;tier++)for(let side of [-1,1]){
   let s=r.z3+4.798+rand()*3
   while(s<r.z4-3){
     const f=7.86+rand()*5.1,d=6.45+rand()*3.39,kind=types[Math.floor(rand()*types.length)]
     const offset=r.pose(s).w+4.13+d/2+tier*13.92+rand()*(tier?3.42:1.05)
     if(!(side<0&&Math.abs(s-plaza)<31&&tier<2)&&!alley.some(q=>Math.abs(s-q)<4.09+f*.5)){
       const p=w.ground(s,side*offset)
       const o=unit(w,p,side,f,d,kind,tier,w.buildings.length)
       if(o)s+=f*.53
     }
     s+=f*.52+1.21+rand()*1.75
   }
 }
 const blocks=new Map()
 for(let p of w.buildings){
   if(p===church)continue
   const name='Ward '+Math.floor((p.s-r.z3)/65)+' / '+(p.tier?'hillside':'street')
   if(!blocks.has(name))blocks.set(name,{block:new Block(),detail:new Batch()})
   const {block,detail}=blocks.get(name)
   p.height=w.ray;shopfront(block,detail,m,p,rand);delete p.height
 }
 for(let [name,{block,detail}] of blocks){
    block.finish(parent,name);detail.build(parent,name+' fitting')
 }
 pavement(pipe,parent,grove,plaza)
 for(let s=r.z3+8;s<r.z4;s+=7.1)for(let side of [-1,1]){
   const p=w.ground(s,side*(10.264+rand()*32))
   grove.plant(rand()<.37?'Olive':'Cypress',p,.724+.47*rand())
 }
 parent.userData={archetypes:[...new Set(w.buildings.map(p=>p.archetype))],count:w.buildings.length}
 pipe.windows=m.glass
}
