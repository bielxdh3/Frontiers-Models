import fs from 'node:fs';
export async function samples(id){
 const res=await fetch('https://opengameart.org/content/'+id);
 const html=await res.text();
 const urls=[...new Set([...html.matchAll(/href="(https?:\/\/[^"]+\/sites\/default\/files\/[^"]+\.(?:zip|ogg|wav|flac|mp3))"/gi)].map(a=>a[1]))];
 const cc=/creativecommons.org\/publicdomain\/zero/.test(html);
 console.log(id,res.status,cc,urls.map(u=>u.split('/').pop()).slice(0,22));
 return cc?urls:[]
}
for(let id of process.argv.slice(2))await samples(id)
