struct Grain{p:vec4f,v:vec4f,spec:vec4f}
struct Field{p:vec4f,v:vec4f}
struct Params{time:f32,gravity:f32,count:u32,bodies:u32,steps:u32,mode:u32,mu:f32,rad:f32}
@group(0) @binding(0) var<storage,read_write> grains:array<Grain>;
@group(0) @binding(1) var<storage,read> fields:array<Field>;
@group(0) @binding(2) var<uniform> u:Params;
fn acceleration(at:vec3f,time:f32)->vec3f{
  var a=vec3f(0.);
  for(var j=0u;j<u.bodies;j++){
    let f=fields[j];
    let dp=f.p.xyz+time*f.v.xyz-at;
    let inv=inverseSqrt(max(dot(dp,dp),f.v.w*f.v.w));
    a+=dp*(u.gravity*f.p.w*inv*inv*inv);
  }
  return a;
}
@compute @workgroup_size(128)
fn step(@builtin(global_invocation_id) id:vec3u){
  if(id.x>=u.count){return;}
  var a=grains[id.x];
  var p=a.p.xyz;
  var v=a.v.xyz;
  if(u.mode==2u){
    // A swept supernova front deposits heat and radial momentum.
    let front=fields[0];
    let d=p-front.p.xyz;
    let radius=length(d);
    if(radius>front.v.w && radius<=front.p.w){
      let weight=clamp(.94*pow(149597870.7/max(1.,radius),1.16),.025,2.8);
      a.v=vec4f(v+d*(7.*weight/radius),a.v.w+2.*weight);
      grains[id.x]=a;
    }
    return;
  }
  if(u.mode==1u){
    // Undisturbed grains remain in exact circular Kepler motion in the parent frame.
    let r=length(p);
    let omega=sqrt(u.mu/(r*r*r));
    let t=u.time*omega;
    let start=p;
    p=p*cos(t)+v*(sin(t)/omega);
    v=v*cos(t)-start*omega*sin(t);
  }else{
    let dt=u.time/f32(u.steps);
    var g=acceleration(p,0.);
    for(var k=0u;k<u.steps;k++){
      let prev=p;
      v+=g*(dt*.5);p+=v*dt;
      let t=dt*f32(k+1u);
      g=acceleration(p,t);
      v+=g*(dt*.5);
      for(var j=0u;j<u.bodies;j++){
        let f=fields[j];
        let dr=p-f.p.xyz-t*f.v.xyz;
        let path=p-prev-f.v.xyz*dt;
        let r=dr-path*clamp(dot(dr,path)/max(1e-15,dot(path,path)),0.,1.);
        if(dot(r,r)<f.v.w*f.v.w){
          a.spec.w=f32(j)+1.;
          break;
        }
      }
      if(a.spec.w>0.){break;}
    }
  }
  a.p=vec4f(p,a.p.w);
  a.v=vec4f(v,a.v.w*exp(-u.time*.00046));
  grains[id.x]=a;
}