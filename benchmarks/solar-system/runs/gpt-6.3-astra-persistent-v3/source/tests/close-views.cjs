const {run}=require('./driver.cjs')
run(async({init,button,pointer,key,shot,wait,drag,click})=>{
 await init();await key('Space')
 const fly=async name=>{await button(name);await pointer.move(0,0);await wait(3820);await key('h')}
 const home=async()=>{await key('h');await key('Home');await wait(2600)}
 const zoom=async amount=>{await pointer.wheel(0,amount);await wait(1380)}
 await fly('Sun');await zoom(-149);await shot('refined-03-sun-close')
 await home();await fly('Saturn')
 await zoom(-732);await shot('refined-07-inside-rings')
 await zoom(57);await shot('refined-ring-band')
 await key('Space');await wait(785);await shot('refined-ring-flying');await key('Space')
 await home();await fly('Enceladus')
 await zoom(-50);await shot('refined-26-enceladus')
 await drag(821,443,-162,0,587);await wait(323)
 await shot('refined-jets-light')
 await drag(830,442,-88,90,392);await wait(405)
 await shot('refined-jets-arc')
},{release:process.env.RELEASE==='1'})