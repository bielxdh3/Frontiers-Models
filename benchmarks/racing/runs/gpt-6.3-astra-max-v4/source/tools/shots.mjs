import {open} from './open.mjs';import {sheet,ref} from './sheet.mjs';import fs from 'node:fs';
export const titles='- reta-orla grid-3-4 praia-espuma falesia-mirante vila-rua bosque-luz ponte-ou-tunel disputa close-pista baixa-vila escala mapa night-coast night-village cockpit'.split(' ');
export const path=i=>'verification/s'+i+'-'+titles[i]+'.png';
export const refs=[[],[1,2],[11],[2,4],[2],[5,6,7],[8,10],[14],[9,13],[],[],[],[],[],[],[]];
export async function shots(page,ids){
 for(let i of ids){
  await page.evaluate(id=>window.dev.shot(Math.abs(id),id<0),i);
  await page.waitForTimeout(130);
  const name=i<0?'verification/hatch'+i+'.png':path(i);
  await page.screenshot({path:name});
  if(refs[i]?.length)await sheet([name,...refs[i].map(ref)],'verification/compare/s'+i+'.png',refs[i].length+1,1920,1080);
  console.log(name)
 }
}
if(process.argv[1]?.endsWith('shots.mjs')){
 const {page,errors,close}=await open('still');
 try{
  await page.waitForFunction(()=>window.dev,null,{timeout:35000});
  const ids=process.argv.slice(2).map(Number);console.log(await page.evaluate(()=>window.dev.world));
  await shots(page,ids);
  await sheet(ids.flatMap(i=>[i<0?'verification/hatch'+i+'.png':path(i),...(refs[i]||[]).map(ref)]),'verification/look.png',2,768,432);
  if(errors.length)throw Error(errors[0]);
 }finally{await close()}
}
