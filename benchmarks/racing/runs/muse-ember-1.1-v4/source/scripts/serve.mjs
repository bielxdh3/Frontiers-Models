import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.hdr':'application/octet-stream','.css':'text/css','.md':'text/plain','.webm':'video/webm','.wav':'audio/wav'};
export function startServer(root){
  const mime=MIME;
  const server=http.createServer((req,res)=>{
    let p=decodeURIComponent((req.url||'/').split('?')[0]);
    if(p==='/') p='/index.html';
    const fp=path.join(root,p);
    if(!fp.startsWith(root)||!fs.existsSync(fp)||fs.statSync(fp).isDirectory()){ res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200,{'Content-Type':mime[path.extname(fp).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    fs.createReadStream(fp).pipe(res);
  });
  return new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve({server,port:server.address().port})));
}
