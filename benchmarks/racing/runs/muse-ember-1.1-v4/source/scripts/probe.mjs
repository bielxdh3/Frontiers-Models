import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve('.');
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.hdr':'application/octet-stream','.css':'text/css','.md':'text/plain'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/index.html';
  const fp=path.join(root,p);
  if(!fp.startsWith(root)||!fs.existsSync(fp)||fs.statSync(fp).isDirectory()){res.writeHead(404);res.end('nf');return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(fp)]||'application/octet-stream','Cache-Control':'no-store'});
  fs.createReadStream(fp).pipe(res);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port=server.address().port;
console.log('server',port);
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
page.on('console',m=>console.log('CONSOLE',m.type(),m.text().slice(0,300)));
page.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,500)));
page.on('requestfailed',r=>console.log('REQFAIL',r.url().slice(0,160),r.failure()?.errorText));
await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:60000});
await page.evaluate(()=>window.__raceReady).catch(e=>console.log('ready err',e.message));
await page.waitForTimeout(2500);
const st=await page.evaluate(()=>{ try{ return {state:window.__race.getState(), statsCars:window.__race.stats().cars, mode:window.__race.mode()}; }catch(e){ return {err:String(e), stack:e.stack}; } });
console.log('STATE',JSON.stringify(st,null,1).slice(0,2500));
await page.screenshot({path:'verification/probe-menu.png'});
const poses=process.argv[2]?process.argv[2].split(','):['s2-grid-3-4','s1-reta-orla'];
for(const pose of poses){
  const t0=Date.now();
  const r=await page.evaluate(async(p)=>{ return await window.__race.pose(p); },pose).catch(e=>({err:String(e)}));
  console.log('pose',pose,Date.now()-t0,'ms',JSON.stringify(r).slice(0,200));
  await page.screenshot({path:`verification/probe-${pose}.png`});
}
await browser.close(); server.close();
console.log('DONE');
