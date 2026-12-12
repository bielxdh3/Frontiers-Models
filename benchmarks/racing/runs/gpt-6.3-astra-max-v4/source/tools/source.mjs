import fs from 'node:fs';import {createHash} from 'node:crypto';
const headers={'User-Agent':'PortoLume/1.0 (non-commercial local benchmark)'};
const sources=fs.existsSync('tools/ph.json')?JSON.parse(fs.readFileSync('tools/ph.json')):{};
async function file(name,id,info){
 let path='assets/'+name;
 if(!fs.existsSync(path)){
 const r=await fetch(info.url,{headers});
 if(!r.ok)throw Error(info.url+' '+r.status);
 const b=Buffer.from(await r.arrayBuffer());
 if(createHash('md5').update(b).digest('hex')!==info.md5)throw Error('checksum '+name);
 fs.writeFileSync(path,b);
 }
 sources[name]={id,url:info.url,md5:info.md5};
 console.log(name,info.size);
}
async function pack(spec){
 const [alias,id,size='1k']=spec.split(':');
 const data=await (await fetch('https://api.polyhaven.com/files/'+id,{headers})).json();
 if(data.hdri)await file(alias+'.hdr',id,data.hdri[size].hdr);
 else for(let [kind,suffix] of [['Diffuse',''],['nor_gl','-n'],['arm','-arm']]){
  const info=data[kind]?.[size]?.jpg;
  if(!info)throw Error(id+' '+kind);
  await file(alias+suffix+'.jpg',id,info);
 }
}
const todo=process.argv.slice(2);
await Promise.all([0,1,2].map(async()=>{while(todo.length){let spec=todo.shift();try{await pack(spec)}catch(e){console.error(spec,e);process.exitCode=1}}}));
fs.writeFileSync('tools/ph.json',JSON.stringify(sources,null,2));
