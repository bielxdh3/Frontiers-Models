// Mass is stored as the gravitational parameter, in km^3 s^-2.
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
}