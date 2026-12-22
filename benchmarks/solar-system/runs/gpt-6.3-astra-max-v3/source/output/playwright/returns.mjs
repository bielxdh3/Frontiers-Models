import {launch} from '../../scripts/browser.mjs'
const {p,browser,wait,skip,shot,click,key,m}=await launch(1600,900)
try{
 await skip();await click('enter');await click('skip')
 for(let [i,ts] of [[3,[3400,4700,8500,15000,22000,32000]],[2,[2900,4100,9000]]]){
  await click('scenes');await p.locator('[data-scene="'+i+'"]').click()
  const start=Date.now()
  for(let t of ts){
   await wait(Math.max(50,t-Date.now()+start));await shot('return'+i+'-'+t)
   console.log(await p.locator('#speedtxt').innerText())
   if(t===4700||t===15000||t===2900||t===4100){
    await key('p');await wait(210);console.log(await p.locator('#count').innerText());await key('p')
   }
   if(t===8500||t===4100){
    const slider=await p.locator('#speed').boundingBox()
    await m.click(slider.x+.6*slider.width,slider.y+2);await m.move(300,710)
   }
  }
 }
}finally{await browser.close()}
