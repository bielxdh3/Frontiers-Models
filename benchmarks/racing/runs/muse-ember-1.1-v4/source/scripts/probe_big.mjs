import { chromium } from 'playwright';
import path from 'node:path';
import { startServer } from './serve.mjs';
const {server,port}=await startServer(path.resolve('.'));
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1920,height:1080}});
page.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,200)));
await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'domcontentloaded'});
await page.evaluate(()=>window.__raceReady);
await page.waitForTimeout(1500);
for(const pose of ['s5-vila-rua','s15-cockpit']){
  const info=await page.evaluate(async(p)=>{
    await window.__race.setQuality('high');
    await window.__race.pose(p);
    const cam=window.__race.camera();
    const st=window.__race.getState();
    return {camPos:cam.position.toArray().map(v=>+v.toFixed(1)),player:st.pos,s:st.s,lat:st.lateral,mode:window.__race.mode(),fov:cam.fov,aspect:cam.aspect};
  },pose);
  console.log(pose,JSON.stringify(info).slice(0,400));
  await page.screenshot({path:`verification/probe-big-${pose}.png`});
}
await browser.close(); server.close(); console.log('DONE');
