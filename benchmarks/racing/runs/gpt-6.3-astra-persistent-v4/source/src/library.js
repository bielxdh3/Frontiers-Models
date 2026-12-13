import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {named,shade,V} from './kit.js'

export const atlasNames=['Foliage008','DuneGrass','Spray','Needles']
export const zoneSets=['hide','rubber','alloy','road','beach','limestone','stone','curb','planks','palm','soil','pine','roof','stucco','cobble','facade','loam',...atlasNames]
export async function library(renderer,notify,types=zoneSets){
 const loader=new T.TextureLoader(),sky=new HDRLoader(),sets={},env=[]
 const anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy())
 const total=types.length*3+types.filter(k=>atlasNames.includes(k)).length+2
 let completed=0
 async function load(name){
   let layers=await Promise.all((atlasNames.includes(name)?['c','n','a','o']:['c','n','a']).map(async ext=>{
     let url=name==='loam'&&ext==='c'?'assets/maps/loam-ca.png':'assets/maps/'+name+'-'+ext+'.jpg'
     let tex=await loader.loadAsync(url)
     tex.name=url;tex.anisotropy=anisotropy;tex.wrapS=tex.wrapT=T.RepeatWrapping
     if(ext==='c')tex.colorSpace=T.SRGBColorSpace
     notify(++completed/total,url)
     return tex
   }))
   const [map,normalMap,roughnessMap]=layers
   sets[name]={map,normalMap,roughnessMap,aoMap:roughnessMap}
   if(layers[3])sets[name].alphaMap=layers[3]
 }
 async function light(name,n){
   const hdr=await sky.loadAsync('assets/sky/'+name+'.hdr')
   hdr.name=name;hdr.mapping=T.EquirectangularReflectionMapping
   hdr.wrapS=T.RepeatWrapping
   // The HDR sun disc is represented by the key directional light. Keep
   // its halo but limit the duplicated point of energy in the IBL map.
   const d=hdr.image.data,cap=T.DataUtils.toHalfFloat(n?3:12)
   for(let i=0;i<d.length;i++)if(d[i]>cap)d[i]=cap
   env[n]=hdr;notify(++completed/total,name)
 }
 await Promise.all([...types.map(load),light('cape_hill',0),light('moonlit_golf',1)])
 function pbr(name,set,color=0xffffff,roughness=1,metalness=0,strength=.7,extras={}){
   if(!sets[set])throw new Error('Missing scanned set '+set)
   const C=extras.clearcoat!==undefined?T.MeshPhysicalMaterial:T.MeshStandardMaterial
   let m=named(name,new C({...sets[set],color,roughness,metalness,normalScale:new T.Vector2(strength,strength),aoMapIntensity:.76,...extras}))
   m.userData.source=set
   return m
 }
 return {sets,env,pbr,anisotropy}
}
export function skyDome(assets,u){
  const sky=new T.Mesh(new T.SphereGeometry(1600,60,30),new T.ShaderMaterial({
    uniforms:u,side:T.BackSide,depthWrite:false,
    vertexShader:`
    varying vec3 vRay;
    void main(){
      vRay=position;
      vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position=clip.xyww;
    }`,
    fragmentShader:`
    varying vec3 vRay;
    uniform vec3 sun;
    uniform float night,azimuth;
    uniform sampler2D panorama;
    float hash(vec2 p){
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    void main(){
      vec3 d=normalize(vRay);
      float h=max(0.,d.y);
      float l=max(.0,dot(d,sun));
      float angle=atan(d.z,d.x)+azimuth;
      vec2 st=vec2(angle*.15915494+.5,asin(clamp(h,-1.,1.))*.31831+.5);
      vec3 hdr=texture2D(panorama,st).rgb;
      vec3 horizon=mix(vec3(.468,.619,.834),vec3(2.01,.893,.376),pow(l,4.));
      vec3 sky=mix(horizon,vec3(.059,.235,.58),smoothstep(.0,.56,pow(h,.72)));
      sky=mix(sky,clamp(hdr*1.75,vec3(.04,.085,.13),vec3(1.2)),.32*smoothstep(.082,.25,h));
      sky+=vec3(1.,.52,.185)*(pow(l,27.)*.62+pow(l,280.)*.72+pow(l,3200.)*2.1);
      sky+=vec3(20.,14.,8.)*smoothstep(.999932,.99995,l);
      if(night>.5){
        sky=mix(vec3(.017,.032,.071),vec3(.001,.003,.013),smoothstep(.0,.62,h));
        sky+=min(hdr*.095,vec3(.009,.016,.029))*smoothstep(.065,.21,h);
        vec2 uv=vec2(st.x,st.y*.5)*vec2(1400.,1250.);
        float star=hash(floor(uv));
        sky+=vec3(.8,.92,1.)*step(.983,star)*pow(star,42.)*(1.-smoothstep(.0,.235,length(fract(uv)-.5)))*smoothstep(.02,.52,h);
        sky+=vec3(.16,.27,.5)*(pow(l,23.)*.24+pow(l,235.)*.75+pow(l,1170.)*.53);
        sky+=vec3(4.,5.,7.)*smoothstep(.99981,.99984,l);
      }
      gl_FragColor=vec4(sky,1.);
    }`
  }))
  sky.frustumCulled=false;sky.renderOrder=100
  return sky
}
