import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root=path.resolve('.');
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.hdr':'application/octet-stream'};
const server=http.createServer((req,res)=>{ let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/index.html'; const fp=path.join(root,p);
  if(!fp.startsWith(root)||!fs.existsSync(fp)||fs.statSync(fp).isDirectory()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(fp)]||'application/octet-stream','Cache-Control':'no-store'}); fs.createReadStream(fp).pipe(res); });
await new Promise(r=>server.listen(0,'127.0.0.1',r)); const port=server.address().port;
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
page.on('pageerror',e=>console.log('ERR',e.message.slice(0,300)));
await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'domcontentloaded'});
await page.evaluate(()=>window.__raceReady); await page.waitForTimeout(1500);
await page.evaluate(async()=>{ await window.__race.pose('s15-cockpit'); });
await page.screenshot({path:'verification/dbg-cockpit-base.png'});
for(const matName of ['paint','paintDark','plastic','interiorMat']){
  await page.evaluate((mn)=>{
    const cars=window.__cars; const car=cars[0].car;
    car.group.traverse(o=>{ if(o.isMesh&&o.material===car.mats[mn]) o.visible=false; });
  },matName);
  await page.waitForTimeout(1200);
  await page.screenshot({path:`verification/dbg-cockpit-no-${matName}.png`});
  await page.evaluate((mn)=>{
    const cars=window.__cars; const car=cars[0].car;
    car.group.traverse(o=>{ if(o.isMesh&&o.material===car.mats[mn]) o.visible=true; });
  },matName);
}
await browser.close(); server.close(); console.log('DONE');
