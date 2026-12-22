// Test-particle belt. Positions use a compensated sum, so short steps
// beside a planet survive the resolution limit of heliocentric floats.
struct Rock { p:vec4f, v:vec4f, low:vec4f }
struct Mass { p:vec4f, v:vec4f }
struct Tick { dt:f32, gravity:f32, count:u32, steps:u32 }
@group(0) @binding(0) var<storage,read_write> rocks:array<Rock>;
@group(0) @binding(1) var<storage,read> masses:array<Mass>;
@group(0) @binding(2) var<uniform> frame:Tick;
@compute @workgroup_size(64)
fn drift(@builtin(global_invocation_id) gid:vec3u){
 if(gid.x>=arrayLength(&rocks)){return;}
 var r=rocks[gid.x]; if(r.p.w<=0.){return;}
 let h=frame.dt/f32(frame.steps);
 var x=r.p.xyz;var v=r.v.xyz;var residual=r.low.xyz;
 for(var k=0u;k<frame.steps;k++){
  let prev=x;
  let half=residual+.5*h*v;
  var a=vec3f(0.);
  for(var j=0u;j<frame.count;j++){
   let b=masses[j];let time=frame.dt-h*(f32(k)+.5);
   let delta=(b.p.xyz-x)-(half+b.v.xyz*time);
   let rr=dot(delta,delta);
   let t=inverseSqrt(max(rr,b.v.w*b.v.w));
   a+=b.p.w*delta*t*t*t;
   let travel=(v-b.v.xyz)*h;
   let proj=clamp(dot(delta,travel)/max(dot(travel,travel),1e-8),-.5,.5);
   if(length(delta-travel*proj)<b.v.w+r.v.w){
    r.p.w=-1.-f32(j);r.low=vec4f(normalize(travel),length(travel)/h);
    rocks[gid.x]=r;return;
   }
  }
  v+=a*(frame.gravity*h);
  let d=half+.5*h*v;
  x=prev+d;
  residual=d-(x-prev);
 }
 r.p=vec4f(x,r.p.w);r.v=vec4f(v,r.v.w);r.low=vec4f(residual,0.);
 rocks[gid.x]=r;
}
