import fs from 'node:fs';
import {build} from 'esbuild';
await build({entryPoints:['src/main.js'],outfile:'porto.js',bundle:true,minify:true,legalComments:'eof'});
fs.mkdirSync('dist',{recursive:true});
for(let src of ['assets','index.html','ui.css','track.json','porto.js','ASSET-LICENSES.md','THREE-LICENSE.txt'])fs.cpSync(src,'dist/'+src,{recursive:true});
