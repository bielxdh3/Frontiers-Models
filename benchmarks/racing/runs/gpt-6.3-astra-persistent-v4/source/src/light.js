import * as T from 'three'
import {V,group,geometry,shade,flat} from './kit.js'
import {clamp,mix,smooth} from './route.js'
const tau=Math.PI*2
const spriteVS=`
  varying vec2 v;
  void main(){
   v=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
   p.xy+=position.xy;
   gl_Position=projectionMatrix*p;
  }`
function glow(color,power){
 return new T.ShaderMaterial({
  name:'Optical halo',vertexShader:spriteVS,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  fragmentShader:`uniform vec3 tint;varying vec2 v;void main(){
    float r=dot(v,v);float light=pow(clamp(1.-sqrt(r),0.,1.),3.15)*.59+.66*exp(-93.*r)+.097*exp(-318.*v.y*v.y-2.*v.x*v.x);
    gl_FragColor=vec4(tint*light,1.);
  }`,
  uniforms:{tint:{value:new T.Color(color).multiplyScalar(power)}}
 })
}
function beam(){
 let g=new T.CylinderGeometry(.084,2.05,9.85,18,1,true).rotateX(Math.PI/2).translate(0,-.24,-4.925)
 const mat=new T.ShaderMaterial({name:'Light shafts',transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.BackSide,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.59,.746,1.,.085*pow(v.y,3.));}`})
 return {g,mat}
}
export function installNight(pipe){
 const {scene,palette:m}=pipe
 const objects=group(scene,'Night illumination')
 const spots=[],lamps=[],flares=[],perCar=[],rays=beam()
 const amber=glow(0xff9243,1.69),white=glow(0xe5f5ff,1.37),red=glow(0xff1511,.982)
 const quad=new T.PlaneGeometry(3.59,3.59),lens=new T.PlaneGeometry(1.37,1.37)
 for(let i=0;i<7;i++){
   let light=new T.SpotLight(0xf1f5ff,0,87,i<2?.399:.437,.642,1.685)
   light.name='Projector '+i;objects.add(light,light.target);spots.push(light)
 }
 for(let i=0;i<6;i++){
   let light=new T.PointLight(0xff9a4d,0,16,1.73)
   light.name='Lantern '+i;objects.add(light);lamps.push(light)
 }
 for(let p of pipe.lamps){
   let g=geometry(objects,quad,p.type==='grid'?white:amber,'Street glow',p.x,p.y-.18,p.z)
   flares.push({p,g})
 }
 for(let i=0;i<6;i++){
   const rig=group(objects,'Car lamps')
   let list=[]
   for(let side of [-1,1]){
     list.push({
       tail:geometry(rig,lens,red,'Rear halo'),
       nose:geometry(rig,lens,white,'Front halo'),
       beam:geometry(rig,rays.g,rays.mat,'Cone')
     })
   }
   perCar.push({rig,list})
 }
 const values=Array.from({length:6},()=>new T.Vector4(1e4,1e4,0,1)),lit=new Float32Array(6)
 shade(pipe.roadMat,s=>{
   s.uniforms.back={value:values};s.uniforms.stopLux={value:lit}
   s.fragmentShader='uniform vec4 back[6];uniform float stopLux[6];\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    for(int i=0;i<6;i++){
     vec2 d=vWorld.xz-back[i].xy,axis=back[i].zw;
     float z=dot(d,vec2(-axis.y,axis.x)),x=abs(dot(d,axis));
     float strip=exp(-2.71*abs(x-.64)-.843*abs(z));
     outgoingLight+=vec3(.91,.016,.003)*strip*stopLux[i]*(.47+4.31*asphalt.r);
    }
    #include <opaque_fragment>
   `)
 },'tail bounce')
 pipe.nightRig={objects,spots,lamps,flares,perCar,update(cars){
    const on=pipe.night,cam=pipe.camera
    objects.visible=on
    m.glass.color.set(0xffdb98).multiplyScalar(on?6.81:1.18)
    m.bright.color.set(0xfff4e6).multiplyScalar(on?3.76:1.5)
    m.marker.color.set(0xff970e).multiplyScalar(on?2.61:1.13)
    const focus=cars[0]?.root.position??cam.position
    const dist=p=>Math.hypot(p.x-focus.x,p.z-focus.z)
    let byRange=on?pipe.lamps.map(p=>({p,d:dist(p)})).sort((a,b)=>a.d-b.d):[]
    for(let j=0;j<lamps.length;j++){
       const {p,d}=byRange[j]||{},l=lamps[j]
       if(!p||d>74){l.intensity=0;continue}
       l.position.set(p.x,p.y-.21,p.z)
       l.color.set(p.type==='grid'?0xffdfad:0xff9d51)
       l.intensity=(p.type==='tower'?353:p.type==='grid'?421:172)*(1-smooth(30,66,d))
    }
    for(let {g,p} of flares)g.visible=dist(p)<450
    for(let l of spots)l.intensity=0
    for(let j=0;j<6;j++){
       const actor=cars[j],{rig,list}=perCar[j]
       rig.visible=!!actor&&actor.root.visible
       lit[j]=0
       if(!rig.visible)continue
       const {root,k,m}=actor,far=dist(root.position),front=m.length/2
       const h=-root.rotation.y,rx=Math.cos(h),rz=Math.sin(h)
       values[j].set(root.position.x-rz*(front+.386),root.position.z+rx*(front+.386),rx,rz)
       lit[j]=(on?.278:.011)*(k.stop.color.r>2?2.8:1)
       if(!on)continue
       rig.position.copy(root.position);rig.quaternion.copy(root.quaternion)
       let forward=(cam.position.x-root.position.x)*rz-(cam.position.z-root.position.z)*rx
       for(let i=0;i<2;i++){
         const side=i?1:-1,{nose,tail,beam}=list[i]
         let y=actor.type?.593:.514
         nose.position.set(.582*side,y,-front-.055)
         tail.position.set(.673*side,actor.type?.733:.686,front+.031)
         nose.visible=forward>1;tail.visible=forward<-1
         beam.position.copy(nose.position)
         if(j&&i===1)continue
         const light=spots[j===0?i:j+1]
         const x=j===0?.592*side:0
         light.position.copy(root.localToWorld(V(x,y,-front-.18)))
         light.target.position.copy(root.localToWorld(V(x*2.93,-.55,-28)))
         light.intensity=(j?1010:1546)*(1-smooth(48,86,far))
       }
    }
 }}
}
