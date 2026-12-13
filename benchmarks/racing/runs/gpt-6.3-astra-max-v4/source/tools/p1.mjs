import {open} from './open.mjs';import {handling} from './test.mjs';
import {writeFile} from 'node:fs/promises';import {sheet,ref} from './sheet.mjs';
let stats=handling();
const {page,errors,close}=await open('map');
try{
 await page.waitForFunction(()=>window.info,null,{timeout:12000});
 await page.screenshot({path:'verification/s12-mapa.png'});
 await page.goto(page.url().replace('map','auto'));
 await page.waitForFunction(()=>window.info);
 await page.waitForTimeout(1150);await page.screenshot({path:'verification/p1.png'});
 await sheet(['verification/s12-mapa.png','verification/p1.png',ref(1)],'verification/p1-review.png',3,512,288);
 if(errors.length)throw Error(errors.join(' '));
 await writeFile('verification/p1.json',JSON.stringify(stats,null,2));
}finally{await close()}
