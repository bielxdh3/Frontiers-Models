import {launch} from '../../scripts/browser.mjs'
const {p,browser,m,wait,skip,shot,click,key}=await launch(1280,720)
const drag=async(x,y,u,v,t=360,n=12)=>{await m.move(x,y);await m.down();for(let i=1;i<=n;i++){await m.move(x+(u-x)*i/n,y+(v-y)*i/n);await wait(t/n)}await m.up()}
const create=async()=>{await click('clear');await click('bodies');await m.click(640,330);await wait(180)}
try{
 await skip();await click('enter');await click('skip');await wait(250);await shot('bar1280')
 await create();await shot('create')
 for(const k of ['pull','spin','ring','laser','slice','bomb','mass','heat','material','clone','gravity','anti','xray','sculpt','swarm','hole','nova','launch']){
  if(!['spin','heat','xray','mass','gravity'].includes(k))await create()
  if(k==='sculpt')await click('clear')
  await click(k)
  if(['pull','heat','bomb'].includes(k)){await m.move(611,320);await m.down();await wait(800);await m.up()}
  else if(k==='spin')await drag(572,350,690,307)
  else if(k==='clone')await drag(640,330,940,360)
  else if(k==='hole')await m.click(228,325)
  else if(k==='ring')await drag(640,332,828,355)
  else if(k==='laser'||k==='slice')await drag(571,283,697,364,580)
  else if(k==='sculpt')await drag(375,390,829,253,890,48)
  else if(k==='swarm')await drag(235,355,480,354)
  else if(k==='nova'){await wait(300);await m.click(640,360)}
  else if(k==='mass'||k==='gravity'){if(k==='mass')await m.click(640,330);let l=await p.locator('#f-'+k).boundingBox();await m.click(l.x+l.width*.21,l.y+l.height/2)}
  else await m.click(640,330)
  await wait(600);await shot('tool'+k)
 }
 await click('scenes');await p.locator('[data-scene="2"]').click()
 await wait(2100);await key('p');await wait(310);await shot('quickP');console.log(await p.locator('#count').innerText());await key('p')
 await click('replay');await wait(360);await shot('replaynow');await click('replay')
 await click('restart');await click('leave');await wait(350);await shot('left')
}finally{await browser.close()}
