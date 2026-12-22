import {launch} from '../../scripts/browser.mjs'
const {p,browser,m,wait,skip,shot,click}=await launch(1920,1080)
try{
 await skip();await click('enter');await click('skip')
 for(const tool of ['slice','bomb']){
  await click('clear');await click('bodies');await m.click(948,444);await wait(270);await click(tool)
  if(tool==='slice'){
   await m.move(842,378);await m.down();await m.move(1060,505,{steps:34});await m.up()
  }else{await m.move(953,428);await m.down();await wait(1420);await m.up()}
  await wait(1650);await shot(tool+'effect')
  await wait(1650);await shot(tool+'late')
 }
}finally{await browser.close()}
