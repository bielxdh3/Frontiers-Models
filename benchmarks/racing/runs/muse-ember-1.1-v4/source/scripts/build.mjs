import fs from 'node:fs';
import path from 'node:path';
const root=new URL('..',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1');
const dist=path.join(root,'dist');
fs.rmSync(dist,{recursive:true,force:true});
fs.mkdirSync(dist,{recursive:true});
const copy=(rel)=>{
  const src=path.join(root,rel), dst=path.join(dist,rel);
  fs.mkdirSync(path.dirname(dst),{recursive:true});
  fs.cpSync(src,dst,{recursive:true});
};
for(const f of ['index.html','track.json','src','vendor','assets']) copy(f);
// remove any refs accidentally (never copied)
console.log('built dist ->',dist);
