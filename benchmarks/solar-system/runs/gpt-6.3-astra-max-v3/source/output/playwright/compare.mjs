import {launch} from '../../scripts/browser.mjs'
const {p,browser,shot}=await launch(1450,1630)
try{
 await p.goto('http://127.0.0.1:5173/verification/compare.html')
 console.log('Comparisons loaded',await p.locator('section').count())
 await p.addStyleTag({content:'body{display:grid;grid-template-columns:1fr 1fr;margin:8px;padding:0;gap:16px}body>h1,body>p,section p{display:none}section{margin:0}h2{font-size:12px;margin:3px}div{gap:2px}'})
 await p.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())))
 await p.screenshot({path:'output/playwright/compare.png',fullPage:true})
 const test=await p.context().newPage()
 await test.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await test.goto('http://127.0.0.1:5173/dist/')
 console.log('Unavailable adapter message',await test.locator('#loader p').innerText())
}finally{await browser.close()}
