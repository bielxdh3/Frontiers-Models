struct Dust { p:vec4f,v:vec4f,seed:vec4f }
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
}