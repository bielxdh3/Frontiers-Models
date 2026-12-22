const {run}=require('./driver.cjs')
const fs=require('node:fs')
fs.mkdirSync('output/playwright',{recursive:true})
const focus=process.argv.slice(2)
const wants=k=>!focus.length||focus.includes(k)
run(async({page,init,box,wait,shot,click,key,tool,pointer,drag,fps})=>{
 const save=async name=>{await pointer.move(0,0);await wait(163);await shot('live-'+name)}
 const scene=async name=>{await click('#scenarios');await click('#scene-'+name);await pointer.move(0,0)}
 const pause=async()=>{await key('Space');await wait(177)}
 const zoom=async delta=>{await pointer.move(952,474);await pointer.wheel(0,delta);await wait(860)}
 const roll=async ms=>{await key('Space');await wait(ms);await pause()}
 await init();await box()
 if(wants('birth')){
   await scene('birth');await wait(4680);await pause()
   await save('11-before-contact')
   await roll(1810);await save('12-contact')
   await key('p');await save('14-particles');await key('p')
   await tool('launch')
   for(const [width,height,n] of [[1280,720,20],[2560,1440,21]]){
     await page.setViewportSize({width,height})
     await wait(545);await save(n+'-ui-'+width)
   }
   await page.setViewportSize({width:1920,height:1080})
   await wait(465)
   await tool('xray');await pointer.click(812,491)
   await roll(1090);await save('24-xray')
   await tool('hand')
   await key('h');await key('Space')
   for(let i=0;i<5;i++)await key('=')
   await wait(8200);await pause();await save('13-orbit-a')
   console.log('Orbit rate',await page.locator('#rate').textContent())
   await roll(3990);await save('13-orbit-b')
   await zoom(390);await save('13-orbit-c')
   await drag(914,474,177,-172,510,0,'right');await save('13-debris-disc')
   await key('h')
 }
 if(wants('grazing')){
   await scene('grazing');await wait(10460);await pause();await save('15-grazing')
 }
 if(wants('tides')){
   await scene('tides');await wait(11230);await pause();await key('h')
   await save('17-black-hole');await key('h')
 }
 if(wants('fast')){
   await scene('fast')
   await wait(4120)
   const perf=await fps(5800)
   await pause();await save('16-fast')
   await zoom(215);await save('16-shattered')
   await key('p');await wait(160)
   perf.readout=await page.locator('#readout').innerText()
   console.log('Fast collision',JSON.stringify(perf))
   fs.writeFileSync('output/playwright/fast-fps.json',JSON.stringify(perf,null,2))
 }
},{release:true})