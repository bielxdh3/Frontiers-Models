import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {extname,resolve,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
export async function serve(root='.',port=0){
 const base=resolve(root)
 const types={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.hdr':'application/octet-stream','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.svg':'image/svg+xml','.woff2':'font/woff2'}
 const server=createServer((req,res)=>{
   let u=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
   const path=resolve(base,'.'+(u==='/'?'/index.html':u))
   if(!path.startsWith(base+sep)||!statSync(path,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return}
   res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream')
   res.setHeader('Cache-Control','no-cache')
   createReadStream(path).pipe(res)
 })
 await new Promise(done=>server.listen(port,'127.0.0.1',done))
 return {url:'http://127.0.0.1:'+server.address().port,close:()=>server.close()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const app=await serve(process.argv[2]||'.',Number(process.env.PORT||5173));console.log(app.url)
}
