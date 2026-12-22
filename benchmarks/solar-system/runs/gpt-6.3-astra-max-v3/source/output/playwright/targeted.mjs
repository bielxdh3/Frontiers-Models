import {launch} from '../../scripts/browser.mjs'
const {p,browser,m,wait,skip,shot,click,key}=await launch(1440,810)
try{
 await skip();await click('enter');await click('skip')
 for(let [i,ts] of [[4,[6800,9800,12400,15200,19800]],[7,[1300,4600]],[2,[3150,4460]],[3,[3100,4090,6500,14400]]]){
  await click('scenes');await p.locator('[data-scene="'+i+'"]').click();const start=Date.now()
  for(let t of ts){await wait(Math.max(50,t-Date.now()+start));await shot('fix'+i+'-'+t)}
 }
}finally{await browser.close()}
