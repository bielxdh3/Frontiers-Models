import {launch} from '../../scripts/browser.mjs'
const {p,browser,wait,skip,shot,click,key,m}=await launch(1920,1080)
try{
 await skip();await click('enter');await click('skip');await click('clear');await click('hole')
 const l=await p.locator('#f-holeMass').boundingBox()
 await m.click(l.x+l.width*.315,l.y+l.height/2)
 await m.click(878,514)
 await click('bodies')
 await p.locator('[data-field="orbit"][data-value="1"]').click()
 await m.click(1305,514);await click('hand');await m.click(1520,751)
 await m.move(520,330);await m.down({button:'right'});await m.move(520,520,{steps:15});await m.up({button:'right'})
 await m.wheel(0,188)
 let start=Date.now()
 for(let t of [900,3500,6300,9100,14000,22400,31000]){
  await wait(Math.max(200,t-Date.now()+start));await shot('spin'+t)
  console.log(await p.locator('#speedtxt').textContent())
 }
}finally{await browser.close()}
