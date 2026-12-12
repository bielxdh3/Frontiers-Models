import sharp from 'sharp';
import fs from 'node:fs';
const dir='brief/racing-v4/refs/';
const refs=fs.readdirSync(dir).sort();
export async function sheet(files,name,n,w=384,h=216) {
 const parts=[];
 for(const [i,file] of files.entries()) parts.push({left:i%n*w,top:Math.floor(i/n)*h,input:await sharp(file).resize(w,h,{fit:'contain'}).png().toBuffer()});
 await sharp({create:{width:w*n,height:h*Math.ceil(files.length/n),channels:3,background:'#15171a'}}).composite(parts).png().toFile(name);
}
export const ref=i=>dir+refs[i-1];
if(process.argv[2]==='refs') await sheet(refs.map(x=>dir+x),'verification/targets.png',3,448,252);
