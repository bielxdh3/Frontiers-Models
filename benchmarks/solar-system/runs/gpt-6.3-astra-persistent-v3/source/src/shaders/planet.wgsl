@vertex fn disk(@builtin(vertex_index) vertex:u32,@builtin(instance_index) id:u32)->Vertex{
  let b=bodies[id];
  let k=layer(b);
  let c=b.center.xyz;
  let mult=select(1.18,1.59,k==11||k==16);
  let r=b.center.w*mult;
  let size=frame.screen.z*r/max(.0001,c.z-r)*(1.+length(c.xy)/c.z)+3.;
  return Vertex(pixelClip(pixelPosition(c)+card(vertex)*size,0.),id);
}
fn plume(angle:f32,height:f32,base:f32,t:f32,ice:bool)->vec3f{
  let w=select(.048,.009,ice);
  let x=angle-base;
  let spread=w+height*select(.35,.169,ice);
  let arc=x/(spread+.005);
  let limit=select(.23,.365,ice);
  let fall=smoothstep(.0,.11,limit-height-.073*arc*arc);
  let strands=noise(vec3f(arc*9.,height*4.-t,base*6.));
  let brightness=exp(-arc*arc*1.64)*fall*exp(-height*12.)*(.53+.78*strands);
  let crest=exp(-abs(height+.126*arc*arc-.179)*92.)*(1.-smoothstep(.84,1.4,abs(arc)));
  return select(vec3f(.17,.37,.87)*(.47*brightness+.041*crest),vec3f(.61,.8,1.)*brightness,ice);
}
@fragment fn globe(v:Vertex)->Frag{
  let b=bodies[v.id];
  let k=layer(b);
  let ray=viewRay(v.clip.xy);
  let center=b.center.xyz/b.center.w;
  let flatten=b.style.x;
  let axis=b.pole.xyz;
  let stretched=center+axis*(dot(center,axis)*flatten);
  let aim=ray+axis*(dot(ray,axis)*flatten);
  let scaled=normalize(aim);
  let nearest=dot(stretched,scaled);
  let perp=scaled*nearest-stretched;
  let d2=dot(perp,perp);
  let d=sqrt(d2);
  let sun=star(k);
  let stub=max(.0000001,b.pole.w);
  let radius=select(1.,1.+.073*(fbm(perp*3.7)-.55)+.045*(noise(perp*11.)-.5),(k>=19&&k<=22)||k==27);
  let gap=d-radius;
  let h=sqrt(max(0.,radius*radius-d2));
  var t=(nearest-h)/length(aim);
  let normal=perp-scaled*h;
  let n=normalize(normal+axis*dot(normal,axis)*flatten);
  var color=vec3f(0.);
  var opacity=1.;
  if(gap<.85/stub){
    color=shade(n,-ray,b);
    opacity=sat(.5-gap*stub);
    if(b.style.w>0.&&star(k)&&dot(n,frame.scan.xyz)>0.){
      let proj=dot(ray,frame.scan.xyz);
      let hit=dot(center,frame.scan.xyz)/proj;
      let rho=length(ray*hit-center);
      if(rho<1.&&hit>0.){
        let thermal=1.-.65*smoothstep(.21,.24,rho)-.19*smoothstep(.69,.72,rho);
        color=vec3f(2.,.26,.043)*thermal+vec3f(2.,1.6,.52)*thermal*thermal*(1.+noise(n*76.)*.3);
        t=hit;
      }else{discard;}
    }
  }
  if(gap>=.85/stub){opacity=0.;}
  if(gap>0.&&gap<.125&&b.air.w>0.&&stub>14.){
    let lum=dot(n,b.light.xyz);
    let a=exp(-gap*252.);
    let airlight=(.02+.98*smoothstep(-.22,.14,lum))*b.air.w;
    color+=airlight*(a*b.air.rgb*.62+vec3f(.47,.67,.97)*exp(-gap*360.)*.39+.02*exp(-gap*36.)*b.air.rgb);
    opacity=max(opacity,sqrt(a));
  }
  if(gap>0.&&stub>64.){
    let t0=frame.screen.w*.0008;
    if(k==11||k==16){
      let apex=normalize(b.pole.xyz-dot(b.pole.xyz,ray)*ray);
      let angle=atan2(dot(n,normalize(cross(apex,ray))),dot(n,-apex));
      var jet=vec3f(0.);
      if(k==11){jet=plume(angle,gap,-1.93,t0,false);}
      if(k==16){
        for(var i=0;i<7;i++){
          let a=(f32(i)-3.)*.079+hash11(f32(i)+9.)*.053;
          jet+=plume(angle,gap,a,t0,true)*(.11+.27*hash11(f32(i)+.5));
        }
      }
      if(jet.b>.0001){color+=jet;opacity=max(opacity,pow(sat(jet.b),.37));}
    }
    if(sun&&gap<.088){
      let longitude=atan2(n.y,n.x)*3.183;
      let key=floor(longitude);
      let size=.013+.047*hash11(key+45.);
      let x=(fract(longitude)-.5)*.3;
      let arc=length(vec2f(x*1.3,gap+.002));
      let width=.001+.0015*noise(n*137.+t0*.3);
      let arch=smoothstep(.12,.66,hash11(key-23.))*exp(-abs(arc-size)*(.62/width))*(.3+noise(n*211.+t0*.32))*(.36+.64*sin(n.x*82.+t0*.6));
      let flame=.43*exp(-gap*(295.-146.*noise(n*95.+t0*.21)))*(.25+noise(n*356.));
      color+=vec3f(1.8,.67,.12)*(arch+flame);
      opacity=max(opacity,sat((flame+arch)*3.));
    }
  }
  if(opacity<.001||t<0.){discard;}
  return Frag(vec4f(color,opacity),select(depthFor(t*b.center.w*ray.z),.999995,gap>.5/stub));
}
@vertex fn ringCard(@builtin(vertex_index) vertex:u32,@builtin(instance_index) id:u32)->Vertex{
  let b=bodies[id];
  let c=b.center.xyz;
  let r=b.center.w*b.ring.y;
  let size=frame.screen.z*r/max(.001,c.z-r)*(1.+length(c.xy)/max(.001,c.z));
  var pos=pixelPosition(c)+card(vertex)*size;
  if(c.z<r*1.3){pos=(card(vertex)*.5+.5)*frame.screen.xy;}
  return Vertex(pixelClip(pos,0.),id);
}
@fragment fn ringBand(v:Vertex)->Frag{
  let b=bodies[v.id];
  let ray=viewRay(v.clip.xy);
  let center=b.center.xyz/b.center.w;
  let pole=b.pole.xyz;
  let t=dot(pole,center)/dot(pole,ray);
  if(t<=0.){discard;}
  let p=ray*t-center;
  let radius=length(p);
  let tex=ringMap(radius,b);
  if(tex.a<.018){discard;}
  let sun=b.light.xyz;
  let ahead=dot(p,sun);
  let shadowing=select(1.,smoothstep(.963,1.03,length(p-ahead*sun)),ahead<0.);
  let transparency=1.-pow(1.-min(.993,tex.w),min(3.,.37/max(.02,abs(dot(ray,pole)))));
  let incidence=abs(dot(sun,pole));
  let back=dot(pole,ray)*dot(pole,sun)>0.;
  let scatter=select(.93,.27+.42*pow(max(0.,dot(sun,ray)),4.),back);
  let nearFade=smoothstep(.022,.34,t);
  let lum=(.012+(incidence*.57+.39)*shadowing*scatter);
  return Frag(vec4f(tex.rgb*tex.rgb*lum,transparency*nearFade),depthFor(t*ray.z*b.center.w));
}

