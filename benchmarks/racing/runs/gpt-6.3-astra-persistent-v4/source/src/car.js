import * as T from 'three'
import {V,add,group,geometry,Batch,flat,named,shade,surface} from './kit.js'
import {coachwork} from './body.js'
import {trim,rollingGear} from './trim.js'
import {interior} from './cabin.js'
import {models} from './drive.js'
import {clamp,mix} from './route.js'
export const liveries=[
 ['Mandarino',0xff660c,0x171e28,0xffd28d,'27'],
 ['Porcellana',0xe6ecef,0x163750,0xf7351c,'84'],
 ['Laguna',0x039ef6,0xeffbff,0xf6ca41,'08'],
 ['Scarlatto',0xe5192a,0x260e14,0xffc0af,'61'],
 ['Pineta',0x00967e,0xffdc8d,0x26353e,'35'],
 ['Limone',0xffcc0e,0x282732,0xefece0,'92']
]
function materials(lib,index){
 const [name,col,stripe,accent,num]=liveries[index],pbr=lib.pbr
 const pigment=(name,color,rough,metal,normal=.047,extra={},set='hide')=>{
    let m=pbr(name,set,color,rough,metal,normal,{side:T.DoubleSide,...extra})
    shade(m,s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      vec4 sampleBase=texture2D(map,vMapUv);
      diffuseColor.rgb*=vec3(.85+.46*dot(sampleBase.rgb,vec3(.33)));
      `)
    },'microsurface')
    return m
 }
 const k={
   paint:pigment('Enamel '+name,col,.34,.48,.038,{clearcoat:1,clearcoatRoughness:.09,envMapIntensity:2.45}),
   stripe:pigment('Race stripe',stripe,.45,.31,.039,{clearcoat:.88,clearcoatRoughness:.116}),
   accent:pigment('Piping',accent,.39,.27),
   caliper:pigment('Ceramic orange',0xff3912,.39,.18),
   glass:named('Solar glass',new T.MeshPhysicalMaterial({color:0x192836,transparent:true,opacity:.653,depthWrite:false,metalness:.12,roughness:.089,clearcoat:1,clearcoatRoughness:.051,envMapIntensity:3.45})),
   chrome:pigment('Polished forged alloy',0xcdd1d8,.32,.88,.012,{},'alloy'),
   rim:pigment('Graphite',0x838891,.45,.8,.049,{},'alloy'),
   disc:pigment('Carbon ceramic',0x929298,.72,.59,.071,{},'alloy'),
   trim:pigment('Anodized trim',0x1c2027,.71,.21,.08),
   hide:pigment('Nappa',0x25282e,1.16,0,.36),
   seam:pigment('Rubber reveal',0x090b10,1,0),
   rubber:pbr('Radial rubber','rubber',0xc2c0b8,1.13,.025,.63,{side:T.DoubleSide}),
   shadow:pigment('ABS',0x090a0d,.98,0,.21),
   mirror:pigment('Mirror',0x8aabbd,.18,.89,.018,{envMapIntensity:1.92},'alloy'),
   lens:pigment('Projector',0x244763,.21,.3,.031,{clearcoat:1,clearcoatRoughness:.055}),
   tail:flat('Tail',0xff1424,1.36),stop:flat('Stop',0xff1929,.8),reverse:flat('Reverse',0xe7edf4,.42),
   head:flat('Headlight',0xf1fcff,1.65),day:flat('Running light',0xfff5e1,2.3),amber:flat('Signal',0xff750a,1)
 }
 const exposure={value:1}
 for(let mat of Object.values(k)){
   if(mat.isMeshBasicMaterial)mat.side=T.DoubleSide
   else if(mat.isMeshStandardMaterial){
     mat.userData.beamGain=exposure
     // A short exposure shoulder for panels facing another car's lamps.
     // The roadway retains the full intensity of the projected headlamps.
     shade(mat,s=>{
       s.uniforms.beamGain=exposure
       s.fragmentShader='uniform float beamGain;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`
       #include <lights_fragment_end>
       reflectedLight.directDiffuse*=beamGain;
       reflectedLight.directSpecular*=beamGain;
       `)
     },'vehicle exposure')
   }
 }
 return k
}
const digits=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abcdfg']
const strokes={a:[0,2,1,2],b:[1,2,1,1],c:[1,1,1,0],d:[1,0,0,0],e:[0,0,0,1],f:[0,1,0,2],g:[0,1,1,1]}
function markings(parent,d,k,num){
 let b=new Batch()
 for(let s of [-1,1]){
   const loc=(u,v,h=.005)=>{
      let y=.445+.223*v,z=-.281-.345*u*s+.048*(.5-v)*s
      return [s*(d.contour(z,y)+h),y,z]
   }
   b.patch(k.stripe,12,7,(u,v)=>loc(u-.5,v),s<0)
   b.patch(k.accent,10,1,(u,v)=>loc(u-.5,.93+.07*v,.008),s<0)
   for(let j of [0,1])for(let seg of digits[+num[j]]){
      let [a,c,p,q]=strokes[seg]
      let pt=(x,y)=>loc(-.267+j*.303+.228*x,.132+.352*y,.013)
      b.tube(k.paint,[pt(a,c),pt((a+p)*.5,(c+q)*.5),pt(p,q)],.011,5,5)
   }
 }
 const z=d.back+.189,y=d.rs?.493:.48
 b.box(k.trim,0,y,z,.361,.114,.025,.01)
 b.box(k.rim,0,y,z+.014,.337,.101,.01,.005)
 b.box(k.shadow,0,y,z+.018,.32,.087,.009,.004)
 const logo={A:[[0,0,.5,1],[.5,1,1,0],[.25,.4,.75,.4]],L:[[0,1,0,0],[0,0,1,0]],B:[[0,1,0,0],[0,1,.8,1],[.8,1,1,.77],[1,.77,.8,.5],[0,.5,.8,.5],[.8,.5,1,.22],[1,.22,.8,0],[.8,0,0,0]]}
 for(let [i,ch] of [...'ALBA'].entries())for(let [x1,y1,x2,y2] of logo[ch]){
   let p=(x,v)=>[(i-1.5)*.062+(x-.5)*.043,y+(v-.5)*.053,z+.024]
   b.beam(k.day,p(x1,y1),p(x2,y2),.0037,.0037,4)
 }
 b.build(parent,'Identity')
}
// Soft projection follows individual road triangles, including crossfall.
function contactPatch(scene,m){
 const mat=named('Undercarriage occlusion',new T.ShaderMaterial({
   depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4,
   vertexShader:`varying vec2 card;
     void main(){card=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 card;
     void main(){
       vec2 v=abs(card);
       float hull=(1.-smoothstep(.43,.94,v.x))*(1.-smoothstep(.54,.99,v.y));
       float tire=1.-smoothstep(.0,.19,length((v-vec2(.58,.47))*vec2(1.,1.46)));
       gl_FragColor=vec4(0.,0.,.002,max(hull*.88,tire*.93));
     }`
 }))
 const geo=surface(7,13,(u,v)=>[u,0,v],true)
 const obj=geometry(scene,geo,mat,'Ground contact')
 obj.frustumCulled=false;obj.renderOrder=1
 return obj
}
export function makeCar(scene,lib,type=0,livery=0,player=true){
 const m=models[type],k=materials(lib,livery)
 const root=group(scene,'Chassis · '+m.name),body=group(root,'Sprung body')
 const design=coachwork(body,m,k,type)
 trim(body,design,k)
 markings(body,design,k,liveries[livery][4])
 const cab=interior(body,design,k,player),hubs=rollingGear(root,m,k),patch=contactPatch(scene,m)
 const eye=group(body,'Driver eye',-.372,type?1.191:1.126,type?.374:.416)
 let car={root,body,k,cab,hubs,design,eye,m,type,livery,patch}
 function sync(c,w,cockpit=false,night=false){
   root.position.set(c.x,c.y,c.z)
   root.rotation.set(c.grade,-c.h,c.bank,'YXZ')
   body.rotation.set(c.pitch,0,c.roll)
   // Rotate the body around the sprung mass near axle height.
   let lift=.002
   for(let i=0;i<4;i++){
     const off=c.travel[i]+c.pitch*hubs[i].hub.position.z-c.roll*hubs[i].hub.position.x
     lift=Math.max(lift,off-.042)
   }
   body.position.set(.35*c.roll,lift,-.35*c.pitch)
   for(let [i,{hub,spindle}] of hubs.entries()){
     hub.position.y=m.radius+c.travel[i]
     hub.rotation.y=i>1?0:-Math.atan(Math.tan(c.steer)/(1-Math.tan(c.steer)*hub.position.x/(m.front+m.rear)))
     spindle.rotation.x=-c.spin
   }
   cab.steering.rotation.z=-c.steer*9.26
   cab.driverGroup.visible=!cockpit
   if(cab.display&&cockpit)cab.display.update(c)
   k.paint.userData.beamGain.value=night?.052:1
   k.stop.color.set(0xff0a12).multiplyScalar(c.brake>.08?6.9:night?1.65:.48)
   k.tail.color.set(0xff131b).multiplyScalar(night?2.65:1.13)
   k.reverse.color.set(0xe4edff).multiplyScalar(c.v<-.3?3:.16)
   k.head.color.set(0xf1fcff).multiplyScalar(night?8:1.8)
   k.glass.visible=!cockpit
   const rx=Math.cos(c.h),rz=Math.sin(c.h),v=patch.geometry.attributes.position
   for(let i=0;i<v.count;i++){
     const l=(i%8/7-.5)*2.85,a=(.5-Math.floor(i/8)/13)*5.54
     const x=c.x+l*rx+a*rz,z=c.z+l*rz-a*rx
     v.setXYZ(i,x,w.ray(x,z),z)
   }
   v.needsUpdate=true
   root.updateMatrixWorld(true)
 }
 car.sync=sync
 return car
}
export function driverCam(cam,car,c,time){
 const seat=car.eye
 seat.getWorldPosition(cam.position)
 seat.getWorldQuaternion(cam.quaternion)
 cam.position.y+=.0016*Math.sin(time*31)*clamp(c.v/45)
 cam.rotateX(-.135-c.pitch*.42)
 cam.rotateY(-c.steer*.25)
 cam.rotateZ(-c.roll*.63)
 const f=64+3*c.boost+clamp(c.v/45)*2
 if(cam.fov!==f){cam.fov=f;cam.updateProjectionMatrix()}
}
export function carAudit(car){
 const materials=new Set()
 let triangles=0,interior=0
 car.root.traverse(o=>{
   if(o.isMesh&&!o.userData.lodOnly){
     const count=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
     triangles+=count;materials.add(o.material)
   }
 })
 car.cab.body.traverse(o=>{if(o.isMesh)interior++})
 return {model:car.m.name,triangles,materials:materials.size,interiorMeshes:interior,wheelHubs:car.hubs.filter(h=>h.hub.parent===car.root).map(o=>o.hub.name),steeringNode:car.cab.steering.name,steeringRotation:car.cab.steering.rotation.z}
}
