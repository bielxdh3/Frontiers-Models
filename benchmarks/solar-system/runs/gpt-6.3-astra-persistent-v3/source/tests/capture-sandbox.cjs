const {run}=require('./driver.cjs')
const fs=require('node:fs')
fs.mkdirSync('verification',{recursive:true})
const focus=process.argv.slice(2)
const wants=k=>!focus.length||focus.includes(k)
run(async({page,init,box,empty,wait,shot,click,key,tool,pointer,drag,button,fps})=>{
 const clean=async()=>{await pointer.move(0,0);await wait(148)}
 const save=async label=>{await clean();await shot(label,true)}
 const scene=async id=>{await click('#scenarios');await click('#scene-'+id);await pointer.move(0,0)}
 const pause=async()=>{await key('Space');await wait(120)}
 await init();await box()
 if(wants('intro')){
   await wait(740);await save('10-sandbox')
   await empty()
   await tool('hand');await key('h');await save('19-empty-space');await key('h')
   await tool('laser')
   await pointer.move(678,259);await pointer.down()
   for(let i=1;i<=77;i++){
     await pointer.move(678+6.81*i,259+5.06*i)
     await wait(14)
   }
   await shot('18-laser',true)
   await pointer.up()
 }
 if(wants('sculpt')){
   await click('#clear');await tool('sculpt');await wait(640)
   for(let i=0;i<=145;i++){
     const t=i*2*Math.PI/145
     const x=924+16.4*16*Math.sin(t)**3
     const y=430-16.4*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))
     await pointer.move(x,y)
     if(!i)await pointer.down()
   }
   await pointer.up();await wait(280);await save('22-sculpt')
   await click('#release');await wait(1350)
 }
 if(wants('nova')){
   await click('#restart');await wait(600);await tool('nova')
   await pointer.click(960,471);await pointer.move(0,0)
   await wait(7420);await save('23-supernova')
 }
 if(wants('birth')){
   await scene('birth')
   await wait(5010);await pause()
   await save('11-before-contact')
   await key('Space');await wait(1720);await pause()
   await save('12-contact')
   await key('p');await wait(190);await save('14-particles')
   await key('p')
   await tool('xray');await pointer.click(856,540);await wait(300)
   await save('24-xray')
   await tool('hand')
   await pointer.move(0,0);await key('Space')
   for(let i=0;i<5;i++)await key('=')
   await wait(12800)
   await pause()
   console.log('Disc rate',await page.locator('#rate').innerText())
   await pointer.wheel(0,581);await wait(1050)
   await drag(903,404,-47,-97,320,0,'right')
   await key('h');await save('13-debris-disc');await key('h')
 }
 if(wants('grazing')){
   await scene('grazing')
   await wait(9710);await pause();await save('15-grazing')
 }
 if(wants('fast')){
   await scene('fast')
   await wait(4160)
   const perf=await fps(5800)
   await pause();await save('16-shattered')
   await key('p');await wait(150)
   perf.readout=await page.locator('#readout').innerText()
   console.log('Fast collision',JSON.stringify(perf))
   fs.writeFileSync('output/playwright/fast-fps.json',JSON.stringify(perf,null,2))
   await key('p')
 }
 if(wants('tides')){
   await scene('tides')
   await wait(12450);await pause();await key('h')
   await save('17-black-hole')
   await key('h')
 }
 if(wants('ui')){
   await scene('birth');await wait(6480);await pause()
   await tool('launch')
   for(const [width,height,n] of [[1280,720,20],[2560,1440,21]]){
     await page.setViewportSize({width,height})
     await wait(520);await save(n+'-ui-'+width)
   }
 }
},{release:true})