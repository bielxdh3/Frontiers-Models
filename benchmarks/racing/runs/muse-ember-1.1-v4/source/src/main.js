import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Track, clamp, lerp, smoothstep } from './track.js';
import { CONTROL_POINTS } from './trackdef.js';
import { buildWorld, windUniform } from './world.js';
import { buildCar, LIVERIES } from './cars.js';
import { makeCarState, placeOnGrid, stepCar, aiControl, updateProgress, forwardVec, rightVec } from './game.js';
import { AudioEngine } from './audio.js';

const params=new URLSearchParams(location.search);
const $=id=>document.getElementById(id);
const fmtTime=s=>{ if(!isFinite(s)||s<=0) return '—'; const m=Math.floor(s/60), sec=s-m*60; return `${m}:${sec.toFixed(1).padStart(4,'0')}`; };
function toast(msg,ms=6000){ const t=$('toast'); t.textContent=msg; t.classList.remove('hidden'); setTimeout(()=>t.classList.add('hidden'),ms); }

const setup={laps:3,difficulty:'normal',tod:params.get('tod')||'golden',quality:params.get('quality')||'high'};
const selection={model:'gt',livery:0};
let renderer,scene,camera,track,world,audio;
let sunLight,hemiLight,moonLight;
let envGolden,envNight,bgGolden,bgNight;
let composer=null,ssaoPass=null,bloomPass=null,smaaPass=null,useComposer=false,softwareRenderer=false,gpuNameStr='unknown';
let allCars=[]; // {state,car,name,isPlayer,aiInput}
let mode='loading'; // menu,garage,setup,gridintro,countdown,racing,paused,results,pose
let prevMode='';
let raceTime=0,countdownT=0,introT=0,raceLaps=3;
let camMode='chase';
let poseCam=null;
let paused=false;
let timescale=parseFloat(params.get('timescale')||'1');
let autopilot=params.get('autopilot')==='1';
let fpsSamples=[],frameCount=0,fpsTimer=0,fpsAvg=0,fpsLow=0;
let camYawSmooth=null,camPosSmooth=null;
let lastInput={steer:0,throttle:0,brake:0,nitro:false};
let audioInitPromise=null;
let resultsShown=false;
const keys=new Set();
let cameraToggleLatch=false,pauseLatch=false;
const clock={last:performance.now(),t:0};
const particles={max:260,pts:null,vel:null,life:null,geo:null};
let scrapeCooldown=0,gateMsgT=0;

