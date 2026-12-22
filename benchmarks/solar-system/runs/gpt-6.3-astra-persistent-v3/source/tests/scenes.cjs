const {run}=require('./driver.cjs')
run(async({page,init,box,wait,shot,click,key,pointer,fps})=>{
 await init();await box()
 for(const arg of process.argv.slice(2)){
   const [name,...times]=arg.split(',')
   await click('#scenarios')
   if(name==='slow')await shot('menu')
   await click('#scene-'+name)
   await pointer.move(34,612)
   const start=Date.now()
   for(const s of times){
     await wait(Math.max(0,s*1000+start-Date.now()))
     await shot('scene-'+name+'-'+s)
     console.log('rate',await page.locator('#rate').innerText())
   }
   if(name==='tides'||name==='giant'){
     await key('p');await wait(200);await shot('scene-'+name+'-P')
     await key('p')
   }
 }
},{width:1366,height:768})