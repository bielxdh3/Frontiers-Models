import * as T from 'three';
import {V,sun} from './render.js';
import {mesh,patch,rod,batch} from './model.js';
import {random} from './track.js';
const {sin,cos,PI}=Math;
export function botany(assets,clock){
 const mats={};
 function foliage(name,tint){
  let m=assets.pbr(name,1,{color:tint,side:T.DoubleSide,alphaMap:assets.db[name+'-a.jpg'],alphaTest:.43,aoMap:null,normalScale:new T.Vector2(.22,.22)});
  m.customProgramCacheKey=()=> 'chlorophyll';
  m.onBeforeCompile=s=>{
   s.uniforms.wind=clock;s.uniforms.solar={value:sun};
   s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed.x+=.007*position.y*sin(wind*1.44+position.x+position.z);
    transformed.z+=.005*position.y*sin(wind*1.21+position.z*.4);
   `);
   s.fragmentShader='uniform vec3 solar;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=pow(max(0.,dot(normalize(-vViewPosition),mat3(viewMatrix)*solar)),3.);
    outgoingLight+=diffuseColor.rgb*vec3(1.55,1.,.22)*rim*.37*directionalLights[0].color.r;
    #include <opaque_fragment>
   `);
  };m.userData.translucent=true;return m
 }
 mats.frond=foliage('blade',0x9ca857);mats.grass=foliage('blade',0xe2d774);mats.leaf=foliage('leaf',0x648341);
 for(let tex of [mats.leaf.map,mats.leaf.alphaMap,mats.leaf.roughnessMap,mats.leaf.normalMap])tex.repeat.set(1.78,1.83);
 mats.leaf.roughnessMap=null;mats.leaf.roughness=1;mats.leaf.color.set(0x859066);
 mats.bark=assets.pbr('bark',.7);
 function card(root,mat,center,w,h,n){
  let a=center.clone().sub(w),b=center.clone().add(w);
  let card=patch(root,mat,[[a.toArray(),b.toArray()],[a.add(h).toArray(),b.add(h).toArray()]]);
  let normal=card.geometry.attributes.normal;
  let uv=card.geometry.attributes.uv;
  n.normalize();for(let i=0;i<4;i++){
   const x=uv.getX(i)-.5,y=uv.getY(i)-.5;
   uv.setXY(i,x*cos(n.x)-y*sin(n.x)+.5,x*sin(n.x)+y*cos(n.x)+.5);
   normal.setXYZ(i,n.x,n.y,n.z)
  }
 }
 function make(spec){
  const root=new T.Group(),rand=random(101+spec.length);
  if(spec==='palm'){
   let top=V(.9,8,0);
   for(let i=0;i<10;i++){
    const knot=j=>[.009*j*j,j*.8-.08,0];
    rod(root,mats.bark,knot(i),knot(i+1),.255-.009*i,.206-.009*i,9)
   }
   for(let i=0;i<29;i++){
    let a=i*2.4,u=V(cos(a),0,sin(a)),side=V(-sin(a),0,cos(a)),L=2.98+rand()*1.52,elev=i/28*3.87+.55;
    const at=f=>top.clone().addScaledVector(u,L*f).add(V(0,elev*f-f*f*2.37,0));
    for(let j=0;j<5;j++){
     let p=at(j/5),q=at((j+1)/5);
     rod(root,mats.bark,p.toArray(),q.toArray(),.036-j*.005,.031-j*.005,4);
     for(let d of [-1,1]){
      const out=side.clone().multiplyScalar(d*(1.07-.52*j/5)).add(V(0,-.45,0)).addScaledVector(u,.29);
      let g=patch(root,mats.frond,[[p.toArray(),p.clone().add(out).toArray()],[q.toArray(),q.clone().addScaledVector(out,j===4?.09:1).toArray()]]);
      let tex=g.geometry.attributes.uv;
      for(let n=0;n<4;n++)tex.setY(n,n>=2?.86:.015);
      let normal=g.geometry.attributes.normal;
      for(let k=0;k<4;k++)normal.setXYZ(k,u.x*.59,.76,u.z*.59)
     }
    }
   }
  }else if(['pine','olive','cypress'].includes(spec)){
   let pine=spec==='pine',spire=spec==='cypress',tall=pine?8:spire?9:3.2;
   rod(root,mats.bark,[0,-.16,0],[.18,tall,0],pine?.34:.205,.084,8);
   const branches=spire?16:pine?10:7;
   for(let i=0;i<branches;i++){
    let a=i*2.4,rad=spire?.58*(1-.83*i/branches):(pine?2.98:1.74)*(.5+.59*rand());
    const h=spire?1.69+i*.46:tall+rand()*1.82;
    let u=V(rad*cos(a),h,rad*sin(a)),joint=V(.18*cos(a),spire?h-1.62:tall*.61,.18*sin(a));
    let m=joint.clone().lerp(u,.52);m.y+=.31;
    rod(root,mats.bark,joint.toArray(),m.toArray(),.131,.083,5);
    rod(root,mats.bark,m.toArray(),u.toArray(),.086,.03,5);
    const r=spire?.84-i*.026:pine?1.94:1.29;
    for(let j=0;j<(spire?6:13);j++){
     let phi=rand()*6.283,normal=V(cos(phi),.47+rand(),sin(phi));
     let base=u.clone().addScaledVector(normal,r*.45).add(V(0,-r*.69,0));
     let tangent=V(-sin(phi),0,cos(phi)).multiplyScalar(r*.85);
     card(root,mats.leaf,base,tangent,V(r*.81*cos(phi),r*(spire?2.7:1.07),r*.81*sin(phi)),normal)
    }
   }
  }else if(spec==='bush'){
   for(let j=0;j<32;j++){
    const a=j*2.4,p=V(.55*cos(a)*rand(),rand()*.42-.1,.55*sin(a)*rand()),dir=V(cos(a),1.1,sin(a));
    card(root,mats.leaf,p,V(.54*sin(a),0,-.54*cos(a)),V(.32*cos(a),.66+rand()*.5,.32*sin(a)),dir)
   }
  }else if(spec==='grass'){
   for(let j=0;j<6;j++){
    let a=j*2.4;let rootP=V(.19*cos(a),-.12,.19*sin(a));
    let v=V(.35*cos(a),.31+rand()*.41,.35*sin(a)),w=V(.3*sin(a),0,-.3*cos(a));
    let p=rootP.clone().sub(w),q=rootP.clone().add(w);
    patch(root,mats.grass,[[p.toArray(),p.add(v).toArray()],[q.toArray(),q.add(v).toArray()]]);
   }
  }
  return batch(root)
 }
 const templates={};
 function plant(spec){
  if(!templates[spec])templates[spec]=make(spec);
  return templates[spec]
 }
 return {mats,plant}
}
