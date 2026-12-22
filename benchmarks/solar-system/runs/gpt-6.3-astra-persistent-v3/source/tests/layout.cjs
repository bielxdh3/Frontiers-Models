const {run}=require('./driver.cjs')
const fs=require('node:fs')
const evidence=[]
const keys=['hand','launch','pull','spin','bodies','swarm','ring','sculpt','laser','slice','bomb','hole','mass','heat','material','clone','gravity','nova','anti','xray']
const sizes=[[1280,720],[1920,1080],[2560,1440]]
async function check(lang){
 await run(async({page,init,box,wait,tool,key,click})=>{
  await init()
  await box()
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});await wait(300)
    const issues=[]
    await key('p')
    for(const id of keys){
      await tool(id)
      const errors=await page.evaluate(()=>{
        const rects=['home','corner','clock','dock','popup','panel','guide','readout'].map(id=>document.getElementById(id)).filter(el=>el&&!el.hidden).map(el=>({id:el.id,r:el.getBoundingClientRect()}))
        const bad=[]
        for(const [i,{id,r:a}] of rects.entries()){
          if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)bad.push(id+' outside')
          for(const {id:k,r:b} of rects.slice(i+1)){
            if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)bad.push(id+' intersects '+k)
          }
        }
        for(const el of document.querySelectorAll('button,.setting label,.setting output,#rate')){
          if(el.offsetWidth&&el.scrollWidth>el.clientWidth+2)bad.push((el.id||el.textContent)+' text overflows')
        }
        const bar=[...document.querySelectorAll('#dock button')].map(el=>el.getBoundingClientRect().top)
        if(new Set(bar).size!==1||bar.length!==20)bad.push('hotbar')
        return bad
      })
      if(errors.length)issues.push([id,errors])
    }
    await key('p')
    evidence.push({lang,width,height,panels:keys.length,issues})
    console.log(lang,width,height,issues.length,JSON.stringify(issues.slice(0,2)))
  }
 },{locale:lang,width:1280,height:720})
}
;(async()=>{
 for(const l of ['en-US','pt-BR'])await check(l)
 fs.writeFileSync('output/playwright/layout.json',JSON.stringify(evidence,null,2))
 if(evidence.some(e=>e.issues.length))process.exitCode=1
})()