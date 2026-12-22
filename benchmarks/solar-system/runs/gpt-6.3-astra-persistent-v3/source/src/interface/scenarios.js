import {text as t,$,button} from './ui.js'
import {solarSystem,body} from '../catalog.js'
import {X,Y,Z,O,PI,TAU,AU,DAY,DEG,unit,sub,add,mul,mad,rotate,cross,dot,len,approachState,escapeSpeed,random,ball} from '../math.js'
import {Field} from '../physics/field.js'
import {BATCH,STRIDE} from '../physics/solver.js'
import {HOME_DIR} from '../camera.js'
import {HOME} from '../chart.js'

const cards=[
 ['slow',t('Slow encounter','Encontro lento'),'1× · 0°'],
 ['grazing',t('Grazing blow','De raspão'),'2× · 55°'],
 ['fast',t('Fast head-on','Impacto frontal'),'5× · 0°'],
 ['birth',t('Birth of the Moon','Nascimento da Lua'),'1× · 45°'],
 ['tides',t('Planet and black hole','Planeta e buraco negro')],
 ['fall',t('The Moon falls','A queda da Lua')],
 ['intruder',t('The intruder','O intruso')],
 ['donut',t('Doughnut world','Mundo em anel')],
 ['giant',t('Earth meets Jupiter','Terra contra Júpiter')],
 ['storm',t('Asteroid storm','Chuva de asteroides')],
 ['binary',t('Two suns','Dois sóis')],
 ['dark',t('The Sun is gone','O Sol sumiu')]
]
const view=unit([-.15,.109,1])
const impacts={slow:[1,0],grazing:[2,55],fast:[5,0],birth:[1,45],giant:[1.15,13]}
export class Scenarios{
  constructor(app){this.app=app}
  open(){
    const p=$('popup')
    if(!p.hidden){p.hidden=true;return}
    p.hidden=false
    p.innerHTML='<h2>'+t('Scenarios','Cenários')+'</h2>'+button('close-menu','',t('Close','Fechar'),'close','close')+
      '<div class="scenes">'+cards.map(([key,word,n],i)=>'<button id="scene-'+key+'" data-tip="'+word+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+word+(n?'<small>'+n+'</small>':'')+'</button>').join('')+'</div>'
    $('close-menu').onclick=()=>p.hidden=true
    for(const [key] of cards)$('scene-'+key).onclick=()=>this.load(key)
  }
  load(key){
    const a=this.app,w=a.world,c=a.camera
    a.wipe()
    const create=(key,p=O,v=O)=>w.create(key,p,v)
    const frame=(range,dir=view,pivot=O)=>c.restore({pivot:[...pivot],range,dir:[...dir],focus:0,explore:c.explore})
    if(impacts[key]){
      const j=key==='giant'
      const [factor,angle]=impacts[key]
      const p=create(j?'jupiter':'earth'),q=create(j?'earth':'mars')
      p.angle=.32;q.angle=-.24
      const radial=rotate(X,Y,(angle===0?.51:angle===45?0:angle===55?-.69:.15))
      const tangent=rotate(radial,Y,PI/2)
      const contact=p.r+q.r
      Object.assign(q,approachState(p.mu+q.mu,contact,contact*2.95,escapeSpeed(p,q)*factor,angle*DEG,radial,tangent))
      // For an oblique approach, look across the direction of contact so
      // the two limbs stay visible when the projectile swings around.
      const dir=angle===45?[.148,.982,.098]:angle===55?[.245,.944,.222]:[.062,.89,.57]
      w.watch(p,q,{dir:unit(dir),instant:true})
    }else if(key==='tides'){
      const hole=create('hole'),world=create('earth')
      const mu=hole.mu+world.mu,r=820000,peri=265000
      const rad=rotate(X,Z,-1.29)
      Object.assign(world,approachState(mu,peri,r,Math.sqrt(2*mu/peri),PI/2,rad,rotate(rad,Z,PI/2)))
      w.watch(hole,world,{dir:unit([.014,-.23,1]),instant:true})
    }else if(key==='fall'){
      const planet=create('earth'),moon=create('moon',[360000,134775,0])
      w.watch(planet,moon,{dir:view,instant:true})
    }else if(key==='intruder'){
      const p=create('saturn')
      const mu=p.mu+398600,r=p.r*3.26,peri=p.r*1.79
      const alpha=Math.acos(2*peri/r-1)
      const radial=unit(cross(p.axis,Z)),side=p.axis
      const incoming=add(mul(radial,Math.cos(alpha)),mul(side,Math.sin(alpha)))
      const tangent=add(mul(radial,Math.sin(alpha)),mul(side,-Math.cos(alpha)))
      const q=create('earth')
      Object.assign(q,approachState(mu,peri,r,Math.sqrt(2*mu/peri),PI/2,incoming,tangent))
      a.debris.init()
      frame(10.1*p.r,unit([.13,.59,1]),mul(side,.88*p.r))
      w.action(p,1190,30)
      c.flight=null
    }else if(key==='donut'){
      const p=create('earth')
      p.sculpted=true
      const f=new Field(a,p.p)
      const points=[]
      const R=p.r,A=R*1.38,B=R*Math.sqrt(2/(3*PI*1.38))
      const h=R*.082,pitch=h/Math.SQRT2
      const bound=Math.ceil((A+B)/pitch)
      for(let i=-bound;i<=bound;i++)for(let j=-bound;j<=bound;j++)for(let k=-7;k<=7;k++){
        if((i+j+k)&1)continue
        const x=i*pitch,y=j*pitch,z=k*pitch
        if((Math.hypot(x,y)-A)**2+z*z<B*B)points.push([x,y,z])
      }
      const data=new Float32Array(Math.ceil(points.length/BATCH)*BATCH*STRIDE)
      points.forEach((q,i)=>data.set([...q,p.mu/points.length,0,0,0,.045,...mul(q,1/R),h*1.015,p.id,0,14,1,0,0,0,10],i*STRIDE))
      f.add(p,null,data);f.alive=points.length
      frame(R*7.67,unit([0,.44,1]))
    }else if(key==='storm'){
      const p=create('earth')
      const dir=unit([1,.46,.09])
      a.debris.scatter(p,mul(dir,p.r*5.2),mul(dir,-1),p.r*1.3,22,2784)
      frame(9.4*p.r,view,mul(dir,p.r*1.83))
      w.action(p,289,16)
      c.flight=null
    }else if(key==='binary'){
      const p=create('sun'),q=create('dwarf')
      const mass=p.mu+q.mu,d=.29*AU,s=Math.sqrt(mass/d)
      p.p=[-d*q.mu/mass,0,0];p.v=[0,0,s*q.mu/mass]
      q.p=[d*p.mu/mass,0,0];q.v=[0,0,-s*p.mu/mass]
      create('earth',[1.04*AU,0,0],[0,0,-Math.sqrt(mass/(1.04*AU))])
      frame(4.44e9,unit([-.35,.68,1]))
    }else if(key==='dark'){
      a.bodies=solarSystem()
      a.debris.init()
      a.bodies.shift()
      frame(HOME,HOME_DIR)
    }
  }
}