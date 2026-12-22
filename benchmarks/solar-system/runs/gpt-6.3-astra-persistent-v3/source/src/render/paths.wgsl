struct Segment { start:vec4f,end:vec4f }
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
}