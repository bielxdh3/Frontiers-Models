// Make the static delivery self-contained, including on a file: URL.
// Asset blocks are inert data, decoded as Blobs by the local texture loader.
import {readFileSync,writeFileSync,readdirSync,copyFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
const base='output/static'
const read=p=>readFileSync(join(base,p))
const mime={svg:'image/svg+xml',woff2:'font/woff2'}
function uri(path){
  const bin=read(path)
  return 'data:'+mime[path.split('.').pop()]+';base64,'+bin.toString('base64')
}
let page=read('index.html').toString()
const files=readdirSync(join(base,'assets'))
const js=files.filter(p=>p.endsWith('.js'))
const css=files.filter(p=>p.endsWith('.css'))
if(js.length!==1||css.length!==1)throw Error('Expected a single entry module and stylesheet')
const font=uri('type/manrope.woff2')
const style=read('assets/'+css[0]).toString().replace(/url\(['"]?[^)]*manrope\.woff2['"]?\)/g,'url('+font+')')
const code=read('assets/'+js[0]).toString().replace(/<\/script>/gi,'<\\/script>')
page=page.replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+style+'</style>')
  .replace(/<script type="module"[^>]*><\/script>/,'')
  .replace('./mark.svg',uri('mark.svg'))
const data=readdirSync(join(base,'maps')).map(f=>'<script type="application/octet-stream" id="pixels-'+f.split('.')[0]+'">'+read('maps/'+f).toString('base64')+'</script>')
const tag='\n<script type="module">'+code+'</script>\n'
page=page.replace('</body>',()=>data.join('\n')+tag+'</body>')
if(/<script[^>]+src=|<link[^>]+href="(?!data:)/.test(page))throw Error('Unexpected external dependency')
mkdirSync('dist/type',{recursive:true})
writeFileSync('dist/index.html',page)
copyFileSync('ASSET-LICENSES.md','dist/ASSET-LICENSES.md')
copyFileSync('public/type/LICENSE.txt','dist/type/LICENSE.txt')
console.log('Packed',data.length,'local maps in',Math.round(page.length/1048576*10)/10,'MiB')