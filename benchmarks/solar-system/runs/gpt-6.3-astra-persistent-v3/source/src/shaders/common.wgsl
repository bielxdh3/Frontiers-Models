const pi=3.14159265358979;
const tau=6.28318530717959;
struct Frame {
  screen:vec4f, // width, height, focal length, simulation seconds
  right:vec4f,  // world space, principal point X
  up:vec4f,     // world space, principal point Y
  front:vec4f,  // world space, exposure
  sun:vec4f,
  misc:vec4f,
  hole:vec4f,
  scan:vec4f
}
struct Body {
  center:vec4f,   // eye-space centre and radius
  light:vec4f,    // eye-space to light, strength
  pole:vec4f,     // rotation axis, apparent radius
  prime:vec4f,    // prime meridian, map index
  east:vec4f,     // 90°E, angular blur
  style:vec4f,    // activity, heat, material override, xray
  ring:vec4f,     // inner, outer, ice, natural
  air:vec4f,      // atmosphere tint and strength
  occult:array<vec4f,4>,
  flare:vec4f,
  event:vec4f,
  offset:vec4f,
  misc:vec4f
}
@group(0) @binding(0) var<uniform> frame:Frame;
@group(0) @binding(1) var<storage,read> bodies:array<Body>;
@group(0) @binding(2) var filtered:sampler;
@group(0) @binding(3) var sky:texture_2d<f32>;
@group(0) @binding(4) var lights:texture_2d<f32>;
@group(0) @binding(5) var clouds:texture_2d<f32>;
@group(0) @binding(6) var topo:texture_2d<f32>;
@group(0) @binding(7) var rings:texture_2d<f32>;
@group(1) @binding(0) var albedo:texture_2d<f32>;
struct Vertex{
  @builtin(position) clip:vec4f,
  @location(0) @interpolate(flat) id:u32
}
struct Frag{
  @location(0) color:vec4f,
  @builtin(frag_depth) depth:f32
}
fn sq(x:f32)->f32{return x*x;}
fn sat(x:f32)->f32{return clamp(x,0.,1.);}
fn grey(c:vec3f)->f32{return dot(c,vec3f(.29,.57,.14));}
fn worldToView(p:vec3f)->vec3f{return vec3f(dot(p,frame.right.xyz),dot(p,frame.up.xyz),dot(p,frame.front.xyz));}
fn viewToWorld(p:vec3f)->vec3f{return p.x*frame.right.xyz+p.y*frame.up.xyz+p.z*frame.front.xyz;}
fn depthFor(z:f32)->f32{return clamp(log2(1.+max(0.,z))*.0222,.000001,.999999);}
fn pixelClip(p:vec2f,z:f32)->vec4f{return vec4f(p/frame.screen.xy*vec2f(2.,-2.)+vec2f(-1.,1.),z,1.);}
fn pixelPosition(p:vec3f)->vec2f{return vec2f(frame.right.w,frame.up.w)+p.xy/max(.0000001,p.z)*vec2f(1.,-1.)*frame.screen.z;}
fn viewRay(p:vec2f)->vec3f{return normalize(vec3f(p.x-frame.right.w,frame.up.w-p.y,frame.screen.z));}
fn card(vertex:u32)->vec2f{
  return array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1))[vertex];
}
fn hash31(v:vec3f)->f32{
  var p=fract(v*.1031);
  p+=dot(p,p.zyx+31.32);
  return fract((p.x+p.y)*p.z);
}
fn hash11(x:f32)->f32{
  var v=fract(x*.10313); v*=v+33.33; v*=v+v; return fract(v);
}
fn hashUint(seed:u32)->f32{
  var bits=seed;
  bits=(bits^(bits>>16u))*2246822519u;
  bits=(bits^(bits>>13u))*3266489917u;
  return f32(bits^(bits>>16u))*(1./4294967296.);
}
fn noise(p:vec3f)->f32{
  let s=floor(p);
  let f=fract(p);
  let t=f*f*(3.-2.*f);
  let a=mix(hash31(s),hash31(s+vec3f(1,0,0)),t.x);
  let b=mix(hash31(s+vec3f(0,1,0)),hash31(s+vec3f(1,1,0)),t.x);
  let c=mix(hash31(s+vec3f(0,0,1)),hash31(s+vec3f(1,0,1)),t.x);
  let d=mix(hash31(s+vec3f(0,1,1)),hash31(s+vec3f(1,1,1)),t.x);
  return mix(mix(a,b,t.y),mix(c,d,t.y),t.z);
}
fn fbm(p:vec3f)->f32{return .54*noise(p)+.26*noise(p.zxy*2.12+7.)+.14*noise(p.yzx*4.27)+.06*noise(p*8.51);}
fn geoUV(d:vec3f)->vec2f{
  return vec2f(atan2(d.z,d.x)/tau+.5,.5-asin(clamp(d.y,-1.,1.))/pi);
}
fn local(n:vec3f,b:Body)->vec3f{return vec3f(dot(n,b.prime.xyz),dot(n,b.pole.xyz),dot(n,b.east.xyz));}
fn blackbody(e:f32)->vec3f {
  let t=max(0.,e);
  let deep=vec3f(.092,.003,.0003);
  let red=vec3f(.84,.048,.001);
  let orange=vec3f(2.6,.41,.019);
  let yellow=vec3f(4.7,1.75,.075);
  let white=vec3f(9.,6.5,3.4);
  var c=mix(deep,red,smoothstep(.23,1.3,t));
  c=mix(c,orange,smoothstep(1.,3.7,t));
  c=mix(c,yellow,smoothstep(3.,9.,t));
  return mix(c,white,smoothstep(8.,38.,t))*smoothstep(.15,.55,t);
}
fn ringMap(radius:f32,b:Body)->vec4f{
  let span=(radius-b.ring.x)/max(.0001,b.ring.y-b.ring.x);
  if(span<0.||span>1.){return vec4f(0.);}
  let lod=clamp(log2(1250./max(1.,b.pole.w)),0.,6.);
  let tex=textureSampleLevel(rings,filtered,vec2f(span,.5),lod);
  let wave=.938+.032*sin(span*378.+sin(span*72.)*5.);
  let ice=mix(vec3f(.78,.56,.41),vec3f(.97,.915,.80),b.ring.z);
  if(b.ring.w>.5){return vec4f(mix(tex.rgb*1.46,ice*.7,.39)*wave,tex.a);}
  return vec4f(ice*wave,.65+.16*sin(span*325.)+.1*sin(span*29.));
}