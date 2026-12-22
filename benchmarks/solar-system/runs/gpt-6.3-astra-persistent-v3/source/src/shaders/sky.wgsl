@vertex fn full(@builtin(vertex_index) id:u32)->Vertex{
  let uv=vec2f(f32((id<<1u)&2u),f32(id&2u));
  return Vertex(vec4f(uv*2.-1.,1.,1.),0u);
}
@fragment fn space(v:Vertex)->@location(0) vec4f{
  let d=viewToWorld(viewRay(v.clip.xy));
  let q=vec3f(.936*d.x-.285*d.y+.205*d.z,.259*d.x+.954*d.y+.15*d.z,-.236*d.x-.087*d.y+.97*d.z);
  let bg=textureSampleLevel(sky,filtered,geoUV(normalize(q)),.6).rgb;
  let night=vec3f(.00048,.00069,.00121)+vec3f(.033,.041,.059)*bg*bg;
  return vec4f(night,1.);
}
struct Point{
  @builtin(position) clip:vec4f,
  @location(0) delta:vec2f,
  @location(1) rgba:vec4f
}
@vertex fn starVertex(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Point{
  let a=hashUint(i*4u)*tau;
  let y=hashUint(i*4u+1u)*2.-1.;
  let p=worldToView(vec3f(cos(a)*sqrt(1.-y*y),y,sin(a)*sqrt(1.-y*y)));
  let color=hashUint(i*4u+2u);
  let size=pow(hashUint(i*4u+3u),12.);
  let tint=mix(vec3f(1.,.75,.60),vec3f(.63,.79,1.),color);
  let uv=card(id);
  let extent=(2.+size*4.)*max(1.,frame.screen.y/1350.);
  var pos=pixelPosition(p)+uv*extent;
  if(p.z<.01){pos=vec2f(-1.);}
  let lum=(.021+size*.5)*(.65+.35*color);
  return Point(pixelClip(pos,.999999),uv,vec4f(tint*lum,size));
}
@fragment fn spark(v:Point)->@location(0) vec4f{
  let r2=dot(v.delta,v.delta);
  let a=exp(-r2*(21.+v.rgba.w*23.))+.034*v.rgba.w*exp(-r2*3.7);
  return vec4f(v.rgba.rgb*a,1.);
}
struct Track {
  @builtin(position) clip:vec4f,
  @location(0) rgba:vec4f
}
@vertex fn trail(@location(0) a:vec4f,@location(1) b:vec4f,@location(2) rgba:vec4f,@builtin(vertex_index) v:u32)->Track{
  let uv=card(v);
  let n=normalize(vec2f(a.y-b.y,b.x-a.x)+vec2f(.00001,0.));
  let p=mix(a,b,uv.x*.5+.5);
  return Track(pixelClip(p.xy+n*(uv.y*p.w),depthFor(p.z)),vec4f(rgba.rgb,uv.y*rgba.a));
}
@fragment fn trailColor(v:Track)->@location(0) vec4f{
  let w=max(fwidth(v.rgba.a),.00001);
  let f=1.-smoothstep(.0,.9,abs(v.rgba.a)/w);
  return vec4f(v.rgba.rgb,f*w*.65);
}
@vertex fn mote(@location(0) a:vec4f,@location(1) rgba:vec4f,@builtin(vertex_index) v:u32)->Point{
  let uv=card(v);
  return Point(pixelClip(a.xy+uv*a.w,depthFor(a.z)),uv,rgba);
}
@fragment fn pebble(v:Point)->@location(0) vec4f{
  let r2=dot(v.delta,v.delta);
  if(r2>1.){discard;}
  return vec4f(v.rgba.rgb*(.4+.72*sqrt(1.-r2)-v.delta.x*.31),v.rgba.w*(1.-smoothstep(.43,1.,r2)));
}
@vertex fn tailVertex(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Point{
  let b=bodies[i];
  let p=pixelPosition(b.center.xyz);
  let uv=card(id);
  let a=normalize(-b.light.xy*vec2f(1.,-1.));
  let x=uv.x*.5+.5;
  let u=x*1.1-.05;
  let px=p+(u*a+vec2f(a.y,-a.x)*uv.y*.31)*min(frame.screen.y*.75,max(60.,b.pole.w*18.));
  return Point(pixelClip(px,depthFor(b.center.z)),vec2f(u,uv.y),vec4f(1.));
}
@fragment fn tailColor(v:Point)->@location(0) vec4f{
  let x=v.delta.x;let y=v.delta.y;
  let dust=exp(-sq((y-x*x*.56)/(.033+.295*abs(x))));
  let ions=exp(-sq(y/(.011+.072*abs(x))));
  let fade=exp(-4.*abs(x))*smoothstep(-.03,.02,x)*(1.-smoothstep(.7,1.,x));
  return vec4f((dust*vec3f(.54,.4,.27)+ions*vec3f(.13,.37,1.))*fade,.95);
}