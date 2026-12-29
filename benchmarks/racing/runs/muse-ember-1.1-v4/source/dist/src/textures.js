import * as THREE from 'three';
const cache = new Map();
export function tex(url, {srgb=true, repeat=null, aniso=8}={}){
  const key=url+'|'+(repeat?repeat.join(','):'')+'|'+aniso;
  if(cache.has(key)) return cache.get(key);
  const t=new THREE.TextureLoader().load(url);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  if(srgb) t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=aniso;
  if(repeat) t.repeat.set(repeat[0],repeat[1]);
  cache.set(key,t); return t;
}
export function pbrSet(slug, res, opts={}){
  const base=`assets/textures/${slug}`;
  const load=(map,sz)=>{ const t=tex(`${base}_${map}_${sz}.jpg`,{srgb:map==='Diffuse',aniso:opts.aniso??8}); return t; };
  const map=load('Diffuse',res), normalMap=load('nor_dx',res), roughnessMap=load('Rough',res), aoMap=load('AO',res);
  return { map, Diffuse:map, normalMap, nor_dx:normalMap, roughnessMap, Rough:roughnessMap, aoMap, AO:aoMap };
}
export function stdMat(slug,res,{color=0xffffff,roughness=1,metalness=0,repeat=null,aniso=8,normalScale=0.8}={}){
  const s=pbrSet(slug,res,{aniso});
  for(const t of [s.map,s.normalMap,s.roughnessMap,s.aoMap]) if(repeat){ t.repeat.set(repeat[0],repeat[1]); }
  return new THREE.MeshStandardMaterial({map:s.map, normalMap:s.normalMap, roughnessMap:s.roughnessMap, aoMap:s.aoMap,
    color, roughness, metalness, normalScale:new THREE.Vector2(normalScale,normalScale)});
}
export function maxAniso(renderer){ return Math.min(16, renderer.capabilities.getMaxAnisotropy()); }
