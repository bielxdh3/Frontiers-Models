import {keyAxes} from './drive.js'
import {clamp} from './route.js'
const used=['KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyC','Enter','Space','Escape']
export class Input {
 constructor(game){
  this.game=game
  this.keys=new Set()
  this.buttons=[]
  this.stick=0
  this.padData={axis:0,throttle:0,brake:0,boost:false}
  window.addEventListener('keydown',e=>{
    if(game.phase==='loading'||!used.includes(e.code))return
    e.preventDefault()
    game.audio.unlock()
    if(e.repeat)return
    this.keys.add(e.code)
    this.command(e.code)
  })
  window.addEventListener('keyup',e=>this.keys.delete(e.code))
  window.addEventListener('pointerdown',()=>{if(game.phase!=='loading')game.audio.unlock()},{passive:true})
  window.addEventListener('blur',()=>this.keys.clear())
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&['intro','countdown','race'].includes(game.phase))game.command('pause')
  })
 }
 command(key){
   let g=this.game
   if(['intro','countdown','race'].includes(g.phase)){
     if(key==='KeyC')g.toggle()
     if(key==='Escape')g.command('pause')
   }else g.menu.key(key)
 }
 pad(pad=Array.from(navigator.getGamepads?.()??[]).find(Boolean)){
    this.game.pad=!!pad
    if(!pad){this.padData={axis:0,throttle:0,brake:0,boost:false};this.buttons.length=0;return}
    const pressed=i=>pad.buttons[i]?.pressed===true,stick=pad.axes[0]||0
    const axis=Math.sign(stick)*clamp((Math.abs(stick)-.117)/.883)
    this.padData={axis,throttle:pad.buttons[7]?.value||0,brake:pad.buttons[6]?.value||0,boost:pressed(0)||pressed(2)||pressed(5)}
    for(let [i,key] of [[9,'Escape'],[3,'KeyC'],[12,'ArrowUp'],[13,'ArrowDown'],[14,'ArrowLeft'],[15,'ArrowRight'],[0,'Enter'],[1,'Escape']]){
       if(pressed(i)&&!this.buttons[i]&&(![0,1].includes(i)||!['intro','countdown','race'].includes(this.game.phase))){
         this.game.audio.unlock()
         this.command(key)
       }
       this.buttons[i]=pressed(i)
    }
 }
 read(){
   const key=keyAxes(this.keys),p=this.padData
   return {throttle:Math.max(p.throttle,key.throttle),brake:Math.max(p.brake,key.brake),boost:p.boost||key.boost,axis:key.axis||p.axis}
 }
}
