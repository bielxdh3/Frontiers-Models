const {run}=require('./driver.cjs')
async function throwWorld({init,box,empty,page,shot,wait,tool,key,pointer,click,drag},record=false){
 const save=id=>record?Promise.resolve():shot('throw-'+id)
 await init()
 await box()
 await empty()
 await pointer.move(970,452)
 await key('Space')
 await pointer.wheel(0,691)
 await wait(730)
 await click('#setting-key')
 await key('m')
 await key('a')
 await key('Enter')
 await wait(250)
 console.log('Chosen',await page.locator('#setting-key').inputValue())
 await pointer.click(405,432)
 await pointer.move(170,700)
 await save('start')
 await wait(520)
 await tool('hand')
 await pointer.move(405,432)
 await pointer.down()
 await pointer.move(440,436,{steps:5})
 await wait(300)
 await save('aim')
 for(let i=0;i<42;i++){
   await pointer.move(441+i*4.45,436+i*.376)
   await wait(10)
 }
 await pointer.up()
 await wait(190)
 await save('placed')
 await pointer.move(135,657)
 await key('Space')
 const timestamp=Date.now()
 for(const t of [1.5,3.1,5.2,7.2,9.4,12]){
   await wait(Math.max(1,t*1000+timestamp-Date.now()))
   await save(t)
 }
 if(record){
   await drag(744,370,-63,-165,1200,0,'right')
   await pointer.wheel(0,214)
   await wait(2800)
   await key('p');await wait(970);await key('p');await wait(1910)
 }
}
if(require.main===module)run(ctx=>throwWorld(ctx))
module.exports={throwWorld}