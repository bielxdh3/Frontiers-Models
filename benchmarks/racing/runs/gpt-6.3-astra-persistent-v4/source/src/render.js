import * as T from 'three'
import {cull} from './lod.js'
import {CSM} from 'three/addons/csm/CSM.js'
import {skyDome} from './library.js'
import {V} from './kit.js'
const vertexShader=`
varying vec2 uv1p;
void main(){uv1p=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const common=`
varying vec2 uv1p;
uniform sampler2D colors,zBuffer,scatter;
uniform mat4 unproject;
uniform vec2 pixel;
uniform float speed,inCab,low,night;
uniform vec3 source;
uniform vec2 glowStep;
vec3 viewAt(vec2 t){
  float z=texture2D(zBuffer,t).x;
  vec4 p=unproject*vec4(t*2.-1.,z*2.-1.,1.);
  return p.xyz/p.w;
}
`
// Half resolution horizon sampling. Positions and normals come from actual
// multisample-resolved depth. RGB shares this target for the bright pass.
const occlusion=common+`
void main(){
  vec2 st=uv1p;
  vec3 p=viewAt(st);
  vec3 dx=dFdx(p),dy=dFdy(p),N=normalize(cross(dx,dy));
  float occ=0.;
  if(p.z> -95.&&length(dx)<.8&&length(dy)<.8){
    float radius=mix(.34,1.68,smoothstep(1.,18.,-p.z));
    float spread=clamp(.82*radius/(-p.z),pixel.y*3.,.18);
    float phi=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec2 dir=vec2(cos(phi),sin(phi));
    float steps=low>.5?5.:11.;
    for(int i=0;i<11;i++){
      if(float(i)>=steps)break;
      vec2 q=st+dir*spread*(float(i)+.6)/steps*vec2(pixel.x/pixel.y,1.);
      vec3 v=viewAt(q)-p;
      float len=length(v);
      occ+=max(0.,dot(N,v)-.013-.045*len)/max(.001,len)*(1.-smoothstep(.1*radius,1.4*radius,len));
      dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
    }
    occ=clamp(1.97*occ/steps,0.,.58);
  }
  vec3 c=texture2D(colors,st).rgb;
  float lum=max(c.r,max(c.b,c.g));
  gl_FragColor=vec4(min(vec3(4.),c)*smoothstep(mix(.91,.56,night),2.1,lum),occ);
}`
const soften=common+`
void main(){
  vec2 v=glowStep;
  vec4 c=texture2D(scatter,uv1p);
  vec4 n=texture2D(scatter,uv1p+v*1.35)+texture2D(scatter,uv1p-v*1.35);
  vec3 b=c.rgb*.228+n.rgb*.277;
  b+=.109*(texture2D(scatter,uv1p+v*3.33).rgb+texture2D(scatter,uv1p-v*3.33).rgb);
  gl_FragColor=vec4(b,c.a*.50+n.a*.25);
}`
const finalPass=common+`
void main(){
  vec2 v=uv1p-.5;
  float dist=-viewAt(uv1p).z;
  vec3 color=texture2D(colors,uv1p).rgb;
  float mask=smoothstep(mix(8.8,2.4,inCab),mix(14.,6.,inCab),dist);
  float blur=speed*mask*smoothstep(.12,.68,length(v));
  if(blur>.01&&low<.5){
    vec2 dir=v*.018*blur;
    vec3 sum=color;
    for(int i=1;i<=4;i++)sum+=texture2D(colors,uv1p-dir*float(i)*.25).rgb;
    color=sum*.20;
  }
  vec4 bloom=texture2D(scatter,uv1p);
  color=color*(1.-bloom.a)+bloom.rgb*mix(.116,.22,night);
  if(source.z>.0){
    vec2 a=source.xy-.5,scale=vec2(pixel.y/pixel.x,1.);
    float openSun=step(.999962,texture2D(zBuffer,source.xy).x);
    float lum=openSun*smoothstep(.62,.24,length(a))*(1.-night*.8);
    float d=length((v-a)*scale);
    vec3 flare=vec3(1.,.55,.21)*(.021/(.18+d)+.12*exp(-d*7.));
    flare+=vec3(.011,.026,.031)*(1.-smoothstep(.035,.048,length((v+.56*a)*scale)));
    flare+=vec3(.047,.021,.009)*(1.-smoothstep(.011,.016,length((v+.87*a)*scale)));
    color+=flare*lum;
  }
  color*=1.-.36*dot(v,v);
  color*=mix(vec3(1.,.997,.995),vec3(.91,.99,1.17),night);
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
class Screen {
 constructor(gpu,camera,u){
   this.gpu=gpu
   const target=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
   this.beauty=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
   this.a=target();this.b=target()
   this.draws=[0,0,0];this.vars={colors:{value:this.beauty.texture},zBuffer:{value:this.beauty.depthTexture},scatter:{value:null},unproject:{value:camera.projectionMatrixInverse},pixel:{value:new T.Vector2()},source:{value:V(0,0,-1)},night:u.night,glowStep:{value:new T.Vector2()},speed:{value:0},inCab:{value:0},low:{value:0}}
   this.passes=[occlusion,soften,finalPass].map((fragmentShader,i)=>new T.ShaderMaterial({name:['SSAO','Diffuse glow','Filmic resolve'][i],uniforms:this.vars,vertexShader,fragmentShader,depthTest:false,depthWrite:false,toneMapped:i===2}))
   this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.passes[0])
   this.quad.frustumCulled=false;this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 }
 size(w,h,low){
   this.vars.low.value=low?1:0
   this.beauty.samples=low?2:4
   this.beauty.setSize(w,h)
   const q=low?3:2
   this.a.setSize(Math.ceil(w/q),Math.ceil(h/q));this.b.setSize(this.a.width,this.a.height)
   this.vars.pixel.value.set(1/w,1/h)
 }
 draw(scene,cam,sun,speed,cockpit){
   const gpu=this.gpu,u=this.vars
   gpu.setRenderTarget(this.beauty)
   gpu.render(scene,cam)
   u.unproject.value=cam.projectionMatrixInverse
   let src=u.source.value
   src.copy(sun).multiplyScalar(100).add(cam.position).project(cam)
   src.set(src.x*.5+.5,src.y*.5+.5,cam.isPerspectiveCamera&&src.z<1&&src.x*src.x<1.&&src.y*src.y<1.?1:-1)
   u.speed.value=speed;u.inCab.value=cockpit?1:0
   const pass=(i,src,dst,x=0,y=0)=>{
     u.scatter.value=src?.texture||null
     u.glowStep.value.set(x,y)
     this.draws[i]++
     this.quad.material=this.passes[i]
     gpu.setRenderTarget(dst);gpu.render(this.quad,this.camera)
   }
   pass(0,null,this.a)
   pass(1,this.a,this.b,1.6/this.a.width,0)
   pass(1,this.b,this.a,0,1.6/this.a.height)
   pass(2,this.a,null)
 }
}
export class Pipeline {
 constructor(renderer,lib,w){
  this.gpu=renderer;this.lib=lib;this.w=w
  this.scene=new T.Scene()
  this.camera=new T.PerspectiveCamera(62,16/9,.065,2600)
  this.gpu.shadowMap.enabled=true
  this.gpu.shadowMap.type=T.PCFSoftShadowMap
  this.gpu.toneMapping=T.ACESFilmicToneMapping
  this.gpu.outputColorSpace=T.SRGBColorSpace
  this.gpu.info.autoReset=false
  this.u={sun:{value:V(0,1,0)},time:{value:0},night:{value:0},azimuth:{value:0},panorama:{value:null}}
  this.sky=skyDome(lib,this.u)
  this.fill=new T.HemisphereLight()
  this.scene.add(this.sky,this.fill)
  this.scene.fog=new T.FogExp2(0xa2bacd,.0025)
  this.screen=new Screen(renderer,this.camera,this.u)
  this.quality(false)
  this.timeOfDay(false)
 }
 install(root=this.scene){
   root.traverse(o=>{
     let mat=o.material
     if(!mat||!mat.isMeshStandardMaterial||this.registered.has(mat))return
     this.registered.add(mat)
     // Compose CSM's shader bindings with the material-specific layers.
     const previous=mat._applicationShader??mat.onBeforeCompile
     mat._applicationShader=previous
     this.csm.setupMaterial(mat)
     const csm=mat.onBeforeCompile
     mat.onBeforeCompile=function(s,r){previous.call(this,s,r);csm.call(this,s,r)}
     mat.needsUpdate=true
   })
 }
 quality(low){
   if(this.csm&&this.low===low)return
   if(this.csm){
     this.csm.lights.forEach(l=>l.shadow.dispose())
     this.csm.remove();this.csm.dispose()
   }
   this.low=low;this.registered=new Set()
   this.csm=new CSM({camera:this.camera,parent:this.scene,maxFar:low?130:250,mode:'custom',cascades:low?2:3,
      customSplitsCallback:(n,near,far,b)=>b.push(...(n===2?[28/far,1]:[20/far,80/far,1])),
      shadowMapSize:low?1024:2048,lightDirection:this.u.sun.value.clone().negate(),shadowBias:-.00012,
      lightMargin:120,lightNear:.5,lightFar:600})
   this.csm.fade=true
   for(const [i,l] of this.csm.lights.entries()){
     l.shadow.normalBias=[.018,.048,.12][i]
     l.shadow.bias=[-.00004,-.00009,-.00022][i]
   }
   this.install()
   this.size(innerWidth,innerHeight)
   if(this.night!==undefined)this.timeOfDay(this.night)
 }
 size(w,h){
   this.width=w;this.height=h
   this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
   this.csm.updateFrustums()
   const k=Math.min(devicePixelRatio,Math.max(1,1920/w))*(this.low?.68:1)
   let x=Math.round(w*k),y=Math.round(h*k)
   this.gpu.setSize(x,y,false);this.screen.size(x,y,this.low)
 }
 timeOfDay(night){
   this.night=night
   const {u,scene,fill}=this
   u.night.value=night?1:0
   const sun=u.sun.value.set(...(night?[-.54,.285,-.84]:[-.355,.166,-.927])).normalize()
   this.csm.lightDirection.copy(sun).negate()
   u.panorama.value=this.lib.env[+night]
   u.azimuth.value=(night?.05395:.10132)*Math.PI*2-Math.atan2(sun.z,sun.x)
   scene.environment=u.panorama.value
   scene.environmentRotation.y=u.azimuth.value
   scene.environmentIntensity=night?.99:1.12
   fill.color.set(night?0x8abafc:0xc0dafa)
   fill.groundColor.set(night?0x384571:0xf6c09e)
   fill.intensity=night?.195:.83
   for(let l of this.csm.lights){
     l.color.set(night?0xabcaff:0xffc482)
     l.intensity=night?.49:4.65
   }
   scene.fog.color.set(night?0x253859:0xe2dacb)
   scene.fog.density=night?.004:.00255
   this.gpu.toneMappingExposure=night?1.12:1.03
 }
 render(time,speed=0,cockpit=false,cam=this.camera){
   this.gpu.info.reset();cull(this,cam)
   this.u.time.value=time
   cam.updateMatrixWorld()
   if(cam===this.camera){
     if(this.fov!==cam.fov){this.csm.updateFrustums();this.fov=cam.fov}
     this.csm.update()
   }
   this.screen.draw(this.scene,cam,this.u.sun.value,speed,cockpit)
 }
}
