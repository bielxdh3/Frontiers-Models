import {samples} from './samples.mjs';import fs from 'node:fs';
const list={};
for(let [id,keep] of Object.entries({'racing-car-engine-sound-loops':6,'car-sound-effects-pack-low-quality':1,'beach-ocean-waves':1,'crash-collision':1,'wind-hit-time-morph':1})){
 const urls=await samples(id);
 for(let url of urls.slice(0,keep)){
  let name=url.split('/').pop(),r=await fetch(url);if(!r.ok)throw Error(r.status);
  fs.writeFileSync('tools/'+name,Buffer.from(await r.arrayBuffer()));list[name]={id,url}
 }
}
fs.writeFileSync('tools/oga.json',JSON.stringify(list,null,2));
