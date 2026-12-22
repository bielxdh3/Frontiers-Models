const PI=3.14159265359;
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
}