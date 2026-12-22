(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var e=class extends Error{};async function t(){if(!(`gpu`in navigator)||!navigator.gpu)throw new e(`no-api`);let t=await navigator.gpu.requestAdapter({powerPreference:`high-performance`});if(!t)throw new e(`no-adapter`);let n=[`timestamp-query`,`texture-compression-bc`,`float32-filterable`].filter(e=>t.features.has(e)),r=t.limits;if(r.maxStorageBuffersPerShaderStage<10)throw new e(`limits`);let i=await t.requestDevice({label:`orbitarium`,requiredFeatures:n,requiredLimits:{maxStorageBuffersPerShaderStage:Math.min(r.maxStorageBuffersPerShaderStage,16),maxStorageBufferBindingSize:Math.min(r.maxStorageBufferBindingSize,1<<30),maxBufferSize:Math.min(r.maxBufferSize,1<<30),maxTextureDimension2D:Math.min(r.maxTextureDimension2D,16384),maxColorAttachmentBytesPerSample:Math.min(r.maxColorAttachmentBytesPerSample,64),maxComputeWorkgroupStorageSize:Math.min(r.maxComputeWorkgroupStorageSize,32768),maxComputeInvocationsPerWorkgroup:256,maxComputeWorkgroupSizeX:256}});return{adapter:t,device:i,info:t.info,hasBC:i.features.has(`texture-compression-bc`),hasTimestamps:i.features.has(`timestamp-query`),hasF32Filter:i.features.has(`float32-filterable`)}}var n={STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8,INDIRECT:256,MAP_READ:1,VERTEX:32,INDEX:16},r=class{device;label;code;entry;binds;constants;pipeline;layout;constructor(e,t,n,r,i,a){this.device=e,this.label=t,this.code=n,this.entry=r,this.binds=i,this.constants=a,this.layout=e.createBindGroupLayout({label:t,entries:i.map((e,t)=>({binding:t,visibility:GPUShaderStage.COMPUTE,buffer:{type:e===`r`?`read-only-storage`:e===`w`?`storage`:`uniform`,hasDynamicOffset:e===`ud`}}))})}async compile(){let e=this.device.createShaderModule({label:this.label,code:this.code});return this.pipeline=await this.device.createComputePipelineAsync({label:this.label,layout:this.device.createPipelineLayout({bindGroupLayouts:[this.layout]}),compute:{module:e,entryPoint:this.entry,constants:this.constants}}),this}bind(...e){if(e.length!==this.binds.length)throw Error(`${this.label}: expected ${this.binds.length} buffers, got ${e.length}`);return this.device.createBindGroup({label:this.label,layout:this.layout,entries:e.map((e,t)=>({binding:t,resource:`buffer`in e?e:{buffer:e}}))})}};function i(e,t,r,i=0){return e.createBuffer({label:t,size:Math.max(16,Math.ceil(r/16)*16),usage:n.STORAGE|n.COPY_DST|n.COPY_SRC|i})}function a(e,t,r){return e.createBuffer({label:t,size:Math.ceil(r/256)*256,usage:n.UNIFORM|n.COPY_DST})}var o=class{device;bytes;slots=[];constructor(e,t,r,i=3){this.device=e,this.bytes=r;for(let a=0;a<i;a++)this.slots.push({buf:e.createBuffer({label:`${t}-read${a}`,size:r,usage:n.MAP_READ|n.COPY_DST}),busy:!1})}copy(e,t,n=0,r=this.bytes){let i=this.slots.find(e=>!e.busy);return i?(i.busy=!0,e.copyBufferToBuffer(t,n,i.buf,0,r),e=>{i.buf.mapAsync(GPUMapMode.READ,0,r).then(()=>{let t=i.buf.getMappedRange(0,r).slice(0);i.buf.unmap(),i.busy=!1,e(t)},()=>{i.busy=!1})}):null}destroy(){for(let e of this.slots)e.buf.destroy()}},s=class{device;max;set;resolve;rb;names=[];next=0;ms=new Map;constructor(e,t,r=64){this.device=e,this.max=r,t&&(this.set=e.createQuerySet({type:`timestamp`,count:r*2}),this.resolve=e.createBuffer({size:r*16,usage:512|n.COPY_SRC}),this.rb=new o(e,`timer`,r*16,4))}begin(){this.names=[],this.next=0}scope(e){if(!this.set||this.next>=this.max)return;let t=this.next++;return this.names.push(e),{querySet:this.set,beginningOfPassWriteIndex:t*2,endOfPassWriteIndex:t*2+1}}end(e){if(!this.set||!this.next)return()=>{};let t=this.next,n=this.names;e.resolveQuerySet(this.set,0,t*2,this.resolve,0);let r=this.rb.copy(e,this.resolve,0,t*16);return r?()=>r(e=>{let r=new BigUint64Array(e),i=new Map;for(let e=0;e<t;e++){let t=Number(r[e*2+1]-r[e*2])/1e6;t>=0&&t<1e3&&i.set(n[e],(i.get(n[e])??0)+t)}for(let[e,t]of i)this.ms.set(e,(this.ms.get(e)??t)*.9+t*.1)}):()=>{}}},c=class{device;set;resolve;rb;ms=0;constructor(e,t){this.device=e,t&&(this.set=e.createQuerySet({type:`timestamp`,count:2}),this.resolve=e.createBuffer({size:256,usage:512|n.COPY_SRC}),this.rb=new o(e,`frame-time`,16,4))}get works(){return!!this.set}begin(e){this.set&&e.beginComputePass({timestampWrites:{querySet:this.set,beginningOfPassWriteIndex:0}}).end()}end(e,t){if(!this.set)return()=>{};e.beginComputePass({timestampWrites:{querySet:this.set,endOfPassWriteIndex:1}}).end(),e.resolveQuerySet(this.set,0,2,this.resolve,0);let n=this.rb.copy(e,this.resolve);return n?()=>n(e=>{let n=new BigUint64Array(e),r=Number(n[1]-n[0])/1e6;r>0&&r<500&&(this.ms+=(r-this.ms)*(this.ms?.15:1),t(this.ms))}):()=>{}}},l=(e=0,t=0,n=0)=>[e,t,n],u=(e,t)=>[e[0]+t[0],e[1]+t[1],e[2]+t[2]],d=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],f=(e,t)=>[e[0]*t,e[1]*t,e[2]*t],p=(e,t,n)=>[e[0]+t[0]*n,e[1]+t[1]*n,e[2]+t[2]*n],m=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],h=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],g=e=>Math.hypot(e[0],e[1],e[2]),_=(e,t)=>Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),v=e=>{let t=g(e)||1;return[e[0]/t,e[1]/t,e[2]/t]},y=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n],b=(e,t,n)=>e+(t-e)*n,x=(e,t,n)=>e<t?t:e>n?n:e,S=e=>x(e,0,1),C=(e,t,n)=>{let r=S((n-e)/(t-e));return r*r*(3-2*r)},w=Math.PI/180,T=()=>[0,0,0,1],E=(e,t)=>[e[3]*t[0]+e[0]*t[3]+e[1]*t[2]-e[2]*t[1],e[3]*t[1]-e[0]*t[2]+e[1]*t[3]+e[2]*t[0],e[3]*t[2]+e[0]*t[1]-e[1]*t[0]+e[2]*t[3],e[3]*t[3]-e[0]*t[0]-e[1]*t[1]-e[2]*t[2]],D=e=>[-e[0],-e[1],-e[2],e[3]],O=e=>{let t=Math.hypot(e[0],e[1],e[2],e[3])||1;return[e[0]/t,e[1]/t,e[2]/t,e[3]/t]},k=(e,t)=>{let n=Math.sin(t/2);return[e[0]*n,e[1]*n,e[2]*n,Math.cos(t/2)]},A=(e,t)=>{let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+e[1]*i-e[2]*r,t[1]+e[3]*r+e[2]*n-e[0]*i,t[2]+e[3]*i+e[0]*r-e[1]*n]},j=(e,t,n)=>{let r=e[0]+t[1]+n[2],i;if(r>0){let a=Math.sqrt(r+1)*2;i=[(t[2]-n[1])/a,(n[0]-e[2])/a,(e[1]-t[0])/a,a/4]}else if(e[0]>t[1]&&e[0]>n[2]){let r=Math.sqrt(1+e[0]-t[1]-n[2])*2;i=[r/4,(t[0]+e[1])/r,(n[0]+e[2])/r,(t[2]-n[1])/r]}else if(t[1]>n[2]){let r=Math.sqrt(1+t[1]-e[0]-n[2])*2;i=[(t[0]+e[1])/r,r/4,(n[1]+t[2])/r,(n[0]-e[2])/r]}else{let r=Math.sqrt(1+n[2]-e[0]-t[1])*2;i=[(n[0]+e[2])/r,(n[1]+t[2])/r,r/4,(e[1]-t[0])/r]}return O(i)},M=(e,t,n)=>{let r=e[0]*t[0]+e[1]*t[1]+e[2]*t[2]+e[3]*t[3],i=r<0?-1:1;if((r=Math.abs(r))>.9995)return O([b(e[0],t[0]*i,n),b(e[1],t[1]*i,n),b(e[2],t[2]*i,n),b(e[3],t[3]*i,n)]);let a=Math.acos(r),o=Math.sin(a),s=Math.sin((1-n)*a)/o,c=Math.sin(n*a)/o*i;return[e[0]*s+t[0]*c,e[1]*s+t[1]*c,e[2]*s+t[2]*c,e[3]*s+t[3]*c]},N=e=>v(Math.abs(e[2])<.9*g(e)?h(e,[0,0,1]):h(e,[1,0,0]));function P(e,t,n,r){return t+(e-t)*2**(-r/Math.max(1e-6,n))}var F=66.743,I=function(e){return e[e.Rock=0]=`Rock`,e[e.Iron=1]=`Iron`,e[e.Ice=2]=`Ice`,e[e.Gas=3]=`Gas`,e[e.Lava=4]=`Lava`,e}({}),ee={0:{id:0,rho0:.0036,K:.135,gamma:1,Ev:11,cv:1.1,Tm:1.65},1:{id:1,rho0:.0076,K:.165,gamma:1.5,Ev:8,cv:.6,Tm:1.85},2:{id:2,rho0:.001,K:.0095,gamma:.9,Ev:2.8,cv:2.4,Tm:.273},3:{id:3,rho0:.001,K:.01,gamma:.5,Ev:0,cv:11,Tm:0},4:{id:4,rho0:.0034,K:.12,gamma:1,Ev:11,cv:1.1,Tm:1.35}},L=147456,te=18e3,ne=607824,re=1,ie=2,ae=4,oe=8,se=16,ce=`
const ROWS = 192u; const COLS = 768u; const NG = ${L}u; const SETS = 4u; const SUB = 9u; const TURN = 6.283185307179586;
fn gh(a: u32) -> f32 { var x = a * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; x = (x >> 22u) ^ x; return f32(x & 0xFFFFFFu) / 16777216.0; }
fn ringBase(n: vec3f) -> mat3x3f { let a = normalize(cross(n, vec3f(0.31, 0.77, 0.55))); return mat3x3f(a, cross(n, a), n); }
fn slotR(i: u32, a: f32, c: f32) -> f32 { return sqrt(mix(a * a, c * c, (f32(i / COLS) + gh(i * 3u + 1u)) / f32(ROWS))); }
`,le=ce+`
struct S { n: vec4f, ring: vec4f, shift: vec4f, shiftV: vec4f, acc: vec4f, k: vec4u, m: vec4u, src: array<vec4f, 80> };
// n: normal, mass (G M) the slots were laid out for; ring: inner, outer, G M now, radius of the host; shift, shiftV: change of frame, real time; acc: -, dt
// k: first grain, grains, substeps, flags; m: sources, set, -, -; src: position, G m (negative: feels no recoil, soft) / velocity, radius
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read_write> gx: array<vec4f>; // position in the frame of the host, share that is still part of the sheet
@group(0) @binding(2) var<storage, read_write> gv: array<vec4f>; // velocity; 0 calm, 1 on its own, 2 gone
@group(0) @binding(3) var<storage, read> phase: array<vec2f>;    // of every row, at the beginning and the end of the frame
@group(0) @binding(4) var<storage, read_write> list: array<u32>;
@group(0) @binding(5) var<storage, read_write> count: array<atomic<u32>>;
fn cs(z: f32) -> vec2f { // Stumpff functions
  if (abs(z) < 1.0) { return vec2f(0.5 - z * (1.0 / 24.0 - z * (1.0 / 720.0 - z * (1.0 / 40320.0 - z / 3628800.0))), 1.0 / 6.0 - z * (1.0 / 120.0 - z * (1.0 / 5040.0 - z * (1.0 / 362880.0 - z / 39916800.0)))); }
  if (z > 0.0) { let s = sqrt(z); return vec2f((1.0 - cos(s)) / z, (s - sin(s)) / (z * s)); }
  let s = min(sqrt(-z), 40.0); return vec2f((cosh(s) - 1.0) / -z, (sinh(s) - s) / (-z * s));
}
struct PV { x: vec3f, v: vec3f };
/** Motion about the host alone, exact for any time. */
fn orbit(q: PV, dt0: f32, mu: f32) -> PV {
  if (mu <= 0.0) { return PV(q.x + q.v * dt0, q.v); }
  let r = length(q.x); let vr = dot(q.x, q.v) / r; let al = 2.0 / r - dot(q.v, q.v) / mu; let w = sqrt(mu); var dt = dt0; if (al > 1e-7) { let P = TURN / (w * al * sqrt(al)); dt -= round(dt / P) * P; }
  var c = select(w * dt / r, w * al * dt, al > 1e-7); for (var k = 0; k < 7; k++) { let z = al * c * c; let f = cs(z); let F = (r * vr / w) * c * c * f.x + (1.0 - al * r) * c * c * c * f.y + r * c - w * dt; let D = (r * vr / w) * c * (1.0 - z * f.y) + (1.0 - al * r) * c * c * f.x + r; let h = F / max(abs(D), 1e-6) * sign(D); c -= h; if (abs(h) < 1e-6 * abs(c)) { break; } }
  let z = al * c * c; let f = cs(z); let a = 1.0 - c * c * f.x / r; let g = dt - c * c * c * f.y / w; let x = q.x * a + q.v * g; let r2 = max(length(x), 1e-6); return PV(x, q.x * ((w / (r * r2)) * (z * f.y - 1.0) * c) + q.v * (1.0 - c * c * f.x / r2));
}
/** Pull of everything but the host; the host itself falls along, so only the difference counts. w: 1 if inside something. */
fn pull(x: vec3f, t: f32) -> vec4f {
  var a = vec4f(0.0); for (var j = 0u; j < U.m.x; j++) {
    let s = U.src[j * 2u]; let u = U.src[j * 2u + 1u]; let p = s.xyz + u.xyz * t; let d = p - x; let r2 = dot(d, d);
    if (s.w < 0.0) { let q = r2 + u.w * u.w; a += vec4f(d * (-s.w / (q * sqrt(q))), 0.0); continue; } // a clump of simulated matter
    if (r2 < u.w * u.w) { a.w = 1.0; } let m = max(r2, u.w * u.w); let l = dot(p, p); a += vec4f(d * (s.w / (m * sqrt(m))) - p * (s.w / max(l * sqrt(l), 1e-9)), 0.0);
  } return a;
}
fn slotAt(i: u32, end: u32, gm: f32) -> PV { let B = ringBase(U.n.xyz); let row = i / COLS; let r = slotR(i, U.ring.x, U.ring.y); let ph = phase[U.m.y * ROWS + row]; let f = select(ph.x, ph.y, end == 1u) + (f32(i % COLS) + gh(i * 3u + 2u)) * TURN / f32(COLS); let e = B[0] * cos(f) + B[1] * sin(f); return PV(e * r, cross(U.n.xyz, e) * sqrt(max(gm, 0.0) / r)); }
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= U.k.y) { return; } let id = U.k.x + i; let F = U.k.w; let dt = U.acc.w; let real = U.shiftV.w; let slots = (F & ${oe}u) == 0u; let mu = U.ring.z;
  var X = gx[id]; var V = gv[id]; if ((F & ${re}u) != 0u && slots) { let s = slotAt(i, 0u, U.n.w); X = vec4f(s.x, U.shift.w); V = vec4f(s.v, 0.0); }
  var st = V.w; var c = X.w; var q = PV(X.xyz, V.xyz); var r0 = 0.0; if (slots) { r0 = slotR(i, U.ring.x, U.ring.y); } else { r0 = length(q.x); }
  if (st < 0.5 && slots) {
    q = slotAt(i, 0u, U.n.w); let a = pull(q.x, 0.0); let own = mu / (r0 * r0);
    if (a.w > 0.5) { st = 2.0; } else if ((F & ${ie}u) != 0u || length(a.xyz) > 3.5e-3 * own) { st = 1.0; } else { q = slotAt(i, 1u, U.n.w); c = min(1.0, c + real * 1.6); }
  }
  q.x += U.shift.xyz * select(0.0, 1.0, (F & ${re}u) == 0u); q.v += U.shiftV.xyz;
  if (st > 0.5 && st < 1.5) {
    let n = max(U.k.z, 1u); let h = dt / f32(n); var tide = 0.0; var hit = false;
    for (var s = 0u; s < n; s++) { let t = f32(s) * h; let a = pull(q.x, t); q.v += a.xyz * h * 0.5; q = orbit(q, h, mu); let b = pull(q.x, t + h); q.v += b.xyz * h * 0.5; tide = max(tide, length(b.xyz)); if (b.w > 0.5 || length(q.x) < U.ring.w) { hit = true; break; } }
    let r = length(q.x); if (hit || any(abs(q.x) > vec3f(1e9)) || q.x.x != q.x.x) { st = 2.0; c = 0.0; }
    else if (slots) {
      var settle = false;
      if ((F & ${se}u) != 0u && mu > 0.0) { // collisions between neighbours: round and flat orbits, slowly spread out evenly again
        let N = U.n.xyz; let vc = sqrt(mu / r); let w = vc / r; let z = dot(q.x, N); let flat = q.x - N * z; let er = flat / max(length(flat), 1e-9); let et = cross(N, er); let vr = dot(q.v, er); let vt = dot(q.v, et); let vz = dot(q.v, N);
        let e = sqrt(vr * vr + 4.0 * (vt - vc) * (vt - vc) + vz * vz) / vc; let turns = dt * w / TURN; let D = (1.0 - exp(-turns / 5.0)) * (1.0 - smoothstep(0.10, 0.32, e)) * step(r, U.ring.y * 2.5); let back = (1.0 - exp(-turns / 30.0)) * step(1e-6, D);
        q.v += er * (-vr * D) + et * ((vc - vt) * D) + N * (-vz * D); q.x += N * (-z * D) + er * ((r0 - r) * back); settle = tide < 1.2e-3 * mu / (r * r) && e < 0.02 && abs(r / r0 - 1.0) < 0.02;
        if (settle) { c += turns / 3.0; }
      }
      if (!settle) { c = max(0.0, c - real * 4.0); } if (c >= 1.0) { st = 0.0; c = 1.0; q = slotAt(i, 1u, mu); }
    }
  } else if (st > 1.5) { // swept away: the neighbours close the gap in time
    if (slots && (F & ${se}u) != 0u && mu > 0.0) { let s = slotAt(i, 1u, mu); let a = pull(s.x, dt); if (length(a.xyz) < 1.2e-3 * mu / (r0 * r0)) { c += dt * sqrt(mu / (r0 * r0 * r0)) / TURN / 26.0; } if (c >= 1.0) { st = 0.0; q = s; } } else { c = max(0.0, c - real * 4.0); }
  }
  if (st > 0.5 && st < 1.5 && slots) { list[atomicAdd(&count[1], SUB) / SUB] = id; if (abs(length(q.x) / r0 - 1.0) < 0.14 && abs(dot(q.x, U.n.xyz)) < 0.05 * r0) { atomicAdd(&count[20u + U.m.y], 1u); } }
  if (st < 1.5) { atomicAdd(&count[4u + U.m.y], 1u); if (st < 0.5) { atomicAdd(&count[12u + U.m.y], 1u); } }
  gx[id] = vec4f(q.x, clamp(c, 0.0, 1.0)); gv[id] = vec4f(q.v, st);
}
`,ue=class{gpu;gx;gv;phase;list;args;count;k;uni;groups=[];read;after_=[];sets=[];belt=null;beltAlive=0;pd=new Float32Array(1536);version=0;constructor(e){this.gpu=e;let t=e.device;this.gx=i(t,`grainX`,ne*16),this.gv=i(t,`grainV`,ne*16),this.phase=i(t,`grainPhase`,6144),this.list=i(t,`grainList`,ne*4),this.count=i(t,`grainCount`,96),this.args=t.createBuffer({size:16,usage:n.INDIRECT|n.COPY_DST}),this.uni=Array.from({length:5},()=>t.createBuffer({size:1392,usage:n.UNIFORM|n.COPY_DST})),this.k=new r(t,`grains`,le,`main`,[`u`,`w`,`w`,`r`,`w`,`w`]),this.read=new o(t,`grains`,96,3)}async compile(){await this.k.compile(),this.groups=this.uni.map(e=>this.k.bind(e,this.gx,this.gv,this.phase,this.list,this.count))}clear(){this.sets=[],this.belt=null,this.beltAlive=0,this.version++}of(e){return this.sets.find(t=>t.host===e)}get total(){return this.sets.reduce((e,t)=>e+t.alive,0)+(this.belt?this.beltAlive:0)}sync(e,t=!1){for(let n of e.bodies){if(!n.ring||!n.alive||n.leaving)continue;let e=n.ring,r=this.of(n);if(r){if(Math.abs(r.inner/e.inner-1)+Math.abs(r.outer/e.outer-1)>1e-6||r.kind!==e.kind){let t=r.kind!==e.kind||Math.abs(r.inner/r.outer-e.inner/e.outer)>1e-4;r.inner=e.inner,r.outer=e.outer,r.kind=e.kind,r.normal=e.normal,t&&(r.fresh=!0,r.rise=!0)}continue}let i=0;for(;this.sets.some(e=>e.index===i);)i++;if(i>=4){let e=this.sets.shift();e.host?.ring&&(e.host.ring.strength=0),i=e.index}let a=new Float64Array(192);for(let e=0;e<192;e++)a[e]=Math.random()*2*Math.PI;this.sets.push({index:i,host:n,frame:n,was:{pos:[...n.pos],vel:[...n.vel]},domain:null,inner:e.inner,outer:e.outer,kind:e.kind,normal:e.normal,gm:-1,phase:a,fresh:!0,rise:t,wake:!1,calm:1,alive:L,tidy:0,key:n,fade:1})}this.sets=this.sets.filter(t=>t.host===null||t.host.matter!==null||e.bodies.includes(t.host)||(t.host=null)==null).filter(e=>e.fade>0)}rehost(e,t){for(let n of this.sets)n.host===e&&(n.host=t,n.wake=!0,e.ring=void 0)}wakeBelt(e,t,n){if(this.belt)return;let r=t.length/8,i=new Float32Array(r*4),a=new Float32Array(r*4),o=(e,t)=>{let n=1-Math.abs(e)-Math.abs(t),r=e,i=t;return n<0&&(r=(1-Math.abs(t))*(e>=0?1:-1),i=(1-Math.abs(e))*(t>=0?1:-1)),v([r,i,n])};for(let e=0;e<r;e++){let r=t[e*8],s=t[e*8+1],c=t[e*8+2]+t[e*8+3]*n,l=c+s*Math.sin(c);for(let e=0;e<6;e++)l-=(l-s*Math.sin(l)-c)/(1-s*Math.cos(l));let d=o(t[e*8+4],t[e*8+5]),p=h(o(t[e*8+6],t[e*8+7]),d),m=Math.sqrt(1-s*s),g=t[e*8+3]*r/(1-s*Math.cos(l));i.set(u(f(d,r*(Math.cos(l)-s)),f(p,r*m*Math.sin(l))),e*4),a.set(u(f(d,-g*Math.sin(l)),f(p,g*m*Math.cos(l))),e*4),a[e*4+3]=1}let s=this.gpu.device.queue;s.writeBuffer(this.gx,4*L*16,i),s.writeBuffer(this.gv,4*L*16,a),this.beltAlive=r,this.belt={index:4,host:null,frame:{pos:[...e.pos],vel:[...e.vel]},was:{pos:[...e.pos],vel:[...e.vel]},domain:null,inner:1,outer:1,kind:2,normal:[0,0,1],gm:-1,phase:new Float64Array,fresh:!1,rise:!1,wake:!0,calm:0,alive:r,tidy:0,key:null,fade:1}}encode(e,t,n,r,i,a,o){if(!this.sets.length&&!this.belt)return;let s=this.gpu.device.queue,c=this.belt?[...this.sets,this.belt]:this.sets,l=(e,t)=>r.get(e)??t;s.writeBuffer(this.count,0,new Uint32Array(24).fill(0)),s.writeBuffer(this.count,0,new Uint32Array([4]));let m=e.beginComputePass({label:`grains`});m.setPipeline(this.k.pipeline);for(let e of c){let r=e===this.belt;r&&(e.host=t.bodies.filter(e=>e.alive&&!e.leaving&&(e.kind===`star`||e.kind===`blackhole`)).sort((t,n)=>n.mass/_(n.pos,e.frame.pos)**2-t.mass/_(t.pos,e.frame.pos)**2)[0]??null);let c=e.host&&e.host.matter!==null?n.domainOf(e.host)??null:null,h=c?{pos:c.org,vel:c.vel}:e.host??{pos:p(e.was.pos,e.was.vel,i),vel:e.was.vel},y=c?l(c,h):e.host?l(e.host,h):e.was,b=c||!e.host?0:F*o*e.host.mass,S=e.gm>=0&&!c&&e.domain===null&&Math.abs(b/Math.max(e.gm,1e-12)-1)>.02,C=c??e.host,w=C!==e.key&&C!==null,T=w?d(e.was.pos,y.pos):[0,0,0],E=w?d(e.was.vel,y.vel):[0,0,0];e.key=C,!e.host&&!r&&(e.fade-=a/3),e.was={pos:[...h.pos],vel:[...h.vel]},e.frame=h;let D=e.gm<0?b:e.gm,O=[],k=0,A=1/0,j=r?4e5:e.outer,M=Math.max(b,c?F*o*c.bodies.reduce((e,t)=>e+t.mass,0):0,1e-9),N=t.bodies.filter(t=>t!==e.host&&t.alive&&!t.leaving&&!t.grabbed&&t.matter===null).map(e=>{let t=l(e,e),n=_(t.pos,y.pos),r=F*o*e.mass;return{b:e,o:t,d:n,m:r,t:r*2/Math.max(n-j,.25*j)**3}}).sort((e,t)=>t.t-e.t).slice(0,c?8:14);for(let e of N){if(e.t<3e-7*(M/j**3)&&!c)continue;let t=d(e.o.pos,y.pos),n=i>0?f(d(d(e.b.pos,e.o.pos),d(h.pos,y.pos)),1/i):d(e.b.vel,h.vel);O.push(...t,e.m,...n,e.b.radius),k=Math.max(k,e.t/(M/j**3)),A=Math.min(A,Math.max(e.d-j,e.b.radius)/Math.max(g(n),1e-6),Math.sqrt(Math.max(e.d-j,e.b.radius*2)**3/(e.m+1e-9)))}for(let e of n.domains){for(let t of[...e.clumps].sort((e,t)=>t.m-e.m).slice(0,e===c?24:6)){if(O.length>=296)break;let n=d(l(e,{pos:e.org,vel:e.vel}).pos,e.org);O.push(...d(u([t.x,t.y,t.z],n),y.pos),-F*o*t.m,...d([t.vx,t.vy,t.vz],h.vel),.22*e.scale),k=1,A=Math.min(A,e.tau)}for(let t of e.bodies)O.length<312&&O.push(...d(t.body.pos,h.pos),0,0,0,0,t.R*.94)}let P=Math.max(r?3e5:e.inner,1),I=2*Math.PI*Math.sqrt(P**3/M),ee=k>1e-4||c?x(Math.ceil(i/Math.max(Math.min(c?I/60:I/9,A*.12),1e-9)),1,14):1;if(!r)for(let t=0;t<192;t++){let n=(t+.5)/192,r=Math.sqrt(e.inner*e.inner*(1-n)+e.outer*e.outer*n),a=Math.sqrt(Math.max(e.gm<0?b:e.gm,0)/r**3),o=e.phase[t],s=(o+a*i)%(2*Math.PI);this.pd[(e.index*192+t)*2]=o,this.pd[(e.index*192+t)*2+1]=s,e.phase[t]=s}let te=e.wake||S||!!c||!e.host&&!r,ne=(e.fresh?re:0)|(te?ie:0)|(c?ae:0)|(r?oe:0)|(!c&&e.host&&o>0?se:0),ce=new ArrayBuffer(1392),le=new Float32Array(ce),ue=new Uint32Array(ce);le.set([...v(e.normal),D,e.inner,e.outer,b,c?0:(e.host?.radius??0)*.99,...e.fresh?[0,0,0]:T,e.fresh?+!e.rise:0,...e.fresh?[0,0,0]:E,a,0,0,0,i]),ue.set([e.index*L,r?e.alive:L,ee,ne,O.length/8,e.index,0,0],20),le.set(O.slice(0,320),28),s.writeBuffer(this.uni[e.index],0,ce),e.gm=c?e.gm:b,e.domain=c,e.fresh=!1,e.wake=!1,m.setBindGroup(0,this.groups[e.index]),m.dispatchWorkgroups(Math.ceil((r?e.alive:L)/256))}m.end(),s.writeBuffer(this.phase,0,this.pd),e.copyBufferToBuffer(this.count,0,this.args,0,16);let h=this.version,y=this.read.copy(e,this.count);y&&this.after_.push(()=>y(e=>{if(h!==this.version)return;let t=new Uint32Array(e);for(let e of this.sets)e.alive=t[4+e.index],e.calm=t[12+e.index]/L,e.tidy=t[20+e.index]/L;this.beltAlive=t[8]}))}after(){for(let e of this.after_)e();this.after_=[]}},R=`
struct Frame {
  viewProj: mat4x4f,
  right: vec4f,  // w: tan(fov/2) * aspect
  up: vec4f,     // w: tan(fov/2)
  fwd: vec4f,    // w: radians per pixel at the centre
  viewport: vec4f,
  time: f32, exposure: f32, warp: f32, starGain: f32,
  clip: vec4f,   // plane that opens a star; w below -1e29: none
  misc: vec4f,
};
const PI = 3.14159265358979;
`,de=`
fn hash33(p: vec3u) -> vec3u {
  var v = p * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> vec3u(16u);
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
fn rnd3(c: vec3i) -> vec3f { return vec3f(hash33(vec3u(c + 32768))) * (1.0 / 4294967296.0); }
fn hash11(n: u32) -> f32 { var x = n * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; return f32((x >> 22u) ^ x) / 4294967296.0; }
// gradient noise with analytic derivative: xyz = gradient, w = value (about -1..1)
fn gnoise(p: vec3f) -> vec4f {
  let i = vec3i(floor(p)); let f = fract(p);
  let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); let du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  let ga = rnd3(i) * 2.0 - 1.0; let gb = rnd3(i + vec3i(1, 0, 0)) * 2.0 - 1.0; let gc = rnd3(i + vec3i(0, 1, 0)) * 2.0 - 1.0; let gd = rnd3(i + vec3i(1, 1, 0)) * 2.0 - 1.0;
  let ge = rnd3(i + vec3i(0, 0, 1)) * 2.0 - 1.0; let gf = rnd3(i + vec3i(1, 0, 1)) * 2.0 - 1.0; let gg = rnd3(i + vec3i(0, 1, 1)) * 2.0 - 1.0; let gh = rnd3(i + vec3i(1, 1, 1)) * 2.0 - 1.0;
  let va = dot(ga, f); let vb = dot(gb, f - vec3f(1., 0., 0.)); let vc = dot(gc, f - vec3f(0., 1., 0.)); let vd = dot(gd, f - vec3f(1., 1., 0.));
  let ve = dot(ge, f - vec3f(0., 0., 1.)); let vf = dot(gf, f - vec3f(1., 0., 1.)); let vg = dot(gg, f - vec3f(0., 1., 1.)); let vh = dot(gh, f - vec3f(1., 1., 1.));
  let v = va + u.x * (vb - va) + u.y * (vc - va) + u.z * (ve - va) + u.x * u.y * (va - vb - vc + vd) + u.y * u.z * (va - vc - ve + vg) + u.z * u.x * (va - vb - ve + vf) + (-va + vb + vc - vd + ve - vf - vg + vh) * u.x * u.y * u.z;
  let g = ga + u.x * (gb - ga) + u.y * (gc - ga) + u.z * (ge - ga) + u.x * u.y * (ga - gb - gc + gd) + u.y * u.z * (ga - gc - ge + gg) + u.z * u.x * (ga - gb - ge + gf) + (-ga + gb + gc - gd + ge - gf - gg + gh) * u.x * u.y * u.z
    + du * (vec3f(vb, vc, ve) - va + u.yzx * vec3f(va - vb - vc + vd, va - vc - ve + vg, va - vb - ve + vf) + u.zxy * vec3f(va - vb - ve + vf, va - vb - vc + vd, va - vc - ve + vg) + u.yzx * u.zxy * (-va + vb + vc - vd + ve - vf - vg + vh));
  return vec4f(g, v) * 1.25;
}
fn fbm(p0: vec3f, oct: i32) -> f32 { var p = p0; var a = 0.5; var s = 0.0; for (var i = 0; i < oct; i++) { s += a * gnoise(p).w; p = p * 2.03 + 17.1; a *= 0.5; } return s; }
// distance to the nearest and second nearest feature point, and an id for the nearest
fn cells(p: vec3f) -> vec4f {
  let i = vec3i(floor(p)); let f = fract(p);
  var a = 9.0; var b = 9.0; var id = 0.0;
  for (var z = -1; z <= 1; z++) { for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) {
    let o = vec3i(x, y, z); let r = rnd3(i + o); let d = vec3f(o) + r - f; let q = dot(d, d);
    if (q < a) { b = a; a = q; id = r.x; } else if (q < b) { b = q; }
  } } }
  return vec4f(sqrt(a), sqrt(b), id, 0.0);
}
`,fe=`
struct Light { dir: vec3f, ang: f32, color: vec3f, pad: f32 };
struct Body {
  center: vec3f, R: f32,        // relative to the camera, draw units
  q: vec4f,
  light: array<Light, 2>,
  bounce: vec4f, bounceColor: vec4f, // light reflected by a large neighbour: direction, strength / colour, mesh resolution
  occ: array<vec4f, 4>,         // shadow casters: centre, radius
  ringN: vec4f,                 // ring normal, optical depth scale (0 = no ring)
  ringR: vec4f,                 // inner, outer, tint index, shadow softness
  shape: vec4f,                 // polar ratio, relief scale, blur angle, irregular-shape amount
  atmo: vec4f,                  // atmosphere type, thickness scale, night glow, -
  ids: vec4u,                   // look, texture set, scar slot, flags
  tint: vec4f,                  // material tint, strength
  state: vec4f,                 // surface temperature (1000 K), frost, heat glow, selection
};
fn qrot(q: vec4f, v: vec3f) -> vec3f { let t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
fn qinv(q: vec4f, v: vec3f) -> vec3f { return qrot(vec4f(-q.xyz, q.w), v); }
const FACES = array<mat3x3f, 6>(
  mat3x3f(0., 1., 0., 0., 0., 1., 1., 0., 0.), mat3x3f(0., -1., 0., 0., 0., 1., -1., 0., 0.),
  mat3x3f(-1., 0., 0., 0., 0., 1., 0., 1., 0.), mat3x3f(1., 0., 0., 0., 0., 1., 0., -1., 0.),
  mat3x3f(0., 1., 0., -1., 0., 0., 0., 0., 1.), mat3x3f(0., 1., 0., 1., 0., 0., 0., 0., -1.));
/** Direction of grid vertex (i, j) of a cube-sphere face with n cells per side; equal angles, so cells are even. */
fn gridDir(face: u32, i: u32, j: u32, n: u32) -> vec3f {
  let t = tan((vec2f(f32(i), f32(j)) / f32(n) * 2.0 - 1.0) * (PI / 4.0));
  return normalize(FACES[face] * vec3f(t, 1.0));
}
// How much of the light's disc is visible past a sphere: v = caster centre - point, r = its radius
fn sphereShadow(v: vec3f, r: f32, L: vec3f, ang: f32) -> f32 {
  let t = dot(v, L);
  if (r <= 0.0 || t <= 0.0) { return 1.0; }
  let d = length(v - L * t); let w = max(t * ang, 1e-4);
  let deep = min(1.0, (r * r) / (w * w)); // a small caster in front of a large disc only dims it
  return 1.0 - deep * (1.0 - smoothstep(r - w, r + w, d));
}
fn softCos(c: f32, w: f32) -> f32 { return select(select((c + w) * (c + w) / (4.0 * w), c, c > w), 0.0, c < -w); }
`,pe=`
fn blackbody(T: f32) -> vec3f {
  let t = clamp(T, 0.0, 14.0);
  // glowing rock as a camera exposed for it sees it: red fills up first, then green, blue last, so deep red turns orange, yellow and white; brightness is compressed so that detail survives
  let hue = vec3f(1.0, clamp(min(0.2 * t - 0.155, 0.155 * t - 0.086), 0.012, 1.0), pow(clamp((t - 2.9) * 0.2, 0.0, 1.0), 1.35));
  let r = smoothstep(0.72, 1.35, t); let x = max(t - 1.05, 0.0); return hue * (0.50 * r * r + 0.52 * x / (1.0 + 0.24 * x)) * smoothstep(0.62, 0.95, t);
}
`,me=`
struct Atmo {
  ray: vec3f, Hr: f32,     // Rayleigh optical depth per unit length at the ground (1/R), scale height (R)
  mie: vec3f, Hm: f32,
  absorb: vec3f, g: f32,
  top: f32, sun: f32, ms: f32, night: f32,
};
// Types: 0 none, 1 Earth, 2 Mars, 3 Venus, 4 Titan, 5 Pluto, 6 gas giant limb, 7 ice giant limb, 8 Triton
fn atmoOf(k: u32) -> Atmo {
  var a: Atmo;
  a.g = 0.76; a.sun = 1.0; a.ms = 0.05; a.absorb = vec3f(0.0);
  switch (k) {
    case 1u: { a.ray = vec3f(0.0370, 0.0865, 0.2115) * 1000.0 * 1.0; a.Hr = 0.00145; a.mie = vec3f(12.0); a.Hm = 0.00036; a.top = 1.0170; a.sun = 0.86; a.ms = 0.06; a.night = 1.0; }
    case 2u: { a.ray = vec3f(2.4, 1.7, 1.1); a.Hr = 0.0036; a.mie = vec3f(16.0, 11.0, 6.4); a.Hm = 0.0030; a.top = 1.026; a.g = 0.62; a.sun = 0.85; }
    case 3u: { a.ray = vec3f(6.0, 6.0, 5.4); a.Hr = 0.0022; a.mie = vec3f(26.0, 24.0, 19.5); a.Hm = 0.0019; a.top = 1.019; a.g = 0.55; a.ms = 0.12; }
    case 4u: { a.ray = vec3f(0.10, 0.32, 1.15); a.Hr = 0.026; a.mie = vec3f(17.0, 9.6, 2.5); a.Hm = 0.0150; a.absorb = vec3f(0.4, 4.4, 11.0); a.top = 1.150; a.g = 0.40; a.ms = 0.20; }
    case 5u: { a.ray = vec3f(0.55, 0.95, 1.9); a.Hr = 0.018; a.mie = vec3f(0.35, 0.42, 0.55); a.Hm = 0.02; a.top = 1.10; a.g = 0.6; a.sun = 0.9; }
    case 6u: { a.ray = vec3f(26.0, 34.0, 52.0); a.Hr = 0.00115; a.mie = vec3f(40.0, 36.0, 30.0); a.Hm = 0.0009; a.top = 1.0085; a.g = 0.5; a.ms = 0.12; }
    case 7u: { a.ray = vec3f(20.0, 44.0, 62.0); a.Hr = 0.0016; a.mie = vec3f(22.0, 28.0, 30.0); a.Hm = 0.0012; a.top = 1.011; a.g = 0.5; a.ms = 0.12; }
    case 8u: { a.ray = vec3f(0.12, 0.17, 0.28); a.Hr = 0.011; a.mie = vec3f(0.10); a.Hm = 0.01; a.top = 1.05; }
    default: {}
  }
  return a;
}
// Optical path of a slanted ray through an exponential atmosphere, in scale heights (Chapman function,
// after the approximation published by C. Schueler). X = r0/H, h = altitude/H.
fn chapman(X: f32, h: f32, c0: f32) -> f32 {
  let c = sqrt(X + h);
  if (c0 >= 0.0) { return c / (c * c0 + 1.0) * exp(-h); }
  let x0 = sqrt(max(0.0, 1.0 - c0 * c0)) * (X + h); let s = sqrt(x0);
  return 2.0 * s * exp(min(X - x0, 60.0)) - c / (1.0 - c * c0) * exp(-h);
}
fn sunThrough(a: Atmo, r: f32, mu: f32) -> vec3f {
  let h = max(r - 1.0, 0.0);
  let od = (a.ray) * a.Hr * chapman(1.0 / a.Hr, h / a.Hr, mu) + (a.mie + a.absorb) * a.Hm * chapman(1.0 / a.Hm, h / a.Hm, mu);
  return exp(-min(od, vec3f(60.0)));
}
struct Air { L: vec3f, T: vec3f };
fn hg(c: f32, g: f32) -> f32 { let k = 1.0 + g * g - 2.0 * g * c; return (1.0 - g * g) / (4.0 * PI * k * sqrt(k)); }
/** Light scattered along a ray, all lengths in planet radii; o is relative to the centre. tMax < 0: no ground. */
fn scatter(a: Atmo, o: vec3f, d: vec3f, tGround: f32, L: vec3f, vis: f32, steps: i32, jitter: f32) -> Air {
  var out: Air; out.L = vec3f(0.0); out.T = vec3f(1.0);
  let b = dot(o, d); let q = b * b - dot(o, o) + a.top * a.top;
  if (q <= 0.0) { return out; }
  let s = sqrt(q); var t0 = max(0.0, -b - s); var t1 = -b + s;
  if (t1 <= 0.0) { return out; }
  if (tGround > 0.0) { t1 = min(t1, tGround); }
  // samples crowd around the lowest point of the ray, where the air is
  let tm = clamp(-b, t0, t1);
  let c = dot(d, L); let pr = 3.0 / (16.0 * PI) * (1.0 + c * c); let pm = hg(c, a.g);
  var od = vec3f(0.0);
  var tp = t0;
  for (var i = 0; i < steps; i++) {
    let u = (f32(i) + 1.0) / f32(steps); let x = u * 2.0 - 1.0;
    let e = select(tm + (t1 - tm) * pow(max(x, 0.0), 1.7), tm - (tm - t0) * pow(max(-x, 0.0), 1.7), x < 0.0);
    let te = select(e, t1, i == steps - 1);
    let dt = te - tp; let tc = tp + dt * jitter; tp = te;
    if (dt <= 0.0) { continue; }
    let p = o + d * tc; let r = length(p); let h = max(r - 1.0, 0.0);
    let dr = exp(-h / a.Hr); let dm = exp(-h / a.Hm);
    let ext = a.ray * dr + (a.mie + a.absorb) * dm;
    let mid = exp(-(od + ext * dt * 0.5));
    let mu = dot(p, L) / r;
    let sunT = sunThrough(a, r, mu);
    let day = smoothstep(-0.16, 0.25, mu);
    out.L += mid * dt * ((a.ray * dr * pr + a.mie * dm * pm) * sunT * vis + (a.ray * dr + a.mie * dm) * (a.ms * 0.25 * day) * pow(sunT, vec3f(0.35)) * vis);
    od += ext * dt;
  }
  out.L *= a.sun * PI; // surfaces use E = 1 -> white = 1, i.e. irradiance pi
  out.T = exp(-od);
  return out;
}
`,he=`
/** Optical depth of a ring at radius r (planet radii). kind 0: Saturn from its measured profile; 1 ice, 2 rock: procedural bands. */
fn ringProfile(r: f32, inner: f32, outer: f32, kind: f32, lod: f32) -> vec4f {
  let u = (r - inner) / (outer - inner);
  if (u <= 0.0 || u >= 1.0) { return vec4f(0.0); }
  if (kind < 0.5) {
    // the measured profile, with its false-colour cast removed; beyond the A ring only the thin F ring remains
    var c = textureSampleLevel(ringTex, ringSmp, vec2f(u, 0.5), lod); let l = dot(c.rgb, vec3f(0.35, 0.45, 0.20));
    c = vec4f(mix(vec3f(l), c.rgb, 0.45 * smoothstep(0.10, 0.45, c.a)) * mix(vec3f(1.05, 0.97, 0.86), vec3f(1.08, 0.955, 0.79), smoothstep(0.15, 0.6, c.a)), c.a * mix(1.0, 0.25, smoothstep(0.938, 0.946, u)) * smoothstep(0.050, 0.075, u)); return c;
  }
  let a = gnoise(vec3f(u * 9.0, 3.7, 1.0)).w; let b = gnoise(vec3f(u * 41.0, 9.1, 2.0)).w; let c = gnoise(vec3f(u * 170.0, 5.5, 3.0)).w;
  let edge = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.94, u); let gap = 1.0 - 0.92 * exp(-pow((u - 0.63) / 0.018, 2.0));
  let k = clamp(0.56 + 0.50 * a + 0.20 * b + 0.12 * c * exp(-lod), 0.05, 0.93) * edge * gap;
  let ice = vec3f(0.545, 0.535, 0.515); let rock = vec3f(0.46, 0.38, 0.31);
  return vec4f(mix(ice, rock, step(1.5, kind)) * clamp(0.80 + 0.26 * a + 0.24 * b + 0.10 * c * exp(-lod), 0.42, 1.0), k);
}
/** Light coming off a slab of ring matter towards the viewer (colour, without that of the light itself) and its opacity.
 *  nv, nl: cosines of view and light against the normal; cp: cosine of the angle between the view ray and the light. */
fn ringLight(p: vec4f, depth: f32, nv: f32, nl: f32, cp: f32) -> vec4f {
  let mu = max(abs(nv), 0.02); let mu0 = max(abs(nl), 0.012); let tau = -log(1.0 - min(p.a, 0.985)) * min(depth, 1.6) * 1.25; let same = nv * nl > 0.0;
  let phase = 0.62 + 0.55 * pow(max(-cp, 0.0), 3.0) + 2.4 * pow(max(cp, 0.0), 6.0); // forward scattering makes backlit ice glow
  var S: f32; // single scattering in a slab: reflected on the lit face, transmitted on the other
  if (same) { S = mu0 / (mu + mu0) * (1.0 - exp(-tau * (1.0 / mu + 1.0 / mu0))); }
  else { let d = mu - mu0; if (abs(d) < 0.004) { S = tau / mu * exp(-tau / mu); } else { S = mu0 / d * (exp(-tau / mu) - exp(-tau / mu0)); } S = max(S, 0.0) * 1.35; }
  let many = 0.10 * (1.0 - exp(-tau * 1.5)) * select(exp(-tau * 0.9), 1.0, same); // light bounced between grains
  let hue = p.rgb / max(max(p.r, max(p.g, p.b)), 0.02); let lum = dot(p.rgb, vec3f(0.34)); let base = clamp(lum * lum * 3.0 + lum * 0.10, 0.015, 0.86); return vec4f(hue * base * (S * phase * 1.45 + many), 1.0 - exp(-tau / max(mu, 0.09)));
}
`,ge=R+de+fe+`
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(1) var<storage, read> bodies: array<Body>;
@group(0) @binding(2) var smp: sampler;
@group(0) @binding(3) var ringSmp: sampler;
`,_e=ge+me+`
struct V { @builtin(position) pos: vec4f, @location(0) P: vec3f, @location(1) @interpolate(flat) id: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) id: u32) -> V {
  let B = bodies[id]; let grid = 48u; let w = grid + 1u; let f = vi / (w * w); let r = vi % (w * w); let a = atmoOf(u32(B.atmo.x));
  let X = gridDir(f, r % w, r / w, grid); let P = qrot(B.q, X * vec3f(1.0, 1.0, B.shape.x)) * (1.0 + (a.top - 1.0) * B.atmo.y) * 1.0035;
  var o: V; o.P = P; o.id = id; o.pos = F.viewProj * vec4f(B.center + P * B.R, 1.0); return o;
}
struct Out { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
@fragment fn fs(v: V) -> Out {
  let B = bodies[v.id]; var a = atmoOf(u32(B.atmo.x)); let st = B.atmo.y;
  a.Hr *= st; a.Hm *= st; a.top = 1.0 + (a.top - 1.0) * st; a.ray /= st; a.mie /= st; a.absorb /= st;
  // work in a frame where an oblate globe is a unit sphere
  let k = vec3f(1.0, 1.0, 1.0 / B.shape.x);
  let o = qinv(B.q, -B.center / B.R) * k; let ray = normalize(B.center + v.P * B.R); let dk = qinv(B.q, ray) * k; let d = normalize(dk);
  let b = dot(o, d); let q = b * b - dot(o, o) + 1.0; var tg = -1.0;
  if (q > 0.0) { let t = -b - sqrt(q); if (t > 0.0) { tg = t; } }
  // depth of the shell's near side: bodies in front of the air hide it, the planet inside it does not
  let bt = b * b - dot(o, o) + a.top * a.top; let entry = max(0.0, -b - sqrt(max(bt, 0.0))) / length(dk) * B.R;
  var out: Out; out.z = clamp(1e-5 / max(entry * dot(ray, F.fwd.xyz), 1e-5), 0.0, 1.0);
  var L = vec3f(0.0); var T = vec3f(1.0);
  for (var i = 0u; i < 2u; i++) {
    let Li = B.light[i];
    if (i == 1u && dot(Li.color, vec3f(1.0)) <= 0.0) { continue; }
    let Lm = normalize(qinv(B.q, Li.dir) * k);
    var vis = 1.0;
    if (B.occ[0].w > 0.0) { let p = qrot(B.q, select(normalize(o + d * max(-b, 0.0)), o + d * tg, tg > 0.0) / k); vis = sphereShadow(B.occ[0].xyz - p, B.occ[0].w, Li.dir, Li.ang); }
    let r = scatter(a, o, d, tg, Lm, vis, 18, 0.5); L += r.L * Li.color; T = r.T;
  }
  if (a.night > 0.0 && B.atmo.z > 0.0 && tg < 0.0) { // airglow: two faint emissive layers seen edge-on
    let p = o + d * max(-b, 0.0); let h = length(p) - 1.0; let sun = dot(normalize(p), normalize(qinv(B.q, B.light[0].dir) * k));
    L += (vec3f(0.10, 0.22, 0.07) * exp(-pow((h - 0.0145) / 0.0016, 2.0)) + vec3f(0.10, 0.035, 0.03) * exp(-pow((h - 0.021) / 0.005, 2.0)) * 0.7) * 0.030 * smoothstep(0.05, -0.25, sun);
  }
  out.c = vec4f(L * F.exposure, clamp(dot(T, vec3f(0.33, 0.34, 0.33)), 0.0, 1.0)); return out;
}
`,et=ge+ce+`
@group(1) @binding(0) var ringTex: texture_2d<f32>;
@group(1) @binding(1) var<storage, read> gx: array<vec4f>;
@group(1) @binding(2) var<storage, read> phase: array<vec2f>;
`+he+`
struct V { @builtin(position) pos: vec4f, @location(0) P: vec3f, @location(1) @interpolate(flat) id: u32 };
override SEG: u32 = 256u;
// instance = body * 2 + half (0: the half beyond the planet, 1: the near half), so that air can be drawn between them
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) inst: u32) -> V {
  let id = inst >> 1u; let half = inst & 1u; let B = bodies[id]; let n = B.ringN.xyz;
  var e = B.center - n * dot(B.center, n); let l = length(e);
  if (l < 1e-9) { e = cross(n, vec3f(0.3, 0.5, 0.8)); }
  e = normalize(e); let u = cross(n, e);
  let a = (f32(vi >> 1u) / f32(SEG) - 0.5 + f32(half)) * PI; let r = select(B.ringR.x, B.ringR.y * 1.0002, (vi & 1u) == 1u);
  let P = (e * cos(a) + u * sin(a)) * r; var o: V; o.P = P; o.id = id; o.pos = F.viewProj * vec4f(B.center + P * B.R, 1.0); return o;
}
/** Share of the ring's grains that are still in their places here: where some have left, the sheet has a hole. */
fn calmAt(tab: u32, P: vec3f, B: Body) -> f32 {
  let M = ringBase(B.ringN.xyz); let f = atan2(dot(P, M[1]), dot(P, M[0])); let r = length(P); let a = B.ringR.x * B.ringR.x; let y = clamp((r * r - a) / (B.ringR.y * B.ringR.y - a), 0.0, 1.0) * f32(ROWS) - 0.5; let y0 = floor(y); var s = 0.0;
  for (var i = 0; i < 2; i++) { let row = u32(clamp(i32(y0) + i, 0, i32(ROWS) - 1)); let x = fract((f - phase[tab * ROWS + row].y) / TURN) * f32(COLS) - 0.5; let x0 = floor(x); let j = u32(i32(x0) + i32(COLS)) % COLS; let b = tab * NG + row * COLS; s += mix(gx[b + j].w, gx[b + (j + 1u) % COLS].w, x - x0) * select(1.0 - (y - y0), y - y0, i == 1); }
  return s;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let B = bodies[v.id]; let r = length(v.P); let dr = fwidth(r); let span = B.ringR.y - B.ringR.x;
  var p = ringProfile(r, B.ringR.x, B.ringR.y, B.ringR.z, max(0.0, log2(max(dr / span * 8192.0, 1e-3))));
  // structure finer than the profile, which only appears close up
  let fine = 1.0 - smoothstep(0.0002, 0.0012, dr);
  if (fine > 0.0) { let n = gnoise(vec3f(r * 900.0, 1.3, 2.0)).w * 0.6 + gnoise(vec3f(r * 3100.0, 4.3, 7.0)).w * 0.4; p = vec4f(p.rgb * (1.0 + 0.18 * n * fine), clamp(p.a * (1.0 + 0.35 * n * fine), 0.0, 0.995)); }
  let n = B.ringN.xyz; let V = normalize(-(B.center + v.P * B.R)); let L = B.light[0].dir; let s = ringLight(p, B.ringN.w, dot(n, V), dot(n, L), dot(-V, L));
  var vis = sphereShadow(-v.P, 1.0 - 0.5 * (1.0 - B.shape.x), L, B.light[0].ang + 0.0012);
  for (var k = 0u; k < 4u; k++) { vis = min(vis, sphereShadow(B.occ[k].xyz - v.P, B.occ[k].w, L, B.light[0].ang)); }
  let hue = p.rgb / max(max(p.r, max(p.g, p.b)), 0.02); let col = B.light[0].color * vis * s.rgb + hue * s.a * 0.0008 * F.misc.w + B.light[1].color * s.rgb * 0.35;
  // while flying through (ringR.w > 0) the sheet gives way to single pieces of ice around the camera, 3.6 Mm deep
  var keep = 1.0 - B.ringR.w * (1.0 - smoothstep(1.5, 3.7, length(B.center + v.P * B.R))); if (B.ids.z > 0u) { keep *= calmAt(B.ids.z - 1u, v.P, B); }
  return vec4f(col * F.exposure * keep, s.a * keep);
}
`,tt=ge+pe+`
struct V { @builtin(position) pos: vec4f, @location(0) P: vec3f, @location(1) X: vec3f, @location(2) @interpolate(flat) id: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) id: u32) -> V {
  let B = bodies[id]; let grid = u32(B.bounceColor.w); let w = grid + 1u; let f = vi / (w * w); let r = vi % (w * w); let X = gridDir(f, r % w, r / w, grid);
  let P = qrot(B.q, X * vec3f(1.0, 1.0, B.shape.x)); var o: V; o.P = P; o.X = X; o.id = id; o.pos = F.viewProj * vec4f(B.center + P * B.R, 1.0); return o;
}
fn ridge(n: f32) -> f32 { return 1.0 - 2.1 * abs(n); }
fn warp3(p: vec3f) -> vec3f { return vec3f(gnoise(p).w, gnoise(p + vec3f(31.4, 7.7, 1.9)).w, gnoise(p + vec3f(5.2, 53.1, 17.3)).w); }
// active regions live in two belts either side of the equator
fn activity(X: vec3f, seed: f32) -> f32 {
  let belt = exp(-pow((abs(X.z) - 0.30) / 0.17, 2.0)); let n = gnoise(X * 2.6 + seed).w + 0.45 * gnoise(X * 6.1 + seed).w; return belt * smoothstep(0.30, 0.78, n);
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let B = bodies[v.id]; if (B.ids.w == 1u && dot(B.center + v.P * B.R, F.clip.xyz) > F.clip.w) { discard; } let X = normalize(v.X); let V = normalize(-(B.center + v.P * B.R)); let mu = max(dot(normalize(v.P), V), 0.0); let px = max(length(dpdx(v.X)), length(dpdy(v.X)));
  let t = F.time; let act = activity(X, B.tint.w * 3.0);
  // plasma follows magnetic field lines: a slow broad flow, a finer one inside it, and threads combed along both
  let w1 = warp3(X * 3.4 + vec3f(0.0, 0.0, t * 0.006)); let Y = X + w1 * 0.085;
  let w2 = warp3(Y * 12.0 + vec3f(t * 0.014, 0.0, 0.0)); let Z = Y + w2 * mix(0.030, 0.050, act);
  var fil = 0.0; var amp = 0.0; var f = 19.0; var a = 1.0;
  for (var i = 0; i < 6; i++) {
    let k = 1.0 - smoothstep(0.15, 0.42, px * f); if (k <= 0.0) { break; }
    let n = gnoise(Z * f + vec3f(f32(i) * 7.1, t * 0.010 * sqrt(f), 3.0)).w; fil += a * k * select(ridge(n), n * 1.3, i >= 3); amp += a; f *= 2.17; a *= 0.80;
  }
  fil = fil / max(amp, 0.6);
  let broad = w1.x * 0.55 + w1.y * w2.x * 0.5 + 0.35 * w2.z;
  var heat = 0.30 + 1.05 * fil + 0.42 * broad + act * (0.85 + 0.9 * fil);
  for (var k = 0u; k < 4u; k++) { let o = B.occ[k]; if (o.w > 0.0) { let far = acos(clamp(dot(X, normalize(o.xyz)), -1.0, 1.0)) - o.w; heat += length(o.xyz) * exp(-pow(far / 0.10, 2.0)) * (1.1 * cos(far * 34.0) + 0.55); } } // a wave running around the star
  let spark = pow(clamp(fil * 1.15 + 0.35 * w2.y + act * 0.6 - 0.10, 0.0, 1.0), 3.0); // small bright points between the threads
  let spot = smoothstep(0.86, 0.99, act + 0.16 * w2.x) * 0.75;
  var c = mix(vec3f(0.40, 0.125, 0.022), vec3f(0.90, 0.430, 0.120), smoothstep(-0.24, 0.26, heat));
  c = mix(c, vec3f(1.18, 0.780, 0.390), smoothstep(0.18, 0.80, heat)); c = mix(c, vec3f(2.05, 1.76, 1.36), smoothstep(0.72, 1.55, heat));
  c += vec3f(1.0, 0.90, 0.72) * spark * 0.95; c *= 1.0 - spot;
  // limb darkening, stronger in blue, as measured in visible light; the very edge keeps a warm skin of gas
  let e = 1.0 - mu; let e2 = 1.0 - mu * mu;
  c *= vec3f(1.0 - 0.30 * e - 0.08 * e2, 1.0 - 0.47 * e - 0.12 * e2, 1.0 - 0.68 * e - 0.16 * e2) * 1.10;
  c += vec3f(0.62, 0.22, 0.06) * pow(e, 5.0) * (0.35 + 0.8 * fil);
  // the Sun's own colours suit its temperature; hotter stars lose the orange, cooler ones deepen it
  let hotter = smoothstep(0.97, 0.62, B.tint.r); let cooler = smoothstep(0.97, 0.45, B.tint.b); let grey = dot(c, vec3f(0.35, 0.45, 0.20)); c = mix(c, vec3f(grey) * vec3f(1.18, 1.20, 1.16), hotter * 0.92); c = mix(c, c * vec3f(1.05, 0.80, 0.55), cooler);
  return vec4f(c * B.tint.rgb * B.state.x * F.exposure, 1.0);
}
`,nt=ge+`
struct Arc { foot: vec4f, axis: vec4f, size: vec4f }; // foot direction + body index; loop plane + seed; height, width, brightness, age
@group(1) @binding(0) var<storage, read> arcs: array<Arc>;
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) k: vec4f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let A = arcs[ii / 7u]; let sd = f32(ii % 7u) - 3.0; let B = bodies[u32(A.foot.w)]; let s = f32(vi >> 1u) / 48.0; let side = f32(vi & 1u) * 2.0 - 1.0; let h = hash11(ii * 7u + 3u);
  let up = normalize(A.foot.xyz); let al = normalize(cross(up, A.axis.xyz)); let across = cross(al, up);
  let h2 = hash11(ii * 13u + 5u); let ht = A.size.x * (0.45 + 0.75 * h2); let w = A.size.x * (0.95 + 0.9 * fract(A.axis.w * 1.37)) * (0.55 + 0.6 * h);
  let wob = across * (sd * A.size.y * 1.1 + gnoise(vec3f(s * 3.0 + f32(ii) * 1.7, F.time * 0.04, A.axis.w)).w * A.size.x * 0.22) + al * gnoise(vec3f(s * 2.0 + A.axis.w, F.time * 0.03, f32(ii))).w * A.size.x * 0.16;
  let a = s * PI; let a2 = a + 0.01;
  let p0 = normalize(up + al * cos(a) * w + wob) * (0.996 + ht * max(sin(a), 0.0));
  let p1 = normalize(up + al * cos(a2) * w + wob) * (0.996 + ht * max(sin(a2), 0.0));
  let P = B.center + qrot(B.q, p0) * B.R; let Q = B.center + qrot(B.q, p1) * B.R; let t = normalize(cross(Q - P, P)); let wd = max(A.size.y * B.R * (0.45 + 0.6 * h), length(P) * F.fwd.w * 1.5);
  var o: V; o.pos = F.viewProj * vec4f(P + t * wd * side, 1.0); o.uv = vec2f(s, side); o.k = vec4f(A.size.z * (0.4 + h), A.size.w, h, 0.0); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let y2 = min(v.uv.y * v.uv.y, 1.0); let foot = abs(v.uv.x * 2.0 - 1.0); let soft = exp(-y2 * 3.0) * (1.0 - y2) * mix(1.0, 0.25 + 0.95 * foot * foot, v.k.z);
  let n = 0.62 + 0.42 * gnoise(vec3f(v.uv.x * 5.0 - F.time * 0.09, 0.0, v.k.z * 40.0)).w;
  return vec4f(mix(vec3f(1.0, 0.30, 0.10), vec3f(1.0, 0.72, 0.42), clamp(n, 0.0, 1.0)) * soft * max(n, 0.0) * v.k.x * F.exposure, 0.0);
}
`,rt=ge+`
struct G { center: vec4f, color: vec4f, k: vec4f }; // camera-relative centre; colour times visible fraction; core angle, reach angle
@group(1) @binding(0) var<storage, read> glares: array<G>;
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let g = glares[i]; let c = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); let r = length(g.center.xyz) * g.k.y;
  let f = normalize(g.center.xyz); let x = normalize(cross(f, F.up.xyz)); let y = cross(x, f);
  var p = F.viewProj * vec4f(g.center.xyz + (x * c.x + y * c.y) * r, 1.0); p.z = p.w * 0.999999; var o: V; o.pos = p; o.q = c; o.i = i; return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let g = glares[v.i]; let r = length(v.q);
  if (r >= 1.0) { discard; }
  let a = r * g.k.y; let c = g.k.x; let x = a / c; let halo = pow(1.0 + x * x * 0.55, -1.9); let wide = pow(1.0 + x * x / 30.0, -1.6); let edge = (1.0 - r * r) * (1.0 - r * r) * (1.0 - r * r);
  let near = exp(-5.0 * max(x - 0.92, 0.0)) * vec3f(1.9, 1.15, 0.62); // the bright skin of light hugging the disc
  return vec4f(g.color.rgb * (near + halo * vec3f(0.95, 0.76, 0.55) * 0.8 + wide * vec3f(0.034, 0.026, 0.020)) * edge, 0.0);
}
`,it=R+`
@group(0) @binding(0) var<uniform> F: Frame;
@group(1) @binding(0) var mw: texture_2d<f32>;
@group(1) @binding(1) var sm: sampler;
struct V { @builtin(position) pos: vec4f, @location(0) d: vec3f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0; var o: V; o.pos = vec4f(q, 0.0, 1.0);
  o.d = F.fwd.xyz + F.right.xyz * q.x * F.right.w + F.up.xyz * q.y * F.up.w; return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let e = normalize(v.d); let c = 0.91748206; let s = 0.39777716; let d = vec3f(e.x, e.y * c - e.z * s, e.y * s + e.z * c); // ecliptic -> equatorial
  let uv = vec2f(0.5 - atan2(d.y, d.x) / (2.0 * PI), acos(clamp(d.z, -1.0, 1.0)) / PI);
  let t = textureSampleLevel(mw, sm, uv, 0.0).rgb; var l = max(t * t * 0.6 - 0.010, vec3f(0.0)); l = mix(vec3f(dot(l, vec3f(0.3, 0.5, 0.2))), l, 0.28);
  return vec4f(l * vec3f(0.95, 0.97, 1.06) * 0.020 * F.starGain, 1.0);
}
`,at=R+`
@group(0) @binding(0) var<uniform> F: Frame;
@group(1) @binding(0) var<storage, read> stars: array<vec4f>; // direction (ecliptic); flux in the integer part, colour index in the fraction
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) c: vec3f, @location(2) s: f32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let s = stars[i]; let bv = fract(s.w) * 2.6 - 0.45; var o: V; let corner = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0);
  if (dot(s.xyz, F.fwd.xyz) < 0.05) { o.pos = vec4f(2.0, 2.0, 0.0, 1.0); return o; }
  let p = F.viewProj * vec4f(s.xyz * 1e6, 1.0); let b = floor(s.w) / 1024.0 * F.starGain;
  let scale = max(1.0, F.viewport.y / 1080.0); let sig = (0.62 + 0.55 * smoothstep(0.25, 6.0, b)) * scale; let rad = sig * 3.0; // pixels
  o.pos = vec4f(p.xy / p.w + corner * rad * 2.0 * F.viewport.zw, 0.0, 1.0); o.q = corner * rad; o.s = sig;
  let t = clamp(bv, -0.4, 2.0); let col = vec3f(1.0, clamp(1.02 - 0.24 * t - 0.03 * t * t, 0.5, 1.0), clamp(1.16 - 0.52 * t, 0.22, 1.35));
  o.c = mix(vec3f(1.0), col, 0.8) * min(b, 14.0) * scale * scale / (sig * sig * 2.6); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { let g = exp(-dot(v.q, v.q) / (2.0 * v.s * v.s)); return vec4f(v.c * max(g - 0.0111, 0.0), 0.0); }
`,ot=R+`
@group(0) @binding(0) var<uniform> F: Frame;
struct L { color: vec4f, k: vec4f }; // k: width in pixels, first point, number of points, dash density
@group(1) @binding(0) var<storage, read> pts: array<vec4f>;
@group(1) @binding(1) var<storage, read> lines: array<L>;
struct V { @builtin(position) pos: vec4f, @location(0) c: vec4f, @location(1) e: f32, @location(2) s: f32, @location(3) @interpolate(flat) w: vec2f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let seg = vi / 6u; let l = lines[ii]; var o: V;
  if (seg + 1u >= u32(l.k.z)) { o.pos = vec4f(2.0, 2.0, 0.0, 1.0); return o; }
  let corner = array<vec2u, 6>(vec2u(0, 0), vec2u(1, 0), vec2u(0, 1), vec2u(0, 1), vec2u(1, 0), vec2u(1, 1))[vi % 6u]; let base = u32(l.k.y);
  let A = pts[base + seg]; let B = pts[base + seg + 1u]; var a = F.viewProj * vec4f(A.xyz, 1.0); var b = F.viewProj * vec4f(B.xyz, 1.0); let near = 1e-5;
  if (a.w < near && b.w < near) { o.pos = vec4f(2.0, 2.0, 0.0, 1.0); return o; }
  if (a.w < near) { a = mix(a, b, (near - a.w) / (b.w - a.w)); }
  if (b.w < near) { b = mix(b, a, (near - b.w) / (a.w - b.w)); }
  let pa = a.xy / a.w * F.viewport.xy * 0.5; let pb = b.xy / b.w * F.viewport.xy * 0.5; var d = pb - pa; let len = length(d); d = select(vec2f(1.0, 0.0), d / len, len > 1e-4);
  let hw = l.k.x * 0.5 + 1.0; let side = f32(corner.y) * 2.0 - 1.0; let c = select(a, b, corner.x == 1u); let off = vec2f(-d.y, d.x) * side * hw;
  o.pos = vec4f(c.xy + off * 2.0 * F.viewport.zw * c.w, c.z, c.w); o.c = vec4f(l.color.rgb, l.color.a * select(A.w, B.w, corner.x == 1u));
  o.e = side * hw; o.s = f32(seg) + f32(corner.x); o.w = vec2f(l.k.x * 0.5, l.k.w); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  var a = v.c.a * clamp(v.w.x + 0.5 - abs(v.e), 0.0, 1.0);
  if (v.w.y > 0.0) { a *= smoothstep(0.30, 0.38, abs(fract(v.s * v.w.y - F.time * 0.6) - 0.5)); }
  return vec4f(v.c.rgb * a, 0.0);
}
`,st=`
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); var o: V; o.pos = vec4f(q * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0), 0.0, 1.0); o.uv = q; return o; }
@group(0) @binding(0) var s: sampler;
@group(0) @binding(1) var t: texture_2d<f32>;
`,ct=st+`
fn tap(uv: vec2f, w: f32) -> vec4f { let c = clamp(textureSampleLevel(t, s, uv, 0.0).rgb, vec3f(0.0), vec3f(6e4)); return vec4f(c, 1.0) * w / (1.0 + max(c.r, max(c.g, c.b)) * 0.08); }
@fragment fn fs(v: V) -> @location(0) vec4f {
  let p = 1.0 / vec2f(textureDimensions(t)); var c = tap(v.uv, 4.0);
  for (var i = 0; i < 4; i++) { let o = vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1) * 2.0 - 1.0) * p; c += tap(v.uv + o, 4.0) + tap(v.uv + o * 2.0, 1.0); }
  let x = vec2f(2.0 * p.x, 0.0); let y = vec2f(0.0, 2.0 * p.y); c += tap(v.uv + x, 2.0) + tap(v.uv - x, 2.0) + tap(v.uv + y, 2.0) + tap(v.uv - y, 2.0);
  return vec4f(c.rgb / c.w, 1.0);
}`,lt=st+`
@group(0) @binding(2) var<uniform> k: vec4f; // x: share of this level, y: filter radius
fn at(uv: vec2f) -> vec3f { return textureSampleLevel(t, s, uv, 0.0).rgb; }
@fragment fn fs(v: V) -> @location(0) vec4f {
  let p = k.y / vec2f(textureDimensions(t)); var c = at(v.uv) * 4.0;
  for (var i = 0; i < 4; i++) { c += at(v.uv + vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1) * 2.0 - 1.0) * p); }
  let x = vec2f(p.x, 0.0); let y = vec2f(0.0, p.y); c += (at(v.uv + x) + at(v.uv - x) + at(v.uv + y) + at(v.uv - y)) * 2.0;
  return vec4f(c / 16.0, k.x);
}`,ut=R+st+`
@group(0) @binding(2) var b: texture_2d<f32>;
@group(0) @binding(3) var<uniform> F: Frame;
// Filmic curve: a gentle toe, a long shoulder, and highlights that lose colour gradually instead of clipping.
fn curve(x: vec3f) -> vec3f { return clamp((x * (2.28 * x + 0.030)) / (x * (2.24 * x + 0.60) + 0.125), vec3f(0.0), vec3f(1.0)); }
fn film(c0: vec3f) -> vec3f {
  let c = c0 * 0.92; let m = max(c.r, max(c.g, c.b)); let l = dot(c, vec3f(0.2627, 0.678, 0.0593));
  return curve(mix(c, vec3f(m * 0.4 + l * 0.6), smoothstep(1.1, 16.0, m) * 0.72));
}
fn srgb(c: vec3f) -> vec3f { return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3f(0.0031308)); }
@fragment fn fs(v: V) -> @location(0) vec4f {
  let hdr = textureSampleLevel(t, s, v.uv, 0.0).rgb; let bl = textureSampleLevel(b, s, v.uv, 0.0).rgb;
  var c = srgb(film(mix(hdr, bl, F.misc.z)));
  c += (fract(52.9829189 * fract(dot(floor(v.pos.xy), vec2f(0.06711056, 0.00583715)))) - 0.5) / 255.0; // hides banding in the dark
  return vec4f(c, 1.0);
}`,dt=`
/** Hot gas welling up through cloud: x brightens and darkens in rolling cells, y is the soot drifting in front. */
fn seethe(X: vec3f, px: f32, t: f32) -> vec2f {
  let a = gnoise(X * 7.0 + vec3f(0.0, 0.0, t * 0.03)); let b = gnoise(X * 7.0 + vec3f(31.0, t * 0.025, 5.0)); let q = X + (a.xyz * 0.022 + b.xyz * vec3f(0.020, -0.020, 0.014)); var n = a.w * 0.55; var k = 0.75; var f = 19.0;
  for (var i = 0; i < 4; i++) { let e = k * (1.0 - smoothstep(0.2, 0.6, px * f)); if (e > 0.01) { let g = gnoise(q * f + vec3f(t * 0.05, f, -t * 0.04)).w; n += e * (0.5 - abs(g) * 1.9); } k *= 0.62; f *= 2.17; }
  let s = gnoise(q * 5.0 + vec3f(9.0, 2.0, t * 0.02)).w + 0.6 * gnoise(q * 13.0 - vec3f(t * 0.03, 4.0, 0.0)).w + 0.35 * gnoise(q * 34.0 + 2.0).w; return vec2f(n, smoothstep(0.02, 0.62, s));
}
struct Surf { albedo: vec3f, rough: f32, emit: vec3f, f0: f32, grad: vec3f, lunar: f32 };
// x: position in the material (unit-radius scale), T in 1000 K, px: pixel footprint in the same units
fn matterLook(mat: u32, T0: f32, x: vec3f, px: f32, seed: f32) -> Surf {
  var s: Surf; var T = T0; if (mat == 4u) { let q = x * 1.7 + seed * 3.7; T += clamp(0.80 * gnoise(q).w + 0.42 * gnoise(q * 2.6 + 9.0).w, -0.45, 0.70) * (1.0 - smoothstep(2.4, 3.6, T0)); } // a molten world has seas and colder shores
  s.lunar = 0.4; s.rough = 0.9; s.f0 = 0.04; s.emit = vec3f(0.0); s.grad = vec3f(0.0);
  let p = x + seed * 7.31;
  // relief and tone from a few octaves, each faded out before it gets finer than a pixel
  var h = 0.0; var g = vec3f(0.0); var a = 1.0; var f = 5.0;
  for (var i = 0; i < 7; i++) {
    let k = a * (1.0 - smoothstep(0.22, 0.5, px * f));
    if (k > 0.001) { let n = gnoise(p * f + f32(i) * 11.7); h += k * n.w; g += k * n.xyz * 0.16; }
    a *= 0.6; f *= 2.13;
  }
  s.grad = g;
  let tone = clamp(0.5 + 0.42 * h, 0.0, 1.0);
  switch (mat) {
    case 1u: { s.albedo = mix(vec3f(0.20, 0.185, 0.175), vec3f(0.46, 0.43, 0.40), tone); s.f0 = 0.5; s.rough = 0.42; s.lunar = 0.0; }
    case 2u: { let c = cells(p * 6.0); let crack = 1.0 - smoothstep(0.0, 0.09, c.y - c.x); s.albedo = mix(vec3f(0.70, 0.78, 0.84), vec3f(0.95, 0.97, 0.98), tone) * (1.0 - 0.35 * crack * (1.0 - smoothstep(0.02, 0.09, px * 6.0))); s.rough = 0.38; s.f0 = 0.05; s.lunar = 0.2; }
    case 3u: { let b = 0.5 + 0.5 * sin(p.z * 17.0 + h * 1.5 + sin(p.z * 41.0) * 0.6); s.albedo = mix(vec3f(0.62, 0.47, 0.34), vec3f(0.90, 0.83, 0.72), b); s.grad = vec3f(0.0); s.lunar = 0.0; s.rough = 1.0; }
    default: { s.albedo = mix(vec3f(0.12, 0.105, 0.095), vec3f(0.36, 0.315, 0.275), tone); }
  }
  if (mat == 3u) { s.emit = blackbody(T * 0.55) * 0.8; return s; }
  // Hot matter: crust plates float on melt. Cooler regions show more crust; the seams between plates glow longest.
  let hot = smoothstep(0.75, 1.15, T);
  if (hot > 0.0) {
    let warp = vec3f(gnoise(p * 9.0).w, gnoise(p * 9.0 + 31.0).w, gnoise(p * 9.0 + 57.0).w) * 0.045;
    var c = cells((p + warp) * 15.0);
    var seam = c.y - c.x;
    let fine = 1.0 - smoothstep(0.12, 0.4, px * 47.0);
    if (fine > 0.01) { let c2 = cells((p + warp * 0.6) * 47.0); seam = mix(seam, min(seam, (c2.y - c2.x) * 0.75 + 0.05), fine * 0.75); }
    let crusted = 1.0 - smoothstep(1.5, 2.5, T + 0.35 * h); // share of the surface under crust
    let plate = smoothstep(0.02, 0.26, seam) * crusted;
    let blurFade = 1.0 - smoothstep(0.15, 0.5, px * 15.0);
    let cover = mix(crusted * 0.72, plate, blurFade);
    let crustT = T * (0.52 + 0.16 * tone); let meltT = T * (1.02 + 0.10 * h);
    s.emit = mix(blackbody(meltT), blackbody(crustT), cover) * hot;
    s.albedo = mix(s.albedo, mix(vec3f(0.10, 0.045, 0.03), vec3f(0.055, 0.048, 0.045), cover), hot);
    s.grad = mix(g, g * 0.5, hot);
  }
  return s;
}
`,ft=`
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(1) var<storage, read> bodies: array<Body>;
@group(0) @binding(2) var smp: sampler;
@group(0) @binding(3) var ringSmp: sampler;
@group(1) @binding(0) var tA: texture_2d<f32>;
@group(1) @binding(1) var tH: texture_2d<f32>;
@group(1) @binding(2) var tB: texture_2d<f32>;
@group(1) @binding(3) var tC: texture_2d<f32>;
@group(1) @binding(4) var tD: texture_2d<f32>;
@group(1) @binding(5) var ringTex: texture_2d<f32>;
`,pt=`
struct Geo { X: vec3f, uv: vec2f, gx: vec2f, gy: vec2f, E: vec3f, Nn: vec3f, px: f32, blur: f32 };
fn uvOf(X: vec3f) -> vec2f { return vec2f(atan2(X.y, X.x) / (2.0 * PI) + 0.5, acos(clamp(X.z, -1.0, 1.0)) / PI); }
fn uvGrad(X: vec3f, d: vec3f) -> vec2f {
  let r2 = max(X.x * X.x + X.y * X.y, 1e-6);
  return vec2f((X.x * d.y - X.y * d.x) / r2 / (2.0 * PI), -d.z / sqrt(r2) / PI);
}
fn geoOf(X: vec3f, dx: vec3f, dy: vec3f, blur: f32) -> Geo {
  var g: Geo; g.X = X; g.uv = uvOf(X); g.gx = uvGrad(X, dx); g.gy = uvGrad(X, dy); g.blur = blur;
  let h = max(sqrt(X.x * X.x + X.y * X.y), 1e-4);
  g.E = vec3f(-X.y, X.x, 0.0) / h; g.Nn = cross(X, g.E); g.px = max(length(dx), length(dy));
  return g;
}
/** Map lookup. A body that turns far within one frame is averaged along its rotation instead of flickering. */
fn look(t: texture_2d<f32>, g: Geo) -> vec4f {
  if (g.blur < 0.004) { return textureSampleGrad(t, smp, g.uv, g.gx, g.gy); }
  let n = clamp(i32(g.blur / 0.05) + 2, 2, 14); var s = vec4f(0.0); let w = g.blur / (2.0 * PI);
  let gx = vec2f(abs(g.gx.x) + w / f32(n) * 0.7, g.gx.y);
  for (var i = 0; i < n; i++) { s += textureSampleGrad(t, smp, g.uv + vec2f(((f32(i) + 0.5) / f32(n) - 0.5) * w, 0.0), gx, g.gy); }
  return s / f32(n);
}
fn hAt(uv: vec2f, lod: f32) -> f32 { return textureSampleLevel(tH, smp, uv, lod).r * 0.001; }
/** Slope of the relief map in the tangent plane; heights are in body radii. */
fn slope(g: Geo, uv: vec2f, span: vec2f) -> vec3f {
  let size = vec2f(textureDimensions(tH)); let foot = max(length(vec2f(g.gx.x, g.gy.x)) * size.x, length(vec2f(g.gx.y, g.gy.y)) * size.y);
  let lod = clamp(log2(max(foot * 0.8, 1e-6)), 0.0, 9.0);
  let e = max(1.0, exp2(lod)) * 0.8 / size;
  let cl = max(sqrt(g.X.x * g.X.x + g.X.y * g.X.y), 0.03);
  let dE = (hAt(uv + vec2f(e.x, 0.0), lod) - hAt(uv - vec2f(e.x, 0.0), lod)) / (2.0 * e.x * span.x * cl);
  let dN = (hAt(uv - vec2f(0.0, e.y), lod) - hAt(uv + vec2f(0.0, e.y), lod)) / (2.0 * e.y * span.y);
  return g.E * dE + g.Nn * dN;
}
/** Fine relief below the resolution of the maps, so a surface stays crisp when seen from low altitude. */
fn detail(g: Geo, f0: f32, amp: f32) -> vec4f {
  var f = f0; var a = amp; var r = vec4f(0.0);
  for (var i = 0; i < 6; i++) {
    let k = 1.0 - smoothstep(0.18, 0.45, g.px * f);
    if (k <= 0.0) { break; }
    let n = gnoise(g.X * f); r += vec4f(n.xyz, n.w) * a * k; f *= 2.07; a *= 0.62;
  }
  return r;
}
/** Small bowl craters with raised rims, three sizes. Returns gradient and height. */
fn craters(g: Geo, f0: f32, amp: f32) -> vec4f {
  var r = vec4f(0.0); var f = f0; var a = amp;
  for (var o = 0; o < 3; o++) {
    let k = 1.0 - smoothstep(0.10, 0.28, g.px * f);
    if (k <= 0.0) { break; }
    let p = g.X * f; let i = vec3i(floor(p)); let q = fract(p);
    for (var z = -1; z <= 1; z++) { for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) {
      let c = vec3i(x, y, z); let h = rnd3(i + c); let d = q - vec3f(c) - 0.2 - 0.6 * h; let rad = 0.10 + 0.30 * h.x * h.x; let l = length(d);
      if (l < rad * 1.6 && h.z > 0.35) {
        let t = l / rad; let dir = d / max(l, 1e-4);
        // profile h(t): a parabolic bowl that rolls over a soft rim into an apron
        let age = 0.35 + 0.65 * h.y; let rim = exp(-pow((t - 1.0) / 0.28, 2.0)); let inside = 1.0 - smoothstep(0.80, 1.12, t);
        r += vec4f(dir * (1.9 * t * inside - 1.5 * rim * (t - 1.0) / 0.28), -0.35 * inside + 0.12 * rim) * a * k * age;
      }
    } } }
    f *= 2.6; a *= 0.75;
  }
  return r;
}
/** Shadow cast by relief: marches the height map towards the light. */
fn reliefShadow(g: Geo, uv: vec2f, span: vec2f, L: vec3f, relief: f32) -> f32 {
  let mu = dot(g.X, L);
  if (mu > 0.55 || mu < -0.05) { return 1.0; }
  let Lt = L - g.X * mu; let cl = max(sqrt(g.X.x * g.X.x + g.X.y * g.X.y), 0.05); let lt = max(length(Lt), 1e-3);
  let dir = vec2f(dot(Lt, g.E) / cl / span.x, -dot(Lt, g.Nn) / span.y) / lt;
  let h0 = hAt(uv, 0.0); var occ = 0.0; let tanL = max(mu, 0.0) / lt;
  var s = max(g.px * 1.5, 0.0006);
  for (var i = 0; i < 18; i++) {
    let h = hAt(uv + dir * s, clamp(log2(s * 160.0), 0.0, 4.0));
    let over = ((h - h0) * relief - 0.5 * s * s - s * tanL) / (s * 0.05 + 2e-4);
    occ = max(occ, clamp(over, 0.0, 1.0)); s *= 1.32;
  }
  return 1.0 - occ;
}
`,mt=`
fn brdf(N: vec3f, V: vec3f, L: vec3f, rough: f32, f0: f32, lunar: f32, wrap: f32) -> vec2f {
  let c = dot(N, L); let nl = softCos(c, wrap); let nv = max(dot(N, V), 0.02);
  // Lunar-Lambert (McEwen): regolith is brighter at the limb than a matt ball
  let diff = mix(nl, 1.32 * nl / (nl + nv + 1e-3) * smoothstep(0.0, 0.10, nl + 0.02), lunar);
  let H = normalize(V + L); let nh = max(dot(N, H), 0.0); let vh = max(dot(V, H), 0.0);
  let a = rough * rough; let a2 = a * a; let d = nh * nh * (a2 - 1.0) + 1.0; let D = a2 / (PI * d * d);
  let k = a * 0.5; let G = 1.0 / ((nv * (1.0 - k) + k) * (max(nl, 0.0) * (1.0 - k) + k) * 4.0);
  let Fr = f0 + (1.0 - f0) * pow(1.0 - vh, 5.0);
  return vec2f(diff, D * G * Fr * nl * PI);
}
fn bandWind(lat: f32) -> f32 { return sin(lat * 13.5) * 0.7 + sin(lat * 27.0 + 0.6) * 0.35 + 1.1 * exp(-lat * lat * 60.0); }

/** P: point relative to the body centre in drawn radii; X: material direction (unit); N0w: smooth normal; M: material -> world. */
fn shadeBody(B: Body, P: vec3f, X: vec3f, N0w: vec3f, V: vec3f, g0: Geo, M: mat3x3f) -> vec3f {
  var g = g0;
  let kind = B.ids.x;
  var s: Surf; s.rough = 0.95; s.f0 = 0.035; s.lunar = 0.45; s.emit = vec3f(0.0); s.grad = vec3f(0.0); s.albedo = vec3f(0.4);
  var wrap = 0.012; var night = vec3f(0.0); var selfSh = 1.0; var cloud = 0.0; var glint = 0.0; var haze = 0.0;
  let L0 = B.light[0].dir; let Lm = normalize(L0 * M); // light in the material frame
  let relief = B.shape.y;
  switch (kind) {
    case 0u: { // rock with a measured relief map
      s.albedo = look(tA, g).rgb;
      let span = vec2f(2.0 * PI, PI);
      var sl = slope(g, g.uv, span);
      let fade = 1.0 - smoothstep(0.02, 0.3, g.blur);
      if (B.ids.w == 1u) {
        // Mars: Valles Marineris, 52 x 18 degrees from longitude 270 E and latitude 0 southwards, under 1 km per texel
        let c = vec2f((g.uv.x - 0.25) * 360.0 / 52.0, (g.uv.y - 0.5) * 180.0 / 18.0);
        let e = smoothstep(0.0, 0.035, c.x) * smoothstep(1.0, 0.965, c.x) * smoothstep(0.0, 0.08, c.y) * smoothstep(1.0, 0.92, c.y);
        if (e > 0.0) {
          let k = vec2f(360.0 / 52.0, 10.0);
          s.albedo = mix(s.albedo, textureSampleGrad(tB, smp, c, g.gx * k, g.gy * k).rgb, e);
          let size = vec2f(textureDimensions(tC)); let lod = clamp(log2(max(max(length(g.gx * k * size), length(g.gy * k * size)) * 0.8, 1e-6)), 0.0, 8.0);
          let o = max(1.0, exp2(lod)) * 0.8 / size; let cl = max(length(X.xy), 0.05); let sp = vec2f(52.0, 18.0) * PI / 180.0;
          let dE = (textureSampleLevel(tC, smp, c + vec2f(o.x, 0.), lod).r - textureSampleLevel(tC, smp, c - vec2f(o.x, 0.), lod).r) * 0.001 / (2.0 * o.x * sp.x * cl);
          let dN = (textureSampleLevel(tC, smp, c - vec2f(0., o.y), lod).r - textureSampleLevel(tC, smp, c + vec2f(0., o.y), lod).r) * 0.001 / (2.0 * o.y * sp.y);
          sl = mix(sl, g.E * dE + g.Nn * dN, e);
          // shadows of the canyon walls from the fine relief
          let mu = dot(X, Lm); let Lt = Lm - X * mu; let lt = max(length(Lt), 1e-3); let dir = vec2f(dot(Lt, g.E) / cl / sp.x, -dot(Lt, g.Nn) / sp.y) / lt;
          let h0 = textureSampleLevel(tC, smp, c, 0.0).r; var occ = 0.0; var st = max(g.px * 1.3, 0.00035); let ta = max(mu, 0.0) / lt;
          for (var i = 0; i < 24; i++) {
            let h = textureSampleLevel(tC, smp, c + dir * st, clamp(log2(st * 900.0), 0.0, 4.0)).r;
            occ = max(occ, clamp(((h - h0) * 0.001 * relief - st * ta - 0.5 * st * st) / (st * 0.045 + 1.2e-4), 0.0, 1.0)); st *= 1.24;
          }
          selfSh = mix(1.0, 1.0 - occ, e);
        }
      }
      if (selfSh > 0.999) { selfSh = mix(1.0, reliefShadow(g, g.uv, span, Lm, relief), fade); }
      s.grad = sl * relief * fade;
      let d = detail(g, 420.0, 0.11 * B.tint.x) + craters(g, 260.0, 0.085 * B.tint.y);
      s.grad += d.xyz - X * dot(d.xyz, X); s.albedo *= 1.0 + d.w * 0.55;
      s.lunar = B.tint.z;
    }
    case 1u: { // Earth
      let day = look(tA, g).rgb; let sea = look(tD, g).r;
      let cl = max(length(X.xy), 0.03);
      let sl = slope(g, g.uv, vec2f(2.0 * PI, PI));
      let c = look(tB, g).r; cloud = smoothstep(0.06, 0.92, c);
      // clouds sit above the ground: their shadow falls away from the Sun
      let muL = dot(X, Lm); let Lt = Lm - X * muL; let sh = Lt * (0.0021 / max(muL, 0.16));
      var gs = g; gs.uv += vec2f(dot(sh, g.E) / cl / (2.0 * PI), -dot(sh, g.Nn) / PI); gs.gx *= 1.6; gs.gy *= 1.6;
      let cs = smoothstep(0.05, 0.95, look(tB, gs).r);
      let ocean = mix(vec3f(0.0035, 0.0115, 0.034), day * 0.24, 0.14 + 0.45 * smoothstep(0.05, 0.4, day.g));
      let land = pow(day, vec3f(1.06)) * 0.92;
      let ground = mix(land, ocean, sea) * (1.0 - 0.62 * cs * smoothstep(0.0, 0.2, muL));
      s.albedo = mix(ground, vec3f(0.93, 0.94, 0.95) * (0.66 + 0.40 * c), cloud);
      // a little relief for the cloud tops, from their own brightness
      let e = max(g.px * 0.22, 0.00012);
      let c1 = textureSampleGrad(tB, smp, g.uv + vec2f(e / cl, 0.0), g.gx, g.gy).r; let c2 = textureSampleGrad(tB, smp, g.uv - vec2f(0.0, e * 2.0), g.gx, g.gy).r;
      let cg = (g.E * (c1 - c) + g.Nn * (c2 - c)) / (e * 2.0 * PI) * 0.0021;
      let still = 1.0 - smoothstep(0.02, 0.3, g.blur);
      s.grad = mix(sl * relief * (1.0 - sea), cg, cloud) * still;
      s.lunar = 0.10; wrap = 0.05;
      glint = sea * (1.0 - cloud) * (1.0 - 0.8 * cs); s.rough = 0.26; s.f0 = 0.02;
      // city lights, broken into a fine web below the resolution of the map
      let n0 = look(tC, g).r; let near = 1.0 - smoothstep(0.0002, 0.0009, g.px);
      let web = 0.55 + 0.9 * pow(clamp(0.5 + 0.8 * gnoise(X * 1900.0).w, 0.0, 1.0), 2.0);
      night = vec3f(1.0, 0.66, 0.34) * (pow(n0, 1.35) * 2.0 + 0.45 * n0 * n0 * n0) * mix(1.0, web, near * 0.7) * smoothstep(0.10, -0.13, muL) * (1.0 - 0.86 * cloud) * B.atmo.z;
    }
    case 2u, 3u, 7u: { // banded giants: the map drifts with the winds of each latitude, in two overlapping phases
      let lat = asin(clamp(X.z, -1.0, 1.0)); let w = bandWind(lat); let amp = select(0.030, 0.018, kind == 3u) * F.warp;
      let t0 = fract(F.misc.x); let t1 = fract(F.misc.x + 0.5); let k = abs(t0 * 2.0 - 1.0);
      // swirls: a slowly turning warp that also adds detail below the map's resolution
      let sw = vec3f(X.xy * 9.0, X.z * 34.0); let n1 = gnoise(sw + vec3f(0.0, 0.0, F.misc.y)); let n2 = gnoise(sw * 2.7 + 7.0);
      let fineK = 1.0 - smoothstep(0.0004, 0.0024, g.px); var n3 = 0.0; var n4 = 0.0;
      if (fineK > 0.01) { n3 = gnoise(vec3f(X.xy * 95.0, X.z * 330.0) + n2.w * 1.7).w * fineK; n4 = gnoise(vec3f(X.xy * 260.0, X.z * 760.0) + n3 * 2.0 + n2.w).w * fineK; }
      let wa = vec2f(n1.w * 0.0011 + n2.w * 0.0007 + n3 * 0.0009, n2.w * 0.0009 + n3 * 0.0010 + n4 * 0.0005) * smoothstep(1.35, 1.0, abs(lat)) * select(1.0, 0.5, kind == 3u);
      var a = g; a.uv += vec2f((t0 - 0.5) * w * amp, 0.0) + wa; var b = g; b.uv += vec2f((t1 - 0.5) * w * amp, 0.0) + wa;
      var c = mix(look(tA, a).rgb, look(tA, b).rgb, k) * (1.0 + 0.10 * n3 + 0.07 * n4);
      if (kind == 7u) { // Neptune, paler than the famous enhanced pictures
        let l = dot(c, vec3f(0.2, 0.6, 0.2));
        let streak = pow(clamp(gnoise(vec3f(X.xy * 2.1, X.z * 19.0) + n1.w * 0.5).w - 0.34, 0.0, 1.0), 1.7) * smoothstep(0.42, 0.12, abs(abs(lat) - 0.50)) * (0.6 + 0.8 * n2.w);
        c = mix(vec3f(0.155, 0.330, 0.545), vec3f(0.275, 0.485, 0.680), clamp(l * 3.2, 0.0, 1.0)) * (0.92 + 0.10 * sin(lat * 9.0)) + vec3f(0.55, 0.60, 0.62) * streak + clamp(c - vec3f(0.17, 0.30, 0.62), vec3f(0.0), vec3f(1.0)) * 1.2;
      }
      if (kind == 3u) { // Saturn: butterscotch in the middle, cooler and greener towards the poles
        let l = dot(c, vec3f(0.3, 0.5, 0.2)); let p = smoothstep(0.35, 1.25, abs(lat)); c = mix(vec3f(l), c, 1.25) * mix(vec3f(1.03, 0.915, 0.70), vec3f(0.86, 0.915, 0.84), p) * (0.93 + 0.09 * sin(lat * 23.0 + 0.4) + 0.05 * sin(lat * 61.0));
      } else { c *= 0.98; }
      s.albedo = max(c, vec3f(0.0)); s.lunar = 0.0; wrap = 0.07; haze = 1.0;
    }
    case 4u: { // Venus: cloud first, surface never
      let c = look(tA, g).rgb; let l = dot(c, vec3f(0.3, 0.6, 0.1)); let soft = gnoise(vec3f(X.xy * 2.0, X.z * 7.0) + 3.0).w;
      s.albedo = mix(vec3f(0.70, 0.545, 0.375), vec3f(0.93, 0.885, 0.80), smoothstep(0.16, 0.66, l + 0.05 * soft)); s.lunar = 0.0; wrap = 0.16; haze = 1.0;
    }
    case 5u: { // Titan: a globe that is all haze
      let lat = X.z; let b = 0.5 + 0.5 * sin(lat * 7.0 + 0.5);
      s.albedo = mix(vec3f(0.74, 0.40, 0.085), vec3f(0.86, 0.52, 0.135), 0.45 + 0.35 * lat + 0.12 * b + 0.03 * gnoise(vec3f(X.xy * 2.0, lat * 9.0)).w); s.lunar = 0.0; wrap = 0.24; haze = 1.0;
    }
    case 6u: { // Uranus: calm, pale, a brighter pole
      let pole = smoothstep(0.35, 0.95, X.z * sign(Lm.z + 1e-4)); let b = 0.5 + 0.5 * sin(X.z * 21.0 + 1.3); let n = gnoise(vec3f(X.xy * 3.0, X.z * 24.0)).w;
      s.albedo = mix(vec3f(0.47, 0.70, 0.745), vec3f(0.66, 0.83, 0.845), 0.35 + 0.45 * pole + 0.05 * b + 0.035 * n); s.lunar = 0.0; wrap = 0.10; haze = 1.0;
    }
    case 8u: { // icy and volcanic moons: a photographed map whose tones also give relief
      let c = look(tA, g); s.albedo = c.rgb; let lw = vec3f(0.3, 0.6, 0.1); let l = dot(c.rgb, lw);
      let e = max(g.px * 0.30, 0.0004); let cl = max(length(X.xy), 0.03);
      let lE = dot(textureSampleGrad(tA, smp, g.uv + vec2f(e / cl / (2.0 * PI), 0.0), g.gx, g.gy).rgb, lw); let lN = dot(textureSampleGrad(tA, smp, g.uv - vec2f(0.0, e / PI), g.gx, g.gy).rgb, lw);
      let bump = (g.E * (lE - l) + g.Nn * (lN - l)) * (B.tint.x * 0.0045 / e); s.grad = bump / (1.0 + 1.6 * length(bump)) * (1.0 - smoothstep(0.02, 0.3, g.blur));
      let d = detail(g, 300.0, 0.10 * B.tint.y) + craters(g, 190.0, 0.07 * B.tint.z); s.grad += d.xyz - X * dot(d.xyz, X); s.albedo *= 1.0 + d.w * 0.30;
      s.lunar = 0.35; s.rough = 0.62; s.f0 = 0.03;
    }
    case 9u: { // small irregular bodies
      let d = detail(g, 5.0, 0.16) + craters(g, 3.1, 0.30); let t = clamp(0.5 + 0.35 * gnoise(X * 3.0 + B.tint.w * 9.0).w + d.w * 0.2, 0.0, 1.0);
      s.albedo = B.tint.rgb * mix(0.72, 1.25, t); s.grad = d.xyz - X * dot(d.xyz, X);
      if (B.ids.w == 2u) { // Ceres: measured relief and the bright salts of Occator crater
        s.grad = slope(g, g.uv, vec2f(2.0 * PI, PI)) * relief + s.grad * 0.35;
        let o = max(0.0, 1.0 - acos(clamp(dot(X, vec3f(0.470, -0.811, 0.342)), -1.0, 1.0)) / 0.055); s.albedo += vec3f(0.55, 0.56, 0.58) * o * o;
      }
      s.lunar = 0.55;
    }
    default: {
      s = matterLook(B.ids.y, B.state.x, X, g.px, B.tint.w); let st = s.grad; s.grad = st - X * dot(st, X);
      if (B.ids.y == 3u) { haze = 1.0; wrap = 0.08; }
    }
  }
  // frost from the freezer, warmth from the torch
  let frost = B.state.y;
  if (frost > 0.0) {
    let n = 0.62 + 0.30 * gnoise(X * 4.3).w + 0.17 * gnoise(X * 15.0).w + 0.08 * gnoise(X * 60.0).w - 0.42 * abs(X.z); let f = smoothstep(n - 0.10, n + 0.14, frost * 1.32 - 0.12); // it creeps in from the poles
    s.albedo = mix(s.albedo, vec3f(0.84, 0.89, 0.93), f * 0.9); s.rough = mix(s.rough, 0.45, f); glint *= 1.0 - f; night *= 1.0 - f; cloud *= 1.0 - f;
  }
  var hotT = B.state.z; if (hotT > 1.9 && haze < 0.5) { let q = seethe(X * 0.7 + B.tint.w, g.px, F.time * 0.8); hotT *= 1.0 + smoothstep(1.9, 3.0, hotT) * (0.36 * q.x - 0.20 * q.y); }
  if (hotT > 0.45 && haze > 0.5 && kind != 10u) { // clouds lit from within by the hot gas beneath, in rolling cells
    let q = seethe(X, g.px, F.time); let f = smoothstep(0.7, 2.0, hotT * (1.0 + 0.30 * q.x)); let soot = q.y * (1.0 - 0.75 * smoothstep(1.8, 4.0, hotT)); s.emit += blackbody(min(hotT, 6.0) * 0.60 * (1.0 + 0.30 * q.x)) * f * (1.0 - 0.86 * soot); s.albedo *= 1.0 - f * mix(0.55, 0.8, soot);
  } else if (hotT > 0.45 && kind != 10u) {
    let m = matterLook(select(0u, 3u, haze > 0.5), hotT, X, g.px, B.tint.w); let f = smoothstep(0.62, 1.25, hotT);
    s.albedo = mix(s.albedo, m.albedo, f); s.emit += m.emit; night *= 1.0 - f; glint *= 1.0 - f;
  }

  let scorch = B.atmo.w;
  if (scorch > 0.0 && haze > 0.5 && kind != 10u) { // a dark bruise of dust and soot in the clouds
    let n = 0.5 + 0.4 * gnoise(vec3f(X.xy * 8.0, X.z * 21.0)).w + 0.25 * gnoise(vec3f(X.xy * 25.0, X.z * 60.0)).w; let f = smoothstep(0.04, 0.75, scorch * (0.6 + 0.8 * n)); s.albedo *= mix(vec3f(1.0), vec3f(0.33, 0.26, 0.22) * (0.65 + 0.7 * n), f);
  } else if (scorch > 0.0 && kind != 10u) {
    let m = matterLook(select(0u, 3u, haze > 0.5), max(hotT, 0.0), X, g.px, B.tint.w); let f = smoothstep(0.08, 0.6, scorch);
    s.albedo = mix(s.albedo, m.albedo * vec3f(0.62, 0.56, 0.53), f); s.grad = mix(s.grad, m.grad - X * dot(m.grad, X), f); night *= 1.0 - f; glint *= 1.0 - f; cloud *= 1.0 - f; s.lunar = mix(s.lunar, 0.4, f); selfSh = mix(selfSh, 1.0, f);
  }
  let Nm = normalize(X - s.grad); let N = normalize(N0w + M * (Nm - X));
  let at = atmoOf(u32(B.atmo.x)); let hasAir = B.atmo.x > 0.5;
  var col = s.emit + night;
  for (var i = 0u; i < 2u; i++) {
    let Li = B.light[i];
    if (Li.color.x + Li.color.y + Li.color.z <= 0.0) { continue; }
    let L = Li.dir; let c0 = dot(N0w, L);
    if (c0 < -0.28) { continue; }
    var vis = 1.0;
    for (var k = 0u; k < 4u; k++) { vis = min(vis, sphereShadow(B.occ[k].xyz - P, B.occ[k].w, L, Li.ang)); }
    if (B.ringN.w > 0.0) { // the ring's shadow
      let dn = dot(L, B.ringN.xyz); let t = -dot(P, B.ringN.xyz) / select(dn, 1e-4, abs(dn) < 1e-4);
      if (t > 0.0) { let a = ringProfile(length(P + L * t), B.ringR.x, B.ringR.y, B.ringR.z, max(3.5, log2(max(g.px / max(abs(dn), 0.03) / (B.ringR.y - B.ringR.x) * 8192.0, 1.0)) + 1.0)); vis *= mix(1.0, pow(1.0 - min(a.a, 0.985), 0.75 / max(abs(dn), 0.25)), min(B.ringN.w, 1.0) * (1.0 - B.state.w)); }
    }
    var tint = vec3f(1.0);
    if (hasAir) { tint = sunThrough(at, 1.0004, max(c0, -0.12)); if (haze > 0.5) { tint = mix(vec3f(1.0), tint / max(tint.g, 0.35), 0.35); } }
    let e = brdf(N, V, L, s.rough, s.f0, s.lunar, wrap + Li.ang);
    let horizon = smoothstep(-wrap - 0.02, wrap + 0.05, c0); let ss = select(1.0, selfSh, i == 0u);
    var d = e.x; var sp = e.y;
    if (haze > 0.5) { d = softCos(c0, wrap) * mix(1.0, 0.80 + 0.32 * max(dot(N0w, V), 0.0), 0.8); sp = 0.0; }
    if (kind == 1u) { sp *= glint * 0.55 * (0.75 + 0.5 * gnoise(X * 700.0).w); } else if (kind == 0u || kind == 8u || kind == 9u) { sp *= 0.35; }
    col += Li.color * vis * tint * (s.albedo * d + sp) * horizon * ss;
    if (kind == 1u) { col += Li.color * vis * s.albedo * vec3f(0.030, 0.046, 0.075) * smoothstep(-0.16, 0.35, c0); } // light from the sky
  }
  let bn = max(dot(N0w, B.bounce.xyz) * 0.6 + 0.4 * max(dot(N, B.bounce.xyz), 0.0), 0.0); col += s.albedo * B.bounceColor.rgb * B.bounce.w * bn;
  if (B.ringN.w > 0.0) { let k = dot(N0w, B.ringN.xyz) * sign(dot(L0, B.ringN.xyz)); col += s.albedo * vec3f(1.0, 0.90, 0.74) * abs(dot(L0, B.ringN.xyz)) * 0.075 * B.ringN.w * (1.0 - B.state.w) * B.light[0].color * (smoothstep(-0.05, 0.7, k) + 0.30 * smoothstep(-0.05, 0.7, -k)); } // light thrown back by the rings
  // the night side stays readable as a sphere
  let rim = pow(1.0 - max(dot(N0w, V), 0.0), 2.0); col += (s.albedo + 0.03) * (0.0030 + 0.0075 * rim) * vec3f(0.80, 0.92, 1.18) * F.misc.w;
  return col;
}
`,ht=R+de+fe+pe+me+ft+he+dt+pt+mt+`
struct V { @builtin(position) pos: vec4f, @location(0) P: vec3f, @location(1) X: vec3f, @location(2) N: vec3f, @location(3) @interpolate(flat) id: u32 };
/** Outline of bodies too small to be round: low-frequency lobes and a few big dents. */
fn lump(X: vec3f, seed: f32, amount: f32) -> f32 {
  let p = X * 1.35 + seed * 5.7; let a = gnoise(p).w * 0.62 + gnoise(p * 2.3 + 4.0).w * 0.30 + gnoise(p * 5.1 + 9.0).w * 0.11;
  let c = cells(X * 1.9 + seed * 3.1); return amount * (a * 0.55 - 0.32 * pow(max(0.0, 1.0 - c.x * 1.5), 2.0));
}
fn bodyPoint(B: Body, X: vec3f) -> vec3f {
  var h = 0.0;
  if (B.shape.w > 0.0) { if (B.ids.w >= 2u) { h = textureSampleLevel(tH, smp, uvOf(X), 1.0).r * 0.001 * B.shape.w; } else { h = lump(X, B.tint.w, B.shape.w); } }
  return X * vec3f(1.0, 1.0, B.shape.x) * (1.0 + h);
}
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) id: u32) -> V {
  let B = bodies[id]; let grid = u32(B.bounceColor.w); let w = grid + 1u; let f = vi / (w * w); let r = vi % (w * w);
  let X = gridDir(f, r % w, r / w, grid); let L = bodyPoint(B, X); let P = qrot(B.q, L);
  var N = X / vec3f(1.0, 1.0, B.shape.x);
  if (B.shape.w > 0.0) { // normal of the irregular outline, from its own slope
    let t = normalize(cross(X, select(vec3f(0., 0., 1.), vec3f(1., 0., 0.), abs(X.z) > 0.9))); let b = cross(X, t); let e = 0.014;
    N = cross(bodyPoint(B, normalize(X + t * e)) - L, bodyPoint(B, normalize(X + b * e)) - L);
  }
  var o: V; o.P = P; o.X = X; o.N = qrot(B.q, normalize(N)); o.id = id; o.pos = F.viewProj * vec4f(B.center + P * B.R, 1.0); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let B = bodies[v.id]; let X = normalize(v.X); let dx = dpdx(v.X); let dy = dpdy(v.X);
  let M = mat3x3f(qrot(B.q, vec3f(1., 0., 0.)), qrot(B.q, vec3f(0., 1., 0.)), qrot(B.q, vec3f(0., 0., 1.)));
  let V = normalize(-(B.center + v.P * B.R));
  return vec4f(shadeBody(B, v.P, X, normalize(v.N), V, geoOf(X, dx, dy, B.shape.z), M) * F.exposure, 1.0);
}
`,gt=`rgba16float`,_t=`depth32float`,en=76,tn=176,nn=class{gpu;ctx;dev;format;width=0;height=0;frameBuf;bodyBuf;frameLayout;frameGroup;soloLayout;soloGroup;texLayout;ringLayout;oneBuf;twoBuf;skyLayout;pipes={};grids=new Map;aniso;linear;clampS;get linearClamp(){return this.clampS}msColor;hdr;msDepth;bloom=[];bloomGroups={down:[],up:[]};finalGroup;upU=[];texGroups=new Map;ringGroup;skyGroup;starGroup;starCount=0;arcBuf;glareBuf;linePts;lineBuf;arcGroup;glareGroup;lineGroup;bodyData=new Float32Array(7296);frameData=new Float32Array(tn/4);hooks={opaque:[],blended:[],post:[]};hook(e,t,n){this.hooks[e].push({at:t,f:n}),this.hooks[e].sort((e,t)=>e.at-t.at)}hookPost(e){this.hooks.post.push(e)}viewProj=new Float32Array(16);clip=null;ringTexture;constructor(e,t){this.gpu=e,this.ctx=t;let r=this.dev=e.device;this.format=navigator.gpu.getPreferredCanvasFormat(),t.configure({device:r,format:this.format,alphaMode:`opaque`}),this.frameBuf=r.createBuffer({label:`frame`,size:tn,usage:n.UNIFORM|n.COPY_DST}),this.bodyBuf=i(r,`bodies`,29184),this.aniso=r.createSampler({magFilter:`linear`,minFilter:`linear`,mipmapFilter:`linear`,maxAnisotropy:16,addressModeU:`repeat`,addressModeV:`clamp-to-edge`}),this.linear=r.createSampler({magFilter:`linear`,minFilter:`linear`,mipmapFilter:`linear`,addressModeU:`repeat`,addressModeV:`clamp-to-edge`}),this.clampS=r.createSampler({magFilter:`linear`,minFilter:`linear`,mipmapFilter:`linear`}),this.arcBuf=i(r,`arcs`,3072),this.glareBuf=i(r,`glares`,768),this.linePts=i(r,`linePts`,1048576),this.lineBuf=i(r,`lines`,8192)}async compile(e){let t=this.dev,n=(e,t,n=3)=>({binding:e,visibility:n,buffer:{type:t}}),r=(e,t=3)=>({binding:e,visibility:t,texture:{sampleType:`float`}}),i=e=>({binding:e,visibility:3,sampler:{type:`filtering`}});this.frameLayout=t.createBindGroupLayout({entries:[n(0,`uniform`),n(1,`read-only-storage`),i(2),i(3)]}),this.soloLayout=t.createBindGroupLayout({entries:[n(0,`uniform`)]}),this.texLayout=t.createBindGroupLayout({entries:[0,1,2,3,4,5].map(e=>r(e))}),this.ringLayout=t.createBindGroupLayout({entries:[r(0),n(1,`read-only-storage`),n(2,`read-only-storage`)]}),this.oneBuf=t.createBindGroupLayout({entries:[n(0,`read-only-storage`)]}),this.twoBuf=t.createBindGroupLayout({entries:[n(0,`read-only-storage`),n(1,`read-only-storage`)]}),this.skyLayout=t.createBindGroupLayout({entries:[r(0),i(1)]}),this.frameGroup=t.createBindGroup({layout:this.frameLayout,entries:[{binding:0,resource:{buffer:this.frameBuf}},{binding:1,resource:{buffer:this.bodyBuf}},{binding:2,resource:this.aniso},{binding:3,resource:this.clampS}]}),this.soloGroup=t.createBindGroup({layout:this.soloLayout,entries:[{binding:0,resource:{buffer:this.frameBuf}}]}),this.arcGroup=t.createBindGroup({layout:this.oneBuf,entries:[{binding:0,resource:{buffer:this.arcBuf}}]}),this.glareGroup=t.createBindGroup({layout:this.oneBuf,entries:[{binding:0,resource:{buffer:this.glareBuf}}]}),this.lineGroup=t.createBindGroup({layout:this.twoBuf,entries:[{binding:0,resource:{buffer:this.linePts}},{binding:1,resource:{buffer:this.lineBuf}}]}),this.joinRing();let a={color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`},alpha:{srcFactor:`zero`,dstFactor:`one`}},o={color:{srcFactor:`one`,dstFactor:`src-alpha`},alpha:{srcFactor:`zero`,dstFactor:`one`}},s={color:{srcFactor:`one`,dstFactor:`one`},alpha:{srcFactor:`zero`,dstFactor:`one`}},c=[],l=(t,n,r,i)=>{c.push(this.pipeline(t,n,r,i).then(n=>{this.pipes[t]=n,e?.()}))};l(`sky`,it,[this.soloLayout,this.skyLayout],{compare:`always`}),l(`stars`,at,[this.soloLayout,this.oneBuf],{blend:s,compare:`greater-equal`,topology:`triangle-strip`}),l(`planet`,ht,[this.frameLayout,this.texLayout],{write:!0,cull:`back`}),l(`sun`,tt,[this.frameLayout],{write:!0,cull:`back`}),l(`air`,_e,[this.frameLayout],{blend:o,cull:`front`}),l(`rings`,et,[this.frameLayout,this.ringLayout],{blend:a,topology:`triangle-strip`}),l(`arcs`,nt,[this.frameLayout,this.oneBuf],{blend:s,topology:`triangle-strip`}),l(`glare`,rt,[this.frameLayout,this.oneBuf],{blend:s,topology:`triangle-strip`,compare:`always`}),l(`lines`,ot,[this.soloLayout,this.twoBuf],{blend:s});let u=async(n,r,i,a)=>{let o=t.createShaderModule({label:n,code:r});this.pipes[n]=await t.createRenderPipelineAsync({label:n,layout:`auto`,vertex:{module:o},fragment:{module:o,targets:[{format:i,blend:a}]}}),e?.()};c.push(u(`down`,ct,gt),u(`up`,lt,gt,{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`},alpha:{srcFactor:`zero`,dstFactor:`one`}}),u(`final`,ut,this.format)),await Promise.all(c)}static pipelineCount=12;async pipeline(e,t,n,r){let i=this.dev.createShaderModule({label:e,code:t});return this.dev.createRenderPipelineAsync({label:e,layout:this.dev.createPipelineLayout({bindGroupLayouts:n}),vertex:{module:i,entryPoint:r.vs??`vs`,constants:r.constants},fragment:{module:i,entryPoint:r.fs??`fs`,targets:[{format:gt,blend:r.blend}],constants:r.constants},primitive:{topology:r.topology??`triangle-list`,cullMode:r.cull??`none`},depthStencil:{format:_t,depthWriteEnabled:!!r.write,depthCompare:r.compare??`greater`},multisample:{count:r.samples??4,alphaToCoverageEnabled:r.alphaToCoverage}})}addTextures(e,t){this.texGroups.set(e,this.dev.createBindGroup({label:e,layout:this.texLayout,entries:t.map((e,t)=>({binding:t,resource:e.createView()}))}))}textureGroup(e){return this.texGroups.get(e)??this.texGroups.get(`none`)}setRing(e){this.ringTexture=e,this.joinRing()}grains=[];setGrains(e,t){this.grains=[e,t],this.joinRing()}joinRing(){this.ringTexture&&this.grains.length&&this.ringLayout&&(this.ringGroup=this.dev.createBindGroup({layout:this.ringLayout,entries:[{binding:0,resource:this.ringTexture.createView()},...this.grains.map((e,t)=>({binding:t+1,resource:{buffer:e}}))]}))}setSky(e,t){this.skyGroup=this.dev.createBindGroup({layout:this.skyLayout,entries:[{binding:0,resource:e.createView()},{binding:1,resource:this.linear}]});let n=i(this.dev,`stars`,t.byteLength);this.dev.queue.writeBuffer(n,0,t),this.starCount=t.length/4,this.starGroup=this.dev.createBindGroup({layout:this.oneBuf,entries:[{binding:0,resource:{buffer:n}}]})}grid(e){let t=this.grids.get(e);if(!t){let r=e+1,i=new Uint32Array(6*e*e*6),a=0;for(let t=0;t<6;t++)for(let n=0;n<e;n++)for(let o=0;o<e;o++){let e=t*r*r+n*r+o,s=e+1,c=e+r,l=c+1;o+n&1?(i[a++]=e,i[a++]=s,i[a++]=l,i[a++]=e,i[a++]=l,i[a++]=c):(i[a++]=e,i[a++]=s,i[a++]=c,i[a++]=s,i[a++]=l,i[a++]=c)}let o=this.dev.createBuffer({label:`grid${e}`,size:i.byteLength,usage:n.INDEX|n.COPY_DST});this.dev.queue.writeBuffer(o,0,i),t={buf:o,n:i.length},this.grids.set(e,t)}return t}resize(e,t){if(e===this.width&&t===this.height)return;this.width=e,this.height=t;let r=this.dev;[this.msColor,this.msDepth,this.hdr,...this.bloom].forEach(e=>e?.destroy()),this.msColor=r.createTexture({label:`ms`,size:[e,t],format:gt,sampleCount:4,usage:16}),this.msDepth=r.createTexture({label:`depth`,size:[e,t],format:_t,sampleCount:4,usage:20}),this.hdr=r.createTexture({label:`hdr`,size:[e,t],format:gt,usage:21}),this.bloom=[];let i=e,a=t;for(let e=0;e<7;e++)i=Math.max(4,i>>1),a=Math.max(4,a>>1),this.bloom.push(r.createTexture({label:`bloom${e}`,size:[i,a],format:gt,usage:20}));let o=this.pipes.down.getBindGroupLayout(0),s=this.pipes.up.getBindGroupLayout(0);this.bloomGroups.down=this.bloom.map((e,t)=>r.createBindGroup({layout:o,entries:[{binding:0,resource:this.clampS},{binding:1,resource:(t?this.bloom[t-1]:this.hdr).createView()}]})),this.upU.forEach(e=>e.destroy()),this.upU=this.bloom.slice(1).map((e,t)=>{let i=r.createBuffer({size:16,usage:n.UNIFORM|n.COPY_DST});return r.queue.writeBuffer(i,0,new Float32Array([[.52,.56,.6,.62,.62,.58][t],1,0,0])),i}),this.bloomGroups.up=this.bloom.slice(1).map((e,t)=>r.createBindGroup({layout:s,entries:[{binding:0,resource:this.clampS},{binding:1,resource:e.createView()},{binding:2,resource:{buffer:this.upU[t]}}]})),this.finalGroup=r.createBindGroup({layout:this.pipes.final.getBindGroupLayout(0),entries:[{binding:0,resource:this.clampS},{binding:1,resource:this.hdr.createView()},{binding:2,resource:this.bloom[0].createView()},{binding:3,resource:{buffer:this.frameBuf}}]})}writeFrame(e){let t=this.frameData,n=Math.tan(e.fov/2),r=this.width/this.height,i=1/(n*r),a=1/n,{right:o,up:s,fwd:c}=e,l=this.viewProj;for(let e=0;e<3;e++)l[e*4]=o[e]*i,l[e*4+1]=s[e]*a,l[e*4+2]=0,l[e*4+3]=c[e];l[12]=0,l[13]=0,l[14]=1e-5,l[15]=0,t.set(l,0),t.set([...o,n*r,...s,n,...c,2*n/this.height,this.width,this.height,1/this.width,1/this.height],16),t.set(this.clip??[0,0,0,-1e30],36),t[32]=e.time,t[33]=e.exposure,t[34]=e.warp,t[35]=e.starGain,t[40]=e.flow,t[41]=e.swirl,t[42]=e.bloom,t[43]=e.ambient,this.dev.queue.writeBuffer(this.frameBuf,0,t)}writeBodies(e){let t=this.bodyData,n=new Uint32Array(t.buffer);t.fill(0,0,e.length*en),e.forEach((e,r)=>{let i=r*en;t.set(e.center,i),t[i+3]=e.R,t.set(e.q,i+4),e.lights.slice(0,2).forEach((e,n)=>{let r=i+8+n*8;t.set(e.dir,r),t[r+3]=e.ang,t.set(e.color,r+4)}),e.bounce&&(t.set(e.bounce.dir,i+24),t[i+27]=e.bounce.strength,t.set(e.bounce.color,i+28)),t[i+31]=rn(e.px),e.occluders.slice(0,4).forEach((e,n)=>{t.set(e.rel,i+32+n*4),t[i+35+n*4]=e.r}),e.ring&&(t.set(e.ring.normal,i+48),t[i+51]=e.ring.strength,t[i+52]=e.ring.inner,t[i+53]=e.ring.outer,t[i+54]=e.ring.kind,t[i+55]=e.ring.open),t[i+56]=e.polar,t[i+57]=e.relief,t[i+58]=e.blur,t[i+59]=e.lump,t[i+60]=e.air,t[i+61]=e.airScale,t[i+62]=e.night,n[i+64]=e.look,n[i+65]=e.material,n[i+66]=e.ringSet??0,n[i+67]=e.flag,t.set(e.tint,i+68),t[i+72]=e.temperature,t[i+73]=e.frost,t[i+74]=e.heat,t[i+75]=e.ringLost??0}),this.dev.queue.writeBuffer(this.bodyBuf,0,t,0,Math.max(1,e.length)*en)}render(e,t,n=this.ctx.getCurrentTexture().createView()){let r=this.dev,i=t.bodies.slice(0,96);if(this.writeFrame(t.view),this.writeBodies(i),t.arcs.length){let e=new Float32Array(t.arcs.length*12);t.arcs.forEach((t,n)=>e.set([...t.foot,t.body,...t.plane,t.seed,t.height,t.width,t.bright,0],n*12)),r.queue.writeBuffer(this.arcBuf,0,e,0,Math.min(e.length,768))}if(t.glares.length){let e=new Float32Array(t.glares.length*12);t.glares.forEach((t,n)=>e.set([...t.center,0,...t.color,0,t.core,t.reach,0,0],n*12)),r.queue.writeBuffer(this.glareBuf,0,e,0,Math.min(e.length,192))}let a=0,o=new Float32Array(t.lines.length*8);t.lines.forEach((e,t)=>{let n=e.points.length/4;a+n>65536||(r.queue.writeBuffer(this.linePts,a*16,e.points),o.set([...e.color,e.width,a,n,e.dash],t*8),a+=n)}),t.lines.length&&r.queue.writeBuffer(this.lineBuf,0,o,0,Math.min(o.length,2048));let s=e.beginRenderPass({label:`main`,colorAttachments:[{view:this.msColor.createView(),resolveTarget:this.hdr.createView(),loadOp:`clear`,storeOp:`discard`,clearValue:[0,0,0,1]}],depthStencilAttachment:{view:this.msDepth.createView(),depthClearValue:0,depthLoadOp:`clear`,depthStoreOp:`discard`}});if(t.only){t.only(s),s.end(),this.finish(e,n);return}s.setBindGroup(0,this.soloGroup),this.skyGroup&&(s.setPipeline(this.pipes.sky),s.setBindGroup(1,this.skyGroup),s.draw(3),s.setPipeline(this.pipes.stars),s.setBindGroup(1,this.starGroup),s.draw(4,this.starCount)),s.setBindGroup(0,this.frameGroup);let c=i.map((e,t)=>({b:e,i:t,d:Math.hypot(...e.center)-e.R})).filter(e=>!e.b.hidden).sort((e,t)=>e.d-t.d);for(let{b:e,i:t}of c){let n=this.grid(rn(e.px));s.setIndexBuffer(n.buf,`uint32`),e.type===`star`?s.setPipeline(this.pipes.sun):(s.setPipeline(this.pipes.planet),s.setBindGroup(1,this.textureGroup(e.textures))),s.drawIndexed(n.n,1,0,0,t)}for(let e of this.hooks.opaque)e.f(s,this);s.setBindGroup(0,this.frameGroup);let l=i.map((e,t)=>({b:e,i:t,d:Math.hypot(...e.center)-e.R})).filter(e=>!e.b.skin&&(!e.b.hidden||e.b.ring&&e.b.type===`planet`)).sort((e,t)=>t.d-e.d);for(let{b:e,i:t}of l){if(e.ring&&e.ring.strength>0&&(s.setPipeline(this.pipes.rings),s.setBindGroup(1,this.ringGroup),s.draw(514,1,0,t*2)),e.air>0&&!e.hidden){let e=this.grid(48);s.setPipeline(this.pipes.air),s.setIndexBuffer(e.buf,`uint32`),s.drawIndexed(e.n,1,0,0,t)}e.ring&&e.ring.strength>0&&(s.setPipeline(this.pipes.rings),s.setBindGroup(1,this.ringGroup),s.draw(514,1,0,t*2+1))}t.arcs.length&&(s.setPipeline(this.pipes.arcs),s.setBindGroup(1,this.arcGroup),s.draw(98,Math.min(64,t.arcs.length)*7));for(let e of this.hooks.blended)e.f(s,this);s.setBindGroup(0,this.soloGroup),t.lines.length&&(s.setPipeline(this.pipes.lines),s.setBindGroup(1,this.lineGroup),t.lines.forEach((e,t)=>s.draw(Math.max(0,e.points.length/4-1)*6,1,0,t))),s.setBindGroup(0,this.frameGroup),t.glares.length&&(s.setPipeline(this.pipes.glare),s.setBindGroup(1,this.glareGroup),s.draw(4,Math.min(16,t.glares.length))),s.end();for(let t of this.hooks.post)t(e);this.finish(e,n)}finish(e,t){let n=(t,n,r,i)=>{let a=e.beginRenderPass({label:n,colorAttachments:[{view:t,loadOp:i,storeOp:`store`,clearValue:[0,0,0,1]}]});a.setPipeline(this.pipes[n]),a.setBindGroup(0,r),a.draw(3),a.end()};this.bloom.forEach((e,t)=>n(e.createView(),`down`,this.bloomGroups.down[t],`clear`));for(let e=this.bloom.length-2;e>=0;e--)n(this.bloom[e].createView(),`up`,this.bloomGroups.up[e],`load`);n(t,`final`,this.finalGroup,`clear`)}};function rn(e){return e<14?12:e<70?32:e<420?80:144}var an=.1786178958448091,on=-.2123418310626054,sn=-.0662645826698185,cn=26,ln=class{gravity=1;budget=5;lastSteps=0;x=new Float64Array;v=new Float64Array;a=new Float64Array;gm=new Float64Array;n=0;clumps=[];t=0;load(e){let t=e.length;this.x.length!==t*3&&(this.x=new Float64Array(t*3),this.v=new Float64Array(t*3),this.a=new Float64Array(t*3),this.gm=new Float64Array(t)),this.n=t;for(let n=0;n<t;n++){for(let t=0;t<3;t++)this.x[n*3+t]=e[n].pos[t],this.v[n*3+t]=e[n].vel[t];this.gm[n]=e[n].alive&&!e[n].held?F*this.gravity*e[n].mass:0}}store(e){for(let t=0;t<this.n;t++)if(!e[t].held)for(let n=0;n<3;n++)e[t].pos[n]=this.x[t*3+n],e[t].vel[n]=this.v[t*3+n]}accel(e){let{x:t,a:n,gm:r,n:i}=this;n.fill(0);for(let a=0;a<i;a++){let o=t[a*3],s=t[a*3+1],c=t[a*3+2],l=r[a],u=0,d=0,f=0;for(let p=a+1;p<i;p++){let i=r[p];if(l===0&&i===0)continue;let m=t[p*3]-o,h=t[p*3+1]-s,g=t[p*3+2]-c,_=(e[a].radius+e[p].radius)*.35,v=Math.max(m*m+h*h+g*g,_*_),y=1/(v*Math.sqrt(v));u+=i*y*m,d+=i*y*h,f+=i*y*g,n[p*3]-=l*y*m,n[p*3+1]-=l*y*h,n[p*3+2]-=l*y*g}n[a*3]+=u,n[a*3+1]+=d,n[a*3+2]+=f}let a=F*this.gravity,o=this.t;for(let r of this.clumps){let s=r.x+r.vx*o,c=r.y+r.vy*o,l=r.z+r.vz*o,u=a*r.m;for(let a=0;a<i;a++){if(e[a].held||e[a].dom===r.dom)continue;let i=s-t[a*3],o=c-t[a*3+1],d=l-t[a*3+2],f=e[a].radius*.7,p=Math.max(i*i+o*o+d*d,f*f,1e-6),m=u/(p*Math.sqrt(p));n[a*3]+=m*i,n[a*3+1]+=m*o,n[a*3+2]+=m*d}}}stepLimit(e){let{x:t,v:n,gm:r,n:i}=this,a=1e9;for(let o=0;o<i;o++)for(let s=o+1;s<i;s++){let i=r[o]+r[s];if(i===0||e[o].held||e[s].held)continue;let c=t[s*3]-t[o*3],l=t[s*3+1]-t[o*3+1],u=t[s*3+2]-t[o*3+2],d=c*c+l*l+u*u,f=Math.max(Math.sqrt(d),.5*(e[o].radius+e[s].radius)),p=i/(f*f*f),m=n[s*3]-n[o*3],h=n[s*3+1]-n[o*3+1],g=n[s*3+2]-n[o*3+2],_=(m*m+h*h+g*g)/(f*f),v=2*Math.PI/Math.sqrt(p);if(v<a&&(a=v),_>2.5*p){let e=9/Math.sqrt(_);e<a&&(a=e)}}for(let n of this.clumps){let r=F*this.gravity*n.m;for(let o=0;o<i;o++){if(e[o].held||e[o].dom===n.dom)continue;let i=Math.max(Math.hypot(n.x-t[o*3],n.y-t[o*3+1],n.z-t[o*3+2]),e[o].radius),s=r/(i*i*i);s>0&&(a=Math.min(a,2*Math.PI/Math.sqrt(s)))}}return a/cn}advance(e,t,n=[],r=1/0){if(!e.length||t===0)return t;this.load(e),this.clumps=n,this.t=0;let i=performance.now(),a=t,o=0;for(;a>1e-12;){let t=Math.min(this.stepLimit(e),r),n=Math.max(1,Math.ceil(a/t)),s=a/n,c=Math.min(n,32);for(let t=0;t<c;t++)this.pefrl(e,s);if(a-=s*c,o+=c,performance.now()-i>this.budget)break}return this.lastSteps=o,this.store(e),t-Math.max(0,a)}drift(e){this.t+=e;let{x:t,v:n}=this;for(let r=0;r<t.length;r++)t[r]+=e*n[r]}kick(e){let{a:t,v:n}=this;for(let r=0;r<n.length;r++)n[r]+=e*t[r]}pefrl(e,t){this.drift(an*t),this.accel(e),this.kick((1-2*on)*.5*t),this.drift(sn*t),this.accel(e),this.kick(on*t),this.drift(.7752933736500187*t),this.accel(e),this.kick(on*t),this.drift(sn*t),this.accel(e),this.kick((1-2*on)*.5*t),this.drift(an*t)}},z=149597.8707,un=86.4,dn=2451545,fn=e=>[{mat:I.Iron,to:e},{mat:I.Rock,to:1}],pn=e=>[{mat:I.Rock,to:e},{mat:I.Ice,to:1}],mn=[{mat:I.Gas,to:1}],hn=[{id:`sun`,kind:`star`,GM:132712440041.9,R:695700,day:609.12,pole:[286.13,63.87],W0:84.176,layers:mn,thermal:{surface:5.77,mantle:2e3,core:15e3}},{id:`mercury`,kind:`rock`,GM:22031.86855,R:2439.4,day:1407.51,pole:[281.0103,61.4155],W0:329.5988,el:[.38709927,.20563593,7.00497902,252.2503235,77.45779628,48.33076593],rate:[37e-8,1906e-8,-.00594749,149472.67411175,.16047689,-.12534081],layers:fn(.82),thermal:{surface:.44,mantle:1.35,core:2.2}},{id:`venus`,kind:`rock`,GM:324858.592,R:6051.8,day:-5832.6,pole:[272.76,67.16],W0:160.2,el:[.72333566,.00677672,3.39467605,181.9790995,131.60246718,76.67984255],rate:[39e-7,-4107e-8,-7889e-7,58517.81538729,.00268329,-.27769418],layers:fn(.53),thermal:{surface:.73,mantle:1.4,core:4.3}},{id:`earth`,kind:`rock`,GM:398600.435507,R:6371.0084,Rp:.99665,day:23.93447,pole:[0,90],W0:190.147,el:[1.00000261,.01671123,-1531e-8,100.46457166,102.93768193,0],rate:[562e-8,-4392e-8,-.01294668,35999.37244981,.32327364,0],layers:fn(.546),thermal:{surface:.29,mantle:1.4,core:4.6}},{id:`moon`,kind:`rock`,GM:4902.800118,R:1737.4,day:655.72,pole:[269.9949,66.5392],parent:`earth`,sat:{a:384400,e:.0554,i:5.16,L0:218.3164477,node:125.0445479,peri:83.3532465,plane:`ecl`,rateL:13.17639648},layers:fn(.2),thermal:{surface:.25,mantle:1.1,core:1.6}},{id:`mars`,kind:`rock`,GM:42828.375816,R:3389.5,Rp:.99411,day:24.6229,pole:[317.68143,52.8865],W0:176.63,el:[1.52371034,.0933941,1.84969142,-4.55343205,-23.94362959,49.55953891],rate:[1847e-8,7882e-8,-.00813131,19140.30268499,.44441088,-.29257343],layers:fn(.52),thermal:{surface:.21,mantle:1.3,core:2.4}},{id:`jupiter`,kind:`gas`,GM:126686531.9,R:69911,Rp:.93513,day:9.925,pole:[268.056595,64.495303],W0:284.95,el:[5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909],rate:[-11607e-8,-13253e-8,-.00183714,3034.74612775,.21252668,.20469106],layers:mn,thermal:{surface:.165,mantle:1.2,core:18}},{id:`io`,kind:`rock`,GM:5959.9155,R:1821.49,day:42.459,pole:[268.05,64.5],parent:`jupiter`,sat:{a:421800,e:.0041,i:.036,L0:106.07719,plane:`eq`,rateL:203.48895579},layers:fn(.5),thermal:{surface:.13,mantle:1.45,core:2}},{id:`europa`,kind:`ice`,GM:3202.7121,R:1560.8,day:85.228,pole:[268.08,64.51],parent:`jupiter`,sat:{a:671100,e:.0094,i:.466,L0:175.73161,plane:`eq`,rateL:101.374724735},layers:[{mat:I.Iron,to:.4},{mat:I.Rock,to:.92},{mat:I.Ice,to:1}],thermal:{surface:.1,mantle:.24,core:1.3}},{id:`ganymede`,kind:`ice`,GM:9887.8328,R:2631.2,day:171.71,pole:[268.2,64.57],parent:`jupiter`,sat:{a:1070400,e:.0013,i:.177,L0:120.55883,plane:`eq`,rateL:50.317609207},layers:pn(.68),thermal:{surface:.11,mantle:.24,core:1.2}},{id:`callisto`,kind:`ice`,GM:7179.2834,R:2410.3,day:400.54,pole:[268.72,64.83],parent:`jupiter`,sat:{a:1882700,e:.0074,i:.192,L0:84.44459,plane:`eq`,rateL:21.571071177},layers:pn(.6),thermal:{surface:.13,mantle:.22,core:.8}},{id:`saturn`,kind:`gas`,GM:37931206.2,R:58232,Rp:.90204,day:10.656,pole:[40.589,83.537],W0:38.9,el:[9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448],rate:[-.0012506,-50991e-8,.00193609,1222.49362201,-.41897216,-.28867794],layers:mn,thermal:{surface:.134,mantle:1,core:11}},{id:`enceladus`,kind:`ice`,GM:7.2104,R:252.1,day:32.885,pole:[40.66,83.52],parent:`saturn`,sat:{a:238040,e:.0047,i:.009,L0:199.7,plane:`eq`,rateL:262.7318996},layers:pn(.72),thermal:{surface:.075,mantle:.2,core:.45}},{id:`titan`,kind:`ice`,GM:8978.1371,R:2574.7,day:382.69,pole:[39.4827,83.4279],parent:`saturn`,sat:{a:1221870,e:.0288,i:.31,L0:261.6,plane:`eq`,rateL:22.5769768},layers:pn(.79),thermal:{surface:.094,mantle:.23,core:.9}},{id:`uranus`,kind:`gas`,GM:5793951.256,R:25362,Rp:.97707,day:-17.24,pole:[257.311,-15.175],W0:203.81,el:[19.18916464,.04725744,.77263783,313.23810451,170.9542763,74.01692503],rate:[-.00196176,-4397e-8,-.00242939,428.48202785,.40805281,.04240589],layers:mn,thermal:{surface:.076,mantle:.7,core:5}},{id:`neptune`,kind:`gas`,GM:6835099.97,R:24622,Rp:.98292,day:16.11,pole:[299.36,43.46],W0:249.978,el:[30.06992276,.00859048,1.77004347,-55.12002969,44.96476227,131.78422574],rate:[26291e-8,5105e-8,35372e-8,218.45945325,-.32241464,-.00508664],layers:mn,thermal:{surface:.072,mantle:.7,core:5.4}},{id:`triton`,kind:`ice`,GM:1428.495,R:1352.6,day:141.05,pole:[299.36,41.17],parent:`neptune`,sat:{a:354759,e:2e-5,i:156.87,L0:296.5,node:177.6,plane:`eq`,rateL:61.2572637},layers:pn(.75),thermal:{surface:.038,mantle:.18,core:.7}},{id:`pluto`,kind:`ice`,GM:869.3,R:1188.3,day:153.2935,pole:[132.993,-6.163],W0:302.695,el:[39.48211675,.2488273,17.14001206,238.92903833,224.06891629,110.30393684],rate:[-31596e-8,517e-7,4818e-8,145.20780515,-.04062942,-.01183482],layers:pn(.72),thermal:{surface:.044,mantle:.18,core:.7}},{id:`charon`,kind:`ice`,GM:106.1,R:606,day:153.2935,pole:[132.993,-6.163],parent:`pluto`,sat:{a:19595.76,e:2e-4,i:.08,L0:122.7,plane:`eq`,rateL:56.3625225},layers:pn(.66),thermal:{surface:.053,mantle:.15,core:.4}},{id:`ceres`,kind:`asteroid`,GM:62.6288,R:469.7,Rp:.924,day:9.07417,pole:[291.418,66.764],el:[2.7675,.0758,10.594,0,153.902,80.305],layers:pn(.8),thermal:{surface:.168,mantle:.21,core:.3}},{id:`vesta`,kind:`asteroid`,GM:17.2882,R:261.4,day:5.34213,pole:[309.031,42.235],el:[2.3615,.0887,7.14,0,254.54,103.81],layers:fn(.42),thermal:{surface:.17,mantle:.3,core:.5}},{id:`pallas`,kind:`asteroid`,GM:13.6659,R:256,day:7.81322,pole:[33,-3],el:[2.7724,.2299,34.83,0,123.13,173.08],layers:fn(.2),thermal:{surface:.164,mantle:.25,core:.35}},{id:`hygiea`,kind:`asteroid`,GM:5.56,R:216.5,day:13.8256,pole:[319,-46],el:[3.1415,.1125,3.8316,0,235.52,283.2],layers:fn(.2),thermal:{surface:.164,mantle:.23,core:.3}},{id:`encke`,kind:`comet`,GM:21e-7,R:2.4,day:11.08,pole:[205,2],el:[2.2168,.8483,11.76,0,161.11,334.57],layers:[{mat:I.Ice,to:1}],thermal:{surface:.2,mantle:.15,core:.12}}],gn=new Map(hn.map(e=>[e.id,e])),_n={ceres:{jd:2460200.5,M:60.08,n:.214},vesta:{jd:2460200.5,M:169.35,n:.27157},pallas:{jd:2460200.5,M:40.6,n:.21351},hygiea:{jd:2460200.5,M:152.2,n:.17702},encke:{jd:2461446.1,M:0,n:.29862}},er=23.4392911*w;function tr(e,t){let n=e*w,r=t*w,i=Math.cos(r)*Math.cos(n),a=Math.cos(r)*Math.sin(n),o=Math.sin(r);return[i,a*Math.cos(er)+o*Math.sin(er),-a*Math.sin(er)+o*Math.cos(er)]}function nr(e){let t=tr(e[0],e[1]),n=h(tr(0,90),t);return n=Math.hypot(...n)<1e-6?tr(0,0):v(n),j(n,h(t,n),t)}function rr(e,t){let n=t<.8?e:Math.PI*Math.sign(e||1);for(let r=0;r<40;r++){let r=(n-t*Math.sin(n)-e)/(1-t*Math.cos(n));if(n-=r,Math.abs(r)<1e-13)break}return n}function ir(e,t,n,r,i,a,o){let s=rr(((a%360+540)%360-180)*w,t),c=Math.cos(s),l=Math.sin(s),u=Math.sqrt(1-t*t),d=Math.sqrt(o/(e*e*e)),f=e*(c-t),p=e*u*l,m=d*e/(1-t*c),h=-m*l,g=m*u*c,_=i*w,v=r*w,y=n*w,b=Math.cos(_),x=Math.sin(_),S=Math.cos(v),C=Math.sin(v),T=Math.cos(y),E=Math.sin(y),D=[S*b-C*x*T,C*b+S*x*T,x*E],O=[-S*x-C*b*T,-C*x+S*b*T,b*E];return{pos:[D[0]*f+O[0]*p,D[1]*f+O[1]*p,D[2]*f+O[2]*p],vel:[D[0]*h+O[0]*g,D[1]*h+O[1]*g,D[2]*h+O[2]*g]}}function ar(e){let t=(e-dn)/36525,n=e-dn,r=new Map([[`sun`,{pos:l(),vel:l()}]]),i=e=>(gn.get(e).GM+hn.filter(t=>t.parent===e).reduce((e,t)=>e+t.GM,0))*.001;for(let n of hn){if(!n.el)continue;let a=n.rate??[0,0,0,0,0,0],[o,s,c,l,u,d]=n.el.map((e,n)=>e+a[n]*t),f=_n[n.id],p=f?f.M+f.n*(e-f.jd):l-u;r.set(n.id,ir(o*z,s,c,d,u-d,p,132712440.0419+i(n.id)))}for(let a of hn.filter(e=>!e.parent&&e.el)){let o=hn.filter(e=>e.parent===a.id);if(!o.length)continue;let s=r.get(a.id),c=i(a.id),d=l(),f=l(),p=new Map;for(let r of o){let i=r.sat,o=(i.node??0)+(r.id===`moon`?-1934.1362891*t:0),s=(i.peri??0)+(r.id===`moon`?4069.0137287*t:0),l=[`io`,`europa`,`ganymede`,`callisto`].includes(r.id)?e-2443000.5:n,m=i.L0+i.rateL*l,h=(a.GM+r.GM)*.001,g=ir(i.a*.001,i.e,i.i,o,s-o,m-s,h);if(i.plane===`eq`){let e=nr(a.pole);g.pos=A(e,g.pos),g.vel=A(e,g.vel)}p.set(r.id,g);let _=r.GM*.001/c;d=u(d,[g.pos[0]*_,g.pos[1]*_,g.pos[2]*_]),f=u(f,[g.vel[0]*_,g.vel[1]*_,g.vel[2]*_])}let m=[s.pos[0]-d[0],s.pos[1]-d[1],s.pos[2]-d[2]],h=[s.vel[0]-f[0],s.vel[1]-f[1],s.vel[2]-f[2]];r.set(a.id,{pos:m,vel:h});for(let[e,t]of p)r.set(e,{pos:u(m,t.pos),vel:u(h,t.vel)})}let a=[];for(let e of hn){let t=r.get(e.id),i=e.GM*.001/F,o=e.R*.001,s=nr(e.pole),c=A(s,[0,0,1]),l=2*Math.PI/(e.day*3.6),u;if(e.parent&&e.id!==`charon`||e.id===`charon`){let n=r.get(e.parent),s=v([n.pos[0]-t.pos[0],n.pos[1]-t.pos[1],n.pos[2]-t.pos[2]]),c=[t.vel[0]-n.vel[0],t.vel[1]-n.vel[1],t.vel[2]-n.vel[2]],l=v(h([-s[0],-s[1],-s[2]],c));u=j(s,v(h(l,s)),l);let d=Math.sqrt(F*(i+gn.get(e.parent).GM*.001/F)/(e.sat.a*.001)**3);a.push({spec:e,mass:i,radius:o,pos:t.pos,vel:t.vel,q:u,omega:[l[0]*d,l[1]*d,l[2]*d]})}else u=E(s,k([0,0,1],((e.W0??0)*w+l*n*un)%(2*Math.PI))),a.push({spec:e,mass:i,radius:o,pos:t.pos,vel:t.vel,q:u,omega:[c[0]*l,c[1]*l,c[2]*l]})}let o=0,s=l(),c=l();for(let e of a){o+=e.mass;for(let t=0;t<3;t++)s[t]+=e.mass*e.pos[t],c[t]+=e.mass*e.vel[t]}for(let e of a)for(let t=0;t<3;t++)e.pos[t]-=s[t]/o,e.vel[t]-=c[t]/o;return a}var or={look:10,tex:`none`,relief:1,air:0,airScale:1,night:0,lump:0,flag:0,tint:[1,1,.45,0],phase:62,elev:12,dist:4.7,pole:()=>1,upright:1,minAlt:.09,bright:.42},sr=(e,t)=>[Math.cos(t*w)*Math.cos(e*w),Math.cos(t*w)*Math.sin(e*w),Math.sin(t*w)],cr=(e,t)=>{let n=g(e.omega);return n&&m(f(e.omega,1/n),t)*(e.omega[2]<0?-1:1)<0?-1:1},B=e=>({...or,...e}),lr={sun:B({look:100,phase:0,elev:10,dist:4.3,upright:.6,minAlt:.32}),mercury:B({look:0,tex:`mercury`,relief:1.7,tint:[1,1,.5,0],phase:66}),venus:B({bright:.8,look:4,tex:`venus`,air:3,phase:58,elev:8,minAlt:.12}),earth:B({look:1,tex:`earth`,relief:2.4,air:1,night:1,phase:66,elev:14,dist:4.5,minAlt:.1}),moon:B({look:0,tex:`moon`,relief:1.6,tint:[1,1,.55,0],phase:64,minAlt:.07}),mars:B({look:0,tex:`mars`,relief:2.3,air:2,tint:[.3,.42,.22,0],flag:1,phase:70,elev:4,face:sr(-62,-8),minAlt:.045}),jupiter:B({bright:.6,look:2,tex:`jupiter`,air:6,phase:60,elev:5,dist:4.6,minAlt:.1}),io:B({look:8,tex:`io`,tint:[.8,.9,.15,0],phase:72,elev:6}),europa:B({bright:.78,look:8,tex:`europa`,tint:[.75,.8,.2,0],phase:66}),ganymede:B({look:8,tex:`ganymede`,tint:[.8,1,.9,0],phase:64}),callisto:B({bright:.3,look:8,tex:`callisto`,tint:[.8,1,1.4,0],phase:64}),saturn:B({bright:.62,look:3,tex:`saturn`,air:6,phase:48,elev:17,dist:6.3,pole:cr,upright:.86,minAlt:.12}),titan:B({bright:.5,look:5,tex:`none`,air:4,phase:66,elev:6,dist:5,minAlt:.2}),enceladus:B({bright:.95,look:8,tex:`enceladus`,tint:[.42,.8,.35,0],phase:112,elev:7,pole:()=>-1,dist:5.4,shift:[0,.2]}),uranus:B({bright:.62,look:6,tex:`none`,air:7,phase:56,elev:8,upright:0,minAlt:.12}),neptune:B({look:7,tex:`neptune`,air:7,phase:60,elev:8,minAlt:.12}),triton:B({bright:.58,look:8,tex:`triton`,air:8,tint:[.9,1,.3,0],phase:62,elev:22,pole:()=>-1}),pluto:B({bright:.55,look:8,tex:`pluto`,air:5,tint:[.9,1,.6,0],phase:58,elev:12,face:sr(178,20)}),charon:B({bright:.45,look:8,tex:`charon`,tint:[.9,1,.8,0],phase:60,elev:26,face:sr(150,15)}),ceres:B({bright:.18,look:9,tex:`ceres`,relief:1.6,flag:2,tint:[.115,.108,.1,3],phase:62,dist:4.8}),vesta:B({bright:.4,look:0,tex:`vesta`,relief:.5,lump:1,flag:3,tint:[1.2,1.1,.5,5],phase:66,dist:5}),pallas:B({bright:.22,look:9,tex:`none`,lump:.2,tint:[.19,.19,.2,11],phase:66,dist:5}),hygiea:B({bright:.15,look:9,tex:`none`,lump:.1,tint:[.095,.09,.085,17],phase:66,dist:5}),encke:B({bright:.12,look:9,tex:`none`,lump:.42,tint:[.075,.07,.066,23],phase:84,elev:14,upright:0,dist:13,shift:[.36,-.06],minAlt:.3})};lr.theia={...lr.mars,air:0,flag:0};var ur={asteroid:B({look:9,lump:.34,tint:[.16,.145,.13,1]}),star:lr.sun,blackhole:B({look:101,dist:14,minAlt:1.2})};function V(e){let t=lr[e.id]??ur[e.kind]??or;return e.material===null||e.kind===`star`?t:{...t,look:10,tex:`none`,air:e.material===3?6:0,night:0,flag:0,lump:t.lump>.5?.12:t.lump,tint:[1,1,1,e.seed]}}var dr=R+de+`
@group(0) @binding(0) var<uniform> F: Frame;
fn zOf(p: vec3f) -> f32 { return clamp(1e-5 / max(dot(p, F.fwd.xyz), 1e-5), 0.0, 1.0); }
`,fr=dr+`
struct P { base: vec4f, axis: vec4f, body: vec4f, light: vec4f, color: vec4f }; // base + height; axis + width; planet centre + radius; light + kind; colour + seed
@group(1) @binding(0) var<storage, read> ps: array<P>;
struct V { @builtin(position) pos: vec4f, @location(0) w: vec3f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let p = ps[i]; let c = p.base.xyz + p.axis.xyz * p.base.w * 0.55; let f = normalize(c); let x = normalize(cross(f, F.up.xyz)); let y = cross(x, f);
  let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0) * p.base.w * select(1.35, 1.05, p.light.w > 0.5); let w = c + x * q.x + y * q.y;
  var o: V; o.w = w; o.i = i; o.pos = F.viewProj * vec4f(w, 1.0); return o;
}
struct O { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
// density of a fountain in still vacuum: a narrow column, a canopy along the envelope of all trajectories, thin fill between
fn fountain(q: vec3f, seed: f32) -> f32 {
  let z = q.z; let r = length(q.xy); if (z < 0.0 || z > 1.15) { return 0.0; }
  let env = 1.0 - r * r * 1.45; let ang = atan2(q.y, q.x); let t = F.time * 0.10;
  let ray = 0.55 + 0.75 * gnoise(vec3f(cos(ang) * 3.1, sin(ang) * 3.1, seed + r * 1.6 - t)).w + 0.35 * gnoise(vec3f(cos(ang) * 8.0, sin(ang) * 8.0, seed * 2.0 + r * 3.0 - t * 1.6)).w;
  let column = (3.4 * exp(-pow(r / (0.030 + 0.13 * z), 2.0)) * exp(-2.2 * z) + 1.6 * exp(-(r * r + z * z) / 0.012));
  let canopy = 0.50 * exp(-pow((z - env * 0.84) / (0.13 + 0.22 * r), 2.0)) * exp(-r * r * 3.2) * smoothstep(0.88, 0.40, r);
  let fill = 0.34 * smoothstep(-0.18, 0.55, env - z) * exp(-r * 2.8) * (1.0 - 0.45 * z);
  return (column + (canopy + fill) * max(ray, 0.0)) * smoothstep(0.0, 0.03, z);
}
@fragment fn fs(v: V) -> O {
  let p = ps[v.i]; let d = normalize(v.w); let H = p.base.w; var o: O; o.c = vec4f(0.0); o.z = 0.0;
  let L = p.light.xyz; let cosT = dot(d, L); // forward scattering: ice and dust shine when the light is behind them
  if (p.light.w < 0.5) {
    let ax = p.axis.xyz; let ex = normalize(cross(ax, vec3f(0.31, 0.77, 0.55))); let ey = cross(ax, ex);
    let c = p.base.xyz + ax * H * 0.5; let b = dot(d, c); let q = b * b - dot(c, c) + H * H * 1.35; if (q <= 0.0) { discard; }
    let s = sqrt(q); let t0 = max(b - s, 0.0); let t1 = b + s; let n = 26; let dt = (t1 - t0) / f32(n); let j = fract(52.98 * fract(dot(v.pos.xy, vec2f(0.0671, 0.00584))));
    // stop at the ground
    let g = dot(d, p.body.xyz); let gq = g * g - dot(p.body.xyz, p.body.xyz) + p.body.w * p.body.w; var tg = 1e30; if (gq > 0.0 && g > 0.0) { tg = g - sqrt(gq); }
    var sum = 0.0; for (var i = 0; i < n; i++) { let t = t0 + (f32(i) + j) * dt; if (t > tg) { break; } let w = d * t - p.base.xyz; let u = vec3f(dot(w, ex), dot(w, ey), dot(w, ax)) / H;
      let wp = d * t - p.body.xyz; let k = dot(wp, L); let lat = length(wp - L * k); let lit = select(smoothstep(p.body.w * 0.985, p.body.w * 1.01, lat), 1.0, k > 0.0); sum += fountain(u, p.color.w) * lit; }
    let phase = 0.75 + 1.6 * pow(max(cosT, 0.0), 3.0); let a = 1.0 - exp(-sum * dt / H * 1.15);
    o.c = vec4f(p.color.rgb * a * phase * F.exposure, 0.0); o.z = zOf(d * max(b, 1e-6)); return o;
  }
  // a thin jet: the column of a widening Gaussian cone along the line of sight, in closed form
  let ax = p.axis.xyz; let w0 = -p.base.xyz; let b = dot(d, ax); let dd = dot(d, w0); let e = dot(ax, w0); let den = max(1.0 - b * b, 1e-4); let t = (b * e - dd) / den; let z = clamp((e - b * dd) / den, 0.0, H * 1.6);
  let near = p.base.xyz + ax * z; let tt = max(dot(near, d), 1e-6); let dist = length(near - d * tt); let u = z / H; let wd = H * (p.axis.w + 0.105 * u + 0.085 * u * u); let sig = wd;
  let g = exp(-dist * dist / (sig * sig)); let wob = 0.82 + 0.4 * gnoise(vec3f(u * 5.0 - F.time * 0.35, p.color.w * 7.0, dist / sig)).w;
  let col = g * (exp(-u * 2.6) + 1.5 * exp(-u * 22.0)) * pow(p.axis.w * H / wd, 0.85) / sqrt(den) * wob * smoothstep(1.55, 0.7, u);
  let wp = d * tt - p.body.xyz; let k = dot(wp, L); let lat = length(wp - L * k); let lit = select(smoothstep(p.body.w * 0.99, p.body.w * 1.01, lat), 1.0, k > 0.0);
  let phase = 0.10 + 0.55 * pow(max(0.5 + 0.5 * cosT, 0.0), 2.0) + 4.2 * pow(max(cosT, 0.0), 7.0);
  o.c = vec4f(p.color.rgb * col * phase * lit * F.exposure, 0.0); o.z = zOf(d * tt); return o;
}
`,pr=dr+`
struct R { color: vec4f, k: vec4f }; // k: first point, count, texture seed, streakiness
@group(1) @binding(0) var<storage, read> pts: array<vec4f>; // position, half width
@group(1) @binding(1) var<storage, read> rs: array<R>;
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let r = rs[i]; let n = u32(r.k.y); let k = min(vi >> 1u, n - 1u); let b = u32(r.k.x); let P = pts[b + k]; let A = pts[b + select(0u, k - 1u, k > 0u)]; let B = pts[b + min(k + 1u, n - 1u)];
  let t = normalize(cross(B.xyz - A.xyz, P.xyz)); let s = f32(vi & 1u) * 2.0 - 1.0; let w = max(P.w, length(P.xyz) * F.fwd.w * 1.2);
  var o: V; o.pos = F.viewProj * vec4f(P.xyz + t * w * s, 1.0); o.uv = vec2f(f32(k) / f32(n - 1u), s); o.i = i; return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let r = rs[v.i]; let x = clamp(v.uv.y, -1.0, 1.0); let u = clamp(v.uv.x, 0.0, 1.0); let e = 1.0 - x * x; let soft = exp(-x * x * 3.6) * e * e;
  var n = 1.0; if (r.k.w > 0.0) { n = 0.45 + 1.1 * pow(clamp(0.5 + 0.8 * gnoise(vec3f(x * 5.5 + r.k.z, u * 1.7 - F.time * 0.05, r.k.z)).w + 0.3 * gnoise(vec3f(x * 14.0, u * 3.0 - F.time * 0.08, r.k.z)).w, 0.0, 1.5), 2.0); n = mix(1.0, n, r.k.w); }
  let fade = pow(clamp(1.0 - u, 0.0, 1.0), 1.7) * smoothstep(0.0, 0.10, u); return vec4f(r.color.rgb * max(soft, 0.0) * fade * n * F.exposure, 0.0);
}
`,mr=dr+`
struct C { center: vec4f, color: vec4f }; // camera-relative, radius; colour, core sharpness
@group(1) @binding(0) var<storage, read> cs: array<C>;
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let c = cs[i]; let f = normalize(c.center.xyz); let x = normalize(cross(f, F.up.xyz)); let y = cross(x, f); let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0);
  var o: V; o.pos = F.viewProj * vec4f(c.center.xyz + (x * q.x + y * q.y) * c.center.w, 1.0); o.q = q; o.i = i; return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { let c = cs[v.i]; let r = length(v.q); if (r > 1.0) { discard; } let g = (1.0 / (1.0 + pow(r * c.color.w, 1.6)) - 1.0 / (1.0 + pow(c.color.w, 1.6))) * (1.0 - r * r); return vec4f(c.color.rgb * g * F.exposure, 0.0); }
`,hr=dr+`
struct U { cam: vec4f, sun: vec4f, k: vec4f, dir: vec4f }; // camera from the compression origin + openness; host position from it + time; mu, brightness, pixel size, mode
struct R { a: vec4f, b: vec4f }; // a, e, mean anomaly, n; P axis (octahedral), Q axis, tone
@group(1) @binding(0) var<uniform> u: U;
@group(1) @binding(1) var<storage, read> rocks: array<R>;
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) c: vec3f };
fn oct(e: vec2f) -> vec3f { var v = vec3f(e, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) { v = vec3f((1.0 - abs(v.yx)) * select(vec2f(-1.0), vec2f(1.0), v.xy >= vec2f(0.0)), v.z); } return normalize(v); }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let r = rocks[i]; let M = r.a.z + r.a.w * u.sun.w; let e = r.a.y; var E = M + e * sin(M); for (var k = 0; k < 4; k++) { E -= (E - e * sin(E) - M) / (1.0 - e * cos(E)); }
  let P = oct(r.b.xy); let n = oct(r.b.zw); let Q = cross(n, P); let x = r.a.x * (cos(E) - e); let y = r.a.x * sqrt(1.0 - e * e) * sin(E);
  let rel = P * x + Q * y; let p = u.sun.xyz + rel; let d = length(p); let AU = 149597.87; let c = AU * (sqrt(d / AU + 0.02) - 0.14142136); let f = exp(u.cam.w * log(max(c, 1e-3) / max(d, 1e-3)));
  let w = p * f - u.cam.xyz; let D = length(w); var o: V; let h = hash11(i * 3u + 1u); let size = (0.42 + 0.62 * h * h * h * h) * u.k.z;
  var clip = F.viewProj * vec4f(w, 1.0); let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); clip = vec4f(clip.xy + q * (size + 0.7) * 2.0 * F.viewport.zw * clip.w, clip.z, clip.w);
  let L = normalize(-rel); let phase = 0.35 + 0.65 * max(0.5 - 0.5 * dot(normalize(w), L), 0.0); let near = smoothstep(2.0, 60.0, D);
  o.pos = clip; o.q = q * (size + 0.7) / size; o.c = mix(vec3f(0.62, 0.55, 0.47), vec3f(0.80, 0.76, 0.70), h) * phase * u.k.y * near * (0.25 + 0.9 * h * h); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { let a = smoothstep(1.35, 0.35, length(v.q)); return vec4f(v.c * a * F.exposure, a * 0.0); }
`,gr=dr+`
struct U { center: vec4f, n: vec4f, x: vec4f, y: vec4f, light: vec4f, cell: vec4f, frac: vec4f, prof: vec4f }; // see Extras.ice()
@group(1) @binding(0) var<uniform> u: U;
@group(1) @binding(1) var ringTex: texture_2d<f32>;
@group(1) @binding(2) var ringSmp: sampler;
override RAD: i32 = 9; override GRID: u32 = 7u; override LEVEL: f32 = 0.0; override INNER: f32 = 0.0;
const FACES = array<mat3x3f, 6>(mat3x3f(0.,1.,0., 0.,0.,1., 1.,0.,0.), mat3x3f(0.,-1.,0., 0.,0.,1., -1.,0.,0.), mat3x3f(-1.,0.,0., 0.,0.,1., 0.,1.,0.), mat3x3f(1.,0.,0., 0.,0.,1., 0.,-1.,0.), mat3x3f(0.,1.,0., -1.,0.,0., 0.,0.,1.), mat3x3f(0.,1.,0., 1.,0.,0., 0.,0.,-1.));
struct V { @builtin(position) pos: vec4f, @location(0) w: vec3f, @location(1) n: vec3f, @location(2) m: vec3f, @location(3) @interpolate(flat) h: vec4f };
fn shape(X: vec3f, h: vec3f) -> f32 { return 1.0 + 0.42 * gnoise(X * 1.15 + h * 19.0).w + 0.20 * gnoise(X * 2.6 + h * 7.0).w; }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  var o: V; o.pos = vec4f(2.0, 2.0, 2.0, 1.0); let side = u32(RAD * 2); let layers = 4u; let scale = pow(2.7, LEVEL); let s = u.cell.x * scale;
  let cx = i32(ii % side) - RAD; let cy = i32((ii / side) % side) - RAD; let cz = i32(ii / (side * side)) - 2;
  // integer cell of the camera at this level, handed over in halves that 32-bit floats keep exact
  let base = vec2i(floor(vec2f(u.frac.xy) / scale)); let fr = fract(vec2f(u.frac.xy) / scale); let id = vec3i(base + vec2i(cx, cy), cz); let h = rnd3(id * 3 + vec3i(i32(LEVEL) * 977, 11, 5)); let g = rnd3(id * 5 + vec3i(7, i32(LEVEL) * 131, 3));
  let local = (vec2f(f32(cx), f32(cy)) + h.xy - fr) * s; let zz = (f32(cz) + 0.5 + (h.z - 0.5) * 0.9) * u.cell.y * 0.5;
  let P = u.x.xyz * local.x + u.y.xyz * local.y + u.n.xyz * (zz - u.cell.z); let D = length(vec3f(local, zz - u.cell.z)); let far = f32(RAD) * s;
  if (length(local) > far * 0.98 || length(local) < INNER * s) { return o; }
  let rr = length(P - u.center.xyz) / u.center.w; let uu = (rr - u.prof.x) / (u.prof.y - u.prof.x); let pr = textureSampleLevel(ringTex, ringSmp, vec2f(uu, 0.5), 2.0); let al = select(pr.a, 0.8 * step(0.0, uu) * step(uu, 1.0), u.prof.z > 0.5) * step(0.0, uu) * step(uu, 1.0);
  if (g.x > al * 0.95) { return o; }
  let size = s * (0.055 + 0.21 * g.y * g.y * g.y) * select(1.0, 0.72, LEVEL > 1.5) * u.cell.w * smoothstep(far, far * 0.80, length(local)) * mix(1.0, smoothstep(INNER * s, INNER * s * 1.25, length(local)), step(0.5, LEVEL)); if (size <= 0.0) { return o; }
  let w = GRID + 1u; let f = vi / (w * w); let r = vi % (w * w); let t = tan((vec2f(f32(r % w), f32(r / w)) / f32(GRID) * 2.0 - 1.0) * (PI / 4.0)); let X = normalize(FACES[f] * vec3f(t, 1.0));
  let sq = 0.75 + 0.5 * g; let k = shape(X, g); let e = 0.16; let T = normalize(cross(X, vec3f(0.3, 0.9, 0.2))); let B = cross(X, T);
  let q0 = X * k * sq; let q1 = normalize(X + T * e); let q2 = normalize(X + B * e); let N = normalize(cross(q1 * shape(q1, g) * sq - q0, q2 * shape(q2, g) * sq - q0));
  let an = F.time * (0.05 + 0.25 * h.x) * select(-1.0, 1.0, g.z > 0.5) + h.y * 6.28; let ax = normalize(g - 0.5); let c = cos(an); let sn = sin(an);
  let W = q0 * c + cross(ax, q0) * sn + ax * dot(ax, q0) * (1.0 - c); let NN = N * c + cross(ax, N) * sn + ax * dot(ax, N) * (1.0 - c);
  let wp = P + (u.x.xyz * W.x + u.y.xyz * W.y + u.n.xyz * W.z) * size; o.w = wp; o.n = u.x.xyz * NN.x + u.y.xyz * NN.y + u.n.xyz * NN.z; o.m = X * 2.0 + g * 13.0; o.h = vec4f(h.x, pr.r, size, al); o.pos = F.viewProj * vec4f(wp, 1.0); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  var N = normalize(v.n); let V = normalize(-v.w); let D = length(v.w); let px = D * F.fwd.w / v.h.z; let fine = 1.0 - smoothstep(0.05, 0.4, px * 3.0);
  if (fine > 0.0) { let a = gnoise(v.m * 2.2); let b = gnoise(v.m * 6.3); let c = gnoise(v.m * 17.0); N = normalize(N - (a.xyz * 0.30 + b.xyz * 0.17 + c.xyz * 0.08 * (1.0 - smoothstep(0.05, 0.3, px * 17.0))) * fine); }
  let L = u.light.xyz; let nl = dot(N, L); let back = pow(max(dot(-V, L), 0.0), 4.0);
  let cc = v.w - u.center.xyz; let k = dot(cc, L); let lat = length(cc - L * k) / u.center.w; let day = select(smoothstep(0.93, 1.01, lat), 1.0, k > 0.0);
  let deep = exp(-0.5 * v.h.w * max(0.0, 1.0 - dot(cc, u.n.xyz) * sign(dot(L, u.n.xyz)) / (u.cell.y) - 0.2)); // blocks on the far side sit in the shade of the others
  let tone = mix(vec3f(0.86, 0.81, 0.73), vec3f(0.96, 0.98, 1.0), 0.25 + 0.75 * v.h.x) * (0.80 + 0.28 * v.h.x);
  // ice lets light through: thin edges glow when lit from behind, and the shaded side is never quite dark
  let rim = pow(1.0 - max(dot(N, V), 0.0), 2.5); let through = max(0.35 - nl, 0.0) * vec3f(0.10, 0.145, 0.19); let H = normalize(L + V); let sp = pow(max(dot(N, H), 0.0), 60.0) * 0.5 * step(0.0, nl);
  let col = (tone * (max(nl, 0.0) * 1.15 * mix(0.55, 1.0, deep) + 0.10 * (0.5 + 0.5 * nl) + back * rim * 1.9 + 0.045) + through + sp) * day + tone * 0.006;
  let fog = smoothstep(u.light.w * 0.62, u.light.w, D); return vec4f(col * F.exposure * (1.0 - fog * 0.35), 1.0);
}
`,_r=te,ei=.0075,ti=.115,ni=[{rad:9,grid:9,inner:0},{rad:13,grid:5,inner:3},{rad:17,grid:3,inner:4.6},{rad:26,grid:2,inner:6}],ri=class{r;rocks=si();plumes=[];ribbons=[];comas=[];belt=null;ice=null;p={};ices=[];plumeBuf;ptsBuf;ribBuf;comaBuf;beltU;iceU;rockBuf;g={};iceLayout;static pipelineCount=8;constructor(e){this.r=e;let t=e.dev;this.plumeBuf=i(t,`plumes`,3200),this.ptsBuf=i(t,`ribbon-pts`,16384),this.ribBuf=i(t,`ribbons`,512),this.comaBuf=i(t,`comas`,256),this.beltU=t.createBuffer({size:64,usage:72}),this.iceU=t.createBuffer({size:128,usage:72}),this.rockBuf=i(t,`belt`,_r*32),t.queue.writeBuffer(this.rockBuf,0,this.rocks)}async compile(e){let t=this.r,n=t.dev,r=`read-only-storage`,i={color:{srcFactor:`one`,dstFactor:`one`},alpha:{srcFactor:`zero`,dstFactor:`one`}},a=(...e)=>n.createBindGroupLayout({entries:e.map((e,t)=>({binding:t,visibility:3,buffer:{type:e}}))}),o=a(r),s=a(r,r),c=a(`uniform`,r);this.iceLayout=n.createBindGroupLayout({entries:[{binding:0,visibility:3,buffer:{type:`uniform`}},{binding:1,visibility:3,texture:{}},{binding:2,visibility:3,sampler:{}}]});let l=async(n,r,i,a)=>{let o=await t.pipeline(n,r,[t.soloLayout,i],a);return e?.(),o},[u,d,f,p]=await Promise.all([l(`plume`,fr,o,{blend:i,topology:`triangle-strip`}),l(`ribbon`,pr,s,{blend:i,topology:`triangle-strip`}),l(`coma`,mr,o,{blend:i,topology:`triangle-strip`}),l(`belt`,hr,c,{blend:i,topology:`triangle-strip`})]);this.p={plume:u,ribbon:d,coma:f,belt:p},this.ices=await Promise.all(ni.map((e,t)=>l(`ice${t}`,gr,this.iceLayout,{write:!0,cull:`back`,constants:{RAD:e.rad,GRID:e.grid,LEVEL:t,INNER:e.inner}})));let m=(e,...t)=>n.createBindGroup({layout:e,entries:t.map((e,t)=>({binding:t,resource:{buffer:e}}))});this.g={plume:m(o,this.plumeBuf),ribbon:m(s,this.ptsBuf,this.ribBuf),coma:m(o,this.comaBuf),belt:m(c,this.beltU,this.rockBuf)},t.hook(`opaque`,30,e=>this.opaque(e)),t.hook(`blended`,10,e=>this.blended(e))}bindRing(){let e=this.r.ringTexture;e&&!this.g.ice&&(this.g.ice=this.r.dev.createBindGroup({layout:this.iceLayout,entries:[{binding:0,resource:{buffer:this.iceU}},{binding:1,resource:e.createView()},{binding:2,resource:this.r.linear}]}))}opaque(e){let t=this.r.dev.queue;if(e.setBindGroup(0,this.r.soloGroup),this.bindRing(),this.ice&&this.g.ice){let n=this.ice,r=n.normal,i=ai(ii(Math.abs(r[2])<.9?[0,0,1]:[1,0,0],r)),a=ii(r,i);t.writeBuffer(this.iceU,0,new Float32Array([...n.center,n.R,...r,0,...i,0,...a,0,...n.light,ei*2.7**3*26,ei,ti,n.height,n.strength,n.ix,n.iy,0,0,n.inner,n.outer,n.kind,0])),e.setBindGroup(1,this.g.ice),ni.forEach((t,n)=>{let r=this.r.grid(t.grid);e.setPipeline(this.ices[n]),e.setIndexBuffer(r.buf,`uint32`),e.drawIndexed(r.n,(t.rad*2)**2*4)})}}blended(e){let t=this.r.dev.queue;if(e.setBindGroup(0,this.r.soloGroup),this.belt){let n=this.belt;t.writeBuffer(this.beltU,0,new Float32Array([...n.cam,n.w,...n.host,n.time,0,n.bright*Math.min(1,(this.r.height/1080)**1.6),Math.max(.8,this.r.height/1080),0,0,0,0,0])),e.setPipeline(this.p.belt),e.setBindGroup(1,this.g.belt),e.draw(4,_r)}if(this.ribbons.length){let n=0,r=new Float32Array(this.ribbons.length*8);this.ribbons.slice(0,16).forEach((e,i)=>{t.writeBuffer(this.ptsBuf,n*16,e.points),r.set([...e.color,0,n,e.points.length/4,e.seed,e.streak],i*8),n+=e.points.length/4}),t.writeBuffer(this.ribBuf,0,r),e.setPipeline(this.p.ribbon),e.setBindGroup(1,this.g.ribbon),this.ribbons.slice(0,16).forEach((t,n)=>e.draw(t.points.length/2,1,0,n))}this.comas.length&&(t.writeBuffer(this.comaBuf,0,new Float32Array(this.comas.slice(0,8).flatMap(e=>[...e.center,e.radius,...e.color,e.sharp]))),e.setPipeline(this.p.coma),e.setBindGroup(1,this.g.coma),e.draw(4,Math.min(8,this.comas.length))),this.plumes.length&&(t.writeBuffer(this.plumeBuf,0,new Float32Array(this.plumes.slice(0,40).flatMap(e=>[...e.base,e.height,...e.axis,e.width,...e.planet,e.R,...e.light,+!!e.jet,...e.color,e.seed]))),e.setPipeline(this.p.plume),e.setBindGroup(1,this.g.plume),e.draw(4,Math.min(40,this.plumes.length)))}},ii=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],ai=e=>{let t=Math.hypot(...e);return[e[0]/t,e[1]/t,e[2]/t]},oi=ei;function si(){let e=20261222,t=()=>(e=e*1664525+0x3c6ef35f>>>0)/4294967296,n=new Float32Array(_r*8),r=[[2.065,.03],[2.502,.028],[2.825,.022],[2.958,.018],[3.279,.05]],i=e=>{let t=Math.abs(e[0])+Math.abs(e[1])+Math.abs(e[2]),n=e[0]/t,r=e[1]/t;if(e[2]<0){let e=(1-Math.abs(r))*(n>=0?1:-1),t=(1-Math.abs(n))*(r>=0?1:-1);n=e,r=t}return[n,r]};for(let e=0;e<_r;){let a=2.12+1.2*t()**.85;if(r.some(([e,n])=>Math.abs(a-e)<n*(.6+t()*.8)))continue;let o=Math.min(.3,.02+.09*Math.sqrt(-2*Math.log(1-t()*.98))),s=.1*Math.sqrt(-2*Math.log(1-t()*.98)),c=t()*6.2832,l=t()*6.2832,u=a*149597.8707,d=Math.cos(c),f=Math.sin(c),p=Math.cos(l),m=Math.sin(l),h=Math.cos(s),g=Math.sin(s),_=[d*p-f*m*h,f*p+d*m*h,m*g],v=[f*g,-d*g,h];n.set([u,o,t()*6.2832,Math.sqrt(132712440.0419/(u*u*u)),...i(_),...i(v)],e*8),e++}return n}function ci(e){let t=x(e,2.4,30),n=Math.log(t/5.77);return n<0?[1,Math.exp(.62*n),Math.exp(1.55*n)]:[Math.exp(-.42*n),Math.exp(-.18*n),1.02]}var li=class{world;scale;neutral=0;exposure=1;meter=1;half=.344;glow=new Map;embers=[];constructor(e,t){this.world=e,this.scale=t}build(e,t,n,r,i){let a=this.world(),o=[],s=[],c=[],l=a.bodies.filter(e=>e.kind===`star`&&e.presence>.01);this.neutral=b(this.neutral,+!l.some(e=>!e.leaving),1-Math.exp(-i*1.6));let h=e=>this.scale.drawn.get(e);for(let i of a.bodies){let y=h(i);if(!y||i.presence<=.001)continue;let b=V(i),x=d(y.x,e),S=g(x),w=y.R*C(0,1,i.presence),T=[];for(let e of l){if(e===i||!h(e))continue;let t=d(h(e).x,y.x),n=_(e.pos,i.pos),r=e.lum*e.presence/Math.max(1e-9,(n/z)**2),a=ci(e.starTemp);T.push({dir:v(p(v(t),v(x),-.62*this.scale.w)),ang:Math.min(.12,e.radius/n),color:f(a,r)})}if(T.sort((e,t)=>t.color[0]+t.color[1]+t.color[2]-e.color[0]-e.color[1]-e.color[2]),T.length=Math.min(T.length,2),T.length){let e=Math.max(...T[0].color),t=1/e*C(0,3e-5,e);for(let e of T)e.color=f(e.color,t*(1-this.neutral))}if(this.neutral>.01&&T.unshift({dir:v(u(u(f(t.right,-.62),f(t.up,.5)),f(t.fwd,-.72))),ang:.16,color:f([.92,.95,1],.78*this.neutral)}),i.kind===`blackhole`){o.push({type:`planet`,textures:`none`,center:x,R:1e-9,q:i.q,look:0,material:0,flag:0,lights:[],occluders:[],polar:1,relief:0,blur:0,lump:0,air:0,airScale:1,night:0,tint:[0,0,0,0],temperature:0,frost:0,heat:0,px:0,hidden:!0,sunlit:1}),s.push(i);continue}if(i.kind===`star`){let t=ci(i.starTemp);o.push({type:`star`,textures:`none`,center:x,R:w,q:i.q,look:0,material:0,flag:0,lights:[],occluders:[],polar:i.polar,relief:0,blur:0,lump:0,air:0,airScale:1,night:0,tint:[t[0],t[1],t[2],i.seed],temperature:34*(1-.86*this.scale.w),frost:0,heat:0,px:w/S/n,sunlit:1}),s.push(i);let r=this.starVisible(i,e),a=Math.max(w/S,n*1.6);c.push({center:x,color:f(t,5.1*(1-.8*this.scale.w)*r*i.presence),core:a*1.15,reach:Math.min(1.1,a*26+.12)});continue}let E=[],D,O=6e-4,k=1;for(let e of a.bodies){if(e===i||e.presence<.5||e.kind===`star`||e.kind===`blackhole`)continue;let t=h(e);if(!t)continue;let n=d(t.x,y.x),r=g(n);if(T.length&&r>0){let a=m(n,T[0].dir),o=g(p(n,T[0].dir,-a)),s=i.ring?i.ring.outer/i.radius*y.R:y.R;this.scale.w<.2&&a>0&&o<s+t.R+a*T[0].ang&&t.R>a*T[0].ang*.04&&E.push({rel:f(n,1/y.R),r:t.R/y.R*(1-C(.05,.2,this.scale.w))}),a>0&&this.scale.w<.2&&(k=Math.min(k,C(t.R-y.R,t.R+y.R,o)));let c=.45*(t.R/Math.max(r,t.R+y.R))**2*(.5-.5*m(f(n,1/r),T[0].dir))*C(.55,.95,r/(t.R+y.R));c>O&&(O=c,D={dir:f(n,1/r),strength:c,color:ui(e)})}}E.sort((e,t)=>t.r-e.r),o.push({type:`planet`,textures:b.tex,center:x,R:w,q:i.q,look:b.look,material:i.material??0,flag:b.flag,lights:T,bounce:D,occluders:E,ring:i.ring&&i.ring.strength>0?{normal:i.ring.normal,inner:i.ring.inner/i.radius,outer:i.ring.outer/i.radius,kind:i.ring.kind,strength:i.ring.strength,open:0}:void 0,polar:i.polar,relief:b.relief,blur:Math.min(2*Math.PI,g(i.omega)*Math.abs(r)),lump:b.lump,air:b.air,airScale:b.airScale,night:b.night,tint:b.tint,temperature:i.material===I.Lava?1.7:Math.max(i.heat,.2),frost:i.frost,heat:i.heat,px:w/S/n,hidden:i.matter!==null||i.rest!==null||w/S<n*.15,sunlit:k}),s.push(i)}return this.meterScene(o,s,t,e,n,i),{bodies:o,owner:s,glares:c.map(e=>({...e,color:f(e.color,this.exposure)})),lit:0}}starVisible(e,t){let n=this.scale.drawn.get(e),r=d(n.x,t),i=g(r),a=Math.asin(Math.min(1,n.R/i)),o=f(r,1/i),s=1;for(let n of this.world().bodies){if(n===e||n.presence<.5)continue;let r=this.scale.drawn.get(n);if(!r)continue;let c=d(r.x,t),l=g(c);if(l>=i)continue;let u=Math.asin(Math.min(1,r.R/l)),f=Math.acos(x(m(c,o)/l,-1,1));s*=1-Math.min(1,(u/a)**2)*(1-C(u-a,u+a,f))}return s}meterScene(e,t,n,r,i,a){let o=0,s=0,c=0,l=!1,p=this.half;for(let r=0;r<13;r++)for(let i=0;i<25;i++){let a=(i/12-1)*1.55,h=r/12*2-1,_=v(u(u(n.fwd,f(n.right,a*p)),f(n.up,h*p))),y=1/(1+.7*(a*a+h*h)),b=1/0,x=-1,C=[0,0,1];for(let t=0;t<e.length;t++){let n=e[t];if(n.R/Math.max(g(n.center),1e-9)<p*.05)continue;let r=m(n.center,_),i=r*r-m(n.center,n.center)+n.R*n.R;if(r>0&&i>0){let e=r-Math.sqrt(i);e>0&&e<b&&(b=e,x=t,C=v(d(f(_,e),n.center)))}}for(let t of e)if(t.ring&&t.ring.strength>.1&&t.lights[0]){let e=t.ring.normal,n=m(_,e),r=Math.abs(n)>1e-5?m(t.center,e)/n:-1;if(r<=0||r>=b)continue;let i=g(d(f(_,r),t.center))/t.R;if(i<t.ring.inner*1.15||i>t.ring.outer)continue;let a=m(t.lights[0].dir,e),l=a*-n>0,u=Math.abs(a),p=l?.55*u/(u+Math.abs(n)+.02):.05;o+=p*y*.8,s+=p*p*y*.8,c+=y*.8;break}for(let e of this.embers){let t=m(e.c,_),n=t*t-m(e.c,e.c)+e.R*e.R;if(t>0&&n>0&&t-Math.sqrt(n)<b){let t=y*.3;o+=e.L*t,s+=e.L*e.L*t,c+=t}l=!0}if(x<0)continue;let w=e[x],T=0;if(w.type===`star`)T=34*.7;else{let e=w.lights[0]?S(m(C,w.lights[0].dir)*1.05+.02)*Math.max(...w.lights[0].color):0;T=.42*(V(t[x]).bright/.42)**.75*e+(w.night>0?.022:.01)+(t[x].heat>.9||t[x].material===4?.45:0)+(this.glow.get(t[x])??0)}o+=T*y,s+=T*T*y,c+=y}let h=325*.55,_=Math.max(S(c/h/.16),l?.94*S(c/h/.004):0),y=c>0?.5*(o/c+s/Math.max(o,1e-9)):.3,C=x(b(1,.345/Math.max(y,1e-4),_),.01,3.6),w=C<this.exposure?2.6:1.1;this.meter=C,this.exposure=Math.exp(b(Math.log(this.exposure),Math.log(C),1-Math.exp(-a*w)))}};function ui(e){switch(e.id){case`earth`:return[.62,.78,1];case`jupiter`:return[1,.88,.74];case`saturn`:return[1,.92,.74];case`mars`:return[1,.66,.45];case`neptune`:return[.55,.75,1];case`uranus`:return[.7,.95,1];default:return[.95,.93,.9]}}var di=(e,t)=>[Math.cos(t*w)*Math.cos(e*w),Math.cos(t*w)*Math.sin(e*w),Math.sin(t*w)],fi=[[`Pele`,255,-19,330,1],[`Tvashtar`,122,62,380,1],[`Loki`,303,18,200,.8],[`Surt`,336,45,290,.8],[`Thor`,133,39,300,.8],[`Prometheus`,154,-2,100,1],[`Volund`,184,25,100,.8],[`Amirani`,115,24,95,.8],[`Marduk`,208,-27,120,.9],[`Masubi`,55,-44,110,.9],[`Ra`,325,-8,105,.8],[`Kanehekili`,34,-18,90,.7],[`Zal`,74,40,90,.6],[`Dazhbog`,302,55,300,.7]].map(([e,t,n,r,i])=>({name:e,dir:di(-t,n),h:r/1821.6,dust:i})),pi=(()=>{let e=[],t=7,n=()=>(t=t*16807%0x7fffffff)/0x7fffffff;for(let t=0;t<4;t++)for(let r=0;r<7;r++){let i=(t-1.5)*.135,a=((r+.5)/7-.5)*.52+(n()-.5)*.05,o=v([i+(n()-.5)*.02+.05*Math.sin(a*7+t),a,-1]);e.push({dir:o,axis:v(u(o,[(n()-.5)*.34,(n()-.5)*.34,0])),h:.55+.85*n()*n(),w:.007+.009*n(),s:n()*40,b:.22+1.25*n()**3})}return e})(),mi=class{ex;scale;arcs=[];open=0;ringBody=null;loops=[];constructor(e,t){this.ex=e,this.scale=t;let n=11,r=()=>(n=n*16807%0x7fffffff)/0x7fffffff;for(let e=0;e<22;e++){let t=r()*360,n=(e&1?1:-1)*(8+24*r()),i=r()**2;this.loops.push({foot:di(t,n),plane:v([r()-.5,r()-.5,r()-.5]),seed:r()*50,h:.026+.07*i,w:.0018+.003*i,b:.5+r()})}}static bestIo(e,t,n,r){let i=0;for(let a of fi){if(a.h<.1)continue;let o=A(e.q,a.dir),s=m(o,n),c=m(o,t),l=Math.abs(m(o,r));i=Math.max(i,a.h*4*Math.exp(-(((s+.05)/.1)**2))*C(-.35,.05,c)*(1-.45*l))}return i}update(e,t,n,r,i,a,o){let s=this.ex,c=this.scale;s.plumes=[],s.ribbons=[],s.comas=[],s.belt=null,s.ice=null,this.arcs=[];let l=null,_=0,y=e.bodies.filter(e=>e.kind===`star`&&e.alive).sort((e,t)=>t.lum-e.lum)[0];for(let a=0;a<i.length;a++){let d=i[a],b=r[a],x=c.drawn.get(d);if(!x||d.matter!==null)continue;let S=b.R/Math.max(g(b.center),1e-9)/n,w=b.lights[0]?.dir??[0,0,1],T=b.lights.length?Math.max(...b.lights[0].color)*b.sunlit:0,E=d.material===null&&d.heat<.6&&d.frost<.5&&d.rest===null;if(d.kind===`star`&&S>60)for(let e of this.loops)this.arcs.push({foot:e.foot,body:a,plane:e.plane,seed:e.seed,height:e.h,width:e.w,bright:14.28*e.b*C(60,240,S)});if(d.id===`io`&&E&&S>24)for(let e of fi){let t=A(d.q,e.dir);m(t,v(b.center))<-.75||s.plumes.push(this.plume(b,t,t,e.h*b.R*1.02,0,w,!1,f([.56,.7,1],.3*e.dust*T*C(24,70,S)),e.h*97+e.dust*13))}if(d.id===`enceladus`&&E&&S>24){let e=T*C(24,70,S),t=A(d.q,[0,0,-1]);for(let t of pi)s.plumes.push(this.plume(b,A(d.q,t.dir),A(d.q,t.axis),t.h*b.R,t.w,w,!0,f([.86,.94,1],.92*t.b*e),t.s));for(let n=0;n<3;n++)s.plumes.push(this.plume(b,t,v(u(t,f(A(d.q,[Math.cos(n*2.1),Math.sin(n*2.1),0]),.13))),b.R*1.5,.11,w,!0,f([.8,.9,1],.06*e),n*9+3))}if(d.kind===`comet`&&y&&this.comet(d,y,x.x,x.R,b.center,e,t,o),d.ring&&d.ring.strength>.05&&c.w<.02){let e=b.center,t=d.ring.normal,n=-m(e,t),r=p(f(e,-1),t,-n),i=g(r),a=C(d.ring.inner-1,d.ring.inner+.5,i)*C(d.ring.outer+1,d.ring.outer-.2,i),o=C(3,.75,Math.abs(n))*a;if(o>.001&&o>_){_=o,l=d;let i=v(h(Math.abs(t[2])<.9?[0,0,1]:[1,0,0],t)),a=h(t,i);s.ice={center:e,R:b.R,normal:t,light:w,ix:m(r,i)/oi,iy:m(r,a)/oi,height:n,strength:Math.min(1,d.ring.strength)*C(0,.5,o),inner:d.ring.inner/d.radius,outer:d.ring.outer/d.radius,kind:d.ring.kind}}}}this.open=_,this.ringBody=l,y&&y.id===`sun`&&!e.beltGone&&(s.belt={cam:t,w:c.w,host:d(y.pos,e.origin),time:e.time,bright:.115*(.3+.7*o)*C(0,.4,Math.max(c.w,1-o))+.03})}plume(e,t,n,r,i,a,o,s,c){return{base:p(e.center,t,e.R*.998),height:r,axis:n,width:i,planet:e.center,R:e.R,light:a,jet:o,color:s,seed:c}}comet(e,t,n,r,i,a,o,s){let c=_(e.pos,t.pos)/z,l=C(4.2,1.2,c)*e.presence*x(t.lum,0,3),h=g(i);if(l<.01)return;let y=v(d(e.pos,t.pos)),b=d(e.vel,t.vel),S=p(b,y,-m(b,y)),w=g(S)>0?f(v(S),-1):N(y),T=this.scale,E=1+2.6*T.w,D=.16*z*x(1.4/c,.3,1.8)**1.2*E,O=d(n,T.base(e.pos,a.origin)),k=Math.min(D,Math.max(h*5,r*40)),A=C(D*.5,D*.01,h),j=r*.9,M=t=>d(u(T.base(u(e.pos,t),a.origin),O),o),P=(e,t,n,r,i)=>{let a=new Float32Array(224);for(let o=0;o<56;o++){let s=o/55,c=k*s*s*i,l=c/D,d=(.1+.55*Math.sqrt(Math.min(1,l)))*c*t;a.set([...M(u(f(y,c*e),f(w,d))),j*n+r*(c+.3*Math.sqrt(c*k*.05))],o*4)}return a},F=l*(.32+.68*(1-A)),I=.55+.45*s,ee=(e,t,n,r,i)=>{n*F*I>.002&&this.ex.ribbons.push({points:e,color:f(t,n*F*I),seed:r,streak:i})};ee(P(1,1,1.5,.085,1),[1,.89,.72],.34,3.1,.45),ee(P(.94,1.7,1.7,.125,.8),[1,.86,.67],.15,8.7,.6),ee(P(1,.55,1.2,.045,.6),[1,.93,.8],.3,6.2,.3),ee(P(1,-.1,.8,.016,1.35),[.34,.6,1],.34,5.3,.85),ee(P(1,-.02,1.2,.045,1.25),[.28,.52,1],.13,1.9,.95);let L=(e,t,n,r)=>{let a=t*l*C(e*.75,e*1.5,h);a>.001&&this.ex.comas.push({center:i,radius:e,color:f(r,a),sharp:n})};L(Math.min(.05*E*D,h*.16),.55*(1-A)+.05,9,[1,.98,.9]),L(Math.min(.14*D,h*.4),.05-.03*A,4,[.78,.9,.86]),L(r*6,.035,2.2,[1,.93,.84])}},hi=25*w,gi=class e{world;scale;fov=38*w;mode=`orbit`;anchor=null;offset=[0,-11*z,6*z];up=[0,0,1];q=[0,0,0,1];flight=null;isOverview=!1;shift=[0,0];aside=0;asideGoal=0;lead=[0,0];auto=null;taken=-1e9;clock=0;spin=[0,0];zoomGoal=0;zoomNow=0;vel=[0,0,0];lookVel=[0,0];keys=new Set;shake=0;constructor(e,t){this.world=e,this.scale=t}drawnR(e){return this.scale.drawn.get(e)?.R??e.radius}drawnX(e){return e?this.scale.drawn.get(e)?.x??this.scale.base(e.pos,this.world().origin):[0,0,0]}minDistance(e){return this.drawnR(e)*(1+V(e).minAlt)}poleUp(e){if(!e)return[0,0,1];let t=g(e.omega);if(t===0)return[0,0,1];let n=f(e.omega,1/t);return n[2]<0&&(n=f(n,-1)),v(y([0,0,1],n,V(e).upright))}arrival(e){let t=V(e),n=this.poleUp(e),r=this.world(),i=null,a=0;for(let t of r.bodies)if(t.kind===`star`&&t!==e&&t.alive){let n=_(t.pos,e.pos),r=t.lum/(n*n);r>a&&(a=r,i=v(d(t.pos,e.pos)))}let o=v(d(this.position(),this.drawnX(e))),s;if(i){let r=v(h(n,i)),a=v(h(r,n)),c=t.phase*w,l=o=>v(u(f(v(u(f(a,Math.cos(c)),f(r,o*Math.sin(c)))),Math.cos(t.elev*w)),f(n,Math.sin(t.elev*w)*t.pole(e,i)))),d=l(1),g=l(-1);s=m(d,o)>m(g,o)?d:g;let _=t.face&&A(e.q,t.face),y=_?m(_,i):-1;if(_&&y>-.05&&y<.97){let e=v(p(_,i,-y)),t=x(Math.acos(y)+.12,c*.62,c*1.12);s=v(u(f(i,Math.cos(t)),f(e,Math.sin(t))))}}else{let e=v(p(o,n,-m(o,n)));s=v(u(f(isFinite(e[0])?e:N(n),Math.cos(.25)),f(n,Math.sin(.25))))}if(i&&e.id===`io`){let t=0,r=s,a=v(h(n,i)),o=v(h(a,n));for(let s=-1;s<=1;s+=2)for(let c=50;c<=104;c+=3)for(let l=-16;l<=22;l+=4){let d=v(u(f(v(u(f(o,Math.cos(c*w)),f(a,s*Math.sin(c*w)))),Math.cos(l*w)),f(n,Math.sin(l*w)))),p=mi.bestIo(e,i,d,n)*(1-.004*Math.abs(c-72));p>t&&(t=p,r=d)}s=r}let c=e.radius,l=t.shift?[...t.shift]:[0,0];e.kind===`comet`&&i&&m(h(f(s,-1),n),i)<0&&(l=[-l[0],l[1]]);let g=innerHeight,y=(this.bottomClear+.5)*(parseFloat(getComputedStyle(document.documentElement).fontSize)||16),b=e=>Math.tan(Math.asin(1/e))/Math.tan(this.fov/2)*(g/2),S=t.dist;for(;2*b(S)>g*.965-y&&S<40;)S*=1.02;let C=g/2*(1-l[1])+b(S)-(g-y);return C>0&&(l[1]+=C/(g/2)),{off:f(s,c*S),up:n,shift:l}}overviewAnchor(){let e=this.world().bodies.filter(e=>e.alive&&!e.leaving&&e.kind!==`comet`);return e.filter(e=>e.kind===`star`).sort((e,t)=>t.mass-e.mass)[0]??e.sort((e,t)=>t.mass-e.mass)[0]??null}proportional=!1;bottomClear=8.2;overviewDistance(e=0){let t=this.world(),n=this.overviewAnchor(),r=Math.tan(this.fov/2),i=innerWidth/innerHeight,a=parseFloat(getComputedStyle(document.documentElement).fontSize)||16,o=1-2*this.bottomClear*a/innerHeight,s=0,c=0,l=[Math.cos(e)*Math.cos(hi),Math.sin(e)*Math.cos(hi),Math.sin(hi)],u=[-Math.sin(e),Math.cos(e),0],p=h(l,u);for(let e of t.bodies){if(!e.alive||e.leaving||e.kind===`comet`||e===n||e.mass<1e-4&&t.bodies.length>6)continue;let a=d(e.pos,n?.pos??t.origin),h=g(a);if(h>8975872.242||h<1e-9)continue;let _=this.proportional?1:_i(h)/h,v=f(a,_);s=Math.max(s,h*_);let y=Math.abs(m(v,u)),b=m(v,p),x=m(v,l);c=Math.max(c,x+y/(r*i*.9),x+(b>0?b/(r*.84):-b/(r*o)))}let _=n?n.radius*14:60;return Math.max(_,c*1.02,s*1.45)}get right(){return A(this.q,[1,0,0])}get upv(){return A(this.q,[0,1,0])}get fwd(){return A(this.q,[0,0,-1])}position(){return u(this.drawnX(this.anchor),this.offset)}framed(e,t,n){if(Math.abs(t)+Math.abs(n)<1e-5)return e;let r=Math.tan(this.fov/2);return E(E(e,k([0,1,0],Math.atan(t*r*(innerWidth/innerHeight)))),k([1,0,0],-Math.atan(n*r)))}static lookAt(e,t){let n=v(e),r=h(n,t);return g(r)<1e-6&&(r=N(n)),r=v(r),j(r,h(r,n),f(n,-1))}flyTo(e,t={}){let n=this.arrival(e),r=t.off??n.off;this.start({to:e,off:r,up:t.up??n.up,look:[0,0,0],shift:t.shift??(t.off?[0,0]:n.shift),d1:Math.max(g(r)-e.radius*.6,e.radius*.2),overview:!1,T:t.time})}flyOverview(e,t){let n=this.overviewAnchor(),r=d(this.position(),this.drawnX(n)),i=t??Math.atan2(r[1],r[0]);isFinite(i)||(i=-Math.PI/2);let a=this.overviewDistance(i),o=[Math.cos(i)*Math.cos(hi)*a,Math.sin(i)*Math.cos(hi)*a,Math.sin(hi)*a];this.start({to:n,off:o,up:[0,0,1],look:[0,0,0],shift:[0,0],d1:a*.5,overview:!0,T:e})}start(e){let t=this.anchor,n=t?Math.max(g(this.offset)-this.drawnR(t)*.6,this.drawnR(t)*.25):z*.1,r=_(this.position(),u(this.drawnX(e.to),e.off)),i=Math.log((r/2+n)/n)+Math.log((r/2+e.d1)/e.d1),a=this.flight??void 0;a&&(a.prev=void 0),this.flight={from:{anchor:this.anchor,off:[...this.offset],q:[...this.q]},to:e.to,off:e.off,look:e.look,up:e.up,t:0,T:e.T??x(1.5+.36*i,1.8,5.6),d0:n,d1:e.d1,prev:a,blend:+!a,ease:e=>e*e*e*(e*(e*6-15)+10),turn:[0,.72],overview:e.overview,shift:e.shift},this.mode=`flight`,this.auto=null,this.isOverview=e.overview,this.spin=[0,0],this.vel=[0,0,0],this.zoomGoal=0}setEase(e,t){this.flight&&(this.flight.ease=e,this.flight.turn=t)}interrupt(){if(this.mode!==`flight`||!this.flight)return;let e=this.flight;this.flight=null,this.isOverview=this.isOverview&&e.t/e.T>.8,this.shift=[0,0];let t=this.nearest();t&&this.rebase(t),this.anchor&&g(this.offset)<this.drawnR(this.anchor)*40&&m(this.fwd,v(f(this.offset,-1)))>.9||this.isOverview?(this.mode=`orbit`,this.up=this.isOverview?[0,0,1]:this.poleUp(this.anchor)):this.mode=`free`}take(){this.auto=null,this.taken=this.clock}orbitBy(e,t){this.take(),this.mode===`flight`&&this.interrupt(),this.mode===`free`?(this.lookVel[0]+=e*.0016,this.lookVel[1]+=t*.0016):(this.spin[0]-=e*.0052,this.spin[1]+=t*.0052)}zoomBy(e){if(this.take(),this.mode===`flight`&&this.interrupt(),this.mode===`free`){let t=this.nearestGap();this.vel=p(this.vel,this.fwd,-e*.004*t)}else this.zoomGoal+=x(e,-400,400)*.00125,this.isOverview=!1}enterFree(){if(this.take(),this.mode!==`free`){if(this.mode===`flight`){this.flight=null;let e=this.nearest();e&&this.rebase(e)}this.mode=`free`,this.isOverview=!1,this.vel=[0,0,0],this.lookVel=[0,0]}}nearest(){let e=this.position(),t=null,n=1/0;for(let r of this.world().bodies){if(!r.alive||r.leaving)continue;let i=_(e,this.drawnX(r))*(r===this.anchor?.85:1);i<n&&(n=i,t=r)}return t}nearestGap(){let e=this.position(),t=1/0;for(let n of this.world().bodies){if(!n.alive)continue;let r=this.drawnR(n),i=d(e,this.drawnX(n));if(t=Math.min(t,g(i)-r),n.ring&&n.ring.strength>.05&&this.scale.w<.05){let e=m(i,n.ring.normal),r=g(p(i,n.ring.normal,-e));r>n.ring.inner*.98&&r<n.ring.outer*1.02&&(t=Math.min(t,Math.abs(e)*.9+.075))}}return isFinite(t)?Math.max(t,.001):z}rebase(e){if(e===this.anchor)return;let t=this.position();this.anchor=e,this.offset=d(t,this.drawnX(e))}along(t,n){t.t=Math.min(t.T,t.t+n);let r=u(this.drawnX(t.from.anchor),t.from.off),i=u(this.drawnX(t.to),t.off),a=Math.max(_(r,i),1e-9),o=Math.log((a/2+t.d0)/t.d0),s=Math.log((a/2+t.d1)/t.d1),c=t.ease(t.t/t.T)*(o+s),l=S((c<o?t.d0*(Math.exp(c)-1):a-t.d1*(Math.exp(o+s-c)-1))/a),m=v(d(i,r)),h=v(d([0,0,1],f(m,m[2]))),g=Math.sin(Math.PI*l)*a*.06,b=y(r,i,l);isFinite(h[0])&&(b=p(b,h,g));let x=this.framed(e.lookAt(d(u(this.drawnX(t.to),t.look),b),t.up),t.shift[0]+this.aside+this.lead[0],t.shift[1]+this.lead[1]),w=C(t.turn[0],t.turn[1],t.t/t.T);return{p:b,q:M(t.from.q,x,w)}}update(t){this.clock+=t,this.aside=P(this.aside,this.asideGoal,.22,t);let n=this.world().bodies;if(this.anchor&&!n.includes(this.anchor)){let e=this.position();if(this.anchor=null,this.offset=e,!(this.isOverview&&this.mode===`orbit`)){let e=this.nearest();e&&this.rebase(e),this.mode===`orbit`&&(this.mode=`free`)}}if(this.mode===`flight`&&this.flight){let e=this.flight;if(e.to&&!n.includes(e.to)){this.interrupt();return}let r=this.along(e,t);if(e.prev&&e.blend<1){e.blend=Math.min(1,e.blend+t/.9);let n=this.along(e.prev,t),i=e.blend*e.blend*(3-2*e.blend);r={p:y(n.p,r.p,i),q:M(n.q,r.q,i)}}let i=r.p;for(let t of n)t.alive&&t!==e.to&&(i=this.keepOut(i,t,1.55));e.to&&(i=this.keepOut(i,e.to,1.02)),this.anchor=e.to,this.offset=d(i,this.drawnX(e.to)),this.q=r.q,e.t>=e.T&&(this.flight=null,this.mode=`orbit`,this.up=e.up,this.shift=e.shift,this.offset=e.off,this.zoomNow=this.zoomGoal=0);return}if(this.mode===`script`)return;if([`KeyW`,`KeyA`,`KeyS`,`KeyD`,`KeyQ`,`KeyE`,`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`].some(e=>this.keys.has(e))&&this.enterFree(),this.mode===`orbit`){let n=.0035**t,r=this.spin[0]*(1-n),i=this.spin[1]*(1-n);this.spin=[this.spin[0]*n,this.spin[1]*n];let a=A(k(this.up,r),this.offset),o=g(a),s=Math.asin(x(m(a,this.up)/o,-1,1)),c=x(s+i,-88*w,88*w),l=v(h(this.up,a));isFinite(l[0])&&(a=A(k(l,-(c-s)),a));let u=this.zoomGoal*(1-.0012**t);if(this.zoomGoal-=u,this.anchor){let e=this.drawnR(this.anchor),t=this.minDistance(this.anchor),n=Math.max(o-e*.985,1e-9)*Math.exp(u*1.15),r=x(e*.985+n,t,(this.proportional?260:24)*z);a=f(a,r/o)}else a=f(a,Math.exp(u));if(this.auto!==null){let e=g(a);e>0&&(a=f(a,P(e,this.auto,.55,t)/e))}this.offset=a,this.q=this.framed(e.lookAt(f(a,-1),this.up),this.shift[0]+this.aside+this.lead[0],this.shift[1]+this.lead[1]);return}let r=this.nearestGap(),i=[0,0,0],a=this.keys,o=(e,t)=>{i[0]+=e[0]*t,i[1]+=e[1]*t,i[2]+=e[2]*t};(a.has(`KeyW`)||a.has(`ArrowUp`))&&o(this.fwd,1),(a.has(`KeyS`)||a.has(`ArrowDown`))&&o(this.fwd,-1),(a.has(`KeyD`)||a.has(`ArrowRight`))&&o(this.right,1),(a.has(`KeyA`)||a.has(`ArrowLeft`))&&o(this.right,-1),a.has(`KeyE`)&&o(this.upv,1),a.has(`KeyQ`)&&o(this.upv,-1);let s=g(i),c=.75*r*(a.has(`ShiftLeft`)||a.has(`ShiftRight`)?3:1),l=s>0?f(i,c/s):[0,0,0],_=1-2**(-t/(s>0?.28:.42));this.vel=y(this.vel,l,_),this.offset=p(this.offset,this.vel,t);let b=.002**t,S=this.lookVel[0]*(1-b),C=this.lookVel[1]*(1-b);this.lookVel=[this.lookVel[0]*b,this.lookVel[1]*b],this.q=E(k([0,0,1],S),this.q),this.q=E(this.q,k([1,0,0],C));let T=this.right,D=Math.asin(x(T[2],-1,1));Math.abs(this.fwd[2])<.97&&(this.q=E(this.q,k([0,0,1],-D*(1-Math.exp(-t*.6))*(this.upv[2]>=0?1:-1))));let O=this.position();for(let e of n)if(e.alive){let t=this.drawnX(e),n=d(O,t),r=g(n),i=this.minDistance(e);r<i&&(O=u(t,f(n,i/Math.max(r,1e-9))))}this.offset=d(O,this.drawnX(this.anchor));let j=this.nearest();j&&this.rebase(j)}keepOut(e,t,n){let r=this.scale.drawn.get(t);if(!r)return e;let i=d(e,r.x),a=g(i),o=r.R*n;if(a>=o*1.6||a===0)return e;let s=a/o,c=s>=1.6?a:o*(1+.6*(Math.max(0,s)/1.6)**2.6667);return u(r.x,f(i,Math.max(c,a)/a))}};function _i(e){let t=e/z;return z*(Math.sqrt(t+.02)-Math.sqrt(.02))}var ea=31557600,ta=432e3,na=600,ra=class e{paused=!1;chosen=null;touched=-1e9;rate=ta;achieved=ta;ceiling=1/0;floor=0;eclipse=0;worked=[];static auto(e){let t=C(Math.log(2600),Math.log(1e6),Math.log(Math.max(e,1)));return Math.exp(b(Math.log(na),Math.log(ta),t))}update(t,n){let r=Math.min(this.chosen??e.auto(n)*(1+8*this.eclipse),this.ceiling),i=Math.min(Math.max(r,this.floor),this.ceiling),a=1-Math.exp(-t*(this.chosen!==null||this.ceiling<this.rate?9:2.6));this.rate=Math.exp(b(Math.log(this.rate),Math.log(x(i,1,ea)),a))}step(e){return this.paused?0:this.rate*e/1e3}report(e,t){if(this.paused)return;this.worked.push({real:e,sim:t*1e3}),this.worked.length>24&&this.worked.shift();let n=0,r=0;for(let e of this.worked)n+=e.real,r+=e.sim;n>0&&(this.achieved=r/n)}},ia=4,aa=class{app;left=null;p={x:innerWidth/2,y:innerHeight/2,dx:0,dy:0,startX:0,startY:0,moved:!1,shift:!1,alt:!1,ctrl:!1};button=-1;claimed=!1;lastClick={t:0,x:0,y:0};onKey=null;overScene=!0;constructor(e,t){this.app=e;let n=e=>{this.p.dx=e.clientX-this.p.x,this.p.dy=e.clientY-this.p.y,this.p.x=e.clientX,this.p.y=e.clientY,this.p.shift=e.shiftKey,this.p.alt=e.altKey,this.p.ctrl=e.ctrlKey};t.addEventListener(`contextmenu`,e=>e.preventDefault()),t.addEventListener(`pointerdown`,e=>{n(e),this.button>=0||(t.setPointerCapture(e.pointerId),this.button=e.button,this.p.startX=e.clientX,this.p.startY=e.clientY,this.p.moved=!1,this.claimed=!1,document.activeElement?.blur?.(),e.button===0&&(this.claimed=this.left?.down?.(this.p)??!1),e.preventDefault())}),t.addEventListener(`pointermove`,e=>{n(e),this.button<0?this.left?.hover?.(this.p):(!this.p.moved&&Math.hypot(this.p.x-this.p.startX,this.p.y-this.p.startY)>ia&&(this.p.moved=!0),this.button===0&&this.claimed?this.left?.move?.(this.p):this.p.moved&&(this.button===0||this.button===2||this.button===1)&&this.app.cam.orbitBy(this.p.dx,this.p.dy))}),t.addEventListener(`pointerup`,e=>{if(this.button!==e.button)return;n(e);let t=this.button;if(this.button=-1,t===0&&this.claimed?this.left?.up?.(this.p):t===0&&!this.p.moved&&this.app.click(this.p.x,this.p.y),t===0&&!this.p.moved){let e=performance.now(),t=this.lastClick;e-t.t<340&&Math.hypot(t.x-this.p.x,t.y-this.p.y)<8?(this.left?.double?.(this.p),this.lastClick.t=0):this.lastClick={t:e,x:this.p.x,y:this.p.y}}this.claimed=!1}),t.addEventListener(`pointercancel`,()=>{this.claimed&&this.left?.cancel?.(),this.button=-1,this.claimed=!1}),t.addEventListener(`pointerenter`,()=>{this.overScene=!0}),t.addEventListener(`pointerleave`,()=>{this.overScene=!1}),t.addEventListener(`wheel`,e=>{n(e),e.preventDefault();let t=e.deltaMode===1?32:e.deltaMode===2?400:1;this.app.cam.zoomBy(e.deltaY*t)},{passive:!1}),addEventListener(`keydown`,t=>{this.p.shift=t.shiftKey,this.p.alt=t.altKey,this.p.ctrl=t.ctrlKey,t.ctrlKey||t.metaKey||t.target?.tagName===`INPUT`||(this.onKey?.(t.code,t)?t.preventDefault():(t.altKey&&t.preventDefault(),e.cam.keys.add(t.code)))}),addEventListener(`keyup`,t=>{this.p.shift=t.shiftKey,this.p.alt=t.altKey,this.p.ctrl=t.ctrlKey,e.cam.keys.delete(t.code)}),addEventListener(`blur`,()=>e.cam.keys.clear()),addEventListener(`click`,e=>{e.detail>0&&document.activeElement?.blur?.()})}get dragging(){return this.button>=0}get holding(){return this.button===0&&this.claimed}},oa=class{app;t=0;active=!0;rise=6.4;total=13.2;pulled=!1;constructor(e){this.app=e;let t=e.world.byId(`earth`);e.cam.anchor=t,e.cam.mode=`script`,e.cam.isOverview=!1,this.place(0),e.scene.exposure=3.4,e.clock.rate=90}place(e){let{app:t}=this,n=t.world.byId(`earth`),r=t.world.byId(`sun`);this.t+=e;let i=v(d(r.pos,n.pos)),a=v(h(v(n.omega),i)),o=v(h(i,a)),s=Math.asin(1/1.62),c=C(0,this.rise+1.2,this.t),l=s-5.2*w+c*9.4*w,m=17*w,g=v(u(f(a,-Math.cos(m)),f(o,Math.sin(m)))),_=v(u(f(i,Math.cos(l)),f(g,Math.sin(l)))),y=f(_,-1.62*n.radius);t.cam.offset=y;let b=f(_,-1),x=v(p(i,b,-(i[0]*b[0]+i[1]*b[1]+i[2]*b[2]))),S=Math.PI/2-s-w+5*w,T=v(u(f(x,Math.cos(S)),f(b,-Math.sin(S))));T=A(k(b,11*w),T),t.cam.q=gi.lookAt(T,A(k(T,-5*w),b)),t.cam.up=b}pull(e){let{app:t}=this,{cam:n,scale:r}=t,i=t.world.byId(`earth`),a=t.world.byId(`sun`),o=r.drawn.get(i).x,s=r.drawn.get(a).x;if(!this.pulled){this.pulled=!0,this.u0=v(n.offset),this.r0=g(n.offset),this.q0=[...n.q];let e=d(i.pos,a.pos);this.az=Math.atan2(e[1],e[0])-.42}this.t+=e;let c=Math.min(1,(this.t-this.rise)/(this.total-this.rise)),l=c*c*c*(c*(c*6-15)+10),p=n.overviewDistance(this.az),m=u(s,[Math.cos(this.az)*Math.cos(hi)*p,Math.sin(this.az)*Math.cos(hi)*p,Math.sin(hi)*p]),h=v(d(s,o)),_=[0,0,1],y=v(u(f(h,-1),f(_,.115))),b=d(m,o),x=v(b),S=g(b),w=1-l;n.offset=f(v(u(u(f(this.u0,w*w*w),f(y,3.4*l*w)),f(x,l*l*l))),Math.exp(Math.log(this.r0)*(1-l)+Math.log(S)*l));let T=u(o,n.offset),E=v(d(o,T)),D=v(d(s,T)),O=v(u(f(E,.42*(1-C(.35,.85,l))),D));n.q=M(this.q0,gi.lookAt(O,_),C(0,.34,c)),c>=1&&(n.rebase(a),n.offset=d(m,s),n.up=_,n.mode=`orbit`,n.isOverview=!0,this.end(!1))}u0=[1,0,0];r0=1;q0=[0,0,0,1];az=0;update(e){this.active&&(this.t<this.rise?this.place(e):this.pull(e))}end(e){if(!this.active)return;this.active=!1;let{app:t}=this;if(e){let e=t.world.byId(`earth`),n=t.world.byId(`sun`),r=d(e.pos,n.pos);t.cam.mode=`orbit`,t.cam.flyOverview(1.7,Math.atan2(r[1],r[0])-.42)}t.ui.setChrome(!0)}};function sa(e,t){for(let n of e)if(t<=n.to)return n;return e[e.length-1]}function ca(e,t){let n=e.mantle+(e.core-e.mantle)*(1-t)**1.3,r=Math.min(1,Math.max(0,(1-t)/.05));return e.surface+(n-e.surface)*r*r*(3-2*r)}function la(e,t,n){if(n.every(e=>e.mat===I.Gas))return 1;let r=e/(4/3*Math.PI*t**3),i=2*Math.PI/3*F*r*r*t*t,a=Math.min(...n.map(e=>ee[e.mat].K));return Math.min(1,Math.max(.01,15*i/a))}function ua(e,t,n,r,i=la(e,t,n)){let a=t/200,o=new Float64Array(201),s=new Float64Array(201).fill(1),c=new Float64Array(201),l=new Float64Array(201),u=e/(4/3*Math.PI*t**3),d=n.every(e=>e.mat===I.Gas);for(let e=0;e<=200;e++)l[e]=d?r.surface+(r.core-r.surface)*(1-e/200)**1.6:ca(r,e/200);if(d){let e=u*Math.PI*Math.PI/3;for(let t=0;t<=200;t++){let n=Math.PI*t/200;s[t]=t===0?1:Math.max(.002,Math.sin(n)/n),o[t]=e*s[t]}let n=4*F*e*e*t*t/Math.PI;for(let e=0;e<=200;e++)c[e]=.5*n*s[e]*s[e];return g(o,s,c,l,n)}let f=1,p=i,m=l.slice(),h=new Float64Array(201);for(let t=0;t<60;t++){for(let e=0;e<12;e++){for(let e=0;e<=200;e++)o[e]=ee[sa(n,e/200).mat].rho0*f*s[e];h[0]=0;for(let e=1;e<=200;e++){let t=(e-.5)*a;h[e]=h[e-1]+4*Math.PI*t*t*a*.5*(o[e]+o[e-1])}c[200]=0;for(let e=199;e>=0;e--){let t=(e+.5)*a;c[e]=c[e+1]+F*.5*(h[e]+h[e+1])/(t*t)*.5*(o[e]+o[e+1])*a}for(let e=0;e<=200;e++){let t=ee[sa(n,e/200).mat],r=c[e]-t.gamma*Math.min(1,p)*o[e]*t.cv*l[e],i=Math.max(.3,1+4*r/(t.K*p))**.25;s[e]+=.6*(i-s[e]),t.Tm>0&&t.id!==I.Lava&&(l[e]=Math.min(m[e],.7*t.Tm*(1+4.5*Math.max(0,s[e]-1))))}}s[0]>1.72&&(p*=(s[0]/1.7)**3);let t=e/h[200];if(f*=t**.8,Math.abs(t-1)<1e-4&&s[0]<=1.73)break}return g(o,s,c,l,p);function g(r,i,o,s,c){let l=0,u=0;for(let e=1;e<=200;e++){let t=(e-.5)*a,n=4*Math.PI*t*t*a*.5*(r[e]+r[e-1]);u+=F*l*n/t,l+=n}return{mass:e,radius:t,rho:r,eta:i,P:o,T:s,layers:n,Kscale:c,binding:u}}}function da(e,t){let n=Math.min(200,Math.max(0,t*200)),r=Math.min(199,Math.floor(n));return e[r]+(e[r+1]-e[r])*(n-r)}var fa=2.25,pa={6144:1.087,12288:1.074,24576:1.0628,49152:1.0538,73728:1.0499},ma=new Map;function ha(e,t=`ball`){let n=ma.get(t+e);return n||(n=fetch(`./data/${t}-${e}.bin`).then(e=>e.arrayBuffer()).then(t=>{let n=new Int16Array(t),r=new Uint16Array(t),i=new Float32Array(e*3),a=new Float32Array(e);for(let t=0;t<e;t++){for(let e=0;e<3;e++)i[t*3+e]=n[t*4+e]/32767;a[t]=r[t*4+3]/65535*4}return{n:e,pos:i,g:a,spacing:Math.cbrt(4*Math.PI/3/e)}}),ma.set(t+e,n)),n}var ga=0xffffffff,_a=e=>e>6e4?72:e>4e4?64:e>2e4?52:e>1e4?40:32,eo=[[0,1,0,0,0,1,1,0,0],[0,-1,0,0,0,1,-1,0,0],[-1,0,0,0,0,1,0,1,0],[1,0,0,0,0,1,0,-1,0],[0,1,0,-1,0,0,0,0,1],[0,1,0,1,0,0,0,0,-1]];function to(e){let t=_a(e.n),n=t+1,r=6*n*n,i=new Uint32Array(r*28).fill(ga),a=e.spacing,o=2.6*a,s=o,c=Math.ceil(2.2/s)+1,l=e=>Math.min(c-1,Math.max(0,Math.floor((e+1.1)/s))),u=new Int32Array(c*c*c).fill(-1),d=new Int32Array(e.n).fill(-1);for(let t=0;t<e.n;t++){let n=e.pos[t*3],r=e.pos[t*3+1],i=e.pos[t*3+2];if(n*n+r*r+i*i<(1-3.2*a)**2)continue;let o=l(n)+c*(l(r)+c*l(i));d[t]=u[o],u[o]=t}let f=new Float64Array(28),p=new Int32Array(28),m=0;for(let r=0;r<6;r++)for(let a=0;a<n;a++)for(let s=0;s<n;s++,m++){let n=Math.tan((s/t*2-1)*(Math.PI/4)),h=Math.tan((a/t*2-1)*(Math.PI/4)),g=eo[r],_=g[0]*n+g[3]*h+g[6],v=g[1]*n+g[4]*h+g[7],y=g[2]*n+g[5]*h+g[8],b=Math.hypot(_,v,y);_/=b,v/=b,y/=b;let x=0,S=l(_),C=l(v),w=l(y);for(let t=Math.max(0,w-1);t<=Math.min(c-1,w+1);t++)for(let n=Math.max(0,C-1);n<=Math.min(c-1,C+1);n++)for(let r=Math.max(0,S-1);r<=Math.min(c-1,S+1);r++)for(let i=u[r+c*(n+c*t)];i>=0;i=d[i]){let t=e.pos[i*3]-_,n=e.pos[i*3+1]-v,r=e.pos[i*3+2]-y,a=t*t+n*n+r*r;if(a>o*o||x===28&&a>=f[x-1])continue;let s=x<28?x++:x-1;for(;s>0&&f[s-1]>a;)f[s]=f[s-1],p[s]=p[s-1],s--;f[s]=a,p[s]=i}for(let e=0;e<x;e++)i[m*28+e]=p[e]}return{grid:t,verts:r,index:i}}var no=2048,ro=`
const M_ROCK = 0u; const M_IRON = 1u; const M_ICE = 2u; const M_GAS = 3u; const M_LAVA = 4u;
// Grueneisen coefficient, cohesion energy (MJ/kg), heat capacity (MJ/kg per 1000 K), melting point (1000 K)
const MAT_G  = array<f32, 5>(1.0, 1.5, 0.9, 0.5, 1.0);
const MAT_EV = array<f32, 5>(11.0, 8.0, 2.8, 0.0, 11.0);
const MAT_CV = array<f32, 5>(1.1, 0.6, 2.4, 11.0, 1.1);
const MAT_TM = array<f32, 5>(1.65, 1.85, 0.273, 0.0, 1.35);
const MAT_K  = array<f32, 5>(0.135, 0.165, 0.0095, 0.01, 0.12);
// Elastic modulus of intact matter, TPa: negligible for planets, enough to hold a small irregular body
const MAT_E  = array<f32, 5>(0.0050, 0.0070, 0.0005, 0.0, 0.0);
fn matId(bits: u32) -> u32 { return bits & 7u; }
fn slotOf(bits: u32) -> u32 { return (bits >> 4u) & 63u; }
// Melting point in 1000 K. It climbs with compression, so a deep hot mantle is solid until something opens it.
/** Far above boiling, light carries heat away with the third power of temperature: plasma does not stay plasma for long. */
fn glare(T: f32) -> f32 { let x = clamp(T / 9.0, 1.0, 12.0); return x * x * x; }
fn meltT(mat: u32, eta: f32) -> f32 { return MAT_TM[mat] * (1.0 + 4.5 * max(0.0, eta - 1.0)); }
`,H=`
struct Params {
  n: u32, nLeaf: u32, nRoot: u32, nExt: u32,
  dt: f32, tSub: f32, G: f32, openInv: f32,
  alpha: f32, beta: f32, solidVisc: f32, bond: f32,
  cool: f32, damp: f32, frame: u32, skin: f32,
};
struct Domain { leaf0: u32, leaf1: u32, ext0: u32, ext1: u32, center: vec3f, scale: f32, acc: vec3f, pad: f32 };
struct Ext { pos: vec3f, gm: f32, vel: vec3f, radius: f32, acc: vec3f, kind: f32 };
struct Slot { center: vec3f, fresh: f32, vel: vec3f, radius: f32, omega: vec3f, base: u32, qHold: vec4f };
struct World {
  dom: array<Domain, 8>,
  rootDom: array<vec4u, 32>,
  ext: array<Ext, 192>,
  slots: array<Slot, 64>,
};
const LMAX: u32 = 4u;
const CAP: u32 = 128u;
override LEAVES: u32 = 16384u; // capacity, fixes node level offsets
fn levelBase(l: u32) -> u32 { return ((LEAVES - (LEAVES >> (2u * l))) * 4u) / 3u; } // level offsets in the node array
fn qrot(q: vec4f, v: vec3f) -> vec3f { let t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
const WN: f32 = 3.34225380; // 21 / (2 pi), Wendland C2 normalisation
`,io=`
const CK_DT = 0u; const CK_T = 1u; const CK_WALK = 2u; const CK_STEPS = 3u; const CK_LAST = 4u; const CK_LIMIT = 5u; const CK_RATE = 6u;
fn ck(k: u32) -> f32 { return bitcast<f32>(atomicLoad(&react[LEAVES * 32u + k])); }
fn ckSet(k: u32, v: f32) { atomicStore(&react[LEAVES * 32u + k], bitcast<i32>(v)); }
`,ao=`
struct Eos { p: f32, pth: f32, c: f32 };
// Cold Murnaghan curve + thermal pressure; above the cohesion energy, expanded matter behaves as vapour.
fn eos(mat: u32, eta: f32, u: f32, K: f32, rho0: f32) -> Eos {
  var o: Eos;
  if (mat == M_GAS) {
    let th = 0.5 * rho0 * eta * u;
    o.p = 0.5 * K * eta * eta + th;
    o.pth = th;
    o.c = sqrt(K * eta / rho0 + 0.75 * u);
    return o;
  }
  let e2 = eta * eta;
  let cold = 0.25 * K * (e2 * e2 - 1.0);
  // small worlds are computed softer than they are (their sound is far faster than anything they do); heat pushes in proportion
  let th = MAT_G[mat] * rho0 * eta * u * min(1.0, K / MAT_K[mat]);
  let vap = 0.55 * rho0 * eta * max(0.0, u - MAT_EV[mat]);
  let dense = cold + th;
  if (dense >= vap) { o.p = max(dense, 0.0); o.pth = select(0.0, th, dense > 0.0); }
  else { o.p = vap; o.pth = vap; }
  o.c = sqrt(K * e2 * eta / rho0 + 1.2 * MAT_G[mat] * u + 0.01);
  return o;
}
`,oo=`
fn spread10(v: u32) -> u32 {
  var x = v & 1023u;
  x = (x | (x << 16u)) & 0x030000FFu;
  x = (x | (x << 8u)) & 0x0300F00Fu;
  x = (x | (x << 4u)) & 0x030C30C3u;
  x = (x | (x << 2u)) & 0x09249249u;
  return x;
}
// Skilling's transposed-axes construction, 10 bits per axis.
fn hilbert30(p: vec3u) -> u32 {
  var x = p;
  var q = 512u;
  loop {
    if (q <= 1u) { break; }
    let m = q - 1u;
    if ((x.x & q) != 0u) { x.x ^= m; }
    if ((x.y & q) != 0u) { x.x ^= m; } else { let t = (x.x ^ x.y) & m; x.x ^= t; x.y ^= t; }
    if ((x.z & q) != 0u) { x.x ^= m; } else { let t = (x.x ^ x.z) & m; x.x ^= t; x.z ^= t; }
    q = q >> 1u;
  }
  x.y ^= x.x; x.z ^= x.y;
  var t = 0u;
  q = 512u;
  loop { if (q <= 1u) { break; } if ((x.z & q) != 0u) { t ^= q - 1u; } q = q >> 1u; }
  x = x ^ vec3u(t);
  return (spread10(x.x) << 2u) | (spread10(x.y) << 1u) | spread10(x.z);
}
const ASINH_MAX: f32 = 9.9034876; // asinh(1e4)
fn axisCoord(p: vec3f, dom: Domain) -> vec3f {
  let q = (p - dom.center) / dom.scale;
  return clamp(asinh(q) / ASINH_MAX * 0.5 + 0.5, vec3f(0.0), vec3f(0.99999)) * 256.0;
}
`,so=H+oo+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> idPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> W: World;
@group(0) @binding(3) var<storage, read_write> hist: array<atomic<u32>>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x;
  if (i >= P.n) { return; }
  let p = idPos[i];
  if (p.w <= 0.0) { return; }
  let r = i / ${no}u;
  let d = W.rootDom[r / 4u][r % 4u];
  let b = vec3u(axisCoord(p.xyz, W.dom[d]));
  let o = d * 768u;
  atomicAdd(&hist[o + b.x], 1u);
  atomicAdd(&hist[o + 256u + b.y], 1u);
  atomicAdd(&hist[o + 512u + b.z], 1u);
}
`,co=`
@group(0) @binding(0) var<storage, read_write> hist: array<atomic<u32>>;
@group(0) @binding(1) var<storage, read_write> cdf: array<f32>;
var<workgroup> h: array<u32, 256>;
var<workgroup> c: array<f32, 257>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  let o = w.x * 256u;
  h[l] = atomicExchange(&hist[o + l], 0u);
  workgroupBarrier();
  if (l == 0u) {
    var s = 0u;
    for (var i = 0u; i < 256u; i++) { c[i] = f32(s); s += h[i]; }
    c[256] = f32(s);
  }
  workgroupBarrier();
  let total = max(1.0, c[256]);
  // Mostly equalised, with a uniform share so empty stretches still order correctly.
  let oc = w.x * 257u;
  cdf[oc + l] = 0.92 * c[l] / total + 0.08 * f32(l) / 256.0;
  if (l == 255u) { cdf[oc + 256u] = 1.0; }
}
`,lo=H+oo+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> idPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> W: World;
@group(0) @binding(3) var<storage, read> cdf: array<f32>;
@group(0) @binding(4) var<storage, read_write> keys: array<u32>;
@group(0) @binding(5) var<storage, read_write> vals: array<u32>;
fn eq(o: u32, s: f32) -> u32 {
  let b = u32(s);
  let a = cdf[o + b];
  let e = cdf[o + b + 1u];
  return u32(clamp(mix(a, e, s - f32(b)), 0.0, 0.99999) * 1024.0);
}
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x;
  if (i >= P.n) { return; }
  let p = idPos[i];
  let r = i / ${no}u;
  let d = W.rootDom[r / 4u][r % 4u];
  vals[i] = i;
  if (p.w <= 0.0) { keys[i] = (d << 29u) | 0x1FFFFFFFu; return; }
  let s = axisCoord(p.xyz, W.dom[d]);
  let o = d * 771u;
  let c = vec3u(eq(o, s.x), eq(o + 257u, s.y), eq(o + 514u, s.z));
  keys[i] = (d << 29u) | min(hilbert30(c) >> 1u, 0x1FFFFFFEu);
}
`,uo=`
struct S { n: u32, tiles: u32, shift: u32, pad: u32 };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read> keys: array<u32>;
@group(0) @binding(2) var<storage, read_write> hist: array<u32>;
var<workgroup> bins: array<atomic<u32>, 256>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  let i = w.x * 256u + l;
  atomicStore(&bins[l], 0u);
  workgroupBarrier();
  if (i < U.n) { atomicAdd(&bins[(keys[i] >> U.shift) & 255u], 1u); }
  workgroupBarrier();
  hist[l * U.tiles + w.x] = atomicLoad(&bins[l]);
}
`,fo=`
struct S { n: u32, tiles: u32, shift: u32, pad: u32 };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read> hist: array<u32>;
@group(0) @binding(2) var<storage, read_write> sums: array<u32>;
var<workgroup> v: array<u32, 256>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  let i = w.x * 256u + l;
  v[l] = select(0u, hist[i], i < U.tiles * 256u);
  workgroupBarrier();
  if (l == 0u) { var s = 0u; for (var k = 0u; k < 256u; k++) { s += v[k]; } sums[w.x] = s; }
}
`,po=`
struct S { n: u32, tiles: u32, shift: u32, pad: u32 };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read_write> sums: array<u32>;
var<workgroup> v: array<u32, 1024>;
@compute @workgroup_size(256)
fn main(@builtin(local_invocation_index) l: u32) {
  let blocks = U.tiles;
  for (var k = l; k < min(blocks, 1024u); k += 256u) { v[k] = sums[k]; }
  workgroupBarrier();
  if (l == 0u) { var s = 0u; for (var k = 0u; k < min(blocks, 1024u); k++) { let t = v[k]; v[k] = s; s += t; } }
  workgroupBarrier();
  for (var k = l; k < min(blocks, 1024u); k += 256u) { sums[k] = v[k]; }
}
`,mo=`
struct S { n: u32, tiles: u32, shift: u32, pad: u32 };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read_write> hist: array<u32>;
@group(0) @binding(2) var<storage, read> sums: array<u32>;
var<workgroup> v: array<u32, 256>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  let i = w.x * 256u + l;
  v[l] = hist[i];
  workgroupBarrier();
  if (l == 0u) { var s = sums[w.x]; for (var k = 0u; k < 256u; k++) { let t = v[k]; v[k] = s; s += t; } }
  workgroupBarrier();
  hist[i] = v[l];
}
`,ho=`
struct S { n: u32, tiles: u32, shift: u32, pad: u32 };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read> keysIn: array<u32>;
@group(0) @binding(2) var<storage, read> valsIn: array<u32>;
@group(0) @binding(3) var<storage, read> hist: array<u32>;
@group(0) @binding(4) var<storage, read_write> keysOut: array<u32>;
@group(0) @binding(5) var<storage, read_write> valsOut: array<u32>;
var<workgroup> packed: array<atomic<u32>, 64>;
fn countEq(w: u32, pat: u32) -> u32 {
  let x = w ^ pat;
  let t = ((x & 0x7f7f7f7fu) + 0x7f7f7f7fu) | x;
  return countOneBits(~t & 0x80808080u);
}
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  let i = w.x * 256u + l;
  if (l < 64u) { atomicStore(&packed[l], 0u); }
  workgroupBarrier();
  let live = i < U.n;
  var k = 0u;
  if (live) { k = keysIn[i]; }
  let d = select(255u, (k >> U.shift) & 255u, live);
  atomicOr(&packed[l >> 2u], d << ((l & 3u) * 8u));
  workgroupBarrier();
  if (!live) { return; }
  let pat = d * 0x01010101u;
  var rank = 0u;
  let full = l >> 2u;
  for (var t = 0u; t < full; t++) { rank += countEq(atomicLoad(&packed[t]), pat); }
  let rem = l & 3u;
  if (rem > 0u) {
    let part = atomicLoad(&packed[full]);
    for (var t = 0u; t < rem; t++) { if (((part >> (t * 8u)) & 255u) == d) { rank += 1u; } }
  }
  let o = hist[d * U.tiles + w.x] + rank;
  keysOut[o] = k;
  valsOut[o] = valsIn[i];
}
`,go=H+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> order: array<u32>;
@group(0) @binding(2) var<storage, read> idPos: array<vec4f>;
@group(0) @binding(3) var<storage, read> idVel: array<vec4f>;
@group(0) @binding(4) var<storage, read> idMat: array<vec4u>;
@group(0) @binding(5) var<storage, read> idHold: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> sPos: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> sVel: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> sMat: array<vec4u>;
@group(0) @binding(9) var<storage, read_write> sHold: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let s = g.x;
  if (s >= P.n) { return; }
  let i = order[s];
  sPos[s] = idPos[i];
  sVel[s] = idVel[i];
  sMat[s] = idMat[i];
  sHold[s] = idHold[i];
}
`,_o=H+ro+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> order: array<u32>;
@group(0) @binding(2) var<storage, read> idSurf: array<vec4f>;
@group(0) @binding(3) var<storage, read> idRef: array<vec4u>;
@group(0) @binding(4) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(5) var<storage, read> sHold: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> sFar: array<vec4u>;
@group(0) @binding(7) var<storage, read_write> sRef: array<vec4u>;
@group(0) @binding(8) var<storage, read_write> sVel: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let s = g.x;
  if (s >= P.n) { return; }
  let i = order[s];
  let eta = idSurf[i].w;
  sRef[s] = idRef[i];
  sFar[s * 2u] = vec4u(0u, 0u, 0u, 0u);
  // Kernels shrink with compression so the neighbour count stays put (hold.z is the size in the calm body).
  let H0 = sHold[s].z;
  if (H0 > 0.0 && eta > 0.0 && matId(sMat[s].w) != M_GAS) {
    sVel[s].w = clamp(2.25 * pow(bitcast<f32>(sMat[s].x) / eta, 1.0 / 3.0), 0.55 * H0, H0);
  }
}
`,es=H+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> order: array<u32>;
@group(0) @binding(2) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(3) var<storage, read> sVel: array<vec4f>;
@group(0) @binding(4) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(5) var<storage, read> sHold: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> idPos: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> idVel: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> idMat: array<vec4u>;
@group(0) @binding(9) var<storage, read_write> idHold: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let s = g.x;
  if (s >= P.n) { return; }
  let i = order[s];
  idPos[i] = sPos[s];
  idVel[i] = sVel[s];
  idMat[i] = sMat[s];
  idHold[i] = sHold[s];
}
`,ts=H+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> order: array<u32>;
@group(0) @binding(2) var<storage, read> sNrm: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> idSurf: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let s = g.x;
  if (s >= P.n) { return; }
  // xyz: outward colour-field gradient (length ~1 at a free surface), w: relative density
  let prev = idSurf[order[s]];
  let now = sNrm[s];
  idSurf[order[s]] = select(mix(prev, now, 0.35), now, P.frame < 2u || prev.w == 0.0);
}
`,ns=H+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> order: array<u32>;
@group(0) @binding(2) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(3) var<storage, read> sNrm: array<vec4f>;
@group(0) @binding(4) var<storage, read> sRef: array<vec4u>;
@group(0) @binding(5) var<storage, read> nbr: array<u32>;
@group(0) @binding(6) var<storage, read> W: World;
@group(0) @binding(7) var<storage, read_write> idKin: array<vec4u>;
fn score(a: u32, b: u32) -> u32 { var x = (a ^ (b * 2654435769u)) * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; return ((x >> 22u) ^ x) | 1u; }
fn nameOf(w: u32) -> u32 { return W.slots[(w >> 4u) & 63u].base + (w >> 10u); }
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let s = g.x; if (s >= P.n) { return; } let i = order[s]; if (sPos[s].w <= 0.0 || sNrm[s].w > 0.66) { idKin[i] = vec4u(0xFFFFFFFFu); return; }
  let me = nameOf(sRef[s].w); let base = s * CAP; let n = nbr[base]; var best = vec3u(0u); var who = vec3u(0xFFFFFFFFu);
  for (var k = 1u; k <= n; k++) {
    let j = nbr[base + k] & 0x7FFFFFFFu; if (j == s || sPos[j].w <= 0.0) { continue; } let o = nameOf(sRef[j].w); let c = score(me, o);
    if (c > best.x) { best = vec3u(c, best.xy); who = vec3u(o, who.xy); } else if (c > best.y) { best = vec3u(best.x, c, best.y); who = vec3u(who.x, o, who.y); } else if (c > best.z) { best.z = c; who.z = o; }
  }
  idKin[i] = vec4u(who, n);
}
`,rs=H+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> sVel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> nodes: array<vec4u>;
// node = (centre of mass, m) (box extents below/above it as half floats per axis, H_max) (Qxx, Qyy, Qxy, Qxz) (Qyz, mean velocity)
struct Node { a: vec4f, lo: vec3f, hi: vec3f, H: f32, q: vec4f, qv: vec4f };
var<workgroup> cur: array<Node, 64>;
var<workgroup> leaf4: array<Node, 256>;
fn put(level: u32, k: u32, n: Node) {
  let o = (levelBase(level) + k) * 4u;
  let lo = min(n.lo * 1.002 + 1e-6, vec3f(60000.0)); let hi = min(n.hi * 1.002 + 1e-6, vec3f(60000.0));
  nodes[o] = bitcast<vec4u>(n.a);
  nodes[o + 1u] = vec4u(pack2x16float(vec2f(lo.x, hi.x)), pack2x16float(vec2f(lo.y, hi.y)), pack2x16float(vec2f(lo.z, hi.z)), bitcast<u32>(n.H));
  nodes[o + 2u] = bitcast<vec4u>(n.q);
  nodes[o + 3u] = bitcast<vec4u>(n.qv);
}
fn quad(n: ptr<function, Node>, m: f32, d: vec3f) {
  let r2 = dot(d, d);
  (*n).q += m * vec4f(3.0 * d.x * d.x - r2, 3.0 * d.y * d.y - r2, 3.0 * d.x * d.y, 3.0 * d.x * d.z);
  (*n).qv.x += m * 3.0 * d.y * d.z;
}
fn merge(c: array<Node, 4>) -> Node {
  var n: Node;
  var m = 0.0; var ref0 = vec3f(0.0); var got = false;
  for (var k = 0u; k < 4u; k++) { if (c[k].a.w > 0.0) { if (!got) { ref0 = c[k].a.xyz; got = true; } m += c[k].a.w; } }
  if (!got) { n.a = vec4f(vec3f(1e15), 0.0); return n; }
  var s = vec3f(0.0); var v = vec3f(0.0);
  for (var k = 0u; k < 4u; k++) { if (c[k].a.w > 0.0) { s += c[k].a.w * (c[k].a.xyz - ref0); v += c[k].a.w * c[k].qv.yzw; n.H = max(n.H, c[k].H); } }
  let com = ref0 + s / m;
  n.a = vec4f(com, m);
  n.qv = vec4f(0.0, v / m);
  for (var k = 0u; k < 4u; k++) {
    if (c[k].a.w > 0.0) {
      let d = c[k].a.xyz - com;
      n.lo = max(n.lo, c[k].lo - d); n.hi = max(n.hi, c[k].hi + d);
      n.q += c[k].q; n.qv.x += c[k].qv.x;
      quad(&n, c[k].a.w, d);
    }
  }
  return n;
}
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  {
    let base = (w.x * 256u + l) * 8u;
    var n: Node;
    var m = 0.0; var s = vec3f(0.0); var v = vec3f(0.0);
    let ref0 = sPos[base].xyz;
    for (var k = 0u; k < 8u; k++) {
      let p = sPos[base + k];
      if (p.w > 0.0) { let q = sVel[base + k]; m += p.w; s += p.w * (p.xyz - ref0); v += p.w * q.xyz; n.H = max(n.H, q.w); }
    }
    if (m > 0.0) {
      let com = ref0 + s / m;
      n.a = vec4f(com, m); n.qv = vec4f(0.0, v / m);
      for (var k = 0u; k < 8u; k++) {
        let p = sPos[base + k];
        if (p.w > 0.0) { let d = p.xyz - com; n.lo = max(n.lo, -d); n.hi = max(n.hi, d); quad(&n, p.w, d); }
      }
    } else { n.a = vec4f(vec3f(1e15), 0.0); }
    put(0u, w.x * 256u + l, n);
    leaf4[l] = n;
  }
  workgroupBarrier();
  if (l < 64u) { let n = merge(array<Node, 4>(leaf4[l * 4u], leaf4[l * 4u + 1u], leaf4[l * 4u + 2u], leaf4[l * 4u + 3u])); put(1u, w.x * 64u + l, n); cur[l] = n; }
  // three more reductions; reads and writes of the shared array are kept apart by barriers
  var count = 16u;
  for (var level = 2u; level <= 4u; level++) {
    workgroupBarrier();
    var n: Node;
    if (l < count) { n = merge(array<Node, 4>(cur[l * 4u], cur[l * 4u + 1u], cur[l * 4u + 2u], cur[l * 4u + 3u])); }
    workgroupBarrier();
    if (l < count) { put(level, (w.x << (2u * (4u - level))) + l, n); cur[l] = n; }
    count = count / 4u;
  }
}
`,is=H+ro+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> sVel: array<vec4f>;
@group(0) @binding(3) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(4) var<storage, read> nodes: array<vec4u>;
@group(0) @binding(5) var<storage, read> W: World;
@group(0) @binding(6) var<storage, read_write> nbr: array<u32>;
// two entries per particle: gravity + density from much smaller neighbours; its rate of change + closing speed / H
@group(0) @binding(7) var<storage, read_write> sFar: array<vec4u>;
const LIST = 48u;
var<workgroup> leaves: array<u32, 3072>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u, @builtin(local_invocation_index) lane: u32) {
  let i = gid.x;
  if (i >= P.n) { return; }
  let pi = sPos[i];
  let base = i * CAP;
  if (pi.w <= 0.0) { nbr[base] = 0u; sFar[i * 2u] = vec4u(0u); sFar[i * 2u + 1u] = vec4u(0u); return; }
  let vi = sVel[i];
  let Hi = vi.w;
  let gasI = matId(sMat[i].w) == M_GAS;
  let grow = 1.0 + P.skin;
  let root = i / ${no}u;
  let dom = W.rootDom[root / 4u][root % 4u];
  let end = W.dom[dom].leaf1;
  var c = W.dom[dom].leaf0;
  var l = LMAX;
  var g = vec3f(0.0);
  var jk = vec3f(0.0);
  var closing = 0.0;
  var small = vec2f(0.0); // own phase, other phase
  var cnt = 0u;
  let lo = lane * LIST;
  loop {
    var nl = 0u;
    loop {
      if (c >= end || nl >= LIST) { break; }
      let o = (levelBase(l) + (c >> (2u * l))) * 4u;
      let a = bitcast<vec4f>(nodes[o]);
      let b = nodes[o + 1u];
      let d = a.xyz - pi.xyz;
      let d2 = dot(d, d);
      // distance to the node's box decides whether it can hold neighbours; its size decides whether an expansion will do
      let bx = unpack2x16float(b.x); let by = unpack2x16float(b.y); let bz = unpack2x16float(b.z);
      let lo3 = vec3f(bx.x, by.x, bz.x); let hi3 = vec3f(bx.y, by.y, bz.y);
      let gap = max(vec3f(0.0), max(-d - hi3, d - lo3));
      let reach = max(Hi, bitcast<f32>(b.w)) * grow;
      let half = 0.5 * (lo3 + hi3);
      let far = dot(half, half) * P.openInv < d2 && dot(gap, gap) > reach * reach;
      if (far) {
        let q = bitcast<vec4f>(nodes[o + 2u]);
        let r = bitcast<vec4f>(nodes[o + 3u]);
        let inv2 = 1.0 / d2;
        let inv = sqrt(inv2);
        let inv3 = inv * inv2;
        let inv5 = inv3 * inv2;
        let Qd = vec3f(q.x * d.x + q.z * d.y + q.w * d.z,
                       q.z * d.x + q.y * d.y + r.x * d.z,
                       q.w * d.x + r.x * d.y - (q.x + q.y) * d.z);
        g += d * (a.w * inv3 + 2.5 * dot(d, Qd) * inv5 * inv2) - Qd * inv5;
        let dv = r.yzw - vi.xyz;
        jk += (dv - d * (3.0 * dot(d, dv) * inv2)) * (a.w * inv3);
      } else if (l == 0u) {
        leaves[lo + nl] = c;
        nl += 1u;
      }
      if (far || l == 0u) { c += 1u << (2u * l); l = min(LMAX, countTrailingZeros(c) >> 1u); } else { l -= 1u; }
    }
    if (nl == 0u) { break; }
    for (var t = 0u; t < nl; t++) {
      let leaf = leaves[lo + t];
      let a = bitcast<vec4f>(nodes[leaf * 4u]);
      let lb = nodes[leaf * 4u + 1u];
      let Hl = max(Hi, bitcast<f32>(lb.w)) * grow;
      let Hl2 = Hl * Hl;
      {
        let d = a.xyz - pi.xyz;
        let dv = bitcast<vec3f>(nodes[leaf * 4u + 3u].yzw) - vi.xyz;
        let r2 = dot(d, d) + 0.25 * Hi * Hi;
        let inv2 = 1.0 / r2;
        jk += (dv - d * (3.0 * dot(d, dv) * inv2)) * (a.w * inv2 * sqrt(inv2));
        // a leaf that straddles two bodies must not fake a closing speed
        let wx = unpack2x16float(lb.x); let wy = unpack2x16float(lb.y); let wz = unpack2x16float(lb.z);
        if (max(wx.x + wx.y, max(wy.x + wy.y, wz.x + wz.y)) < 1.6 * Hl) { closing = max(closing, -dot(d, dv) * sqrt(inv2)); }
      }
      for (var k = 0u; k < 8u; k++) {
        let j = leaf * 8u + k;
        let pj = sPos[j];
        if (pj.w <= 0.0) { continue; }
        let e = pj.xyz - pi.xyz;
        let r2 = dot(e, e);
        if (r2 >= Hl2) { let inv = inverseSqrt(r2); g += e * (pj.w * inv * inv * inv); continue; }
        let Hj = sVel[j].w;
        let H = max(Hi, Hj);
        if (r2 >= H * H) { let inv = inverseSqrt(r2); g += e * (pj.w * inv * inv * inv); }
        else {
          // gravity of the smoothed mass (closed form for the Wendland C2 kernel)
          let iH = 1.0 / H; let q = sqrt(r2) * iH;
          g += e * (pj.w * iH * iH * iH * (14.0 + q * q * (-84.0 + q * (140.0 + q * (-90.0 + q * 21.0)))));
        }
        if (Hj * 1.5 < Hi) {
          // much smaller neighbour: its density counts here, and it pushes back through the reaction buffer
          if (r2 < H * H) {
            let iH = 1.0 / H; let q = sqrt(r2) * iH; let om = 1.0 - q;
            let mj = sMat[j];
            let w = bitcast<f32>(mj.x) * WN * iH * iH * iH * om * om * om * om * (1.0 + 4.0 * q);
            if ((matId(mj.w) == M_GAS) == gasI) { small.x += w; } else if (gasI) { small.y += w; }
          }
        } else if (cnt < CAP - 1u && r2 < H * H * grow * grow) {
          cnt += 1u;
          // top bit: the pair uses the neighbour's larger kernel
          nbr[base + cnt] = j | select(0u, 0x80000000u, Hj > Hi);
        }
      }
    }
    if (c >= end) { break; }
  }
  nbr[base] = cnt;
  sFar[i * 2u] = vec4u(bitcast<vec3u>(g * P.G), pack2x16float(small));
  sFar[i * 2u + 1u] = bitcast<vec4u>(vec4f(jk * P.G, closing / Hi));
}
`,as=H+ro+ao+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> sVel: array<vec4f>;
@group(0) @binding(3) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(4) var<storage, read> sHold: array<vec4f>;
@group(0) @binding(5) var<storage, read> nbr: array<u32>;
@group(0) @binding(6) var<storage, read> sFar: array<vec4u>;
@group(0) @binding(7) var<storage, read_write> sRho: array<vec4u>; // V0, P/eta^2, (eta, strain rate), packed c/limiter/integrity/phase
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.n) { return; }
  let pi = sPos[i];
  if (pi.w <= 0.0) { sRho[i] = vec4u(0u); return; }
  let vi = sVel[i];
  let mi = sMat[i];
  let Hi = vi.w;
  let gasI = matId(mi.w) == M_GAS;
  let sm = unpack2x16float(sFar[i * 2u].w);
  var eta = sm.x;
  var phi = sm.y;
  var gx = vec3f(0.0); var gy = vec3f(0.0); var gz = vec3f(0.0);
  let base = i * CAP;
  let cnt = nbr[base];
  for (var k = 1u; k <= cnt; k++) {
    let nj = nbr[base + k];
    let j = nj & 0x7FFFFFFFu;
    if (sPos[j].w <= 0.0) { continue; }
    let e = sPos[j].xyz - pi.xyz;
    let r2 = dot(e, e);
    var H = Hi;
    if (nj != j) { H = sVel[j].w; }
    if (r2 >= H * H) { continue; }
    let iH = 1.0 / H;
    let q = sqrt(r2) * iH;
    let om = 1.0 - q;
    let iH3 = iH * iH * iH;
    let mj = sMat[j];
    let V0 = bitcast<f32>(mj.x);
    let om2 = om * om;
    let w = V0 * WN * iH3 * om2 * om2 * (1.0 + 4.0 * q);
    let gasJ = matId(mj.w) == M_GAS;
    if (gasI == gasJ) { eta += w; } else if (gasI) { phi += w; }
    let dv = (sVel[j].xyz - vi.xyz) * ((20.0 * WN * V0) * om2 * om * iH3 * iH * iH);
    gx += dv.x * e; gy += dv.y * e; gz += dv.z * e;
  }
  let V0i = bitcast<f32>(mi.x);
  if (gasI) { eta *= 1.0 + phi; }
  let rho0 = pi.w / V0i;
  var s = eos(matId(mi.w), eta, max(0.0, bitcast<f32>(mi.z)), bitcast<f32>(mi.y), rho0);
  // hold.x: hydrostatic pressure of the calm body, hold.y: correction measured when it became particles
  let h = sHold[i];
  let k = P.G / 66.743 - 1.0;
  s.p = max(0.0, s.p + smoothstep(0.3, 0.95, h.w) * (h.y + k * h.x));
  // velocity gradient -> viscosity limiter and strain rate
  let ie = 1.0 / max(eta, 0.05);
  gx *= ie; gy *= ie; gz *= ie;
  let div = gx.x + gy.y + gz.z;
  let curl = vec3f(gz.y - gy.z, gx.z - gz.x, gy.x - gx.y);
  let ad = abs(div); let ac = length(curl);
  let bal = clamp(ad / (ad + ac + 0.0005 * s.c / Hi), 0.0, 1.0);
  let third = div / 3.0;
  let sh = vec3f(gx.x - third, gy.y - third, gz.z - third);
  let so = 0.5 * vec3f(gx.y + gy.x, gx.z + gz.x, gy.z + gz.y);
  let strain = sqrt(dot(sh, sh) + 2.0 * dot(so, so));
  let packed = (pack2x16float(vec2f(min(s.c, 60000.0), 0.0)) & 0xFFFFu)
             | (u32(bal * 255.0) << 16u) | (u32(clamp(sHold[i].w, 0.0, 1.0) * 127.0) << 24u)
             | (select(0u, 1u, gasI) << 31u);
  sRho[i] = vec4u(mi.x, bitcast<u32>(s.p / max(eta * eta, 1e-6)), pack2x16float(vec2f(eta, min(strain, 60000.0))), packed);
}
`,os=H+ro+ao+io+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> sVel: array<vec4f>;
@group(0) @binding(3) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(4) var<storage, read> sRho: array<vec4u>;
@group(0) @binding(5) var<storage, read> nbr: array<u32>;
@group(0) @binding(6) var<storage, read> W: World;
@group(0) @binding(7) var<storage, read_write> sNrm: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> sAcc: array<vec4f>;
@group(0) @binding(9) var<storage, read_write> react: array<atomic<i32>>;
@group(0) @binding(10) var<storage, read> sRef: array<vec4u>;
var<workgroup> wgRate: atomic<i32>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u, @builtin(local_invocation_index) lane: u32) {
  let r = force(gid.x);
  atomicMax(&wgRate, i32(clamp(r, 0.0, 1e6) * 256.0));
  workgroupBarrier();
  if (lane == 0u) { atomicMax(&react[LEAVES * 32u + CK_RATE], atomicLoad(&wgRate)); }
}
// returns the signal rate of particle i: how many kernel radii the fastest wave or closing neighbour covers per ks
fn force(i: u32) -> f32 {
  if (i >= P.n) { return 0.0; }
  let pi = sPos[i];
  if (pi.w <= 0.0) { sAcc[i] = vec4f(0.0); return 0.0; }
  let vi = sVel[i];
  let mi = sMat[i];
  let ri = sRho[i];
  let V0i = bitcast<f32>(ri.x);
  let Pi = bitcast<f32>(ri.y);
  let etai = unpack2x16float(ri.z).x;
  let rhoi = pi.w * etai / V0i;
  let ci = unpack2x16float(ri.w).x;
  let fi = f32((ri.w >> 16u) & 255u) / 255.0;
  let Ii = f32((ri.w >> 24u) & 127u) / 127.0;
  let midI = matId(mi.w);
  let gasI = midI == M_GAS;
  let es = eos(midI, etai, max(0.0, bitcast<f32>(mi.z)), bitcast<f32>(mi.y), pi.w / V0i);
  let Pth = es.pth / max(etai * etai, 1e-6);
  var F = vec3f(0.0);
  var du = 0.0;
  var nrm = vec3f(0.0);
  let spin = W.slots[slotOf(mi.w)].omega;
  let refi = sRef[i];
  let base = i * CAP;
  let cnt = nbr[base];
  var sig = 2.0 * ci; var room = 0.29342; // how full the neighbourhood is, 1 inside: for gas, whose density says nothing about where it ends
  for (var k = 1u; k <= cnt; k++) {
    let nj = nbr[base + k];
    let j = nj & 0x7FFFFFFFu;
    if (j == i) { continue; }
    let pj = sPos[j];
    if (pj.w <= 0.0) { continue; } // swallowed since the list was made
    let d = pi.xyz - pj.xyz;
    let r2 = dot(d, d);
    var H = vi.w;
    if (nj != j) { H = sVel[j].w; }
    if (r2 >= H * H) { continue; }
    let vj = sVel[j];
    let rj = sRho[j];
    let q = sqrt(r2) / H;
    let om = 1.0 - q;
    let iH = 1.0 / H;
    let iH2 = iH * iH;
    let gw = -20.0 * WN * om * om * om * iH2 * iH2 * iH; // grad W = gw * d
    let V0j = bitcast<f32>(rj.x);
    let Pj = bitcast<f32>(rj.y);
    let etaj = unpack2x16float(rj.z).x;
    let rhoj = pj.w * etaj / V0j;
    let cj = unpack2x16float(rj.w).x;
    let fj = f32((rj.w >> 16u) & 255u) / 255.0;
    let Ij = f32((rj.w >> 24u) & 127u) / 127.0;
    let gasJ = (rj.w >> 31u) == 1u;
    var xi = 1.0; var xj = 1.0;
    if (gasI != gasJ) { if (gasI) { xi = etai; xj = 0.0; } else { xi = 0.0; xj = etaj; } }
    let dv = vi.xyz - vj.xyz;
    let vr = dot(dv, d);
    let rhob = 0.5 * (rhoi + rhoj);
    let cb = 0.5 * (ci + cj);
    let mu = 0.5 * H * vr / (r2 + 0.0025 * H * H);
    var av = 0.0;
    if (vr < 0.0) { sig = max(sig, ci + cj - 3.0 * vr * inverseSqrt(r2)); av = (-P.alpha * cb * mu + P.beta * mu * mu) * 0.5 * (fi + fj) / rhob; }
    let VV = V0i * V0j;
    let mm = pi.w * pj.w;
    var f = (VV * (Pi * xi + Pj * xj) + mm * av) * gw * d;
    // intact rock also resists shear: relative motion beyond the body's own spin is damped
    let solid = min(Ii, Ij);
    if (solid > 0.02) {
      let sv = dv - cross(spin, d);
      f += sv * (P.solidVisc * solid * solid * mm * cb * 0.5 * H * (-gw) / rhob);
      // bonds: pairs that were neighbours in the calm body keep their distance until strain breaks them
      let refj = sRef[j];
      if ((((refi.w ^ refj.w) >> 4u) & 63u) == 0u) {
        let d0 = bitcast<vec3f>(refi.xyz) - bitcast<vec3f>(refj.xyz);
        let r0 = length(d0);
        if (r0 < H && r0 > 0.0) {
          let r = max(sqrt(r2), 1e-9);
          let e = (r - r0) / r0;
          let hold = 1.0 - smoothstep(0.045, 0.09, abs(e));
          let w = 1.0 - r0 * iH;
          let E = min(MAT_E[refi.w & 7u], MAT_E[refj.w & 7u]) * P.bond;
          f += d * (E * e * hold * solid * w * w * 0.5 * H * 1.6 * r0 / r);
        }
      }
    }
    F -= f;
    let hv = 0.5 * mm * av * gw * vr;
    du += VV * Pth * xi * gw * vr + hv;
    if (vi.w * 1.5 < vj.w) {
      // the larger particle does not list this one, so it receives the reaction here (fixed point)
      let sc = 1024.0 / pj.w;
      let o = j * 4u;
      let fr = clamp(f * sc, vec3f(-1e8), vec3f(1e8));
      atomicAdd(&react[o], i32(fr.x)); atomicAdd(&react[o + 1u], i32(fr.y)); atomicAdd(&react[o + 2u], i32(fr.z));
      atomicAdd(&react[o + 3u], i32(clamp(hv * sc, -1e8, 1e8)));
    }
    if (gasI) { let vj3 = vj.w * vj.w * vj.w * 0.0877915; nrm -= vj3 * gw * d * H; room += vj3 * WN * iH2 * iH * om * om * om * om * (1.0 + 4.0 * q); } else { nrm -= (V0j / max(etaj, 0.3)) * gw * d * H; }
  }
  // an open surface radiates: the outer layer of a melt crusts over within hours while the inside stays hot
  let ui = bitcast<f32>(mi.z); let Ti = ui / MAT_CV[midI]; let bare = smoothstep(0.35, 0.9, length(nrm)) * smoothstep(1.0, 1.5, Ti) * select(1.0, 0.6, gasI);
  sAcc[i] = vec4f(F / pi.w, du / pi.w - ui * P.cool * 2.2 * bare * min(Ti, 9.0) * glare(Ti));
  sNrm[i] = vec4f(nrm, select(etai, clamp((room - 0.33) / 0.37, 0.02, 1.0), gasI));
  return max(sig, 2.0 * sqrt(length(F) / pi.w * vi.w)) / vi.w;
}
`,ss=H+ro+io+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> sVel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> sMat: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> sHold: array<vec4f>;
@group(0) @binding(5) var<storage, read> sAcc: array<vec4f>;
@group(0) @binding(6) var<storage, read> sFar: array<vec4u>;
@group(0) @binding(7) var<storage, read> sRho: array<vec4u>;
@group(0) @binding(8) var<storage, read> W: World;
@group(0) @binding(9) var<storage, read_write> absorb: array<atomic<i32>>;
@group(0) @binding(10) var<storage, read_write> react: array<atomic<i32>>;
/** Infinite or not a number; read from the bits, because compilers may assume that such values never occur. */
fn wild(v: vec4f) -> bool { let b = bitcast<vec4u>(v) & vec4u(0x7F800000u); return any(b == vec4u(0x7F800000u)); }
fn note(e: u32, k: u32, v: f32) { atomicAdd(&absorb[e * 8u + k], i32(v)); }
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.n) { return; }
  var p = sPos[i];
  if (p.w <= 0.0) { return; }
  var v = sVel[i];
  var m = sMat[i];
  var h = sHold[i];
  let dt = ck(CK_DT);
  let now = ck(CK_T);
  let ro = i * 4u;
  let acc = sAcc[i] + vec4f(f32(atomicExchange(&react[ro], 0)), f32(atomicExchange(&react[ro + 1u], 0)),
                            f32(atomicExchange(&react[ro + 2u], 0)), f32(atomicExchange(&react[ro + 3u], 0))) / 1024.0;
  if (dt <= 0.0) { return; }
  let id = matId(m.w);
  let root = i / ${no}u;
  let D = W.dom[W.rootDom[root / 4u][root % 4u]];
  var a = acc.xyz + bitcast<vec3f>(sFar[i * 2u].xyz) + bitcast<vec3f>(sFar[i * 2u + 1u].xyz) * (now - ck(CK_WALK)) - D.acc;
  // whole bodies outside the particle set, in the free-falling frame of the domain
  let gs = P.G / 66.743;
  for (var e = D.ext0; e < D.ext1; e++) {
    let E = W.ext[e];
    let x = E.pos + (E.vel + 0.5 * E.acc * now) * now - p.xyz;
    let r2 = dot(x, x);
    let inv = inverseSqrt(max(r2, E.radius * E.radius * 0.25));
    a += x * (E.gm * gs * inv * inv * inv);
  }
  if (P.damp > 0.0) {
    let sl = W.slots[slotOf(m.w)];
    let calm = sl.vel + cross(sl.omega, p.xyz - sl.center);
    a -= (v.xyz - calm) * P.damp;
  }
  v = vec4f(v.xyz + a * dt, v.w);
  p = vec4f(p.xyz + v.xyz * dt, p.w);

  var u = bitcast<f32>(m.z);
  u = max(u + clamp(acc.w * dt, -0.5 * u, 400.0), 0.0);
  // radiation: spray is fine droplets and cools in hours, a deep melt keeps its heat
  let es = unpack2x16float(sRho[i].z);
  let eta = es.x;
  let T = u / MAT_CV[id];
  let open = 1.0 - smoothstep(0.35, 0.95, eta);
  if (id != M_GAS) {
    let rate = P.cool * (0.012 + open * glare(T)) * min(T, 9.0);
    u = u / (1.0 + rate * dt);
  }
  m.z = bitcast<u32>(u);

  // integrity: lost to melting and to large strain
  if (id != M_GAS) {
    let melt = smoothstep(0.78, 1.0, T / meltT(id, eta));
    h.w = max(0.0, h.w - dt * (melt * 40.0 + max(0.0, es.y - 0.25) * 1.2));
  }

  // swallowed by a whole body
  let t1 = now + dt;
  for (var e = D.ext0; e < D.ext1; e++) {
    let E = W.ext[e];
    if (E.kind <= 0.0) { continue; }
    let x = p.xyz - (E.pos + (E.vel + 0.5 * E.acc * t1) * t1);
    if (dot(x, x) < E.radius * E.radius) {
      let s = E.kind; // fixed-point scale chosen by the CPU for the mass at hand
      let rel = (v.xyz - E.vel) * p.w * s * 0.01;
      note(e, 0u, p.w * s);
      note(e, 1u, rel.x);
      note(e, 2u, rel.y);
      note(e, 3u, rel.z);
      note(e, 4u, 1.0);
      note(e, 5u, p.w * s * 0.001 * min(0.5 * dot(v.xyz - E.vel, v.xyz - E.vel), 5000.0));
      p.w = 0.0;
      break;
    }
  }
  // a value that is no longer a number would poison every neighbour within a few steps: such a particle is taken out
  if (wild(p) || wild(v) || wild(vec4f(u, h.w, dot(v.xyz, v.xyz), dot(p.xyz, p.xyz)))) { p = vec4f(0.0); v = vec4f(0.0, 0.0, 0.0, max(sVel[i].w, 1e-3)); m.z = 0u; h = vec4f(0.0); }
  sPos[i] = p;
  sVel[i] = v;
  sMat[i] = m;
  sHold[i] = h;
}
`,cs=H+io+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> react: array<atomic<i32>>;
@compute @workgroup_size(1)
fn main() {
  let r = f32(atomicExchange(&react[LEAVES * 32u + CK_RATE], 0)) / 256.0; // max of v_signal / H, 1/ks
  let lim = 0.33 / max(r, 1e-3);
  let t = ck(CK_T) + ck(CK_LAST);                    // the step the previous integrate took
  let dt = max(0.0, min(min(P.dt, lim), P.tSub - t)); // tSub: time requested for this frame
  ckSet(CK_T, t); ckSet(CK_LAST, dt); ckSet(CK_DT, dt); ckSet(CK_LIMIT, lim);
  if (dt > 0.0) { ckSet(CK_STEPS, ck(CK_STEPS) + 1.0); }
}
`,ls=H+io+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> react: array<atomic<i32>>;
@compute @workgroup_size(1)
fn main() {
  if (P.nExt == 1u) { // a new frame starts its own time at zero; the last walk may lie before it
    let w = ck(CK_WALK) - ck(CK_T) - ck(CK_LAST); for (var k = 0u; k < 7u; k++) { atomicStore(&react[LEAVES * 32u + k], 0); } ckSet(CK_WALK, w); return;
  }
  let t = ck(CK_T) + ck(CK_LAST);
  ckSet(CK_T, t); ckSet(CK_LAST, 0.0); ckSet(CK_WALK, t);
}
`,us=H+io+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> react: array<atomic<i32>>;
@compute @workgroup_size(1)
fn main() { ckSet(CK_T, ck(CK_T) + ck(CK_LAST)); ckSet(CK_LAST, 0.0); }
`,ds=H+ro+ao+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(3) var<storage, read> sRho: array<vec4u>;
@group(0) @binding(4) var<storage, read> W: World;
@group(0) @binding(5) var<storage, read_write> sHold: array<vec4f>;
@group(0) @binding(6) var<storage, read> sVel: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.n) { return; }
  let m = sMat[i];
  if (W.slots[slotOf(m.w)].fresh < 0.5 || sPos[i].w <= 0.0) { return; }
  let eta = unpack2x16float(sRho[i].z).x; let e = eos(matId(m.w), eta, bitcast<f32>(m.z), bitcast<f32>(m.y), sPos[i].w / bitcast<f32>(m.x));
  // a gas giant comes from an arrangement that has settled under its own cold pressure; what warmth adds is taken off again
  sHold[i].y = select(sHold[i].x, 0.5 * bitcast<f32>(m.y) * eta * eta, matId(m.w) == M_GAS) * (-sHold[i].z) - e.p; // hold.z arrives as -(1 + bias), which also marks a body as not yet measured
  sHold[i].z = sVel[i].w;
}
`,fs=H+ro+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> sVel: array<vec4f>;
@group(0) @binding(3) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(4) var<storage, read> sRho: array<vec4u>;
@group(0) @binding(5) var<storage, read> sFar: array<vec4u>;
@group(0) @binding(6) var<storage, read_write> outp: array<vec4f>;
var<workgroup> a0: array<vec4f, 256>;
var<workgroup> a1: array<vec4f, 256>;
var<workgroup> a2: array<vec4f, 256>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  var mx = vec4f(0.0); // sum m x, m
  var mv = vec4f(0.0); // sum m v, max signal rate
  var en = vec4f(0.0); // kinetic, thermal, count, max closing rate
  for (var k = 0u; k < 8u; k++) {
    let i = (w.x * 256u + l) * 8u + k;
    if (i >= P.n) { break; }
    let p = sPos[i];
    if (p.w <= 0.0) { continue; }
    let v = sVel[i];
    mx += vec4f(p.xyz * p.w, p.w);
    let c = unpack2x16float(sRho[i].w).x;
    mv = vec4f(mv.xyz + p.w * v.xyz, max(mv.w, c / v.w));
    en += vec4f(0.5 * p.w * dot(v.xyz, v.xyz), p.w * bitcast<f32>(sMat[i].z), 1.0, 0.0);
    en.w = max(en.w, bitcast<f32>(sFar[i * 2u + 1u].w) * mix(0.3, 1.0, smoothstep(0.25, 0.6, unpack2x16float(sRho[i].z).x))); // spray that crosses other spray touches nothing: it need not hurry everybody else
  }
  a0[l] = mx; a1[l] = mv; a2[l] = en;
  workgroupBarrier();
  if (l == 0u) {
    var s0 = vec4f(0.0); var s1 = vec4f(0.0); var s2 = vec4f(0.0);
    for (var k = 0u; k < 256u; k++) {
      s0 += a0[k];
      s1 = vec4f(s1.xyz + a1[k].xyz, max(s1.w, a1[k].w));
      s2 = vec4f(s2.xyz + a2[k].xyz, max(s2.w, a2[k].w));
    }
    outp[w.x * 3u] = s0; outp[w.x * 3u + 1u] = s1; outp[w.x * 3u + 2u] = s2;
  }
}
`,ps={advance:0,dt:.012,steps:4,gravity:1,bond:1,damp:0,cool:.02,alpha:1,beta:2,solidVisc:.35,theta:.78,walkEvery:4,skin:.22},ms=14208,hs=64,gs=class{gpu;capacity;device;n=0;frame=0;idPos;idVel;idMat;idHold;idSurf;sPos;sVel;sMat;sHold;sRho;sNrm;sAcc;sFar;sRef;idRef;idKin;nbr;react;nodes;world;absorb;diag;order;keysA;keysB;valsB;hist;sums;axisHist;cdf;params;radixU=[];k={};g={};paramData=new ArrayBuffer(512);worldData=new ArrayBuffer(ms);diagRead;absorbRead;clockRead;domains=1;sinceWalk=1e9;timer;constructor(e,t=131072){this.gpu=e;let n=this.device=e.device;this.capacity=Math.min(262144,Math.ceil(t/no)*no);let r=this.capacity,c=e=>i(n,e,r*16);this.idPos=c(`idPos`),this.idVel=c(`idVel`),this.idMat=c(`idMat`),this.idHold=c(`idHold`),this.idSurf=c(`idSurf`),this.sPos=c(`sPos`),this.sVel=c(`sVel`),this.sMat=c(`sMat`),this.sHold=c(`sHold`),this.sRho=c(`sRho`),this.sNrm=c(`sNrm`),this.sAcc=c(`sAcc`),this.sFar=i(n,`sFar`,r*32),this.sRef=c(`sRef`),this.idRef=c(`idRef`),this.idKin=c(`idKin`),this.nbr=i(n,`nbr`,r*128*4),this.react=i(n,`react`,r*16+64),this.nodes=i(n,`nodes`,r/8*1.34*64+256),this.world=i(n,`world`,ms),this.absorb=i(n,`absorb`,6144),this.diag=i(n,`diag`,6144),this.keysA=i(n,`keysA`,r*4),this.keysB=i(n,`keysB`,r*4),this.order=i(n,`order`,r*4),this.valsB=i(n,`valsB`,r*4),this.hist=i(n,`hist`,r*4),this.sums=i(n,`sums`,4096),this.axisHist=i(n,`axisHist`,24576),this.cdf=i(n,`cdf`,24672),this.params=a(n,`params`,this.paramData.byteLength);for(let e=0;e<4;e++)this.radixU.push(a(n,`radix${e}`,16));this.diagRead=new o(n,`diag`,6144,4),this.absorbRead=new o(n,`absorb`,6144,4),this.clockRead=new o(n,`clock`,32,4),this.timer=new s(n,e.hasTimestamps,128)}async compile(e){let t=this.device,n={LEAVES:this.capacity/8},i=(e,n,i,a)=>{this.k[e]=new r(t,e,n,`main`,i,a)};i(`hist`,so,[`ud`,`r`,`r`,`w`],void 0),i(`cdf`,co,[`w`,`w`]),i(`keys`,lo,[`ud`,`r`,`r`,`r`,`w`,`w`]),i(`rhist`,uo,[`u`,`r`,`w`]),i(`sblock`,fo,[`u`,`r`,`w`]),i(`stop`,po,[`u`,`w`]),i(`sdown`,mo,[`u`,`w`,`r`]),i(`rscat`,ho,[`u`,`r`,`r`,`r`,`w`,`w`]),i(`gather`,go,[`ud`,`r`,`r`,`r`,`r`,`r`,`w`,`w`,`w`,`w`]),i(`scatter`,es,[`ud`,`r`,`r`,`r`,`r`,`r`,`w`,`w`,`w`,`w`]),i(`scatter2`,ts,[`ud`,`r`,`r`,`w`]),i(`kin`,ns,[`ud`,`r`,`r`,`r`,`r`,`r`,`r`,`w`]),i(`refit`,rs,[`ud`,`r`,`r`,`w`],n),i(`gather2`,_o,[`ud`,`r`,`r`,`r`,`r`,`r`,`w`,`w`,`w`]),i(`walk`,is,[`ud`,`r`,`r`,`r`,`r`,`r`,`w`,`w`],n),i(`density`,as,[`ud`,`r`,`r`,`r`,`r`,`r`,`r`,`w`]),i(`force`,os,[`ud`,`r`,`r`,`r`,`r`,`r`,`r`,`w`,`w`,`w`,`r`],n),i(`clock`,cs,[`ud`,`w`],n),i(`mark`,ls,[`ud`,`w`],n),i(`finish`,us,[`ud`,`w`],n),i(`integrate`,ss,[`ud`,`w`,`w`,`w`,`w`,`r`,`r`,`r`,`r`,`w`,`w`],n),i(`calib`,ds,[`ud`,`r`,`r`,`r`,`r`,`w`,`r`]),i(`diag`,fs,[`ud`,`r`,`r`,`r`,`r`,`r`,`w`]);let a=Object.values(this.k),o=0;await Promise.all(a.map(t=>t.compile().then(()=>e?.(++o,a.length)))),this.makeBindGroups()}makeBindGroups(){let e={buffer:this.params,size:256},t=this.k,n=this.g;n.hist=t.hist.bind(e,this.idPos,this.world,this.axisHist),n.cdf=t.cdf.bind(this.axisHist,this.cdf),n.keys=t.keys.bind(e,this.idPos,this.world,this.cdf,this.keysA,this.order);for(let e=0;e<4;e++){let r=this.radixU[e],[i,a,o,s]=e%2==0?[this.keysA,this.order,this.keysB,this.valsB]:[this.keysB,this.valsB,this.keysA,this.order];n[`rhist${e}`]=t.rhist.bind(r,i,this.hist),n[`sblock${e}`]=t.sblock.bind(r,this.hist,this.sums),n[`stop${e}`]=t.stop.bind(r,this.sums),n[`sdown${e}`]=t.sdown.bind(r,this.hist,this.sums),n[`rscat${e}`]=t.rscat.bind(r,i,a,this.hist,o,s)}n.gather=t.gather.bind(e,this.order,this.idPos,this.idVel,this.idMat,this.idHold,this.sPos,this.sVel,this.sMat,this.sHold),n.scatter=t.scatter.bind(e,this.order,this.sPos,this.sVel,this.sMat,this.sHold,this.idPos,this.idVel,this.idMat,this.idHold),n.scatter2=t.scatter2.bind(e,this.order,this.sNrm,this.idSurf),n.kin=t.kin.bind(e,this.order,this.sPos,this.sNrm,this.sRef,this.nbr,this.world,this.idKin),n.refit=t.refit.bind(e,this.sPos,this.sVel,this.nodes),n.gather2=t.gather2.bind(e,this.order,this.idSurf,this.idRef,this.sMat,this.sHold,this.sFar,this.sRef,this.sVel),n.walk=t.walk.bind(e,this.sPos,this.sVel,this.sMat,this.nodes,this.world,this.nbr,this.sFar),n.density=t.density.bind(e,this.sPos,this.sVel,this.sMat,this.sHold,this.nbr,this.sFar,this.sRho),n.force=t.force.bind(e,this.sPos,this.sVel,this.sMat,this.sRho,this.nbr,this.world,this.sNrm,this.sAcc,this.react,this.sRef),n.clock=t.clock.bind(e,this.react),n.mark=t.mark.bind(e,this.react),n.integrate=t.integrate.bind(e,this.sPos,this.sVel,this.sMat,this.sHold,this.sAcc,this.sFar,this.sRho,this.world,this.absorb,this.react),n.calib=t.calib.bind(e,this.sPos,this.sMat,this.sRho,this.world,this.sHold,this.sVel),n.diag=t.diag.bind(e,this.sPos,this.sVel,this.sMat,this.sRho,this.sFar,this.diag)}setWorld(e,t){let n=new Float32Array(this.worldData),r=new Uint32Array(this.worldData);n.fill(0),this.domains=Math.max(1,e.length);let i=0;e.forEach((e,t)=>{let a=t*12;r[a]=e.start/8,r[a+1]=e.end/8,r[a+2]=i;for(let t of e.ext){if(i>=192)break;let e=224+i*12;n[e]=t.pos[0],n[e+1]=t.pos[1],n[e+2]=t.pos[2],n[e+3]=t.gm,n[e+4]=t.vel[0],n[e+5]=t.vel[1],n[e+6]=t.vel[2],n[e+7]=t.radius,n[e+8]=t.acc[0],n[e+9]=t.acc[1],n[e+10]=t.acc[2],n[e+11]=t.kind,i++}r[a+3]=i,n.set(e.center,a+4),n[a+7]=e.scale,n.set(e.acc,a+8);for(let n=e.start/no;n<e.end/no;n++)r[96+n]=t}),t.forEach((e,t)=>{if(!e)return;let i=2528+t*16;n[i]=e.center[0],n[i+1]=e.center[1],n[i+2]=e.center[2],n[i+3]=+!!e.fresh,n[i+4]=e.vel[0],n[i+5]=e.vel[1],n[i+6]=e.vel[2],n[i+7]=e.radius,n[i+8]=e.omega[0],n[i+9]=e.omega[1],n[i+10]=e.omega[2],r[i+11]=e.base,n[i+12]=e.qHold[0],n[i+13]=e.qHold[1],n[i+14]=e.qHold[2],n[i+15]=e.qHold[3]}),this.device.queue.writeBuffer(this.world,0,this.worldData)}encode(e,t,n=!1,r=!0){if(this.n===0)return;(r||n)&&(this.sinceWalk=1e9);let i=this.n,a=this.device.queue,o=Math.min(t.steps,hs),s=i/no;for(let e=0;e<2;e++){let n=new Float32Array(this.paramData,e*256,16),r=new Uint32Array(this.paramData,e*256,16);r[0]=i,r[1]=i/8,r[2]=s,r[3]=+(e===0),n[4]=t.dt,n[5]=t.advance,n[6]=F*t.gravity,n[7]=1/(t.theta*t.theta),n[8]=t.alpha,n[9]=t.beta,n[10]=t.solidVisc,n[11]=t.bond,n[12]=t.cool,n[13]=t.damp,r[14]=this.frame,n[15]=t.skin}a.writeBuffer(this.params,0,this.paramData,0,512);let c=Math.ceil(i/256);for(let e=0;e<4;e++)a.writeBuffer(this.radixU[e],0,new Uint32Array([i,c,e*8,0]));let l=(e,t,n,r=t,i)=>{e.setPipeline(this.k[t].pipeline),e.setBindGroup(0,this.g[r],i===void 0?void 0:[i]),e.dispatchWorkgroups(n)},u=t=>e.beginComputePass({label:t,timestampWrites:this.timer.scope(t)}),d=()=>{f=u(`sort`),l(f,`hist`,c,`hist`,0),l(f,`cdf`,this.domains*3),l(f,`keys`,c,`keys`,0);for(let e=0;e<4;e++)l(f,`rhist`,c,`rhist${e}`),l(f,`sblock`,c,`sblock${e}`),l(f,`stop`,1,`stop${e}`),l(f,`sdown`,c,`sdown${e}`),l(f,`rscat`,c,`rscat${e}`);l(f,`gather`,c,`gather`,0),l(f,`gather2`,c,`gather2`,0),f.end()},f,p=Math.ceil(i/64),m=Math.max(1,Math.floor(t.walkEvery)),h=e=>{e&&(f=u(`walk`),l(f,`mark`,1,`mark`,256),l(f,`refit`,s,`refit`,256),l(f,`walk`,p,`walk`,256),f.end()),f=u(`density`),l(f,`density`,p,`density`,256),f.end(),f=u(`forces`),l(f,`force`,p,`force`,256),f.end()};f=u(`integrate`),l(f,`mark`,1,`mark`,0),f.end(),this.sinceWalk>=m&&d(),n&&(h(!0),f=u(`calibrate`),l(f,`calib`,c,`calib`,256),f.end());for(let e=0;e<o;e++){let e=this.sinceWalk>=m;e&&(this.sinceWalk=0),this.sinceWalk++,h(e),f=u(`integrate`),l(f,`clock`,1,`clock`,256),l(f,`integrate`,c,`integrate`,256),f.end()}f=u(`integrate`),l(f,`finish`,1,`mark`,256),f.end(),f=u(`output`),l(f,`diag`,s,`diag`,0),l(f,`scatter`,c,`scatter`,0),l(f,`scatter2`,c,`scatter2`,0),(o>0||n)&&l(f,`kin`,c,`kin`,0),f.end(),this.frame++}readDiag(e,t){let n=this.n/no;if(!n)return()=>{};let r=this.diagRead.copy(e,this.diag,0,n*48);return r?()=>r(e=>{let r=new Float32Array(e),i=[];for(let e=0;e<n;e++){let t=e*12;i.push({x:r[t],y:r[t+1],z:r[t+2],mass:r[t+3],px:r[t+4],py:r[t+5],pz:r[t+6],rate:r[t+7],ke:r[t+8],heat:r[t+9],count:r[t+10],closing:r[t+11]})}t(i)}):()=>{}}readClock(e,t){let n=this.clockRead.copy(e,this.react,this.capacity*16,32);return n?()=>n(e=>{let n=new Float32Array(e);t({time:n[1],steps:n[3],limit:n[5]})}):null}readAbsorb(e,t){let n=this.absorbRead.copy(e,this.absorb);return n?(e.clearBuffer(this.absorb),()=>n(e=>t(new Int32Array(e)))):null}async snapshot(){let e=this.n*16,t=[this.idPos,this.idVel,this.idMat,this.idHold,this.idSurf],r=this.device.createBuffer({size:Math.max(16,e*t.length),usage:n.MAP_READ|n.COPY_DST}),i=this.device.createCommandEncoder();t.forEach((t,n)=>i.copyBufferToBuffer(t,0,r,n*e,e)),this.device.queue.submit([i.finish()]),await r.mapAsync(GPUMapMode.READ);let a=r.getMappedRange().slice(0);return r.destroy(),{pos:new Float32Array(a,0,this.n*4),vel:new Float32Array(a,e,this.n*4),mat:new Uint32Array(a,e*2,this.n*4),hold:new Float32Array(a,e*3,this.n*4),surf:new Float32Array(a,e*4,this.n*4)}}},_s=`
// identity of a particle: original material (4 bits), relic slot (6), index inside the relic's template (22)
fn tagSlot(w: u32) -> u32 { return (w >> 4u) & 63u; }
fn tagIndex(w: u32) -> u32 { return w >> 10u; }
fn rnd(n: u32) -> f32 { var x = n * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; return f32((x >> 22u) ^ x) / 4294967296.0; }
fn qturn(q: vec4f, v: vec3f) -> vec3f { let t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
`,ec=ro+_s+`
struct Fill {
  dst: u32, count: u32, slot: u32, gas: u32,
  center: vec3f, R: f32, vel: vec3f, H: f32, omega: vec3f, polar: f32, q: vec4f,
  mscale: f32, bias: f32, Kscale: f32, V: f32,
  rhoc: f32, warm: f32, frost: f32, pad: f32,
  to: vec4f, mats: vec4u,
  prof: array<vec4f, 202>,
};
@group(0) @binding(0) var<uniform> U: Fill;
@group(0) @binding(1) var<storage, read> tpl: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> mat: array<vec4u>;
@group(0) @binding(5) var<storage, read_write> hold: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> refp: array<vec4u>;
@group(0) @binding(7) var<storage, read_write> surf: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let k = g.x; if (k >= U.count) { return; }
  let i = U.dst + k; let t = tpl[k]; let f = min(1.0, length(t.xyz));
  let x = f * 200.0; let c = min(u32(x), 199u); let pr = mix(U.prof[c], U.prof[c + 1u], x - f32(c)); // rho, eta, P, T
  var id = U.mats.x; if (f > U.to.x) { id = U.mats.y; } if (f > U.to.y) { id = U.mats.z; } if (f > U.to.z) { id = U.mats.w; }
  let m = select(pr.x * U.V, t.w, U.gas == 1u) * U.mscale; let x0 = t.xyz * U.R * vec3f(1.0, 1.0, U.polar); let r = qturn(U.q, x0);
  pos[i] = vec4f(U.center + r, m);
  vel[i] = vec4f(U.vel + cross(U.omega, r), U.H);
  var V0 = t.w * U.V * pr.y; var K = MAT_K[id] * U.Kscale; if (U.gas == 1u) { V0 = m / U.rhoc; K = U.Kscale; }
  // a body warmed from outside is hottest at the skin; the freezer only reaches the crust
  let T = max(0.03, pr.w + U.warm * smoothstep(0.55, 1.0, f) - U.frost * pr.w * 0.7 * smoothstep(0.85, 1.0, f));
  mat[i] = vec4u(bitcast<u32>(V0), bitcast<u32>(K), bitcast<u32>(MAT_CV[id] * T), id | (U.slot << 4u));
  hold[i] = vec4f(pr.z, 0.0, -(1.0 + U.bias), 1.0);
  refp[i] = vec4u(bitcast<vec3u>(x0), id | (U.slot << 4u) | (k << 10u));
  surf[i] = vec4f(0.0);
}
`,tc=`
struct Move { src: u32, dst: u32, count: u32, flags: u32, pivot: vec3f, warm: f32, q: vec4f, offset: vec3f, pad0: f32, vel: vec3f, pad1: f32, omega: vec3f, pad2: f32 };
@group(0) @binding(0) var<uniform> U: Move;
@group(0) @binding(1) var<storage, read> list: array<u32>;
fn srcOf(k: u32) -> u32 { if ((U.flags & 1u) != 0u) { return list[U.src + k]; } return U.src + k; }
`,nc=_s+tc+`
@group(0) @binding(2) var<storage, read> sp: array<vec4f>;
@group(0) @binding(3) var<storage, read> sv: array<vec4f>;
@group(0) @binding(4) var<storage, read> ss: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> dp: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> dv: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> ds: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= U.count) { return; }
  var j = srcOf(g.x); let i = U.dst + g.x; var p = sp[j]; var v = sv[j]; var n = ss[j];
  if ((U.flags & 4u) != 0u) { // two particles become one: the list holds pairs
    j = list[U.src + 2u * g.x]; let k = list[U.src + 2u * g.x + 1u]; let a = sp[j]; let b = sp[k]; let m = a.w + b.w; let w = b.w / max(m, 1e-30); p = vec4f(mix(a.xyz, b.xyz, w), m); let va = sv[j]; let vb = sv[k]; v = vec4f(mix(va.xyz, vb.xyz, w), pow(va.w * va.w * va.w + vb.w * vb.w * vb.w, 1.0 / 3.0)); n = mix(ss[j], ss[k], w);
  }
  let r = qturn(U.q, p.xyz - U.pivot);
  dp[i] = vec4f(U.offset + r, p.w);
  var w = qturn(U.q, v.xyz); if ((U.flags & 2u) != 0u) { w = vec3f(0.0); } // 2: the source was a rigid body at rest in its own frame
  dv[i] = vec4f(U.vel + w + cross(U.omega, r), v.w);
  ds[i] = vec4f(qturn(U.q, n.xyz), n.w);
}
`,rc=ro+_s+tc+`
@group(0) @binding(2) var<storage, read> sm: array<vec4u>;
@group(0) @binding(3) var<storage, read> sh: array<vec4f>;
@group(0) @binding(4) var<storage, read> sr: array<vec4u>;
@group(0) @binding(5) var<storage, read_write> dm: array<vec4u>;
@group(0) @binding(6) var<storage, read_write> dh: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> dr: array<vec4u>;
@group(0) @binding(8) var<storage, read> sp: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= U.count) { return; }
  var j = srcOf(g.x); let i = U.dst + g.x; var m = sm[j]; var h = sh[j];
  if ((U.flags & 4u) != 0u) {
    j = list[U.src + 2u * g.x]; let k = list[U.src + 2u * g.x + 1u]; let ma = sp[j].w; let mb = sp[k].w; let w = mb / max(ma + mb, 1e-30); let a = sm[j]; let b = sm[k]; let f = bitcast<vec3f>(a.xyz); let e = bitcast<vec3f>(b.xyz);
    m = vec4u(bitcast<vec3u>(vec3f(f.x + e.x, mix(f.yz, e.yz, w))), a.w); let ha = sh[j]; let hb = sh[k]; h = vec4f(mix(ha.xy, hb.xy, w), pow(max(ha.z, 0.0) * ha.z * ha.z + max(hb.z, 0.0) * hb.z * hb.z, 1.0 / 3.0), min(ha.w, hb.w));
  }
  if (U.warm != 1.0) { m.z = bitcast<u32>(bitcast<f32>(m.z) * U.warm); }
  dm[i] = m; dh[i] = h; dr[i] = sr[j];
}
`,ic=tc+`
@group(0) @binding(2) var<storage, read> sk: array<vec4u>;
@group(0) @binding(3) var<storage, read_write> dk: array<vec4u>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) { if (g.x < U.count) { dk[U.dst + g.x] = sk[srcOf(g.x)]; } }
`,ac=`
@group(0) @binding(0) var<uniform> U: vec4u;
@group(0) @binding(1) var<storage, read_write> pos: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) { let i = U.x + g.x; if (i < U.y) { pos[i] = vec4f(0.0); } }
`,oc=`
struct S { lo: u32, hi: u32, km: f32, kr: f32 };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> mat: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> hold: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> refp: array<vec4u>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = U.lo + g.x; if (i >= U.hi) { return; } let r = U.kr; let p = U.km * U.km / (r * r * r * r);
  pos[i] *= vec4f(r, r, r, U.km); vel[i].w *= r; let m = bitcast<vec3f>(mat[i].xyz) * vec3f(r * r * r, p, U.km / r); mat[i] = vec4u(bitcast<vec3u>(m), mat[i].w); hold[i] *= vec4f(p, p, r, 1.0); refp[i] = vec4u(bitcast<vec3u>(bitcast<vec3f>(refp[i].xyz) * r), refp[i].w);
}
`,sc=`
struct S { lo: u32, hi: u32, a: u32, b: u32, to: array<vec4u, 16> };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read_write> refp: array<vec4u>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) { let i = U.lo + g.x; if (i >= U.hi) { return; } let w = refp[i].w; let s = (w >> 4u) & 63u; let t = U.to[s / 4u][s % 4u]; if (t < 64u) { refp[i].w = (w & ~(63u << 4u)) | (t << 4u); } }
`,cc=_s+`
struct M { lo: u32, hi: u32, flag: u32, pad: u32, base: array<vec4u, 16> };
@group(0) @binding(0) var<uniform> U: M;
@group(0) @binding(1) var<storage, read> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read> refp: array<vec4u>;
@group(0) @binding(3) var<storage, read_write> names: array<u32>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = U.lo + g.x; if (i >= U.hi || pos[i].w <= 0.0) { return; }
  let w = refp[i].w; let s = tagSlot(w); names[U.base[s / 4u][s % 4u] + tagIndex(w)] = i | U.flag;
}
`,lc=H+ro+_s+`
struct Op { p: vec4f, n: vec4f, v: vec4f, h: vec4f, k: vec4u, d: vec4f };
struct Ops { n: u32, count: u32, seed: u32, pad: u32, dom: array<vec4u, 32>, op: array<Op, 16> };
@group(0) @binding(0) var<uniform> U: Ops;
@group(0) @binding(1) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> mat: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> hold: array<vec4f>;
@group(0) @binding(5) var<storage, read> refp: array<vec4u>;
@group(0) @binding(6) var<storage, read_write> eaten: array<atomic<u32>>; // mass removed by each op, fixed point
@group(0) @binding(7) var<storage, read> surf: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= U.n) { return; }
  var p = pos[i]; if (p.w <= 0.0) { return; }
  var v = vel[i]; var m = mat[i]; var h = hold[i]; let root = i / 2048u; let dom = U.dom[root / 4u][root % 4u]; let id = matId(m.w); var u = bitcast<f32>(m.z); let cv = MAT_CV[id];
  for (var o = 0u; o < U.count; o++) {
    let O = U.op[o]; if (O.k.y != dom || (O.k.z != 255u && O.k.z != slotOf(m.w))) { continue; }
    let d = p.xyz - O.p.xyz; var w = 0.0; var out = vec3f(0.0); let axis = O.n.xyz; let shape = O.k.x & 15u; let soft = f32((O.k.x >> 4u) & 15u) / 15.0;
    if (shape == 0u) { let l = length(d); w = 1.0 - smoothstep(O.p.w * (1.0 - soft), O.p.w, l); out = d / max(l, 1e-6); }
    else if (shape == 1u) { let t = clamp(dot(d, axis), 0.0, O.n.w); let e = d - axis * t; let l = length(e); w = 1.0 - smoothstep(O.p.w * (1.0 - soft), O.p.w, l); out = e / max(l, 1e-6); }
    else if (shape == 2u) { let s = dot(d, axis); w = 1.0; if (O.p.w > 0.0) { w = 1.0 - smoothstep(0.0, O.p.w, abs(s)); } out = axis * sign(s); }
    else if (shape == 4u) { let r = length(d); w = smoothstep(O.p.w - O.n.w, O.p.w, r) * (1.0 - smoothstep(O.p.w, O.p.w + O.n.w, r)); out = d / max(r, 1e-6); } // spherical front
    else { w = 1.0; out = d / max(length(d), 1e-6); }
    if (w <= 0.0) { continue; }
    if ((O.k.w & 4u) != 0u) { w *= smoothstep(0.12, 0.55, length(surf[i].xyz)); } // only what lies open to the outside
    if ((O.k.w & 16u) != 0u) { w *= smoothstep(1.6, 3.2, u / (cv * max(MAT_TM[id], 0.4))); } // only what is hot enough to boil
    if (O.v.w == 0.0) { v = vec4f(v.xyz + w * (axis * O.v.x + out * O.v.y + cross(axis, d) * O.v.z), v.w); }
    if (O.d.w > 0.0) { let q = refp[i].w * 3u; let j = vec3f(rnd(q + 1u), rnd(q + 2u), rnd(q + 5u)) - 0.5; let s = length(O.d.xyz); v = vec4f(mix(v.xyz, O.d.xyz * (0.70 + 0.9 * rnd(q + 7u)) + j * s * 0.75, clamp(w * O.d.w, 0.0, 1.0)), v.w); } // carried off at a given velocity
    if (O.v.w != 0.0) { // pull towards the point, with some drag so that matter gathers instead of slingshotting
      let l = length(d); let t = -d / max(l, 1e-6); v = vec4f(v.xyz + w * (t * O.v.w * min(1.0, l / (0.25 * O.p.w))), v.w); v = vec4f(mix(v.xyz, O.n.xyz, O.n.w * (1.0 - smoothstep(0.20, 0.75, l / O.p.w))), v.w);
    }
    if (O.h.x != 0.0) { u = max(0.02, u + w * O.h.x * (0.75 + 0.5 * rnd(refp[i].w + U.seed))); }
    if (O.h.y > 0.0) { u = max(u, mix(u, O.h.y * cv, w)); }
    if (O.h.z > 0.0) { u = u * (1.0 - w * O.h.z) + w * O.h.z * 0.09 * cv; if (id != M_GAS) { h.w = min(1.0, max(h.w, w * 1.2 * O.h.z * f32(u / cv < MAT_TM[id]))); } }
    if ((O.k.w & 1u) != 0u) { h.w = min(h.w, 1.0 - w); }
    if (O.h.w > 0.0 && rnd(refp[i].w * 7u + U.seed) < w * O.h.w) { atomicAdd(&eaten[o], u32(clamp(p.w * O.n.w, 0.0, 4e9))); p.w = 0.0; break; }
  }
  m.z = bitcast<u32>(u); pos[i] = p; vel[i] = v; mat[i] = m; hold[i] = h;
}
`,uc=H+ro+`
struct T { n: u32, count: u32, pad: vec2u, dom: array<vec4u, 32>, c: array<vec4f, 16>, v: array<vec4f, 16>, own: array<vec4u, 16> }; // centre, radius; velocity, domain; which relic slots count
@group(0) @binding(0) var<uniform> U: T;
@group(0) @binding(1) var<storage, read> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read> mat: array<vec4u>;
@group(0) @binding(4) var<storage, read> hold: array<vec4f>;
@group(0) @binding(5) var<storage, read> surf: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> part: array<vec4f>;
struct S { a: vec4f, b: vec4f, c: vec4f, d: vec4f, e: vec4f, f: vec4f };
var<workgroup> acc: array<S, 128>;
@compute @workgroup_size(128)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  let root = w.x / 16u; let b = w.x % 16u; var s: S;
  let dom = U.dom[root / 4u][root % 4u]; let on = b < U.count && root * 2048u < U.n && u32(U.v[b].w) == dom;
  if (on) {
    let C = U.c[b]; let V = U.v[b];
    for (var k = 0u; k < 16u; k++) {
      let i = root * 2048u + l * 16u + k; let p = pos[i]; if (p.w <= 0.0) { continue; }
      let r = p.xyz - C.xyz; let r2 = dot(r, r); if (r2 > C.w * C.w) { continue; } let sl = slotOf(mat[i].w); if ((U.own[b][sl >> 5u] & (1u << (sl & 31u))) == 0u) { continue; }
      let v = vel[i].xyz - V.xyz; let id = matId(mat[i].w); let T = bitcast<f32>(mat[i].z) / MAT_CV[id]; let open = smoothstep(0.2, 0.7, length(surf[i].xyz));
      s.a += vec4f(r, 1.0) * p.w; s.b += vec4f(v, bitcast<f32>(mat[i].z)) * p.w; s.c += vec4f(cross(r, v), r2) * p.w;
      s.d += vec4f(r.x * r.x, r.y * r.y, r.z * r.z, 0.0) * p.w; s.d.w += p.w * dot(v, v); s.e += vec4f(r.x * r.y, r.x * r.z, r.y * r.z, 1.0 - hold[i].w) * p.w;
      let glow = open * max(T - 1.3, 0.0) * max(T - 1.3, 0.0); s.f += vec4f(r, 1.0) * glow;
    }
  }
  acc[l] = s; workgroupBarrier();
  if (l == 0u) {
    var t: S; if (on) { for (var k = 0u; k < 128u; k++) { let q = acc[k]; t.a += q.a; t.b += q.b; t.c += q.c; t.d += q.d; t.e += q.e; t.f += q.f; } }
    let o = w.x * 6u; part[o] = t.a; part[o + 1u] = t.b; part[o + 2u] = t.c; part[o + 3u] = t.d; part[o + 4u] = t.e; part[o + 5u] = t.f;
  }
}
`,dc=`
@group(0) @binding(0) var<uniform> U: vec4u; // roots
@group(0) @binding(1) var<storage, read> part: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> sums: array<vec4f>;
@compute @workgroup_size(16)
fn main(@builtin(local_invocation_index) b: u32) {
  for (var k = 0u; k < 6u; k++) { var s = vec4f(0.0); for (var r = 0u; r < U.x; r++) { s += part[(r * 16u + b) * 6u + k]; } sums[b * 6u + k] = s; }
}
`,fc=H+ro+`
struct D { lo: u32, hi: u32, steps: u32, ext: u32, dt: f32, cool: f32, pad: vec2f, acc: vec4f, e: array<Ext, 24> };
@group(0) @binding(0) var<uniform> U: D;
@group(0) @binding(1) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> mat: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> landed: array<atomic<u32>>;
fn pull(p: vec3f, t: f32) -> vec3f { var a = -U.acc.xyz; for (var k = 0u; k < U.ext; k++) { let E = U.e[k]; let x = E.pos + (E.vel + 0.5 * E.acc * t) * t - p; let r2 = max(dot(x, x), E.radius * E.radius * 0.5); a += x * (E.gm / (r2 * sqrt(r2))); } return a; }
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = U.lo + g.x; if (i >= U.hi) { return; } var p = pos[i]; if (p.w <= 0.0) { return; } var v = vel[i]; let h = U.dt / f32(U.steps); var t = 0.0;
  for (var s = 0u; s < U.steps; s++) {
    p = vec4f(p.xyz + v.xyz * h * 0.5, p.w); v = vec4f(v.xyz + pull(p.xyz, t + h * 0.5) * h, v.w); p = vec4f(p.xyz + v.xyz * h * 0.5, p.w); t += h;
    for (var k = 0u; k < U.ext; k++) { let E = U.e[k]; let x = p.xyz - (E.pos + (E.vel + 0.5 * E.acc * t) * t); if (dot(x, x) < E.radius * E.radius) { atomicAdd(&landed[k], u32(min(p.w * E.kind, 1e8))); p.w = 0.0; break; } }
    if (p.w <= 0.0) { break; }
  }
  let id = matId(mat[i].w); let u = bitcast<f32>(mat[i].z); mat[i].z = bitcast<u32>(u / (1.0 + U.cool * min(u / MAT_CV[id], 9.0) * U.dt));
  pos[i] = p; vel[i] = v;
}
`,pc=ro+_s+`
struct K { verts: u32, grid: u32, base: u32, slot: u32, lo: u32, hi: u32, flag: u32, cuts: u32, R: f32, spacing: f32, polar: f32, surfT: f32, first: u32, side: u32, heal: f32, burn: f32, cut: array<vec4f, 2>, rest: array<vec4f, 5>, hot: vec4f };
const PI = 3.14159265358979;
const FACES = array<mat3x3f, 6>(mat3x3f(0., 1., 0., 0., 0., 1., 1., 0., 0.), mat3x3f(0., -1., 0., 0., 0., 1., -1., 0., 0.), mat3x3f(-1., 0., 0., 0., 0., 1., 0., 1., 0.), mat3x3f(1., 0., 0., 0., 0., 1., 0., -1., 0.), mat3x3f(0., 1., 0., -1., 0., 0., 0., 0., 1.), mat3x3f(0., 1., 0., 1., 0., 0., 0., 0., -1.));
@group(0) @binding(0) var<uniform> U: K;
@group(0) @binding(1) var<storage, read> near: array<u32>;
@group(0) @binding(2) var<storage, read> names: array<u32>;
@group(0) @binding(3) var<storage, read> pos: array<vec4f>;
@group(0) @binding(4) var<storage, read> mat: array<vec4u>;
@group(0) @binding(5) var<storage, read> refp: array<vec4u>;
@group(0) @binding(6) var<storage, read_write> out: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> veil: array<atomic<u32>>; // how many whole (low half) and torn (high half) skin vertices rest on each particle
fn restT(f: f32) -> f32 { let x = clamp((f - 0.75) * 76.0, 0.0, 18.99); let i = u32(x); let a = U.rest[i / 4u][i % 4u]; let j = i + 1u; let b = U.rest[j / 4u][j % 4u]; return mix(a, b, fract(x)); }
fn inv3(m: mat3x3f) -> mat3x3f { let a = cross(m[1], m[2]); let b = cross(m[2], m[0]); let c = cross(m[0], m[1]); let d = dot(m[0], a); return transpose(mat3x3f(a, b, c)) * (1.0 / d); }
fn norm(v: vec3f, e: vec3f) -> vec3f { let l = length(v); return select(e, v / l, l > 1e-9); }
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let v = g.x; if (v >= U.verts) { return; }
  let w = U.grid + 1u; let r = v % (w * w); let t2 = tan((vec2f(f32(r % w), f32(r / w)) / f32(U.grid) * 2.0 - 1.0) * (PI / 4.0)); let X = normalize(FACES[v / (w * w)] * vec3f(t2, 1.0));
  let old0 = out[v * 4u]; let old2 = out[v * 4u + 2u]; var tear = select(old0.w, 0.0, U.first == 1u); var scorch = select(old2.w, 0.0, U.first == 1u);
  let gone = tear >= 1.0; let gas = (U.side & 256u) != 0u; let given = (U.side & 512u) != 0u;
  let inv = 1.0 / (U.R * vec3f(1.0, 1.0, U.polar)); let ih = 1.0 / (2.6 * U.spacing);
  var P: array<vec3f, 28>; var I: array<u32, 28>; var Q: array<vec4f, 28>; var n = 0u; var sw = 0.0; var m0 = vec3f(0.0); var m1 = vec3f(0.0); var heat = 0.0; var asked = 0u;
  for (var k = 0u; k < 28u; k++) {
    let t = near[v * 28u + k]; if (t == 0xFFFFFFFFu) { break; }
    let e = names[U.base + t]; let i = e & 0x7FFFFFFFu;
    if ((e & 0x80000000u) != U.flag || i < U.lo || i >= U.hi) { asked += 1u; continue; }
    let rf = refp[i]; let p = pos[i]; if (p.w <= 0.0 || tagSlot(rf.w) != U.slot || tagIndex(rf.w) != t) { asked += 1u; continue; }
    let x0 = bitcast<vec3f>(rf.xyz) * inv; var same = true;
    for (var c = 0u; c < U.cuts; c++) { let s = dot(x0, U.cut[c].xyz) - U.cut[c].w; if ((s > 0.0) != (((U.side >> c) & 1u) == 1u)) { same = false; } }
    if (!same) { continue; } if (gone) { atomicAdd(&veil[i], 65536u); continue; }
    asked += 1u; let q = min(length(x0 - X) * ih, 0.999); let o = 1.0 - q; let wt = select(o * o * o * o * (1.0 + 4.0 * q) + 0.0004, o * o + 0.002, gas);
    P[n] = p.xyz; I[n] = i; Q[n] = vec4f(x0, wt); n += 1u; sw += wt; m0 += x0 * wt; m1 += p.xyz * wt;
    let T = bitcast<f32>(mat[i].z) / MAT_CV[matId(mat[i].w)]; heat += wt * (T - restT(length(x0)));
  }
  if (gone) { // a torn vertex follows its living neighbours, so that no triangle is dragged across the gap
    let c = vec2i(i32(r % w), i32(r / w)); let face = v - r; var s = vec4f(0.0);
    for (var k = 0; k < 8; k++) { let d = array<vec2i, 8>(vec2i(1, 0), vec2i(-1, 0), vec2i(0, 1), vec2i(0, -1), vec2i(1, 1), vec2i(-1, -1), vec2i(1, -1), vec2i(-1, 1))[k]; let q = c + d; if (q.x < 0 || q.y < 0 || q.x >= i32(w) || q.y >= i32(w)) { continue; } let e = out[(face + u32(q.y) * w + u32(q.x)) * 4u]; if (e.w < 1.0) { s += vec4f(e.xyz, 1.0); } }
    if (s.w > 0.0) { out[v * 4u] = vec4f(s.xyz / s.w, 1.0); } return;
  }
  if (n < 6u || f32(n) < 0.45 * f32(asked)) { out[v * 4u] = vec4f(old0.xyz, 1.0); for (var k = 0u; k < n; k++) { atomicAdd(&veil[I[k]], 65536u); } return; }
  heat /= sw; let lam = 2e-4 * U.spacing * U.spacing; var F = mat3x3f(); var rough = 0.0;
  for (var turn = 0u; turn < 2u; turn++) {
  m0 /= sw; m1 /= sw; var M = mat3x3f(vec3f(lam, 0., 0.), vec3f(0., lam, 0.), vec3f(0., 0., lam)); var A = mat3x3f();
  for (var k = 0u; k < n; k++) { let a = Q[k].xyz - m0; let b = P[k] - m1; let wt = Q[k].w / sw; M[0] += a * (a.x * wt); M[1] += a * (a.y * wt); M[2] += a * (a.z * wt); A[0] += b * (a.x * wt); A[1] += b * (a.y * wt); A[2] += b * (a.z * wt); }
  F = A * inv3(M); var res = 0.0; var kept = 0.0; let was = sw; var s0 = vec3f(0.0); var s1 = vec3f(0.0); var s = 0.0;
  for (var k = 0u; k < n; k++) { let e = P[k] - m1 - F * (Q[k].xyz - m0); let d = length(e) / (U.R * U.spacing); res += min(d * d, 9.0) * Q[k].w / was; if (turn == 0u) { let r2 = d * d * 1.8; let q = Q[k].w / (1.0 + r2 * r2); Q[k].w = q; s += q; s0 += Q[k].xyz * q; s1 += P[k] * q; } }
  rough = sqrt(res); if (turn == 0u) { sw = s; m0 = s0; m1 = s1; }
  }
  let x = m1 + F * (X - m0);
  let N = cross(F[0], F[1]) * X.z + cross(F[1], F[2]) * X.x + cross(F[2], F[0]) * X.y; let area = length(N) / (U.R * U.R); let ta = normalize(cross(X, vec3f(0.31, 0.77, 0.55))); let f1 = F * ta; let f2 = F * cross(X, ta); let drawn = 0.5 * (dot(f1, f1) + dot(f2, f2)) / (U.R * U.R); // mean squared stretch along the surface
  let nn = norm(N, X);
  let east = normalize(vec3f(-X.y, X.x, 0.0) + vec3f(1e-5, 0.0, 0.0)); let e0 = F * east; let ee = norm(e0 - nn * dot(e0, nn), east);
  let T = select(max(0.02, U.surfT + heat), U.surfT + max(heat - 0.25, 0.0) * 0.8, gas);
  let soft = smoothstep(1.3, 2.2, T); // molten skin gives way sooner
  var now = max(smoothstep(mix(1.0, 0.45, soft), mix(1.55, 0.85, soft), rough), max(smoothstep(mix(2.6, 1.7, soft), mix(4.6, 3.0, soft), drawn), 1.0 - smoothstep(0.02, 0.12, area)));
  if (gas) { now = max(smoothstep(1.35, 2.2, rough), max(smoothstep(7.0, 13.0, drawn), 1.0 - smoothstep(0.004, 0.03, area))); } // clouds smear and swirl where a crust would crack
  if (!given) { tear = max(tear * (1.0 - U.heal * step(tear, 0.35)), now); scorch = max(scorch, select(max(smoothstep(0.95, 1.6, T), smoothstep(0.40, 0.85, rough)), max(smoothstep(1.1, 3.0, T), smoothstep(0.55, 1.5, rough)), gas)); }
  if (U.burn > 0.0) { let far = 0.5 - 0.5 * dot(X, U.hot.xyz); let ash = smoothstep(0.0, 0.35, U.burn * 1.75 - 1.05 * far - rnd(v * 7u + 3u) * 0.10 - 0.30 * (0.5 + 0.5 * sin(X.x * 5.0 + 1.3) * sin(X.y * 6.0 + 0.4) * sin(X.z * 5.5 + 2.1))); scorch = max(scorch, min(ash, scorch + U.hot.w)); } // ash and rock vapour spread around the world from the wound; the far side is the last to go dark
  let mark = select(1u, 65536u, tear > 0.08); for (var k = 0u; k < n; k++) { atomicAdd(&veil[I[k]], mark); }
  out[v * 4u] = vec4f(x, tear); out[v * 4u + 1u] = vec4f(nn, T); out[v * 4u + 2u] = vec4f(ee, scorch); out[v * 4u + 3u] = vec4f(F * X, rough);
}
`,U=2048,mc=0x80000000,hc=786432,gc=393216,_c=[6144,12288,24576,49152,73728],el={ball:0,beam:1,side:2,all:3,front:4},tl=1,nl=class{gpu;solver;bPos;bVel;bMat;bHold;bRef;bSurf;bKin;names;listBuf;part;sums;eaten;landed;veil;bVeil;domains=[];resting=[];adrift=[];relics=Array(64);shells=[];tpl=new Map;gasTpl=new Map;k={};profiles=new Map;sumsOf=new Map;nameFree=[[0,hc]];bankFree=[[0,gc/U]];dirty=!1;layout=0;onLayout=null;ops=[];fresh=new Set;trackRead;eatenRead;worker;jobs=new Map;snapBuf=null;snapBusy=!1;trash=[];uniforms=[];uniNext=0;frameNo=0;diag=[];limit=.004;owed=0;stepsNow=0;alive=0;time=0;gravity=1;awaited=new Set;events={gone:()=>{},swallowed:()=>{},born:()=>{},rested:()=>{}};callbacks=[];detail=49152;constructor(e,t=131072){this.gpu=e;let n=e.device;this.solver=new gs(e,t);let r=e=>i(n,e,gc*16);this.bPos=r(`bPos`),this.bVel=r(`bVel`),this.bMat=r(`bMat`),this.bHold=r(`bHold`),this.bRef=r(`bRef`),this.bSurf=r(`bSurf`),this.bKin=r(`bKin`),this.names=i(n,`names`,hc*4),this.listBuf=i(n,`lists`,t*4*2),this.part=i(n,`trackPart`,196608),this.sums=i(n,`trackSum`,1536),this.veil=i(n,`veil`,t*4),this.bVeil=i(n,`bVeil`,gc*4),this.eaten=i(n,`eaten`,64),this.landed=i(n,`landed`,96),this.trackRead=new o(n,`track`,1536,4),this.eatenRead=new o(n,`eaten`,64,4),this.worker=new Worker(new URL(new URL(`cluster.worker-p51Z0Clt.js`,import.meta.url).href,``+import.meta.url),{type:`module`}),this.worker.onmessage=e=>{let t=this.jobs.get(e.data.id);this.jobs.delete(e.data.id),t?.(e.data)}}static prepareSteps=36+_c.length*2;async compile(e){let t=this.gpu.device,n=(e,n,i)=>{this.k[e]=new r(t,e,n,`main`,i)};n(`fill`,ec,[`u`,`r`,`w`,`w`,`w`,`w`,`w`,`w`]),n(`moveA`,nc,[`u`,`r`,`r`,`r`,`r`,`w`,`w`,`w`]),n(`moveB`,rc,[`u`,`r`,`r`,`r`,`r`,`w`,`w`,`w`,`r`]),n(`moveC`,ic,[`u`,`r`,`r`,`w`]),n(`kill`,ac,[`u`,`w`]),n(`scale`,oc,[`u`,`w`,`w`,`w`,`w`,`w`]),n(`retag`,sc,[`u`,`w`]),n(`map`,cc,[`u`,`r`,`r`,`w`]),n(`brush`,lc,[`u`,`w`,`w`,`w`,`w`,`r`,`w`,`r`]),n(`track`,uc,[`u`,`r`,`r`,`r`,`r`,`r`,`w`]),n(`trackSum`,dc,[`u`,`r`,`w`]),n(`drift`,fc,[`u`,`w`,`w`,`w`,`w`]),n(`skin`,pc,[`u`,`r`,`r`,`r`,`r`,`r`,`w`,`w`]),await Promise.all([this.solver.compile(()=>e()),...Object.values(this.k).map(t=>t.compile().then(e))])}async prepare(e){let t=this.gpu.device;for(let[n,r]of _c.flatMap(e=>[[e,`ball`],[e,`gas`]])){let a=await ha(n,r),o=to(a),s=new Float32Array(n*4);for(let e=0;e<n;e++)s[e*4]=a.pos[e*3],s[e*4+1]=a.pos[e*3+1],s[e*4+2]=a.pos[e*3+2],s[e*4+3]=a.g[e];let c=i(t,`tpl${n}`,s.byteLength),l=i(t,`near${n}`,o.index.byteLength);t.queue.writeBuffer(c,0,s),t.queue.writeBuffer(l,0,o.index),(r===`gas`?this.gasTpl:this.tpl).set(n,{...a,gpu:c,near:l,skin:o}),e(),await new Promise(e=>setTimeout(e))}}layersOf(e){if(e.material===null)return{layers:e.layers,thermal:e.thermal};let t=e.material,n=e.thermal,r=t===I.Lava;return{layers:[{mat:t,to:1}],thermal:r?{surface:1.7,mantle:1.8,core:2.4}:{surface:Math.min(n.surface,ee[t].Tm*.8||n.surface),mantle:Math.min(n.mantle,(ee[t].Tm||9)*.85),core:Math.min(n.core,(ee[t].Tm||9)*1.3)}}}profileOf(e){let{layers:t,thermal:n}=this.layersOf(e),r=[e.mass.toPrecision(5),e.radius.toPrecision(5),...t.map(e=>`${e.mat}:${e.to}`),n.mantle,n.core].join(`|`),i=this.profiles.get(r);return i||(i=ua(e.mass,e.radius,t,n,la(e.mass,e.radius,t)),this.profiles.size>200&&this.profiles.clear(),this.profiles.set(r,i)),i}massSum(e,t){if(e.layers.every(e=>e.mat===I.Gas))return e.mass/t.g.reduce((e,t)=>e+t,0);let n=4/3*Math.PI*e.radius**3/t.n,r=0;for(let n=0;n<t.n;n++)r+=da(e.rho,Math.min(1,Math.hypot(t.pos[n*3],t.pos[n*3+1],t.pos[n*3+2])));return e.mass/(r*n)}domainOf(e){return e&&e.matter!==null?this.domains.find(t=>t.id===e.matter):void 0}tracked(e){return this.domainOf(e)?.bodies.find(t=>t.body===e)}restOf(e){return e.rest===null?void 0:this.resting.find(t=>t.id===e.rest)}get busy(){return this.domains.length>0}clumps(){return this.domains.flatMap(e=>e.clumps)}slotFree(){for(let e=0;e<64;e++)if(!this.relics[e])return e;return-1}take(e,t,n=!0){for(let n of e)if(n[1]>=t){let e=n[0];return n[0]+=t,n[1]-=t,e}return n&&this.limbo.length?(this.thaw(!0),this.onForget(),this.take(e,t,!1)):-1}limbo=[];memory=null;onForget=()=>{};free(e,t,n){this.memory?this.limbo.push({list:e,s:t,n,at:this.memory.now}):this.give(e,t,n)}thaw(e=!1){for(let t of[...this.limbo])(e||!this.memory||this.memory.oldest>t.at)&&(this.limbo.splice(this.limbo.indexOf(t),1),this.give(t.list,t.s,t.n))}give(e,t,n){e.push([t,n]),e.sort((e,t)=>e[0]-t[0]);for(let t=0;t+1<e.length;)e[t][0]+e[t][1]===e[t+1][0]?(e[t][1]+=e[t+1][1],e.splice(t+1,1)):t++;for(let t=e.length-1;t>=0;t--)e[t][1]||e.splice(t,1)}choose(e,t,n){let r=e.mass/t,i=this.used(),a=this.detail*(r>.5?1:r>.25?.5:r>.006?.25:.125)*(i>9e4?.25:i>58e3?.5:1),o=_c[0];for(let e of _c)e<=a*1.01&&e<=n&&(o=e);return o}get total(){return this.alive+this.resting.reduce((e,t)=>e+t.count,0)+this.adrift.reduce((e,t)=>e+t.count,0)}used(){return this.domains.reduce((e,t)=>e+Math.ceil(t.pieces.reduce((e,t)=>e+t.count,0)/U)*U,0)}wake(e,t,n=0,r=1/0){let i=e.filter(e=>e.alive&&e.kind!==`star`&&e.kind!==`blackhole`);if(!i.length)return null;let a=[...new Set(i.map(e=>this.domainOf(e)).filter(e=>!!e))],o=i.filter(e=>e.matter===null);if(!o.length&&a.length===1)return a[0].touched=0,a[0].calm=0,a[0];if(!a.length&&this.domains.length>=8){let e=i[0].pos,t=this.domains.map(t=>({x:t,d:_(t.org,e)/Math.max(t.scale,i[0].radius)})).sort((e,t)=>e.d-t.d)[0];if(t.d>60)return null;a.push(t.x)}let s=a[0],c=Math.max(n,...i.map(e=>e.mass),...a.flatMap(e=>e.bodies.map(e=>e.m0)));if(!s){let e=i.reduce((e,t)=>e+t.mass,0),t=f(i.reduce((e,t)=>p(e,t.pos,t.mass),[0,0,0]),1/e),n=f(i.reduce((e,t)=>p(e,t.vel,t.mass),[0,0,0]),1/e);s={id:tl++,org:t,vel:n,start:0,end:0,pieces:[],bodies:[],tau:1,scale:1,age:0,real:0,calm:0,touched:0,asked:!1,clumps:[],stirred:!1,injected:!1,thinned:0,calmer:0,heavy:0,slots:new Set},this.domains.push(s)}for(let e of a.slice(1))this.join(s,e);for(let e of o.sort((e,t)=>t.mass-e.mass)){let n=this.restOf(e),i=d(e.pos,s.org),a=d(e.vel,s.vel),o=[];if(n){if(o=[...n.slots],this.used()+n.count>this.solver.capacity)continue;n.count,s.pieces.push({kind:`bank`,start:n.start,count:n.count,pivot:[0,0,0],q:[...e.q],offset:i,vel:a,omega:[...e.omega],rigid:!0,warm:this.coolingOf(n)});for(let e of this.shells)e.owner===n&&(e.owner=s,e.done=!1,e.groups.clear());this.resting.splice(this.resting.indexOf(n),1),this.free(this.bankFree,n.blocks[0],n.blocks[1]),e.rest=null}else{let n=this.solver.capacity-this.used();if(n<_c[0])continue;let l=this.choose(e,c,Math.min(n,r)),u=this.slotFree();for(;u<0&&this.makeRoom();)u=this.slotFree();let d=u<0?-1:this.take(this.nameFree,l);for(;u>=0&&d<0&&this.makeRoom();)d=this.take(this.nameFree,l);if(u<0||d<0)continue;let f=this.profileOf(e),p=(f.layers.every(e=>e.mat===I.Gas)?this.gasTpl:this.tpl).get(l),m=t(e),h=new Float32Array(20);for(let t=0;t<20;t++)h[t]=da(f.T,Math.min(1,.75+t/76))+e.heat*this.hotness(.75+t/76);let g={slot:u,n:l,base:d,R:e.radius,polar:e.polar,tpl:p,restT:h,surfT:this.layersOf(e).thermal.surface+e.heat,look:m,id:e.id,uid:e.uid,seed:e.seed,material:e.material,cuts:[],share:1,gas:f.layers.every(e=>e.mat===I.Gas)};this.relics[u]=g,this.fresh.add(u),o=[u],s.pieces.push({kind:`fill`,start:0,count:l,fill:{relic:g,prof:f,center:i,vel:a,omega:[...e.omega],q:[...e.q],warm:e.heat,frost:e.frost}}),this.shell(g,s,0)}for(let e of o)s.slots.add(e);e.matter=s.id;let l=Math.sqrt(e.radius**3/(F*e.mass));s.tau=s.bodies.length?Math.min(s.tau,l):l,s.bodies.push({body:e,c:i,v:a,R:e.radius,R0:e.radius,ratio:0,m0:e.mass,mass:e.mass,w:[...e.omega],stir:0,slots:o,heat:0,heat0:-1,broken:0,axis:[0,0,1],hot:[0,0,0],glow:0,quiet:0,off:null,round:1})}return s.bodies.sort((e,t)=>t.mass-e.mass),s.scale=s.bodies[0]?.R??s.scale,s.touched=0,s.calm=0,s.asked=!1,this.dirty=!0,this.limit=Math.min(this.limit,.0045*s.tau),s.bodies.length?s:null}hotness(e){let t=x((e-.55)/.45,0,1);return t*t*(3-2*t)}join(e,t){if(e===t)return;let n=d(t.org,e.org),r=d(t.vel,e.vel);for(let i of t.pieces)e.pieces.push({...i,pivot:i.pivot??[0,0,0],offset:u(i.offset??[0,0,0],n),vel:u(i.vel??[0,0,0],r),...i.fill?{fill:{...i.fill,center:u(i.fill.center,n),vel:u(i.fill.vel,r)}}:{}});for(let i of t.bodies)i.c=u(i.c,n),i.v=u(i.v,r),i.body.matter=e.id,e.bodies.push(i);for(let n of this.shells)n.owner===t&&(n.owner=e);e.tau=Math.min(e.tau,t.tau),e.scale=Math.max(e.scale,t.scale),e.calm=0,e.touched=0,e.asked=!1;for(let n of t.slots)e.slots.add(n);e.stirred||=t.stirred,e.injected||=t.injected,this.domains.splice(this.domains.indexOf(t),1),this.dirty=!0}inject(e,t,n){let r=t.pos.length/4,i=this.slotFree();if(i<0||this.used()+r>this.solver.capacity)return null;let a=this.take(this.nameFree,Math.ceil(r/256)*256);if(a<0)return null;for(let e=0;e<r;e++)t.mat[e*4+3]=t.mat[e*4+3]&15|i<<4,t.ref[e*4+3]=t.ref[e*4+3]&15|i<<4|e<<10;let o={slot:i,n:Math.ceil(r/256)*256,base:a,R:n.R,polar:1,tpl:null,restT:new Float32Array(20),surfT:0,look:null,id:n.id,uid:-1,seed:n.seed,material:null,cuts:[],share:1,gas:!!n.gas};return this.relics[i]=o,e.slots.add(i),e.pieces.push({kind:`raw`,start:0,count:r,raw:t}),e.injected=!0,e.stirred=!0,e.touched=0,e.calm=0,e.asked=!1,this.dirty=!0,o}open(e,t,n,r){let i={id:tl++,org:e,vel:t,start:0,end:0,pieces:[],bodies:[],tau:r,scale:n,age:0,real:0,calm:0,touched:0,asked:!1,clumps:[],stirred:!0,injected:!0,thinned:0,calmer:0,heavy:0,slots:new Set};return this.domains.push(i),i}shell(e,t,r,a){if(!e.tpl||!e.look)return null;let o=this.gpu.device,s=e.tpl.skin.verts*64,c=i(o,`skin-${e.id}`,s),l={relic:e,owner:t,side:r,buf:c,uni:o.createBuffer({size:256,usage:n.UNIFORM|n.COPY_DST}),fresh:!a,done:!1,left:5,visible:!0,groups:new Map};return a&&this.copies.push([a.buf,c,s]),this.shells.push(l),l}copies=[];dropShell(e){this.shells.splice(this.shells.indexOf(e),1),this.trash.push({b:e.buf,at:this.frameNo},{b:e.uni,at:this.frameNo})}act(e,t){this.ops.length<16&&this.ops.push({d:e,op:t}),e.touched=0,e.calm=0,e.stirred=!0,e.asked=!1}cut(e,t,n){for(let r of new Set(this.shells.filter(t=>t.owner===e).map(e=>e.relic))){let i=e.bodies.find(e=>e.body.uid===r.uid);if(!i||r.cuts.length>=2)continue;let a=A(D(i.body.q),n),o=[a[0],a[1],a[2]*r.polar],s=g(o),c=m(d(t,i.c),n)/(r.R*s);if(Math.abs(c)>.985)continue;let l=1<<r.cuts.length;r.cuts.push({n:f(o,1/s),d:c});for(let t of this.shells.filter(t=>t.owner===e&&t.relic===r))this.shell(r,e,t.side|l,t)}e.stirred=!0}maxAdvance(){return this.busy?Math.max(0,this.maxSteps()*this.limit*.86-this.owed):1/0}allow=2;maxSteps(){return x(Math.floor(this.allow),1,24)}afford(e){if(!(e>0)||this.stepsNow<1)return;let t=this.stepsNow>=Math.floor(this.allow);e>14.5?this.allow-=.22:e>12.8?this.allow-=.04:t&&e<11.2&&(this.allow+=.05),this.allow=x(this.allow,1,24)}uni(e){let t=e.byteLength<=256?256:4096,r=this.uniforms.slice(this.uniNext).findIndex(e=>e.size===t);if(r>=0){r+=this.uniNext;let e=this.uniforms[r];this.uniforms[r]=this.uniforms[this.uniNext],this.uniforms[this.uniNext]=e}else this.uniforms.splice(this.uniNext,0,{b:this.gpu.device.createBuffer({size:t,usage:n.UNIFORM|n.COPY_DST}),size:t});let i=this.uniforms[this.uniNext++].b;return this.gpu.device.queue.writeBuffer(i,0,e),i}run(e,t,n,...r){e.setPipeline(this.k[t].pipeline),e.setBindGroup(0,this.k[t].bind(...r)),e.dispatchWorkgroups(n)}rebuild(e){this.onLayout?.(e);let t=this.solver,r=this.gpu.device,i=t.n,a=0;if(i>0)for(let[n,r]of[[t.idPos,t.sPos],[t.idVel,t.sVel],[t.idMat,t.sMat],[t.idHold,t.sHold],[t.idSurf,t.sNrm],[t.idRef,t.sRef]])e.copyBufferToBuffer(n,0,r,0,i*16);let o=[],s=e.beginComputePass({label:`rebuild`});for(let e of this.domains){e.start=a;let n={kind:`keep`,start:a,count:0};for(let n of e.pieces){let e=Math.ceil(n.count/256);if(n.kind===`fill`)this.run(s,`fill`,e,this.fillUni(n.fill,a),n.fill.relic.tpl.gpu,t.idPos,t.idVel,t.idMat,t.idHold,t.idRef,t.idSurf);else if(n.kind===`raw`)o.push([n.raw,a]);else{let r=n.kind===`bank`,i=this.moveUni(n,a);this.run(s,`moveA`,e,i,this.listBuf,r?this.bPos:t.sPos,r?this.bVel:t.sVel,r?this.bSurf:t.sNrm,t.idPos,t.idVel,t.idSurf),this.run(s,`moveB`,e,i,this.listBuf,r?this.bMat:t.sMat,r?this.bHold:t.sHold,r?this.bRef:t.sRef,t.idMat,t.idHold,t.idRef,r?this.bPos:t.sPos)}a+=n.count}let r=Math.ceil(a/U)*U;r>a&&this.run(s,`kill`,Math.ceil((r-a)/256),this.uni(new Uint32Array([a,r,0,0])),t.idPos),e.end=r,a=r,n.count=r-e.start,e.pieces=[n]}s.end(),t.n=a,this.layout++,this.dirty=!1;for(let[i,a]of o){let o=i.pos.length/4,s=r.createBuffer({size:o*80,usage:n.COPY_SRC|n.COPY_DST});[i.pos,i.vel,i.mat,i.hold,i.ref].forEach((e,t)=>r.queue.writeBuffer(s,t*o*16,e)),[t.idPos,t.idVel,t.idMat,t.idHold,t.idRef].forEach((t,n)=>e.copyBufferToBuffer(s,n*o*16,t,a*16,o*16)),e.clearBuffer(t.idSurf,a*16,o*16),this.trash.push({b:s,at:this.frameNo})}a>0&&this.map(e,0,a,!1)}map(e,t,n,r){let i=new Uint32Array(20);i.set([t,n,r?mc:0,0]),this.relics.forEach((e,t)=>{e&&(i[4+t]=e.base)});let a=new Uint32Array(68);a.set(i.subarray(0,4)),this.relics.forEach((e,t)=>{e&&(a[4+t]=e.base)});let o=e.beginComputePass({label:`names`});this.run(o,`map`,Math.ceil((n-t)/256),this.uni(a),r?this.bPos:this.solver.idPos,r?this.bRef:this.solver.idRef,this.names),o.end()}fillUni(e,t){let n=new ArrayBuffer(3392),r=new Float32Array(n),i=new Uint32Array(n),{relic:a,prof:o}=e,s=a.tpl,c=4/3*Math.PI*a.R**3/s.n,l=o.layers,u=1-a.polar**2,d=Math.sqrt(Math.max(0,u)),f=d>.05?3/u*(1-Math.sqrt(1-u)*Math.asin(d)/d):1,p=a.gas?a.polar**2*f-1:(1+.055*Math.min(1,Math.max(0,o.eta[0]-1)/.6))*f-1;i.set([t,s.n,a.slot,+!!a.gas]),r.set([...e.center,a.R,...e.vel,fa*s.spacing*a.R,...e.omega,a.polar,...e.q],4),r.set([this.massSum(o,s),p,o.Kscale*(a.gas?pa[s.n]:1),c,o.rho[0],e.warm,e.frost,0],20),r.set([l[0]?.to??1,l[1]?.to??1,l[2]?.to??1,1],28),i.set([l[0].mat,(l[1]??l[0]).mat,(l[2]??l[1]??l[0]).mat,(l[2]??l[1]??l[0]).mat],32);for(let e=0;e<=200;e++)r.set([o.rho[e],o.eta[e],o.P[e],o.T[e]],36+e*4);return r.set([o.rho[200],o.eta[200],o.P[200],o.T[200]],840),this.uni(n)}moveUni(e,t){let n=new ArrayBuffer(96),r=new Float32Array(n);return new Uint32Array(n).set([e.list??e.start,t,e.count,(e.list===void 0?0:1)|(e.rigid?2:0)|(e.join?4:0)]),r.set([...e.pivot??[0,0,0],e.warm??1,...e.q??[0,0,0,1],...e.offset??[0,0,0],0,...e.vel??[0,0,0],0,...e.omega??[0,0,0],0],4),this.uni(n)}encode(e,t,n,r,i,a){let o=this.solver;this.frameNo++,this.uniNext=0,this.callbacks=[],this.limbo.length&&this.thaw(),this.clock+=r,this.lately=r;for(let e of this.resting)e.coolAt+=r;for(;this.trash.length&&this.trash[0].at<this.frameNo-4;)this.trash.shift().b.destroy();for(let e of this.domains)e.age+=r,e.real+=i,e.touched+=i;let s=this.dirty;s&&this.rebuild(e);for(let[t,n,r]of this.copies)e.copyBufferToBuffer(t,0,n,0,r);if(this.copies=[],o.n>0&&(r>0||this.owed>1e-9||this.ops.length||s)){let i=this.ops.length>0;i&&this.brush(e);let c=r+this.owed,l=this.domains.map(e=>this.extOf(t,e,n,r,this.owed)),u=this.fresh.size>0;this.owed=0;let p=this.relics.map((e,t)=>{if(!e)return;let n=this.domains.flatMap(e=>e.bodies).find(t=>t.body.uid===e.uid)??this.domains[0]?.bodies[0];return{center:n?.c??[0,0,0],vel:n?.v??[0,0,0],omega:n?.w??[0,0,0],qHold:[0,0,0,1],radius:e.R,fresh:this.fresh.has(t),base:e.base}});o.setWorld(this.domains.map((e,t)=>{let i=n.get(e),a=r>0?f(d(e.vel,i.vel),1/r):[0,0,0],o=e.bodies[0];return{start:e.start,end:e.end,center:o?o.c:[0,0,0],scale:e.scale,acc:a,ext:l[t]}}),p);let m=Math.max(.001,...this.diag.map(e=>e.closing)),h=Math.min(...this.domains.map(e=>e.tau)),g=Math.min(.015*h,.3/m),_=Math.min(g,Math.max(this.limit*.86,g*.02)),v=c>0?Math.min(24,Math.max(1,Math.ceil(c/_-1e-6)+ +(this.limit<g&&this.allow>1.6))):0;o.timer.begin(),o.encode(e,{...ps,theta:b(.98,ps.theta,C(1.2,3,this.allow)),advance:c,dt:g,steps:v,gravity:this.gravity,cool:a,walkEvery:x(Math.floor(.19/(m*_)),1,6)},u,s||i),this.stepsNow=v,u&&this.fresh.clear();let y=o.readClock(e,e=>{this.owed+=Math.max(0,c-e.time),e.limit>0&&e.steps>0&&(this.limit=x(e.limit,1e-5,.015*h*1.2)),this.time=e.time});y&&this.callbacks.push(y);let S=this.layout,w=this.domains.map(e=>({D:e,start:e.start,end:e.end}));this.callbacks.push(o.readDiag(e,e=>{if(S===this.layout){this.diag=e,this.alive=e.reduce((e,t)=>e+t.count,0);for(let{D:t,start:n,end:r}of w)t.clumps=e.slice(n/U,r/U).filter(e=>e.mass>0&&isFinite(e.x+e.y+e.z+e.px+e.py+e.pz)).map(e=>({dom:t.id,m:e.mass,x:t.org[0]+e.x/e.mass,y:t.org[1]+e.y/e.mass,z:t.org[2]+e.z/e.mass,vx:t.vel[0]+e.px/e.mass,vy:t.vel[1]+e.py/e.mass,vz:t.vel[2]+e.pz/e.mass}))}})),this.swallow(e,l,t),this.track(e),this.callbacks.push(o.timer.end(e))}this.drift(e,t,n,r,i,a),this.skins(e)}after(){for(let e of this.callbacks)e();this.callbacks=[]}extList=[];extOf(e,t,n,r,i){let a=n.get(t),o=Math.min(90,Math.floor(192/this.domains.length)),s=[],c=Math.max(t.bodies.reduce((e,t)=>e+t.m0,0),1e-9);for(let o of e.bodies){if(!o.alive||o.leaving||o.matter!==null)continue;let e=n.get(o)??o,l=r>0?f(d(o.vel,e.vel),1/r):[0,0,0],u=d(e.pos,a.pos),m=d(e.vel,a.vel),h=o.kind===`blackhole`,_=Math.max(g(u),o.radius);s.push({w:o.mass/(_*_)+(_<4*(o.radius+3*t.scale)?1e12/_:0),b:o,e:{pos:p(u,m,-i),vel:m,acc:l,gm:F*o.mass,radius:o.radius*(h?1:.975),kind:o.kind===`comet`?0:2e8/c}})}for(let e of this.domains)if(e!==t)for(let t of e.clumps)s.push({w:t.m/Math.max(1e-9,(t.x-a.pos[0])**2+(t.y-a.pos[1])**2+(t.z-a.pos[2])**2),b:null,e:{pos:d([t.x,t.y,t.z],a.pos),vel:d([t.vx??0,t.vy??0,t.vz??0],a.vel),acc:[0,0,0],gm:F*t.m,radius:e.scale*.6,kind:0}});return s.length>o&&(s.sort((e,t)=>t.w-e.w),s.length=o),this.extList[this.domains.indexOf(t)]=s.map(e=>e.b),s.map(e=>e.e)}swallow(e,t,n){let r=this.domains.map((e,n)=>({D:e,who:this.extList[n],ext:t[n]}));if(!t.some(e=>e.some(e=>e.kind>0)))return;let i=this.solver.readAbsorb(e,e=>{let t=0;for(let{D:n,who:i,ext:a}of r)for(let r=0;r<a.length;r++,t++){let o=i[r];if(!o||a[r].kind<=0)continue;let s=a[r].kind,c=e[t*8]/s;if(!(c>0))continue;let l=[e[t*8+1]/(s*.01),e[t*8+2]/(s*.01),e[t*8+3]/(s*.01)];o.vel=p(o.vel,l,1/(o.mass+c)),o.mass+=c;let m=g(l)>0?v(f(l,-1)):[0,0,1];this.events.swallowed(o,c,e[t*8+5]/(s*.001),n.bodies[0]?v(d(u(n.org,n.bodies[0].c),o.pos)):m)}});i&&this.callbacks.push(i)}track(e){let t=this.domains.flatMap(e=>e.bodies.map(t=>({D:e,t,c:[...t.c],v:[...t.v],r:t.R*(t.ratio?1.22:1.1)}))).slice(0,16),n=this.layout,r=this.solver.n/U;if(!t.length)return;let i=new ArrayBuffer(1296),a=new Uint32Array(i),o=new Float32Array(i);a[0]=this.solver.n,a[1]=t.length,this.domains.forEach(e=>{for(let t=e.start/U;t<e.end/U;t++)a[4+t]=e.id}),t.forEach((e,t)=>{o.set([...e.c,e.r],132+t*4),o.set([...e.v,e.D.id],196+t*4);let n=260+t*4;if(e.t===e.D.bodies[0])a.set([0xffffffff,0xffffffff],n);else for(let t of e.t.slots)a[n+(t>>5)]|=1<<(t&31)});let s=e.beginComputePass({label:`track`}),c=this.solver;this.run(s,`track`,r*16,this.uni(i),c.idPos,c.idVel,c.idMat,c.idHold,c.idSurf,this.part),this.run(s,`trackSum`,1,this.uni(new Uint32Array([r,0,0,0])),this.part,this.sums),s.end();let l=this.clock,u=this.trackRead.copy(e,this.sums);u&&this.callbacks.push(()=>u(e=>{if(n!==this.layout)return;let r=new Float32Array(e),i=this.clock-l;t.forEach((e,t)=>this.found(e,r.subarray(t*24,t*24+24),i))}))}clock=0;lately=0;found(e,t,n){let{t:r,D:i}=e,a=t[3];if(!i.bodies.includes(r))return;if(!(a>0)||!isFinite(t[11]+t[4])){r.mass=0;return}let o=[t[0]/a,t[1]/a,t[2]/a],s=[t[4]/a,t[5]/a,t[6]/a],c=u(e.c,o),l=u(e.v,s),g=d([t[8],t[9],t[10]],f(h(o,s),a)),y=Math.max(1e-30,t[11]-a*m(o,o)),b=f(g,1.5/y),S=Math.sqrt(y/a);r.ratio||=r.R0/S,r.R=S*r.ratio,r.mass=a,r.w=b,r.heat=t[7],r.heat0<0&&(r.heat0=r.heat),r.broken=t[19]/a,r.stir=Math.sqrt(Math.max(0,t[15]/a-m(s,s)-m(b,f(g,1/a))));let C=p(c,l,n);r.off||=_(C,r.c)<.01*r.R?d(C,r.c):[0,0,0];let w=d(C,r.off),T=_(w,r.c);r.v=l,r.c=T<r.R*.12?u(f(r.c,.55),f(w,.45)):w;let E=t[23];r.glow=E,r.hot=E>0?[t[20]/E+e.c[0]-c[0],t[21]/E+e.c[1]-c[1],t[22]/E+e.c[2]-c[2]]:[0,0,0];let D=[t[12]/a-o[0]*o[0],t[13]/a-o[1]*o[1],t[14]/a-o[2]*o[2],t[16]/a-o[0]*o[1],t[17]/a-o[0]*o[2],t[18]/a-o[1]*o[2]],O=(D[0]+D[1]+D[2])/3,k=Math.sqrt((D[0]-O)**2+(D[1]-O)**2+(D[2]-O)**2+2*(D[3]**2+D[4]**2+D[5]**2))/Math.max(O,1e-12),A=S/Math.max(r.R0,1e-9);r.round=x((.62-k)/.35,0,1)*x((1.254-A)/.4,0,1);let j=r.axis;for(let e=0;e<6;e++)j=v([D[0]*j[0]+D[3]*j[1]+D[4]*j[2]+1e-12,D[3]*j[0]+D[1]*j[1]+D[5]*j[2],D[4]*j[0]+D[5]*j[1]+D[2]*j[2]]);r.axis=j}follow(e){for(let t of[...this.domains])for(let n of[...t.bodies]){n.c=p(n.c,n.v,e);let r=n.body;r.pos=u(t.org,n.c),r.vel=u(t.vel,n.v),r.mass=n.mass,r.radius=n.R,r.omega=n.w;let i=g(n.w);i>0&&(r.q=O(E(k(f(n.w,1/i),i*e),r.q)));let a=t.bodies.find(e=>e!==n&&e.m0>=n.m0&&_(e.c,n.c)<.62*e.R+.25*Math.min(n.R,e.R)&&g(d(e.v,n.v))<1.15*Math.sqrt(133.486*(e.mass+n.mass)/Math.max(e.R,1e-9)));n.quiet=a?n.quiet+1:0,(n.mass<.05*n.m0||a&&n.quiet>14)&&(t.bodies.splice(t.bodies.indexOf(n),1),r.matter=-1,r.alive=!1,r.leaving=!0,this.events.gone(r,a?.body??null))}}brush(e){let t=this.ops.splice(0),n=new ArrayBuffer(2064),r=new Uint32Array(n),i=new Float32Array(n);r[0]=this.solver.n,r[1]=t.length,r[2]=Math.random()*1e9>>>0,this.domains.forEach(e=>{for(let t=e.start/U;t<e.end/U;t++)r[4+t]=e.id});let a=[];t.forEach(({d:e,op:t},n)=>{let o=132+n*24,s=t.remove?1e6/Math.max(e.bodies.reduce((e,t)=>e+t.m0,0),1e-9):0;i.set([...t.at,t.radius,...t.axis??[0,0,1],t.remove?s:t.length??0,t.along??0,t.out??0,t.swirl??0,t.pull??0,t.heat??0,t.toT??0,t.cool??0,t.remove??0],o),r.set([el[t.shape]|Math.round((t.soft??1)*15)<<4,e.id,t.slot??255,+!!t.crack|(t.open?4:0)|(t.boiling?16:0)],o+16),t.drive&&i.set([...t.drive,t.grip??1],o+20),t.onEaten&&a.push({i:n,s,cb:t.onEaten})});let o=this.solver,s=e.beginComputePass({label:`brush`});if(this.run(s,`brush`,Math.ceil(o.n/256),this.uni(n),o.idPos,o.idVel,o.idMat,o.idHold,o.idRef,this.eaten,o.idSurf),s.end(),a.length){let t=this.eatenRead.copy(e,this.eaten);e.clearBuffer(this.eaten),t&&this.callbacks.push(()=>t(e=>{let t=new Uint32Array(e);for(let e of a)e.cb(t[e.i]/e.s)}))}}drift(e,t,n,r,i,a){for(let o of[...this.adrift]){if(o.born+=r,o.real+=i,(o.real>240||this.adrift.length>4&&o===this.adrift[0])&&(o.fade-=i/5),o.fade<=0){this.adrift.splice(this.adrift.indexOf(o),1),this.free(this.bankFree,o.blocks[0],o.blocks[1]),this.tidy();continue}if(r<=0)continue;let s=n.get(o),c=t.bodies.filter(e=>e.alive&&!e.leaving).map(e=>({b:e,w:e.mass/Math.max(1e-9,_(e.pos,o.org))**2})).sort((e,t)=>t.w-e.w).slice(0,24).map(e=>e.b),l=new ArrayBuffer(1200),u=new Uint32Array(l),p=new Float32Array(l),m=1e9;for(let e of c)m=Math.min(m,Math.sqrt(e.radius**3/(F*this.gravity*e.mass+1e-30)));let h=x(Math.ceil(r/(.08*m)),1,40);u.set([o.start,o.start+o.count,h,c.length]),p.set([r,a,0,0,...f(d(o.vel,s.vel),1/r),0],4),c.forEach((e,t)=>{let i=n.get(e)??e,a=f(d(e.vel,i.vel),1/r);p.set([...d(i.pos,s.pos),F*this.gravity*e.mass,...d(i.vel,s.vel),e.radius,...a,1e6/Math.max(o.mass,1e-9)],12+t*12)});let g=e.beginComputePass({label:`drift`});this.run(g,`drift`,Math.ceil(o.count/64),this.uni(l),this.bPos,this.bVel,this.bMat,this.landed),g.end()}}veiled=!1;skins(e){let t=this.shells.filter(e=>!e.done&&(`pieces`in e.owner||e.owner.count>0)),n=t.some(e=>`pieces`in e.owner);if((n||this.veiled)&&e.clearBuffer(this.veil),this.veiled=n,!t.length)return;let r=e.beginComputePass({label:`skins`}),i=this.solver,a=this.gpu.device.queue;for(let e of t){let t=e.relic,n=t.tpl,o=`pieces`in e.owner,s=e.owner,c=e.owner.start,l=o?s.end:c+e.owner.count,u=o?s.bodies.find(e=>e.slots.includes(t.slot))??s.bodies[0]:void 0;a.writeBuffer(e.uni,0,this.skinUni(t,e.side,c,l,o,e.fresh,u,o?s.tau:1));let d=o?`live`:`rest`,f=e.groups.get(d);f||(f=this.k.skin.bind(e.uni,n.near,this.names,o?i.idPos:this.bPos,o?i.idMat:this.bMat,o?i.idRef:this.bRef,e.buf,o?this.veil:this.bVeil),e.groups.set(d,f)),r.setPipeline(this.k.skin.pipeline),r.setBindGroup(0,f),r.dispatchWorkgroups(Math.ceil(n.skin.verts/64)),e.fresh=!1,!o&&--e.left<=0&&(e.done=!0)}r.end()}skinUni(e,t,n,r,i,a,o,s=1){let c=e.tpl,l=new ArrayBuffer(256),u=new Uint32Array(l),d=new Float32Array(l);return u.set([c.skin.verts,c.skin.grid,e.base,e.slot,n,r,i?0:mc,e.cuts.length]),d.set([e.R,c.spacing,e.polar,e.surfT],8),u.set([+!!a,t|(e.gas?256:0)],12),d[14]=.02,d[15]=o?x((o.broken-.42)*1.8,0,1)*x(o.glow/160-.1,0,1):0,o&&g(o.hot)>0&&d.set([...A(D(o.body.q),v(o.hot)),Math.min(1,this.lately/(3*s))],44),e.cuts.forEach((e,t)=>d.set([...e.n,e.d],16+t*4)),d.set(e.restT,24),l}coolingOf(e){return 1/(1+e.coolAt/2500)}settle(e,t=!1){for(let n of this.domains){if(this.forced.has(n)){n.asked||this.dirty||this.snapBusy||(n.asked=!0,this.rest(n,e,!0));continue}n.calm=n.bodies.some(e=>e.stir<.05*Math.sqrt(133.486*Math.max(e.mass,1e-12)/e.R)+.002&&!n.bodies.some(t=>t!==e&&_(e.c,t.c)<1.6*(e.R+t.R)))||!n.bodies.length?n.calm+1:0;let r=n.free?n.touched>(n.near?.kind===`blackhole`?26:8):n.age>(n.stirred?5:1.2)*n.tau&&n.real>2.5&&n.touched>2.2,i=n.bodies[0];if(i&&i.broken>.05&&(n.stirred=!0),i){n.calmer=i.stir>.17*Math.sqrt(133.486*Math.max(i.mass,1e-12)/i.R)?0:n.calmer+1,n.heavy=this.allow<1.25&&this.stepsNow>0?n.heavy+1/60:Math.max(0,n.heavy-1/60);let e=n.calmer>90&&n.thinned<2&&n.end-n.start>20480&&n.touched>1.5,t=n.heavy>1.6&&n.thinned<6&&n.end-n.start>45e3;if(n.stirred&&(e||t)&&!this.dirty&&!this.snapBusy&&!this.ops.length&&i.broken>.05){n.thinned++,n.calmer=0,n.heavy=-2,this.thin(n);continue}}n.bodies.some(e=>this.awaited.has(e.body))?n.calm=0:n.asked||this.dirty||this.snapBusy||!(t||r&&n.calm>70)||(n.asked=!0,this.rest(n,e))}}async snapshot(){if(this.snapBusy)return null;this.snapBusy=!0;let e=this.solver,t=this.gpu.device,r=e.n,i=r*16;this.snapBuf||=t.createBuffer({label:`snapshot`,size:e.capacity*80,usage:n.MAP_READ|n.COPY_DST});try{let n=t.createCommandEncoder();[e.idPos,e.idVel,e.idMat,e.idSurf,e.idRef].forEach((e,t)=>n.copyBufferToBuffer(e,0,this.snapBuf,t*i,i)),t.queue.submit([n.finish()]),await this.snapBuf.mapAsync(GPUMapMode.READ,0,i*5);let a=this.snapBuf.getMappedRange(0,i*5).slice(0);return this.snapBuf.unmap(),{n:r,pos:new Float32Array(a,0,r*4),vel:new Float32Array(a,i,r*4),mat:new Uint32Array(a,i*2,r*4),surf:new Float32Array(a,i*3,r*4),ref:new Uint32Array(a,i*4,r*4)}}catch{return null}finally{this.snapBusy=!1}}async thin(e){let t=this.layout,{start:n,end:r}=e,i=await this.snapshot();if(!i||t!==this.layout)return;let a=tl++,o=this.relics.map(e=>e?e.tpl?e.R*(1-3.5*e.tpl.spacing):1e9:0),s=0;for(let e=n;e<r;e+=97)s=Math.max(s,i.pos[e*4+3]);let c=await new Promise(e=>{this.jobs.set(a,e);let t={id:a,thin:!0,pos:i.pos,vel:i.vel,mat:i.mat,surf:i.surf,ref:i.ref,lo:n,hi:r,deep:o,cap:s*2.4};this.worker.postMessage(t,[i.pos.buffer])});if(t!==this.layout||this.dirty||!this.domains.includes(e)||c.pairs.length<3e3)return;let l=this.gpu.device.queue,u=c.singles.length;l.writeBuffer(this.listBuf,0,c.singles),l.writeBuffer(this.listBuf,u*4,c.pairs),e.pieces=[{kind:`keep`,start:0,count:u,list:0},{kind:`keep`,start:0,count:c.pairs.length/2,list:u,join:!0}],this.dirty=!0}async examine(e,t=.004){let n=this.layout,r=e.map(e=>[e.start,e.end]),i=this.clock,a=await this.snapshot();if(!a||n!==this.layout)return null;let o=tl++,s=await new Promise(e=>{this.jobs.set(o,e);let n={id:o,n:a.n,pos:a.pos,vel:a.vel,mat:a.mat,surf:a.surf,ref:a.ref,ranges:r,G:F*this.gravity,minMass:t};this.worker.postMessage(n,[a.pos.buffer])});return n===this.layout?{r:s,stamp:i,layout:n}:null}async rest(e,t,n=!1){let r=await this.examine([e],.0012);if(!r||!this.domains.includes(e)||this.dirty){e.asked=!1,e.calm=0;return}let{r:i}=r,a=this.clock-r.stamp,o=e.free?[]:i.clumps.filter(e=>e.count>=200),s=n?o:o.filter(t=>t.rms<.07*t.escape+.004&&(t.brisk<.004||e.age>40*e.tau)&&!o.some(e=>e!==t&&e.mass>.002*t.mass&&this.contact(t,e)<2.5*Math.sqrt(t.radius**3/(66.743*t.mass)))),c=o.filter(e=>!s.includes(e));if(this.forced.delete(e),!s.length&&(c.length||i.loose.count<0)){e.asked=!1,e.calm=10;return}let l=!c.length&&!e.stirred&&!e.injected&&i.loose.count===0&&s.length===e.bodies.length&&e.bodies.every(t=>t.broken<.035&&Math.abs(t.mass/t.m0-1)<.002&&Math.abs(t.heat-t.heat0)<.02*(t.heat0+.05*t.mass)&&Math.abs(t.R/t.R0-1)<.02&&!this.shells.some(t=>t.owner===e&&t.relic.cuts.length)),m=t=>e.bodies.filter(e=>_(e.c,p(t.c,t.v,a))<.5*t.radius).sort((e,t)=>t.m0-e.m0)[0]??(()=>{let n=t.slots[0];if(!(!n||n.mass<.5*t.mass||o.some(e=>e!==t&&e.slots.some(e=>e.slot===n.slot&&e.mass>n.mass))))return e.bodies.filter(e=>e.slots.includes(n.slot)).sort((e,t)=>t.m0-e.m0)[0]})();if(l&&s.every(e=>m(e)&&e.slots.length===1)){for(let e of s){let t=m(e),n=t.body,r=g(e.w);n.q=O(r>0?E(k(f(e.w,1/r),r*a),e.slots[0].q):e.slots[0].q),n.mass=t.m0,n.radius=t.R0,n.matter=null,this.release(this.relics[e.slots[0].slot])}this.shut(e);return}let h=new Map(s.map((e,t)=>[i.clumps.indexOf(e),t])),v=s.map(()=>[]),y=[];for(let t=e.start;t<e.end;t++){let e=i.label[t],n=h.get(e);n===void 0?e>-2&&y.push(t):v[n].push(t)}let b=this.gpu.device.createCommandEncoder(),x=this.gpu.device.queue;this.uniNext=0;let S=0,C=[],w=new Set;for(let n=0;n<s.length;n++){let r=s[n],i=v[n].length,o=Math.ceil(i/U),c=this.take(this.bankFree,o);if(c<0){this.makeRoom()?n--:y.push(...v[n]);continue}let l=m(r),d=p(r.c,r.v,a),f;l&&!w.has(l)?(f=l.body,w.add(l),e.bodies.splice(e.bodies.indexOf(l),1)):(f=this.born(r,e,d),t.bodies.push(f),this.events.born(f)),Object.assign(f,{pos:u(e.org,d),vel:u(e.vel,r.v),mass:r.mass,radius:r.radius,omega:r.w,q:T(),matter:null,material:null,heat:0,frost:0,polar:1,layers:this.mixOf(r)});let h={id:tl++,body:f,start:c*U,count:i,blocks:[c,o],slots:r.slots.map(e=>e.slot),coolAt:0,heat:r.heat};f.rest=h.id,this.resting.push(h),C.push(h),x.writeBuffer(this.listBuf,S*4,new Uint32Array(v[n])),this.bankIn(b,S,i,h.start,d),S+=i;for(let t of r.slots){let n=this.relics[t.slot];if(n?.tpl&&t.mass>.02*r.mass)for(let t of this.shells.filter(t=>t.owner===e&&t.relic===n))this.shell(n,h,t.side,t)}this.events.rested(f)}if(y.length>24&&!c.length){let t=Math.min(y.length,24576),n=Math.ceil(y.length/t),r=n>1?y.filter((e,t)=>t%n===0):y,a=Math.ceil(r.length/U),o=this.take(this.bankFree,a);o>=0&&(x.writeBuffer(this.listBuf,S*4,new Uint32Array(r)),this.bankIn(b,S,r.length,o*U,[0,0,0]),this.adrift.push({id:tl++,org:[...e.org],vel:[...e.vel],start:o*U,count:r.length,blocks:[o,a],born:0,mass:i.loose.bound+i.loose.free,near:C[0]?.body??e.near??null,fade:1,slots:[...e.slots],real:e.free?240:0,spread:e.free?Math.sqrt(e.clumps.reduce((t,n)=>t+_([n.x,n.y,n.z],e.org)**2,0)/Math.max(1,e.clumps.length)):void 0})),C[0]&&(C[0].body.mass+=i.loose.bound)}if(this.map(b,0,gc,!0),x.submit([b.finish()]),c.length){let n=new Set(c.filter(t=>{let n=m(t);return!!n&&e.bodies.includes(n)}));x.writeBuffer(this.listBuf,S*4,new Uint32Array(y));let r=0,i=[0,0,0],o=[0,0,0];for(let e of c)r+=e.mass,i=p(i,e.c,e.mass),o=p(o,e.v,e.mass);o=f(o,1/r),i=p(f(i,1/r),o,a),e.pieces=[{kind:`keep`,start:0,count:y.length,list:S,pivot:i,vel:f(o,-1)}],e.org=u(e.org,i),e.vel=u(e.vel,o);for(let t of e.bodies)t.c=d(t.c,i),t.v=d(t.v,o);for(let r of c){if(n.has(r))continue;let s=d(p(r.c,r.v,a),i),c=this.born(r,e,s);c.vel=u(e.vel,d(r.v,o)),c.matter=e.id,t.bodies.push(c),this.events.born(c),e.bodies.push(this.follower(c,s,d(r.v,o),r.slots.map(e=>e.slot)))}e.bodies.sort((e,t)=>t.mass-e.mass);let s=c[0];e.scale=s.radius,e.tau=Math.min(...c.map(e=>Math.sqrt(e.radius**3/(F*e.mass)))),e.clumps=[],e.asked=!1,e.calm=0,e.stirred=!0,this.dirty=!0,this.limit=.004;let l=new Map;for(let e of c)for(let t of e.slots)l.set(t.slot,(l.get(t.slot)??0)+t.mass);for(let t of[...this.shells])t.owner===e&&!(l.get(t.relic.slot)>.05*s.mass)&&this.dropShell(t)}else{for(let t of e.bodies)t.body.matter=-1,t.body.alive=!1,t.body.leaving=!0,this.events.gone(t.body,C[0]?.body??null);this.shut(e),this.tidy()}}follower(e,t,n,r){return{body:e,c:t,v:n,R:e.radius,R0:e.radius,ratio:0,m0:e.mass,mass:e.mass,w:[...e.omega],stir:0,slots:r,heat:0,heat0:-1,broken:1,axis:[0,0,1],hot:[0,0,0],glow:0,quiet:0,off:null,round:0}}contact(e,t){let n=d(t.c,e.c),r=d(t.v,e.v),i=g(n),a=F*this.gravity*(e.mass+t.mass),o=g(h(n,r)),s=.5*m(r,r)-a/i,c=Math.sqrt(Math.max(0,1+2*s*o*o/(a*a))),l=o*o/(a*(1+c)),u=e.radius+t.radius;if(i<1.15*u)return 0;if(l>1.25*u||s>=0&&m(n,r)>=0)return 1/0;let f=n,_=r,v=0;for(let e=0;e<400;e++){let e=g(f);if(e<1.15*u)return v;let t=.03*Math.sqrt(e**3/a);_=p(_,f,-a/e**3*t),f=p(f,_,t),v+=t}return 1/0}bankIn(e,t,n,r,i){e.clearBuffer(this.bVeil,r*4,Math.ceil(n/U)*U*4);let a=this.solver,o=this.moveUni({kind:`keep`,start:0,count:n,list:t,pivot:i},r),s=e.beginComputePass({label:`rest`}),c=Math.ceil(n/256);this.run(s,`moveA`,c,o,this.listBuf,a.idPos,a.idVel,a.idSurf,this.bPos,this.bVel,this.bSurf),this.run(s,`moveB`,c,o,this.listBuf,a.idMat,a.idHold,a.idRef,this.bMat,this.bHold,this.bRef,a.idPos),this.run(s,`moveC`,c,o,this.listBuf,a.idKin,this.bKin);let l=Math.ceil((r+n)/U)*U;l>r+n&&this.run(s,`kill`,Math.ceil((l-r-n)/256),this.uni(new Uint32Array([r+n,l,0,0])),this.bPos),s.end()}mixOf(e){return this.relics[e.slots[0]?.slot??-1]?.gas?[{mat:I.Gas,to:1}]:[{mat:I.Iron,to:.5},{mat:I.Rock,to:1}]}born=()=>{throw Error(`no maker`)};makeRoom(){let e=this.adrift.sort((e,t)=>t.born-e.born)[0];if(e)return this.adrift.splice(this.adrift.indexOf(e),1),this.give(this.bankFree,e.blocks[0],e.blocks[1]),this.tidy(),!0;let t=[...this.resting].sort((e,t)=>e.body.mass-t.body.mass)[0];return t?(this.forget(t),!0):!1}forget(e){e.body.rest=null,e.body.material=e.body.kind===`gas`?I.Gas:I.Rock,e.body.heat=0,this.dropRest(e)}dropRest(e){let t=this.resting.indexOf(e);if(!(t<0)){this.resting.splice(t,1),this.free(this.bankFree,e.blocks[0],e.blocks[1]);for(let t of[...this.shells])t.owner===e&&this.dropShell(t);this.tidy()}}shut(e){for(let t of[...this.shells])t.owner===e&&this.dropShell(t);let t=this.domains.indexOf(e);t>=0&&this.domains.splice(t,1),this.dirty=!0,this.domains.length||(this.solver.n=0,this.diag=[],this.alive=0,this.owed=0,this.limit=.004,this.dirty=!1,this.layout++),this.tidy()}release(e){this.relics[e.slot]===e&&(this.relics[e.slot]=void 0,this.free(this.nameFree,e.base,e.n))}tidy(){let e=new Set;for(let t of[...this.resting,...this.domains,...this.adrift])t.slots.forEach(t=>e.add(t));this.relics.forEach(t=>{t&&!e.has(t.slot)&&this.release(t)})}pinned=new Set;forced=new Set;pin(e,t){let n=this.domainOf(e);n&&(this.pinned.add(e),this.forced.add(n),n.asked=!1)}unpin(e){if(this.pinned.delete(e)){for(let t of this.forced)t.bodies.some(t=>t.body===e)&&this.forced.delete(t);e.rest!==null&&e.alive&&this.again.push(e)}}again=[];scale(e,t,n){let r=this.gpu.device.createCommandEncoder(),i=new ArrayBuffer(32),a=new Uint32Array(i),o=new Float32Array(i);a[0]=e.start,a[1]=e.start+e.count,o[2]=t,o[3]=n;let s=r.beginComputePass();this.run(s,`scale`,Math.ceil(e.count/256),this.uni(i),this.bPos,this.bVel,this.bMat,this.bHold,this.bRef),s.end(),this.gpu.device.queue.submit([r.finish()]),this.uniNext=Math.max(this.uniNext,0);for(let t of e.slots){let e=this.relics[t];e&&(e.R*=n)}for(let t of this.shells)t.owner===e&&(t.done=!1,t.left=5)}twin(e,t){let n=e.slots.map(e=>this.relics[e]).filter(e=>!!e),r=this.take(this.bankFree,e.blocks[1]);if(r<0)return!1;let i=new Uint32Array(64).fill(255),a=[];for(let o of n){let n=this.slotFree(),s=n<0?-1:this.take(this.nameFree,o.n);if(s<0){this.give(this.bankFree,r,e.blocks[1]);for(let e of a)this.release(e);return!1}let c={...o,slot:n,base:s,uid:t.uid,cuts:o.cuts.map(e=>({...e}))};this.relics[n]=c,a.push(c),i[o.slot]=n}let o=this.gpu.device.createCommandEncoder(),s=e.blocks[1]*U*16,c=r*U;for(let t of[this.bPos,this.bVel,this.bMat,this.bHold,this.bRef,this.bSurf,this.bKin])o.copyBufferToBuffer(t,e.start*16,(this.bPos,this.twinBuf(s)),0,s),this.flushTwin(o,t,c*16,s);o.clearBuffer(this.bVeil,c*4,e.blocks[1]*U*4);let l=new Uint32Array(68);l.set([c,c+e.count,0,0]),l.set(i,4);let u=o.beginComputePass();this.run(u,`retag`,Math.ceil(e.count/256),this.uni(l),this.bRef),u.end();let d={...e,id:tl++,body:t,start:c,blocks:[r,e.blocks[1]],slots:a.map(e=>e.slot)};t.rest=d.id,this.resting.push(d);for(let t of this.shells.filter(t=>t.owner===e)){let e=a[n.indexOf(t.relic)];e&&this.shell(e,d,t.side,t)}return this.map(o,0,gc,!0),this.gpu.device.queue.submit([o.finish()]),!0}stop=null;twinBuf(e){return(!this.stop||this.stop.size<e)&&(this.stop?.destroy(),this.stop=this.gpu.device.createBuffer({size:e,usage:n.COPY_SRC|n.COPY_DST})),this.stop}flushTwin(e,t,n,r){e.copyBufferToBuffer(this.stop,0,t,n,r)}adopt(e,t){t.matter=e.id,e.bodies=[this.follower(t,[0,0,0],[0,0,0],[])]}paint(e,t,n,r){for(let t of this.relics)t&&t.uid===-2-e.id&&this.release(t);e.pieces=[];let i=this.inject(e,n,{id:t.id,seed:t.seed,R:8});if(!i)return;i.uid=-2-e.id,this.fresh.add(i.slot);let a=0,o=0,s=n.pos.length/4;for(let e=0;e<s;e++){let t=n.pos[e*4+3];a+=t,o+=t*((n.pos[e*4]-r[0])**2+(n.pos[e*4+1]-r[1])**2+(n.pos[e*4+2]-r[2])**2)}let c=e.bodies[0];if(!c)return;let l=Math.max(1.2,Math.cbrt(3*a/(4*Math.PI*.0046))),u=Math.sqrt(o/a);c.c=[...r],c.v=[0,0,0],c.mass=c.m0=a,c.R=c.R0=Math.max(l,u*1.9),c.ratio=0,c.slots=[i.slot],c.off=null,t.mass=a,t.radius=c.R,e.tau=Math.sqrt(l**3/(F*a)),e.scale=l}remove(e){let t=this.restOf(e);t&&this.dropRest(t),e.rest=null;let n=this.domainOf(e);if(!n)return;let r=n.bodies.find(t=>t.body===e);n.bodies.splice(n.bodies.indexOf(r),1),e.matter=null,n.bodies.length?this.act(n,{shape:`ball`,soft:0,at:r.c,radius:r.R*1.35,remove:1}):this.shut(n)}clear(){this.memory=null,this.thaw(!0),this.pinned.clear(),this.forced.clear(),this.again=[];for(let e of[...this.domains])e.bodies.forEach(e=>{e.body.matter=null}),this.shut(e);for(let e of[...this.resting])e.body.rest=null,this.dropRest(e);for(let e of this.adrift.splice(0))this.give(this.bankFree,e.blocks[0],e.blocks[1]);this.ops=[],this.fresh.clear(),this.tidy()}},rl=Math.log(22e3),il=Math.log(125e4),al=.02,ol=.45,sl=.0037,cl=class e{mode=1;w=1;s=1e6;drawn=new Map;smoothW=-1;pins=new Map;pin(e,t){this.pins.set(e,t);let n=this.drawn.get(e);n&&(n.x=t)}save(){return[this.w,this.s,this.smoothW,this.mode]}restore(e){[this.w,this.s,this.smoothW,this.mode]=e}static compress(e){let t=e/z;return z*(Math.sqrt(t+al)-Math.sqrt(al))}openness(e){let t=S((Math.log(Math.max(e,1))-rl)/(il-rl));return t*t*(3-2*t)}base(t,n,r=this.w){let i=d(t,n),a=g(i);return a<1e-9||r<=0?i:f(i,Math.exp(r*Math.log(e.compress(a)/a)))}floorAngle(e){return sl*(e.radius/6.371)**(e.radius<6.371?.46:.35)}update(e,t,n,r,i,a){let o=1/0,s=n?this.drawn.get(n)?.x:void 0,c=s?u(s,r):n?u(this.base(n.pos,t),r):r;for(let n of e){let e=this.drawn.get(n),r=_(e?e.x:this.base(n.pos,t),c);n.presence>.02&&(o=Math.min(o,r/Math.max(n.presence,.05)))}isFinite(o)||(o=1e6),this.s=o;let l=this.openness(o)*this.mode;this.smoothW=this.smoothW<0||a>.5?l:b(this.smoothW,l,1-Math.exp(-a*14)),this.w=this.smoothW;let m=e.length,h=Array(m),v=new Float64Array(m),y=new Float64Array(m),x=new Float64Array(m),S=new Float64Array(m);for(let n=0;n<m;n++)h[n]=this.base(e[n].pos,t);let C=n?e.indexOf(n):-1,w=C>=0?u(h[C],r):r;for(let t=0;t<m;t++){let n=e[t],r=Math.max(_(h[t],w),n.radius),i=this.floorAngle(n)*Math.min(1,o/r)**.16*r,a=(n.radius**5+i**5)**.2;v[t]=n.radius*(a/n.radius)**+this.mode,y[t]=n.ring&&n.ring.strength>.05?Math.max(n.radius,n.ring.outer*1.02):n.radius}for(let t of i){let n=e.indexOf(t.main);if(n<0||t.weight<=0)continue;let r=v[n]/e[n].radius,i=Math.min(r,Math.max(1,.1*z/Math.max(t.extent,1e-6))),a=t.weight;for(let n of t.members){let t=e.indexOf(n);t>=0&&(v[t]=Math.exp(b(Math.log(v[t]),Math.log(i*n.radius),a)))}t.members.has(t.main)||(v[n]=Math.exp(b(Math.log(v[n]),Math.log(i*t.main.radius),a)))}for(let t=0;t<m;t++)S[t]=v[t]/e[t].radius,x[t]=y[t]*S[t];if(this.mode>.001)for(let t=0;t<3;t++)for(let t=0;t<m;t++)for(let n=t+1;n<m;n++){let r=e[t],a=e[n],o=d(a.pos,r.pos),s=Math.max(g(o),1e-9),c=Math.min(r.presence,a.presence);if(c<=0)continue;let l=s/(y[t]+y[n]),u=l>=1?1+ol*Math.log(l):l,m=(x[t]+x[n])*u,v=0;for(let e of i)(e.main===r||e.members.has(r))&&(e.main===a||e.members.has(a))&&(v=Math.max(v,e.weight));v>0&&(m=Math.exp(b(Math.log(m),Math.log(s*Math.min(S[t],S[n])),v)));let C=_(h[t],h[n]),w=m-C,T=(x[t]+x[n])/(y[t]+y[n]),E=.1*m*(1-1/Math.max(T,1));if(v===0&&w<-.75*m)continue;let D=b(.5*(w+Math.sqrt(w*w+E*E)),w,v)*c;if(Math.abs(D)<1e-9*m)continue;let O=f(o,D/s),k=r.mass+a.mass,A=k>0?a.mass/k:.5;h[t]=p(h[t],O,-A),h[n]=p(h[n],O,1-A)}this.drawn.clear();for(let t=0;t<m;t++)this.drawn.set(e[t],{x:this.pins.get(e[t])??h[t],R:v[t],k:S[t]});return this.pins.clear(),{cam:C>=0?u(h[C],r):r}}point(e,t,n,r,i){let a=this.base(e,t);for(let o of n){let n=this.drawn.get(o);if(!n)continue;let s=d(e,o.pos),c=Math.max(g(s),1e-9),l=o.ring&&o.ring.strength>.05?Math.max(o.radius,o.ring.outer*1.02):o.radius,m=c/(l+r),h=(l*n.k+i)*(m>=1?1+ol*Math.log(m):m),v=this.base(o.pos,t),y=d(a,v),b=g(y),S=x(1.6*h/Math.max(b,1e-9),0,1);a=u(u(v,y),f(d(n.x,v),S));let C=h-_(a,n.x),w=.1*h*(1-1/Math.max(n.k,1));C>-.75*h&&this.mode>.001&&(a=p(a,s,.5*(C+Math.sqrt(C*C+w*w))/c))}return a}},ll=class{app;constructor(e){this.app=e}get world(){return this.app.world}hit(e,t,n=14){let{app:r}=this,i=r.pick(e,t,n);if(!i)return null;let a=r.scale.drawn.get(i),o=d(a.x,r.camPos),s=r.ray(e,t),c=m(o,s),l=c*c-m(o,o)+a.R*a.R,h=l>0?f(s,c-Math.sqrt(l)):u(o,f(v(d(f(s,c),o)),a.R)),g=v(d(h,o));return{body:i,at:p(i.pos,g,i.radius),n:g,seen:h}}plane(e,t,n,r){let i=this.app.ray(e,t),a=m(i,r);if(Math.abs(a)<.02)return null;let o=m(n,r)/a;return o>0&&o<59839148.28?f(i,o):null}facing(e,t,n){return this.plane(e,t,n,this.app.cam.fwd)??n}level(e,t,n){let r=this.plane(e,t,n,[0,0,1]),i=this.facing(e,t,n),a=Math.abs(this.app.cam.fwd[2]);if(!r||a<.12)return[i[0],i[1],n[2]];let o=g(n)*4+1;return g(r)>o?f(v(r),o):r}truth(e,t=0,n=0){let{scale:r}=this.app,i=this.world.origin,a=u(e,this.app.camPos);if(r.w<1e-4){let e=this.nearest(a);if(e){let t=r.drawn.get(e);return p(e.pos,d(a,t.x),1/t.k)}return u(i,a)}let o=g(a),s=0,c=500*z,l=e=>e*Math.exp(r.w*Math.log(Math.max(cl.compress(e),1e-9)/Math.max(e,1e-9)));for(let e=0;e<60;e++){let t=e<20?Math.sqrt(Math.max(s,.001)*c):(s+c)/2;l(t)<o?s=t:c=t}let m=u(i,f(a,o>0?(s+c)/2/o:1)),h=this.nearest(a);if(!h)return m;for(let o=0;o<14;o++){let o=r.point(m,i,[h],t,n),s=d(a,o),c=d(m,h.pos),l=d(o,r.drawn.get(h).x),u=x(g(c)/Math.max(g(l),1e-9),1e-6,1e6);if(m=p(m,s,.8*u),g(s)<1e-4*g(e))break}return m}nearest(e){let t,n=1/0;for(let r of this.world.bodies){if(!r.alive||r.leaving)continue;let i=this.app.scale.drawn.get(r);if(!i)continue;let a=_(i.x,e)/Math.max(i.R,1e-9);a<n&&(n=a,t=r)}return n<60?t:void 0}cast(e,t,n,r){let i=this.world,a=n?i.hostOf(n):void 0,o=[],s=i.bodies.filter(e=>e.alive&&!e.leaving&&e!==t),c=(e,t)=>{let n=_(e.pos,t.pos);return e.mass/t.mass*n>.03*t.radius&&r<320*Math.sqrt(n**3/(66.743*this.app.nbody.gravity*(t.mass+e.mass)+1e-12))},l=e=>e===n||e===a||n&&i.hostOf(e)===n&&c(e,n)||a&&a.kind!==`star`&&i.hostOf(e)===a&&r<3e3,u=0;for(let t of s)u=Math.max(u,t.mass/_(t.pos,e.pos)**2);for(let t of s)(l(t)||t.kind===`star`||t.kind===`blackhole`||t.mass/_(t.pos,e.pos)**2>2e-5*u||t.mass>.3)&&o.push({x:[...t.pos],v:[...t.vel],m:F*this.app.nbody.gravity*t.mass,r:t.radius,b:t});return o.push({x:[...e.pos],v:[...e.vel],m:F*this.app.nbody.gravity*e.mass,r:e.radius,b:null}),o}predict(e,t,n,r,i=!0){let a=this.cast(e,t,n,r),o=a.length,s=a[o-1],c=n?a.findIndex(e=>e.b===n):-1,l=[],f=a.map(()=>[0,0,0]),p=0,h=n;if(!h){let e=0;for(let t of a)if(t.b){let n=t.m/Math.max(_(t.x,s.x),1e-9)**3;n>e&&(e=n,h=t.b)}}let v=h?a.findIndex(e=>e.b===h):-1,y=v>=0?[...a[v].x]:[0,0,0],b=()=>{for(let e of f)e[0]=e[1]=e[2]=0;for(let e=0;e<o;e++)for(let t=e+1;t<o;t++){let n=a[e],r=a[t],i=r.x[0]-n.x[0],o=r.x[1]-n.x[1],s=r.x[2]-n.x[2],c=(n.r+r.r)*.5,l=Math.max(i*i+o*o+s*s,c*c),u=1/(l*Math.sqrt(l)),d=n.m*u,p=r.m*u;f[e][0]+=p*i,f[e][1]+=p*o,f[e][2]+=p*s,f[t][0]-=d*i,f[t][1]-=d*o,f[t][2]-=d*s}},S=null,C=null,w=-1;b();for(let e=0;e<6e3&&p<r;e++){let e=r/60;for(let t=0;t<o-1;t++){let n=a[t],r=Math.max(_(n.x,s.x),n.r),i=g(d(n.v,s.v));if(e=Math.min(e,.05*Math.sqrt(r**3/(n.m+s.m+1e-12)),.1*Math.max(r-n.r-s.r,.12*(n.r+s.r))/Math.max(i,1e-9)),n.b&&c>=0&&t!==c&&n.m>1e-4*a[c].m){let t=_(n.x,a[c].x);e=Math.min(e,.1*Math.sqrt(t**3/(n.m+a[c].m)))}}e=Math.max(e,r*1e-7);for(let t=0;t<o;t++)for(let n=0;n<3;n++)a[t].v[n]+=f[t][n]*e*.5,a[t].x[n]+=a[t].v[n]*e;b();for(let t=0;t<o;t++)for(let n=0;n<3;n++)a[t].v[n]+=f[t][n]*e*.5;if(p+=e,i&&p-w>r/400&&(w=p,l.push(v>=0?u(d(s.x,a[v].x),y):[...s.x])),c>=0){let e=d(s.x,a[c].x),t=g(e);if(!S||t<S.d)S={d:t,r:e,u:d(s.v,a[c].v),time:p};else if(t>S.d*3&&t>8*(a[c].r+s.r)&&p>S.time*1.05)break}for(let e=0;e<o-1;e++){let t=a[e],n=d(s.x,t.x),r=g(n);if(r<t.r+s.r){let e=d(s.v,t.v),o=g(e);C={body:t.b,speed:o,angle:Math.acos(x(-m(n,e)/(r*Math.max(o,1e-9)),-1,1))*180/Math.PI,time:p,at:n,u:e},i&&l.push(v>=0?u(d(s.x,a[v].x),y):[...s.x]);break}}if(C)break}return{points:l,frame:h,hit:C,near:S,time:p}}solve(e,t,n,r,i,a){let o=n,s=d(o.pos,e.pos),c=g(s),l=o.radius+e.radius,h=F*this.app.nbody.gravity*(o.mass+e.mass),_=Math.sqrt(2*h/Math.max(c,l)),y=this.transfer(e,t,o,Math.max(r,.12*_)),b=y?y.v:f(v(s),Math.max(r,.12*_,1e-4)),S=null,C=g(b),w=y?y.time*1.15:Math.max(c/C*2.4,6*Math.sqrt(l**3/Math.max(h,1e-9))),T=x(i,0,.97)*l,E=[0,0,0];for(let n=0;n<14;n++){let n=this.predict({...e,vel:u(o.vel,b)},t,o,w,!1),r=n.hit&&n.hit.body===o?n.hit:null,i=r?r.u:n.near?.u,s=r?r.at:n.near?.r;if(!i||!s)break;let c=v(i),h=p(s,c,-m(s,c)),_=p(a,c,-m(a,c));_=g(_)>1e-6?v(_):N(c);let x=d(f(_,T),h),D=g(x);if(r&&(!S||D<S.e)&&(S={vel:u(o.vel,b),flight:n,e:D}),r&&D<.015*l)break;let O=r?g(i)/C:1;if(y){E=p(E,x,r?.9*O:1);let e=y.aim(E);if(!e)break;b=e;continue}let k=Math.max(n.hit?.time??n.near.time,1e-9),A=f(x,O*(r?.9:.75)/k),j=g(A);b=f(v(u(b,j>.6*C?f(A,.6*C/j):A)),C)}return S?(S.flight=this.predict({...e,vel:S.vel},t,o,w),{...S,speed:g(d(S.vel,o.vel))}):null}transfer(e,t,n,r){let i=this.world,a=F*this.app.nbody.gravity,o=i.hostOf(n);for(let t=o&&i.hostOf(o);o&&t&&_(e.pos,o.pos)>.7*_(o.pos,t.pos)*Math.cbrt(o.mass/(3*t.mass));t=i.hostOf(o))o=t;if(!o||o===t)return null;let s=F*this.app.nbody.gravity*o.mass,c=d(e.pos,o.pos),l=d(n.pos,o.pos),f=d(n.vel,o.vel),p=_(e.pos,n.pos),m=g(c),h=g(l);if(s<=0||n.mass/(p*p)>3*o.mass/(m*m)||p<.02*Math.min(m,h))return null;let v=.8*Math.PI*Math.sqrt(((m+h)/2)**3/s),y=p/Math.max(140,r*3),b=(e,t)=>{let n=i.hostOf(e);if(!n||e===o)return[0,0,0];let r=fl(d(e.pos,n.pos),d(e.vel,n.vel),t,a*(n.mass+e.mass)),s=r&&b(n,t);return s?u(s,r.r):null},x=(e,t,r)=>{let i=b(n,e),a=i&&pl(c,r?u(i,r):i,e,s,t);return a?d(a,f):null},S=(e,t,n)=>({v:e,time:t,aim:e=>x(t,n,e)}),C=null;for(let e of[!1,!0]){let t=y,n=1/0;for(let i=0;i<=44;i++){let a=y*(v/y)**(i/44),o=x(a,e);if(!o)continue;let s=g(o);if((!C||s<g(C.v)*.97)&&(C=S(o,a,e)),s<=r&&n>r){let n=t,i=a,s=o;for(let t=0;t<12;t++){let t=(n+i)/2,a=x(t,e);a&&g(a)<=r?(i=t,s=a):n=t}return S(s,i,e)}t=a,n=s}}return C}line(e,t,n,r,i=1.7,a=.12){let{scale:o,camPos:s}=this.app,c=this.world.origin;if(e.points.length<2)return null;let l=e.frame?[e.frame]:[],u=Math.min(e.points.length,400),f=new Float32Array(u*4);for(let r=0;r<u;r++){let i=e.points[Math.floor(r*(e.points.length-1)/(u-1))],a=o.w<1e-4&&e.frame&&o.drawn.get(e.frame)?p(o.drawn.get(e.frame).x,d(i,e.frame.pos),o.drawn.get(e.frame).k):o.point(i,c,l,t,n);f.set([...d(a,s),b(1,.55,r/u)],r*4)}return{points:f,color:[...r,1],width:i,dash:a}}circle(e,t,n,r,i=1.5,a=0){let o=N(n),s=h(v(n),o),c=new Float32Array(388);for(let n=0;n<=96;n++){let r=n/96*2*Math.PI;c.set([...u(e,u(f(o,Math.cos(r)*t),f(s,Math.sin(r)*t))),1],n*4)}return{points:c,color:[...r,1],width:i,dash:a}}segment(e,t,n,r=1.6,i=0,a=24){let o=new Float32Array((a+1)*4);for(let n=0;n<=a;n++)o.set([...u(e,f(d(t,e),n/a)),1],n*4);return{points:o,color:[...n,1],width:r,dash:i}}},ul=e=>e>1e-6?(1-Math.cos(Math.sqrt(e)))/e:e<-1e-6?(Math.cosh(Math.sqrt(-e))-1)/-e:.5-e/24,dl=e=>e>1e-6?(Math.sqrt(e)-Math.sin(Math.sqrt(e)))/Math.sqrt(e)**3:e<-1e-6?(Math.sinh(Math.sqrt(-e))-Math.sqrt(-e))/Math.sqrt(-e)**3:1/6-e/120;function fl(e,t,n,r){let i=g(e),a=m(e,t)/i,o=2/i-m(t,t)/r,s=Math.sqrt(r),c=o>1e-9/i?s*Math.abs(o)*n:s*n/i;if(o>0){let e=2*Math.PI/(s*o**1.5);c=s*o*(n%e),n%=e}for(let e=0;e<40;e++){let e=o*c*c,t=ul(e),r=dl(e),l=(i*a/s*c*c*t+(1-o*i)*c**3*r+i*c-s*n)/(i*a/s*c*(1-e*r)+(1-o*i)*c*c*t+i);if(c-=l,Math.abs(l)<1e-9*Math.max(1,Math.abs(c)))break}let l=o*c*c,d=1-c*c*ul(l)/i,p=n-c**3*dl(l)/s,h=u(f(e,d),f(t,p)),_=g(h);if(!isFinite(_))return null;let v=s/(i*_)*(l*dl(l)-1)*c,y=1-c*c*ul(l)/_;return{r:h,v:u(f(e,v),f(t,y))}}function pl(e,t,n,r,i){let a=g(e),o=g(t),s=x(m(e,t)/(a*o),-1,1),c=Math.acos(s);i&&(c=2*Math.PI-c);let l=Math.sin(c)*Math.sqrt(a*o/Math.max(1-s,1e-12));if(Math.abs(l)<1e-9*Math.sqrt(a*o))return null;let u=Math.sqrt(r),p=e=>a+o+l*(e*dl(e)-1)/Math.sqrt(ul(e)),h=-4*Math.PI*Math.PI*30,_=4*Math.PI*Math.PI*.999;for(let e=0;e<70;e++){let e=(h+_)/2,t=p(e);if(t<0){h=e;continue}let r=(t/ul(e))**1.5*dl(e)+l*Math.sqrt(t)-u*n;!isFinite(r)||r>0?_=e:h=e}let v=p((h+_)/2);if(!(v>0))return null;let y=1-v/a,b=l*Math.sqrt(v/r);return f(d(t,f(e,y)),1/b)}var W=[.62,.42,.13],ml=[.42,.4,.34],hl=[.85,.26,.07],gl=[.2,.42,.6],G=e=>Math.sqrt(2*F*e.mass/e.radius),_l=e=>Math.sqrt(e.radius**3/(F*Math.max(e.mass,1e-15))),eu=e=>.63*F*e.mass*e.mass/e.radius,K=class{box;settings=[];not=[];held=!1;p=null;constructor(e){this.box=e}get app(){return this.box.app}get sb(){return this.box.sb}get aim(){return this.box.aim}enter(){}exit(){this.cancel()}down(e){return this.held=!0,this.p=e,!0}move(e){this.p=e}up(e){this.held=!1}hover(e){this.p=e}cancel(){this.held=!1}double(e){}frame(e){}can(e){return!this.not.includes(e.kind)}matter(e){let t=this.sb.matter.wake([e],V),n=t?.bodies.find(t=>t.body===e);return t&&n?{D:t,t:n}:null}local(e,t){return d(t,e.org)}op(e,t){this.sb.matter.act(e,t)}size(e){return this.app.project(e).r}},tu=class extends K{spot=null;time=0;coming=null;tapping=0;tapFor=1.1;pace=2.2;down(e){super.down(e);let t=this.aim.hit(e.x,e.y,20);return t?this.can(t.body)?(this.time=0,this.begin(t,e),!0):(this.box.refuse(e,t.body),this.held=!1,!0):(this.held=!1,!1)}begin(e,t){this.size(e.body)<64?(this.coming={b:e.body,tap:!1},this.app.selected=e.body.uid,this.app.cam.flyTo(e.body,{time:1.7})):(this.spot=e,this.start(e))}up(e){this.coming?this.coming.tap=!0:this.spot&&this.time<.25&&this.tapFor>0?this.tapping=this.tapFor-this.time:this.finish(),this.held=!1}finish(){this.spot&&this.end(),this.spot=null,this.time=0,this.tapping=0}cancel(){this.coming=null,this.finish(),super.cancel()}frame(e){let{app:t}=this;if(this.coming){let e=this.coming;if(!e.b.alive){this.coming=null;return}if(t.cam.mode!==`flight`){this.coming=null;let n=t.project(e.b),r=!e.tap&&this.p&&this.aim.hit(this.p.x,this.p.y,0)||this.aim.hit(n.x,n.y,0);r&&(this.spot=r,this.time=0,this.start(r),e.tap&&(this.tapping=this.tapFor))}}else if(this.p&&!this.held&&!this.tapping){let e=this.aim.hit(this.p.x,this.p.y,0);e&&this.can(e.body)&&this.outline(e)}else if(this.spot){if(this.held&&this.p){let e=this.aim.hit(this.p.x,this.p.y,0);e?this.spot=e:this.spot&&={...this.spot,at:this.away(this.spot)}}if(this.time+=e,this.spot.body.alive||this.spot.body.matter!==null)this.sb.attend(this.spot.body,4,this.pace),this.work(this.spot,e),this.outline(this.spot);else{this.finish();return}this.tapping>0&&(this.tapping-=e,this.tapping<=0&&this.finish())}}away(e){let t=this.app.scale.drawn.get(e.body);if(!t||!this.p)return e.at;let n=d(t.x,this.app.camPos),r=this.aim.facing(this.p.x,this.p.y,n);return p(e.body.pos,d(r,n),1/t.k)}start(e){}end(){}reach(e){return e.body.radius*.1}outline(e){let t=this.app.scale.drawn.get(e.body);if(!t)return;let n=this.reach(e)*t.k,r=u(d(t.x,this.app.camPos),f(d(e.at,e.body.pos),t.k));this.box.lines.push(this.aim.circle(p(r,e.n,t.R*.012),n,e.n,this.held||this.tapping>0?hl:W,1.6))}},nu=class{sb;aim;tools=new Map;active;lines=[];readout=null;target=null;no=null;onSelect=[];onThrow=[];constructor(e){this.sb=e,this.aim=new ll(e.app)}get app(){return this.sb.app}add(...e){for(let t of e)this.tools.set(t.id,t);this.active||(this.active=e[0],this.app.input.left=this.hands,e[0].enter())}hands={down:e=>this.active.down(e)||this.active.id!==`hand`,move:e=>this.active.move(e),up:e=>this.active.up(e),hover:e=>this.active.hover(e),cancel:()=>this.active.cancel(),double:e=>this.active.double(e)};select(e){let t=this.tools.get(e);if(t&&t!==this.active){this.active.exit(),this.active=t,this.app.canvas.style.cursor=``,t.hover(this.app.input.p),t.enter(),this.target=null;for(let t of this.onSelect)t(e)}}frame(e){this.lines=[],this.readout=null,this.target=null;for(let t of this.tools.values())t!==this.active&&(t.frame===K.prototype.frame||t.always&&t.frame(e));this.active.frame(e),this.no&&(this.no.t-=e)>0?this.readout=this.no.r:this.no=null}refuse(e,t){this.no={r:{x:e.x,y:e.y,text:this.words(t)},t:1.6}}words=()=>``;say=e=>e[1];place=()=>``},ru=class{box;lock=null;edge=0;side=[0,0,1];speed=0;dir=[1,0,0];flight=null;vel=[0,0,0];shown=0;wait=0;constructor(e){this.box=e}clear(){this.lock=null,this.flight=null,this.speed=0}world(e,t,n,r){let{app:i,aim:a}=this.box,o=Math.max(m(e,i.cam.fwd),1e-6),s=innerHeight/2/Math.tan(i.cam.fov/2),c=u(f(i.cam.right,t*o/s),f(i.cam.upv,-n*o/s)),l=u(e,c);if(r||Math.abs(i.cam.fwd[2])<.12)return v(c);let p=i.projectPoint(l),h=d(a.level(p.x,p.y,e),e);return g(h)>0?v([h[0],h[1],0]):v(c)}passed=!1;update(e,t,n,r,i,a,o,s,c){let{app:l,aim:d}=this.box,m=l.world,h=Math.hypot(r,i),_=e=>{let n=m.hostOf(e);return!!n&&n.kind!==`star`&&n!==t};if(this.speed=a,h<.001)return;let v=l.projectPoint(n),y=c??v,b=r/h,x=i/h,S=(v.x-y.x)*b+(v.y-y.y)*x,w=null,T=1e9,E=0;this.passed=!1;for(let e of m.bodies){if(e===t||!e.alive||e.leaving||e.presence<.5)continue;let n=l.project(e);if(!n.front||n.x<-60||n.y<-60||n.x>innerWidth+60||n.y>innerHeight+60)continue;let r=n.x-y.x,i=n.y-y.y,a=r*b+i*x,o=r*-x+i*b,s=Math.max(n.r,5);if(a<s*.6+8)continue;let c=Math.abs(o)/(s*1.25+16+a*.1),u=c-Math.min(.5,s/200)-(e===this.lock?.25:0)+(e.kind===`asteroid`||e.kind===`comet`?.6:0)+(e.kind===`star`?.2:0)+a/4e3+(_(e)?.45*l.scale.w:0);c<1&&u<T&&(T=u,w=e,E=o/(s*1.1+8+a*.07),this.passed=S>a-s*1.5-10)}if(this.lock=w,this.dir=this.world(n,r,i,o),w){let e=Math.abs(E);this.edge+=(C(.1,.95,e)*.92-this.edge)*Math.min(1,s*14);let t=u(f(p(l.cam.right,l.cam.upv,0),x*Math.sign(E||1)),f(l.cam.upv,b*Math.sign(E||1)));this.side=o?t:[t[0],t[1],t[2]*.15],g(this.side)<.001&&(this.side=N(this.dir))}this.wait-=s,this.wait>0&&this.flight||(this.wait=.045,this.compute(e,t))}compute(e,t){let{app:n,aim:r}=this.box,i=this.lock;if(i){let n=r.solve(e,t,i,this.speed,this.edge,this.side);if(n){this.vel=n.vel,this.flight=n.flight,this.shown=n.speed;return}}this.shown=this.speed;let a=n.world.hostOf({pos:e.pos,mass:0,uid:t?.uid}),o=i?.vel??a?.vel??[0,0,0];this.vel=p(o,this.dir,this.speed);let s=a?_(a.pos,e.pos):100,c=Math.min(3e5,Math.max(3*e.radius/Math.max(this.speed,.5),a?1.8*Math.PI*Math.sqrt(s**3/(F*(a.mass+1e-9))):40));this.flight=r.predict({...e,vel:this.vel},t,null,c)}draw(e,t){let{app:n,aim:r}=this.box,i=this.flight;if(this.box.target=this.lock,!i)return;let a=r.line(i,e.radius,t,this.lock?W:ml);if(a&&this.box.lines.push(a),this.lock){let e=n.scale.drawn.get(this.lock);e&&this.box.lines.push(r.circle(d(e.x,n.camPos),e.R*1.12+g(d(e.x,n.camPos))*n.cam.fov/innerHeight*5,n.cam.fwd,W,1.8))}}release(e){this.compute(e,e),e.vel=[...this.vel];let t=this.flight?.hit;t&&this.box.sb.journey(e,t.body,t.time),this.clear();for(let n of this.box.onThrow)n(e,t?.body??null)}},iu=class e extends K{id=`hand`;b=null;grab=!1;was=!1;trail=[];z=0;th;pull=null;seen=[0,0,0];start=[0,0,0];words={speed:e=>`${e.toFixed(0)} km/s`,rel:()=>``,impact:()=>``};constructor(e){super(e),this.th=new ru(e)}get busy(){return this.grab||this.pull!==null}handle(){let e=this.app.world.byUid(this.app.selected);if(!e||!e.alive||e.leaving||this.grab||e.matter!==null&&e.matter>=0||this.sb.travelling(e))return null;let t=this.app.project(e);if(!t.front||t.r>innerHeight*.42)return null;let n=Math.max(t.r,6)+30;return{b:e,x:t.x+n*.7071,y:t.y-n*.7071,r:11}}down(e){this.p=e;let t=this.handle();if(t&&Math.hypot(e.x-t.x,e.y-t.y)<20)return this.b=t.b,this.pull={x:t.x,y:t.y},this.hold(),!0;let n=this.app.pick(e.x,e.y,20);return n?(this.b=n,this.trail=[{t:performance.now(),x:e.x,y:e.y}],!0):!1}hold(){let e=this.app.clock;this.was=e.paused,e.paused=!0;let t=this.b;t.matter!==null&&t.matter>=0&&this.sb.matter.pin(t,this.app.world)}move(e){this.p=e;let t=this.b;if(!t||this.pull)return;let n=performance.now();for(this.trail.push({t:n,x:e.x,y:e.y});this.trail.length>2&&n-this.trail[0].t>900;)this.trail.shift();if(!this.grab&&e.moved){this.grab=!0,this.hold(),this.app.cam.taken=this.app.cam.clock;let e=this.app.scale.drawn.get(t);if(this.start=e?d(e.x,this.app.camPos):[0,0,1],this.seen=this.start,this.z=0,this.app.selected=t.uid,t.grabbed=!0,this.app.cam.anchor===t){let e=this.app.world,n=e.hostOf(t)??e.bodies.find(e=>e!==t&&e.alive);this.app.cam.rebase(n??null),this.app.cam.mode=this.app.cam.mode===`orbit`&&!n||this.app.cam.mode===`orbit`?`free`:this.app.cam.mode}}}gesture(){let e=performance.now(),t=this.trail,n={dx:0,dy:0,v:0,from:this.p};if(t.length<2)return n;let r=t[t.length-1],i=t.length-2;for(;i>0&&r.t-t[i].t<85&&t[i].t-t[i-1].t<130;)i--;let a=t[i],o=e-r.t;if(r.t-a.t>260||o>150)return n;let s=Math.max(.016,(r.t-a.t)/1e3)/C(150,70,o),c=r.x-a.x,l=r.y-a.y,u=Math.hypot(c,l),d=this.trail.length-1;for(;d>0&&u>0;){let e=this.trail[d-1],t=this.trail[d],n=t.x-e.x,r=t.y-e.y;if(t.t-e.t>140||(n*c+r*l)/u<.45*Math.hypot(n,r))break;d--}let f=this.trail[Math.min(d,this.trail.indexOf(a))];return{dx:c,dy:l,v:u/s,from:{x:f.x,y:f.y}}}origin(e,t,n){if(!this.th.passed)return e;let r=this.aim.level(t.from.x,t.from.y,this.seen);return{...e,pos:this.aim.truth(r,e.radius,n)}}static speedOf(e){return 60*x((e-110)/2600,0,1)**.62}up(t){this.p=t;let n=this.b;if(!n)return;let r=this.app.clock;if(this.pull){let e=this.slingshot();e.speed>.4&&(n.grabbed=!1,this.th.speed=e.speed,this.th.release(n),this.sb.matter.unpin(n)),this.pull=null,r.paused=this.was,this.b=null;return}if(!this.grab){this.app.selected=n.uid,this.b=null;return}let i=this.gesture(),a=e.speedOf(i.v);n.grabbed=!1,this.grab=!1,this.b=null,r.paused=this.was,a>.8?(this.th.update(n,n,this.seen,i.dx,i.dy,a,t.shift||t.alt,1,i.from),n.pos=this.origin(n,i,this.app.scale.drawn.get(n)?.R??n.radius).pos,this.th.release(n)):this.put(n),this.sb.matter.unpin(n),this.th.clear()}put(e){let t=this.app.world,n=t.bodies.find(t=>t!==e&&t.alive&&!t.leaving&&_(t.pos,e.pos)<(t.radius+e.radius)*1.6);if(n){let t=v(d(e.pos,n.pos)),r=isFinite(t[0])&&g(d(e.pos,n.pos))>1e-6?t:[1,0,0];e.pos=p(n.pos,r,(n.radius+e.radius)*3.4),e.vel=[...n.vel],this.app.selected=e.uid;let i=h([0,0,1],r),a=g(i)>.1?v(i):N(r),o=Math.max(n.radius,e.radius);this.app.cam.flyTo(n,{off:u(f(a,o*10),u(f(r,o*1.6),[0,0,o*4])),up:[0,0,1],time:1.6}),this.orbit(e,n);return}let r=t.hostOf(e);r&&this.orbit(e,r)}orbit(e,t){this.sb.pair(e,t)}slingshot(){let e=this.pull,t=e.x-this.p.x,n=e.y-this.p.y;return{dx:t,dy:n,speed:60*x((Math.hypot(t,n)-8)/300,0,1)**1.25}}cancel(){let e=this.b;e&&(this.grab||this.pull)&&(e.grabbed=!1,this.app.clock.paused=this.was,this.sb.matter.unpin(e)),this.grab=!1,this.pull=null,this.b=null,this.th.clear()}double(e){let t=this.app.pick(e.x,e.y,20);t&&this.app.visit(t)}frame(t){let{app:n,box:r}=this,i=this.b,a=this.p;if(this.grab&&i&&a){let r=a.shift||a.alt;if(r){let e=this.aim.facing(a.x,a.y,this.seen);this.seen=u([this.seen[0],this.seen[1],e[2]],f(n.cam.right,m(d(e,this.seen),n.cam.right)))}else this.seen=this.aim.level(a.x,a.y,this.seen);let o=n.scale.drawn.get(i)?.R??i.radius;i.pos=this.aim.truth(this.seen,i.radius,o),n.scale.pin(i,u(this.seen,n.camPos));let s=n.world.hostOf(i);s&&(i.vel=this.sb.circular(i,s));let c=this.gesture(),l=e.speedOf(c.v);l>.8?(this.th.update(this.origin(i,c,o),i,this.seen,c.dx,c.dy,l,r,t,c.from),this.th.draw(i,o),this.tell(a.x,a.y,this.th.shown)):(this.th.clear(),this.tell(a.x,a.y,0));return}if(this.pull&&i&&a){let e=this.slingshot(),r=n.scale.drawn.get(i);if(!r)return;let o=d(r.x,n.camPos),s=n.projectPoint(o);this.line2(s.x,s.y,a.x,a.y,o),e.speed>.4&&(this.th.update(i,i,o,e.dx,e.dy,e.speed,a.shift||a.alt,t),this.th.draw(i,r.R)),this.tell(a.x,a.y,e.speed>.4?this.th.shown:0);return}let o=this.handle();if(o){let e=this.aim.facing(o.x,o.y,this.at(o.b)),t=a&&Math.hypot(a.x-o.x,a.y-o.y)<20,i=g(e)*(2*Math.tan(n.cam.fov/2)/innerHeight),s=v(d(e,this.at(o.b))),c=t?[1,.74,.3]:W;r.lines.push(this.aim.circle(e,i*(t?10:8),n.cam.fwd,c,1.6),this.aim.circle(e,i*1.6,n.cam.fwd,c,3.2),this.aim.segment(p(e,s,-i*(t?11:9)),p(e,s,-i*27),c,1.2,0,2)),n.canvas.style.cursor=t?`grab`:``}else n.canvas.style.cursor=``;a&&!n.input.dragging&&n.input.overScene&&(n.pick(a.x,a.y,14)&&(n.canvas.style.cursor=`grab`),r.target=null)}at(e){return d(this.app.scale.drawn.get(e).x,this.app.camPos)}line2(e,t,n,r,i){this.box.lines.push(this.aim.segment(this.aim.facing(e,t,i),this.aim.facing(n,r,i),ml,1.4,1.5,24))}tell(e,t,n){let r=this.th.flight,i=this.th.lock;this.box.readout=n>.4?{x:e,y:t,text:this.words.speed(n),sub:i?r?.hit&&r.hit.body===i?this.words.impact(r):this.words.rel(i):void 0}:null}},au=class e extends K{id=`launch`;shot=`theia`;speed=0;where=0;wait=null;shotAt=null;onAim=null;aimed=null;static SHOTS=[{id:`asteroid`,label:[`Asteroide`,`Asteroid`],body:`asteroid`},{id:`ironball`,label:[`Ferro`,`Iron`],body:`ironball`},{id:`moon`,label:[`Lua`,`Moon`],body:`moon`},{id:`mars`,label:[`Marte`,`Mars`],body:`mars`},{id:`earth`,label:[`Terra`,`Earth`],body:`earth`},{id:`jupiter`,label:[`Júpiter`,`Jupiter`],body:`jupiter`}];constructor(t){super(t),this.shot=`mars`,this.settings=[{kind:`seg`,label:[`Projétil`,`Projectile`],options:e.SHOTS.map(e=>({label:e.label,value:e.id})),get:()=>this.shot,set:e=>{this.shot=e}},{kind:`slider`,label:[`Velocidade de impacto`,`Impact speed`],min:0,max:1,get:()=>this.speed,set:e=>{this.speed=e},show:()=>`${Math.round(this.impact())} km/s`,live:!0},{kind:`slider`,label:[`Onde acertar`,`Where to hit`],min:0,max:.94,get:()=>this.where,set:e=>{this.where=e},show:()=>this.box.place(this.where)}]}probe(){return this.sb.make(this.shot,[0,0,0],[0,0,0],this.target())}target(){return this.aimed?.alive?this.aimed:this.app.world.byUid(this.app.selected)??this.app.world.byId(`earth`)??this.app.world.bodies.find(e=>e.alive&&e.kind===`rock`)??this.app.world.bodies[0]}impact(){let e=this.target();if(!e)return 11;let t=this.probe(),n=Math.sqrt(2*F*(e.mass+t.mass)/(e.radius+t.radius));return n*Math.max(7,90/Math.max(n,1))**+this.speed}down(e){let t=this.aim.hit(e.x,e.y,22);if(!t)return!1;this.aimed=t.body,this.held=!0,this.app.selected=t.body.uid;let n=8.4*t.body.radius;if(this.size(t.body)>innerHeight*.3||this.size(t.body)<innerHeight*.06){let e=this.app.cam,r=e.anchor===t.body?v(e.offset):v(d(e.position(),this.app.scale.drawn.get(t.body).x)),i=this.size(t.body)<innerHeight*.06,a=e.arrival(t.body);e.flyTo(t.body,{off:f(i?v(a.off):r,n),up:[0,0,1],time:i?1.9:.9}),this.wait={b:t.body,h:t,t:3}}else this.fire(t.body,t.n);return!0}frame(e){if(this.wait&&(this.wait.t-=e,this.app.cam.mode!==`flight`||this.wait.t<0)){let e=this.wait;this.wait=null,e.b.alive&&this.fire(e.b,this.size(e.b)>0?v(f(this.app.cam.offset,1)):e.h.n)}let t=this.p;if(!t||this.held||this.wait)return;if(this.shotAt){if(Math.hypot(t.x-this.shotAt.x,t.y-this.shotAt.y)<5)return;this.shotAt=null}let n=this.aim.hit(t.x,t.y,14);if(!n)return;this.aimed!==n.body&&(this.aimed=n.body,this.onAim?.()),this.box.target=n.body;let r=this.path(n.body,n.n),i=this.app.scale.drawn.get(n.body);if(this.size(n.body)<26)return;let a=i.k,o=d(i.x,this.app.camPos);this.box.lines.push({points:Float32Array.from(r.path.flatMap((e,t)=>[...p(o,e,a),.15+.85*(t/r.path.length)])),color:[...W,1],width:1.8,dash:.25});let s=v(d(r.path[r.path.length-1],r.path[r.path.length-3]));this.box.lines.push(this.aim.circle(p(o,r.path[r.path.length-1],a),r.r*a,s,W,1.4))}path(e,t){let n=this.probe(),r=this.app.cam,i=v(r.offset),a=v(h(r.upv,i)),o=this.impact(),s=Math.asin(x(this.where,0,.97)),c=F*this.app.nbody.gravity*(e.mass+n.mass),l=e.radius+n.radius,_=v(u(f(t,.8),f(a,-.62))),y=v(d(f(h(_,r.upv),1),f(_,m(_,h(_,r.upv))))),b=f(_,l),S=u(f(_,-o*Math.cos(s)),f(y,o*Math.sin(s))),C=[b],w=0,T=Math.max(4.2*Math.max(e.radius,n.radius)+l,2.6*l);for(let e=0;e<4e3&&g(b)<T;e++){let t=g(b),n=-Math.min(.02*Math.sqrt(t**3/Math.max(c,1e-9)),.03*t/Math.max(g(S),1e-9));S=p(S,b,-c/t**3*n*.5),b=p(b,S,n),S=p(S,b,-c/g(b)**3*n*.5),w-=n,e%3==0&&C.push(b)}return C.push(b),{x:b,u:S,time:w,path:C.reverse(),r:n.radius}}fire(e,t){let n=this.path(e,t),r=this.sb.make(this.shot,u(e.pos,n.x),[0,0,0],e),i=e.mass+r.mass;r.vel=u(e.vel,f(n.u,e.mass/i)),e.kind===`star`?r.vel=u(e.vel,n.u):e.vel=p(e.vel,n.u,-r.mass/i),this.sb.place(r),this.shotAt=this.p&&{x:this.p.x,y:this.p.y},this.app.clock.paused=!1,this.app.cam.taken=this.app.cam.clock,this.sb.shot(e,r,n.time)}},ou=class extends K{id=`pull`;strand=0;gas=null;power=.55;b=null;seen=[0,0,0];t=0;constructor(e){super(e),this.settings=[{kind:`slider`,label:[`Força`,`Strength`],min:.05,max:1,get:()=>this.power,set:e=>{this.power=e},show:t=>t<.35?e.say([`move o corpo`,`moves the body`]):e.say([`arranca matéria`,`tears matter`])}]}down(e){this.p=e;let t=this.app.pick(e.x,e.y,40)??null;if(!t){t=this.app.world.byUid(this.app.selected)??null;let n=t?this.app.project(t):null;if(!t||!n||Math.hypot(n.x-e.x,n.y-e.y)>n.r*4+120)return!1}return this.held=!0,this.b=t,this.t=0,this.size(t)<40&&this.power>=.35&&(this.app.selected=t.uid,this.app.cam.flyTo(t,{time:1.6})),!0}up(){this.held=!1,this.b=null}frame(e){let t=this.b,n=this.p,{app:r}=this;if(!n)return;let i=n.shift||n.alt;if(!this.held||!t||!t.alive&&t.matter===null||r.cam.mode===`flight`){let e=r.pick(n.x,n.y,10);if(e&&!this.held){let t=r.scale.drawn.get(e),i=this.aim.facing(n.x,n.y,d(t.x,r.camPos));this.box.lines.push(this.aim.circle(i,t.R*.42,r.cam.fwd,W,1.5,.12))}return}this.t+=e;let a=r.scale.drawn.get(t);if(!a)return;let o=d(a.x,r.camPos),s=this.aim.facing(n.x,n.y,p(o,r.cam.fwd,-a.R*.55)),c=p(t.pos,d(s,o),1/a.k),l=i?-1:1,m=t.kind===`star`||t.kind===`blackhole`;if(this.box.lines.push(this.aim.circle(s,a.R*(.4+.05*Math.sin(this.t*9)),r.cam.fwd,i?gl:hl,2,.12)),this.power<.35||m&&t.kind===`blackhole`){let n=G(t),i=d(c,t.pos),a=g(i),o=f(v(i),Math.min(a/_l(t)*.4,n*1.5)*(this.power/.35)*l),s=r.world.hostOf(t)?.vel??[0,0,0];if(a>t.radius*.1){t.vel=u(t.vel,f(d(u(s,o),t.vel),Math.min(1,e*.9)));let n=this.sb.matter.tracked(t);if(n){let r=this.sb.matter.domainOf(t);this.op(r,{shape:`all`,at:n.c,radius:1,axis:v(o),along:g(o)*e*.9})}}this.sb.attend(t,3);return}if(m){this.sb.flare(t,c,e*this.power*1.4),this.strand-=e;let n=v(d(c,t.pos));if(!i&&this.strand<=0){this.strand=.7;let e=G(t)*b(.35,.85,this.power),r=v(u(f(n,1),f([Math.random()-.5,Math.random()-.5,Math.random()-.5],.5)));this.gas=this.sb.things.tear(t,f(n,t.radius*1.1),f(r,e),t.radius*b(.07,.12,this.power),t.mass*4e-6,1500,2.4,this.gas)??this.gas}this.sb.attend(t,6,1.6);return}let h=this.matter(t);if(!h)return;this.sb.attend(t,4,4.5);let _=F*t.mass/t.radius**2,y=this.app.clock.achieved/1e3,x=Math.max(1e-5,y*e),S=(this.power-.25)/.75;this.op(h.D,{shape:`ball`,soft:.75,at:this.local(h.D,c),radius:t.radius*1.1,pull:l*_*x*(1.8+7*S),axis:h.t.v,length:i?0:1-Math.exp(-.9*x/_l(t)),heat:e*.8*S})}},su=class extends K{id=`spin`;b=null;last=null;axis=[0,0,1];add=0;push=1;constructor(e){super(e),this.settings=[{kind:`slider`,label:[`Ímpeto`,`Momentum`],min:.3,max:3,get:()=>this.push,set:e=>{this.push=e},show:e=>`× ${e.toFixed(1)}`}],this.not=[`blackhole`]}ball(e,t){let n=this.app.project(t),r=Math.max(n.r,14)*1.35,i=(e.x-n.x)/r,a=-(e.y-n.y)/r,o=Math.hypot(i,a),s=o<.72?Math.sqrt(1-o*o):.518/Math.max(o,1e-6),c=this.app.cam;return v(u(u(f(c.right,i),f(c.upv,a)),f(c.fwd,-s)))}down(e){this.p=e;let t=this.app.pick(e.x,e.y,34);return t?this.can(t)?(this.held=!0,this.b=t,this.app.selected=t.uid,this.size(t)<50&&this.app.cam.flyTo(t,{time:1.6}),this.last=this.ball(e,t),!0):(this.box.refuse(e,t),!0):!1}move(e){this.p=e;let t=this.b;if(!t||!this.last||this.app.cam.mode===`flight`){t&&(this.last=this.ball(e,t));return}let n=this.ball(e,t),r=h(this.last,n),i=g(r);if(this.last=n,i<1e-4)return;let a=f(r,this.push*.25/_l(t));this.add+=g(a),this.turn(t,a)}turn(e,t){if(this.axis=v(t),e.kind===`star`){e.omega=u(e.omega,f(t,.5));let n=x(g(e.omega)*_l(e),0,.9);e.polar=1-.42*n*n,this.sb.attend(e,3);return}let n=this.matter(e);if(!n)return;let r=g(t);this.op(n.D,{shape:`ball`,soft:0,at:n.t.c,radius:e.radius*1.35,axis:v(t),swirl:r}),n.t.w=u(n.t.w,t),this.sb.attend(e,5,2)}up(){this.held=!1,this.b=null,this.last=null}words=()=>``;frame(){let e=this.p;if(!e)return;let t=this.b??this.app.pick(e.x,e.y,20);if(!t||!this.can(t))return;let n=this.app.scale.drawn.get(t);if(!n)return;let r=d(n.x,this.app.camPos),i=g(t.omega),a=i>0?f(t.omega,1/i):[0,0,1];this.box.lines.push(this.aim.circle(r,n.R*1.28,a,this.held?hl:W,1.7,.1)),this.box.lines.push(this.aim.segment(p(r,a,n.R*1.1),p(r,a,n.R*1.55),W,1.6),this.aim.segment(p(r,a,-n.R*1.1),p(r,a,-n.R*1.55),W,1.6)),this.box.readout={x:e.x,y:e.y,text:this.words(t)}}},cu=18e3,lu=class{sb;rocks=[];flashes=[];marks=[];anti=[];nova=null;strikes=[];fed=new Map;pace=null;named=0;ripples=[];drains=[];constructor(e){this.sb=e}note(){let e=e=>e.map(e=>({...e}));return{rocks:e(this.rocks),flashes:e(this.flashes),marks:e(this.marks),anti:e(this.anti),nova:this.nova&&{...this.nova},fed:new Map([...this.fed].map(([e,t])=>[e,{...t}])),ripples:e(this.ripples)}}swap(e){let t={rocks:this.rocks,flashes:this.flashes,marks:this.marks,anti:this.anti,nova:this.nova,fed:this.fed,ripples:this.ripples},n=e??{rocks:[],flashes:[],marks:[],anti:[],nova:null,fed:new Map,ripples:[]};return this.ripples=n.ripples,this.rocks=n.rocks,this.flashes=n.flashes,this.marks=n.marks,this.anti=n.anti,this.nova=n.nova,this.fed=n.fed,t}recall(e,t,n,r,i,a){let o=new Map((t?.rocks??[]).map(e=>[e.id,e])),s=e=>e.flatMap(e=>{let t=a(e.b);return t||!e.b?[{...e,b:t}]:[]});this.rocks=e.rocks.map(e=>({...e,near:a(e.near),x:o.has(e.id)||n>0?p(e.x,o.has(e.id)?f(u(e.v,o.get(e.id).v),.5):e.v,n*r):e.x})),this.flashes=s(e.flashes).map(e=>({...e,age:e.age+i})).filter(e=>e.age<e.life),this.marks=s(e.marks).map(e=>({...e,age:e.age+i})),this.anti=s(e.anti).map((n,i)=>{let a=t?.anti[i];return a&&t.anti.length===e.anti.length?{...n,rel:u(f(n.rel,1-r),f(a.rel,r))}:n}),this.nova=e.nova&&{...e.nova,b:a(e.nova.b)??e.nova.b,age:e.nova.age+i,r:t?.nova&&t.nova.stage===e.nova.stage?b(e.nova.r,t.nova.r,r):e.nova.r},this.ripples=s(e.ripples).map(e=>({...e,age:e.age+i})),this.fed=new Map([...e.fed].flatMap(([e,t])=>{let n=a(e);return n?[[n,t]]:[]}))}clear(){this.pace=null,this.rocks=[],this.flashes=[],this.marks=[],this.anti=[],this.nova=null,this.strikes=[],this.fed.clear()}get busy(){return this.rocks.length>0||this.anti.length>0||this.nova!==null}flash(e,t,n,r,i,a){this.flashes.push({b:e,rel:t,at:e?[...e.pos]:t,r:n,color:r,power:i,life:a,age:0}),this.flashes.length>60&&this.flashes.shift()}rock(e,t,n,r){this.rocks.length<900&&this.rocks.push({id:++this.named,x:e,v:t,r:n,age:0,T:.2,near:r})}drop(e,t,n,r){let i=e.radius*b(.055,.2,r),a=e.mass*b(.0018,.055,r**1.6);this.anti.push({b:e,rel:p(t,n,e.radius*.55),v:f(n,-G(e)*.55),r:i,left:a,full:a,seed:Math.random()*30,age:0,inside:!1}),this.sb.attend(e,7,5)}feed(e,t,n){let r=this.fed.get(e)??{v:0,axis:n};r.v=Math.min(1,r.v+.05+6*Math.sqrt(t/Math.max(e.mass,1e-9))),r.axis=v(u(f(r.axis,.97),f(n,.03))),this.fed.set(e,r)}ripple(e,t,n){let r=A(D(e.q),v(t)),i=this.ripples.filter(t=>t.b===e).sort((e,t)=>e.age-t.age)[0];i&&i.age<.9?i.amp=Math.min(1,Math.max(i.amp,n)):(this.ripples.push({b:e,dir:r,age:0,amp:Math.min(1,n)}),this.ripples.length>8&&this.ripples.shift())}tear(e,t,n,r,i,a,o=1,s=null){let c=this.sb.matter;if(c.used()+a>88e3)return null;let l=v(n),p=Math.cbrt(4/3*Math.PI*r**3*o/a*Math.SQRT2),m=p*.8660254,_=p*.8164966,y=[],b=Math.cbrt(o),S=r/Math.sqrt(b)*1,C=r*o/b,w=N(l),T=h(l,w),E=Math.ceil(Math.max(S,C)/_)+1;for(let e=-E;e<=E;e++)for(let t=-Math.ceil(S/m)-1;t<=Math.ceil(S/m)+1;t++)for(let n=-Math.ceil(S/p)-1;n<=Math.ceil(S/p)+1;n++){let r=[(n+.5*(t&1)+.5*(e&1))*p,(t+(e&1)/3)*m,e*_];(r[0]**2+r[1]**2)/(S*S)+r[2]**2/(C*C)<=1&&y.push(r)}if(y.length<40)return null;let D=y.length,O=p**3*Math.SQRT1_2,k=i/D,A=2.25*Math.cbrt(O),j=g(n),M={pos:new Float32Array(D*4),vel:new Float32Array(D*4),mat:new Uint32Array(D*4),hold:new Float32Array(D*4),ref:new Uint32Array(D*4)},P=new Float32Array(M.mat.buffer),ee=new Float32Array(M.ref.buffer),L=s&&c.domains.includes(s)?s:c.open(u(e.pos,t),u(e.vel,n),r*1.4,Math.sqrt(e.radius**3/(F*e.mass)));L.free=!0,L.near=e;let te=d(u(e.pos,t),L.org),ne=d(u(e.vel,n),L.vel),re=x(e.starTemp,4,14);return y.forEach((t,n)=>{let a=()=>(Math.random()-.5)*p*.9,o=u(u(f(w,t[0]+a()),f(T,t[1]+a())),f(l,t[2]+a())),s=t[2]/C,c=u(ne,u(f(l,j*.22*s),f(u(f(w,t[0]/S),f(T,t[1]/S)),j*.1))),d=j*.05;for(let e=0;e<3;e++)c[e]+=(Math.random()-.5)*d;M.pos.set([...u(te,o),k],n*4),M.vel.set([...c,A],n*4),P[n*4]=O,P[n*4+1]=k/O*Math.max((.04*G(e))**2,.55*F*i/r),P[n*4+2]=11*re,M.mat[n*4+3]=I.Gas,M.hold[n*4+2]=A,ee.set(o,n*4),M.ref[n*4+3]=I.Gas}),c.inject(L,M,{id:e.id,seed:e.seed,R:r,gas:!0})?L:null}explode(e){this.nova||={b:e,age:0,R0:e.radius,at:[...e.pos],vel:[...e.vel],r:0,seed:Math.random()*20,stage:0,done:new Set,lum:e.lum,blow:new Map}}update(e,t){this.flyRocks(t),this.strike();for(let t of this.flashes)t.age+=e;this.flashes=this.flashes.filter(e=>e.age<e.life);for(let t of this.marks)t.age+=e;this.marks=this.marks.filter(e=>e.age<90&&e.b.alive&&e.b.matter===null&&e.b.rest===null);for(let[t,n]of this.fed)n.v*=Math.exp(-e/14),(!t.alive||n.v<.004)&&this.fed.delete(t);this.eat(e,t),this.burst(e,t),this.drain(e,t);for(let t of this.ripples)t.age+=e;this.ripples=this.ripples.filter(e=>e.age<6.5&&e.b.alive)}pull(e){let t=[0,0,0],n=F*this.sb.app.nbody.gravity;for(let r of this.sb.world.bodies){if(!r.alive||r.leaving)continue;let i=r.pos[0]-e[0],a=r.pos[1]-e[1],o=r.pos[2]-e[2],s=Math.max(i*i+a*a+o*o,r.radius*r.radius*.6),c=n*r.mass/(s*Math.sqrt(s));t[0]+=i*c,t[1]+=a*c,t[2]+=o*c}return t}flyRocks(e){if(!this.rocks.length||e<=0)return;let{world:t}=this.sb,n=t.bodies.filter(e=>e.alive&&!e.leaving&&e.presence>.4),r=[];for(let t of this.rocks){let i=null,a=1/0;for(let e of n){let n=_(e.pos,t.x)-e.radius;n<a&&(a=n,i=e)}let o=!1,s=g(i?d(t.v,i.vel):t.v),c=x(Math.ceil(e/Math.max(1e-6,Math.min(i?.08*Math.sqrt(Math.max(a+i.radius,i.radius)**3/(F*i.mass+1e-12)):e,i?.35*Math.max(a,i.radius*.35)/Math.max(s,1e-9):e))),1,24),l=e/c;for(let e=0;e<c&&!o;e++){let n=(c-e-1)*l;t.v=p(t.v,this.pull(t.x),l);let r=i?d(t.x,p(i.pos,i.vel,-(n+l))):t.x;if(t.x=p(t.x,t.v,l),!i)continue;let a=d(d(t.x,p(i.pos,i.vel,-n)),r),s=p(r,a,x(-m(r,a)/Math.max(m(a,a),1e-12),0,1));if(g(s)<i.radius){o=!0;let e=v(g(r)>i.radius?r:s);this.strikes.push({b:i,at:f(e,i.radius),v:d(t.v,i.vel),r:t.r})}}t.age+=e,!o&&t.age<4e4&&(a<3e3||t.age<400)&&r.push(t)}this.rocks=r}strike(){let e=this.sb.matter,t=0,n=[];for(let r of this.strikes){let{b:i}=r;if(!i.alive)continue;let a=g(r.v),o=v(r.at),s=a/Math.max(G(i),1e-6);if(i.kind===`blackhole`){this.feed(i,1e-6*i.mass,[0,0,1]);continue}if(i.kind===`star`){this.sb.flare(i,u(i.pos,r.at),.5),this.flash(i,r.at,i.radius*.12,[1,.9,.7],14,.5);continue}if(t>=9){n.push(r);continue}this.flash(i,r.at,r.r*11,[1,.8,.55],5,.45);let c=this.sb.app.project(i).r;if(i.matter===null&&c<40){this.marks.push({b:i,dir:A(D(i.q),o),r:r.r*5.5,T:2.6,age:0,seed:Math.random()*50}),this.marks.length>400&&this.marks.shift();continue}let l=e.wake([i],V),d=l?.bodies.find(e=>e.body===i);if(!l||!d)continue;t++;let f=Math.max(3.2*r.r,.085*i.radius);e.act(l,{shape:`ball`,soft:1,at:p(u(d.c,r.at),o,-.45*f),radius:f,heat:5+9*x(s*s*.25,0,3),out:.16*G(i)*x(s,.4,2.6),crack:!0})}this.strikes=n.slice(0,120)}eat(e,t){let n=this.sb.matter;for(let r of this.anti){let{b:i}=r;if(r.age+=e,!i.alive){r.left=0;continue}let a=g(r.rel),o=F*i.mass*this.sb.app.nbody.gravity/Math.max(a,i.radius)**2*Math.min(1,a/i.radius);if(r.v=p(r.v,v(r.rel),-o*t),r.inside){let e=.3*G(i),t=g(r.v);t>e&&(r.v=f(r.v,e/t))}if(r.rel=p(r.rel,r.v,t),a>i.radius*12){r.left=0;continue}let s=r.r*(.55+.75*Math.cbrt(r.left/r.full));if(a>i.radius+s*.4)continue;if(this.sb.attend(i,6,6),i.kind===`star`){let t=Math.min(r.left,r.full*e*.8);i.mass=Math.max(i.mass*.2,i.mass-t),r.left-=t,this.sb.flare(i,u(i.pos,r.rel),e*3),this.flash(i,r.rel,i.radius*.35,[.8,.88,1],5,.25);continue}let c=n.wake([i],V),l=c?.bodies.find(e=>e.body===i);if(!c||!l||t<=0)continue;r.inside||(r.inside=!0,this.flash(i,r.rel,i.radius*.9,[.86,.92,1],6,.6));let d=u(l.c,r.rel),m=G(i),h=Math.min(1,e*60);n.act(c,{shape:`ball`,soft:.35,at:d,radius:s,remove:.65*h,onEaten:e=>{r.left-=e}}),n.act(c,{shape:`ball`,soft:.6,at:d,radius:s*1.5,toT:5.5,crack:!0}),n.act(c,{shape:`ball`,soft:.8,at:d,radius:s*1.6,out:.01*m*h,open:!0}),r.left-=r.full*e*.03,this.flash(i,r.rel,s*3.2,[.8,.88,1],3.2,.1)}for(let e of this.anti)e.left<=0&&e.inside&&this.flash(e.b,e.rel,e.b.radius*.8,[.9,.94,1],6,.5);this.anti=this.anti.filter(e=>e.left>0)}drain(e,t){let{sb:n}=this,r=n.world,i=(e,t)=>{let n=Math.cbrt(e.mass/t.mass),r=.49*n*n/(.6*n*n+Math.log(1+n));return e.radius>r*_(e.pos,t.pos)};for(let e of r.bodies)if(e.kind===`star`&&e.alive&&!e.leaving&&!e.grabbed&&e.presence>.9&&!this.drains.some(t=>t.star===e)){let t=r.bodies.find(t=>t.kind===`blackhole`&&t.alive&&!t.grabbed&&t.mass>.01*e.mass&&i(e,t));t&&(this.drains.push({star:e,hole:t,t:0,m0:e.mass,R0:e.radius,next:0,D:null}),n.feast(e,t))}for(let r of this.drains){let{star:i,hole:a}=r;if(!i.alive||!a.alive||t<=0)continue;r.t+=e;let o=i.mass+a.mass,s=d(a.pos,i.pos),c=g(s),l=f(s,1/c),_=d(a.vel,i.vel),y=Math.min(1,r.t/8),b=p(_,l,-m(_,l));b=g(b)>.001*g(_)?v(b):v(h([0,0,1],l));let x=u(f(b,Math.sqrt(F*n.app.nbody.gravity*o/c)),f(l,c<1.5*i.radius?.35*Math.sqrt(F*o/c):0)),S=1-Math.exp(-e/.4),C=f(d(x,_),S);i.vel=p(i.vel,C,-a.mass/o),a.vel=p(a.vel,C,i.mass/o);let w=r.m0*(1-.97*y),T=Math.max(0,i.mass-w);if(i.mass=w,i.radius=r.R0*(w/r.m0)**.5,a.mass+=T*.15,a.radius=n.holeRadius(a.mass),this.feed(a,T*.4,h(s,_)),(r.next-=e)<=0&&y<.92){r.next=.5;let e=this.tear(i,f(l,i.radius*1.1),u(f(l,G(i)*.2),f(b,Math.sqrt(F*o/c)*i.radius/c)),Math.max(i.radius,.5*r.R0)*.15,r.m0*.85*.5/8,2300,2.6,r.D);e&&(r.D=e)}r.D&&(r.D.near=i),y>=1&&(r.D&&(r.D.near=a),this.flash(a,f(l,-c*.3),i.radius*2.4,[1,.9,.75],6,.9),n.absorb(a,i),n.after_feast(a,r.R0))}this.drains=this.drains.filter(e=>e.star.alive&&e.hole.alive)}burst(e,t){let n=this.nova;if(!n)return;let{sb:r}=this,{app:i,world:a}=r;if(n.age+=e,n.b.alive&&n.stage===0&&(n.at=[...n.b.pos],n.vel=[...n.b.vel]),n.stage===0){let t=n.age/1.25;if(n.b.radius=n.R0*(1-.62*C(0,1,t)),n.b.starTemp=b(n.b.starTemp,14,Math.min(1,e*1.6)),this.pace=900,!n.b.alive){this.nova=null,this.pace=null;return}if(t<1)return;n.stage=1,n.age=0;let a=n.b,o=a.mass,s=r.make(`remnant`,a.pos,a.vel);s.mass=Math.min(o*.55,11e6),s.radius=7,s.presence=1,r.place(s),a.id===`sun`&&r.looseBelt(a),a.alive=!1,a.leaving=!0,a.presence=.001,i.selected===a.uid&&(i.selected=s.uid),i.cam.anchor===a&&i.cam.rebase(s),this.flash(s,[0,0,0],n.R0*26,[.95,.97,1],60,2.4),i.clock.paused=!1}else{n.at=p(n.at,n.vel,t),n.r+=cu*t*1,this.pace=i.clock.touched>i.real-n.age?null:x(n.r*1e3/(cu*3.4),1100,4e5);for(let e of a.bodies){if(!e.alive||e.leaving||n.done.has(e)||e.kind===`star`||e.kind===`blackhole`)continue;let t=_(e.pos,n.at);n.r<t||(n.done.add(e),t<2094370.1898&&e.kind!==`comet`&&e.radius>.6?n.blow.set(e,0):e.kind===`asteroid`?e.heat=Math.max(e.heat,1.4):e.kind===`comet`&&r.remove(e))}for(let[t,a]of n.blow){let o=a+e;if(!t.alive||o>1.5){n.blow.delete(t);continue}n.blow.set(t,o);let s=_(t.pos,n.at)/z,c=x(1.35/(.35+s*s*1.5),.02,2.2)*(t.kind===`gas`?.8:1);if(c<.035){t.heat=Math.max(t.heat,.5*c);continue}let l=i.project(t).r,u=r.matter.used()<9e4||t.matter!==null?r.matter.wake([t],V,0,l>90?void 0:l>24?24576:6144):null,m=u?.bodies.find(e=>e.body===t);if(!u||!m){t.heat=Math.max(t.heat,Math.min(2.2,2.2*c));continue}let h=v(d(t.pos,n.at)),g=G(t),y=e/1.5;r.matter.act(u,{shape:`ball`,soft:.75,at:p(m.c,h,-.95*t.radius),radius:t.radius*1.5,axis:h,along:2*c*g*y,out:0,heat:c*y*(t.kind===`gas`?160:t.kind===`ice`?9:26),open:!0,crack:c>.4}),s<6&&this.flash(t,f(h,-t.radius),t.radius*2.2,[1,.75,.6],1.6*c,.12)}(n.r>10471850.949||n.age>60)&&(this.nova=null,this.pace=null)}}draw(e,t,n,r){let{app:i}=this.sb,{fx:a,scale:o,camPos:s}=i,c=(e,t)=>{let n=o.drawn.get(e);return n?{at:u(d(n.x,s),f(t,n.k)),k:n.k}:null},l=(e,t)=>{let n=t&&o.drawn.get(t);return n?{at:u(d(n.x,s),f(d(e,t.pos),n.k)),k:n.k}:{at:d(o.base(e,i.world.origin),s),k:1}},p=i.world.stars().sort((e,t)=>t.lum-e.lum)[0],m=e.find(e=>e.type===`planet`&&e.lights.length)?.lights[0]?.dir??[0,0,1];for(let e of this.rocks){let t=e.near;(!t?.alive||_(t.pos,e.x)>60*t.radius)&&(t=null);let n=l(e.x,t);a.rocks.push({at:n.at,r:e.r*n.k,L:p&&t?v(d(p.pos,t.pos)):m,light:p?1:.8,tint:[.34,.29,.25],T:e.T})}for(let e of this.anti){let t=c(e.b,e.rel);t&&!e.inside&&(a.rocks.push({at:t.at,r:e.r*t.k*.8,L:m,light:1,tint:[1,1,1],T:-1}),a.glows.push({at:t.at,r:e.r*t.k*3.4,color:[.45,.65,1.1],sharp:3}))}for(let e of this.flashes){let t=e.b?c(e.b,e.rel):{at:d(o.base(e.at,i.world.origin),s),k:1};if(!t)continue;let n=e.age/e.life,r=Math.min(1,e.age/.05)*(1-n)**2;a.glows.push({at:t.at,r:e.r*t.k*(.45+.75*Math.sqrt(n)),color:f(e.color,e.power*r),sharp:6})}for(let e of this.marks){let t=A(e.b.q,e.dir),n=c(e.b,f(t,e.b.radius*1.0015));n&&a.decals.push({at:n.at,r:e.r*n.k,n:t,T:e.T*Math.exp(-e.age/14),ash:1-C(60,90,e.age),seed:e.seed})}for(let n of this.ripples){let r=t.indexOf(n.b);r>=0&&e[r].type===`star`&&e[r].occluders.length<4&&e[r].occluders.push({rel:f(n.dir,n.amp*Math.exp(-n.age*.42)*C(6.5,5,n.age)),r:.04+n.age*.52})}for(let e of this.sb.flares){let r=t.indexOf(e.b);if(r<0)continue;let i=C(0,.5,e.age)*C(6,2.2,e.age);for(let t=0;t<4;t++)n.push({foot:v(u(e.dir,f(N(e.dir),.05*(t-1.5)))),body:r,plane:v([Math.sin(e.seed+t),Math.cos(e.seed*1.7+t*2),Math.sin(e.seed*.6+t*3)]),seed:e.seed+t*5,height:(.08+.3*e.power*(.5+.5*Math.sin(e.seed*3+t)))*C(0,1.4,e.age),width:.006+.008*e.power,bright:34*1.1*i*Math.min(1.4,e.power)});let o=c(e.b,f(A(e.b.q,e.dir),e.b.radius));o&&a.glows.push({at:o.at,r:e.b.radius*o.k*(.25+.2*e.power),color:f(ci(e.b.starTemp),34*.28*i*Math.min(1.3,e.power)),sharp:5})}let h=this.nova;if(a.shell=null,h&&h.stage===1){let e=o.base(h.at,i.world.origin),t=o.base(u(h.at,[h.r,0,0]),i.world.origin);a.shell={at:d(e,s),r:Math.max(g(d(t,e)),1),color:[.9,.92,1],power:1.1*C(68,9,h.r/z)*C(0,.3,h.age)/Math.max(1,i.scene.exposure),thick:.055,seed:h.seed}}i.holes.holes=[];for(let e of i.world.bodies)if(e.kind===`blackhole`&&e.presence>.05){let t=o.drawn.get(e),n=this.fed.get(e);t&&i.holes.holes.push({at:d(t.x,s),r:Math.max(t.R*e.presence,2.2*r*g(d(t.x,s))),axis:n?.axis??v([.25,-.12,1]),fed:C(0,1,n?.v??0)})}}},uu=128*U,du=256,fu=192,pu=`
const SPAN = 10.4; // places are stored on a logarithmic scale: fine near the middle, far enough for streams of debris
fn enc(x: f32, top: f32) -> u32 { let a = abs(x) * 4.0; return u32(clamp(round(sign(x) * log(a + sqrt(a * a + 1.0)) / SPAN * top) + top + 1.0, 1.0, 2.0 * top + 1.0)); }
fn dec(c: u32, top: f32) -> f32 { let y = (f32(c) - top - 1.0) / top * SPAN; let e = exp(abs(y)); return sign(y) * (e - 1.0 / e) * 0.125; }
`,mu=pu+`
struct P { start: u32, count: u32, dst: u32, pad: u32, scale: f32 };
@group(0) @binding(0) var<uniform> U: P;
@group(0) @binding(1) var<storage, read> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read> mat: array<vec4u>;
@group(0) @binding(4) var<storage, read> surf: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> out: array<vec4u>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= U.count) { return; } let i = U.start + g.x; let p = pos[i]; var o = vec4u(0u);
  if (p.w > 0.0) {
    let q = p.xyz / U.scale; let x = enc(q.x, 1048575.0); let y = enc(q.y, 1048575.0); let z = enc(q.z, 1048575.0); let s = surf[i];
    o = vec4u(x | (y << 21u), (y >> 11u) | (z << 10u) | 0x80000000u, pack2x16float(vec2f(min(bitcast<f32>(mat[i].z), 60000.0), vel[i].w)), pack4x8snorm(vec4f(s.xyz / 1.6, s.w - 1.0)));
  }
  out[U.dst + g.x] = o;
}
`,hu=pu+`
struct E { count: u32, dst: u32, flags: u32, f: f32, off: vec4u, t: vec4f, scale: f32 }; // flags: 1 the instant before is of the same kind, 2 the next, 4 the one after
@group(0) @binding(0) var<uniform> U: E;
@group(0) @binding(1) var<storage, read> a: array<vec4u>;
@group(0) @binding(2) var<storage, read> b: array<vec4u>;
@group(0) @binding(3) var<storage, read> c: array<vec4u>;
@group(0) @binding(4) var<storage, read> d: array<vec4u>;
@group(0) @binding(5) var<storage, read> kind: array<vec4u>;
@group(0) @binding(6) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> mat: array<vec4u>;
@group(0) @binding(9) var<storage, read_write> surf: array<vec4f>;
fn place(v: vec4u) -> vec3f { return vec3f(dec(v.x & 0x1FFFFFu, 1048575.0), dec((v.x >> 21u) | ((v.y & 0x3FFu) << 11u), 1048575.0), dec((v.y >> 10u) & 0x1FFFFFu, 1048575.0)) * U.scale; }
fn there(v: vec4u) -> bool { return (v.y >> 31u) == 1u; }
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let k = g.x; if (k >= U.count) { return; } let i = U.dst + k; let B = b[U.off.y + k]; if (!there(B)) { pos[i] = vec4f(0.0); vel[i] = vec4f(0.0, 0.0, 0.0, 1e-3); mat[i] = vec4u(0u); surf[i] = vec4f(0.0); return; }
  let p1 = place(B); let h = max(U.t.z - U.t.y, 1e-9); let s = U.f; var p = p1; var v = vec3f(0.0); var m = unpack2x16float(B.z); var n = unpack4x8snorm(B.w);
  var hasA = false; var pa = vec3f(0.0); if ((U.flags & 1u) != 0u) { let A = a[U.off.x + k]; hasA = there(A); pa = place(A); }
  var C = vec4u(0u); if ((U.flags & 2u) != 0u) { C = c[U.off.z + k]; }
  if (there(C)) {
    let p2 = place(C); var u = (p2 - p1) / h; var w = u; if (hasA) { u = (p2 - pa) / max(U.t.z - U.t.x, 1e-9); } if ((U.flags & 4u) != 0u) { let D = d[U.off.w + k]; if (there(D)) { w = (place(D) - p1) / max(U.t.w - U.t.y, 1e-9); } }
    let s2 = s * s; let s3 = s2 * s; p = p1 * (2.0 * s3 - 3.0 * s2 + 1.0) + u * (h * (s3 - 2.0 * s2 + s)) + p2 * (3.0 * s2 - 2.0 * s3) + w * (h * (s3 - s2)); v = mix(u, w, s); m = mix(m, unpack2x16float(C.z), s); n = mix(n, unpack4x8snorm(C.w), s);
  } else if (hasA) { v = (p1 - pa) / max(U.t.y - U.t.x, 1e-9); p = p1 + v * (h * s); }
  pos[i] = vec4f(p, 1.0); vel[i] = vec4f(v, m.y); mat[i] = vec4u(0u, 0u, bitcast<u32>(m.x), kind[i].w); surf[i] = vec4f(n.xyz * 1.6, n.w + 1.0);
}
`,gu=`
struct M { verts: u32, flags: u32, f: f32, pad: f32 };
@group(0) @binding(0) var<uniform> U: M;
@group(0) @binding(1) var<storage, read> skin: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> out: array<u32>;
fn both(v: u32) -> u32 { if (v >= U.verts) { return 0u; } let t = skin[v * 4u].w; return select(u32(clamp(t, 0.0, 1.0) * 254.99), 255u, t >= 1.0) | (u32(clamp(skin[v * 4u + 2u].w, 0.0, 1.0) * 255.0) << 8u); }
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) g: vec3u) { let v = g.x * 2u; if (v < U.verts) { out[g.x] = both(v) | (both(v + 1u) << 16u); } }
`,_u=`
struct M { verts: u32, flags: u32, f: f32, pad: f32 };
@group(0) @binding(0) var<uniform> U: M;
@group(0) @binding(1) var<storage, read> a: array<u32>;
@group(0) @binding(2) var<storage, read> b: array<u32>;
@group(0) @binding(3) var<storage, read_write> skin: array<vec4f>;
fn two(w: u32, v: u32) -> vec2f { let x = w >> (16u * (v & 1u)); return vec2f(f32(x & 255u), f32((x >> 8u) & 255u)) / 255.0; }
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) g: vec3u) { let v = g.x; if (v >= U.verts) { return; } let x = two(a[v / 2u], v); let y = mix(x, two(b[v / 2u], v), U.f); skin[v * 4u].w = select(y.x, 1.0, x.x >= 1.0); skin[v * 4u + 2u].w = y.y; }
`,ed=pu+`
struct R { first: u32, count: u32, scale: f32, pad: f32 };
@group(0) @binding(0) var<uniform> U: R;
@group(0) @binding(1) var<storage, read> gx: array<vec4f>;
@group(0) @binding(2) var<storage, read> gv: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> out: array<vec2u>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= U.count) { return; } let id = U.first + g.x; let p = gx[id]; let q = p.xyz / U.scale; let x = enc(q.x, 131071.0); let y = enc(q.y, 131071.0); let z = enc(q.z, 131071.0);
  out[g.x] = vec2u(x | (y << 18u), (y >> 14u) | (z << 4u) | (u32(clamp(p.w, 0.0, 1.0) * 127.0) << 22u) | (u32(gv[id].w + 0.5) << 29u));
}
`,td=ce+pu+`
struct R { n: vec4f, ring: vec4f, k: vec4u, t: vec4f }; // normal, G M; inner, outer, scale, share of the way; first, grains, flags, set; time between the records, and since the first. flags: 1 first record, 2 second, 4 belt
@group(0) @binding(0) var<uniform> U: R;
@group(0) @binding(1) var<storage, read> a: array<vec2u>;
@group(0) @binding(2) var<storage, read> b: array<vec2u>;
@group(0) @binding(3) var<storage, read> phase: array<vec2f>;
@group(0) @binding(4) var<storage, read_write> gx: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> gv: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> list: array<u32>;
@group(0) @binding(7) var<storage, read_write> count: array<atomic<u32>>;
fn place(v: vec2u) -> vec3f { return vec3f(dec(v.x & 0x3FFFFu, 131071.0), dec((v.x >> 18u) | ((v.y & 15u) << 14u), 131071.0), dec((v.y >> 4u) & 0x3FFFFu, 131071.0)) * U.ring.z; }
fn turnTo(p: vec3f, q: vec3f, f: f32) -> vec3f {
  let N = U.n.xyz; let zp = dot(p, N); let zq = dot(q, N); let ep = p - N * zp; let eq = q - N * zq; let rp = length(ep); let rq = length(eq); if (rp < 1e-6 || rq < 1e-6 || U.n.w <= 0.0) { return mix(p, q, f); }
  let d = atan2(dot(cross(ep, eq), N), dot(ep, eq)); let r = 0.5 * (rp + rq); let w = sqrt(U.n.w / (r * r * r)) * U.t.x; let an = (d + TURN * round((w - d) / TURN)) * f; let e = ep / rp; return N * mix(zp, zq, f) + (e * cos(an) + cross(N, e) * sin(an)) * mix(rp, rq, f);
}
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= U.k.y) { return; } let id = U.k.x + i; let slots = (U.k.z & 4u) == 0u; var x = vec3f(0.0); var c = 1.0; var st = 0.0; let f = U.ring.w;
  if (slots) { let B = ringBase(U.n.xyz); let row = i / COLS; let r = slotR(i, U.ring.x, U.ring.y); let an = phase[U.k.w * ROWS + row].x + (f32(i % COLS) + gh(i * 3u + 2u)) * TURN / f32(COLS); x = (B[0] * cos(an) + B[1] * sin(an)) * r; }
  if ((U.k.z & 1u) != 0u) {
    let A = a[i]; let sa = A.y >> 29u; c = f32((A.y >> 22u) & 127u) / 127.0; st = f32(sa); var B = vec2u(0u); var sb = 9u; if ((U.k.z & 2u) != 0u) { B = b[i]; sb = B.y >> 29u; c = mix(c, f32((B.y >> 22u) & 127u) / 127.0, f); }
    if (sa == 1u) { let p = place(A); x = p; if (sb == 1u) { x = turnTo(p, place(B), f); } else if (U.n.w > 0.0) { let N = U.n.xyz; let z = dot(p, N); let e = p - N * z; let r = max(length(e), 1e-6); let an = sqrt(U.n.w / (r * r * r)) * U.t.y; x = N * z + e * cos(an) + cross(N, e) * sin(an); } } else if (sa == 0u && sb == 1u && c < 0.996) { st = 1.0; }
  }
  if (st > 0.5 && st < 1.5 && slots) { list[atomicAdd(&count[1], SUB) / SUB] = id; }
  gx[id] = vec4f(x, c); gv[id] = vec4f(0.0, 0.0, 0.0, st);
}
`,nd=class{buf;users=0;constructor(e){this.buf=e}},rd=class{gpu;m;rings;pos;vel;mat;surf;ref;kin;names;veil;bVeil;gx;gv;phase;list;args;count;k={};u;next=0;pool=[];ghost;all=new Set;shown=null;lastStill=null;lastKin=null;settled=new Map;lastGrains=[];static pipelineCount=6;constructor(e,t,r){this.gpu=e,this.m=t,this.rings=r;let a=e.device,o=(e,t)=>i(a,`replay-${e}`,t);this.pos=o(`pos`,uu*16),this.vel=o(`vel`,uu*16),this.mat=o(`mat`,uu*16),this.surf=o(`surf`,uu*16),this.ref=o(`ref`,uu*16),this.kin=o(`kin`,uu*16),this.names=o(`names`,hc*4),this.veil=o(`veil`,uu*4),this.bVeil=o(`bVeil`,gc*4),this.gx=o(`grainX`,ne*16),this.gv=o(`grainV`,ne*16),this.phase=o(`phase`,6144),this.list=o(`grainList`,ne*4),this.count=o(`grainCount`,80),this.args=a.createBuffer({size:16,usage:n.INDIRECT|n.COPY_DST}),this.ghost=o(`none`,64),this.u=a.createBuffer({size:du*fu,usage:n.UNIFORM|n.COPY_DST})}async compile(e){let t=(e,t,n)=>{this.k[e]=new r(this.gpu.device,`replay-${e}`,t,`main`,n)};t(`pack`,mu,[`ud`,`r`,`r`,`r`,`r`,`w`]),t(`expand`,hu,[`ud`,`r`,`r`,`r`,`r`,`r`,`w`,`w`,`w`,`w`]),t(`mark`,gu,[`ud`,`r`,`w`]),t(`unmark`,_u,[`ud`,`r`,`r`,`w`]),t(`ringIn`,ed,[`ud`,`r`,`r`,`w`]),t(`ringOut`,td,[`ud`,`r`,`r`,`r`,`w`,`w`,`w`,`w`]),await Promise.all(Object.values(this.k).map(t=>t.compile().then(e)))}take(e){let t=Math.ceil(e/65536)*65536,n=this.pool.findIndex(e=>e.buf.size===t);if(n>=0)return this.pool.splice(n,1)[0];let r=new nd(i(this.gpu.device,`replay-room`,t));return this.all.add(r),r}keep(e){return e.users++,e}drop(e){if(!(--e.users>0))for(e.users=0,this.pool.push(e);this.pool.length>14;){let e=this.pool.shift();this.all.delete(e),e.buf.destroy()}}get bytes(){let e=0;for(let t of this.all)e+=t.buf.size;return e}begin(){this.next=0}uni(e){let t=this.next++%fu*du;return this.gpu.device.queue.writeBuffer(this.u,t,e),{buffer:this.u,size:du,at:t}}run(e,t,n,r,...i){let a=this.k[t],o=this.uni(r);e.setPipeline(a.pipeline),e.setBindGroup(0,a.bind({buffer:this.u,size:du},...i),[o.at]),e.dispatchWorkgroups(n)}take_(e,t){let{m:n,rings:r}=this,i=n.solver,a=t.ranges.reduce((e,t)=>Math.max(e,t.at+Math.ceil(t.count/U)*U),0),o=`${n.layout}:${t.ranges.map(e=>`${e.id}@${e.at}`).join()}`,s=this.keep(this.take(Math.max(1,a)*16)),c=this.lastStill;if(!c||c.key!==o){c&&(this.drop(c.ref),this.drop(c.mat)),c={key:o,ref:this.keep(this.take(Math.max(1,a)*16)),mat:this.keep(this.take(Math.max(1,a)*16))};for(let r of t.ranges){let t=r.count*16;e.copyBufferToBuffer(r.id<0?i.idRef:n.bRef,(r.id<0?r.at:r.bank)*16,c.ref.buf,r.at*16,t),e.copyBufferToBuffer(r.id<0?i.idMat:n.bMat,(r.id<0?r.at:r.bank)*16,c.mat.buf,r.at*16,t)}this.lastStill=c}this.keep(c.ref),this.keep(c.mat);let l=this.lastKin;if(!l||l.layout!==n.layout||t.seen-l.seen>.45||l.held.buf.size<a*16){l&&this.drop(l.held);let r=this.keep(this.take(Math.max(1,a)*16));for(let a of t.ranges)e.copyBufferToBuffer(a.id<0?i.idKin:n.bKin,(a.id<0?a.at:a.bank)*16,r.buf,a.at*16,a.count*16);l=this.lastKin={held:r,seen:t.seen,layout:n.layout}}this.keep(l.held);let u=e.beginComputePass({label:`record`}),d=[];for(let e of t.ranges){let t=new ArrayBuffer(32);new Uint32Array(t).set([e.id<0?e.at:e.bank,e.count,e.at,0]),new Float32Array(t)[4]=e.scale,e.id<0?this.run(u,`pack`,Math.ceil(e.count/256),t,i.idPos,i.idVel,i.idMat,i.idSurf,s.buf):this.run(u,`pack`,Math.ceil(e.count/256),t,n.bPos,n.bVel,n.bMat,n.bSurf,s.buf)}for(let e of t.shells){let t=e.relic.tpl.skin.verts,n=e.done?this.settled.get(e):void 0;n||(n=this.take(t*2),this.run(u,`mark`,Math.ceil(t/128),new Uint32Array([t,0,0,0]).buffer,e.buf,n.buf),e.done&&this.settled.set(e,this.keep(n))),d.push({shell:e,marks:this.keep(n),verts:t})}for(let[e,t]of this.settled)n.shells.includes(e)||(this.settled.delete(e),this.drop(t));let f=[];for(let e of[...r.sets,...r.belt?[r.belt]:[]]){if(t.calm(e.index)){let t=this.lastGrains[e.index];t&&this.drop(t.buf),this.lastGrains[e.index]=null;continue}let n=this.lastGrains[e.index],i=e.index<4?L:e.alive;if(!n||n.key!==e.key||t.seen-n.seen>.24){n&&this.drop(n.buf);let a=this.keep(this.take(i*8)),o=new ArrayBuffer(16);new Uint32Array(o).set([e.index*L,i]),new Float32Array(o)[2]=e.index<4?e.outer:4e5,this.run(u,`ringIn`,Math.ceil(i/256),o,r.gx,r.gv,a.buf),n=this.lastGrains[e.index]={index:e.index,key:e.key,buf:a,time:t.time,seen:t.seen}}this.keep(n.buf),f[e.index]=n}return u.end(),{base:Uint32Array.from({length:64},(e,t)=>n.relics[t]?.base??0),time:t.time,seen:t.seen,layout:n.layout,total:a,ranges:t.ranges,buf:s,still:c,kin:l.held,marks:d,grains:f}}release(e){this.drop(e.buf),this.drop(e.still.ref),this.drop(e.still.mat),this.drop(e.kin);for(let t of e.marks)this.drop(t.marks);for(let t of e.grains)t&&this.drop(t.buf)}forget(){this.lastStill&&(this.drop(this.lastStill.ref),this.drop(this.lastStill.mat)),this.lastKin&&this.drop(this.lastKin.held);for(let e of this.lastGrains)e&&this.drop(e.buf);this.lastStill=null,this.lastKin=null,this.lastGrains=[],this.shown=null;for(let e of this.settled.values())this.drop(e);this.settled.clear()}show(e,t,n,r,i,a,o,s){let{m:c}=this;this.shown?.still!==n.still&&(n.total&&e.copyBufferToBuffer(n.still.ref.buf,0,this.ref,0,n.total*16),this.shown={still:n.still,kin:null,rests:``}),this.shown.kin!==n.kin&&(n.total&&e.copyBufferToBuffer(n.kin.buf,0,this.kin,0,n.total*16),this.shown.kin=n.kin),e.clearBuffer(this.veil);let l=e.beginComputePass({label:`replay`}),u=(e,t)=>e?.ranges.find(r=>r.id===t.id&&r.count===t.count&&(t.id>=0||e.still===n.still&&r.at===t.at))?.at,d=this.ghost;for(let e of n.ranges){let o=u(t,e),s=u(r,e),c=s===void 0?void 0:u(i,e),f=new ArrayBuffer(64),p=new Uint32Array(f),m=new Float32Array(f),h=n.time;p.set([e.count,e.at,(o===void 0?0:1)|(s===void 0?0:2)|(c===void 0?0:4)]),m[3]=a,p.set([o??0,e.at,s??0,c??0],4),m.set([(t?.time??h)-h,0,(r?.time??h)-h,(i?.time??h)-h,e.scale],8),this.run(l,`expand`,Math.ceil(e.count/256),f,t?.buf.buf??d,n.buf.buf,r?.buf.buf??d,i?.buf.buf??d,n.still.mat.buf,this.pos,this.vel,this.mat,this.surf)}let f=(e,t,r)=>{let i=new Uint32Array(68);i.set([e,t,r?mc:0,0]),i.set(n.base,4);let a=c.k.map,o=this.uni2(i);l.setPipeline(a.pipeline),l.setBindGroup(0,a.bind(o,r?c.bPos:this.pos,r?c.bRef:this.ref,this.names)),l.dispatchWorkgroups(Math.ceil((t-e)/256))};n.total&&f(0,n.total,!1);let p=o.map(e=>e.id).join();if(this.shown.rests!==p){this.shown.rests=p;for(let e of o)f(e.start,e.start+e.count,!0)}for(let e of s){let t=e.relic.tpl.skin,n=r?.marks.find(t=>t.shell===e.mark.shell),i=new ArrayBuffer(16);new Uint32Array(i).set([t.verts,0]),new Float32Array(i)[2]=n?a:0,this.run(l,`unmark`,Math.ceil(t.verts/64),i,e.mark.marks.buf,(n??e.mark).marks.buf,e.out);let o=c.k.skin,s=this.uni2(new Uint8Array(c.skinUni(e.relic,e.side|512,e.lo,e.hi,e.live,!1,void 0)));l.setPipeline(o.pipeline),l.setBindGroup(0,o.bind(s,e.relic.tpl.near,this.names,e.live?this.pos:c.bPos,e.live?this.mat:c.bMat,e.live?this.ref:c.bRef,e.out,e.live?this.veil:this.bVeil)),l.dispatchWorkgroups(Math.ceil(t.verts/64))}l.end()}spare=[];spareNext=0;uni2(e){let t=this.spareNext++%48,r=this.spare[t]??=this.gpu.device.createBuffer({size:512,usage:n.UNIFORM|n.COPY_DST});return this.gpu.device.queue.writeBuffer(r,0,e),r}showRings(e,t,n,r,i,a){if(!i.length)return;let o=this.gpu.device.queue,s=new Float32Array(1536);for(let e of i)if(e.rows)for(let t=0;t<192;t++)s[(e.index*192+t)*2]=s[(e.index*192+t)*2+1]=e.rows[t]%(2*Math.PI);o.writeBuffer(this.phase,0,s),o.writeBuffer(this.count,0,new Uint32Array(20)),o.writeBuffer(this.count,0,new Uint32Array([4]));let c=e.beginComputePass({label:`replay-rings`});for(let e of i){let n=t.grains[e.index]??null,i=n?a(e.index,n.seen):null,o=!!i&&i.key===n.key,s=new ArrayBuffer(64),l=new Float32Array(s),u=new Uint32Array(s),d=n&&o?Math.min(1,Math.max(0,(r.seen-n.seen)/Math.max(i.seen-n.seen,1e-6))):0;l.set([...e.normal,e.gm,e.inner,e.outer,e.index<4?e.outer:4e5,d]),u.set([e.index*L,e.count,!!n|(o?2:0)|(e.index<4?0:4),e.index],8),l[12]=o?i.time-n.time:0,l[13]=n?r.time-n.time:0,this.run(c,`ringOut`,Math.ceil(e.count/256),s,n?.buf.buf??this.ghost,o?i.buf.buf:this.ghost,this.phase,this.gx,this.gv,this.list,this.count)}c.end(),e.copyBufferToBuffer(this.count,0,this.args,0,16)}},id=1;function ad(e){let t=e.spec;return{uid:id++,id:t.id,kind:t.kind,mass:e.mass,radius:e.radius,pos:[...e.pos],vel:[...e.vel],q:e.q,omega:e.omega,alive:!0,presence:1,leaving:!1,ring:t.id===`saturn`?{inner:69.49,outer:141.04,kind:0,strength:1,normal:v(e.omega)}:void 0,layers:t.layers,thermal:t.thermal,polar:t.Rp??1,seed:(t.id.charCodeAt(0)*13+t.id.charCodeAt(1)*7)%97,material:null,heat:0,frost:0,lum:+(t.kind===`star`),starTemp:t.kind===`star`?5.77:0,matter:null,rest:null,grabbed:!1,strain:0}}function od(e){let t=id++;return{q:[0,0,0,1],omega:[0,0,0],alive:!0,presence:1,leaving:!1,layers:[{mat:1,to:.5},{mat:0,to:1}],thermal:{surface:.28,mantle:1.3,core:3},polar:1,seed:id*7%97,material:null,heat:0,frost:0,lum:0,starTemp:0,matter:null,rest:null,grabbed:!1,strain:0,...e,uid:t}}var sd=class e{bodies=[];time=0;jd=0;origin=[0,0,0];beltGone=!1;static solarSystem(t){let n=new e;return n.jd=t,n.bodies=ar(t).map(ad),n}clone(){let t=new e;return t.time=this.time,t.jd=this.jd,t.beltGone=this.beltGone,t.origin=[...this.origin],t.bodies=this.bodies.filter(e=>e.alive&&!e.leaving).map(e=>({...e,pos:[...e.pos],vel:[...e.vel],q:[...e.q],omega:[...e.omega],ring:e.ring&&{...e.ring,normal:[...e.ring.normal]}})),t}byId(e){return this.bodies.find(t=>t.id===e&&t.alive)}byUid(e){return e===null?void 0:this.bodies.find(t=>t.uid===e)}stars(){return this.bodies.filter(e=>e.kind===`star`&&e.alive)}spin(e){for(let t of this.bodies)this.turn(t,e)}turn(e,t){let n=g(e.omega);n!==0&&t!==0&&(e.q=O(E(k(f(e.omega,1/n),n*t%(2*Math.PI)),e.q)))}hostOf(e){let t,n=0;for(let r of this.bodies){if(r.uid===e.uid||!r.alive||r.leaving||r.mass<=e.mass)continue;let i=_(r.pos,e.pos),a=r.mass/Math.max(i*i*i,1e-12);a>n&&(n=a,t=r)}return t}};function cd(e,t,n=1){let r=d(e.pos,t.pos),i=d(e.vel,t.vel),a=F*n*(e.mass+t.mass),o=g(r),s=i[0]**2+i[1]**2+i[2]**2;if(a<=0||o===0)return null;let c=h(r,i),l=g(c);if(l===0)return null;let u=f(c,1/l),p=d(f(h(i,c),1/a),f(r,1/o)),m=g(p),_=1/(2/o-s/a),v=m>1e-7?f(p,1/m):f(r,1/o),y=h(u,v),b=r[0]*v[0]+r[1]*v[1]+r[2]*v[2],x=r[0]*y[0]+r[1]*y[1]+r[2]*y[2];return{a:_,e:m,p:v,q:y,n:u,b:_*Math.sqrt(Math.abs(1-m*m)),mu:a,nu:Math.atan2(x,b)}}var ld=(e,t,n)=>{let r=e.a*(1-e.e*e.e)/(1+e.e*Math.cos(n)),i=Math.cos(n)*r,a=Math.sin(n)*r;return u(t,[e.p[0]*i+e.q[0]*a,e.p[1]*i+e.q[1]*a,e.p[2]*i+e.q[2]*a])},ud=10.4,dd=1/3,fd=17e7,pd=e=>[e[0],e[1],e[2]];function md(e,t,n,r,i,a){let o=a*a,s=o*a,c=2*s-3*o+1,l=(s-2*o+a)*i,u=3*o-2*s,d=(s-o)*i;return[e[0]*c+t[0]*l+n[0]*u+r[0]*d,e[1]*c+t[1]*l+n[1]*u+r[1]*d,e[2]*c+t[2]*l+n[2]*u+r[2]*d]}var hd=(e,t,n)=>[b(e[0],t[0],n),b(e[1],t[1],n),b(e[2],t[2],n)],gd=class{app;sb;rec;shots=[];last=null;seen=0;due=0;active=!1;playing=!0;t=0;rest=0;clusters=[];saved=null;world=new sd;cast=new Map;groups=new Map;skins=new Map;outs=[];turn=0;constructor(e,t,n){this.app=e,this.sb=t,this.rec=n;let r=t.matter;r.onLayout=e=>this.close(e),r.onForget=()=>this.forget()}get length(){return this.shots.length>1?this.shots[this.shots.length-1].s.seen-this.shots[0].s.seen:0}get ready(){return this.length>.8}forget(){for(let e of this.shots.splice(0))this.rec.release(e.i);this.rec.forget(),this.last=null,this.sb.matter.memory=null,this.due=0}note(e,t,n,r){let i=this.sb.matter;if(this.rec.begin(),this.last&&this.last.layout!==i.layout&&this.close(e),n<=0&&this.last){this.last=this.state(r);return}this.seen+=t;let a=this.last=this.state(r);for((this.seen>=this.due||this.shots.length===0||this.shots[this.shots.length-1].i.layout!==i.layout)&&this.shoot(e,a);this.shots.length>2&&this.shots[1].s.seen<this.seen-10.4;)this.rec.release(this.shots.shift().i);i.memory={now:this.seen,oldest:this.shots[0]?.s.seen??this.seen}}close(e){let t=this.last,n=this.shots[this.shots.length-1];this.active||!t||!n||n.s.seen>=t.seen||t.seen===0||this.shoot(e,t)}shoot(e,t){let n=t.domains.filter(e=>e.end>e.start).map(e=>({at:e.start,count:e.end-e.start,scale:e.scale,id:-e.id,bank:0})),r=n.reduce((e,t)=>Math.max(e,t.at+t.count),0);for(let e of t.adrift){let t=Math.ceil(e.count/U)*U;r+t>262144||(n.push({at:r,count:e.count,scale:Math.max(e.near?.radius??6,.001),id:e.id,bank:e.start}),r+=t)}let i=this.rec.take_(e,{time:t.time,seen:t.seen,ranges:n,shells:t.shells.map(e=>e.s),calm:e=>{let n=t.rings.find(t=>t.index===e);return!!n&&n.calm>.9995&&!n.domain}});i.layout=t.layout,this.shots.push({i,s:t}),this.due=t.seen+Math.max(1/16,ud*r*16/fd)}state(e){let{app:t,sb:n}=this,r=n.matter,i=n.world,a=e=>({...e,phase:e.phase.slice(),at:{pos:pd(e.frame.pos),vel:pd(e.frame.vel)}});return{seen:this.seen,layout:r.layout,time:i.time,jd:i.jd,beltGone:i.beltGone,origin:pd(i.origin),rate:t.clock.rate,alive:r.alive,bodies:i.bodies.map(e=>({...e,ring:e.ring&&{...e.ring}})),domains:r.domains.map(e=>({...e,org:pd(e.org),vel:pd(e.vel),pieces:[],clumps:[],bodies:e.bodies.map(e=>({...e}))})),resting:r.resting.map(e=>({...e})),adrift:r.adrift.map(e=>({...e,org:pd(e.org),vel:pd(e.vel)})),relics:r.relics.map(e=>e&&{...e,cuts:[...e.cuts]}),shells:r.shells.filter(e=>e.visible&&!e.fresh).map(e=>({s:e,owner:e.owner.id,rest:!(`pieces`in e.owner),side:e.side})),clusters:e.map(e=>({main:e.main.uid,members:[...e.members].map(e=>e.uid),extent:e.extent,weight:e.weight})),rings:t.rings.sets.map(a),belt:t.rings.belt&&a(t.rings.belt),things:n.things.note(),flares:n.flares.map(e=>({...e}))}}start(){if(this.active||!this.ready)return!1;let{app:e,sb:t}=this,n=t.matter,r=e.rings,i=e.cam,a=e.world,o=i.anchor,s={...i,offset:pd(i.offset),up:pd(i.up),q:[...i.q],shift:[...i.shift],lead:[...i.lead]},c=[...n.domains],l=[...n.resting],u=[...n.adrift],d=[...n.relics],f=n.shells,p=n.alive,m=r.sets,h=r.belt,g=t.things.swap(null),_=t.flares,v=e.input.left,y=e.scale.save(),b=e.clock.rate,x=e.selected;if(this.saved={restore:()=>{n.domains.splice(0,1/0,...c),n.resting.splice(0,1/0,...l),n.adrift.splice(0,1/0,...u),d.forEach((e,t)=>{n.relics[t]=e}),n.shells=f,n.alive=p,r.sets=m,r.belt=h,t.things.swap(g),t.flares=_,e.world=t.world=a,e.input.left=v,e.clock.rate=b,e.selected=x;let S=i.keys;Object.assign(i,s),i.keys=S,i.anchor=o,i.flight=null,i.mode===`flight`&&(i.mode=`orbit`),e.scale.drawn.clear(),e.scale.restore(y)}},this.active=!0,this.playing=!0,this.rest=0,this.t=this.shots[0].s.seen,e.input.left=null,i.flight=null,i.mode===`flight`&&(i.mode=`orbit`),i.auto=null,n.shells=[],this.cast.clear(),this.groups.clear(),e.matterView.other(this.rec),e.ringView.use(this.rec),this.stage(0,0),e.world=t.world=this.world,e.scale.drawn.clear(),i.anchor=o?this.world.byUid(o.uid)??null:null,o&&!i.anchor){i.offset=[...s.offset];let e=this.world.bodies[0];e&&(i.anchor=e)}return!0}stop(){if(this.active){this.active=!1,this.saved?.restore(),this.saved=null,this.app.matterView.other(null),this.app.ringView.use(null);for(let e of this.skins.values())this.outs.push(e.out);this.skins.clear(),this.clusters=[]}}toggle(){this.playing?this.playing=!1:(this.playing=!0,this.place>=1&&(this.t=this.shots[0].s.seen))}get place(){return this.length>0?S((this.t-this.shots[0].s.seen)/this.length):0}seek(e){this.t=this.shots[0].s.seen+S(e)*this.length,this.rest=0}play(e,t){let n=this.shots,r=n[n.length-1].s.seen;this.playing&&(this.t+=t*dd,this.t>=r&&(this.t=r,(this.rest+=t)>1.4&&(this.rest=0,this.t=n[0].s.seen)));let i=this.app.cam.lead;i[0]=P(i[0],0,.5,t),i[1]=P(i[1],0,.5,t);let a=0;for(;a+2<n.length&&n[a+1].s.seen<=this.t;)a++;let o=n[a],s=n[a+1],c=S((this.t-o.s.seen)/Math.max(s.s.seen-o.s.seen,1e-6));this.rec.begin(),this.stage(a,c);let l=this.sb.matter.shells.map(e=>{let t=[...this.skins.entries()].find(([,t])=>t.shell===e),n=`pieces`in e.owner,r=e.owner,i=e.owner;return{mark:o.i.marks.find(e=>e.shell===t[0]),relic:e.relic,side:e.side,lo:e.owner.start,hi:n?r.end:i.start+i.count,live:n,out:e.buf}});this.rec.show(e,n[a-1]?.i??null,o.i,s?.i??null,n[a+2]?.i??null,c,this.sb.matter.resting.map(e=>({start:e.start,count:e.count,id:e.id})),l);let u={time:this.world.time,seen:this.t},d=[...o.s.rings,...o.s.belt?[o.s.belt]:[]].map(e=>({index:e.index,normal:e.normal,gm:Math.max(e.gm,0),inner:e.inner,outer:e.outer,count:e.phase.length?L:e.alive,rows:e.phase.length?e.phase.map((t,n)=>{let r=(n+.5)/192,i=Math.sqrt(e.inner*e.inner*(1-r)+e.outer*e.outer*r);return t+Math.sqrt(Math.max(e.gm,0)/i**3)*(u.time-o.s.time)}):null}));this.rec.showRings(e,o.i,s?.i??null,u,d,(e,t)=>{for(let r of n){let n=r.i.grains[e];if(n&&n.seen>t)return n}return null}),this.app.matterView.alt.n=o.i.total}stage(e,t){let n=this.shots[e].s,r=this.shots[e+1]?.s,i=this.shots[e].i,{sb:a,app:o}=this,s=a.matter,c=r?r.time-n.time:0,l=this.world,u=this.cast,d=r?(r.seen-n.seen)*t:0;l.time=n.time+c*t,l.jd=n.jd,l.beltGone=n.beltGone,l.origin=n.origin,o.clock.rate=n.rate;let p=new Map((r?.bodies??[]).map(e=>[e.uid,e])),m=e=>e?u.get(e.uid)??null:null;l.bodies=[];for(let e of n.bodies){let n=u.get(e.uid);n||u.set(e.uid,n={...e}),Object.assign(n,e);let r=p.get(e.uid);if(l.bodies.push(n),!r||t<=0)continue;n.pos=md(e.pos,e.vel,r.pos,r.vel,c,t),n.vel=hd(e.vel,r.vel,t);let i=g(e.omega),a=(t,n)=>i>0?E(k(f(e.omega,1/i),i*n%(2*Math.PI)),t):t,o=E(r.q,D(a(e.q,c)));n.q=O(E(M([0,0,0,1],o,t),a(e.q,c*t))),n.radius=b(e.radius,r.radius,t),n.mass=b(e.mass,r.mass,t),n.presence=b(e.presence,r.presence,t),n.heat=b(e.heat,r.heat,t),n.frost=b(e.frost,r.frost,t),n.lum=b(e.lum,r.lum,t),n.starTemp=b(e.starTemp,r.starTemp,t)}s.domains.splice(0,1/0,...n.domains.map(e=>{let n=r?.domains.find(t=>t.id===e.id),i=this.groups.get(e.id);return i||this.groups.set(e.id,i={...e}),Object.assign(i,e),n&&(i.org=md(e.org,e.vel,n.org,n.vel,c,t),i.vel=hd(e.vel,n.vel,t)),i.bodies=e.bodies.map(e=>{let r=n?.bodies.find(t=>t.body.uid===e.body.uid),a=m(e.body),o={...e,body:a};return r&&(o.c=md(e.c,e.v,r.c,r.v,c,t),o.v=hd(e.v,r.v,t),o.R=b(e.R,r.R,t),o.round=b(e.round,r.round,t),o.glow=b(e.glow,r.glow,t),o.hot=hd(e.hot,r.hot,t)),a.pos=[i.org[0]+o.c[0],i.org[1]+o.c[1],i.org[2]+o.c[2]],a.vel=[i.vel[0]+o.v[0],i.vel[1]+o.v[1],i.vel[2]+o.v[2]],o}),i})),s.resting.splice(0,1/0,...n.resting.map(e=>({...e,body:m(e.body)??e.body,coolAt:e.coolAt+c*t}))),s.alive=n.alive,n.relics.forEach((e,t)=>{s.relics[t]=e}),s.adrift.splice(0,1/0,...n.adrift.flatMap(e=>{let n=i.ranges.find(t=>t.id===e.id),a=r?.adrift.find(t=>t.id===e.id);return n?[{...e,near:m(e.near),start:n.at,org:a?md(e.org,e.vel,a.org,a.vel,c,t):e.org,moved:!0}]:[]})),this.turn++,s.shells=n.shells.flatMap(e=>{if(!i.marks.some(t=>t.shell===e.s))return[];let t=e.rest?s.resting.find(t=>t.id===e.owner):s.domains.find(t=>t.id===e.owner),r=n.relics[e.s.relic.slot];if(!t||!r?.tpl||r.uid!==e.s.relic.uid)return[];let a=this.skins.get(e.s);if(!a){let n=r.tpl.skin.verts*64,i=this.outs.findIndex(e=>e.size===Math.ceil(n/16)*16),s=i>=0?this.outs.splice(i,1)[0]:o.gpu.device.createBuffer({label:`replay-skin`,size:Math.ceil(n/16)*16,usage:140});a={out:s,used:0,shell:{relic:r,owner:t,side:e.side,buf:s,uni:s,fresh:!1,done:!0,left:0,visible:!0,groups:new Map}},this.skins.set(e.s,a)}return a.used=this.turn,a.shell.relic=r,a.shell.owner=t,a.shell.side=e.side,[a.shell]});for(let[e,t]of this.skins)t.used<this.turn-90&&(this.skins.delete(e),this.outs.push(t.out),this.outs.length>8&&this.outs.shift().destroy());let h=(e,n)=>{let r=n&&n.key===e.key?{pos:md(e.at.pos,e.at.vel,n.at.pos,n.at.vel,c,t),vel:e.at.vel}:e.at;return{...e,host:m(e.host),domain:e.domain?s.domains.find(t=>t.id===e.domain.id)??null:null,frame:r}};o.rings.sets=n.rings.map(e=>h(e,r?.rings.find(t=>t.index===e.index))),o.rings.belt=n.belt&&h(n.belt,r?.belt),a.flares=n.flares.flatMap(e=>{let t=m(e.b);return t?[{...e,b:t,age:e.age+d}]:[]}),a.things.recall(n.things,r?.things??null,c,t,d,m),this.clusters=n.clusters.flatMap(e=>{let n=u.get(e.main),i=r?.clusters.find(t=>t.main===e.main);return n?[{main:n,members:new Set(e.members.map(e=>u.get(e)).filter(e=>!!e)),extent:b(e.extent,i?.extent??e.extent,t),weight:x(b(e.weight,i?.weight??e.weight,t),0,1)}]:[]})}},_d=class{app;matter;world;start;original;encounters=[];watch=null;things;replay;weights=new Map;real=0;settled=!0;before=[];constructor(e,t){this.app=e,this.matter=t,this.things=new lu(this),this.replay=new gd(e,this,e.recorder),this.original=e.world,this.start=e.world.clone(),this.world=this.start.clone(),this.reset(),this.use(this.world),t.born=(e,t,n)=>this.fragment(e,t,n),t.events={gone:(t,n)=>{let r=n??this.world.bodies.filter(e=>e!==t&&e.alive&&(e.kind===`blackhole`||e.kind===`star`)&&_(e.pos,t.pos)<60*(e.radius+t.radius)).sort((e,n)=>_(e.pos,t.pos)-_(n.pos,t.pos))[0]??null;if(e.rings.rehost(t,r),e.selected===t.uid&&(e.selected=r?.uid??null),e.cam.anchor===t&&r){let n=e.cam,i=r.radius>4.5*t.radius&&r.kind!==`blackhole`,a=n.auto;if(n.rebase(r),i&&n.mode===`orbit`){let t=(e.scale.drawn.get(r)?.R??r.radius)*3.1,i=v(d((e.world.bodies.find(e=>e.alive&&e.kind===`star`)??r).pos,r.pos)),o=this.matter.tracked(r)?.hot??[0,0,0],s=g(o)>0?v(o):v(n.offset);n.flyTo(r,{off:f(v(u(u(v(n.offset),f(s,.9)),f(i,1))),t),up:[0,0,1],time:3}),a!==null&&(n.auto=t)}}this.watch?.b===t&&(this.watch.b=null),this.watch?.a===t&&r&&(this.watch.a=r)},swallowed:(e,t,n,r)=>this.swallowed(e,t,n,r),born:()=>{},rested:t=>{if(t.id!==`fragment`)return;let n=this.world.hostOf(t),r=n&&cd(t,n,e.nbody.gravity);n&&r&&n.kind!==`star`&&r.e<1&&r.a*(1-r.e)>1.1*n.radius&&t.mass>3e-4*n.mass&&(t.id=`newmoon`)}}}timers=[];later(e,t){this.timers.push({t:e,f:t})}reset(){this.replay.stop(),this.replay.forget(),this.timers=[],this.things.clear(),this.app.rings.clear(),this.settled=!0,this.trip=null,this.flares=[],this.matter.clear(),this.matter.gravity=this.app.nbody.gravity=1,this.watch=null,this.app.clock.ceiling=1/0,this.app.clock.floor=0,this.weights.clear()}use(e){let{app:t}=this,n=t.cam.anchor,r=t.selected;this.world=e,t.world=e,t.cam.anchor=n?e.byUid(n.uid)??null:null;let i=t.cam.flight,a=t=>t?e.byUid(t.uid)??null:null;if(i){let e=a(i.to),n=a(i.from.anchor);i.to&&!e||i.from.anchor&&!n?t.cam.flight=null:(i.to=e,i.from.anchor=n,i.prev=void 0,i.blend=1)}t.cam.mode===`flight`&&!t.cam.flight&&(t.cam.mode=t.cam.anchor?`orbit`:`free`),r!==null&&!e.byUid(r)&&(t.selected=null),t.scale.drawn.clear()}restart(){let e=!this.start.byUid(this.app.cam.anchor?.uid??-1);this.reset(),this.use(this.start.clone()),e&&this.wide()}clear(){this.reset();let e=new sd;e.jd=this.world.jd,e.time=this.world.time,e.beltGone=!0,this.app.selected=null,this.use(e)}leave(){this.reset(),this.use(this.original),this.app.cam.anchor||this.app.overview()}stage(e){this.reset(),this.app.selected=null,this.use(e)}fragment(e,t,n){return od({id:`fragment`,kind:t.bodies[0]?.body?.kind===`gas`?`gas`:`rock`,mass:e.mass,radius:e.radius,pos:u(t.org,n),vel:u(t.vel,e.v),omega:e.w})}swallowed(e,t,n,r){if(e.kind===`blackhole`){e.radius=this.holeRadius(e.mass);let n=this.matter.domains.flatMap(e=>e.bodies)[0]?.body,r=n?h(d(n.pos,e.pos),d(n.vel,e.vel)):[0,0,1];this.things.feed(e,t,g(r)>0?v(r):[0,0,1])}else e.kind===`star`&&(this.things.ripple(e,f(r,e.radius),x(.25+.12*Math.log10(Math.max(t,1e-9)/1e-6),.1,.9)),this.flare(e,u(e.pos,f(r,e.radius)),.05),Math.random()<.4&&this.things.flash(e,f(r,e.radius),e.radius*.22,[1,.9,.7],22,.6))}holeRadius(e){return 3.2*(e/1989e3)**.12}small(e,t){return(e.kind===`asteroid`||e.kind===`comet`)&&e.radius<.045*t.radius&&e.mass<2e-4*t.mass}foresee(){let e=this.world.bodies.filter(e=>e.alive&&!e.leaving&&e.presence>.5&&!e.grabbed),t=[],n=F*this.app.nbody.gravity;for(let r=0;r<e.length;r++)for(let i=r+1;i<e.length;i++){let a=e[r].mass>=e[i].mass?e[r]:e[i],o=a===e[r]?e[i]:e[r];if(this.small(o,a)||a.matter!==null&&a.matter===o.matter)continue;let s=d(o.pos,a.pos),c=d(o.vel,a.vel),l=g(s),u=a.radius+o.radius,f=Math.max(1e-12,n*(a.mass+o.mass)),p=m(s,c)/l,v=m(c,c);if(p>=0)continue;let y=g(h(s,c)),b=.5*v-f/l,x=Math.sqrt(Math.max(0,1+2*b*y*y/(f*f))),S=this.trip,C=!!S&&(S.b===o&&S.to===a||S.b===a&&S.to===o),w=o.kind!==`star`&&o.kind!==`blackhole`&&(a.kind===`star`||a.kind===`blackhole`)?o.radius*Math.cbrt(a.mass/o.mass/.02):0,T=y*y/(f*(1+x)),E=T;if(T>Math.max(6.5*u,w)&&!C)continue;let D=(e,t)=>e.kind===`star`||e.kind===`blackhole`?0:Math.min(6*u,e.radius*Math.cbrt(t/e.mass/.02)),O=1.3*u,k={a:Math.max(O,D(a,o.mass)),b:Math.max(O,D(o,a.mass))};w&&(k.b=Math.max(k.b,w));let A=!!a.ring&&T<a.ring.outer*1.08+o.radius;if(T>Math.max(k.a,k.b)&&!C&&!A)continue;let j=Math.sqrt(Math.max(0,2*(b+f/Math.max(T,u)))),M=Math.max(0,l-Math.max(u,T))/Math.max(.5*(j-p),1e-9),N=0,P=M;for(let t of e)t!==a&&t!==o&&(N=Math.max(N,n*t.mass/Math.min(_(t.pos,a.pos),_(t.pos,o.pos))**3));let F=.5*N*P*P*l<1.5*u;!F&&C&&(F=!0,T=Math.min(T,.9*u),P=Math.max(S.at-this.world.time,.5*M)),t.push({a,b:o,r:s,v:c,d:l,near:T,speed:j,contact:P,reach:k,hits:T<u*1.02,sure:F,aimed:C,alone:E})}this.encounters=t.sort((e,t)=>e.contact-t.contact),this.matter.awaited.clear();for(let e of t)if(e.hits||e.near<1.5*(e.a.radius+e.b.radius)){let t=9*Math.sqrt(e.a.radius**3/(F*e.a.mass));e.contact<t&&(this.matter.awaited.add(e.a),this.matter.awaited.add(e.b))}}whole(e){return e.kind!==`star`&&e.kind!==`blackhole`&&e.matter===null}advance(e,t,n){let{matter:r,app:i}=this,a=this.world;this.real+=n;for(let e of[...this.timers])!i.clock.paused&&(e.t-=n)<=0&&(this.timers.splice(this.timers.indexOf(e),1),e.f());for(let e of this.before)e(n);r.again.length&&r.wake(r.again.splice(0).filter(e=>e.alive&&e.rest!==null),V),this.foresee();for(let e of this.flares)e.age+=n,e.power*=Math.exp(-n*.25);if(this.flares=this.flares.filter(e=>e.age<6&&e.b.alive),this.trip){let e=this.trip;(this.watch||i.clock.touched>i.real-(this.real-e.from))&&(i.clock.floor=0),(!e.b.alive||!e.to.alive||a.time>e.until||_(e.b.pos,e.to.pos)<1.1*(e.b.radius+e.to.radius))&&(this.trip=null,i.clock.floor=0)}let o=t;for(let e of this.encounters){let n=[],i=Math.max(1e-9,-m(e.r,e.v)/e.d,e.speed*.5),a=t*i*1.6,s=Math.max(...[e.a,e.b].map(e=>e.kind===`star`||e.kind===`blackhole`?0:e.mass));for(let[r,s,c]of[[e.a,e.reach.a,e.near],[e.b,e.reach.b,e.near]]){if(!this.whole(r)||c>s)continue;let l=(r===e.a?e.b:e.a).mass/r.mass*(r.radius/e.d)**3;e.d-a<=s&&(e.d<1.35*(e.a.radius+e.b.radius)||l>1.8*r.strain||e.hits)&&(e.d<=s*1.02?(n.push(r),r.strain=l):o=Math.min(o,Math.max((e.d-s)/i,t*.02)))}if(n.length){let e=r.wake(n,V,s);e&&!this.watch&&(e.stirred=e.stirred||!1)}e.a.matter!==null&&e.b.matter!==null&&e.a.matter!==e.b.matter&&e.d<1.6*(e.a.radius+e.b.radius)&&r.wake([e.a,e.b],V)}o=Math.min(o,r.maxAdvance());let s=new Map,c=[];for(let e of a.bodies)s.set(e,{pos:[...e.pos],vel:[...e.vel]}),e.held=e.matter!==null||e.grabbed,c.push(e);for(let e of r.domains)s.set(e,{pos:[...e.org],vel:[...e.vel]}),c.push({pos:e.org,vel:e.vel,mass:0,radius:0,alive:!0,dom:e.id});for(let e of r.adrift)s.set(e,{pos:[...e.org],vel:[...e.vel]}),c.push({pos:e.org,vel:e.vel,mass:0,radius:0,alive:!0});let l=o>0?i.nbody.advance(c,o,r.clumps()):0;r.encode(e,a,s,l,n,.02),r.follow(l),a.time+=l,this.beltWatch(),i.rings.sync(a,!this.settled),this.settled=!1,i.rings.encode(e,a,r,s,l,n,i.nbody.gravity);for(let e of a.bodies)e.matter===null&&!e.grabbed&&a.turn(e,l);for(let e of a.bodies)e.leaving?e.presence=Math.max(0,e.presence-n*2.2):e.presence<1&&(e.presence=Math.min(1,e.presence+n*2.8));return a.bodies=a.bodies.filter(e=>e.alive&&!e.leaving||e.presence>.01),this.meetings(),this.things.update(n,l),this.direct(n),l}beltWatch(){let{world:e,app:t}=this;if(e.beltGone||t.rings.belt)return;let n=e.byId(`sun`),r=!n||t.nbody.gravity!==1||Math.abs(n.mass/1988410-1)>.02;if(n&&!r){for(let t of e.bodies)if(t!==n&&t.alive&&t.mass>500&&_(t.pos,n.pos)<(t.mass>1e4?12:4.2)*149597.87){r=!0;break}}r&&n&&this.looseBelt(n)}looseBelt(e){this.world.beltGone||(this.app.rings.wakeBelt(e,this.app.extras.rocks,this.world.time),this.world.beltGone=!0)}after(){this.app.rings.after(),this.matter.after(),this.matter.settle(this.world)}meetings(){let e=this.world.bodies.filter(e=>e.alive&&!e.leaving&&e.matter===null&&!e.grabbed);for(let t of e)for(let n of e){if(t===n||t.mass<n.mass||!n.alive||!t.alive)continue;let e=_(t.pos,n.pos),r=t.kind===`blackhole`||n.kind===`blackhole`,i=t.kind===`star`&&n.kind===`star`;(r||i||t.kind===`star`||this.small(n,t))&&(r&&(t.kind===`star`||n.kind===`star`)&&Math.min(t.mass,n.mass)>0&&(t.kind===`star`?n:t).mass>.01*(t.kind===`star`?t:n).mass||e<t.radius*.98+(r?0:n.radius*.3)&&this.absorb(t,n))}}absorb(e,t){let n=e.mass+t.mass;if(e.vel=f(u(f(e.vel,e.mass),f(t.vel,t.mass)),1/n),e.pos=f(u(f(e.pos,e.mass),f(t.pos,t.mass)),1/n),e.kind===`star`&&t.kind===`star`&&(e.radius=Math.cbrt(e.radius**3+t.radius**3),e.lum+=t.lum*1.4),e.mass=n,e.kind===`blackhole`)e.radius=this.holeRadius(n),this.things.feed(e,t.mass,[0,0,1]);else if(e.kind===`star`){let n=d(t.pos,e.pos),r=f(g(n)>0?v(n):[0,0,1],e.radius);this.things.flash(e,r,e.radius*(t.kind===`star`?2.5:.5),[1,.92,.75],30,1.2),this.things.ripple(e,r,t.kind===`star`?1:.8);for(let t=0;t<3;t++)this.flare(e,u(e.pos,r),1)}this.app.rings.rehost(t,e),t.alive=!1,t.leaving=!0,t.matter=-1,this.app.selected===t.uid&&(this.app.selected=e.uid),this.app.cam.anchor===t&&this.app.cam.rebase(e)}remove(e){this.matter.remove(e),e.alive=!1,e.leaving=!0,e.id===`sun`&&this.looseBelt(e),this.app.selected===e.uid&&(this.app.selected=null)}attend(e,t=5,n=2.2,r=!1){let i=Math.sqrt(e.radius**3/(F*Math.max(e.mass,1e-12))),a=Math.min(3e3,i*1e3/n);this.watch&&this.watch.a===e?(this.watch.calm=Math.min(this.watch.calm,0),this.watch.pace=this.watch.held&&!r?a:Math.min(this.watch.pace,a),this.watch.held=r,this.watch.hit=!0):this.watch={a:e,b:null,since:this.real,from:this.app.cam.clock,hit:!0,pace:a,dir:[0,0,1],user:!1,calm:-t,tool:!0,held:r}}trip=null;journey(e,t,n){this.trip={b:e,to:t,at:this.world.time+n,until:this.world.time+n*1.06+5*Math.sqrt(t.radius**3/(F*t.mass)),from:this.real},this.watch=null,this.app.clock.ceiling=1/0,this.app.clock.floor=Math.min(4e7,n*1e3/3.4)}travelling(e){let t=this.watch;return this.trip?.b===e||!!t&&!t.tool&&(t.a===e||t.b===e)}extent(e){let t=this.matter.domainOf(e);if(!t)return[];let n=t.clumps.map(t=>({s:[t.x-e.pos[0],t.y-e.pos[1],t.z-e.pos[2]],m:t.m})).sort((e,t)=>g(e.s)-g(t.s)),r=n.reduce((e,t)=>e+t.m,0),i=0;return n.filter(e=>(i+=e.m)-e.m<.985*r).map(e=>e.s)}spread(e){let t=this.matter.domainOf(e);if(!t||!t.clumps.length)return 0;let n=t.clumps.map(t=>({d:Math.hypot(t.x-e.pos[0],t.y-e.pos[1],t.z-e.pos[2]),m:t.m})).sort((e,t)=>e.d-t.d),r=n.reduce((e,t)=>e+t.m,0),i=0;for(let e of n)if((i+=e.m)>.86*r)return e.d;return n[n.length-1].d}shot(e,t,n){this.app.clock.ceiling=1/0,this.app.clock.floor=Math.min(5e3,n*1e3/2.6),this.trip={b:t,to:e,at:this.world.time+n,until:this.world.time+n*1.2,from:this.real},this.watch&&=null}flares=[];flare(e,t,n){let r=A(D(e.q),v(d(t,e.pos))),i=this.flares.find(t=>t.b===e&&m(t.dir,r)>.97&&t.age<2.5);i?(i.power=Math.min(3,i.power+n),i.age=Math.min(i.age,.6)):this.flares.length<10&&this.flares.push({b:e,dir:r,power:.25+n,age:0,seed:Math.random()*40})}circular(e,t){let n=d(e.pos,t.pos),r=g(n),i=h([0,0,1],n),a=g(i);return r===0?[...t.vel]:u(t.vel,f(a>1e-6*r?f(i,1/a):N(n),Math.sqrt(F*this.app.nbody.gravity*(t.mass+e.mass)/r)))}pair(e,t){let n=d(this.circular(e,t),t.vel),r=t.kind===`star`||t.kind===`blackhole`?0:e.mass/(e.mass+t.mass);if(e.vel=p(t.vel,n,1-r),r>.002){t.vel=p(t.vel,n,-r);let e=this.matter.domainOf(t),i=e&&this.matter.tracked(t);e&&i&&this.matter.act(e,{shape:`ball`,soft:0,at:i.c,radius:t.radius*1.5,axis:v(n),along:-r*g(n)})}}make(e,t,n,r){let i=r&&r.kind!==`star`&&r.kind!==`blackhole`?r.radius:6.371,a={pos:[...t],vel:[...n]},o=1988410;if(e===`asteroid`){let t=x(.07*i,.02,.45);return od({...a,id:e,kind:`asteroid`,radius:t,mass:.004*Math.PI*t**3,layers:[{mat:I.Rock,to:1}],thermal:{surface:.2,mantle:.25,core:.3},omega:[.2/Math.sqrt(t),.1,.3]})}if(e===`ironball`){let t=x(.14*i,.05,3);return od({...a,id:e,kind:`rock`,material:I.Iron,radius:t,mass:4/3*.0079*Math.PI*t**3,layers:[{mat:I.Iron,to:1}],thermal:{surface:.25,mantle:.4,core:.6}})}let s={star:[1,695.7,5.77,1],reddwarf:[.25,190,3.2,.02],bluestar:[8,2600,21,900],whitedwarf:[.6,9,14,.01],remnant:[.55,5,28,.02]}[e];if(s)return od({...a,id:e,kind:`star`,mass:s[0]*o,radius:s[1],starTemp:s[2],lum:s[3],omega:[0,0,.0029],layers:[{mat:I.Gas,to:1}]});if(e===`blackhole`)return od({...a,id:e,kind:`blackhole`,mass:o,radius:this.holeRadius(o),layers:[]});let c=gn.get(e===`theia`?`mars`:e),l=this.start.bodies.find(t=>t.id===e),u=2*Math.PI/(c.day*3.6),d=l?.q??[0,0,0,1];return od({...a,id:e,kind:c.kind,mass:c.GM/66743,radius:c.R/1e3,polar:c.Rp??1,layers:c.layers,thermal:c.thermal,omega:l?[...l.omega]:[0,0,u],q:[...d],seed:l?.seed??3,ring:e===`saturn`?{inner:69.49,outer:141.04,kind:0,strength:1,normal:l?.ring?.normal??A(d,[0,0,1])}:void 0,lum:+(c.kind===`star`),starTemp:c.kind===`star`?5.77:0})}rock(e,t,n,r){this.things.rock(e,t,n,r)}flash(e,t,n,r,i,a){this.things.flash(e,t,n,r,i,a)}drop(e,t,n,r){this.things.drop(e,t,n,r)}explode(e){this.things.explode(e),this.watch=null}hold(e){this.attend(e,1.5,14,!0)}near(e){let t=this.world.bodies.filter(t=>t!==e&&t.alive&&t.kind!==`blackhole`).sort((t,n)=>_(t.pos,e.pos)-_(n.pos,e.pos))[0];if(!t||_(t.pos,e.pos)>400*Math.max(t.radius,6))return;let n=Math.sqrt(_(t.pos,e.pos)**3/(F*(e.mass+t.mass))),r=this.app.clock;r.rate=Math.min(r.rate,x(n*1e3/3.2,4,3e3)),this.watch={a:t,b:e,since:this.real,from:this.app.cam.clock,hit:!0,pace:x(n*1e3/3.2,4,3e3),dir:[0,0,1],user:!1,calm:-14,tool:!0}}after_feast(e,t){let n=this.app.cam,r=this.watch&&n.taken<this.watch.from;this.watch={a:e,b:null,since:this.real,from:n.clock,hit:!0,pace:1500,dir:[0,0,1],user:!1,calm:-8,tool:!0},r&&n.mode===`orbit`&&(n.auto=t*3.4)}feast(e,t){let{cam:n}=this.app,r=d(t.pos,e.pos),i=v(r),a=v(h([0,0,1],i)),o=v(u(f(isFinite(a[0])&&g(a)>.1?a:N(i),Math.cos(38*w)),[0,0,Math.sin(38*w)])),s=Math.max(e.radius*5.2,g(r)*1.5),c=n.taken<n.clock-1.2;this.watch={a:e,b:t,since:this.real,from:n.clock,hit:!0,pace:2e3,dir:o,user:!1,calm:-10,tool:!1,far:e.radius*3.4},c&&(n.flyTo(e,{off:f(o,s),up:[0,0,1],time:2.2}),n.auto=s)}setGravity(e){let t=this.app.nbody.gravity;if(this.app.nbody.gravity=this.matter.gravity=e,t!==e){let e=this.matter.resting.filter(e=>e.heat*this.matter.coolingOf(e)>1.6&&this.app.project(e.body).r>30).map(e=>e.body).slice(0,2);if(e.length)for(let t of e)this.matter.wake([t],V);for(let e of this.matter.domains)e.touched=0,e.calm=0}}giveRing(e,t,n,r,i){e.ring={inner:t,outer:n,kind:r,strength:1,normal:[...i]}}resize(e,t,n){if(Math.abs(t-1)<1e-6&&Math.abs(n-1)<1e-6)return;if(e.matter!==null&&e.matter>=0){this.matter.pin(e,this.world);return}let r=this.matter.restOf(e);r&&this.matter.scale(r,t,n),e.mass*=t,e.radius*=n,e.ring&&(e.ring.inner*=n,e.ring.outer*=n);let i=this.app.cam,a=this.app.scale.drawn.get(e);if(a&&i.anchor===e&&i.mode===`orbit`&&n>1){let e=a.R*n*5.4;g(i.offset)<e&&(i.auto=e)}e.kind===`star`&&(e.lum*=t**2.2),e.kind===`blackhole`&&(e.radius=this.holeRadius(e.mass))}remake(e,t){this.matter.remove(e),e.matter=null,e.alive=!0,e.leaving=!1;let n=this.matter.restOf(e);n&&this.matter.forget(n),e.rest=null;let r=Math.min(1,e.radius/6.4)**1.2,i={[I.Rock]:.0036*(1+.42*r),[I.Iron]:.0076*(1+.65*r),[I.Ice]:.001*(1+.55*r),[I.Lava]:.0034*(1+.4*r),[I.Gas]:.00105}[t];e.material=t,e.heat=0,e.frost=0,e.mass=4/3*i*Math.PI*e.radius**3,e.kind=t===I.Gas?`gas`:t===I.Ice?`ice`:`rock`,this.things.flash(e,[0,0,0],e.radius*2.6,[1,.85,.65],1.6,.7)}copy(e){let t=od({...e,uid:void 0,pos:[...e.pos],vel:[...e.vel],q:[...e.q],omega:[...e.omega],ring:e.ring&&{...e.ring,normal:[...e.ring.normal]},matter:null,rest:null,presence:1}),n=this.matter.restOf(e);return n&&!this.matter.twin(n,t)?null:(this.world.bodies.push(t),t)}place(e,t=!1){return e.presence=t?.02:1,this.world.bodies.push(e),e}direct(e){let{app:t,matter:n}=this,r=t.clock,i=t.cam,a=this.encounters.find(e=>e.sure&&(e.a.id!==`fragment`&&e.b.id!==`fragment`&&(e.near<1.9*(e.a.radius+e.b.radius)||e.a.ring&&e.near<e.a.ring.outer*1.08)&&e.b.mass>2e-6*e.a.mass||e.a.kind===`blackhole`&&e.b.matter===null)),o=Math.max(r.rate,r.chosen??0,600);if(a&&!this.watch?.hit&&a.contact*1e3<o*(a.aimed?1:3.2)&&!r.paused){let e=g(h(a.r,a.v))>1e-9*a.d*g(a.v)?v(h(a.r,a.v)):[0,0,1],t=Math.sqrt(Math.max(a.a.radius,a.a.kind===`blackhole`?a.near:0)**3/(F*a.a.mass)),n=a.a.kind===`blackhole`?x(t*1e3/1.7,4,3e3):Math.min(t,2*Math.min(a.a.radius,4*a.b.radius)/Math.max(a.speed,1e-6))*1e3/1.7;!this.watch||this.watch.a!==a.a||this.watch.b!==a.b?(this.watch={a:a.a,b:a.b,since:this.real,from:this.app.cam.clock,hit:!1,pace:n,dir:this.angle(a,e),user:this.watch?.user??!1,calm:0,tool:!1,keep:!a.hits},this.watch.user||this.frame(a)):this.watch.pace=n}let s=this.watch,c=this.things.pace;if(c!==null){r.ceiling=c,r.floor=c*.98,this.lead([0,0],e);return}if(!s){this.trip||(r.floor=0),r.ceiling=1/0,this.lead([0,0],e);return}if(r.touched>s.since+t.real-this.real&&(s.user=!0),!s.hit){if(!s.b||!s.a.alive||!s.b.alive)s.hit=!0,s.b=null;else{let e=this.encounters.find(e=>e.a===s.a&&e.b===s.b),t=_(s.a.pos,s.b.pos),n=s.a.radius+s.b.radius;if(t<1.05*n||s.a.matter!==null&&s.a.matter===s.b.matter&&t<1.1*n)s.hit=!0;else if(!e&&t>2.2*n){this.watch=null,r.ceiling=1/0,r.floor=0;return}s.user?r.floor=0:(r.ceiling=Math.max(s.pace,(e?.contact??0)*1e3/b(.42,1.3,C(50,9,t/n))),r.floor=e?.aimed||r.chosen===null?r.ceiling*.98:0)}}if(s.hit){let t=[s.a,s.b].find(e=>e?.kind===`blackhole`),i=t===s.a?s.b:s.a;t?.alive&&i?.alive&&(s.pace=x(Math.sqrt(_(t.pos,i.pos)**3/(F*t.mass))*1e3/2.4,4,3e3)),r.floor=0;let a=n.domainOf(s.a)??n.domains[0],o=a?Math.max(0,...a.bodies.map(e=>e.stir/Math.sqrt(2*F*Math.max(e.mass,1e-12)/Math.max(e.R,1e-9)))):0;s.calm+=a&&o>.12?-Math.min(s.calm>0?s.calm:0,e*2):e,s.user||(r.ceiling=s.pace*b(1,9,C(0,9,s.calm))*(a?1:1+40*C(1,6,s.calm))),s.calm>(a?22:7)&&(this.watch=null,r.ceiling=1/0)}let l=i.mode===`orbit`&&i.auto!==null?i:null,y=!!s.b&&!s.tool&&!s.keep&&s.a.radius>4.5*s.b.radius&&s.a.kind!==`blackhole`&&s.a.kind!==`star`;if(l&&y&&s.b.alive){let n=t.scale.drawn.get(s.a),r=t.scale.drawn.get(s.b),a=_(s.a.pos,s.b.pos);if(i.anchor===s.b){i.auto=P(i.auto,13*s.b.radius*(r?.k??1),1.2,e),this.lead([0,.05],e);return}if(n&&r&&!s.hit&&a<2.4*(s.a.radius+s.b.radius)&&i.taken<s.from){let e=v(d(r.x,n.x));i.flyTo(s.b,{off:f(v(u(f(e,.62),f(s.dir,.78))),15*r.R),up:[0,0,1],time:2.6}),i.auto=15*r.R;return}}if(l&&s.keep&&!s.hit)this.lead([0,0],e);else if(l&&!s.tool){let n=t.scale.drawn.get(s.a),r=s.b?t.scale.drawn.get(s.b):void 0,a=!!s.b&&s.b.alive&&_(s.a.pos,s.b.pos)<13*(s.a.radius+s.b.radius);if(n&&r&&(!s.hit||a)){let t=this.fit([{s:[0,0,0],r:n.R},{s:d(r.x,n.x),r:r.R}]);i.auto=Math.max(n.R*5.2,s.far??0,t.D),this.lead(t.lead,e)}else n&&(i.auto=P(i.auto,Math.min(Math.max(n.R*7.4,this.spread(s.a)*n.k*3.3),34*s.a.radius*n.k),1.6,e)),this.lead([0,0],e)}else s.tool&&s.b?.kind===`blackhole`&&s.b.alive&&i.anchor===s.a&&i.taken<s.from||this.lead([0,0],e);if(s.tool&&i.mode===`orbit`&&i.anchor===s.a&&i.taken<s.from){let n=t.scale.drawn.get(s.a),r=s.b?.kind===`blackhole`&&s.b.alive?t.scale.drawn.get(s.b):void 0,a=Math.max(this.spread(s.a),s.a.radius),o=n?Math.min(a*n.k*2.9,30*s.a.radius*n.k):0;if(n&&r){let t=d(r.x,n.x),c=g(t),l=f(t,1/c),h=g(i.offset),_=f(i.offset,1/h),y=37*w,b=v(u(p(_,l,-m(_,l)),[0,0,.05])),x=u(f(l,-Math.cos(y)),f(b,Math.sin(y))),S=C(1500,900,c)*C(5,14,c/n.R);if(o=Math.max(o,Math.min(a*n.k*4.6,60*s.a.radius*n.k),c<h*1.6?c*1.25:0,n.R*8*S),S>0){let t=1-Math.exp(-e*S/.2);i.offset=f(v(u(f(_,1-t),f(x,t))),h)}let T=this.fit([{s:[0,0,0],r:n.R},...this.extent(s.a).map(e=>({s:f(e,1.12*n.k),r:.6*n.R})),...c<14*n.R?[{s:t,r:5*r.R}]:[]],[-.8*S*m(l,i.right),-.85*S*m(l,i.upv)]);o=Math.max(o,Math.min(T.D,70*n.R)),this.lead(T.lead,e)}o>g(i.offset)*1.01&&(i.auto=o)}}fit(e,t){let{cam:n}=this.app,r=Math.tan(n.fov/2),i=r*(innerWidth/innerHeight),a=g(n.offset),o=f(n.offset,1/a),s=parseFloat(getComputedStyle(document.documentElement).fontSize)||16,c=.9,l=1-2*(n.bottomClear+.8)*s/innerHeight,u=0,d=0,p=0,h=0;for(let t of e){let e=x(a/Math.max(a-m(t.s,o),1e-9),.5,2.2),r=m(t.s,n.right)*e,i=m(t.s,n.upv)*e,s=t.r*e;u=Math.min(u,r-s),d=Math.max(d,r+s),p=Math.min(p,i-s),h=Math.max(h,i+s)}let _=Math.max((d-u)/(1.45*i),(h-p)/((c+l)*r))*1.06,v=u/(a*i),y=d/(a*i),b=p/(a*r),S=h/(a*r),C=(e,t,n)=>t>n?(t+n)/2:x(e,t,n);return{D:_,lead:[C(t?t[0]:-(v+y)/2,-.88-v,.57-y),C(t?t[1]:.06-(b+S)/2,-l-b,c-S)]}}lead(e,t){let n=this.app.cam.lead;n[0]=P(n[0],x(e[0],-.8,.8),.35,t),n[1]=P(n[1],x(e[1],-.8,.8),.35,t)}angle(e,t){let n=cd({pos:e.r,vel:e.v,mass:e.b.mass},{pos:[0,0,0],vel:[0,0,0],mass:e.a.mass},this.app.nbody.gravity),r=Math.max(e.a.radius+e.b.radius,e.near),i=v(e.r);if(e.alone>1.6*(e.a.radius+e.b.radius)&&e.aimed)i=v(f(e.v,-1));else if(n&&n.e>.001){let e=x((n.a*(1-n.e*n.e)/r-1)/n.e,-1,1),t=ld(n,[0,0,0],-Math.acos(e));isFinite(t[0])&&(i=v(u(f(v(t),.8),f(i,.2))))}let a=t[2]>=0?t:f(t,-1),o=v(h(a,i)),s=null,c=0;for(let t of this.world.bodies)if(t.kind===`star`&&t.alive&&t!==e.a){let n=t.lum/_(t.pos,e.a.pos)**2;n>c&&(c=n,s=v(d(t.pos,e.a.pos)))}isFinite(o[0])||(o=N(i));let l=v(d(this.app.cam.position(),this.app.scale.drawn.get(e.a)?.x??[0,0,0]));return m(o,s??l)<0&&(o=f(o,-1)),v(u(f(o,Math.cos(34*w)),f(a,Math.sin(34*w))))}frame(e){let t=this.app.cam,n=this.watch,r=Math.max(e.a.radius*5.2,Math.min(e.d,7*(e.a.radius+e.b.radius))*1.5);t.taken>t.clock-1.2&&t.anchor===e.a&&g(t.offset)<14*e.a.radius||(t.flyTo(e.a,{off:f(n.dir,r),up:[0,0,1],time:2.4}),t.auto=r)}stand(e,t,n){let{cam:r,clock:i,scale:a}=this.app;i.paused=!1,i.chosen=null,i.touched=-1e9,r.flight=null,r.mode=`orbit`,r.isOverview=!1,r.anchor=e,r.up=[0,0,1],r.shift=[0,0],r.lead=[0,0],r.offset=f(t,n),r.auto=n,r.taken=-1e9,a.w=0,this.app.selected=e.uid}film(e,t,n,r=0,i){let a=i??v([-.55,-.62,.52]);if(t){this.trip={b:t,to:e,at:this.world.time+n,until:this.world.time+n*1.2,from:this.real},this.foresee();let o=this.encounters.find(n=>n.a===e&&n.b===t);if(o){let s=g(h(o.r,o.v))>1e-9*o.d*g(o.v)?v(h(o.r,o.v)):[0,0,1];a=i??this.angle(o,s),r||=Math.max(e.radius*5.2,o.d*1.5),this.watch={a:e,b:t,since:this.real,from:this.app.cam.clock,hit:!1,pace:400,dir:a,user:!1,calm:0,tool:!1},this.app.clock.rate=Math.max(300,n*1e3/1.3)}}return this.stand(e,a,r||e.radius*6),a}fall(e,t,n,r){this.stand(e,n,r),this.near(t)}pass(e,t,n,r){this.watch={a:e,b:t,since:this.real,from:this.app.cam.clock,hit:!1,pace:900,dir:r,user:!1,calm:0,tool:!1,keep:!0},this.app.clock.rate=Math.max(200,n*1e3/3),this.trip={b:t,to:e,at:this.world.time+n,until:this.world.time+n*1.15,from:this.real},this.app.clock.floor=Math.min(4e3,n*1e3/3)}wide(){let{cam:e,clock:t,scale:n}=this.app;t.paused=!1,t.chosen=null,t.touched=-1e9,n.w=1,e.anchor=e.overviewAnchor(),e.flight=null,e.mode=`orbit`,e.up=[0,0,1],e.shift=[0,0],e.auto=null,e.isOverview=!0;let r=-1.9,i=e.overviewDistance(r),a=25*w;e.offset=[Math.cos(r)*Math.cos(a)*i,Math.sin(r)*Math.cos(a)*i,Math.sin(a)*i]}shape(e,t){let n=this.matter.open([...e.pos],[...e.vel],e.radius,1);this.matter.adopt(n,e),this.matter.paint(n,e,t,[0,0,0])}clusters(e){let t=[],n=new Set,r=(r,i,a)=>{n.add(r.uid);let o=Math.min(1,(this.weights.get(r.uid)??0)+e*.9);this.weights.set(r.uid,o),t.push({main:r,members:new Set([r,...i]),extent:a,weight:C(0,1,o)})};for(let e of this.matter.domains)if(e.bodies.length){let t=e.bodies[0].body,n=this.world.bodies.filter(e=>e.alive&&_(e.pos,t.pos)<12*t.radius);r(t,[...e.bodies.map(e=>e.body),...n],Math.max(6*t.radius,...e.bodies.map(e=>_(e.body.pos,t.pos)+e.R)))}for(let e of this.matter.adrift)e.near?.alive&&!n.has(e.near.uid)&&r(e.near,this.world.bodies.filter(t=>t.alive&&_(t.pos,e.near.pos)<14*e.near.radius),10*e.near.radius);for(let e of this.encounters)e.sure&&(e.near<1.6*(e.a.radius+e.b.radius)||e.a.ring&&e.near<e.a.ring.outer*1.08)&&e.d<60*(e.a.radius+e.b.radius)&&!n.has(e.a.uid)&&r(e.a,[e.b],e.d+e.b.radius);for(let[r,i]of this.weights)if(!n.has(r)){let n=this.world.byUid(r),a=i-e*.7;!n||a<=0?this.weights.delete(r):(this.weights.set(r,a),t.push({main:n,members:new Set([n]),extent:6*n.radius,weight:C(0,1,a)}))}return t}},ef=220;function tf(e,t,n,r,i){let a=[];for(let o of e.bodies){if(o.kind===`star`||!o.alive||o.presence<.05||o.matter!==null)continue;let s=e.hostOf(o);if(!s)continue;let c=cd(o,s,r),l=t.drawn.get(o),p=t.drawn.get(s);if(!c||!l||!p)continue;let m=s.kind===`star`,h=_(l.x,p.x),v=_(n,p.x),y=_(n,l.x),x=m?C(.01,.3,t.w*t.mode+(1-t.mode)*C(Math.log(3e4),Math.log(1e6),Math.log(t.s))):C(.7,1.6,v/Math.max(h,1e-6))*C(90,16,v/Math.max(h,1e-6));if(x*=C(7,30,y/l.R)*o.presence,o.kind===`asteroid`&&(x*=i===o?1:.35*(1-.8*t.w)),o.kind===`comet`&&(x*=.6),!m&&t.w>.6&&(x*=.8),x<.01)continue;let S=c.e<1&&c.a>0,w=new Float32Array(884),T=[s],E=c.nu,D=S?Math.PI:Math.acos(Math.max(-1,-1/Math.max(c.e,1.0001)))*.985,O=2*Math.atan(Math.sqrt(Math.max(0,(1-c.e)/(1+c.e)))*Math.tan(E/2)),k=null;for(let r=0;r<=ef;r++){let i;if(S){let e=O-2*Math.PI*r/ef;i=2*Math.atan2(Math.sqrt(1+c.e)*Math.sin(e/2),Math.sqrt(1-c.e)*Math.cos(e/2))}else i=b(D,-D,r/ef);let a=ld(c,s.pos,i),p=g(d(a,s.pos))<29919574.14?t.point(a,e.origin,T,o.radius,l.R):null;if(!p){w.set([1e30,0,0,0],r*4);continue}if(S&&r===0&&(k=d(l.x,p)),k){let e=r/ef,t=Math.max(0,1-Math.min(e,1-e)*6);p=u(p,f(k,t*t))}let m=r/ef,h=S?.2+.8*(1-m)**2.2:.6;w[r*4]=p[0]-n[0],w[r*4+1]=p[1]-n[1],w[r*4+2]=p[2]-n[2],w[r*4+3]=h*(S?1:C(0,.12,Math.min(m,1-m)))}let A=i===o?1.5:1,j=.105*x*A;a.push({points:w,color:[j,j*.9,j*.72,1],width:1.15,dash:0})}return a}var nf=2461396.583333,rf=class{gpu;renderer;extras;matter;matterView;fx;holes;rings;ringView;recorder;canvas;world=sd.solarSystem(nf);scale=new cl;cam=new gi(()=>this.world,this.scale);scene=new li(()=>this.world,this.scale);clock=new ra;nbody=new ln;input;ui;opening=null;real=0;dpr=1;fps=60;exploring=!0;selected=null;camPos=[0,0,0];lines=[];last=0;running=!1;frameTimer;places;sandbox=null;dots=!1;constructor(e,t,n,r,i,a,o,s,l,u,d){this.gpu=e,this.renderer=t,this.extras=n,this.matter=r,this.matterView=i,this.fx=a,this.holes=o,this.rings=s,this.ringView=l,this.recorder=u,this.canvas=d,this.places=new mi(n,this.scale),this.frameTimer=new c(e.device,e.hasTimestamps),this.cam.anchor=this.cam.overviewAnchor(),this.scale.update(this.world.bodies,this.world.origin,this.cam.anchor,this.cam.offset,[],1),this.input=new aa(this,d),this.input.onKey=e=>this.key(e)}togglePause(){this.clock.paused=!this.clock.paused}setScale(e){this.exploring!==e&&(this.exploring=e,this.cam.proportional=!e,this.cam.isOverview&&this.cam.flyOverview(2.2))}overview(){this.selected=null,this.cam.flyOverview()}visit(e){this.opening?.end(!1),this.selected=e.uid,this.cam.flyTo(e)}click(e,t){if(this.opening?.active){this.opening.end(!0);return}if(this.sandbox){this.pick(e,t)||(this.selected=null);return}let n=this.pick(e,t);n?this.visit(n):this.cam.mode===`free`&&(this.selected=null)}key(e){if(this.opening?.active)return this.opening.end(!0),!0;if(this.sandbox&&this.ui.sandbox.key(e))return!0;switch(e){case`Space`:return this.togglePause(),!0;case`Escape`:return this.cam.mode===`flight`&&this.cam.interrupt(),!0;case`KeyO`:case`Home`:return this.overview(),!0;case`KeyH`:return this.ui.toggleHidden(),!0;default:return!1}}project(e){let t=this.scale.drawn.get(e);return t?this.projectPoint(d(t.x,this.camPos),t.R):{x:-1e5,y:-1e5,r:0,depth:1/0,front:!1}}projectPoint(e,t=0){let n=m(e,this.cam.fwd),r=innerHeight,i=r/2/Math.tan(this.cam.fov/2),a=g(e);return n<=1e-9?{x:-1e5,y:-1e5,r:0,depth:a,front:!1}:{x:innerWidth/2+m(e,this.cam.right)/n*i,y:r/2-m(e,this.cam.upv)/n*i,r:t>0?t/Math.max(a,1e-9)*i:0,depth:a,front:!0}}ray(e,t){let n=innerHeight/2/Math.tan(this.cam.fov/2),r=(e-innerWidth/2)/n,i=-(t-innerHeight/2)/n,{right:a,upv:o,fwd:s}=this.cam,c=[s[0]+a[0]*r+o[0]*i,s[1]+a[1]*r+o[1]*i,s[2]+a[2]*r+o[2]*i],l=g(c);return[c[0]/l,c[1]/l,c[2]/l]}pick(e,t,n=16){let r,i=1/0;for(let a of this.world.bodies){if(!a.alive||a.leaving||a.presence<.3)continue;let o=this.project(a);if(!o.front)continue;let s=Math.hypot(o.x-e,o.y-t)-o.r;if(s>n)continue;let c=s<=0?o.depth*1e-12-1e3/(1+o.depth*1e-9):s+1,l=s<=0?-1/o.depth:c;l<i&&(i=l,r=a)}return r}resize(){this.dpr=Math.min(window.devicePixelRatio||1,2);let e=Math.max(320,Math.round(this.canvas.clientWidth*this.dpr)),t=Math.max(240,Math.round(this.canvas.clientHeight*this.dpr));(this.canvas.width!==e||this.canvas.height!==t)&&(this.canvas.width=e,this.canvas.height=t),this.renderer.resize(e,t)}start(){this.running=!0,this.last=performance.now();let e=t=>{this.running&&(requestAnimationFrame(e),this.frame(t))};requestAnimationFrame(e)}stop(){this.running=!1}frame(e){let t=x((e-this.last)/1e3,5e-4,.1);this.last=e,this.real+=t,this.fps+=(1/t-this.fps)*.05,this.resize();let n=this.sandbox?.replay.active??!1;n||(this.opening?.active?this.clock.rate=this.opening.t>7?this.clock.rate*Math.exp(t*1.2):90:this.clock.update(t,this.scale.s));let r=this.gpu.device.createCommandEncoder(),i=this.sandbox,a=n?0:this.clock.step(t),o=0;this.frameTimer.begin(r),i&&n?i.replay.play(r,t):i?o=i.advance(r,a,t):a>0&&(o=this.nbody.advance(this.world.bodies,a),this.world.time+=o,this.world.spin(o)),a>0&&this.clock.report(t,o),this.scale.mode+=(+!!this.exploring-this.scale.mode)*(1-Math.exp(-t*3.2)),Math.abs(this.scale.mode-+!!this.exploring)<1e-4&&(this.scale.mode=+!!this.exploring),this.opening?.update(t),this.cam.update(t);let s=[];this.camPos=this.scale.update(this.world.bodies,this.world.origin,this.cam.anchor,this.cam.offset,s=n?i.replay.clusters:i?.clusters(t)??[],t).cam,i&&!n&&i.replay.note(r,t,o,s),this.fx.clear(),this.holes.holes=[],this.ui.sandbox.frame(t);let c={right:this.cam.right,up:this.cam.upv,fwd:this.cam.fwd},l=2*Math.tan(this.cam.fov/2)/this.renderer.height;if(this.scene.glow.clear(),i)for(let e of i.matter.domains)for(let t of e.bodies)this.scene.glow.set(t.body,Math.min(1,t.glow/900)*(this.world.bodies.some(e=>e.kind===`blackhole`&&e.alive&&_(e.pos,t.body.pos)<40*t.R)?1.25:.55));this.scene.embers=(i?.matter.domains??[]).filter(e=>e.free&&e.clumps.length).map(e=>{let t=this.beside(e,e.near),n=e.clumps.reduce((e,t)=>e+t.m,0),r=e.clumps.reduce((e,t)=>[e[0]+t.x*t.m/n,e[1]+t.y*t.m/n,e[2]+t.z*t.m/n],[0,0,0]),i=Math.sqrt(e.clumps.reduce((e,t)=>e+t.m*((t.x-r[0])**2+(t.y-r[1])**2+(t.z-r[2])**2),0)/n);return{c:u(t.off,f(d(r,e.org),t.k)),R:Math.max(i,e.scale)*t.k,L:e.near?.kind===`blackhole`?30:19}});for(let e of i?.matter.adrift??[])if(e.spread){let t=this.beside(e,e.near);this.scene.embers.push({c:t.off,R:e.spread*t.k,L:19})}this.scene.half=Math.tan(this.cam.fov/2);let p=this.scene.build(this.camPos,c,l,o,t),m=this.scene.exposure;{let e=this.cam.anchor?p.owner.indexOf(this.cam.anchor):-1,n=e>=0&&p.bodies[e].R/Math.max(g(p.bodies[e].center),1e-9)>.05;this.clock.eclipse+=((n?1-p.bodies[e].sunlit:0)-this.clock.eclipse)*Math.min(1,t*3)}if(this.places.update(this.world,this.camPos,l,p.bodies,p.owner,c.fwd,this.scale.mode),this.places.ringBody){let e=p.owner.indexOf(this.places.ringBody),t=p.bodies[e]?.ring;t&&(t.open=this.places.open)}this.lines=tf(this.world,this.scale,this.camPos,this.nbody.gravity,this.selected===null?null:this.world.byUid(this.selected)??null),i&&(this.lines.push(...this.ui.sandbox.lines),i.things.draw(p.bodies,p.owner,this.places.arcs,l),this.openStar(p),this.ringScene(p,i),this.matterView.prepare(r,this.matterScene(p,i))),this.renderer.render(r,{view:{...c,fov:this.cam.fov,time:this.real,exposure:m,warp:this.clock.rate>4e4?Math.max(0,1-Math.log(this.clock.rate/4e4)):1,starGain:.9*Math.min(m,3)**.42,flow:this.world.time/70%1,swirl:this.world.time/900%1e3,bloom:.055,ambient:1+13*this.scale.w},bodies:p.bodies,glares:p.glares,arcs:this.places.arcs,lines:this.lines,only:i&&this.dots?e=>{this.ringView.drawDots(e),this.matterView.drawDots(e)}:void 0});let h=this.frameTimer.end(r,e=>{n||i?.matter.afford(e)});this.gpu.device.queue.submit([r.finish()]),h(),!this.frameTimer.works&&!n&&i?.matter.afford(t>.0185?16:11),n||i?.after(),this.ui.update(t)}openStar(e){let t=this.ui.sandbox.star();if(this.renderer.clip=t?.plane??null,this.fx.star=null,!t)return;let n=e.owner.indexOf(t.body),r=e.bodies[n];if(!r)return;r.flag=1,this.fx.star={at:r.center,R:r.R,plane:t.plane,tint:[r.tint[0],r.tint[1],r.tint[2]],power:r.temperature};let i=e.glares.find(e=>g(d(e.center,r.center))<r.R*.01);i&&(i.color=f(i.color,1-.93*t.open))}ringScene(e,t){let{scale:n,camPos:r,rings:i,world:a}=this,o=t=>t?e.owner.indexOf(t):-1;for(let t of i.sets){let n=o(t.host);n>=0&&(e.bodies[n].ringSet=t.index+1,e.bodies[n].ringLost=Math.max(0,1-t.calm-t.tidy))}let s=i.belt,c=a.stars().sort((e,t)=>t.lum-e.lum)[0],l=this.scale.mode;this.ringView.prepare(i=>{let s=o(i.host),c=s>=0?e.bodies[s].lights[0]:void 0,l=c?.dir??[0,0,1],u=c?.color??[.4,.4,.4],f=i.host?.ring?.strength??1;if(i.domain&&t.matter.domains.includes(i.domain)){let e=this.placeDomain(i.domain);return{at:e.off,k:e.k,light:l,color:u,strength:f}}let p=i.host&&n.drawn.get(i.host);return p?{at:d(p.x,r),k:p.k,light:l,color:u,strength:f}:{at:d(n.base(i.frame.pos,a.origin),r),k:1,light:l,color:u,strength:f}},s?{cam:r,host:d(s.frame.pos,a.origin),w:n.w,sun:c?d(c.pos,s.frame.pos):[0,0,0],bright:(.115*(.3+.7*l)*C(0,.4,Math.max(n.w,1-l))+.03)*Math.min(1,(this.renderer.height/1080)**1.6)*(c?1:.35),px:Math.max(.8,this.renderer.height/1080)}:null)}beside(e,t){let n=t&&this.scale.drawn.get(t);return t&&n?{off:u(d(n.x,this.camPos),f(d(e.org,t.pos),n.k)),k:n.k}:{off:d(this.scale.base(e.org,this.world.origin),this.camPos),k:1}}placeDomain(e){let t=e.bodies[0],n=t&&this.scale.drawn.get(t.body);return!t||!n?this.beside(e,e.near):{off:d(d(n.x,this.camPos),f(t.c,n.k)),k:n.k}}matterScene(e,t){let{scale:n,camPos:r}=this,i=t.matter,a=t=>t?e.owner.indexOf(t):-1,o=-1,s=1/0,c=[...i.domains.map(e=>e.bodies[0]?.body??e.near),...i.resting.map(e=>e.body),...i.adrift.map(e=>e.near)];for(let t of c){let n=a(t);if(n<0)continue;let r=g(e.bodies[n].center)/e.bodies[n].R;r<s&&(s=r,o=n)}let l=o>=0?e.bodies[o]:void 0,p=l?.lights[0],m=t=>i.tracked(e.owner[t])?.round??1,h=e.bodies.map((t,n)=>({x:t,k:n<e.owner.length?m(n):0})).filter(({x:t,k:n})=>t.type===`planet`&&n>.02&&e.owner[e.bodies.indexOf(t)]?.kind!==`blackhole`&&(!l||g(d(t.center,l.center))<400*l.R)).sort((e,t)=>t.x.R-e.x.R).slice(0,12).map(({x:e,k:t})=>({c:e.center,r:e.R*.94*Math.cbrt(t)})),_=i.domains.flatMap(e=>e.bodies.map(t=>({D:e,t}))).sort((e,t)=>t.t.glow-e.t.glow)[0],v=_&&n.drawn.get(_.t.body),y=_&&_.t.glow>0?Math.min(1,_.t.glow/260):0;return{cam:r,bodies:e.bodies,dots:this.dots,plane:this.ui.sandbox.plane(),cut:e=>this.ui.sandbox.opens(e),light:{dir:p?.dir??[0,0,1],ang:Math.max(p?.ang??.01,.004),color:p?.color??[0,0,0]},ambient:0,home:{at:l?.center??[0,0,0],r:l?.R??1},shades:h,sink:l?l.R*.02:0,glow:v&&_?{at:u(d(v.x,r),f(_.t.hot,v.k)),r:v.R,color:f([1,.42,.14],.55*y)}:{at:[0,0,0],r:1,color:[0,0,0]},place:e=>{if(`body`in e){let t=n.drawn.get(e.body);return{off:t?d(t.x,r):[0,0,1e9],k:t?.k??1,q:e.body.q,v:[0,0,0],warm:i.coolingOf(e),body:a(e.body)}}if(`pieces`in e){let t=e.bodies[0],i=t&&n.drawn.get(t.body);return!t||!i?{...this.beside(e,e.near),q:[0,0,0,1],v:[0,0,0],warm:1,body:-1}:{off:d(d(i.x,r),f(t.c,i.k)),k:i.k,q:[0,0,0,1],v:t.v,warm:1,body:a(t.body)}}let t=e.near,o=t&&n.drawn.get(t);return t&&o?{off:u(d(o.x,r),f(d(e.org,t.pos),o.k)),k:o.k,q:[0,0,0,1],v:[0,0,0],warm:1,body:a(t),fade:e.fade}:{off:d(n.base(e.org,this.world.origin),r),k:1,q:[0,0,0,1],v:[0,0,0],warm:1,body:-1,fade:e.fade}}}}enterSandbox(){this.sandbox||(this.opening?.end(!0),this.sandbox=new _d(this,this.matter),this.cam.bottomClear=11.8,this.cam.isOverview&&this.cam.mode===`orbit`&&(this.cam.auto=this.cam.overviewDistance(Math.atan2(this.cam.offset[1],this.cam.offset[0]))),this.ui.sandbox.open(this.sandbox))}leaveSandbox(){let e=this.sandbox;e&&(this.ui.sandbox.shut(),this.sandbox=null,this.dots=!1,this.input.left=null,this.canvas.style.cursor=``,this.fx.clear(),this.holes.holes=[],this.cam.bottomClear=8.2,e.leave())}},af=`
struct U { size: vec2u, base: vec2u, level: u32, kind: u32, stride: u32, pad: u32 };
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var<uniform> u: U;
@group(0) @binding(2) var<storage, read_write> outp: array<u32>;
const W4 = array<f32, 16>(0., 4., 9., 13., 17., 21., 26., 30., 34., 38., 43., 47., 51., 55., 60., 64.);
fn px(b: vec2u, k: u32) -> vec4f { return textureLoad(src, min(u.base * 4u + b * 4u + vec2u(k & 3u, k >> 2u), u.size - 1u), 0); }
struct Bits { w: vec4u, pos: u32 };
fn put(b: ptr<function, Bits>, v: u32, n: u32) {
  let i = (*b).pos >> 5u; let s = (*b).pos & 31u;
  (*b).w[i] |= v << s;
  if (s + n > 32u) { (*b).w[i + 1u] |= v >> (32u - s); }
  (*b).pos += n;
}
fn bc7(b: vec2u) -> vec4u {
  var c: array<vec3f, 16>;
  var mean = vec3f(0.0);
  for (var k = 0u; k < 16u; k++) { c[k] = px(b, k).rgb * 255.0; mean += c[k]; }
  mean /= 16.0;
  // principal axis by power iteration
  var cov = mat3x3f();
  for (var k = 0u; k < 16u; k++) { let d = c[k] - mean; cov[0] += d * d.x; cov[1] += d * d.y; cov[2] += d * d.z; }
  var ax = vec3f(0.9, 1.0, 0.7);
  for (var it = 0u; it < 5u; it++) { let v = cov * ax; let m = max(abs(v.x), max(abs(v.y), abs(v.z))); if (m < 1e-4) { break; } ax = v / m; }
  ax = normalize(ax);
  var lo = 1e9; var hi = -1e9;
  for (var k = 0u; k < 16u; k++) { let t = dot(c[k] - mean, ax); lo = min(lo, t); hi = max(hi, t); }
  var e0 = clamp(mean + ax * lo, vec3f(0.0), vec3f(255.0));
  var e1 = clamp(mean + ax * hi, vec3f(0.0), vec3f(255.0));
  // alpha stays opaque: both p-bits are 1, so every endpoint is odd
  var q0 = vec3u(clamp(round((e0 - 1.0) * 0.5), vec3f(0.0), vec3f(127.0)));
  var q1 = vec3u(clamp(round((e1 - 1.0) * 0.5), vec3f(0.0), vec3f(127.0)));
  let f0 = vec3f(q0) * 2.0 + 1.0; let f1 = vec3f(q1) * 2.0 + 1.0;
  let d = f1 - f0; let l2 = max(dot(d, d), 1e-3);
  var idx: array<u32, 16>;
  for (var k = 0u; k < 16u; k++) {
    let t = clamp(dot(c[k] - f0, d) / l2, 0.0, 1.0) * 64.0;
    var g = u32(clamp(round(t / 4.267), 0.0, 15.0));
    if (g > 0u && abs(W4[g - 1u] - t) < abs(W4[g] - t)) { g -= 1u; }
    if (g < 15u && abs(W4[g + 1u] - t) < abs(W4[g] - t)) { g += 1u; }
    idx[k] = g;
  }
  if (idx[0] >= 8u) { let t = q0; q0 = q1; q1 = t; for (var k = 0u; k < 16u; k++) { idx[k] = 15u - idx[k]; } }
  var o: Bits;
  put(&o, 64u, 7u);
  put(&o, q0.x, 7u); put(&o, q1.x, 7u); put(&o, q0.y, 7u); put(&o, q1.y, 7u); put(&o, q0.z, 7u); put(&o, q1.z, 7u);
  put(&o, 127u, 7u); put(&o, 127u, 7u);
  put(&o, 1u, 1u); put(&o, 1u, 1u);
  put(&o, idx[0], 3u);
  for (var k = 1u; k < 16u; k++) { put(&o, idx[k], 4u); }
  return o.w;
}
fn bc4(b: vec2u) -> vec2u {
  var c: array<f32, 16>; var lo = 255.0; var hi = 0.0;
  for (var k = 0u; k < 16u; k++) { c[k] = px(b, k).r * 255.0; lo = min(lo, c[k]); hi = max(hi, c[k]); }
  let r0 = u32(round(hi)); let r1 = u32(round(lo));
  var o: Bits; put(&o, r0, 8u); put(&o, r1, 8u);
  if (r0 == r1) { return o.w.xy; }
  let map = array<u32, 8>(1u, 7u, 6u, 5u, 4u, 3u, 2u, 0u);
  for (var k = 0u; k < 16u; k++) { let t = clamp(round((c[k] - f32(r1)) / f32(r0 - r1) * 7.0), 0.0, 7.0); put(&o, map[u32(t)], 3u); }
  return o.w.xy;
}
@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let blocks = (u.size + 3u) / 4u;
  if (any(u.base + g.xy >= blocks) || g.y >= 256u) { return; }
  if (u.kind == 0u) { let r = bc7(g.xy); let o = g.y * u.stride + g.x * 4u; outp[o] = r.x; outp[o + 1u] = r.y; outp[o + 2u] = r.z; outp[o + 3u] = r.w; }
  else { let r = bc4(g.xy); let o = g.y * u.stride + g.x * 2u; outp[o] = r.x; outp[o + 1u] = r.y; }
}`,of=`
@group(0) @binding(0) var s: sampler;
@group(0) @binding(1) var t: texture_2d<f32>;
struct V { @builtin(position) p: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V { var o: V; let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); o.p = vec4f(q * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0), 0.0, 1.0); o.uv = q; return o; }
@fragment fn fs(v: V) -> @location(0) vec4f { return textureSampleLevel(t, s, v.uv, 0.0); }`,sf=`
@group(0) @binding(0) var t: texture_2d<u32>;
@group(0) @binding(1) var<uniform> k: vec4f;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return vec4f(q * 2.0 - 1.0, 0.0, 1.0); }
@fragment fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f { return vec4f((f32(textureLoad(t, vec2u(p.xy), 0).r) * k.y + k.x) * k.z, 0.0, 0.0, 1.0); }`,cf=(e,t)=>1+Math.floor(Math.log2(Math.max(e,t))),lf=class{gpu;base;dev;enc;encLayout;blits=new Map;hpipe;linear;blockBuf;worker;wait=new Map;nextId=1;manifest={};chain=Promise.resolve();bytes=0;constructor(e,t=`./tex/`){this.gpu=e,this.base=t,this.dev=e.device,this.linear=this.dev.createSampler({magFilter:`linear`,minFilter:`linear`}),this.blockBuf=this.dev.createBuffer({label:`bc-blocks`,size:16777216,usage:n.STORAGE|n.COPY_SRC})}async init(){this.manifest=await(await fetch(this.base+`manifest.json`)).json(),this.encLayout=this.dev.createBindGroupLayout({entries:[{binding:0,visibility:4,texture:{sampleType:`float`}},{binding:1,visibility:4,buffer:{type:`uniform`}},{binding:2,visibility:4,buffer:{type:`storage`}}]}),this.enc=await this.dev.createComputePipelineAsync({label:`bc-encode`,layout:this.dev.createPipelineLayout({bindGroupLayouts:[this.encLayout]}),compute:{module:this.dev.createShaderModule({code:af}),entryPoint:`main`}});let e=this.dev.createShaderModule({code:sf});this.hpipe=await this.dev.createRenderPipelineAsync({layout:`auto`,vertex:{module:e},fragment:{module:e,targets:[{format:`r16float`}]}})}blit(e){let t=this.blits.get(e);if(!t){let n=this.dev.createShaderModule({code:of});t=this.dev.createRenderPipeline({layout:`auto`,vertex:{module:n},fragment:{module:n,targets:[{format:e}]}}),this.blits.set(e,t)}return t}mips(e,t=e.format){let n=this.dev.createCommandEncoder(),r=this.blit(t);for(let i=1;i<e.mipLevelCount;i++){let a=this.dev.createBindGroup({layout:r.getBindGroupLayout(0),entries:[{binding:0,resource:this.linear},{binding:1,resource:e.createView({format:t,baseMipLevel:i-1,mipLevelCount:1})}]}),o=n.beginRenderPass({colorAttachments:[{view:e.createView({format:t,baseMipLevel:i,mipLevelCount:1}),loadOp:`clear`,storeOp:`store`}]});o.setPipeline(r),o.setBindGroup(0,a),o.draw(3),o.end()}this.dev.queue.submit([n.finish()])}async image(e,t){let n=this.manifest[e];if(!n)throw Error(`unknown texture ${e}`);let r=await(await fetch(this.base+n.file)).blob(),i=await createImageBitmap(r,{colorSpaceConversion:`none`,premultiplyAlpha:`none`});return this.serial(async()=>{let n=this.fromBitmap(i,e,t);return i.close(),await this.dev.queue.onSubmittedWorkDone(),n})}serial(e){let t=this.chain.then(e);return this.chain=t.catch(()=>{}),t}fromBitmap(e,t,r){let i=this.dev,a=e.width,o=e.height,s=cf(a,o),c=i.createTexture({label:t+`-src`,size:[a,o],format:`rgba8unorm`,viewFormats:[`rgba8unorm-srgb`],mipLevelCount:s,usage:23});if(i.queue.copyExternalImageToTexture({source:e},{texture:c},[a,o]),this.mips(c,r===`srgb`?`rgba8unorm-srgb`:`rgba8unorm`),!this.gpu.hasBC||a%4||o%4){if(r!==`srgb`)return c;let e=i.createTexture({label:t,size:[a,o],format:`rgba8unorm-srgb`,mipLevelCount:s,usage:6}),n=i.createCommandEncoder();for(let t=0;t<s;t++)n.copyTextureToTexture({texture:c,mipLevel:t},{texture:e,mipLevel:t},[Math.max(1,a>>t),Math.max(1,o>>t)]);return i.queue.submit([n.finish()]),i.queue.onSubmittedWorkDone().then(()=>c.destroy()),e}let l=s-2,u=r===`srgb`?16:8,d=i.createTexture({label:t,size:[a,o],format:r===`srgb`?`bc7-rgba-unorm-srgb`:`bc4-r-unorm`,mipLevelCount:l,usage:6}),f=[];for(let e=0;e<l;e++){let t=Math.max(1,a>>e),s=Math.max(1,o>>e),l=Math.ceil(t/4),p=Math.ceil(s/4),m=Math.ceil(l*u/256)*256,h=c.createView({baseMipLevel:e,mipLevelCount:1});for(let a=0;a<p;a+=256){let o=Math.min(256,p-a),c=i.createBuffer({size:32,usage:n.UNIFORM|n.COPY_DST});f.push(c),i.queue.writeBuffer(c,0,new Uint32Array([t,s,0,a,e,r===`srgb`?0:1,m/4,0]));let u=i.createCommandEncoder(),g=u.beginComputePass();g.setPipeline(this.enc),g.setBindGroup(0,i.createBindGroup({layout:this.encLayout,entries:[{binding:0,resource:h},{binding:1,resource:{buffer:c}},{binding:2,resource:{buffer:this.blockBuf}}]})),g.dispatchWorkgroups(Math.ceil(l/8),Math.ceil(o/8)),g.end(),u.copyBufferToTexture({buffer:this.blockBuf,bytesPerRow:m,rowsPerImage:o},{texture:d,mipLevel:e,origin:[0,a*4]},[l*4,o*4]),i.queue.submit([u.finish()])}this.bytes+=l*p*u}return i.queue.onSubmittedWorkDone().then(()=>{c.destroy(),f.forEach(e=>e.destroy())}),d}async height(e,t,r=0){let i=this.manifest[e];this.worker||(this.worker=new Worker(new URL(new URL(`png16.worker-Cx3OwqJg.js`,import.meta.url).href,``+import.meta.url),{type:`module`}),this.worker.onmessage=e=>{this.wait.get(e.data.id)?.(e.data),this.wait.delete(e.data.id)});let a=this.nextId++,o=new URL(this.base+i.file,document.baseURI).href,s=await new Promise(e=>{this.wait.set(a,e),this.worker.postMessage({id:a,url:o})});if(s.error)throw Error(s.error);let c=this.dev,l=c.createTexture({size:[s.w,s.h],format:`r16uint`,usage:6});c.queue.writeTexture({texture:l},s.data,{bytesPerRow:s.w*2},[s.w,s.h]);let u=c.createTexture({label:e,size:[s.w,s.h],format:`r16float`,mipLevelCount:cf(s.w,s.h)-2,usage:20}),d=c.createBuffer({size:16,usage:n.UNIFORM|n.COPY_DST});c.queue.writeBuffer(d,0,new Float32Array([(i.lo??0)-r,i.step??1,1e3/t,0]));let f=c.createCommandEncoder(),p=f.beginRenderPass({colorAttachments:[{view:u.createView({mipLevelCount:1}),loadOp:`clear`,storeOp:`store`}]});return p.setPipeline(this.hpipe),p.setBindGroup(0,c.createBindGroup({layout:this.hpipe.getBindGroupLayout(0),entries:[{binding:0,resource:l.createView()},{binding:1,resource:{buffer:d}}]})),p.draw(3),p.end(),c.queue.submit([f.finish()]),this.mips(u),c.queue.onSubmittedWorkDone().then(()=>{l.destroy(),d.destroy()}),this.bytes+=s.w*s.h*2.6,u}async strip(e){let t=this.manifest[e],n=await createImageBitmap(await(await fetch(this.base+t.file)).blob(),{colorSpaceConversion:`none`,premultiplyAlpha:`none`}),r=this.dev.createTexture({label:e,size:[n.width,1],format:`rgba8unorm`,mipLevelCount:cf(n.width,1),usage:22});return this.dev.queue.copyExternalImageToTexture({source:n},{texture:r},[n.width,1]),this.mips(r),r}flat(e,t=`rgba8unorm`){let n=this.dev.createTexture({size:[1,1],format:t,usage:6});return t===`r16float`?this.dev.queue.writeTexture({texture:n},new Uint16Array([0]),{bytesPerRow:2},[1,1]):this.dev.queue.writeTexture({texture:n},new Uint8Array(e.map(e=>Math.round(e*255))),{bytesPerRow:4},[1,1]),n}dispose(){this.worker?.terminate(),this.blockBuf.destroy()}},uf={earth:[[`earth_day`,`srgb`],[`earth_h`,`height`,6371008],[`earth_clouds`,`mask`],[`earth_night`,`mask`],[`earth_sea`,`mask`]],moon:[[`moon`,`srgb`],[`moon_h`,`height`,1737400],null,null,null],mercury:[[`mercury`,`srgb`],[`mercury_h`,`height`,2439400],null,null,null],mars:[[`mars`,`srgb`],[`mars_h`,`height`,3389500],[`valles`,`srgb`],[`valles_h`,`height`,3389500],null],venus:[[`venus`,`srgb`],null,null,null,null],jupiter:[[`jupiter`,`srgb`],null,null,null,null],saturn:[[`saturn`,`srgb`],null,null,null,null],neptune:[[`neptune`,`srgb`],null,null,null,null],io:[[`io`,`srgb`],null,null,null,null],europa:[[`europa`,`srgb`],null,null,null,null],ganymede:[[`ganymede`,`srgb`],null,null,null,null],callisto:[[`callisto`,`srgb`],null,null,null,null],enceladus:[[`enceladus`,`srgb`],null,null,null,null],triton:[[`triton`,`srgb`],null,null,null,null],pluto:[[`pluto`,`srgb`],null,null,null,null],charon:[[`charon`,`srgb`],null,null,null,null],vesta:[[`vesta`,`srgb`],[`vesta_h`,`height`,261400,261400],null,null,null],ceres:[null,[`ceres_h`,`height`,469700],null,null,null]},df=Object.values(uf).flat().filter(Boolean).length+3;async function ff(e,t,n){let r=new lf(e);await r.init();let i=r.flat([1,1,1,1]),a=r.flat([0,0,0,1]),o=r.flat([0,0,0,0],`r16float`);t.addTextures(`none`,[i,o,a,a,a,a]);let s=await r.strip(`saturn_ring`);n(),t.setRing(s);let c=r.image(`milkyway`,`srgb`).then(e=>(n(),e)),l=fetch(`./data/stars.bin`).then(e=>e.arrayBuffer()).then(e=>(n(),pf(new Int16Array(e)))),u=Object.entries(uf),d=0,f=async()=>{for(;d<u.length;){let[e,c]=u[d++],l=await Promise.all(c.map(async(e,t)=>{if(!e)return t===0?i:t===1?o:a;let s=e[1]===`height`?await r.height(e[0],e[2],e[3]??0):await r.image(e[0],e[1]);return n(),s}));t.addTextures(e,[...l,s])}};return await Promise.all([f(),f(),f(),f()]),t.setSky(await c,await l),r.dispose(),{bytes:r.bytes}}function pf(e){let t=e.length/4,n=[],r=.91748206,i=.39777716;for(let a=0;a<t;a++){let t=e[a*4]/32767*Math.PI+Math.PI,o=e[a*4+1]/32767*(Math.PI/2),s=e[a*4+2]/1e3,c=e[a*4+3]/1e3,l=Math.cos(o)*Math.cos(t),u=Math.cos(o)*Math.sin(t),d=Math.sin(o),f=2.1*10**(-.296*(s-1.2));n.push(l,u*r+d*i,-u*i+d*r,Math.floor(Math.min(f,30)*1024)+Math.min(.999,Math.max(0,(c+.45)/2.6)))}return new Float32Array(n)}var mf=R+de+pe+`
@group(0) @binding(0) var<uniform> F: Frame;
struct I { a: vec4f, b: vec4f, c: vec4f };
@group(1) @binding(0) var<storage, read> items: array<I>;
fn corner(vi: u32) -> vec2f { return vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); }
`,hf=mf+`
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V { let g = items[i]; let q = corner(vi); var o: V; o.q = q; o.i = i; let f = normalize(g.a.xyz); let x = normalize(cross(f, F.up.xyz)); let y = cross(x, f); o.pos = F.viewProj * vec4f(g.a.xyz - f * g.a.w * 0.6 + (x * q.x + y * q.y) * g.a.w, 1.0); return o; }
@fragment fn fs(v: V) -> @location(0) vec4f { let r = length(v.q); if (r >= 1.0) { discard; } let g = items[v.i]; let e = (1.0 - r * r) * (1.0 - r * r); return vec4f(g.b.rgb * e / (1.0 + pow(r * g.b.w, 1.8)) * F.exposure, 0.0); }
`,gf=mf+`
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V { let g = items[i]; let s = f32(vi >> 1u); let side = f32(vi & 1u) * 2.0 - 1.0; let p = mix(g.a.xyz, g.b.xyz, s); let n = normalize(cross(g.b.xyz - g.a.xyz, p)); let w = max(g.a.w, length(p) * F.fwd.w * 5.0); var o: V; o.pos = F.viewProj * vec4f(p + n * w * side, 1.0); o.uv = vec2f(s, side); o.i = i; return o; }
@fragment fn fs(v: V) -> @location(0) vec4f { let g = items[v.i]; let x = abs(v.uv.y); let k = 0.92 + 0.16 * gnoise(vec3f(v.uv.x * 40.0 - F.time * 9.0, 0.0, 1.0)).w; let core = exp(-x * x * 90.0); let halo = exp(-x * x * 7.0) * (1.0 - x) ; return vec4f((vec3f(1.6) * core + g.c.rgb * halo * 0.55) * k * g.b.w * F.exposure, 0.0); }
`,_f=mf+`
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) i: u32, @location(2) @interpolate(flat) L: vec4f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V { let g = items[i]; let q = corner(vi); let foot = max(dot(g.a.xyz, F.fwd.xyz), 1e-5) * F.fwd.w; let r = max(g.a.w, 0.8 * foot); var o: V; o.q = q * (r + 0.7 * foot) / r; o.i = i; o.L = vec4f(dot(g.b.xyz, F.right.xyz), dot(g.b.xyz, F.up.xyz), -dot(g.b.xyz, F.fwd.xyz), clamp(g.a.w / (0.8 * foot), 0.25, 1.0)); o.pos = F.viewProj * vec4f(g.a.xyz + (F.right.xyz * q.x + F.up.xyz * q.y) * (r + 0.7 * foot), 1.0); return o; }
struct O { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
@fragment fn fs(v: V) -> O {
  let g = items[v.i]; let s = f32(v.i) * 3.7 + 1.0; let spin = F.time * (0.15 + 0.5 * hash11(v.i)); let c = cos(spin); let n = sin(spin); let q = vec2f(v.q.x * c - v.q.y * n, v.q.x * n + v.q.y * c); let r2 = dot(q, q); var o: O; o.z = v.pos.z;
  let z = sqrt(max(1.0 - r2, 0.0)); let X = vec3f(q, z); let h = gnoise(X * 1.7 + s); let h2 = gnoise(X * 4.6 + s * 2.0); let edge = 0.84 + 0.22 * gnoise(vec3f(normalize(q + 1e-4) * 1.6, s)).w + 0.07 * gnoise(vec3f(normalize(q + 1e-4) * 5.0, s)).w; let a = smoothstep(edge, edge - 0.08, sqrt(r2)) * v.L.w; if (a <= 0.01) { discard; }
  let Lr = vec3f(v.L.x * c - v.L.y * n, v.L.x * n + v.L.y * c, v.L.z); let N = normalize(X + h.xyz * 0.55 + h2.xyz * 0.22); let nl = max(dot(N, Lr), 0.0);
  if (g.c.w < 0.0) { let rim = pow(1.0 - max(z, 0.0), 1.5); o.c = vec4f((vec3f(0.55, 0.75, 1.0) * (0.25 + 2.6 * rim) + vec3f(1.0) * pow(max(h.w, 0.0), 2.0) * 4.0) * F.exposure, 1.0) * a; return o; }
  let tone = 0.75 + 0.45 * h2.w; let col = g.c.rgb * tone * (nl * g.b.w + 0.012) + blackbody(g.c.w * (0.85 + 0.35 * h.w)); o.c = vec4f(col * F.exposure, 1.0) * a; return o;
}
`,ep=mf+`
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V { let g = items[i]; let q = corner(vi); let n = g.b.xyz; let x = normalize(cross(n, select(vec3f(0., 0., 1.), vec3f(1., 0., 0.), abs(n.z) > 0.8))); let y = cross(n, x); var o: V; o.q = q; o.i = i; o.pos = F.viewProj * vec4f(g.a.xyz + (x * q.x + y * q.y) * g.a.w, 1.0); o.pos.z *= 1.00002; return o; }
@fragment fn fs(v: V) -> @location(0) vec4f { let g = items[v.i]; let n = gnoise(vec3f(v.q * 3.0, g.c.y)).w * 0.18 + gnoise(vec3f(v.q * 9.0, g.c.y)).w * 0.10; let r = length(v.q) + n; if (r > 1.0) { discard; } let pit = smoothstep(0.62, 0.30, r); let ash = smoothstep(1.0, 0.35, r) * 0.82; let T = g.b.w * (0.45 + 0.75 * pit + n); return vec4f(blackbody(T) * smoothstep(0.85, 0.25, r) * F.exposure, ash * g.c.x); }
`,tp=mf+`
struct V { @builtin(position) pos: vec4f, @location(0) d: vec3f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0; var o: V; o.pos = vec4f(q, 0.0, 1.0); o.d = F.fwd.xyz + F.right.xyz * q.x * F.right.w + F.up.xyz * q.y * F.up.w; return o; }
fn curtain(p: vec3f, seed: f32) -> vec2f { let w = gnoise(p * 1.7 + seed).xyz * 0.30; let a = max(1.0 - abs(gnoise(p * 2.6 + w + seed).w) * 3.0, 0.0); let b = max(1.0 - abs(gnoise(p * 6.1 + w * 2.0 + seed * 1.7).w) * 3.0, 0.0); let c = max(1.0 - abs(gnoise(p * 14.0 + w * 3.0).w) * 2.8, 0.0); let big = smoothstep(-0.35, 0.45, gnoise(p * 1.3 + seed * 3.1).w); return vec2f((a * a * a * 1.1 + b * b * b * 0.60 + c * c * c * 0.32) * (0.10 + 1.15 * big * big), big); }
struct O { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
@fragment fn fs(v: V) -> O {
  let g = items[0]; let d = normalize(v.d); let C = g.a.xyz; let b = dot(d, C); var o: O; o.z = 0.0; var L = vec3f(0.0);
  // three layers: slow red gas behind, white-hot in the middle, fast blue haze in front
  for (var m = 0; m < 3; m++) {
    let f = array<f32, 3>(0.86, 0.955, 1.03)[m]; let R = g.a.w * f; let q = b * b - dot(C, C) + R * R; if (q <= 0.0) { continue; } let s = sqrt(q);
    for (var k = 0; k < 2; k++) { let t = select(b + s, b - s, k == 0); if (t <= 0.0) { continue; } let p = (d * t - C) / R; let cosi = max(abs(dot(p, d)), 0.10); let n = curtain(p, g.c.y + f32(m) * 5.3); let edge = min(1.0 / cosi, 7.0);
      let hue = array<vec3f, 3>(vec3f(1.0, 0.24, 0.07), vec3f(1.0, 0.74, 0.44), vec3f(0.30, 0.56, 1.0))[m]; let amount = array<f32, 3>(1.0, 0.85, 0.30)[m]; L += hue * amount * (n.x * (0.42 + 0.20 * edge) + 0.006 * edge); }
  }
  let near = length(cross(d, C)) / g.a.w; if (near < 1.0 && b > 0.0) { L += g.b.rgb * 0.10 * pow(1.0 - near, 3.0); } // hot, thin gas around the remnant
  o.c = vec4f(L * g.b.w * F.exposure, 0.0); return o;
}
`,np=mf+`
struct V { @builtin(position) pos: vec4f, @location(0) p: vec3f };
@vertex fn vs(@builtin(vertex_index) vi: u32) -> V { let g = items[0]; let n = g.b.xyz; let d = g.b.w - dot(g.a.xyz, n); let r = sqrt(max(g.a.w * g.a.w - d * d, 0.0)); let a = normalize(cross(n, vec3f(0.31, 0.77, 0.55))); let b = cross(n, a); let q = corner(vi) * r; let w = g.a.xyz + n * d + a * q.x + b * q.y; var o: V; o.p = (w - g.a.xyz) / g.a.w; o.pos = F.viewProj * vec4f(w, 1.0); return o; }
@fragment fn fs(v: V) -> @location(0) vec4f {
  let g = items[0]; let r = length(v.p); if (r > 0.998) { discard; } let t = F.time; let p = v.p;
  let core = 1.0 - smoothstep(0.17, 0.27, r + 0.01 * gnoise(p * 14.0 + vec3f(0.0, 0.0, t * 0.25)).w); let conv = smoothstep(0.700, 0.712, r + 0.012 * gnoise(p * 9.0 + t * 0.05).w);
  // energy takes a hundred thousand years to wander out through here
  let walk = gnoise(p * 34.0 + vec3f(t * 0.10, 0.0, 0.0)).w * 0.6 + gnoise(p * 71.0 - vec3f(0.0, t * 0.16, 0.0)).w * 0.4; var col = mix(vec3f(1.0, 0.80, 0.42), vec3f(0.88, 0.36, 0.09), smoothstep(0.20, 0.72, r)) * (0.70 + 0.13 * walk);
  col = mix(col, vec3f(1.25, 1.18, 1.0) * (1.05 + 0.10 * gnoise(p * 26.0 + vec3f(0.0, t * 0.4, 0.0)).w), core);
  let e = normalize(p + 1e-5); let w = gnoise(p * 6.0 + vec3f(0.0, 0.0, t * 0.10)).xyz * 0.10; let c = cells(vec3f((e + w) * (7.5 + 5.0 * r)) + vec3f(0.0, 0.0, r * 3.5 - t * 0.10)); let cell = smoothstep(0.02, 0.34, c.y - c.x); let boil = mix(vec3f(0.40, 0.085, 0.015), vec3f(0.98, 0.42, 0.10), cell) * (0.62 + 0.34 * gnoise(p * 21.0 + w * 9.0 - vec3f(0.0, 0.0, t * 0.22)).w + 0.25 * smoothstep(0.96, 1.0, r)); col = mix(col, boil, conv);
  let seam = exp(-pow((r - 0.706) / 0.006, 2.0)) * 0.25; let skin = smoothstep(0.975, 0.995, r); col += vec3f(1.0, 0.70, 0.36) * (seam + skin * 0.55); return vec4f(col * g.c.w * F.exposure, 1.0);
}
`,rp=class{r;glows=[];beams=[];rocks=[];decals=[];shell=null;star=null;p={};b={};static pipelineCount=6;constructor(e){this.r=e}async compile(e){let t=this.r,r=t.dev,a=r.createBindGroupLayout({entries:[{binding:0,visibility:3,buffer:{type:`read-only-storage`}}]}),o={color:{srcFactor:`one`,dstFactor:`one`},alpha:{srcFactor:`zero`,dstFactor:`one`}},s={color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`},alpha:{srcFactor:`zero`,dstFactor:`one`}},c=async(o,s,c,l)=>{this.p[o]=await t.pipeline(`fx-${o}`,s,[t.soloLayout,a],l);let u=i(r,`fx-${o}`,c*48,n.COPY_DST);this.b[o]={buf:u,max:c,g:r.createBindGroup({layout:a,entries:[{binding:0,resource:{buffer:u}}]})},e()};await Promise.all([c(`glow`,hf,256,{blend:o,topology:`triangle-strip`}),c(`beam`,gf,16,{blend:o,topology:`triangle-strip`}),c(`rock`,_f,1200,{blend:s,write:!0,topology:`triangle-strip`}),c(`decal`,ep,512,{blend:s,topology:`triangle-strip`,compare:`greater-equal`}),c(`shell`,tp,1,{blend:o,compare:`always`}),c(`star`,np,1,{write:!0,topology:`triangle-strip`})]),t.hook(`opaque`,20,e=>{if(this.star){let t=this.star;this.draw(e,`star`,[[...t.at,t.R,...t.plane,...t.tint,t.power]],4)}this.draw(e,`decal`,this.decals.map(e=>[...e.at,e.r,...e.n,e.T,e.ash,e.seed,0,0]),4),this.draw(e,`rock`,this.rocks.map(e=>[...e.at,e.r,...e.L,e.light,...e.tint,e.T]),4)}),t.hook(`blended`,40,e=>{if(this.shell){let t=this.shell;this.draw(e,`shell`,[[...t.at,t.r,...t.color,t.power,t.thick,t.seed,0,0]],3)}this.draw(e,`glow`,this.glows.map(e=>[...e.at,e.r,...e.color,e.sharp,0,0,0,0]),4),this.draw(e,`beam`,this.beams.map(e=>[...e.from,e.width,...e.to,e.power,...e.color,0]),4)})}draw(e,t,n,r){if(!n.length)return;let i=this.b[t],a=Math.min(n.length,i.max),o=new Float32Array(a*12);for(let e=0;e<a;e++)o.set(n[e],e*12);this.r.dev.queue.writeBuffer(i.buf,0,o),e.setPipeline(this.p[t]),e.setBindGroup(0,this.r.soloGroup),e.setBindGroup(1,i.g),t===`shell`?e.draw(3):e.draw(r,a)}clear(){this.glows=[],this.beams=[],this.rocks=[],this.decals=[],this.shell=null}},ip=R+de+`
struct H { c: vec4f, n: vec4f, k: vec4f }; // centre + radius of the shadow; spin axis + how well fed; stars behind, -, -, -
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(1) var<uniform> h: H;
@group(0) @binding(2) var img: texture_2d<f32>;
@group(0) @binding(3) var smp: sampler;
struct V { @builtin(position) pos: vec4f, @location(0) d: vec3f };
const REACH = 30.0;
@vertex fn vs(@builtin(vertex_index) vi: u32) -> V {
  // a square around the region whose light is bent noticeably; the whole screen when we are inside it
  let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); let rs = h.c.w / 2.6; let D = length(h.c.xyz); let f = h.c.xyz / D; var o: V;
  if (D < REACH * rs * 1.3 || dot(f, F.fwd.xyz) < 0.35) { o.pos = vec4f(q, 0.0, 1.0); o.d = F.fwd.xyz + F.right.xyz * q.x * F.right.w + F.up.xyz * q.y * F.up.w; return o; }
  let x = normalize(cross(f, F.up.xyz)); let y = cross(x, f); let w = h.c.xyz + (x * q.x + y * q.y) * REACH * rs * 1.05; o.pos = F.viewProj * vec4f(w, 1.0); o.pos.z = 0.0; o.d = w; return o;
}
fn disc(p: vec3f, dir: vec3f, n: vec3f, e1: vec3f, e2: vec3f) -> vec4f {
  let r = length(p); if (r < 2.7 || r > 11.5) { return vec4f(0.0); } let a = atan2(dot(p, e2), dot(p, e1)); let w = 2.6 / pow(r, 1.5); let t = F.time * w * 0.9;
  let s = gnoise(vec3f(cos(a - t) * r * 0.55, sin(a - t) * r * 0.55, r * 1.9)).w * 0.6 + gnoise(vec3f(cos(a - t) * r * 1.6, sin(a - t) * r * 1.6, r * 5.0)).w * 0.4; let bands = 0.62 + 0.75 * s;
  let v = cross(n, p / r) * 0.42 / sqrt(r / 3.0); let beam = pow(1.0 / max(1.0 + dot(v, dir), 0.35), 3.0); // the side that turns towards us is brighter
  let hot = pow(3.0 / r, 1.5); let hue = mix(vec3f(1.0, 0.34, 0.10), vec3f(1.0, 0.86, 0.72), smoothstep(0.12, 0.85, hot)); let edge = smoothstep(2.7, 3.3, r) * smoothstep(11.5, 6.0, r);
  return vec4f(hue * (hot * 5.0 + 0.35) * bands * beam, 0.85 * clamp(bands, 0.0, 1.0)) * edge * h.n.w;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let rs = h.c.w / 2.6; let d0 = normalize(v.d); let C = h.c.xyz / rs; let tc = dot(C, d0); let bv = d0 * tc - C; let b = length(bv); let uv0 = v.pos.xy * F.viewport.zw; if (tc <= 0.0 || b > REACH) { return textureSampleLevel(img, smp, uv0, 0.0); }
  let n = normalize(h.n.xyz); let e1 = normalize(cross(n, vec3f(0.31, 0.77, 0.55))); let e2 = cross(n, e1); var glow = vec4f(0.0); var d = d0; var dark = 0.0; let R0 = 13.0;
  if (b < R0) { // follow the light: photons near a mass turn as if pulled by 3/2 h^2 / r^4
    let enter = sqrt(R0 * R0 - b * b); let start = max(tc - enter, 0.0); var p = d0 * start - C; let L = cross(p, d); let h2 = dot(L, L); var side = dot(p, n);
    for (var i = 0; i < 90; i++) {
      let r = length(p); if (r < 1.02) { dark = 1.0; break; } if (r > R0 * 1.02 && dot(p, d) > 0.0) { break; } let s = clamp(0.13 * r, 0.05, 1.1); d = d - p * (1.5 * h2 / (r * r * r * r * r)) * s; let q = p + d * s; let now = dot(q, n);
      if (side * now < 0.0) { let x = mix(p, q, side / (side - now)); let e = disc(x, normalize(d), n, e1, e2); glow = vec4f(glow.rgb + e.rgb * (1.0 - glow.a), glow.a + e.a * (1.0 - glow.a)); } side = now; p = q;
    }
    d = normalize(d);
  } else { d = normalize(d0 - (bv / b) * (2.0 / b) * smoothstep(REACH, 14.0, b)); }
  var bg = vec3f(0.0); if (dark < 0.5) { let z = dot(d, F.fwd.xyz); let s = vec2f(dot(d, F.right.xyz) / F.right.w, dot(d, F.up.xyz) / F.up.w) / max(z, 1e-3); let uv = vec2f(s.x * 0.5 + 0.5, 0.5 - s.y * 0.5); let inside = step(0.0, z) * smoothstep(-0.02, 0.0, uv.x) * smoothstep(1.02, 1.0, uv.x) * smoothstep(-0.02, 0.0, uv.y) * smoothstep(1.02, 1.0, uv.y); bg = textureSampleLevel(img, smp, uv, 0.0).rgb * inside; }
  // light that circled the hole before it left: a thin ring that is always there, so the hole can be found in the dark
  let ring = exp(-pow((b - 2.66) / 0.055, 2.0)) * (0.16 + 1.5 * h.n.w) + exp(-pow((b - 2.8) / 0.40, 2.0)) * 0.035;
  return vec4f(bg * (1.0 - glow.a) + (glow.rgb + vec3f(1.0, 0.80, 0.58) * ring) * F.exposure, 1.0);
}
`,ap=class{r;holes=[];pipe;u=[];copy;groups=[];static pipelineCount=1;constructor(e){this.r=e}async compile(e){let t=this.r.dev,r=t.createShaderModule({label:`lens`,code:ip});this.pipe=await t.createRenderPipelineAsync({label:`lens`,layout:`auto`,vertex:{module:r},fragment:{module:r,targets:[{format:gt}]},primitive:{topology:`triangle-strip`}}),e(),this.u=[0,1,2].map(()=>t.createBuffer({size:48,usage:n.UNIFORM|n.COPY_DST})),this.r.hookPost(e=>this.apply(e))}apply(e){if(!this.holes.length)return;let t=this.r,n=t.dev,r=t.hdr;this.copy&&this.copy.width===r.width&&this.copy.height===r.height||(this.copy?.destroy(),this.copy=n.createTexture({size:[r.width,r.height],format:gt,usage:6}),this.groups=this.u.map(e=>n.createBindGroup({layout:this.pipe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:t.frameBuf}},{binding:1,resource:{buffer:e}},{binding:2,resource:this.copy.createView()},{binding:3,resource:t.linearClamp}]}))),this.holes.sort((e,t)=>Math.hypot(...t.at)-Math.hypot(...e.at)).slice(0,3).forEach((t,i)=>{n.queue.writeBuffer(this.u[i],0,new Float32Array([...t.at,t.r,...t.axis,t.fed,0,0,0,0])),e.copyTextureToTexture({texture:r},{texture:this.copy},[r.width,r.height]);let a=e.beginRenderPass({label:`lens`,colorAttachments:[{view:r.createView(),loadOp:`load`,storeOp:`store`}]});a.setPipeline(this.pipe),a.setBindGroup(0,this.groups[i]),a.draw(4),a.end()})}},op=gc/U,sp=4,cp=`
struct PF { q: vec4f, off: vec3f, k: f32, v: vec3f, warm: f32, on: vec4f };
struct Info { tint: vec3f, seed: f32, dye: vec3f, R: f32 };
struct MU { L: vec4f, Lc: vec4f, glow: vec4f, glowC: vec4f, base: u32, per: u32, n: u32, shades: u32, grain: f32, sink: f32, dots: f32, pad: f32, plane: vec4f, sh: array<vec4f, 12>, home: vec4f };
fn qrot_(q: vec4f, v: vec3f) -> vec3f { let t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
// What the eye sees is the outermost skin of the melt, which is always cooler than the bulk a particle stands for.
// Boiling rock takes up most of the energy of an impact, so the visible temperature levels off.
fn shown(T: f32) -> f32 { return min(T, 1.25) + 1.95 * (1.0 - exp(-max(T - 1.25, 0.0) / 3.8)) + log(max(T, 6.0) / 6.0); }
`,lp=`
@group(1) @binding(0) var<uniform> U: MU;
@group(1) @binding(1) var<storage, read> roots: array<PF>;
@group(1) @binding(2) var<storage, read> info: array<Info>;
@group(1) @binding(3) var<storage, read> pos: array<vec4f>;
@group(1) @binding(4) var<storage, read> vel: array<vec4f>;
@group(1) @binding(5) var<storage, read> mat: array<vec4u>;
@group(1) @binding(6) var<storage, read> surf: array<vec4f>;
@group(1) @binding(7) var<storage, read> refp: array<vec4u>;
@group(1) @binding(8) var<storage, read> list: array<u32>;
@group(1) @binding(9) var<storage, read> kin: array<vec4u>;
@group(1) @binding(10) var<storage, read> names: array<u32>;
const CV = array<f32, 5>(1.1, 0.6, 2.4, 11.0, 1.1);
`,up=cp+`
struct C { lo: u32, hi: u32, cap: u32, base: u32, per: vec4u, plane: vec4f };
@group(0) @binding(0) var<uniform> U: C;
@group(0) @binding(1) var<storage, read> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read> surf: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> list: array<u32>;
@group(0) @binding(4) var<storage, read_write> count: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read> roots: array<PF>;
@group(0) @binding(6) var<storage, read> veil: array<u32>;
@group(0) @binding(7) var<storage, read> kin: array<vec4u>;
@group(0) @binding(8) var<storage, read> vel: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = U.lo + g.x; if (i >= U.hi || pos[i].w <= 0.0 || roots[U.base + (i >> 11u)].on.x < 0.5) { return; }
  // opened for a look inside: what lies beyond the plane is left out, and what the plane passes through shows its cross-section
  let f = roots[U.base + (i >> 11u)]; if (f.on.z > 0.5) {
    let d = dot(f.off + qrot_(f.q, pos[i].xyz) * f.k, U.plane.xyz) - U.plane.w; let s = vel[i].w / 2.25 * f.k;
    if (abs(d) < s * 1.15 && surf[i].w > 0.10) { let k = atomicAdd(&count[1], 1u); if (k < U.cap) { list[k] = i | 0x80000000u; } }
    if (d > -s * 0.35) { return; }
  }
  let c = veil[i]; if ((c & 0xFFFFu) > 0u && c < 65536u) { return; } // nothing but whole skin above it
  let s = surf[i]; let n = length(s.xyz); let many = kin[i].x == 0xFFFFFFFFu || kin[i].w > 11u; // a handful of particles is rubble, not a surface
  if (s.w > 0.40 && n > 0.17 && many) { let k = atomicAdd(&count[1], 1u); if (k < U.cap) { list[k] = i; } }
  if (s.w < 0.60 || !many) { let k = atomicAdd(&count[5], U.per.x) / U.per.x; if (k < U.cap) { list[U.cap + k] = i; } }
}
`,dp=R+cp+_s+lp+`
@group(0) @binding(0) var<uniform> F: Frame;
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) n: vec3f, @location(2) x: vec3f, @location(3) @interpolate(flat) a: vec4f, @location(4) @interpolate(flat) t: vec4f, @location(5) @interpolate(flat) z: vec4f };
// Every open particle paints a soft disc that faces the viewer; many of them overlap in each pixel and average out into a surface.
fn vert(vi: u32, ii: u32, size: f32) -> V {
  let entry = list[ii]; let i = entry & 0x7FFFFFFFu; let f = roots[U.base + (i >> 11u)]; let p = pos[i]; let s = vel[i].w / 2.25 * f.k; let sf = surf[i]; var c = f.off + qrot_(f.q, p.xyz) * f.k; let view = normalize(c);
  var n = qrot_(f.q, sf.xyz); let nl = length(n); n = n / max(nl, 1e-6); let m = mat[i]; let id = m.w & 7u; let tag = refp[i]; let inf = info[tagSlot(tag.w)]; c += n * (s * 0.30 * smoothstep(0.1, 0.5, nl));
  let u = normalize(cross(view, F.up.xyz)); let v = cross(u, view); let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); let near = length(c) * F.fwd.w; let r = s * size * smoothstep(0.36, 0.55, sf.w) * select(1.0, smoothstep(0.52, 0.92, sf.w), size < 1.0) * f.on.y * smoothstep(420.0, 240.0, s / near); let w = c + (u * q.x + v * q.y) * r;
  var o: V; o.q = q; o.n = n * min(nl * 2.0, 1.0); o.x = bitcast<vec3f>(tag.xyz) / inf.R; o.a = vec4f(shown(bitcast<f32>(m.z) / CV[id] * f.warm), select(0.0, 1.0, id == 1u || id == 3u), select(0.0, 1.0, id == 2u || id == 3u), 0.0); o.t = vec4f(inf.tint, inf.seed);
  // how the depth changes across the disc if the surface lies along the normal, held in bounds near the silhouette
  if (entry > 0x7FFFFFFFu) { // the disc in which the plane cuts this particle
    let N = U.plane.xyz; let d = dot(c, N) - U.plane.w; let R0 = s * select(1.95, 1.25, size < 1.0); let a = normalize(cross(N, vec3f(0.31, 0.77, 0.55))); let b = cross(N, a); let rr = sqrt(max(R0 * R0 - d * d, 0.0)); let P = c - N * d + (a * q.x + b * q.y) * rr; let far = d / R0;
    o.n = N; o.a.w = 1.0; o.z = vec4f(0.0, 0.0, 0.0, s * 1.6 / max(1.0 - far * far, 0.08)); o.pos = F.viewProj * vec4f(P, 1.0); return o;
  }
  let nv = max(-dot(n, view), 0.35); let g = vec2f(dot(n, u), dot(n, v)) / nv; o.z = vec4f(clamp(g, vec2f(-1.6), vec2f(1.6)) * r, dot(view, F.fwd.xyz), r); o.pos = F.viewProj * vec4f(w, 1.0); return o;
}
@vertex fn vsDepth(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V { return vert(vi, ii, 0.92); }
@fragment fn fsDepth(v: V) { if (dot(v.q, v.q) > 1.0) { discard; } }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V { return vert(vi, ii, 1.95); }
struct O { @location(0) a: vec4f, @location(1) b: vec4f, @location(2) c: vec4f, @location(3) d: vec4f };
@group(2) @binding(0) var front: texture_depth_2d;
@fragment fn fs(v: V) -> O {
  let r = dot(v.q, v.q); let f0 = textureLoad(front, vec2i(v.pos.xy), 0); if (r > 1.0 || f0 <= 0.0) { discard; } let z0 = 1e-5 / f0; let z = 1e-5 / v.pos.z + dot(v.q, v.z.xy) * v.z.z; let rel = (z - z0) / v.z.w; // in disc radii behind the nearest particle
  // the share of a disc falls exponentially with depth: normalised, the result does not depend on z0, so it has no seams
  if (rel > 1.6) { discard; } let g = exp(-4.2 * r) - 0.015; let w = g * exp(-4.0 * max(rel, -0.7)); if (w <= 0.0) { discard; }
  var o: O; o.a = vec4f(v.n, 1.0) * w; o.b = vec4f(v.x, (z / z0 - 1.0) * 64.0) * w; o.c = vec4f(v.a.xyz * w, g); o.d = vec4f(v.t.rgb, dot(v.x, v.x)) * w; return o;
}
`,fp=R+de+pe+cp+dt+`
@group(0) @binding(0) var<uniform> F: Frame;
@group(1) @binding(0) var<uniform> U: MU;
@group(1) @binding(1) var tA: texture_2d<f32>;
@group(1) @binding(2) var tB: texture_2d<f32>;
@group(1) @binding(3) var tC: texture_2d<f32>;
@group(1) @binding(4) var tD: texture_2d<f32>;
@group(1) @binding(5) var front: texture_depth_2d;
struct V { @builtin(position) pos: vec4f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V { var o: V; o.pos = vec4f(vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.5, 1.0); return o; }
struct O { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
fn blocked(P: vec3f, L: vec3f, ang: f32) -> f32 { var v = 1.0; for (var k = 0u; k < U.shades; k++) { let s = U.sh[k]; let d = s.xyz - P; let t = dot(d, L); if (t <= 0.0) { continue; } let l = length(d - L * t); let w = max(t * ang, s.w * 0.02); v = min(v, smoothstep(s.w - w, s.w + w, l)); } return v; }
fn ramp(t: f32, a: vec3f, b: vec3f, c: vec3f, d: vec3f, e: vec3f) -> vec3f { return mix(mix(mix(mix(a, b, smoothstep(0.25, 1.1, t)), c, smoothstep(1.0, 1.75, t)), d, smoothstep(1.7, 2.35, t)), e, smoothstep(2.3, 3.1, t)); }
/** The inside, legible at a glance: material by hue, temperature by how brightly it glows. m: temperature, iron or gas, ice or gas. */
fn section(m: vec3f, X: vec3f) -> vec3f {
  let iron = smoothstep(0.38, 0.62, m.y) * (1.0 - smoothstep(0.38, 0.62, m.z)); let gas = smoothstep(0.38, 0.62, min(m.y, m.z)); let ice = smoothstep(0.38, 0.62, m.z) * (1.0 - smoothstep(0.38, 0.62, m.y)); let g = 1.0 + 0.16 * gnoise(X * 17.0).w + 0.10 * gnoise(X * 43.0).w; let t = m.x * (1.0 + 0.05 * gnoise(X * 9.0).w);
  var col = ramp(t, vec3f(0.055, 0.045, 0.040), vec3f(0.17, 0.055, 0.025), vec3f(0.42, 0.095, 0.022), vec3f(0.70, 0.215, 0.040), vec3f(0.92, 0.42, 0.11));
  col = mix(col, ramp(t, vec3f(0.10, 0.105, 0.115), vec3f(0.34, 0.19, 0.12), vec3f(0.72, 0.40, 0.17), vec3f(1.0, 0.66, 0.30), vec3f(1.15, 0.92, 0.62)), iron); col = mix(col, ramp(t, vec3f(0.36, 0.47, 0.56), vec3f(0.30, 0.55, 0.72), vec3f(0.62, 0.62, 0.60), vec3f(0.80, 0.50, 0.28), vec3f(0.95, 0.55, 0.22)), ice); col = mix(col, ramp((t - 0.85) * 1.15, vec3f(0.30, 0.23, 0.17), vec3f(0.42, 0.27, 0.16), vec3f(0.62, 0.32, 0.12), vec3f(0.85, 0.45, 0.13), vec3f(1.0, 0.68, 0.30)), gas);
  let seam = 1.0 - smoothstep(0.0, 0.42, abs(m.y - 0.5)) ; return col * g * (1.0 + 0.35 * seam * (1.0 - gas)) * 0.85;
}
@fragment fn fs(v: V) -> O {
  let p = vec2i(v.pos.xy); let a = textureLoad(tA, p, 0); let c0 = textureLoad(tC, p, 0); if (c0.w < 0.36 || a.w <= 1e-4) { discard; } let iw = 1.0 / a.w; let b = textureLoad(tB, p, 0) * iw; let c = c0 * iw; let d = textureLoad(tD, p, 0) * iw;
  var o: O; let z0 = 1e-5 / max(textureLoad(front, p, 0), 1e-20); let zl = max(z0 * (1.0 + b.w / 64.0), 1e-5); o.z = 1e-5 / (zl + U.sink); // a little behind, so that whole skin always wins
  let ndc = (v.pos.xy * F.viewport.zw * 2.0 - 1.0) * vec2f(1.0, -1.0); let ray = F.fwd.xyz + F.right.xyz * ndc.x * F.right.w + F.up.xyz * ndc.y * F.up.w; let P = ray * zl; let V = normalize(-P);
  var N = a.xyz * iw; let nl0 = length(N); N = normalize(N + V * (0.02 + 0.5 * smoothstep(0.35, 0.05, nl0)));
  // the coordinate the matter had in its old body: texture sticks to the rock as it flows. Its screen derivatives give the bump.
  let X = b.xyz; let R = textureLoad(tB, p + vec2i(1, 0), 0); let Rw = textureLoad(tA, p + vec2i(1, 0), 0).w; let D = textureLoad(tB, p + vec2i(0, 1), 0); let Dw = textureLoad(tA, p + vec2i(0, 1), 0).w;
  var dx = R.xyz / max(Rw, 1e-4) - X; var dy = D.xyz / max(Dw, 1e-4) - X; let px = clamp(max(length(dx), length(dy)), 1e-4, 0.05); let ok = step(1e-3, Rw) * step(1e-3, Dw) * step(length(dx) + length(dy), 0.12);
  let id = select(0u, 1u, c.y > 0.5) + select(0u, 2u, c.z > 0.5); // rock, iron, ice, gas
  if (U.plane.w > -1e29 && abs(dot(P, U.plane.xyz) - U.plane.w) < U.home.w * 0.004) { o.z = 1e-5 / zl; o.c = vec4f(section(c.xyz, X), 1.0) * smoothstep(0.36, 0.55, c0.w); return o; }
  let mess = smoothstep(0.055, 0.14, sqrt(max(d.w - dot(X, X), 0.0)));
  // stirred-up melt has lost its old pattern; it boils in cells of its own instead of glowing evenly
  var T = max(c.x, 0.0); if (T > 1.9 && id != 3u) { // what is white-hot rolls and churns: bright cells, darker seams of vapour between them
    let q = seethe((P - U.home.xyz) / max(U.home.w, 1e-6) * 0.62 + X * 0.10, 0.006, F.time * 0.8); T *= 1.0 + smoothstep(1.9, 3.0, T) * (0.36 * q.x - 0.20 * q.y); }
  if (T > 1.1) { let q = (P - U.home.xyz) / max(U.home.w, 1e-6); let b = gnoise(q * 6.5 + vec3f(0.0, 0.0, F.time * 0.06)); let boil = gnoise(q * 15.0 + b.xyz * 0.25 - vec3f(F.time * 0.09, 0.0, 0.0)).w * 0.6 + b.w * 0.55; T *= 1.0 + boil * smoothstep(1.1, 2.0, T) * (0.10 + 0.24 * mess); } let m = matterLook(id, T, X * 1.6, mix(px * 1.6, 0.09, mess), 0.0); let foot = zl * F.fwd.w;
  var glow = m.emit; var soot = 1.0; if (id == 3u) { let q = seethe(X * (1.0 + 0.15 * mess), mix(px, 0.02, mess), F.time); let f = smoothstep(0.7, 2.0, T * (1.0 + 0.30 * q.x)); let veil = q.y * (1.0 - 0.75 * smoothstep(1.8, 4.0, T)); glow = blackbody(min(T, 6.0) * 0.60 * (1.0 + 0.30 * q.x)) * f * (1.0 - 0.86 * veil); soot = (0.80 + 0.55 * q.x) * mix(1.0, 0.55, veil); }
  let g = vec2f(dot(m.grad, dx), dot(m.grad, dy)) * 1.6 * ok / foot; let bump = F.right.xyz * g.x - F.up.xyz * g.y; N = normalize(N - (bump - N * dot(bump, N)) * 0.9 / (1.0 + 0.7 * length(bump)));
  var alb = m.albedo * mix(vec3f(1.0), d.rgb, 0.75); if (id == 3u) { alb = vec3f(0.40, 0.31, 0.25) * min(d.rgb, vec3f(1.3)) * max(soot, 0.1); } let L = U.L.xyz; let nl = max(dot(N, L), 0.0); let vis = blocked(P, L, U.L.w); let nv = max(dot(N, V), 0.0);
  let H = normalize(V + L); let sp = m.f0 * pow(max(dot(N, H), 0.0), 2.0 / max(m.rough * m.rough * m.rough * m.rough, 0.004)) * (1.0 - m.rough) * 6.0;
  if (id == 3u && d.g > 4.0) { let q = seethe((P - U.home.xyz) / max(U.home.w, 1e-6) * 0.35 + X * 0.2, 0.012, F.time * 2.0); let h = clamp((0.46 + (T - 2.6) * 0.24) * (1.0 + 0.55 * q.x), 0.0, 1.25); let tone = d.rgb / d.g; glow = mix(vec3f(0.62, 0.13, 0.02), vec3f(1.0, 0.50, 0.17), smoothstep(0.05, 0.55, h)); glow = mix(glow, vec3f(1.18, 0.98, 0.74), smoothstep(0.55, 1.15, h)) * tone * tone * (0.12 + 1.0 * h * h) * 24.0 * (1.0 - 0.60 * q.y) * mix(0.35, 1.0, nv); } // gas of a star shines as the star does
  var col = glow + U.Lc.rgb * vis * (alb * nl + sp * step(0.0, dot(N, L)));
  let G = U.glow.xyz - P; let gd = max(dot(G, G), U.glow.w * U.glow.w * 0.05); col += alb * U.glowC.rgb * max(dot(N, normalize(G)) * 0.8 + 0.2, 0.0) * U.glow.w * U.glow.w / gd;
  col += alb * (0.0035 + 0.008 * pow(1.0 - nv, 2.0)) * vec3f(0.80, 0.92, 1.18) * F.misc.w + alb * U.Lc.w * 0.35;
  let cover = smoothstep(0.36, 0.72, c0.w); o.c = vec4f(col * F.exposure, 1.0) * cover; return o;
}
`,pp=R+de+pe+cp+_s+lp+`
@group(0) @binding(0) var<uniform> F: Frame;
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec4f, @location(2) @interpolate(flat) e: vec4f, @location(3) @interpolate(flat) L: vec4f };
fn blocked(P: vec3f, L: vec3f) -> f32 { var v = 1.0; for (var k = 0u; k < U.shades; k++) { let s = U.sh[k]; let d = s.xyz - P; let t = dot(d, L); if (t <= 0.0) { continue; } let l = length(d - L * t); v = min(v, smoothstep(s.w * 0.94, s.w * 1.03, l)); } return v; }
fn ball(a: u32) -> vec3f { let z = rnd(a) * 2.0 - 1.0; let t = rnd(a + 1u) * 6.2831853; let r = sqrt(1.0 - z * z); return vec3f(r * cos(t), r * sin(t), z) * pow(rnd(a + 2u), 0.42); }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let i = list[LISTCAPu + ii / U.per]; let g = ii % U.per; let f = roots[U.base + (i >> 11u)]; let p = pos[i]; let vl = vel[i]; let sf = surf[i]; let s = vl.w / 2.25; let tag = refp[i].w; let h = tag * 31u + g * 977u; let id = mat[i].w & 7u; let k = kin[i];
  let few = k.x != 0xFFFFFFFFu && k.w <= 11u; let open = select(1.0 - smoothstep(0.46, 0.60, sf.w), 1.0, few); let T0 = shown(bitcast<f32>(mat[i].z) / CV[id] * f.warm); var o: V; var off = vec3f(0.0); var got = 0u; var far = 0.0;
  // grains lie in the room between a particle and its companions, so spray reads as streams and sheets instead of puffs
  for (var c = 0u; c < 3u; c++) { if (k[c] == 0xFFFFFFFFu) { continue; } let e = names[k[c]]; if ((e >> 31u) != select(0u, 1u, U.base > 0u)) { continue; } let j = e & 0x7FFFFFFFu; if (pos[j].w <= 0.0) { continue; } let d = pos[j].xyz - p.xyz; let l = length(d); if (l > 3.2 * s) { continue; } off += d * rnd(h + 11u + c) * 0.62; got += 1u; far = max(far, l); }
  let dv = vl.xyz - f.v; let speed = length(dv); let along = dv / max(speed, 1e-6); let lone = 1.0 - f32(got) / 3.0;
  off += ball(h) * s * mix(0.42, 2.1, lone * lone) + along * (rnd(h + 5u) - 0.5) * s * mix(0.4, 5.0, lone * lone);
  let a = rnd(h + 3u);
  let block = g == 0u && few; if (block) { off = vec3f(0.0); }
  var r = s * U.grain * (0.014 + 0.11 * pow(a, 10.0)) * f.k; if (block) { r = s * (0.20 + 0.26 * a) * smoothstep(0.30, 0.40, sf.w) * f.k; } var alpha = open * mix(1.0, step(rnd(h + 13u), 0.45), select(lone, 0.0, block)); let P = f.off + qrot_(f.q, p.xyz + off) * f.k; let zl = max(dot(P, F.fwd.xyz), 1e-5); let foot = zl * F.fwd.w; alpha *= f.on.y * smoothstep(260.0, 120.0, r / foot); let least = 0.62 * foot; if (r < least) { alpha *= clamp(r / least, 0.12, 1.0); r = least; }
  let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); let sq = 1.0 + 0.5 * (rnd(h + 8u) - 0.5); let an = rnd(h + 9u) * 6.28; let qq = vec2f(q.x * cos(an) * sq - q.y * sin(an), q.x * sin(an) * sq + q.y * cos(an));
  o.pos = F.viewProj * vec4f(P + (F.right.xyz * qq.x + F.up.xyz * qq.y) * (r + 0.6 * foot), 1.0); if (alpha <= 0.004) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  o.q = q * (r + 0.6 * foot) / r; let T = T0 * (0.62 + 0.55 * rnd(h + 4u)) * (1.0 - 0.35 * smoothstep(0.75, 1.0, a)); let inf = info[tagSlot(tag)];
  let rock = select(select(vec3f(0.24, 0.205, 0.175), vec3f(0.80, 0.86, 0.90), id == 2u), vec3f(0.34, 0.31, 0.29), id == 1u) * mix(vec3f(1.0), min(inf.tint, vec3f(1.7)), 0.75) * (0.6 + 0.8 * rnd(h + 6u));
  let vis = blocked(P, U.L.xyz); o.L = vec4f(dot(U.L.xyz, F.right.xyz), dot(U.L.xyz, F.up.xyz), -dot(U.L.xyz, F.fwd.xyz), select(0.0, 1.0 + rnd(h + 21u) * 40.0, block && r > 1.5 * foot)); let G = U.glow.xyz - P; let lit = U.glowC.rgb * U.glow.w * U.glow.w / max(dot(G, G), U.glow.w * U.glow.w * 0.1);
  o.c = vec4f(rock, vis); var fire = blackbody(min(T, 7.0)) * 1.25; if (id == 3u && inf.tint.g > 4.0) { fire = mix(vec3f(1.0, 0.36, 0.09), vec3f(1.1, 0.80, 0.52), smoothstep(1.2, 4.2, T)) * inf.tint / inf.tint.g * 13.0; }
  o.e = vec4f(fire + rock * lit * 0.6 + rock * U.Lc.w * 0.3, alpha); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  var r2 = dot(v.q, v.q); var n = vec3f(v.q, sqrt(max(1.0 - r2, 0.0))); var a = smoothstep(1.35, 0.60, sqrt(r2)) * v.e.a; var e = v.e.rgb;
  if (v.L.w > 0.5) { // a block large enough to have a shape
    let an = atan2(v.q.y, v.q.x); let edge = 0.86 + 0.10 * sin(an * 3.0 + v.L.w) + 0.07 * sin(an * 5.0 + v.L.w * 2.3) + 0.04 * sin(an * 9.0 + v.L.w * 5.1); a = smoothstep(edge, edge - 0.16, sqrt(r2)) * v.e.a;
    let g = gnoise(vec3f(v.q * 1.5, v.L.w)) + 0.5 * gnoise(vec3f(v.q * 3.7, v.L.w * 1.9)); n += vec3f(g.xy * 0.45, 0.0); e *= 0.45 + 0.9 * smoothstep(-0.15, 0.45, g.w);
  }
  let nl = max(dot(normalize(n), v.L.xyz), 0.0); let c = e + v.c.rgb * U.Lc.rgb * v.c.w * (nl * 0.9 + 0.05); return vec4f(c * F.exposure, 1.0) * a;
}
`,mp=R+cp+_s+lp+`
@group(0) @binding(0) var<uniform> F: Frame;
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec3f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let f = roots[U.base + (i >> 11u)]; let p = pos[i]; var o: V; if (p.w <= 0.0 || f.on.x < 0.5) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); return o; }
  let P = f.off + qrot_(f.q, p.xyz) * f.k; let s = vel[i].w / 2.25 * f.k; let zl = max(dot(P, F.fwd.xyz), 1e-5); let r = clamp(s * 0.30, 0.9 * zl * F.fwd.w, 5.0 * zl * F.fwd.w); let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0);
  o.pos = F.viewProj * vec4f(P + (F.right.xyz * q.x + F.up.xyz * q.y) * r, 1.0); o.q = q;
  // shaded with the outward direction the solver itself has for this particle, so that holes, trenches and halves can be told apart
  let sn = qrot_(f.q, surf[i].xyz); let sl = length(sn); let L = normalize(F.up.xyz * 0.5 - F.right.xyz * 0.55 - F.fwd.xyz * 0.8); let lit = mix(0.60, 0.26 + 0.80 * max(dot(sn / max(sl, 1e-4), L), 0.0), smoothstep(0.2, 0.7, sl)); o.c = info[tagSlot(refp[i].w)].dye * mix(1.0, lit, smoothstep(0.25, 0.6, surf[i].w)); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { let r = dot(v.q, v.q); if (r > 1.0) { discard; } return vec4f(v.c * (1.0 - 0.45 * r), 1.0); }
`,hp=R+de+fe+pe+me+ft+he+dt+pt+mt+`
struct Sh { q: vec4f, off: vec3f, k: f32, grid: u32, body: u32, cuts: u32, side: u32, warm: f32, glow: f32, lumpy: f32, seed: f32, cut: array<vec4f, 2>, plane: vec4f };
@group(2) @binding(0) var<uniform> S: Sh;
@group(2) @binding(1) var<storage, read> sv: array<vec4f>;
struct V { @builtin(position) pos: vec4f, @location(0) P: vec3f, @location(1) X: vec3f, @location(2) N: vec3f, @location(3) E: vec3f, @location(4) k: vec3f };
fn lump(X: vec3f, seed: f32, amount: f32) -> f32 {
  let p = X * 1.35 + seed * 5.7; let a = gnoise(p).w * 0.62 + gnoise(p * 2.3 + 4.0).w * 0.30 + gnoise(p * 5.1 + 9.0).w * 0.11; let c = cells(X * 1.9 + seed * 3.1); return amount * (a * 0.55 - 0.32 * pow(max(0.0, 1.0 - c.x * 1.5), 2.0));
}
fn high(X: vec3f, B: Body) -> f32 { if (B.ids.w >= 2u) { return textureSampleLevel(tH, smp, uvOf(X), 1.0).r * 0.001 * B.shape.w; } return lump(X, B.tint.w, B.shape.w); }
@vertex fn vs(@builtin(vertex_index) vi: u32) -> V {
  let B = bodies[S.body]; let w = S.grid + 1u; let r = vi % (w * w); let X = gridDir(vi / (w * w), r % w, r / w, S.grid); let a = sv[vi * 4u]; let b = sv[vi * 4u + 1u]; let c = sv[vi * 4u + 2u]; let d = sv[vi * 4u + 3u];
  var p = a.xyz; var N = b.xyz; let E = normalize(c.xyz - N * dot(c.xyz, N));
  if (B.shape.w > 0.0) { // small bodies keep their irregular outline: relief stands on the fitted surface
    let h = high(X, B); p += d.xyz * h; let t = normalize(vec3f(-X.y, X.x, 0.0) + vec3f(1e-5, 0.0, 0.0)); let u = cross(X, t); let e = 0.014; let gx = (high(normalize(X + t * e), B) - h) / e; let gy = (high(normalize(X + u * e), B) - h) / e; N = normalize(N - (E * gx + cross(N, E) * gy) / (1.0 + h));
  }
  var o: V; let W = S.off + qrot(S.q, p) * S.k; o.P = (W - B.center) / B.R; o.X = X; o.N = qrot(S.q, N); o.E = qrot(S.q, E); let T = b.w * S.warm; o.k = vec3f(a.w, min(T, 1.25) + 1.95 * (1.0 - exp(-max(T - 1.25, 0.0) / 3.8)) + log(max(T, 6.0) / 6.0), c.w); o.pos = F.viewProj * vec4f(W, 1.0); if (a.w >= 1.0) { o.k.x = 1.2; } return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  var B = bodies[S.body]; let X = normalize(v.X); let dx = dpdx(v.X); let dy = dpdy(v.X); for (var c = 0u; c < S.cuts; c++) { let s = dot(X, S.cut[c].xyz) - S.cut[c].w; if ((s > 0.0) != (((S.side >> c) & 1u) == 1u)) { discard; } }
  let W = B.center + v.P * B.R; if (S.plane.w > -1e29 && dot(W, S.plane.xyz) > S.plane.w) { discard; }
  if (max(length(dpdx(v.P)) / max(length(dx), 1e-7), length(dpdy(v.P)) / max(length(dy), 1e-7)) > 5.0 * S.lumpy) { discard; } // a scrap drawn out between pieces that part
  let n = 0.5 + 0.42 * gnoise(X * 31.0).w + 0.20 * gnoise(X * 83.0).w; let edge = 0.12 + 0.76 * clamp(n, 0.0, 1.0) - v.k.x; if (edge < 0.0) { discard; }
  let N0 = normalize(v.N); let Ew = normalize(v.E - N0 * dot(v.E, N0)); let g = geoOf(X, dx, dy, 0.0); let M = mat3x3f(Ew, cross(N0, Ew), N0) * transpose(mat3x3f(g.E, g.Nn, X));
  B.state.x = v.k.y; B.state.z = max(B.state.z, v.k.y); B.atmo.w = v.k.z; var col = shadeBody(B, v.P, X, N0, normalize(-W), g, M);
  let hot = smoothstep(0.16, 0.0, edge) * step(0.02, v.k.x); col += blackbody(max(v.k.y, 1.2) * 1.15) * hot * 0.8; return vec4f(col * F.exposure, 1.0);
}
`,gp=R+de+fe+me+`
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(1) var<storage, read> bodies: array<Body>;
struct Sh { q: vec4f, off: vec3f, k: f32, grid: u32, body: u32, cuts: u32, side: u32, warm: f32, R: f32, lumpy: f32, seed: f32, cut: array<vec4f, 2>, plane: vec4f };
@group(1) @binding(0) var<uniform> S: Sh;
@group(1) @binding(1) var<storage, read> sv: array<vec4f>;
struct V { @builtin(position) pos: vec4f, @location(0) W: vec3f, @location(1) C: vec3f, @location(2) X: vec3f, @location(3) k: vec2f };
@vertex fn vs(@builtin(vertex_index) vi: u32) -> V {
  let B = bodies[S.body]; let a = atmoOf(u32(B.atmo.x)); let p = sv[vi * 4u]; let n = sv[vi * 4u + 1u]; let R = S.R * S.k; let N = qrot(S.q, n.xyz); let G = S.off + qrot(S.q, p.xyz) * S.k; let w = S.grid + 1u; let r = vi % (w * w);
  var o: V; o.X = gridDir(vi / (w * w), r % w, r / w, S.grid); o.C = G - N * R; o.W = G + N * (R * ((a.top - 1.0) * B.atmo.y + 0.0015)); o.k = vec2f(p.w, max(sv[vi * 4u + 2u].w, smoothstep(0.6, 1.2, n.w))); o.pos = F.viewProj * vec4f(o.W, 1.0); return o;
}
struct Out { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
@fragment fn fs(v: V) -> Out {
  let B = bodies[S.body]; var a = atmoOf(u32(B.atmo.x)); let st = B.atmo.y; a.Hr *= st; a.Hm *= st; a.top = 1.0 + (a.top - 1.0) * st; a.ray /= st; a.mie /= st; a.absorb /= st;
  let X = normalize(v.X); for (var c = 0u; c < S.cuts; c++) { let s = dot(X, S.cut[c].xyz) - S.cut[c].w; if ((s > 0.0) != (((S.side >> c) & 1u) == 1u)) { discard; } } if (S.plane.w > -1e29 && dot(v.W, S.plane.xyz) > S.plane.w) { discard; }
  let R = S.R * S.k; let o = -v.C / R; let d = normalize(v.W); let b = dot(o, d); let q = b * b - dot(o, o) + 1.0; var tg = -1.0; if (q > 0.0) { let t = -b - sqrt(q); if (t > 0.0) { tg = t; } }
  let bt = b * b - dot(o, o) + a.top * a.top; let entry = max(0.0, -b - sqrt(max(bt, 0.0))) * R; var out: Out; out.z = clamp(1e-5 / max(entry * dot(d, F.fwd.xyz), 1e-5), 0.0, 1.0); var L = vec3f(0.0); var T = vec3f(1.0);
  for (var i = 0u; i < 2u; i++) { let Li = B.light[i]; if (i == 1u && dot(Li.color, vec3f(1.0)) <= 0.0) { continue; } var vis = 1.0; if (B.occ[0].w > 0.0) { vis = sphereShadow(B.occ[0].xyz - select(normalize(o + d * max(-b, 0.0)), o + d * tg, tg > 0.0), B.occ[0].w, Li.dir, Li.ang); } let r = scatter(a, o, d, tg, Li.dir, vis, 18, 0.5); L += r.L * Li.color; T = r.T; }
  if (a.night > 0.0 && B.atmo.z > 0.0 && tg < 0.0) { let p = o + d * max(-b, 0.0); let h = length(p) - 1.0; let sun = dot(normalize(p), B.light[0].dir); L += (vec3f(0.10, 0.22, 0.07) * exp(-pow((h - 0.0145) / 0.0016, 2.0)) + vec3f(0.10, 0.035, 0.03) * exp(-pow((h - 0.021) / 0.005, 2.0)) * 0.7) * 0.030 * smoothstep(0.05, -0.25, sun); }
  let keep = (1.0 - smoothstep(0.0, 0.35, v.k.x)) * (1.0 - 0.85 * smoothstep(0.1, 0.7, v.k.y)); out.c = vec4f(L * F.exposure * keep, mix(1.0, clamp(dot(T, vec3f(0.33, 0.34, 0.33)), 0.0, 1.0), keep)); return out;
}
`,_p=class{r;m;p={};k;lay={};roots;info;lists;counts;args;mu;cu;groups=[];cgroups=[];own=null;past=null;alt=null;acc=[];front;shade;frontG;w=0;h=0;cap;shells=[];shellU=new Map;on=[!1,!1];dots=!1;count=0;static pipelineCount=8;constructor(e,t){this.r=e,this.m=t;let r=e.dev;this.cap=Math.max(t.solver.capacity,128*U),this.roots=i(r,`frames`,(128+op)*64),this.info=i(r,`relicInfo`,2048),this.lists=[0,1].map(e=>i(r,`list${e}`,this.cap*8)),this.counts=[0,1].map(e=>i(r,`count${e}`,32)),this.args=[0,1].map(()=>r.createBuffer({size:32,usage:n.INDIRECT|n.COPY_DST})),this.mu=[0,1].map(()=>r.createBuffer({size:512,usage:n.UNIFORM|n.COPY_DST})),this.cu=[0,1].map(()=>r.createBuffer({size:48,usage:n.UNIFORM|n.COPY_DST}))}async compile(e){let t=this.r,n=t.dev,i=`read-only-storage`,a=(e,t)=>({binding:t,visibility:3,buffer:{type:e}}),o=String(this.cap);this.lay.part=n.createBindGroupLayout({entries:[a(`uniform`,0),...[1,2,3,4,5,6,7,8,9,10].map(e=>a(i,e))]}),this.lay.front=n.createBindGroupLayout({entries:[{binding:0,visibility:2,texture:{sampleType:`depth`}}]}),this.lay.shade=n.createBindGroupLayout({entries:[a(`uniform`,0),...[1,2,3,4].map(e=>({binding:e,visibility:2,texture:{sampleType:`unfilterable-float`}})),{binding:5,visibility:2,texture:{sampleType:`depth`}}]}),this.lay.skin=n.createBindGroupLayout({entries:[a(`uniform`,0),a(i,1)]}),this.k=new r(n,`classify`,up,`main`,[`u`,`r`,`r`,`w`,`w`,`r`,`r`,`r`,`r`]);let s=n.createShaderModule({label:`splat`,code:dp}),c={color:{srcFactor:`one`,dstFactor:`one`},alpha:{srcFactor:`one`,dstFactor:`one`}},l={color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`},alpha:{srcFactor:`zero`,dstFactor:`one`}},u={topology:`triangle-strip`},d=[this.k.compile().then(e),n.createRenderPipelineAsync({label:`splat-depth`,layout:n.createPipelineLayout({bindGroupLayouts:[t.soloLayout,this.lay.part]}),vertex:{module:s,entryPoint:`vsDepth`},fragment:{module:s,entryPoint:`fsDepth`,targets:[]},primitive:u,depthStencil:{format:`depth32float`,depthWriteEnabled:!0,depthCompare:`greater`}}).then(t=>{this.p.depth=t,e()}),n.createRenderPipelineAsync({label:`splat-acc`,layout:n.createPipelineLayout({bindGroupLayouts:[t.soloLayout,this.lay.part,this.lay.front]}),vertex:{module:s,entryPoint:`vs`},fragment:{module:s,entryPoint:`fs`,targets:Array.from({length:sp},()=>({format:`rgba16float`,blend:c}))},primitive:u}).then(t=>{this.p.acc=t,e()})],f=(n,r,i,a)=>d.push(t.pipeline(n,r,i,a).then(t=>{this.p[n]=t,e()}));f(`shade`,fp,[t.soloLayout,this.lay.shade],{write:!0,blend:l}),f(`grains`,pp.replace(`LISTCAP`,o),[t.soloLayout,this.lay.part],{blend:l,topology:`triangle-strip`}),f(`dots`,mp,[t.soloLayout,this.lay.part],{write:!0,topology:`triangle-strip`}),f(`skindraw`,hp,[t.frameLayout,t.texLayout,this.lay.skin],{write:!0,cull:`back`}),f(`airskin`,gp,[t.frameLayout,this.lay.skin],{cull:`back`,blend:{color:{srcFactor:`one`,dstFactor:`src-alpha`},alpha:{srcFactor:`zero`,dstFactor:`one`}}}),await Promise.all(d),this.own=this.bindTo(this.m.solver.idPos,this.m.solver.idVel,this.m.solver.idMat,this.m.solver.idSurf,this.m.solver.idRef,this.m.solver.idKin,this.m.names,this.m.veil,this.m.bVeil),this.groups=this.own.groups,this.cgroups=this.own.cgroups,t.hook(`opaque`,10,e=>this.opaque(e)),t.hook(`blended`,20,e=>this.blended(e))}other(e){e&&(this.past??=this.bindTo(e.pos,e.vel,e.mat,e.surf,e.ref,e.kin,e.names,e.veil,e.bVeil));let t=e?this.past:this.own;this.groups=t.groups,this.cgroups=t.cgroups,this.alt=e?{n:0}:null}bindTo(e,t,n,r,i,a,o,s,c){let l=this.r.dev,u=this.m,d=[],f=[];for(let p of[0,1]){let[m,h,g,_,v,y]=p?[u.bPos,u.bVel,u.bMat,u.bSurf,u.bRef,u.bKin]:[e,t,n,r,i,a];d[p]=l.createBindGroup({layout:this.lay.part,entries:[this.mu[p],this.roots,this.info,m,h,g,_,v,this.lists[p],y,o].map((e,t)=>({binding:t,resource:{buffer:e}}))}),f[p]=this.k.bind(this.cu[p],m,_,this.lists[p],this.counts[p],this.roots,p?c:s,y,h)}return{groups:d,cgroups:f}}resize(){let e=this.r,t=e.dev;(this.w!==e.width||this.h!==e.height)&&(this.w=e.width,this.h=e.height,this.acc.forEach(e=>e.destroy()),this.front?.destroy(),this.acc=Array.from({length:sp},(e,n)=>t.createTexture({label:`splat${n}`,size:[this.w,this.h],format:`rgba16float`,usage:20})),this.front=t.createTexture({label:`splatFront`,size:[this.w,this.h],format:`depth32float`,usage:20}),this.frontG=t.createBindGroup({layout:this.lay.front,entries:[{binding:0,resource:this.front.createView()}]}),this.shade=t.createBindGroup({layout:this.lay.shade,entries:[{binding:0,resource:{buffer:this.mu[0]}},...this.acc.map((e,t)=>({binding:t+1,resource:e.createView()})),{binding:5,resource:this.front.createView()}]}))}prepare(e,t){this.resize();let r=this.m,i=this.r.dev.queue,a=this.alt?this.alt.n:r.solver.n,o=a>0,s=r.resting.length+(this.alt?0:r.adrift.length)>0;if(this.on=[o,s],this.dots=t.dots,this.shells=[],!o&&!s){this.sweep();return}let c=new Float32Array((128+op)*16),l=(e,n,r,i)=>{let a=t.place(e);for(let o=Math.floor(n/U);o<Math.ceil(r/U);o++)c.set([...a.q,...a.off,a.k,...a.v,a.warm,1,a.fade??1,t.plane&&t.cut?.(e)?1:0,0],(i+o)*16);return a};for(let e of r.domains)l(e,e.start,e.end,0);for(let e of r.resting)l(e,e.start,e.start+e.count,128);for(let e of r.adrift)l(e,e.start,e.start+e.count,e.moved?0:128);i.writeBuffer(this.roots,0,c);let u=new Float32Array(512);r.relics.forEach((e,t)=>{e&&u.set([...tm(e.id),e.seed%13,...im(e.id,t),e.R],t*8)}),i.writeBuffer(this.info,0,u);let d=0;for(let e of r.resting)d=Math.max(d,e.start+e.count);for(let e of r.adrift)e.moved||(d=Math.max(d,e.start+e.count));let f=[a,d],p=t.dots?1:Math.round(24*Math.min(1,Math.max(.34,56e3/(a+d*.5))));for(let e of[0,1]){let n=new ArrayBuffer(512),r=new Float32Array(n),a=new Uint32Array(n);r.set([...t.light.dir,t.light.ang,...t.light.color,t.ambient,...t.glow.at,t.glow.r,...t.glow.color,0]),a.set([e?128:0,p,f[e],Math.min(12,t.shades.length)],16),r.set([1,t.sink,0,0],20),r.set(t.plane??[0,0,0,-1e30],24),t.shades.slice(0,12).forEach((e,t)=>r.set([...e.c,e.r],28+t*4)),r.set([...t.home.at,t.home.r],76),i.writeBuffer(this.mu[e],0,n),i.writeBuffer(this.cu[e],0,new Uint32Array([0,f[e],this.cap,e?128:0,p,0,0,0])),i.writeBuffer(this.cu[e],32,new Float32Array(t.plane??[0,0,0,-1e30])),i.writeBuffer(this.counts[e],0,new Uint32Array([4,0,0,0,4,0,0,0]))}let m=e.beginComputePass({label:`classify`});for(let e of[0,1])f[e]&&(m.setPipeline(this.k.pipeline),m.setBindGroup(0,this.cgroups[e]),m.dispatchWorkgroups(Math.ceil(f[e]/256)));m.end();for(let t of[0,1])f[t]&&e.copyBufferToBuffer(this.counts[t],0,this.args[t],0,32);if(this.per=p,this.top=f,!t.dots){let a=e.beginRenderPass({label:`splat-depth`,colorAttachments:[],depthStencilAttachment:{view:this.front.createView(),depthClearValue:0,depthLoadOp:`clear`,depthStoreOp:`store`}});a.setPipeline(this.p.depth),a.setBindGroup(0,this.r.soloGroup);for(let e of[0,1])f[e]&&(a.setBindGroup(1,this.groups[e]),a.drawIndirect(this.args[e],0));a.end();let o=e.beginRenderPass({label:`splat`,colorAttachments:this.acc.map(e=>({view:e.createView(),loadOp:`clear`,storeOp:`store`,clearValue:[0,0,0,0]}))});o.setPipeline(this.p.acc),o.setBindGroup(0,this.r.soloGroup),o.setBindGroup(2,this.frontG);for(let e of[0,1])f[e]&&(o.setBindGroup(1,this.groups[e]),o.drawIndirect(this.args[e],0));o.end();for(let e of r.shells){let r=(`pieces`in e.owner,e.owner),a=t.place(r),o=e.relic.tpl,s=e.relic.look,c=e.relic;if(a.body<0||t.bodies.length>=95)continue;let l=this.shellU.get(e);if(!l){let t=this.r.dev.createBuffer({size:256,usage:n.UNIFORM|n.COPY_DST});l={u:t,g:this.r.dev.createBindGroup({layout:this.lay.skin,entries:[{binding:0,resource:{buffer:t}},{binding:1,resource:{buffer:e.buf}}]})},this.shellU.set(e,l)}let u=t.bodies.push({...t.bodies[a.body],type:`planet`,hidden:!0,skin:!0,textures:s.tex,look:s.look,flag:s.flag,relief:s.relief,lump:s.lump,air:s.air,airScale:s.airScale,night:s.night,tint:s.tint,material:c.material??0,temperature:c.surfT,polar:c.polar,frost:0,heat:0,blur:0})-1,d=new ArrayBuffer(256),f=new Float32Array(d),p=new Uint32Array(d);f.set([...a.q,...a.off,a.k]),p.set([o.skin.grid,u,e.relic.cuts.length,e.side],8),f.set([a.warm,e.relic.R,e.relic.R*a.k/Math.max(t.bodies[a.body].R,1e-9),e.relic.seed],12),e.relic.cuts.forEach((e,t)=>f.set([...e.n,e.d],16+t*4)),f.set(t.cut?.(r)&&t.plane||[0,0,0,-1e30],24),i.writeBuffer(l.u,0,d),this.shells.push({s:e,group:l.g,body:u,tex:s.tex,n:o.skin.verts,grid:o.skin.grid,air:s.air})}}this.sweep()}per=12;top=[0,0];skip=null;sweep(){for(let[e,t]of this.shellU)if(!this.m.shells.includes(e)){this.shellU.delete(e);let n=t.u;setTimeout(()=>n.destroy(),500)}}drawDots(e){if(this.on[0]||this.on[1]){e.setPipeline(this.p.dots),e.setBindGroup(0,this.r.soloGroup);for(let t of[0,1])this.top[t]&&(e.setBindGroup(1,this.groups[t]),e.draw(4,this.top[t]))}}opaque(e){if(!(this.dots||!this.on[0]&&!this.on[1])){if(this.skip!==`skindraw`){e.setPipeline(this.p.skindraw),e.setBindGroup(0,this.r.frameGroup);for(let t of this.shells){let n=this.r.grid(t.grid);e.setBindGroup(1,this.r.textureGroup(t.tex)),e.setBindGroup(2,t.group),e.setIndexBuffer(n.buf,`uint32`),e.drawIndexed(n.n)}}this.skip!==`shade`&&(e.setPipeline(this.p.shade),e.setBindGroup(0,this.r.soloGroup),e.setBindGroup(1,this.shade),e.draw(3))}}blended(e){if(!(this.dots||!this.on[0]&&!this.on[1])){if(this.skip!==`airskin`&&this.shells.some(e=>e.air>0)){e.setPipeline(this.p.airskin),e.setBindGroup(0,this.r.frameGroup);for(let t of this.shells)if(t.air>0){let n=this.r.grid(t.grid);e.setBindGroup(1,t.group),e.setIndexBuffer(n.buf,`uint32`),e.drawIndexed(n.n)}}if(this.skip!==`grains`){e.setPipeline(this.p.grains),e.setBindGroup(0,this.r.soloGroup);for(let t of[0,1])this.top[t]&&(e.setBindGroup(1,this.groups[t]),e.drawIndirect(this.args[t],16))}}}},em={mercury:[.95,.9,.86],venus:[1.25,1.05,.78],earth:[1.02,.96,.9],moon:[1,.98,.95],mars:[1.62,.92,.6],theia:[1.35,.95,.74],io:[1.6,1.35,.72],vesta:[1.1,1.05,.98],ceres:[.6,.6,.6],jupiter:[1.02,.86,.7],saturn:[1.08,.94,.7],uranus:[.7,.96,1.02],neptune:[.38,.62,.92],titan:[1.3,.95,.5],sun:[36,29,22],star:[36,29,22],reddwarf:[32,22,15],bluestar:[34,36,40],whitedwarf:[36,36,36],remnant:[36,36,38]},tm=e=>em[e]??[1,1,1],nm=[[.95,.72,.36],[.33,.66,.98],[.98,.42,.34],[.46,.86,.52],[.8,.56,.98],[.98,.9,.5],[.4,.88,.86],[.96,.6,.8]],rm={earth:[.33,.66,.98],theia:[.98,.52,.3],mars:[.98,.42,.3],moon:[.85,.85,.85],jupiter:[.95,.72,.46],saturn:[.95,.85,.55]},im=(e,t)=>rm[e]??nm[t%nm.length],am=R+de+ce+`
struct D { c: vec4f, n: vec4f, ring: vec4f, L: vec4f, Lc: vec4f, o: vec4f }; // centre from the camera, scale; normal, kind; inner, outer, planet radius, opacity; light; colour in the P view, on
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(3) var ringSmp: sampler;
@group(1) @binding(0) var ringTex: texture_2d<f32>;
@group(1) @binding(1) var<storage, read> gx: array<vec4f>;
@group(1) @binding(2) var<storage, read> gv: array<vec4f>;
@group(1) @binding(3) var<storage, read> list: array<u32>;
@group(1) @binding(4) var<uniform> ds: array<D, 5>;
fn corner(vi: u32) -> vec2f { return vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); }
fn facing(P: vec3f, q: vec2f, r: f32) -> vec4f { return F.viewProj * vec4f(P + (F.right.xyz * q.x + F.up.xyz * q.y) * r, 1.0); }
const NONE = vec4f(2.0, 2.0, 2.0, 1.0);
`,om=am+he+`
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec4f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let id = list[ii / SUB]; let k = ii % SUB; let i = id % NG; let d = ds[id / NG]; let x = gx[id]; var o: V; o.pos = NONE; if (d.o.w < 0.5 || x.w >= 0.996) { return o; }
  // the discs of a grain fill the grain's own cell of the ring and, along the orbit, those of its neighbours: evenly, and no hole opens where one grain has moved on
  let h = id * 7u + k * 131071u; let cu = (f32(k % 3u) + 0.5 + (gh(h + 11u) - 0.5) * 0.8) / 3.0 - gh(i * 3u + 1u); let cv = f32(k / 3u) - 0.5 + (gh(h + 12u) - 0.5) * 0.9 - gh(i * 3u + 2u); let r0 = slotR(i, d.ring.x, d.ring.y); let N = d.n.xyz; let flat = x.xyz - N * dot(x.xyz, N); let er = flat / max(length(flat), 1e-6); let et = cross(N, er); let span = d.ring.y * d.ring.y - d.ring.x * d.ring.x;
  let du = cu * span / (2.0 * r0 * f32(ROWS)); let off = er * du + et * (cv * TURN * r0 / f32(COLS)); let P = d.c.xyz + (x.xyz + off) * d.c.w; let zl = dot(P, F.fwd.xyz); if (zl < 1e-4) { return o; }
  let p = ringProfile(r0 + du, d.ring.x, d.ring.y, d.n.w, 2.0); if (p.a < 0.004) { return o; } let V = normalize(-P); let L = d.L.xyz; let s = ringLight(p, d.ring.w, dot(N, V), dot(N, L), dot(-V, L));
  let t = dot(x.xyz, L); let l = length(x.xyz - L * t); let vis = select(smoothstep(d.ring.z * 0.985, d.ring.z * 1.015, l), 1.0, t > 0.0); let foot = zl * F.fwd.w; 
  // Each disc is drawn out along its orbit, so that what follows on the same path closes up while the bands stay sharp; whoever has been thrown out
  // of the ring is a round speck again. The ring is seen at a slant: layers are counted per area on the screen, and all together are as opaque as the sheet.
  let w0 = cross(et, V); let st = length(w0); let W = select(F.up.xyz, w0 / max(st, 1e-4), st > 0.02); let A = normalize(cross(V, W)); let across = clamp(abs(dot(er, W)), 0.15, 1.0); let rb = sqrt(span / f32(NG * SUB)) * d.c.w;
  let wild = max(smoothstep(0.02, 0.15, abs(length(x.xyz) / r0 - 1.0) + abs(dot(x.xyz, N)) / r0), smoothstep(2.0, 6.0, rb / foot)); var rx = min(rb * mix(5.0, 1.7, wild), 8.0 * foot); var ry = min(rb * across * (1.45 + 0.30 * gh(h + 15u)), 5.0 * foot);
  let cover = 1.0 - pow(1.0 - min(s.a, 0.995), 1.0 / max(0.765 * rx * ry / (rb * rb * across), 1.0)); rx *= max(st, 0.02); let least = 0.80 * foot; var a = (1.0 - x.w) * max(min(rx / least, 1.0) * min(ry / least, 1.0), 0.02); rx = max(rx, least); ry = max(ry, least);
  a *= d.L.w * (1.0 - smoothstep(12.0, 40.0, length(x.xyz) / d.ring.y)); let q = corner(vi) * 1.25; o.pos = F.viewProj * vec4f(P + A * q.x * rx + W * q.y * ry, 1.0); o.q = q; o.c = vec4f(d.Lc.rgb * vis * s.rgb * F.exposure / max(s.a, 1e-3), 1.0) * a * cover; return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { return v.c * smoothstep(1.2, 0.55, length(v.q)); }
`,sm=am+`
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec3f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let id = SETS * NG + i; let d = ds[SETS]; var o: V; o.pos = NONE; if (d.o.w < 0.5 || gv[id].w > 1.5) { return o; } let rel = gx[id].xyz; let p = d.n.xyz + rel; let l = length(p); let AU = 149597.87; let c = AU * (sqrt(l / AU + 0.02) - 0.14142136); let f = exp(d.n.w * log(max(c, 1e-3) / max(l, 1e-3)));
  let w = p * f - d.c.xyz; let D = length(w); let h = hash11(i * 3u + 1u); let size = (0.42 + 0.62 * h * h * h * h) * d.c.w; var clip = F.viewProj * vec4f(w, 1.0); let q = corner(vi); clip = vec4f(clip.xy + q * (size + 0.7) * 2.0 * F.viewport.zw * clip.w, clip.z, clip.w);
  let L = normalize(d.L.xyz - rel); let phase = 0.35 + 0.65 * max(0.5 - 0.5 * dot(normalize(w), L), 0.0); o.pos = clip; o.q = q * (size + 0.7) / size; o.c = mix(vec3f(0.62, 0.55, 0.47), vec3f(0.80, 0.76, 0.70), h) * phase * d.Lc.w * smoothstep(2.0, 60.0, D) * (0.25 + 0.9 * h * h); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { let a = smoothstep(1.35, 0.35, length(v.q)); return vec4f(v.c * a * F.exposure, 0.0); }
`,cm=am+`
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec3f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) id: u32) -> V {
  let tab = min(id / NG, SETS); let d = ds[tab]; var o: V; o.pos = NONE; if (d.o.w < 0.5 || gv[id].w > 1.5) { return o; } var P = d.c.xyz + gx[id].xyz * d.c.w; if (tab == SETS) { let p = d.n.xyz + gx[id].xyz; let l = length(p); let AU = 149597.87; let c = AU * (sqrt(l / AU + 0.02) - 0.14142136); P = p * exp(d.n.w * log(max(c, 1e-3) / max(l, 1e-3))) - d.c.xyz; }
  let zl = dot(P, F.fwd.xyz); if (zl < 1e-4) { return o; } let q = corner(vi); o.pos = facing(P, q, 0.85 * zl * F.fwd.w); o.q = q; o.c = d.o.rgb; return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { let r = dot(v.q, v.q); if (r > 1.0) { discard; } return vec4f(v.c * (1.0 - 0.5 * r), 1.0); }
`,lm=class{r;rings;static pipelineCount=4;p={};lay;group;u;on=!1;belt=!1;constructor(e,t){this.r=e,this.rings=t,this.u=e.dev.createBuffer({size:480,usage:72}),e.setGrains(t.gx,t.phase)}async compile(e){let t=this.r,n=t.dev,r=(e,t)=>({binding:e,visibility:3,buffer:{type:t}}),i=`read-only-storage`;this.lay=n.createBindGroupLayout({entries:[{binding:0,visibility:3,texture:{}},r(1,i),r(2,i),r(3,i),r(4,`uniform`)]});let a={color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`},alpha:{srcFactor:`zero`,dstFactor:`one`}},o={color:{srcFactor:`one`,dstFactor:`one`},alpha:{srcFactor:`zero`,dstFactor:`one`}},s=[t.frameLayout,this.lay],c=`triangle-strip`,l=async(n,r,i)=>{this.p[n]=await t.pipeline(`ring-${n}`,r,s,i),e()};await Promise.all([l(`loose`,om,{blend:a,topology:c}),l(`rocks`,sm,{blend:o,topology:c}),l(`dots`,cm,{write:!0,topology:c}),this.rings.compile().then(e)]),t.hook(`blended`,30,e=>{this.on&&this.bind(e)&&(this.rings.sets.length&&(e.setPipeline(this.p.loose),e.drawIndirect((this.src??this.rings).args,0)),this.belt&&(e.setPipeline(this.p.rocks),e.draw(4,te)))})}src=null;use(e){this.src=e,this.group=void 0;let t=e??this.rings;this.r.setGrains(t.gx,t.phase)}bind(e){let t=this.r.ringTexture;return t?(this.group??=this.r.dev.createBindGroup({layout:this.lay,entries:[{binding:0,resource:t.createView()},...[(this.src??this.rings).gx,(this.src??this.rings).gv,(this.src??this.rings).list,this.u].map((e,t)=>({binding:t+1,resource:{buffer:e}}))]}),e.setBindGroup(0,this.r.frameGroup),e.setBindGroup(1,this.group),!0):!1}prepare(e,t){let n=new Float32Array(120);this.on=this.rings.sets.length>0||!!t,this.belt=!!t;for(let t of this.rings.sets){let r=e(t);r&&n.set([...r.at,r.k,...t.normal,t.kind,t.inner,t.outer,t.host?t.host.radius*(.5+.5*t.host.polar):0,r.strength,...r.light,t.fade,...r.color,0,...t.kind===2?[.78,.6,.46]:t.kind===1?[.72,.86,.98]:[.95,.88,.7],1],t.index*24)}t&&n.set([...t.cam,t.px,...t.host,t.w,0,0,0,0,...t.sun,1,0,0,0,t.bright,.8,.7,.58,1],96),this.r.dev.queue.writeBuffer(this.u,0,n)}drawDots(e){this.on&&this.bind(e)&&(e.setPipeline(this.p.dots),this.rings.sets.length&&e.draw(4,4*L),this.belt&&e.draw(4,te,0,4*L))}},um=(navigator.languages?.[0]??navigator.language??`en`).toLowerCase().startsWith(`pt`)?`pt`:`en`,dm=um===`pt`?`pt-BR`:`en-US`,fm={overview:[`Visão geral`,`Overview`],overviewTip:[`Voltar a ver o sistema inteiro (O)`,`Back to the whole system (O)`],exploration:[`Exploração`,`Exploration`],explorationTip:[`Planetas aumentados e mais próximos, para viajar`,`Planets drawn larger and closer together, for travelling`],proportional:[`Proporcional`,`Proportional`],proportionalTip:[`Tamanhos e distâncias reais`,`True sizes and true distances`],play:[`Continuar (Espaço)`,`Play (Space)`],pause:[`Pausar (Espaço)`,`Pause (Space)`],speedTip:[`Velocidade do tempo`,`Speed of time`],enterSandbox:[`Entrar no sandbox`,`Enter the sandbox`],enterSandboxTip:[`O mesmo sistema, agora nas suas mãos`,`The same system, now in your hands`],second:[`1 segundo`,`1 second`],paused:[`Tempo parado`,`Time is paused`],skip:[`Clique ou tecle para pular`,`Click or press any key to skip`],diameter:[`Diâmetro`,`Diameter`],day:[`Um dia`,`One day`],year:[`Um ano`,`One year`],orbit:[`Uma volta`,`One orbit`],temp:[`Temperatura`,`Temperature`],mass:[`Massa`,`Mass`],speed:[`Velocidade`,`Speed`],loading:[`Preparando o céu`,`Preparing the sky`],loadShaders:[`Afinando a luz`,`Tuning the light`],loadMaps:[`Trazendo os planetas`,`Bringing in the planets`],loadMatter:[`Assentando a matéria dos planetas`,`Settling the matter inside planets`],loadReady:[`Pronto`,`Ready`],noGpuTitle:[`O Orbitarium precisa de WebGPU`,`Orbitarium needs WebGPU`],noGpuText:[`Abra esta página no Chrome ou no Edge atualizados, em um computador com placa de vídeo, e confira se a aceleração de hardware está ligada.`,`Open this page in an up-to-date Chrome or Edge, on a computer with a graphics card, and check that hardware acceleration is on.`],lostTitle:[`A placa de vídeo reiniciou`,`The graphics card was reset`],lostText:[`Recarregando o céu…`,`Bringing the sky back…`],lostOften:[`Isso já aconteceu algumas vezes seguidas. Feche outros programas pesados e recarregue a página.`,`This has happened a few times in a row. Close other demanding programs and reload the page.`],clearAll:[`Limpar tudo`,`Clear all`],clearAllTip:[`Remove todos os corpos, inclusive o Sol`,`Removes every body, the Sun included`],restart:[`Reiniciar`,`Restart`],restartTip:[`Volta ao momento em que você entrou`,`Back to the moment you came in`],leave:[`Sair`,`Leave`],leaveTip:[`Volta ao sistema original, intacto`,`Back to the untouched original`],replay:[`Rever`,`Replay`],replayTip:[`Rever os últimos segundos em câmera lenta`,`Watch the last seconds again in slow motion`],scenarios:[`Cenários`,`Scenarios`],scenariosTip:[`Doze situações prontas para mexer`,`Twelve situations, ready to play with`],closeReplay:[`Voltar ao presente`,`Back to the present`],closeReplayTip:[`Tudo continua de onde estava`,`Everything goes on from where it was`],replaying:[`Momento da reprise`,`Moment of the replay`],slowMotion:[`Reprise, 3× mais lenta`,`Replay, 3× slower`],help:[`Tutorial`,`Tutorial`],helpTip:[`Abrir o tutorial`,`Open the tutorial`],lessonSkip:[`Pular`,`Skip`],lessonDone:[`Entendi`,`Got it`],lesson_throw:[`Arremesse um planeta`,`Throw a planet`],lesson_throwText:[`Pegue {a}, leve a mão na direção {of} e solte com ela ainda em movimento.`,`Grab {a}, swing it towards {b}, and let go while your hand is still moving.`],lesson_miss:[`Essa passou longe. Pegue de novo e mire até {b} acender.`,`That one went wide. Grab it again and aim until {b} lights up.`],lesson_look:[`Dê a volta`,`Take a walk around`],lesson_lookText:[`Arraste o espaço vazio para girar a vista. A roda do mouse aproxima e afasta.`,`Drag empty space to turn the view. The mouse wheel takes you closer or farther away.`],lesson_tools:[`Tem mais dezenove`,`Nineteen more`],lesson_toolsText:[`Aquilo era só a mão. As outras ferramentas estão aqui embaixo: escolha uma.`,`That was only the hand. The other tools are down here: pick one.`],lesson_end:[`O resto é seu`,`The rest is yours`],lesson_endText:[`O painel à direita diz o que cada ferramenta faz. Cenários monta situações inteiras, e Reiniciar traz tudo de volta.`,`The panel on the right says what each tool does. Scenarios sets up whole situations, and Restart brings everything back.`],particles:[`partículas`,`particles`],fps:[`quadros/s`,`frames/s`],close:[`Fechar`,`Close`],release:[`Soltar`,`Let go`],normal:[`Normal`,`Normal`],unavailable:[`Não funciona em`,`Does not work on`],onStar:[`estrelas`,`stars`],onHole:[`buracos negros`,`black holes`],impact:[`Impacto`,`Impact`],angle:[`ângulo`,`angle`],headOn:[`Em cheio`,`Dead centre`],nearCentre:[`Perto do centro`,`Near the centre`],target:[`Alvo`,`Target`],chosen:[`Colocar`,`Place`],solar:[`Sistema Solar inteiro`,`Whole Solar System`],grazing:[`De raspão`,`Grazing`],offCentre:[`Fora do centro`,`Off centre`]},q=e=>fm[e][um===`pt`?0:1],J=e=>e[um===`pt`?0:1],pm={sun:[`Sol`,`Sun`],mercury:[`Mercúrio`,`Mercury`],venus:[`Vênus`,`Venus`],earth:[`Terra`,`Earth`],moon:[`Lua`,`Moon`],mars:[`Marte`,`Mars`],jupiter:[`Júpiter`,`Jupiter`],io:[`Io`,`Io`],europa:[`Europa`,`Europa`],ganymede:[`Ganimedes`,`Ganymede`],callisto:[`Calisto`,`Callisto`],saturn:[`Saturno`,`Saturn`],enceladus:[`Encélado`,`Enceladus`],titan:[`Titã`,`Titan`],uranus:[`Urano`,`Uranus`],neptune:[`Netuno`,`Neptune`],triton:[`Tritão`,`Triton`],pluto:[`Plutão`,`Pluto`],charon:[`Caronte`,`Charon`],ceres:[`Ceres`,`Ceres`],vesta:[`Vesta`,`Vesta`],pallas:[`Palas`,`Pallas`],hygiea:[`Hígia`,`Hygiea`],encke:[`Cometa Encke`,`Comet Encke`],asteroid:[`Asteroide`,`Asteroid`],ironball:[`Bola de ferro`,`Iron ball`],star:[`Estrela`,`Star`],reddwarf:[`Anã vermelha`,`Red dwarf`],bluestar:[`Estrela azul`,`Blue star`],whitedwarf:[`Anã branca`,`White dwarf`],remnant:[`Remanescente`,`Remnant`],blackhole:[`Buraco negro`,`Black hole`],theia:[`Theia`,`Theia`],world:[`Mundo novo`,`New world`],rogue:[`Intruso`,`Intruder`],fragment:[`Fragmento`,`Fragment`],newmoon:[`Lua jovem`,`Young moon`],ringworld:[`Mundo-rosquinha`,`Doughnut world`]},mm=e=>J(pm[e]??[e,e]),hm=e=>(um===`pt`?{earth:`a `,moon:`a `,sun:`o `}[e]??``:e===`moon`||e===`sun`?`the `:``)+mm(e),gm=e=>um===`pt`?`d${hm(e).match(/^[ao] /)?hm(e):`e ${mm(e)}`}`:`of ${hm(e)}`,_m={sun:[`Uma estrela tão grande que 1,3 milhão de Terras caberiam dentro dela.`,`A star so large that 1.3 million Earths would fit inside it.`],mercury:[`Aqui, de um nascer do Sol ao outro, passam-se dois anos mercurianos.`,`From one sunrise to the next, two of its years go by.`],venus:[`O ar é denso o bastante para esmagar um submarino e quente o bastante para derreter chumbo.`,`Its air is thick enough to crush a submarine and hot enough to melt lead.`],earth:[`O único lugar conhecido de onde alguém olha de volta.`,`The only place we know of where someone is looking back.`],moon:[`Afasta-se de nós 3,8 cm por ano, mais ou menos o ritmo em que crescem as unhas.`,`It moves away from us 3.8 cm a year, about as fast as fingernails grow.`],mars:[`Seu grande cânion iria do Oiapoque ao Chuí.`,`Its great canyon would stretch from New York to Los Angeles.`],jupiter:[`Sua Grande Mancha Vermelha é uma tempestade mais larga que a Terra.`,`Its Great Red Spot is a storm wider than the Earth.`],io:[`O mundo mais vulcânico que conhecemos, amassado pela gravidade de Júpiter.`,`The most volcanic world we know, kneaded by Jupiter’s gravity.`],europa:[`Sob o gelo rachado parece haver mais água do que em todos os oceanos da Terra.`,`Beneath the cracked ice there seems to be more water than in all of Earth’s oceans.`],ganymede:[`A maior de todas as luas, maior até que Mercúrio.`,`The largest moon of all, bigger even than Mercury.`],callisto:[`Uma das superfícies mais antigas e cheias de crateras do Sistema Solar.`,`One of the oldest and most cratered surfaces in the Solar System.`],saturn:[`Anéis com 280 mil km de largura e, em geral, só uns dez metros de espessura.`,`Rings 280,000 km across and, in most places, only about ten metres thick.`],enceladus:[`Jatos de água salgada saem do polo sul e alimentam um dos anéis de Saturno.`,`Jets of salty water shoot from its south pole and feed one of Saturn’s rings.`],titan:[`Tem chuva, rios e lagos, tudo de metano líquido.`,`It has rain, rivers and lakes, all of liquid methane.`],uranus:[`Gira deitado: cada polo tem 42 anos seguidos de luz.`,`It spins on its side: each pole gets 42 years of daylight in a row.`],neptune:[`Tem os ventos mais rápidos já medidos num planeta: 2.000 km/h.`,`It has the fastest winds ever measured on a planet: 2,000 km/h.`],triton:[`Orbita ao contrário: Netuno provavelmente a capturou.`,`It orbits backwards: Neptune probably captured it.`],pluto:[`Seu coração claro é uma geleira de nitrogênio maior que a França.`,`Its bright heart is a glacier of nitrogen larger than France.`],charon:[`Tem metade da largura de Plutão: os dois giram em torno de um ponto no vazio.`,`Half as wide as Pluto: the two circle a point in empty space.`],ceres:[`O maior corpo do cinturão de asteroides, com manchas brilhantes de sal.`,`The largest body in the asteroid belt, with bright patches of salt.`],vesta:[`O asteroide mais brilhante, às vezes visível a olho nu.`,`The brightest asteroid, sometimes visible to the naked eye.`],pallas:[`Tem tantas crateras que já foi comparado a uma bola de golfe.`,`So cratered that it has been compared to a golf ball.`],hygiea:[`Quase redondo: foi despedaçado há muito tempo e se juntou de novo.`,`Nearly round: it was shattered long ago and gathered itself back together.`],encke:[`Volta a cada 3,3 anos, mais depressa que quase todos os cometas conhecidos.`,`It returns every 3.3 years, sooner than almost any other known comet.`]},eh={sun:5500,mercury:[-180,430],venus:464,earth:15,moon:[-173,127],mars:-63,jupiter:-108,io:-143,europa:-171,ganymede:-163,callisto:-139,saturn:-139,enceladus:-198,titan:-179,uranus:-197,neptune:-201,triton:-235,pluto:-229,charon:-220,ceres:-105,vesta:-104,pallas:-109,hygiea:-109,encke:-30},th=(e=0)=>new Intl.NumberFormat(dm,{maximumFractionDigits:e,minimumFractionDigits:0}),nh=(e,t=0)=>th(t).format(e),rh=e=>new Intl.NumberFormat(dm,{maximumSignificantDigits:3}).format(e),ih=e=>`${e>=100?nh(Math.round(e)):rh(e)} km`,ah=e=>Array.isArray(e)?`${nh(e[0])} ${um===`pt`?`a`:`to`} ${nh(e[1])} °C`:`${nh(e)} °C`;function oh(e){let t=Math.abs(e),n=um===`pt`;if(t<48){let e=Math.floor(t),n=Math.round((t-e)*60);return n===60?`${e+1} h`:n&&t<30?`${e} h ${n} min`:`${e} h`}let r=t/24;if(r<900)return`${r<20?nh(r,1):nh(Math.round(r))} ${n?`dias`:`days`}`;let i=r/365.25;return`${i<20?nh(i,1):nh(Math.round(i))} ${n?`anos da Terra`:`Earth years`}`}function sh(e){let t=e,n=um===`pt`,r=(e,t,n)=>{let r=e<10?Math.round(e*10)/10:Math.round(e);return`${nh(r,1)} ${J(r<2&&r<=1?t:n)}`};return t<.05?n?`parado`:`still`:t<90?r(t,[`segundo`,`second`],[`segundos`,`seconds`]):t<5400?r(t/60,[`minuto`,`minute`],[`minutos`,`minutes`]):t<129600?r(t/3600,[`hora`,`hour`],[`horas`,`hours`]):t<3888e3?r(t/86400,[`dia`,`day`],[`dias`,`days`]):t<28e6?r(t/2629800,[`mês`,`month`],[`meses`,`months`]):r(t/31557600,[`ano`,`year`],[`anos`,`years`])}function Y(e,t={},...n){let r=document.createElement(e);for(let[e,n]of Object.entries(t))n!==void 0&&n!==!1&&(e===`html`?r.innerHTML=String(n):e.startsWith(`on`)&&typeof n==`function`?r.addEventListener(e.slice(2),n):r.setAttribute(e,n===!0?``:String(n)));for(let e of n)e&&r.append(e);return r}var X=(e,t,n)=>{e.classList.contains(t)!==n&&e.classList.toggle(t,n)},ch=(e,t)=>{e.textContent!==t&&(e.textContent=t)};function lh(e,t,n,r,i,a={}){let o=Y(`input`,{type:`range`,min:e,max:t,step:n,...a}),s=()=>o.style.setProperty(`--p`,`${(+o.value-e)/(t-e)*100}%`);return o.put=e=>{if(document.activeElement===o&&o.matches(`:active`))return;let t=String(e);o.value!==t&&(o.value=t,s())},o.value=String(r),s(),o.addEventListener(`input`,()=>{s(),i(+o.value)}),o.addEventListener(`pointerup`,()=>o.blur()),o.addEventListener(`keydown`,e=>e.stopPropagation()),o}var uh=[26,42,58],dh=class{root;arcs;what;done=[0,0,0];constructor(){let e=Y(`div`,{class:`mark`,html:`<svg class="orrery" viewBox="0 0 140 140"><circle class="s" cx="70" cy="70" r="8"/>${uh.map((e,t)=>`<circle class="o" cx="70" cy="70" r="${e}" stroke-width="1"/><circle class="d" cx="70" cy="70" r="${e}" stroke-width="1.6" stroke-dasharray="${2*Math.PI*e}" stroke-dashoffset="${2*Math.PI*e}" transform="rotate(${-90+t*40} 70 70)"/><g style="transform-origin:70px 70px;animation:turn ${[5.5,10,17][t]}s linear infinite"><circle class="p" cx="${70+e}" cy="70" r="${[2.6,3.6,3][t]}"/></g>`).join(``)}</svg>`});this.what=Y(`div`,{class:`what`,role:`status`},q(`loading`)),e.append(Y(`h1`,{},`ORBITARIUM`),this.what),this.root=Y(`div`,{class:`veil`},e),document.body.append(this.root),this.arcs=[...this.root.querySelectorAll(`.d`)]}set(e,t){this.done[e]=Math.max(this.done[e],Math.min(1,t)),this.arcs[e].setAttribute(`stroke-dashoffset`,String(2*Math.PI*uh[e]*(1-this.done[e])));let n=[`loadShaders`,`loadMaps`,`loadMatter`],r=this.done.findIndex(e=>e<1);ch(this.what,q(r<0?`loadReady`:n[r]))}finish(){this.root.classList.add(`gone`),this.root.style.opacity=`0`,this.root.style.pointerEvents=`none`,setTimeout(()=>this.root.remove(),1300)}};function fh(e,t){document.querySelector(`.veil`)?.remove(),document.body.append(Y(`div`,{class:`veil gone`,style:`opacity:1`},Y(`div`,{class:`note`},Y(`div`,{html:`<svg class="orrery" viewBox="0 0 140 140" style="width:7rem;height:7rem"><circle class="o" cx="70" cy="70" r="42"/><circle class="s" cx="70" cy="70" r="10"/><circle class="p" cx="100" cy="41" r="4"/></svg>`}),Y(`h1`,{},e),Y(`p`,{},t))))}var ph=new Set([`sun`,`mercury`,`venus`,`earth`,`mars`,`jupiter`,`saturn`,`uranus`,`neptune`,`pluto`]),mh=class{app;onPick;root=Y(`div`,{class:`names`});tags=new Map;hover=null;target=null;constructor(e,t){this.app=e,this.onPick=t}tag(e){let t=this.tags.get(e.uid);if(!t){let n=Y(`div`,{class:`name`,onclick:()=>{let t=this.app.world.byUid(e.uid);t&&this.onPick(t)},onpointerenter:()=>{this.hover=e.uid},onpointerleave:()=>{this.hover===e.uid&&(this.hover=null)}});t={el:n,w:0,h:0,a:0,x:0,y:0,name:``},this.tags.set(e.uid,t),this.root.append(n)}let n=mm(e.id);return n!==t.name&&(t.name=n,ch(t.el,n),X(t.el,`minor`,!ph.has(e.id)),t.w=t.el.offsetWidth,t.h=t.el.offsetHeight),t}covered=[];look=0;panels(e){if((this.look-=e)>0)return this.covered;this.look=.3,this.covered=[];for(let e of document.querySelectorAll(`.bar, .tool, .card, .sheet, .lesson`))if(!e.classList.contains(`gone`)&&!e.closest(`.gone`)){let t=e.getBoundingClientRect();t.width&&this.covered.push([t.x-2,t.y-2,t.width+4,t.height+4])}return this.covered}update(e,t){let{world:n,scale:r}=this.app,i=innerWidth,a=innerHeight,o=[...this.panels(e)],s=new Set,c=n.bodies.filter(e=>e.alive&&!e.leaving&&e.presence>.4).map(e=>({b:e,p:this.app.project(e)})),l=e=>(e.uid===this.target?1e9:0)+(e.uid===this.hover?1e8:0)+(e.kind===`star`?1e6:0)+(ph.has(e.id)?1e5:0)+e.radius;c.sort((e,t)=>l(t.b)-l(e.b));for(let{b:l,p:u}of c){let d=this.tag(l);s.add(l.uid);let f=0;if(!t&&u.front&&u.x>-40&&u.x<i+40&&u.y>-30&&u.y<a+30){f=1,f*=1-C(a*.1,a*.17,u.r);let e=ph.has(l.id)?void 0:n.hostOf(l);if(e&&e.kind!==`star`){let t=this.app.project(e),n=Math.hypot(u.x-t.x,u.y-t.y)-t.r;f*=C(12,30,n)*(1-C(.35,.7,r.w))}l.kind===`asteroid`&&(f*=Math.max(1-Math.max(C(.25,.9,r.w),C(12.4,13.8,Math.log(r.s))),+(l.uid===this.hover)));for(let e of c)e.b!==l&&e.p.front&&e.p.depth<u.depth&&Math.hypot(e.p.x-u.x,e.p.y-u.y)<e.p.r*.97&&(f=0);for(let e of c)e.b!==l&&e.b.kind===`star`&&e.p.front&&Math.abs(e.p.x-u.x)<e.p.r+d.w*.4&&Math.abs(e.p.y-u.y-u.r-18)<e.p.r+4&&(f=0);l.uid===this.app.selected&&this.app.cam.anchor===l&&u.r>24&&l.uid!==this.hover&&l.uid!==this.target&&(f=0),(l.uid===this.hover||l.uid===this.target)&&(f=Math.max(f,1))}let p=Math.round(u.x-d.w/2),m=Math.round(u.y+Math.max(u.r,3)+9);if((p<3||m<3||p+d.w>i-3||m+d.h>a-3)&&(f=0),f>.02){for(let[e,t,n,r]of o)if(p<e+n+4&&p+d.w+4>e&&m<t+r&&m+d.h>t){f=0;break}}f>.02&&o.push([p,m,d.w,d.h]),d.a+=(f-d.a)*Math.min(1,e*(f>d.a?7:12)),d.a<.01?(d.el.style.visibility!==`hidden`&&(d.el.style.visibility=`hidden`),d.el.style.opacity=`0`):(d.el.style.visibility!==`visible`&&(d.el.style.visibility=`visible`),d.el.style.opacity=d.a.toFixed(3),d.el.style.transform=`translate(${p}px,${m}px)`,d.el.style.pointerEvents=d.a>.4?`auto`:`none`,X(d.el,`mark`,u.r<1.6),X(d.el,`target`,l.uid===this.target))}for(let[e,t]of this.tags)s.has(e)||(t.el.remove(),this.tags.delete(e),this.hover===e&&(this.hover=null))}},Z=(e,t,n,r=!1)=>`<circle cx="${e}" cy="${t}" r="${n}"${r?` fill="currentColor" stroke="none"`:``}/>`,Q=(e,t=``)=>`<path d="${e}"${t}/>`,hh={back:Q(`M14.5 5.5 8 12l6.5 6.5`),play:Q(`M8.4 5.4v13.2L19 12z`,` fill="currentColor" stroke-width="1.2"`),pause:Q(`M8.6 6v12M15.4 6v12`,` stroke-width="2.6"`),sandbox:Q(`M14.4 5.1 7.2 17.5A7.2 7.2 0 0 1 14.4 5.1z`)+Q(`M16.8 6.5 9.6 18.9A7.2 7.2 0 0 0 16.8 6.5z`),replay:Q(`M5 12.4a7 7 0 1 0 2.2-5.5`)+Q(`M7.4 3.2v3.9h3.9`)+Q(`M12 9v3.6l2.4 1.5`),scenarios:Z(7.6,15.8,3.7)+Z(17.2,7,2.3)+Q(`m11 12.8 4-3.7`),close:Q(`m6.8 6.8 10.4 10.4M17.2 6.8 6.8 17.2`),help:Z(12,12,8.2)+Q(`M9.7 9.8a2.4 2.4 0 1 1 3.4 2.3c-.8.4-1.1.9-1.1 1.7`)+Q(`M12 16.6v.1`,` stroke-width="2"`),hand:Q(`M8.1 13V6.9a1.3 1.3 0 0 1 2.6 0v4.4M10.7 11V5.2a1.3 1.3 0 0 1 2.6 0V11M13.3 11V6.4a1.3 1.3 0 0 1 2.6 0v5.4M15.9 11.8V8.9a1.25 1.25 0 0 1 2.5 0v5.3a6.1 6.1 0 0 1-6.1 6.1h-.5a6.1 6.1 0 0 1-4.7-2.2l-3-3.6a1.35 1.35 0 0 1 2-1.8L8.1 14.6`),launch:Z(16.4,7.6,3.5)+Q(`M12.2 11.8 5 19M9.6 8.4l-4.8 4.8M15.6 14.4l-4.8 4.8`),pull:Q(`M6 4.6h3.5v7a2.5 2.5 0 0 0 5 0v-7H18v7a6 6 0 0 1-12 0z`)+Q(`M6 8.1h3.5M14.5 8.1H18M9.2 20.4h.1M12 21.2h.1M14.8 20.4h.1`),spin:Z(12,12,3.1)+Q(`M4.6 10.4A7.6 7.6 0 0 1 18 7.4M19.4 13.6A7.6 7.6 0 0 1 6 16.6`)+Q(`M18.3 3.8v3.7h-3.7M5.7 20.2v-3.7h3.7`),bodies:Z(10.4,13.4,5.8)+Q(`M18.2 3.4v6M15.2 6.4h6`),swarm:Z(6.2,6.8,1.7)+Z(12.8,5,1.2)+Z(18.2,8.6,1.9)+Z(8,13.2,1.2)+Z(14,12.8,2)+Z(5.6,18.6,1.5)+Z(12.2,19,1.4)+Z(18.8,16.8,1.3),ring:Z(12,12,4)+Q(`M15.8 10.7c3.1-.2 5.4.2 5.6 1.2.3 1.5-4.2 3.6-9.9 4.7s-10.6.8-10.9-.7c-.2-1 1.7-2.3 4.6-3.4`,` transform="rotate(4 12 12)"`),sculpt:Q(`M19.6 4.4c-4 1.7-8.1 5.5-9.9 9l1.9 1.9c3.5-1.8 7.3-5.9 9-9.9z`)+Q(`M8.9 14.5a3 3 0 0 0-3.3 2.9c-.1 1.3-.8 1.9-1.7 2.2 2.5 1 6.6.5 7-3.3`),laser:Q(`M20.4 3.6 10.6 13.4`,` stroke-width="1.9"`)+Q(`m7.6 16.4-3.4 3.4M5.6 12.6l-2.4-.7M11.4 18.4l.7 2.4M4.9 15.7H3.2M8.3 19.1v1.7`),slice:Q(`M4.6 14.4A7.7 7.7 0 0 1 14.4 4.6M19.4 9.6a7.7 7.7 0 0 1-9.8 9.8`)+Q(`M4 20 20 4`),bomb:Z(10.2,14.2,6)+Q(`m14.6 9.8 1.9-1.9c.7-1.7 1.9-2.1 3.1-1.4M20.2 3.2v1.3M22 6.8h-1.2`),hole:Z(12,12,3.3,!0)+Q(`M2.8 12.4c2-1.9 5.3-3 9.2-3s7.2 1.1 9.2 3c-2 1.9-5.3 3-9.2 3s-7.2-1.1-9.2-3z`)+Q(`M7.4 7.8a6.2 6.2 0 0 1 9.2 0`),mass:Z(12,6.3,2.2)+Q(`M8.6 8.5h6.8c.7 0 1.3.5 1.5 1.2l2 7.8a1.6 1.6 0 0 1-1.5 2H6.6a1.6 1.6 0 0 1-1.5-2l2-7.8c.2-.7.8-1.2 1.5-1.2z`),heat:Q(`M12.2 3.4c.5 3.4 5 5.4 5 10.3a5.2 5.2 0 0 1-10.4 0c0-2 .9-3.3 1.9-4.2.2 1.4.8 2.1 1.6 2.4-.3-3.1.4-6.2 1.9-8.5z`)+Q(`M12 18.6a2.2 2.2 0 0 1-2.2-2.2c0-1.4 1.2-2 1.9-3.2 1.3 1 2.5 1.8 2.5 3.2a2.2 2.2 0 0 1-2.2 2.2z`),material:Q(`m12 3.7 7.3 4.2v8.2L12 20.3l-7.3-4.2V7.9z`)+Q(`m12 12 7.3-4.1M12 12v8.3M12 12 4.7 7.9`),clone:Z(9,9,5.4)+Q(`M16.2 9.9a5.4 5.4 0 1 1-6.3 6.3`),gravity:Q(`M12 3.4v11.2M7.8 10.5l4.2 4.2 4.2-4.2M5 19.6h14`),supernova:Z(12,12,2.7)+Q(`M12 2.8v3.5M12 17.7v3.5M2.8 12h3.5M17.7 12h3.5M5.5 5.5 8 8M16 16l2.5 2.5M18.5 5.5 16 8M8 16l-2.5 2.5`),antimatter:Z(12,12,4.2)+Q(`M10.2 12h3.6`)+Q(`M4.2 8a9 9 0 0 1 3.8-3.8M16 4.2A9 9 0 0 1 19.8 8M19.8 16a9 9 0 0 1-3.8 3.8M8 19.8A9 9 0 0 1 4.2 16`),xray:Q(`M12 4.3A7.7 7.7 0 1 0 19.7 12H12z`)+Q(`M12 8.3a3.7 3.7 0 1 0 3.7 3.7`)+Q(`M14.6 4.2a8 8 0 0 1 5.2 5.2`)},gh=e=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${hh[e]??``}</svg>`,_h=Math.log(+ea),eg=class{app;root=Y(`div`,{class:`pace`});words=Y(`span`,{class:`words`});val=Y(`span`);s;constructor(e){this.app=e,this.words.append(q(`second`),Y(`i`,{},`=`),this.val),this.s=lh(0,1e3,1,0,t=>{e.clock.chosen=+Math.exp(t/1e3*_h),e.clock.touched=e.real},{"aria-label":q(`speedTip`)}),this.root.append(this.words,this.s)}update(){let e=this.app.clock,t=e.paused?e.rate:e.achieved;ch(this.val,sh(t)),this.s.put(Math.round(Math.log(+Math.max(1,e.rate))/_h*1e3)),X(this.root,`limited`,!e.paused&&e.achieved<e.rate*.8)}},tg=class{app;back=Y(`div`,{class:`top-left gone`},Y(`button`,{class:`btn tl below`,"data-tip":q(`overviewTip`),html:gh(`back`)+`<span>${q(`overview`)}</span>`,onclick:()=>this.app.overview()}));right=Y(`div`,{class:`top-right`});bar=Y(`div`,{class:`bar main-bar`});card=Y(`div`,{class:`card gone`});pace;playBtn;scaleBtns;shown=null;constructor(e,t){this.app=e,this.pace=new eg(e),this.playBtn=Y(`button`,{class:`btn icon on`,onclick:()=>e.togglePause()}),this.bar.append(this.pace.root,this.playBtn,Y(`button`,{class:`btn prime`,"data-tip":q(`enterSandboxTip`),html:gh(`sandbox`)+`<span>${q(`enterSandbox`)}</span>`,onclick:t})),this.scaleBtns=[Y(`button`,{class:`btn below tr`,"data-tip":q(`explorationTip`),onclick:()=>e.setScale(!0)},q(`exploration`)),Y(`button`,{class:`btn below tr`,"data-tip":q(`proportionalTip`),onclick:()=>e.setScale(!1)},q(`proportional`))],this.right.append(Y(`div`,{class:`bar`},...this.scaleBtns))}facts(e){let t=gn.get(e.id),n=[[q(`diameter`),ih(e.radius*2e3)]],r=g(e.omega);r>0&&n.push([q(`day`),e.id===`mercury`?oh(4222.6):e.id===`venus`?oh(2802):e.id===`earth`?oh(24):oh(2*Math.PI/r/3.6)]);let i=this.app.world.hostOf(e);if(i){let t=cd(e,i,this.app.nbody.gravity);t&&t.a>0&&t.e<1&&n.push([i.kind===`star`?q(`year`):q(`orbit`),oh(2*Math.PI*Math.sqrt(t.a**3/t.mu)/3.6)])}let a=eh[e.id];return t&&a!==void 0&&n.push([q(`temp`),ah(a)]),n}update(e,t,n){this.pace.update();let r=this.app.clock.paused?`play`:`pause`;if(this.playBtn.dataset.s!==r&&(this.playBtn.dataset.s=r,this.playBtn.innerHTML=gh(r),this.playBtn.dataset.tip=q(r),this.playBtn.setAttribute(`aria-label`,q(r))),this.scaleBtns.forEach((e,t)=>X(e,`on`,t===0===this.app.exploring)),X(this.back,`gone`,!t||this.app.cam.isOverview&&this.app.cam.mode!==`flight`),X(this.right,`gone`,!t),X(this.bar,`gone`,!t||n),n)X(this.card,`gone`,!0),this.shown=null;else{if(e&&e.uid!==this.shown){this.shown=e.uid;let t=_m[e.id];this.card.replaceChildren(Y(`h2`,{},mm(e.id)),t?Y(`p`,{},J(t)):``,Y(`dl`,{class:`facts`},...this.facts(e).slice(0,4).map(([e,t])=>Y(`div`,{},Y(`dt`,{},e),Y(`dd`,{},t)))))}e||(this.shown=null),X(this.card,`gone`,!t||!e)}}};function ng(e,t,n,r,i,a,o){let s=F*(e+n),c=t+r,l=a*Math.PI/180,u=c,d=0,f=-i*Math.cos(l),p=i*Math.sin(l),m=0,h=(e,t)=>{let n=(e*e+t*t)**1.5;return[-s*e/n,-s*t/n]};for(;Math.hypot(u,d)<o*c&&m<1e5;){let e=-.002*Math.sqrt(Math.hypot(u,d)**3/s),[t,n]=h(u,d);f+=t*e/2,p+=n*e/2,u+=f*e,d+=p*e,[t,n]=h(u,d),f+=t*e/2,p+=n*e/2,m-=e}return{x:u,y:d,vx:f,vy:p,time:m}}function rg(e,t,n,r=[0,0,0]){let i=[...e],a=i.length,o=ee[t],s=n**3*.7071,c=2.25*Math.cbrt(s),l=t===I.Ice?.12:.28,u=new Float32Array(a*4),d=new Float32Array(a*4),f=new Float32Array(a*4),p=new Uint32Array(a*4),m=new Float32Array(p.buffer),g=new Uint32Array(a*4),_=new Float32Array(g.buffer),v=()=>(Math.random()-.5)*n*.12;return i.forEach((e,n)=>{let i=n*4,a=h(r,e);u.set([e[0]+v(),e[1]+v(),e[2]+v(),o.rho0*s],i),d.set([...a,c],i),m[i]=s,m[i+1]=o.K,m[i+2]=o.cv*l,p[i+3]=t,f[i+2]=c,_.set(e,i),g[i+3]=t}),{pos:u,vel:d,mat:p,hold:f,ref:g}}function ig(e){let t=new sd;t.jd=nf,t.beltGone=!0;let n=e.make(`sun`,[0,0,0],[0,0,0]);return t.bodies.push(n),{w:t,sun:n}}var ag=e=>{let t=g(e);return f(v(h([0,0,1],e)),Math.sqrt(F*1988410/t))};function og(e,t,n,r){let i=g(e.omega)>0?v(e.omega):[0,0,1],a=A(e.q,[Math.cos(n*w)*Math.cos(t*w),Math.cos(n*w)*Math.sin(t*w),Math.sin(n*w)]),o=e=>v(p(e,i,-m(e,i))),s=o(a),c=o(r);e.q=E(k(i,Math.atan2(m(h(s,c),i),m(s,c))),e.q)}var sg=[Math.cos(64*w),Math.sin(64*w),0],$=[z,0,0],cg=(e,t)=>[sg[0]*e-sg[1]*t,sg[1]*e+sg[0]*t,0];function lg(e,t,n,r,i,a,o){let{w:s}=ig(e),c=e.make(t,$,ag($)),l=e.make(n,$,ag($)),u=r*function(e,t,n,r){return Math.sqrt(2*F*(e+n)/(t+r))}(c.mass,c.radius,l.mass,l.radius),d=ng(c.mass,c.radius,l.mass,l.radius,u,i,a),f=c.mass+l.mass,m=cg(d.x,d.y),h=cg(d.vx,d.vy);c.pos=p(c.pos,m,-l.mass/f),c.vel=p(c.vel,h,-l.mass/f),l.pos=p(l.pos,m,c.mass/f),l.vel=p(l.vel,h,c.mass/f),s.bodies.push(c,l),e.stage(s);let g=e.film(c,l,d.time);return og(c,o[0],o[1],g),{a:c,b:l}}var ug={slow:e=>{lg(e,`earth`,`theia`,1,0,4.6,[5,15])},graze:e=>{lg(e,`earth`,`theia`,2,55,5,[-75,10])},fast:e=>{lg(e,`earth`,`theia`,5,0,7,[95,15])},birth:e=>{lg(e,`earth`,`theia`,1,45,4.6,[-20,15])},hole:e=>{let{w:t}=ig(e),n=e.make(`blackhole`,$,ag($)),r=e.make(`earth`,$,ag($)),i=1250,a=F*(n.mass+r.mass),o=-2*Math.atan(Math.sqrt(i/265-1)),s=Math.sqrt(2*a/i),c=Math.sqrt(2*a*265),l=cg(i*Math.cos(o),i*Math.sin(o)),d=v(l),p=[-d[1],d[0],0],m=c/i,h=-Math.sqrt(Math.max(0,s*s-m*m));r.pos=u(n.pos,l),r.vel=u(n.vel,u(f(d,h),f(p,m))),t.bodies.push(n,r),e.stage(t);let g=v(u(u(f(d,.55),f(p,-.72)),[0,0,.62]));e.fall(r,n,g,34),og(r,20,10,g)},moonfall:e=>{let{w:t}=ig(e),n=e.make(`earth`,$,ag($)),r=384.4,i=e.make(`moon`,p($,sg,r),ag($)),a=n.mass+i.mass,o=(n.radius+i.radius)/r,s=Math.sqrt(r**3/(2*F*a))*(Math.acos(Math.sqrt(o))+Math.sqrt(o*(1-o)));i.omega=[0,0,0],i.vel=p(i.vel,sg,-.002),t.bodies.push(n,i),e.stage(t),og(n,-60,15,e.film(n,i,s))},intruder:e=>{let t=[9.55*z,0,0],{w:n}=ig(e),r=e.make(`saturn`,t,ag(t)),i=v(r.ring.normal),a=od({id:`rogue`,kind:`ice`,mass:4/3*.00155*Math.PI*729,radius:9,pos:t,vel:r.vel,material:I.Ice,omega:[0,0,.09],seed:5}),o=m(i,[-1,0,0])>0?1:-1,s=v(p([-1,0,0],i,-m([-1,0,0],i))),c=v(u(s,f(h(i,s),-1.25))),l=h(i,c),d=f(i,o),_=f(c,104),y=f(v(u(u(f(d,-.8),f(l,.55)),f(c,-.12))),36),b=0,x=F*(r.mass+a.mass);for(;m(_,d)<190&&b<40;){let e=-.01;y=p(y,_,-x/g(_)**3*e*.5),_=p(_,y,e),y=p(y,_,-x/g(_)**3*e*.5),b-=e}a.pos=u(t,_),a.vel=u(r.vel,y),n.bodies.push(r,a),e.stage(n);let S=v(u(u(f(c,.85),f(l,.35)),f(d,.46)));e.film(r,null,0,430,S),e.pass(r,a,b,S)},doughnut:e=>{let{w:t}=ig(e),n=.44,r=13.5,i=3.9,a=[];for(let e=-9;e<=9;e++)for(let t=-41;t<=41;t++)for(let o=-42;o<=42;o++){let s=[(o+.5*(t&1)+.5*(e&1))*n,(t+(e&1)/3)*.381051176,e*.35925850400000003];(Math.hypot(s[0],s[1])-r)**2+s[2]**2<i*i&&a.push(s)}let o=v([-.42,-.62,.66]),s=N(o),c=h(o,s),l=od({id:`ringworld`,kind:`rock`,mass:1,radius:r,pos:[...$],vel:ag($)});t.bodies.push(l),e.stage(t),e.shape(l,rg(a.map(e=>u(u(f(s,e[0]),f(c,e[1])),f(o,e[2]))),I.Rock,n,f(o,.075))),e.film(l,null,0,58,v(u(o,f(s,.35)))),e.attend(l,14,1.5)},jupiter:e=>{lg(e,`jupiter`,`earth`,1,38,3.6,[-90,-10])},storm:e=>{let{w:t}=ig(e),n=e.make(`earth`,$,ag($));t.bodies.push(n),e.stage(t);let r=e.film(n,null,0,34,v([-.62,-.6,.42]));og(n,15,10,r);let i=v(u(u(f(r,.4),f(v(h([0,0,1],r)),-.95)),[0,0,.45])),a=N(i),o=h(i,a),s=()=>Math.random();for(let t=0;t<460;t++){let t=26+240*s()**.8,r=s()*2*Math.PI,c=n.radius*1.35*Math.sqrt(s())*(1+t/400),l=13+8*s(),p=u(f(a,Math.cos(r)*c),f(o,Math.sin(r)*c));e.rock(u(u(n.pos,f(i,t)),p),u(n.vel,f(v(d(f(p,.05*s()),f(i,t))),l)),n.radius*(.009+.034*s()**3.2),n)}e.attend(n,16,1.2)},twosuns:e=>{let t=new sd;t.jd=nf,t.beltGone=!0;let n=e.make(`star`,[0,0,0],[0,0,0]),r=e.make(`star`,[0,0,0],[0,0,0]);r.mass*=.72,r.radius*=.74,r.starTemp=4.5,r.lum=.3,r.id=`star`;let i=.42*z,a=n.mass+r.mass,o=Math.sqrt(F*a/i);n.pos=[-i*r.mass/a,0,0],r.pos=[i*n.mass/a,0,0],n.vel=[0,-o*r.mass/a,0],r.vel=[0,o*n.mass/a,0];let s=1.06*z,c=e.make(`earth`,[0,s,0],[-Math.sqrt(F*a/s)*.985,0,0]);t.bodies.push(n,r,c),e.stage(t),e.wide(),e.app.selected=c.uid},nosun:e=>{let t=sd.solarSystem(nf);e.stage(t),e.wide(),e.later(1.6,()=>{let t=e.world.byId(`sun`);t&&e.remove(t)})}},dg=5.9722,fg=1988410,pg=e=>e.kind===`star`,mg=e=>e.kind===`gas`||e.material===I.Gas?60:e.kind===`ice`||e.material===I.Ice?1.6:6,hg=e=>e.kind===`gas`||e.material===I.Gas?3.4:e.kind===`ice`||e.material===I.Ice?.45:2.5,gg=class extends K{id=`bodies`;what=`earth`;orbit=!1;b=null;seen=[0,0,0];was=!1;th;from={x:0,y:0};words={speed:()=>``,impact:()=>``};constructor(e){super(e),this.th=new ru(e),this.settings=[{kind:`catalogue`,get:()=>this.what,set:e=>{e===`solar`?(this.sb.stage(sd.solarSystem(nf)),this.app.cam.flyOverview(2.4)):this.what=e}},{kind:`seg`,label:[`Ao soltar`,`When placed`],options:[{label:[`Em repouso`,`At rest`],value:!1},{label:[`Em órbita`,`In orbit`],value:!0}],get:()=>this.orbit,set:e=>{this.orbit=e}}]}place(e,t){let n=this.afar();if(n)return f(this.app.ray(e.x,e.y),n.d);let{app:r}=this,i=r.cam.anchor&&r.scale.drawn.get(r.cam.anchor);if(!i)return f(r.ray(e.x,e.y),t*6.2);let a=d(i.x,r.camPos),o=this.aim.level(e.x,e.y,a),s=r.pick(e.x,e.y,0);if(!s)return o;let c=r.scale.drawn.get(s);return u(d(c.x,r.camPos),f(r.cam.right,c.R*1.5+t*c.k*1.5))}afar(){let{app:e}=this,t=e.cam.anchor;if(!t||!t.alive||t.kind===`star`||e.scale.w>.3)return null;let n=this.sb.make(this.what,[0,0,0],[0,0,0]);return n.kind===`star`?{n:t,d:Math.max(149597.87*Math.sqrt(n.lum),40*n.radius,60*t.radius)}:null}down(e){let t=this.afar();if(t){this.p=e;let n=this.sb.make(this.what,p(t.n.pos,this.app.ray(e.x,e.y),t.d),[...t.n.vel]);return this.sb.place(n,!0),this.orbit&&this.sb.pair(t.n,n),!0}this.p=e;let{app:n,sb:r}=this,i=n.world,a=r.make(this.what,[0,0,0],[0,0,0],i.byUid(n.selected)),o=!i.bodies.some(e=>e.alive);if(this.seen=this.place(e,a.radius),i.bodies.length>60)return!0;let s=o?u(i.origin,u(this.seen,n.camPos)):this.aim.truth(this.seen,a.radius,a.radius),c=r.make(this.what,s,[0,0,0],i.byUid(n.selected));return r.place(c),c.grabbed=!0,this.b=c,this.held=!0,this.from={x:e.x,y:e.y},this.was=n.clock.paused,n.clock.paused=!0,n.selected=c.uid,o&&this.first(c),!0}first(e){let{app:t}=this;t.cam.anchor=null,t.cam.offset=[...t.camPos],t.scale.update(t.world.bodies,t.world.origin,null,t.cam.offset,[],1),t.cam.rebase(e),t.cam.mode=`orbit`,t.cam.up=[0,0,1],t.cam.flyTo(e,{off:f(v(t.cam.offset),e.radius*5.4),up:[0,0,1],time:1.1})}pull(){let e=this.p,t=this.from.x-e.x,n=this.from.y-e.y;return{dx:t,dy:n,v:60*x((Math.hypot(t,n)-14)/300,0,1)**1.25}}up(e){this.p=e;let t=this.b;if(this.held=!1,!t)return;let n=this.pull(),r=this.app.world.hostOf(t);t.grabbed=!1,this.app.clock.paused=this.was,this.b=null,n.v>.4?(this.th.speed=n.v,this.th.release(t)):r?this.orbit?this.sb.pair(t,r):t.vel=[...r.vel]:t.vel=[0,0,0],this.th.clear()}cancel(){this.b&&=(this.sb.remove(this.b),this.app.clock.paused=this.was,null),this.th.clear(),super.cancel()}frame(e){let{app:t,box:n}=this,r=this.p,i=this.b;if(!r)return;if(i){let a=this.pull(),o=t.scale.drawn.get(i);if(!o)return;let s=d(o.x,t.camPos);if(a.v<=.4)return;n.lines.push(this.aim.segment(s,this.aim.facing(r.x,r.y,s),ml,1.4,1.5)),this.th.update(i,i,s,a.dx,a.dy,a.v,r.shift||r.alt,e),this.th.draw(i,o.R),n.readout={x:r.x,y:r.y,text:this.words.speed(this.th.shown),sub:this.th.flight?.hit&&this.th.lock?this.words.impact(this.th.flight):void 0};return}if(!t.input.overScene)return;let a=this.sb.make(this.what,[0,0,0],[0,0,0],t.world.byUid(t.selected)).radius,o=this.place(r,a),s=Math.max(a,g(o)*.012);n.lines.push(this.aim.circle(o,s,t.cam.fwd,W,1.5)),Math.abs(t.cam.fwd[2])>.12&&n.lines.push(this.aim.circle(o,s*1.7,[0,0,1],ml,1.1,.12))}},_g=class extends K{id=`swarm`;count=.5;speed=.4;last=null;dir=[1,0,0];owed=0;depth=[0,0,1];near=null;constructor(e){super(e),this.settings=[{kind:`slider`,label:[`Quantidade`,`Amount`],min:0,max:1,get:()=>this.count,set:e=>{this.count=e},show:t=>t<.34?e.say([`algumas`,`a few`]):t<.67?e.say([`muitas`,`many`]):e.say([`um enxame`,`a storm`])},{kind:`slider`,label:[`Velocidade`,`Speed`],min:0,max:1,get:()=>this.speed,set:e=>{this.speed=e},show:()=>`${Math.round(this.kms())} km/s`}]}kms(){let e=this.near??this.app.world.byUid(this.app.selected);return(e&&!pg(e)?G(e):11)*b(.15,3.2,this.speed**1.4)}pick(e){let{app:t}=this,n=null,r=1e9;for(let i of t.world.bodies){if(!i.alive||i.leaving||i.presence<.5)continue;let a=t.project(i),o=Math.hypot(a.x-e.x,a.y-e.y)-a.r;a.front&&a.r>12&&o<r&&(r=o,n=i)}return n??t.cam.anchor}down(e){this.p=e;let{app:t}=this;this.near=this.pick(e);let n=this.near,r=n&&t.scale.drawn.get(n);return n&&this.size(n)<26&&(t.selected=n.uid,t.cam.flyTo(n,{off:f(v(t.cam.arrival(n).off),n.radius*7),time:1.6})),this.held=!0,this.depth=r?d(r.x,t.camPos):f(t.cam.fwd,40),this.last=null,this.owed=0,!0}up(){this.held=!1,this.last=null}frame(){let{app:e,box:t}=this,n=this.p;if(!n)return;this.held||(this.near=this.pick(n));let r=this.near,i=r&&e.scale.drawn.get(r),a=r?r.radius:6,o=i?.k??1;i&&(this.depth=d(i.x,e.camPos));let s=this.aim.facing(n.x,n.y,this.depth),c=a*o*.34;if(t.lines.push(this.aim.circle(s,c,e.cam.fwd,this.held?hl:W,1.6,.12)),!this.held||e.cam.mode===`flight`)return;if(!this.last){this.last=s;return}let l=d(s,this.last),h=g(l);if(h<c*.05)return;this.last=s,this.dir=v(u(f(this.dir,.55),f(v(l),.45))),this.owed+=h/c*b(1.2,14,this.count);let _=r?p(r.pos,d(s,d(i.x,e.camPos)),1/o):this.aim.truth(s),y=this.dir,x=r?.vel??[0,0,0],S=()=>Math.random()*2-1;if(r){let e=this.depth,t=v(s),n=Math.min(2.1*a*o,.62*g(e)),i=m(e,t),c=m(e,e)-i*i;if(c<n*n){let a=Math.sqrt(n*n-c);_=p(r.pos,d(f(t,i-a),e),1/o),y=v(p(this.dir,t,.8*a/n))}}for(;this.owed>=1;){this.owed--;let e=[S(),S(),S()];this.sb.rock(p(_,e,a*.3),u(x,f(v(p(y,[S(),S(),S()],.05)),this.kms()*(.85+.3*Math.random()))),a*(.01+.022*Math.random()**3),r)}r&&this.sb.attend(r,4,2.2)}},e_=class extends K{id=`ring`;kind=1;b=null;r0=0;r1=0;constructor(e){super(e),this.not=[`blackhole`],this.settings=[{kind:`seg`,label:[`Feito de`,`Made of`],options:[{label:[`Gelo`,`Ice`],value:1},{label:[`Rocha`,`Rock`],value:2}],get:()=>this.kind,set:e=>{this.kind=e}}]}normal(e){let t=g(e.omega),n=t>0?f(e.omega,1/t):[0,0,1];return Math.abs(m(n,v(this.app.cam.offset)))<.08?v(u(n,f(this.app.cam.upv,.4))):n}radius(e,t){let{app:n}=this,r=n.scale.drawn.get(t),i=d(r.x,n.camPos),a=this.aim.plane(e.x,e.y,i,this.normal(t));return a?g(d(a,i))/r.R:1}down(e){this.p=e;let t=this.app.pick(e.x,e.y,30);return t?this.can(t)?(this.held=!0,this.b=t,this.r0=this.r1=0,this.app.selected=t.uid,this.size(t)<34&&this.app.cam.flyTo(t,{time:1.6}),!0):(this.box.refuse(e,t),!0):!1}up(){let e=this.b;if(this.held=!1,this.b=null,!e||!e.alive)return;let t=this.r0,n=this.r1;n-t<.12&&(t=1.45,n=2.35),this.sb.giveRing(e,t*e.radius,n*e.radius,this.kind,this.normal(e))}frame(){let{app:e,box:t}=this,n=this.p;if(!n)return;let r=this.b??e.pick(n.x,n.y,16);if(!r||!this.can(r))return;let i=e.scale.drawn.get(r),a=d(i.x,e.camPos),o=this.normal(r);if(this.b&&e.cam.mode!==`flight`){let e=x(this.radius(n,r),1,9);e>1.16&&(this.r0||=e,this.r0=Math.max(1.16,Math.min(this.r0,e)),this.r1=Math.max(this.r0,e))}let s=this.r0||1.45,c=this.r0?this.r1:2.35;t.lines.push(this.aim.circle(a,s*i.R,o,this.b?hl:W,1.7),this.aim.circle(a,c*i.R,o,this.b?hl:W,1.7));for(let e=1;e<4;e++)t.lines.push(this.aim.circle(a,b(s,c,e/4)*i.R,o,ml,1,.1))}},t_=class extends K{id=`sculpt`;brush=.35;mat=I.Rock;cells=new Map;D=null;b=null;board0=null;wait=0;dirty=!1;last=null;s=.42;constructor(e){super(e),this.settings=[{kind:`slider`,label:[`Pincel`,`Brush`],min:0,max:1,get:()=>this.brush,set:e=>{this.brush=e},show:()=>`${Math.round(this.R()*1e3).toLocaleString()} km`},{kind:`seg`,label:[`Feito de`,`Made of`],options:[{label:[`Rocha`,`Rock`],value:I.Rock},{label:[`Ferro`,`Iron`],value:I.Iron},{label:[`Gelo`,`Ice`],value:I.Ice}],get:()=>this.mat,set:e=>{this.mat=e,this.dirty=this.cells.size>0}},{kind:`button`,label:[`Soltar à gravidade`,`Let gravity have it`],run:()=>this.release(),on:()=>this.cells.size>30}]}R(){return b(1.1,5.2,this.brush)}exit(){super.exit(),this.b&&this.release()}middle(){let e=this.app.cam;return f(e.fwd,42/(2*Math.tan(e.fov/2)))}down(e){this.p=e,this.held=!0;let{app:t,sb:n}=this;if(!this.b){let e=this.middle(),r=t.world,i=r.bodies.length?this.aim.truth(e):u(r.origin,u(e,t.camPos)),a=r.hostOf({pos:i,mass:0}),o=od({id:`world`,kind:`rock`,mass:1e-4,radius:6,pos:i,vel:a?n.circular({pos:i,mass:0},a):[0,0,0]});t.clock.paused=!0,n.place(o),this.b=o,this.cells.clear(),this.board0=e;let s=n.matter.open([...i],[...o.vel],6,1);this.D=s,n.matter.adopt(s,o);let c=t.cam;c.anchor=o,c.offset=f(e,-1),c.up=c.upv,c.mode=`orbit`,c.flight=null,c.auto=null,c.shift=[0,0],t.selected=o.uid}return this.last=null,this.dab(e),!0}board(e){let{app:t}=this,n=t.scale.drawn.get(this.b),r=n?d(n.x,t.camPos):this.board0;return d(this.aim.facing(e.x,e.y,r),r)}dab(e){let t=this.board(e),n=this.last??t,r=Math.max(1,Math.ceil(g(d(t,n))/(this.R()*.35)));for(let e=1;e<=r;e++)this.stamp(u(n,f(d(t,n),e/r)));this.last=t}stamp(e){let t=this.R(),n=this.s,r=n*.8660254,i=n*.8164966;if(!(this.cells.size>56e3))for(let a=Math.ceil((e[2]-t)/i);a*i<=e[2]+t;a++)for(let o=Math.ceil((e[1]-t)/r)-1;o*r<=e[1]+t;o++)for(let s=Math.ceil((e[0]-t)/n)-1;s*n<=e[0]+t;s++){let c=[(s+.5*(o&1)+.5*(a&1))*n,(o+(a&1)/3)*r,a*i];if(_(c,e)>t)continue;let l=`${s},${o},${a}`;this.cells.has(l)||(this.cells.set(l,c),this.dirty=!0)}}move(e){this.p=e,this.held&&this.b&&this.dab(e)}up(){this.held=!1,this.last=null}flush(){if(!this.b||!this.D||!this.cells.size)return;let e=0,t=[0,0,0];for(let n of this.cells.values())t[0]+=n[0],t[1]+=n[1],t[2]+=n[2],e++;this.sb.matter.paint(this.D,this.b,rg(this.cells.values(),this.mat,this.s),f(t,1/e)),this.dirty=!1}release(){let e=this.b;e&&(this.dirty&&this.flush(),this.cells.size||this.sb.remove(e),this.b=null,this.D=null,this.cells.clear(),this.app.clock.paused=!1,this.sb.attend(e,12,2.6),this.box.active===this&&this.box.select(`hand`))}frame(e){let{app:t,box:n}=this,r=this.p;if(!r)return;if(this.b&&!this.b.alive&&(this.b=null,this.D=null,this.cells.clear()),this.b&&!t.clock.paused){this.release();return}this.wait-=e,this.dirty&&this.wait<=0&&(this.flush(),this.wait=.09);let i=this.b&&t.scale.drawn.get(this.b),a=i?d(i.x,t.camPos):this.middle();t.input.overScene&&n.lines.push(this.aim.circle(this.aim.facing(r.x,r.y,a),this.R(),t.cam.fwd,this.held?hl:W,1.7))}},n_=class extends tu{id=`laser`;power=.5;width=.35;depth=0;at=[0,0,0];pace=3.6;constructor(e){super(e),this.not=[`blackhole`];let t=e=>`${Math.round(e*100)}%`;this.settings=[{kind:`slider`,label:[`Potência`,`Power`],min:.1,max:1,get:()=>this.power,set:e=>{this.power=e},show:t},{kind:`slider`,label:[`Largura`,`Width`],min:0,max:1,get:()=>this.width,set:e=>{this.width=e},show:t}]}reach(e){return e.body.radius*b(.05,.16,this.width)}start(e){this.depth=0,this.at=d(e.at,e.body.pos)}work(e,t){let n=e.body,{app:r,sb:i}=this,a=n.radius,o=this.reach(e),s=d(e.at,n.pos),c=g(d(s,this.at));this.at=s,this.depth=Math.min(2.4*a,this.depth*Math.exp(-c/(2.5*o))+t*a*b(.1,.55,this.power));let l=r.scale.drawn.get(n),h=u(d(l.x,r.camPos),f(s,l.k)),_=v(h),y=g(h)*r.cam.fov/innerHeight,x=u(u(f(r.cam.right,g(h)*.3),f(r.cam.upv,-g(h)*.26)),f(r.cam.fwd,g(h)*.12));if(r.fx.beams.push({from:x,to:p(h,_,o*l.k*.5),width:Math.max(y*9,o*l.k*.9),color:[1,.3,.1],power:1.5+this.power*1.5}),r.fx.glows.push({at:h,r:o*l.k*5,color:f([1,.55,.25],1.5+2*this.power),sharp:5}),pg(n)){i.flare(n,e.at,t*1.6*this.power);return}let S=this.matter(n);if(!S)return;let C=G(n),w=this.local(S.D,p(e.at,_,-.2*a)),T=v(d(h,x)),E=p(T,_,-m(T,_)),D=v(u(f(_,-.9),g(E)>.001?f(v(E),.42):[0,0,0])),O=.2*a+.1*a+this.depth;this.op(S.D,{shape:`beam`,soft:.6,at:w,axis:_,length:O,radius:o*1.25,toT:hg(n)*b(.8,1.3,this.power),crack:!0,open:!0}),this.op(S.D,{shape:`beam`,soft:.25,at:w,axis:_,length:O,radius:o,open:!0,drive:u(S.t.v,f(D,C*b(.85,1.5,this.power))),grip:1-Math.exp(-t*b(8,26,this.power))})}},r_=class extends K{id=`slice`;push=.35;from=null;later=null;constructor(e){super(e),this.not=[`star`,`blackhole`],this.settings=[{kind:`slider`,label:[`Afastar as metades`,`Push the halves apart`],min:0,max:1,get:()=>this.push,set:e=>{this.push=e},show:t=>t<.03?e.say([`nada`,`not at all`]):t<.3?e.say([`elas voltam`,`they fall back`]):t<.72?e.say([`quase escapam`,`they nearly escape`]):e.say([`para sempre`,`for good`])}]}down(e){return this.p=e,this.from={x:e.x,y:e.y},this.held=!0,!0}target(e,t){let n=null,r=0;for(let i of this.app.world.bodies){if(!i.alive||i.leaving||i.presence<.5)continue;let a=this.app.project(i);if(!a.front)continue;let o=t.x-e.x,s=t.y-e.y,c=Math.max(Math.hypot(o,s),.001),l=x(((a.x-e.x)*o+(a.y-e.y)*s)/(c*c),0,1);Math.hypot(e.x+o*l-a.x,e.y+s*l-a.y)<Math.max(a.r*.96,9)&&a.r>r&&(r=a.r,n=i)}return n}up(e){let t=this.from;if(this.from=null,this.held=!1,!t)return;let n={x:e.x,y:e.y};Math.hypot(e.x-t.x,e.y-t.y)<10&&(t.y-=40,n={x:e.x+22,y:e.y+40});let r=this.target(t,n);if(!r)return;if(!this.can(r)){this.box.refuse(e,r);return}let i=v(h(this.app.ray(t.x,t.y),this.app.ray(n.x,n.y)));if(this.size(r)<60){this.app.selected=r.uid,this.app.cam.flyTo(r,{time:1.6});let e=this.app.cam;this.later={b:r,n:[m(i,e.right),m(i,e.upv),0]}}else this.cut(r,i,this.app.camPos)}cut(e,t,n){let{app:r,sb:i}=this,a=this.matter(e);if(!a)return;let o=r.scale.drawn.get(e),s=x(n?m(d(n,o.x),t)/o.k:0,-.93*e.radius,.93*e.radius),c=p(a.t.c,t,s),l=G(e)*1.35*this.push**1.25;i.matter.cut(a.D,c,t),this.op(a.D,{shape:`side`,at:c,axis:t,radius:e.radius*.05,heat:mg(e)*.05,crack:!0}),this.op(a.D,{shape:`side`,at:c,axis:t,radius:0,out:l}),i.attend(e,7,3.6),r.selected=e.uid}cancel(){this.from=null,super.cancel()}frame(){let{app:e,box:t}=this,n=this.p;if(this.later&&e.cam.mode!==`flight`){let t=this.later,n=e.cam;this.later=null,t.b.alive&&this.cut(t.b,v(u(f(n.right,t.n[0]),f(n.upv,t.n[1]))),null)}if(!n)return;if(!this.from){let r=e.pick(n.x,n.y,0);if(r&&this.can(r)){let n=e.scale.drawn.get(r);t.lines.push(this.aim.circle(d(n.x,e.camPos),n.R*1.06,e.cam.fwd,W,1.3,.12))}return}let r=this.target(this.from,n),i=e.cam.anchor&&e.scale.drawn.get(e.cam.anchor),a=r&&e.scale.drawn.get(r),o=a?p(d(a.x,e.camPos),e.cam.fwd,-a.R*1.05):i?d(i.x,e.camPos):f(e.cam.fwd,30);if(t.lines.push(this.aim.segment(this.aim.facing(this.from.x,this.from.y,o),this.aim.facing(n.x,n.y,o),r?hl:W,2.2)),a){let r=v(h(e.ray(this.from.x,this.from.y),e.ray(n.x,n.y))),i=m(d(e.camPos,a.x),r),o=a.R*a.R-i*i;o>0&&t.lines.push(this.aim.circle(p(d(a.x,e.camPos),r,i),Math.sqrt(o)*1.01,r,hl,1.6))}}},i_=class extends tu{id=`bomb`;deep=!1;tapFor=0;pace=5;charge=0;constructor(e){super(e),this.not=[`blackhole`],this.settings=[{kind:`seg`,label:[`Onde`,`Where`],options:[{label:[`Na superfície`,`At the surface`],value:!1},{label:[`No núcleo`,`In the core`],value:!0}],get:()=>this.deep,set:e=>{this.deep=e}}]}reach(e){return e.body.radius*b(.1,.34,this.charge)}start(){this.charge=.08}work(e,t){this.charge=Math.min(1,this.charge+t/2);let{app:n}=this,r=n.scale.drawn.get(e.body),i=d(r.x,n.camPos),a=.75+.25*Math.sin(this.time*(8+26*this.charge));this.p&&(this.box.readout={x:this.p.x,y:this.p.y,text:`${Math.round(this.charge*100)}%`}),this.deep?n.fx.glows.push({at:p(i,n.cam.fwd,-r.R*1.05),r:r.R*b(.2,1.1,this.charge),color:f([1,.35,.1],.25*a+.8*this.charge),sharp:2}):n.fx.glows.push({at:p(u(i,f(d(e.at,e.body.pos),r.k)),e.n,r.R*.02),r:r.R*b(.1,.45,this.charge),color:f([1,.52,.2],.6*a+1.4*this.charge),sharp:4}),this.sb.hold(e.body)}end(){this.spot&&this.detonate(this.spot,this.charge),this.charge=0}detonate(e,t){let n=e.body,{sb:r}=this;if(!n.alive)return;r.flash(n,this.deep?[0,0,0]:d(e.at,n.pos),n.radius*b(.5,1.5,t),[1,.74,.46],3+4*t,.8);let i=()=>[Math.random()-.5,Math.random()-.5,Math.random()-.5];if(pg(n)){for(let a=0;a<3+5*t;a++)r.flare(n,u(e.at,f(i(),n.radius*.8)),.8+2*t);let a=e.n;r.things.ripple(n,f(a,n.radius),.4+.6*t),r.things.tear(n,f(a,n.radius*1.14),f(v(u(a,f(i(),.3))),G(n)*b(.55,1.25,t)),n.radius*b(.1,.2,t),n.mass*2e-5*(.2+t),Math.round(b(2500,7e3,t)),1.5),r.attend(n,9,1.6);return}let a=this.matter(n);if(!a)return;let o=n.radius,s=o*(this.deep?b(.2,.44,t):b(.13,.36,t)),c=eu(n)*t*t*(this.deep?3:.05),l=Math.max(1e-12,n.mass*Math.min(.6,(s/o)**3*(this.deep?2.1:.5))),m=Math.min(6*G(n),Math.sqrt(2*c*.62/l)),h=this.deep?a.t.c:this.local(a.D,p(e.at,e.n,-.32*s));this.op(a.D,{shape:`ball`,soft:1,at:h,radius:s*1.5,out:m,heat:Math.min(60,(this.deep?.18:.05)*c/l+mg(n)*(.12+.25*t)),crack:!0}),r.attend(n,8,this.deep?4.5:5.5)}},a_=class e extends K{id=`hole`;mass=.4;static of(e){return dg*(30*fg/dg)**e}words=()=>``;constructor(t){super(t),this.settings=[{kind:`slider`,label:[`Massa`,`Mass`],min:0,max:1,get:()=>this.mass,set:e=>{this.mass=e},show:t=>this.words(e.of(t))}]}place(e){let{app:t}=this,n=t.cam.anchor&&t.scale.drawn.get(t.cam.anchor);return n?this.aim.level(e.x,e.y,d(n.x,t.camPos)):f(t.ray(e.x,e.y),60)}down(t){this.p=t;let{app:n,sb:r}=this,i=n.pick(t.x,t.y,12);if(i?.kind===`blackhole`)return r.remove(i),!0;let a=e.of(this.mass),o=this.place(t);if(i){let e=n.scale.drawn.get(i),t=d(e.x,n.camPos),r=d(o,t),a=e.R*3.2;g(r)<a&&(o=u(t,f(g(r)>1e-9?v(r):n.cam.right,a)))}let s=n.world,c=s.bodies.length?this.aim.truth(o):u(s.origin,u(o,n.camPos)),l=s.bodies.filter(e=>e.alive).sort((e,t)=>t.mass/_(t.pos,c)**3-e.mass/_(e.pos,c)**3)[0],m=r.make(`blackhole`,c,l?l.vel:[0,0,0]);if(l&&l.kind!==`star`&&_(l.pos,c)<40*l.radius){let e=d(c,l.pos),t=h([0,0,1],e);g(t)>1e-6&&(m.vel=p(l.vel,v(t),.42*Math.sqrt(F*n.nbody.gravity*(a+l.mass)/g(e))))}return m.mass=a,m.radius=r.holeRadius(a),r.place(m),n.clock.paused=!1,n.selected=m.uid,r.near(m),s.bodies.some(e=>e!==m&&e.alive)||(n.cam.anchor=m,n.cam.offset=f(o,-1),n.cam.mode=`orbit`,n.cam.up=n.cam.upv),!0}up(){}frame(){let t=this.p,{app:n,box:r}=this;if(!t||!n.input.overScene)return;let i=n.pick(t.x,t.y,12),a=this.place(t);if(i?.kind===`blackhole`){let e=n.scale.drawn.get(i);r.lines.push(this.aim.circle(d(e.x,n.camPos),e.R*1.6,n.cam.fwd,hl,2));return}let o=Math.max(this.sb.holeRadius(e.of(this.mass)),g(a)*.01);r.lines.push(this.aim.circle(a,o,n.cam.fwd,W,1.8),this.aim.circle(a,o*2.6,[0,0,1],ml,1.1,.12))}},o_=class extends K{id=`mass`;m0=1;r0=1;of=null;m=0;r=0;onPick=null;words={mass:()=>``,size:()=>``};constructor(e){super(e),this.settings=[{kind:`slider`,label:[`Massa`,`Mass`],min:-1,max:1,get:()=>this.m,set:e=>{this.m=e,this.apply()},show:()=>this.of?this.words.mass(this.of.mass):`–`,live:!0},{kind:`slider`,label:[`Tamanho`,`Size`],min:-1,max:1,get:()=>this.r,set:e=>{this.r=e,this.apply()},show:()=>this.of?this.words.size(this.of.radius):`–`,live:!0}]}enter(){this.take(this.app.world.byUid(this.app.selected)??null)}take(e){e!==this.of&&(this.of=e,this.m=this.r=0,e&&(this.m0=e.mass,this.r0=e.radius),this.onPick?.())}down(e){let t=this.app.pick(e.x,e.y,20);return t?(this.app.selected=t.uid,this.take(t),!0):!1}up(){}apply(){let e=this.of;e&&e.alive&&this.sb.resize(e,this.m0*30**this.m/e.mass,e.kind===`blackhole`?1:this.r0*3**this.r/e.radius)}frame(){let e=this.of;if(!e||!e.alive){e&&this.take(null);return}let t=this.app.scale.drawn.get(e);t&&this.box.lines.push(this.aim.circle(d(t.x,this.app.camPos),t.R*1.14,this.app.cam.fwd,W,1.5,.12))}},s_=class extends tu{id=`heat`;power=.55;area=.45;pace=3.4;constructor(e){super(e),this.not=[`blackhole`];let t=e=>`${Math.round(e*100)}%`;this.settings=[{kind:`slider`,label:[`Intensidade`,`Intensity`],min:.1,max:1,get:()=>this.power,set:e=>{this.power=e},show:t},{kind:`slider`,label:[`Área`,`Area`],min:.1,max:1,get:()=>this.area,set:e=>{this.area=e},show:t}]}reach(e){return e.body.radius*b(.2,1.1,this.area)}work(e,t){let n=e.body,r=this.p,i=!!r&&(r.shift||r.alt),{sb:a,app:o}=this,s=o.scale.drawn.get(n),c=u(d(s.x,o.camPos),f(d(e.at,n.pos),s.k));if(pg(n)){i||a.flare(n,e.at,t*this.power);return}if(o.fx.glows.push({at:p(c,e.n,s.R*.05),r:this.reach(e)*s.k*1.3,color:i?f([.35,.65,1],.1*this.power):f([1,.45,.15],.16*this.power),sharp:1.2}),i){if(n.frost=Math.min(1,n.frost+t*.45*this.power),a.hold(n),n.matter===null&&n.rest===null)return;let r=this.matter(n);r&&this.op(r.D,{shape:`ball`,soft:.8,at:this.local(r.D,e.at),radius:this.reach(e)*1.1,cool:Math.min(.9,t*2.4*this.power)});return}if(n.frost>.02&&(n.frost=Math.max(0,n.frost-t*.9*this.power),n.frost>.3))return;let l=this.matter(n);l&&this.op(l.D,{shape:`ball`,soft:.85,at:this.local(l.D,e.at),radius:this.reach(e),heat:t*this.power*mg(n)*.95}),l&&this.op(l.D,{shape:`ball`,soft:.7,at:this.local(l.D,e.at),radius:this.reach(e)*.95,open:!0,boiling:!0,drive:u(l.t.v,f(e.n,G(n)*1.15)),grip:1-Math.exp(-t*2.4*this.power)})}},c_=class extends K{id=`material`;what=I.Lava;constructor(e){super(e),this.not=[`star`,`blackhole`],this.settings=[{kind:`seg`,label:[`Transformar em`,`Turn it into`],options:[{label:[`Rocha`,`Rock`],value:I.Rock},{label:[`Ferro`,`Iron`],value:I.Iron},{label:[`Gelo`,`Ice`],value:I.Ice},{label:[`Lava`,`Lava`],value:I.Lava},{label:[`Gás`,`Gas`],value:I.Gas}],get:()=>this.what,set:e=>{this.what=e}}]}down(e){let t=this.app.pick(e.x,e.y,20);return t?this.can(t)?(this.app.selected=t.uid,this.size(t)<34&&this.app.cam.flyTo(t,{time:1.6}),this.sb.remake(t,this.what),!0):(this.box.refuse(e,t),!0):!1}up(){}frame(){let e=this.p;if(!e)return;let t=this.app.pick(e.x,e.y,12);if(!t||!this.can(t))return;let n=this.app.scale.drawn.get(t);this.box.lines.push(this.aim.circle(d(n.x,this.app.camPos),n.R*1.1,this.app.cam.fwd,W,1.7))}},l_=class extends K{id=`clone`;src=null;b=null;seen=[0,0,0];was=!1;down(e){this.p=e;let t=this.app.pick(e.x,e.y,22);return t?(this.src=t,this.held=!0,t.matter!==null&&this.sb.matter.pin(t,this.app.world),!0):!1}move(e){if(this.p=e,this.src&&!this.b&&e.moved&&!(this.src.matter!==null&&this.src.matter>=0)){this.was=this.app.clock.paused,this.app.clock.paused=!0;let e=this.app.scale.drawn.get(this.src);this.seen=d(e.x,this.app.camPos);let t=this.sb.copy(this.src);if(!t){this.app.clock.paused=this.was,this.src=null;return}t.grabbed=!0,this.b=t,this.app.selected=t.uid}}up(){let e=this.b,t=this.src;if(this.held=!1,this.src=this.b=null,t&&this.sb.matter.unpin(t),!e||!t)return;e.grabbed=!1,this.app.clock.paused=this.was;let n=d(e.pos,t.pos),r=g(n),i=(t.radius+e.radius)*1.7;r<i&&(e.pos=p(t.pos,r>1e-6?v(n):this.app.cam.right,i));let a=this.app.world.hostOf({pos:e.pos,mass:e.mass*.99,uid:e.uid});a?this.sb.pair(e,a):e.vel=[...t.vel]}cancel(){this.b&&(this.sb.remove(this.b),this.app.clock.paused=this.was),this.src&&this.sb.matter.unpin(this.src),this.b=this.src=null,super.cancel()}frame(){let e=this.p,{app:t}=this;if(!e)return;if(this.b){this.seen=this.aim.level(e.x,e.y,this.seen),this.b.pos=this.aim.truth(this.seen,this.b.radius,t.scale.drawn.get(this.b)?.R??this.b.radius),t.scale.pin(this.b,u(this.seen,t.camPos));return}let n=this.src??t.pick(e.x,e.y,14);if(n){let e=t.scale.drawn.get(n);if(!e)return;let r=d(e.x,t.camPos);this.box.lines.push(this.aim.circle(r,e.R*1.08,t.cam.fwd,W,1.6),this.aim.circle(u(r,f(t.cam.right,e.R*.28)),e.R*1.08,t.cam.fwd,ml,1.1,.12))}}},u_=class e extends K{id=`gravity`;constructor(t){super(t),this.settings=[{kind:`slider`,label:[`Força`,`Strength`],min:0,max:1,get:()=>e.back(this.app.nbody.gravity),set:t=>this.sb.setGravity(e.of(t)),show:()=>{let e=this.app.nbody.gravity;return e===1?t.say([`normal`,`normal`]):e===0?t.say([`nenhuma`,`none`]):`× ${e<1?e.toFixed(2):e.toFixed(1)}`},live:!0},{kind:`button`,label:[`Voltar ao normal`,`Back to normal`],quiet:!0,run:()=>this.sb.setGravity(1),on:()=>this.app.nbody.gravity!==1}]}static of(e){return Math.abs(e-.5)<.018?1:e<.5?Math.round(e*200)/100:Math.round(10**((e-.5)*2)*20)/20}static back(e){return e<=1?e/2:.5+Math.log10(e)/2}down(){return!1}},d_=class extends K{id=`supernova`;down(e){let{app:t,sb:n}=this,r=t.pick(e.x,e.y,30);if(r&&!pg(r)&&(r=void 0),!(r||=t.world.stars()[0])){let i=t.cam.anchor&&t.scale.drawn.get(t.cam.anchor),a=i?this.aim.level(e.x,e.y,p(d(i.x,t.camPos),t.cam.fwd,9e3)):f(t.ray(e.x,e.y),5200),o=t.world.bodies.length?this.aim.truth(a):u(t.world.origin,u(a,t.camPos));r=n.place(n.make(`star`,o,[0,0,0]),!0),t.world.bodies.some(e=>e!==r&&e.alive)||(t.cam.anchor=r,t.cam.offset=f(a,-1),t.cam.mode=`orbit`,t.cam.up=t.cam.upv)}return n.explode(r),!0}up(){}frame(){let e=this.p,{app:t}=this;if(!e)return;let n=t.pick(e.x,e.y,26);n&&pg(n)||(n=t.world.stars()[0]);let r=n&&t.scale.drawn.get(n);n&&r&&(this.box.target=n,this.box.lines.push(this.aim.circle(d(r.x,t.camPos),r.R*1.35,t.cam.fwd,hl,1.9),this.aim.circle(d(r.x,t.camPos),r.R*1.6,t.cam.fwd,W,1.2,.12)))}},f_=class extends tu{id=`antimatter`;amount=.55;tapFor=0;pace=3.6;constructor(e){super(e),this.not=[`blackhole`],this.settings=[{kind:`slider`,label:[`Tamanho do pedaço`,`Size of the piece`],min:0,max:1,get:()=>this.amount,set:e=>{this.amount=e},show:t=>t<.25?e.say([`uma migalha`,`a crumb`]):t<.6?e.say([`uma montanha`,`a mountain`]):t<.88?e.say([`um continente`,`a continent`]):e.say([`uma lua`,`a moon`])}]}reach(e){return e.body.radius*b(.09,.32,this.amount)}start(e){this.sb.drop(e.body,d(e.at,e.body.pos),e.n,this.amount)}work(){}},p_=class extends K{id=`xray`;always=!0;body=null;n=[0,0,1];depth=0;open=0;constructor(e){super(e),this.not=[`blackhole`],this.settings=[{kind:`slider`,label:[`Profundidade do corte`,`Depth of the cut`],min:-.9,max:.9,get:()=>this.depth,set:e=>{this.depth=e},show:t=>Math.abs(t)<.04?e.say([`pelo centro`,`through the centre`]):`${Math.round((1-Math.abs(t))*100)}%`},{kind:`button`,label:[`Fechar`,`Close it`],quiet:!0,run:()=>{this.body=null},on:()=>this.body!==null}]}enter(){let e=this.app.world.byUid(this.app.selected);e&&e.alive&&this.can(e)&&this.size(e)>60&&this.look(e)}exit(){super.exit(),this.body=null}look(e){this.body=e,this.app.selected=e.uid;let t=this.app.cam;this.n=v(u(u(f(t.fwd,-.9),f(t.right,.4)),f(t.upv,.16))),this.depth=0,this.open=0,pg(e)||this.sb.matter.wake([e],V)}down(e){this.p=e;let t=this.app.pick(e.x,e.y,20);return!t&&!this.body?!1:t&&!this.can(t)?(this.box.refuse(e,t),!0):(this.held=!0,t&&t!==this.body&&(this.look(t),this.size(t)<60&&this.app.cam.flyTo(t,{time:1.6})),!0)}move(e){if(this.p=e,!this.held||!this.body||!e.moved)return;let t=this.app.cam;this.n=v(A(k(t.upv,e.dx*.008),A(k(t.right,e.dy*.008),this.n)))}up(){this.held=!1}frame(e){let t=this.body,n=this.box.active===this;if(!t)this.open=0;else{if(!t.alive||!n){this.body=null;return}this.open=Math.min(1,P(this.open,1.02,.12,e)),!pg(t)&&t.matter===null&&this.sb.matter.wake([t],V);let r=this.sb.matter.domainOf(t);r&&(r.touched=0)}if(!n)return;let r=this.p;if(!t&&r){let e=this.app.pick(r.x,r.y,12);if(e&&this.can(e)){let t=this.app.scale.drawn.get(e);this.box.lines.push(this.aim.circle(d(t.x,this.app.camPos),t.R*1.08,this.app.cam.fwd,gl,1.7))}}}plane(e){let t=this.body,n=t&&this.app.scale.drawn.get(t);return!t||!n||pg(t)!==e?null:[...this.n,m(d(n.x,this.app.camPos),this.n)+b(1.15,this.depth,C(0,1,this.open))*n.R]}},m_=new URL(`thumbs-CEr5y6eS.webp`,import.meta.url).href,h_=`sun.reddwarf.bluestar.whitedwarf.asteroid.mercury.venus.earth.moon.mars.jupiter.io.europa.ganymede.callisto.saturn.enceladus.titan.uranus.neptune.triton.pluto.charon.ceres.vesta.pallas.hygiea.encke.ironball.solar`.split(`.`),g_=6,__=Math.ceil(h_.length/g_);function e1(e){let t=Math.max(0,h_.indexOf(e));return Y(`i`,{class:`thumb`,style:`background-image:url(${m_});background-size:600% ${__*100}%;background-position:${t%g_/5*100}% ${Math.floor(t/g_)/(__-1)*100}%`})}var t1=[{label:[`Mover`,`Move`],tools:[`hand`,`launch`,`pull`,`spin`]},{label:[`Criar`,`Create`],tools:[`bodies`,`swarm`,`ring`,`sculpt`]},{label:[`Destruir`,`Destroy`],tools:[`laser`,`slice`,`bomb`,`hole`]},{label:[`Transformar`,`Transform`],tools:[`mass`,`heat`,`material`,`clone`]},{label:[`Universo`,`Universe`],tools:[`gravity`,`supernova`,`antimatter`,`xray`]}],n1={hand:{name:[`Mão`,`Hand`],tip:[`Pegue e arremesse qualquer coisa`,`Grab anything and throw it`],line:[`Arraste um corpo e solte em movimento para arremessar.`,`Drag a body and let go while moving to throw it.`]},launch:{name:[`Lançar`,`Launch`],tip:[`Um canhão planetário`,`A planetary cannon`],line:[`Aponte para um mundo e dispare.`,`Point at a world and fire.`]},pull:{name:[`Puxar`,`Pull`],tip:[`Um raio trator`,`A tractor beam`],line:[`Segure para atrair matéria até o cursor. Com Shift, empurra.`,`Hold to draw matter to the cursor. With Shift it pushes.`]},spin:{name:[`Girar`,`Spin`],tip:[`Gire um mundo cada vez mais rápido`,`Turn a world faster and faster`],line:[`Arraste ao redor de um corpo para girá-lo cada vez mais rápido.`,`Drag around a body to spin it faster and faster.`]},bodies:{name:[`Corpos`,`Bodies`],tip:[`O catálogo do sistema`,`The catalogue`],line:[`Clique para colocar. Aperte, puxe e solte para arremessar.`,`Click to place. Press, pull and release to throw.`]},swarm:{name:[`Enxame`,`Swarm`],tip:[`Pinte uma chuva de asteroides`,`Paint an asteroid storm`],line:[`Pinte rochas no espaço; elas voam na direção do traço.`,`Paint rocks into space; they fly the way you stroke.`]},ring:{name:[`Anel`,`Ring`],tip:[`Dê anéis a qualquer mundo`,`Give any world rings`],line:[`Arraste para fora de um corpo para traçar o anel.`,`Drag outward from a body to lay a ring.`]},sculpt:{name:[`Esculpir`,`Sculpt`],tip:[`Desenhe com matéria`,`Draw with matter`],line:[`Pinte uma forma no vazio. Depois, solte-a à gravidade.`,`Paint a shape in empty space, then let gravity have it.`]},laser:{name:[`Laser`,`Laser`],tip:[`Corte e derreta`,`Cut and melt`],line:[`Segure e varra para cortar e derreter.`,`Hold and sweep to cut and melt.`]},slice:{name:[`Fatiar`,`Slice`],tip:[`Um corte limpo`,`One clean cut`],line:[`Trace uma linha sobre um corpo para parti-lo.`,`Draw a line across a body to part it.`]},bomb:{name:[`Bomba`,`Bomb`],tip:[`De uma cicatriz ao fim do mundo`,`From a scar to the end of the world`],line:[`Segure para carregar, solte para detonar.`,`Hold to charge, release to detonate.`]},hole:{name:[`Buraco negro`,`Black hole`],tip:[`Solte e observe`,`Drop it and watch`],line:[`Clique para soltar um. Clique nele para tirá-lo.`,`Click to drop one. Click it again to take it away.`]},mass:{name:[`Massa`,`Mass`],tip:[`Mais pesado, mais leve, maior, menor`,`Heavier, lighter, larger, smaller`],line:[`Clique em um corpo e mude seu peso e seu tamanho.`,`Click a body, then change its weight and size.`]},heat:{name:[`Calor`,`Heat`],tip:[`Um maçarico e um congelador`,`A torch and a freezer`],line:[`Segure para aquecer. Com Shift, congela.`,`Hold to heat. With Shift it freezes.`]},material:{name:[`Material`,`Material`],tip:[`Do que ele é feito?`,`What is it made of?`],line:[`Escolha do que ele é feito e clique em um corpo.`,`Choose what it is made of, then click a body.`]},clone:{name:[`Clonar`,`Clone`],tip:[`Outro, exatamente igual`,`Another one, exactly the same`],line:[`Aperte sobre um corpo e arraste uma cópia para fora.`,`Press on a body and drag out a copy.`]},gravity:{name:[`Gravidade`,`Gravity`],tip:[`Um controle para o universo inteiro`,`One dial for the whole universe`],line:[`Um só controle para o universo inteiro.`,`One dial for the whole universe.`]},supernova:{name:[`Supernova`,`Supernova`],tip:[`O fim de uma estrela`,`End a star`],line:[`Clique em uma estrela para encerrá-la.`,`Click a star to end it.`]},antimatter:{name:[`Antimatéria`,`Antimatter`],tip:[`O que ela toca desaparece`,`Whatever it touches is gone`],line:[`Solte um pedaço; o que ele tocar desaparece.`,`Drop a piece; whatever it touches is gone.`]},xray:{name:[`Raio X`,`X-ray`],tip:[`Veja por dentro`,`See inside`],line:[`Clique em um corpo para abri-lo e arraste para girar o corte.`,`Click a body to open it, then drag to turn the cut.`]}},r1={slow:{name:[`Encontro lento`,`Slow encounter`],line:[`A Terra e um mundo como Marte, tão devagar quanto a gravidade permite.`,`Earth and a Mars-size world, as slowly as gravity allows.`]},graze:{name:[`Golpe de raspão`,`Grazing blow`],line:[`O mesmo par, de lado, a 19 km/s.`,`The same pair, off to the side, at 19 km/s.`]},fast:{name:[`De frente, a toda`,`Fast head-on`],line:[`O mesmo par, em cheio, a 48 km/s.`,`The same pair, dead centre, at 48 km/s.`]},birth:{name:[`O nascimento da Lua`,`Birth of the Moon`],line:[`O impacto inclinado que pode ter nos dado a Lua.`,`The slanting impact that may have given us the Moon.`]},hole:{name:[`Planeta e buraco negro`,`Planet and black hole`],line:[`A Terra passa perto demais de um buraco negro.`,`Earth passes too close to a black hole.`]},moonfall:{name:[`A Lua cai`,`The Moon falls`],line:[`Ela para no meio da órbita. E cai.`,`It stops in its orbit. And drops.`]},intruder:{name:[`O intruso`,`The intruder`],line:[`Um planeta errante cruza os anéis de Saturno.`,`A rogue planet crosses Saturn’s rings.`]},doughnut:{name:[`Mundo-rosquinha`,`Doughnut world`],line:[`Um planeta inteiro de rocha em forma de anel.`,`A planet’s worth of rock in the shape of a ring.`]},jupiter:{name:[`A Terra encontra Júpiter`,`Earth meets Jupiter`],line:[`Um mundo pequeno desaparece em um gigante.`,`A small world disappears into a giant.`]},storm:{name:[`Tempestade de asteroides`,`Asteroid storm`],line:[`Centenas de rochas a caminho da Terra.`,`Hundreds of rocks on their way to Earth.`]},twosuns:{name:[`Dois sóis`,`Two suns`],line:[`Um planeta tentando viver ao redor de um par de estrelas.`,`A planet trying to live around a pair of stars.`]},nosun:{name:[`O Sol sumiu`,`The Sun is gone`],line:[`Cada planeta segue em linha reta, para o escuro.`,`Every planet carries on in a straight line, into the dark.`]}},i1=`orbitarium.lesson`,a1=[`throw`,`look`,`tools`,`end`],o1=class{app;ui;title=Y(`h2`);text=Y(`p`);dots=Y(`div`,{class:`dots`,"aria-hidden":`true`},...a1.map(()=>Y(`i`)));leave=Y(`button`,{class:`btn`,onclick:()=>{let e=this.step===`throw`&&this.wait===0?this.was:null;this.stop(),e?.()}});root=Y(`div`,{class:`lesson gone`,role:`status`},this.title,this.text,Y(`footer`,{},this.leave,this.dots));lines=[];step=null;a=null;b=null;t=0;wait=0;hint=!1;hooked=null;slow=!1;was=null;constructor(e,t){this.app=e,this.ui=t}first(){let e=!1;try{e=localStorage.getItem(i1)!==null}catch{}e||this.start()}start(){let{app:e,ui:t}=this,n=e.sandbox;if(!n||!t.box)return;n.replay.stop();try{localStorage.setItem(i1,`1`)}catch{}if(this.hooked!==t.box&&(this.hooked=t.box,t.box.onThrow.push((e,t)=>this.thrown(e,t))),t.box.active.cancel(),t.box.select(`hand`),e.selected=null,e.clock.paused=!1,e.exploring||e.setScale(!0),this.choose()||(n.restart(),this.choose()),!this.a||!this.b)return;let r=e.cam,i=r.isOverview,a=r.anchor,o=[...r.offset],s=[...r.up];this.was=()=>{i||!a?.alive?e.overview():r.flyTo(a,{off:o,up:s,time:1.8})},e.clock.chosen=7200,this.slow=!0,this.view(this.a,this.b),this.go(`throw`)}choose(){let e=this.app.world,t=e=>!!e&&e.alive&&!e.leaving&&e.matter===null&&e.rest===null,n=e.bodies.filter(n=>t(n)&&n.kind!==`star`&&n.kind!==`blackhole`&&n.kind!==`asteroid`&&n.kind!==`comet`&&(e.hostOf(n)?.kind??`star`)===`star`).sort((e,t)=>e.mass-t.mass),r=e.byId(`mars`),i=e.byId(`earth`);return t(r)&&t(i)?(this.a=r,this.b=i,!0):n.length>1?(this.a=n[0],this.b=n[1],!0):(this.a=this.b=null,!1)}view(e,t){let{app:n}=this,r=n.scale,i=n.world,a=Math.tan(n.cam.fov/2),o=innerWidth/innerHeight,s=i.stars()[0],c=.6,l=[0,-1,0],p=[0,0];for(let n=0;n<9;n++){let n=r.base(e.pos,i.origin,c),y=r.base(t.pos,i.origin,c),b=d(y,n),x=f(u(n,y),.5),S=Math.max(g(b)/(2*a*o*.36),8*t.radius),C=v([b[0],b[1],0]),T=[-C[1],C[0],0],E=s?d(r.base(s.pos,i.origin,c),x):[0,-1,0];m(T,E)<0&&(T=f(T,-1));let D=v(u(f(T,Math.cos(38*w)),[0,0,Math.sin(38*w)])),O=u(x,f(D,S)),k=f(D,-1),A=v(h(k,[0,0,1])),j=h(A,k),M=d(y,O),N=m(M,k);l=d(O,y),p=[m(M,A)/(N*a*o),m(M,j)/(N*a)+.1],c=r.openness(Math.min(_(O,n),_(O,y)))}n.cam.flyTo(t,{off:l,up:[0,0,1],time:2.8,shift:p})}go(e){this.step=e,this.t=0,this.wait=0,this.hint=!1,this.say(),X(this.root,`gone`,!1),X(this.ui.hotbar,`pointing`,e===`tools`),this.dots.querySelectorAll(`i`).forEach((t,n)=>X(t,`on`,n===a1.indexOf(e))),ch(this.leave,q(e===`end`?`lessonDone`:`lessonSkip`))}say(){let e=this.step;if(!e)return;let t=this.a?.id??`mars`,n=this.b?.id??`earth`;ch(this.title,q(`lesson_${e}`)),ch(this.text,q(this.hint?`lesson_miss`:`lesson_${e}Text`).replace(`{a}`,hm(t)).replaceAll(`{b}`,hm(n)).replace(`{of}`,gm(n)))}stop(){this.step===null&&this.root.classList.contains(`gone`)||(this.slow&&(this.slow=!1,this.app.clock.chosen===7200&&(this.app.clock.chosen=null)),this.step=null,this.lines=[],X(this.root,`gone`,!0),X(this.ui.hotbar,`pointing`,!1))}thrown(e,t){this.step===`throw`&&(t?(this.slow&&(this.slow=!1,this.app.clock.chosen=null),this.lines=[],X(this.root,`gone`,!0),this.wait=1):(this.hint=!0,this.say()))}did(e){this.step===`tools`&&e!==`hand`&&this.go(`end`)}frame(e){let t=this.step;if(this.lines=[],!t)return;let{app:n}=this;if(this.t+=e,t===`throw`){if(this.wait>0){let t=n.sandbox?.watch;this.wait+=e,t?.hit&&(this.wait=Math.max(this.wait,100)),(this.wait>107||this.wait>34&&this.wait<100)&&this.go(`look`);return}let{a:t,b:r}=this;if(!t?.alive||!r?.alive||t.grabbed||n.cam.mode===`flight`||!this.ui.box)return;let i=n.scale.drawn.get(t),a=n.scale.drawn.get(r);if(!i||!a)return;let o=d(i.x,n.camPos),s=d(a.x,n.camPos),c=e=>2*g(e)*Math.tan(n.cam.fov/2)/innerHeight,l=this.ui.box.aim,u=this.t/1.7%1,p=(e,t,r,i)=>{let a=l.circle(e,t+i*c(e),n.cam.fwd,f(W,r),1.8);this.lines.push(a)};p(o,i.R,1,9),p(o,i.R,.9*(1-u),9+16*u),p(s,a.R,.55,9);let m=C(0,1,u*1.15-.15),h=C(0,1,Math.min(1,u*1.15)),_=new Float32Array(56);for(let e=0;e<14;e++)_.set([...y(o,s,.06+.86*(m+(h-m)*e/13)),e/13],e*4);this.lines.push({points:_,color:[...W,.9*Math.sin(Math.PI*u)],width:2.2,dash:0})}else t===`look`?n.cam.taken>n.cam.clock-this.t&&(this.wait+=e,this.wait>1.6&&this.go(`tools`)):t===`end`&&this.t>11&&this.stop()}},s1=(e,t,n)=>`${e>=100?nh(Math.round(e)):rh(e)} ${J(e<2&&Math.abs(e-1)<.05?t:n)}`;function c1(e){return e>=89478.45?s1(e/fg,[`Sol`,`Sun`],[`sóis`,`Suns`]):e>=358.332?s1(e/1898.1,[`Júpiter`,`Jupiter`],[`Júpiteres`,`Jupiters`]):e>=.567359?s1(e/dg,[`Terra`,`Earth`],[`Terras`,`Earths`]):e>=.005?s1(e/.07346,[`Lua`,`Moon`],[`Luas`,`Moons`]):`${rh(e*1e6)} × 10¹⁸ kg`}var l1=e=>`${e<10?nh(e,1):nh(Math.round(e))} km/s`,u1=class{app;hotbar=Y(`div`,{class:`bar hotbar gone`,role:`toolbar`});strip=Y(`div`,{class:`bar strip gone`});panel=Y(`div`,{class:`tool gone`});corner=Y(`div`,{class:`bar corner`});counted=Y(`b`);pace_=Y(`b`);count=Y(`div`,{class:`count gone`},Y(`div`,{},this.counted,` ${q(`particles`)}`),Y(`div`,{},this.pace_,` ${q(`fps`)}`));note=Y(`div`,{class:`readout`},Y(`span`),Y(`small`));sheet=Y(`div`,{class:`sheet gone`});tutorial;box=null;sb=null;xray=null;tiles=new Map;pace;playBtn;replayBtn;sceneBtn;refresh=[];open_=!1;sheetOpen=!1;ago=Y(`output`);line=lh(0,1e3,1,0,e=>this.sb?.replay.seek(e/1e3),{"aria-label":q(`replaying`)});past=Y(`div`,{class:`past`},Y(`span`,{},q(`slowMotion`)),this.line,this.ago);constructor(e,t){this.app=e,t1.forEach((e,t)=>{let n=Y(`div`,{class:`group`,role:`group`,"aria-label":J(e.label)});e.tools.forEach((e,r)=>{let i=n1[e],a=Y(`button`,{class:`tile${t===0&&r<2?` tl`:t===4&&r>1?` tr`:``}`,"data-tip":J(i.tip),"aria-pressed":`false`,html:`${gh(e)}<span>${J(i.name)}</span>`,onclick:()=>this.choose(e)});this.tiles.set(e,a),n.append(a)}),this.hotbar.append(n)}),this.pace=new eg(e),this.playBtn=Y(`button`,{class:`btn icon on`,onclick:()=>this.play()}),this.replayBtn=Y(`button`,{class:`btn`,"data-tip":q(`replayTip`),html:`${gh(`replay`)}<span>${q(`replay`)}</span>`,onclick:()=>this.replay()}),this.sceneBtn=Y(`button`,{class:`btn`,"data-tip":q(`scenariosTip`),html:`${gh(`scenarios`)}<span>${q(`scenarios`)}</span>`,onclick:()=>this.showSheet(!this.sheetOpen)}),this.strip.append(this.replayBtn,this.playBtn,this.pace.root,this.past,this.sceneBtn),this.past.hidden=!0;let n=(e,t)=>Y(`button`,{class:`btn below`,"data-tip":q(`${e}Tip`),onclick:t},q(e));this.corner.append(n(`clearAll`,()=>{this.calm(),this.sb?.clear()}),n(`restart`,()=>{this.calm(),this.sb?.restart()}),n(`leave`,()=>e.leaveSandbox()),Y(`button`,{class:`btn icon below`,"data-tip":q(`helpTip`),"aria-label":q(`help`),html:gh(`help`),onclick:()=>this.tutorial.start()})),t.right.prepend(this.corner),this.corner.hidden=!0,this.tutorial=new o1(e,this);for(let e of Object.keys(r1)){let t=r1[e];this.sheet.append(Y(`button`,{class:`scene`,onclick:()=>{this.showSheet(!1),this.calm(),this.sb&&ug[e](this.sb)}},Y(`b`,{},J(t.name)),Y(`span`,{},J(t.line))))}addEventListener(`pointerdown`,e=>{this.sheetOpen&&!this.sheet.contains(e.target)&&!this.sceneBtn.contains(e.target)&&this.showSheet(!1)},!0)}get parts(){return[this.strip,this.hotbar,this.panel,this.count,this.sheet,this.tutorial.root,this.note]}get lines(){return this.sb?.replay.active?[]:[...this.box?.lines??[],...this.tutorial.lines]}plane(){return this.xray?.plane(!1)??null}star(){let e=this.xray,t=e?.plane(!0);return e?.body&&t?{body:e.body,plane:t,open:e.open}:null}opens(e){let t=this.xray?.body;return!!t&&(`bodies`in e&&e.bodies.some(e=>e.body===t)||`body`in e&&e.body===t||`near`in e&&e.near===t)}open(e){this.sb=e;let t=this.box=new nu(e),n=new iu(t),r=new au(t),i=new su(t),a=new gg(t),o=new a_(t),s=new o_(t);this.xray=new p_(t),t.say=e=>J(e),t.place=e=>q(e<.06?`headOn`:e<.42?`nearCentre`:e<.76?`offCentre`:`grazing`),t.words=e=>{let n=J(n1[t.active.id].name);return e.kind===`star`?um===`pt`?`${n} não age em estrelas`:`${n} does nothing to stars`:um===`pt`?`${n} não age em buracos negros`:`${n} does nothing to black holes`};let c=e=>e.hit?`${q(`impact`)} ${l1(e.hit.speed)} · ${Math.round(e.hit.angle)}°`:``;n.words={speed:l1,impact:c,rel:e=>`${q(`target`)}: ${mm(e.id)}`},a.words={speed:l1,impact:c},i.words=e=>{let t=g(e.omega);return t>0?`${q(`day`)}: ${oh(2*Math.PI/t/3.6)}`:``},o.words=c1,s.words={mass:c1,size:e=>ih(e*2e3)},s.onPick=()=>{t.active===s&&this.fill(s)},t.add(n,r,new ou(t),i,a,new _g(t),new e_(t),new t_(t),new n_(t),new r_(t),new i_(t),o,s,new s_(t),new c_(t),new l_(t),new u_(t),new d_(t),new f_(t),this.xray),t.onSelect.push(()=>this.mark()),this.open_=!0,this.corner.hidden=!1,this.mark(),this.tutorial.first()}shut(){this.showSheet(!1),this.tutorial.stop(),this.box?.active.exit(),this.box=null,this.xray=null,this.sb=null,this.open_=!1,this.corner.hidden=!0,this.note.style.opacity=`0`;for(let e of[this.hotbar,this.strip,this.panel,this.count])X(e,`gone`,!0)}calm(){this.sb?.replay.stop(),this.box?.active.cancel(),this.box?.select(`hand`),this.app.selected=null}choose(e){this.showSheet(!1),this.box?.select(e),this.tutorial.did(e)}play(){this.sb?.replay.active?this.sb.replay.toggle():this.app.togglePause()}replay(){let e=this.sb?.replay;e&&(this.showSheet(!1),e.active?e.stop():(this.box?.active.cancel(),this.box?.select(`hand`),this.tutorial.stop(),e.start()))}showSheet(e){this.sheetOpen=e,X(this.sheet,`gone`,!e),X(this.sceneBtn,`on`,e)}key(e){let t=this.sb?.replay;if(t?.active)switch(e){case`Escape`:return t.stop(),!0;case`Space`:return t.toggle(),!0;case`KeyP`:return this.app.dots=!this.app.dots,!0;default:return!1}switch(e){case`Escape`:return this.sheetOpen?(this.showSheet(!1),!0):(this.box?.active.cancel(),this.box?.select(`hand`),this.app.cam.mode===`flight`&&this.app.cam.interrupt(),!0);case`KeyP`:return this.app.dots=!this.app.dots,!0;default:return!1}}mark(){let e=this.box?.active;if(e){for(let[t,n]of this.tiles){let r=t===e.id;X(n,`on`,r),n.setAttribute(`aria-pressed`,String(r))}this.fill(e)}}fill(e){let t=n1[e.id];this.refresh=[];let n=[Y(`h2`,{},J(t.name)),Y(`p`,{},J(t.line))];for(let t of e.settings)n.push(...this.control(t,e));e.not.length&&n.push(Y(`div`,{class:`no`},`${q(`unavailable`)} ${e.not.map(e=>q(e===`star`?`onStar`:`onHole`)).join(um===`pt`?` nem em `:` or `)}.`)),this.panel.replaceChildren(...n)}control(e,t){if(e.kind===`slider`){let t=Y(`output`),n=1e3,r=t=>Math.round((t-e.min)/(e.max-e.min)*n),i=`s${Math.random().toString(36).slice(2,8)}`,a=lh(0,n,1,r(e.get()),t=>{e.set(e.min+t/n*(e.max-e.min)),o()},{id:i,"aria-label":J(e.label)}),o=()=>{ch(t,e.show(e.get()))};return o(),this.refresh.push(()=>{o(),a.put(r(e.get()))}),[Y(`div`,{class:`set`},Y(`label`,{for:i},J(e.label)),t,a)]}if(e.kind===`seg`){let t=e.options.length>5,n=e.options.map(n=>Y(`button`,t?{class:`slot`,"data-tip":J(n.label),"aria-label":J(n.label),onclick:()=>{e.set(n.value),i()}}:{class:`chip`,onclick:()=>{e.set(n.value),i()}},t?e1(String(n.value)):J(n.label))),r=Y(`output`),i=()=>{n.forEach((t,n)=>X(t,`on`,e.options[n].value===e.get())),t&&ch(r,J(e.options.find(t=>t.value===e.get()).label));for(let e of this.refresh)e!==i&&e()};return i(),this.refresh.push(i),[Y(`div`,{class:`set`},Y(`label`,{},J(e.label)),t?r:``,Y(`div`,{class:t?`grid six`:`seg`},...n))]}if(e.kind===`catalogue`){let t=Y(`output`),n=d1.map(t=>Y(`button`,{class:`slot`,"data-tip":f1(t),"aria-label":f1(t),onclick:()=>{e.set(t),r(),t===`solar`&&(this.app.selected=null)}},e1(t))),r=()=>{d1.forEach((t,r)=>X(n[r],`on`,t===e.get())),ch(t,f1(e.get()))};return r(),this.refresh.push(r),[Y(`div`,{class:`set`},Y(`label`,{},q(`chosen`)),t,Y(`div`,{class:`grid`},...n))]}let n=Y(`button`,{class:`wide${e.quiet?` quiet`:``}`,onclick:()=>e.run()},J(e.label)),r=()=>{n.disabled=!e.on()};return r(),this.refresh.push(r),[n]}frame(e){this.sb?.replay.active||(this.box&&this.open_&&this.box.frame(e),this.tutorial.frame(e))}update(){if(!this.open_)return;let{app:e,box:t}=this,n=e.clock,r=this.sb.replay,i=r.active,a=(i?!r.playing:n.paused)?`play`:`pause`;X(this.strip,`gone`,!1),X(this.strip,`low`,i),X(this.hotbar,`gone`,i),X(this.panel,`gone`,i||this.sheetOpen),this.replayBtn.dataset.on!==String(i)&&(this.replayBtn.dataset.on=String(i),this.replayBtn.innerHTML=`${gh(i?`back`:`replay`)}<span>${q(i?`closeReplay`:`replay`)}</span>`,this.replayBtn.dataset.tip=q(i?`closeReplayTip`:`replayTip`),X(this.replayBtn,`prime`,i),this.past.hidden=!i,this.pace.root.hidden=i,this.sceneBtn.hidden=i),this.replayBtn.disabled=!i&&!r.ready,i?(this.line.put(Math.round(r.place*1e3)),ch(this.ago,`−${nh(Math.max(0,(1-r.place)*r.length),1)} s`)):this.pace.update(),this.playBtn.dataset.s!==a&&(this.playBtn.dataset.s=a,this.playBtn.innerHTML=gh(a),this.playBtn.dataset.tip=q(a),this.playBtn.setAttribute(`aria-label`,q(a)));for(let e of this.refresh)e();X(this.count,`gone`,!e.dots),e.dots&&(ch(this.counted,nh(e.matter.total+e.rings.total)),ch(this.pace_,nh(Math.round(e.fps))));let o=i?null:t?.readout,[s,c]=this.note.children;if(o&&o.text){ch(s,o.text),ch(c,o.sub??``);let e=this.note.offsetWidth,t=o.x+22+e>innerWidth-12?o.x-22-e:o.x+22;this.note.style.transform=`translate(${Math.round(t)}px,${Math.round(Math.max(12,o.y-34))}px)`,this.note.style.opacity=`1`}else this.note.style.opacity=`0`}},d1=`sun.reddwarf.bluestar.whitedwarf.asteroid.mercury.venus.earth.moon.mars.jupiter.io.europa.ganymede.callisto.saturn.enceladus.titan.uranus.neptune.triton.pluto.charon.ceres.vesta.pallas.hygiea.encke.ironball.solar`.split(`.`),f1=e=>e===`solar`?q(`solar`):mm(e),p1=class{app;root=document.getElementById(`ui`);names;observe;sandbox;chrome=!1;hidden=!1;skip=Y(`div`,{class:`skip`},q(`skip`));constructor(e){this.app=e,this.names=new mh(e,t=>e.visit(t)),this.observe=new tg(e,()=>e.enterSandbox()),this.sandbox=new u1(e,this.observe),this.root.append(this.names.root,this.observe.back,this.observe.right,this.observe.bar,this.observe.card,...this.sandbox.parts,this.skip)}setChrome(e){this.chrome=e,e&&(this.skip.style.opacity=`0`,setTimeout(()=>this.skip.remove(),700))}toggleHidden(){this.hidden=!this.hidden,X(this.root,`off`,this.hidden)}update(e){let{app:t}=this,n=t.world.byUid(t.selected),r=t.sandbox!==null;this.names.target=this.sandbox.box?.target?.uid??null,this.names.update(e,!this.chrome||r&&t.dots),this.observe.update(n,this.chrome,r),this.sandbox.update(),document.body.style.cursor=this.names.hover===null?``:`pointer`}};document.documentElement.lang=um===`pt`?`pt-BR`:`en`;var m1=`orbitarium.back`;function h1(e,t){e.lost.then(e=>{if(e.reason===`destroyed`)return;t.stop();let n=null;try{n=JSON.parse(sessionStorage.getItem(m1+`.last`)??`null`)}catch{}let r=n&&Date.now()-n.at<6e4?n.times+1:1,i=t.world.byUid(t.selected),a={at:Date.now(),times:r,sandbox:t.sandbox!==null,body:i?.id??null};try{sessionStorage.setItem(m1,JSON.stringify(a)),sessionStorage.setItem(m1+`.last`,JSON.stringify(a))}catch{}fh(q(`lostTitle`),q(r>3?`lostOften`:`lostText`)),r<=3&&setTimeout(()=>location.reload(),1400)})}function g1(){try{let e=sessionStorage.getItem(m1);return sessionStorage.removeItem(m1),e?JSON.parse(e):null}catch{return null}}(async function(){let e=new dh,n=document.getElementById(`view`),r=await t();r.device.addEventListener(`uncapturederror`,e=>console.error(`GPU`,e.error.message));let i=new nn(r,n.getContext(`webgpu`)),a=0,o=0,s=nn.pipelineCount+ri.pipelineCount+_p.pipelineCount+rp.pipelineCount+ap.pipelineCount+lm.pipelineCount+rd.pipelineCount,c=()=>e.set(0,++a/s),l=new ri(i),u=new nl(r),d=new _p(i,u),f=new rp(i),p=new ap(i),m=new ue(r),h=new lm(i,m),g=new rd(r,u,m),_=0,v=()=>e.set(2,++_/nl.prepareSteps);await Promise.all([i.compile(c).then(()=>Promise.all([l.compile(c),d.compile(c),f.compile(c),p.compile(c),h.compile(c),g.compile(c)])),u.compile(v).then(()=>u.prepare(v)),ff(r,i,()=>e.set(1,++o/df))]),e.set(0,1),e.set(1,1),e.set(2,1);let y=new rf(r,i,l,u,d,f,p,m,h,g,n);y.ui=new p1(y),y.opening=new oa(y),h1(r.device,y);let b=g1();if(b){y.opening.end(!0),b.sandbox&&y.enterSandbox();let e=b.body?y.world.byId(b.body):void 0;e&&y.visit(e)}y.start(),await document.fonts.ready,requestAnimationFrame(()=>requestAnimationFrame(()=>e.finish()))})().catch(t=>{t instanceof e?fh(q(`noGpuTitle`),q(`noGpuText`)):(console.error(t),fh(q(`noGpuTitle`),String(t?.message??t)))});