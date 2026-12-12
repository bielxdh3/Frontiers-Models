import * as T from 'three';
import {V,sun} from './render.js';
export function surfaces(t,assets){
 const {db,pbr}=assets;
 const road=pbr('road',.22,{normalScale:new T.Vector2(.63,.63),roughness:.81}),sand=pbr('sand',.23,{side:T.DoubleSide});
 const cliff=pbr('cliff',.11,{side:T.DoubleSide}),dirt=pbr('dirt',.24,{side:T.DoubleSide});
 const fog= 'varying vec2 route; varying vec2 profile; varying vec3 pos;\n';
 const extra={beach:{value:sand.map},dirtAlbedo:{value:dirt.map},rockAlbedo:{value:cliff.map},rockNormal:{value:cliff.normalMap},rockArm:{value:cliff.roughnessMap}};
 const common=`
 uniform sampler2D beach,rockAlbedo,dirtAlbedo,rockNormal,rockArm;
 float ramp(float a,float b,float x){return smoothstep(a,b,x);}
 float line(float x,float r){float s=max(.002,fwidth(x)*.52);return 1.-smoothstep(r-s,r+s,abs(x));}
 float zone(float x,float a,float b){return ramp(a-18.,a+10.,x)*(1.-ramp(b-10.,b+18.,x));}
 vec4 tri(sampler2D tex,vec3 x,vec3 w){return texture2D(tex,x.yz)*w.x+texture2D(tex,x.xz)*w.y+texture2D(tex,x.xy)*w.z;}
 `;
 function attach(m,name,code){
  m.customProgramCacheKey=()=>name;
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,extra);
   s.vertexShader=fog+'attribute vec2 course;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroute=uv;profile=course;pos=position;');
   s.fragmentShader=fog+common+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+code);
   if(name==='sand')s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor*=mix(.26,1.,ramp(.15,.74,pos.y));');
   if(name==='land')s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec3 rn=tri(rockNormal,pos*.13,blend).xyz*2.-1.;
 normal=normalize(normal+rock*vec3(rn.xy*.43,0.));`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,tri(rockArm,pos*.13,blend).g,rock);');
  };
 }
 const length=t.L.toFixed(4);
 attach(road,'tarmac',`
 float x=route.x,s=route.y,d=abs(x),margin=profile.x-d;
 float coast=max(1.-ramp(256.,340.,s),ramp(2830.,2960.,s));
 float town=zone(s,1124.,1770.);
 vec3 tex=texture2D(map,route*.044+vec2(.12,.74)).rgb;
 float wear=clamp(tex.r*2.5,.0,1.);
 diffuseColor.rgb*=.62+wear*.44;
 float rubber=line(d-2.45,1.45)*(.16+.1*cos(s*.05))+.13*line(d-1.78,.2)+.12*line(d-3.04,.22);
 float curving=1.8*sin(s*.068)+.74*sin(s*.15);
 float skid=(line(abs(x-curving)-.76,.064)+line(abs(x-curving-.21)-.8,.039))*smoothstep(.41,.85,sin(s*.103+1.6));
 diffuseColor.rgb*=1.-rubber-skid*.5;
 float curb=(1.-ramp(.31,.33,margin))*smoothstep(.003,.009,abs(profile.y));
 vec3 red=mix(vec3(.66,.045,.012),vec3(.76,.74,.62),step(.5,fract(s*.4)));
 diffuseColor.rgb=mix(diffuseColor.rgb,red*(.51+wear),curb);
 float paint=line(margin-.43,.066)+line(x,.048)*step(.52,fract(s/10.))*(1.-town);
 float grid=s>1500.?s-${length}:s;
 float gs=mod(-grid-4.,8.);
 float gridmark=(line(abs(d-1.85)-1.21,.05)*step(gs,1.12)+line(gs-.09,.062)*line(d-1.85,1.25))*step(-29.,grid)*step(grid,-3.);
 float stripe=line(grid,.47);
 float check=mod(floor((x+.235)/.47)+floor(grid/.47),2.);
 paint=max(paint,gridmark+stripe*check);
 diffuseColor.rgb*=1.-stripe*(1.-check)*.8;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.91,.81),clamp(paint*(.49+.58*wear),0.,.97));
 vec3 grains=texture2D(beach,pos.xz*.32).rgb;
 float edge=1.-smoothstep(.02,.48+coast*(1.+.45*sin(s*.43)),margin+tex.r*.65-grains.g*.48+.08*sin(s*4.));
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.185,.119,.054),grains,coast),edge*(1.-town)*.86);
 `);
 attach(sand,'sand',`
 vec3 macro=texture2D(map,pos.xz*.036).rgb;
 diffuseColor.rgb*=.85+.48*macro;
 diffuseColor.rgb*=mix(vec3(.325,.26,.24),vec3(1.),smoothstep(.09,.61,pos.y+.11*macro.r));
 `);
 attach(dirt,'land',`
 vec3 geo=normalize(cross(dFdx(pos),dFdy(pos)));vec3 blend=pow(abs(geo),vec3(4.));blend/=dot(blend,vec3(1.));
 float rock=max(zone(route.y,285.,1124.)*smoothstep(7.,10.,abs(route.x)),1.-smoothstep(.42,.84,abs(geo.y)));
 vec3 stone=tri(rockAlbedo,pos*.13,blend).rgb;
 vec3 macro=tri(rockAlbedo,pos*.035,blend).rgb;
 diffuseColor.rgb=mix(diffuseColor.rgb*(.66+macro*.9),stone*(.61+.77*macro),rock);
 `);
 const shore=sand.clone();shore.customProgramCacheKey=()=> 'east';
 shore.onBeforeCompile=s=>{
  sand.onBeforeCompile(s);
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   float cliffside=zone(route.y,308.,1122.);
   vec3 g=normalize(cross(dFdx(pos),dFdy(pos)));vec3 w=pow(abs(g),vec3(4.));w/=dot(w,vec3(1.));
   vec3 alt=mix(texture2D(dirtAlbedo,pos.xz*.23).rgb,tri(rockAlbedo,pos*.13,w).rgb,cliffside);
   diffuseColor.rgb=mix(diffuseColor.rgb,alt,zone(route.y,300.,2875.));
   #include <color_fragment>`)
 };
 return {road,left:dirt,right:shore,inland:pbr('dirt',.17,{side:T.DoubleSide}),cliff}
}
export function sea(scene,t,assets,rocks,clock,night){
 const rocksUV=rocks.map(r=>V(r.x,r.z,r.scale));
 const foam=assets.db['sand-n.jpg'];
 const water=new T.ShaderMaterial({uniforms:{sun:{value:sun},time:clock,night,foam:{value:foam},rocks:{value:rocksUV}},transparent:true,depthWrite:false,
 vertexShader:`varying vec3 p;
 uniform float time;
 void main(){
 p=(modelMatrix*vec4(position,1.)).xyz;
 p.y+=.13*sin(time*1.75+p.x*.89+.26*sin(p.z*.32))+.042*sin(time*2.9+p.z*.92+p.x*1.48);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`varying vec3 p;uniform float time,night;uniform vec3 sun;uniform sampler2D foam;uniform vec3 rocks[${rocks.length}];
 void main(){
 vec2 uv=p.xz;float t=time*.27;
 vec2 n1=texture2D(foam,uv*vec2(.082,.043)+vec2(t*.08,t*.038)).rg-.5;
 vec2 n2=texture2D(foam,uv*.21-vec2(t*.066,t*.032)).rg-.5;
 float wave=sin(uv.x*1.12+t*4.+.53*sin(uv.y*.31))+sin(dot(uv,vec2(1.4,.6))+t*5.)*.48;
 vec3 n=normalize(vec3(n1.x*.61+n2.x*.32+wave*.08,1.,n1.y*.58+n2.y*.45+cos(uv.y*.77+t*5.)*.06));
 vec3 v=normalize(cameraPosition-p);
 float f=pow(1.-max(dot(n,v),0.),3.9);
 float coast=21.3+1.08*cos(-p.z*.046)-.16*sin(-p.z*.045);
 float dist=p.x-coast+wave*.39+n2.x*.55;
 float depth=smoothstep(0.,19.,dist);
 float surf=1.-smoothstep(.25,1.65,abs(dist-.65+sin(t*4.+p.z*.26)*.72));
 surf+=.56*(1.-smoothstep(.05,.42,abs(dist-2.5+sin(t*5.+p.z*.53)*.5)));
 for(int i=0;i<${rocks.length};i++){
  float d=length(uv-rocks[i].xy)-rocks[i].z*(.83+.081*wave);
  surf=max(surf,1.-smoothstep(.1,1.05,abs(d+.6*n1.x+.36*sin(t*5.+p.x*3.1))));
 }
 vec3 deep=mix(vec3(.038,.455,.403),vec3(.012,.117,.2),depth);
 vec3 reflected=mix(vec3(.38,.7,.91),vec3(1.15,.68,.41),pow(max(dot(reflect(-v,n),sun),0.),7.));
 reflected=mix(reflected,vec3(.128,.176,.132),smoothstep(.45,.93,reflect(-v,n).x)*(1.-depth));
 vec3 base=mix(deep,reflected,.085+f*.57);
 float spark=pow(max(dot(reflect(-v,n),sun),0.),225.);
 float white=clamp(surf*(.69+n1.x*3.45+n2.y*3.4+.14*wave),0.,1.);
 vec3 col=mix(base,vec3(.84,1.,.98),white)*mix(vec3(1.),vec3(.07,.15,.27),night);
 col+=spark*mix(vec3(6.,3.5,2.),vec3(.62,1.05,1.81),night);
 float haze=smoothstep(115.,930.,length(cameraPosition-p));
 gl_FragColor=vec4(mix(col,mix(vec3(1.15,.828,.605),vec3(.015,.036,.087),night),haze),clamp(.48+smoothstep(.0,2.65,dist)*.52+white,.35,1.));
 }`});
 const ocean=new T.Mesh(new T.PlaneGeometry(2650,2650,360,360),water);
 ocean.rotation.x=-Math.PI/2;const p=t.at(0);ocean.position.set(p.x,0,p.z-315);ocean.name='tideline';scene.add(ocean)
}
