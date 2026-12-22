import {chromium} from "playwright";
import fs from "node:fs";
const chrome=await chromium.launch({channel:'chrome',headless:false,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--start-maximized']});
try{
 const page=await chrome.newPage();
 await page.goto('http://127.0.0.1:5173/output/playwright/probe.html');
 const gpu=await page.evaluate(async()=>{
 const a=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'});
 if(!a)return 'no adapter';
 const d=await a.requestDevice();
 const {vendor,architecture,device,description,isFallbackAdapter}=a.info;
 return {vendor,architecture,device,description,isFallbackAdapter,limit:d.limits.maxStorageBufferBindingSize};
 });
 console.log(chrome.version(),gpu);
 for(let dir of ['inspiration','open','ui']){
 let files=fs.readdirSync('refs/'+dir);
 let cols=dir==='open'?4:dir==='ui'?1:2;
 let size=dir==='open'?12:dir==='ui'?1:6;
 for(let i=0;i<files.length;i+=size){
 const w=dir==='open'?340:dir==='ui'?1240:600,h=dir==='open'?282:dir==='ui'?720:324;
 await page.setViewportSize({width:cols*w,height:(h+24)*Math.ceil(Math.min(files.length-i,size)/cols)});
 await page.evaluate(async ({files,dir,cols,w,h})=>{
 document.body.replaceChildren();
 document.body.style.gridTemplateColumns='repeat('+cols+',1fr)';
 await Promise.all(files.map(async f=>{const el=document.createElement('div'),img=new Image();
 img.src='/refs/'+dir+'/'+f;img.style='display:block;object-fit:contain;background:black;width:'+w+'px;height:'+h+'px';el.append(img,f);document.body.append(el);await img.decode()}))
 },{files:files.slice(i,i+size),dir,cols,w,h});
 await page.screenshot({path:'output/playwright/'+dir+i+'.png'});
 }
 }
}finally{await chrome.close()}
