const path=require('node:path')
const fs=require('node:fs')
const browserTools=path.resolve('output/browsers')
if(fs.existsSync(browserTools))process.env.PLAYWRIGHT_BROWSERS_PATH=browserTools
const {run}=require('./driver.cjs')
const name=process.argv[2]
if(name!=='free-throw' && name!=='toolbox')throw Error('Choose free-throw or toolbox')
const scenario=name==='free-throw'?ctx=>require('./free.cjs').throwWorld(ctx,true):require('./toolbox.cjs').toolbox
const dir=path.resolve('output/films',name)
fs.mkdirSync(dir,{recursive:true})
fs.mkdirSync('output/playwright',{recursive:true})
run(scenario,{release:true,recordVideo:{dir,size:{width:1920,height:1080}}})