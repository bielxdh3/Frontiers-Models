import {models} from './drive.js'
import {liveries} from './car.js'
import {mod} from './route.js'
import {clock,mapLine} from './hud.js'

const arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7"><path d="M3 4l8 8-8 8M12 4l8 8-8 8"/></svg>'
const gear='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 6h5m5 0h10M2 12h11m5 0h4M2 18h4m5 0h11"/><circle cx="9.5" cy="6" r="2.4"/><circle cx="15.5" cy="12" r="2.4"/><circle cx="8.5" cy="18" r="2.4"/></svg>'
const color=i=>'#'+liveries[i][1].toString(16).padStart(6,'0')
const primary=(id,text)=>`<button class="primary" data-go="${id}">${text}${arrow}</button>`
const secondary=(id,text)=>`<button class="secondary" data-go="${id}">${text}</button>`
const link=(go,text)=>`<button class="link" data-go="${go}">${text}</button>`
const controls=[['Throttle','W / ↑  ·  RT'],['Brake & reverse','S / ↓  ·  LT'],['Steer','A D / ← →  ·  LS'],['Mini-nitro','Shift  ·  A / X / RB'],['Camera','C  ·  Y'],['Pause','Esc  ·  Start']]
const choice=(cfg,label,k,options)=>`<fieldset><legend>${label}</legend><div class="choice">${options.map(([v,name])=>`<button data-field="${k}" data-value="${v}" aria-pressed="${v===cfg[k]}">${name}</button>`).join('')}</div></fieldset>`
const light=cfg=>choice(cfg,'Time of day','night',[[false,'Golden hour'],[true,'Night']])
const quality=cfg=>choice(cfg,'Graphics','low',[[false,'High'],[true,'Low']])
export class Menu{
 constructor(game){
   this.game=game;this.dom=document.querySelector('#front')
   this.map=mapLine(game.w.r)
   this.dom.addEventListener('click',e=>{
     const btn=e.target.closest('button')
     if(!btn)return
     const {go,field,value}=btn.dataset
     game.audio.navigate(!!go)
     if(go)game.command(go)
     else if(field){
       game.config[field]=JSON.parse(value)
       game.change(field)
       this.show(game.phase)
       this.dom.querySelector('[data-field="'+field+'"][aria-pressed="true"]')?.focus({preventScroll:true})
     }
   })
   this.dom.addEventListener('input',e=>{
     if(e.target.tagName!=='INPUT')return
     let target=e.target,key=target.dataset.mixer
     target.parentElement.querySelector('output').textContent=target.value+'%'
     game.audio.adjust({[key]:Number(target.value)/100})
   })
 }
 show(phase){
   const g=this.game,c=g.config,p=phase,model=models[c.type],l=liveries[c.livery]
   let head='',info='',extra='',foot='',options=''
   if(p==='main'){
     head='<div class="eyebrow">Circuit racing</div><h1>Cala<br><span class="line2">d’Oro</span></h1>'
     info=`<div class="track-facts"><span>${(g.w.r.length/1000).toFixed(3)} km</span><span>6 drivers</span><span>4 sectors</span></div>`
     options=primary('garage','Start race')+link('settings',gear+'Settings')
     extra=`<div class="mapcard"><svg viewBox="-3 -3 246 174"><path fill="none" stroke="#fff6" stroke-width="4" d="${this.map.path}"/><circle cx="${this.map.origin[0]}" cy="${this.map.origin[1]}" r="6" fill="#ff5d2c" stroke="white" stroke-width="2"/></svg><p class="micro">Cala d’Oro &nbsp; / &nbsp; 01</p></div>`
   }else if(p==='garage'){
     head=`<div class="eyebrow">01 &nbsp; / &nbsp; Garage</div><h2>${model.name} <i>${model.trim.split(' ')[0]}</i></h2><div class="car-description">${c.type?'Sport hatch':'Grand tourer'} &nbsp; • &nbsp; ${c.type?'2.8 L':'4.2 L'}</div>`
     info=`<div class="selections">${choice(c,'Car','type',[[0,'Veloce GT'],[1,'Rivale RS']])}
     <div class="livery"><label class="row-label">Race colors</label><div class="colors">${liveries.map((a,i)=>`<button class="swatch" data-field="livery" data-value="${i}" style="--hue:${color(i)}" aria-label="${a[0]}" title="${a[0]}" aria-pressed="${i===c.livery}"></button>`).join('')}</div>
      <div class="micro"><b>${l[4]}</b> ${l[0]}</div></div>${light(c)}</div>`
     options=primary('setup','Race setup')+link('main','Back')
   }else if(p==='setup'){
     head='<div class="eyebrow">02 &nbsp; / &nbsp; Cala d’Oro</div><h2>Race setup</h2>'
     info=`<div class="selections">${choice(c,'Laps','laps',[[3,'3 laps'],[6,'6 laps']])}${choice(c,'Difficulty','difficulty',[[0,'Easy'],[1,'Normal'],[2,'Hard']])}${light(c)}${quality(c)}</div>`
     options=primary('start','To the grid')+link('garage','Back')
   }else if(p==='pause'){
     head='<div class="eyebrow">Cala d’Oro</div><h2>Paused</h2>'
     options=primary('resume','Resume')+secondary('restart','Restart')+secondary('settings','Settings')+secondary('main','Main menu')
   }else if(p==='settings'){
     head='<div class="eyebrow">ALBA STRADA</div><h2>Settings</h2>'
     let input=(k,label)=>`<div class="slider"><label for="${k}">${label}<output>${Math.round(g.audio.volumes[k]*100)}%</output></label><input type="range" id="${k}" data-mixer="${k}" min="0" max="100" value="${Math.round(g.audio.volumes[k]*100)}"></div>`
     info=`<div class="settings-grid"><div>${quality(c)}${input('master','Master')}${input('sfx','Sound effects')}${input('music','Music')}</div><div class="bindings"><span class="micro">Controls</span>${controls.map(([name,val])=>`<div>${name}<span>${val}</span></div>`).join('')}</div></div>`
     options=primary('back','Done')
   }else if(p==='results'){
     head=`<div class="eyebrow">Cala d’Oro &nbsp; / &nbsp; ${c.laps} laps</div><h2>Race results</h2>`
     info=`<table><thead><tr><th>Pos</th><th>Driver</th><th>Car</th><th>Best lap</th><th>Race time</th></tr></thead><tbody>${g.race.results().map((entry,i)=>`<tr class="${entry.id?'':'player'}"><td>${String(i+1).padStart(2,'0')}</td><td>${entry.name}</td><td><i class="trimmer" style="--hue:${color(entry.livery)}"></i>${models[entry.type].name}</td><td>${clock(entry.best)}</td><td>${entry.projected?'≈ ':''}${clock(entry.time)}</td></tr>`).join('')}</tbody></table>`
     options=primary('restart','Race again')+secondary('main','Main menu')
     foot='≈ &nbsp; Projected finish'
   }else{this.dom.innerHTML='';return}
   const keys=g.pad?['D-pad','A','B']:['↑ ↓','Enter','Esc']
   this.dom.innerHTML=`<div class="shell ${p}">
      <header><div class="logo"><img src="icon.svg" alt="">ALBA<em>STRADA</em></div><div class="location"><i></i> Riviera &nbsp; / &nbsp; ${c.night?'Night':'Golden hour'}</div></header>
      <section class="main-content"><main>${head}${info}<div class="actions">${options}</div></main></section>${extra}
      <footer><aside><span><kbd>${keys[0]}</kbd> Navigate</span><span><kbd>${keys[1]}</kbd> Select</span>${p!=='main'?'<span><kbd>'+keys[2]+'</kbd> Back</span>':''}</aside><span>${foot}</span></footer>
   </div>`
 }
 key(code){
   let buttons=Array.from(this.dom.querySelectorAll('button,input'))
   let i=buttons.indexOf(document.activeElement)
   if(code==='Enter'||code==='Space'){
      let focus=buttons[i]
      if(focus?.tagName==='BUTTON')focus.click()
      else this.dom.querySelector('.primary')?.click()
   }else if(['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(code)){
      let d=code==='ArrowUp'||code==='ArrowLeft'?-1:1
      if(i>=0&&buttons[i].tagName==='INPUT'&&(code==='ArrowLeft'||code==='ArrowRight')){
         let b=buttons[i];b.value=Number(b.value)+d*3;b.dispatchEvent(new Event('input',{bubbles:true}));return
      }
      this.game.audio.navigate()
      if(i<0)i=buttons.indexOf(this.dom.querySelector('.primary'))
      buttons[mod(i+d,buttons.length)]?.focus({preventScroll:true})
   }else if(code==='Escape')this.game.command('back')
 }
}