@vertex fn blastCard(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Vertex{
  return Vertex(vec4f(card(i),.5,1.),id);
}
@fragment fn blast(v:Vertex)->Frag{
  let b=bodies[v.id];
  let ray=viewRay(v.clip.xy);
  let sphere=b.event.xyz/b.event.w;
  let depth=dot(ray,sphere);
  let near=depth*ray-sphere;
  let r=length(near);
  if(r>1.17||depth<0.){discard;}
  let age=log2(1.+b.event.w*.00000013);
  let p=normalize(near-ray*sqrt(max(0.,1.-r*r)));
  let whorls=fbm(p*9.+vec3f(.2*age,0.,0.));
  let clouds=fbm(p*28.+whorls*4.6);
  let edge=1.-r+.16*(whorls-.5)+.035*(clouds-.5);
  let arc=exp(-abs(edge)*22.);
  let front=exp(-abs(edge)*134.);
  let spiral=sin(96.*edge+whorls*8.+clouds*5.);
  let filaments=exp(-abs(spiral)*3.1);
  let c=mix(vec3f(.23,.47,.92),vec3f(1.,.27,.045),smoothstep(.03,.27,edge+.21*clouds));
  let gas=.0038*(1.-smoothstep(.91,1.02,r))+.046*exp(-abs(edge-.14)*15.);
  let col=c*(.21*arc+.85*front+.52*filaments*arc+gas)*pow(.22+1.72*clouds,2.);
  let flash=exp(-age*2.7)*vec3f(.43,.65,1.6);
  return Frag(vec4f(col+flash,1.),depthFor(max(.01,depth-sqrt(max(0.,1.-r*r)))*b.event.w*ray.z));
}