// Negligible-mass grains. Positions are relative to a moving primary.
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
}