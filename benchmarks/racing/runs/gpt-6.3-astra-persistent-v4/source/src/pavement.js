import * as T from 'three'
import {geometry as fromSheet} from './views.js'
import {geometry,group,shade,V} from './kit.js'
const vertex=`
attribute vec4 data;
varying vec4 vData;
varying vec3 vWorld;
varying vec3 vSlope;
`
const fragment=`
varying vec4 vData;
varying vec3 vWorld;
varying vec3 vSlope;
uniform sampler2D extraC,extraN,extraA,otherC,otherN,otherA;
uniform vec4 zones;
float stripe(float d,float halfWidth){
 float fw=clamp(fwidth(d)*.56,.0005,.16);
 return 1.-smoothstep(halfWidth-fw,halfWidth+fw,abs(d));
}
float gridMark(vec2 p){
 vec2 q=abs(p);
 return max(stripe(q.x-1.33,.06)*step(q.y,1.69),stripe(q.y-1.69,.065)*step(q.x,1.33)*step(.64,q.x));
}
vec3 rotateNormal(vec3 sampled,vec3 N){
 vec3 px=dFdx(vWorld),py=dFdy(vWorld);
 vec3 tangent=normalize(px*py.z-py*px.z);
 vec3 binormal=normalize(py*px.x-px*py.x);
 return normalize(N+(tangent*sampled.x+binormal*sampled.y));
}
`
const roadSurface=`
 vec2 rs=vData.xy;
 float w=vData.z,l=rs.x,s=rs.y,edge=abs(l)-w;
 float bend=smoothstep(.005,.022,abs(vData.w));
 float beach=(1.-smoothstep(zones.x-60.,zones.x+34.,s))+smoothstep(zones.w-85.,zones.w-26.,s);
 float town=smoothstep(zones.y-18.,zones.y+3.,s)*(1.-smoothstep(zones.z-5.,zones.z+12.,s));
 vec2 uv=rs*vec2(.188,.189);
 vec3 asphalt=texture2D(map,uv).rgb;
 vec3 alt=texture2D(map,vec2(-uv.y,uv.x)*.823).rgb;
 vec3 pattern=texture2D(map,rs*vec2(.057,.027)).rgb;
 float broad=clamp(pattern.g*35.,0.,1.);
 float blendArea=smoothstep(.17,.58,broad+.12*sin(s*.23+l));
 asphalt=mix(asphalt,alt,.16+.43*blendArea)*vec3(3.54,4.09,4.86);
 vec3 arm=texture2D(roughnessMap,uv).rgb;
 float rubber=0.;
 float rline=l-clamp(vData.w*103.,-2.7,2.7);
 for(int n=0;n<3;n++){
    float line=rline+1.79*float(n-1)+.175*sin(.022*s+1.2*float(n));
    rubber+=exp(-line*line*3.)*(.12+bend*.21);
 }
 float skid=0.;
 float groove=abs(l-.8*sin(s*.038)-vData.w*97.);
 skid+=stripe(groove-.84,.104)*smoothstep(.34,.87,sin(.099*s))*bend;
 float scar=stripe(l-.052*sin(s*.75)-.026*sin(s*2.2)-3.36,.013)*smoothstep(-.2,.52,sin(.118*s));
 asphalt*=1.-rubber-.31*skid-.57*scar;
 asphalt*=.85+.23*broad+.07*clamp(alt.r*39.,0.,1.);
 float grit=clamp(4.*asphalt.r+asphalt.g*2.7+pattern.g*10.,0.,1.);
 float outside=stripe(edge+.326,.078);
 float dash=stripe(l,.072)*(1.-smoothstep(3.53,3.64,mod(s+4.,11.9)))*(1.-town);
 float doubleLine=max(stripe(abs(l)-.125,.046),stripe(l,.025)*.3);
 dash=mix(dash,doubleLine,smoothstep(.001,.012,abs(vData.w))*(1.-beach)*(1.-town));
 float center=max(dash,outside);
 float a=s>zones.w-48.?s-zones.w:s;
 if(abs(a)<36.){
   center=outside;
   for(int i=0;i<6;i++){
     vec2 rel=vec2(l-2.35*mix(-1.,1.,mod(float(i),2.)),a+4.9*float(i));
     center=max(center,gridMark(rel));
   }
   float checker=mod(floor(l*2.7)+floor((a-10.)*2.7),2.);
   if(abs(a-10.)<.74){asphalt*=.26;center=checker;}
   center=max(center,stripe(abs(a-10.)-.845,.049));
 }
 vec3 paint=mix(vec3(.78,.783,.68),vec3(.95,.68,.177),step(0.,edge+.5)*town);
 asphalt=mix(asphalt,paint*(.63+.48*arm.r),center*clamp(.51+grit*.787,0.,1.));
 vec3 verge=texture2D(extraC,rs*.352).rgb;
 vec3 sandstone=texture2D(otherC,vWorld.xz*.31).rgb;
 float drift=beach*clamp(.5+.31*sin(.087*s)+.18*sin(.309*s)+.13*sin(.764*s),0.,1.);
 float fleck=clamp((sandstone.r-.172)*3.85,-.28,.43)+.09*(grit-.4);
 float sandMask=smoothstep(-.17,.096,edge+drift*1.38-.38+fleck)*beach;
 float gutter=smoothstep(.032,.065,edge);
 float curb=(.67+.33*smoothstep(.05,.21,bend))*(1.-beach);
 vec3 concrete=verge*(1.01+.27*arm.r);
 float kerb=stripe(edge-.231,.213)*curb*(1.-town);
 float panels=mod(floor(s/1.37),2.);
 concrete=mix(concrete,concrete*mix(vec3(.92),vec3(1.24,.145,.075),panels),kerb);
 concrete*=1.-stripe(mod(s,1.37),.012)*.34;
 concrete*=mix(.68,1.,smoothstep(.052,.18,edge));
 vec3 sand=sandstone*vec3(1.54,1.45,1.31);
 float gravel=clamp(gutter*(1.-beach)+.42*smoothstep(-.34,.01,edge+.24*fleck),0.,1.);
 vec3 base=mix(asphalt,concrete,gravel);
 base=mix(base,sand,sandMask);
 diffuseColor.rgb=base;
`
const roadNormal=`
 vec3 nr=texture2D(normalMap,uv).xyz*2.-1.;
 nr=mix(nr,texture2D(extraN,rs*.352).xyz*2.-1.,gravel);
 nr=mix(nr,texture2D(otherN,vWorld.xz*.31).xyz*2.-1.,sandMask);
 nr.xy*=vec2(.715);
 normal=normalize(tbn*nr);
`
const roadRough=`
 float roughnessFactor=clamp(arm.g*(.868-.245*rubber-.158*skid)+.06*(broad-.5),.36,.97);
 roughnessFactor=mix(roughnessFactor,texture2D(extraA,rs*.352).g,gravel);
 roughnessFactor=mix(roughnessFactor,texture2D(otherA,vWorld.xz*.31).g,sandMask);
`
const landFn=`
uniform sampler2D forestC,forestN;

vec4 triTex(sampler2D tex,vec3 p,vec3 w){
 return texture2D(tex,p.zy)*w.x+texture2D(tex,p.xz)*w.y+texture2D(tex,p.xy)*w.z;
}
`
const landSurface=`
 vec3 n=normalize(vSlope),weights=pow(abs(n),vec3(4.));
 weights/=max(.0001,dot(weights,vec3(1.)));
 vec3 p=vWorld*.211;
 vec2 uv=p.xz*1.21;
 // Distort only the macro coordinates, using the scanned rock field.
 vec3 vein=texture2D(extraC,(vWorld.xz+vWorld.y*vec2(.37,.56))*.0315).rgb;
 p+=.87*(vein-.224);
 p.y+=.075*p.z-.092*p.x;
 vec3 rock=triTex(extraC,p,weights).rgb;
 float mottling=clamp(texture2D(map,uv*.207).g*10.,0.,1.);
 vec3 q=p*.537+vec3(7.38,1.72,-1.86);
 q.xz=mat2(.862,.506,-.506,.862)*q.xz;
 rock=mix(rock,triTex(extraC,q,weights).rgb,.22+.35*mottling);
 rock=rock*(.742+1.35*vein.r);
 
 vec3 turf=texture2D(map,uv).rgb*vec3(1.36,1.76,2.04);
 float leaves=smoothstep(402.,566.,vWorld.x)+.74*smoothstep(150.,311.,vWorld.z)*smoothstep(95.,346.,vWorld.x);
 leaves=clamp(leaves,0.,.846)*(1.-vData.z);
 turf=mix(turf,texture2D(forestC,vWorld.xz*.289).rgb*vec3(1.22,1.14,1.),leaves);
 vec3 sand=texture2D(otherC,vWorld.xz*.31).rgb*vec3(1.54,1.45,1.31);
 sand=mix(sand,texture2D(otherC,uv.yx*.436).rgb*vec3(1.39,1.36,1.23),.245*mottling);
 float beach=smoothstep(.11,.92,vData.x+.21*(mottling-.4));
 float cliff=clamp(vData.y+(1.-smoothstep(.24,.78,n.y))*.94+(.55-mottling)*.13,0.,1.);
 float wet=1.-smoothstep(.08,.76,vWorld.y-.072*mottling);
 sand*=mix(vec3(1.),vec3(.52,.455,.362),wet);
 vec3 surface=mix(mix(turf,sand,beach),rock*vec3(1.454,1.626,1.764),cliff);
 surface*=.922+.16*mottling;
 surface*=mix(1.,.68+.22*mottling,smoothstep(15.,83.,vData.w));
 diffuseColor.rgb=surface;
`
const landNormal=`
 vec3 nr=texture2D(normalMap,uv).xyz*2.-1.;
 nr=mix(nr,texture2D(forestN,vWorld.xz*.289).xyz*2.-1.,leaves);
 nr=mix(nr,texture2D(otherN,vWorld.xz*.31).xyz*2.-1.,beach);
 nr.xy*=.69-.44*wet;
 vec3 smoothN=normalize(tbn*nr);
 vec3 bump=triTex(extraN,p,weights).xyz*2.-1.;
 vec3 rockN=normalize(n+vec3(bump.x*(1.-weights.x),bump.y*(1.-weights.y),bump.x*weights.x+bump.y*weights.y)*.785);
 normal=normalize(mix(smoothN,mat3(viewMatrix)*rockN,cliff));
`
const landRough=`
 float roughnessFactor=mix(texture2D(roughnessMap,uv).g,texture2D(forestC,vWorld.xz*.289).a,leaves);
 roughnessFactor=mix(roughnessFactor,texture2D(otherA,vWorld.xz*.31).g,beach);
 roughnessFactor=mix(roughnessFactor,triTex(extraA,p,weights).g,cliff);
 roughnessFactor=mix(roughnessFactor,.225,wet);
`
function material(pipe,road){
 const {w,lib}=pipe
 const set=road?'road':'soil',extra=lib.sets[road?'curb':'limestone'],other=lib.sets.beach
 const m=lib.pbr(road?'Asphalt and markings':'Stratified terrain',set,0xffffff,1,0,1)
 const r=w.r
 if(!road)m.aoMap=null
 shade(m,s=>{
  const uniforms={zones:new T.Vector4(r.z2,r.z3,r.z4,r.length),extraC:extra.map,extraN:extra.normalMap,extraA:extra.roughnessMap,otherC:other.map,otherN:other.normalMap,otherA:other.roughnessMap}
  if(!road)Object.assign(uniforms,{forestC:lib.sets.loam.map,forestN:lib.sets.loam.normalMap})
  for(let [key,value] of Object.entries(uniforms))s.uniforms[key]={value}
  s.vertexShader=vertex+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vWorld=position;vSlope=normal;vData=data;`)
  s.fragmentShader=fragment+(road?'':landFn)+s.fragmentShader.replace('#include <map_fragment>',road?roadSurface:landSurface)
   .replace('#include <normal_fragment_maps>',road?roadNormal:landNormal).replace('#include <roughnessmap_fragment>',road?roadRough:landRough)
 },road?'grid-and-verge':'triplanar-cliff')
 m.userData.cladding=!road
 return m
}
// Group triangles spatially. All tiles share positions, normals and the
// same height query. Bounding volumes allow shadow and view culling.
export function tiled(scene,g,m,name,cell,shadow=true){
 let bins=new Map(),a=g.attributes.position.array,idx=g.index.array
 for(let i=0;i<idx.length;i+=3){
   let p=idx[i]*3,k=Math.floor(a[p]/cell)+Math.floor(a[p+2]/cell)*1024
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(idx[i],idx[i+1],idx[i+2])
 }
 for(let [key,ii] of bins){
   let tile=new T.BufferGeometry()
   for(let [k,v] of Object.entries(g.attributes))tile.setAttribute(k,v)
   tile.setIndex(ii)
   let box=new T.Box3(),p=V()
   for(let i of ii)box.expandByPoint(p.fromArray(a,i*3))
   tile.boundingBox=box;tile.boundingSphere=box.getBoundingSphere(new T.Sphere())
   const o=geometry(scene,tile,m,name+' '+key)
   o.castShadow=shadow
 }
}
export function makePavement(pipe){
 const {w,scene}=pipe
 const road=fromSheet(w.road),land=fromSheet(w.terrain),uv=new Float32Array(w.road.xyz.length/3*2)
 const attr=w.road.attr
 for(let i=0;i<uv.length/2;i++){
   uv[i*2]=attr[i*4]*.188;uv[i*2+1]=attr[i*4+1]*.189
   attr[i*4+3]=w.r.at(Math.floor(i/9)).k
 }
 road.setAttribute('uv',new T.BufferAttribute(uv,2))
 let lt=new Float32Array(w.terrain.xyz.length/3*2)
 for(let i=0;i<lt.length/2;i++){
   lt[i*2]=w.terrain.xyz[i*3]*.23;lt[i*2+1]=w.terrain.xyz[i*3+2]*.23
 }
 land.setAttribute('uv',new T.BufferAttribute(lt,2))
 pipe.landMat=material(pipe,false);pipe.roadMat=material(pipe,true)
 tiled(group(scene,'Heightfield'),land,pipe.landMat,'Terrain',148)
 tiled(group(scene,'Pavement'),road,pipe.roadMat,'Ribbon',120,false)
}
