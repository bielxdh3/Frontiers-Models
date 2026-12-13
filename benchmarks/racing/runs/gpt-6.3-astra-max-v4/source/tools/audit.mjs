import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
export async function audit(page){
 const stats=await page.evaluate(()=>{
  const {pipe,models,scene,t,assets,town,lights,props,audio,cam}=dev.live;
  const cars=[models[0],models[6]].map(m=>{
   let triangles=0,mats=new Set(),names=[];
   m.car.traverse(o=>{if(o.name)names.push(o.name);if(o.isMesh){
    triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;mats.add(o.material.uuid)
   }});
   const wheel=m.cockpit.wheel;
   const prev=wheel.rotation.z;let state=dev.live.r.state.cars[0],s=state.steer;
   state.steer=.1;m.cockpit.update(state);let right=wheel.rotation.z;
   state.steer=-.1;m.cockpit.update(state);let left=wheel.rotation.z;
   state.steer=s;m.cockpit.update(state);
   return {name:m.car.name,triangles,materials:mats.size,hubCount:m.hubs.filter(h=>h.parent===m.car).length,
    cockpit:names.includes('cockpit')&&names.includes('steering wheel')&&names.includes('dash readout'),right,left,previousAngle:prev}
  });
  const {renderer,csm,frame,post}=pipe,ctx=renderer.getContext();
  const ext=ctx.getExtension('WEBGL_debug_renderer_info');
  const mats=new Set(),files=[],kinds={};
  let liveMeshes=0,trees=0,plants=0,version=0;
  scene.traverse(o=>{
   if(!o.isMesh)return;
   liveMeshes++;const m=o.material;
   if(m.map&&!m.map.isCanvasTexture)mats.add(m);
   if(m.userData.translucent){plants+=o.count||1;version=maxVersion(m,version)}
  });
  function maxVersion(m,n){return Math.max(m.version,n)}
  for(let m of mats){
   const source=tex=>tex&&({url:tex.image?.currentSrc?.split('/').pop(),w:tex.image?.width,h:tex.image?.height,data:!!tex.isDataTexture,canvas:!!tex.isCanvasTexture});
   if(!files.some(k=>k.name===m.name))files.push({name:m.name,map:source(m.map),normal:source(m.normalMap),arm:source(m.roughnessMap),alpha:source(m.alphaMap),anisotropy:m.map.anisotropy})
  }
  const high=dev.cfg.quality;
  const rock=scene.getObjectByName('left').material;
  const preview={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>',uniforms:{}};
  rock.onBeforeCompile(preview,renderer);
  const plantSample=props.flora.mats.leaf;
  const leaf={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>',uniforms:{}};
  plantSample.onBeforeCompile(leaf,renderer);
  for(let ob of t.obstacles)kinds[ob.kind]=(kinds[ob.kind]||0)+1;
  const districts=town.houses.map(h=>[h.s,h.style,h.tier]);
  return {
   webgl:ctx.getParameter(ctx.VERSION),gpu:ext?ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL):ctx.getParameter(ctx.RENDERER),
   viewport:[innerWidth,innerHeight],world:t.validateWorld(),liveMeshes,materials:files,cars,kinds,plantInstances:plants,
   village:{count:districts.length,tiers:new Set(districts.map(h=>h[2])).size,styles:new Set(districts.map(h=>h[1])).size},
   engine:audio.stats(),pipeline:{
    high,shadowMaps:csm.lights.map(l=>[l.shadow.map?.width,l.shadow.map?.height]),splits:csm.breaks,
    shadows:renderer.shadowMap.enabled,roadAnisotropy:scene.getObjectByName('road').material.map.anisotropy,
    deviceAnisotropy:renderer.capabilities.getMaxAnisotropy(),msaa:frame.samples,maxSamples:ctx.getParameter(ctx.MAX_SAMPLES),
    toneMapping:renderer.toneMapping,post:post.material.fragmentShader.includes('tonemapping_fragment'),
    ssao:post.material.fragmentShader.includes('float occ')&&post.material.uniforms.quality.value&&frame.depthTexture.isDepthTexture,
    triplanar:preview.fragmentShader.includes('tri(rockAlbedo')&&!!preview.uniforms.rockAlbedo,
    translucency:leaf.fragmentShader.includes('rim')&&!!plantSample.alphaMap&&plants>0,shaderPrograms:renderer.info.programs.length,
    lights:lights.beams.map(l=>l.type),environment:scene.environment.name
   }
  }
 });
 writeFileSync('verification/scene-stats.json',JSON.stringify(stats,null,2));
 console.log('scene',stats.cars,stats.pipeline,stats.village);
 for(let m of stats.cars)assert(m.triangles>=15000&&m.materials>=6&&m.hubCount===4&&m.cockpit&&m.left>0&&m.right<0,m.name);
 let p=stats.pipeline;
 assert(p.high&&p.shadows&&p.shadowMaps.length>=3&&p.shadowMaps.every(([a,b])=>a>=2048&&b>=2048));
 assert(p.ssao&&p.toneMapping===4&&p.post&&p.msaa>=2&&p.maxSamples>=2&&p.triplanar&&p.translucency);
 assert(p.roadAnisotropy>=8&&p.deviceAnisotropy>=8);
 for(let name of ['road','sand','dirt','stone','plaster','brick','roof','curb','wood','bark','cliff','leaf','blade','tire','hide','metal']){
  const m=stats.materials.find(o=>o.name===name),size=name==='road'?2048:1024;
  for(let file of [m?.map,m?.normal])assert(file?.url&&!file.data&&!file.canvas&&file.w>=size&&file.h>=size,name+' images')
 }
 assert(stats.village.count>=60&&stats.village.tiers>=2&&stats.village.styles>=5);
 for(let name of ['pine','olive','palm','cypress','grass','bush'])assert(stats.kinds[name]>0);
 assert(stats.engine.bands>=4&&!stats.world.errors.length);
 return stats
}
