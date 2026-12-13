import * as T from 'three'
import {surface,shade,join,V,group,bar,ellipsoid} from './kit.js'
import {clearance,overlap} from './ground.js'
import {seed,mix,clamp,smooth} from './route.js'
const tau=Math.PI*2
// Each species shares GPU geometry but has a seeded range of scale, tint
// and rotation. Instances are grouped geographically for frustum culling.
export class Grove {
 constructor(pipe){
   this.pipe=pipe
   this.root=group(pipe.scene,'Botanical layers')
   this.catalog=new Map();this.cells=new Map()
   this.counts={}
   this.seed=seed(pipe.w.r.cfg.seed+1803)
 }
 define(name,groups,stratum){
   this.catalog.set(name,{groups,stratum})
 }
 plant(name,p,size=1,yaw=this.seed()*tau,radius=.28){
    const {w}=this.pipe
    if(!Number.isFinite(p.y)||p.y<.18)return false
    const {stratum}=this.catalog.get(name)
    let rigid=stratum==='canopy'
    const o={...p,id:name+w.obstacles.length,kind:name,rigid,radius:radius*size}
    if(rigid&&(clearance(w.r,o)<3.01||w.buildings.some(b=>{
       let x=o.x-b.x,z=o.z-b.z
       return Math.abs(x*b.rx+z*b.rz)<b.hx+size&&Math.abs(z*b.rx-x*b.rz)<b.hz+size
    })))return false
    if(Math.abs(p.s-w.r.bridge)<w.r.span*.5+2&&Math.abs(p.l)<12)return false
    let key=name+'/'+Math.floor(p.x/92)+'/'+Math.floor(p.z/92)
    if(!this.cells.has(key))this.cells.set(key,{name,instances:[]})
    this.cells.get(key).instances.push({p,size,yaw,tint:.74+.47*this.seed()})
    if(rigid||stratum==='shrub')w.obstacles.push(o)
    this.counts[name]=(this.counts[name]||0)+1
    return true
 }
 finish(){
  const world=this.pipe.w
  const m=new T.Matrix4()
  for(let [key,{name,instances}] of this.cells){
   const {groups,stratum}=this.catalog.get(name)
   for(let [g,mat,shadow=true] of groups){
     const obj=new T.InstancedMesh(g,mat,instances.length)
     obj.name=name+' · '+mat.name;obj.castShadow=shadow;obj.receiveShadow=true
     obj.userData={stratum,species:name,zone:world.r.zone(instances[0].p.s)}
     let min=9999
     for(let [i,{p,size,yaw,tint}] of instances.entries()){
       min=Math.min(min,Math.abs(p.l))
       m.makeRotationY(yaw);m.scale(V(size,size,size));m.setPosition(p.x,p.y-.035,p.z)
       obj.setMatrixAt(i,m);obj.setColorAt(i,new T.Color(tint,tint*.965+.031,tint*.96))
     }
     obj.computeBoundingSphere()
     if(min>39)obj.userData.farFlora=true
     if(stratum==='cover')obj.castShadow=false
     this.root.add(obj)
   }
  }
  this.cells.clear()
 }
}
export function botanical(pipe,name,set,tint,flex){
 const mat=pipe.lib.pbr(name,set,tint,1,0,.222,{alphaTest:.269,side:T.DoubleSide,alphaToCoverage:true})
 // A wind phase per instance. Radial normals are stored on each blade.
 shade(mat,s=>{
    s.uniforms.amplitude={value:flex};s.uniforms.windTime=pipe.u.time;s.uniforms.lightDir=pipe.u.sun;s.uniforms.dusk=pipe.u.night
    s.vertexShader=`uniform float windTime;uniform float amplitude;varying vec3 leafDir;\n`+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float bendPhase=windTime*1.38+instanceMatrix[3].x*.281+instanceMatrix[3].z*.078;
      float move=(sin(bendPhase+position.y*.43)+.38*sin(windTime*3.+position.y*2.+position.x));
      transformed.x+=move*min(1.,max(0.,position.y)*.59)*amplitude;
      leafDir=normalize(mat3(instanceMatrix)*normal);
    `)
    s.fragmentShader=`uniform vec3 lightDir;uniform float dusk;varying vec3 leafDir;\n`+s.fragmentShader
    .replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      float back=pow(max(0.,dot(-eye,mat3(viewMatrix)*lightDir)),3.);
      float transmission=.18+.82*abs(dot(leafDir,lightDir));
      outgoingLight+=diffuseColor.rgb*vec3(2.75,1.73,.61)*(.149+back*transmission*1.21)*(1.-dusk*.963);
      #include <opaque_fragment>
    `)
 },'translucent-botanical')
 mat.envMapIntensity=.28;mat.roughness=1.32;mat.userData.transmission=true
 return mat
}
export function radial(geo,origin,up=.28){
 let n=geo.attributes.normal,v=V(),p=geo.attributes.position
 for(let i=0;i<n.count;i++){
   v.fromBufferAttribute(p,i).sub(origin);v.y+=up;v.normalize();n.setXYZ(i,v.x,v.y,v.z)
 }
 return geo
}
export function createCoastalSpecies(grove){
 const pipe=grove.pipe,{lib}=pipe,R=seed(14),trunk=lib.pbr('Palm fibres','palm',0xc0ad8f,.98,0,.97)
 const frond=botanical(pipe,'Date palm','Foliage008',0xb3c881,.128)
 const grass=botanical(pipe,'Marram','DuneGrass',0xf4d491,.085)
 const leaf=botanical(pipe,'Lentisk','Spray',0x717859,.043)
 let palm=[],leaflets=[]
 const h=8.45
 const center=t=>V(-.71*t*t,h*t,.55*Math.sin(t*2.7))
 palm.push(surface(10,27,(u,v)=>{
    const a=u*tau,r=.168+.135*(1-v)**5+.103*v**10+.023*Math.sin(56*v)
    let p=center(v)
    return [p.x+r*Math.sin(a),p.y-.21*(1-v),p.z+r*Math.cos(a),u,7*v]
 }))
 let crown=center(1)
 for(let j=0;j<23;j++){
    let a=j*2.39997,y=1-j/23,extent=3.04+R()*1.21
    let axis=V(Math.sin(a),0,Math.cos(a)),cross=V(-axis.z,0,axis.x)
    let stem=t=>crown.clone().addScaledVector(axis,t*extent*(1-.54*y**3)).add(V(0,(.68+3.6*y)*t-(1-y*.54)*2.83*t*t,0))
    const stub=stem(.09)
    palm.push(bar(stem(-.08).toArray(),stub.toArray(),.078,.095,6))
    for(let n=0;n<6;n++)palm.push(bar(stem(n/6).toArray(),stem((n+1)/6).toArray(),.048-n*.006,.042-n*.006,4))
    for(let i=0;i<22;i++)for(let s of [-1,1]){
      const t=.071+i*.0414+.016*R(),p=stem(t)
      let lt=(.546+.424*Math.sin(pi*t))*(1.-.56*t**3)*(.89+R()*.23)
      const droop=.18+.37*R()+.29*(1-y)
      let blade=surface(2,1,(u,v)=>{
        let out=p.clone().addScaledVector(cross,s*lt*u*.86).addScaledVector(axis,.506*lt*u+(v-.5)*.651)
        out.y+=lt*(.152*u-u*u*droop)+.056*v
        return [...out.toArray(),u,.998-v*.168]
      },s>0)
      leaflets.push(radial(blade,V(crown.x,h-.72,crown.z),.33))
    }
 }
 grove.define('Date palm',[[join(palm),trunk],[join(leaflets),frond]],'canopy')
 let tuft=[]
 for(let j=0;j<3;j++){
   const a=j*pi/3,y=.54+.31*R()
   tuft.push(radial(surface(1,1,(u,v)=>{
     let w=(u-.5)*1.09
     return [w*Math.cos(a),v*y,w*Math.sin(a),u,v]
   }),V(0,-.2,0)))
 }
 grove.define('Beach grass',[[join(tuft),grass,false]],'cover')
 const foliage=[],stems=[]
 for(let i=0;i<7;i++){
   let a=R()*tau,h=.48+.41*R(),r=.12+R()*.64
   const dir=V(Math.sin(a)*r,h,Math.cos(a)*r)
   stems.push(bar([0,-.094,0],dir.toArray(),.017,.005,4))
   for(let j=0;j<3;j++){
     let phase=j*2.39+a,r=.731+.39*R(),pivot=dir.clone().multiplyScalar(.55+.245*j)
     let q=surface(1,1,(u,v)=>{
       let x=(u-.5)*r*1.22,z=(v-.5)*r*.55
       return [pivot.x+x*Math.cos(phase)+z*Math.sin(phase),pivot.y+(v-.5)*r*1.15,pivot.z-x*Math.sin(phase)+z*Math.cos(phase),u,v]
     })
     foliage.push(radial(q,V(0,.344,0)))
   }
 }
 grove.define('Lentisk',[[join(stems),trunk,false],[join(foliage),leaf]],'shrub')
}
const pi=Math.PI
export function beachGarden(grove){
 const {w}=grove.pipe,rand=seed(383)
 let {r}=w
 for(let s=-53;s<r.z2-18;s+=8+rand()*13){
   const side=rand()>.54?-1:1
   for(let j=0;j<(rand()>.72?2:1);j++){
     let d=s+3.7*j
     if(Math.abs(d-10)<7)continue
     let p=w.ground(d,side*(11+rand()*5.1+2.8*j))
     grove.plant('Date palm',p,.776+.646*rand(),rand()*tau,.63)
   }
 }
 for(let i=0;i<59;i++){
   let s=rand()*(r.z2+30)-24
   grove.plant('Date palm',w.ground(s,22+rand()*49),.61+.98*rand(),rand()*tau,.69)
 }
 for(let i=0;i<340;i++){
   let s=rand()*(r.z2+81)-66,l=rand()>.81?-11-rand()*6:9.9+rand()**1.6*68
   let size=.64+rand()*.82
   for(let t=0;t<2+rand()*4;t++)grove.plant('Lentisk',w.ground(s+rand()*4,l+rand()*3),size*(.7+rand()*.76))
 }
 for(let i=0;i<1020;i++){
   let s=rand()*(r.z2+58)-53,side=rand()<.5?-1:1,l=side*(6.84+rand()**1.6*19)
   for(let j=0;j<4;j++)grove.plant('Beach grass',w.ground(s+rand()*2,l+side*rand()*2),.461+rand()*.81)
 }
}
