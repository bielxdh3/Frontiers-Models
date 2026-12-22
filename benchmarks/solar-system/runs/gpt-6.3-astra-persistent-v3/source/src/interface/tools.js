import {text as t,pt,lang,num,sliderValue,button,$} from './ui.js'
import {icon} from './icons.js'
import {types,label,keys,special,isStar,isHole} from '../catalog.js'
import {escapeSpeed,clamp} from '../math.js'

export const names={
 hand:[t('Hand','Mão'),t('Drag a world and let go in motion to throw it. Pull the handle to aim.','Arraste um mundo e solte em movimento para arremessar. Puxe a alça para mirar.')],
 launch:[t('Launch','Lançar'),t('Choose a target to fire a new body at it.','Clique no alvo para lançar um novo corpo contra ele.')],
 pull:[t('Pull','Puxar'),t('Hold to draw matter toward you. Shift pushes it away.','Segure para atrair matéria. Use Shift para repelir.')],
 spin:[t('Spin','Girar'),t('Drag around a world to spin it faster or reverse its rotation.','Arraste em volta do corpo para acelerar ou inverter a rotação.')],
 bodies:[t('Bodies','Corpos'),t('Click to place a body, or drag to give it a velocity.','Clique para criar um corpo ou arraste para dar velocidade.')],
 swarm:[t('Swarm','Enxame'),t('Paint a stream of asteroids. They fly in the direction of your stroke.','Pinte um fluxo de asteroides. Eles seguem a direção do traço.')],
 ring:[t('Ring','Anel'),t('Drag out from a world to set the span of its rings.','Arraste de um mundo para fora para definir seus anéis.')],
 sculpt:[t('Sculpt','Esculpir'),t('Draw with rock. Press play to let gravity take over.','Desenhe com rocha. Aperte o play para soltar a matéria.')],
 laser:[t('Laser','Laser'),t('Hold and sweep to melt a channel. Stay in one place to drill through.','Segure e arraste para derreter. Mantenha o feixe parado para perfurar.')],
 slice:[t('Slice','Fatiar'),t('Draw a line across a body to separate the two sides.','Trace uma linha sobre um corpo para separar os dois lados.')],
 bomb:[t('Bomb','Bomba'),t('Hold to charge. Release to detonate at the marked point.','Segure para carregar. Solte para detonar no ponto marcado.')],
 hole:[t('Black hole','Buraco negro'),t('Click to create a black hole. Click it again to remove it.','Clique para criar um buraco negro. Clique nele para remover.')],
 mass:[t('Mass','Massa'),t('Select a body and adjust its mass and radius independently.','Selecione um corpo e ajuste a massa e o raio separadamente.')],
 heat:[t('Heat','Calor'),t('Hold to heat the surface. Shift cools it down.','Segure para aquecer a superfície. Use Shift para resfriar.')],
 material:[t('Material','Material'),t('Choose a substance and click to change a world’s composition.','Escolha uma substância e clique para transformar o corpo.')],
 clone:[t('Clone','Clonar'),t('Drag a copy away from a world or a fragment.','Arraste para criar uma cópia de um mundo ou de um fragmento.')],
 gravity:[t('Gravity','Gravidade'),t('Adjust gravity throughout this universe. Zero lets everything coast.','Ajuste a gravidade em todo o universo. Em zero, tudo segue por inércia.')],
 nova:[t('Supernova','Supernova'),t('Click a star to trigger its collapse. If the sky is empty, add one first.','Clique em uma estrela para iniciar o colapso. Se não houver nenhuma, clique para criar.')],
 anti:[t('Antimatter','Antimatéria'),t('Place antimatter on a body or in its path. Contact consumes both.','Solte antimatéria sobre um corpo ou em seu caminho. O contato consome ambos.')],
 xray:[t('X-ray','Raio X'),t('Click a body to reveal its interior. Turn the plane to see it from another angle.','Clique em um corpo e gire o plano de corte para ver seu interior.')],
}
export const toolKeys=Object.keys(names)
const materials=[t('Rock','Rocha'),t('Iron','Ferro'),t('Ice','Gelo'),t('Lava','Lava'),t('Gas','Gás')]
const groups=[t('Move','Mover'),t('Create','Criar'),t('Destroy','Destruir'),t('Transform','Transformar'),t('Universe','Universo')]
const blocked={star:['slice','material'],hole:['laser','slice','bomb','heat','material','spin','anti','xray']}
export const allowed=(id,b)=>!b||!special(b)||!(isStar(b)?blocked.star:blocked.hole).includes(id)
const defaults={projectile:'mars',velocity:1,angle:32,pull:1.3,spin:1.25,key:'earth',orbit:false,swarm:18,cloud:10,ring:2,brush:4.3,beam:10,laser:1.4,slice:.82,core:false,hole:3,size:1,mass:1,heat:1.6,material:3,gravity:1,anti:41,xray:0}
const speed=x=>num(x)+' km/s',factor=x=>num(x,2)+'×',percent=x=>num(x,0)+'%'
export const holeSizes=[398600,126686532,13271244001.8,132712440018,1327124400180]
function row(id,label,tag=''){return '<div class="setting"><div><label for="setting-'+id+'">'+label+'</label>'+tag+'</div>'}
export class ToolPanel{
  constructor(app){
    this.app=app
    this.values={...defaults}
    this.active='hand'
    this.lastId=null
    const dock=$('dock')
    dock.innerHTML=groups.map((s,i)=>'<div class="quartet" role="group" aria-label="'+s+'">'+toolKeys.slice(i*4,i*4+4).map(id=>'<button id="tool-'+id+'" data-tip="'+names[id][0]+' · '+s+'">'+icon(id,24)+'<span>'+names[id][0]+'</span></button>').join('')+'</div>').join('')
    toolKeys.forEach(id=>$('tool-'+id).onclick=()=>this.select(id))
    $('actions').innerHTML=button('lesson','',t('Open tutorial','Abrir tutorial'),'help','plain')+
      button('clear',t('Clear all','Limpar tudo'),t('Remove every body','Remover todos os corpos'))+
      button('restart',t('Restart','Reiniciar'),t('Restore the initial copy','Restaurar a cópia inicial'))+
      button('leave',t('Leave','Sair'),t('Return to observation','Voltar à observação'),'leave')
    $('clear').onclick=()=>app.clear()
    $('restart').onclick=()=>app.restart()
    $('leave').onclick=()=>app.leave()
    $('lesson').onclick=()=>app.tutorial?.open()
    $('popup').hidden=true
    this.select('hand')
  }
  select(id){
    const app=this.app
    if(!allowed(id,app.selected))return
    if(id!=='hand'&&!$('guide').hidden)app.tutorial?.close()
    app.pointer?.cancel()
    this.active=id
    if(id!=='xray')app.cut=null
    if(id!=='sculpt')app.painting=false
    $('popup').hidden=true
    for(const k of toolKeys){
      $('tool-'+k).classList.toggle('selected',k===id)
      $('tool-'+k).ariaPressed=String(k===id)
    }
    this.show()
  }
  reset(){
    this.lastId=null
    this.values={...defaults}
    this.select('hand')
  }
  show(){
    const id=this.active,a=this.app,v=this.values,el=$('panel')
    const [name,description]=names[id]
    let html='<h2>'+icon(id,23)+name+'</h2><p>'+description+'</p>'
    const change=[]
    const slider=(key,label,lo,hi,step,format,fn)=>{
      const suffix='<output id="value-'+key+'">'+format(v[key])+'</output>'
      html+=row(key,label,suffix)+'<input type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" id="setting-'+key+'" data-tip="'+label+'"></div>'
      change.push(()=>{
        const input=$('setting-'+key)
        sliderValue(input,v[key])
        input.oninput=()=>{
          v[key]=Number(input.value)
          sliderValue(input,v[key])
          $('value-'+key).textContent=format(v[key])
          fn?.(v[key])
        }
      })
    }
    const choice=(key,title,options,fn)=>{
      html+=row(key,title)+'<div class="choices">'+options.map(([value,word])=>'<button data-tip="'+word+'" id="option-'+key+'-'+value+'" aria-pressed="'+(v[key]===value)+'">'+word+'</button>').join('')+'</div></div>'
      change.push(()=>options.forEach(([value])=>{
        $('option-'+key+'-'+value).onclick=()=>{
          v[key]=value;fn?.(value);this.show()
        }
      }))
    }
    const select=(key,title,choices,fn)=>{
      html+=row(key,title)+'<div class="picklist"><select id="setting-'+key+'" data-tip="'+title+'">'+choices.map(x=>'<option value="'+x+'"'+(x===v[key]?' selected':'')+'>'+label(types[x],pt)+'</option>').join('')+'</select>'+icon('down',16)+'</div></div>'
      change.push(()=>{$('setting-'+key).onchange=e=>{v[key]=e.target.value;fn?.();this.show()}})
    }
    const action=(id,text,fn,cls='secondary')=>{
      html+=button(id,text,text,'',cls)
      change.push(()=>{$(id).onclick=fn})
    }
    if(id==='hand'){
      html+='<div class="hint"><kbd>Shift</kbd>'+t('Move vertically','Mover na vertical')+'</div>'
    }else if(id==='launch'){
      select('projectile',t('Projectile','Projétil'),['vesta','iron','moon','mars','earth','jupiter'],()=>v.velocity=1)
      const target=a.selected||types.earth
      slider('velocity',t('Impact speed','Velocidade no impacto'),1,6,.05,x=>speed(x*escapeSpeed(target,types[v.projectile])*Math.sqrt(a.gravity||1)))
      slider('angle',t('Impact angle','Ângulo de impacto'),0,85,1,x=>x+'°')
    }else if(id==='pull')slider('pull',t('Strength','Intensidade'),.1,4,.05,factor)
    else if(id==='spin')slider('spin',t('Torque','Torque'),.1,4,.05,factor)
    else if(id==='bodies'){
      select('key',t('Body','Corpo'),keys.filter(key=>!['remnant','hole','iron'].includes(key)))
      choice('orbit',t('Place','Posicionar'),[[false,t('At rest','Em repouso')],[true,t('In orbit','Em órbita')]])
      action('system',t('Load Solar System','Carregar Sistema Solar'),()=>a.system())
    }else if(id==='swarm'){
      slider('swarm',t('Speed','Velocidade'),1,60,1,speed)
      slider('cloud',t('Spread','Dispersão'),1,22,1,percent)
    }else if(id==='ring'){
      choice('ring',t('Grains','Grãos'),[[2,materials[2]],[0,materials[0]]])
    }else if(id==='sculpt'){
      slider('brush',t('Brush size','Tamanho do pincel'),1.5,12,.1,percent)
      action('release',t('Release matter','Soltar matéria'),()=>a.releasePaint(),'gold')
    }else if(id==='laser'){
      slider('beam',t('Beam width','Largura do feixe'),5,28,1,percent)
      slider('laser',t('Power','Potência'),.25,4,.05,factor)
    }else if(id==='slice')slider('slice',t('Separation','Separação'),0,2.5,.01,factor)
    else if(id==='bomb'){
      choice('core',t('Depth','Profundidade'),[[false,t('Surface','Superfície')],[true,t('Core','Núcleo')]])
      html+='<div class="charge"><i id="charge"></i></div>'
    }else if(id==='hole'){
      const options=[t('Earth','Terra'),t('Jupiter','Júpiter'),t('0.1 Sun','0,1 Sol'),t('1 Sun','1 Sol'),t('10 Suns','10 sóis')]
      slider('hole',t('Mass','Massa'),0,4,1,x=>options[x])
    }else if(id==='mass'){
      if(this.adjusting!==a.selected){
        this.adjusting=a.selected
        this.original=a.selected?{mu:a.selected.mu,r:a.selected.r}:null
        v.mass=1;v.size=1
      }
      slider('mass',t('Mass','Massa'),.1,10,.05,factor,()=>a.pointer.adjust())
      slider('size',t('Radius','Raio'),.3,3,.05,factor,()=>a.pointer.adjust())
    }else if(id==='heat')slider('heat',t('Intensity','Intensidade'),.1,4,.1,factor)
    else if(id==='material')choice('material',t('Substance','Substância'),materials.map((s,i)=>[i,s]))
    else if(id==='gravity'){
      v.gravity=a.gravity
      slider('gravity',t('Gravity','Gravidade'),0,10,.05,factor,x=>{a.gravity=x})
      action('resetG',t('Normal gravity','Gravidade normal'),()=>{a.gravity=1;this.show()})
    }else if(id==='anti')slider('anti',t('Annihilation radius','Raio de aniquilação'),10,110,1,percent)
    else if(id==='xray')slider('xray',t('Cutaway angle','Ângulo do corte'),-86,86,1,x=>x+'°',()=>a.pointer.rotateCut())
    if(a.selected&&['mass','material','hand','launch','spin','xray'].includes(id)){
      html+='<div class="selection">'+icon('aim',15)+label(a.selected,pt)+'</div>'
    }
    el.innerHTML=html;change.forEach(x=>x())
  }
  scenarios(){this.app.scenes.open()}
  update(){
    const a=this.app
    if(a.selected?.id!==this.lastId){
      this.lastId=a.selected?.id
      for(const id of toolKeys)$('tool-'+id).disabled=!allowed(id,a.selected)
      if(!allowed(this.active,a.selected))this.select('hand')
      else if(['mass','material','hand','launch','spin','xray'].includes(this.active))this.show()
    }
    if(a.debug){
      $('readout').hidden=false
      const count=a.fields.reduce((n,f)=>n+f.alive,0)+(a.ringCount||0)
      $('readout').textContent=num(count,0)+' '+t('particles','partículas')+'   ·   '+Math.round(a.fps)+' fps'
    }else $('readout').hidden=true
  }
}