async function init(){
  $('loadmsg').textContent='Creating renderer…';
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const gl=renderer.getContext();
  try{ const ext=gl.getExtension('WEBGL_debug_renderer_info'); const rn=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';
    softwareRenderer=/swiftshader|llvmpipe|software/i.test(String(rn)); gpuNameStr=String(rn||'unknown'); }catch(e){}
  renderer.setSize(innerWidth,innerHeight);
  $('app').appendChild(renderer.domElement);
  scene=new THREE.Scene();
  scene.background=new THREE.Color(0x1a2736);
  scene.fog=new THREE.FogExp2(0xe6b183,0.00042);
  camera=new THREE.PerspectiveCamera(66,innerWidth/innerHeight,0.1,7000);
  camera.position.set(-650,8,640);
  // lights
  hemiLight=new THREE.HemisphereLight(0xbfd4e8,0x4a4238,0.35); scene.add(hemiLight);
  sunLight=new THREE.DirectionalLight(0xffc98a,3.2);
  sunLight.castShadow=true;
  sunLight.shadow.mapSize.set(4096,4096);
  sunLight.shadow.camera.left=-140; sunLight.shadow.camera.right=140; sunLight.shadow.camera.top=140; sunLight.shadow.camera.bottom=-140;
  sunLight.shadow.camera.near=10; sunLight.shadow.camera.far=520; sunLight.shadow.bias=-0.00015; sunLight.shadow.normalBias=0.30;
  scene.add(sunLight); scene.add(sunLight.target);
  moonLight=new THREE.DirectionalLight(0x8fb4e8,0.4); moonLight.position.set(-200,300,-150); scene.add(moonLight);
  const amb=new THREE.AmbientLight(0x24344a,0.35); scene.add(amb);

  $('loadmsg').textContent='Loading circuit definition (track.json)…';
  let def=CONTROL_POINTS;
  try{ const r=await fetch('track.json'); if(r.ok){ const j=await r.json(); if(j.controlPoints&&j.controlPoints.length>=8) def=j.controlPoints; } }catch(e){}
  track=new Track(def);
  const val=track.validateWorld();
  window.__trackValidation=val;
  if(!val.ok) console.warn('validateWorld issues',val.errors.slice(0,5));

  $('loadmsg').textContent='Building terrain, village, woods…';
  await new Promise(r=>setTimeout(r,30));
  world=buildWorld(track,renderer);
  scene.add(world.group);
  const val2=track.validateWorld();
  window.__trackValidation=val2;
  if(!val2.ok) console.warn('validateWorld after build',val2.errors.slice(0,8));

  $('loadmsg').textContent='Building cars…';
  await new Promise(r=>setTimeout(r,30));
  createGridCars();
  scene.add(...allCars.map(c=>c.car.group));
  placeGrid();

  $('loadmsg').textContent='Loading sky HDRIs (CC0)…';
  const pmrem=new THREE.PMREMGenerator(renderer);
  const loadEnv=async(file)=>{
    const tex=await new RGBELoader(THREE.DefaultLoadingManager).loadAsync(file);
    tex.mapping=THREE.EquirectangularReflectionMapping; tex.colorSpace=THREE.SRGBColorSpace;
    const env=pmrem.fromEquirectangular(tex).texture; return {tex,env};
  };
  try{
    const g=await loadEnv('assets/hdri/belfast_sunset_puresky_2k.hdr'); bgGolden=g.tex; envGolden=g.env;
    const n=await loadEnv('assets/hdri/rogland_moonlit_night_2k.hdr'); bgNight=n.tex; envNight=n.env;
  }catch(e){ console.warn('HDRI failed',e); }
  applyTimeOfDay(setup.tod,true);
  setupComposer();
  applyQuality(setup.quality,true);
  initParticles();
  initMinimap();
  wireUI();
  wireInput();
  addEventListener('resize',onResize);
  onResize();
  // tach ticks
  buildTachTicks();
  // first pointer = audio unlock
  const unlock=()=>{ ensureAudio(); };
  addEventListener('pointerdown',unlock,{once:false});
  addEventListener('keydown',unlock,{once:false});
  document.addEventListener('pointerdown',()=>{ if(audio&&audio.ctx&&audio.ctx.state==='suspended') audio.ctx.resume().catch(()=>{}); });
  mode='menu';
  $('loading').classList.add('hidden');
  showScreen('scrMenu');
  if(params.get('pose')){ /* handled after ready */ }
  if(autopilot||params.get('autorace')==='1'){
    startRace({fromParams:true});
  }
  requestAnimationFrame(loop);
  if(window.__resolveReady) window.__resolveReady();
}
function ensureAudio(){
  if(audio&&audio.ready) return audioInitPromise;
  if(!audio) audio=new AudioEngine();
  if(!audioInitPromise) audioInitPromise=audio.init().then(()=>{ audio.setVolumes({master:parseFloat($('volMaster').value)/100,sfx:parseFloat($('volSfx').value)/100}); }).catch(e=>console.warn('audio init',e));
  return audioInitPromise;
}
function loadEnvTexture(){}
function setupComposer(){
  composer=new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  try{
    ssaoPass=new SSAOPass(scene,camera,innerWidth,innerHeight);
    ssaoPass.kernelRadius=18; ssaoPass.minDistance=0.4; ssaoPass.maxDistance=6;
    composer.addPass(ssaoPass);
  }catch(e){ ssaoPass=null; console.warn('SSAO unavailable',e); }
  bloomPass=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),0.20,0.5,0.92);
  composer.addPass(bloomPass);
  smaaPass=new SMAAPass(innerWidth,innerHeight);
  composer.addPass(smaaPass);
  composer.addPass(new OutputPass());
}
function applyQuality(q,force=false){
  setup.quality=q;
  document.querySelectorAll('#segQuality button,#segQuality2 button').forEach(b=>b.classList.toggle('on',b.dataset.v===q));
  const high=q==='high';
  const dpr=window.devicePixelRatio||1;
  const pr=high?(softwareRenderer?0.8:Math.min(dpr,1.75)):(softwareRenderer?0.62:Math.min(dpr,1.25));
  renderer.setPixelRatio(pr);
  if(composer) composer.setPixelRatio(pr);
  useComposer=high;
  if(ssaoPass) ssaoPass.enabled=!softwareRenderer; // software GL fallback declared in stats/report
  if(bloomPass) bloomPass.enabled=!softwareRenderer; // UnrealBloom mip chain corrupts tiles on SwiftShader at 1080p (verified); real GPUs keep bloom
  const shadowSize=high?(softwareRenderer?2048:4096):1024;
  if(sunLight.shadow.mapSize.x!==shadowSize){
    sunLight.shadow.mapSize.set(shadowSize,shadowSize);
    if(sunLight.shadow.map){ sunLight.shadow.map.dispose(); sunLight.shadow.map=null; }
  }
  onResize();
}
function applyTimeOfDay(tod,force=false){
  setup.tod=tod;
  document.querySelectorAll('#segTod button').forEach(b=>b.classList.toggle('on',b.dataset.v===tod));
  const night=tod==='night';
  if(night){
    if(bgNight){ scene.background=bgNight; scene.backgroundIntensity=0.34; }
    if(envNight) scene.environment=envNight;
    if('environmentIntensity' in scene) scene.environmentIntensity=0.22;
    scene.fog=new THREE.FogExp2(0x0a1626,0.00075);
    renderer.toneMappingExposure=0.88;
    sunLight.intensity=0.06; sunLight.color.set(0x8fb4e8);
    moonLight.intensity=0.5; hemiLight.intensity=0.10; hemiLight.color.set(0x33455e); hemiLight.groundColor.set(0x11161d);
    if(world) world.waterUniforms.uNight.value=1;
  } else {
    if(bgGolden){ scene.background=bgGolden; scene.backgroundIntensity=0.52; }
    if(envGolden) scene.environment=envGolden;
    if('environmentIntensity' in scene) scene.environmentIntensity=0.38;
    scene.fog=new THREE.FogExp2(0xe8b183,0.00026);
    renderer.toneMappingExposure=1.02;
    sunLight.intensity=3.4; sunLight.color.set(0xffc07a);
    moonLight.intensity=0.0; hemiLight.intensity=0.30; hemiLight.color.set(0xcfe0f0); hemiLight.groundColor.set(0x5a4c3c);
    if(world) world.waterUniforms.uNight.value=0;
  }
  for(const c of allCars||[]){ c.car.setNight(night); tuneCarSpotlights(); }
  if(world){
    for(const m of world.nightMats) m.emissiveIntensity=night?1.5:0.07;
    if(world.group.userData.lampPoolMat) world.group.userData.lampPoolMat.opacity=night?0.12:0;
    for(const fm of (world.group.userData.foliageMats||[])){ fm.emissive.set(night?0x0a1408:0x59471e); fm.emissiveIntensity=night?0.18:0.30; }
  }
  // sun direction: low over the sea ahead of Z1 eastbound start (east/south-east), warm key vs cool fill
  window.__sunDirVec=new THREE.Vector3(0.72,0.20,0.62).normalize();
  if(world) world.waterUniforms.uSunDir.value.copy(window.__sunDirVec);
  if(world) world.waterUniforms.uSunColor.value.set(night?0x9db8e8:0xff9a4d);
}
function tuneCarSpotlights(){
  if(!allCars.length) return;
  const night=setup.tod==='night';
  const player=allCars[0];
  const sorted=allCars.slice(1).map(c=>({c,d:c.state.pos.distanceTo(player.state.pos)})).sort((a,b)=>a.d-b.d);
  allCars.forEach((c,i)=>{
    if(i===0){ c.car.spot.intensity=night?300:0; c.car.beam.visible=night&&camMode!=='cockpit'; }
    else { const near2=sorted.slice(0,2).includes(sorted.find(s=>s.c===c));
      c.car.spot.intensity=(night&&near2)?220:0; c.car.beam.visible=night; }
  });
}
function onResize(){
  if(!camera||!renderer) return;
  const w=innerWidth,h=innerHeight;
  camera.aspect=w/h; camera.updateProjectionMatrix();
  renderer.setSize(w,h);
  if(composer) composer.setSize(w,h);
}
// ================= Cars / grid =================
const AI_NAMES=['M. ARELLANO','J. OKAFOR','S. LINDQVIST','R. TANAKA','P. MOREAU'];
const AI_SPECS=[{m:'gt',l:1},{m:'hatch',l:2},{m:'gt',l:3},{m:'hatch',l:4},{m:'gt',l:5}];
function createGridCars(){
  for(const c of allCars) scene.remove(c.car.group);
  allCars=[];
  const mk=(model,livery,name,isPlayer)=>{
    const car=buildCar(model,LIVERIES[livery]);
    const state=makeCarState(car);
    const rec={state,car,name,isPlayer,aiInput:{steer:0,throttle:0,brake:1,nitro:false}};
    return rec;
  };
  allCars.push(mk(selection.model,selection.livery,'YOU',true));
  AI_SPECS.forEach((s,i)=>allCars.push(mk(s.m,s.l,AI_NAMES[i],false)));
  window.__cars=allCars;
}
const START_LINE_S=40;
function placeGrid(){
  const order=allCars.slice().reverse(); // AI pole, player at back of this reversed order placement rows
  // grid order: AI[0] pole ... player last row
  const gridOrder=[allCars[1],allCars[2],allCars[3],allCars[4],allCars[5],allCars[0]];
  gridOrder.forEach((rec,i)=>{
    const row=Math.floor(i/2), col=i%2;
    const sBehind=16+row*8.5;
    const s=((START_LINE_S-sBehind)%track.length+track.length)%track.length;
    const lat=(col===0?-2.6:2.6);
    placeOnGrid(track,rec.state,s,lat);
    rec.state.rel0=-sBehind; rec.state.unwrapped0=rec.state.unwrapped;
    rec.state.resets=0;
    rec.state.gateIdx=0; rec.state.gatesPassed=0; rec.state.validLap=true; rec.state.lapStartRel=0;
    updateProgress(track,rec.state,0);
    rec.state.rel0=-sBehind; rec.state.unwrapped0=rec.state.unwrapped;
  });
  camYawSmooth=null;
}
function relProgress(state){
  return (state.rel0||0)+((state.unwrapped||0)-(state.unwrapped0||0));
}
function rebuildPlayerCar(){
  const old=allCars[0];
  const car=buildCar(selection.model,LIVERIES[selection.livery]);
  scene.remove(old.car.group);
  old.state.car=car; old.car=car;
  scene.add(car.group);
  // keep place: re-place at same slot
  const s=old.state.lastS;
  placeOnGrid(track,old.state,s,old.state.lateral||0);
  old.state.rel0=old.state.rel0??-44; updateProgress(track,old.state,0);
  applyTimeOfDay(setup.tod,true);
}
// ================= Particles =================
function initParticles(){
  const N=particles.max;
  particles.geo=new THREE.BufferGeometry();
  particles.positions=new Float32Array(N*3); particles.vel=new Float32Array(N*3); particles.life=new Float32Array(N);
  particles.geo.setAttribute('position',new THREE.BufferAttribute(particles.positions,3));
  const mat=new THREE.PointsMaterial({color:0xcbb99c,size:1.6,sizeAttenuation:true,transparent:true,opacity:0.42,depthWrite:false});
  particles.pts=new THREE.Points(particles.geo,mat); particles.pts.frustumCulled=false; scene.add(particles.pts);
  for(let i=0;i<N;i++){ particles.positions[i*3+1]=-50; }
}
function spawnParticle(x,y,z,vx,vy,vz,life){
  if(!particles.pts) return;
  for(let i=0;i<particles.max;i++) if(particles.life[i]<=0){
    particles.life[i]=life; particles.positions.set([x,y,z],i*3); particles.vel.set([vx,vy,vz],i*3); return; }
}
function updateParticles(dt){
  if(!particles.pts) return;
  for(let i=0;i<particles.max;i++){ if(particles.life[i]<=0) continue;
    particles.life[i]-=dt;
    if(particles.life[i]<=0){ particles.positions[i*3+1]=-50; continue; }
    particles.positions[i*3]+=particles.vel[i*3]*dt;
    particles.positions[i*3+1]+=particles.vel[i*3+1]*dt;
    particles.positions[i*3+2]+=particles.vel[i*3+2]*dt;
    particles.vel[i*3+1]+=1.2*dt;
  }
  particles.geo.attributes.position.needsUpdate=true;
}
// ================= Collisions =================
function collideAll(dt,statics=true){
  const t=clock.t;
  // car-car (two axle circles per car)
  const axlePts=allCars.map(rec=>{
    const f=forwardVec(rec.state.yaw);
    return [
      rec.state.pos.clone().addScaledVector(f,rec.state.car.spec.frontAxle),
      rec.state.pos.clone().addScaledVector(f,rec.state.car.spec.rearAxle),
    ];
  });
  for(let i=0;i<allCars.length;i++) for(let j=i+1;j<allCars.length;j++){
    for(let a=0;a<2;a++) for(let b=0;b<2;b++){
      const pa=axlePts[i][a], pb=axlePts[j][b];
      const dx=pb.x-pa.x, dz=pb.z-pa.z; const d2=dx*dx+dz*dz; const minD=2.0;
      if(d2>=minD*minD||d2<1e-6) continue;
      const d=Math.sqrt(d2), push=(minD-d)/2, nx=dx/d, nz=dz/d;
      const si=allCars[i].state, sj=allCars[j].state;
      si.pos.x-=nx*push; si.pos.z-=nz*push; sj.pos.x+=nx*push; sj.pos.z+=nz*push;
      const relV=(sj.vel.x-si.vel.x)*nx+(sj.vel.z-si.vel.z)*nz;
      if(relV<0){
        const imp=-relV*0.45;
        si.vel.x-=nx*imp; si.vel.z-=nz*imp; sj.vel.x+=nx*imp; sj.vel.z+=nz*imp;
        si.yaw+= (a===0?1:-1)*imp*0.004; sj.yaw+= (b===0?-1:1)*imp*0.004;
        if((i===0||j===0)&&Math.abs(relV)>2.5&&audio&&audio.ready) audio.impact(Math.abs(relV));
      }
    }
  }
  // buildings OBB + church + rigid obstacles + guardrail
  if(!statics) return;
  const buildings=(world.group.userData.buildingsDetailed)||[];
  for(const rec of allCars){
    const st=rec.state; const n=track.nearest(st.pos.x,st.pos.z); const half=n.sample.width/2;
    // guardrail clamp in Z2 on low side
    if(n.sample.zone==='z2'){
      const pA=n.sample.pos.clone().addScaledVector(n.sample.left,9), pB=n.sample.pos.clone().addScaledVector(n.sample.left,-9);
      const railSide=track.naturalHeight(pA.x,pA.z)<track.naturalHeight(pB.x,pB.z)?1:-1;
      if(Math.sign(n.lateral)===railSide&&Math.abs(n.lateral)>half+1.05){
        const target=railSide*(half+1.05);
        const delta=target-n.lateral;
        st.pos.x+=n.sample.left.x*delta; st.pos.z+=n.sample.left.z*delta;
        const vn=st.vel.dot(n.sample.left);
        if((railSide>0&&vn>0)||(railSide<0&&vn<0)){
          st.vel.addScaledVector(n.sample.left,-vn*1.15);
          if(rec.isPlayer&&t>scrapeCooldown&&Math.abs(vn)>1.2){ scrapeCooldown=t+0.22; if(audio&&audio.ready) audio.scrape(clamp(Math.abs(vn)/6,0.2,1)); }
        }
      }
    }
    // buildings (only near village)
    if(n.sample.zone==='z3'){
      for(const b of buildings){
        const dx=st.pos.x-b.pos.x, dz=st.pos.z-b.pos.z;
        if(dx*dx+dz*dz>900) continue;
        const lx=dx*b.xAxis.x+dz*b.xAxis.z;
        const lz=dx*b.frontDir.x+dz*b.frontDir.z;
        const hx=b.w/2+0.95, hz=b.d/2+0.95;
        if(Math.abs(lx)<hx&&Math.abs(lz)<hz){
          const penX=hx-Math.abs(lx), penZ=hz-Math.abs(lz);
          let pushVec;
          if(penX<penZ){ const sgn=lx>=0?1:-1; pushVec=b.xAxis.clone().multiplyScalar(sgn*penX); }
          else { const sgn=lz>=0?1:-1; pushVec=b.frontDir.clone().multiplyScalar(sgn*penZ); }
          st.pos.add(pushVec);
          const vn=st.vel.dot(pushVec.clone().normalize());
          if(vn<0){ st.vel.addScaledVector(pushVec.clone().normalize(),-vn*1.25);
            if(rec.isPlayer&&audio&&audio.ready&&Math.abs(vn)>2) audio.impact(Math.abs(vn)); }
        }
      }
    }
    // tree/boulder circles
    for(const o of track.obstacles){
      if(!o.rigid) continue;
      const dx=st.pos.x-o.x, dz=st.pos.z-o.z; const rr=o.r+1.0;
      const d2=dx*dx+dz*dz; if(d2>=rr*rr||d2<1e-6) continue;
      const d=Math.sqrt(d2), nx=dx/d, nz=dz/d, push=rr-d;
      st.pos.x+=nx*push; st.pos.z+=nz*push;
      const vn=st.vel.x*nx+st.vel.z*nz;
      if(vn<0){ st.vel.x-=1.3*vn*nx; st.vel.z-=1.3*vn*nz;
        if(rec.isPlayer&&audio&&audio.ready&&Math.abs(vn)>2) audio.impact(Math.abs(vn)); }
    }
  }
}
// ================= Visual sync (same render step as chassis: wheels are chassis children) =================
function applyCarVisual(rec,dt,t){
  const st=rec.state, car=rec.car, spec=car.spec;
  const f=forwardVec(st.yaw), r=rightVec(st.yaw);
  const wheelGround=(lx,lz)=>{
    const wx=st.pos.x+f.x*lz+r.x*lx, wz=st.pos.z+f.z*lz+r.z*lx;
    return track.groundY(wx,wz);
  };
  const gFL=wheelGround(-(spec.wid/2-0.35),spec.frontAxle), gFR=wheelGround((spec.wid/2-0.35),spec.frontAxle);
  // NOTE local +X is car-left; wheels FL/FR keys: FL at x=-(w/2) in build (car-right in world terms) — labels only.
  const gRL=wheelGround(-(spec.wid/2-0.35),spec.rearAxle), gRR=wheelGround((spec.wid/2-0.35),spec.rearAxle);
  const avg=(gFL+gFR+gRL+gRR)/4;
  const pitch=Math.atan2((gFL+gFR)/2-(gRL+gRR)/2,spec.wheelbaseLen);
  const roll=Math.atan2((gFR+gRR)/2-(gFL+gRL)/2,spec.wid-0.7);
  const vib=(mode==='racing'||mode==='countdown')?Math.sin(t*47+st.pos.x)*0.004*Math.min(1,(st.speed||0)/30):0;
  car.group.position.set(st.pos.x,avg+0.02+vib,st.pos.z);
  car.group.rotation.order='YXZ';
  car.group.rotation.y=st.yaw;
  car.group.rotation.x=-pitch;
  car.group.rotation.z=roll;
  // body roll/pitch from acceleration (visual subgroup)
  const latA=(st.yawRate||0)*(st.fwdSpeed||0);
  const longA=st._longA||0;
  car.bodyG.rotation.z=THREE.MathUtils.clamp(-latA*0.0055,-0.09,0.09);
  car.bodyG.rotation.x=THREE.MathUtils.clamp(longA*0.0035,-0.06,0.06);
  // wheels: steering yaw on front pivots, spin on spin groups, suspension travel — updated now, same step
  const spinDelta=(st.fwdSpeed||0)*dt/spec.wheelR;
  st._spin=(st._spin||0)+spinDelta;
  for(const key of ['FL','FR','RL','RR']){
    const w=car.wheels[key]; if(!w) continue;
    w.spin.rotation.x=st._spin%(Math.PI*2);
    if(key==='FL'||key==='FR') w.steer.rotation.y=st.steerVis*1.45;
    const gz=key[0]==='F'?(key==='FL'?gFL:gFR):(key==='RL'?gRL:gRR);
    w.steer.position.y=spec.wheelR+THREE.MathUtils.clamp((gz-avg)*0.65,-0.12,0.12);
  }
  // cockpit: steering wheel + needles (player)
  if(rec.isPlayer){
    car.wheelSpin.rotation.z=-st.steerVis*7.5; // exaggerated lock-to-lock reads clearly; sign: A(left)=CCW for driver
    if(car.needles[0]) car.needles[0].rotation.z=lerp(2.15,-2.15,st.rpmNorm||0.15);
    if(car.needles[1]) car.needles[1].rotation.z=lerp(2.15,-2.15,clamp(Math.abs(st.fwdSpeed||0)/68,0,1));
    car.setNitro(!!st.nitroActive,t);
    car.setBrake(!!st.brake&&st.brake>0.1);
  } else {
    car.setNitro(!!st.nitroActive,t);
    car.setBrake(!!st.brake&&st.brake>0.1);
  }
}
// ================= Input =================
function wireInput(){
  addEventListener('keydown',e=>{
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if(e.code==='KeyC'&&!e.repeat) toggleCamera();
    if(e.code==='Escape'&&!e.repeat) togglePauseKey();
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>keys.clear());
}
function toggleCamera(){
  if(mode!=='racing'&&mode!=='countdown'&&mode!=='gridintro'&&mode!=='pose') return;
  camMode=camMode==='chase'?'cockpit':'chase';
  tuneCarSpotlights();
  if(ensureAudio()){}
  const blob=allCars[0].car.group.children.find(c=>c.geometry&&c.geometry.type==='PlaneGeometry');
}
function togglePauseKey(){
  if(mode==='racing'||mode==='countdown'||mode==='gridintro') pauseRace(true);
  else if(mode==='paused') pauseRace(false);
}
function readPlayerInput(){
  let steer=0,throttle=0,brake=0,nitro=false;
  if(keys.has('KeyW')||keys.has('ArrowUp')) throttle=1;
  if(keys.has('KeyS')||keys.has('ArrowDown')) brake=1;
  if(keys.has('KeyA')||keys.has('ArrowLeft')) steer+=1;
  if(keys.has('KeyD')||keys.has('ArrowRight')) steer-=1;
  if(keys.has('ShiftLeft')||keys.has('ShiftRight')) nitro=true;
  // gamepad
  const gps=navigator.getGamepads?navigator.getGamepads():[];
  for(const gp of gps){ if(!gp) continue;
    const rt=gp.buttons[7]?gp.buttons[7].value:0, lt=gp.buttons[6]?gp.buttons[6].value:0;
    if(rt>0.04) throttle=Math.max(throttle,rt);
    if(lt>0.04) brake=Math.max(brake,lt);
    const ax=gp.axes[0]||0;
    if(Math.abs(ax)>0.12) steer=clamp(steer-ax,-1,1);
    const nb=gp.buttons[0]||gp.buttons[2]||gp.buttons[5];
    if(nb&&nb.pressed) nitro=true;
    const camBtn=gp.buttons[3]&&gp.buttons[3].pressed;
    if(camBtn&&!cameraToggleLatch){ cameraToggleLatch=true; toggleCamera(); } else if(!camBtn) cameraToggleLatch=false;
    const st=gp.buttons[9]&&gp.buttons[9].pressed;
    if(st&&!pauseLatch){ pauseLatch=true; togglePauseKey(); } else if(!st) pauseLatch=false;
    break;
  }
  if(keys.has('KeyW')===false&&keys.has('ArrowUp')===false&&throttle>0&&!navigator.getGamepads?.()[0]) throttle=0;
  return {steer:clamp(steer,-1,1),throttle,brake,nitro};
}
// ================= Race flow =================
function showScreen(id){
  for(const s of ['scrMenu','scrGarage','scrSetup','scrPause','scrSettings','scrResults']) $(s).classList.toggle('hidden',s!==id);
  if(!id) for(const s of ['scrMenu','scrGarage','scrSetup','scrPause','scrSettings','scrResults']) $(s).classList.add('hidden');
}
function startRace(opts={}){
  ensureAudio();
  applyTimeOfDay(setup.tod);
  applyQuality(setup.quality);
  raceLaps=setup.laps;
  placeGrid();
  for(const rec of allCars){ const st=rec.state; st.finished=false; st.finishTime=0; st.bestLap=Infinity; st.lastLap=0; st.lapStartT=0; st.gateIdx=0; st.gatesPassed=0; st._prevRel=relProgress(st); st._spin=0; }
  raceTime=0; countdownT=0; introT=0; resultsShown=false; paused=false; poseCam=null;
  camMode=params.get('camera')==='cockpit'?'cockpit':'chase';
  $('hud').classList.remove('hidden');
  showScreen(null);
  mode=opts.quick?'countdown':'gridintro';
  $('msgCenter').classList.remove('hidden'); $('msgSub').classList.remove('hidden');
  if(audio&&audio.ready) audio.setPaused(false);
  updateHUD(0);
}
function pauseRace(p){
  if(p&&mode!=='paused'){ prevMode=mode; mode='paused'; showScreen('scrPause'); if(audio&&audio.ready){ audio.setPaused(true); ensureAudio(); } }
  else if(!p&&mode==='paused'){ mode=prevMode||'racing'; showScreen(null); if(audio&&audio.ready) audio.setPaused(false); }
}
function finishRace(){
  mode='results';
  $('msgCenter').textContent='FINISH'; $('msgSub').textContent='';
  const rows=[];
  for(const rec of allCars){
    const st=rec.state; const rel=relProgress(st);
    const lapsDone=Math.floor(Math.max(0,rel)/track.length);
    let time=st.finishTime;
    if(!st.finished){ const remaining=Math.max(0,raceLaps*track.length-rel); const est=raceTime+remaining/Math.max(8,st.speed||10); time=est; }
    rows.push({rec,time:st.finished?st.finishTime:time,projected:!st.finished,best:st.bestLap,rel});
  }
  rows.sort((a,b)=>a.time-b.time);
  const tb=$('resBody'); tb.innerHTML='';
  rows.forEach((r,i)=>{
    const tr=document.createElement('tr'); if(r.rec.isPlayer) tr.className='me';
    tr.innerHTML=`<td>${i+1}</td><td>${r.rec.name}</td><td>${r.rec.car.spec.name} · #${r.rec.car.livery.number}</td><td>${fmtTime(r.best)}</td><td>${r.projected?'≈ ':''}${fmtTime(r.time)}</td>`;
    tb.appendChild(tr);
  });
  const myIdx=rows.findIndex(r=>r.rec.isPlayer);
  $('resTitle').textContent=myIdx===0?'Victory — Costa Verde Grand Prix':`Finished P${myIdx+1} — Costa Verde`;
  $('resSub').textContent=`${raceLaps} laps · ${setup.tod==='night'?'Night':'Golden Hour'} · ${setup.difficulty}`;
  setTimeout(()=>{ showScreen('scrResults'); if(audio&&audio.ready) audio.beep(880,0.4,0.25); },900);
}
const GATE_FRACS=[0.2,0.45,0.7,0.9];
function raceLogic(dt){
  raceTime+=dt;
  const player=allCars[0].state;
  for(const rec of allCars){
    const st=rec.state;
    const rel=relProgress(st);
    const prev=st._prevRel!==undefined?st._prevRel:rel;
    const lapLen=track.length;
    // gates (sequential, anti-cut)
    const relMod=((rel%lapLen)+lapLen)%lapLen; const prevMod=((prev%lapLen)+lapLen)%lapLen;
    if(st.gateIdx<GATE_FRACS.length){
      const g=GATE_FRACS[st.gateIdx]*lapLen;
      if(prevMod<g&&relMod>=g&&relMod-prevMod<lapLen*0.5){ st.gateIdx++; st.gatesPassed=st.gateIdx; }
    }
    // lap line crossing (rel increases through multiples of lapLen)
    const prevLap=Math.floor(prev/lapLen), curLap=Math.floor(rel/lapLen);
    if(curLap>prevLap){
      const lt=raceTime-(st.lapStartT||0);
      if(prev<0&&rel>=0){
        // first crossing from the grid: starts lap 1 timing, no lap counted
        st.lapStartT=raceTime;
      } else if(st.gatesPassed>=GATE_FRACS.length){
        st.lastLap=lt;
        if(lt>5){ st.bestLap=Math.min(st.bestLap,lt); }
        st.lap++;
      } else {
        if(rec.isPlayer){ $('msgSub').textContent='Lap not counted — missed checkpoint'; gateMsgT=2.5; }
      }
      st.gateIdx=0; st.gatesPassed=0; st.lapStartT=raceTime;
      if(!st.finished&&st.lap>raceLaps){
        st.finished=true; st.finishTime=raceTime;
        if(rec.isPlayer&&mode==='racing') finishRace();
      }
    }
    st._prevRel=rel;
  }
  // wrong way (player)
  const n=track.nearest(player.pos.x,player.pos.z);
  const along=player.vel.dot(n.sample.tan);
  const wrong=player.speed>4&&along<-2;
  $('wrongWay').classList.toggle('hidden',!wrong);
  if(gateMsgT>0){ gateMsgT-=dt; if(gateMsgT<=0&&mode==='racing') $('msgSub').textContent=''; }
}
// ================= Main loop =================
function loop(now){
  requestAnimationFrame(loop);
  const wallDt=Math.min(0.08,(now-clock.last)/1000||0.016); clock.last=now;
  const dt=wallDt;
  clock.t+=dt;
  windUniform.value=clock.t;
  if(world){ world.waterUniforms.uTime.value=clock.t; world.waterUniforms.uCamPos.value.copy(camera.position);
    // foam pulse
    world.foamMeshes.forEach((f,i)=>{ f.material.opacity=0.38+0.22*Math.sin(clock.t*0.9+i*1.7); });
    const rings=(world.group.userData.props&&world.group.userData.props.rockRings)||[];
    rings.forEach((r,i)=>{ const s=1+0.10*Math.sin(clock.t*1.1+i); r.scale.set(s,1,s); r.material.opacity=0.4+0.2*Math.sin(clock.t*1.1+i*1.3); });
  }
  const simActive=(mode==='racing'||mode==='countdown'||mode==='gridintro'||mode==='results'||mode==='pose');
  if(simActive&&!paused){
    // inputs
    let pInput;
    if(mode==='pose') pInput={steer:0,throttle:0,brake:1,nitro:false};
    else if(autopilot){ pInput=aiControl(track,allCars[0].state,allCars.slice(1).map(c=>c.state),'hard',dt); pInput.nitro=!!pInput.nitro; }
    else pInput=readPlayerInput();
    if(mode==='countdown'||mode==='gridintro'){ pInput={steer:0,throttle:0,brake:1,nitro:false}; if(autopilot&&mode==='gridintro'){} }
    if(mode==='results') pInput={steer:pInput.steer||0,throttle:0.25,brake:0,nitro:false};
    lastInput=pInput;
    // AI inputs
    for(let i=1;i<allCars.length;i++){
      const rec=allCars[i];
      if(mode==='countdown'||mode==='gridintro') rec.aiInput={steer:0,throttle:0,brake:1,nitro:false};
      else rec.aiInput=aiControl(track,rec.state,allCars.filter(c=>c!==rec).map(c=>c.state),setup.difficulty,dt);
    }
    // physics substeps (120 Hz)
    const stepDt=1/120; let simDt=dt*timescale;
    if(mode==='pose') simDt=0;
    if(mode==='gridintro'||mode==='countdown') simDt=dt; // held cars, cheap
    let steps=Math.min(60,Math.ceil(simDt/stepDt));
    const sdt=steps>0?simDt/steps:stepDt;
    const prevVel=allCars.map(rec=>rec.state.vel.clone());
    for(let k=0;k<steps;k++){
      const tt=clock.t;
      for(let i=0;i<allCars.length;i++){
        const rec=allCars[i]; const inp=i===0?pInput:rec.aiInput;
        const st=rec.state;
        const beforeF=st.fwdSpeed||0;
        stepCar(track,st,inp,sdt,{t:tt,topSpeed:i===0?60:58});
        st._longA=lerp(st._longA||0,(st.fwdSpeed-beforeF)/Math.max(sdt,1e-4),0.25);
        updateProgress(track,st,sdt);
      }
      collideAll(sdt,false);
    }
    collideAll(sdt,true);
    if(mode==='racing') raceLogic(simDt);
    // countdown / intro timers
    if(mode==='gridintro'){
      introT+=dt;
      if(introT>4.6){ mode='countdown'; countdownT=0; $('msgCenter').textContent='3'; if(audio&&audio.ready)audio.countdown(false); }
    } else if(mode==='countdown'){
      countdownT+=dt;
      const remain=3.2-countdownT;
      const shown=remain>2.2?'3':remain>1.2?'2':remain>0.2?'1':'GO';
      if($('msgCenter').textContent!==shown){ $('msgCenter').textContent=shown; $('msgSub').textContent=shown==='GO'?'':''; if(audio&&audio.ready)audio.countdown(shown==='GO'); }
      if(countdownT>=3.2){ mode='racing'; raceTime=0; for(const rec of allCars) rec.state.lapStartT=0; setTimeout(()=>{ $('msgCenter').classList.add('hidden'); $('msgSub').classList.add('hidden'); },900); $('msgCenter').textContent='GO!'; }
    }
    // tire particles for player
    const pst=allCars[0].state;
    if(Math.abs(pst.latVel||0)>3.4||(!pst.onRoad&&pst.speed>8)){
      const back=pst.pos.clone().addScaledVector(forwardVec(pst.yaw),-1.4);
      spawnParticle(back.x,pst.pos.y+0.25,back.z,(Math.random()-0.5)*2,1+Math.random()*1.5,(Math.random()-0.5)*2,0.5+Math.random()*0.5);
    }
  }
  // visuals for all cars
  for(const rec of allCars) applyCarVisual(rec,simActive?dt*timescale:dt,clock.t);
  updateParticles(dt);
  updateCamera(dt);
  // sun shadow follows player (snap to reduce shimmer)
  {
    const p=allCars[0].state.pos;
    const sd=window.__sunDirVec||new THREE.Vector3(0.72,0.2,0.62).normalize();
    const snapped=new THREE.Vector3(Math.round(p.x/3)*3,Math.round(p.y/3)*3,Math.round(p.z/3)*3);
    if(setup.tod==='night'){ sunLight.position.copy(snapped).addScaledVector(sd,180); }
    else sunLight.position.copy(snapped).addScaledVector(sd,190);
    sunLight.target.position.copy(snapped);
  }
  // audio
  if(audio&&audio.ready){
    const pst=allCars[0].state;
    if(mode==='racing'||mode==='countdown'||mode==='gridintro'||mode==='results'||paused){
      audio.updatePlayer({rpmNorm:pst.rpmNorm,throttle:paused?0:lastInput.throttle,braking:lastInput.brake>0.1&&!paused,nitro:!!pst.nitroActive&&!paused,speedKmh:Math.abs(pst.fwdSpeed||0)*3.6,slip:pst.slip||0,zone:pst.zone||track.zoneAtS(pst.progressS||0),t:clock.t});
      for(let i=1;i<allCars.length;i++){
        const rec=allCars[i]; const st=rec.state;
        const relV=st.vel.clone().sub(pst.vel).dot(st.pos.clone().sub(pst.pos).normalize());
        audio.updateAI(i-1,{pos:st.pos,rpmNorm:st.rpmNorm,throttle:st.throttle||0,listenerPos:pst.pos,relSpeed:relV});
      }
    }
  }
  updateHUD(dt);
  if(!$('hud').classList.contains('hidden')) updateMinimap();
  // render
  if(useComposer&&composer) composer.render();
  else renderer.render(scene,camera);
  // fps stats
  frameCount++; fpsTimer+=wallDt;
  if(fpsTimer>=0.5){ const fps=frameCount/fpsTimer; frameCount=0; fpsTimer=0;
    fpsSamples.push(fps); if(fpsSamples.length>240)fpsSamples.shift();
    const sorted=[...fpsSamples].sort((a,b)=>a-b);
    fpsAvg=fpsSamples.reduce((a,b)=>a+b,0)/fpsSamples.length;
    fpsLow=sorted[Math.floor(sorted.length*0.01)]||fpsAvg; }
}
// ================= Cameras =================
function angleLerp(a,b,t){ let d=(b-a)%(Math.PI*2); if(d>Math.PI)d-=Math.PI*2; if(d<-Math.PI)d+=Math.PI*2; return a+d*t; }
function updateCamera(dt){
  const player=allCars[0]; const st=player.state;
  if(poseCam){
    camera.position.copy(poseCam.pos);
    camera.up.copy(poseCam.up||new THREE.Vector3(0,1,0));
    camera.lookAt(poseCam.look);
    if(poseCam.fov&&Math.abs(camera.fov-poseCam.fov)>0.1){ camera.fov=poseCam.fov; camera.updateProjectionMatrix(); }
    return;
  }
  camera.up.set(0,1,0);
  const carPos=player.car.group.position;
  if(mode==='menu'||mode==='garage'||mode==='loading'){
    const a=clock.t*0.11;
    const rad=mode==='garage'?6.8:8.5;
    const target=carPos.clone(); target.y+=0.55;
    const pos=new THREE.Vector3(target.x+Math.sin(a)*rad,target.y+1.55,target.z+Math.cos(a)*rad);
    camera.position.lerp(pos,1-Math.exp(-dt*2.2));
    camera.lookAt(target);
    if(Math.abs(camera.fov-58)>0.2){ camera.fov=58; camera.updateProjectionMatrix(); }
    return;
  }
  if(mode==='gridintro'||mode==='countdown'){
    const f=forwardVec(st.yaw), r=rightVec(st.yaw);
    const ahead=carPos.clone().addScaledVector(f,9); ahead.y+=1.0;
    const chase=carPos.clone().addScaledVector(f,-6.4); chase.y+=1.9;
    const side=carPos.clone().addScaledVector(r,5.5).addScaledVector(f,2); side.y+=1.4;
    let pos;
    if(mode==='countdown') pos=chase.clone();
    else { const u=clamp(introT/4.6,0,1); const e=u*u*(3-2*u);
      if(u<0.45){ pos=ahead.clone().lerp(side,u/0.45); }
      else { pos=side.clone().lerp(chase,(u-0.45)/0.55); } }
    camera.position.lerp(pos,1-Math.exp(-dt*5));
    const lookT=mode==='gridintro'&&introT<2.4?carPos.clone():carPos.clone().addScaledVector(f,7);
    lookT.y+=0.7;
    camera.lookAt(lookT);
    return;
  }
  if(camMode==='cockpit'){
    player.car.group.updateMatrixWorld(true);
    const latA=(st.yawRate||0)*(st.fwdSpeed||0);
    const eyeLocal=new THREE.Vector3(0.37,1.09,0.04);
    eyeLocal.x-=clamp(latA*0.010,-0.05,0.05);
    eyeLocal.y+=Math.sin(clock.t*39)*0.0035*Math.min(1,Math.abs(st.fwdSpeed)/40);
    const eye=player.car.group.localToWorld(eyeLocal.clone());
    const lookLocal=new THREE.Vector3(0.33,1.00,16);
    const look=player.car.group.localToWorld(lookLocal);
    camera.position.copy(eye); camera.lookAt(look);
    player.car.beam.visible=false;
    for(const gm of (player.car.glassMeshes||[])) gm.visible=false;
    const targetFov=68;
    if(Math.abs(camera.fov-targetFov)>0.1){ camera.fov=targetFov; camera.updateProjectionMatrix(); }
    return;
  }
  // chase
  for(const gm of (player.car.glassMeshes||[])) gm.visible=true;
  player.car.beam.visible=(setup.tod==='night');
  if(camYawSmooth===null){ camYawSmooth=st.yaw; camPosSmooth=null; }
  const spd=Math.abs(st.fwdSpeed||0);
  camYawSmooth=angleLerp(camYawSmooth,st.yaw,1-Math.exp(-dt*(5.2-spd*0.02>2?5.2-spd*0.02:2)));
  const f=forwardVec(camYawSmooth);
  const dist=6.3+spd*0.045;
  const desired=st.pos.clone().addScaledVector(f,-dist);
  desired.y=track.groundY(desired.x,desired.z)+1.85+spd*0.010;
  // pull-in if desired below terrain (handled by ground clamp above) and smoothing
  if(!camPosSmooth) camPosSmooth=desired.clone();
  camPosSmooth.lerp(desired,1-Math.exp(-dt*7));
  const gy=track.groundY(camPosSmooth.x,camPosSmooth.z)+0.55;
  if(camPosSmooth.y<gy) camPosSmooth.y=gy;
  camera.position.copy(camPosSmooth);
  const look=st.pos.clone().addScaledVector(forwardVec(st.yaw),5); look.y=st.pos.y+1.05;
  camera.lookAt(look);
  const targetFov=62+clamp(spd/68,0,1)*10+(st.nitroActive?5:0);
  if(Math.abs(camera.fov-targetFov)>0.15){ camera.fov=lerp(camera.fov,targetFov,1-Math.exp(-dt*4)); camera.updateProjectionMatrix(); }
}
// ================= HUD =================
let minimapLoop=null, minimapBounds=null;
function initMinimap(){
  const mm=$('minimap').getContext('2d');
  let minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;
  for(const s of track.samples){ minX=Math.min(minX,s.pos.x);maxX=Math.max(maxX,s.pos.x);minZ=Math.min(minZ,s.pos.z);maxZ=Math.max(maxZ,s.pos.z); }
  minimapBounds={minX,maxX,minZ,maxZ};
}
function minimapXY(x,z){
  const b=minimapBounds,W=172,H=132,pad=10;
  const sx=(W-pad*2)/Math.max(1,(b.maxX-b.minX)), sz=(H-pad*2)/Math.max(1,(b.maxZ-b.minZ)); const sc=Math.min(sx,sz);
  return [pad+(x-b.minX)*sc, pad+(z-b.minZ)*sc];
}
function updateMinimap(){
  minimapLoop=(minimapLoop||0)+1; if(minimapLoop%3!==0) return;
  const c=$('minimap'); const g=c.getContext('2d');
  g.clearRect(0,0,c.width,c.height);
  g.lineJoin='round';
  const path=()=>{ g.beginPath(); track.samples.forEach((s,i)=>{ const [x,y]=minimapXY(s.pos.x,s.pos.z); i===0?g.moveTo(x,y):g.lineTo(x,y); }); g.closePath(); };
  path(); g.strokeStyle='rgba(10,14,20,0.85)'; g.lineWidth=7; g.stroke();
  path(); g.strokeStyle='#d9d2bd'; g.lineWidth=3; g.stroke();
  // start marker
  const sp=track.sampleAt(START_LINE_S); const [sx,sy]=minimapXY(sp.pos.x,sp.pos.z);
  g.fillStyle='#e2483d'; g.fillRect(sx-1,sy-4,2,8);
  for(const rec of allCars){ const [x,y]=minimapXY(rec.state.pos.x,rec.state.pos.z);
    g.beginPath(); g.arc(x,y,rec.isPlayer?4:2.6,0,Math.PI*2);
    g.fillStyle=rec.isPlayer?'#ffb45e':'#f5f1e8'; g.fill();
    if(rec.isPlayer){ g.strokeStyle='#0b0e13'; g.lineWidth=1.4; g.stroke(); } }
}
function buildTachTicks(){
  const g=$('tachTicks'); const NS='http://www.w3.org/2000/svg';
  for(let i=0;i<=8;i++){ const fr=i/8; const th=Math.PI*(1-fr);
    const x=115+86*Math.cos(th), y=128-86*Math.sin(th);
    const t=document.createElementNS(NS,'text'); t.setAttribute('x',x.toFixed(1)); t.setAttribute('y',(y+4).toFixed(1)); t.textContent=String(i); g.appendChild(t); }
}
let hudFrame=0;
function updateHUD(dt){
  if($('hud').classList.contains('hidden')) return;
  hudFrame++; if(hudFrame%2!==0&&mode!=='racing') return;
  const player=allCars[0]; const st=player.state;
  const sorted=allCars.slice().sort((a,b)=>relProgress(b.state)-relProgress(a.state));
  const rank=sorted.indexOf(player)+1;
  $('posBig').innerHTML=`${rank}<small>/6</small>`;
  const lapShow=clamp(st.lap||1,1,raceLaps);
  $('lapLine').textContent=`LAP ${lapShow}/${raceLaps}`;
  const cur=mode==='racing'?Math.max(0,raceTime-(st.lapStartT||0)):0;
  $('tCur').textContent=fmtTime(cur);
  $('tLast').textContent=fmtTime(st.lastLap);
  $('tBest').textContent=fmtTime(st.bestLap);
  const kmh=Math.round(Math.abs(st.fwdSpeed||0)*3.6);
  $('speedNum').textContent=String(kmh);
  const rpmN=st.rpmNorm||0.15;
  $('tachArc').style.strokeDashoffset=String(305*(1-rpmN));
  $('tachArc').setAttribute('stroke',st.nitroActive?'#59d6e6':(rpmN>0.88?'#e2483d':'#ffb45e'));
  $('gearNum').textContent=st.fwdSpeed<-0.5?'R':String(st.gear||1);
  $('rpmText').textContent=((rpmN*6600+900)/1000).toFixed(1)+'k RPM';
  const nf=$('nitroFill'); nf.style.width=(st.nitro*100).toFixed(0)+'%';
  nf.classList.toggle('active',!!st.nitroActive);
}
// ================= UI wiring =================
function wireSeg(id,fn){
  const el=$(id); if(!el) return;
  el.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{ ensureAudio(); fn(b.dataset.v); }));
}
function setSeg(id,val){ const el=$(id); if(el) el.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===String(val))); }
function wireUI(){
  wireSeg('segLaps',v=>{ setup.laps=parseInt(v); setSeg('segLaps',v); });
  wireSeg('segDiff',v=>{ setup.difficulty=v; setSeg('segDiff',v); });
  wireSeg('segTod',v=>{ applyTimeOfDay(v); });
  wireSeg('segQuality',v=>{ applyQuality(v); });
  wireSeg('segQuality2',v=>{ applyQuality(v); });
  $('btnRace').addEventListener('click',()=>{ ensureAudio(); mode='garage'; showScreen('scrGarage'); });
  $('btnGarage').addEventListener('click',()=>{ ensureAudio(); mode='garage'; showScreen('scrGarage'); });
  $('btnGarageBack').addEventListener('click',()=>{ mode='menu'; showScreen('scrMenu'); });
  $('btnGarageGo').addEventListener('click',()=>{ mode='menu'; showScreen('scrSetup'); });
  $('btnSetupBack').addEventListener('click',()=>{ mode='garage'; showScreen('scrGarage'); });
  $('btnStartRace').addEventListener('click',()=>{ startRace(); });
  $('btnSettings').addEventListener('click',()=>{ ensureAudio(); showScreen('scrSettings'); });
  $('btnSettingsBack').addEventListener('click',()=>{ showScreen('scrMenu'); });
  $('btnResume').addEventListener('click',()=>pauseRace(false));
  $('btnRestart').addEventListener('click',()=>{ startRace({quick:true}); });
  $('btnQuitMenu').addEventListener('click',()=>{ toMenu(); });
  $('btnResMenu').addEventListener('click',()=>{ toMenu(); });
  $('btnResAgain').addEventListener('click',()=>{ startRace(); });
  const vol=()=>{ const m=parseFloat($('volMaster').value)/100, s=parseFloat($('volSfx').value)/100;
    $('volMaster2').value=$('volMaster').value; $('volSfx2').value=$('volSfx').value;
    if(audio&&audio.ready) audio.setVolumes({master:m,sfx:s}); };
  for(const id of ['volMaster','volSfx','volMaster2','volSfx2']) $(id).addEventListener('input',v=>{ ensureAudio(); vol(); });
  // garage cards
  const models=[{key:'gt',name:'Volante GT',desc:'Low GT coupé<br>4.55 m · long hood · big wing'},{key:'hatch',name:'Stradale R',desc:'Widebody hatch<br>4.35 m · tall cabin · ducktail'}];
  const cc=$('carCards');
  for(const md of models){
    const b=document.createElement('button'); b.className='carcard'+(selection.model===md.key?' on':''); b.dataset.model=md.key;
    b.innerHTML=`<div style="font-size:10px;letter-spacing:.3em;color:#ffb45e">MODEL ${md.key==='gt'?'A':'B'}</div><h3>${md.name}</h3><div class="dims">${md.desc}</div>`;
    b.addEventListener('click',()=>{ ensureAudio(); selection.model=md.key;
      cc.querySelectorAll('.carcard').forEach(x=>x.classList.toggle('on',x.dataset.model===md.key));
      rebuildPlayerCar(); });
    cc.appendChild(b);
  }
  const sw=$('swatches');
  LIVERIES.forEach((lv,i)=>{
    const b=document.createElement('button'); b.className='sw'+(i===selection.livery?' on':''); b.title=lv.name+' #'+lv.number;
    b.style.background='#'+lv.color.toString(16).padStart(6,'0');
    b.addEventListener('click',()=>{ ensureAudio(); selection.livery=i; $('liveryName').textContent=`${lv.name} · #${lv.number}`;
      sw.querySelectorAll('.sw').forEach((x,j)=>x.classList.toggle('on',j===i)); rebuildPlayerCar(); });
    sw.appendChild(b);
  });
  $('liveryName').textContent=`${LIVERIES[selection.livery].name} · #${LIVERIES[selection.livery].number}`;
}
function toMenu(){
  mode='menu'; paused=false; poseCam=null;
  placeGrid();
  $('hud').classList.add('hidden');
  $('msgCenter').classList.add('hidden'); $('msgSub').classList.add('hidden');
  showScreen('scrMenu');
  if(audio&&audio.ready) audio.setPaused(false);
}
// ================= Poses & verification API =================
function waitFrames(n=3){ return new Promise(res=>{ let c=0; const tick=()=>{ if(++c>=n)res(); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); }); }
function placeAtS(rec,s,lat,speed=0,steerVis=0){
  placeOnGrid(track,rec.state,s,lat);
  const smp=track.sampleAt(s);
  rec.state.yaw=Math.atan2(smp.tan.x,smp.tan.z);
  rec.state.vel.copy(smp.tan).multiplyScalar(speed);
  rec.state.fwdSpeed=speed; rec.state.steerVis=steerVis;
  rec.state.gear=speed<11?1:speed<21?2:speed<33?3:speed<47?4:5;
  rec.state.rpmNorm=speed>20?0.72:(speed>6?0.5:0.24);
  rec.state._spin=(rec.state._spin||0)+speed*2;
  updateProgress(track,rec.state,0);
  rec.state.rel0=relProgress(rec.state)- (rec.state.unwrapped-rec.state.unwrapped0||0);
  rec.state.rel0=((s%track.length)+track.length)%track.length - (rec.state.unwrapped-rec.state.unwrapped0);
}
function carWorldPos(rec){ return rec.car.group.position; }
async function applyPose(name){
  poseCam=null; camera.up.set(0,1,0);
  const player=allCars[0];
  const z1=250, z2=track.zoneU.z2*track.length+430, z3=track.zoneU.z3*track.length+330, z4=track.zoneU.z4*track.length+150;
  const bridgeS=(world.group.userData.bridge||{}).sCenter||(track.zoneU.z4*track.length+240);
  const setCam=(pos,look,fov=64,up)=>{ poseCam={pos:pos.clone(),look:look.clone(),fov,up}; };
  const chaseCam=(rec,dist=7.2,h=1.9,fov=64)=>{
    const st=rec.state; const f=forwardVec(st.yaw);
    const pos=st.pos.clone().addScaledVector(f,-dist); pos.y=track.groundY(pos.x,pos.z)+h;
    const look=st.pos.clone().addScaledVector(f,6); look.y=st.pos.y+1.0;
    setCam(pos,look,fov);
  };
  switch(name){
    case 's1-reta-orla': {
      placeAtS(player,z1,0.4,33); placeAtS(allCars[1],z1+34,-1.8,30); placeAtS(allCars[2],z1+62,1.6,28);
      chaseCam(player,7.2,1.85,66); break; }
    case 's2-grid-3-4': {
      placeGridHudOff(); placePlayerGridSlot();
      const st=player.state; const f=forwardVec(st.yaw), r=rightVec(st.yaw);
      const pos=st.pos.clone().addScaledVector(f,5.4).addScaledVector(r,-3.4); pos.y=st.pos.y+1.15;
      const look=st.pos.clone(); look.y+=0.55; setCam(pos,look,52); break; }
    case 's3-praia-espuma': {
      placeAtS(player,150,1.2,0);
      const smp=track.sampleAt(215); const seaSign=smp.left.z>0?1:-1;
      const pos=smp.pos.clone().addScaledVector(smp.left,seaSign*29); pos.y=Math.max(track.terrainHeight(pos.x,pos.z),0.15)+1.45;
      const lookS=track.sampleAt(345); const look=lookS.pos.clone().addScaledVector(lookS.left,seaSign*40); look.y=0.3; setCam(pos,look,58); break; }
    case 's4-falesia-mirante': {
      placeAtS(player,z2,0,0);
      const smp=track.sampleAt(z2);
      const pA=smp.pos.clone().addScaledVector(smp.left,12), pB=smp.pos.clone().addScaledVector(smp.left,-12);
      const innerSide=track.naturalHeight(pA.x,pA.z)>track.naturalHeight(pB.x,pB.z)?1:-1;
      const pos=smp.pos.clone().addScaledVector(smp.left,innerSide*14).addScaledVector(smp.tan,-7); pos.y=smp.pos.y+7;
      const look=player.state.pos.clone(); look.y+=0.5; setCam(pos,look,60); break; }
    case 's5-vila-rua': case 's10-baixa-vila': {
      placeAtS(player,z3,0.5,26); placeAtS(allCars[1],z3+38,-2.2,24); placeAtS(allCars[2],z3-30,2.0,0);
      chaseCam(player,8.0,2.3,64); break; }
    case 's6-bosque-luz': {
      placeAtS(player,z4-120,0.3,30); placeAtS(allCars[3],z4-78,-1.7,27);
      chaseCam(player,8.2,2.5,64); break; }
    case 's7-ponte-ou-tunel': {
      placeAtS(player,bridgeS+4,0,0);
      const smp=track.sampleAt(bridgeS);
      const pos=smp.pos.clone().addScaledVector(smp.left,7.5).addScaledVector(smp.tan,-15);
      pos.y=smp.pos.y+4.6;
      const look=smp.pos.clone().addScaledVector(smp.tan,14); look.y-=3.2; setCam(pos,look,56); break; }
    case 's8-disputa': {
      placeAtS(player,z2+120,-1.6,31,-0.25); placeAtS(allCars[1],z2+123,1.9,31.5); placeAtS(allCars[2],z2+117,-3.5,30.5);
      placeAtS(allCars[3],z2+132,0.2,29);
      chaseCam(player,8.2,2.1,66); break; }
    case 's9-close-pista': {
      placeAtS(player,z2+60,2.6,18);
      const st=player.state; const f=forwardVec(st.yaw); const smp=track.sampleAt(st.progressS||60);
      const pos=st.pos.clone().addScaledVector(f,4.4).addScaledVector(smp.left,2.7); pos.y=st.pos.y+0.95;
      const look=st.pos.clone().addScaledVector(f,1.4).addScaledVector(smp.left,-0.7); look.y=st.pos.y+0.42; setCam(pos,look,56); break; }
    case 's11-escala': {
      let b=null,bestScore=1e9;
      for(const cand of (world.group.userData.buildingsDetailed||[])){ if(cand.row!==0) continue;
        let mn=Infinity,mx=-Infinity;
        for(const cx of [-0.5,0.5]) for(const cz of [-0.5,0.5]){ const cp=cand.pos.clone().addScaledVector(cand.xAxis,cx*cand.w).addScaledVector(cand.frontDir,cz*cand.d);
          const hh=track.terrainHeight(cp.x,cp.z); mn=Math.min(mn,hh); mx=Math.max(mx,hh); }
        if(mx-mn<bestScore){ bestScore=mx-mn; b=cand; } }
      if(b){
        const door=b.pos.clone().addScaledVector(b.frontDir,b.d/2+0.2);
        const carPos=b.pos.clone().addScaledVector(b.xAxis,2.6).addScaledVector(b.frontDir,b.d/2+2.6);
        player.state.pos.set(carPos.x,track.terrainHeight(carPos.x,carPos.z),carPos.z);
        player.state.yaw=Math.atan2(b.xAxis.x,b.xAxis.z);
        player.state.vel.set(0,0,0); player.state.fwdSpeed=0;
        const pos=b.pos.clone().addScaledVector(b.frontDir,b.d/2+10).addScaledVector(b.xAxis,-3.5); pos.y=b.pos.y+2.4;
        const look=b.pos.clone().addScaledVector(b.frontDir,b.d/2); look.y=b.pos.y+1.6; setCam(pos,look,55);
      } else { placeAtS(player,z3,6,0); chaseCam(player,7,2,58); }
      break; }
    case 's12-mapa': {
      let cx=0,cz=0; for(const s of track.samples){cx+=s.pos.x;cz+=s.pos.z;} cx/=track.samples.length; cz/=track.samples.length;
      setCam(new THREE.Vector3(cx,980,cz+170),new THREE.Vector3(cx,0,cz+120),55,new THREE.Vector3(0,0,-1)); break; }
    case 's13-night-coast': {
      applyTimeOfDay('night'); placeAtS(player,z1+80,0.3,34); placeAtS(allCars[1],z1+104,-1.6,32);
      chaseCam(player,7.4,1.9,66); break; }
    case 's14-night-village': {
      applyTimeOfDay('night'); placeAtS(player,z3+20,0.4,27); placeAtS(allCars[1],z3+46,-2.0,25); placeAtS(allCars[2],z3+47,1.9,25);
      chaseCam(player,8.0,2.3,64); break; }
    case 's15-cockpit': {
      camMode='cockpit';
      placeAtS(player,z2+560,1.2,24,0.35);
      poseCam=null; break; }
    default: {
      placeAtS(player,z1,0,0); chaseCam(player,7.2,1.9,64); break; }
  }
  for(const rec of allCars) applyCarVisual(rec,0.016,clock.t);
  camera.position.copy(poseCam?poseCam.pos:camera.position);
  await waitFrames(3);
  return {ok:true,pose:name,mode};
}
function placeGridHudOff(){ $('hud').classList.add('hidden'); }
function placePlayerGridSlot(){
  const rec=allCars[0];
  const s=((START_LINE_S-33)%track.length+track.length)%track.length;
  placeAtS(rec,s,2.6,0);
}
function collectStats(){
  const out={};
  out.generatedAt=new Date().toISOString();
  out.track={lengthM:+track.length.toFixed(1), validation:window.__trackValidation||track.validateWorld()};
  out.renderer={gpu:gpuNameStr,software:softwareRenderer,
    antialias:!!(renderer.getContext().getContextAttributes()||{}).antialias,
    toneMapping:renderer.toneMapping===THREE.ACESFilmicToneMapping?'ACESFilmic':String(renderer.toneMapping),
    pixelRatio:renderer.getPixelRatio(), size:[renderer.domElement.width,renderer.domElement.height],
    drawCalls:renderer.info.render.calls, triangles:renderer.info.render.triangles};
  out.pipeline={
    quality:setup.quality, composerActive:useComposer,
    passes:composer?composer.passes.map(p=>p.constructor.name):[],
    ssaoActive:!!(useComposer&&ssaoPass&&ssaoPass.enabled), ssaoAvailable:!!ssaoPass, ssaoDisabledReason:softwareRenderer?'software renderer fallback (SwiftShader/llvmpipe)':null,
    bloomActive:!!(useComposer&&bloomPass&&bloomPass.enabled), bloomDisabledReason:softwareRenderer?'software renderer fallback (SwiftShader tile corruption at 1080p)':null, smaaActive:!!(useComposer&&smaaPass&&smaaPass.enabled),
    msaaCanvas:!!(renderer.getContext().getContextAttributes()||{}).antialias,
    shadowMapSize:sunLight.shadow.mapSize.x, shadowCascades:1, shadowNote:'single tight-follow 4096 cascade (CSM not implemented — declared)',
    anisotropyRoad:world?world.mats.asphalt.map.anisotropy:0,
    triplanarCliffs:false, rockCladding:true,
    foliageTranslucencyApprox:true, foliageWindSway:true,
    tonemapping:'ACESFilmic',
  };
  const carStats=(rec)=>{
    const tris=rec.car.tris;
    const wheelParentsOk=Object.values(rec.car.wheels).every(w=>w.steer.parent===rec.car.group);
    let hasCockpit=false,hasSteer=false;
    rec.car.group.traverse(o=>{ if(o.name==='cockpit')hasCockpit=true; if(o.name==='steering_wheel')hasSteer=true; });
    return {model:rec.car.modelKey,specName:rec.car.spec.name,triangles:tris,materials:rec.car.materialCount,
      wheelParentsOk,hasCockpit,hasSteeringWheel:hasSteer,
      livery:{name:rec.car.livery.name,number:rec.car.livery.number}};
  };
  out.cars=allCars.map(carStats);
  out.carModelsOk=allCars[0].car.tris>=15000;
  // textures audit
  const texFiles=new Set(); let asphaltW=0;
  scene.traverse(o=>{ if(o.isMesh&&o.material&&o.material.map&&o.material.map.image&&o.material.map.image.src){
    texFiles.add(o.material.map.image.src.split('/').pop()); }});
  if(world&&world.mats.asphalt.map.image) asphaltW=world.mats.asphalt.map.image.naturalWidth||world.mats.asphalt.map.image.width||0;
  out.textures={distinctFiles:texFiles.size, files:[...texFiles].slice(0,40), asphaltWidth:asphaltW, asphaltAnisotropy:world?world.mats.asphalt.map.anisotropy:0};
  out.village=world.group.userData.village||{};
  out.flora=world.group.userData.flora||{};
  { const p=world.group.userData.props||{}; out.props={lampCount:p.lampCount||0,bollards:p.bollards||0,chevrons:p.chevrons||0,rockCount:p.rockCount||0}; }
  out.buildingsDetailedCount=(world.group.userData.buildingsDetailed||[]).length;
  out.audio=audio?{...audio.stats(), engineSets:audio.engineSets?Object.keys(audio.engineSets[0]):[], note:'constant-RPM AudioBuffer bands crossfaded by playbackRate; never restarted on shift'}:{ready:false,bandsPerCar:6};
  out.fps={avg:+fpsAvg.toFixed(2), low1pct:+fpsLow.toFixed(2), samples:fpsSamples.length};
  out.state={mode,tod:setup.tod,quality:setup.quality,camera:camMode,raceTime,softwareRenderer};
  out.resets=allCars.map(c=>c.state.resets);
  return out;
}
function playerSnapshot(){
  const st=allCars[0].state; const n=track.nearest(st.pos.x,st.pos.z);
  return {pos:[+st.pos.x.toFixed(2),+st.pos.y.toFixed(2),+st.pos.z.toFixed(2)],yaw:+st.yaw.toFixed(4),
    vel:[+st.vel.x.toFixed(2),+st.vel.y.toFixed(2),+st.vel.z.toFixed(2)],
    fwdSpeed:+(st.fwdSpeed||0).toFixed(3), speedKmh:+(Math.abs(st.fwdSpeed||0)*3.6).toFixed(1),
    latVel:+(st.latVel||0).toFixed(3), lateral:+n.lateral.toFixed(3), tanLat:+n.sample.tan.x.toFixed(3),
    rightDir:[-Math.cos(st.yaw),0,Math.sin(st.yaw)].map(v=>+v.toFixed(4)),
    s:+n.sApprox.toFixed(1), progressS:+st.progressS.toFixed(1), rel:+relProgress(st).toFixed(1),
    rpmNorm:+st.rpmNorm.toFixed(3), gear:st.gear, nitro:+st.nitro.toFixed(3), nitroActive:!!st.nitroActive,
    lap:st.lap, lapShown:clamp(st.lap||1,1,raceLaps), gates:st.gatesPassed, onRoad:st.onRoad, zone:n.sample.zone,
    mode, camMode, raceTime:+raceTime.toFixed(2), resets:st.resets, steerVis:+st.steerVis.toFixed(3) };
}
window.__race={
  ready:window.__raceReady,
  track:()=>track, scene:()=>scene, camera:()=>camera, renderer:()=>renderer, composer:()=>composer,
  getState:playerSnapshot,
  getCars:()=>allCars.map(c=>({name:c.name,isPlayer:c.isPlayer,pos:c.state.pos.toArray().map(v=>+v.toFixed(1)),speedKmh:+(Math.abs(c.state.fwdSpeed||0)*3.6).toFixed(1),s:+c.state.progressS.toFixed(1),rel:+relProgress(c.state).toFixed(1),lap:c.state.lap})),
  pose:async(name)=>{ mode='pose'; showScreen(null); camYawSmooth=null; camPosSmooth=null;
    $('msgCenter').classList.add('hidden'); $('msgSub').classList.add('hidden'); $('wrongWay').classList.add('hidden'); if(name==='s2-grid-3-4'){} else if(['s1-reta-orla','s3-praia-espuma','s4-falesia-mirante','s5-vila-rua','s6-bosque-luz','s7-ponte-ou-tunel','s8-disputa','s9-close-pista','s11-escala','s12-mapa','s13-night-coast','s14-night-village','s15-cockpit'].includes(name)) $('hud').classList.remove('hidden');
    if(name!=='s13-night-coast'&&name!=='s14-night-village') applyTimeOfDay('golden');
    if(name==='s10-baixa-vila'){ applyQuality('low'); } else if(name.startsWith('s')){ applyQuality('high'); }
    if(name==='s15-cockpit'||camMode==='cockpit'){ /* keep */ }
    if(name!=='s15-cockpit'){ camMode='chase'; }
    const r=await applyPose(name);
    // allow a couple more frames after pose for streams/shaders
    await waitFrames(2);
    return r; },
  exitPose(){ poseCam=null; mode='menu'; showScreen('scrMenu'); $('hud').classList.add('hidden'); },
  startRace:(o={})=>{ if(o.laps)setup.laps=o.laps; if(o.difficulty)setup.difficulty=o.difficulty; if(o.tod)applyTimeOfDay(o.tod); if(o.quality)applyQuality(o.quality); if(o.camera)camMode=o.camera; if(o.autopilot!==undefined)autopilot=!!o.autopilot; ensureAudio(); startRace({quick:!!o.quick}); return {mode}; },
  setQuality:(q)=>applyQuality(q),
  setTimeOfDay:(t)=>applyTimeOfDay(t),
  setCamera:(c)=>{ camMode=c; tuneCarSpotlights(); },
  setSelection:(model,livery)=>{ if(model)selection.model=model; if(livery!==undefined)selection.livery=livery; rebuildPlayerCar(); },
  setAutopilot:(v)=>{ autopilot=!!v; },
  setTimescale:(v)=>{ timescale=v; },
  teleport:(s,lat=0,speed=0)=>{ placeAtS(allCars[0],s,lat,speed); return playerSnapshot(); },
  pause:(v)=>pauseRace(!!v),
  toMenu:()=>toMenu(),
  validate:()=>track.validateWorld(),
  stats:()=>collectStats(),
  captureAudio:async(sec=8)=>{ await ensureAudio(); audioInitPromise&&await audioInitPromise; if(!audio.ready) await audio.init(); return audio.captureWav(sec); },
  audioStats:()=>audio?audio.stats():{ready:false},
  ensureAudio:async()=>{ await ensureAudio(); if(audioInitPromise) await audioInitPromise; return audio?audio.stats():null; },
  inputNow:()=>readPlayerInput(),
  keysState:()=>[...keys],
  mode:()=>mode,
  setup:()=>({...setup}),
  selection:()=>({...selection}),
  simulateFast:(seconds=200)=>{
    // Genuine physics fast-forward (same stepCar/aiControl/collideAll/raceLogic code paths as real-time),
    // used by verification for full-race journey checks without waiting in wall-clock time.
    if(mode!=='racing'){
      for(const rec of allCars){ const st=rec.state; st.finished=false; st.finishTime=0; st.bestLap=Infinity; st.lastLap=0; st.lapStartT=0; st.gateIdx=0; st.gatesPassed=0; }
      raceTime=0; mode='racing'; $('hud').classList.remove('hidden'); showScreen(null);
    }
    const dt=1/30; const steps=Math.floor(seconds/dt);
    const orderChanges=[]; let lastOrder=allCars.map(c=>relProgress(c.state)).join(',');
    const aiStuck={}; allCars.forEach(rec=>{ aiStuck[rec.name]={dist:rec.state.distTotal,t:0}; });
    let overtakes=0; const prevRank={};
    allCars.forEach((r,i)=>prevRank[r.name]=i);
    for(let k=0;k<steps;k++){
      const pIn=aiControl(track,allCars[0].state,allCars.slice(1).map(c=>c.state),'hard',dt);
      for(let i=0;i<allCars.length;i++){
        const rec=allCars[i]; const inp=i===0?pIn:aiControl(track,rec.state,allCars.filter(c=>c!==rec).map(c=>c.state),setup.difficulty,dt);
        if(i>0) rec.aiInput=inp;
        stepCar(track,rec.state,inp,dt,{t:raceTime,topSpeed:i===0?60:58});
        updateProgress(track,rec.state,dt);
      }
      collideAll(dt,false);
      if(k%6===0) collideAll(dt,true);
      raceLogic(dt);
      if(mode==='results') break;
      if(k%150===0){
        const sorted=allCars.slice().sort((a,b)=>relProgress(b.state)-relProgress(a.state));
        sorted.forEach((rec,i)=>{ if(prevRank[rec.name]!==undefined&&prevRank[rec.name]!==i&&raceTime>20){ overtakes++; } prevRank[rec.name]=i; });
        for(const rec of allCars){ const a=aiStuck[rec.name];
          if(rec.state.distTotal-a.dist<0.5&&raceTime>15&&!rec.state.finished){ a.t+=5; } else a.t=0;
          a.dist=rec.state.distTotal; }
      }
    }
    const summary={mode,raceTime:+raceTime.toFixed(1),
      player:{lap:allCars[0].state.lap,bestLap:allCars[0].state.bestLap,lastLap:allCars[0].state.lastLap,finished:allCars[0].state.finished,rel:+relProgress(allCars[0].state).toFixed(0)},
      cars:allCars.map(c=>({name:c.name,lap:c.state.lap,rel:+relProgress(c.state).toFixed(0),bestLap:c.state.bestLap,resets:c.state.resets,stuckT:aiStuck[c.name].t})),
      overtakes};
    return summary;
  },
  version:'racing-v4-1.0.0',
  sweepPose:(s)=>{
    placeAtS(allCars[0],s,0.6,24); chaseCamForSweep(s); return waitFrames(2);
  },
};
function chaseCamForSweep(s){
  const st=allCars[0].state; const f=forwardVec(st.yaw);
  const pos=st.pos.clone().addScaledVector(f,-7); pos.y=Math.max(track.groundY(pos.x,pos.z)+2.1, st.pos.y+1.7);
  const look=st.pos.clone().addScaledVector(f,8); look.y=st.pos.y+1.0;
  poseCam={pos,look,fov:62,up:new THREE.Vector3(0,1,0)};
}
// auto pose from URL
if(params.get('pose')){
  window.__raceReady.then(async()=>{ await new Promise(r=>setTimeout(r,400)); await window.__race.pose(params.get('pose')); });
}
if(params.get('quality')==='low'){ /* applied in init */ }



window.__resolveReady=null;
window.__raceReady=new Promise(r=>{window.__resolveReady=r;});
init().catch(e=>{ console.error(e); $('loadmsg').textContent='Failed to start: '+e.message; toast('Startup error: '+e.message,12000); if(window.__resolveReady)window.__resolveReady(); });
