import {chromium} from 'playwright';
import {server} from './server.mjs';
export async function open(params=''){
 const srv=await server();let browser;
 const args=['--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding'];
 for(let channel of ['chrome','msedge',undefined]){
  try{browser=await chromium.launch({channel,args});break}catch{}
 }
 if(!browser){srv.close();throw Error('Install Chrome, Edge or Playwright Chromium')}
 const page=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[];
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()!=='debug')console.log(m.text().slice(-1500))});
 page.on('pageerror',e=>{errors.push(e.stack);console.log(e.stack)});
 await page.goto('http://127.0.0.1:'+srv.address().port+'/?dev&'+params);
 return {page,errors,browser,close:async()=>{await browser.close();srv.close()}}
}
