import * as THREE from 'three';
import { Track, mulberry32, clamp, lerp, smoothstep } from './track.js';
import { stdMat, tex, pbrSet, maxAniso } from './textures.js';
import { BRIDGE_CENTER } from './trackdef.js';

export const windUniform = { value: 0 };
function foliageMaterial(color){
  const m=new THREE.MeshStandardMaterial({color, roughness:0.92, metalness:0});
  m.onBeforeCompile=(sh)=>{
    sh.uniforms.uTime=windUniform;
    sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',
    `#include <begin_vertex>
     #ifdef USE_INSTANCING
       vec2 ipos = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
       float sway = sin(uTime*1.25 + ipos.x*0.31 + ipos.y*0.23) * 0.055 * max(0.0, position.y);
       transformed.x += sway; transformed.z += sway*0.55;
     #endif`);
  };
  return m;
}
function ribbonGeometry(track, {s0=0,s1=track.length,step=5,lat0,lat1,yOff=0,vScale=0.08,uScale=null,terrainFollow=false,groundSink=0}){
  const rows=[]; for(let s=s0;s<s1+0.1;s+=step) rows.push(Math.min(s,s1));
  if(rows[rows.length-1]<s1-0.1) rows.push(s1);
  const posA=[], uvA=[], idxA=[];
  rows.forEach((s,ri)=>{
    const smp=track.sampleAt(s);
    for(const lat of [lat0,lat1]){
      const p=smp.pos.clone().addScaledVector(smp.left,lat);
      let y;
      if(terrainFollow) y=track.terrainHeight(p.x,p.z)+groundSink;
      else y=smp.pos.y - lat*Math.tan(smp.bank)+yOff;
      posA.push(p.x,y,p.z);
      uvA.push(uScale? lat*uScale : (lat===lat0?0:1), s*vScale);
    }
    if(ri>0){ const a=(ri-1)*2,b=a+1,c=ri*2,d=c+1; idxA.push(a,b,c,b,d,c); }
  });
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(posA,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvA,2));
  g.setIndex(idxA); g.computeVertexNormals();
  return g;
}
function ribbonMesh(track,opts,mat,{shadow=true}={}){
  const m=new THREE.Mesh(ribbonGeometry(track,opts),mat);
  m.receiveShadow=true; m.castShadow=shadow; return m;
}
function canvasBanner(text,sub,bg='#173a5e',fg='#ffffff'){
  const c=document.createElement('canvas'); c.width=1024; c.height=192; const g=c.getContext('2d');
  g.fillStyle=bg; g.fillRect(0,0,1024,192); g.fillStyle=fg; g.font='bold 92px Arial'; g.textAlign='center'; g.fillText(text,512,105);
  g.font='40px Arial'; g.fillText(sub,512,160);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}
