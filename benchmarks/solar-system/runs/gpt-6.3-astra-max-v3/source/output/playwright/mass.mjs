import {launch} from '../../scripts/browser.mjs'
const {p,browser,start,shot,wait}=await launch(1280,720)
try{await start();await wait(460);await shot('matterinit')}finally{await browser.close()}
