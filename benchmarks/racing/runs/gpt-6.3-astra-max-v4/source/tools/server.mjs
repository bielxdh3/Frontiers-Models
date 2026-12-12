import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
const mime={'.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.css':'text/css','.html':'text/html','.wav':'audio/wav','.mp3':'audio/mpeg'};
export function server(port=0){
 return new Promise(ok=>{
 const srv=http.createServer(async(req,res)=>{
  let path=resolve('.'+decodeURIComponent(req.url.split('?')[0].replace(/^\/$/,'/index.html')));
  if(!path.startsWith(process.cwd()+sep)){res.writeHead(403).end();return}
  try{let data=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(data)}
  catch{res.writeHead(404).end()}
 });srv.listen(port,'127.0.0.1',()=>ok(srv))
 })
}
if(process.argv[1]?.endsWith('server.mjs')){await server(4173);console.log('http://127.0.0.1:4173')}