function chevronTexture(){
  const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d');
  g.fillStyle='#c1272d'; g.fillRect(0,0,256,256); g.strokeStyle='#fff'; g.lineWidth=34; g.lineCap='square';
  for(const y of [70,150]){ g.beginPath(); g.moveTo(40,y+40); g.lineTo(118,y); g.lineTo(196,y+40); g.stroke(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}

export function buildWorld(track, renderer){
  const rng=mulberry32(20261101);
  const group=new THREE.Group(); group.name='world';
  const aniso=maxAniso(renderer);
  const mats={};
  const roadSet=pbrSet('asphalt_track','2k',{aniso});
  mats.asphalt=new THREE.MeshStandardMaterial({map:roadSet.map,normalMap:roadSet.nor_dx,roughnessMap:roadSet.Rough,aoMap:roadSet.AO,roughness:0.94,metalness:0,normalScale:new THREE.Vector2(0.7,0.7),polygonOffset:true,polygonOffsetFactor:-1});
  mats.gravel=stdMat('gravel_road','1k',{aniso,color:0xbfae96});
  mats.concrete=stdMat('concrete_pavement','1k',{aniso,color:0xcfc9bd});
  mats.cobble=stdMat('cobblestone_pavement','1k',{aniso,color:0xcabfa8});
  mats.sand=stdMat('coast_sand_02','1k',{aniso,color:0xe3cda3});
  mats.wetSand=stdMat('damp_sand','1k',{aniso,color:0x9a7d5c,roughness:0.55});
  mats.terrainSet=pbrSet('grass_ground','1k',{aniso});
  mats.rockFace=stdMat('rock_wall_07','1k',{aniso,color:0xb9a894});
  mats.rock=stdMat('rock_05','1k',{aniso,color:0xa99f92});
  mats.stoneWall=stdMat('old_stone_wall_02','1k',{aniso,color:0xcac0ae});
  mats.wood=stdMat('wood_planks','1k',{aniso,color:0xa9835f});
  mats.metal=new THREE.MeshStandardMaterial({color:0x8e979e,roughness:0.42,metalness:0.85});
  mats.darkMetal=new THREE.MeshStandardMaterial({color:0x3a3f44,roughness:0.6,metalness:0.6});
  mats.whitePaint=new THREE.MeshStandardMaterial({color:0xf0eee6,roughness:0.7,polygonOffset:true,polygonOffsetFactor:-2});
  mats.redPaint=new THREE.MeshStandardMaterial({color:0xb3272d,roughness:0.7,polygonOffset:true,polygonOffsetFactor:-2});
  const nightMats=[];
  const litMat=new THREE.MeshStandardMaterial({color:0x35424e,emissive:0xffb45e,emissiveIntensity:0.07,roughness:0.4});
  nightMats.push(litMat); mats.litWindow=litMat;
  const lampHeadMat=new THREE.MeshStandardMaterial({color:0x554422,emissive:0xffc06a,emissiveIntensity:0.25});
  nightMats.push(lampHeadMat); mats.lampHead=lampHeadMat;

  // ---------- Terrain (single heightfield, carved to spline) ----------
  const TX0=-1000,TX1=600,TZ0=-400,TZ1=1050, SX=240, SZ=215;
  const terrGeo=new THREE.PlaneGeometry(TX1-TX0,TZ1-TZ0,SX,SZ); terrGeo.rotateX(-Math.PI/2);
  { const p=terrGeo.attributes.position, uv=terrGeo.attributes.uv, cols=[];
    const cSand=new THREE.Color(0xdcc093), cGrass=new THREE.Color(0x8a9a58), cDry=new THREE.Color(0xb3a06b),
      cRock=new THREE.Color(0x8d8378), cDirt=new THREE.Color(0xa68a63), cWet=new THREE.Color(0x8a7455), tmp=new THREE.Color();
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)+(TX0+TX1)/2, z=p.getZ(i)+(TZ0+TZ1)/2;
      const h=track.terrainHeight(x,z); p.setY(i,h); p.setX(i,x); p.setZ(i,z);
      uv.setXY(i,x/15,z/15);
      const n=track.nearest(x,z);
      tmp.copy(cGrass);
      tmp.lerp(cDry, clamp(0.5+0.5*Math.sin(x*0.021+Math.sin(z*0.017)*2.1+Math.sin(x*0.005)*1.3)*Math.cos(z*0.019+Math.sin(x*0.013)*1.7),0,1)*0.85);
      if(h<2.2 && z>480) tmp.lerp(cSand, smoothstep(2.2,0.4,h));
      if(h<0.6) tmp.lerp(cWet,0.7);
      const slopeRough=Math.abs(track.naturalHeight(x+6,z)-h)+Math.abs(track.naturalHeight(x,z+6)-h);
      if(slopeRough>2.2) tmp.lerp(cRock, clamp((slopeRough-2.2)/5,0,0.85));
      if(Math.abs(n.lateral)<n.sample.width/2+9) tmp.lerp(cDirt,0.55*smoothstep(n.sample.width/2+9,n.sample.width/2+2,Math.abs(n.lateral)));
      if(n.sample.zone==='z3'&&Math.abs(n.lateral)<n.sample.width/2+16) tmp.lerp(new THREE.Color(0xb8a888),0.5);
      cols.push(tmp.r,tmp.g,tmp.b);
    }
    terrGeo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
    terrGeo.computeVertexNormals();
  }
  const terrainMat=new THREE.MeshStandardMaterial({map:mats.terrainSet.map,normalMap:mats.terrainSet.nor_dx,roughnessMap:mats.terrainSet.Rough,aoMap:mats.terrainSet.AO,vertexColors:true,roughness:1,normalScale:new THREE.Vector2(0.75,0.75)});
  const terrain=new THREE.Mesh(terrGeo,terrainMat); terrain.receiveShadow=true; terrain.name='terrain'; group.add(terrain);

  // ---------- Road ribbons ----------
  const roadGroup=new THREE.Group(); group.add(roadGroup);
  const M=track.samples.length;
  const asphaltOpts={step:track.length/M*2, vScale:1/12, lat0:-6, lat1:6};
  // variable width: build manually with per-sample half width
  {
    const posA=[],uvA=[],idxA=[]; const stepM=track.length/M*2; let ri=0;
    for(let s=0;s<track.length;s+=stepM){
      const smp=track.sampleAt(s); const half=smp.width/2;
      for(const lat of [-half,half]){ const p=smp.pos.clone().addScaledVector(smp.left,lat);
        posA.push(p.x, smp.pos.y-lat*Math.tan(smp.bank)+0.02, p.z); uvA.push(lat<0?0:1, s/12); }
      if(ri>0){const a=(ri-1)*2; idxA.push(a,a+1,ri*2, a+1,ri*2+1,ri*2);} ri++;
    }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(posA,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uvA,2)); g.setIndex(idxA); g.computeVertexNormals();
    const road=new THREE.Mesh(g,mats.asphalt); road.receiveShadow=true; road.name='road_asphalt'; roadGroup.add(road);
  }
  // shoulders (gravel) both sides
  for(const side of [-1,1]){
    const sh=ribbonMesh(track,{step:6,vScale:1/9,lat0:side*5.2,lat1:side*7.4,yOff:-0.03,uScale:1/9},mats.gravel); roadGroup.add(sh);
  }
  // edge lines
  for(const side of [-1,1]) roadGroup.add(ribbonMesh(track,{step:6,vScale:1/12,lat0:side*4.95,lat1:side*5.15,yOff:0.045},mats.whitePaint,{shadow:false}));
  // center dashes
  {
    const posA=[],uvA=[],idxA=[]; let vi=0;
    for(let s=0;s<track.length;s+=12){
      for(const ss of [s,s+6]){ const smp=track.sampleAt(ss);
        for(const lat of [-0.09,0.09]){ const p=smp.pos.clone().addScaledVector(smp.left,lat);
          posA.push(p.x,smp.pos.y-lat*Math.tan(smp.bank)+0.045,p.z); uvA.push(lat<0?0:1,ss/12); } }
      const a=vi; idxA.push(a,a+1,a+2,a+1,a+3,a+2); vi+=4;
    }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(posA,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uvA,2)); g.setIndex(idxA); g.computeVertexNormals();
    const dash=new THREE.Mesh(g,mats.whitePaint); dash.receiveShadow=true; roadGroup.add(dash);
  }
  // start line + grid slots (conforming patches near s=25)
  {
    const patch=(sC,wLat,lenAlong,mat)=>{
      const smp=track.sampleAt(sC); const m=new THREE.Mesh(new THREE.PlaneGeometry(lenAlong,wLat),mat);
      m.rotation.order='YXZ'; m.rotation.y=Math.atan2(smp.tan.x,smp.tan.z); m.rotation.x=-Math.PI/2;
      const tilt=Math.atan2(smp.tan3.y,Math.hypot(smp.tan3.x,smp.tan3.z)); m.rotation.z=0; m.rotation.x=-Math.PI/2+tilt*0;
      m.position.copy(smp.pos); m.position.y=smp.pos.y+0.05; m.receiveShadow=true; roadGroup.add(m); return m;
    };
    patch(18,11,1.2,mats.whitePaint);
    for(let r=0;r<4;r++) for(const side of [-1,1]){
      const smp=track.sampleAt(30+r*7); const p=smp.pos.clone().addScaledVector(smp.left,side*2.6);
      const slot=new THREE.Mesh(new THREE.PlaneGeometry(5.5,4.4),new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.8,transparent:true,opacity:0.16,polygonOffset:true,polygonOffsetFactor:-2}));
      slot.rotation.order='YXZ'; slot.rotation.y=Math.atan2(smp.tan.x,smp.tan.z); slot.rotation.x=-Math.PI/2;
      slot.position.set(p.x,smp.pos.y+0.045,p.z); slot.receiveShadow=true; roadGroup.add(slot);
    }
  }
  // village sidewalks + curbs (Z3)
  const z3s0=track.zoneU.z3*track.length, z3s1=track.zoneU.z4*track.length;
  for(const side of [-1,1]){
    roadGroup.add(ribbonMesh(track,{s0:z3s0,s1:z3s1,step:6,vScale:1/7,lat0:side*5.4,lat1:side*8.6,yOff:0.10,uScale:1/7},mats.cobble));
    roadGroup.add(ribbonMesh(track,{s0:z3s0,s1:z3s1,step:6,vScale:1/7,lat0:side*5.3,lat1:side*5.65,yOff:0.16,uScale:1/7},mats.concrete));
  }
  // beach sand + wet sand (seaward side of Z1 = +left side when heading east; determined per-sample by worldZ of left vec)
  {
    const smp0=track.sampleAt(100); const seaSign = smp0.left.z>0?1:-1;
    roadGroup.add(ribbonMesh(track,{s0:0,s1:track.zoneU.z2*track.length,step:8,vScale:1/10,lat0:seaSign*6.5,lat1:seaSign*34,terrainFollow:true,groundSink:0.04,uScale:1/10},mats.sand));
    roadGroup.add(ribbonMesh(track,{s0:0,s1:track.zoneU.z2*track.length,step:8,vScale:1/10,lat0:seaSign*30,lat1:seaSign*52,terrainFollow:true,groundSink:0.05,uScale:1/10},mats.wetSand));
  }
  // cliff rock cladding ribbon (Z2 inner/high side)
  {
    const posA=[],uvA=[],idxA=[]; let vi=0; const s0=track.zoneU.z2*track.length, s1=track.zoneU.z3*track.length;
    for(let s=s0;s<s1;s+=7){
      const smp=track.sampleAt(s);
      // inner side = side whose natural height at offset is higher
      const pA=smp.pos.clone().addScaledVector(smp.left,8), pB=smp.pos.clone().addScaledVector(smp.left,-8);
      const side=(track.naturalHeight(pA.x,pA.z)>track.naturalHeight(pB.x,pB.z))?1:-1;
      const half=smp.width/2;
      const bot=smp.pos.clone().addScaledVector(smp.left,side*(half+2.4)); bot.y=smp.pos.y-0.6;
      const mid=smp.pos.clone().addScaledVector(smp.left,side*(half+6)); mid.y=track.terrainHeight(mid.x,mid.z)+0.1;
      const top=smp.pos.clone().addScaledVector(smp.left,side*(half+13)); top.y=track.terrainHeight(top.x,top.z)+0.1;
      for(const [p,v] of [[bot,0],[mid,0.5],[top,1.4]]){ posA.push(p.x,p.y,p.z); uvA.push(s/9,v); }
      if(vi>0){ const a=vi-3; idxA.push(a,a+3,a+1, a+1,a+3,a+4, a+1,a+4,a+2, a+2,a+4,a+5); }
      vi+=3;
    }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(posA,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uvA,2)); g.setIndex(idxA); g.computeVertexNormals();
    const cliff=new THREE.Mesh(g,mats.rockFace); cliff.receiveShadow=true; cliff.castShadow=true; group.add(cliff);
  }

  // ---------- Water ----------
  const waterUniforms={
    uTime:{value:0}, uSunDir:{value:new THREE.Vector3(-0.6,0.18,0.45).normalize()},
    uSunColor:{value:new THREE.Color(1.0,0.62,0.32)}, uNight:{value:0},
    uCamPos:{value:new THREE.Vector3()},
  };
  const waterMat=new THREE.ShaderMaterial({uniforms:waterUniforms,transparent:true,
    vertexShader:`uniform float uTime; varying vec3 vW; varying float vWave;
      void main(){ vec4 wp=modelMatrix*vec4(position,1.0);
        float w=sin(wp.x*0.055+uTime*0.9)*0.10+sin(wp.z*0.075-uTime*0.7)*0.08+sin((wp.x+wp.z)*0.021+uTime*0.45)*0.14;
        wp.y+=w; vWave=w; vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader:`uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform float uNight; uniform vec3 uCamPos;
      varying vec3 vW; varying float vWave;
      void main(){
        vec3 V=normalize(uCamPos-vW);
        float fres=pow(1.0-max(V.y,0.0),2.2);
        float depth=smoothstep(655.0,780.0,vW.z)*7.0+smoothstep(300.0,650.0,vW.z)*smoothstep(150.0,650.0,vW.x)*4.0;
        float shal=clamp(1.0-depth/3.5,0.0,1.0);
        vec3 deep=mix(vec3(0.003,0.022,0.05),vec3(0.004,0.02,0.05),uNight);
        vec3 shalC=mix(vec3(0.006,0.052,0.072),vec3(0.01,0.06,0.10),uNight);
        vec3 col=mix(deep,shalC,shal);
        vec3 N=normalize(vec3(sin(vW.x*0.35+uTime*1.6)*0.08,1.0,sin(vW.z*0.31-uTime*1.3)*0.08+cos(vW.x*0.08+uTime)*0.05));
        float spec=pow(max(dot(reflect(-V,N),uSunDir),0.0),260.0)*(1.0-uNight*0.4);
        float foamBand=smoothstep(0.10,0.16,vWave)*smoothstep(2.6,0.6,depth);
        col+=uSunColor*spec*2.4;
        col=mix(col, vec3(0.85,0.92,0.94)*(1.0-uNight*0.75), foamBand*0.18);
        col+=vec3(0.5,0.65,0.8)*fres*0.06*(1.0-uNight*0.55);
        gl_FragColor=vec4(col,0.94);
      }`});
  const water=new THREE.Mesh(new THREE.PlaneGeometry(3400,2400,96,64).rotateX(-Math.PI/2),waterMat);
  water.position.set(-150,0,760); water.name='sea'; group.add(water);
  // animated foam ribbons along Z1 shoreline
  const foamMeshes=[];
  {
    const smp0=track.sampleAt(100); const seaSign=smp0.left.z>0?1:-1;
    for(const latOff of [31,37]){
      const fm=new THREE.MeshBasicMaterial({color:0xeef4f2,transparent:true,opacity:0.5,depthWrite:false});
      const f=ribbonMesh(track,{s0:0,s1:track.zoneU.z2*track.length,step:8,lat0:seaSign*(latOff-1.6),lat1:seaSign*(latOff+1.6),terrainFollow:true,groundSink:0.17},fm,{shadow:false});
      f.renderOrder=3; f.userData.baseLat=latOff; group.add(f); foamMeshes.push(f);
    }
  }

  // ---------- Guardrail (Z2 seaward/low side) + posts ----------
  const postMats=[];
  {
    const railPos=[],railUv=[],railIdx=[]; let vi=0;
    const sRanges=[[track.zoneU.z2*track.length,track.zoneU.z3*track.length]];
    for(const [rs0,rs1] of sRanges)
    for(let s=rs0;s<rs1;s+=6){
      const smp=track.sampleAt(s);
      const pA=smp.pos.clone().addScaledVector(smp.left,9), pB=smp.pos.clone().addScaledVector(smp.left,-9);
      const side=(track.naturalHeight(pA.x,pA.z)<track.naturalHeight(pB.x,pB.z))?1:-1; // low (sea) side
      const lat=side*(smp.width/2+1.35);
      const base=smp.pos.clone().addScaledVector(smp.left,lat);
      railPos.push(base.x,smp.pos.y+0.52,base.z, base.x,smp.pos.y+0.82,base.z);
      railUv.push(s/3,0, s/3,1);
      if(vi>0){ const a=vi-2; railIdx.push(a,a+2,a+1, a+1,a+2,a+3); }
      vi+=2;
      if(Math.floor(s/6)%1===0){ const pp=base.clone(); postMats.push({x:pp.x,z:pp.z,y:smp.pos.y,ry:Math.atan2(smp.tan.x,smp.tan.z)}); }
    }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(railPos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(railUv,2)); g.setIndex(railIdx); g.computeVertexNormals();
    const rail=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x9aa2a8,roughness:0.4,metalness:0.8,side:THREE.DoubleSide}));
    rail.castShadow=true; rail.receiveShadow=true; group.add(rail);
    const postGeo=new THREE.BoxGeometry(0.12,1.7,0.12); postGeo.translate(0,0.38,0);
    const posts=new THREE.InstancedMesh(postGeo,mats.darkMetal,postMats.length);
    const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), v=new THREE.Vector3(), sc=new THREE.Vector3(1,1,1);
    postMats.forEach((p,i)=>{ e.set(0,p.ry,0); q.setFromEuler(e); v.set(p.x,p.y+0.05,p.z); m4.compose(v,q,sc); posts.setMatrixAt(i,m4); });
    posts.castShadow=true; group.add(posts);
  }

  buildVillage(track,group,mats,rng,nightMats,roadGroup);
  buildFlora(track,group,mats,rng);
  buildProps(track,group,mats,rng,nightMats,{waterUniforms,foamMeshes});
  buildBridge(track,group,mats);

  return {group, mats, waterUniforms, foamMeshes, nightMats, terrain};
}

// ================= Village (Z3): >=60 units, 5 archetypes, multi-layer depth =================
function gableRoofGeometry(){
  // unit prism: width x in [-0.5,0.5], height y [0,1], depth z [-0.5,0.5]
  const g=new THREE.BufferGeometry();
  const v=[[-.5,0,-.5],[.5,0,-.5],[0,1,-.5], [-.5,0,.5],[.5,0,.5],[0,1,.5]];
  const faces=[[0,2,1],[3,4,5],[0,3,2],[2,3,5],[2,5,4],[2,4,1],[0,1,3],[1,4,3]];
  const pos=[],uv=[];
  for(const f of faces) for(const i of f){ pos.push(...v[i]); uv.push((v[i][0]+.5)*1.6,(v[i][1]+ (v[i][2]+.5)*0.7)); }
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.computeVertexNormals(); return g;
}
function buildVillage(track,group,mats,rng,nightMats,roadGroup){
  const village=new THREE.Group(); village.name='village_z3'; group.add(village);
  const bodyMats=[
    stdMat('white_plaster_rough_01','1k',{color:0xf3ead8}),
    stdMat('yellow_plaster','1k',{color:0xe8c98a}),
    stdMat('worn_plaster_wall','1k',{color:0xd9c4a5}),
    stdMat('painted_plaster_wall','1k',{color:0x9fc3d4}),
    stdMat('old_stone_wall_02','1k',{color:0xcbbda6}),
  ];
  const roofMatClay=stdMat('clay_roof_tiles','1k',{color:0xb5765a});
  const roofMatGrey=stdMat('grey_roof_tiles','1k',{color:0x9a938c});
  const z3s0=track.zoneU.z3*track.length+25, z3s1=track.zoneU.z4*track.length-20;
  const plazaS=z3s0+430;
  const buildings=[]; // {pos,basis...,w,h,d,arch,side}
  const addBuilding=(s,side,offset,row)=>{
    const smp=track.sampleAt(s); const half=smp.width/2;
    const centre=smp.pos.clone().addScaledVector(smp.left,side*(half+offset));
    centre.x+=smp.tan.x*(rng()-0.5)*3; centre.z+=smp.tan.z*(rng()-0.5)*3;
    const arch=Math.floor(rng()*5);
    const w=arch===2? 7+rng()*3 : 5.5+rng()*3.2;
    let floors= arch===3? 3 : (rng()<0.45?2:2+(rng()<0.35?1:0)); if(row>0) floors=Math.min(3,floors+1);
    const h=floors*3+0.4;
    const d=5.5+rng()*3;
    const gyRaw=track.terrainHeight(centre.x,centre.z); const gy=gyRaw+(row===1?5.5:row===2?11:0);
    const frontDir=smp.left.clone().multiplyScalar(-side); frontDir.y=0; frontDir.normalize();
    const xAxis=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),frontDir).normalize();
    const zAxis=frontDir.clone();
    const basis=new THREE.Matrix4().makeBasis(xAxis,new THREE.Vector3(0,1,0),zAxis);
    { let gyMin=Infinity;
    for(const cx of [-0.5,0.5]) for(const cz of [-0.5,0.5]){
      const cp=centre.clone().addScaledVector(xAxis,cx*w).addScaledVector(frontDir,cz*d);
      gyMin=Math.min(gyMin,track.terrainHeight(cp.x,cp.z)); }
    buildings.push({pos:new THREE.Vector3(centre.x,gy,centre.z),gyRaw,gyMin,basis,xAxis,frontDir,w,h,d,arch,floors,row,s,side}); }
    track.obstacles.push({x:centre.x,z:centre.z,r:Math.max(w,d)/2,rigid:true,kind:'village_building'});
  };
  // front row (both sides) with gaps + plaza gap
  for(let s=z3s0;s<z3s1;s+=10.5){
    for(const side of [-1,1]){
      if(rng()<0.14) continue;
      if(Math.abs(s-plazaS)<26 && side>0) continue; // plaza on +side
      addBuilding(s+(rng()-0.5)*3, side, 7.2+rng()*1.4, 0);
    }
  }
  // second layer behind front row
  for(let s=z3s0+6;s<z3s1;s+=13){
    for(const side of [-1,1]){ if(rng()<0.12) continue; addBuilding(s+(rng()-0.5)*4, side, 19+rng()*5, 1); }
  }
  // third terrace layer (offset further, higher where possible)
  for(let s=z3s0+12;s<z3s1;s+=29){
    for(const side of [-1,1]){ if(rng()<0.3) continue; addBuilding(s, side, 33+rng()*9, 2); }
  }
  village.userData.buildingCount=buildings.length;
  village.userData.archetypes=5;
  // instanced bodies per archetype
  const bodyGeo=new THREE.BoxGeometry(1,1,1); bodyGeo.translate(0,0.5,0);
  const byArch=[[],[],[],[],[]]; buildings.forEach(b=>byArch[b.arch].push(b));
  const m4=new THREE.Matrix4(), one=new THREE.Vector3(1,1,1);
  byArch.forEach((list,arch)=>{
    if(!list.length) return;
    const im=new THREE.InstancedMesh(bodyGeo,bodyMats[arch],list.length);
    list.forEach((b,i)=>{ m4.copy(b.basis).setPosition(b.pos.x,b.pos.y-0.55,b.pos.z); m4.scale(new THREE.Vector3(b.w,b.h+0.55,b.d)); im.setMatrixAt(i,m4); });
    im.castShadow=true; im.receiveShadow=true; village.add(im);
  });
  // plinths (sunk foundations)
  {
    const geo=new THREE.BoxGeometry(1,1,1); geo.translate(0,0.5,0);
    const im=new THREE.InstancedMesh(geo,mats.stoneWall,buildings.length);
    buildings.forEach((b,i)=>{ const baseY=(b.gyMin!==undefined?b.gyMin:(b.gyRaw!==undefined?b.gyRaw:b.pos.y))-1.4; m4.copy(b.basis).setPosition(b.pos.x,baseY,b.pos.z); m4.scale(new THREE.Vector3(b.w+0.35,(b.pos.y-baseY)+0.7,b.d+0.35)); im.setMatrixAt(i,m4); });
    im.receiveShadow=true; village.add(im);
  }
  // roofs: gable (mostly) + pyramid for some
  const gables=[],pyramids=[];
  buildings.forEach(b=>{ (b.arch===3||rng()<0.28?pyramids:gables).push(b); });
  {
    const im=new THREE.InstancedMesh(gableRoofGeometry(),roofMatClay,gables.length);
    gables.forEach((b,i)=>{ const rh=b.arch===1?1.5:1.9+rng()*0.5;
      m4.copy(b.basis).setPosition(b.pos.x,b.pos.y+b.h-0.1,b.pos.z); m4.scale(new THREE.Vector3(b.w+0.8,rh,b.d+0.8));
      im.setMatrixAt(i,m4); im.setColorAt(i,new THREE.Color().setHSL(0.05+rng()*0.03,0.32,0.5+rng()*0.14)); });
    im.castShadow=true; village.add(im);
    const pyrGeo=new THREE.ConeGeometry(0.74,1,4); pyrGeo.rotateY(Math.PI/4); pyrGeo.translate(0,0.5,0);
    const im2=new THREE.InstancedMesh(pyrGeo,roofMatGrey,pyramids.length);
    pyramids.forEach((b,i)=>{ m4.copy(b.basis).setPosition(b.pos.x,b.pos.y+b.h-0.1,b.pos.z); m4.scale(new THREE.Vector3(b.w+0.7,1.7,b.d+0.7));
      im2.setMatrixAt(i,m4); im2.setColorAt(i,new THREE.Color().setHSL(0.08,0.06,0.45+rng()*0.15)); });
    im2.castShadow=true; village.add(im2);
  }
  // windows (dark + lit), frames, shutters, doors, balconies, awnings, chimneys — all instanced
  const winDark=[],winLit=[],frames=[],shutters=[],doors=[],balconies=[],awnings=[],chimneys=[],planters=[];
  const toWorld=(b,lx,ly,lz)=> b.pos.clone().addScaledVector(b.xAxis,lx).add(new THREE.Vector3(0,ly,0)).addScaledVector(b.frontDir,lz);
  for(const b of buildings){
    const cols=Math.max(2,Math.floor(b.w/2.1));
    for(let f=0;f<b.floors;f++){
      const wy=1.7+f*3;
      for(let ci=0;ci<cols;ci++){
        const lx=(ci-(cols-1)/2)*(b.w/Math.max(cols,1))*0.82;
        if(f===0 && Math.abs(lx)<0.8 && rng()<0.7) continue; // door bay
        const lit=rng()<0.42;
        (lit?winLit:winDark).push({p:toWorld(b,lx,wy,b.d/2+0.04),basis:b.basis});
        frames.push({p:toWorld(b,lx,wy,b.d/2+0.015),basis:b.basis});
        if(rng()<0.5) for(const sgn of [-1,1]) shutters.push({p:toWorld(b,lx+sgn*0.62,wy,b.d/2+0.045),basis:b.basis,ry:sgn*0.08});
        if(f>0 && rng()<0.3) balconies.push({p:toWorld(b,lx,wy-0.75,b.d/2+0.5),basis:b.basis,w:1.5});
        if(f===0 && b.arch===2 && rng()<0.65) awnings.push({p:toWorld(b,lx,wy+0.62,b.d/2+0.55),basis:b.basis,w:1.7});
      }
    }
    doors.push({p:toWorld(b,(rng()-0.5)*1.2,1.05,b.d/2+0.04),basis:b.basis});
    if(rng()<0.55) chimneys.push({p:toWorld(b,(rng()-0.5)*b.w*0.5,b.h+1.5,(rng()-0.5)*b.d*0.4),basis:b.basis});
    if(rng()<0.5) planters.push({p:toWorld(b,(rng()-0.5)*b.w*0.6,0.35,b.d/2+0.55),basis:b.basis});
  }
  const inst=(geo,mat,list,scaleFn)=>{
    if(!list.length) return null;
    const im=new THREE.InstancedMesh(geo,mat,list.length);
    list.forEach((it,i)=>{ const q=new THREE.Quaternion().setFromRotationMatrix(it.basis);
      if(it.ry) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),it.ry));
      const sc=scaleFn(it); m4.compose(it.p,q,sc); im.setMatrixAt(i,m4); });
    im.receiveShadow=true; village.add(im); return im;
  };
  const winGeo=new THREE.BoxGeometry(0.78,1.08,0.06);
  inst(winGeo,new THREE.MeshStandardMaterial({color:0x1a2733,roughness:0.15,metalness:0.4,envMapIntensity:1.4}),winDark,()=>one);
  inst(winGeo,mats.litWindow,winLit,()=>one);
  inst(new THREE.BoxGeometry(0.88,1.18,0.025),new THREE.MeshStandardMaterial({color:0xe6dcc4,roughness:0.8}),frames,()=>one);
  inst(new THREE.BoxGeometry(0.30,1.08,0.04),mats.wood,shutters,()=>one);
  inst(new THREE.BoxGeometry(0.98,2.1,0.08),stdMat('wood_planks','1k',{color:0x6e4f33}),doors,()=>one);
  inst(new THREE.BoxGeometry(1,0.08,0.85),mats.stoneWall,balconies,(it)=>new THREE.Vector3(it.w||1.5,1,1));
  inst(new THREE.BoxGeometry(1,0.05,0.95),new THREE.MeshStandardMaterial({color:0x9c4a38,roughness:0.9,side:THREE.DoubleSide}),awnings,(it)=>new THREE.Vector3(it.w||1.7,1,1));
  inst(new THREE.BoxGeometry(0.45,1.1,0.45),mats.stoneWall,chimneys,()=>one);
  inst(new THREE.BoxGeometry(0.7,0.4,0.4),new THREE.MeshStandardMaterial({color:0xa35a3e,roughness:0.9}),planters,()=>one);
  // grime strip at wall bases: dark translucent ribbon boxes along front faces (instanced thin boxes)
  inst(new THREE.BoxGeometry(1,0.8,0.03),new THREE.MeshStandardMaterial({color:0x3d352a,roughness:1,transparent:true,opacity:0.55}),buildings.map(b=>({p:toWorld(b,0,0.35,b.d/2+0.02),basis:b.basis})),(b)=>new THREE.Vector3(b.w,1,1));
  // church landmark at plaza
  buildChurch(track,village,mats,plazaS);
  // plaza: paved disc + trees handled in flora; add fountain basin
  {
    const smp=track.sampleAt(plazaS);
    const sideP=smp.pos.clone().addScaledVector(smp.left,1*(smp.width/2+9));
    const basin=new THREE.Mesh(new THREE.CylinderGeometry(3.4,3.7,0.7,24),mats.stoneWall);
    basin.position.set(sideP.x,track.terrainHeight(sideP.x,sideP.z)+0.3,sideP.z); basin.castShadow=true; basin.receiveShadow=true; village.add(basin);
    const waterDisc=new THREE.Mesh(new THREE.CircleGeometry(3.0,24).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x2e6b7a,roughness:0.15,metalness:0.1}));
    waterDisc.position.set(sideP.x,basin.position.y+0.55,sideP.z); village.add(waterDisc);
    track.obstacles.push({x:sideP.x,z:sideP.z,r:3.8,rigid:true,kind:'fountain'});
  }
  group.userData.village={buildings:buildings.length, archetypes:5, plazaS};
  group.userData.buildingsDetailed=buildings;
}
function buildChurch(track,group,mats,s){
  const g=new THREE.Group(); g.name='church_landmark';
  const smp=track.sampleAt(s); const side=-1; // opposite plaza side (north)
  const c=smp.pos.clone().addScaledVector(smp.left,side*(smp.width/2+15));
  const gy=track.terrainHeight(c.x,c.z);
  const yaw=Math.atan2(smp.tan.x,smp.tan.z)-side*Math.PI/2;
  g.position.set(c.x,gy-0.4,c.z); g.rotation.y=yaw;
  const wallMat=stdMat('yellow_plaster','1k',{color:0xe3c184});
  const nave=new THREE.Mesh(new THREE.BoxGeometry(9,5.2,13),wallMat); nave.position.y=2.6; nave.castShadow=true; nave.receiveShadow=true; g.add(nave);
  const roof=new THREE.Mesh(gableRoofGeometry(),stdMat('clay_roof_tiles','1k',{color:0xa86a4e}));
  roof.scale.set(10.4,3.0,14.2); roof.position.y=5.1; roof.castShadow=true; g.add(roof);
  const tower=new THREE.Mesh(new THREE.BoxGeometry(3.2,13,3.2),stdMat('old_stone_wall_02','1k',{color:0xcdbb9e}));
  tower.position.set(-5.6,6.5,4.4); tower.castShadow=true; g.add(tower);
  const belfry=new THREE.Mesh(new THREE.BoxGeometry(1.5,2.2,0.2),new THREE.MeshStandardMaterial({color:0x14100c,roughness:1}));
  belfry.position.set(-5.6,11.2,6.05); g.add(belfry);
  const bell=new THREE.Mesh(new THREE.ConeGeometry(0.55,0.8,14),new THREE.MeshStandardMaterial({color:0x8a6f35,metalness:0.9,roughness:0.35}));
  bell.position.set(-5.6,11.1,6.2); g.add(bell);
  const crossMat=new THREE.MeshStandardMaterial({color:0x2b2b2b,roughness:0.6,metalness:0.5});
  const c1=new THREE.Mesh(new THREE.BoxGeometry(0.09,1.5,0.09),crossMat); c1.position.set(-5.6,14.3,4.4); g.add(c1);
  const c2=new THREE.Mesh(new THREE.BoxGeometry(0.85,0.09,0.09),crossMat); c2.position.set(-5.6,14.5,4.4); g.add(c2);
  const door=new THREE.Mesh(new THREE.BoxGeometry(1.8,3.1,0.15),mats.wood); door.position.set(0,1.55,6.55); g.add(door);
  const step=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.35,1.0),mats.stoneWall); step.position.set(0,0.15,7.0); g.add(step);
  const rose=new THREE.Mesh(new THREE.TorusGeometry(0.85,0.09,8,28),mats.stoneWall); rose.position.set(0,4.1,6.53); g.add(rose);
  const roseGlass=new THREE.Mesh(new THREE.CircleGeometry(0.8,24),new THREE.MeshStandardMaterial({color:0x27435c,emissive:0xffc06a,emissiveIntensity:0.25,roughness:0.2}));
  roseGlass.position.set(0,4.1,6.52); g.add(roseGlass);
  for(const sx of [-1,1]) for(let i=0;i<3;i++){
    const win=new THREE.Mesh(new THREE.BoxGeometry(0.7,1.8,0.1),new THREE.MeshStandardMaterial({color:0x22303c,emissive:0xffb45e,emissiveIntensity:0.18,roughness:0.25}));
    win.position.set(sx*4.55,2.6,-3.5+i*3.4); win.rotation.y=sx*Math.PI/2; g.add(win);
    const but=new THREE.Mesh(new THREE.BoxGeometry(0.7,4.4,0.7),mats.stoneWall);
    but.position.set(sx*4.7,2.2,-2+i*3.4); but.castShadow=true; g.add(but);
  }
  group.add(g);
  group.userData.churchPos={x:c.x,z:c.z};
  track.obstacles.push({x:c.x,z:c.z,r:8,rigid:true,kind:'church'});
  return g;
}

// ================= Flora (Z4 multi-strata, 4 species + shrubs + groundcover) =================
function noisyIco(rng,jit=0.16){
  const g=new THREE.SphereGeometry(1,12,9); const p=g.attributes.position; const v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); const s=1+(Math.sin(v.x*12.9+v.y*7.7+v.z*9.3)*0.5+ (rng()-0.5))*jit; v.multiplyScalar(s); p.setXYZ(i,v.x,v.y,v.z); }
  g.computeVertexNormals(); return g;
}
function buildFlora(track,group,mats,rng){
  const flora=new THREE.Group(); flora.name='flora'; group.add(flora);
  const trunkMat=stdMat('wood_planks','1k',{color:0x7a5f42});
  const pineMat=foliageMaterial(0x39543a), oliveMat=foliageMaterial(0x5d6f3f), cypressMat=foliageMaterial(0x27391f), palmMat=foliageMaterial(0x3e6829), shrubMat=foliageMaterial(0x46562f), grassMat=foliageMaterial(0x65743c);
  group.userData.foliageMats=[pineMat,oliveMat,cypressMat,palmMat,shrubMat,grassMat];
  const placements={pine:[],olive:[],cypress:[],palm:[]};
  const buildingPts=track.obstacles.filter(o=>o.kind==='village_building'||o.kind==='church').map(o=>[o.x,o.z,o.r]);
  const nearBuilding=(x,z)=>buildingPts.some(b=>{const dx=x-b[0],dz=z-b[1];return dx*dx+dz*dz<(b[2]+2.5)**2;});
  const tryTree=(zoneMin,zoneMax,count,speciesPick)=>{
    let placed=0,tries=0;
    while(placed<count&&tries<count*30){ tries++;
      const s=lerp(zoneMin,zoneMax,rng());
      const smp=track.sampleAt(s); const side=rng()<0.5?-1:1;
      const off=smp.width/2+4.5+rng()*60;
      const p=smp.pos.clone().addScaledVector(smp.left,side*off);
      p.x+=smp.tan.x*(rng()-0.5)*36; p.z+=smp.tan.z*(rng()-0.5)*36;
      const n=track.nearest(p.x,p.z);
      if(Math.abs(n.lateral)<smp.width/2+3.4) continue;
      if(nearBuilding(p.x,p.z)) continue;
      const gy=track.terrainHeight(p.x,p.z);
      if(gy<0.4) continue; // not in the sea
      const sp=speciesPick(smp.zone,rng);
      placements[sp].push({x:p.x,z:p.z,y:gy,s:smp,sc:0.8+rng()*0.5,ry:rng()*Math.PI*2,tilt:(rng()-0.5)*0.09});
      track.obstacles.push({x:p.x,z:p.z,r:0.5,rigid:true,kind:'tree_'+sp});
      placed++;
    }
  };
  const pickByZone=(zone,r)=>{
    if(zone==='z1') return r()<0.65?'palm':'olive';
    if(zone==='z2') return r()<0.4?'pine':(r()<0.6?'olive':'cypress');
    if(zone==='z3') return r()<0.5?'cypress':'olive';
    const q=r(); return q<0.34?'pine':q<0.62?'olive':q<0.84?'cypress':'palm';
  };
  tryTree(track.zoneU.z4*track.length-60,track.length,190,pickByZone); // Z4 dense
  tryTree(track.zoneU.z2*track.length,track.zoneU.z3*track.length,80,pickByZone);
  tryTree(0,track.zoneU.z2*track.length,90,pickByZone);
  tryTree(track.zoneU.z3*track.length,track.zoneU.z4*track.length,26,(z,r)=>r()<0.5?'cypress':'olive');
  const count=Object.values(placements).reduce((a,l)=>a+l.length,0);
  flora.userData.treeCount=count; flora.userData.species=Object.entries(placements).filter(([k,v])=>v.length>0).map(([k])=>k);
  const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),SC=new THREE.Vector3();
  const setInst=(im,i,x,y,z,ry,tilt,sx,sy,sz)=>{ E.set(tilt||0,ry||0,0); Q.setFromEuler(E); V.set(x,y,z); SC.set(sx,sy,sz); M4.compose(V,Q,SC); im.setMatrixAt(i,M4); };
  // trunks per species
  const trunkGeo=new THREE.CylinderGeometry(0.13,0.24,1,8); trunkGeo.translate(0,0.5,0);
  const palmTrunkGeo=new THREE.CylinderGeometry(0.13,0.2,1,9); palmTrunkGeo.translate(0,0.5,0);
  const heights={pine:8.2,olive:3.9,cypress:5.2,palm:6.4};
  for(const sp of Object.keys(placements)){
    const list=placements[sp]; if(!list.length) continue;
    const tg=sp==='palm'?palmTrunkGeo:trunkGeo;
    const trunks=new THREE.InstancedMesh(tg,trunkMat,list.length);
    list.forEach((t,i)=>{ const h=heights[sp]*t.sc; setInst(trunks,i,t.x,t.y-0.25,t.z,t.ry,t.tilt,t.sc*(sp==='olive'?1.7:1.15),h,t.sc*(sp==='olive'?1.7:1.15)); });
    trunks.castShadow=true; flora.add(trunks);
  }
  // pine canopy: umbrella clusters of flattened spheres
  {
    const list=placements.pine; const geo=noisyIco(rng,0.22);
    const im=new THREE.InstancedMesh(geo,pineMat,list.length*3);
    let idx=0;
    for(const t of list){ const top=t.y+8.2*t.sc;
      for(let k=0;k<3;k++){ const a=k/3*Math.PI*2+t.ry; const px=t.x+Math.cos(a)*1.5*t.sc, pz=t.z+Math.sin(a)*1.5*t.sc;
        setInst(im,idx++,px,top+(k===0?0.9:-0.1)*t.sc,pz,t.ry+k,0, (k===0?3.0:2.2)*t.sc,1.15*t.sc,(k===0?3.0:2.2)*t.sc); } }
    im.castShadow=true; flora.add(im);
  }
  // olive canopy
  {
    const list=placements.olive; const geo=noisyIco(rng,0.20);
    const im=new THREE.InstancedMesh(geo,oliveMat,list.length*3);
    let idx=0;
    for(const t of list){ const top=t.y+3.9*t.sc;
      for(let k=0;k<3;k++){ const a=k/3*Math.PI*2+t.ry*2; setInst(im,idx++,t.x+Math.cos(a)*0.9*t.sc,top+(k-1)*0.45*t.sc,t.z+Math.sin(a)*0.9*t.sc,t.ry+k,0,1.55*t.sc,1.05*t.sc,1.55*t.sc); } }
    im.castShadow=true; flora.add(im);
  }
  // cypress: tall dark cones
  {
    const list=placements.cypress; const geo=new THREE.ConeGeometry(0.85,5.4,10); geo.translate(0,2.4,0);
    const im=new THREE.InstancedMesh(geo,cypressMat,list.length);
    list.forEach((t,i)=>setInst(im,i,t.x,t.y+0.4,t.z,t.ry,t.tilt,t.sc*1.15,t.sc,t.sc*1.15));
    im.castShadow=true; flora.add(im);
  }
  // palms: fronds (flattened cones radiating) + crown
  {
    const list=placements.palm; if(list.length){
      const frondGeo=new THREE.ConeGeometry(0.52,3.6,6); frondGeo.scale(0.32,1,1); frondGeo.translate(0,1.8,0); frondGeo.rotateZ(-Math.PI/2.15); frondGeo.rotateZ(-0.52);
      // cone axis along +X, drooping tip
      const fronds=new THREE.InstancedMesh(frondGeo,palmMat,list.length*9);
      let idx=0;
      for(const t of list){ const topY=t.y+6.4*t.sc;
        for(let k=0;k<9;k++){ const a=k/9*Math.PI*2+t.ry; setInst(fronds,idx++,t.x,topY,t.z,-a,0,t.sc*1.15,t.sc*1.15,t.sc*1.15); } }
      fronds.castShadow=true; flora.add(fronds);
      const crownGeo=new THREE.IcosahedronGeometry(0.55,1);
      const crowns=new THREE.InstancedMesh(crownGeo,palmMat,list.length);
      list.forEach((t,i)=>setInst(crowns,i,t.x,t.y+6.3*t.sc,t.z,t.ry,0,t.sc,t.sc,t.sc));
      flora.add(crowns);
    }
  }
  // shrubs (mid strata)
  {
    const N=1700; const geo=noisyIco(rng,0.24);
    const im=new THREE.InstancedMesh(geo,shrubMat,N); let placed=0,tries=0;
    while(placed<N&&tries<N*40){ tries++;
      const zoneR=rng(); let s;
      if(zoneR<0.55) s=lerp(track.zoneU.z4*track.length*0.92,track.length,rng());
      else if(zoneR<0.75) s=lerp(track.zoneU.z2*track.length,track.zoneU.z3*track.length,rng());
      else s=rng()*track.length;
      const smp=track.sampleAt(s); const side=rng()<0.5?-1:1; const off=smp.width/2+3.2+Math.pow(rng(),1.55)*44;
      const p=smp.pos.clone().addScaledVector(smp.left,side*off);
      const n=track.nearest(p.x,p.z); if(Math.abs(n.lateral)<smp.width/2+3.2) continue;
      if(nearBuilding(p.x,p.z)) continue;
      const gy=track.terrainHeight(p.x,p.z); if(gy<0.3) continue;
      const sc=0.35+rng()*0.85;
      setInst(im,placed,p.x,gy+0.18*sc*2,p.z,rng()*6.28,0,sc*1.6,sc,sc*1.6);
      im.setColorAt(placed,new THREE.Color().setHSL(0.21+rng()*0.07,0.34,0.24+rng()*0.15)); placed++;
    }
    im.count=placed; im.castShadow=true; flora.add(im); flora.userData.shrubCount=placed;
  }
  // grass tufts (groundcover, non-rigid, can sit near verge)
  {
    const N=2100; const geo=new THREE.ConeGeometry(0.26,0.62,6); geo.translate(0,0.26,0);
    const im=new THREE.InstancedMesh(geo,grassMat,N); let placed=0,tries=0;
    while(placed<N&&tries<N*40){ tries++;
      const s=rng()*track.length; const smp=track.sampleAt(s); const side=rng()<0.5?-1:1;
      const off=smp.width/2+1.6+rng()*30;
      const p=smp.pos.clone().addScaledVector(smp.left,side*off);
      const gy=track.terrainHeight(p.x,p.z); if(gy<0.15) continue;
      const sc=0.35+rng()*0.65;
      setInst(im,placed,p.x,gy-0.05,p.z,rng()*6.28,(rng()-0.5)*0.3,sc,sc,sc); placed++;
    }
    im.count=placed; flora.add(im); flora.userData.grassCount=placed;
  }
  group.userData.flora={trees:count, species:flora.userData.species};
}

// ================= Props: lamps, gantry, signs, rocks, fences, bridge =================
function buildProps(track,group,mats,rng,nightMats,{waterUniforms,foamMeshes}){
  const props=new THREE.Group(); props.name='props'; group.add(props);
  const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),SC=new THREE.Vector3();
  const setI=(im,i,p,ry,sx,sy,sz,rx=0)=>{ E.set(rx,ry||0,0); Q.setFromEuler(E); V.copy(p); SC.set(sx??1,sy??1,sz??1); M4.compose(V,Q,SC); im.setMatrixAt(i,M4); };
  const lampPositions=[];
  // street lamps along village + waterfront (posts at road boundary)
  {
    const lampPts=[];
    const ranges=[[track.zoneU.z3*track.length,track.zoneU.z4*track.length,17],[0,track.zoneU.z2*track.length,34]];
    for(const [a,b,step] of ranges) for(let s=a+6;s<b;s+=step){
      const smp=track.sampleAt(s); const side=((Math.floor(s/step)%2)===0)?1:-1;
      const p=smp.pos.clone().addScaledVector(smp.left,side*(smp.width/2+1.1));
      lampPts.push({p:new THREE.Vector3(p.x,track.groundY(p.x,p.z),p.z),ry:Math.atan2(smp.tan.x,smp.tan.z),side,smp});
      lampPositions.push(new THREE.Vector3(p.x,track.groundY(p.x,p.z)+4.4,p.z));
    }
    const poleGeo=new THREE.CylinderGeometry(0.06,0.09,4.6,10); poleGeo.translate(0,2.3,0);
    const poles=new THREE.InstancedMesh(poleGeo,mats.darkMetal,lampPts.length);
    const headGeo=new THREE.SphereGeometry(0.17,12,8);
    const heads=new THREE.InstancedMesh(headGeo,mats.lampHead,lampPts.length);
    const armGeo=new THREE.BoxGeometry(0.08,0.08,1.15); armGeo.translate(0,0,0.5);
    const arms=new THREE.InstancedMesh(armGeo,mats.darkMetal,lampPts.length);
    lampPts.forEach((L,i)=>{
      const armDirYaw=Math.atan2(-L.smp.left.x*L.side,-L.smp.left.z*L.side); // arm points toward road
      setI(poles,i,L.p,L.ry,1,1,1);
      setI(arms,i,new THREE.Vector3(L.p.x,L.p.y+4.55,L.p.z),armDirYaw,1,1,1);
      const hp=L.p.clone().add(new THREE.Vector3(-L.smp.left.x*L.side*1.05,4.55,-L.smp.left.z*L.side*1.05));
      setI(heads,i,hp,0,1,1,1);
    });
    poles.castShadow=true; props.add(poles,arms,heads);
    // warm light pools on the road (night)
    const poolCanvas=document.createElement('canvas'); poolCanvas.width=poolCanvas.height=128;
    { const g2=poolCanvas.getContext('2d'); const gr=g2.createRadialGradient(64,64,4,64,64,62);
      gr.addColorStop(0,'rgba(255,255,255,0.9)'); gr.addColorStop(0.55,'rgba(255,255,255,0.35)'); gr.addColorStop(1,'rgba(255,255,255,0)');
      g2.fillStyle=gr; g2.fillRect(0,0,128,128); }
    const poolTex=new THREE.CanvasTexture(poolCanvas);
    const poolMat=new THREE.MeshBasicMaterial({color:0xffb45e,map:poolTex,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});
    const poolGeo=new THREE.CircleGeometry(3.1,20).rotateX(-Math.PI/2);
    const pools=new THREE.InstancedMesh(poolGeo,poolMat,lampPts.length);
    lampPts.forEach((L,i)=>{ const y=track.roadSurfaceY(L.p.x,L.p.z)+0.07; setI(pools,i,new THREE.Vector3(L.p.x,y,L.p.z),0,1,1,1.5); });
    pools.renderOrder=4; props.add(pools);
    props.userData.lampPoolMat=poolMat;
    props.userData.lampCount=lampPts.length;
  }
  group.userData.lampPositions=lampPositions;
  // bollards along Z1 seawall + village sidewalks
  {
    const pts=[];
    for(let s=20;s<track.zoneU.z2*track.length-10;s+=7){ const smp=track.sampleAt(s); const side=smp.left.z>0?1:-1;
      const p=smp.pos.clone().addScaledVector(smp.left,side*(smp.width/2+2.6)); pts.push(new THREE.Vector3(p.x,track.groundY(p.x,p.z),p.z)); }
    for(let s=track.zoneU.z3*track.length+10;s<track.zoneU.z4*track.length-8;s+=6){ const smp=track.sampleAt(s);
      for(const side of [-1,1]){ const p=smp.pos.clone().addScaledVector(smp.left,side*(smp.width/2+2.6)); pts.push(new THREE.Vector3(p.x,track.groundY(p.x,p.z),p.z)); } }
    const geo=new THREE.CylinderGeometry(0.11,0.11,0.75,10); geo.translate(0,0.37,0);
    const im=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color:0x3c4147,roughness:0.6,metalness:0.5}),pts.length);
    pts.forEach((p,i)=>setI(im,i,p,0,1,1,1)); im.castShadow=true; props.add(im);
    props.userData.bollards=pts.length;
  }
  // benches (waterfront + plaza)
  {
    const pts=[];
    for(let s=60;s<track.zoneU.z2*track.length;s+=55){ const smp=track.sampleAt(s); const side=smp.left.z>0?1:-1;
      const p=smp.pos.clone().addScaledVector(smp.left,side*(smp.width/2+3.4)); pts.push({p:new THREE.Vector3(p.x,track.groundY(p.x,p.z),p.z),ry:Math.atan2(smp.tan.x,smp.tan.z)}); }
    const geo=new THREE.BoxGeometry(1.8,0.12,0.5); geo.translate(0,0.45,0);
    const im=new THREE.InstancedMesh(geo,mats.wood,pts.length);
    const backGeo=new THREE.BoxGeometry(1.8,0.4,0.08); backGeo.translate(0,0.75,-0.24);
    const im2=new THREE.InstancedMesh(backGeo,mats.wood,pts.length);
    pts.forEach((o,i)=>{ setI(im,i,o.p,o.ry,1,1,1); setI(im2,i,o.p,o.ry,1,1,1); });
    im.castShadow=true; props.add(im,im2);
  }
  // chevron signs on outside of sharp corners
  {
    const pts=[]; const M=track.samples.length;
    for(let i=0;i<M;i+=8){ const s=track.samples[i]; if(Math.abs(s.curv)<0.018) continue;
      const side=s.curv>0?-1:1; // outside of turn (curv + = turning toward -left? place opposite apex side via raceLat sign)
      const latSide = s.raceLat>0.6? -1: (s.raceLat<-0.6?1:side);
      const p=s.pos.clone().addScaledVector(s.left,latSide*(s.width/2+2.2));
      pts.push({p:new THREE.Vector3(p.x,track.terrainHeight(p.x,p.z),p.z),ry:Math.atan2(-s.tan.x,-s.tan.z)});
    }
    // de-duplicate close ones
    const uniq=pts.filter((o,i)=>pts.findIndex(q=>Math.hypot(q.p.x-o.p.x,q.p.z-o.p.z)<14)===i);
    const poleGeo=new THREE.CylinderGeometry(0.05,0.05,2.6,8); poleGeo.translate(0,1.3,0);
    const poles=new THREE.InstancedMesh(poleGeo,mats.darkMetal,uniq.length);
    const panelMat=new THREE.MeshStandardMaterial({map:chevronTexture(),roughness:0.6});
    const panelGeo=new THREE.BoxGeometry(1.35,0.95,0.06); panelGeo.translate(0,2.35,0);
    const panels=new THREE.InstancedMesh(panelGeo,panelMat,uniq.length);
    uniq.forEach((o,i)=>{ setI(poles,i,o.p,0,1,1,1); setI(panels,i,o.p,o.ry,1,1,1); });
    panels.castShadow=true; props.add(poles,panels); props.userData.chevrons=uniq.length;
  }
  // seaside low wall (Z1, seaward side) + beach fence posts
  {
    const smp0=track.sampleAt(60); const seaSign=smp0.left.z>0?1:-1;
    const segLen=6; const count=Math.floor(track.zoneU.z2*track.length/segLen);
    const wallGeo=new THREE.BoxGeometry(0.55,0.95,segLen*0.98); wallGeo.translate(0,0.42,0);
    const walls=new THREE.InstancedMesh(wallGeo,mats.stoneWall,count);
    for(let i=0;i<count;i++){ const s=10+i*segLen; const smp=track.sampleAt(s);
      const p=smp.pos.clone().addScaledVector(smp.left,seaSign*(smp.width/2+4.2));
      setI(walls,i,new THREE.Vector3(p.x,track.terrainHeight(p.x,p.z)-0.1,p.z),Math.atan2(smp.tan.x,smp.tan.z),1,1,1); }
    walls.castShadow=true; walls.receiveShadow=true; props.add(walls);
    // flags on wall posts
    const flagCols=[0xc1272d,0xf2b705,0x2e7fb8,0x0d5c34,0xf2f2f2];
    const matsF=flagCols.map(c=>new THREE.MeshStandardMaterial({color:c,side:THREE.DoubleSide,roughness:0.9}));
    const fgroup=new THREE.Group();
    for(let i=0;i<14;i++){ const s=40+i*52; const smp=track.sampleAt(s);
      const p=smp.pos.clone().addScaledVector(smp.left,seaSign*(smp.width/2+4.2));
      const gy=track.terrainHeight(p.x,p.z);
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,4.4,8),mats.darkMetal);
      pole.position.set(p.x,gy+2.2,p.z); fgroup.add(pole);
      const flag=new THREE.Mesh(new THREE.PlaneGeometry(1.5,0.85,6,1),matsF[i%matsF.length]);
      flag.position.set(p.x+smp.tan.x*0.78,gy+3.9,p.z+smp.tan.z*0.78); flag.rotation.y=Math.atan2(smp.tan.x,smp.tan.z)+Math.PI/2; fgroup.add(flag);
    }
    props.add(fgroup);
  }
  // start gantry
  {
    const smp=track.sampleAt(24);
    const gantry=new THREE.Group(); gantry.name='start_gantry';
    gantry.position.copy(smp.pos); gantry.position.y=smp.pos.y; gantry.rotation.y=Math.atan2(smp.tan.x,smp.tan.z);
    const trussMat=mats.darkMetal;
    for(const sx of [-1,1]){
      const col=new THREE.Mesh(new THREE.BoxGeometry(0.55,6.4,0.55),trussMat); col.position.set(sx*(smp.width/2+1.6),3.2,0); col.castShadow=true; gantry.add(col);
      for(let i=0;i<5;i++){ const brace=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.14,0.7),trussMat); brace.position.set(sx*(smp.width/2+1.6),1+i*1.2,0); gantry.add(brace); }
    }
    const beam=new THREE.Mesh(new THREE.BoxGeometry(smp.width+3.4,1.5,0.5),trussMat); beam.position.y=6.6; beam.castShadow=true; gantry.add(beam);
    const bannerMat=new THREE.MeshBasicMaterial({map:canvasBanner('COSTA VERDE','GRAN PREMIO DEL LITORAL')});
    const banner=new THREE.Mesh(new THREE.PlaneGeometry(smp.width+2.6,1.25),bannerMat);
    banner.position.set(0,6.6,0.28); gantry.add(banner);
    const banner2=banner.clone(); banner2.position.z=-0.28; banner2.rotation.y=Math.PI; gantry.add(banner2);
    const floodMat=new THREE.MeshStandardMaterial({color:0x444444,emissive:0xffffff,emissiveIntensity:0.3}); nightMats.push(floodMat);
    for(let i=-2;i<=2;i++){ const fl=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.3,0.2),floodMat); fl.position.set(i*2.2,5.75,0.3); gantry.add(fl); }
    props.add(gantry);
    track.obstacles.push({x:smp.pos.x-smp.left.x*(smp.width/2+1.6),z:smp.pos.z-smp.left.z*(smp.width/2+1.6),r:0.6,rigid:false,kind:'gantry_post'});
  }
  // rocks: cliff base clusters + shoreline in water (+ foam rings)
  {
    const geo=new THREE.DodecahedronGeometry(1,0);
    const pts=[];
    // cliff base (Z2 inner side)
    for(let s=track.zoneU.z2*track.length;s<track.zoneU.z3*track.length;s+=9){
      const smp=track.sampleAt(s);
      const pA=smp.pos.clone().addScaledVector(smp.left,9), pB=smp.pos.clone().addScaledVector(smp.left,-9);
      const side=track.naturalHeight(pA.x,pA.z)>track.naturalHeight(pB.x,pB.z)?1:-1;
      for(let k=0;k<2;k++){ const p=smp.pos.clone().addScaledVector(smp.left,side*(smp.width/2+6.5+rng()*7));
        p.x+=smp.tan.x*(rng()-0.5)*8; p.z+=smp.tan.z*(rng()-0.5)*8;
        const sc=0.7+rng()*2.4; pts.push({x:p.x,z:p.z,y:track.terrainHeight(p.x,p.z),sc,ry:rng()*6.28,rigid:sc>1.6}); }
    }
    // shoreline rocks in sea (Z1 seaward, terrain below water)
    const smp0=track.sampleAt(120); const seaSign=smp0.left.z>0?1:-1;
    for(let s=30;s<track.zoneU.z2*track.length;s+=16){
      const smp=track.sampleAt(s); const p=smp.pos.clone().addScaledVector(smp.left,seaSign*(40+rng()*35));
      const gy=track.terrainHeight(p.x,p.z); const sc=1+rng()*3.2;
      pts.push({x:p.x,z:p.z,y:Math.max(gy,-1.2),sc,ry:rng()*6.28,rigid:false,shore:true});
    }
    // scattered hillside boulders in Z4
    for(let i=0;i<40;i++){ const s=lerp(track.zoneU.z4*track.length,track.length,rng()); const smp=track.sampleAt(s);
      const side=rng()<0.5?-1:1; const p=smp.pos.clone().addScaledVector(smp.left,side*(smp.width/2+8+rng()*40));
      const sc=0.8+rng()*2.2; pts.push({x:p.x,z:p.z,y:track.terrainHeight(p.x,p.z),sc,ry:rng()*6.28,rigid:sc>1.5}); }
    const im=new THREE.InstancedMesh(geo,mats.rock,pts.length);
    pts.forEach((r,i)=>{ setI(im,i,new THREE.Vector3(r.x,r.y+r.sc*0.18,r.z),r.ry,r.sc,r.sc*(0.65+rng()*0.3),r.sc); });
    im.castShadow=true; im.receiveShadow=true; props.add(im);
    for(const r of pts) if(r.rigid) track.obstacles.push({x:r.x,z:r.z,r:r.sc*0.8,rigid:true,kind:'boulder'});
    // foam rings around shore rocks
    const rings=[];
    for(const r of pts.filter(p=>p.shore)){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(r.sc*1.35,0.14,6,26).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:0xeef4f2,transparent:true,opacity:0.55,depthWrite:false}));
      ring.position.set(r.x,0.12,r.z); ring.renderOrder=3; props.add(ring); rings.push(ring);
    }
    props.userData.rockRings=rings;
    props.userData.rockCount=pts.length;
  }
  // overlook pad in Z2 (vista over Z1)
  {
    const smp=track.sampleAt(track.zoneU.z2*track.length+520);
    const p=smp.pos.clone().addScaledVector(smp.left,-(smp.width/2+6)); // seaward-ish side chosen fixed; pad follows terrain
    const pad=new THREE.Mesh(new THREE.CylinderGeometry(6,6.5,0.5,20),mats.concrete);
    pad.position.set(p.x,track.terrainHeight(p.x,p.z)+0.1,p.z); pad.receiveShadow=true; props.add(pad);
    const scope=new THREE.Group(); scope.position.set(p.x,track.terrainHeight(p.x,p.z)+0.35,p.z);
    const post=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.09,1.2,8),mats.darkMetal); post.position.y=0.6; scope.add(post);
    const tube=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.11,0.7,10).rotateX(Math.PI/2.4),mats.metal); tube.position.y=1.25; scope.add(tube);
    props.add(scope);
  }
  group.userData.props=props.userData; group.userData.lampPoolMat=props.userData.lampPoolMat;
}
function buildBridge(track,group,mats){
  const g=new THREE.Group(); g.name='bridge_z4';
  const near=track.nearest(BRIDGE_CENTER[0],BRIDGE_CENTER[1]);
  const sC=near.sApprox;
  const len=84;
  // deck under road
  {
    const deck=ribbonMesh(track,{s0:sC-len/2,s1:sC+len/2,step:4,lat0:-7.4,lat1:7.4,yOff:-0.55,vScale:1/8,uScale:1/8},mats.concrete);
    g.add(deck);
    // parapets
    for(const side of [-1,1]){
      const par=ribbonMesh(track,{s0:sC-len/2,s1:sC+len/2,step:4,lat0:side*6.9,lat1:side*7.3,yOff:0.55,vScale:1/8,uScale:1/8},mats.stoneWall);
      g.add(par);
    }
  }
  // piers from gorge floor
  for(const ds of [-22,0,22]){
    const smp=track.sampleAt(sC+ds);
    const gy=track.naturalHeight(smp.pos.x,smp.pos.z)-1.5; // gorge floor (unblended), not road-level blend
    const topY=smp.pos.y-0.5; const h=Math.max(3,topY-gy);
    const pier=new THREE.Mesh(new THREE.CylinderGeometry(1.5,2.1,h,14),mats.stoneWall);
    pier.position.set(smp.pos.x,(gy+topY)/2,smp.pos.z); pier.castShadow=true; pier.receiveShadow=true; g.add(pier);
    const pier2=pier.clone(); pier2.position.x+=smp.left.x*3.4; pier2.position.z+=smp.left.z*3.4; g.add(pier2);
    const pier3=pier.clone(); pier3.position.x-=smp.left.x*3.4; pier3.position.z-=smp.left.z*3.4; g.add(pier3);
  }
  // arch face (side profile) — half torus under deck across track width direction
  {
    const smp=track.sampleAt(sC);
    const arch=new THREE.Mesh(new THREE.TorusGeometry(11,1.1,10,28,Math.PI),mats.stoneWall);
    arch.position.set(smp.pos.x,smp.pos.y-12.6,smp.pos.z);
    arch.rotation.y=Math.atan2(smp.tan.x,smp.tan.z); arch.rotation.z=0;
    arch.castShadow=true; g.add(arch);
  }
  // abutments
  for(const ds of [-len/2-3,len/2+3]){
    const smp=track.sampleAt(sC+ds);
    const ab=new THREE.Mesh(new THREE.BoxGeometry(15,5,4),mats.stoneWall);
    ab.position.set(smp.pos.x,smp.pos.y-2.2,smp.pos.z); ab.rotation.y=Math.atan2(smp.tan.x,smp.tan.z);
    ab.castShadow=true; ab.receiveShadow=true; g.add(ab);
  }
  group.add(g);
  group.userData.bridge={sCenter:sC, length:len};
}



