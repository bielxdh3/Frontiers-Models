import {launch} from '../../scripts/browser.mjs'
const {p,browser,m,wait,skip,shot,click,key}=await launch()
try{
 await skip();await click('enter');await click('skip');await click('clear');await key('Space');await click('bodies')
 await m.click(745,463)
 await p.locator('select').selectOption('4');await m.click(1445,463)
 await click('hand');await wait(250);await shot('free0')
 await m.move(1445,463);await m.down()
 for(let i=1;i<=27;i++){await m.move(1445-i*11,463);await wait(28)}
 await shot('throwing')
 await m.move(1134,463);await m.move(1120,463);await m.up();await key('Space')
 for(let j=1;j<6;j++){await wait(j===1?310:1180);await shot('free'+j)}
 await click('restart');await click('nova')
 let b=await p.getByRole('button',{name:'Sun',exact:true}).boundingBox()
 console.log('Sun at',b)
 await m.click(960,540);await wait(3500);await shot('nova-sun');await wait(1500);await shot('nova-sun2')
 await click('scenes');await p.locator('[data-scene="4"]').click();await wait(10100);await shot('lens')
}finally{await browser.close()}
