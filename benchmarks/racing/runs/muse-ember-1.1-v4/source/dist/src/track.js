import * as THREE from 'three';
import { CONTROL_POINTS, ZONE_BOUNDS, BRIDGE_CENTER } from './trackdef.js';

export function mulberry32(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

export class Track {
  constructor(def){
    this.def = def || CONTROL_POINTS;
    this.points3 = this.def.map(p=>new THREE.Vector3(p[0],p[1],p[2]));
    this.curve = new THREE.CatmullRomCurve3(this.points3, true, 'centripetal', 0.5);
    // dense t samples -> arc-length resample
    const dense=[]; const N=6000;
    for(let i=0;i<N;i++){ const t=i/N; const pos=this.curve.getPoint(t); const seg=Math.floor(t*this.def.length)%this.def.length;
      const wp=this.def[seg], wn=this.def[(seg+1)%this.def.length]; const fr=t*this.def.length-seg;
      dense.push({pos, width:lerp(wp[3],wn[3],fr), bank:lerp(wp[4],wn[4],fr)*Math.PI/180, seg}); }
    const cum=[0]; for(let i=1;i<=N;i++) cum.push(cum[i-1]+dense[i%N].pos.distanceTo(dense[(i-1)%N].pos));
    this.length=cum[N];
    const M=1200; this.samples=[];
    for(let i=0;i<M;i++){ const d=this.length*i/M; let lo=0,hi=N; while(lo<hi){const mid=(lo+hi)>>1; if(cum[mid]<d)lo=mid+1; else hi=mid;}
      const i1=Math.max(1,lo), i0=i1-1, f=(d-cum[i0])/Math.max(1e-6,(cum[i1]-cum[i0]));
      const a=dense[i0%N], b=dense[i1%N];
      const pos=a.pos.clone().lerp(b.pos,f);
      const seg=f<0.5?a.seg:b.seg;
      this.samples.push({pos, width:lerp(a.width,b.width,f), bank:lerp(a.bank,b.bank,f), s:d, seg, zone:this.zoneOfSeg(seg)});
    }
    // tangents / left / curvature
    for(let i=0;i<M;i++){ const s=this.samples[i], p=this.samples[(i-1+M)%M], n=this.samples[(i+1)%M];
      let tan=n.pos.clone().sub(p.pos); tan.y=0; tan.normalize(); // horizontal tangent for lateral math
      const tan3=n.pos.clone().sub(p.pos).normalize();
      s.tan=tan; s.tan3=tan3; s.left=new THREE.Vector3(-tan.z,0,tan.x); // left of travel (x,z) rotated +90deg in XZ? verified by tests
      s.targetSpeed = 999;
    }
    for(let i=0;i<M;i++){ const s=this.samples[i], p=this.samples[(i-1+M)%M], n=this.samples[(i+1)%M];
      const a=p.tan3, b=s.tan3, c=n.tan3;
      s.curv = Math.atan2(a.clone().cross(b).y, a.dot(b)) + Math.atan2(b.clone().cross(c).y, b.dot(c));
      s.curv /= (2*(this.length/M)); // rad/m signed
    }
    // target speeds from curvature (braking zones via backward pass)
    const ds=this.length/M;
    for(let i=0;i<M;i++){ const s=this.samples[i]; const k=Math.abs(s.curv);
      s.targetSpeed = k<1e-5 ? 46 : clamp(Math.sqrt(9.5/Math.max(k,1e-5)), 12, 46); }
    // smooth curvature (5-tap) then recompute corner speeds
    { const raw=this.samples.map(s=>s.curv);
      for(let i=0;i<M;i++){ let acc=0; for(let k=-2;k<=2;k++) acc+=raw[(i+k+M)%M]; this.samples[i].curv=acc/5; }
      for(let i=0;i<M;i++){ const s=this.samples[i]; const k=Math.abs(s.curv);
        s.targetSpeed = k<1e-5 ? 46 : clamp(Math.sqrt(9.5/Math.max(k,1e-5)), 12, 46); } }
    // single backward braking pass starting after the slowest corner (closed-loop safe)
    { let minI=0; for(let i=1;i<M;i++) if(this.samples[i].targetSpeed<this.samples[minI].targetSpeed) minI=i;
      for(let step=1;step<M;step++){ const i=(minI-step+M*2)%M, n=this.samples[(i+1)%M], s=this.samples[i];
        const allowed=Math.sqrt(n.targetSpeed*n.targetSpeed + 2*4.2*ds);
        if(allowed<s.targetSpeed) s.targetSpeed=allowed; else if(step>30 && allowed>s.targetSpeed*1.02) { /* braking zone ended */ } }
      for(let step=1;step<M;step++){ const i=(minI+step)%M, p=this.samples[(i-1+M)%M], s=this.samples[i];
        const allowed=Math.sqrt(p.targetSpeed*p.targetSpeed + 2*3.2*ds);
        if(allowed<s.targetSpeed) s.targetSpeed=allowed; } }
    // racing line lateral offset (smooth apex seeking)
    for(let i=0;i<M;i++){ const s=this.samples[i];
      s.raceLat = clamp(-s.curv*220, -3.4, 3.4); }
    for(let pass=0;pass<40;pass++)
      for(let i=0;i<M;i++){ const p=this.samples[(i-1+M)%M], n=this.samples[(i+1)%M], s=this.samples[i];
        s.raceLat = (p.raceLat + 2*s.raceLat + n.raceLat)*0.25; s.raceLat=clamp(s.raceLat,-3.6,3.6); }
    // zone u boundaries from seg ranges (approx by sample seg transitions)
    this.zoneU={};
    for(const [z,[a,b]] of Object.entries(ZONE_BOUNDS)){ const idx=this.samples.findIndex(s=>s.seg===a); this.zoneU[z]= idx<0? a/this.def.length : idx/M; }
    this.zoneU.z4end=1;
    this.obstacles=[]; // {x,z,r,kind} registered by world builder
    this.checkpoints=[0.18,0.38,0.55,0.75,0.92].map(f=>f*this.length);
  }
  zoneOfSeg(seg){
    if(seg>=ZONE_BOUNDS.z1[0]&&seg<ZONE_BOUNDS.z1[1])return 'z1';
    if(seg>=ZONE_BOUNDS.z2[0]&&seg<ZONE_BOUNDS.z2[1])return 'z2';
    if(seg>=ZONE_BOUNDS.z3[0]&&seg<ZONE_BOUNDS.z3[1])return 'z3';
    return 'z4';
  }
  sampleAt(s){ // s metres (wraps)
    const M=this.samples.length; const w=((s%this.length)+this.length)%this.length;
    const f=w/this.length*M; const i=Math.floor(f)%M, j=(i+1)%M, t=f-Math.floor(f);
    const a=this.samples[i], b=this.samples[j];
    const pos=a.pos.clone().lerp(b.pos,t);
    const tan=a.tan.clone().lerp(b.tan,t).normalize(); const tan3=a.tan3.clone().lerp(b.tan3,t).normalize();
    const left=new THREE.Vector3(-tan.z,0,tan.x);
    return {pos,tan,tan3,left,width:lerp(a.width,b.width,t),bank:lerp(a.bank,b.bank,t),s:w,zone:t<0.5?a.zone:b.zone,
      targetSpeed:lerp(a.targetSpeed,b.targetSpeed,t), raceLat:lerp(a.raceLat,b.raceLat,t), curv:lerp(a.curv,b.curv,t), idx:i};
  }
  nearest(x,z){
    const S=this.samples, M=S.length; let best=1e12, bi=0;
    for(let i=0;i<M;i+=4){ const p=S[i].pos; const dx=p.x-x, dz=p.z-z; const d=dx*dx+dz*dz; if(d<best){best=d;bi=i;} }
    for(let k=-5;k<=5;k++){ const i=(bi+k+M)%M; const p=S[i].pos; const dx=p.x-x, dz=p.z-z; const d=dx*dx+dz*dz; if(d<best){best=d;bi=i;} }
    const s=S[bi]; const relx=x-s.pos.x, relz=z-s.pos.z;
    const lat=relx*s.left.x+relz*s.left.z;
    const lon=relx*s.tan.x+relz*s.tan.z;
    const centre=new THREE.Vector3(s.pos.x+s.tan.x*lon, s.pos.y, s.pos.z+s.tan.z*lon);
    return {idx:bi, sample:s, dist:Math.sqrt(best), lateral:lat, centre, sApprox:s.s+lon};
  }
  roadSurfaceY(x,z,near){
    const n=near||this.nearest(x,z);
    const smp=this.sampleAt(n.sApprox);
    const lat=(x-smp.pos.x)*smp.left.x+(z-smp.pos.z)*smp.left.z;
    return smp.pos.y - lat*Math.tan(smp.bank);
  }
  naturalHeight(x,z){
    let h = 7*Math.sin(x*0.008)*Math.cos(z*0.006) + 4.5*Math.sin(x*0.021+z*0.013+1.7) + 2.2*Math.sin(x*0.045+0.6)*Math.sin(z*0.039)
      + 1.1*Math.sin(x*0.11)*Math.cos(z*0.09);
    // inland (north, -z) rise
    h += smoothstep(300,-500,z)*16;
    // east cliff massif around Z2
    { const dx=x-190, dz=z-290; h += 26*Math.exp(-(dx*dx+dz*dz)/(2*330*330)); }
    { const dx=x+700, dz=z-60; h += 10*Math.exp(-(dx*dx+dz*dz)/(2*380*260)); } // west hills behind village
    // sea falloff to the south and south-east bay
    h -= smoothstep(640,800,z)*30;
    h -= smoothstep(300,650,z)*smoothstep(180,620,x)*16;
    // bridge gorge (line through BRIDGE_CENTER, direction roughly NW-SE across track)
    { const dx=x-BRIDGE_CENTER[0], dz=z-BRIDGE_CENTER[1]; const dline=Math.abs(dx*0.83+dz*0.55);
      h -= 17*Math.exp(-(dline*dline)/(2*20*20))*Math.exp(-(dx*dx+dz*dz)/(2*150*150)); }
    return h;
  }
  terrainHeight(x,z,near){
    const n=near||this.nearest(x,z); const s=n.sample; const half=s.width/2;
    const nat=this.naturalHeight(x,z);
    const roadY=this.roadSurfaceY(x,z,n) - 0.14;
    const w=smoothstep(half+7, half+26, Math.abs(n.lateral));
    return lerp(roadY, nat, w);
  }
  groundY(x,z){
    const n=this.nearest(x,z); const s=n.sample; const half=s.width/2; const lat=Math.abs(n.lateral);
    if(lat<=half+0.4) return this.roadSurfaceY(x,z,n);
    const smp=this.sampleAt(n.sApprox); const edgeY = smp.pos.y - THREE.MathUtils.clamp(n.lateral,-half,half)*Math.tan(smp.bank);
    const th=this.terrainHeight(x,z,n);
    const w=smoothstep(half+0.4, half+9, lat);
    return lerp(edgeY, th, w);
  }
  zoneAtS(s){ const u=(((s%this.length)+this.length)%this.length)/this.length;
    if(u<this.zoneU.z2) return 'z1'; if(u<this.zoneU.z3) return 'z2'; if(u<this.zoneU.z4) return 'z3'; return 'z4'; }
  validateWorld(){
    const errs=[]; const M=this.samples.length; const ds=this.length/M;
    let maxGrade=0, minRadius=1e9, maxBank=0;
    for(let i=0;i<M;i++){ const s=this.samples[i], n=this.samples[(i+1)%M];
      const grade=Math.abs(n.pos.y-s.pos.y)/Math.max(0.01,(n.pos.distanceTo(s.pos)));
      maxGrade=Math.max(maxGrade,grade); maxBank=Math.max(maxBank,Math.abs(s.bank));
      if(Math.abs(s.curv)>1e-6) minRadius=Math.min(minRadius, 1/Math.abs(s.curv));
      // terrain must not poke above road inside road width
      for(const off of [-4,0,4]){ const p=s.pos.clone().addScaledVector(s.left,off);
        const th=this.terrainHeight(p.x,p.z);
        const ry=this.roadSurfaceY(p.x,p.z);
        if(th>ry+0.02) errs.push(`terrain above road idx ${i} off ${off} by ${(th-ry).toFixed(3)}`);
      }
      // edge gap
      { const p=s.pos.clone().addScaledVector(s.left,s.width/2+0.6); const th=this.terrainHeight(p.x,p.z);
        const ry=this.roadSurfaceY(p.x,p.z); if(Math.abs(th-ry)>0.35) errs.push(`edge step idx ${i} ${(th-ry).toFixed(3)}`); }
    }
    if(maxGrade>0.14) errs.push(`grade ${maxGrade.toFixed(3)} > 14%`);
    if(maxBank*180/Math.PI>12) errs.push(`banking ${(maxBank*180/Math.PI).toFixed(1)}deg > 12`);
    if(minRadius<25) errs.push(`corner radius ${minRadius.toFixed(1)}m < 25m`);
    if(this.length<2500||this.length>3500) errs.push(`length ${this.length.toFixed(0)}m outside 2500-3500`);
    // registered rigid obstacles outside 3m exclusion
    for(const o of this.obstacles){ const n=this.nearest(o.x,o.z); const half=n.sample.width/2;
      if(Math.abs(n.lateral) < half+3.0-o.r*0) { if(o.rigid) errs.push(`obstacle ${o.kind} inside exclusion lat ${n.lateral.toFixed(1)}`); } }
    return {ok:errs.length===0, errors:errs.slice(0,40), stats:{length:this.length, maxGrade, minRadius, maxBankDeg:maxBank*180/Math.PI, samples:M, obstacles:this.obstacles.length}};
  }
}
