const {run}=require('./driver.cjs')
const assert=require('node:assert/strict')
run(async({page,init,box,wait,shot,key,pointer,click})=>{
 let worker=false
 page.on('worker',w=>{worker=true;console.log('Worker',w.url().split(':')[0])})
 await init();await key('Space');await box();await wait(748)
 const globe=async (name,r)=>{
    const l=await page.getByRole('button',{name,exact:true}).first().boundingBox()
    return [l.x+l.width*.5,l.y-r-3]
 }
 const earth=await globe('Earth',16),mars=await globe('Mars',10)
 console.log('centres',earth,mars)
 await pointer.click(...earth);await wait(220)
 const h=await page.locator('#brush circle').first().boundingBox()
 const x=h.x+h.width*.5,y=h.y+h.height*.5
 const dx=earth[0]-mars[0],dy=earth[1]-mars[1],scale=307/Math.hypot(dx,dy)
 await pointer.move(x,y);await pointer.down()
 await pointer.move(x+dx*scale,y+dy*scale,{steps:13})
 await wait(390)
 const hint=await page.locator('#brush').textContent()
 console.log('Aim',hint);await shot('across-aim')
 assert.match(hint,/Mars/)
 await pointer.up();await pointer.move(0,0)
 await wait(1510)
 if(!worker)throw Error('No worker started')
 await key('Space')
 const start=Date.now()
 for(const ms of [1100,3640,6350,8990,11640,14300]){
    await wait(Math.max(0,ms+start-Date.now()))
    console.log(ms,await page.locator('#rate').innerText())
    await shot('across-'+ms)
 }
 await key('p');await wait(350)
 console.log('Count',await page.locator('#readout').innerText())
 await shot('across-p')
},{release:process.env.RELEASE==='1'})