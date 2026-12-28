import * as THREE from 'three';
import { clamp, lerp } from './track.js';

export const GEAR_TOPS=[12,22,34,48,64,78];
export function forwardVec(yaw){ return new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)); }
export function rightVec(yaw){ const f=forwardVec(yaw); return new THREE.Vector3().crossVectors(f,new THREE.Vector3(0,1,0)); }
// yaw: rotation.y; f=(sin,0,cos). Pressing D (right) must decrease yaw (clockwise from above) — see tests.
export function makeCarState(car){
  return {car, pos:new THREE.Vector3(), yaw:0, vel:new THREE.Vector3(), steerVis:0, rpmNorm:0.15, gear:1,
    nitro:0.65, nitroActive:false, throttle:0, brake:0, onRoad:true, latVel:0, fwdSpeed:0, slip:0,
    progressS:0, lastS:0, unwrapped:0, lap:1, lapStartT:0, bestLap:Infinity, lastLap:0, finished:false, finishTime:0,
    resets:0, laneOffset:0, distTotal:0, grounded:true};
}
export function placeOnGrid(track,state,sMeters,lat){
  const smp=track.sampleAt(sMeters);
  const p=smp.pos.clone().addScaledVector(smp.left,lat);
  state.pos.set(p.x,track.groundY(p.x,p.z),p.z);
  state.yaw=Math.atan2(smp.tan.x,smp.tan.z);
  state.vel.set(0,0,0); state.fwdSpeed=0; state.latVel=0; state.gear=1; state.rpmNorm=0.18;
  state.lastS=sMeters; state.progressS=((sMeters%track.length)+track.length)%track.length;
  state.unwrapped=state.progressS; state.lap=1;
}
export function updateProgress(track,state,dt){
  const n=track.nearest(state.pos.x,state.pos.z);
  let s=n.sApprox;
  // unwrap delta against last unwrapped
  const base=((s%track.length)+track.length)%track.length;
  let delta=base-state.progressS;
  if(delta>track.length/2) delta-=track.length;
  if(delta<-track.length/2) delta+=track.length;
  state.unwrapped+=delta;
  if(dt>0) state.distTotal+=Math.abs(delta);
  state.progressS=base; state.lastS=s; state.lateral=n.lateral; state.nearest=n; state.zone=n.sample.zone;
  return n;
}
export function stepCar(track,state,input,dt,opts={}){
  const car=state.car, spec=car.spec;
  const f=forwardVec(state.yaw), r=rightVec(state.yaw);
  let vF=state.vel.dot(f), vR=state.vel.dot(r);
  const speed=Math.hypot(state.vel.x,state.vel.z);
  const n=track.nearest(state.pos.x,state.pos.z);
  const half=n.sample.width/2, latAbs=Math.abs(n.lateral);
  const onRoad=latAbs<=half+0.5;
  const onShoulder=!onRoad&&latAbs<=half+2.4;
  state.onRoad=onRoad; state.onShoulder=onShoulder;
  const gripLat = onRoad? 9.5 : (onShoulder?5.5:3.2);
  const hardBrakeDrift = input.brake>0.55 && Math.abs(input.steer)>0.65 && speed>14 && onRoad;
  const gripEff = hardBrakeDrift? gripLat*0.45 : gripLat;
  vR*=Math.exp(-gripEff*dt);
  // steering (front axle / bicycle): steer +1 = left (A), -1 = right (D)
  const latMax = onRoad? 13.5 : 8.0;
  const dMax=Math.min(0.52, Math.atan((latMax*(spec.wheelbaseLen||(spec.frontAxle-spec.rearAxle)))/Math.max(4,vF*vF)));
  const steerAngle=input.steer*dMax;
  let yawRate=(vF/(spec.wheelbaseLen||(spec.frontAxle-spec.rearAxle)))*Math.tan(steerAngle);
  if(hardBrakeDrift) yawRate*=1.22;
  // gentle self-stabilisation: counter yaw damping from lateral velocity
  yawRate -= vR*0.012;
  state.yaw += yawRate*dt;
  state.steerVis = lerp(state.steerVis, steerAngle, clamp(dt*10,0,1));
  state.yawRate=yawRate;
  // recompute basis after yaw change
  const f2=forwardVec(state.yaw), r2=rightVec(state.yaw);
  // keep velocity vector, but apply lateral damping in new basis approximately
  let vf=state.vel.dot(f2), vr=state.vel.dot(r2);
  vr*=Math.exp(-gripEff*dt*0.6);
  // powertrain
  const nitroOn = input.nitro && state.nitro>0.02 && input.throttle>0.1;
  state.nitroActive=nitroOn;
  if(nitroOn) state.nitro=Math.max(0,state.nitro-dt*0.30);
  else {
    let recharge=0;
    if(speed>12&&onRoad) recharge+=0.030;
    if(speed>12&&Math.abs(vr)>3.2&&onRoad) recharge+=0.10; // drifting cleanly
    state.nitro=Math.min(1,state.nitro+recharge*dt);
  }
  const topSpeed=(opts.topSpeed??60)+(nitroOn?8:0);
  const gearPow=[1,0.82,0.66,0.52,0.42,0.33][Math.min(5,state.gear-1)]||0.5;
  let accel=input.throttle*11.5*gearPow*(nitroOn?1.35:1);
  // drag curve toward top speed
  accel-=0.0038*vf*Math.abs(vf)*Math.sign(vf)* (vf>0?1:0.3);
  accel-=0.25*vf*0.12;
  if(Math.abs(vf)>topSpeed&&input.throttle>0) accel-= (Math.abs(vf)-topSpeed)*0.9*Math.sign(vf);
  if(!onRoad&&!onShoulder) accel-=vf*0.55; // grass/sand drag
  // gravity along slope
  const gAhead=track.groundY(state.pos.x+f2.x*2.5,state.pos.z+f2.z*2.5);
  const gBehind=track.groundY(state.pos.x-f2.x*2.5,state.pos.z-f2.z*2.5);
  const grade=(gAhead-gBehind)/5;
  accel-=9.81*grade*0.55*Math.sign(Math.max(vf,0.001))*(vf>0.5?1:0.4);
  // braking / reverse
  if(input.brake>0){
    if(vf>0.6) accel-=11.5*input.brake;
    else accel-=input.brake*4.5*(1-Math.exp(-Math.abs(vf)*0.4)); // ease into reverse
    if(vf<=-8.5) accel+=Math.abs(vf); // reverse limiter-ish
  }
  vf+=accel*dt;
  if(input.brake>0.8&&Math.abs(vf)<0.4&&input.throttle===0) vf=0;
  // rolling resistance at standstill
  if(input.throttle===0&&Math.abs(vf)<0.25&&input.brake===0) vf*=Math.exp(-6*dt);
  state.vel.copy(f2).multiplyScalar(vf).addScaledVector(r2,vr);
  state.pos.addScaledVector(state.vel,dt);
  state.pos.y=track.groundY(state.pos.x,state.pos.z); // chassis follows surface (visual adds wheel-based pitch/roll)
  state.fwdSpeed=vf; state.latVel=vr; state.speed=speed;
  state.slip=clamp(vr/6,-1.4,1.4)+(hardBrakeDrift?input.steer*0.5:0);
  // gears / rpm
  const absV=Math.abs(vf);
  const tops=GEAR_TOPS;
  if(state.gear<6&&absV>tops[state.gear-1]*0.97&&input.throttle>0.1){ state.gear++; state.gearShiftT=opts.t??0; }
  else if(state.gear>1&&absV<tops[state.gear-2]*0.45){ state.gear--; }
  const gLo=state.gear===1?0:tops[state.gear-2]*0.55, gHi=tops[state.gear-1];
  const targetRpm=clamp(0.16+0.82*((absV-gLo)/Math.max(0.1,(gHi-gLo))),0.14,0.99);
  state.rpmNorm=lerp(state.rpmNorm,targetRpm,clamp(dt*7,0,1));
  if(input.throttle<0.05&&input.brake===0) state.rpmNorm=Math.min(state.rpmNorm,0.34+0.1*Math.abs(vf)/30);
  state.throttle=input.throttle; state.brake=input.brake; state.steerInput=input.steer;
  // barriers: guardrail zone clamp handled in collisions step (main) via opts.collide callback
  // safety: deep underground / lost
  const gy=track.groundY(state.pos.x,state.pos.z);
  if(state.pos.y<gy-2.5||Math.abs(n.lateral)>160||!isFinite(state.pos.x+state.pos.y+state.pos.z)){
    const smp=track.sampleAt(state.lastS||0);
    const p=smp.pos.clone().addScaledVector(smp.left,clamp(n.lateral,-half+1,half-1));
    state.pos.set(p.x,track.groundY(p.x,p.z),p.z);
    state.yaw=Math.atan2(smp.tan.x,smp.tan.z); state.vel.set(0,0,0); state.resets++; state.lastResetT=opts.t??0;
    state.unwrapped=state.progressS;
  }
  return {onRoad,steerAngle,yawRate,nitroOn};
}

