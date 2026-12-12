import {launch,shot} from './start.js'
import fs from 'node:fs'
const {browser,page:p}=await launch()
const issues=[],log=[]
p.on('pageerror',e=>issues.push(e.message))
await p.emulateMedia({reducedMotion:'reduce'})
p.setDefaultTimeout(4000)
const click=async(a,v)=>p.evaluate(([a,v])=>{
 const root=document.querySelector('dialog[open]')||document,el=root.querySelector('[data-act="'+a+'"]'+(v!=null?'[data-value="'+v+'"]':''))
 if(!el)throw Error(a+' '+v+' missing');el.click()
},[a,v])
const set=(key,value)=>p.locator('[data-key="'+key+'"]').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))},value)
const open=id=>click('open',id)
const close=async()=>{if(await p.locator('dialog').isVisible())await p.keyboard.press('Escape')}
const wait=ms=>p.waitForTimeout(ms)
await click('dismiss');await click('play');await click('select','earth');await click('local');await wait(450)
await p.mouse.click(566,473);await wait(200)
const moon=await p.locator('.inspectorHead h2').count()?await p.locator('.inspectorHead h2').innerText():null
if(moon)await click('close')
await click('reset')
for(let n=0;n<12;n++){
 try{
 await open('learn');await open('activities');await click('task',n)
 switch(n){
 case 0:await click('select','earth');break
 case 1:await open('compare');await set('ref','earth');break
 case 2:await click('select','venus');await click('tab','data');break
 case 3:await open('phase');await click('preset','full');break
 case 4:await open('speed');await click('complete');await wait(12600);break
 case 5:await open('seasons');await click('preset','equal');break
 case 6:await click('select','saturn');await click('focus');break
 case 7:await click('select','jupiter');await click('local');break
 case 8:await open('orbit');await set('lab.planet','moon');break
 case 9:await open('measure');await set('m.a','sun');await set('m.b','earth');await click('pulse');break
 case 10:await open('lab');await click('scaleTab','both');await set('lab.amount',10);break
 case 11:await open('catalog');await click('select','eris');await click('tab','sources');break
 }
 await close()
 if(await p.locator('.panel').isVisible())await click('checkTask');else await open('exercise')
 const ok=(await p.locator('dialog').innerText()).includes('✓')
 log.push([n,ok]);if(!ok)await shot(p,'learning-'+n)
 await click('stopTask')
 }catch(e){issues.push([n,e.message.slice(0,200)]);await close()}
}
const done=await p.evaluate(()=>JSON.parse(localStorage.getItem('observatory.v1')).done)
console.log({log,issues,moon,done})
fs.writeFileSync('validation/learning.json',JSON.stringify({log,issues,moon,done},null,2));await browser.close()
