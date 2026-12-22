struct Camera {
 right:vec4f, up:vec4f, fwd:vec4f, res:vec4f, flags:vec4f, hole:vec4f, nova:vec4f, clock:vec4f
}
struct World {
 center:vec4f, pole:vec4f, light:vec4f, identity:vec4f, ring:vec4f, attr:vec4f, tool:vec4f, aux:vec4f
}
struct Dots { p:vec4f, c:vec4f }
struct Grain { x:vec4f, v:vec4f, rest:vec4f, tag:vec4f }
@group(0) @binding(0) var<uniform> cam:Camera;
@group(0) @binding(1) var<storage,read> worlds:array<World>;
@group(0) @binding(2) var tex:texture_2d_array<f32>;
@group(0) @binding(3) var hi:texture_2d_array<f32>;
@group(0) @binding(4) var flat:texture_2d<f32>;
@group(0) @binding(5) var sm:sampler;
@group(0) @binding(6) var<storage,read> dots:array<Dots>;
@group(0) @binding(7) var<storage,read> particles:array<Grain>;
const TAU=6.28318530718;
const PI=3.14159265359;
fn hash3(p0:vec3f)->f32{
 var p=fract(p0*.1031);
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
fn noise(p:vec3f)->f32{
 let i=floor(p);let f=fract(p);let t=f*f*(3.-2.*f);
 let a=vec3f(1,0,0);let b=a.zxy;let c=a.yzx;
 return mix(mix(mix(hash3(i),hash3(i+a),t.x),mix(hash3(i+b),hash3(i+a+b),t.x),t.y),
 mix(mix(hash3(i+c),hash3(i+a+c),t.x),mix(hash3(i+b+c),hash3(i+a+b+c),t.x),t.y),t.z);
}
fn turn(v:vec3f,k:vec3f,a:f32)->vec3f{return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
fn corner(i:u32)->vec2f{return array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1))[i%6u];}
fn screen(d:vec3f)->vec4f{
 let z=dot(d,cam.fwd.xyz);
 return vec4f(dot(d,cam.right.xyz)/cam.right.w,dot(d,cam.up.xyz)/cam.up.w,z*z/(.4+abs(z)),z);
}
fn ray(p:vec2f)->vec3f{
 let uv=(p-cam.res.xy*.5)/cam.res.z;
 return normalize(cam.fwd.xyz+cam.right.xyz*uv.x-cam.up.xyz*uv.y);
}
fn sphereUV(n:vec3f)->vec2f{return vec2f(.5+atan2(n.x,-n.y)/TAU,.5-asin(clamp(n.z,-1.,1.))/PI);}
fn local(n:vec3f,b:World)->vec3f{
 let k=b.pole.xyz;let e=normalize(cross(vec3f(0.,1.,0.),k));
 let u=turn(e,k,b.pole.w);
 return vec3f(dot(n,u),dot(n,cross(k,u)),dot(n,k));
}
fn map(id:i32,uv:vec2f,lod:f32)->vec3f{
 if(id==0||id==3||id==4||id==5||id==9||id==11||id==12||id==13){
  let ix=array<i32,14>(0,0,0,1,2,3,0,0,0,4,0,5,6,7)[clamp(id,0,13)];
  return textureSampleLevel(hi,sm,uv,ix,lod).rgb;
 }
 return textureSampleLevel(tex,sm,uv,id,lod-1.).rgb;
}
fn lineStar(p:vec2f,f:f32,seed:f32)->vec3f{
 let uv=p*f;let i=floor(uv);let s=hash3(vec3f(i,seed));
 let j=fract(vec2f(s*539.,s*2867.));
 let t=(fract(uv)-.18-j*.64)*cam.res.z/f;
 let weight=pow(s,15.)*.63+.033;
 return mix(vec3f(.58,.72,1.),vec3f(1.,.86,.69),j.x)*weight*exp(-dot(t,t)/(.23+.54*s*s*s*s));
}
@vertex fn fullscreen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3))[i],.999999,1.);
}
@fragment fn sky(@builtin(position) pixel:vec4f)->@location(0) vec4f{
 let d=ray(pixel.xy);
 let uv=sphereUV(turn(d,normalize(vec3f(.4,.7,.1)),.8));
 let skyMap=map(13,uv,0.);
 let uv2=vec2f(uv.x*TAU,uv.y*PI);
 let stars=lineStar(uv2,63.,4.)+lineStar(uv2,122.,17.)*.25;
 let dust=(.26*skyMap*skyMap+.018*skyMap);
 return vec4f(vec3f(.00064,.001,.0019)+dust*.29+stars*stars*.66,1.);
}
struct Quad { @builtin(position) p:vec4f, @location(0) @interpolate(flat) id:u32 }
fn billboard(i:u32,j:u32,f:f32)->Quad{
 let b=worlds[j];let d=b.center.xyz;
 let r=b.center.w*f;var p=screen(d);
 if(r>=p.w*.68 && p.w> -r){
  p=vec4f(corner(i),0.,1.);
 }else{
  p=vec4f(p.xy+corner(i)*(r*1.36/vec2f(cam.right.w,cam.up.w)+3.*p.w/cam.res.xy),0.,p.w);
 }
 return Quad(p,j);
}
@vertex fn globe(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Quad{
 var q=billboard(i,j,1.35);
 if(worlds[j].identity.w>0.5||worlds[j].identity.z==2.||worlds[j].attr.w<.3){q.p=vec4f(0.,0.,-1.,1.);}
 return q;
}
@vertex fn ringVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Quad{
 var q=billboard(i,j,worlds[j].ring.y);
 if(worlds[j].ring.y==0.||worlds[j].attr.w<.3){q.p=vec4f(0.,0.,-1.,1.);}
 return q;
}
fn ringColor(b:World,r:f32)->vec4f{
 let u=(r-b.ring.x)/(b.ring.y-b.ring.x);
 if(u<0.||u>1.){return vec4f(0.);}
 let c=textureSampleLevel(flat,sm,vec2f(u,.5),0.);
 let lines=1.+.05*sin(u*467.)+.018*sin(u*945.);
 return vec4f(mix(vec3f(.83,.76,.63),vec3f(.54,.48,.41),b.ring.z)*lines*(.53+c.a*.67),c.a);
}
fn shadow(b:World,id:u32,v:vec3f)->f32{
 let L=b.light.xyz;var shadowing=1.;
 if(b.ring.y>0.){
  let t=-dot(v,b.pole.xyz)/dot(L,b.pole.xyz);
  if(t>0.){shadowing*=1.-.88*ringColor(b,length(v+L*t)).a;}
 }
 for(var j=0u;j<u32(cam.flags.x);j++){
  if(j==id){continue;}
  let o=worlds[j];if(o.identity.z>0.||o.identity.w>.5){continue;}
  let d=o.center.xyz-b.center.xyz-v*b.center.w;
  let t=dot(d,L);let k=o.center.w;
  if(t>0. && t<k*550.){
   let r=length(d-L*t);let w=.032*k+.004*t;
   shadowing*=.04+.96*smoothstep(k-w,k+w,r);
  }
 }
 return shadowing;
}
fn airColor(id:i32)->vec3f{
 switch(id){
 case 3:{return vec3f(.095,.49,1.16);}
 case 4:{return vec3f(.8,.36,.16);}
 case 2,15:{return vec3f(1.,.59,.24);}
 case 7,8:{return vec3f(.29,.74,1.);}
 case 5,6:{return vec3f(.68,.52,.38);}
 default:{return vec3f(0.);}
 }
}
fn star(b:World,n:vec3f,view:f32,uv:vec2f,lod:f32)->vec3f{
 let phase=cam.clock.x*.047;
 let w=n*13.+phase;
 let t=map(0,uv+vec2f(noise(w),noise(w+17.))*.005,lod);
 let A=noise(n*82.+noise(w)*1.5+phase);
 let B=noise(n*330.+A*.7-phase);
 let C=noise(n*740.+B+phase);
 let temp=clamp(t.g*.68+.46*A+.28*B+.14*C-.215,0.,1.4);
 var c=mix(vec3f(1.25,.31,.028),vec3f(1.86,1.35,.63),smoothstep(.08,1.08,temp));
 c*=.6+temp*.54+smoothstep(.84,1.,t.b)*1.3;
 c*=.39+.66*pow(view,.65);
 if(b.identity.x==23.){c*=vec3f(1.2,.43,.24);}
 if(b.identity.x==24.){c*=vec3f(.58,.8,1.4);}
 let angular=acos(clamp(dot(n,b.tool.xyz),-1.,1.));
 let wave=.48*exp(-abs(angular-b.light.w)*21.);
 let f=b.aux.x;
 return c*mix(1.,8.,1.-smoothstep(36.,cam.res.y*.24,b.attr.w))+f*vec3f(7.,2.,.4)*(wave+pow(max(0.,dot(n,b.tool.xyz)),24.));
}
// NASA MOLA topography. Heights in kilometres above the Martian areoid.
fn elevation(uv:vec2f,level:f32)->f32{
 return textureSampleLevel(hi,sm,uv,8,level).r*30.6-9.;
}
fn surf(b:World,id:u32,n:vec3f,rayDir:vec3f,texN:vec3f,shade:f32)->vec3f{
 let code=i32(b.identity.x);let layer=i32(b.identity.y);
 let L=b.light.xyz;let nl=dot(n,L);let nv=clamp(dot(-rayDir,n),0.,1.);
 var uv=sphereUV(texN);
 let lod=max(0.,log2(680./max(b.attr.w,1.))-.32);
 let mat=i32(b.attr.x);
 if(b.identity.z==1.){return star(b,n,nv,uv,lod);}
 if(b.identity.z==2.){return vec3f(0.);}
 if(mat==4||code==2||code==15){
  uv.x+=sin(uv.y*113.+b.pole.w*.58)*.00042+.0018*sin(cam.clock.x*.033+uv.y*48.);
 }
 var base=map(layer,uv,lod);
 // Average the swept longitude during one exposure if spin would alias.
 if(b.attr.z>.07&&b.attr.w<120.){
  var accum=base;
  for(var j=1;j<6;j++){accum+=map(layer,uv-vec2f(min(1.,b.attr.z/TAU)*f32(j)/6.,0.),lod);}
  base=mix(base,accum/6.,smoothstep(.07,.38,b.attr.z));
 }
 var albedo=base*base;var incidence=nl;
 let tangent=normalize(cross(b.pole.xyz,n)+vec3f(.00001));
 let bitan=cross(n,tangent);
 let u=exp2(lod)/4096.;
 let offset=vec2f(u,2.*u);
 if(mat!=4&&code!=2&&code!=15){
  let dx=map(layer,uv+vec2f(u,0.),lod).g-map(layer,uv-vec2f(u,0.),lod).g;
  let dy=map(layer,uv+vec2f(0.,u*2.),lod).g-map(layer,uv-vec2f(0.,u*2.),lod).g;
  let rough=select(1.45,.22,code==3);
  incidence=dot(L,normalize(n+rough*(-dx*tangent+dy*bitan)));
  albedo*=.95+.1*noise(texN*781.);
 }
 if(code==4){
  albedo*=vec3f(.9,.95,1.12);
  let scale=TAU*3389.5*u;
  let lon=max(.06,cos(PI*(uv.y-.5)));
  let dx=(elevation(uv+vec2f(u,0.),lod)-elevation(uv-vec2f(u,0.),lod))/(2.*scale*lon);
  let dy=(elevation(uv+vec2f(0.,2.*u),lod)-elevation(uv-vec2f(0.,2.*u),lod))/(2.*scale);
  let slope=normalize(n+2.25*(-dx*tangent+dy*bitan));
  incidence=mix(incidence,dot(slope,L),.85);
  if(nl>-.05&&nl<.47&&b.attr.w>90.){
   let z=elevation(uv,lod);let dir=vec2f(dot(L,tangent)/lon,-2.*dot(L,bitan));
   var occ=0.;
   for(var i=1.;i<=9.;i+=1.){
    let h=elevation(uv+dir*u*i,lod)-z;
    occ=max(occ,h*1.8/(i*scale));
   }
   incidence*=.12+.88*smoothstep(occ-.045,occ+.08,nl);
  }
  incidence+=.055*(noise(texN*260.)-.5);
 }
 if(code==15){albedo=mix(vec3f(.83,.35,.058),albedo*vec3f(1.,.6,.19),.25);}
 if(code==16){albedo=(.21+base*.93)*vec3f(.85,.94,1.); }
 if(code==7){albedo=mix(albedo,vec3f(.41,.78,.85),.52);}
 if(code==8){albedo=mix(albedo,vec3f(.18,.38,.66),.48);}
 if(code==5){albedo*=vec3f(1.12,1.,.87);}
 if(code==6){albedo*=vec3f(1.,.94,.8);}
 if(code==11){albedo*=vec3f(1.15,1.06,.84);}
 if(code==12){albedo=mix(albedo,vec3f(.62,.53,.41),.25);}
 if(b.attr.y>0.){
  if(mat==1){albedo=vec3f(.51,.45,.41)*(.4+base.g);}
  if(mat==2){albedo=vec3f(.54,.8,1.)*(.45+base.g);}
  if(mat==0){albedo=vec3f(.4,.32,.26)*(.3+base.g);}
 }
 let halfV=normalize(L-rayDir);
 let gloss=max(0.,dot(n,halfV));
 let light=smoothstep(-.11,.165,nl)*max(.018,incidence)*shade;
 var extra=vec3f(0.);
 if(code==3&&b.attr.y==0.){
  let ocean=smoothstep(.034,.13,base.b-base.r);
  let cloudUV=uv+vec2f(.006*sin(uv.y*14.)+cam.clock.x*.00016,0.);
  let shadowUV=cloudUV+vec2f(dot(L,tangent),-dot(L,bitan))*.0015/max(.21,nl);
  let cloud=map(11,cloudUV,lod).r;
  let sh=map(11,shadowUV,lod+.85).r;
  albedo=mix(albedo*vec3f(.85,.97,1.08),vec3f(.012,.049,.115)+albedo*.12,ocean);
  albedo*=1.-sh*.74;
  albedo=mix(albedo,vec3f(.94,.974,1.),smoothstep(.01,.97,cloud));
  let night=map(12,uv,lod);
  extra+=night*night*vec3f(2.3,1.45,.78)*(1.-smoothstep(-.18,.02,nl))*(1.-cloud*.66);
  extra+=vec3f(1.,.89,.69)*pow(gloss,148.)*ocean*(1.-cloud)*.59*shade;
 }
 let diff=pow(light,.78);
 var color=albedo*(.012+.005*nv+diff*1.13)+extra;
 color+=vec3f(.002,.003,.006)*nv;
 if(mat==1){color+=vec3f(.68,.65,.53)*pow(gloss,28.)*shade;}
 let air=airColor(code);
 let rim=pow(1.-nv,3.7);
 let twilight=smoothstep(-.28,.26,nl)*shade;
 color+=air*(rim*.56+.032*(1.-nv))*(.034+twilight);
 if(code==3){
  color+=vec3f(.01,.032,.08)*(.35+rim)*twilight;
  color+=vec3f(.98,.28,.053)*exp(-abs(nl)*13.)*(.035+.51*rim)*shade;
 }
 if(code==15||code==2){color+=vec3f(.56,.32,.1)*(.08+.67*rim)*twilight;}
 return color;
}
struct Frag { @location(0) color:vec4f,@builtin(frag_depth) depth:f32 }
fn frag(c:vec3f,a:f32,d:f32)->Frag{return Frag(vec4f(c,a),clamp(d/(d+.4),0.,.999998));}
@fragment fn surface(q:Quad)->Frag{
 let b=worlds[q.id];let rd=ray(q.p.xy);let r=b.center.w;
 let t=dot(rd,b.center.xyz);
 if(t<0.){discard;}
 let off=(rd*t-b.center.xyz)/r;
 let id=i32(b.identity.x);let kind=b.identity.z;
 var shape=1.;
 if(id==19||id==21||id==22){
  let v=local(normalize(off+vec3f(.00001)),b);
  shape=.86+.1*noise(v*4.)+.035*noise(v*23.)-.14*abs(v.z);
 }
 if(kind==1.){shape=b.aux.y*(1.-b.aux.z*abs(dot(off,b.pole.xyz)));}
 let u=length(off)/shape;let px=b.attr.w;
 let d=dot(rd,cam.fwd.xyz);
 if(u>1.){
  let L=b.light.xyz;
  if(kind==1.){
   let edge=exp(-12.*(u-1.));let angle=atan2(dot(off,cam.up.xyz),dot(off,cam.right.xyz));
   let a=fract(angle*1.75+cam.clock.x*.001);
   let h=noise(off*9.+cam.clock.x*.08);
   let arcR=length(vec2f((a-.5)*.58,u-1.+.024))+.015*noise(off*47.)+.004*noise(off*135.);
   let loopHeight=.048+.046*noise(off*6.3+cam.clock.x*.011);
   let filament=abs(arcR-loopHeight);
   let plasma=(exp(-filament*300.)+exp(-filament*85.)*.53)*pow(noise(off*8.+cam.clock.x*.051),2.);
   return frag(vec3f(1.,.5,.16)*(edge*.176+plasma*1.36),smoothstep(1.22,1.,u)*(.06+smoothstep(.45,.72,h)*.68),t*d);
  }
  if(kind==2.){discard;}
  let glow=airColor(id);
  let lenAir=max(1.2/px,select(.0065,.021,id==15||id==2));
  if(u>1.+lenAir*4.||length(glow)<.01){discard;}
  let depth=(u-1.)/lenAir;
  let day=.04+smoothstep(-.22,.18,dot(off,L));
  let dawn=pow(max(0.,dot(rd,L)),49.)*exp(-abs(dot(off,L))*12.);
  let col=glow*(.06+day*.8)*exp(-depth*1.4)+vec3f(1.,.33,.06)*dawn*exp(-depth*4.);
  return frag(col,.86*exp(-depth*.76),t*d);
 }
 var a=sqrt(max(0.,1.-u*u))*shape;
 if(id==4&&px>65.){
  for(var j=0;j<3;j++){
   let location=sphereUV(local(normalize(off-rd*a),b));
   let radius=1.+elevation(location,max(0.,log2(640./px)))/3389.5;
   a=sqrt(max(0.,radius*radius-dot(off,off)));
  }
 }
 let n=normalize(off-rd*a);let u3=local(n,b);
 var color=surf(b,q.id,n,rd,u3,shadow(b,q.id,n));
 if(b.tool.w>0. && kind==1. && dot(n,b.tool.xyz)>0.){
  let cut=length(off);color=mix(vec3f(3.,.21,.015),vec3f(6.,3.2,.8),smoothstep(.5,.14,cut))*(1.+.13*sin(cut*94.));
 }
 if(b.aux.x>0.&&kind==0.){color+=b.aux.x*vec3f(2.2,.58,.072)*pow(max(0.,dot(n,b.tool.xyz)),370.);}
 if(b.attr.x==3.){color+=vec3f(2.,.27,.006)*noise(u3*42.);}
 return frag(color,clamp((1.-u)*px+.42,0.,1.),(t-a*r)*d);
}
@fragment fn rings(q:Quad)->Frag{
 let b=worlds[q.id];let rd=ray(q.p.xy);
 let k=b.pole.xyz;let t=dot(b.center.xyz,k)/dot(rd,k);
 if(t<0.){discard;}
 let v=(rd*t-b.center.xyz)/b.center.w;
 let r=length(v);let c=ringColor(b,r);
 if(c.a<.01){discard;}
 let L=b.light.xyz;let light=dot(L,k);
 let shade=mix(.035,1.,smoothstep(.965,1.035,length(v+L*max(0.,-dot(v,L)))));
 let back=dot(rd,k)*light>0.;
 let brightness=(.21+.67*sqrt(abs(light)))*select(1.,.54+1.2*(1.-c.a),back);
 let close=smoothstep(.001,.042,abs(dot(b.center.xyz,k))/b.center.w);
 return frag(c.rgb*c.rgb*shade*brightness,min(.96,c.a*1.1)*close,t*dot(rd,cam.fwd.xyz));
}
struct Point { @builtin(position) p:vec4f, @location(0) uv:vec2f, @location(1) color:vec4f }
@vertex fn splat(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Point{
 let data=dots[j];
 var p=screen(data.p.xyz);
 let radius=select(-data.p.w*p.w,data.p.w*cam.res.z,data.p.w>=0.);
 let q=corner(i);
 p=vec4f(p.xy+2.*q*max(radius,p.w*.72)/cam.res.xy,p.zw);
 return Point(p,q,data.c);
}
@fragment fn glint(q:Point)->@location(0) vec4f{
 let d=dot(q.uv,q.uv);
 if(d>1.){discard;}
 if(q.color.a<0.){
  let t=q.color.g*52.;let f=q.uv;
  let shape=.64+.25*noise(vec3f(f*2.7,t))+.088*sin(4.*atan2(f.y,f.x)+t);
  if(d>shape){discard;}
  let n=normalize(vec3f(f,sqrt(max(0.,shape-d))));
  let fracture=noise(n*4.+t)*.38+noise(n*35.+t)*.17;
  let fac=.08+.94*max(0.,dot(n,normalize(vec3f(-1.,.6,.4)))+fracture-.16);
  return vec4f(q.color.rgb*fac,1.);
 }
 return vec4f(q.color.rgb,q.color.a*(1.-d)*(1.-d));
}
@vertex fn track(@builtin(vertex_index) j:u32)->Point{
 let data=dots[j];return Point(screen(data.p.xyz),vec2f(0.),data.c);
}
@vertex fn aura(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Quad{
 var q=billboard(i,j,17.);
 if(worlds[j].identity.z!=1.){q.p=vec4f(0.,0.,-1.,1.);}
 return q;
}
@fragment fn flare(q:Quad)->Frag{
 let b=worlds[q.id];let rd=ray(q.p.xy);let t=dot(rd,b.center.xyz);let r=b.center.w;
 if(t<0.){discard;}
 let u=length(rd*t-b.center.xyz)/r;
 let x=max(0.,u-b.aux.y);
 let halo=(.38*exp(-x*3.6)+.085*exp(-x*.87)+.024*exp(-x*.34))*mix(1.35,.2,smoothstep(8.,230.,b.attr.w));
 let c=vec3f(1.,.51,.19)*halo;
 return frag(c,1.,(t+.18*r)*dot(rd,cam.fwd.xyz));
}
@fragment fn wave(@builtin(position) pixel:vec4f)->Frag{
 let rd=ray(pixel.xy);let t=dot(rd,cam.nova.xyz);let r=cam.nova.w;
 let off=length(rd*t-cam.nova.xyz)/r;
 if(off>1.05||t<0.){discard;}
 let n=normalize(rd*t-cam.nova.xyz-rd*r*sqrt(max(0.,1.-off*off)));
 let sec=noise(n*24.+noise(n*8.)*3.);
 let foam=noise(n*135.+sec*2.);
 let u=abs(off-.974-sec*.04);
 let c=vec3f(1.,.19,.015)*(.14+2.*sec)*exp(-u*19.)+vec3f(2.,1.36,.54)*foam*exp(-u*137.);
 return frag(c+vec3f(.27,.052,.004)*foam*sec,1.,max(.0001,t-r*sqrt(max(0.,1.-off*off))));
}

// The skin is reconstructed from weighted displacements of neighbouring
// surface samples. Its fragments are rejected wherever neighbours have parted.
struct Anchor { direction:vec4f, indices:vec4u, weights:vec4f }
@group(0) @binding(8) var<storage,read> anchors:array<Anchor>;
struct Skin {
 @builtin(position) p:vec4f,
 @location(0) n:vec3f,@location(1) h:vec3f,
 @location(2) localPos:vec3f,@location(3) @interpolate(flat) id:u32,@location(4) material:vec4f
}
fn molten(t:f32)->vec3f{
 let a=vec3f(smoothstep(.032,.3,t),smoothstep(.11,.97,t),smoothstep(.54,1.84,t));
 return a*vec3f(1.7,.83,.35)*(.35+1.1*t);
}
@vertex fn skinV(@builtin(vertex_index)i:u32,@builtin(instance_index) id:u32)->Skin{
 let b=worlds[id];let k=u32(b.ring.w);
 let v=i/6u;let q=vec2u(corner(i)*.5+.5);
 let tile=u32(b.tool.w-1.)+v%72u+(v/72u)*73u;
 let sample=anchors[tile+q.x+q.y*73u];
 // All three invocations independently reach the same decision about an
 // edge. A low local variance cannot hide a tear between intact patches.
 let t0=anchors[tile];
 let t1=anchors[tile+select(1u,73u,i%6u>=3u)];
 let t2=anchors[tile+74u];
 let p0=particles[k+t0.indices.x];let p1=particles[k+t1.indices.x];let p2=particles[k+t2.indices.x];
 let edge=max(length(p0.x.xyz-p1.x.xyz),max(length(p1.x.xyz-p2.x.xyz),length(p2.x.xyz-p0.x.xyz)));
 let limit=.125*b.aux.w+1.76*max(p0.rest.w,max(p1.rest.w,p2.rest.w));
 if(edge>limit){
  return Skin(vec4f(0.,0.,-1.,1.),vec3f(0.),vec3f(0.),vec3f(0.),id,vec4f(0.));
 }
 let n=sample.direction.xyz;
 var displacement=vec3f(0.);var heat=0.;var error=0.;var rest=vec3f(0.);var scar=0.;var radius=0.;
 let a=b.pole.w-b.light.w;
 let nn=turn(n,b.pole.xyz,a);
 for(var j=0u;j<4;j++){
  let s=particles[k+sample.indices[j]];
  let measured=sample.direction.w<0.;
  let delta=s.x.xyz/b.aux.w-select(turn(s.rest.xyz,b.pole.xyz,a),nn,measured);
  rest+=s.rest.xyz*sample.weights[j];radius+=s.rest.w*sample.weights[j]/b.aux.w;
  scar+=sample.weights[j]*select(0.,1.,s.tag.y>=2.||s.tag.w!=b.identity.x);
  error+=sample.weights[j]*dot(delta,delta);
  displacement+=delta*sample.weights[j];heat+=sample.weights[j]*s.v.w;
 }
 let shell=select(0.,radius*.58,sample.direction.w<0.);
 let pos=nn*(1.+shell)+displacement;
 let spread=sqrt(max(0.,error-dot(displacement,displacement)));
 return Skin(screen(b.center.xyz+pos*b.center.w),nn,vec3f(heat,spread,select(0.,1.,sample.direction.w< -1.)),pos,id,vec4f(rest,scar));
}
@fragment fn skinF(w:Skin)->@location(0) vec4f{
 let b=worlds[w.id];let heat=w.h.x;
 if(w.h.y>.115||w.h.z>.15||b.tool.w<0.){discard;}
 let v=normalize(w.localPos);let rd=ray(w.p.xy);
 let n=normalize(mix(v,w.n,.45));let coord=select(local(w.n,b),normalize(w.material.xyz),b.aux.z==1.);
 let crust=vec3f(.112,.072,.053)*(.09+max(0.,dot(n,b.light.xyz)))*(.58+noise(coord*57.));
 let tint=mix(surf(b,w.id,n,rd,coord,1.),crust,smoothstep(.03,.75,w.material.w));
 let hot=heat*(.68+.47*noise(coord*88.)+.24*noise(coord*314.));
 return vec4f(tint*(1.-smoothstep(.05,.38,hot))+molten(hot),1.);
}
struct GrainOut {
 @builtin(position) p:vec4f, @location(0) uv:vec2f, @location(1) @interpolate(flat) index:u32,
 @location(2) scale:vec2f, @location(3) heat:f32
}
@vertex fn grainV(@builtin(vertex_index)i:u32,@builtin(instance_index) j:u32)->GrainOut{
 let s=particles[j];let b=worlds[u32(s.tag.x)];
 let f=b.center.w/b.aux.w;
 let q=corner(i);
 let d=s.x.xyz*f+b.center.xyz;
 var p=screen(d);
 let near=fract(s.tag.y)*100.;
 let detail=select(.65,.47,b.tool.w>0.);
 let r=s.rest.w*f*mix(.068,detail,smoothstep(1.,6.,near));
 let size=select(max(r*cam.res.z,.96*p.w),p.w*1.14,cam.flags.y>0.);
 let xray=b.tool.w<0.;
 if(xray&&dot(s.x.xyz,b.tool.xyz)>0. && cam.flags.y==0.){p=vec4f(0.,0.,-1.,1.);}
 p=vec4f(p.xy+q*size*2./cam.res.xy,p.zw);
 return GrainOut(p,q,j,vec2f(r,dot(d,cam.fwd.xyz)),s.v.w);
}
@fragment fn grainF(w:GrainOut)->Frag{
 let s=particles[w.index];let b=worlds[u32(s.tag.x)];let a=dot(w.uv,w.uv);
 if(a>1.){discard;}
 if(cam.flags.y>0.){
  let id=s.tag.w;
  let col=.51+.49*cos(vec3f(0.,2.,4.2)+2.234*id);
  return frag(col,1.,w.scale.y);
 }
 let z=sqrt(1.-a);let rd=ray(w.p.xy);
 let F=normalize(cam.right.xyz*w.uv.x+cam.up.xyz*w.uv.y-rd*z);
 let freq=hash3(s.rest.xyz*670.);
 let bumps=noise((F+freq)*12.);
 let n=normalize(s.x.xyz+.00001);
 let layer=length(s.rest.xyz);
 let mixN=normalize(mix(n,F,.19));
 let lit=clamp(dot(F,b.light.xyz)*.6+.4,0.,1.);
 let crust=vec3f(.09,.053,.034)*(.2+lit)*(.5+freq+bumps*.33);
 var base=crust;
 var heat=s.v.w*(.71+.5*bumps+.12*(freq-.5));
 if(layer>.69&&s.v.w<.35&&b.identity.x!=27.&&s.tag.y<2.&&s.tag.w==b.identity.x){
  let position=s.x.xyz/b.aux.w+F*w.scale.x/b.center.w;
  let tex=select(local(normalize(position),b),normalize(s.rest.xyz),b.aux.z>.5);
  base=surf(b,u32(s.tag.x),mixN,rd,tex,1.);
 }
 if(b.tool.w<0.){
  let core=select(vec3f(.33,.13,.045),vec3f(1.34,.58,.17),floor(s.tag.y)%2.>.5);
  base=mix(core,base,smoothstep(.77,.94,layer))*(.59+.41*z);
 }
 if(b.attr.x==2.){base+=vec3f(.25,.37,.52)*lit;}
 if(b.attr.x==1.){base+=vec3f(.075)*lit;}
 if(s.v.w<0.){base=mix(base,vec3f(.86,.96,1.)*lit,clamp(-s.v.w,0.,1.));}
 if(b.identity.x==27.){base=vec3f(.36,.28,.21)*(.2+.8*lit)*(.6+.4*freq);}
 let col=base*(1.-smoothstep(.02,.3,heat))+molten(heat)*(.66+z*.5);
 return frag(select(col,col.bgr*vec3f(.7,1.,1.1),s.tag.z==2.&&heat>.18),1.,w.scale.y-w.scale.x*z);
}
@vertex fn gritV(@builtin(vertex_index)i:u32,@builtin(instance_index) j:u32)->Point{
 let index=j/14u;let s=particles[index];let b=worlds[u32(s.tag.x)];
 let q=corner(i);
 let seed=vec3f(f32(j),f32(j%14u),12.);
 let u=vec3f(hash3(seed),hash3(seed+1.),hash3(seed+2.));
 let near=fract(s.tag.y)*100.;
 let disp=(u-.5)*(1.5+2.7*(1.-smoothstep(1.,9.,near)));
 let d=b.center.xyz+(s.x.xyz+disp*s.rest.w)*(b.center.w/b.aux.w);
 var p=screen(d);
 if((s.v.w<.026&&near>4.)||b.tool.w<0.){p=vec4f(0.,0.,-1.,1.);}
 let size=(.68+1.26*pow(u.x,5.))*min(1.6,b.attr.w/150.);
 let radius=q*size;
 p=vec4f(p.xy+radius*2.*p.w/cam.res.xy,p.zw);
 let c=molten(s.v.w*(.6+u.y))+vec3f(.22,.16,.09);
 return Point(p,q,vec4f(c,.85));
}
