import {text as t,$,button} from './ui.js'
import {icon} from './icons.js'
import {O,Z} from '../math.js'

export class Tutorial{
  constructor(app){this.app=app}
  first(){
    try{if(localStorage.getItem('orbitarium.lesson'))return}catch{}
    this.open()
  }
  open(){
    const a=this.app,p=$('guide')
    if(!p.hidden)return this.close()
    try{localStorage.setItem('orbitarium.lesson','seen')}catch{}
    a.tools.select('hand')
    p.hidden=false;$('panel').hidden=true
    p.innerHTML='<h2>'+icon('hand',22)+t('Throw a planet','Arremesse um planeta')+'</h2>'+
      '<p>'+t('Try a throw with Mars and Earth. Restart brings back your Solar System.','Experimente arremessar Marte contra a Terra. Reiniciar traz seu Sistema Solar de volta.')+'</p><div class="lesson-actions">'+
      button('learn',t('Try it','Experimentar'),t('Set up two worlds','Posicionar dois mundos'),'','gold')+
      button('skip',t('Skip','Pular'),t('Continue in the sandbox','Continuar no sandbox'))+'</div>'
    $('skip').onclick=()=>this.close()
    $('learn').onclick=()=>this.practice()
  }
  practice(){
    const a=this.app
    a.wipe()
    const planet=a.world.create('earth',[10700,0,0])
    const rock=a.world.create('mars',[-13700,0,0])
    a.camera.restore({pivot:[...O],range:52100,dir:[...Z],focus:0,explore:true})
    a.world.holdUntil=Infinity
    this.lesson=true
    $('guide').hidden=false;$('panel').hidden=true
    $('tool-hand').classList.add('guide-mark')
    $('guide').innerHTML='<h2>'+icon('hand',22)+t('Use the Hand','Use a Mão')+'</h2><p>'+
      t('Drag Mars toward Earth. Let go while your mouse is still moving.','Arraste Marte em direção à Terra. Solte com o mouse ainda em movimento.')+'</p>'+
      button('skip',t('Skip','Pular'),t('Return to your system','Voltar ao seu sistema'),'','secondary')
    $('skip').onclick=()=>a.restart()
  }
  thrown(){
    if(!this.lesson)return
    this.close()
    this.app.ui.notice(t('Gravity takes it from here. Try the other tools below.','Agora é com a gravidade. Experimente as outras ferramentas abaixo.'),3000)
  }
  close(){
    clearTimeout(this.timer)
    if(this.lesson)this.app.world.holdUntil=0
    this.lesson=false
    $('guide').hidden=true
    $('panel').hidden=!this.app.sandbox
    $('tool-hand')?.classList.remove('guide-mark')
  }
}