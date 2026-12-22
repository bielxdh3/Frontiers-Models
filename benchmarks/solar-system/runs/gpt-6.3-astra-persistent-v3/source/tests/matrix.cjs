const {run}=require('./driver.cjs'),fs=require('node:fs')
const trials=process.argv.slice(2)
const result={}
run(async({page,init,box,wait,shot,click,key,pointer,tool,drag})=>{
 await init();await box()
 const x=640,y=315
 const hold=async(x,y,ms)=>{await pointer.move(x,y);await pointer.down();await wait(ms);await pointer.up()}
 for(const type of trials){
  const sheet=result[type]={}
  for(const id of ['hand','launch','pull','spin','bodies','swarm','ring','sculpt','laser','slice','bomb','hole','mass','heat','material','clone','gravity','nova','anti','xray']){
    await click('#clear');await tool('bodies')
    const keyName=type==='fragment'?'earth':type
    await page.locator('#setting-key').selectOption(keyName)
    await pointer.click(x,y)
    await wait(1590)
    let px=x,py=y
    if(type==='fragment'){
      await tool('slice')
      await drag(x-210,y,420,6,180)
      await wait(870)
      py=y-124
    }
    await tool(id)
    if(id==='bodies'){
      await page.locator('#setting-key').selectOption('vesta')
      await pointer.click(265,y)
    }else if(id==='hand')await drag(px,py,-98,15,350,188)
    else if(id==='launch'||id==='material'||id==='xray'||id==='nova')await pointer.click(px,py)
    else if(id==='bomb'||id==='heat')await hold(px+47,py,420)
    else if(id==='laser'||id==='slice')await drag(px-191,py-19,311,61,620)
    else if(id==='mass')await page.locator('#setting-mass').click({position:{x:80,y:12}})
    else if(id==='gravity')await click('#setting-gravity')
    else if(id==='ring')await drag(px,py,435,34,230)
    else if(id==='clone'||id==='pull')await drag(px,py,-365,-28,380)
    else if(id==='spin')await drag(px-105,py-44,204,37,350)
    else if(id==='sculpt'){await drag(x-426,y-66,124,135,255);await click('#release')}
    else if(id==='swarm')await drag(px-401,py,229,20,274)
    else if(id==='hole')await pointer.click(240,y)
    else if(id==='anti')await pointer.click(px-121,py)
    await pointer.move(21,508)
    await wait(362)
    const notice=await page.locator('#notice').isVisible()?await page.locator('#notice').innerText():''
    if(['hand','pull','bodies','ring','laser','clone','gravity','xray','heat','anti','slice'].includes(id))await shot('matrix-'+type+'-'+id)
    await key('p')
    await wait(103)
    sheet[id]={readout:await page.locator('#readout').innerText(),notice}
    console.log(type,id,JSON.stringify(sheet[id]))
    await key('p')
    fs.writeFileSync('output/playwright/matrix.json',JSON.stringify(result,null,2))
  }
 }
},{width:1280,height:720})