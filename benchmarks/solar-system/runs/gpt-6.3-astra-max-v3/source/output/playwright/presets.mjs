import {launch} from '../../scripts/browser.mjs'
const {p,browser,wait,skip,shot,click,key}=await launch(1280,720)
try{
 await skip();await click('enter');await click('skip')
 for(let [i,ts] of [[4,[1750,3500,5100,7200,9500]],[1,[2400,4450]],[2,[3500,5000]],[3,[13300,21600]],[5,[2500]],[6,[2900]],[7,[3600]],[8,[3300]],[9,[3000]],[10,[700]],[11,[700]],[0,[5900]]]){
  await click('scenes');await p.locator('[data-scene="'+i+'"]').click();const start=Date.now()
  for(let t of ts){await wait(Math.max(50,t-Date.now()+start));await shot('s'+i+'-'+t);console.log(await p.locator('#speedtxt').innerText())}
 }
}finally{await browser.close()}
