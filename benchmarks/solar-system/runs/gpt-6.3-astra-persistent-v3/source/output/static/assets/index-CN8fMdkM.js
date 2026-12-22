(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();async function e(){let e=await navigator.gpu?.requestAdapter({powerPreference:`high-performance`});if(!e)throw Error(`WebGPU unavailable`);let t=await e.requestDevice();return t.addEventListener(`uncapturederror`,e=>console.error(e.error.message)),t}function t(e,t,n,r){return e.createBuffer({size:Math.max(4,Math.ceil(t/4)*4),usage:n,label:r})}function n(e,t,n,r=0){return e.createBindGroup({layout:t.getBindGroupLayout(r),entries:n.map((e,t)=>e?{binding:t,resource:e instanceof GPUBuffer?{buffer:e}:e}:null).filter(Boolean)})}async function r(e,t,n){let r=e.createShaderModule({code:t,label:n}),i=await r.getCompilationInfo();if(i.messages.length){let e=i.messages.map(e=>n+` `+e.lineNum+`:`+e.linePos+` `+e.message).join(`
`);if(i.messages.some(e=>e.type===`error`))throw Error(e);console.warn(e)}return r}async function i(e,t,n,r=`auto`){return e.createComputePipelineAsync({layout:r,compute:{module:t,entryPoint:n},label:n})}async function a(e,n,r=n.size,i=0){let a=t(e,r,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST,`Readback`),o=e.createCommandEncoder();o.copyBufferToBuffer(n,i,a,0,r),e.queue.submit([o.finish()]),await a.mapAsync(GPUMapMode.READ);let s=new Float32Array(a.getMappedRange().slice(0));return a.unmap(),a.destroy(),s}var o=Math.PI,s=2*o,c=o/180,l=149597870.7,u=86400,d=[1,0,0],f=[0,1,0],p=[0,0,1],m=[0,0,0],h=(e,t)=>[e[0]+t[0],e[1]+t[1],e[2]+t[2]],g=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],_=(e,t)=>[e[0]*t,e[1]*t,e[2]*t],v=(e,t,n)=>[e[0]+t[0]*n,e[1]+t[1]*n,e[2]+t[2]*n],y=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],b=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],x=e=>Math.sqrt(y(e,e)),S=(e,t)=>x(g(e,t)),C=(e,t=d)=>x(e)>1e-13?_(e,1/x(e)):[...t],w=(e,t=0,n=1)=>Math.min(Math.max(e,t),n),T=(e,t,n)=>e+(t-e)*n,E=(e,t,n)=>v(e,g(t,e),n),D=(e,t,n)=>{let r=w((n-e)/(t-e));return r*r*(3-2*r)},O=(e,t,n)=>T(e,t,1-Math.exp(-n));function k(e,t,n){let r=Math.cos(n),i=Math.sin(n);return v(v(_(e,r),b(t,e),i),t,(1-r)*y(t,e))}function A(e,t,n){let r=b(e,t),i=Math.atan2(x(r),y(e,t));return x(r)<1e-8&&(r=b(e,Math.abs(e[1])<.9?f:d)),k(e,C(r),i*n)}function j(e=9386){let t=e|0;return()=>(t^=t<<13,t^=t>>>17,((t^=t<<5)>>>0)/4294967296)}function M(e){let t=e()*2-1,n=e()*s,r=Math.sqrt(1-t*t);return[r*Math.cos(n),t,r*Math.sin(n)]}function N(e,t,n,r,i,a=d,o=f){let s=r*t*Math.sin(i)/n,c=r*r+2*e*(1/n-1/t);if(c<s*s-1e-7)throw RangeError(`Start is outside the requested orbit`);return{p:_(a,n),v:v(_(a,-Math.sqrt(Math.max(c-s*s,0))),o,s)}}function P(e,t){return Math.sqrt(2*(e.mu+t.mu)/(e.r+t.r))}var F=`// Mass is stored as the gravitational parameter, in km^3 s^-2.
// A site remembers its own material coordinates even after the parent breaks.
struct Grain {
  pos:vec4f,        // position relative to the freely falling origin, GM
  vel:vec4f,        // velocity, specific thermal energy in melt units
  rest:vec4f,       // material-space position, interaction diameter (km)
  prop:vec4f,       // parent identifier, composition, acoustic speed, damage
  aux:vec4f         // original source after a split, edit mask, spare, coordination
}
struct Moment {
  pos:vec4f,        // centre of mass and GM of a spatial block
  vel:vec4f,        // centroid velocity and effective radius squared
  info:vec4f,       // mean heat, damage, active count, mean squared speed
  spin:vec4f        // specific angular momentum, mean coordination
}
struct Source {
  p:vec4f, v:vec4f  // external position + GM, velocity + capture radius
}
struct Params {
  run:vec4f,        // particle count, step seconds, gravity, grid spacing
  frame:vec4f,      // frame acceleration, number of external bodies
  env:vec4f,        // relaxation, time within batch, cooling, unused
  sources:array<Source,48>,
}
@group(0) @binding(0) var<uniform> cfg:Params;
@group(0) @binding(1) var<storage,read> grains:array<Grain>;
@group(0) @binding(2) var<storage,read_write> out:array<Grain>;
@group(0) @binding(3) var<storage,read_write> regions:array<Moment>;
@group(0) @binding(4) var<storage,read_write> heads:array<atomic<u32>>;
@group(0) @binding(5) var<storage,read_write> links:array<u32>;

fn hash(k:vec3i)->u32 {
  let a=vec3u(k)*vec3u(73856093,19349663,83492791);
  return (a.x ^ a.y ^ a.z) & (arrayLength(&heads)-1u);
}
const GROUP=64u;
var<workgroup> mass:array<vec4f,64>;
var<workgroup> velocity:array<vec4f,64>;
var<workgroup> info:array<vec4f,64>;
var<workgroup> spin:array<vec4f,64>;
var<workgroup> reach:array<f32,64>;

// Contiguous grains start in Morton order. Each group is a soft monopole
// whose inertia sets the interior gravity profile. Accumulate around a local
// point so that variance survives even far from the origin.
@compute @workgroup_size(64)
fn moments(@builtin(global_invocation_id) id:vec3u, @builtin(local_invocation_index) l:u32,
           @builtin(workgroup_id) w:vec3u) {
  let i=id.x;
  let base=grains[w.x*GROUP].pos.xyz;
  if(i<u32(cfg.run.x)){
    let a=grains[i];
    let m=a.pos.w;
    let p=a.pos.xyz-base;
    let v=a.vel.xyz;
    if(m>0.0){
      let h=hash(vec3i(floor(a.pos.xyz / cfg.run.w)));
      links[i]=atomicExchange(&heads[h],i+1u);
      mass[l]=vec4f(p*m,m);
      velocity[l]=vec4f(v,dot(p,p)+a.rest.w*a.rest.w*0.35)*m;
      info[l]=vec4f(a.vel.w*m,a.prop.w*m,1.0,0.0);
      reach[l]=dot(p,p);
      spin[l]=vec4f(cross(p,v),a.aux.w)*m;
    }
  }
  for(var s=GROUP/2u; s>0u; s=s/2u){
    workgroupBarrier();
    if(l<s){
      mass[l]+=mass[l+s];velocity[l]+=velocity[l+s];
      info[l]+=info[l+s];spin[l]+=spin[l+s];
      reach[l]=max(reach[l],reach[l+s]);
    }
  }
  if(l==0u){
    let inv=1.0/max(1e-25,mass[0].w);
    let c=mass[0].xyz*inv;
    let v=velocity[0]*inv;
    let b=info[0];
    let L=spin[0]*inv;
    regions[w.x]=Moment(vec4f(c+base,mass[0].w),vec4f(v.xyz,max(0.001,(v.w-dot(c,c))*1.666667)),
        vec4f(b.xy*inv,b.z,sqrt(reach[0])),vec4f(L.xyz-cross(c,v.xyz),L.w));
  }
}

var<workgroup> tile:array<vec4f,64>;
var<workgroup> radii:array<f32,64>;
@compute @workgroup_size(64)
fn step(@builtin(global_invocation_id) id:vec3u,@builtin(local_invocation_index) l:u32){
  let i=id.x;
  let n=u32(cfg.run.x);
  let a=grains[min(i,n-1u)];
  let p=a.pos.xyz;
  let v=a.vel.xyz;
  let dt=cfg.run.y;
  let gravity=cfg.run.z;
  var grav=vec3f(0);
  let count=(n+GROUP-1u)/GROUP;
  for(var first=0u;first<count;first+=GROUP){
    workgroupBarrier();
    let k=min(first+l,count-1u);
    tile[l]=regions[k].pos;
    radii[l]=regions[k].vel.w;
    workgroupBarrier();
    for(var j=0u;j<min(GROUP,count-first);j++){
      let diff=tile[j].xyz-p;
      let inv=inverseSqrt(max(dot(diff,diff),radii[j]));
      grav+=diff*(inv*inv*inv*tile[j].w);
    }
  }
  if(i>=n){return;}
  if(a.pos.w<=0.0){out[i]=a;return;}
  var accel=grav*gravity-cfg.frame.xyz;
  var heat=0.0;
  var damage=a.prop.w;
  var live=a.pos.w;

  for(var k=0u;k<u32(cfg.frame.w);k++){
    let s=cfg.sources[k];
    let r=s.p.xyz+s.v.xyz*cfg.env.y-p;
    let d2=dot(r,r);
    let inv=inverseSqrt(max(d2,max(s.v.w*s.v.w,0.01)));
    accel+=r*(inv*inv*inv*s.p.w*gravity);
    if(s.v.w>0.0 && d2<s.v.w*s.v.w){live=0.0;}
  }

  let cell=vec3i(floor(p/cfg.run.w));
  var neighbors=0.0;
  var push=vec3f(0);
  // Pairwise normal forces conserve linear and angular momentum. The nonlinear
  // part limits compression at the front of a shock. Viscous work becomes heat.
  for(var z=-1;z<=1;z++){
    for(var y=-1;y<=1;y++){
      for(var x=-1;x<=1;x++){
        let bucket=cell+vec3i(x,y,z);
        var node=atomicLoad(&heads[hash(bucket)]);
        while(node!=0u){
          let j=node-1u;
          node=links[j];
          if(i==j){continue;}
          let b=grains[j];
          let r=p-b.pos.xyz;
          let d2=dot(r,r);
          let h=(a.rest.w+b.rest.w)*0.5;
          if(d2>=1.8496*h*h || d2<0.00000001 || any(vec3i(floor(b.pos.xyz/cfg.run.w))!=bucket)){continue;}
          let inv=inverseSqrt(d2);
          let normal=r*inv;
          let q=d2*inv/h;
          let compression=max(0.0,1.0-q);
          let closing=dot(b.vel.xyz-v,normal);
          let c=0.5*(a.prop.z+b.prop.z);
          let w=2.0*b.pos.w/(a.pos.w+b.pos.w)/h;
          let melt=min(1.0,(a.vel.w+b.vel.w)*0.5);
          let spring=c*c*compression*(1.0+5.0*compression*compression)*(1.0-0.14*melt);
          let visc=(0.30*c+0.82*abs(closing))*closing*min(1.0,compression*22.0);
          // Vapor pressure continues to do work during decompression. Debit
          // the corresponding energy from the hot phase as it expands.
          let vaporA=max(0.0,a.vel.w-1.65);
          let vaporB=max(0.0,b.vel.w-1.65);
          let kernel=clamp((1.36-q)*1.9,0.0,1.0);
          let pressure=2.25*(vaporA+vaporB)*kernel*kernel;
          push+=normal*(w*max(-0.1*spring,spring+visc+pressure));
          let work=(max(-1.1*spring,visc)+pressure*2.0*vaporA/max(0.0001,vaporA+vaporB))*closing*w*dt;
          heat+=work*0.098+(b.vel.w-a.vel.w)*w*c*dt*0.005*kernel;
          damage=max(damage,smoothstep(0.12,0.37,compression)*smoothstep(0.08,0.6,abs(closing)/c));
          neighbors+=1.0-smoothstep(1.0,1.3,q);
        }
      }
    }
  }
  let thermal=clamp((a.vel.w+heat)/(1.0+cfg.env.z*dt*(0.000035+0.000026*sqrt(abs(a.vel.w)))), -1.0,100.0);
  damage=max(damage,smoothstep(0.42,1.2,thermal));
  let u=(v+(accel+push)*dt)*cfg.env.x;
  out[i]=Grain(vec4f(p+u*dt,live),vec4f(u,thermal),a.rest,vec4f(a.prop.xyz,damage),vec4f(a.aux.x,0.,0.,neighbors));
}`,I=512,ee=[1.92,2.3,1.78,1.65,1.36,1.55];function te(e){return e=(e|e<<16)&50331903,e=(e|e<<8)&50393103,((e=(e|e<<4)&51130563)|e<<2)&0x9249249}function ne(e){return te(512+Math.floor(e[0]*470))|te(512+Math.floor(e[1]*470))<<1|te(512+Math.floor(e[2]*470))<<2}function re(e,t=0){let n=new Float32Array(e*20),r=j(392),i=Math.cbrt(4*Math.PI*Math.SQRT2/(3*e)),a=[],o=Math.round(1/(.825*i)),c=0;for(let n=1;n<=o;n++){let i=(n-.5)/o,l=Math.round(e*(n/o)**3)-a.length,u=s*r();for(let e=0;e<l;e++){let n=1-2*(e+.5)/l,r=Math.sqrt(1-n*n),o=u+e*2.399963229728653,s=_([Math.sin(o)*r,n,Math.cos(o)*r],i),d=t===4?.25+1.6*(1-i*i):i<.5?1.93:1;a.push({p:s,m:d,key:ne(s)}),c+=d}}a.sort((e,t)=>e.key-t.key);for(let r=0;r<e;r++){let{p:e,m:o}=a[r];n.set([...e,o/c,0,0,0,0,...e,i*1.034,0,t,ee[t],0],r*20)}return n}function ie(e,t,n=m,r=m){let i=e.slice(),a=Math.sqrt(t.mu/t.r),o=g(t.p,n),s=g(t.v,r),c=t.mat??0,l=ee[c]*a,u=_(t.axis??f,t.spin||0);for(let e=0;e<i.length;e+=20){let n=_(i.subarray(e,e+3),t.r),r=h(s,b(u,n)),a=k(k(_(n,1/t.r),t.axis??f,-(t.angle||0)),[0,0,1],-(t.tilt||0));i.set([...h(o,n),i[e+3]*t.mu,...r,t.heat??0,...a,i[e+11]*t.r,t.id,c,l,0],e)}return i}async function ae(e){let t=await r(e,F,`Material solver`),[n,a]=await Promise.all([`moments`,`step`].map(n=>i(e,t,n)));return{device:e,moments:n,step:a}}var oe=class{constructor(e,r){let i=this.device=e.device;this.core=e,this.capacity=r;let a=GPUBufferUsage,o=a.STORAGE|a.COPY_DST|a.COPY_SRC;this.buffers=[0,1].map(e=>t(i,r*20*4,o,`Matter `+e)),this.summary=t(i,Math.ceil(r/64)*64,o,`Local moments`),this.heads=t(i,4*2**Math.ceil(Math.log2(r*3)),o,`Cell heads`),this.next=t(i,r*4,o,`Cell links`),this.cfg=t(i,I*4*33,a.UNIFORM|a.COPY_DST,`Solver parameters`),this.settings=new Float32Array(I*33),this.bindings=[0,1].map(t=>Array.from({length:33},(r,a)=>{let o=[{buffer:this.cfg,offset:a*I*4,size:I*4},this.buffers[t],null,this.summary,this.heads,this.next],s=n(i,e.moments,o);return o[2]=this.buffers[1-t],[s,n(i,e.step,o)]})),this.side=0,this.count=0,this.h=0,this.dt=1/0}get data(){return this.buffers[this.side]}get bytes(){return this.count*20*4}get blocks(){return Math.ceil(this.count/64)}read(){return a(this.device,this.data,this.bytes)}append(e){let t=e.length/20;if(this.count+t>this.capacity)throw RangeError(`Matter capacity`);for(let t=0;t<e.length;t+=20){if(e[t+3]<=0)continue;let n=e[t+11];this.h=Math.max(this.h,n),this.dt=Math.min(this.dt,.165*n/e[t+14])}this.device.queue.writeBuffer(this.data,this.bytes,e),this.count+=t}evolve(e,t,n,{gravity:r=1,damping:i=1,cooling:a=1,acceleration:o=m,sources:s=[],summary:c=!0}={}){if(!this.count||t>32)throw RangeError(`Invalid solver batch`);let l=this.settings,u=t+ +!!c,d=Math.min(48,s.length);l.set([this.count,n,r,this.h*1.3601,...o,d,i,0,a,0]);for(let e=0;e<d;e++){let t=s[e];l.set([...t.p,t.mu,...t.v,t.capture||0],12+e*8)}for(let e=1;e<u;e++)l.copyWithin(e*I,0,12+d*8),l[e*I+9]=e*n;this.device.queue.writeBuffer(this.cfg,0,l,0,u*I);for(let n=0;n<u;n++){e.clearBuffer(this.heads);let r=e.beginComputePass(),[i,a]=this.bindings[this.side][n];r.setPipeline(this.core.moments),r.setBindGroup(0,i),r.dispatchWorkgroups(this.blocks),n<t&&(r.setPipeline(this.core.step),r.setBindGroup(0,a),r.dispatchWorkgroups(this.blocks),this.side=1-this.side),r.end()}}destroy(){for(let e of[...this.buffers,this.cfg,this.summary,this.next,this.heads])e.destroy()}};async function se(e,t,n=0){let r=e.device,i=new oe(e,t);i.append(re(t,n));for(let e=0;e<15;e++){let t=r.createCommandEncoder();i.evolve(t,32,i.dt,{damping:e<12?.983:.94,summary:!1}),r.queue.submit([t.finish()])}let a=await i.read();i.destroy();let o=[0,0,0],s=[];for(let e=0;e<a.length;e+=20)for(let t=0;t<3;t++)o[t]+=a[e+t]*a[e+3];for(let e=0;e<a.length;e+=20){for(let t=0;t<3;t++)a[e+t]-=o[t];s.push(x(a.subarray(e,e+3)))}s.sort((e,t)=>e-t);let c=1/(s[Math.floor(.975*t)]+.47*a[11]);for(let e=0;e<a.length;e+=20){for(let t=0;t<3;t++)a[e+t]*=c;a[e+11]*=c}return a}var L=Object.fromEntries([[`sun`,`Sol`,`Sun`,695700,0x1ee64720d2,609.12,7.25,4,0,39],[`mercury`,`Mercúrio`,`Mercury`,2439.4,22031.8686,1407.51,.034,0,1,7],[`venus`,`Vênus`,`Venus`,6051.8,324858.592,5832.54,177.36,0,2,11],[`earth`,`Terra`,`Earth`,6371,398600.4355,23.93447,23.439,0,3,14],[`mars`,`Marte`,`Mars`,3389.5,42828.3758,24.62296,25.19,0,4,10],[`jupiter`,`Júpiter`,`Jupiter`,69911,126686531.9,9.925,3.13,4,5,29],[`saturn`,`Saturno`,`Saturn`,58232,37931206.23,10.656,26.73,4,6,22],[`uranus`,`Urano`,`Uranus`,25362,5793951.3,17.24,97.77,4,7,17],[`neptune`,`Netuno`,`Neptune`,24622,6835099.97,16.11,28.32,4,8,16],[`pluto`,`Plutão`,`Pluto`,1188.3,869.61,153.293,122.53,2,9,6],[`moon`,`Lua`,`Moon`,1737.4,4902.8,655.72,6.68,0,10,4],[`io`,`Io`,`Io`,1821.49,5959.915,42.459,3.17,0,11,3],[`europa`,`Europa`,`Europa`,1560.8,3202.712,85.228,3.6,2,12,3],[`ganymede`,`Ganimedes`,`Ganymede`,2631.2,9887.832,171.709,3.3,2,13,4],[`callisto`,`Calisto`,`Callisto`,2410.3,7179.283,400.536,3.4,2,14,4],[`titan`,`Titã`,`Titan`,2574.76,8978.138,382.68,26.73,2,15,4],[`enceladus`,`Encélado`,`Enceladus`,252.1,7.211,32.885,26.73,2,16,2.3],[`triton`,`Tritão`,`Triton`,1353.4,1427.598,141.045,156.87,2,17,3],[`charon`,`Caronte`,`Charon`,606,105.88,153.293,122.53,2,18,3],[`vesta`,`Vesta`,`Vesta`,262.7,17.288,5.342,27.47,0,19,3.5],[`ceres`,`Ceres`,`Ceres`,469.7,62.628,9.074,4,2,19,4],[`pallas`,`Palas`,`Pallas`,256,13.63,7.813,84,0,19,3],[`comet`,`Halley`,`Halley`,5.5,147e-7,52.8,17,2,20,4],[`dwarf`,`Anã vermelha`,`Red dwarf`,22e4,332e8,825,11,4,0,29],[`blue`,`Estrela azul`,`Blue giant`,23e5,929e9,79,16,4,0,50],[`iron`,`Esfera de ferro`,`Iron sphere`,2800,48510,40,12,1,19,9],[`hole`,`Buraco negro`,`Black hole`,5100,0x1ee64720d2,0,24,4,21,20],[`remnant`,`Estrela de nêutrons`,`Neutron star`,14,1795e8,12e-5,6,4,0,9]].map(([e,t,n,r,i,a,o,s,l,u])=>[e,{key:e,pt:t,en:n,r,mu:i,hours:a,tilt:o*c,mat:s,map:l,wide:u}])),ce=Object.keys(L),R=e=>e?.map===0,z=e=>e?.map===21,B=e=>z(e)||R(e),le=(e,t)=>e?e.fragment?t?`Fragmento de `+e.pt:e.en+` fragment`:t?e.pt:e.en:``,ue=[[`Light leaves here eight minutes before it reaches Earth.`,`A luz que sai daqui leva oito minutos para chegar à Terra.`],[`Dawn to dawn lasts two Mercurian years.`,`Entre dois amanheceres se passam dois anos de Mercúrio.`],[`The Sun rises in the west above a sea of acid clouds.`,`O Sol nasce no oeste, sobre um mar de nuvens ácidas.`],[`All the oceans fit beneath that thin blue line.`,`Todos os oceanos cabem sob essa fina linha azul.`],[`Valles Marineris could stretch across a continent.`,`O cânion Valles Marineris atravessaria um continente.`],[`A storm larger than Earth turns inside the red spot.`,`Na mancha vermelha gira uma tempestade maior que a Terra.`],[`The main rings span nearly 280,000 km and are often just metres thick.`,`Os anéis principais têm quase 280 mil km de ponta a ponta e só alguns metros de espessura em muitos trechos.`],[`Each pole gets about 42 years of continuous daylight.`,`Cada polo passa cerca de 42 anos sob luz contínua.`],[`The winds here can outrun the speed of sound on Earth.`,`Os ventos daqui podem superar a velocidade do som na Terra.`],[`A glacier of nitrogen fills the left half of the bright heart.`,`Uma geleira de nitrogênio preenche a metade esquerda do coração claro.`],[`The same face has watched Earth for billions of years.`,`A mesma face observa a Terra há bilhões de anos.`],[`Jupiter’s tides keep hundreds of volcanoes alive.`,`As marés de Júpiter mantêm centenas de vulcões ativos.`],[`A global ocean lies under the cracked ice.`,`Um oceano global se esconde sob o gelo rachado.`],[`The only moon known to generate its own magnetic field.`,`A única lua conhecida que gera o próprio campo magnético.`],[`Ancient impact scars overlap almost everywhere.`,`Marcas de impactos antigos se sobrepõem quase por toda parte.`],[`Methane rain feeds rivers and lakes beneath the haze.`,`A chuva de metano alimenta rios e lagos sob a névoa.`],[`Ice jets from the south pole feed Saturn’s E ring.`,`Jatos de gelo do polo sul alimentam o anel E de Saturno.`],[`This moon circles Neptune against its spin.`,`Esta lua orbita Netuno no sentido contrário à rotação do planeta.`],[`Pluto and Charon always show each other the same face.`,`Plutão e Caronte mostram sempre a mesma face um ao outro.`],[`A giant crater reshaped the south pole.`,`Uma cratera gigante remodelou o polo sul.`],[`The largest resident of the asteroid belt holds water ice.`,`O maior corpo do cinturão de asteroides guarda gelo de água.`],[`Its steep orbit takes it high above the asteroid belt.`,`Sua órbita inclinada o leva bem acima do cinturão de asteroides.`],[`Both tails point away from the Sun as the ice warms.`,`As duas caudas se afastam do Sol quando o gelo esquenta.`]];function de(e,t){return ue[ce.indexOf(e.key)]?.[+!!t]||``}var et={mercury:[.387099,.205636,7.005,48.33,77.46,336],venus:[.723336,.006777,3.395,76.68,131.6,52],earth:[1.000003,.016711,0,0,102.94,139],mars:[1.52371,.093394,1.85,49.56,336.06,36],jupiter:[5.20289,.048386,1.304,100.47,14.73,131],saturn:[9.53668,.053862,2.486,113.66,92.6,236],uranus:[19.1892,.047257,.773,74.02,170.95,251],neptune:[30.06992,.00859,1.77,131.78,44.96,176],pluto:[39.482,.24883,17.14,110.3,224.07,157],vesta:[2.361,.0887,7.14,103.85,254.9,118],ceres:[2.767,.0758,10.59,80.3,153.9,62],pallas:[2.772,.2306,34.84,173.1,124.4,316],comet:[17.834,.96714,162.26,58.42,169.75,353.5]},tt={moon:[`earth`,384400,.0549,5.145,8],io:[`jupiter`,421800,.0041,.036,67],europa:[`jupiter`,671100,.009,.466,172],ganymede:[`jupiter`,1070400,.0013,.177,342],callisto:[`jupiter`,1882700,.0074,.192,219],titan:[`saturn`,1221870,.0288,.35,75],enceladus:[`saturn`,238020,.0047,.01,182],triton:[`neptune`,354760,16e-6,156.865,36],charon:[`pluto`,19596,2e-4,0,174]};function nt(e,t,n=m,r=m){let i=L[e],a=k(f,p,i.tilt);return{...i,id:t,p:[...n],v:[...r],axis:a,spin:i.hours?s/(i.hours*3600):0,angle:0,heat:0,ring:e===`saturn`?[1.113,2.34,2]:null}}function rt(e,t,n,r,i,a,o){let s=a;for(let e=0;e<12;e++)s-=(s-t*Math.sin(s)-a)/(1-t*Math.cos(s));let c=k(k(k(d,f,i-r),d,n),f,r),l=k(k(k([0,0,-1],f,i-r),d,n),f,r),u=Math.sqrt(1-t*t),p=Math.sin(s),m=Math.cos(s);return{p:h(_(c,e*(m-t)),_(l,e*u*p)),v:_(h(_(c,-p),_(l,u*m)),Math.sqrt(o/e)/(1-t*m))}}function it(){let e=ce.slice(0,23).map((e,t)=>nt(e,t+1)),t=e[0];for(let n of e.slice(1)){let r,i,a;if(tt[n.key]){let[t,o,l,u,d]=tt[n.key],f=e.find(e=>e.key===t);({p:r,v:i}=rt(o,l,u*c,0,0,d*c,f.mu+n.mu)),t!==`earth`&&(r=k(r,p,f.tilt),i=k(i,p,f.tilt)),n.host=f.id,a=o,f.v=v(f.v,i,-n.mu/(f.mu+n.mu)),f.p=v(f.p,r,-n.mu/(f.mu+n.mu)),r=h(r,f.p),i=h(i,f.v),n.period=s*Math.sqrt(a**3/(f.mu+n.mu))}else{let[e,o,u,d,f,p]=et[n.key];a=e*l,{p:r,v:i}=rt(a,o,u*c,d*c,f*c,p*c,t.mu+n.mu),n.period=s*Math.sqrt(a**3/(t.mu+n.mu))}n.p=r,n.v=i,n.a=a,n.angle=ot(n)}let n=[0,0,0],r=0;for(let t of e)n=v(n,t.v,t.mu),r+=t.mu;for(let t of e)t.v=v(t.v,n,-1/r);return e}function at(e,t){let n=C(t?g(t.p,e.p):[-.87,.35,.58]),r=C(b(f,n)),i=C(v(v(r,n,.49),f,.17));return e.key===`saturn`&&(i=C(v(i,e.axis,.22-y(i,e.axis)))),e.key===`enceladus`&&(i=C(v(v(r,n,.1),e.axis,-.13-y(r,e.axis)))),(e.key===`pluto`||e.key===`charon`)&&(i=C(v(i,e.axis,-y(i,e.axis)*.89))),i}function ot(e){let t=k(at(e,{p:m}),p,-e.tilt),n={jupiter:-34,mars:-80,earth:-155,io:74}[e.key]||0;return Math.atan2(t[0],t[2])-n*c}function st(e,t,n=1){let r=g(e.p,t.p),i=g(e.v,t.v),a=(e.mu+t.mu)*n,o=b(r,i),s=y(o,o)/a;if(!(a>0&&s>0))return;let c=g(_(b(i,o),1/a),C(r)),l=x(c);if(l>=.9999)return;let u=C(c,C(r)),d=C(b(o,u)),f=s/(1-l*l);return{u:_(u,f),v:_(d,Math.sqrt(f*s)),center:v(t.p,u,-f*l)}}var ct={home:`M21 12a9 9 0 0 1-17 4M3 12a9 9 0 0 1 17-4M4 11C7 8 21 4 22 7S10 16 4 17C0 18 1 15 3 13 M18 5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0`,pause:`M7 5h3v14H7z M14 5h3v14h-3z`,play:`M7 4l12 8-12 8z`,sandbox:`M3 7l9-5 9 5-9 5-9-5M3 8v9l9 5 9-5V8M12 12v10M7.5 4.5l9 5`,close:`M6 6l12 12M18 6L6 18`,down:`M6 9l6 6 6-6`,next:`M9 5l7 7-7 7`,replay:`M3 5v6h6M3.4 10A9 9 0 1 1 6 19M12 7v5l3.5 2`,restart:`M3 5v6h6M3 10a9 9 0 1 1 3 9`,scenario:`M9 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 7h7a3 3 0 0 1 3 3M15 17H8a3 3 0 0 1-3-3`,clear:`M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7`,leave:`M10 4H4v16h6M8 12h13M16 7l5 5-5 5`,help:`M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 5 2L12 13v1m0 3v.2`,hand:`M7 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4.5a1.5 1.5 0 0 1 3 0V14c0 5-3 7-7 7-3 0-5-2-6-4l-3-5a1.7 1.7 0 0 1 2.7-2L7 12`,launch:`M20 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M9 8l-5 5M12 12L3 21M15 15l-4 4`,pull:`M4 5v9a8 8 0 0 0 16 0V5h-5v9a3 3 0 0 1-6 0V5H4M4 9h5m6 0h5`,spin:`M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 12a8 8 0 0 1 13-6l1 1M18 3v4h-4M20 12a8 8 0 0 1-13 6l-1-1m0 4v-4h4`,bodies:`M16 14a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M16 3a5 5 0 1 1 3 9M6 16q4 0 7-5`,swarm:`M7 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 4a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 1 1 2.8 0 M14 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 11a1 1 0 1 1-2 0 1 1 0 1 1 2 0M7 19a1 1 0 1 1-2 0 1 1 0 1 1 2 0M20 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0`,ring:`M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M5 13C-9 26 36 4 18 10`,sculpt:`M9 14c6-11 11-13 12-12 1 2-4 9-10 14M10 14c-6-2-4 5-8 6 7 3 12-2 8-6`,laser:`M3 21L15 9M3 17l5-5M17 2v3m5 2h-3M17 9v4m-5-6h2M20 4l1-1`,slice:`M4 20 20 4M4 14a8 8 0 0 1 10-10M10 20a8 8 0 0 0 10-10`,bomb:`M17 14a7 7 0 1 1-14 0 7 7 0 1 1 14 0M11 7l2-3 5 3-2 3M16 5l2-3m1 4 3-1M6 14q0-3 3-4`,hole:`M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 12a9 9 0 0 1 17-4M21 12a9 9 0 0 1-17 4M2 15q9 0 20-6`,mass:`M6 8h12l3 12H3L6 8M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 12v4m-2-2h4`,heat:`M12 2c2 2 4 4 3 9l3-3c5 10-1 14-6 14S1 17 8 8l1 5c2-2 4-6 3-11z`,material:`M3 7l9-5 9 5-9 5-9-5M3 8v9l9 5 9-5V8M12 12v10M7.5 4.5l9 5`,clone:`M14 8a6 6 0 1 1-12 0 6 6 0 1 1 12 0M17 10a6 6 0 1 1-7 7`,gravity:`M12 2v13m-5-5 5 5 5-5M3 17q9 6 18 0`,nova:`M12 1l2 7 5-3-3 5 7 2-7 2 3 5-5-3-2 7-2-7-5 3 3-5-7-2 7-2-3-5 5 3z`,anti:`M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 4v16M6 12h4m-2-2v4m6-2h4`,xray:`M12 3a9 9 0 1 1-9 9h9V3M12 7a5 5 0 1 1-5 5M4 4l4 4`,aim:`M12 2v4m0 12v4M2 12h4m12 0h4M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0`,check:`M4 12l5 5L20 6`};function V(e,t=20){return`<svg aria-hidden="true" width="`+t+`" height="`+t+`" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="`+([`pause`,`play`].includes(e)?`currentColor`:`none`)+`"><path d="`+ct[e]+`"/></svg>`}var H=navigator.language.toLowerCase().startsWith(`pt`),U=(e,t)=>H?t:e,lt=H?`pt-BR`:`en`,W=e=>document.getElementById(e),G=(e,t=1)=>e.toLocaleString(lt,{maximumFractionDigits:t}),K=[.05,.25,1,5,15,30,60,120,240,360,600,900,1200,1800,3600,7200,21600,43200,u,2*u,5*u,10*u,30*u];function ut(e){return e<59.95?G(e,e<1?2:1)+` s`:e<3598?G(e/60)+` min`:e<86399.9?G(e/3600)+` h`:e<31536e3?G(e/u)+` `+(e<90720?U(`day`,`dia`):U(`days`,`dias`)):G(e/(365.25*u))+` `+U(`years`,`anos`)}function dt(e){if(e>48)return ut(e*3600);let t=Math.round(e*60);return Math.floor(t/60)+` h`+(t%60?` `+t%60+` min`:``)}function q(e,t,n,r=``,i=``){return`<button class="`+i+`" id="`+e+`" data-tip="`+n+`" aria-label="`+(t||n)+`">`+(r?V(r):``)+t+`</button>`}function en(e,t){e.value=t,e.style.setProperty(`--progress`,100*(e.value-e.min)/(e.max-e.min)+`%`)}var tn=(e,t,n=3)=>e.x<t.x+t.w+n&&e.x+e.w+n>t.x&&e.y<t.y+t.h+n&&e.y+e.h+n>t.y,nn=class{constructor(e){this.app=e,this.labels=new Map,document.documentElement.lang=lt,W(`space`).ariaLabel=U(`Solar System`,`Sistema Solar`),W(`home`).innerHTML=V(`home`,26)+U(`Overview`,`Visão geral`),W(`home`).dataset.tip=U(`Return to the whole system · Home`,`Voltar ao sistema completo · Home`),W(`home`).onclick=()=>e.home(),W(`scale`).innerHTML=q(`explore`,U(`Exploration`,`Exploração`),U(`Enlarge distant worlds`,`Ampliar mundos distantes`))+q(`real`,U(`Proportional`,`Proporcional`),U(`True sizes and distances`,`Tamanhos e distâncias reais`));for(let t of[`explore`,`real`])W(t).onclick=()=>{e.camera.explore=t===`explore`};this.clock(),this.tooltips()}clock(){let e=this.app,t=`<label id="speed"><span id="rate"></span><input id="pace" type="range" min="0" max="`+(K.length-1)+`" step="0.02" aria-label="`+U(`Simulation speed`,`Velocidade da simulação`)+`" data-tip="`+U(`Simulation speed · − / +`,`Velocidade da simulação · − / +`)+`"></label>`,n=q(`toggle`,``,U(`Pause · Space`,`Pausar · Espaço`),`pause`,`light`);W(`clock`).innerHTML=e.sandbox?q(`replay`,U(`Replay`,`Rever`),U(`Rewind the last ten seconds`,`Rever os últimos dez segundos`),`replay`)+n+t+q(`scenarios`,U(`Scenarios`,`Cenários`),U(`Load a new encounter`,`Escolher uma nova simulação`),`scenario`):t+n+q(`enter`,U(`Enter sandbox`,`Entrar no sandbox`),U(`Experiment on a copy of this system`,`Experimentar em uma cópia do sistema`),`sandbox`,`gold`),W(`toggle`).onclick=()=>e.toggle(),W(`pace`).oninput=t=>{let n=Number(t.target.value),r=Math.floor(n);e.speed(K[r]*((K[r+1]??K[r])/K[r])**+(n-r))},W(`pace`).onchange=()=>e.speed(K[Math.round(+W(`pace`).value)]),e.sandbox?(W(`scenarios`).onclick=()=>e.tools.scenarios(),W(`replay`).onclick=()=>e.replay()):W(`enter`).onclick=()=>e.enter(),this.wasPaused=void 0,this.previousRate=null}updateClock(){let e=this.app,t=e.paused,n=W(`pace`);this.wasPaused!==t&&(W(`toggle`).innerHTML=V(t?`play`:`pause`,19),W(`toggle`).ariaLabel=W(`toggle`).dataset.tip=t?U(`Play · Space`,`Continuar · Espaço`):U(`Pause · Space`,`Pausar · Espaço`),this.wasPaused=t);let r=e.displaySpeed;if(this.previousRate!==r){let e=`1 `+U(`second`,`segundo`)+` = `+ut(r);W(`rate`).textContent=e;let t=K.findIndex(e=>e>=r*.9999),i=Math.max(0,t-1),a=K[i],o=K[i+1];document.activeElement!==n||!n.matches(`:active`)?en(n,t<0?K.length-1:i+w(Math.log(r/a)/Math.log(o/a))):en(n,n.value),n.ariaValueText=e,this.previousRate=r}}info(e){let t=W(`info`);if(t.hidden=!e||this.app.sandbox,t.hidden)return;let n=[[U(`Diameter`,`Diâmetro`),G(e.r*2,0)+` km`],[U(`One rotation`,`Uma rotação`),dt(e.hours)],e.period?[U(`One orbit`,`Uma órbita`),ut(e.period)]:[U(`Surface`,`Superfície`),G(5772)+` K`]];t.innerHTML=`<h2>`+le(e,H)+`</h2>`+q(`dismiss`,``,U(`Close`,`Fechar`),`close`,`close`)+`<p>`+de(e,H)+`</p><dl>`+n.map(([e,t])=>`<div><dt>`+e+`</dt><dd>`+t+`</dd></div>`).join(``)+`</dl>`,W(`dismiss`).onclick=()=>this.info(null)}notice(e,t=2600){let n=W(`notice`);n.hidden=!1,n.textContent=e,clearTimeout(this.timer),this.timer=setTimeout(()=>n.hidden=!0,t)}tooltips(){let e=W(`tip`),t,n=()=>{clearTimeout(t),e.hidden=!0};document.addEventListener(`pointerover`,r=>{let i=r.target.closest(`[data-tip]`);i&&!i.contains(r.relatedTarget)&&(n(),t=setTimeout(()=>{if(!i.isConnected||!i.matches(`:hover`)||!i.dataset.tip)return;e.textContent=i.dataset.tip,e.hidden=!1;let t=i.getBoundingClientRect();e.style.left=w(t.left+t.width*.5-e.offsetWidth*.5,10,innerWidth-e.offsetWidth-10)+`px`,e.style.top=(t.top<90?t.bottom+10:t.top-10-e.offsetHeight)+`px`},540))}),document.addEventListener(`pointerout`,e=>{e.target.closest(`[data-tip]`)?.contains(e.relatedTarget)||n()}),document.addEventListener(`pointerdown`,n)}names(){let e=this.app,t=e.camera,n=[`clock`,`home`,`corner`,`info`,`panel`,`dock`,`popup`,`guide`,`readout`].map(W).filter(e=>!e.hidden).map(e=>{let t=e.getBoundingClientRect();return{x:t.x,y:t.y,w:t.width,h:t.height}}),r=t.chart,i=r.get(t.focus),a=r.bodies.filter(e=>e.screen.z>0&&e.px>=5&&e.px<t.width*.8&&!e.body.dispersed),o=new Set,s=``,c=r.bodies.slice().sort((e,n)=>{let r=e=>e.body.host===t.focus?3:e.body.host?0:e.body.map===19?.1:1;return r(n)-r(e)||n.px-e.px});for(let r of c){let c=r.body,l=!!c.host||c.map===19,{x:u,y:d,z:f}=r.screen,p=t.width,m=t.height;if(c.dispersed||r.px>Math.min(106,.13*m)||c.noLabel||e.debug)continue;let h=i&&(c.host===i.body.id||i.body.host===c.id),g=u<30||u>p-30||d<44||d>m-58||f<0,_=h&&Math.hypot(u-i.screen.x,d-i.screen.y)<i.px+47,v=(g||_)&&h&&i.px>42;if(!v&&(g||l&&r.px<1.3&&t.explore&&!h||r.px<.4&&t.explore&&!h)||!v&&i&&i.px>58&&!h&&r.px<2||e.sandbox&&e.fields?.length&&r.px>25)continue;let y=r.px<3.6&&!v,b=this.labels.get(c.id);if(!b){let t=document.createElement(`button`);t.onclick=()=>{let t=e.bodies.find(e=>e.id===c.id);t&&e.fly(t)},W(`names`).append(t),b={el:t},this.labels.set(c.id,b)}let x=b.el,S=+!!y+(v?2:0)+(l?4:0),C=le(c,H);(b.type!==S||b.word!==C)&&(b.type=S,b.word=C,x.className=`name`+(l?` minor`:``)+(v?` edge`:``),x.innerHTML=(y?`<i class="pin"></i>`:``)+C+(v?V(`next`,13):``),x.dataset.tip=U(`Fly to `,`Viajar até `)+C,x.hidden=!1,b.w=x.offsetWidth,b.h=x.offsetHeight);let{w:T,h:E}=b,D=Math.max(1,r.px*(c.ring?1.48:1)),O;if(v){let e=Math.sign(f)||1,t=w((d-m*.5)*e/Math.max(1,Math.abs(u-p*.5)),-.73,.73),n=(u-p*.5)*e>0?p-T-25:25,r=m*.45+t*m*.36;O=[0,1,-1,2,-2,3,-3,4,-4,5,-5].map(e=>[n,r+e*(E+9)])}else if(O=[[u-T*.5,d+D+3],[u-T*.5,d-D-4-E],[u+D+3,d-E*.5],[u-D-3-T,d-E*.5],[u+D*.72,d+D*.72],[u-D*.72-T,d-D*.72-E],[u+D*.72,d-D*.72-E],[u-D*.72-T,d+D*.72]],y){O.unshift([u-10,d-E*.5]);for(let e of[1,-1])for(let n=1;n<=(t.explore?2:4);n++){let t=e*(21+9*n)-(e===-1?T:0);O.push([u+t,d-E*.5-n*(E+6)],[u+t,d-E*.5+n*(E+6)])}}for(let[e,t]of O){let i={x:e,y:t,w:T,h:E};if(!(e<10||t<10||e+T>p-10||t+E>m-10||n.some(e=>tn(e,i)))&&!a.some(n=>n!==r&&Math.hypot(w(n.screen.x,e,e+T)-n.screen.x,w(n.screen.y,t,t+E)-n.screen.y)<n.px+4)){if(x.hidden=!1,x.style.translate=e.toFixed(2)+`px `+t.toFixed(2)+`px`,y&&Math.hypot(u-e-10,d-t-E*.5)>14){let n=e+10,r=t+E*.5;s+=`<path d="M`+u.toFixed(1)+` `+d.toFixed(1)+`L`+n.toFixed(1)+` `+r.toFixed(1)+`" stroke="#9dabbd" stroke-width=".75" opacity=".65"/><circle cx="`+u.toFixed(1)+`" cy="`+d.toFixed(1)+`" r="2" fill="#ebeef3"/>`}o.add(c.id),n.push(i);break}}}this.leaders!==s&&(W(`leaders`).innerHTML=s,this.leaders=s);for(let[e,{el:t}]of this.labels)r.get(e)?o.has(e)||(t.hidden=!0):(t.remove(),this.labels.delete(e))}update(){let e=this.app,t=e.camera;W(`ui`).hidden=t.opening||!!e.hidden,W(`ui`).hidden||(this.scale!==t.explore&&(this.scale=t.explore,W(`explore`).ariaPressed=String(t.explore),W(`real`).ariaPressed=String(!t.explore)),this.updateClock(),e.sandbox&&e.tools?.update(),this.names())}},rn=`
struct Grain {pos:vec4f,vel:vec4f,rest:vec4f,prop:vec4f,aux:vec4f}
@group(0) @binding(0) var<storage,read> a:array<Grain>;
@group(0) @binding(1) var<storage,read> b:array<Grain>;
@group(0) @binding(2) var<storage,read_write> output:array<Grain>;
@group(0) @binding(3) var<uniform> f:vec4f;
@compute @workgroup_size(128)
fn interpolate(@builtin(global_invocation_id) inv:vec3u){
 let i=inv.x;
 if(i>=u32(f.y)){return;}
 let x=a[i];
 let y=b[i];
 var g=x;
 if(x.prop.x==y.prop.x && x.pos.w>0. && y.pos.w>0.){
   g.pos=mix(x.pos,y.pos,f.x);
   g.vel=mix(x.vel,y.vel,f.x);
   g.prop=mix(x.prop,y.prop,f.x);
   g.aux=mix(x.aux,y.aux,f.x);
 }
 output[i]=g;
}`,an=325058560;function on(e){let{field:t,...n}=e;return structuredClone(n)}var sn=class{constructor(e){this.app=e,this.clock=0,this.frames=[],this.bytes=0,this.cache=[]}async init(){this.pipeline=await i(this.app.device,await r(this.app.device,rn,`State interpolation`),`interpolate`)}drop(){let e=this.frames.shift();this.bytes-=e.size;for(let t of e.fields)t.buf.destroy();for(let t of e.dust)t.buf.destroy()}clear(){for(this.close();this.frames.length;)this.drop();this.clock=0,this.next=0}record(e,n){let r=this.app;if(r.paused||r.playback||r.pointer.drag?.held||(this.clock+=n,this.clock<(this.next||0)))return;let i=r.debris.pools,a=r.fields.reduce((e,t)=>e+t.solver.bytes,0)+i.reduce((e,t)=>e+t.count*48,0);for(this.next=this.clock+w(10.5*a/an,.055,.52);this.frames.length&&(this.clock-this.frames[0].time>10.2||this.bytes+a>an);)this.drop();let o=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC,s=(n,i)=>{let a=t(r.device,i,o,`Replay sample`);return i&&e.copyBufferToBuffer(n,0,a,0,i),a},c=r.fields.map(e=>({buf:s(e.solver.data,e.solver.bytes),count:e.solver.count,alive:e.alive,members:e.members.map(e=>({id:e.b.id,heat:e.heat,count:e.count})),cool:e.cool,sleep:e.sleep?structuredClone(e.sleep):null,p:[...e.p],v:[...e.v]})),l=i.map(e=>({buf:s(e.buf,e.count*48),live:e.live,count:e.count,kind:e.kind,mat:e.mat,shift:[...e.shift],id:e.b?.id,dynamic:e.dynamic})),u=r.world.nova,d=u?{r:u.r,id:u.star.id}:null;this.bytes+=a,this.frames.push({time:this.clock,sim:r.time,fields:c,dust:l,bodies:r.bodies.map(on),gravity:r.gravity,pivot:[...r.camera.pivot],range:r.camera.range,cut:structuredClone(r.cut),nova:d,size:a})}toggle(){let e=this.app;if(e.playback)return this.close();if(this.frames.length<2)e.ui.notice(U(`Run the simulation to record a replay.`,`Inicie a simulação para gravar uma repetição.`));else{e.pointer.cancel(),e.playback={saved:{...e.camera,keys:new Set},t:this.frames[0].time,paused:!1,index:0,debug:e.debug,live:e.paused,speed:.36},e.camera.stop(!1),e.camera.focus=0,e.camera.free=null,e.camera.keys.clear(),W(`popup`).hidden=!0,W(`ui`).classList.add(`watching`),W(`replay`).classList.add(`recorded`),W(`replay`).lastChild.textContent=U(`Back to live`,`Voltar ao presente`),W(`replay`).dataset.tip=U(`Close replay · Esc`,`Fechar repetição · Esc`),W(`scenarios`).disabled=!0,W(`pace`).disabled=!0,W(`panel`).hidden=!0,W(`guide`).hidden=!0,W(`names`).hidden=!0,W(`leaders`).style.display=`none`;for(let e of document.querySelectorAll(`#dock button,#actions button`))e.disabled=!0}}close(){let e=this.app;if(e.playback){for(let e of this.cache)e.uniform?.destroy(),e.mix?.destroy(),e.buf?.destroy();this.cache=[],Object.assign(e.camera,e.playback.saved),e.paused=e.playback.live,e.debug=e.playback.debug,e.playback=null,W(`ui`).classList.remove(`watching`),W(`panel`).hidden=!1,W(`names`).hidden=!1,W(`leaders`).style.display=``;for(let e of document.querySelectorAll(`#dock button,#actions button`))e.disabled=!1;e.tools.lastId=-1,e.ui.clock()}}draw(e){let r=this.app,i=r.camera,a=r.playback,o=r.device,s=this.frames.at(-1);for(a.paused||(a.t=Math.min(s.time,a.t+e*a.speed)),a.t>=s.time&&(a.paused=!0);this.frames[a.index+1]?.time<=a.t;)a.index++;let c=this.frames[a.index],l=this.frames[a.index+1]||c,u=c===l?0:w((a.t-c.time)/(l.time-c.time)),d=c.bodies.map((e,t)=>{let n=l.bodies[t]?.id===e.id?l.bodies[t]:e;return{...e,p:E(e.p,n.p,u),angle:Math.abs(n.angle-e.angle)>Math.PI?e.angle:T(e.angle,n.angle,u)}}),f=e=>d.find(t=>t.id===e),p=o.createCommandEncoder(),m=c.fields.map((e,r)=>{let i=this.cache[r]??={},a=l.fields[r],s=a?.count===e.count&&a?.members[0]?.id===e.members[0]?.id?a:e;(!i.buf||i.buf.size<e.buf.size)&&(i.buf?.destroy(),i.uniform?.destroy(),i.uniform=null,i.buf=t(o,e.buf.size,GPUBufferUsage.STORAGE,`Interpolated state`),i.mix??=t(o,16,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,`Replay fraction`)),o.queue.writeBuffer(i.mix,0,new Float32Array([u,e.count,0,0]));let c=p.beginComputePass();c.setPipeline(this.pipeline),c.setBindGroup(0,n(o,this.pipeline,[e.buf,s.buf,i.buf,i.mix])),c.dispatchWorkgroups(Math.ceil(e.count/128)),c.end(),i.solver={count:e.count,buffers:[i.buf],side:0},i.members=e.members.map(e=>({...e,b:f(e.id)})).filter(e=>e.b);for(let{b:e}of i.members)e.field=i;return i.p=E(e.p,s.p,u),i.alive=e.alive,i.sleep=e.sleep,i.cool=e.cool,i}).filter(e=>e.members.length),h=r.debris.historic(c.dust,f);i.free||(i.pivot=E(c.pivot,l.pivot,u),i.manual||(i.range=i.goal=T(c.range,l.range,u))),i.step(e,d,!0);let g={camera:i,bodies:d,fields:m,debris:h,sandbox:!0,world:{nova:c.nova?{star:f(c.nova.id),r:c.nova.r}:null},time:T(c.sim,l.sim,u),elapsed:0,cut:c.cut,gravity:c.gravity,debug:r.debug};r.renderer.render(g,e,p),W(`ui`).hidden=r.hidden,W(`rate`).textContent=G(a.t-this.frames[0].time,1)+` s  ·  `+G(a.speed,2)+`×`,a.toggled!==a.paused&&(a.toggled=a.paused,r.paused=a.paused,r.ui.updateClock());let _=m.reduce((e,t)=>e+t.alive,0)+c.dust.reduce((e,t)=>e+t.live,0);W(`readout`).hidden=!r.debug,W(`readout`).textContent=G(_,0)+` `+U(`particles`,`partículas`)+` · `+Math.round(r.fps)+` fps`}},cn=class{constructor(e){this.app=e}first(){try{if(localStorage.getItem(`orbitarium.lesson`))return}catch{}this.open()}open(){let e=this.app,t=W(`guide`);if(!t.hidden)return this.close();try{localStorage.setItem(`orbitarium.lesson`,`seen`)}catch{}e.tools.select(`hand`),t.hidden=!1,W(`panel`).hidden=!0,t.innerHTML=`<h2>`+V(`hand`,22)+U(`Throw a planet`,`Arremesse um planeta`)+`</h2><p>`+U(`Try a throw with Mars and Earth. Restart brings back your Solar System.`,`Experimente arremessar Marte contra a Terra. Reiniciar traz seu Sistema Solar de volta.`)+`</p><div class="lesson-actions">`+q(`learn`,U(`Try it`,`Experimentar`),U(`Set up two worlds`,`Posicionar dois mundos`),``,`gold`)+q(`skip`,U(`Skip`,`Pular`),U(`Continue in the sandbox`,`Continuar no sandbox`))+`</div>`,W(`skip`).onclick=()=>this.close(),W(`learn`).onclick=()=>this.practice()}practice(){let e=this.app;e.wipe(),e.world.create(`earth`,[10700,0,0]),e.world.create(`mars`,[-13700,0,0]),e.camera.restore({pivot:[...m],range:52100,dir:[...p],focus:0,explore:!0}),e.world.holdUntil=1/0,this.lesson=!0,W(`guide`).hidden=!1,W(`panel`).hidden=!0,W(`tool-hand`).classList.add(`guide-mark`),W(`guide`).innerHTML=`<h2>`+V(`hand`,22)+U(`Use the Hand`,`Use a Mão`)+`</h2><p>`+U(`Drag Mars toward Earth. Let go while your mouse is still moving.`,`Arraste Marte em direção à Terra. Solte com o mouse ainda em movimento.`)+`</p>`+q(`skip`,U(`Skip`,`Pular`),U(`Return to your system`,`Voltar ao seu sistema`),``,`secondary`),W(`skip`).onclick=()=>e.restart()}thrown(){this.lesson&&(this.close(),this.app.ui.notice(U(`Gravity takes it from here. Try the other tools below.`,`Agora é com a gravidade. Experimente as outras ferramentas abaixo.`),3e3))}close(){clearTimeout(this.timer),this.lesson&&(this.app.world.holdUntil=0),this.lesson=!1,W(`guide`).hidden=!0,W(`panel`).hidden=!this.app.sandbox,W(`tool-hand`)?.classList.remove(`guide-mark`)}};function ln(e,t){for(let n=0;n<e.length;n++){let r=e[n],i=r.p,a=r.v;if(!(r.mu<=0))for(let o=n+1;o<e.length;o++){let n=e[o],s=n.p,c=n.v;if(n.mu<=0||r.field&&r.field===n.field)continue;let l=s[0]-i[0],u=s[1]-i[1],d=s[2]-i[2],f=.97*(r.r+n.r),p=Math.max(l*l+u*u+d*d,f*f),m=t/(p*Math.sqrt(p)),h=m*n.mu,g=m*r.mu;a[0]+=h*l,a[1]+=h*u,a[2]+=h*d,c[0]-=g*l,c[1]-=g*u,c[2]-=g*d}}}function un(e,t,n=1){n&&ln(e,t*.5*n);for(let n of e)n.p[0]+=n.v[0]*t,n.p[1]+=n.v[1]*t,n.p[2]+=n.v[2]*t,n.angle=(n.angle+n.spin*t)%s;n&&ln(e,t*.5*n)}function dn(e,t,n=1,r){let i=[0,0,0];for(let a of t){if(a===r||a.field&&a.field===r)continue;let t=g(a.p,e),o=Math.max(a.r*a.r,y(t,t)),s=a.mu*n/(o*Math.sqrt(o));i[0]+=t[0]*s,i[1]+=t[1]*s,i[2]+=t[2]*s}return i}function J(e,t,n){let r=null,i=0;for(let a of t){if(a===n)continue;let t=g(a.p,e),o=a.mu/Math.max(y(t,t),a.r*a.r);o>i&&(r=a,i=o)}return r}function er(e,t,n,r=1,i=f){let a=J(e,t,n);if(!a)return[...m];let o=g(e,a.p);return v(a.v,C(b(i,o)),Math.sqrt(r*a.mu/Math.max(x(o),a.r)))}function tr(e,t,n=1){let r=t;for(let t=0;t<180&&r>1e-8;t++){let t=Math.min(300,r);un(e,t,n),r-=t}return t-r}function nr(e,t,n=1){let r=g(e.p,t.p),i=g(e.v,t.v),a=x(r),o=n*(e.mu+t.mu),s=x(i),c=e.r+t.r,l=-y(r,i)/Math.max(.001,a),u=b(r,i),d=y(u,u),f=o>0?1+(s*s-2*o/a)*d/(o*o):0,p=o>0?d/(o*(1+Math.sqrt(Math.max(0,f)))):Math.sqrt(d)/Math.max(.001,s),m=n?Math.max(2.4*e.r*Math.cbrt(t.mu/e.mu),2.4*t.r*Math.cbrt(e.mu/t.mu)):0;return{d:a,speed:s,inward:l,contact:c,peri:p,tidal:m,edge:Math.max(c*1.65,m*1.33),capture:a<=c&&B(e)&&B(t)}}var rr=65536,Y=class{constructor(e,n,r=m,i=rr){this.app=e,this.p=[...n],this.v=[...r],this.solver=new oe(e.solver,i),this.members=[],this.age=0,this.time=0,this.alive=0,this.stepLimit=1/0,this.extent=0,this.calm=0,this.pending=!1,this.dead=!1,this.staging=t(e.device,Math.max(this.solver.summary.size,262144),GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ,`Telemetry`),e.fields.push(this)}reserve(e){if(e<=this.solver.capacity)return!0;if(e>262144)return!1;let t=this.solver,n=this.app.device,r=this.solver=new oe(this.app.solver,2**Math.ceil(Math.log2(e))),i=n.createCommandEncoder();return i.copyBufferToBuffer(t.data,0,r.data,0,t.bytes),r.count=t.count,r.h=t.h,r.dt=t.dt,n.queue.submit([i.finish()]),t.destroy(),this.uniform?.destroy(),this.uniform=null,this.groups=null,!0}add(e,t,n){let r=n??ie(this.app.templates.get(t),e,this.p,this.v),i=r.length/20;if(i%64!=0||!this.reserve(i+this.solver.count))return!1;let a=this.solver;return this.members.push({b:e,start:a.count,count:i}),e.field=this,this.alive+=i,a.append(r),this.extent=Math.max(this.extent,e.r),this.age=0,!0}get limit(){return this.sleep?1/0:Math.min(this.solver.dt,this.stepLimit)}get size(){return this.members[0].b.r}turn(e,t,n){e.pose&&n&&(e.pose=e.pose.map(e=>k(e,t,n)))}coast(e){this.sleep.angle=(this.sleep.angle+e*this.sleep.rate)%s,this.cool=(this.cool??1)*Math.exp(-66e-6*e),this.turn(this.members[0].b,this.sleep.axis,e*this.sleep.rate)}integrate(e,t){if(this.sleep){this.coast(t);return}let n=this.solver,r=this.app,i=Math.min(32,Math.ceil(t/this.limit));if(!i||!n.count)return;let a=t/i;this.age+=t,this.time+=t;for(let e of this.members){let n=e.b;n.pose||=[k(k(d,p,n.tilt),n.axis,n.angle),[...n.axis],k(p,n.axis,n.angle)],this.turn(n,e.pole||n.axis,t*(e.rate??n.spin))}let o=r.bodies.filter(e=>e.field!==this&&e.mu>0),s=dn(this.p,o,r.gravity),c=o.map(e=>({p:g(e.p,this.p),v:g(e.v,this.v),mu:e.mu,capture:R(e)||z(e)?e.r:0}));n.evolve(e,i,a,{gravity:r.gravity,acceleration:s,sources:c,summary:!this.pending}),this.p=v(v(this.p,this.v,t),s,.5*t*t),this.v=v(this.v,s,t),this.pending||(this.capture={time:this.time,p:[...this.p],v:[...this.v],members:this.members.slice()},e.copyBufferToBuffer(n.summary,0,this.staging,0,n.blocks*64))}after(){let e=this.capture;if(!(!e||this.pending||this.dead))return this.capture=null,this.pending=!0,this.staging.mapAsync(GPUMapMode.READ).then(()=>{if(this.dead)return;let t=new Float32Array(this.staging.getMappedRange());this.measure(t,e),this.staging.unmap()}).catch(e=>{this.dead||console.error(e)}).finally(()=>{this.pending=!1})}measure(e,t){if(this.sleep||this.dead)return;let n=this.time-t.time,r=0;this.clusters=[];for(let i of t.members){let{b:a,start:o,count:s}=i;if(a.field!==this)continue;let c=0,l=0,u=0,d=0,f=[0,0,0],p=[0,0,0],m=[0,0,0],T=0,E=0,D=0,O=[0,0,0];for(let n=o/64;n<(o+s)/64;n++){let r=n*16,i=e[r+3];if(i<=0)continue;let o=e.subarray(r,r+3),s=e.subarray(r+4,r+7);this.clusters.push({b:a,p:Array.from(o),v:Array.from(s),mu:i,spin:Array.from(e.subarray(r+12,r+15)),live:e[r+10],location:h(t.p,o),r:Math.max(this.solver.h,Math.sqrt(e[r+7]))}),c+=i,l+=e[r+8]*i,u+=y(s,s)*i,T=Math.max(T,e[r+11]),D+=(y(o,o)+.6*e[r+7])*i,E+=e[r+10],d+=e[r+15]*i,O=v(O,b(o,s),i);for(let t=0;t<3;t++)f[t]+=i*o[t],p[t]+=i*s[t],m[t]+=i*e[r+12+t]}if(r+=E,i.countLive=E,c<=1e-21){i.empty=!0;let e=this.app.bodies.find(e=>(R(e)||z(e))&&S(e.p,a.p)<3*e.r+a.r);e&&!this.editing&&a.mu>0&&(e.v=_(v(_(e.v,e.mu),a.v,a.mu),1/(e.mu+a.mu)),e.mu+=a.mu,e.event={dir:C(g(a.p,e.p)),age:0,power:3}),a.mu=0,a.noLabel=!0;continue}let k=_(f,1/c),A=_(p,1/c),j=Math.max(0,D/c-y(k,k));i.radius=Math.sqrt(j*5/3),i.span=T,i.heat=l/c,i.degree=d/c,i.rms=Math.sqrt(Math.max(0,u/c-y(A,A))),i.angular=g(_(h(O,m),1/c),b(k,A)),i.center=k,i.velocity=A,i.pole=C(i.angular,a.axis),i.rate=1.5*x(i.angular)/Math.max(1,j);let M=a.mu-c;if(M>a.mu*1e-4&&!this.editing){let e=this.app.bodies.filter(e=>R(e)||z(e)).sort((e,t)=>S(a.p,e.p)-S(a.p,t.p))[0];e&&S(e.p,a.p)<e.r*5+i.radius&&(e.v=_(v(_(e.v,e.mu),a.v,M),1/(e.mu+M)),e.mu+=M,e.event={dir:C(g(a.p,e.p)),age:0,power:w(M/e.mu*4e5,.2,6)})}this.editing||(a.mu=c,a.v=h(t.v,A),a.p=v(h(t.p,k),a.v,n),a.dispersed=i.radius>a.r*2.3&&i.degree<2.5)}this.alive=r+this.members.slice(t.members.length).reduce((e,t)=>e+t.count,0),this.editing=!1}destroy(){this.dead=!0,this.solver.destroy(),this.staging.destroy(),this.uniform?.destroy(),this.app.fields=this.app.fields.filter(e=>e!==this);for(let{b:e}of this.members)e.field===this&&delete e.field}};function ir(e,t){if(e.mat===4)return`gas`;let n=e.r/(t?.r||e.r);return n<.31?`small`:n<.74?`medium`:`large`}function ar(e,t,n){t.r<n.r&&([t,n]=[n,t]);let r=t.field||n.field||new Y(e,t.p,t.v);return t.field||r.add(t,ir(t)),n.field||r.add(n,ir(n,t)),r.stepLimit=Math.min(r.stepLimit,.35*r.solver.h/Math.max(.01,x(g(t.v,n.v)))),r}var X=9e9,or=.342,sr=class{constructor(e,t,n){this.range=e,this.alpha=t,this.wide=t*D(16.6,21.5,Math.log(e)),this.map=new Map;for(let r of n){let n=this.at(r.p),i=Math.log(Math.max(1,r.wide*X*or/(540*r.r)))/Math.log(X/(19*r.r)),a=r.field?Math.max(r.r,...r.field.members.map(e=>e.radius||0)):r.r,o=1+t*(Math.max(1,e/(19*a))**+w(i,0,.997)-1);this.map.set(r.id,{body:r,p:n,linear:n,r:r.r*o,scale:o})}let r=[...this.map.values()];if(t>0){for(let e of r){let t=e.body,n=this.map.get(t.host);if(!n)continue;let r=g(t.p,n.body.p),i=x(r),a=D(1,3,n.scale)*(1-D(.012,.045,i/l)),o=(n.body.ring?2.6:1.3)+Math.log1p(i/n.body.r)*.59,s=Math.max(i,o*n.r);e.p=E(e.p,v(n.p,r,s/Math.max(i,1)),a)}for(let e=0;e<r.length;e++)for(let t=0;t<e;t++){let n=r[t],i=r[e];if(i.body.r>n.body.r&&([n,i]=[i,n]),i.body.host===n.body.id&&!n.body.field&&!i.body.field)continue;let a=n.body.field&&n.body.field===i.body.field,o=g(i.body.p,n.body.p),s=x(o),c=S(n.p,i.p)/(n.r+i.r),l=a?1:1-D(1.12,2.25,c);if(!l)continue;let u=1+(Math.min(n.scale,i.scale)-1)/(1+s/(5*(n.body.r+i.body.r)));n.scale=T(n.scale,u,l),n.r=n.body.r*n.scale,i.scale=T(i.scale,u,l),i.r=i.body.r*i.scale,i.p=E(i.p,v(n.p,o,u),l)}}this.bodies=r}get(e){return this.map.get(e?.id??e)}at(e){if(!this.wide)return[...e];let t=Math.max(1e-5,x(e)),n=.097*X*Math.asinh(t/(.6*l))/t;return _(e,1+this.wide*(n-1))}unmap(e){if(!this.wide)return[...e];let t=Math.max(1e-9,x(e)),n=0,r=t*2;for(let e=0;e<18&&x(this.at([r,0,0]))<t;e++)r*=2;for(let e=0;e<45;e++){let e=(n+r)*.5;x(this.at([e,0,0]))<t?n=e:r=e}return _(e,(n+r)*.5/t)}local(e,t){let n=this.get(t);return n?v(n.p,g(e,t.p),n.scale):this.at(e)}};function cr(e){if(!e.length)return{center:[...m],range:54e3};let t=e[0],n=[...t.p],r=t.r*1.35;for(let t of e.slice(1)){let e=S(t.p,n);if(e+t.r<=r)continue;if(t.r>=r+e){n.splice(0,3,...t.p),r=t.r;continue}let i=(e+t.r+r)*.5;for(let a=0;a<3;a++)n[a]+=(t.p[a]-n[a])*(i-r)/e;r=i}return{center:n,range:Math.max(1,r)*4.34}}var lr=C([.07,.5,1]),ur=4.56,dr=()=>({pivot:[...m],dir:[...lr],range:X,focus:0}),ei=(e,t,n)=>Math.exp(T(Math.log(e),Math.log(t),n)),ti=class{constructor(){Object.assign(this,dr()),this.goal=this.range,this.scale=1,this.explore=!0,this.keys=new Set,this.vel=[0,0,0],this.intro=0,this.manual=!1,this.width=1920,this.height=1080,this.offset=0}get opening(){return this.intro<10}resize(e,t){this.width=e,this.height=t,this.aspect=e/t}save(){let{pivot:e,dir:t,range:n,focus:r,explore:i}=this;return{pivot:[...e],dir:[...t],range:n,focus:r,explore:i}}restore(e){this.stop(!1),this.free=!1,Object.assign(this,e),this.goal=this.range,this.scale=+!!this.explore}stop(e=!0){this.intro=10,this.flight=null,this.auto=null,this.manual=e,this.vel=[0,0,0],this.goal=this.range}skip(){this.stop(!1),Object.assign(this,dr()),this.goal=this.range}frame(e,t,n,r=1.4,i=0){this.free&&this.exitFree(),this.stop(!1),this.flight={from:this.save(),pivot:e,dir:t,range:n,time:r,focus:i,t:0},this.focus=0}fly(e,t,n){let r=t.find(R),i=at(e,r===e?null:r),a=e.r*(e.ring?Math.max(5.3,e.ring[1]*2.22):e.key===`enceladus`?5.1:e.key===`comet`?10.5:ur);this.frame(e.p,i,a,n??w(1.25+.17*Math.log(Math.max(1,S(e.p,this.pivot)/a)),1.45,3.65),e.id)}home(e){let{range:t,center:n}=cr(e);t>1e8&&e.length>5?this.frame([...m],lr,X,2.35):this.frame(n,C([0,.39,1]),t,1.5)}cancel(){this.opening?this.skip():(this.free&&this.exitFree(),this.stop())}orbit(e,t){if(this.opening)return this.skip();this.stop();let n=this.free?1:-1;this.dir=k(this.dir,f,e*.004*n);let r=Math.asin(w(this.dir[1],-1,1)),i=w(r-n*.004*t,-1.564,1.564)-r;this.dir=C(k(this.dir,C(b(this.dir,f)),i))}zoom(e){this.free&&this.exitFree();let t=this.goal;this.stop(),this.goal=w(t*Math.exp(w(e*.0015,-1.45,1.45)),.002,5e10)}runIntro(e,t){let n=e.find(e=>e.key===`earth`);if(!n){this.skip();return}let r=C(g(n.p,e[0].p)),i=C(v(f,b(r,f),-.18)),a=D(3.6,10,t),o=D(0,5,t),s=ei(1.31,1.47,o),c=Math.asin(1/s)+T(-.045,.067,o),l=C(v(_(r,Math.cos(c)),i,Math.sin(c))),u=D(3,6.4,t),d=A(l,at(n,e[0]),u);return this.dir=A(d,lr,D(5.1,10,t)),this.range=ei(n.r*s,X,a),this.goal=this.range,this.pivot=E(n.p,m,D(7.22,9.88,t)),A(C(v(v(r,i,.06),C(b(r,f)),-.105)),this.dir,D(2.85,5.85,t))}step(e,t,n=!1){this.scale=O(this.scale,+this.explore,e*6),Math.abs(this.scale-+this.explore)<.001&&(this.scale=+this.explore),this.offset=O(this.offset,n?.127:0,e*5);let r=null;if(this.opening)this.intro+=e,r=this.runIntro(t,this.intro),this.intro>=10&&this.skip();else if(this.flight){let n=this.flight,r=t.find(e=>e.id===n.focus),i=r?.p??n.pivot,a=t.find(e=>e.id===n.from.focus)?.p??n.from.pivot,o=w(n.t+=e/n.time),s=D(0,1,o),c=.74*S(a,i),l=c>n.from.range,u=c>n.range,d=D(l?.34:0,u?.59:1,o),f=Math.max(c,Math.sqrt(n.range*n.from.range));this.range=l&&o<.42?ei(n.from.range,f,D(0,.42,o)):l?ei(f,n.range,D(.42,1,o)):ei(n.from.range,n.range,D(u?.34:0,1,o)),this.goal=this.range,this.dir=A(n.from.dir,n.dir,s),this.pivot=E(a,i,d),o===1&&(this.flight=null,this.focus=r?.id||0)}else if(this.auto&&!this.manual){let t=this.auto();if(t){let n=1-Math.exp(-e*(t.k||5));this.pivot=E(this.pivot,t.pivot,n),this.range=this.goal=ei(this.range,t.range,n),t.dir&&(this.dir=A(this.dir,t.dir,n))}else this.auto=null}else if(!this.free){let n=t.find(e=>e.id===this.focus);if(n&&(this.pivot=[...n.p],this.goal=Math.max(n.r*1.065,this.goal),n.ring&&this.goal!==this.range&&this.range<n.r*2.95&&this.goal<this.range)){let e=D(2.95,2.19,this.range/n.r);this.dir=C(v(this.dir,n.axis,(-y(this.dir,n.axis)+.0022)*e*.27))}this.range=ei(this.range,this.goal,1-Math.exp(-e*10))}let i=this.chart=new sr(this.range,this.scale,t);this.free&&this.move(e,t);let a=i.get(this.focus)?.p??i.at(this.pivot);this.eye=this.free?i.at(this.free):v(a,this.dir,this.range);for(let e of i.bodies){if(e.body.field&&e.body.dispersed)continue;let t=g(this.eye,e.p);x(t)<e.r*1.055&&(this.eye=v(e.p,C(t,this.dir),e.r*1.055),this.free&&=i.unmap(this.eye))}this.forward=_(r??this.dir,-1),this.right=C(b(this.forward,f)),this.up=C(b(this.right,this.forward));for(let e of i.bodies)e.screen=this.project(e.p),e.height=S(e.p,this.eye)/e.r,e.px=e.screen.z>0?e.r*this.height/(2*or*Math.sqrt(Math.max(.001,e.screen.z*e.screen.z-e.r*e.r))):0;return i}project(e){let t=g(e,this.eye),n=y(t,this.forward),r=.5*this.height/(n*or);return{x:.5*this.width+y(t,this.right)*r,y:(.5-this.offset*.5)*this.height-y(t,this.up)*r,z:n}}ray(e,t){let n=(e*2-this.width)/this.height*or,r=(1-t*2/this.height-this.offset)*or;return C(v(v(this.forward,this.right,n),this.up,r))}onPlane(e,t,n=this.pivot,r=this.forward){let i=this.chart.at(n),a=this.ray(e,t),o=y(a,r);return Math.abs(o)<1e-5?[...n]:this.chart.unmap(v(this.eye,a,y(g(i,this.eye),r)/o))}pick(e,t,n=13){let r,i=1/0;for(let a of this.chart.bodies){if(a.body.dispersed||a.screen.z<0)continue;let o=Math.hypot(e-a.screen.x,t-a.screen.y),s=o<=a.px?a.screen.z:1e15+o;o<Math.max(n,a.px+4)&&s<i&&(r=a,i=s)}return r}exitFree(){this.free&&(this.pivot=this.chart.unmap(v(this.chart.at(this.free),this.dir,-this.range)),this.free=null,this.coast=null)}startFree(){this.free||(this.stop(),this.free=this.chart.unmap(this.eye),this.focus=0,this.coast=null)}move(e,t){let n=e=>+this.keys.has(e),r=h(h(_(this.forward,n(`KeyW`)-n(`KeyS`)),_(this.right,n(`KeyD`)-n(`KeyA`))),_(this.up,n(`KeyE`)-n(`KeyQ`))),i=1/0,a;for(let e of t){let t=S(this.free,e.p)-e.r;t<i&&(i=t,a=e)}a&&i<8*a.r?(this.coast?.id===a.id&&(this.free=h(this.free,g(a.p,this.coast.p))),this.coast={id:a.id,p:[...a.p]}):this.coast=null;let o=w(i,a?a.r*.1:1,Math.max(this.range,2e4))*(n(`ShiftLeft`)?3:.74);this.vel=E(this.vel,_(r,o),1-Math.exp(-e*8)),this.free=v(this.free,this.vel,e),this.range=w(Math.min(i+(a?.r||0),this.range*1.05),.002,5e10)}},ni=[[`slow`,U(`Slow encounter`,`Encontro lento`),`1× · 0°`],[`grazing`,U(`Grazing blow`,`De raspão`),`2× · 55°`],[`fast`,U(`Fast head-on`,`Impacto frontal`),`5× · 0°`],[`birth`,U(`Birth of the Moon`,`Nascimento da Lua`),`1× · 45°`],[`tides`,U(`Planet and black hole`,`Planeta e buraco negro`)],[`fall`,U(`The Moon falls`,`A queda da Lua`)],[`intruder`,U(`The intruder`,`O intruso`)],[`donut`,U(`Doughnut world`,`Mundo em anel`)],[`giant`,U(`Earth meets Jupiter`,`Terra contra Júpiter`)],[`storm`,U(`Asteroid storm`,`Chuva de asteroides`)],[`binary`,U(`Two suns`,`Dois sóis`)],[`dark`,U(`The Sun is gone`,`O Sol sumiu`)]],ri=C([-.15,.109,1]),ii={slow:[1,0],grazing:[2,55],fast:[5,0],birth:[1,45],giant:[1.15,13]},ai=class{constructor(e){this.app=e}open(){let e=W(`popup`);if(!e.hidden)e.hidden=!0;else{e.hidden=!1,e.innerHTML=`<h2>`+U(`Scenarios`,`Cenários`)+`</h2>`+q(`close-menu`,``,U(`Close`,`Fechar`),`close`,`close`)+`<div class="scenes">`+ni.map(([e,t,n],r)=>`<button id="scene-`+e+`" data-tip="`+t+`"><span>`+String(r+1).padStart(2,`0`)+`</span>`+t+(n?`<small>`+n+`</small>`:``)+`</button>`).join(``)+`</div>`,W(`close-menu`).onclick=()=>e.hidden=!0;for(let[e]of ni)W(`scene-`+e).onclick=()=>this.load(e)}}load(e){let t=this.app,n=t.world,r=t.camera;t.wipe();let i=(e,t=m,r=m)=>n.create(e,t,r),a=(e,t=ri,n=m)=>r.restore({pivot:[...n],range:e,dir:[...t],focus:0,explore:r.explore});if(ii[e]){let t=e===`giant`,[r,a]=ii[e],s=i(t?`jupiter`:`earth`),l=i(t?`earth`:`mars`);s.angle=.32,l.angle=-.24;let u=k(d,f,a===0?.51:a===45?0:a===55?-.69:.15),p=k(u,f,o/2),m=s.r+l.r;Object.assign(l,N(s.mu+l.mu,m,m*2.95,P(s,l)*r,a*c,u,p));let h=a===45?[.148,.982,.098]:a===55?[.245,.944,.222]:[.062,.89,.57];n.watch(s,l,{dir:C(h),instant:!0})}else if(e===`tides`){let e=i(`hole`),t=i(`earth`),r=e.mu+t.mu,a=265e3,s=k(d,p,-1.29);Object.assign(t,N(r,a,82e4,Math.sqrt(2*r/a),o/2,s,k(s,p,o/2))),n.watch(e,t,{dir:C([.014,-.23,1]),instant:!0})}else if(e===`fall`){let e=i(`earth`),t=i(`moon`,[36e4,134775,0]);n.watch(e,t,{dir:ri,instant:!0})}else if(e===`intruder`){let e=i(`saturn`),s=e.mu+398600,c=e.r*3.26,l=e.r*1.79,u=Math.acos(2*l/c-1),d=C(b(e.axis,p)),f=e.axis,m=h(_(d,Math.cos(u)),_(f,Math.sin(u))),g=h(_(d,Math.sin(u)),_(f,-Math.cos(u))),v=i(`earth`);Object.assign(v,N(s,l,c,Math.sqrt(2*s/l),o/2,m,g)),t.debris.init(),a(10.1*e.r,C([.13,.59,1]),_(f,.88*e.r)),n.action(e,1190,30),r.flight=null}else if(e===`donut`){let e=i(`earth`);e.sculpted=!0;let n=new Y(t,e.p),r=[],s=e.r,c=s*1.38,l=s*Math.sqrt(2/(3*o*1.38)),u=s*.082,d=u/Math.SQRT2,f=Math.ceil((c+l)/d);for(let e=-f;e<=f;e++)for(let t=-f;t<=f;t++)for(let n=-7;n<=7;n++){if(e+t+n&1)continue;let i=e*d,a=t*d,o=n*d;(Math.hypot(i,a)-c)**2+o*o<l*l&&r.push([i,a,o])}let p=new Float32Array(Math.ceil(r.length/64)*64*20);r.forEach((t,n)=>p.set([...t,e.mu/r.length,0,0,0,.045,..._(t,1/s),u*1.015,e.id,0,14,1,0,0,0,10],n*20)),n.add(e,null,p),n.alive=r.length,a(s*7.67,C([0,.44,1]))}else if(e===`storm`){let e=i(`earth`),o=C([1,.46,.09]);t.debris.scatter(e,_(o,e.r*5.2),_(o,-1),e.r*1.3,22,2784),a(9.4*e.r,ri,_(o,e.r*1.83)),n.action(e,289,16),r.flight=null}else if(e===`binary`){let e=i(`sun`),t=i(`dwarf`),n=e.mu+t.mu,r=.29*l,o=Math.sqrt(n/r);e.p=[-r*t.mu/n,0,0],e.v=[0,0,o*t.mu/n],t.p=[r*e.mu/n,0,0],t.v=[0,0,-o*e.mu/n],i(`earth`,[1.04*l,0,0],[0,0,-Math.sqrt(n/(1.04*l))]),a(444e7,C([-.35,.68,1]))}else e===`dark`&&(t.bodies=it(),t.debris.init(),t.bodies.shift(),a(X,lr))}},oi=`const PI=3.14159265359;
const TAU=6.28318530718;
struct View {
  right:vec4f,     // projection tangent
  up:vec4f,        // vertical centre shift
  forward:vec4f,   // aspect ratio
  screen:vec4f,    // width, height, elapsed simulation hours, exposure
  sun:vec4f,       // nearest star in camera coordinates
  extra:vec4f,     // proximity, neutral light, background, sim seconds
  cut:vec4f,       // inspection plane and inspected id
  lens:vec4f,      // projected black hole and disc time
  shell:vec4f,     // expanding shock, camera relative
  detail:vec4f,    // seconds this frame, active count, debug, reserved
}
struct World {
  center:vec4f,    // relative to the eye, radius
  light:vec4f,     // unit to star, angular radius
  style:vec4f,     // map number, material, heat, obliquity flattening
  rings:vec4f,     // inner radius, outer radius, grain opacity, angular blur
  x:vec4f,         // material basis, projected radius
  y:vec4f,         // rotation axis, ID
  z:vec4f,         // rotation with spin, spectral type
  occult:array<vec4f,3>,
  event:vec4f,     // active region direction, intensity
  other:vec4f,     // material override, surface age, life, rotation
}
@group(0) @binding(0) var<uniform> view:View;
@group(0) @binding(1) var<storage,read> worlds:array<World>;
@group(0) @binding(2) var sam:sampler;
@group(0) @binding(3) var maps:texture_2d_array<f32>;
@group(0) @binding(4) var largeMaps:texture_2d_array<f32>;
@group(0) @binding(5) var earthMaps:texture_2d_array<f32>;
@group(0) @binding(6) var strata:texture_2d<f32>;
fn sat(x:f32)->f32{return clamp(x,0.,1.);}
fn square(x:f32)->f32{return x*x;}
fn luma(c:vec3f)->f32{return dot(c,vec3f(.21,.72,.07));}
fn hash(x:f32)->f32{
  var p=fract(vec3f(x)*vec3f(.1031,.1099,.1199));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
fn hash3(x:vec3f)->f32{
  var p=fract(x*.1031);
  p+=dot(p,p.zyx+33.33);
  return fract((p.x+p.y)*p.z);
}
fn rand3(x:f32)->vec3f{
  var p=fract(vec3f(x)*vec3f(.1311,.1079,.1123));
  p+=dot(p,p.yzx+33.33);
  return fract((p.xxy+p.yxx)*p.zyx);
}
fn noise(v:vec3f)->f32{
  let i=floor(v);
  let f=fract(v);
  let t=f*f*(3.-2.*f);
  let a=vec3f(1,0,0);let b=vec3f(0,1,0);let c=vec3f(0,0,1);
  let m0=mix(mix(hash3(i),hash3(i+a),t.x),mix(hash3(i+b),hash3(i+a+b),t.x),t.y);
  let m1=mix(mix(hash3(i+c),hash3(i+a+c),t.x),mix(hash3(i+b+c),hash3(i+a+b+c),t.x),t.y);
  return mix(m0,m1,t.z);
}
fn fbm(p:vec3f)->f32{
  return noise(p)*.51+noise(p.yzx*2.07+4.5)*.27+noise(p.zxy*4.29)*.15+noise(p*8.81)*.07;
}
fn sphereUV(p:vec3f)->vec2f{
  return vec2f(atan2(p.x,p.z)/TAU+.5,.5-asin(clamp(p.y,-1.,1.))/PI);
}
fn worldCoord(b:World,v:vec3f)->vec3f{
  return b.x.xyz*v.x+b.y.xyz*v.y+b.z.xyz*v.z;
}
fn material(b:World,v:vec3f)->vec3f{
  return vec3f(dot(v,b.x.xyz),dot(v,b.y.xyz),dot(v,b.z.xyz));
}
fn dir(pixel:vec2f)->vec3f{
  let ndc=pixel/view.screen.xy*vec2f(2,-2)+vec2f(-1,1-view.up.w);
  return normalize(view.forward.xyz+(ndc.x*view.forward.w*view.right.xyz+ndc.y*view.up.xyz)*view.right.w);
}
fn zbuf(z:f32)->f32{return clamp(log2(1.+max(z,0.)*10.)/57.,0.,.999999);}
fn project(p:vec3f)->vec4f{
  let z=dot(p,view.forward.xyz);
  let xy=vec2f(dot(p,view.right.xyz)/view.forward.w,dot(p,view.up.xyz))/view.right.w;
  return vec4f(xy+vec2f(0,view.up.w*z),zbuf(z)*z,z);
}
fn corner(i:u32)->vec2f{
  return array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1),vec2f(-1,1))[i];
}
@vertex fn full(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
  return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.);
}
struct Quad {
  @builtin(position) clip:vec4f,
  @location(0) @interpolate(flat) index:u32,
}
struct Result {
  @location(0) color:vec4f,
  @builtin(frag_depth) depth:f32
}
fn rectangle(i:u32,k:u32,ext:f32)->Quad{
  let p=worlds[k].center;
  let clip=project(p.xyz);
  let r=p.w*ext;
  if(clip.w<1.7*r){return Quad(vec4f(corner(i),0,1),k);}
  let margin=(1.+abs(clip.xy/clip.w)*view.right.w)*r*clip.w/(clip.w-r);
  let extent=margin/(view.right.w*vec2f(view.forward.w,1.))+4.*clip.w/view.screen.xy;
  return Quad(vec4f(clip.xy+corner(i)*extent,clip.zw),k);
}
fn pixelRadius(b:World)->f32{return max(.05,b.x.w);}
fn thermal(heat:f32)->vec3f{
  let t=max(heat,0.);
  let red=vec3f(.98,.025,.001)*smoothstep(.09,.78,t);
  let orange=vec3f(1.38,.242,.006)*smoothstep(.53,1.5,t);
  let amber=vec3f(2.14,.97,.088)*smoothstep(1.25,3.4,t);
  let gold=vec3f(2.2,2.3,1.25)*smoothstep(3.5,8.,t);
  return red+orange+amber+gold+vec3f(2.3,2.65,3.)*smoothstep(9.,38.,t);
}`,si=`struct Segment { start:vec4f,end:vec4f }
@group(1) @binding(0) var<storage,read> lines:array<Segment>;
struct Strip { @builtin(position) p:vec4f,@location(0) dist:f32,@location(1) color:vec4f }
@vertex fn path(@builtin(vertex_index) v:u32,@builtin(instance_index) k:u32)->Strip{
  let a=lines[k].start;
  let b=lines[k].end;
  let p=project(a.xyz);
  let q=project(b.xyz);
  let c=corner(v);
  if(p.w<=0.||q.w<=0.){return Strip(vec4f(2,2,0,1),1.,vec4f(0));}
  let delta=(q.xy/q.w-p.xy/p.w)*view.screen.xy;
  let n=normalize(vec2f(-delta.y,delta.x)+.00001);
  let clip=select(p,q,c.x>0.);
  let hot=a.w<0.;
  let color=select(vec3f(.27,.337,.44),vec3f(1.3,.62,.195),hot);
  let offset=n*c.y*select(1.,1.57,hot);
  return Strip(vec4f(clip.xy+offset*2.*clip.w/view.screen.xy,clip.zw),c.y,vec4f(color,abs(a.w)));
}
@fragment fn thread(f:Strip)->@location(0) vec4f{
  return vec4f(f.color.rgb,f.color.a*(1.-smoothstep(.12,1.,abs(f.dist))));
}
@vertex fn belt(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Strip{
  let a=lines[k].start;
  let b=lines[k].end;
  let p=project(a.xyz);
  let c=corner(i);
  return Strip(vec4f(p.xy+c*2.*p.w*b.w/view.screen.xy,p.zw),c.y,vec4f(b.xyz,a.w));
}`;function ci(){let e=j(3162617),t=[];for(let n=0;n<5100;n++){let n=2.07+.79*e()+.52*e();[2.5,2.82,2.95,3.28].some(e=>Math.abs(n-e)<.035)||t.push([n,e()*s,(e()-.5)*(e()+.33)*.31,e(),e()*s])}return t}async function li(e,i){let a=e.d,o=await r(a,oi+`
`+si,`Orbital tracks`),c=a.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),u=a.createPipelineLayout({bindGroupLayouts:[e.layout,c]}),[d,f]=await Promise.all([`path`,`belt`].map(t=>e.pipeline(o,t,`thread`,i,!1,u))),p=new Float32Array(176e3),m=t(a,p.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,`Track samples`),h=n(a,d,[m],1),_=ci();return{draw:function(e,t){let{camera:n,bodies:r,gravity:i=1}=t,{chart:o}=n,c=r.find(e=>e.key===`sun`),u=0,y=D(16.3,19.3,Math.log(n.range)),b=n.eye;function C(e,t,n){u>=p.length-8||(p[u++]=e[0]-b[0],p[u++]=e[1]-b[1],p[u++]=e[2]-b[2],p[u++]=n,p[u++]=t[0]-b[0],p[u++]=t[1]-b[1],p[u++]=t[2]-b[2],p[u++]=0)}if(i>0&&n.range>1e5)for(let e of r){if(R(e)||e.field||e.map===19)continue;let t=e.host?r.find(t=>t.id===e.host):c;if(!t||t===e||t.field)continue;let a=e.host?(1-y)*D(4,16,n.range/t.r):y;if(a<.005)continue;let l=st(e,t,i);if(!l)continue;let u=e.host?160:420,{u:d,v:f,center:p}=l,m=o.get(t),h=o.get(e);if(!m||!h)continue;let _=S(m.p,h.p)/Math.max(1,S(e.p,t.p)),T;for(let r=0;r<=u;r++){let i=r*s/u,c=v(v(p,d,Math.cos(i)),f,Math.sin(i)),l=e.host?v(m.p,g(c,t.p),_):o.at(c);if(T){let t=S(l,b),r=w(n.range/t,.15,1.3),i=S(l,h.p)/Math.max(1,x(d));C(T,l,a*r*(.039+.048*Math.exp(-i*1.6))*(e.key===`comet`?.53:1))}T=l}}let T=t.aim;if(T)for(let e=1;e<T.length;e++)C(T[e-1],T[e],-.74*(1-.7*e/T.length));let E=u/8;if(!t.debris?.pools.some(e=>e.dynamic&&e.kind===`belt`)&&c&&r.some(e=>e.key===`vesta`)&&y>.01)for(let[e,n,r,i,a]of _){let s=n+t.time*1.991e-7/e**1.5,d=v(c.p,[Math.cos(s),r*Math.sin(s+a),-Math.sin(s)],e*l),f=g(o.at(d),b);if(u>=p.length-8)break;p.set([...f,y*(.059+i**3*.33),.33,.314,.275,.45+i*.64],u),u+=8}u&&(a.queue.writeBuffer(m,0,p,0,u),e.setBindGroup(1,h),E&&(e.setPipeline(d),e.draw(6,E)),u/8>E&&(e.setPipeline(f),e.draw(6,u/8-E,0,E)))}}}var ui=`// Negligible-mass grains. Positions are relative to a moving primary.
// A pristine ring takes the exact circular solution. Once disturbed, every
// piece uses its own velocity and the full set of external accelerations.
struct Dust {p:vec4f,v:vec4f,seed:vec4f}
struct Attractor {p:vec4f,v:vec4f}
struct Controls {
  range:vec4f,       // count, elapsed, gravity, attractor count
  axis:vec4f,        // orbit normal and GM of the primary
  acc:vec4f,         // frame acceleration and integration steps
  impact:vec4f,      // user brush centre and radius
  impulse:vec4f,     // user impulse and heat
  sources:array<Attractor,48>,
}
struct Reports{
  total:atomic<u32>,
  hits:atomic<u32>,
  unused:vec2u,
  contact:array<vec4f,96>
}
@group(0) @binding(0) var<storage,read_write> grains:array<Dust>;
@group(0) @binding(1) var<uniform> controls:Controls;
@group(0) @binding(2) var<storage,read_write> output:Reports;
@compute @workgroup_size(128)
fn coast(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  if(i>=u32(controls.range.x)){return;}
  let particle=grains[i];
  if(particle.p.w<=0.){return;}
  var p=particle.p.xyz;
  var v=particle.v.xyz;
  var energy=particle.v.w;
  let seconds=controls.range.y;
  if(controls.acc.w==0.){
    let n=controls.axis.xyz;
    let omega=particle.seed.x;
    let angle=seconds*omega;
    p=particle.seed.yzw*cos(angle)+cross(n,particle.seed.yzw)*sin(angle);
    v=cross(n,p)*omega;
  }else{
    let stepTime=seconds/controls.acc.w;
    let brush=1.-smoothstep(0.,max(.01,controls.impact.w),distance(p,controls.impact.xyz));
    v+=controls.impulse.xyz*brush;
    energy=max(0.,energy+controls.impulse.w*brush);
    for(var k=0u;k<u32(controls.acc.w);k++){
      var a=-controls.acc.xyz;
      for(var j=0u;j<u32(controls.range.w);j++){
        let b=controls.sources[j];
        let d=b.p.xyz+f32(k)*stepTime*b.v.xyz-p;
        let d2=dot(d,d);
        if(d2<=b.v.w*b.v.w){
          grains[i].p=vec4f(p,0.);
          let index=atomicAdd(&output.hits,1u);
          if(index<96u){output.contact[index]=vec4f(normalize(-d),f32(j));}
          return;
        }
        let inv=inverseSqrt(max(.01,d2));
        a+=d*inv*inv*inv*b.p.w*controls.range.z;
      }
      v+=a*stepTime;
      p+=v*stepTime;
    }
  }
  atomicAdd(&output.total,1u);
  grains[i].p=vec4f(p,particle.p.w);
  grains[i].v=vec4f(v,energy*exp(-.00023*seconds));
}`,di=`struct Dust { p:vec4f,v:vec4f,seed:vec4f }
struct Belt {origin:vec4f,style:vec4f,frame:vec4f,eye:vec4f}
@group(1) @binding(0) var<storage,read> dust:array<Dust>;
@group(1) @binding(1) var<uniform> beltView:Belt;
struct Crystal { @builtin(position) clip:vec4f,@location(0) uv:vec2f,@location(1) shade:vec4f }
@vertex fn pebble(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Crystal{
  let a=dust[k];
  let c=corner(i);
  let o=beltView.origin;
  var v=o.xyz+a.p.xyz*o.w;
  if(beltView.style.z<0.){
    let d=a.p.xyz+beltView.frame.xyz;
    let r=length(d);
    v=d*mix(1.,.097*9e9*asinh(r/(.6*149597870.7))/max(.01,r),beltView.frame.w)-beltView.eye.xyz;
  }
  let pos=project(v);
  let u=hash(f32(k)+.8);
  var px=clamp(o.w*a.p.w*view.screen.y/(max(.00001,pos.w)*.684),.67,71.);
  if(beltView.style.z<0.){px=.55+u*.65;}
  var shade=mix(vec3f(.37,.28,.218),vec3f(.74,.79,.86),beltView.style.x);
  let host=worlds[u32(beltView.style.y)];
  if(beltView.style.z>0.){
    let q=a.p.xyz*o.w/host.center.w;
    let along=dot(q,host.light.xyz);
    let shadowing=smoothstep(.98,1.01,length(q-host.light.xyz*min(0.,along)));
    shade*=.07+.93*shadowing;
    px=max(.79,px);
  }
  shade=shade*(.23+.75*u)+thermal(a.v.w);
  if(view.detail.z>.5){
    px=1.64;
    shade=vec3f(.59)+.39*cos(vec3f(0.,4.19,2.095)+beltView.style.w*2.39996);
  }
  let size=select(0.,px,a.p.w>0.);
  return Crystal(vec4f(pos.xy+c*2.*pos.w*size/view.screen.xy,pos.zw),c,vec4f(shade,1.));
}
@fragment fn shard(f:Crystal)->@location(0) vec4f{
  let r=dot(f.uv,f.uv);
  if(r>1.){discard;}
  return vec4f(f.shade.rgb*select(.59+.26*sqrt(1.-r)-.18*f.uv.x,1.,view.detail.z>.5),1.);
}`,Z=j(7646),ea=1552;async function ta(e){let t=e.d,n=await i(t,await r(t,ui,`Ring dynamics`),`coast`),a=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`uniform`}}]}),o=t.createPipelineLayout({bindGroupLayouts:[e.layout,a]});return{dust:n,grain:await e.pipeline(await r(t,oi+`
`+di,`Ice and asteroids`),`pebble`,`shard`,void 0,!0,o)}}var na=class{constructor(e,r,i,a,o=0){this.app=e,this.b=r,this.kind=i,this.count=0,this.cap=a,this.shift=r?[...r.p]:[...e.camera.pivot],this.velocity=r?[...r.v]:[...m],this.time=0,this.mat=o,this.live=0,this.startMu=r?.mu,this.startR=r?.r,this.dynamic=i===`swarm`;let s=GPUBufferUsage,c=e.device;this.buf=t(c,a*48,s.STORAGE|s.COPY_DST|s.COPY_SRC,`Orbiting grains`),this.cfg=t(c,2048,s.UNIFORM|s.COPY_DST,`Orbit update`),this.model=t(c,64,s.UNIFORM|s.COPY_DST,`Grain projection`),this.output=t(c,ea,s.STORAGE|s.COPY_SRC|s.COPY_DST,`Small impacts`),this.read=t(c,ea,s.MAP_READ|s.COPY_DST,`Grain telemetry`);let{grain:l,dust:u}=e.renderer.dust;this.sim=n(c,u,[this.buf,this.cfg,this.output]),this.draw=n(c,l,[this.buf,this.model],1),this.par=new Float32Array(512)}append(e){e.length>12*(this.cap-this.count)||(this.app.device.queue.writeBuffer(this.buf,48*this.count,e),this.count+=e.length/12,this.live+=e.length/12)}before(){let e=this.app,t=this.b;return t&&e.bodies.includes(t)?(this.shift=[...t.p],this.velocity=[...t.v],(e.gravity!==1||this.startMu!==t.mu||this.startR!==t.r||t.field)&&(this.dynamic=!0),this.kind===`ring`&&(e.bodies.some(e=>e!==t&&S(t.p,e.p)<t.r*t.ring[1]*1.12+e.r)&&(this.dynamic=!0),t.ringField=this.dynamic),this.kind===`belt`&&e.bodies.some(e=>e!==t&&e.mu>38e3&&S(e.p,t.p)>299195741.4&&S(e.p,t.p)<3.42*149597870.7)&&(this.dynamic=!0)):t&&(this.b=null,this.dynamic=!0),this.kind===`belt`&&!t&&(this.b=null),this.dynamic?this.kind===`belt`?4e3:this.kind===`swarm`?104:310:1/0}encode(e,t){let n=this.app;if(!this.count||t<=0)return;this.time+=t;let r=n.bodies.slice(0,48),i=this.b?dn(this.shift,r,n.gravity,this.b):m,a=this.dynamic?Math.max(1,Math.min(64,Math.ceil(t/(this.kind===`belt`?120:6)))):0;this.par.fill(0),this.par.set([this.count,this.dynamic?t:this.time,n.gravity,r.length,...this.kind===`belt`?f:this.b?.axis||f,this.b?.mu||0,...i,a]),this.brush&&=(this.par.set(this.brush,12),null),r.forEach((e,t)=>this.par.set([...g(e.p,this.shift),e.mu,...g(e.v,this.velocity),e.r],20+t*8)),n.device.queue.writeBuffer(this.cfg,0,this.par),e.clearBuffer(this.output);let o=e.beginComputePass();o.setPipeline(n.renderer.dust.dust),o.setBindGroup(0,this.sim),o.dispatchWorkgroups(Math.ceil(this.count/128)),o.end(),!this.pending&&this.dynamic&&(e.copyBufferToBuffer(this.output,0,this.read,0,ea),this.toRead=r),this.b||(this.shift=v(this.shift,this.velocity,t))}after(){if(!this.toRead||this.pending)return;let e=this.toRead;this.toRead=null,this.pending=!0,this.read.mapAsync(GPUMapMode.READ).then(()=>{if(this.dead)return;let t=this.read.getMappedRange(),n=new Uint32Array(t),r=new Float32Array(t);this.live=n[0];for(let t=0;t<Math.min(96,n[1]);t++){let n=4+t*4,i=e[r[n+3]];i&&(i.event={dir:Array.from(r.subarray(n,n+3)),age:0,power:Math.min(6,.48+(i.event?.power||0))},this.kind===`swarm`&&i.map!==0&&(i.heat=Math.min(2.8,i.heat+59e-5)))}this.read.unmap()}).catch(e=>{this.dead||console.error(e)}).finally(()=>this.pending=!1)}render(e){let t=this.app,n=t.camera,r=n.chart.get(this.b);if(this.kind!==`swarm`&&!t.debug&&!this.dynamic)return;let i=r?.p??n.chart.at(this.shift),a=r?.scale||1,o=new Float32Array([...g(i,n.eye),a,+(this.mat===2),r?.slot??0,this.kind===`belt`?-1:this.kind===`ring`&&r?1:0,this.b?.id??9,...this.shift,this.kind===`belt`?n.chart.wide:0,...n.eye,0]);t.device.queue.writeBuffer(this.model,0,o),e.setBindGroup(1,this.draw),e.draw(6,this.count)}destroy(){this.dead=!0;for(let e of[this.buf,this.output,this.read,this.cfg,this.model])e.destroy()}},ra=class{constructor(e){this.app=e,this.pools=[]}init(){let e=this.app;for(let t of e.bodies)t.ring&&this.ring(t,...t.ring);let t=e.bodies.find(e=>e.key===`sun`);if(t&&e.bodies.find(e=>e.key===`vesta`)){let n=ci(),r=new na(e,t,`belt`,n.length),i=new Float32Array(n.length*12);n.forEach(([n,r,a,o,s],c)=>{let u=Math.sqrt(t.mu/(n*l)**3),d=r+u*e.time,p=_([Math.cos(d),a*Math.sin(d+s),-Math.sin(d)],n*l),m=_(b(f,p),u);i.set([...p,7+o*110,...m,0,u,...p],c*12)}),r.append(i),this.pools.push(r)}}ring(e,t,n,r){let i=this.pools.find(t=>t.b===e&&t.kind===`ring`);i&&(i.destroy(),this.pools=this.pools.filter(e=>e!==i)),e.ring=[t,n,r],e.ringField=!1;let a=45056,o=new na(this.app,e,`ring`,a,r),c=new Float32Array(12*a),l=e.axis,u=C(b(l,p)),d=b(l,u);for(let r=0;r<a;r++){let i=Z(),a=Z()*s,o=(t+(n-t)*i)*e.r,f=h(_(u,o*Math.cos(a)),_(d,o*Math.sin(a))),p=Math.sqrt(e.mu/(o*o*o)),m=_(b(l,f),p),g=e.r*(.0011+.0062*Z()**2);c.set([...f,g,...m,0,p,...f],r*12)}o.append(c),this.pools.push(o)}swarm(e,t,n){let r=this.app,i=r.camera,a=r.tools.values;if(n&&n.sampleTime&&performance.now()-n.sampleTime<42)return;n&&(n.sampleTime=performance.now());let o=i.onPlane(e,t),s=J(o,r.bodies),c=i.pick(e,t,0),l=c?i.ray(e,t):C(_(g(s?.p||i.pivot,o),1),i.right);n&&(l=C(h(_(i.right,e-n.x),_(i.up,n.y-t)),l));let u=c&&!n?v(o,i.dir,c.body.r*2.1):o;this.scatter(s,u,l,i.range*.684*a.cloud*.01,a.swarm,n?96:416),r.world.action(s,352)}scatter(e,t,n,r,i,a){let o=this.app,s=this.pools.find(t=>t.kind===`swarm`&&t.b===e&&t.count+a<=t.cap);s||(s=new na(o,e,`swarm`,16384),this.pools.push(s));let c=new Float32Array(12*a);for(let e=0;e<a;e++){let a=_(M(Z),r*Math.cbrt(Z())),o=h(g(t,s.shift),a),l=v(_(n,i*(.86+.28*Z())),M(Z),i*.058);c.set([...o,r*(.003+.021*Z()**4),...l,0,0,0,0,0],e*12)}s.append(c)}before(){let e=1/0,t=0;for(let n of this.pools)e=Math.min(e,n.before()),t+=n.live;return this.app.ringCount=t,e}encode(e,t){for(let n of this.pools)n.encode(e,t)}after(){for(let e of this.pools)e.after();this.pools=this.pools.filter(e=>e.live?!0:(e.destroy(),!1))}historic(e,r){this.ghosts??=[];let i=e.map((e,i)=>{let a=this.app,o=this.ghosts[i]??={app:a,model:t(a.device,64,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,`Recorded grains`)};return Object.assign(o,{...e,b:r(e.id)}),o.draw=n(a.device,a.renderer.dust.grain,[e.buf,o.model],1),o});return{pools:i,render:e=>{e.setPipeline(this.app.renderer.dust.grain),e.setBindGroup(0,this.app.renderer.scene);for(let t of i)na.prototype.render.call(t,e)}}}render(e){e.setPipeline(this.app.renderer.dust.grain),e.setBindGroup(0,this.app.renderer.scene);for(let t of this.pools)t.render(e)}clear(){for(let e of this.pools)e.destroy();for(let e of this.ghosts||[])e.model.destroy();this.ghosts=[],this.pools=[],this.app.ringCount=0}},ia=j(9537871),aa=class{constructor(e){this.app=e,this.anti=[]}clear(){this.anti=[],this.painting=null,this.app.world.nova=null,this.app.debris?.clear()}clone(e,t){let n=this.app,r=n.world.create(e.key,e.p,e.v),i=r.id,{field:a,...o}=e;if(Object.assign(r,structuredClone(o),{id:i}),r.ring&&n.debris.ring(r,...r.ring),!a)return r;if(t?.data){r.mu=t.mu,r.r=t.r,r.p=[...t.p],r.v=[...t.v],r.dispersed=!1;let e=new Y(n,a.p,a.v);for(let e=0;e<t.data.length;e+=20)t.data[e+12]=i;return e.add(r,null,t.data),e.alive=t.live,r}let s=a.members.find(t=>t.b===e);if(!s)return r;let c=new Y(n,a.p,a.v),l=s.count,u=n.device.createCommandEncoder();return u.copyBufferToBuffer(a.solver.data,s.start*20*4,c.solver.data,0,l*20*4),n.device.queue.submit([u.finish()]),c.solver.count=l,c.solver.dt=a.solver.dt,c.solver.h=a.solver.h,c.members.push({start:0,count:l,b:r}),r.field=c,c.alive=l,c.sleep=a.sleep?structuredClone(a.sleep):null,n.edit(c,`transform`,{body:r,values:[1,1,i,+!!t],hit:t?.p,radius:t?t.r*1.4:-1}),t&&(r.r=t.r,r.p=[...t.p],r.mu*=Math.min(1,64/l)),r}paint(e,t,n){let r=this.app,i=r.camera;if(!this.painting){let e=r.world.create(`vesta`,i.pivot),t=i.range*.684;e.mu=0,e.sculpted=!0,e.r=t*.13,e.noLabel=!0,e.spin=0,e.modified=!0,e.dispersed=!0;let n=new Y(r,e.p,m,32768);this.painting={f:n,b:e,width:t,cells:new Set,right:i.right,up:i.up,normal:i.dir,h:t/106}}r.paused=!0;let a=this.painting,o=a.f,s=r.tools.values.brush*.01*a.width,c=!n&&a.last?a.last:[e,t],l=Math.max(1,Math.ceil(Math.hypot(e-c[0],t-c[1])/(s/a.width*i.height*.62))),u=[],d=a.h/Math.SQRT2,f=s/d,p=a.h**3*.70710678*343e-9,g=o.solver.capacity-o.solver.count;for(let n=1;n<=l;n++){let r=(T(c[0],e,n/l)-i.width*.5)*a.width/i.height/d,o=((.5-i.offset*.5)*i.height-T(c[1],t,n/l))*a.width/i.height/d;for(let e=Math.floor(r-f);e<=r+f;e++)for(let t=Math.floor(o-f);t<=o+f;t++)for(let n=Math.ceil(-f);n<=f;n++){if(e+t+n&1||(e-r)**2+(t-o)**2+n*n>f*f||g<=0)continue;let i=e*1048576+t*1024+n;if(a.cells.has(i))continue;a.cells.add(i);let s=h(h(_(a.right,e*d),_(a.up,t*d)),_(a.normal,n*d));u.push(...s,p,0,0,0,.04,..._(s,1/a.b.r),a.h,a.b.id,0,Math.max(.21,a.width*189e-6),1,0,0,0,9),g--,a.b.mu+=p}}if(a.last=[e,t],!u.length)return;let v=u.length/20,y=new Float32Array(Math.ceil(v/64)*64*20);y.set(u),o.members.length?(o.solver.append(y),o.members[0].count=o.solver.count):o.add(a.b,null,y),o.alive=a.cells.size,g||r.ui.notice(U(`This sculpture is full. Release it to continue.`,`A escultura está cheia. Solte para continuar.`))}releasePaint(){let e=this.painting;if(!e)return;let t=this.app;e.b.r=Math.cbrt(e.b.mu/(4.18879*343e-9)),t.world.action(e.b,510,16),this.painting=null,t.paused=!1,t.tools.select(`hand`)}antimatter(e,t){let n=this.app,r=(e?.r||Math.max(40,n.camera.range*.029))*n.tools.values.anti*.01;if(e)this.anti.push({b:e,r,p:t,anchor:g(t,e.p),progress:0});else{let e=n.world.create(`iron`,t,J(t,n.bodies)?.v);e.r=r,e.heat=4,e.mu=Math.max(1e-4,r**3*1e-12),e.ejecta=!0,e.noLabel=!0,this.anti.push({pellet:e,r,progress:0})}}flare(e,t,n,r=null){let i=this.app,a=C(g(t,e.p));if(e.event={dir:a,age:0,power:Math.min(5,(e.event?.power||0)+n)},!r&&e.nextGas>i.world.clock)return;e.nextGas=i.world.clock+.48;let o=r?960:256,c=e.r,l=c*.016,u=Math.sqrt(e.mu/e.r),p=e.mu*(r?.057:6e-6),m=C(b(a,Math.abs(a[1])<.9?f:d)),y=b(a,m),x=new Float32Array(o*20),S=i.bodies.find(t=>t.parentEmitter===e.id);(!S||S.field.solver.count+o>S.field.solver.capacity)&&(S=i.world.create(`comet`,t,e.v),S.noLabel=!0,S.ejecta=!0,S.parentEmitter=e.id,S.dispersed=!0,S.r=.075*c,S.mu=0,S.mat=4,S.heat=0,S.field=new Y(i,e.p,e.v,16384));let w=S.field;for(let t=0;t<o;t++){let n=s*ia(),i=Math.sqrt(ia())*(r?.16:.056),d=h(_(m,i*Math.sin(n)),_(y,i*Math.cos(n))),f=h(v(a,d,1),_(a,.024+ia()*.066)),b=v(g(e.p,w.p),f,c),C=v(g(e.v,w.v),v(_(a,.48+ia()*.37),d,2.25),u);x.set([...b,p/o,...C,4+ia()*5,...f,l,S.id,4,u*.17,1,0,0,0,3],t*20)}w.members.length?(w.solver.append(x),w.members[0].count=w.solver.count,w.alive+=o):w.add(S,null,x),e.mu-=p,S.mu+=p,r&&(e.r*=Math.cbrt(.943))}supernova(e,t){let n=this.app;if(!n.bodies.some(R)){let e=n.world.create(`sun`,t);n.camera.fly(e,n.bodies,1.4),n.ui.notice(U(`Click the star to trigger the collapse.`,`Clique na estrela para iniciar o colapso.`));return}if(!R(e)||n.world.nova)return;let r=n.bodies.some(t=>t!==e&&S(t.p,e.p)>11967829.656),i=r?1240:128;n.elapsed=0,n.world.nova={star:e,rate:i,age:0,r:0,original:e.r,gm:e.mu,hit:new Set,time:0},n.world.user=0,n.camera.manual||n.camera.frame(e.p,C([.05,.48,1]),r?63e8:e.r*23,1.15)}updateSupernova(e){let t=this.app,n=t.world.nova,r=n.star;if(n.age+=t.elapsed/n.rate,n.age<.81)r.r=n.original*(1-.887*D(0,.81,n.age)),r.event={power:4*n.age,dir:C(g(t.camera.eye,r.p)),age:0};else{n.r||=(r.r=14,r.mu=n.gm*.19,r.key=`remnant`,r.en=L.remnant.en,r.pt=L.remnant.pt,r.wide=9,r.event={power:6,dir:C(g(t.camera.eye,r.p)),age:.2},n.original*.12),n.time+=t.elapsed,n.r+=t.elapsed*14800;for(let e of t.bodies){if(e===r||B(e)||n.hit.has(e.id)||e.ejecta)continue;let i=S(r.p,e.p);if(i>n.r+e.r)continue;n.hit.add(e.id);let a=t.world.materialize(e,e.host||e.r<1500?`small`:`medium`),o=C(g(e.p,r.p)),s=w(3.3*(l/Math.max(.04*l,i))**1.48,.015,9);t.edit(a,`shell`,{body:e,power:s,axis:o})}(n.r>45*149597870.7||n.age>130)&&(t.world.nova=null)}}update(e){let t=this.app;if(!t.paused){t.world.nova&&this.updateSupernova(e);for(let n of this.anti){if(!n.b){let e=n.pellet,r=t.bodies.find(t=>!z(t)&&t!==e&&S(t.p,e.p)<t.r+n.r);if(r)n.b=r,n.anchor=_(C(g(e.p,r.p)),r.r),t.world.remove(e);else continue}let{b:r,anchor:i,r:a}=n;if(!t.bodies.includes(r)){n.progress=1;continue}let o=n.progress;n.progress=w(o+e*.76);let s=a*Math.cbrt(n.progress);if(R(r))r.mu*=1-(n.progress-o)*w((a/r.r)**3,.01,.92),r.r*=1-(n.progress-o)*.12,r.event={dir:C(i),age:.1,power:5};else{let n=t.world.materialize(r),a=Math.sqrt(2*r.mu/r.r);t.edit(n,`anti`,{body:r,hit:h(r.p,i),radius:s,power:a*e*.81,values:[r.r*.15]})}t.world.action(r,110,4)}this.anti=this.anti.filter(e=>e.progress<1)}}};function oa(e,t){let n=[...m],r=[...m],i=0,a=0;for(let t of e)t.mu&&(i+=t.mu,a+=t.live,n=v(n,t.p,t.mu),r=v(r,t.v,t.mu));if(!i)return;n=_(n,1/i),r=_(r,1/i);let o=Math.sqrt(i/t),s=[...m],c=0;for(let i of e){let e=g(i.p,n),a=g(i.v,r);if(x(e)+.35*i.r>t*1.68)return;s=v(s,h(b(e,a),i.spin),i.mu),c+=i.mu*(y(e,e)+.6*i.r*i.r)}if(c/i>t*t*.89)return;let l=C(s,f),u=0;for(let t of e){let e=b(l,g(t.p,n));u+=(y(e,e)+.4*t.r*t.r)*t.mu}let d=x(s)/Math.max(u,1e-12),p=0;for(let t of e){let e=v(r,b(l,g(t.p,n)),d),i=g(t.v,e);p+=y(i,i)*t.mu}let S=Math.sqrt(p/i);if(!(S>o*.078||d>o/t*.9))return{mass:i,count:a,p:n,v:r,axis:l,rate:d,residual:S}}function sa(e){if(e.sleep||e.pending||e.editing||!e.clusters?.length||e.app.gravity!==1)return;let t=e.app,n=e.members.reduce((e,t)=>e.b.mu>=t.b.mu?e:t).b;if(n.ejecta||n.dispersed)return;let r=Math.cbrt(e.members.reduce((e,t)=>e+t.b.r**3,0));if(e.age<Math.max(4800,11*Math.sqrt(r**3/n.mu))||e.age<(e.nextFit||0))return;if(e.nextFit=e.age+570,e.members.some(e=>e.span>2.12*r||e.radius>1.18*r)){e.calm=0;return}let i=oa(e.clusters,r);if(!i){e.calm=0;return}if(e.calm=(e.calm||0)+1,e.calm<2)return;n.p=h(e.p,i.p),n.v=h(e.v,i.v),n.mu=i.mass,n.r=r,n.spin=i.rate,n.dispersed=!1,n.noLabel=!1,n.fragment=!1;let a=e.members.reduce((e,t)=>e+t.heat*t.count,0)/e.solver.count;for(let r of e.members)r.b!==n&&(t.camera.focus===r.b.id&&(t.camera.focus=n.id),t.selected===r.b&&(t.selected=n),t.world.remove(r.b));e.members=[{b:n,count:e.solver.count,heat:a,start:0}],e.sleep={center:i.p,axis:i.axis,rate:i.rate,angle:0},e.stepLimit=1/0,e.cool=1;let o=t.world.engaged;o&&(o.a.field===e||o.b.field===e)&&(t.world.engaged=null,t.camera.manual||(t.camera.auto=null,t.camera.focus=n.id))}var ca=C([-.11,.14,1]),la=class{constructor(e){this.app=e,this.clock=0,this.user=0,this.limit=1/0,this.base=600,this.nextId=30,this.engaged=null,e.fields=[]}reset(){let e=this.app;for(let t of[...e.fields])t.destroy();this.engaged=null,this.command=null,this.nova=null,this.clock=0,this.holdUntil=0,this.limit=1/0,this.base=600,this.user=0,e.fields=[],e.bodies=[],e.time=0,e.gravity=1,e.userRate=0,e.selected=null,e.cut=null,e.aim=null,e.debug=!1,e.paused=!1,e.camera.stop(!1),e.camera.focus=0,e.camera.free=null,e.target=600}create(e,t,n=m){let r=nt(e,this.nextId++,t,n);return this.app.bodies.push(r),r}remove(e){let t=this.app;t.bodies=t.bodies.filter(t=>t!==e),t.selected===e&&(t.selected=null),t.camera.focus===e.id&&(t.camera.focus=0),t.cut?.id===e.id&&(t.cut=null)}wake(e){if(!e?.sleep)return;let t=e.sleep,n=e.members[0].b;this.app.edit(e,`wake`,{center:t.center,axis:t.axis,power:t.rate,values:[t.angle]}),e.p=[...n.p],e.v=[...n.v],e.sleep=null,e.nextFit=0,e.calm=0}materialize(e,t){if(!e||B(e))return;if(e.field)return this.wake(e.field),e.field;let n=new Y(this.app,e.p,e.v);return n.add(e,t||ir(e)),n}join(e,t){let n=this.app;for(let n of[e,t])n.field&&this.wake(n.field);if(e.field&&t.field&&e.field!==t.field){let r=e.field,i=t.field;i.solver.count>r.solver.count&&([r,i]=[i,r]);let a=r.solver.count+i.solver.count;if(!r.reserve(a))return null;n.edit(i,`transform`,{shift:g(i.p,r.p),motion:g(i.v,r.v)});let o=n.device.createCommandEncoder();o.copyBufferToBuffer(i.solver.data,0,r.solver.data,r.solver.bytes,i.solver.bytes),n.device.queue.submit([o.finish()]);for(let e of i.members)e.b.field=r,r.members.push({...e,start:e.start+r.solver.count});return r.solver.dt=Math.min(r.solver.dt,i.solver.dt),r.solver.h=Math.max(r.solver.h,i.solver.h),r.solver.count=a,r.alive+=i.alive,r.stepLimit=Math.min(r.stepLimit,i.stepLimit,r.solver.h*.3/Math.max(.001,x(g(e.v,t.v)))),i.destroy(),r.age=0,r}return ar(n,e,t)}frameInteraction(e,t,n=ca){let r=this.app,i=r.camera,a=this.engaged,o=C(n),s=t?n=>this.shot(e,t,o):()=>({pivot:e.p,range:Math.max(e.r*5.2,i.range),dir:o});i.manual||(i.focus=0,i.flight=null,i.free=null,i.auto=()=>this.engaged!==a||!r.bodies.includes(e)?null:!t||!r.bodies.includes(t)?{pivot:e.p,range:e.r*5.25,dir:o}:s())}shot(e,t,n=ca){let r=S(e.p,t.p),i=Math.max(e.r,t.r),a=e.field||t.field,o=Math.max(0,...a?.members.map(e=>e.radius??0)??[]),s=T(w(.5+.5*(t.r-e.r)/Math.max(1,r),.15,.85),t.mu/Math.max(.001,e.mu+t.mu),D(1.6*i,4*i,o)*.76),c=E(e.p,t.p,s),l=C(b(n,C(b(f,n)))),u=Math.abs(y(g(e.p,t.p),l)),d=o*T(3.25,4.82,D(1.08*i,2.3*i,o)),m=Math.max(5.44*i,r*1.18+2.83*i,d,(u+e.r+t.r)*2.46);if(z(e)||z(t)){let i=z(e)?t:e,a=z(e)?e:t,s=Math.max(i.r,o),l=C(g(i.p,a.p)),u=C(b(l,g(i.v,a.v)),p);n=C(v(v(l,C(b(u,l)),.375),u,.34));let d=C(v(_(l,-1),n,y(l,n)));return m=Math.max(15*i.r,s*10.6,r*.14),c=v(i.p,d,m*.13),{pivot:c,range:m,dir:n,k:32}}return(R(e)||R(t))&&(m=Math.max(4.4*i,r*1.46+1.6*i)),{pivot:c,range:m,dir:n,k:T(6.1,11.2,D(i,2*i,o))}}watch(e,t,{dir:n,instant:r=!1,force:i=!1}={}){let a=this.app,o=a.camera;i&&(o.stop(!1),this.user=0);let s=S(e.p,t.p),c=Math.max(.001,x(g(e.v,t.v))),l=e.r+t.r,u=Math.sqrt(Math.max(.01,c*c+2*a.gravity*(e.mu+t.mu)*(1/l-1/s))),d=w(l/(2.91*u),.5,1600),m=C(o.dir,ca),h=n||m,_=C(g(t.p,e.p));if(Math.abs(y(h,_))>.89&&(h=C(b(f,_),p)),this.engaged={a:e,b:t,base:d,velocity:u,start:this.clock,initial:s,nearest:s,age:0},this.command=null,this.frameInteraction(e,t,h),r){let n=this.shot(e,t,h);o.restore({...n,focus:0,explore:o.explore}),this.frameInteraction(e,t,h)}}action(e,t=280,n=7){let r=this.app,i=r.camera;this.user=0,this.command={b:e,rate:t,until:this.clock+n},!e||i.manual||i.focus===e.id||this.engaged&&e.field&&this.engaged.a.field===e.field||i.flight?.focus!==e.id&&i.chart?.get(e)?.px<88&&i.fly(e,r.bodies,1.25)}rate(e){let t=this.app;if(this.user)return this.user;if(this.nova)return this.nova.rate;if(this.command&&this.clock<this.command.until)return this.command.rate;let n=this.engaged;if(!n)return t.fields.some(e=>!e.sleep)?w(e,280,940):e;let{a:r,b:i,base:a}=n;if(!t.bodies.includes(r)||!t.bodies.includes(i))return this.engaged=null,e;let o=S(r.p,i.p),s=r.r+i.r,c=Math.max(.05,x(g(r.v,i.v)));if(n.nearest=Math.min(o,n.nearest),(o<s*1.07||o>n.nearest*1.015)&&(n.contact??=this.clock),z(r)||z(i)){let e=z(r)?i:r,t=e.r*Math.cbrt((r.mu+i.mu)/e.mu)*2.44;return w(o/Math.max(10,c)*.31,24,3800)*T(.91,1.66,D(.9,3,o/t))}if(n.contact!==void 0){let t=this.clock-n.contact;return t>28&&!r.field&&!i.field?(this.engaged=null,e):T(a,Math.max(a,840),D(2.9,9,t))}let l=Math.max(0,o-s*1.35)/(Math.max(c,Math.sqrt(2*t.gravity*(r.mu+i.mu)/o)*.62)*1.23);return w(Math.max(a,l*T(1,3.6,D(10,80,o/s))),a,100*u)}prepare(){let e=this.app,t=e.bodies,n=300;for(let r=0;r<t.length;r++)for(let i=r+1;i<t.length;i++){let a=t[r],o=t[i];if(a.field&&a.field===o.field||!a.mu||!o.mu||a.ejecta||o.ejecta)continue;o.r>a.r&&([a,o]=[o,a]);let s=S(a.p,o.p),c=a.r+o.r,l=x(g(a.v,o.v)),u=2.45*Math.max(o.r*Math.cbrt(a.mu/o.mu),a.r*Math.cbrt(o.mu/a.mu));if(s>Math.max(u*6,c*18,l*1800))continue;let d=nr(a,o,e.gravity);if(B(a)&&B(o)){if(z(a)!==z(o)){let t=R(a)?a:o,n=z(a)?a:o;s<d.tidal*1.4&&this.clock>(t.nextStrip||0)&&(t.nextStrip=this.clock+.24,e.flare(t,v(t.p,C(g(n.p,t.p)),t.r),1.38,n))}if(d.capture)return this.mergeStars(a,o),this.prepare();d.inward>0&&(n=Math.min(n,.18*s/Math.max(l,.001)));continue}let f=B(a)||B(o),p=B(a)?o:a,m=Math.max(d.edge,c*2.15),h=d.inward>0&&(d.peri<1.4*c||d.peri<d.tidal);(h||s<m)&&(n=Math.min(n,.125*s/Math.max(l,.01))),(h&&s<Math.max(6*c,m*1.26)||s<c*1.1)&&!this.engaged&&!this.command&&!a.dispersed&&!o.dispersed&&o.r>a.r*.001&&this.watch(a,o),s<m&&(h||s<1.39*c||s<d.tidal)&&(f?p.field||this.materialize(p):this.join(a,o))}for(let t of e.fields)n=Math.min(n,t.limit*32);return this.limit=n,n}mergeStars(e,t){(z(t)||!z(e)&&t.mu>e.mu)&&([e,t]=[t,e]);let n=t.mu/(t.mu+e.mu);e.p=E(e.p,t.p,n),e.v=E(e.v,t.v,n),z(e)||(e.r=Math.cbrt(e.r**3+t.r**3)),e.mu+=t.mu,e.event={dir:C(g(t.p,e.p)),age:0,power:6},this.remove(t)}step(e,t,n){let r=this.app;if(e<=0)return 0;this.clock+=t,this.command&&this.clock>=this.command.until&&(this.command=null);let i=0;for(let e of[...r.fields])if(!e.alive&&!e.pending){for(let t of e.members)this.remove(t.b);e.destroy()}else sa(e);let a=this.prepare(),o=()=>r.fields.some(e=>!e.sleep);if(o()){i=Math.min(e,a,...r.fields.map(e=>e.limit*20));for(let e of r.fields)e.integrate(n,i);un(r.bodies,i,r.gravity)}else for(let n=0;n<190&&i<e&&!(n>0&&n%4==0&&(a=this.prepare(),o()||this.engaged&&i>this.rate(e/t)*t));n++){let t=Math.min(a,e-i);if(t<1e-6)break;un(r.bodies,t,r.gravity);for(let e of r.fields)e.sleep&&e.coast(t);i+=t}for(let e of r.bodies)e.event&&(e.event.age+=i/Math.max(180,e.r*.018),e.event.power*=Math.exp(-i/Math.max(1100,e.r*.025)),e.event.power<.009&&delete e.event);return i}after(){for(let e of this.app.fields)e.after()}},ua={hand:[U(`Hand`,`Mão`),U(`Drag a world and let go in motion to throw it. Pull the handle to aim.`,`Arraste um mundo e solte em movimento para arremessar. Puxe a alça para mirar.`)],launch:[U(`Launch`,`Lançar`),U(`Choose a target to fire a new body at it.`,`Clique no alvo para lançar um novo corpo contra ele.`)],pull:[U(`Pull`,`Puxar`),U(`Hold to draw matter toward you. Shift pushes it away.`,`Segure para atrair matéria. Use Shift para repelir.`)],spin:[U(`Spin`,`Girar`),U(`Drag around a world to spin it faster or reverse its rotation.`,`Arraste em volta do corpo para acelerar ou inverter a rotação.`)],bodies:[U(`Bodies`,`Corpos`),U(`Click to place a body, or drag to give it a velocity.`,`Clique para criar um corpo ou arraste para dar velocidade.`)],swarm:[U(`Swarm`,`Enxame`),U(`Paint a stream of asteroids. They fly in the direction of your stroke.`,`Pinte um fluxo de asteroides. Eles seguem a direção do traço.`)],ring:[U(`Ring`,`Anel`),U(`Drag out from a world to set the span of its rings.`,`Arraste de um mundo para fora para definir seus anéis.`)],sculpt:[U(`Sculpt`,`Esculpir`),U(`Draw with rock. Press play to let gravity take over.`,`Desenhe com rocha. Aperte o play para soltar a matéria.`)],laser:[U(`Laser`,`Laser`),U(`Hold and sweep to melt a channel. Stay in one place to drill through.`,`Segure e arraste para derreter. Mantenha o feixe parado para perfurar.`)],slice:[U(`Slice`,`Fatiar`),U(`Draw a line across a body to separate the two sides.`,`Trace uma linha sobre um corpo para separar os dois lados.`)],bomb:[U(`Bomb`,`Bomba`),U(`Hold to charge. Release to detonate at the marked point.`,`Segure para carregar. Solte para detonar no ponto marcado.`)],hole:[U(`Black hole`,`Buraco negro`),U(`Click to create a black hole. Click it again to remove it.`,`Clique para criar um buraco negro. Clique nele para remover.`)],mass:[U(`Mass`,`Massa`),U(`Select a body and adjust its mass and radius independently.`,`Selecione um corpo e ajuste a massa e o raio separadamente.`)],heat:[U(`Heat`,`Calor`),U(`Hold to heat the surface. Shift cools it down.`,`Segure para aquecer a superfície. Use Shift para resfriar.`)],material:[U(`Material`,`Material`),U(`Choose a substance and click to change a world’s composition.`,`Escolha uma substância e clique para transformar o corpo.`)],clone:[U(`Clone`,`Clonar`),U(`Drag a copy away from a world or a fragment.`,`Arraste para criar uma cópia de um mundo ou de um fragmento.`)],gravity:[U(`Gravity`,`Gravidade`),U(`Adjust gravity throughout this universe. Zero lets everything coast.`,`Ajuste a gravidade em todo o universo. Em zero, tudo segue por inércia.`)],nova:[U(`Supernova`,`Supernova`),U(`Click a star to trigger its collapse. If the sky is empty, add one first.`,`Clique em uma estrela para iniciar o colapso. Se não houver nenhuma, clique para criar.`)],anti:[U(`Antimatter`,`Antimatéria`),U(`Place antimatter on a body or in its path. Contact consumes both.`,`Solte antimatéria sobre um corpo ou em seu caminho. O contato consome ambos.`)],xray:[U(`X-ray`,`Raio X`),U(`Click a body to reveal its interior. Turn the plane to see it from another angle.`,`Clique em um corpo e gire o plano de corte para ver seu interior.`)]},da=Object.keys(ua),eo=[U(`Rock`,`Rocha`),U(`Iron`,`Ferro`),U(`Ice`,`Gelo`),U(`Lava`,`Lava`),U(`Gas`,`Gás`)],to=[U(`Move`,`Mover`),U(`Create`,`Criar`),U(`Destroy`,`Destruir`),U(`Transform`,`Transformar`),U(`Universe`,`Universo`)],no={star:[`slice`,`material`],hole:[`laser`,`slice`,`bomb`,`heat`,`material`,`spin`,`anti`,`xray`]},ro=(e,t)=>!t||!B(t)||!(R(t)?no.star:no.hole).includes(e),io={projectile:`mars`,velocity:1,angle:32,pull:1.3,spin:1.25,key:`earth`,orbit:!1,swarm:18,cloud:10,ring:2,brush:4.3,beam:10,laser:1.4,slice:.82,core:!1,hole:3,size:1,mass:1,heat:1.6,material:3,gravity:1,anti:41,xray:0},ao=e=>G(e)+` km/s`,Q=e=>G(e,2)+`×`,oo=e=>G(e,0)+`%`,so=[398600,0x78d1544,13271244001.8,0x1ee64720d2,0x134fec74834];function co(e,t,n=``){return`<div class="setting"><div><label for="setting-`+e+`">`+t+`</label>`+n+`</div>`}var lo=class{constructor(e){this.app=e,this.values={...io},this.active=`hand`,this.lastId=null;let t=W(`dock`);t.innerHTML=to.map((e,t)=>`<div class="quartet" role="group" aria-label="`+e+`">`+da.slice(t*4,t*4+4).map(t=>`<button id="tool-`+t+`" data-tip="`+ua[t][0]+` · `+e+`">`+V(t,24)+`<span>`+ua[t][0]+`</span></button>`).join(``)+`</div>`).join(``),da.forEach(e=>W(`tool-`+e).onclick=()=>this.select(e)),W(`actions`).innerHTML=q(`lesson`,``,U(`Open tutorial`,`Abrir tutorial`),`help`,`plain`)+q(`clear`,U(`Clear all`,`Limpar tudo`),U(`Remove every body`,`Remover todos os corpos`))+q(`restart`,U(`Restart`,`Reiniciar`),U(`Restore the initial copy`,`Restaurar a cópia inicial`))+q(`leave`,U(`Leave`,`Sair`),U(`Return to observation`,`Voltar à observação`),`leave`),W(`clear`).onclick=()=>e.clear(),W(`restart`).onclick=()=>e.restart(),W(`leave`).onclick=()=>e.leave(),W(`lesson`).onclick=()=>e.tutorial?.open(),W(`popup`).hidden=!0,this.select(`hand`)}select(e){let t=this.app;if(ro(e,t.selected)){e!==`hand`&&!W(`guide`).hidden&&t.tutorial?.close(),t.pointer?.cancel(),this.active=e,e!==`xray`&&(t.cut=null),e!==`sculpt`&&(t.painting=!1),W(`popup`).hidden=!0;for(let t of da)W(`tool-`+t).classList.toggle(`selected`,t===e),W(`tool-`+t).ariaPressed=String(t===e);this.show()}}reset(){this.lastId=null,this.values={...io},this.select(`hand`)}show(){let e=this.active,t=this.app,n=this.values,r=W(`panel`),[i,a]=ua[e],o=`<h2>`+V(e,23)+i+`</h2><p>`+a+`</p>`,s=[],c=(e,t,r,i,a,c,l)=>{let u=`<output id="value-`+e+`">`+c(n[e])+`</output>`;o+=co(e,t,u)+`<input type="range" min="`+r+`" max="`+i+`" step="`+a+`" id="setting-`+e+`" data-tip="`+t+`"></div>`,s.push(()=>{let t=W(`setting-`+e);en(t,n[e]),t.oninput=()=>{n[e]=Number(t.value),en(t,n[e]),W(`value-`+e).textContent=c(n[e]),l?.(n[e])}})},l=(e,t,r,i)=>{o+=co(e,t)+`<div class="choices">`+r.map(([t,r])=>`<button data-tip="`+r+`" id="option-`+e+`-`+t+`" aria-pressed="`+(n[e]===t)+`">`+r+`</button>`).join(``)+`</div></div>`,s.push(()=>r.forEach(([t])=>{W(`option-`+e+`-`+t).onclick=()=>{n[e]=t,i?.(t),this.show()}}))},u=(e,t,r,i)=>{o+=co(e,t)+`<div class="picklist"><select id="setting-`+e+`" data-tip="`+t+`">`+r.map(t=>`<option value="`+t+`"`+(t===n[e]?` selected`:``)+`>`+le(L[t],H)+`</option>`).join(``)+`</select>`+V(`down`,16)+`</div></div>`,s.push(()=>{W(`setting-`+e).onchange=t=>{n[e]=t.target.value,i?.(),this.show()}})},d=(e,t,n,r=`secondary`)=>{o+=q(e,t,t,``,r),s.push(()=>{W(e).onclick=n})};if(e===`hand`)o+=`<div class="hint"><kbd>Shift</kbd>`+U(`Move vertically`,`Mover na vertical`)+`</div>`;else if(e===`launch`){u(`projectile`,U(`Projectile`,`Projétil`),[`vesta`,`iron`,`moon`,`mars`,`earth`,`jupiter`],()=>n.velocity=1);let e=t.selected||L.earth;c(`velocity`,U(`Impact speed`,`Velocidade no impacto`),1,6,.05,r=>ao(r*P(e,L[n.projectile])*Math.sqrt(t.gravity||1))),c(`angle`,U(`Impact angle`,`Ângulo de impacto`),0,85,1,e=>e+`°`)}else if(e===`pull`)c(`pull`,U(`Strength`,`Intensidade`),.1,4,.05,Q);else if(e===`spin`)c(`spin`,U(`Torque`,`Torque`),.1,4,.05,Q);else if(e===`bodies`)u(`key`,U(`Body`,`Corpo`),ce.filter(e=>![`remnant`,`hole`,`iron`].includes(e))),l(`orbit`,U(`Place`,`Posicionar`),[[!1,U(`At rest`,`Em repouso`)],[!0,U(`In orbit`,`Em órbita`)]]),d(`system`,U(`Load Solar System`,`Carregar Sistema Solar`),()=>t.system());else if(e===`swarm`)c(`swarm`,U(`Speed`,`Velocidade`),1,60,1,ao),c(`cloud`,U(`Spread`,`Dispersão`),1,22,1,oo);else if(e===`ring`)l(`ring`,U(`Grains`,`Grãos`),[[2,eo[2]],[0,eo[0]]]);else if(e===`sculpt`)c(`brush`,U(`Brush size`,`Tamanho do pincel`),1.5,12,.1,oo),d(`release`,U(`Release matter`,`Soltar matéria`),()=>t.releasePaint(),`gold`);else if(e===`laser`)c(`beam`,U(`Beam width`,`Largura do feixe`),5,28,1,oo),c(`laser`,U(`Power`,`Potência`),.25,4,.05,Q);else if(e===`slice`)c(`slice`,U(`Separation`,`Separação`),0,2.5,.01,Q);else if(e===`bomb`)l(`core`,U(`Depth`,`Profundidade`),[[!1,U(`Surface`,`Superfície`)],[!0,U(`Core`,`Núcleo`)]]),o+=`<div class="charge"><i id="charge"></i></div>`;else if(e===`hole`){let e=[U(`Earth`,`Terra`),U(`Jupiter`,`Júpiter`),U(`0.1 Sun`,`0,1 Sol`),U(`1 Sun`,`1 Sol`),U(`10 Suns`,`10 sóis`)];c(`hole`,U(`Mass`,`Massa`),0,4,1,t=>e[t])}else e===`mass`?(this.adjusting!==t.selected&&(this.adjusting=t.selected,this.original=t.selected?{mu:t.selected.mu,r:t.selected.r}:null,n.mass=1,n.size=1),c(`mass`,U(`Mass`,`Massa`),.1,10,.05,Q,()=>t.pointer.adjust()),c(`size`,U(`Radius`,`Raio`),.3,3,.05,Q,()=>t.pointer.adjust())):e===`heat`?c(`heat`,U(`Intensity`,`Intensidade`),.1,4,.1,Q):e===`material`?l(`material`,U(`Substance`,`Substância`),eo.map((e,t)=>[t,e])):e===`gravity`?(n.gravity=t.gravity,c(`gravity`,U(`Gravity`,`Gravidade`),0,10,.05,Q,e=>{t.gravity=e}),d(`resetG`,U(`Normal gravity`,`Gravidade normal`),()=>{t.gravity=1,this.show()})):e===`anti`?c(`anti`,U(`Annihilation radius`,`Raio de aniquilação`),10,110,1,oo):e===`xray`&&c(`xray`,U(`Cutaway angle`,`Ângulo do corte`),-86,86,1,e=>e+`°`,()=>t.pointer.rotateCut());t.selected&&[`mass`,`material`,`hand`,`launch`,`spin`,`xray`].includes(e)&&(o+=`<div class="selection">`+V(`aim`,15)+le(t.selected,H)+`</div>`),r.innerHTML=o,s.forEach(e=>e())}scenarios(){this.app.scenes.open()}update(){let e=this.app;if(e.selected?.id!==this.lastId){this.lastId=e.selected?.id;for(let t of da)W(`tool-`+t).disabled=!ro(t,e.selected);ro(this.active,e.selected)?[`mass`,`material`,`hand`,`launch`,`spin`,`xray`].includes(this.active)&&this.show():this.select(`hand`)}if(e.debug){W(`readout`).hidden=!1;let t=e.fields.reduce((e,t)=>e+t.alive,0)+(e.ringCount||0);W(`readout`).textContent=G(t,0)+` `+U(`particles`,`partículas`)+`   ·   `+Math.round(e.fps)+` fps`}else W(`readout`).hidden=!0}};function uo(e,t,n,r,i,a){let o=e.gravity,s=g(t.p,n.p),c=x(s),l=C(s),u=o*(t.mu+n.mu),d=t.r+n.r,f=Math.sqrt(Math.max(1e-6,r*r+2*u*(1/d-1/Math.max(c,d)))),p=Math.asin(w(i,-.97,.97)),m=w(f*d*Math.sin(p)/Math.max(c,d),-.97*r,.97*r);return{v:h(n.v,v(_(l,-Math.sqrt(Math.max(0,r*r-m*m))),a,m)),target:n,source:t,sine:i,speed:r,impact:f,angle:p,side:a,axis:l}}function es(e,t,n,r,i){let a=x(e),o=x(t),s=i*Math.sqrt(Math.max(0,a*o+y(e,t)));if(Math.abs(s)<1e-4)return;let c=Math.sqrt(n)*r,l=-80,u=39.46,d=0;for(let e=0;e<52;e++){let e=(l+u)*.5,t=Math.sqrt(Math.abs(e)),n=t<1e-4?.5:(1-(e>0?Math.cos(t):Math.cosh(t)))/e,r=t<1e-4?1/6:(t-(e>0?Math.sin(t):Math.sinh(t)))/(t*e);((d=a+o+s*(e*r-1)/Math.sqrt(n))>0?(d/n)**1.5*r+s*Math.sqrt(d):0)<c?l=e:u=e}if(!(d<=0))return _(v(t,e,d/a-1),Math.sqrt(n/d)/s)}function ts(e,t,n){let{source:r,target:i,speed:a}=t,o=e.bodies.filter(e=>e!==r&&e!==i).sort((e,t)=>t.mu-e.mu)[0],s={v:t.v,seconds:n/a};if(!o||o.mu<12*(r.mu+i.mu)||!e.gravity)return s;let c=g(r.p,o.p),l=g(i.p,o.p);if(n<.003*x(c))return s;let u=(t,n)=>{let r={p:[...l],v:g(i.v,o.v),mu:i.mu,r:i.r},s={p:[...m],v:[...m],mu:o.mu,r:o.r},u=[s,r];for(let n=0;n<192;n++)un(u,t/192,e.gravity);let d=es(c,g(r.p,s.p),o.mu*e.gravity,t,n);if(!d)return;let f=h(d,o.v);return{v:f,seconds:t,error:x(g(f,i.v))-a}},d=1/0;for(let e of[1,-1]){let t;for(let r=0;r<24;r++){let i=n/Math.max(1,a)*.145*1.17**r;if(i>31e6)break;let o=u(i,e);if(o){if(t&&Math.sign(o.error)!==Math.sign(t.error)){let r=t,i=o;for(let t=0;t<22;t++){let t=u(.5*(r.seconds+i.seconds),e);if(!t)break;t.error*r.error>0?r=t:i=t}let c=Math.abs(r.error)+.008*a*r.seconds/(n/a);c<d&&(s=r,d=c)}else Math.abs(o.error)<d&&(s=o,d=Math.abs(o.error));t=o}}}return s}function ns(e,t,n,r){let i=e[0];for(let a=1;a<e.length;a++){let o=e[a],s=a===1?o.mu+i.mu:o.mu,c=o.p[0]-i.p[0],l=o.p[1]-i.p[1],u=o.p[2]-i.p[2],d=Math.max(c*c+l*l+u*u,(i.r+o.r)**2),f=n*r*s/(d*Math.sqrt(d));for(let e of t){let t=3*(c*e[0]+l*e[1]+u*e[2])/d;e[3]+=f*(c*t-e[0]),e[4]+=f*(l*t-e[1]),e[5]+=f*(u*t-e[2])}}}function rs(e,t){let{source:n,target:r,speed:i}=t,a=S(r.p,n.p);return a<120*(n.r+r.r)||!e.gravity||i<1||e.bodies.length<3?t.v:ts(e,t,a).v}function is(e,t){let{target:n,source:r,speed:i,side:a,impact:o,sine:s}=t,c=r.r+n.r,l=S(n.p,r.p);if(l<120*c||!e.gravity||i<1||e.bodies.length<3)return t.v;let u=ts(e,t,l),p=u.v,m=p,w=1/0,T=e=>({p:[...e.p],v:[...e.v],mu:e.mu,r:e.r}),E=e.bodies.filter(e=>e!==n&&e!==r);for(let t=0;t<4;t++){let t=T(r),l=T(n);t.v=[...p];let S=C(g(p,n.v)),D=C(b(S,Math.abs(S[1])<.88?f:d)),O=b(S,D),k=[D,O].map(e=>[0,0,0,...e]),A=[t,l,...E.map(T)],j=0;for(let n=0;n<11e4&&j<u.seconds*1.28;n++){let n=g(t.p,l.p),r=g(t.v,l.v),i=x(n);if(i<c*3.75||j>u.seconds*.68&&y(n,r)>0)break;let a=Math.min(300,.11*i/Math.max(.1,x(r)));ns(A,k,a*.5,e.gravity),un(A,a,e.gravity);for(let e of k)e[0]+=a*e[3],e[1]+=a*e[4],e[2]+=a*e[5];ns(A,k,a*.5,e.gravity),j+=a}let M=g(t.p,l.p),N=g(t.v,l.v),P=C(N),F=C(v(a,P,-y(a,P)),D),I=b(P,F),ee=y(M,F)-c*s*o/Math.max(.01,x(N)),te=y(M,I),ne=Math.hypot(ee,te);if(ne<w&&(m=p,w=ne),w<.034*c)break;let re=y(F,k[0]),ie=y(F,k[1]),ae=y(I,k[0]),oe=y(I,k[1]),se=re*oe-ie*ae;if(Math.abs(se)<1e-6)break;let L=v(_(D,(ie*te-oe*ee)/se),O,(ae*ee-re*te)/se);p=v(n.v,C(h(g(p,n.v),L)),i)}return m}function as(e,t,n,r){let i=[...t.p],a=[...n],o=r?[...r.p]:null,s=r?[...r.v]:null,c={p:i,v:a,r:t.r,mu:t.mu},l=r?{p:o,v:s,r:r.r,mu:r.mu}:null,u=[c,...l?[l]:[]],d=e.camera.chart,f=e.bodies.filter(e=>e!==t&&e!==r),p=d.get(t)?.p??d.at(t.p),m=r&&d.get(r)?.p,_=x(r?g(n,s):n),y=r?S(i,o):e.camera.range,b=y/(Math.max(.1,_)*55),C=[p];for(let n=0;n<92;n++){let n=r?S(i,o):y,a=Math.min(b,Math.max(1e-5,n/(Math.max(.01,_)*7))),s=dn(c.p,f,e.gravity);c.v=v(c.v,s,a),l&&(l.v=v(l.v,dn(l.p,f,e.gravity),a)),un(u,a,e.gravity);let x=r?h(r.p,g(i,o)):i,T=d.at(x),E=w(1-n/y),D=v(T,g(p,d.at(t.p)),1-E);if(r&&m&&(D=v(D,g(m,d.at(r.p)),E)),C.push(D),r&&n<=t.r+r.r)break}return C}var os="(function(){let e=Math.PI,t=2*e,n=e/180,r=[1,0,0],i=[0,1,0],a=[0,0,0],o=(e,t)=>[e[0]+t[0],e[1]+t[1],e[2]+t[2]],s=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],c=(e,t)=>[e[0]*t,e[1]*t,e[2]*t],l=(e,t,n)=>[e[0]+t[0]*n,e[1]+t[1]*n,e[2]+t[2]*n],u=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],d=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],f=e=>Math.sqrt(u(e,e)),p=(e,t)=>f(s(e,t)),m=(e,t=r)=>f(e)>1e-13?c(e,1/f(e)):[...t],h=Object.fromEntries([[`sun`,`Sol`,`Sun`,695700,0x1ee64720d2,609.12,7.25,4,0,39],[`mercury`,`Mercúrio`,`Mercury`,2439.4,22031.8686,1407.51,.034,0,1,7],[`venus`,`Vênus`,`Venus`,6051.8,324858.592,5832.54,177.36,0,2,11],[`earth`,`Terra`,`Earth`,6371,398600.4355,23.93447,23.439,0,3,14],[`mars`,`Marte`,`Mars`,3389.5,42828.3758,24.62296,25.19,0,4,10],[`jupiter`,`Júpiter`,`Jupiter`,69911,126686531.9,9.925,3.13,4,5,29],[`saturn`,`Saturno`,`Saturn`,58232,37931206.23,10.656,26.73,4,6,22],[`uranus`,`Urano`,`Uranus`,25362,5793951.3,17.24,97.77,4,7,17],[`neptune`,`Netuno`,`Neptune`,24622,6835099.97,16.11,28.32,4,8,16],[`pluto`,`Plutão`,`Pluto`,1188.3,869.61,153.293,122.53,2,9,6],[`moon`,`Lua`,`Moon`,1737.4,4902.8,655.72,6.68,0,10,4],[`io`,`Io`,`Io`,1821.49,5959.915,42.459,3.17,0,11,3],[`europa`,`Europa`,`Europa`,1560.8,3202.712,85.228,3.6,2,12,3],[`ganymede`,`Ganimedes`,`Ganymede`,2631.2,9887.832,171.709,3.3,2,13,4],[`callisto`,`Calisto`,`Callisto`,2410.3,7179.283,400.536,3.4,2,14,4],[`titan`,`Titã`,`Titan`,2574.76,8978.138,382.68,26.73,2,15,4],[`enceladus`,`Encélado`,`Enceladus`,252.1,7.211,32.885,26.73,2,16,2.3],[`triton`,`Tritão`,`Triton`,1353.4,1427.598,141.045,156.87,2,17,3],[`charon`,`Caronte`,`Charon`,606,105.88,153.293,122.53,2,18,3],[`vesta`,`Vesta`,`Vesta`,262.7,17.288,5.342,27.47,0,19,3.5],[`ceres`,`Ceres`,`Ceres`,469.7,62.628,9.074,4,2,19,4],[`pallas`,`Palas`,`Pallas`,256,13.63,7.813,84,0,19,3],[`comet`,`Halley`,`Halley`,5.5,147e-7,52.8,17,2,20,4],[`dwarf`,`Anã vermelha`,`Red dwarf`,22e4,332e8,825,11,4,0,29],[`blue`,`Estrela azul`,`Blue giant`,23e5,929e9,79,16,4,0,50],[`iron`,`Esfera de ferro`,`Iron sphere`,2800,48510,40,12,1,19,9],[`hole`,`Buraco negro`,`Black hole`,5100,0x1ee64720d2,0,24,4,21,20],[`remnant`,`Estrela de nêutrons`,`Neutron star`,14,1795e8,12e-5,6,4,0,9]].map(([e,t,r,i,a,o,s,c,l,u])=>[e,{key:e,pt:t,en:r,r:i,mu:a,hours:o,tilt:s*n,mat:c,map:l,wide:u}]));Object.keys(h);function g(e,t){for(let n=0;n<e.length;n++){let r=e[n],i=r.p,a=r.v;if(!(r.mu<=0))for(let o=n+1;o<e.length;o++){let n=e[o],s=n.p,c=n.v;if(n.mu<=0||r.field&&r.field===n.field)continue;let l=s[0]-i[0],u=s[1]-i[1],d=s[2]-i[2],f=.97*(r.r+n.r),p=Math.max(l*l+u*u+d*d,f*f),m=t/(p*Math.sqrt(p)),h=m*n.mu,g=m*r.mu;a[0]+=h*l,a[1]+=h*u,a[2]+=h*d,c[0]-=g*l,c[1]-=g*u,c[2]-=g*d}}}function _(e,n,r=1){r&&g(e,n*.5*r);for(let r of e)r.p[0]+=r.v[0]*n,r.p[1]+=r.v[1]*n,r.p[2]+=r.v[2]*n,r.angle=(r.angle+r.spin*n)%t;r&&g(e,n*.5*r)}function v(e,t,n,r,i){let a=f(e),o=f(t),s=i*Math.sqrt(Math.max(0,a*o+u(e,t)));if(Math.abs(s)<1e-4)return;let d=Math.sqrt(n)*r,p=-80,m=39.46,h=0;for(let e=0;e<52;e++){let e=(p+m)*.5,t=Math.sqrt(Math.abs(e)),n=t<1e-4?.5:(1-(e>0?Math.cos(t):Math.cosh(t)))/e,r=t<1e-4?1/6:(t-(e>0?Math.sin(t):Math.sinh(t)))/(t*e);((h=a+o+s*(e*r-1)/Math.sqrt(n))>0?(h/n)**1.5*r+s*Math.sqrt(h):0)<d?p=e:m=e}if(!(h<=0))return c(l(t,e,h/a-1),Math.sqrt(n/h)/s)}function y(e,t,n){let{source:r,target:i,speed:c}=t,l=e.bodies.filter(e=>e!==r&&e!==i).sort((e,t)=>t.mu-e.mu)[0],u={v:t.v,seconds:n/c};if(!l||l.mu<12*(r.mu+i.mu)||!e.gravity)return u;let d=s(r.p,l.p),p=s(i.p,l.p);if(n<.003*f(d))return u;let m=(t,n)=>{let r={p:[...p],v:s(i.v,l.v),mu:i.mu,r:i.r},u={p:[...a],v:[...a],mu:l.mu,r:l.r},m=[u,r];for(let n=0;n<192;n++)_(m,t/192,e.gravity);let h=v(d,s(r.p,u.p),l.mu*e.gravity,t,n);if(!h)return;let g=o(h,l.v);return{v:g,seconds:t,error:f(s(g,i.v))-c}},h=1/0;for(let e of[1,-1]){let t;for(let r=0;r<24;r++){let i=n/Math.max(1,c)*.145*1.17**r;if(i>31e6)break;let a=m(i,e);if(a){if(t&&Math.sign(a.error)!==Math.sign(t.error)){let r=t,i=a;for(let t=0;t<22;t++){let t=m(.5*(r.seconds+i.seconds),e);if(!t)break;t.error*r.error>0?r=t:i=t}let o=Math.abs(r.error)+.008*c*r.seconds/(n/c);o<h&&(u=r,h=o)}else Math.abs(a.error)<h&&(u=a,h=Math.abs(a.error));t=a}}}return u}function b(e,t,n,r){let i=e[0];for(let a=1;a<e.length;a++){let o=e[a],s=a===1?o.mu+i.mu:o.mu,c=o.p[0]-i.p[0],l=o.p[1]-i.p[1],u=o.p[2]-i.p[2],d=Math.max(c*c+l*l+u*u,(i.r+o.r)**2),f=n*r*s/(d*Math.sqrt(d));for(let e of t){let t=3*(c*e[0]+l*e[1]+u*e[2])/d;e[3]+=f*(c*t-e[0]),e[4]+=f*(l*t-e[1]),e[5]+=f*(u*t-e[2])}}}function x(e,t){let{target:n,source:a,speed:h,side:g,impact:v,sine:x}=t,S=a.r+n.r,C=p(n.p,a.p);if(C<120*S||!e.gravity||h<1||e.bodies.length<3)return t.v;let w=y(e,t,C),T=w.v,E=T,D=1/0,O=e=>({p:[...e.p],v:[...e.v],mu:e.mu,r:e.r}),k=e.bodies.filter(e=>e!==n&&e!==a);for(let t=0;t<4;t++){let t=O(a),p=O(n);t.v=[...T];let y=m(s(T,n.v)),C=m(d(y,Math.abs(y[1])<.88?i:r)),A=d(y,C),j=[C,A].map(e=>[0,0,0,...e]),M=[t,p,...k.map(O)],N=0;for(let n=0;n<11e4&&N<w.seconds*1.28;n++){let n=s(t.p,p.p),r=s(t.v,p.v),i=f(n);if(i<S*3.75||N>w.seconds*.68&&u(n,r)>0)break;let a=Math.min(300,.11*i/Math.max(.1,f(r)));b(M,j,a*.5,e.gravity),_(M,a,e.gravity);for(let e of j)e[0]+=a*e[3],e[1]+=a*e[4],e[2]+=a*e[5];b(M,j,a*.5,e.gravity),N+=a}let P=s(t.p,p.p),F=s(t.v,p.v),I=m(F),L=m(l(g,I,-u(g,I)),C),R=d(I,L),z=u(P,L)-S*x*v/Math.max(.01,f(F)),B=u(P,R),V=Math.hypot(z,B);if(V<D&&(E=T,D=V),D<.034*S)break;let H=u(L,j[0]),U=u(L,j[1]),W=u(R,j[0]),G=u(R,j[1]),K=H*G-U*W;if(Math.abs(K)<1e-6)break;let q=l(c(C,(U*B-G*z)/K),A,(W*z-H*B)/K);T=l(n.v,m(o(s(T,n.v),q)),h)}return E}self.onmessage=({data:{bodies:e,gravity:t,shot:n,serial:r}})=>{let i=e[n.source],a=e[n.target],o=x({bodies:e,gravity:t},{...n,source:i,target:a});self.postMessage({serial:r,v:o})}})();",ss=typeof self<`u`&&self.Blob&&new Blob([`(self.URL || self.webkitURL).revokeObjectURL(self.location.href);`,os],{type:`text/javascript;charset=utf-8`});function cs(e){let t;try{if(!(t=ss&&(self.URL||self.webkitURL).createObjectURL(ss)))throw``;let n=new Worker(t,{name:e?.name});return n.addEventListener(`error`,()=>{(self.URL||self.webkitURL).revokeObjectURL(t)}),n}catch{return new Worker(`data:text/javascript;charset=utf-8,`+encodeURIComponent(os),{name:e?.name})}}function ls(e,t,n,r,i){for(let t=17;t<e.length;t+=20)e[t]===147&&(e[t]=0);let a=1/0,o=-1,s=0,c=0;for(let l=t;l<t+n;l++){let t=l*20;if(!(e[t+3]>0))continue;let n=g(e.subarray(t,t+3),r),u=y(n,i),d=Math.max(0,y(n,n)-u*u),f=e[t+11];c=Math.max(c,f),s++;let p=u-Math.sqrt(Math.max(0,f*f-d));u>0&&d<1.48*f*f&&p<a&&(a=p,o=l)}if(o<0||!s)return;let l=new Map,u=c*1.47,d=(e,t,n)=>e+4096*(t+4096*n),f=t=>d(Math.floor(e[t]/u),Math.floor(e[t+1]/u),Math.floor(e[t+2]/u));for(let r=t;r<t+n;r++){let t=r*20;if(!e[t+3])continue;let n=f(t);l.has(n)||l.set(n,[]),l.get(n).push(r)}let p=new Uint8Array(n),h=[o];p[o-t]=1;let b=[...m],x=[...m],S=0,C=0,w=[];for(let e=-1;e<=1;e++)for(let t=-1;t<=1;t++)for(let n=-1;n<=1;n++)w.push(d(e,t,n));for(let n=0;n<h.length;n++){let r=h[n]*20,i=f(r),a=e.subarray(r,r+3),o=e[r+3];b=v(b,a,o),x=v(x,e.subarray(r+4,r+7),o),S+=o,C+=e[r+11]**3*.7071;for(let n of w){let a=l.get(i+n);if(a)for(let n of a){if(p[n-t])continue;let i=n*20,a=e[r]-e[i],o=e[r+1]-e[i+1],s=e[r+2]-e[i+2];a*a+o*o+s*s>.73**2*(e[r+11]+e[i+11])**2||(h.push(n),p[n-t]=1)}}}if(h.length>=s*.97)return;let T=Math.cbrt(C*3/(4*Math.PI)),E=new Float32Array(Math.ceil(h.length/64)*64*20),D=0;for(let r=0;r<n;r++)if(p[r]){let n=(r+t)*20;E.set(e.subarray(n,n+20),D*20),e[n+17]=147,D++}return{p:_(b,1/S),v:_(x,1/S),mu:S,r:T,live:D,data:E}}function us(e,t,n,r,i){let a=i.data.length/20,o=n.mu,s=i.mu/o;if(!(s>0&&s<1)||!t.reserve(t.solver.count+a))return;let c=e.world.create(n.key,i.p,i.v);for(let e of[`mat`,`heat`,`spin`,`tilt`,`angle`,`axis`,`pose`,`modified`,`sculpted`])n[e]!==void 0&&(c[e]=structuredClone(n[e]));c.mu=i.mu,c.r=n.r*Math.cbrt(s),c.ring=null,c.fragment=!0,n.v=v(n.v,g(n.v,c.v),s/(1-s)),n.p=v(n.p,g(n.p,c.p),s/(1-s)),n.mu=o-c.mu,n.r*=Math.cbrt(1-s);let l=t.alive;for(let e=0;e<r.length;e+=20)r[e+17]===147&&(r[e+3]=0,r[e+17]=0);for(let e=0;e<i.live*20;e+=20)i.data[e+16]||(i.data[e+16]=i.data[e+12]),i.data[e+12]=c.id;return t.app.device.queue.writeBuffer(t.solver.data,0,r),t.add(c,null,i.data),t.alive=l,t.editing=!0,c}async function ds(e,t,n=!1){let r=t.b,i=r.field,a=e.camera,o=i.members.find(e=>e.b===r);if(!o||i.sleep)return;let s=await i.solver.read();if(i.dead||e.pointer.drag!==t)return;let c=a.chart.get(r);if(!c)return;let l=h(g(r.p,i.p),_(g(a.eye,c.p),1/c.scale)),u=ls(s,o.start,o.count,l,a.ray(t.x,t.y));if(u)return u.p=h(i.p,u.p),u.v=h(i.v,u.v),n?us(e,i,r,s,u):(i.app.device.queue.writeBuffer(i.solver.data,0,s),u.mask=!0,u)}var ec=`<svg id="brush" xmlns="http://www.w3.org/2000/svg"></svg>`,tc=`stroke="#ffb271" stroke-width="1.5"`,nc=(e,t,n,r=tc)=>`<circle cx="`+e+`" cy="`+t+`" r="`+n+`" fill="none" `+r+`/>`,$=(e,t,n,r,i=tc)=>`<path d="M`+e+` `+t+`L`+n+` `+r+`" `+i+`/>`,rc=(e,t,n)=>`<text x="`+w(e+21,12,innerWidth-248)+`" y="`+w(t-23,36,innerHeight-120)+`">`+n+`</text>`,ic=[3540,7870,920,3030,1020],ac=[1.92,2.3,1.78,1.65,1.36],oc=class{constructor(e){this.a=e,this.cam=e.camera,this.x=-100,this.y=-100,this.drag=null,W(`ui`).insertAdjacentHTML(`afterbegin`,ec),this.svg=W(`brush`),this.serial=0}get id(){return this.a.tools.active}get v(){return this.a.tools.values}cancel(){this.transfer&&(this.a.paused=this.transfer.paused,this.transfer=null,this.a.aim=null),(this.drag?.held||this.drag?.pending)&&(this.a.paused=this.drag.paused),this.drag=null,this.a.aim=null,this.svg.innerHTML=``}hit(e,t){let n=this.a,r=this.cam,i=r.pick(e,t,17);if(i&&i.px>=3&&Math.hypot(e-i.screen.x,t-i.screen.y)<i.px*.86)return i;let a=null,o=1/0;for(let i of n.fields){if(!i.clusters||i.sleep)continue;let n=i.members[0].b;for(let s of i.clusters){let i=r.chart.local(s.location,n),c=r.project(i);if(c.z<=0)continue;let l=s.r*r.chart.get(n).scale,u=l*r.height/(.684*c.z),d=Math.hypot(e-c.x,t-c.y);d<w(u,10,49)&&d<o&&(o=d,a={body:s.b,p:i,r:l,screen:c,px:u,chunk:{...s,p:s.location}})}}return i||a}location(e,t,n=this.cam.pivot){let r=this.cam,i=Math.abs(y(r.forward,f))>.29&&!r.focus?f:r.forward;return r.onPlane(e,t,n,i)}onSurface(e,t,n){if(e.chunk)return e.chunk.p;let r=this.cam,i=e.body,a=r.ray(t,n),o=g(e.p,r.eye),s=g(_(a,y(o,a)),o),c=v(s,a,-Math.sqrt(Math.max(0,e.r*e.r-y(s,s))));return v(i.p,C(c,C(g(r.eye,e.p))),i.r)}handle(){let e=this.cam.chart?.get(this.a.selected);if(!e||e.screen.z<0||e.body.dispersed||e.body.field&&this.a.world.engaged)return;let t=Math.max(13,e.px);return{x:e.screen.x-(t+35)*.8,y:e.screen.y+(t+35)*.6,r:t,screen:e.screen,d:e}}down(e){this.transfer&&this.cancel();let t=this.a,n=this.cam,r=this.id,i=this.x=e.clientX,a=this.y=e.clientY,o=r===`hand`?this.handle():null,s=o&&Math.hypot(i-o.x,a-o.y)<18,c=s?o.d:this.hit(i,a);if(c&&!ro(r,c.body))return t.ui.notice(U(`This tool is unavailable on that body.`,`Esta ferramenta não funciona nesse corpo.`)),!0;if(r===`hand`&&!c)return!1;if(r===`gravity`)return!0;c&&r!==`bodies`&&r!==`sculpt`&&r!==`swarm`&&r!==`hole`&&(t.selected=c.body);let l=c?.body,u=c?this.onSurface(c,i,a):this.location(i,a),d=this.drag={x:i,y:a,lastX:i,lastY:a,hit:c,b:l,point:u,aim:s,paused:t.paused,down:performance.now(),moved:!1,velocity:[0,0],last:performance.now(),duration:0,shift:e.shiftKey};if(l?.field&&!l.field.sleep&&[`mass`,`material`,`spin`,`slice`,`bomb`,`launch`,`ring`].includes(r)){d.pending=!0,t.paused=!0;let e={id:l.id,p:[...l.p]};return ds(t,d,!0).then(r=>{if(this.drag===d){if(t.paused=d.paused,r){if(d.b=r,t.selected=r,n.focus===l.id){let t=r.mu/(l.mu+r.mu);n.focus=0,n.pivot=[...e.p],n.auto=()=>l.field&&r.field===l.field?{pivot:v(l.p,g(r.p,l.p),t),range:n.goal}:null}let o=n.chart.local(r.p,e),s=n.project(o),c=r.r*n.chart.get(l).scale*n.height/(.684*Math.max(.001,s.z));d.hit={body:r,p:o,screen:s,px:c,r:r.r*n.chart.get(l).scale},d.point=this.onSurface(d.hit,i,a)}d.pending=!1,this.beginTool(d),d.latest&&this.move(d.latest),d.up&&this.up(d.up)}}).catch(e=>{console.error(e),this.cancel()}),!0}return this.beginTool(d),!0}beginTool(e){let t=this.a,n=this.cam,r=this.id,{x:i,y:a,b:o,hit:s,point:c}=e;if(r===`bodies`){W(`notice`).hidden=!0;let n=this.location(i,a),r=J(n,t.bodies),o=n,s=L[this.v.key];r&&S(r.p,n)<(r.r+s.r)*1.05&&(o=v(r.p,C(g(n,r.p)),(r.r+s.r)*1.12));let c=this.v.orbit?er(o,t.bodies,null,t.gravity):r?.v||m;e.b=t.world.create(this.v.key,o,c),e.b.ring&&t.debris.ring(e.b,...e.b.ring),t.selected=e.b,e.held=!0,t.paused=!0,e.base=o}else if(r===`hole`){if(z(o))t.world.remove(o),t.world.engaged=null;else{let e=this.location(i,a),n=J(e,t.bodies),r=t.world.create(`hole`,e,n?.v);r.mu=so[this.v.hole],t.selected=r,W(`notice`).hidden=!0,n&&n!==r&&t.world.watch(n,r,{force:!0})}}else if(r===`nova`)t.supernova(o,c);else if(r===`sculpt`)t.paint(i,a,!0);else if(r===`swarm`)t.swarm(i,a,null);else if(!o)r===`anti`?t.antimatter(null,c):r!==`pull`&&t.ui.notice(U(`Point at a world or a piece of debris.`,`Aponte para um corpo ou fragmento.`),1600);else if(r===`mass`)t.tools.show();else if(r===`material`)this.compose(o,this.v.material);else if(r===`xray`){if(t.cut?.id===o.id)t.cut=null;else{if(!R(o)&&!o.field){let e=t.world.materialize(o);e.sleep={center:[...m],axis:[...o.axis],rate:o.spin,angle:0}}t.cut={id:o.id,normal:[...n.dir]},this.rotateCut()}}else r===`launch`?this.launch(o):r===`anti`?t.antimatter(o,c):[`hand`,`clone`].includes(r)&&(e.base=[...s.chunk?.p||o.p],e.start=this.location(i,a,e.base));return[`slice`,`ring`,`bomb`].includes(r)&&o&&(e.held=!0,t.paused=!0),[`laser`,`heat`,`pull`].includes(r)&&this.continuous(.055),this.preview(),!0}launch(e){let t=this.a,n=this.cam,r=t.world.create(this.v.projectile,m),i=e.r+r.r,a=P(r,e)*Math.sqrt(t.gravity||1)*this.v.velocity,o=C(v(n.right,n.up,.54)),s=C(b(n.dir,o)),l=N(t.gravity*(r.mu+e.mu),i,i*2.87,a,this.v.angle*c,o,s);r.p=h(e.p,l.p),r.v=h(e.v,l.v),t.world.watch(e,r,{dir:n.dir,force:!0}),t.world.holdUntil=performance.now()+((n.chart.get(e)?.px??0)<80?1250:300)}move(e){let t=this.a,n=this.cam,r=this.drag,i=this.id,a=this.x=e.clientX,o=this.y=e.clientY;if(this.shift=e.shiftKey,!r)return;let s=performance.now(),c=s-r.last;if(Math.hypot(a-r.x,o-r.y)>4&&(r.moved=!0),r.shift=e.shiftKey,r.moved){if(r.pending)r.latest=e;else if((i===`hand`||i===`clone`)&&r.b?.field&&!r.tested&&!r.aim&&!r.b.field.sleep)r.tested=!0,r.latest=e,r.pending=!0,t.paused=!0,ds(t,r).then(e=>{this.drag===r&&(e&&(r.hit={...r.hit,chunk:e},r.base=e.p,r.start=this.location(r.x,r.y,r.base)),r.pending=!1,this.move(r.latest),r.up&&this.up(r.up))}).catch(e=>{console.error(e),this.cancel()});else{if(i===`hand`||i===`bodies`||i===`clone`){if(!r.held){if(r.held=!0,t.paused=!0,i===`clone`){if(r.b=t.clone(r.b,r.hit.chunk),!r.b){this.cancel();return}t.selected=r.b,r.hit.chunk&&(r.hit={...r.hit,chunk:null})}!r.aim&&n.focus===r.b.id&&(n.focus=0,n.pivot=[...r.base]),n.stop(!1)}let s=1e3/Math.max(5,c),l=c>80?1:.54,u=(a-r.lastX)*s,d=(o-r.lastY)*s;r.velocity=[sc(r.velocity[0],u,l),sc(r.velocity[1],d,l)];let p=r.b;if(!r.aim&&i!==`bodies`){let i=e.shiftKey?_(f,(r.y-o)*n.range*.684/n.height):g(this.location(a,o,r.base),r.start),s=h(r.base,i);if(p.field){let e=p.field;t.world.wake(e);let n=r.hit.chunk?r.previous||r.base:p.p,i=e.members.find(e=>e.b===p),a=r.hit.chunk?.mask?{mask:!0}:r.hit.chunk?{hit:n,radius:r.hit.chunk.r*1.35}:{first:i.start,count:i.count};t.edit(e,`transform`,{body:p,shift:g(s,n),...a}),r.previous=s}r.hit.chunk||(p.p=s)}if(i!==`clone`){let[s,c]=r.aim?[r.x-a,r.y-o]:i===`bodies`?[a-r.x,o-r.y]:r.velocity,l=Math.hypot(s,c),u=60*(1-Math.exp(-l/(r.aim||i===`bodies`?143:960)));s/=l||1,c/=l||1;let d=r.aim||i===`bodies`?n.project(n.chart.at(p.p)):{x:a,y:o},h,x=1/0,S=0;for(let e of n.chart.bodies){if(e.body===p||e.screen.z<=0)continue;let t=e.screen.x-d.x,n=e.screen.y-d.y,i=t*s+n*c,a=t*c-n*s,o=Math.max(30,e.px+Math.min(82,r.hit?.px||11));if(i<-4||Math.abs(a)>o+Math.min(49,i*.15))continue;let l=Math.abs(a)/o+23e-5*i;l<x&&(x=l,h=e.body,S=w(a/o,-.97,.97))}let T=p.p,E=J(T,t.bodies,p),D=C(v(_(n.right,s),n.up,-c)),O=Math.abs(y(n.forward,f))>.29&&!n.focus?f:n.forward,k=C(v(D,n.forward,-y(D,O)/y(n.forward,O)),D);if(h&&!r.hit?.chunk){let e=C(b(n.forward,g(T,h.p)));r.solution=uo(t,p,h,Math.max(.25,u),S,e)}else{let t=e.shiftKey?_(f,-Math.sign(c)):k;r.solution={speed:u,v:v(E?.v||m,t,u)}}let A=r.solution.target?rs(t,r.solution):r.solution.v;t.aim=as(t,r.hit?.chunk?{...p,id:-1,p:r.previous||r.base,mu:r.hit.chunk.mu||p.mu,r:r.hit.chunk.r}:p,A,r.solution.target)}}else if(i===`spin`&&r.b){let e=r.b,i=r.hit.screen,s=Math.atan2(r.lastY-i.y,r.lastX-i.x),c=Math.atan2(o-i.y,a-i.x),l=Math.atan2(Math.sin(s-c),Math.cos(s-c))*.32*this.v.spin*Math.sqrt(e.mu/e.r**3);if(R(e))e.spin+=l,e.flat=w(.46*e.spin*e.spin*e.r**3/e.mu,0,1.25);else{let r=t.world.materialize(e);t.edit(r,`spin`,{body:e,axis:n.dir,power:l})}t.world.action(e,330)}else i===`sculpt`?t.paint(a,o,!1):i===`swarm`&&t.swarm(a,o,r);r.lastX=a,r.lastY=o,r.last=s}}}up(e){let t=this.a,n=this.cam,r=this.drag,i=this.id;if(!r)return;if(r.pending){r.up=e;return}this.drag=null,t.aim=null,r.held&&(t.paused=r.paused);let a=r.b;if(a){if(i===`hand`&&!r.moved)e.detail>=2&&this.a.fly(a);else if(i===`bodies`&&!r.moved)(t.bodies.length===1||n.range>a.r*1500)&&t.fly(a);else if(i===`hand`||i===`bodies`||i===`clone`){if(!r.moved)return;let o=r.solution,s=!r.launched&&(!o||!r.aim&&i!==`bodies`&&performance.now()-r.last>142||o.speed<.5),c=t.bodies.find(e=>e!==a&&!e.dispersed&&S(e.p,a.p)<1.06*(e.r+a.r));if(c&&!r.hit?.chunk){let e=a.p,r=a.v;a.p=v(c.p,C(g(a.p,c.p),n.right),(a.r+c.r)*1.4),a.v=er(a.p,t.bodies,a,t.gravity),a.field&&t.edit(a.field,`transform`,{shift:g(a.p,e),motion:g(a.v,r)}),n.frame(v(c.p,g(a.p,c.p),.37),n.dir,(a.r+c.r)*4.14,1.5),t.ui.notice(U(`Placed beside `,`Posicionado ao lado de `)+le(c,H));return}if(!s&&o.target&&t.gravity&&t.bodies.length>2&&S(a.p,o.target.p)>120*(a.r+o.target.r)&&!r.launched)return this.computeTransfer(r,e);let l=[...a.v],u=r.launched??(s?i===`clone`?l:er(a.p,t.bodies,a,t.gravity):o.target?is(t,o):o.v);if(a.field){if(r.hit?.chunk?.mask)t.edit(a.field,`transform`,{mask:!0,motion:g(u,r.hit.chunk.v)});else if(r.hit?.chunk)t.edit(a.field,`velocity`,{hit:r.previous||r.base,radius:r.hit.chunk.r*1.5,motion:g(u,a.field.v)});else{let e=a.field.members.find(e=>e.b===a);t.edit(a.field,`transform`,{motion:g(u,l),first:e.start,count:e.count})}}r.hit?.chunk||(a.v=u),!s&&o.target?(t.world.watch(o.target,a,{force:!0}),t.tutorial?.thrown()):s||t.world.action(a,520)}else if(i===`slice`){let i=C(v(_(n.right,e.clientX-r.x),n.up,r.y-e.clientY),n.right),o=C(b(n.dir,i)),s=r.moved?r.point:a.p,c=t.world.materialize(a);t.edit(c,`slice`,{body:a,hit:s,axis:o,radius:a.r*.13,power:this.v.slice*Math.sqrt(a.mu/a.r)}),t.world.action(a,286)}else if(i===`bomb`){let e=w((performance.now()-r.down)/1680,.095,1),n=this.v.core?a.p:r.point;if(R(a))t.flare(a,r.point,e*3);else{let r=t.world.materialize(a);t.edit(r,`bomb`,{body:a,hit:n,radius:a.r*(.24+e*1.35),power:Math.sqrt(2*a.mu/a.r)*(1.25+e*1.23)})}t.world.action(a,220),W(`charge`)&&(W(`charge`).style.width=`0`)}else i===`ring`&&t.ring(a,r,e)}}computeTransfer(e,t){let n=this.a,r=e.solution,i=n.bodies.map(({mu:e,r:t,p:n,v:r})=>({mu:e,r:t,p:n,v:r})),a={...r,source:n.bodies.indexOf(r.source),target:n.bodies.indexOf(r.target)},o=++this.serial;this.transfer=e,n.paused=!0;let s=n=>{this.transfer===e&&(this.transfer=null,e.launched=n,this.drag=e,this.up(t))};try{this.worker??=new cs,this.worker.onmessage=e=>{e.data.serial===o&&s(e.data.v)},this.worker.onerror=()=>{this.worker.terminate(),this.worker=null,s(is(n,r))},this.worker.postMessage({serial:o,bodies:i,shot:a,gravity:n.gravity})}catch{s(is(n,r))}}continuous(e){let t=this.drag;if(!t||this.a.paused&&t.held)return;let n=this.a,r=this.id,i=this.cam;if(t.duration+=e,r===`bomb`&&W(`charge`)&&(W(`charge`).style.width=w(t.duration/1.68)*100+`%`),![`laser`,`pull`,`heat`].includes(r))return;let a=this.hit(this.x,this.y),o=t.b||a?.body||n.selected||J(this.location(this.x,this.y),n.bodies);if(!o||!ro(r,o))return;t.b=o;let s=i.chart.get(o);if(!s)return;let c=a?.chunk?.p??this.onSurface(s,this.x,this.y),l=t.shift?-1:1;if(R(o)&&!(r===`heat`&&l<0))n.flare(o,c,e*3);else if(r===`pull`&&B(o)){let t=i.onPlane(this.x,this.y,o.p);o.v=v(o.v,C(g(t,o.p)),l*this.v.pull*e*44)}else if(!B(o)){let a=n.world.materialize(o),s=Math.sqrt(o.mu/o.r);if(r===`laser`)n.edit(a,`laser`,{body:o,hit:c,axis:i.ray(this.x,this.y),radius:o.r*this.v.beam*.01,power:e*12*this.v.laser,values:[o.r*(.19+w(t.duration*.6)*2.1)]});else if(r===`pull`){let t=i.onPlane(this.x,this.y,o.p),r=o.r*(this.v.pull<1?4.1:1.18);n.edit(a,`pull`,{body:o,hit:t,radius:r,power:l*e*s*this.v.pull*1.78})}else n.edit(a,`heat`,{body:o,hit:c,radius:o.r*.56,power:l*e*this.v.heat*5})}n.world.action(o,r===`pull`?190:155)}compose(e,t){let n=this.a,r=4*Math.PI/3*e.r**3*ic[t]*66743e-15,i=r/e.mu;e.heat=t===3?1.65:t===2?-.5:0,e.field&&(n.world.wake(e.field),n.edit(e.field,`material`,{body:e,mass:i,values:[t,Math.sqrt(i)*ac[t]/ac[e.mat],e.heat]}),e.field.solver.dt/=Math.max(1,Math.sqrt(i))),e.modified=!0,e.mu=r,e.mat=t}adjust(){let e=this.a,t=e.selected,n=e.tools.original;if(!t||!n)return;let r=n.r*this.v.size,i=n.mu*this.v.mass;if(t.field){let n=r/t.r,a=i/t.mu;e.world.wake(t.field);let o=Math.sqrt(a/n);e.edit(t.field,`transform`,{body:t,local:!0,mass:a,values:[n,o],motion:_(g(t.v,t.field.v),1-o)});let s=t.field.members.length>1;t.field.solver.h*=s?Math.max(n,1):n,t.field.solver.dt*=s?Math.min(n/o,1):n/o}t.r=r,t.mu=i,this.cam.focus===t.id&&(this.cam.goal=Math.max(this.cam.goal,t.r*3.75))}rotateCut(){this.a.cut&&(this.a.cut.normal=k(this.cam.dir,this.cam.up,this.v.xray*c))}preview(){let e=this.a,t=this.cam,n=this.drag,r=this.id,i=this.x,a=this.y,o=``;if(!e.sandbox||e.hidden||e.debug||e.playback){this.svg.innerHTML=``;return}let s=r===`hand`?this.handle():null;if(s&&!n?.held){let{x:e,y:t,screen:n,r}=s;o+=$(n.x-r*.8,n.y+r*.6,e,t,tc+` stroke-dasharray="3 4"`),o+=`<circle cx="`+e+`" cy="`+t+`" r="12" fill="#171512" stroke="#ffb271" stroke-width="1.5"/>`,o+=$(e-5,t,e+5,t)+$(e,t-5,e,t+5)}if(n?.solution){let e=n.solution;if(o+=rc(i,a,G(e.speed)+` km/s`),e.target){let n=t.chart.get(e.target);n&&(o+=nc(n.screen.x,n.screen.y,Math.max(16,n.px+8)),o+=rc(i,a+24,le(e.target,H)+` · `+G(e.impact)+` km/s · `+G(Math.abs(e.angle)/c,0)+`°`))}n.aim&&(o+=$(n.x,n.y,i,a,tc+` stroke-dasharray="4 4"`))}else if(r!==`hand`&&i>0&&a>0&&document.elementFromPoint(i,a)===W(`space`)){let s=n?.hit||this.hit(i,a),l=s?.px??64;if(r===`slice`)o+=n?$(n.x,n.y,i,a):$(i-l,a,i+l,a,tc+` stroke-dasharray="6 5"`);else if(r===`ring`&&n&&s){let e=s.screen;o+=nc(e.x,e.y,Math.max(l*1.2,Math.hypot(i-e.x,a-e.y)))}else if(r===`launch`&&s){let t=s.screen,n=this.v.angle*c,r=t.x+l*.79*Math.sin(n),u=t.y-l*.79*Math.cos(n);o+=nc(r,u,12)+$(r,u,r+105,u-60,tc+` stroke-dasharray="5 5"`),o+=rc(i,a,G(P(s.body,L[this.v.projectile])*Math.sqrt(e.gravity||1)*this.v.velocity)+` km/s · `+this.v.angle+`°`)}else if(r!==`gravity`){let e={sculpt:this.v.brush*.01*innerHeight,swarm:this.v.cloud*.01*innerHeight,laser:this.v.beam*.01*l,heat:l*.43,anti:l*.01*this.v.anti,bomb:l*(.18+w((n?.duration||0)/1.68)),hole:19,pull:.47*l,bodies:w(L[this.v.key].r*innerHeight/(t.range*.684),6,240)}[r]??15,c=r===`bomb`&&this.v.core&&s?s.screen.x:i,u=r===`bomb`&&this.v.core&&s?s.screen.y:a;o+=nc(c,u,w(e,6,451),tc+` opacity=".85"`),r===`laser`&&n&&(o+=$(i+147,a-236,i,a,`stroke="#ffcf91" stroke-width="1.8"`))}}this.last!==o&&(this.svg.innerHTML=o,this.last=o)}};function sc(e,t,n){return e+(t-e)*n}var cc=class{snapshot(){let{time:e,paused:t,bodies:n,userRate:r,target:i,selected:a,camera:o}=this;return{time:e,paused:t,bodies:structuredClone(n),userRate:r,target:i,selected:a?.id,camera:o.save()}}restore(){let e=this.saved;this.time=e.time,this.paused=e.paused,this.bodies=structuredClone(e.bodies),this.userRate=e.userRate,this.target=e.target,this.selected=this.bodies.find(t=>t.id===e.selected),this.camera.restore(e.camera)}enter(){this.saved=this.snapshot(),this.world=new la(this),this.effects=new aa(this),this.scenes=new ai(this),this.debris=new ra(this),this.debris.init(),this.sandbox=!0,this.ui.info(null),W(`ui`).classList.add(`sandbox`);for(let e of[`actions`,`dock`,`panel`])W(e).hidden=!1;this.pointer??=new oc(this),this.tools=new lo(this),this.tutorial=new cn(this),this.ui.clock(),this.tutorial?.first()}wipe(){this.pointer.cancel(),this.history?.clear(),this.tutorial?.close(),this.world.reset(),this.tools.reset(),this.anties=[],this.paintField=null,this.effects?.clear(),W(`popup`).hidden=!0}restart(){this.wipe(),this.restore(),this.debris.init(),this.ui.notice(U(`Initial system restored`,`Sistema inicial restaurado`))}leave(){this.wipe(),this.sandbox=!1,this.restore(),W(`ui`).classList.remove(`sandbox`);for(let e of[`actions`,`panel`,`dock`,`readout`,`notice`,`popup`,`guide`])W(e).hidden=!0;this.ui.clock(),this.ui.info(this.selected)}system(){this.wipe(),this.bodies=it(),this.debris.init(),this.camera.skip(),this.ui.notice(U(`Solar System loaded`,`Sistema Solar carregado`))}clear(){this.wipe(),this.camera.restore({pivot:[...m],dir:C([0,.26,1]),range:56700,focus:0,explore:this.camera.explore}),this.ui.notice(U(`Empty space · Choose Bodies to start`,`Espaço vazio · Escolha Corpos para começar`))}ring(e,t,n){let r=t.hit.screen,i=Math.max(1,t.hit.px),a=w(Math.hypot(t.x-r.x,t.y-r.y)/i,1.16,4),o=t.moved?w(Math.hypot(n.clientX-r.x,n.clientY-r.y)/i,a+.23,6.5):2.37;this.debris.ring(e,a,o,this.tools.values.ring)}swarm(...e){this.debris.swarm(...e)}paint(...e){this.effects.paint(...e)}releasePaint(){this.effects.releasePaint()}clone(...e){return this.effects.clone(...e)}flare(...e){this.effects.flare(...e)}supernova(...e){this.effects.supernova(...e)}antimatter(...e){this.effects.antimatter(...e)}replay(){this.history.toggle()}runBox(e){let t=this.world,n=this.camera;this.pointer.continuous(e),this.effects?.update(e);let r=t.rate(this.autoRate(e));this.target=r;let i=this.device.createCommandEncoder(),a=this.paused||performance.now()<(t.holdUntil||0),o=a?0:r*e,s=this.debris.before();this.elapsed=t.step(Math.min(o,s),e,i),this.debris.encode(i,this.elapsed),this.time+=this.elapsed;let c=e>0?this.elapsed/e:r;this.displaySpeed=a||c>=r*.99?r:O(this.displaySpeed,c,e*11),n.step(e,this.bodies,!0),this.pointer.preview(),this.ui.update(),this.history.record(i,e),this.renderer.render(this,e,i),t.after(),this.debris.after()}},lc=`struct Grain {pos:vec4f,vel:vec4f,rest:vec4f,prop:vec4f,aux:vec4f}
struct Edit {
  mode:vec4f,        // operation, first, end, brush radius
  hit:vec4f,         // local position, impulse or heat
  dir:vec4f,         // axis, surface speed at escape
  anchor:vec4f,      // reference body position, radius
  motion:vec4f,      // bulk velocity and new mass ratio
  value:vec4f,       // scalar parameters by operation
  translation:vec4f, // additional offsets
}
@group(0) @binding(0) var<storage,read_write> data:array<Grain>;
@group(0) @binding(1) var<uniform> cmd:Edit;
fn rotateAxis(p:vec3f,u:vec3f,t:f32)->vec3f{
  return p*cos(t)+cross(u,p)*sin(t)+u*dot(u,p)*(1.-cos(t));
}
@compute @workgroup_size(64)
fn brush(@builtin(global_invocation_id) inv:vec3u){
  let i=inv.x+u32(cmd.mode.y);
  if(i>=u32(cmd.mode.z)){return;}
  var a=data[i];
  if(a.pos.w<=0.||(cmd.translation.w>0.&&a.aux.y!=147.)){return;}
  let op=i32(cmd.mode.x);
  let h=cmd.mode.w;
  let dx=a.pos.xyz-cmd.hit.xyz;
  let r=length(dx);
  let radial=normalize(dx+vec3f(.00001));
  let center=a.pos.xyz-cmd.anchor.xyz;
  let plane=cmd.dir.xyz;
  let power=cmd.hit.w;
  let esc=cmd.dir.w;
  let height=dot(plane,dx);
  let transverse=dx-height*plane;
  let offset=length(transverse);
  let w=1.-smoothstep(.075*h,h,r);
  let width=1.-smoothstep(.16*h,h,offset);
  var v=a.vel.xyz;
  var p=a.pos.xyz;
  var heat=a.vel.w;
  var damage=a.prop.w;
  if(op==1){ // translate a clump, resize it, or move an entire reference frame
    if(h<0.||r<h){
      let f=cmd.value.x;
      p=cmd.anchor.xyz+center*f+cmd.translation.xyz;
      v=cmd.motion.xyz+v*cmd.value.y;
      a.pos.w*=cmd.motion.w;
      a.rest.w*=f;
      a.prop.z*=sqrt(cmd.motion.w/f);
      if(cmd.value.z>0.){a.prop.x=cmd.value.z;}
    }else if(cmd.value.w>0.){a.pos.w=0.;}
  }else if(op==2){
    // A spatially tapered acceleration, positive for attraction.
    v-=radial*w*power;
    heat+=abs(power)*w*.039;
  }else if(op==3){
    v+=cross(plane,center)*power;
  }else if(op==4){
    // Absorption along a narrow cylinder. The attenuating front travels into
    // the target as the user dwells, expelling hot material along both walls.
    let reach=cmd.value.x;
    let beam=width*(1.-smoothstep(reach,reach+h,height));
    let rim=normalize(transverse+vec3f(.0001));
    heat+=beam*power;
    v+=(rim*.47+sign(height-.26*cmd.anchor.w)*plane*.67)*beam*power*esc*.52;
    damage=max(damage,smoothstep(.12,.87,beam));
  }else if(op==5){
    let face=1.-smoothstep(.02*h,h,abs(height));
    v+=plane*sign(height)*power;
    heat+=face*(.52+power/max(.001,esc)*1.8);
    damage=max(damage,face);
    p+=plane*sign(height)*a.rest.w*.28;
  }else if(op==6){
    let kernel=1.-smoothstep(0.,h,r);
    v+=radial*kernel*power;
    heat+=kernel*power/max(.012,esc)*3.7;
    damage=max(damage,kernel);
  }else if(op==7){
    heat+=power*w;
    if(power>0.){
      v+=radial*(w*power*esc*.075*smoothstep(.75,4.,heat));
    }
  }else if(op==8){
    a.prop.y=cmd.value.x;
    a.pos.w*=cmd.motion.w;
    a.prop.z*=cmd.value.y;
    heat=cmd.value.z;
  }else if(op==9){
    // One expanding annihilation front. Removed cells have zero GM and can
    // never re-enter either the contact grid or rendered surface.
    if(r<h){a.pos.w=0.;}
    else{
      let border=1.-smoothstep(h,h+cmd.value.x,r);
      v+=radial*border*power;
      heat+=border*power/max(.001,esc)*12.;
      damage=max(damage,border);
    }
  }else if(op==10){
    let facing=clamp(-dot(normalize(center+.001),plane),0.,1.);
    let surface=smoothstep(.48,1.02,length(center)/cmd.anchor.w);
    let amount=power*surface*facing*facing;
    v+=(plane*.77+normalize(center+.001)*.61)*esc*amount;
    heat+=amount*6.2;
    damage=max(damage,clamp(amount*.7,0.,1.));
  }else if(op==11){
    let delta=rotateAxis(center,plane,cmd.value.x);
    p=delta;
    v=cross(plane,delta)*power;
  }else if(op==12){
    if(w>0.){
      v=mix(v,cmd.motion.xyz,smoothstep(.05,.65,w));
    }
  }
  a.pos=vec4f(p,a.pos.w);
  a.vel=vec4f(v,clamp(heat,-1.,100.));
  a.prop.w=damage;
  data[i]=a;
}`,uc={transform:1,pull:2,spin:3,laser:4,slice:5,bomb:6,heat:7,material:8,anti:9,shell:10,wake:11,velocity:12};async function dc(e){let a=await i(e,await r(e,lc,`Matter operations`),`brush`),o=t(e,128,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,`Active brush`),s=new Float32Array(32);return(t,r,i={})=>{let c=t.solver,l=i.body||t.members[0].b,u=i.local||[`material`,`spin`,`slice`,`shell`].includes(r)?t.members.find(e=>e.b===l):null,d=i.first??u?.start??0,p=d+(i.count??u?.count??c.count),h=i.hit?g(i.hit,t.p):m,_=i.center??g(l.p,t.p),v=i.axis??f,y=i.power??0,b=Math.sqrt(2*l.mu/l.r);s.fill(0),s.set([uc[r],d,p,i.radius??-1,...h,y,...v,b,..._,l.r,...i.motion??m,i.mass??1]),s.set(i.values??[1,1,0,0],20),s.set(i.shift??m,24),s[27]=+!!i.mask,e.queue.writeBuffer(o,0,s);let x=e.createCommandEncoder(),S=x.beginComputePass();S.setPipeline(a),S.setBindGroup(0,n(e,a,[c.data,o])),S.dispatchWorkgroups(Math.ceil((p-d)/64)),S.end(),e.queue.submit([x.finish()]),(r===`transform`||r===`material`||r===`wake`||r===`anti`)&&(t.editing=!0),t.age=0}}var el=[`sun`,`mercury`,`venus`,null,null,null,`saturn`,`uranus`,`neptune`,`pluto`,null,`io`,`europa`,`ganymede`,`callisto`,null,`enceladus`,`triton`,`charon`,`sky`],tl=[`jupiter`,`mars`,`moon`,`mola`],nl=[`earth`,`air`],rl=`
@group(0) @binding(0) var linearSampler:sampler;
@group(0) @binding(1) var source:texture_2d<f32>;
struct Vertex { @builtin(position) p:vec4f,@location(0) uv:vec2f }
@vertex fn vs(@builtin(vertex_index) i:u32)->Vertex{
 let xy=vec2f(f32((i<<1u)&2u),f32(i&2u));
 return Vertex(vec4f(xy*vec2f(2,-2)+vec2f(-1,1),0,1),xy);
}
@fragment fn fs(a:Vertex)->@location(0) vec4f{
 return textureSample(source,linearSampler,a.uv);
}`;function il(e,t,n,r=`rgba16float`,i=1,a=1,o=``){let s=GPUTextureUsage;return e.createTexture({label:o,format:r,size:[t,n,i],mipLevelCount:a,usage:s.TEXTURE_BINDING|s.COPY_DST|s.RENDER_ATTACHMENT})}async function al(e,t){let i=await r(e,rl,`Texture filtering`),a=await e.createRenderPipelineAsync({layout:`auto`,vertex:{module:i,entryPoint:`vs`},fragment:{module:i,entryPoint:`fs`,targets:[{format:`rgba8unorm`}]}}),o=e.createSampler({addressModeU:`repeat`,minFilter:`linear`,magFilter:`linear`,mipmapFilter:`linear`}),s=[];function c(r,i,c=i/2){let l=Math.floor(Math.log2(i))+1,u=il(e,i,c,`rgba8unorm`,r.length,l,r.join(`/`));return r.forEach((r,d)=>{r&&s.push(async()=>{let s=`./maps/`+r+([`rings`,`mola`].includes(r)?`.png`:`.jpg`),f=document.getElementById(`pixels-`+r),p;if(f){let e=f.textContent,t=Uint8Array.fromBase64?Uint8Array.fromBase64(e):Uint8Array.from(atob(e),e=>e.charCodeAt(0));p=new Blob([t],{type:s.endsWith(`png`)?`image/png`:`image/jpeg`})}else{let e=await fetch(s);if(!e.ok)throw Error(s+` `+e.status);p=await e.blob()}let m=await createImageBitmap(p,{resizeWidth:i,resizeHeight:c,colorSpaceConversion:`none`,premultiplyAlpha:`none`});e.queue.copyExternalImageToTexture({source:m},{texture:u,origin:[0,0,d]},[i,c]),m.close();let h=e.createCommandEncoder(),g=e=>u.createView({dimension:`2d`,baseArrayLayer:d,arrayLayerCount:1,baseMipLevel:e,mipLevelCount:1});for(let t=1;t<l;t++){let r=h.beginRenderPass({colorAttachments:[{view:g(t),loadOp:`clear`,storeOp:`store`}]});r.setPipeline(a),r.setBindGroup(0,n(e,a,[o,g(t-1)])),r.draw(3),r.end()}e.queue.submit([h.finish()]),t(r)})}),u}let l=[c(el,2048),c(tl,4096),c(nl,8192),c([`rings`],8192,4)];async function u(){for(;s.length;)await s.shift()()}return await Promise.all([u(),u(),u()]),{sampler:o,atlas:l}}var ol=`struct V { @builtin(position) p:vec4f,@location(0) uv:vec2f }
@vertex fn vs(@builtin(vertex_index) i:u32)->V{
  let c=vec2f(f32((i<<1u)&2u),f32(i&2u));
  return V(vec4f(c*vec2f(2,-2)+vec2f(-1,1),0,1),c);
}
@group(0) @binding(0) var sam:sampler;
@group(0) @binding(1) var hdr:texture_2d<f32>;
@group(0) @binding(2) var low0:texture_2d<f32>;
@group(0) @binding(3) var low1:texture_2d<f32>;
@group(0) @binding(4) var low2:texture_2d<f32>;
@group(0) @binding(5) var low3:texture_2d<f32>;
@group(0) @binding(6) var low4:texture_2d<f32>;
@group(0) @binding(7) var low5:texture_2d<f32>;
struct Params{a:vec4f,b:vec4f,c:vec4f,d:vec4f,sun:vec4f,extra:vec4f,cut:vec4f,lens:vec4f}
@group(0) @binding(8) var<uniform> prm:Params;
fn gather(src:texture_2d<f32>,uv:vec2f,w:f32)->vec3f{
  let p=w/vec2f(textureDimensions(src));
  let o=p*vec2f(1.,-1.);
  let diag=(textureSampleLevel(src,sam,uv+p,0).rgb+textureSampleLevel(src,sam,uv-p,0).rgb+
  textureSampleLevel(src,sam,uv+o,0).rgb+textureSampleLevel(src,sam,uv-o,0).rgb)*.25;
  let x=vec2f(p.x,0.);let y=vec2f(0.,p.y);
  let axes=(textureSampleLevel(src,sam,uv+x,0).rgb+textureSampleLevel(src,sam,uv-x,0).rgb+textureSampleLevel(src,sam,uv+y,0).rgb+textureSampleLevel(src,sam,uv-y,0).rgb)*.25;
  return diag*.25+axes*.5+textureSampleLevel(src,sam,uv,0).rgb*.25;
}
@fragment fn bright(v:V)->@location(0) vec4f{
  let col=gather(hdr,v.uv,.61);
  let high=max(col.r,max(col.g,col.b));
  return vec4f(col*smoothstep(.38,1.43,high),1.);
}
@fragment fn reduce(v:V)->@location(0) vec4f{
  return vec4f(gather(hdr,v.uv,1.36),1.);
}
fn film(c:vec3f)->vec3f{
  let x=max(c,vec3f(0.));
  let curve=x*(1.72*x+.12)/(x*(1.63*x+.62)+.17);
  let s=select(12.92*curve,1.055*pow(curve,vec3f(1./2.4))-.055,curve>vec3f(.00313));
  return clamp(s,vec3f(0.),vec3f(1.));
}
@fragment fn finish(v:V)->@location(0) vec4f{
  var uv=v.uv;
  let frame=prm.d.xy;
  var core=1.;
  var disc=vec3f(0.);
  if(prm.lens.z>0.){
    let r=prm.lens.z;
    let p=(v.p.xy-prm.lens.xy)/r;
    let d=length(p);
    let raw=1.-1.81/max(1.,d*d);
    uv=(prm.lens.xy+r*p*raw)/frame;
    core=smoothstep(.985,1.018,d);
    // Thin disc with a deflected back image and a narrower secondary arc.
    let x=p.x;let y=p.y-.16*x;
    let band=length(vec2f(x,y*8.5));
    let phase=sin(band*37.+sin(x*9.-prm.lens.w)*2.);
    let top=length(vec2f(x*.86,y));
    let back=exp(-abs(top-1.31)*13.)*(1.-smoothstep(-.24,.09,y));
    let below=exp(-abs(d-1.134)*27.)*smoothstep(.02,.5,y);
    let front=exp(-abs(band-2.1)*.72)*smoothstep(.71,1.6,band);
    let rim=exp(-abs(d-1.018)*69.)*.64;
    let beam=clamp(1.-x*.155,.48,1.72);
    let falloff=exp(-d*.11);
    disc=vec3f(2.56,.495,.043)*beam*falloff*(front*(.72+.21*phase)+.92*back+.45*below+rim);
    disc+=vec3f(1.21,.84,.29)*pow(front,3.)*beam*beam;
  }
  let scene=textureSampleLevel(hdr,sam,uv,0).rgb;
  let bloom=gather(low0,uv,1.)*.085+gather(low1,uv,1.)*.078+gather(low2,uv,.94)*.083+
    gather(low3,uv,.81)*.095+gather(low4,uv,.78)*.088+gather(low5,uv,.78)*.079;
  let viny=1.-.21*dot(v.uv-.5,v.uv-.5);
  let color=film(((scene+bloom)*core+disc*core)*prm.d.w*viny);
  let grain=fract(52.98*fract(dot(v.p.xy,vec2f(.06711,.00584))))-.5;
  return vec4f(color+grain*.004,1.);
}`;async function sl(e,t,i){let a=await r(e,ol,`Exposure and bloom`),[o,s,c]=await Promise.all([`bright`,`reduce`,`finish`].map((n,r)=>e.createRenderPipelineAsync({label:n,layout:`auto`,vertex:{module:a,entryPoint:`vs`},fragment:{module:a,entryPoint:n,targets:[{format:r===2?t:`rgba16float`}]}}))),l=[],u=[],d=e.createSampler({magFilter:`linear`,minFilter:`linear`});return{resize(t,r,a){l.forEach(e=>e.destroy()),l=[],u=[];let f=a,p=[];for(let i=0;i<6;i++){t=Math.max(1,t>>1),r=Math.max(1,r>>1);let a=il(e,t,r),c=a.createView();l.push(a),p.push(c);let m=i?s:o;u.push({p:m,view:c,g:n(e,m,[d,f])}),f=c}u.push({p:c,g:n(e,c,[d,a,...p,i])})},draw(e,t){for(let{p:n,view:r,g:i}of u){let a=e.beginRenderPass({colorAttachments:[{view:r??t,loadOp:`clear`,storeOp:`store`}]});a.setPipeline(n),a.setBindGroup(0,i),a.draw(3),a.end()}}}}var cl=`fn albedo(index:i32,uv:vec2f,mip:f32)->vec3f{
  if(index==3){return textureSampleLevel(earthMaps,sam,uv,0,mip+2.).rgb;}
  if(index==4 || index==5 || index==10){
    return textureSampleLevel(largeMaps,sam,uv,select(select(0,1,index==4),2,index==10),mip+1.).rgb;
  }
  if(index==15){return vec3f(1.,.71,.265);}
  return textureSampleLevel(maps,sam,uv,min(18,index),mip).rgb;
}
fn elevation(index:i32,uv:vec2f,mip:f32)->f32{
  if(index==4){return textureSampleLevel(largeMaps,sam,uv,3,mip+1.).x;}
  return luma(albedo(index,uv,mip));
}
fn ringBand(rad:f32,b:World,level:f32)->vec4f{
  let s=(rad-b.rings.x)/(b.rings.y-b.rings.x);
  if(s<0.||s>1.){return vec4f(0);}
  if(b.style.x==6.){
    let c=textureSampleLevel(strata,sam,vec2f(s,.5),level);
    return vec4f(c.rgb,sat(c.a*1.06));
  }
  let tone=select(vec3f(.84,.85,.88),vec3f(.59,.46,.34),b.other.z==0.);
  let detail=.83+.14*sin(169.*s)+.09*sin(1306.*s);
  let gap=1.-.88*(1.-smoothstep(.012,.018,abs(s-.73)));
  return vec4f(tone*detail*.83,gap*(.59+.15*sin(36.*s)+.09*sin(242.*s)+.065*sin(1290.*s)));
}
fn ringShadow(q:vec3f,L:vec3f,b:World)->f32{
  if(b.rings.x==0.){return 1.;}
  let dotL=dot(L,b.y.xyz);
  let t=-dot(q,b.y.xyz)/select(dotL,1e-5,abs(dotL)<1e-5);
  if(t<=0.){return 1.;}
  let rad=length(q+L*t);
  let tau=ringBand(rad,b,clamp(log2(4100./pixelRadius(b)),.5,7.)).w;
  return 1.-.94*sat(tau*1.32);
}
fn shadow(q:vec3f,b:World)->f32{
  let L=b.light.xyz;
  var shade=ringShadow(q,L,b);
  for(var i=0;i<3;i++){
    let block=b.occult[i];
    let u=block.xyz-q;
    let t=dot(u,L);
    if(block.w<=0. || t<=0.){continue;}
    let d=length(u-L*t);
    let spread=max(.001,b.light.w*t);
    let penumbra=1.-smoothstep(block.w-spread,block.w+spread,d);
    shade*=1.-.995*penumbra*min(1.,square(block.w/spread));
  }
  return shade;
}
fn atmosphere(k:i32)->vec3f{
  if(k==3){return vec3f(.066,.315,1.);}
  if(k==2){return vec3f(1.,.68,.34);}
  if(k==4){return vec3f(.83,.29,.105);}
  if(k==15){return vec3f(1.,.52,.12);}
  if(k==8||k==7||k==17||k==9){return vec3f(.28,.59,1.);}
  if(k==5||k==6){return vec3f(.58,.69,.92);}
  return vec3f(0.);
}
fn airStrength(k:i32)->f32{
  if(k==3){return 1.;}
  if(k==15||k==2){return .8;}
  if(k==4){return .28;}
  return .18;
}
// Single scattering along a grazing ray, plus the much shorter, warmer
// optical path visible through the lowest layer at sunrise.
fn air(b:World,normal:vec3f,ray:vec3f,alt:f32,k:i32)->vec3f{
  let ndl=dot(normal,b.light.xyz);
  let sunward=max(0.,dot(ray,b.light.xyz));
  let a=airStrength(k);
  let h=select(.00365,select(.0058,.012,k==15),k==15||k==2);
  let base=exp(-max(0.,alt)/h);
  let twilight=smoothstep(-.21,.17,ndl);
  let phase=pow(sunward,72.);
  let forward=pow(sunward,1200.);
  let light=.031+(.72+phase*2.8)*twilight;
  let horizon=exp(-abs(ndl)*13.)*phase;
  let hot=vec3f(1.,.38,.096)*horizon*(1.9+forward*8.)*pow(base,3.1);
  let layer=atmosphere(k)*(base*light+pow(base,.42)*.11*twilight);
  return a*(layer+select(vec3f(0.),hot,k==3));
}
fn sunColor(b:World,n:vec3f,p:vec3f,mu:f32,mip:f32)->vec3f{
  let time=view.screen.z;
  var uv=sphereUV(p);
  uv.x+=.0027*sin(uv.y*23.+time*.83);
  let large=albedo(0,uv,mip);
  let r=p*106.+vec3f(0.,time*5.,0.);
  let cell=fbm(r+3.*noise(p*48.+time*.55));
  let detail=noise(p*554.+time*8.);
  let convection=(cell-.5)*1.42+(detail-.5)*.35;
  let fire=clamp(.28+.45*large.g+.94*large.b+convection,.06,2.);
  let temp=mix(vec3f(1.1,.4,.069),vec3f(1.57,1.26,.68),sat(fire));
  let tint=select(select(vec3f(1.,.39,.21),vec3f(1.),b.z.w==0.),vec3f(.48,.71,1.25),b.z.w>0.);
  let limb=.30+.70*pow(mu,.79);
  let strands=smoothstep(.27,.82,cell*.72+.28*detail);
  let activity=pow(large.b,3.)*(.34+1.93*strands)+pow(sat(cell+.13),9.);
  let event=distance(n,b.event.xyz);
  let flare=b.event.w*(exp(-event*8.)+exp(-abs(event-b.other.y)*36.));
  return tint*limb*(temp*(fire+.24)+activity+flare*4.)*(.86+6.7*(1.-smoothstep(13.,185.,pixelRadius(b))));
}
fn rockTerrain(k:i32,p:vec3f,uv:vec2f,level:f32,n:vec3f,b:World)->vec3f{
  let e=exp2(max(0.,level))/2048.;
  let du=vec2f(e,0.);
  let dv=vec2f(0.,2.*e);
  let dx=elevation(k,uv+du,level)-elevation(k,uv-du,level);
  let dy=elevation(k,uv+dv,level)-elevation(k,uv-dv,level);
  let east=normalize(cross(b.y.xyz,n)+.000001);
  let north=cross(n,east);
  let strength=select(select(.57,.16,k==17 && p.y>-.09),1.93,k==4);
  return normalize(n+strength*(dy*north-dx*east));
}
fn sunlight(b:World,n:vec3f,p:vec3f,eye:vec3f,k:i32,mip:f32)->vec3f{
  let L=b.light.xyz;
  let ndl=dot(n,L);
  let mu=sat(dot(eye,n));
  let rim=1.-mu;
  var uv=sphereUV(p);
  let shadowing=shadow(n,b);
  let polar=1.-smoothstep(.86,.99,abs(p.y));
  let giant=k>=5&&k<=8;
  var normal=n;
  if(giant||k==2||k==15){
    let t=view.screen.z;
    let weather=fbm(p*vec3f(50.,114.,50.)+vec3f(t*.035,0,0));
    uv.x+=polar*(.00085*sin(uv.y*52.+t*.3)+.0015*(weather-.5));
    uv.y+=.0007*(weather-.5);
  }else if(k!=3 && pixelRadius(b)>20.){
    if(k<19){normal=rockTerrain(k,p,uv,mip,n,b);}
  }
  var c=albedo(k,uv,mip);
  if(b.rings.w>.01){
    let angle=.15*b.rings.w;
    var sum=c;
    for(var i=1;i<8;i++){
      sum+=albedo(k,uv+vec2f(angle*(f32(i)-3.5),0),mip+1.);
    }
    c=mix(c,sum*.125,b.rings.w);
  }
  var spec=vec3f(0.);
  var emitted=vec3f(0.);
  var clouds=0.;
  var shadowCloud=0.;
  var glow=vec3f(0.);
  let grain=select(.5,noise(p*720.),pixelRadius(b)>95.);
  let rough=fbm(p*95.)-.5;
  if(k==3){
    let drift=vec2f(view.screen.z*.00019,0.);
    let surface=textureSampleLevel(earthMaps,sam,uv,1,mip+2.).rgb;
    let ocean=sat(surface.z*1.1);
    // Independent altitude, oblique cloud parallax and a displaced sun shadow.
    let lift=.00245;
    let top=normalize(p+material(b,eye)*lift/max(mu,.13));
    let castPoint=normalize(p+material(b,L)*lift/max(.10,ndl));
    clouds=textureSampleLevel(earthMaps,sam,sphereUV(top)+drift,1,mip+1.85).r;
    shadowCloud=textureSampleLevel(earthMaps,sam,sphereUV(castPoint)+drift,1,mip+2.9).r;
    clouds=pow(sat(1.22*clouds),.88);
    c=mix(c*vec3f(1.,1.,.96),vec3f(.056,.157,.262)+vec3f(.024,.043,.087)*c.b,ocean);
    c=mix(c,vec3f(.74,.92,1.),ocean*sat(-b.style.z));
    let reflection=sat(dot(reflect(-L,n),eye));
    let glint=pow(reflection,103.)*.71+pow(reflection,512.)*.33;
    spec=vec3f(1.,.94,.81)*glint*(1.-clouds)*ocean*(.58+grain*.43);
    let network=pow(sat(surface.g*1.12),1.6);
    let night=1.-smoothstep(-.26,.01,ndl);
    emitted=night*network*vec3f(2.5,1.1,.34)*(1.-clouds*.72)*(.66+grain*.69);
    glow=vec3f(.023,.084,.216)*pow(rim,2.7)*smoothstep(-.23,.57,ndl);
  }else if(k==5){
    c=mix(c,vec3f(luma(c)),.15)*vec3f(1.03,1.,.983);
    let curl=fbm(p*vec3f(121.,449.,121.)+fbm(p*43.)*7.)-.5;
    c*=.957+rough*.182+curl*.146+(grain-.5)*.055;
  }else if(k==2){
    c=mix(vec3f(.96,.88,.77),c,.41);
  }else if(k==6){c=mix(c,vec3f(luma(c)),.24)*vec3f(.96,.945,.922);}
  else if(k==7){c=c*.93+rough*.012;}
  else if(k==8){c=mix(c,vec3f(.43,.73,.85),.55);}
  else if(k==15){c*=.93+.06*sin(p.y*6.)+rough*.045;}
  else if(k==4){
    c=mix(c,vec3f(luma(c)),.29)*vec3f(1.04,1.025,.98);
    if(ndl>-.06&&ndl<.32){
      // Horizon tracing through MOLA elevations near the terminator.
      let alt=elevation(k,uv,mip);
      var cover=0.;
      for(var i=1;i<=7;i++){
        let q=f32(i)*.0035;
        let coord=sphereUV(normalize(p+material(b,L)*q));
        let stepH=elevation(k,coord,mip)-alt;
        cover=max(cover,stepH*.020/q);
      }
      c*=1.-.52*smoothstep(ndl,ndl+.12,cover);
    }
  }else if(k==12){c=mix(vec3f(.48,.25,.16),vec3f(1.,.953,.876),smoothstep(.21,1.,c.r));}
  else if(k==14){c=c*1.39+vec3f(.064,.052,.04);}
  else if(k==16){c=mix(c,vec3f(luma(c)),.4)*1.37*vec3f(.91,.98,1.);}
  else if(k==17){
    let ice=textureSampleLevel(maps,sam,uv,16,mip).rgb;
    let north=smoothstep(-.25,.21,p.y);
    c=mix(c*vec3f(1.07,.952,.924),vec3f(.25)+vec3f(.83,.87,.83)*ice,north);
  }
  else if(k==11){c=mix(c,vec3f(luma(c)),.29)*(1.03+rough*.22);}
  else if(k>=19){
    let regolith=albedo(10,uv,mip+.17).r;
    c=vec3f(.55,.52,.49)*(.44+rough*.63+grain*.17+regolith*.91);
    normal=normalize(n+vec3f(noise(p*23.),noise(p*26.),noise(p*27.))*.138-.069);
  }
  if(!giant&&k!=3&&k!=2&&k!=15){
    c*=1.+(grain-.5)*.055+rough*.112;
  }
  if(b.other.x>0.){
    let m=i32(b.style.y);
    if(m==1){c=vec3f(.455,.418,.38)*(1.+rough*.24);spec=vec3f(.53)*pow(sat(dot(reflect(-L,n),eye)),32.);}
    else if(m==2){c=mix(c,vec3f(.76,.92,.98),.72);}
    else if(m==3){c=vec3f(.17,.07,.025);}
    else if(m==4){c=mix(c,vec3f(.69,.75,.88)*(.91+.075*sin(p.y*29.+rough)),.82);}
    else{c=vec3f(.39,.32,.26)*(1.+rough*.6);}
  }
  let halfLight=dot(normal,L);
  let width=select(.056,.131,giant||k==2||k==15||k==3);
  let ramp=smoothstep(-width,width,ndl);
  let diffuse=pow(max(.00001,(halfLight+width)/(1.+width)),select(.77,.89,giant))*ramp;
  let haze=select(1.,.69,k==15||k==2);
  let daylight=diffuse*shadowing;
  let warmth=mix(vec3f(1.,.68,.48),vec3f(1.055,1.02,.99),smoothstep(-.1,.28,ndl));
  let light=warmth*daylight;
  let ambient=vec3f(.006,.008,.013)*(.74+.6*mu)+view.extra.y*vec3f(.019,.02,.022);
  var surface=c*c*(1.-shadowCloud*.53);
  if(k==3){surface=mix(surface,vec3f(.98,.996,1.)*(.96+rough*.14),clouds);}
  var result=surface*(ambient+light*1.11)+spec*light+emitted+glow;
  if(k==3 || k==2 || k==15 || giant || k==4 || k==9){
    let ray=air(b,n,-eye,0.,k);
    result+=ray*pow(rim,14.)*haze;
    if(k==3){
      result+=vec3f(.065,.175,.41)*pow(rim,3.9)*smoothstep(-.16,.46,ndl);
      result+=vec3f(.011,.073,.053)*pow(rim,26.)*(1.-ramp);
    }
  }
  let distanceFromHit=distance(n,b.event.xyz);
  let scar=b.event.w*exp(-distanceFromHit*23.);
  return max(vec3f(0.),result+thermal(b.style.z*(.74+rough*1.8+grain*.33)+scar));
}`,ll=`struct Site { pos:vec4f,vel:vec4f,rest:vec4f,prop:vec4f,aux:vec4f }
struct Patch{
  origin:vec4f,       // relative to camera, scale factor
  rotation:vec4f,     // for coalesced bodies
  center:vec4f,       // pivot of a coalesced clump, source count
  params:vec4f,       // particle count, global particle opacity, reserved
}
@group(1) @binding(0) var<storage,read> sites:array<Site>;
@group(1) @binding(1) var<uniform> patchInfo:Patch;
@group(2) @binding(0) var front:texture_2d<f32>;
@group(2) @binding(1) var sums:texture_2d<f32>;
@group(2) @binding(2) var gradients:texture_2d<f32>;
@group(2) @binding(3) var layers:texture_2d<f32>;
fn slot(id:f32)->u32{
  for(var i=0u;i<u32(view.detail.y);i++){
    if(worlds[i].y.w==id){return i;}
  }
  return u32(patchInfo.params.z);
}
fn sitePosition(a:Site)->vec3f{
  let ax=patchInfo.rotation.xyz;
  let angle=patchInfo.rotation.w;
  let p=a.pos.xyz-patchInfo.center.xyz;
  let v=p*cos(angle)+cross(ax,p)*sin(angle)+ax*dot(ax,p)*(1.-cos(angle));
  return patchInfo.origin.xyz+v*patchInfo.origin.w;
}
struct Point{ @builtin(position) p:vec4f, @location(0) uv:vec2f, @location(1) tint:vec3f }
fn originColor(x:f32)->vec3f{
  return vec3f(.59)+.39*cos(vec3f(0.,4.19,2.095)+x*2.39996);
}
@vertex fn particle(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Point{
  let a=sites[k];
  let q=project(sitePosition(a));
  let c=corner(i);
  let rad=select(0.,1.74,a.pos.w>0.);
  return Point(vec4f(q.xy+c*2.*rad*q.w/view.screen.xy,q.zw),c,originColor(select(a.prop.x,a.aux.x,a.aux.x>0.)));
}
@fragment fn dotPixel(f:Point)->@location(0) vec4f{
  if(dot(f.uv,f.uv)>1.){discard;}
  return vec4f(f.tint,1.);
}

struct Splat{
  @builtin(position) clip:vec4f,
  @location(0) @interpolate(flat) position:vec4f,
  @location(1) @interpolate(flat) attrib:vec4f,
  @location(2) @interpolate(flat) movement:vec4f,
  @location(3) @interpolate(flat) tag:vec4f,
}
fn splat(i:u32,k:u32,wide:bool)->Splat{
  let a=sites[k];
  let index=slot(a.prop.x);
  let b=worlds[index];
  let pos=sitePosition(a);
  let h=a.rest.w*patchInfo.origin.w;
  let q=project(pos);
  let cd=smoothstep(.9,4.8,a.aux.w);
  let radius=mix(.029+.121*pow(hash(f32(k)+.77),3.),1.03,cd);
  let extent=select(radius,2.44,wide)*h;
  var alive=a.pos.w>0. && q.w>0. && extent>q.w*.0001;
  let cut=view.cut.w==b.y.w;
  let distanceToPlane=dot(pos-b.center.xyz,view.cut.xyz);
  if(cut&&distanceToPlane>h*radius){alive=false;}
  let offset=corner(i)*extent/(view.right.w*vec2f(view.forward.w,1.))*1.26;
  let projected=select(vec4f(2.,2.,0.,1.),vec4f(q.xy+offset,q.zw),alive);
  let movement=(pos-b.center.xyz)/b.center.w-worldCoord(b,a.rest.xyz);
  return Splat(projected,vec4f(pos,h),vec4f(radius,f32(index),a.aux.w,f32(k)),
    vec4f(movement,a.vel.w),vec4f(length(a.rest.xyz),a.prop.w,cd,min(4096.,dot(movement,movement))));
}
@vertex fn surfaceSite(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Splat{return splat(i,k,false);}
@vertex fn smoothSite(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Splat{return splat(i,k,true);}

struct Skin{ @location(0) data:vec4f,@builtin(frag_depth) depth:f32 }
@fragment fn zpass(f:Splat)->Skin{
  let ray=dir(f.clip.xy);
  let h=f.position.w;
  let center=f.position.xyz;
  let t=dot(ray,center);
  let diff=(t*ray-center)/h;
  let s=f.attrib.x*f.attrib.x-dot(diff,diff);
  if(s<0.){discard;}
  let b=worlds[u32(f.attrib.y)];
  let extent=sqrt(s)*h;
  var depth=t-extent;
  var cut=0.;
  if(view.cut.w==b.y.w){
    let normal=view.cut.xyz;
    if(dot(depth*ray-b.center.xyz,normal)>0.){
      let tplane=dot(b.center.xyz,normal)/dot(ray,normal);
      if(tplane<depth||tplane>t+extent){discard;}
      depth=tplane;cut=1.;
    }
  }
  return Skin(vec4f(depth,f.attrib.y+1.,h,cut),zbuf(depth*dot(ray,view.forward.xyz)));
}

struct Samples{
 @location(0) displacement:vec4f, @location(1) grad:vec4f, @location(2) attributes:vec4f
}
// Reconstruct a continuous surface by accumulating the local material
// displacement and the gradient of a compact kernel at the front interface.
@fragment fn gatherSite(f:Splat)->Samples{
  let top=textureLoad(front,vec2i(f.clip.xy),0);
  if(top.y!=f.attrib.y+1.){discard;}
  let p=dir(f.clip.xy)*top.x;
  let v=(p-f.position.xyz)/f.position.w;
  let kernel=1.-dot(v,v)*.161;
  if(kernel<=0.){discard;}
  let w=kernel*kernel*kernel;
  return Samples(f.movement*w,vec4f(v*w,w),f.tag*w);
}

@fragment fn melt(@builtin(position) pixel:vec4f)->Result{
  let ij=vec2i(pixel.xy);
  let data=textureLoad(front,ij,0);
  if(data.y<=0.){discard;}
  let b=worlds[u32(data.y)-1u];
  let ray=dir(pixel.xy);
  let grad=textureLoad(gradients,ij,0);
  if(grad.w<.002){discard;}
  let disp=textureLoad(sums,ij,0)/grad.w;
  let tag=textureLoad(layers,ij,0)/grad.w;
  let heated=disp.w*b.other.y;
  let diff=ray*data.x-b.center.xyz;
  let actual=diff/b.center.w;
  let base=actual-disp.xyz;
  let n0=normalize(base);
  let density=tag.z;
  let layer=tag.x;
  let damage=max(tag.y,smoothstep(.32,1.,heated));
  let deviation=sqrt(max(0.,tag.w-dot(disp.xyz,disp.xyz)));
  let localStrain=deviation/max(.001,data.z/b.center.w);
  let shape=min(length(disp.xyz),localStrain*.55);
  let loose=1.-smoothstep(.06,.38,density);
  let cut=data.w;
  let changed=max(max(damage,loose),max(cut,smoothstep(.045,.36,shape)));
  let position=b.center.xyz+b.center.w*disp.xyz;
  let t=dot(ray,position);
  let closest=(t*ray-position)/b.center.w;
  let impact=length(closest);
  let shell=1.-changed;
  let thickness=max(.001,1.12/pixelRadius(b));
  let bound=1.+changed*.135;
  if(impact>bound+thickness&&changed<.9){discard;}
  let z=sqrt(max(0.,1.-impact*impact));
  let adjusted=normalize(closest-z*ray);
  let ideal=t-z*b.center.w;
  let depth=mix(data.x,ideal,shell);
  var normal=normalize(mix(adjusted,normalize(grad.xyz+.00001),changed*.72));
  let local=material(b,normalize(mix(adjusted,n0,changed)));
  let level=log2(310./pixelRadius(b)/max(.28,abs(dot(normal,ray))));
  let orig=sunlight(b,normal,local,-ray,i32(b.style.x),level);
  let noisePos=material(b,base);
  let veins=fbm(noisePos*21.+2.9*noise(noisePos*9.));
  let grain=noise(noisePos*387.);
  let eddies=fbm(noisePos*79.+.74*veins);
  let patchiness=(veins-.5)*.95+(eddies-.5)*.96+(grain-.5)*.37;
  let damageColor=select(vec3f(.196,.137,.108),vec3f(.44,.39,.355),b.other.x<0.)*(1.+patchiness);
  let light=.09+.88*max(0.,dot(normal,b.light.xyz));
  let ash=mix(damageColor*damageColor,vec3f(.29,.4,.48),select(0.,.9,b.style.y==2.))*light;
  let interior=select((1.-smoothstep(.64,.84,layer))*smoothstep(.025,.22,shape),0.,b.other.x<0.);
  let hot=max(0.,heated+interior*.84);
  let cracks=.28+.72*smoothstep(.014,.145,abs(veins-.5)+.12*grain);
  let dispersed=1.-smoothstep(.0,.57,density);
  let cooling=mix(hot*.79,log(1.+hot)*(.25+grain*1.17),dispersed);
  let temp=max(0.,cooling*(.92+patchiness*1.37))*mix(cracks,1.,smoothstep(1.3,4.,hot));
  let coverage=max(max(damage,interior),smoothstep(.44,.99,localStrain));
  var col=mix(orig,ash,coverage)+thermal(temp);
  col+=vec3f(.76,.17,.037)*max(0.,temp)*.025;
  if(heated<0.){col=mix(col,vec3f(.74,.87,.98)*light,sat(-heated));}
  if(cut>.5){
    let core=1.-smoothstep(.43,.515,layer);
    let crust=smoothstep(.84,1.,layer);
    let mantle=mix(vec3f(.30,.035,.006),vec3f(1.36,.22,.014),1.-layer);
    let internal=mix(mantle,vec3f(3.25,1.61,.48),core);
    col=mix(internal,ash,crust)*(.85+patchiness)+thermal(heated*.74);
  }
  let alpha=mix(1.-smoothstep(bound-thickness,bound+thickness,impact),1.,changed);
  return Result(vec4f(col,alpha),zbuf(depth*dot(ray,view.forward.xyz)));
}

@vertex fn spray(@builtin(vertex_index) i:u32,@builtin(instance_index) instance:u32)->Point{
  let index=instance/28u;
  let a=sites[index];
  let origin=sitePosition(a);
  let r=a.rest.w*patchInfo.origin.w;
  let speed=length(a.vel.xyz);
  let k=f32(instance);
  let s=rand3(k+12.29);
  let v=rand3(k+6.81);
  let sparse=1.-smoothstep(.29,7.9,a.aux.w);
  if(a.pos.w<=0.||sparse<=0.||a.prop.y==5.){
    return Point(vec4f(2.,2.,0.,1.),vec2f(0),vec3f(0));
  }
  let pair=sites[min(index+1u,u32(patchInfo.params.x)-1u)];
  let delta=sitePosition(pair)-origin;
  let bridge=select(0.,1.,length(delta)<16.*r && pair.pos.w>0.);
  let motion=normalize(a.vel.xyz+.00001);
  let pos=origin+(s-.5)*r*(.74+1.15*v.y)*sparse+v.x*bridge*delta+
      motion*(v.y-.5)*min(speed*39.*patchInfo.origin.w,r*3.6)*sparse;
  let q=project(pos);
  let px=r*view.screen.y/(max(1.,q.w)*view.right.w*2.);
  let c=corner(i);
  let radius=clamp(px*(.011+.029*pow(s.z,5.)),.57,4.);
  let tint=thermal(log(1.+max(.0,a.vel.w))*(.19+2.19*v.z))*(.39+s.y*.71)+vec3f(.029,.023,.019);
  return Point(vec4f(q.xy+c*2.*q.w*radius/view.screen.xy,q.zw),c,tint*sparse);
}
@fragment fn ember(f:Point)->@location(0) vec4f{
  let r=dot(f.uv,f.uv);
  if(r>1.){discard;}
  return vec4f(f.tint*(1.-.79*r),1.);
}`;async function ul(e,n){let i=e.d,a=await r(i,[oi,cl,ll].join(`
`),`Liquid surface`),o=GPUShaderStage.VERTEX,s=GPUShaderStage.FRAGMENT,c=i.createBindGroupLayout({entries:[{binding:0,visibility:o,buffer:{type:`read-only-storage`}},{binding:1,visibility:o,buffer:{type:`uniform`}}]});function l(t){let n=[e.layout,c];return t&&n.push(i.createBindGroupLayout({entries:Array.from({length:t},(e,t)=>({binding:t,visibility:s,texture:{sampleType:`unfilterable-float`}}))})),i.createPipelineLayout({bindGroupLayouts:n})}let u=l(0),d={color:{srcFactor:`one`,dstFactor:`one`},alpha:{srcFactor:`one`,dstFactor:`one`}},[p,h,_,v,y]=await Promise.all([i.createRenderPipelineAsync({layout:u,vertex:{module:a,entryPoint:`surfaceSite`},fragment:{module:a,entryPoint:`zpass`,targets:[{format:`rgba32float`}]},depthStencil:{format:`depth32float`,depthCompare:`less`,depthWriteEnabled:!0}}),i.createRenderPipelineAsync({layout:l(1),vertex:{module:a,entryPoint:`smoothSite`},fragment:{module:a,entryPoint:`gatherSite`,targets:Array.from({length:3},()=>({format:`rgba16float`,blend:d}))}}),e.pipeline(a,`full`,`melt`,n,!0,l(4)),e.pipeline(a,`particle`,`dotPixel`,void 0,!0,u),e.pipeline(a,`spray`,`ember`,n,!0,u)]),b=[],x=[],S,C,w=new Float32Array(16);function T(e,n){let r=e.solver;e.uniform||(e.uniform=t(i,64,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,`Local frame`),e.groups=r.buffers.map(t=>i.createBindGroup({layout:c,entries:[{binding:0,resource:{buffer:t}},{binding:1,resource:{buffer:e.uniform}}]})));let a=e.members[0].b,o=n.chart.get(a);if(!o)return;let s=e.sleep,l=s?o.p:n.chart.local(e.p,a);w.set([...g(l,n.eye),o.scale,...s?.axis??f,s?.angle??0,...s?.center??m,e.members.length,r.count,1,o.slot??0,0]),i.queue.writeBuffer(e.uniform,0,w)}function E(t,n,r,i=1,a){t.setPipeline(n),t.setBindGroup(0,e.scene),a&&t.setBindGroup(2,a);for(let e of r)e.groups&&(t.setBindGroup(1,e.groups[e.solver.side]),t.draw(6,i*e.solver.count));t.end()}return{draw:function(t,n){let r=n.fields?.filter(e=>e.solver.count&&e.members.length);if(!r?.length)return;for(let e of r)T(e,n.camera);if(n.debug){E(e.begin(t,!0),v,r);return}let i=e=>({view:e,loadOp:`clear`,storeOp:`store`});E(t.beginRenderPass({colorAttachments:[i(x[0])],depthStencilAttachment:{view:x[4],depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`discard`}}),p,r),E(t.beginRenderPass({colorAttachments:x.slice(1,4).map(i)}),h,r,1,S);let a=e.begin(t,!0);a.setPipeline(_),a.setBindGroup(0,e.scene),a.setBindGroup(1,r[0].groups[0]),a.setBindGroup(2,C),a.draw(3),E(a,y,r,28)},resize:function(e,t){b.forEach(e=>e.destroy()),b=[`rgba32float`,`rgba16float`,`rgba16float`,`rgba16float`,`depth32float`].map(n=>il(i,e,t,n)),x=b.map(e=>e.createView());function n(e,t){return i.createBindGroup({layout:e.getBindGroupLayout(2),entries:x.slice(0,t).map((e,t)=>({binding:t,resource:e}))})}S=n(h,1),C=n(_,4)}}}var dl=`struct Speck{
  @builtin(position) p:vec4f,
  @location(0) uv:vec2f,
  @location(1) color:vec4f,
  @location(2) sun:vec3f,
  @location(3) @interpolate(flat) seed:f32
}
fn billboard(q:vec3f,cornerXY:vec2f,size:f32,color:vec4f)->Speck{
  let pos=project(q);
  let off=cornerXY*2.*pos.w*size/view.screen.xy;
  return Speck(vec4f(pos.xy+off,pos.zw),cornerXY,color,vec3f(0,0,1),0.);
}
@vertex fn jets(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Speck{
  let b=worlds[k];
  let index=f32(i/6u);
  let u=corner(i%6u);
  let random=rand3(index+79.74);
  let seed=rand3(index+56.39);
  let size=pixelRadius(b);
  var local=vec3f(0.);
  var tint=vec3f(1.);
  var intensity=.1;
  var s=1.65;
  let t=view.extra.w;
  if(b.style.x==11.){
    // Ballistic fountain on Io. Both the base and launch plane co-rotate.
    let source=floor(index/5200.);
    let theta=-.071+source*1.28;
    let axis=normalize(vec3f(sin(theta),.19+.18*sin(source*3.),cos(theta)));
    let tangent=normalize(cross(axis,vec3f(0,1,0)));
    let side=cross(tangent,axis);
    let a=fract(random.x+t*.00109);
    let heading=TAU*random.y;
    let velocity=.103*(.58+.54*seed.y);
    let h=velocity*4.*a*(1.-a);
    let r=.21*a*sqrt(random.z)+.011*seed.z;
    local=axis*(1.+h)+(tangent*cos(heading)+side*sin(heading))*r;
    tint=mix(vec3f(1.,.31,.09),vec3f(.29,.52,1.24),smoothstep(.008,.043,h));
    let norm=worldCoord(b,axis);
    let illum=.043+.96*smoothstep(-.4,.28,dot(norm,b.light.xyz));
    let tangentDepth=abs(dot(norm,normalize(-b.center.xyz))-.18);
    intensity=.012*illum*(1.-smoothstep(.15,.44,tangentDepth))*(1.-smoothstep(.49,1.,a));
    s=2.5+seed.z*2.;
  }else if(b.style.x==16.){
    // The fissures turn with the ice. A narrow central jet and a slower
    // outer fan share the same vent and brighten in forward scattering.
    let fissure=floor(random.y*10.);
    let skew=rand3(17.+fissure*8.)-.5;
    let base=normalize(vec3f((fissure-4.5)*.059+skew.z*.041,-1.,skew.y*.32));
    let a=fract(random.x+t*.00076);
    let l=a*(.28+.32*random.z+.25*skew.z)*(1.-.16*a);
    let jet=normalize(base+vec3f(skew.z,0.,skew.x)*.48);
    let core=seed.y<.63;
    let cone=select(.016+l*.34,.0048+l*.058,core);
    let drift=vec3f(seed.x+random.z-1.,0.,seed.z+random.y-1.)*cone;
    local=base*.996+jet*l+drift;
    let phase=1.-dot(normalize(-b.center.xyz),b.light.xyz);
    tint=vec3f(.65,.81,1.06);
    intensity=.009*(.72+.49*phase*phase)*pow(1.-a,2.02)*(.75+skew.y);
    s=select(3.7+seed.y*1.2,1.36+seed.x*.73,core);
  }else if(b.style.x==0.){
    // Thin magnetic arches, rooted at two points of the photosphere.
    let feature=floor(random.x*64.);
    let base=normalize(rand3(feature+66.125)-.5);
    let side=normalize(cross(base,rand3(feature+13.)-.5));
    let angle=PI*random.y;
    let radius=.011+.047*pow(hash(feature+28.),2.);
    local=base*(.998+radius*sin(angle)*(.71+.25*sin(view.screen.z*6.+feature)))+
      side*radius*(cos(angle)+.23*sin(angle*1.82))+(seed-.5)*.011;
    tint=vec3f(1.6,.42,.077);
    intensity=(.03+.11*pow(random.y-.5,2.))*smoothstep(34.,210.,size);
    s=1.35;
  }else{
    let a=pow(random.x,1.85);
    let ion=random.y<.26;
    let lengthScale=max(6.3,min(3200.,240./max(.002,size)));
    let left=normalize(cross(b.light.xyz,vec3f(0,1,0)));
    let spray=(seed-.5)*sqrt(a)*select(.12,.028,ion);
    local=material(b,lengthScale*(-b.light.xyz*a+left*(select(.38,.04,ion)*a*a)+spray));
    intensity=.016*pow(1.-a,1.6);
    tint=select(vec3f(1.,.74,.48),vec3f(.236,.47,1.16),ion);
    s=1.92+seed.x*1.7;
  }
  let extent=select(clamp(size/325.,.45,2.4),1.,b.style.x==20.);
  let loc=b.center.xyz+b.center.w*worldCoord(b,local);
  return billboard(loc,u,s*extent,vec4f(tint*intensity,1.));
}
@fragment fn gas(f:Speck)->@location(0) vec4f{
  return vec4f(f.color.rgb*exp(-4.*dot(f.uv,f.uv)),1.);
}

@vertex fn ice(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Speck{
  let b=worlds[k];
  let index=f32(i/6u);
  let c=corner(i%6u);
  var random=rand3(index+236.219);
  let t=view.extra.w;
  var r=mix(b.rings.x,b.rings.y,random.x);
  var orbit=t*sqrt(max(.0,b.other.w)/(r*r*r))+TAU*random.y;
  let x=normalize(cross(b.y.xyz,vec3f(0,0,1)));
  let u=cross(b.y.xyz,x);
  var seed=hash(index+.84);
  var width=.00038+.00245*pow(seed,6.1);
  let small=i/6u>=420000u;
  if(small){
    // Resolve a second population only near the observer. Address the
    // moving polar grid by orbital phase, so turning or moving the camera
    // never drags these grains around with it.
    let eye=-b.center.xyz/b.center.w;
    let eyeDisk=vec2f(dot(eye,x),dot(eye,u));
    let j=i/6u-420000u;
    let tile=j/12u;
    let row=floor(length(eyeDisk)*256.)+f32(tile/96u)-48.;
    let band=12.*row+f32(j%12u);
    r=(row+hash(band+7.97))/256.;
    let phase=t*sqrt(max(.0,b.other.w)/max(.001,r*r*r));
    let cell=TAU/2048.;
    let sector=floor((atan2(eyeDisk.y,eyeDisk.x)-phase)/cell)+f32(tile%96u)-48.;
    let wrapped=sector-2048.*floor(sector/2048.);
    let k2=wrapped*1.937+band*2.7191;
    random=rand3(k2);
    seed=hash(k2+62.7);
    orbit=phase+cell*(sector+random.y);
    width=.00009+.00061*pow(seed,4.7);
  }
  let opacity=ringBand(r,b,select(2.,.5,small)).a;
  let q=r*(cos(orbit)*x+sin(orbit)*u)+b.y.xyz*((random.z-.5)*.011);
  let p=b.center.xyz+q*b.center.w;
  let fade=select(1.,1.-smoothstep(.089,.17,length(p)/b.center.w),small);
  width*=b.center.w*fade;
  let z=max(.00001,dot(p,view.forward.xyz));
  let extent=clamp(width*view.screen.y/(2.*view.right.w*z),.37,395.);
  let life=select(0.,1.,select(hash(index+.13),random.x,small)<opacity && fade>0. && dot(p,view.forward.xyz)>0.);
  let L=b.light.xyz;
  let shade=1.-.93*(1.-smoothstep(.965,1.025,length(q-L*min(0.,dot(q,L)))));
  let color=mix(vec3f(.34,.43,.55),vec3f(.81,.92,1.),random.z);
  var f=billboard(p,c,extent*life,vec4f(color*shade,1.));
  f.sun=vec3f(dot(L,view.right.xyz),dot(L,view.up.xyz),-dot(L,view.forward.xyz));
  f.seed=seed;
  return f;
}
@fragment fn crystal(f:Speck)->@location(0) vec4f{
  let u=f.uv;
  let p=vec3f(u,4.+f.seed*73.);
  let shape=rand3(f.seed*614.);
  let t=shape.z*TAU;
  let local=vec2f(u.x*cos(t)-u.y*sin(t),u.y*cos(t)+u.x*sin(t));
  let w=.80+noise(p*2.2)*.17-.24*shape.x*local.x-.13*abs(local.y)*shape.y;
  let v=local*vec2f(1.+shape.y*.88,1.+.13*shape.z);
  let d=dot(v,v)+.09*noise(3.3*p)-.056;
  if(d>w*w){discard;}
  let n=normalize(vec3f(u,sqrt(max(.001,w*w-d)))+(vec3f(noise(p*4.),noise(p*7.),noise(p*12.))-.5)*.58);
  let spec=pow(sat(dot(n,normalize(f.sun+vec3f(0,0,1)))),21.);
  let lum=max(.072,dot(n,f.sun)*.83)+1.05*spec+.28*(1.-n.z);
  return vec4f(f.color.xyz*lum*(.36+.92*fbm(19.*p))*(.53+shape.x*.72),1.);
}`,eu=`fn stoneDistance(b:World,q:vec3f)->f32{
  let p=material(b,q);
  let n=normalize(p);
  let seed=b.y.w*.54;
  let h=noise(n*2.5+seed)*.19+noise(n*6.+seed)*.085+noise(n*16.+seed)*.027+noise(n*61.)*.007;
  let distortion=select(vec3f(.91,1.16,1.),vec3f(1.22,.82,1.05),b.style.x==20.);
  let v=length(p*distortion);
  return select(v-.814-h,length(p)-.951-h*.25,b.y.w==21.);
}
@vertex fn globe(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Quad{
  let b=worlds[k];
  let r=select(1.12,1.4,b.style.x>=19.);
  return rectangle(i,k,r);
}
@fragment fn disk(f:Quad)->Result{
  let b=worlds[f.index];
  let k=i32(b.style.x);
  let ray=dir(f.clip.xy);
  let R=b.center.w;
  let axis=b.y.xyz;
  let flattening=b.style.w;
  let c=b.center.xyz/R;
  let center=c+axis*dot(c,axis)*flattening;
  let line=ray+axis*dot(ray,axis)*flattening;
  let rayL=normalize(line);
  let along=dot(center,rayL);
  if(along<=0.){discard;}
  let near=along*rayL-center;
  let impact=length(near);
  let distFromEye=length(c);
  let px=min(3000.,view.screen.y*.5/(view.right.w*distFromEye));
  let d=max(.00004,.58/px);
  var radius=1.;
  if(k==19||k==20){
    if(impact>1.28){discard;}
    var a=1.32;
    var q=near-rayL*a;
    for(var i=0;i<26;i++){
      let delta=stoneDistance(b,q);
      if(delta<.0016){break;}
      a-=max(.0016,.59*delta);
      q=near-rayL*a;
      if(a<-.62){discard;}
    }
    if(stoneDistance(b,q)>.004){discard;}
    let e=vec3f(.004,0.,0.);
    let n=normalize(vec3f(stoneDistance(b,q+e.xyy)-stoneDistance(b,q-e.xyy),
      stoneDistance(b,q+e.yxy)-stoneDistance(b,q-e.yxy),stoneDistance(b,q+e.yyx)-stoneDistance(b,q-e.yyx)));
    let t=along-a;
    let col=sunlight(b,n,normalize(material(b,q)),-ray,k,log2(330./max(1.,px)));
    return Result(vec4f(col,1.),zbuf(t*R*dot(ray,view.forward.xyz)));
  }
  if(impact>radius+d+.066||(impact>radius+d&&(k==0||k==19||k==20))){discard;}
  let z=sqrt(max(0.,radius*radius-impact*impact));
  let q=near-rayL*z;
  let rayT=(along-z)/length(line);
  let norm=normalize(q+axis*dot(q,axis)*flattening);
  let local=normalize(material(b,q));
  let mu=sat(-dot(ray,norm));
  let mip=log2(330./max(1.,px)/max(.20,mu));
  let edge=1.-smoothstep(radius-d,radius+d,impact);
  var color=vec3f(0.);
  var opacity=edge;
  var depth=zbuf(rayT*R*dot(ray,view.forward.xyz));
  if(k==0){
    color=sunColor(b,norm,local,mu,mip);
    if(view.cut.w==b.y.w&&dot(q,view.cut.xyz)>0.){
      let plane=-dot(c,view.cut.xyz)/dot(ray,view.cut.xyz);
      let r=length(ray*plane-c);
      if(r>1.||plane<rayT){discard;}
      depth=zbuf(plane*R*dot(ray,view.forward.xyz));
      color=mix(vec3f(4.,3.5,2.6),vec3f(1.35,.24,.015),r)*(.72+.25*step(.28,r)+.18*step(.72,r)+.15*noise(ray*64.));
    }
  }else{
    if(edge>0.){color=sunlight(b,norm,local,-ray,k,mip);}
    if(impact>radius-d){
      let outer=air(b,norm,ray,max(0.,impact-radius),k);
      opacity=max(edge,sat(length(outer)*2.5));
      color=(color*edge+(1.-edge)*outer)/max(.0001,opacity);
    }
  }
  if(opacity<.002){discard;}
  return Result(vec4f(color,opacity),depth);
}
@vertex fn rings(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Quad{
  return rectangle(i,k,worlds[k].rings.y+.03);
}
@fragment fn ringPixels(f:Quad)->Result{
  let b=worlds[f.index];
  let ray=dir(f.clip.xy);
  let axis=b.y.xyz;
  let dotV=dot(ray,axis);
  let t=dot(b.center.xyz,axis)/dotV;
  if(t<=0.){discard;}
  let q=(ray*t-b.center.xyz)/b.center.w;
  let rad=length(q);
  let footprint=max(fwidth(rad),.000001);
  if(rad<b.rings.x||rad>b.rings.y){discard;}
  let band=ringBand(rad,b,clamp(log2(footprint*3800.),.0,9.));
  let L=b.light.xyz;
  let night=1.-smoothstep(.965,1.025,length(q-L*min(0.,dot(q,L))));
  let lit=1.-.965*night;
  let cosS=dot(axis,L);
  let face=dotV*cosS<0.;
  let reflectance=.40+.8*sqrt(abs(cosS));
  let transmission=(1.-.80*band.w)*(.52+1.26*pow(sat(dot(ray,L)),5.));
  let color=band.rgb*band.rgb*vec3f(1.07,1.03,1.)*(.017+lit*select(transmission,reflectance,face));
  let alpha=(1.-pow(1.-min(.999,band.a),1./max(.27,sqrt(abs(dotV)))))*b.rings.z;
  if(alpha<.003){discard;}
  return Result(vec4f(color,alpha),zbuf(dot(ray,view.forward.xyz)*t));
}`,tu=`@fragment fn sky(@builtin(position) f:vec4f)->@location(0) vec4f{
  let ray=dir(f.xy);
  let galactic=normalize(vec3f(ray.x*.928-ray.y*.373,ray.y*.928+ray.x*.373,ray.z));
  let uv=sphereUV(galactic)+vec2f(.48,-.062);
  let dust=textureSampleLevel(maps,sam,uv,19,.26).rgb;
  var color=vec3f(.00024,.00039,.00086)+dust*dust*vec3f(.023,.027,.044)*view.extra.z;
  if(view.sun.w>0.){
    let d=length(view.sun.xyz);
    let sun=view.sun.xyz/d;
    let size=view.sun.w/d;
    let offset=length(ray-sun);
    let px=offset*view.screen.y/(view.right.w*2.);
    let glow=pow((size+.0011)/(offset+.0011),1.75);
    let visibility=1.-smoothstep(.035,.175,size);
    color+=vec3f(1.,.58,.215)*(.27*glow+.064*exp(-offset/(.032+size))*visibility)*(.004+visibility);
    color+=vec3f(.17,.125,.094)*exp(-offset/(.21+size))*visibility*.093;
    if(size<.00075){color+=vec3f(1.,.94,.78)*exp(-px*.61)*min(7.,size*18000.);}
  }
  if(view.shell.w>0.){
    let source=view.shell.xyz;
    let radius=view.shell.w;
    let t=dot(source,ray);
    let delta=t*ray-source;
    let d=length(delta)/radius;
    let inside=length(source)<radius;
    if(t>0. || inside){
      let w=normalize(delta-ray*sqrt(max(.1,radius*radius-dot(delta,delta))));
      let distortion=fbm(w*12.);
      let u=d+.046*(distortion-.5)+.016*(noise(w*105.)-.5);
      let front=exp(-abs(1.-u)*55.);
      let curl=fbm(w*38.+distortion*5.);
      let mist=exp(-abs(.92-u)*7.)*smoothstep(.15,.7,curl);
      let gasLight=vec3f(1.,.18,.021)*mist*.79+vec3f(2.5,1.18,.35)*front*(.22+curl);
      let corona=vec3f(1.,.39,.13)*pow(max(0.,1.-d),5.)*3.;
      color+=(gasLight+corona)*select(1.,.08,inside);
    }
  }
  return vec4f(color,1.);
}
struct Star { @builtin(position) p:vec4f,@location(0) pos:vec2f,@location(1) color:vec3f }
@vertex fn stars(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Star{
  let f=f32(k);
  let d=rand3(f+8.33);
  let u=d.x*2.-1.;
  let a=d.y*TAU;
  let r=sqrt(max(0.,1.-u*u));
  let point=project(vec3f(r*cos(a),u,r*sin(a)));
  let offset=corner(i);
  let weight=pow(d.z,10.);
  let size=.93+1.64*weight;
  let color=mix(vec3f(.61,.76,1.),vec3f(1.,.85,.69),hash(f+.43));
  let mag=.016+weight*(.17+1.78*pow(hash(f+1.77),11.));
  return Star(vec4f(point.xy+offset*size*2./view.screen.xy*point.w,point.w*.99999,point.w),offset,color*mag*view.extra.z);
}
@fragment fn starDot(f:Star)->@location(0) vec4f{
  let r=dot(f.pos,f.pos);
  return vec4f(f.color*(exp(-r*8.)+.052*exp(-r*2.6)),1.);
}`,nu={color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`}},ru={color:{srcFactor:`one`,dstFactor:`one`},alpha:{srcFactor:`zero`,dstFactor:`one`}},iu=48,au=256,ou=class{constructor(e,n){this.d=e,this.canvas=n,this.ctx=n.getContext(`webgpu`),this.format=navigator.gpu.getPreferredCanvasFormat(),this.ctx.configure({device:e,format:this.format,alphaMode:`opaque`});let r=GPUBufferUsage;this.uniform=t(e,256,r.UNIFORM|r.COPY_DST,`Observer`),this.bodyData=t(e,iu*au*4,r.STORAGE|r.COPY_DST,`Planets`),this.globals=new Float32Array(64),this.list=new Float32Array(iu*au),this.exposure=1,this.neutral=0;let i=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,a=[{binding:0,visibility:i,buffer:{type:`uniform`}},{binding:1,visibility:i,buffer:{type:`read-only-storage`}},{binding:2,visibility:i,sampler:{type:`filtering`}},...[3,4,5,6].map(e=>({binding:e,visibility:i,texture:{viewDimension:e===6?`2d`:`2d-array`}}))];this.layout=e.createBindGroupLayout({entries:a}),this.sceneLayout=e.createPipelineLayout({bindGroupLayouts:[this.layout]})}async ready(e){let t=this.d,[n,r]=await Promise.all([al(t,e),sl(t,this.format,this.uniform),this.compile(),ta(this).then(e=>{this.dust=e}),ul(this,nu).then(e=>{this.matter=e}),li(this,nu).then(e=>{this.paths=e})]);this.atlas=n;let i=n.atlas.map(e=>e.createView());this.scene=t.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:{buffer:this.bodyData}},{binding:2,resource:n.sampler},...i.map((e,t)=>({binding:3+t,resource:e}))]}),this.post=r,this.resize(),e(`pipeline`)}pipeline(e,t,n,r,i=!0,a=this.sceneLayout){return this.d.createRenderPipelineAsync({label:n,layout:a,vertex:{module:e,entryPoint:t},fragment:{module:e,entryPoint:n,targets:[{format:`rgba16float`,blend:r}]},depthStencil:{format:`depth32float`,depthCompare:`less-equal`,depthWriteEnabled:i}})}async compile(){let e=await r(this.d,[oi,cl,eu,tu,dl].join(`
`),`Planetary light`);[this.sky,this.stars,this.sphere,this.rings,this.outflow,this.chunks]=await Promise.all([this.pipeline(e,`full`,`sky`,void 0,!1),this.pipeline(e,`stars`,`starDot`,ru,!1),this.pipeline(e,`globe`,`disk`,nu),this.pipeline(e,`rings`,`ringPixels`,nu),this.pipeline(e,`jets`,`gas`,ru,!1),this.pipeline(e,`ice`,`crystal`,nu)])}resize(){let e=this.canvas.width=innerWidth,t=this.canvas.height=innerHeight;this.hdr?.destroy(),this.depth?.destroy(),this.hdr=il(this.d,e,t),this.depth=il(this.d,e,t,`depth32float`),this.color=this.hdr.createView(),this.z=this.depth.createView(),this.post.resize(e,t,this.color),this.matter.resize(e,t)}prepare(e,t){let{camera:n,time:r,elapsed:i}=e,a=n.chart,o=a.bodies.slice(0,au);this.shown=o;let s=o.filter(e=>R(e.body)),c=s.sort((e,t)=>e.height-t.height)[0],l=c?g(c.p,n.eye):m;this.neutral=O(this.neutral,+!c,t*3);let u=Math.max(0,...o.map(e=>1/e.height)),h=c?D(.018,.29,1/c.height):0,b=Math.max(0,...(e.fields||[]).flatMap(e=>e.members.map(e=>e.heat||0))),w=(1.12-.31*h)/(1+.41*D(.9,4,b)+.73*D(6,20,b));this.exposure=O(this.exposure,w,t*3);let T=o.find(e=>z(e.body)&&e.screen.z>0),E=this.globals,A=e.world?.nova,j=A?.r?S(a.at(A.star.p),a.at(v(A.star.p,d,A.r))):0;E.set([...n.right,or,...n.up,n.offset,...n.forward,n.aspect,n.width,n.height,r/3600%1e5,this.exposure,...l,c?.r??0,u,this.neutral,1-.74*D(.018,.26,u),r%8e5,...e.cut?.normal??m,e.cut?.id??-1,T?.screen.x??0,T?.screen.y??0,T?Math.max(3,T.px):0,r%86400/74,...j?g(a.at(A.star.p),n.eye):m,j,i??0,o.length,+!!e.debug,0]),this.d.queue.writeBuffer(this.uniform,0,E);let M=0;for(let e of o){let t=e.body;e.slot=M;let r=M++*iu,a=g(e.p,n.eye),l=s.length<2?c:s.reduce((t,n)=>n!==e&&(!t||S(n.p,e.p)/n.r<S(t.p,e.p)/t.r)?n:t,null),u=C(l?g(l.body.p,t.p):[-.87,.35,.58]),m=l?l.body.r/Math.max(1,S(l.body.p,t.p)):0,[h,b,w]=t.pose??[k(k(d,p,t.tilt),t.axis,t.angle),t.axis,k(p,t.axis,t.angle)],T={jupiter:.0695,saturn:.109,uranus:.0234,neptune:.0174,earth:.00335,mars:.0059}[t.key]??0,E=t.flat??T,O=t.event,A=Math.abs(y(a,t.axis))/e.r,j=Math.sqrt(Math.max(0,e.height*e.height-A*A));e.ice=!!t.ring&&A<.32&&j<3.4&&!t.ringField;let N=e.ice?D(0,.28,A):1,P=D(.055,.79,Math.abs((i||0)*t.spin));this.list.set([...a,e.r,...u,m,t.map,t.mat,t.heat,E,t.ring?.[0]||0,t.ring?.[1]||0,t.ring?N:0,P,...h,e.px,...b,t.id,...w,t.key===`dwarf`?-1:+(t.key===`blue`)],r);let F=[];if(l&&!R(t))for(let n of o){if(n===e||n===l||n.body.field)continue;let r=g(n.body.p,t.p),i=y(r,u);if(i<0||i>S(l.body.p,t.p))continue;let a=m*i+n.body.r;x(v(r,u,-i))<a+t.r&&F.push([..._(r,1/t.r),n.body.r/t.r])}for(let e=0;e<3;e++)this.list.set(F[e]||[0,0,0,0],r+28+e*4);this.list.set([...O?.dir??f,O?.power??0,t.sculpted?-1:+!!t.modified,O?.age??t.field?.cool??1,t.ring?.[2]??0,t.mu/t.r**3],r+40)}M&&this.d.queue.writeBuffer(this.bodyData,0,this.list,0,M*iu)}begin(e,t=!1){return e.beginRenderPass({colorAttachments:[{view:this.color,loadOp:t?`load`:`clear`,storeOp:`store`}],depthStencilAttachment:{view:this.z,depthClearValue:1,depthLoadOp:t?`load`:`clear`,depthStoreOp:`store`}})}render(e,t,n=this.d.createCommandEncoder()){this.prepare(e,t);let r=this.begin(n);if(r.setBindGroup(0,this.scene),!e.debug){r.setPipeline(this.sky),r.draw(3),r.setPipeline(this.stars),r.draw(6,61e3),this.paths.draw(r,e),r.setPipeline(this.sphere);for(let t of this.shown)z(t.body)||t.body.field||t.px<.42||t.screen.z<-t.r||t.screen.x<-t.px*1.5||t.screen.x>e.camera.width+t.px*1.5||t.screen.y<-t.px*1.5||t.screen.y>e.camera.height+t.px*1.5||r.draw(6,1,0,t.slot);r.setPipeline(this.rings);for(let e of this.shown)e.body.ring&&!e.body.ringField&&e.px>.45&&e.screen.z>0&&r.draw(6,1,0,e.slot);r.setPipeline(this.outflow);for(let e of this.shown){let t=e.body.map;e.body.field||e.screen.z<0||(t===20&&e.px>.6||[0,11,16].includes(t)&&e.px>28)&&r.draw(6*(t===0?63e3:22e3),1,0,e.slot)}r.setPipeline(this.chunks);for(let e of this.shown)e.ice&&r.draw(3183552,1,0,e.slot)}e.sandbox&&e.debris?.render(r),r.end(),this.matter.draw(n,e),this.post.draw(n,this.ctx.getCurrentTexture().createView()),this.d.queue.submit([n.finish()])}},su=class extends cc{constructor(){super(),this.camera=new ti,this.bodies=it(),this.templates=new Map,this.gravity=1,this.time=0,this.elapsed=0,this.sandbox=!1,this.paused=!1,this.displaySpeed=600,this.target=600,this.fps=60,this.simRate=0,this.userRate=0,this.ui=new nn(this),this.bind()}async init(e){this.device=e;let t=this.renderer=new ou(e,W(`space`)),n=0,r=e=>cu(++n/27,e);await Promise.all([t.ready(r),(async()=>{this.solver=await ae(e),this.edit=await dc(e),this.history=new sn(this),await this.history.init();for(let[e,t,n]of[[`large`,20480,0],[`medium`,4352,0],[`small`,1024,0],[`gas`,17408,4]])this.templates.set(e,await se(this.solver,t,n)),r(`matter`)})(),document.fonts.ready]),this.camera.resize(innerWidth,innerHeight),this.camera.step(0,this.bodies),t.render(this,.1),await e.queue.onSubmittedWorkDone(),cu(1,`pipeline`),W(`load`).classList.add(`done`),this.sandbox&&this.debris?.clear(),this.sandbox&&(this.debris.init(),this.ui.notice(U(`Graphics reconnected. Initial system restored.`,`Vídeo reconectado. Sistema inicial restaurado.`))),this.start=performance.now(),this.now=this.start,this.onFrame=this.onFrame.bind(this),this.raf=requestAnimationFrame(this.onFrame)}fly(e){this.camera.fly(e,this.bodies),this.selected=e,this.ui.info(e)}home(){this.selected=null,this.ui.info(null),this.camera.home(this.bodies)}toggle(){if(this.playback)this.playback.paused=!this.playback.paused;else{if(this.sandbox&&this.effects.painting)return this.releasePaint();this.paused=!this.paused}}speed(e){this.userRate=this.target=w(e,.05,30*u),this.sandbox&&(this.world.user=this.target)}autoRate(e){let t=this.camera,n=t.chart?.get(t.focus);if(this.userRate>0)return this.userRate;if(t.opening&&t.intro<5.2)return 90;if(n?.body.ring&&t.range<n.r*2.65)return T(.55,600,D(2.26,2.65,t.range/n.r));let r=D(16.4,22.3,Math.log(t.range));return Math.exp(T(Math.log(600),Math.log(2*u),r))}update(e){if(this.playback)return this.history.draw(e);if(this.sandbox)return this.runBox(e);let t=this.autoRate(e);this.target=this.userRate||O(this.target,t,e*(t<this.target?11:6)),Math.abs(this.target-t)<.004*t&&(this.target=t);let n=this.paused?0:e*this.target;this.elapsed=n?tr(this.bodies,n,this.gravity):0,this.time+=this.elapsed,this.camera.step(e,this.bodies,this.sandbox);let r=this.paused||!e?this.target:this.elapsed/e;this.simRate=r<this.target*.99?O(this.simRate,r,e*6):this.target,this.displaySpeed=this.simRate,this.ui.update(),this.renderer.render(this,e)}onFrame(e){let t=w((e-this.now)/1e3,0,.08);this.now=e,t>0&&(this.fps=O(this.fps,1/t,t*2)),document.hidden||this.update(t),this.raf=requestAnimationFrame(this.onFrame)}bind(){let e=W(`space`),t=this.camera,n=null;addEventListener(`resize`,()=>{t.resize(innerWidth,innerHeight),this.renderer?.post&&this.renderer.resize()}),e.oncontextmenu=e=>e.preventDefault(),e.addEventListener(`pointerdown`,r=>{if(t.opening){t.skip();return}if(e.focus({preventScroll:!0}),e.setPointerCapture(r.pointerId),this.sandbox&&r.button===0&&!this.playback&&this.pointer.down(r))return;let i=t.pick(r.clientX,r.clientY);n={x:r.clientX,y:r.clientY,px:r.clientX,py:r.clientY,button:r.button,hit:i,moved:!1}}),e.addEventListener(`pointermove`,r=>{if(t.chart){if(this.sandbox&&!this.playback){if(this.pointer.move(r),this.pointer.drag)return;if(!n&&this.tools.active!==`hand`){e.style.cursor=`crosshair`;return}}n?(Math.hypot(r.clientX-n.x,r.clientY-n.y)>4&&(n.moved=!0),n.moved&&(t.orbit(r.clientX-n.px,r.clientY-n.py),e.style.cursor=`grabbing`),n.px=r.clientX,n.py=r.clientY):e.style.cursor=t.pick(r.clientX,r.clientY)?`pointer`:`grab`}}),e.addEventListener(`pointerup`,t=>{this.sandbox&&t.button===0&&this.pointer.drag?this.pointer.up(t):n&&(!n.moved&&t.button===0&&n.hit&&!this.sandbox&&this.fly(n.hit.body),n=null,e.style.cursor=`grab`)}),e.ondblclick=e=>{if(this.sandbox&&this.tools.active===`hand`){let t=this.pointer.hit(e.clientX,e.clientY);t&&this.fly(t.body)}},e.onpointercancel=()=>{this.pointer?.cancel(),n=null},e.addEventListener(`wheel`,e=>{e.preventDefault(),t.zoom(e.deltaY)},{passive:!1}),addEventListener(`keydown`,e=>{if(t.opening)e.preventDefault(),t.skip();else if(!(e.altKey||e.metaKey||e.ctrlKey)){if([`KeyW`,`KeyA`,`KeyS`,`KeyD`,`KeyQ`,`KeyE`].includes(e.code))t.startFree(),t.keys.add(e.code);else if(e.code.startsWith(`Shift`)&&t.keys.add(`ShiftLeft`),!e.repeat){if(e.code===`Space`&&(e.preventDefault(),this.toggle()),e.code===`Escape`){if(this.playback)return this.history.close();t.cancel(),this.ui.info(null),this.sandbox&&(this.tools.select(`hand`),this.tutorial?.close())}if(e.code===`KeyP`&&this.sandbox&&(this.debug=!this.debug),e.code===`Home`&&(e.preventDefault(),this.home()),e.code===`KeyH`&&(this.hidden=!this.hidden),e.code===`Minus`||e.code===`Equal`){let t=K.findLastIndex(e=>e<this.target*1.001);this.speed(K[w(t+(e.code===`Minus`?-1:1),0,K.length-1)])}}}}),addEventListener(`keyup`,e=>t.keys.delete(e.code.startsWith(`Shift`)?`ShiftLeft`:e.code)),addEventListener(`blur`,()=>{t.keys.clear(),n=null,this.pointer?.cancel()})}};function cu(e,t){let n=t===`matter`?U(`Settling planetary interiors`,`Equilibrando interiores planetários`):t===`pipeline`?U(`Preparing the view`,`Preparando a cena`):U(`Loading the Solar System`,`Carregando o Sistema Solar`);W(`phase`).textContent=n+`  ·  `+Math.floor(e*100)+`%`,W(`load`).querySelector(`i`).style.width=e*100+`%`}function lu(e,t){W(`load`).className=`fault`,W(`load`).querySelector(`h1`).textContent=e,W(`phase`).textContent=t}(async function(){let t;cu(0);try{t=await e()}catch{lu(U(`WebGPU is required`,`WebGPU é necessário`),U(`Open Orbitarium in a desktop browser with hardware acceleration over HTTPS or localhost.`,`Abra o Orbitarium em um navegador de computador com aceleração de hardware via HTTPS ou localhost.`));return}let n=new su,r=t=>t.lost.then(async t=>{if(t.reason!==`destroyed`){cancelAnimationFrame(n.raf),lu(U(`Reconnecting to the GPU`,`Reconectando à GPU`),U(`Preparing the scene again…`,`Preparando a cena novamente…`));try{n.sandbox&&(n.wipe(),n.restore());let t=await e();r(t),W(`load`).querySelector(`h1`).textContent=`Orbitarium`,W(`load`).className=``,await n.init(t)}catch(e){console.error(e),lu(U(`Graphics connection lost`,`Conexão gráfica perdida`),U(`Reload this page to try again.`,`Recarregue a página para tentar novamente.`))}}});r(t);try{await n.init(t)}catch(e){console.error(e),lu(U(`Unable to prepare this scene`,`Não foi possível preparar a cena`),U(`Check the local files and graphics driver, then reload.`,`Verifique os arquivos locais e o driver gráfico e recarregue a página.`))}})();