// Additional camera positions for the offline captures. Every action is a normal input event.
const {run}=require('./driver.cjs')
const focus=process.argv.slice(2)
const wants=k=>!focus.length||focus.includes(k)
run(async({page,init,box,wait,shot,click,key,tool,pointer,drag})=>{
 const save=async label=>{await pointer.move(0,0);await wait(158);await shot('angle-'+label)}
 const scene=async (id,t)=>{await click('#scenarios');await click('#scene-'+id);await pointer.move(0,0);await wait(t);await key('Space');await wait(140)}
 const roll=async(ms)=>{await key('Space');await wait(ms);await key('Space');await wait(110)}
 const zoom=async (delta)=>{await pointer.move(930,441);await pointer.wheel(0,delta);await wait(756)}
 const around=async(x,y)=>{await drag(914,470,x,y,360,0,'right')}
 await init(false)
 if(wants('opening')){await wait(2285);await shot('angle-01-opening');await wait(520)}
 await key('Escape');await wait(690);await box()
 if(wants('birth')){
   await scene('birth',4550)
   await around(-219,134)
   await save('11-before-contact')
   await roll(1670)
   await save('12-early')
   await key('p');await save('14-early');await key('p')
   await roll(460)
   await save('12-contact')
   await key('p');await save('14-particles');await key('p')
   await tool('xray');await pointer.click(813,516)
   await roll(1440);await save('24-xray')
   await roll(1280);await save('24-later')
   await tool('hand')
   await pointer.dblclick(836,517,{delay:52});await wait(1720)
   await zoom(666)
   await pointer.move(0,0);await key('Space')
   for(let i=0;i<5;i++)await key('=')
   await wait(11200);await key('Space')
   await around(-164,125)
   await key('h');await save('13-debris-disc');await key('h')
 }
 if(wants('grazing')){
   await scene('grazing',11550)
   await around(-96,86);await zoom(100);await save('15-grazing')
 }
 if(wants('fast')){
   await scene('fast',8580)
   await zoom(464);await save('16-shattered')
   await zoom(285);await save('16-wide')
 }
 if(wants('tides')){
   await scene('tides',11050)
   await key('h');await zoom(187);await save('17-black-hole');await key('h')
 }
 if(wants('ui')){
   await scene('birth',6920)
   await around(-213,104)
   await tool('launch')
   for(const [width,height,n] of [[1280,720,20],[2560,1440,21]]){
     await page.setViewportSize({width,height})
     await wait(570);await save(n+'-ui-'+width)
   }
 }
},{release:true})