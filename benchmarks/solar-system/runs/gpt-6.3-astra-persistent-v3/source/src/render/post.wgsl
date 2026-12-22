struct V { @builtin(position) p:vec4f,@location(0) uv:vec2f }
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
}