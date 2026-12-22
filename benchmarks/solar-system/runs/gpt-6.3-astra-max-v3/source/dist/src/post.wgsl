struct Camera {
 right:vec4f, up:vec4f, fwd:vec4f, res:vec4f, flags:vec4f, hole:vec4f, nova:vec4f, clock:vec4f
}
@group(0) @binding(0) var<uniform> cam:Camera;
@group(0) @binding(1) var scene:texture_2d<f32>;
@group(0) @binding(2) var bloom:texture_2d<f32>;
@group(0) @binding(3) var sm:sampler;
@vertex fn full(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3))[i],0.,1.);
}
@fragment fn shrink(@builtin(position) p:vec4f)->@location(0) vec4f{
 let s=vec2f(textureDimensions(scene));
 let uv=p.xy/floor(s/2.);
 let c=textureSampleLevel(scene,sm,uv,0.);
 return vec4f(c.rgb,1.);
}
fn film(c:vec3f)->vec3f{
 let x=max(vec3f(0.),c);
 return (x*(2.1*x+.195))/(x*(1.96*x+.68)+.165);
}
@fragment fn finish(@builtin(position) p:vec4f)->@location(0) vec4f{
 var uv=p.xy/cam.res.xy;var mask=1.;
 let bh=cam.hole;
 var extra=vec3f(0.);
 if(bh.w>0.){
  let v=(p.xy-bh.xy)/bh.z;
  let d=length(v);
  let bend=1.78/(d*d+.12);
  uv-=v*bend*bh.z/cam.res.xy;
  mask=smoothstep(.99,1.04,d);
  extra+=vec3f(.48,.3,.19)*.46*exp(-abs(d-1.07)*36.);
  if(d>1.&&d<1.42){
   let secondary=(bh.xy-normalize(v)*bh.z*(.55/(d-1.)))/cam.res.xy;
   extra+=textureSampleLevel(scene,sm,secondary,0.).rgb*.65;
  }
 }
 let t=1./cam.res.xy;
 let n=textureSampleLevel(scene,sm,uv-vec2f(0,t.y),0.).rgb;
 let s=textureSampleLevel(scene,sm,uv+vec2f(0,t.y),0.).rgb;
 let e=textureSampleLevel(scene,sm,uv+vec2f(t.x,0),0.).rgb;
 let w=textureSampleLevel(scene,sm,uv-vec2f(t.x,0),0.).rgb;
 let m=textureSampleLevel(scene,sm,uv,0.).rgb;
 let diff=length(n-s)+length(e-w);
 let base=mix(m,(n+e+s+w)*.25,.28*smoothstep(.19,1.,diff));
 var glow=vec3f(0.);
 for(var i=1.;i<7.;i+=1.){
  let r=exp2(i)*t;
  let b=(textureSampleLevel(bloom,sm,uv+r*.55,i-1.).rgb+textureSampleLevel(bloom,sm,uv-r*.55,i-1.).rgb+
    textureSampleLevel(bloom,sm,uv+.55*vec2f(r.x,-r.y),i-1.).rgb+textureSampleLevel(bloom,sm,uv+.55*vec2f(-r.x,r.y),i-1.).rgb)*.25;
  glow+=max(vec3f(0.),b-.18)*.038;
 }
 let light=(base+glow+extra)*mask;
 let vignette=1.-.39*dot(uv-.5,uv-.5);
 let noise=fract(52.982*fract(dot(p.xy,vec2f(.06711056,.00583715))))-.5;
 return vec4f(pow(film(light*cam.res.w*vignette),vec3f(.48))+noise/255.,1.);
}
