import {label,story,isStar} from '../catalog.js'
import {DAY,G,clamp,len,dist} from '../math.js'
import {icon} from './icons.js'

export const pt=navigator.language.toLowerCase().startsWith('pt')
export const text=(en,br)=>pt?br:en
export const lang=pt?'pt-BR':'en'
export const $=id=>document.getElementById(id)
export const num=(x,precision=1)=>x.toLocaleString(lang,{maximumFractionDigits:precision})
export const rateStops=[.05,.25,1,5,15,30,60,120,240,360,600,900,1200,1800,3600,7200,21600,43200,DAY,2*DAY,5*DAY,10*DAY,30*DAY]
function duration(v){
  if(v<59.95)return num(v,v<1?2:1)+' s'
  if(v<3598)return num(v/60)+' min'
  if(v<DAY-.1)return num(v/3600)+' h'
  if(v<365*DAY)return num(v/DAY)+' '+(v<1.05*DAY?text('day','dia'):text('days','dias'))
  return num(v/(365.25*DAY))+' '+text('years','anos')
}
function spinTime(hours){
  if(hours>48)return duration(hours*3600)
  const minutes=Math.round(hours*60)
  return Math.floor(minutes/60)+' h'+(minutes%60?' '+minutes%60+' min':'')
}
export function button(id,word,hint,graphic='',cls=''){
  return '<button class="'+cls+'" id="'+id+'" data-tip="'+hint+'" aria-label="'+(word||hint)+'">'+(graphic?icon(graphic):'')+word+'</button>'
}
export function sliderValue(input,value){
  input.value=value
  input.style.setProperty('--progress',100*(input.value-input.min)/(input.max-input.min)+'%')
}
const intersects=(a,b,pad=3)=>a.x<b.x+b.w+pad&&a.x+a.w+pad>b.x&&a.y<b.y+b.h+pad&&a.y+a.h+pad>b.y
export class Interface{
  constructor(app){
    this.app=app
    this.labels=new Map()
    document.documentElement.lang=lang
    $('space').ariaLabel=text('Solar System','Sistema Solar')
    $('home').innerHTML=icon('home',26)+text('Overview','Visão geral')
    $('home').dataset.tip=text('Return to the whole system · Home','Voltar ao sistema completo · Home')
    $('home').onclick=()=>app.home()
    $('scale').innerHTML=button('explore',text('Exploration','Exploração'),text('Enlarge distant worlds','Ampliar mundos distantes'))+
      button('real',text('Proportional','Proporcional'),text('True sizes and distances','Tamanhos e distâncias reais'))
    for(const key of ['explore','real'])$(key).onclick=()=>{app.camera.explore=key==='explore'}
    this.clock()
    this.tooltips()
  }
  clock(){
    const app=this.app
    const speed='<label id="speed"><span id="rate"></span><input id="pace" type="range" min="0" max="'+(rateStops.length-1)+'" step="0.02" aria-label="'+text('Simulation speed','Velocidade da simulação')+'" data-tip="'+text('Simulation speed · − / +','Velocidade da simulação · − / +')+'"></label>'
    const play=button('toggle','',text('Pause · Space','Pausar · Espaço'),'pause','light')
    $('clock').innerHTML=app.sandbox?
      button('replay',text('Replay','Rever'),text('Rewind the last ten seconds','Rever os últimos dez segundos'),'replay')+play+speed+button('scenarios',text('Scenarios','Cenários'),text('Load a new encounter','Escolher uma nova simulação'),'scenario'):
      speed+play+button('enter',text('Enter sandbox','Entrar no sandbox'),text('Experiment on a copy of this system','Experimentar em uma cópia do sistema'),'sandbox','gold')
    $('toggle').onclick=()=>app.toggle()
    $('pace').oninput=e=>{
      const p=Number(e.target.value),i=Math.floor(p)
      app.speed(rateStops[i]*Math.pow((rateStops[i+1]??rateStops[i])/rateStops[i],p-i))
    }
    $('pace').onchange=()=>app.speed(rateStops[Math.round(+$('pace').value)])
    if(!app.sandbox)$('enter').onclick=()=>app.enter()
    else{
      $('scenarios').onclick=()=>app.tools.scenarios()
      $('replay').onclick=()=>app.replay()
    }
    this.wasPaused=undefined
    this.previousRate=null
  }
  updateClock(){
    const app=this.app,paused=app.paused
    const pace=$('pace')
    if(this.wasPaused!==paused){
      $('toggle').innerHTML=icon(paused?'play':'pause',19)
      $('toggle').ariaLabel=$('toggle').dataset.tip=paused?text('Play · Space','Continuar · Espaço'):text('Pause · Space','Pausar · Espaço')
      this.wasPaused=paused
    }
    const rate=app.displaySpeed
    if(this.previousRate!==rate){
      const name='1 '+text('second','segundo')+' = '+duration(rate)
      $('rate').textContent=name
      const index=rateStops.findIndex(v=>v>=rate*.9999)
      const lower=Math.max(0,index-1),a=rateStops[lower],b=rateStops[lower+1]
      if(document.activeElement!==pace||!pace.matches(':active'))
        sliderValue(pace,index<0?rateStops.length-1:lower+clamp(Math.log(rate/a)/Math.log(b/a)))
      else sliderValue(pace,pace.value)
      pace.ariaValueText=name
      this.previousRate=rate
    }
  }
  info(body){
    const el=$('info')
    el.hidden=!body||this.app.sandbox
    if(el.hidden)return
    const data=[
      [text('Diameter','Diâmetro'),num(body.r*2,0)+' km'],
      [text('One rotation','Uma rotação'),spinTime(body.hours)],
      body.period?[text('One orbit','Uma órbita'),duration(body.period)]:[text('Surface','Superfície'),num(5772)+' K']
    ]
    el.innerHTML='<h2>'+label(body,pt)+'</h2>'+button('dismiss','',text('Close','Fechar'),'close','close')+
      '<p>'+story(body,pt)+'</p><dl>'+data.map(([key,value])=>'<div><dt>'+key+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>'
    $('dismiss').onclick=()=>this.info(null)
  }
  notice(message,delay=2600){
    const el=$('notice')
    el.hidden=false;el.textContent=message
    clearTimeout(this.timer)
    this.timer=setTimeout(()=>el.hidden=true,delay)
  }
  tooltips(){
    const tip=$('tip')
    let id
    const hide=()=>{clearTimeout(id);tip.hidden=true}
    document.addEventListener('pointerover',e=>{
      const el=e.target.closest('[data-tip]')
      if(!el||el.contains(e.relatedTarget))return
      hide()
      id=setTimeout(()=>{
        if(!el.isConnected||!el.matches(':hover')||!el.dataset.tip)return
        tip.textContent=el.dataset.tip
        tip.hidden=false
        const box=el.getBoundingClientRect()
        tip.style.left=clamp(box.left+box.width*.5-tip.offsetWidth*.5,10,innerWidth-tip.offsetWidth-10)+'px'
        tip.style.top=(box.top<90?box.bottom+10:box.top-10-tip.offsetHeight)+'px'
      },540)
    })
    document.addEventListener('pointerout',e=>{if(!e.target.closest('[data-tip]')?.contains(e.relatedTarget))hide()})
    document.addEventListener('pointerdown',hide)
  }
  names(){
    const app=this.app,cam=app.camera
    const elements=['clock','home','corner','info','panel','dock','popup','guide','readout']
    const used=elements.map($).filter(e=>!e.hidden).map(e=>{
      const r=e.getBoundingClientRect()
      return {x:r.x,y:r.y,w:r.width,h:r.height}
    })
    const chart=cam.chart
    const main=chart.get(cam.focus)
    const disks=chart.bodies.filter(d=>d.screen.z>0&&d.px>=5&&d.px<cam.width*.8&&!d.body.dispersed)
    const namesToShow=new Set()
    let leaders=''
    const order=chart.bodies.slice().sort((a,b)=>{
      const score=d=>d.body.host===cam.focus?3:d.body.host?0:d.body.map===19?.1:1
      return score(b)-score(a)||b.px-a.px
    })
    for(const d of order){
      const b=d.body
      const minor=!!b.host||b.map===19
      let {x,y,z}=d.screen
      const W=cam.width,H=cam.height
      if(b.dispersed||d.px>Math.min(106,.13*H)||b.noLabel||app.debug)continue
      const related=main&&(b.host===main.body.id||main.body.host===b.id)
      const off=x<30||x>W-30||y<44||y>H-58||z<0
      const obscured=related&&Math.hypot(x-main.screen.x,y-main.screen.y)<main.px+47
      const edge=(off||obscured)&&related&&main.px>42
      if(!edge&&(off||minor&&d.px<1.3&&cam.explore&&!related||d.px<.4&&cam.explore&&!related))continue
      if(!edge&&main&&main.px>58&&!related&&d.px<2)continue
      if(app.sandbox&&app.fields?.length&&d.px>25)continue
      const pin=d.px<3.6&&!edge
      let item=this.labels.get(b.id)
      if(!item){
        const el=document.createElement('button')
        el.onclick=()=>{const t=app.bodies.find(v=>v.id===b.id);if(t)app.fly(t)}
        $('names').append(el)
        item={el}
        this.labels.set(b.id,item)
      }
      const el=item.el
      const type=(pin?1:0)+(edge?2:0)+(minor?4:0)
      const word=label(b,pt)
      if(item.type!==type||item.word!==word){
        item.type=type;item.word=word
        el.className='name'+(minor?' minor':'')+(edge?' edge':'')
        el.innerHTML=(pin?'<i class="pin"></i>':'')+word+(edge?icon('next',13):'')
        el.dataset.tip=text('Fly to ','Viajar até ')+word
        el.hidden=false
        item.w=el.offsetWidth
        item.h=el.offsetHeight
      }
      const {w,h}=item
      const r=Math.max(1,d.px*(b.ring?1.48:1))
      let positions
      if(edge){
        const k=Math.sign(z)||1
        const e=clamp((y-H*.5)*k/Math.max(1,Math.abs(x-W*.5)),-.73,.73)
        const xEdge=(x-W*.5)*k>0?W-w-25:25
        const yEdge=H*.45+e*H*.36
        positions=[0,1,-1,2,-2,3,-3,4,-4,5,-5].map(l=>[xEdge,yEdge+l*(h+9)])
      }else{
        positions=[[x-w*.5,y+r+3],[x-w*.5,y-r-4-h],[x+r+3,y-h*.5],[x-r-3-w,y-h*.5],
          [x+r*.72,y+r*.72],[x-r*.72-w,y-r*.72-h],[x+r*.72,y-r*.72-h],[x-r*.72-w,y+r*.72]]
        if(pin){
          positions.unshift([x-10,y-h*.5])
          for(const side of [1,-1])for(let j=1;j<=(cam.explore?2:4);j++){
            const offset=side*(21+9*j)-(side===-1?w:0)
            positions.push([x+offset,y-h*.5-j*(h+6)],[x+offset,y-h*.5+j*(h+6)])
          }
        }
      }
      for(const [a,c] of positions){
        const rect={x:a,y:c,w,h}
        if(a<10||c<10||a+w>W-10||c+h>H-10||used.some(q=>intersects(q,rect)))continue
        if(disks.some(o=>o!==d&&Math.hypot(clamp(o.screen.x,a,a+w)-o.screen.x,clamp(o.screen.y,c,c+h)-o.screen.y)<o.px+4))continue
        el.hidden=false
        el.style.translate=a.toFixed(2)+'px '+c.toFixed(2)+'px'
        if(pin&&Math.hypot(x-a-10,y-c-h*.5)>14){
          const tx=a+10,ty=c+h*.5
          leaders+='<path d="M'+x.toFixed(1)+' '+y.toFixed(1)+'L'+tx.toFixed(1)+' '+ty.toFixed(1)+'" stroke="#9dabbd" stroke-width=".75" opacity=".65"/><circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="2" fill="#ebeef3"/>'
        }
        namesToShow.add(b.id)
        used.push(rect)
        break
      }
    }
    if(this.leaders!==leaders){$('leaders').innerHTML=leaders;this.leaders=leaders}
    for(const [id,{el}] of this.labels){
      if(!chart.get(id)){el.remove();this.labels.delete(id)}
      else if(!namesToShow.has(id))el.hidden=true
    }
  }
  update(){
    const app=this.app,c=app.camera
    $('ui').hidden=c.opening||!!app.hidden
    if($('ui').hidden)return
    if(this.scale!==c.explore){
      this.scale=c.explore
      $('explore').ariaPressed=String(c.explore)
      $('real').ariaPressed=String(!c.explore)
    }
    this.updateClock()
    if(app.sandbox)app.tools?.update()
    this.names()
  }
}