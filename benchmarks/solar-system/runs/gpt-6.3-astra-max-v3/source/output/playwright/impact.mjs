import {launch} from '../../scripts/browser.mjs'
const {p,browser,wait,skip,shot,click,key}=await launch(1440,810)
try{
 await skip();await click('enter');await wait(250);await shot('startbox')
 if(await p.locator('#skip').isVisible())await click('skip')
 console.log(await p.locator('#ui').ariaSnapshot())
 await click('scenes');await p.locator('[data-scene="3"]').click()
 for(let i=0;i<9;i++){
 await wait(i?845:290);await shot('impact'+i);console.log(i,await p.locator('#speedtxt').textContent())
 }
 await key('p');await shot('impP');console.log(await p.locator('#count').innerText())
}finally{await browser.close()}
