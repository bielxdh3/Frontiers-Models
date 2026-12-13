import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {CSM} from 'three/addons/csm/CSM.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
export const V=(...p)=>new T.Vector3(...p),sun=V(.29,.109,-1).normalize();
export async function resources(names,onProgress){
 const hdr=new HDRLoader(),maps=new T.TextureLoader(),db={};
 let done=0;
 await Promise.all(['day.hdr','night.hdr','blade-a.jpg','leaf-a.jpg',...names.flatMap(n=>[n+'.jpg',n+'-n.jpg',n+'-arm.jpg'])].map(async file=>{
  const sky=file.endsWith('hdr'),tex=await(sky?hdr:maps).loadAsync('assets/'+file);
  if(sky)tex.mapping=T.EquirectangularReflectionMapping;
  else{
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=16;
   if(!/-arm|-n\.|-a\./.test(file))tex.colorSpace=T.SRGBColorSpace;
  }
  tex.name=file;db[file]=tex;onProgress(++done/(names.length*3+4));
 }));
 function pbr(name,scale=1,props={}){
  const get=s=>{const tex=db[name+s+'.jpg'];if(!tex)throw Error('missing '+name+s);
   if(scale===1)return tex;
   const copy=tex.clone();copy.repeat.setScalar(scale);return copy
  };
  const arm=get('-arm');
  return new T.MeshStandardMaterial({name,map:get(''),normalMap:get('-n'),roughnessMap:arm,aoMap:arm,aoMapIntensity:.7,roughness:1,...props})
 }
 return {pbr,db}
}
const vertex=`varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const filter=`varying vec2 vUv;
uniform sampler2D frame,depth,glow;
uniform vec2 pixel,lightUV;
uniform float nearZ,farZ,blur,quality,flare;
float zAt(vec2 p){return nearZ*farZ/(farZ-texture2D(depth,p).r*(farZ-nearZ));}
float sat(float a){return clamp(a,0.,1.);}
void main(){
 float z=zAt(vUv);
 vec2 radius=vUv-vec2(.5,.57);
 vec3 col=texture2D(frame,vUv).rgb;
 if(quality>.5&&z>7.&&blur>.00001){
  for(int i=1;i<=4;i++){vec2 q=vUv-radius*float(i)*blur;
   col+=zAt(q)>7.?texture2D(frame,q).rgb:texture2D(frame,vUv).rgb;}
  col*=.2;
 }
 // Hemisphere test in view space using depth gradients for the tangent plane.
 if(z<(quality>.5?62.:19.)&&quality>.1){
  float stepSize=clamp(.6*pixel.y*1000./z,.003,.045);
  float a=dot(gl_FragCoord.xy,vec2(12.9898,78.233));
  vec2 v=vec2(cos(a),sin(a));float occ=0.;
  for(int j=0;j<8;j++){
   vec2 o=v*vec2(pixel.x/pixel.y,1.)*stepSize*(.12+.11*float(j));
   float f=z-zAt(vUv+o),b=z-zAt(vUv-o);
   float grad=abs(f)<abs(b)?f:-b;
   occ+=smoothstep(.008,.15,f-grad)*(1.-smoothstep(.23,1.2,abs(f)))+smoothstep(.008,.15,b+grad)*(1.-smoothstep(.23,1.2,abs(b)));
   v=mat2(.737,-.676,.676,.737)*v;
  }
  col*=1.-.064*occ*quality*(1.-smoothstep(28.,62.,z));
 }
 vec3 bloom=vec3(0.);
 for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)bloom+=texture2D(glow,vUv+pixel*vec2(float(i),float(j))*6.).rgb;
 col+=bloom*.004;
 if(flare>0.&&zAt(lightUV)>farZ*.7){
  vec2 u=lightUV-.5;vec2 d=vUv-.5;
  col+=flare*vec3(1.,.52,.24)*(.35*exp(-9.*length(d-u))+.06*exp(-38.*length(d+u*.66))+.12*exp(-35.*length(d-u*.4)));
 }
 col*=1.-.27*dot(radius,radius);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function pipeline(scene,cam,assets){
 const renderer=new T.WebGLRenderer({powerPreference:'high-performance',preserveDrawingBuffer:false});
 document.body.prepend(renderer.domElement);renderer.setSize(innerWidth,innerHeight);
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const hemi=new T.HemisphereLight(0xb4d4ff,0xffd8c3,.62);scene.add(hemi);
 const csm=new CSM({camera:cam,parent:scene,maxFar:250,cascades:3,mode:'custom',
  customSplitsCallback:(n,near,far,breaks)=>breaks.push(20/250,80/250,1),
  shadowMapSize:2048,lightDirection:sun.clone().negate(),lightIntensity:4,shadowBias:-.0001,lightMargin:80});
 const frame=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
 const glow=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 const uniforms={frame:{value:frame.texture},depth:{value:frame.depthTexture},pixel:{value:new T.Vector2()},glow:{value:glow.texture},
  lightUV:{value:new T.Vector2()},nearZ:{value:cam.near},farZ:{value:cam.far},blur:{value:0},quality:{value:1},flare:{value:0}};
 const post=new FullScreenQuad(new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:filter,depthTest:false}));
 const bright=new FullScreenQuad(new T.ShaderMaterial({uniforms:{frame:uniforms.frame},vertexShader:vertex,fragmentShader:`
 varying vec2 vUv;uniform sampler2D frame;
 void main(){vec3 c=texture2D(frame,vUv).rgb;gl_FragColor=vec4(clamp(c-1.1,vec3(0.),vec3(4.)),1.);}`,depthTest:false}));
 const skyTex={value:null},isNight={value:0};
 let sky=new T.Mesh(new T.SphereGeometry(1,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{skyTex,isNight,sun:{value:sun}},
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
  fragmentShader:`uniform sampler2D skyTex;uniform float isNight; uniform vec3 sun;varying vec3 dir;
  void main(){
   vec3 v=normalize(dir);float t=atan(v.z,v.x)-atan(sun.z,sun.x);
   vec2 uv=vec2(fract(t/6.283185+.5996),.5+asin(clamp(v.y,.001,1.))/3.1415926);
   float d=length(v-sun);
   vec3 c=texture2D(skyTex,uv).rgb;
   vec3 a=min(c,vec3(16.))*.61*vec3(1.,.92,.98)+vec3(1.,.39,.11)*exp(-d*5.);
   vec3 b=min(c,vec3(.52))*vec3(.044,.09,.19)+vec3(.1,.23,.48)*exp(-d*11.)+vec3(2.)*(1.-smoothstep(.018,.019,d));
   gl_FragColor=vec4(mix(a,b,isNight),1.);
  }`}));
 sky.renderOrder=-100;sky.frustumCulled=false;scene.add(sky);
 function lighting(night){
  isNight.value=+night;skyTex.value=scene.environment=assets.db[night?'night.hdr':'day.hdr'];
  scene.environmentRotation.y=Math.atan2(sun.z,sun.x)-.0996*2*Math.PI;
  scene.environmentIntensity=night?.095:.64;
  scene.fog=new T.FogExp2(night?0x182943:0xffdfc3,night?.0044:.0027);
  renderer.toneMappingExposure=night?1.14:1.03;hemi.intensity=night?.21:.65;
  csm.lights.forEach((l,i)=>{l.color.set(night?0x91bcff:0xffc68b);l.intensity=night?.56:5.9;l.shadow.normalBias=[.013,.035,.085][i]});
 }
 const registered=new Set();
 function register(){
  scene.traverse(o=>{if(o.isMesh){for(let m of [].concat(o.material)){
   if(!m.isMeshStandardMaterial||registered.has(m))continue;
   const patch=m.onBeforeCompile,cache=m.customProgramCacheKey();
   csm.setupMaterial(m);
   const cs=m.onBeforeCompile;
   m.onBeforeCompile=function(shader,r){cs.call(this,shader,r);patch.call(this,shader,r)};
   m.customProgramCacheKey=()=>cache;
   registered.add(m)
  }}})
 }
 function size(high=true){
  let w=innerWidth,h=innerHeight;cam.aspect=w/h;cam.updateProjectionMatrix();
  renderer.setSize(w,h);
  for(let light of csm.lights){
   const res=high?2048:1024;
   if(light.shadow.mapSize.x!==res){
    light.shadow.mapSize.set(res,res);
    light.shadow.map?.dispose();light.shadow.map=null;light.shadow.needsUpdate=true
   }
  }
  csm.shadowMapSize=high?2048:1024;csm.updateFrustums();
  frame.setSize(Math.round(w*(high?1:.72)),Math.round(h*(high?1:.72)));
  glow.setSize(w>>3,h>>3);uniforms.pixel.value.set(1/frame.width,1/frame.height);uniforms.quality.value=high?1:.32;
 }
 function show(speed=0){
  sky.position.copy(cam.position);cam.updateMatrixWorld();
  if(Math.abs((cam.userData.oldFov??0)-cam.fov)>.3){csm.updateFrustums();cam.userData.oldFov=cam.fov}
  csm.update();renderer.setRenderTarget(frame);renderer.render(scene,cam);
  renderer.setRenderTarget(glow);bright.render(renderer);
  renderer.setRenderTarget(null);
  let u=sun.clone().multiplyScalar(500).add(cam.position).project(cam);
  uniforms.lightUV.value.set(.5+.5*u.x,.5+.5*u.y);
  uniforms.flare.value=(Math.abs(u.x)<1&&Math.abs(u.y)<1&&u.z<1)?1-isNight.value:0;
  uniforms.blur.value=speed*.000075;uniforms.farZ.value=cam.far;
  post.render(renderer)
 }
 lighting(false);size();return {renderer,register,show,lighting,size,csm,frame,post,uniforms,hemi}
}
