fn albedo(index:i32,uv:vec2f,mip:f32)->vec3f{
  if(index==3){return textureSampleLevel(earthMaps,sam,uv,0,mip+2.).rgb;}
  if(index==4 || index==5 || index==10){
    return textureSampleLevel(largeMaps,sam,uv,select(select(0,1,index==4),2,index==10),mip+1.).rgb;
  }
  if(index==15){return vec3f(1.,.71,.265);}
  return textureSampleLevel(maps,sam,uv,min(18,index),mip).rgb;
}
fn elevation(index:i32,uv:vec2f,mip:f32)->f32{
  if(index==4){return textureSampleLevel(largeMaps,sam,uv,3,mip+1.).x;}
  return luma(albedo(index,uv,mip));
}
fn ringBand(rad:f32,b:World,level:f32)->vec4f{
  let s=(rad-b.rings.x)/(b.rings.y-b.rings.x);
  if(s<0.||s>1.){return vec4f(0);}
  if(b.style.x==6.){
    let c=textureSampleLevel(strata,sam,vec2f(s,.5),level);
    return vec4f(c.rgb,sat(c.a*1.06));
  }
  let tone=select(vec3f(.84,.85,.88),vec3f(.59,.46,.34),b.other.z==0.);
  let detail=.83+.14*sin(169.*s)+.09*sin(1306.*s);
  let gap=1.-.88*(1.-smoothstep(.012,.018,abs(s-.73)));
  return vec4f(tone*detail*.83,gap*(.59+.15*sin(36.*s)+.09*sin(242.*s)+.065*sin(1290.*s)));
}
fn ringShadow(q:vec3f,L:vec3f,b:World)->f32{
  if(b.rings.x==0.){return 1.;}
  let dotL=dot(L,b.y.xyz);
  let t=-dot(q,b.y.xyz)/select(dotL,1e-5,abs(dotL)<1e-5);
  if(t<=0.){return 1.;}
  let rad=length(q+L*t);
  let tau=ringBand(rad,b,clamp(log2(4100./pixelRadius(b)),.5,7.)).w;
  return 1.-.94*sat(tau*1.32);
}
fn shadow(q:vec3f,b:World)->f32{
  let L=b.light.xyz;
  var shade=ringShadow(q,L,b);
  for(var i=0;i<3;i++){
    let block=b.occult[i];
    let u=block.xyz-q;
    let t=dot(u,L);
    if(block.w<=0. || t<=0.){continue;}
    let d=length(u-L*t);
    let spread=max(.001,b.light.w*t);
    let penumbra=1.-smoothstep(block.w-spread,block.w+spread,d);
    shade*=1.-.995*penumbra*min(1.,square(block.w/spread));
  }
  return shade;
}
fn atmosphere(k:i32)->vec3f{
  if(k==3){return vec3f(.066,.315,1.);}
  if(k==2){return vec3f(1.,.68,.34);}
  if(k==4){return vec3f(.83,.29,.105);}
  if(k==15){return vec3f(1.,.52,.12);}
  if(k==8||k==7||k==17||k==9){return vec3f(.28,.59,1.);}
  if(k==5||k==6){return vec3f(.58,.69,.92);}
  return vec3f(0.);
}
fn airStrength(k:i32)->f32{
  if(k==3){return 1.;}
  if(k==15||k==2){return .8;}
  if(k==4){return .28;}
  return .18;
}
// Single scattering along a grazing ray, plus the much shorter, warmer
// optical path visible through the lowest layer at sunrise.
fn air(b:World,normal:vec3f,ray:vec3f,alt:f32,k:i32)->vec3f{
  let ndl=dot(normal,b.light.xyz);
  let sunward=max(0.,dot(ray,b.light.xyz));
  let a=airStrength(k);
  let h=select(.00365,select(.0058,.012,k==15),k==15||k==2);
  let base=exp(-max(0.,alt)/h);
  let twilight=smoothstep(-.21,.17,ndl);
  let phase=pow(sunward,72.);
  let forward=pow(sunward,1200.);
  let light=.031+(.72+phase*2.8)*twilight;
  let horizon=exp(-abs(ndl)*13.)*phase;
  let hot=vec3f(1.,.38,.096)*horizon*(1.9+forward*8.)*pow(base,3.1);
  let layer=atmosphere(k)*(base*light+pow(base,.42)*.11*twilight);
  return a*(layer+select(vec3f(0.),hot,k==3));
}
fn sunColor(b:World,n:vec3f,p:vec3f,mu:f32,mip:f32)->vec3f{
  let time=view.screen.z;
  var uv=sphereUV(p);
  uv.x+=.0027*sin(uv.y*23.+time*.83);
  let large=albedo(0,uv,mip);
  let r=p*106.+vec3f(0.,time*5.,0.);
  let cell=fbm(r+3.*noise(p*48.+time*.55));
  let detail=noise(p*554.+time*8.);
  let convection=(cell-.5)*1.42+(detail-.5)*.35;
  let fire=clamp(.28+.45*large.g+.94*large.b+convection,.06,2.);
  let temp=mix(vec3f(1.1,.4,.069),vec3f(1.57,1.26,.68),sat(fire));
  let tint=select(select(vec3f(1.,.39,.21),vec3f(1.),b.z.w==0.),vec3f(.48,.71,1.25),b.z.w>0.);
  let limb=.30+.70*pow(mu,.79);
  let strands=smoothstep(.27,.82,cell*.72+.28*detail);
  let activity=pow(large.b,3.)*(.34+1.93*strands)+pow(sat(cell+.13),9.);
  let event=distance(n,b.event.xyz);
  let flare=b.event.w*(exp(-event*8.)+exp(-abs(event-b.other.y)*36.));
  return tint*limb*(temp*(fire+.24)+activity+flare*4.)*(.86+6.7*(1.-smoothstep(13.,185.,pixelRadius(b))));
}
fn rockTerrain(k:i32,p:vec3f,uv:vec2f,level:f32,n:vec3f,b:World)->vec3f{
  let e=exp2(max(0.,level))/2048.;
  let du=vec2f(e,0.);
  let dv=vec2f(0.,2.*e);
  let dx=elevation(k,uv+du,level)-elevation(k,uv-du,level);
  let dy=elevation(k,uv+dv,level)-elevation(k,uv-dv,level);
  let east=normalize(cross(b.y.xyz,n)+.000001);
  let north=cross(n,east);
  let strength=select(select(.57,.16,k==17 && p.y>-.09),1.93,k==4);
  return normalize(n+strength*(dy*north-dx*east));
}
fn sunlight(b:World,n:vec3f,p:vec3f,eye:vec3f,k:i32,mip:f32)->vec3f{
  let L=b.light.xyz;
  let ndl=dot(n,L);
  let mu=sat(dot(eye,n));
  let rim=1.-mu;
  var uv=sphereUV(p);
  let shadowing=shadow(n,b);
  let polar=1.-smoothstep(.86,.99,abs(p.y));
  let giant=k>=5&&k<=8;
  var normal=n;
  if(giant||k==2||k==15){
    let t=view.screen.z;
    let weather=fbm(p*vec3f(50.,114.,50.)+vec3f(t*.035,0,0));
    uv.x+=polar*(.00085*sin(uv.y*52.+t*.3)+.0015*(weather-.5));
    uv.y+=.0007*(weather-.5);
  }else if(k!=3 && pixelRadius(b)>20.){
    if(k<19){normal=rockTerrain(k,p,uv,mip,n,b);}
  }
  var c=albedo(k,uv,mip);
  if(b.rings.w>.01){
    let angle=.15*b.rings.w;
    var sum=c;
    for(var i=1;i<8;i++){
      sum+=albedo(k,uv+vec2f(angle*(f32(i)-3.5),0),mip+1.);
    }
    c=mix(c,sum*.125,b.rings.w);
  }
  var spec=vec3f(0.);
  var emitted=vec3f(0.);
  var clouds=0.;
  var shadowCloud=0.;
  var glow=vec3f(0.);
  let grain=select(.5,noise(p*720.),pixelRadius(b)>95.);
  let rough=fbm(p*95.)-.5;
  if(k==3){
    let drift=vec2f(view.screen.z*.00019,0.);
    let surface=textureSampleLevel(earthMaps,sam,uv,1,mip+2.).rgb;
    let ocean=sat(surface.z*1.1);
    // Independent altitude, oblique cloud parallax and a displaced sun shadow.
    let lift=.00245;
    let top=normalize(p+material(b,eye)*lift/max(mu,.13));
    let castPoint=normalize(p+material(b,L)*lift/max(.10,ndl));
    clouds=textureSampleLevel(earthMaps,sam,sphereUV(top)+drift,1,mip+1.85).r;
    shadowCloud=textureSampleLevel(earthMaps,sam,sphereUV(castPoint)+drift,1,mip+2.9).r;
    clouds=pow(sat(1.22*clouds),.88);
    c=mix(c*vec3f(1.,1.,.96),vec3f(.056,.157,.262)+vec3f(.024,.043,.087)*c.b,ocean);
    c=mix(c,vec3f(.74,.92,1.),ocean*sat(-b.style.z));
    let reflection=sat(dot(reflect(-L,n),eye));
    let glint=pow(reflection,103.)*.71+pow(reflection,512.)*.33;
    spec=vec3f(1.,.94,.81)*glint*(1.-clouds)*ocean*(.58+grain*.43);
    let network=pow(sat(surface.g*1.12),1.6);
    let night=1.-smoothstep(-.26,.01,ndl);
    emitted=night*network*vec3f(2.5,1.1,.34)*(1.-clouds*.72)*(.66+grain*.69);
    glow=vec3f(.023,.084,.216)*pow(rim,2.7)*smoothstep(-.23,.57,ndl);
  }else if(k==5){
    c=mix(c,vec3f(luma(c)),.15)*vec3f(1.03,1.,.983);
    let curl=fbm(p*vec3f(121.,449.,121.)+fbm(p*43.)*7.)-.5;
    c*=.957+rough*.182+curl*.146+(grain-.5)*.055;
  }else if(k==2){
    c=mix(vec3f(.96,.88,.77),c,.41);
  }else if(k==6){c=mix(c,vec3f(luma(c)),.24)*vec3f(.96,.945,.922);}
  else if(k==7){c=c*.93+rough*.012;}
  else if(k==8){c=mix(c,vec3f(.43,.73,.85),.55);}
  else if(k==15){c*=.93+.06*sin(p.y*6.)+rough*.045;}
  else if(k==4){
    c=mix(c,vec3f(luma(c)),.29)*vec3f(1.04,1.025,.98);
    if(ndl>-.06&&ndl<.32){
      // Horizon tracing through MOLA elevations near the terminator.
      let alt=elevation(k,uv,mip);
      var cover=0.;
      for(var i=1;i<=7;i++){
        let q=f32(i)*.0035;
        let coord=sphereUV(normalize(p+material(b,L)*q));
        let stepH=elevation(k,coord,mip)-alt;
        cover=max(cover,stepH*.020/q);
      }
      c*=1.-.52*smoothstep(ndl,ndl+.12,cover);
    }
  }else if(k==12){c=mix(vec3f(.48,.25,.16),vec3f(1.,.953,.876),smoothstep(.21,1.,c.r));}
  else if(k==14){c=c*1.39+vec3f(.064,.052,.04);}
  else if(k==16){c=mix(c,vec3f(luma(c)),.4)*1.37*vec3f(.91,.98,1.);}
  else if(k==17){
    let ice=textureSampleLevel(maps,sam,uv,16,mip).rgb;
    let north=smoothstep(-.25,.21,p.y);
    c=mix(c*vec3f(1.07,.952,.924),vec3f(.25)+vec3f(.83,.87,.83)*ice,north);
  }
  else if(k==11){c=mix(c,vec3f(luma(c)),.29)*(1.03+rough*.22);}
  else if(k>=19){
    let regolith=albedo(10,uv,mip+.17).r;
    c=vec3f(.55,.52,.49)*(.44+rough*.63+grain*.17+regolith*.91);
    normal=normalize(n+vec3f(noise(p*23.),noise(p*26.),noise(p*27.))*.138-.069);
  }
  if(!giant&&k!=3&&k!=2&&k!=15){
    c*=1.+(grain-.5)*.055+rough*.112;
  }
  if(b.other.x>0.){
    let m=i32(b.style.y);
    if(m==1){c=vec3f(.455,.418,.38)*(1.+rough*.24);spec=vec3f(.53)*pow(sat(dot(reflect(-L,n),eye)),32.);}
    else if(m==2){c=mix(c,vec3f(.76,.92,.98),.72);}
    else if(m==3){c=vec3f(.17,.07,.025);}
    else if(m==4){c=mix(c,vec3f(.69,.75,.88)*(.91+.075*sin(p.y*29.+rough)),.82);}
    else{c=vec3f(.39,.32,.26)*(1.+rough*.6);}
  }
  let halfLight=dot(normal,L);
  let width=select(.056,.131,giant||k==2||k==15||k==3);
  let ramp=smoothstep(-width,width,ndl);
  let diffuse=pow(max(.00001,(halfLight+width)/(1.+width)),select(.77,.89,giant))*ramp;
  let haze=select(1.,.69,k==15||k==2);
  let daylight=diffuse*shadowing;
  let warmth=mix(vec3f(1.,.68,.48),vec3f(1.055,1.02,.99),smoothstep(-.1,.28,ndl));
  let light=warmth*daylight;
  let ambient=vec3f(.006,.008,.013)*(.74+.6*mu)+view.extra.y*vec3f(.019,.02,.022);
  var surface=c*c*(1.-shadowCloud*.53);
  if(k==3){surface=mix(surface,vec3f(.98,.996,1.)*(.96+rough*.14),clouds);}
  var result=surface*(ambient+light*1.11)+spec*light+emitted+glow;
  if(k==3 || k==2 || k==15 || giant || k==4 || k==9){
    let ray=air(b,n,-eye,0.,k);
    result+=ray*pow(rim,14.)*haze;
    if(k==3){
      result+=vec3f(.065,.175,.41)*pow(rim,3.9)*smoothstep(-.16,.46,ndl);
      result+=vec3f(.011,.073,.053)*pow(rim,26.)*(1.-ramp);
    }
  }
  let distanceFromHit=distance(n,b.event.xyz);
  let scar=b.event.w*exp(-distanceFromHit*23.);
  return max(vec3f(0.),result+thermal(b.style.z*(.74+rough*1.8+grain*.33)+scar));
}