struct Speck{
  @builtin(position) p:vec4f,
  @location(0) uv:vec2f,
  @location(1) color:vec4f,
  @location(2) sun:vec3f,
  @location(3) @interpolate(flat) seed:f32
}
fn billboard(q:vec3f,cornerXY:vec2f,size:f32,color:vec4f)->Speck{
  let pos=project(q);
  let off=cornerXY*2.*pos.w*size/view.screen.xy;
  return Speck(vec4f(pos.xy+off,pos.zw),cornerXY,color,vec3f(0,0,1),0.);
}
@vertex fn jets(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Speck{
  let b=worlds[k];
  let index=f32(i/6u);
  let u=corner(i%6u);
  let random=rand3(index+79.74);
  let seed=rand3(index+56.39);
  let size=pixelRadius(b);
  var local=vec3f(0.);
  var tint=vec3f(1.);
  var intensity=.1;
  var s=1.65;
  let t=view.extra.w;
  if(b.style.x==11.){
    // Ballistic fountain on Io. Both the base and launch plane co-rotate.
    let source=floor(index/5200.);
    let theta=-.071+source*1.28;
    let axis=normalize(vec3f(sin(theta),.19+.18*sin(source*3.),cos(theta)));
    let tangent=normalize(cross(axis,vec3f(0,1,0)));
    let side=cross(tangent,axis);
    let a=fract(random.x+t*.00109);
    let heading=TAU*random.y;
    let velocity=.103*(.58+.54*seed.y);
    let h=velocity*4.*a*(1.-a);
    let r=.21*a*sqrt(random.z)+.011*seed.z;
    local=axis*(1.+h)+(tangent*cos(heading)+side*sin(heading))*r;
    tint=mix(vec3f(1.,.31,.09),vec3f(.29,.52,1.24),smoothstep(.008,.043,h));
    let norm=worldCoord(b,axis);
    let illum=.043+.96*smoothstep(-.4,.28,dot(norm,b.light.xyz));
    let tangentDepth=abs(dot(norm,normalize(-b.center.xyz))-.18);
    intensity=.012*illum*(1.-smoothstep(.15,.44,tangentDepth))*(1.-smoothstep(.49,1.,a));
    s=2.5+seed.z*2.;
  }else if(b.style.x==16.){
    // The fissures turn with the ice. A narrow central jet and a slower
    // outer fan share the same vent and brighten in forward scattering.
    let fissure=floor(random.y*10.);
    let skew=rand3(17.+fissure*8.)-.5;
    let base=normalize(vec3f((fissure-4.5)*.059+skew.z*.041,-1.,skew.y*.32));
    let a=fract(random.x+t*.00076);
    let l=a*(.28+.32*random.z+.25*skew.z)*(1.-.16*a);
    let jet=normalize(base+vec3f(skew.z,0.,skew.x)*.48);
    let core=seed.y<.63;
    let cone=select(.016+l*.34,.0048+l*.058,core);
    let drift=vec3f(seed.x+random.z-1.,0.,seed.z+random.y-1.)*cone;
    local=base*.996+jet*l+drift;
    let phase=1.-dot(normalize(-b.center.xyz),b.light.xyz);
    tint=vec3f(.65,.81,1.06);
    intensity=.009*(.72+.49*phase*phase)*pow(1.-a,2.02)*(.75+skew.y);
    s=select(3.7+seed.y*1.2,1.36+seed.x*.73,core);
  }else if(b.style.x==0.){
    // Thin magnetic arches, rooted at two points of the photosphere.
    let feature=floor(random.x*64.);
    let base=normalize(rand3(feature+66.125)-.5);
    let side=normalize(cross(base,rand3(feature+13.)-.5));
    let angle=PI*random.y;
    let radius=.011+.047*pow(hash(feature+28.),2.);
    local=base*(.998+radius*sin(angle)*(.71+.25*sin(view.screen.z*6.+feature)))+
      side*radius*(cos(angle)+.23*sin(angle*1.82))+(seed-.5)*.011;
    tint=vec3f(1.6,.42,.077);
    intensity=(.03+.11*pow(random.y-.5,2.))*smoothstep(34.,210.,size);
    s=1.35;
  }else{
    let a=pow(random.x,1.85);
    let ion=random.y<.26;
    let lengthScale=max(6.3,min(3200.,240./max(.002,size)));
    let left=normalize(cross(b.light.xyz,vec3f(0,1,0)));
    let spray=(seed-.5)*sqrt(a)*select(.12,.028,ion);
    local=material(b,lengthScale*(-b.light.xyz*a+left*(select(.38,.04,ion)*a*a)+spray));
    intensity=.016*pow(1.-a,1.6);
    tint=select(vec3f(1.,.74,.48),vec3f(.236,.47,1.16),ion);
    s=1.92+seed.x*1.7;
  }
  let extent=select(clamp(size/325.,.45,2.4),1.,b.style.x==20.);
  let loc=b.center.xyz+b.center.w*worldCoord(b,local);
  return billboard(loc,u,s*extent,vec4f(tint*intensity,1.));
}
@fragment fn gas(f:Speck)->@location(0) vec4f{
  return vec4f(f.color.rgb*exp(-4.*dot(f.uv,f.uv)),1.);
}

@vertex fn ice(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Speck{
  let b=worlds[k];
  let index=f32(i/6u);
  let c=corner(i%6u);
  var random=rand3(index+236.219);
  let t=view.extra.w;
  var r=mix(b.rings.x,b.rings.y,random.x);
  var orbit=t*sqrt(max(.0,b.other.w)/(r*r*r))+TAU*random.y;
  let x=normalize(cross(b.y.xyz,vec3f(0,0,1)));
  let u=cross(b.y.xyz,x);
  var seed=hash(index+.84);
  var width=.00038+.00245*pow(seed,6.1);
  let small=i/6u>=420000u;
  if(small){
    // Resolve a second population only near the observer. Address the
    // moving polar grid by orbital phase, so turning or moving the camera
    // never drags these grains around with it.
    let eye=-b.center.xyz/b.center.w;
    let eyeDisk=vec2f(dot(eye,x),dot(eye,u));
    let j=i/6u-420000u;
    let tile=j/12u;
    let row=floor(length(eyeDisk)*256.)+f32(tile/96u)-48.;
    let band=12.*row+f32(j%12u);
    r=(row+hash(band+7.97))/256.;
    let phase=t*sqrt(max(.0,b.other.w)/max(.001,r*r*r));
    let cell=TAU/2048.;
    let sector=floor((atan2(eyeDisk.y,eyeDisk.x)-phase)/cell)+f32(tile%96u)-48.;
    let wrapped=sector-2048.*floor(sector/2048.);
    let k2=wrapped*1.937+band*2.7191;
    random=rand3(k2);
    seed=hash(k2+62.7);
    orbit=phase+cell*(sector+random.y);
    width=.00009+.00061*pow(seed,4.7);
  }
  let opacity=ringBand(r,b,select(2.,.5,small)).a;
  let q=r*(cos(orbit)*x+sin(orbit)*u)+b.y.xyz*((random.z-.5)*.011);
  let p=b.center.xyz+q*b.center.w;
  let fade=select(1.,1.-smoothstep(.089,.17,length(p)/b.center.w),small);
  width*=b.center.w*fade;
  let z=max(.00001,dot(p,view.forward.xyz));
  let extent=clamp(width*view.screen.y/(2.*view.right.w*z),.37,395.);
  let life=select(0.,1.,select(hash(index+.13),random.x,small)<opacity && fade>0. && dot(p,view.forward.xyz)>0.);
  let L=b.light.xyz;
  let shade=1.-.93*(1.-smoothstep(.965,1.025,length(q-L*min(0.,dot(q,L)))));
  let color=mix(vec3f(.34,.43,.55),vec3f(.81,.92,1.),random.z);
  var f=billboard(p,c,extent*life,vec4f(color*shade,1.));
  f.sun=vec3f(dot(L,view.right.xyz),dot(L,view.up.xyz),-dot(L,view.forward.xyz));
  f.seed=seed;
  return f;
}
@fragment fn crystal(f:Speck)->@location(0) vec4f{
  let u=f.uv;
  let p=vec3f(u,4.+f.seed*73.);
  let shape=rand3(f.seed*614.);
  let t=shape.z*TAU;
  let local=vec2f(u.x*cos(t)-u.y*sin(t),u.y*cos(t)+u.x*sin(t));
  let w=.80+noise(p*2.2)*.17-.24*shape.x*local.x-.13*abs(local.y)*shape.y;
  let v=local*vec2f(1.+shape.y*.88,1.+.13*shape.z);
  let d=dot(v,v)+.09*noise(3.3*p)-.056;
  if(d>w*w){discard;}
  let n=normalize(vec3f(u,sqrt(max(.001,w*w-d)))+(vec3f(noise(p*4.),noise(p*7.),noise(p*12.))-.5)*.58);
  let spec=pow(sat(dot(n,normalize(f.sun+vec3f(0,0,1)))),21.);
  let lum=max(.072,dot(n,f.sun)*.83)+1.05*spec+.28*(1.-n.z);
  return vec4f(f.color.xyz*lum*(.36+.92*fbm(19.*p))*(.53+shape.x*.72),1.);
}