const {run}=require('./driver.cjs')
const list=process.argv.slice(2)
run(async({page,init,box,empty,wait,shot,click,pointer,tool,key,drag,button})=>{
 await init()
 await box()
 await shot('tools-enter')
 await key('p');await wait(240);await shot('tools-p');await key('p')
 const W=1280,H=720,x=W*.5,y=H*.436
 const hold=async(x,y,ms)=>{await pointer.move(x,y);await pointer.down();await wait(ms);await pointer.up()}
 const toolset={
   laser:async()=>drag(x-162,y-135,340,253,1630),
   slice:async()=>drag(x-225,y+26,450,-80,590),
   bomb:async()=>hold(x-95,y-40,1110),
   material:async()=>pointer.click(x,y),
   xray:async()=>pointer.click(x,y),
   anti:async()=>pointer.click(x+80,y-30),
   heat:async()=>hold(x-129,y-58,1040),
   spin:async()=>drag(x-165,y-150,280,0,600),
   pull:async()=>drag(x-55,y-51,-167,-77,1120),
   mass:async()=>page.locator('#setting-size').click({position:{x:100,y:12}}),
   clone:async()=>drag(x,y,-379,0,750),
   ring:async()=>drag(x-50,y,445,91,600),
   swarm:async()=>drag(x-482,y-28,250,0,700),
   sculpt:async()=>{await drag(x-120,y+126,0,-236,460);await drag(x-120,y-110,236,241,660);await drag(x+116,y+130,0,-238,480)},
   nova:async()=>{
     await click('#restart');await wait(800);await tool('nova');await pointer.click(x,y)
   },
   hand:async()=>{await pointer.click(x,y);await wait(150);await drag(x,y,160,33,560)},
   gravity:async()=>click('#setting-gravity')
 }
 for(const k of list){
   if(k!=='sculpt'&&k!=='nova')await empty()
   else if(k==='sculpt'){await click('#clear');await wait(600)}
   await tool(k);await wait(165)
   await toolset[k]()
   await pointer.move(42,496)
   await wait(k==='nova'?4370:k==='laser'?50:810)
   await shot('tools-'+k)
   if(['sculpt','laser','anti','ring','nova'].includes(k)){
     await key('p');await wait(210);await shot('tools-'+k+'-p');await key('p')
   }
   if(k==='sculpt'){await click('#release');await wait(2860);await shot('tools-settle')}
 }
},{width:1280,height:720,locale:process.env.LANG_TEST||'en-US'})