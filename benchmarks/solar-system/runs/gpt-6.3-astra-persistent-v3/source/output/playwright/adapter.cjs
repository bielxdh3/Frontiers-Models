const {chromium}=require('playwright'), fs=require('node:fs');
const server=require('node:http').createServer((req,res)=>{
 const file=decodeURIComponent(req.url.slice(1));
 if(file.startsWith('brief/refs/')&&!file.includes('..')&&fs.existsSync(file))return fs.createReadStream(file).pipe(res);
 res.setHeader("Content-Type","text/html");res.end('<!doctype html><html style="background:black;color:white"><title>Orbitarium · WebGPU device check</title></html>')
});
server.listen(0,'127.0.0.1',async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false});
 try{
 const p=await browser.newPage({viewport:{width:1500,height:1000}});
 await p.goto('http://127.0.0.1:'+server.address().port);
 const info=await p.evaluate(async()=>{
 const a=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'});if(!a)return 'No adapter';
 const d=await a.requestDevice();const {vendor,architecture,description,device,isFallbackAdapter}=a.info;
 return {vendor,architecture,description,device,isFallbackAdapter,features:Array.from(a.features),maxStorageBufferBindingSize:d.limits.maxStorageBufferBindingSize}
 });
 console.log(browser.version(),info);
 const files=fs.readdirSync('brief/refs/open'); for(let i=0;i<files.length;i+=12){
 await p.evaluate(async list=>{
 document.body.style='margin:0;display:grid;grid-template-columns:repeat(4,1fr);gap:0';
 document.body.innerHTML=list.map(path=>'<div style="text-align:center;font:16px sans-serif"><img style="display:block;width:375px;height:302px;object-fit:contain" src="brief/refs/open/'+path+'">'+path+'</div>').join('');
 await Promise.all(Array.from(document.images).map(i=>i.decode()))
 },files.slice(i,i+12));
 await p.screenshot({path:'output/playwright/refs'+i+'.png'});
 }
 }finally{await browser.close();server.close()}
})