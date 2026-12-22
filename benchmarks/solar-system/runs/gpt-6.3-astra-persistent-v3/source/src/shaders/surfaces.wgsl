fn layer(b:Body)->i32{return i32(b.prime.w+.5);}
fn star(k:i32)->bool{return k==0||k==23||k==24||k==29;}
fn giant(k:i32)->bool{return k>=5&&k<=8;}
fn stone(k:i32)->bool{return k==1||k==4||k==9||k==10||k==11||k==12||k==13||k==14||k>=16;}
fn shadow(n:vec3f,b:Body)->f32{
  var v=1.;
  let sun=b.light.xyz;
  for(var i=0;i<4;i++){
    let o=b.occult[i];
    let r=o.xyz-n;
    let along=dot(r,sun);
    if(o.w>.0&&along>0.){
      let penumbra=max(.0008,b.misc.x*along);
      v*=smoothstep(o.w-penumbra,o.w+penumbra,length(r-along*sun));
    }
  }
  if(b.ring.y>0.){
    let cosA=dot(b.pole.xyz,sun);
    let t=-dot(n,b.pole.xyz)/cosA;
    if(t>0.&&abs(cosA)>.0001){
      let a=ringMap(length(n+t*sun),b).w;
      v*=1.-a*.88;
    }
  }
  return v;
}
fn readMap(uv:vec2f,lod:f32)->vec3f{return textureSampleLevel(albedo,filtered,uv,lod).rgb;}
fn elevation(uv:vec2f,k:i32,lod:f32)->f32{
  if(k==4){return textureSampleLevel(topo,filtered,uv+vec2f(.5,0.),lod).r;}
  return grey(readMap(uv,lod));
}
fn rockNormal(n:vec3f,b:Body,uv:vec2f,k:i32,lod:f32)->vec3f{
  let north=normalize(b.pole.xyz-dot(b.pole.xyz,n)*n);
  let east=normalize(b.east.xyz*dot(n,b.prime.xyz)-b.prime.xyz*dot(n,b.east.xyz));
  let pixel=max(.00015,.265/max(1.,b.pole.w));
  let dx=vec2f(pixel,0.);
  let dy=vec2f(0.,pixel*2.);
  let du=elevation(uv+dx,k,lod)-elevation(uv-dx,k,lod);
  let dv=elevation(uv+dy,k,lod)-elevation(uv-dy,k,lod);
  var amp=select(1.03,4.6,k==4);
  amp*=smoothstep(40.,200.,b.pole.w);
  return normalize(n+amp*(north*dv-east*du));
}
fn solar(d:vec3f,view:f32,b:Body,k:i32,lod:f32)->vec3f{
  let t=frame.screen.w*.000047;
  let uv=geoUV(d);
  let mag=fbm(9.*d+vec3f(t,.2,-.71*t));
  let motion=d+vec3f(.0045*mag,.008*mag,.003*sin(t*6.+mag*12.));
  let tex=readMap(geoUV(normalize(motion)),lod);
  let cells=fbm(motion*123.+vec3f(t*4.,t*1.4,0.));
  let fine=noise(motion*488.-t*3.);
  let activity=pow(sat(1.35*mag-.355),4.);
  let spots=smoothstep(.55,.73,mag)*(.24+.76*noise(d*39.));
  let veins=abs(cells-.52);
  let granule=.09+.69*tex.r+.09*tex.g+.88*cells+.30*fine-.43*veins;
  let luminance=(.28+.81*pow(view,.64))*max(.18,granule+spots*.64-.31);
  var tint=mix(vec3f(1.53,.80,.26),vec3f(1.54,1.35,.86),sat(.53*mag+.79*(cells-.29)+.14*fine));
  if(k==23){tint*=vec3f(1.,.31,.17);}
  if(k==24||k==29){tint=vec3f(.56,.89,1.42);}
  let exposure=.485+4.2*(1.-smoothstep(5.,235.,b.pole.w));
  return tint*luminance*exposure+vec3f(1.7,.68,.17)*activity*(.75+2.*cells)+1.68*spots*spots*spots;
}
fn atmosphere(n:vec3f,view:f32,b:Body)->vec3f{
  let light=dot(n,b.light.xyz);
  let f=pow(1.-view,6.);
  let rim=exp(-view*19.);
  let day=smoothstep(-.22,.37,light);
  let glow=smoothstep(-.32,.0,light);
  let edge=(.048*f+.58*rim)*(.044+.98*glow);
  let c=mix(b.air.rgb,b.air.rgb+vec3f(.39,.24,.14),day);
  return b.air.w*c*(edge+day*.034*f);
}
fn material(uv:vec2f,n:vec3f,b:Body,k:i32,lod:f32,view:f32,sun:f32,shadowing:f32,eye:vec3f)->vec3f{
  var point=uv;
  let loc=local(n,b);
  if(giant(k)||k==2||k==15){
    let wind=sin(loc.y*37.+cos(loc.y*12.))*.32+sin(loc.y*93.)*.097;
    point.x+=sin(frame.screen.w*.000002+wind)*.005+wind*.005;
    point.y+=noise(loc*83.)*.00075;
  }
  var tex=readMap(point,lod);
  if(b.east.w>.001){
    let s=vec2f(b.east.w*.25,0.);
    tex=.28*tex+.23*(readMap(point+s,lod)+readMap(point-s,lod))+.13*(readMap(point+2.*s,lod)+readMap(point-2.*s,lod));
  }
  var normal=n;
  var scatter=vec3f(0.);
  var specular=0.;
  var mask=1.;
  if(stone(k)&&b.pole.w>40.){
    normal=rockNormal(n,b,uv,k,lod);
    let rock=fbm(loc*188.);
    tex*=.875+.25*rock;
    if(k==4){
      let e=1.-smoothstep(.0,.38,sun);
      let h=elevation(uv,k,lod);
      let duv=geoUV(normalize(loc+local(b.light.xyz,b)*.016))-uv;
      let rim=elevation(uv+duv,k,lod);
      let far=elevation(uv+duv*2.,k,lod+.3);
      mask*=1.-e*.78*smoothstep(.028,.21,max(rim,far)-h);
      tex=mix(tex,vec3f(dot(tex,vec3f(.34))),.095)*1.12;
    }
  }
  if(k==3){
    let cloudShift=.008*sin(frame.screen.w*.000009);
    let cloudPoint=point+vec2f(cloudShift,0.);
    let sunShift=local(b.light.xyz,b)*.0075/max(.45,sun);
    let shadePoint=geoUV(normalize(loc+sunShift))+vec2f(cloudShift,0.);
    let veil=textureSampleLevel(clouds,filtered,cloudPoint,lod).rgb;
    let covered=textureSampleLevel(clouds,filtered,shadePoint,lod+.55).r;
    let cloud=sat(pow(veil.r,1.08)*1.28);
    let ocean=smoothstep(.004,.118,tex.b-tex.r)*smoothstep(.018,.13,tex.b-tex.g+.08);
    let glint=pow(max(0.,dot(reflect(-b.light.xyz,n),eye)),81.);
    specular=glint*ocean*.49*(1.-cloud)*smoothstep(-.03,.12,sun);
    tex=mix(tex*vec3f(.92,.98,1.),vec3f(.033,.109,.196)+tex*.32,ocean*.83);
    tex*=1.-.38*covered;
    tex=mix(tex*1.17,vec3f(1.01,1.035,1.065),cloud);
    let city=textureSampleLevel(lights,filtered,point,lod-.6).rgb;
    let lines=max(0.,city.r-.052);
    scatter=vec3f(1.,.58,.235)*pow(lines,1.37)*1.42*(1.-smoothstep(-.18,.018,sun))*(1.-cloud*.62);
    let twilight=exp(-abs(sun+.026)*18.);
    scatter+=vec3f(.012,.009,.011)*twilight+vec3f(.012,.045,.104)*(1.-view)*smoothstep(-.32,.5,sun);
    tex=mix(tex,vec3f(.65,.78,.865),ocean*smoothstep(.1,1.,-b.style.y));
  }
  if(k==1){tex*=1.13;}
  if(k==2){tex=mix(vec3f(.97,.858,.69),tex, .54)+.06;}
  if(k==5){tex=mix(vec3f(grey(tex)),tex,1.16)*.93;}
  if(k==6){tex=mix(tex,vec3f(.84,.66,.43),.16)*.94;}
  if(k==7){tex=mix(tex,vec3f(.70,.887,.93),.61);}
  if(k==8){tex=mix(tex,vec3f(.51,.704,.86),.56);}
  if(k==9&&grey(tex)<.025){tex=vec3f(.45,.396,.365)*(.65+.5*fbm(loc*11.));}
  if(k==10){tex*=1.28;}
  if(k==11){tex=mix(tex,vec3f(.94,.80,.41),.16)*1.12;}
  if(k==12){
    let value=grey(tex);
    tex=mix(vec3f(.65,.287,.132),vec3f(.96,.945,.827),smoothstep(.16,.7,value))*(.59+value*.78);
  }
  if(k==13){tex=pow(tex,vec3f(.73))*vec3f(1.13,1.035,.965);}
  if(k==14){tex*=vec3f(1.35,1.2,1.055);}
  if(k==15){tex=vec3f(1.,.712,.297)*(.98+.09*loc.y+.05*sin(loc.y*14.)+.08*tex.x);}
  if(k==16){tex=pow(tex,vec3f(.64))*vec3f(1.07,1.12,1.2);}
  if(k==17){tex=mix(vec3f(.65,.55,.535),tex,smoothstep(.05,.27,tex.r));}
  if(k==18){
    let southern=.44+.16*fbm(loc*9.)+.11*noise(loc*71.);
    tex=mix(vec3f(southern),tex,smoothstep(.03,.23,tex.r));
    tex=mix(tex*vec3f(.92,.914,.968),tex*vec3f(1.09,.65,.56),smoothstep(.54,.92,loc.y));
  }
  if(k==19){
    tex=mix(vec3f(.255+.26*fbm(loc*16.)),tex,smoothstep(.02,.15,tex.r))*1.42;
  }
  if(k==20){tex*=.92;}
  if((k>=19&&k<=22)||k==27){tex=vec3f(grey(tex))*(.72+.55*fbm(loc*13.));}
  if(b.style.z>=0.){
    let rock=.45+.6*fbm(loc*7.)+.3*fbm(loc*73.);
    tex=vec3f(.48,.375,.29)*rock;
    if(b.style.z==1.){tex=vec3f(.56,.555,.54)*rock;specular=.86*pow(sat(dot(reflect(-b.light.xyz,n),eye)),43.);}
    if(b.style.z==2.){tex=vec3f(.67,.88,1.)*rock;}
    if(b.style.z==3.){tex*=.32;scatter+=blackbody(2.*smoothstep(.25,.61,fbm(loc*13.)));}
    if(b.style.z==4.){tex=vec3f(.71,.63,.56)*(.72+.45*fbm(vec3f(loc.x*2.,loc.y*29.,loc.z*2.)));}
  }
  let diffuse=max(0.,dot(normal,b.light.xyz)+.025);
  let wrap=select(.038,.11,giant(k)||k==15||k==2);
  let term=smoothstep(-wrap,wrap*1.4,sun);
  let grazing=mix(1.,sqrt(view),select(.11,.34,giant(k)||k==15||k==2));
  let lit=pow(diffuse,.78)*term*shadowing*mask*b.light.w*grazing;
  let ambient=(vec3f(.0075,.0097,.016)+vec3f(.056,.059,.069)*(1.-smoothstep(34.,105.,b.pole.w)))*(.32+.68*view);
  var outColor=tex*tex*(lit*vec3f(1.,.972,.924)+ambient)+specular*vec3f(1.,.88,.73)*shadowing+scatter;
  if(k==28){outColor=vec3f(.53,.72,1.2)*(1.+3.*fbm(loc*9.));}
  return outColor;
}
fn shade(n:vec3f,eye:vec3f,b:Body)->vec3f{
  let k=layer(b);
  let view=sat(dot(n,eye));
  let l=dot(n,b.light.xyz);
  let d=local(n,b);
  let lod=max(0.,log2(f32(textureDimensions(albedo).x)/(tau*max(1.,b.pole.w)*max(.13,sqrt(view)))));
  if(star(k)){
    let dist=length(b.flare.xyz-n);
    let wave=exp(-sq((dist-log(1.+b.flare.w)*.18)*9.));
    return solar(d,view,b,k,lod)+vec3f(1.,.64,.26)*b.flare.w*(.23*wave+exp(-sq(dist*4.)));
  }
  let occlusion=shadow(n,b);
  var c=material(geoUV(d),n,b,k,lod,view,l,occlusion,eye);
  c+=atmosphere(n,view,b);
  if(b.style.y>0.){
    let heat=b.style.y*mix(.25,1.65,fbm(d*17.));
    c+=blackbody(heat);
  }
  if(b.flare.w>0.){
    let dist=length(b.flare.xyz-n);
    c+=blackbody(b.flare.w*exp(-sq(dist*4.)));
  }
  return c;
}