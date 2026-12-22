const {chromium}=require('playwright')
const fs=require('node:fs')
const output='output/playwright/'
fs.mkdirSync(output,{recursive:true})
async function run(scenario,{width=1920,height=1080,locale='en-US',port=5173,recordVideo,offline=false,release=process.env.RELEASE==='1'}={}){
  const browser=await chromium.launch({channel:'chrome',headless:false,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  const context=await browser.newContext({viewport:{width,height},locale,recordVideo})
  const page=await context.newPage()
  const url=release?require('node:url').pathToFileURL(require('node:path').resolve('dist/index.html')).href:'http://localhost:'+port+'/'
  const errors=[]
  const fail=e=>{errors.push(String(e));console.error(e)}
  page.on('console',m=>{if(m.type()==='error')fail(m.text());else if(m.type()==='warning')console.log(m.text())})
  page.on('pageerror',fail)
  page.on('request',request=>{if(!request.url().startsWith(url)&&!request.url().startsWith('data:')&&!request.url().startsWith('blob:'))fail(request.url())})
  const wait=ms=>page.waitForTimeout(ms)
  const safe=async fn=>{
    if(errors.length)throw Error(errors[0])
    return await fn()
  }
  const shot=(file,final=false)=>safe(async()=>{
    await page.screenshot({path:(final?'verification/':output)+file+'.png'})
    console.log((Date.now()-started)/1000,file)
  })
  const click=sel=>safe(()=>page.locator(sel).click({timeout:3800}))
  const key=k=>page.keyboard.press(k)
  const button=word=>safe(async()=>{
    const el=page.getByRole('button',{name:word,exact:true}).first()
    await el.waitFor({state:'visible',timeout:5000})
    // Orbital labels move on every animation frame.
    const r=await el.boundingBox()
    await page.mouse.click(r.x+r.width*.5,r.y+r.height*.5)
  })
  const pointer=page.mouse
  const tool=name=>click('#tool-'+name)
  const drag=async (x,y,dx,dy,ms=500,waitEnd=0,button='left')=>{
    await pointer.move(x,y)
    await pointer.down({button})
    const n=Math.max(3,Math.round(ms/19)),start=Date.now()
    for(let i=1;i<=n;i++){
      await pointer.move(x+dx*i/n,y+dy*i/n)
      const pause=ms*i/n-(Date.now()-start)
      if(pause>2)await wait(pause)
    }
    if(waitEnd)await wait(waitEnd)
    await pointer.up({button})
  }
  const init=async(skip=true)=>{
    if(release)await context.setOffline(true)
    await page.goto(url)
    await page.locator('#load.done').waitFor({timeout:15000})
    if(offline)await context.setOffline(true)
    if(skip){await wait(520);await key('Escape');await wait(650)}
  }
  const box=async()=>{
    await click('#enter')
    if(await page.locator('#skip').isVisible())await click('#skip')
    await wait(470)
  }
  const empty=async()=>{
    await click('#clear')
    await wait(250)
    await tool('bodies')
    await pointer.click(width*.5,height*.46)
    await wait(1900)
  }
  const fps=duration=>page.evaluate(duration=>new Promise(resolve=>{
    const t=performance.now(),samples=[]
    let prev=t
    function loop(now){
      if(now<=prev)return requestAnimationFrame(loop)
      samples.push(now-prev);prev=now
      if(now-t>=duration){
        const s=samples.sort((a,b)=>a-b)
        return resolve({n:s.length,fps:1000*s.length/(now-t),p95:s[Math.floor(s.length*.95)],max:s.at(-1)})
      }
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  }),duration)
  const started=Date.now()
  try{
    await scenario({page,context,wait,shot,click,key,button,pointer,tool,drag,init,box,empty,fps,errors})
    if(errors.length)throw Error(errors[0])
  }catch(e){
    await page.screenshot({path:output+'last-error.png'}).catch(()=>{})
    console.error(e);process.exitCode=1
  }finally{
    await context.close();await browser.close()
    if(recordVideo)console.log(await page.video().path())
  }
}
module.exports={run}