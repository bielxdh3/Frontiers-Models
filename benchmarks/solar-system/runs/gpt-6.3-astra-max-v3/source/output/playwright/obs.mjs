import {launch} from '../../scripts/browser.mjs'
const {p,browser,wait,shot,start,fly,click}=await launch(1440,810)
try{await start();await wait(2220);await shot('rise');await wait(430);await shot('rise2');await p.waitForSelector('#enter',{timeout:12500});await shot('overview')
console.log(await p.locator('#ui').ariaSnapshot())
await fly('Earth');await shot('earthview');await click('home');await wait(2700);await click('scale');await wait(1200);await shot('scale')
}finally{await browser.close()}