export function aiControl(track,state,others,difficulty,dt){
  const n=track.nearest(state.pos.x,state.pos.z);
  const speed=state.speed||0;
  const sNow=n.sApprox;
  // lane offset management (overtake)
  let desiredLane=state.laneOffset||0;
  let threat=null;
  for(const o of others){ if(o===state) continue;
    const on=track.nearest(o.pos.x,o.pos.z);
    let ds=on.sApprox-sNow; if(ds>track.length/2)ds-=track.length; if(ds<-track.length/2)ds+=track.length;
    const dLat=on.lateral-n.lateral;
    if(ds>0&&ds<22&&Math.abs(dLat)<2.2){ threat={o,ds,dLat,ospeed:o.speed||0}; break; }
  }
  if(threat&&speed>(threat.ospeed||0)+1){
    // choose side with more clearance
    const leftFree=others.every(o=>{ if(o===state||o===threat.o)return true; const on=track.nearest(o.pos.x,o.pos.z); return !(Math.abs(on.lateral-(n.lateral+2.8))<1.8&&Math.abs(on.sApprox-sNow)<25); });
    desiredLane=clamp((leftFree? 2.7:-2.7), -(n.sample.width/2-1.6), (n.sample.width/2-1.6));
    if(Math.abs(desiredLane-n.lateral)<1.2) desiredLane += threat.dLat>0? -1.2:1.2;
  } else {
    desiredLane*=Math.exp(-dt*0.25);
  }
  state.laneOffset=lerp(state.laneOffset||0,desiredLane,clamp(dt*0.9,0,1));
  // racing line base + lane
  const look=Math.min(90, 12+speed*1.15);
  const targetS=sNow+look;
  const smpT=track.sampleAt(targetS);
  const latTarget=clamp(smpT.raceLat+state.laneOffset, -(smpT.width/2-1.5),(smpT.width/2-1.5));
  const targetPos=smpT.pos.clone().addScaledVector(smpT.left,latTarget);
  const toT=targetPos.clone().sub(state.pos); toT.y=0;
  const dist=Math.max(4,toT.length()); toT.normalize();
  const f=forwardVec(state.yaw), l=new THREE.Vector3(-f.z,0,f.x); // note: track.left convention vector
  // steering via pure pursuit signed angle (left of heading positive using track-left vector)
  const sinA=f.clone().cross(toT).y; // cross y: f x t
  const cosA=clamp(f.dot(toT),-1,1);
  const alpha=Math.atan2(sinA,cosA); // >0 = target is to the ... (three.js yaw + = toward track-left vector as defined)
  const spec=state.car.spec;
  const latMax=13.0;
  const dMax=Math.min(0.52,Math.atan((latMax*(spec.wheelbaseLen||(spec.frontAxle-spec.rearAxle)))/Math.max(4,speed*speed)));
  let dDes=Math.atan2(2*(spec.wheelbaseLen||(spec.frontAxle-spec.rearAxle))*Math.sin(alpha),dist);
  dDes=clamp(dDes,-dMax,dMax);
  // Convert desired wheel angle to steer input. Our yawRate = v/L*tan(steer*dMax) with steer + = A(left).
  // alpha>0 (target toward track-left) corresponds to yaw increasing, which is our left (A). Verified by tests.
  let steer=clamp(dDes/Math.max(0.03,dMax),-1,1);
  // speed target: min over braking horizon
  const diffF={easy:0.80,normal:0.91,hard:1.0}[difficulty]||0.91;
  let vTarget=999;
  const horizon=26+speed*1.5;
  for(let ds=6;ds<horizon;ds+=6){ const sm=track.sampleAt(sNow+ds); vTarget=Math.min(vTarget,sm.targetSpeed); }
  vTarget*=diffF;
  if(threat&&speed>threat.ospeed+3&&dist<24) vTarget=Math.min(vTarget,(threat.ospeed||0)+2);
  let throttle=0,brake=0,nitro=false;
  if(speed<vTarget-1.2){ throttle=1; }
  else if(speed<vTarget){ throttle=0.55; }
  else if(speed>vTarget+1.5){ brake=clamp((speed-vTarget)/9,0.25,1); }
  if(difficulty==='hard'&&state.nitro>0.5&&speed>25&&Math.abs(alpha)<0.12&&vTarget>38) nitro=true;
  return {steer,throttle,brake,nitro,targetSpeed:vTarget,alpha};
}
