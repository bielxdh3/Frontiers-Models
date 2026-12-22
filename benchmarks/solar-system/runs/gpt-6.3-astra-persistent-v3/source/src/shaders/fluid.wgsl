struct Parcel{p:vec4f, rest:vec4f, info:vec4f, motion:vec4f}
@group(2) @binding(0) var<storage,read> parcels:array<Parcel>;
@group(2) @binding(1) var densityTex:texture_3d<f32>;
@group(2) @binding(2) var deltaTex:texture_3d<f32>;
@group(2) @binding(3) var tri:sampler;
const extent=3.36;
fn fieldAt(p:vec3f,k:f32)->vec4f{return textureSampleLevel(densityTex,tri,(p/extent+.5)*k,0.);}
fn shiftAt(p:vec3f,k:f32)->vec4f{return textureSampleLevel(deltaTex,tri,(p/extent+.5)*k,0.);}
@vertex fn boxVertex(@builtin(vertex_index) vertex:u32,@builtin(instance_index) i:u32)->Vertex{
  let b=bodies[i];
  let c=b.center.xyz+worldToView(b.offset.xyz)*b.center.w;
  let r=2.32*b.center.w;
  let size=frame.screen.z*r/max(.001,c.z-r)*(1.+length(c.xy)/max(.001,c.z));
  var pos=pixelPosition(c)+card(vertex)*size;
  if(c.z<r*1.25){pos=(card(vertex)*.5+.5)*frame.screen.xy;}
  return Vertex(pixelClip(pos,0.),i);
}
fn gradient(p:vec3f,k:f32)->vec3f{
  let h=.037/k;
  let a=vec3f(h,0.,0.);
  let b=vec3f(0.,h,0.);
  let c=vec3f(0.,0.,h);
  let n=vec3f(fieldAt(p-a,k).x-fieldAt(p+a,k).x,fieldAt(p-b,k).x-fieldAt(p+b,k).x,fieldAt(p-c,k).x-fieldAt(p+c,k).x);
  return normalize(n+vec3f(.00001));
}
fn inside(sample:vec4f,p:vec3f)->vec3f{
  let metal=smoothstep(.27,.73,sample.b);
  let deep=1.-smoothstep(.1,1.,sample.a);
  let grain=fbm(p*63.)+.33*noise(p*183.);
  let chemistry=mix(vec3f(.44,.086,.009),vec3f(2.1,.71,.061),metal);
  let bedrock=mix(vec3f(.052,.031,.025),chemistry,smoothstep(.102,.205,deep)*.76+.24);
  let molten=blackbody(sample.y*.68);
  return (grain+.4)*(bedrock+molten*.64)+vec3f(.62,.48,.28)*pow(deep,4.);
}
@fragment fn interfaceSurface(v:Vertex)->Frag{
  let b=bodies[v.id];
  let k=b.offset.w;
  let view=viewRay(v.clip.xy);
  let dir=viewToWorld(view);
  let origin=-viewToWorld(b.center.xyz/b.center.w)-b.offset.xyz;
  let near=(-extent*.48-origin)/dir;
  let far=(extent*.48-origin)/dir;
  let low=min(near,far);
  let high=max(near,far);
  var start=max(.0,max(low.x,max(low.y,low.z)));
  var end=min(high.x,min(high.y,high.z));
  let plane=viewToWorld(frame.scan.xyz);
  let projection=dot(dir,plane);
  let cut=-dot(origin,plane)/projection;
  let xray=b.style.w>.1;
  if(xray){
    if(projection<0.){start=max(start,cut);}else{end=min(end,cut);}
  }
  if(start>=end){discard;}
  var t=start;
  var behind=t;
  var hit=false;
  for(var i=0;i<185;i++){
    let f=fieldAt(origin+dir*t,k);
    if(f.x>0.){hit=true;break;}
    behind=t;
    t+=clamp(-f.x*.9,.014,.052)/k;
    if(t>end){break;}
  }
  if(!hit){discard;}
  for(var j=0;j<5;j++){
    let mid=(behind+t)*.5;
    if(fieldAt(origin+dir*mid,k).x>=0.){t=mid;}else{behind=mid;}
  }
  let p=origin+dir*t;
  let d=shiftAt(p,k);
  let surface=fieldAt(p,k);
  let shape=p+b.offset.xyz-d.xyz;
  let transported=normalize(shape);
  let normal=normalize(mix(gradient(p,k),transported,.82*d.w));
  let n=worldToView(normal);
  let eye=-view;
  let sun=dot(n,b.light.xyz);
  let vis=sat(dot(n,eye));
  let mapPoint=geoUV(local(worldToView(transported),b));
  let lod=max(0.,log2(f32(textureDimensions(albedo).x)/(tau*max(1.,b.pole.w)*max(.13,sqrt(vis)))));
  var terrain=material(mapPoint,n,b,layer(b),lod,vis,sun,shadow(n,b),eye);
  let localP=p*23.+shape*.31;
  let strata=fbm(localP*.62)+.21*fbm(localP*3.5);
  let rough=.42*strata+.36*fbm(localP*2.6)+.15*noise(localP*4.6)+.07*noise(localP*13.);
  let heat=surface.y*mix(.19,1.52,smoothstep(.34,.74,rough));
  let mineral=mix(vec3f(.083,.055,.047),vec3f(.2,.17,.142),surface.z)*(.46+rough);
  let dark=mineral*(.08+.83*sat(sun));
  let integrity=d.w*smoothstep(.59,.91,surface.w);
  let molten=blackbody(heat*.78);
  var color=mix(dark,terrain,integrity);
  color+=molten+atmosphere(n,vis,b)*integrity;
  if(xray&&abs(t-cut)<.002){color=inside(surface,p);}
  let face=abs(p)/extent;
  let alpha=1.-smoothstep(.384,.471,max(max(face.x,face.y),face.z));
  if(alpha<.01){discard;}
  return Frag(vec4f(color,alpha),depthFor(view.z*t*b.center.w));
}
struct Grain{
  @builtin(position) clip:vec4f,
  @location(0) delta:vec2f,
  @location(1) color:vec4f,
  @location(2) light:vec3f
}
fn palette(index:f32)->vec3f{
  return .52+.48*cos(vec3f(0.,2.094,4.189)+index*2.3714);
}
@vertex fn particleVertex(@builtin(vertex_index) v:u32,@builtin(instance_index) id:u32)->Grain{
  let debug=frame.misc.w>0.;
  let copies=select(40u,1u,debug);
  let idx=id/copies;
  let grain=id%copies;
  let a=parcels[idx];
  let b=bodies[u32(a.info.w)];
  let seed=idx*73u+grain;
  let random=vec3f(hashUint(seed*5u),hashUint(seed*5u+1u),hashUint(seed*5u+2u));
  let size=hashUint(seed*5u+3u);
  let core=grain==0u;
  let heat=a.p.w;
  let far=length(a.p.xyz-b.offset.xyz)>1.42;
  let flying=far||heat>.34||a.motion.w>0.;
  var q=a.p.xyz;
  if(!core){
    let scatter=(random-.5)*a.rest.w*(.22+.66*size);
    let motion=normalize(a.motion.xyz+vec3f(.000001));
    let streak=min(1.15,length(a.motion.xyz)*.103)*a.rest.w;
    q+=scatter*.76+motion*streak*(hashUint(seed*5u+4u)-.66);
  }
  let c=b.center.xyz+worldToView(q)*b.center.w;
  var pixels=clamp(a.rest.w*b.center.w*frame.screen.z/max(.0001,c.z),0.,180.);
  var r=select(.004+.019*pow(size,6.5),select(.022,.045,far),core)*pixels;
  r=clamp(r,select(.54,1.,core),13.);
  if(debug){r=clamp(.039*pixels,1.21,3.25);}
  let shape=card(v);
  var screen=pixelPosition(c)+shape*r;
  let clipped=b.style.w>0.&&dot(worldToView(q-b.offset.xyz),frame.scan.xyz)>0.;
  if(c.z<=0.||(!flying&&!debug)||clipped){screen=vec2f(-1.);}
  let kind=select(vec3f(.203,.148,.105),vec3f(.5,.68,.84),floor(a.info.z)==2.);
  let thermal=blackbody(heat*(.10+.64*random.y))*.63;
  let rgb=select(kind*(.41+size*.48)+thermal,palette(a.info.y)*.73,debug);
  return Grain(pixelClip(screen,depthFor(c.z)),shape,vec4f(rgb,heat),b.light.xyz);
}
@fragment fn grainFrag(v:Grain)->@location(0) vec4f{
  let d=dot(v.delta,v.delta);
  if(d>1.){discard;}
  let normal=vec3f(v.delta.x,-v.delta.y,-sqrt(1.-d));
  let c=v.color.rgb;
  let diffuse=select(.13+.97*sat(dot(v.light,normal)),1.,frame.misc.w>0.);
  let color=mix(c*diffuse,c,smoothstep(.1,.7,v.color.w));
  return vec4f(color,1.-smoothstep(.59,1.,d));
}