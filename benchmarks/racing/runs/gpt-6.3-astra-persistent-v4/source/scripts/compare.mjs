import sharp from 'sharp'
import fs from 'node:fs'
export const references={1:[1,2],2:[11],3:[2,4],4:[2],5:[5,6,7],6:[8,10],7:[14],8:[9,13]}
export const labels=['','reta-orla','grid-3-4','praia-espuma','falesia-mirante','vila-rua','bosque-luz','ponte-ou-tunel','disputa','close-pista','baixa-vila','escala','mapa','night-coast','night-village','cockpit']
export function shot(n,folder='verification'){return folder+'/s'+n+'-'+labels[n]+'.png'}
export async function compare(paths,refs,out,w=1920){
  const root='racing-v4/refs/',names=fs.readdirSync(root)
  const rows=Math.max(paths.length,refs.length),h=w*9/16,items=[]
  for(let row=0;row<rows;row++){
    let ref=refs[row%refs.length],sources=[paths[row%paths.length],root+names.find(x=>+x.slice(0,2)===ref)]
    for(const [i,f] of sources.entries())items.push({input:await sharp(f).resize(w,h,{fit:'contain'}).png().toBuffer(),left:w*i,top:h*row})
  }
  await sharp({create:{width:w*2,height:h*rows,channels:3,background:'#080d16'}}).composite(items).png().toFile(out)
}
export async function preview(input,output,width=1200){await sharp(input).resize({width,withoutEnlargement:true}).png().toFile(output)}
