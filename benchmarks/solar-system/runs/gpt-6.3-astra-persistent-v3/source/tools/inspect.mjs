import sharp from 'sharp'
import { readdirSync } from 'node:fs'
const files=process.argv.slice(2)
const paths=files.length?files:readdirSync('output/raw').filter(f=>/\.(tif|jpg|png)$/i.test(f)).map(f=>'output/raw/'+f)
const [w,h,col]=[Number(process.env.IMGW)||480,Number(process.env.IMGH)||240,Number(process.env.COLS)||3]
const tiles=[]
for(let i=0;i<paths.length;i++){
 const im=sharp(paths[i],{limitInputPixels:false}).resize(w,h,{fit:'contain'})
 tiles.push({input:await im.png().toBuffer(),left:i%col*w,top:Math.floor(i/col)*h})
}
console.log(paths)
await sharp({create:{width:w*col,height:h*Math.ceil(paths.length/col),channels:3,background:'#030305'}}).composite(tiles).png().toFile('output/playwright/sheet.png')