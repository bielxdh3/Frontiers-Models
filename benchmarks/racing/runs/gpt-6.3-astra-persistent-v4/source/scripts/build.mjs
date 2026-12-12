import {build} from 'esbuild'
import fs from 'node:fs'
import {resolve,basename} from 'node:path'
await build({entryPoints:['src/main.js'],bundle:true,format:'esm',target:'es2022',outfile:'game.js',minify:true,legalComments:'inline'})
fs.mkdirSync('dist',{recursive:true})
// The original scans used for atlas packing stay in the source kit.
const study=/^(?:(?:Foliage007|LeafSet024|LeafSet026|Maquis|verge)-[acno]|loam-c)\.jpg$/
for(const path of ['game.js','index.html','track.json','style.css','icon.svg','assets']){
  fs.cpSync(path,resolve('dist',path),{recursive:true,filter:source=>!study.test(basename(source))})
}
for(const f of ['ASSET-LICENSES.md','THIRD-PARTY.txt'])if(fs.existsSync(f))fs.copyFileSync(f,'dist/'+f)
let size=fs.readdirSync('dist',{recursive:true,withFileTypes:true}).reduce((n,v)=>v.isFile()?n+fs.statSync(resolve(v.parentPath,v.name)).size:n,0)
console.log('Cala d’Oro · '+(size/1e6).toFixed(2)+' MB')
if(size>400000000)throw Error('Build over budget')
