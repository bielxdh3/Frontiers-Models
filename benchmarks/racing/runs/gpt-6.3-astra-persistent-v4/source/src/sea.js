import * as T from 'three'
import {geometry,group,shade,surface,V,join} from './kit.js'
import {seed,clamp,smooth,mix} from './route.js'
import {clearance} from './ground.js'
export function boulder(p,r,h,rand,flat=1){
 const g=new T.IcosahedronGeometry(1,2),pos=g.attributes.position
 let a=rand()*6.283,rot=.43*(rand()-.5),skew=.34*rand()
 for(let i=0;i<pos.count;i++){
   let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   let scale=1+.113*Math.sin(6.4*x+z*5+a)*Math.cos(4.1*y-a)+.078*Math.cos(7*z+9*y-a)
   x=(x*scale+skew*y)*r;z*=r*scale*flat;y=h*(Math.min(y,.77+.07*x/r)*scale+.18*z/r)
   let vx=x*Math.cos(a)+z*Math.sin(a),vz=z*Math.cos(a)-x*Math.sin(a)
   pos.setXYZ(i,p.x+vx,p.y+y+rot*vx,p.z+vz)
   g.attributes.uv.setXY(i,(x+z*.51)/2.45,y/2.45+z*.163)
 }
 g.computeVertexNormals()
 return g
}
export function shorelineRocks(pipe){
 const {scene,lib,w}=pipe,r=w.r,rand=seed(r.cfg.seed+91)
 const parent=group(scene,'Intertidal rock pools'),mat=lib.pbr('Salt-eroded limestone','limestone',0xd6d6df,.99,0,1.22)
 shade(mat,s=>{
   s.vertexShader='varying float waterline;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwaterline=position.y;')
   s.fragmentShader='varying float waterline;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=mix(vec3(.28,.31,.36),vec3(1.22),smoothstep(-.07,.51,waterline));')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor*=mix(.32,1.,smoothstep(.02,.56,waterline));')
 },'tide')
 let id=0
 for(let start of [-8,38,75,132,179,218,269,316,341,398,445,463,493,531,610,719,941,1105,1241]){
   const bank=[]
   let l=11
   while(l<78&&w.ground(start,-l).y>.08)l+=.52
   let count=11+Math.floor(rand()*21)
   for(let i=0;i<count;i++){
     let s=start+(rand()-.5)*23,depth=l+rand()*10-4
     let p=w.ground(s,-depth)
     if(p.y>2.7||p.y<-4.5)continue
     const size=(.22+rand()**2*2.2)*(start>490?1.6:1)
     let obj={...p,id:'shore'+id++,kind:'rock',rigid:true,radius:size*1.47}
     if(clearance(r,obj)<3.2)continue
     w.obstacles.push(obj)
     bank.push(boulder(p,size,size*(.51+rand()*.54),rand,.64+.56*rand()))
     if(i%3===0)for(let j=0;j<8;j++){
       let q=w.ground(s+rand()*6-3,-depth+rand()*4)
       bank.push(boulder(q,.077+rand()*.24,.09+rand()*.16,rand,.76))
     }
   }
   if(bank.length)geometry(parent,join(bank),mat,'Reef '+start)
 }
 return parent
}
// Capture the real shoreline mesh and the boulders once from overhead. The
// resulting half-float height attachment is only a bathymetry query, never albedo.
function survey(pipe,rock){
 const {gpu,w,scene}=pipe
 const b=w.terrain.box
 const width=b.x1-b.x0+333,height=Math.max(b.z1-b.z0+625,(b.x1-b.x0)*2.16),x=(b.x0+b.x1)*.5,z=(b.z0+b.z1)*.5
 const camera=new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,1,260)
 camera.position.set(x,151,z);camera.up.set(0,0,-1);camera.lookAt(x,0,z);camera.layers.set(4)
 for(const obj of [rock,scene.getObjectByName('Heightfield')])obj.traverse(o=>o.layers.enable(4))
 let target=new T.WebGLRenderTarget(3072,3584,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 let m=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`varying float h;
 void main(){h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying float h;
 void main(){gl_FragColor=vec4(h,0.,0.,1.);}`})
 scene.overrideMaterial=m
 gpu.shadowMap.enabled=false
 gpu.setRenderTarget(target);gpu.render(scene,camera);gpu.setRenderTarget(null)
 gpu.shadowMap.enabled=true;scene.overrideMaterial=null;m.dispose()
 return {target,area:new T.Vector4(x,z,width,height)}
}
const waves=`
uniform float time;
float height(vec2 p){
 return .074*sin(dot(p,vec2(1.022,.338))-time*1.315+.314*sin(.46*p.y))
   +.04*sin(dot(p,vec2(1.774,-.445))-time*1.86)
   +.044*sin(dot(p,vec2(.53,.358))-time*.934)
   +.016*sin(dot(p,vec2(2.748,-2.08))-time*2.44);
}
`
const vertexShader=waves+`
varying vec3 water;
void main(){
 water=position;
 water.y=height(position.xz)+.042;
 gl_Position=projectionMatrix*viewMatrix*vec4(water,1.);
}`
const fragmentShader=waves+`
varying vec3 water;
uniform vec3 sun;
uniform vec4 area;
uniform sampler2D depthChart,panorama;
uniform float night,azimuth;
float bottom(vec2 p){
 vec2 uv=(p-area.xy)/area.zw*vec2(1.,-1.)+.5;
 if(any(greaterThan(abs(uv-.5),vec2(.5))))return -14.;
 vec4 depth=texture2D(depthChart,uv);return depth.a>.5?depth.r:-16.;
}
float randomWave(vec2 x){
 vec3 v=fract(vec3(x.xyx)*vec3(.167,.183,.124));
 v+=dot(v,v.yzx+21.471);
 return fract((v.x+v.y)*v.z);
}
float chop(vec2 t){
 vec2 p=floor(t),f=fract(t);f=f*f*(3.-2.*f);
 return mix(mix(randomWave(p),randomWave(p+vec2(1,0)),f.x),mix(randomWave(p+vec2(0,1)),randomWave(p+vec2(1)),f.x),f.y);
}
void main(){
 vec2 p=water.xz;
 vec3 view=normalize(cameraPosition-water);
 float dist=distance(water,cameraPosition);
 if(isOrthographic){view=vec3(0.,1.,0.);dist=151.;}
 float detail=1.-smoothstep(7.,130.,dist);
 vec2 drift=p+vec2(-.66,.23)*time;
 float f=chop(drift*vec2(1.7,3.2))*.42+chop(.2*p)*.5+chop(drift*8.)*.18;
 vec2 slope=vec2(height(p-vec2(.08,0))-height(p+vec2(.08,0)),height(p-vec2(0,.08))-height(p+vec2(0,.08)))*6.25;
 slope+=vec2(chop(drift*4.52)-.5,chop(drift.yx*4.87)-.5)*.174*detail;
 float farSea=smoothstep(61.,275.,dist);
 slope=mix(slope,vec2(chop(drift*.21)-.5,chop(drift.yx*.31)-.5)*.081,farSea);
 vec3 n=normalize(vec3(slope.x,1.,slope.y));
 float depth=max(0.,height(p)-bottom(p+.41*slope));
 float surfDepth=max(0.,depth+(f-.46)*.118);
 
 float fresnel=.031+.66*pow(clamp(1.-dot(view,n),0.,1.),4.8);
 vec3 refl=reflect(-view,n);
 float glint=max(0.,dot(refl,sun));
 float r=max(.004,refl.y);
 vec2 skyUV=vec2(.5+(atan(refl.z,refl.x)+azimuth)*.159155,.5+asin(min(1.,r))*.31831);
 vec3 sky=mix(vec3(.245,.402,.62),vec3(.062,.191,.35),smoothstep(.025,.57,r));
 sky=mix(sky,texture2D(panorama,skyUV).rgb,.38);
 sky+=vec3(.86,.406,.167)*pow(glint,34.);
 // Ray samples in the reflected direction approximate local cliff and
 // rock occlusion. Light-absorption length increases offshore.
 float hit=0.;
 if(dist<370.){
   for(int i=0;i<8;i++){
     float s=.57*exp2(float(i)*1.17);
     float dy=bottom(p+refl.xz*s)-s*r;
     hit=max(hit,smoothstep(-.08,.3,dy));
   }
 }
 sky=mix(sky,vec3(.127,.098,.074),hit*.84);
 vec3 sea=mix(vec3(.041,.396,.435),vec3(.008,.084,.165),1.-exp(-.336*depth));
 sea=mix(sea,vec3(.009,.069,.15),smoothstep(45.,670.,dist));
 vec3 c=mix(sea,sky,fresnel);
 c+=vec3(1.,.68,.336)*(pow(glint,840.)*9.+pow(glint,74.)*.31)*(1.-hit);
 if(night>.5)c=c*vec3(.026,.065,.137)+vec3(.25,.43,.73)*(pow(glint,580.)*4.1+pow(glint,59.)*.41)*(1.-hit);
 float foam=0.;
 if(dist<325.){
  float adj=max(max(bottom(p+vec2(.41,0)),bottom(p+vec2(-.41,0))),max(bottom(p+vec2(0,.41)),bottom(p+vec2(0,-.41))));
  float shore=1.-smoothstep(.043,.235,surfDepth);
  float curl=sin(23.*depth+time*2.4+f*3.)*.142;
  foam=smoothstep(.62,.829,f+curl+shore*.34)*shore;
  foam+=smoothstep(.43,.71,f+.09)*(1.-smoothstep(-.046,.125,water.y-adj));
  foam+=.245*(1.-smoothstep(.0,.062,surfDepth));
  foam*=.44+.47*chop(27.*p-.33*time);
 }
 foam=clamp(foam,0.,1.);
 c=mix(c,mix(vec3(1.18,1.16,1.057),vec3(.098,.142,.236),night),foam);
 c=mix(c,mix(vec3(.576,.69,.87)+vec3(.79,.335,.092)*pow(glint,7.),vec3(.018,.034,.073),night),smoothstep(230.,1650.,dist));
 float alpha=max(foam,mix(.028,.985,1.-exp(-depth*1.35))+fresnel*.32*smoothstep(.01,.17,depth));
 gl_FragColor=vec4(c,smoothstep(.005,.083,surfDepth)*clamp(alpha,0.,1.));
}`
export function ocean(pipe){
 let rocks=shorelineRocks(pipe)
 const {area,target}=survey(pipe,rocks)
 const mat=new T.ShaderMaterial({name:'Channel · surf and reflection',vertexShader,fragmentShader,transparent:true,depthWrite:true,
  uniforms:{...pipe.u,depthChart:{value:target.texture},area:{value:area}}})
 const {w,scene}=pipe,b=w.terrain.box,z0=(b.z1+b.z0)*.5,x0=w.r.pose(170,-37).x
 function point(t,h,detail){
   let a=t*2-1
   return a*h+Math.sign(a)*Math.pow(Math.abs(a),detail)*(2700-h)
 }
 let geo=surface(268,572,(u,v)=>[x0+point(u,103,8),0,z0+point(v,761,9)],true)
 const water=geometry(scene,geo,mat,'Sea')
 water.renderOrder=-2
 pipe.sea={water,rocks,target}
}
