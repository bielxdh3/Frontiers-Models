import {X,Y,Z,O,DEG,TAU,cross,dot,unit,add,mad,sub,mul,len,dist,clamp,rotate,escapeSpeed,approachState} from '../math.js'
import {label,types,special,isStar,isHole} from '../catalog.js'
import {orbitVelocity,strongest} from '../physics/orbits.js'
import {intercept,path,solveShot,previewShot} from '../physics/aim.js'
import Transfer from '../physics/transfer.worker.js?worker&inline'
import {pickPiece} from '../physics/pieces.js'
import {Field,template} from '../physics/field.js'
import {allowed,holeSizes} from './tools.js'
import {$,num,pt,text as t} from './ui.js'

const overlay='<svg id="brush" xmlns="http://www.w3.org/2000/svg"></svg>'
const stroke='stroke="#ffb271" stroke-width="1.5"'
const circle=(x,y,r,attr=stroke)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" '+attr+'/>'
const segment=(a,b,c,d,attr=stroke)=>'<path d="M'+a+' '+b+'L'+c+' '+d+'" '+attr+'/>'
const hint=(x,y,s)=>'<text x="'+clamp(x+21,12,innerWidth-248)+'" y="'+clamp(y-23,36,innerHeight-120)+'">'+s+'</text>'
const materials=[3540,7870,920,3030,1020]
const acoustic=[1.92,2.3,1.78,1.65,1.36]

export class Pointer{
  constructor(app){
    this.a=app
    this.cam=app.camera
    this.x=-100;this.y=-100;this.drag=null
    $('ui').insertAdjacentHTML('afterbegin',overlay)
    this.svg=$('brush')
    this.serial=0
  }
  get id(){return this.a.tools.active}
  get v(){return this.a.tools.values}
  cancel(){
    if(this.transfer){
      this.a.paused=this.transfer.paused
      this.transfer=null
      this.a.aim=null
    }
    if(this.drag?.held||this.drag?.pending)this.a.paused=this.drag.paused
    this.drag=null;this.a.aim=null
    this.svg.innerHTML=''
  }
  hit(x,y){
    const a=this.a,c=this.cam
    const solid=c.pick(x,y,17)
    if(solid&&solid.px>=3&&Math.hypot(x-solid.screen.x,y-solid.screen.y)<solid.px*.86)return solid
    let pick=null,best=Infinity
    for(const f of a.fields){
      if(!f.clusters||f.sleep)continue
      const anchor=f.members[0].b
      for(const group of f.clusters){
        const p=c.chart.local(group.location,anchor)
        const screen=c.project(p)
        if(screen.z<=0)continue
        const r=group.r*c.chart.get(anchor).scale
        const px=r*c.height/(.684*screen.z)
        const delta=Math.hypot(x-screen.x,y-screen.y)
        if(delta<clamp(px,10,49)&&delta<best){
          best=delta;pick={body:group.b,p,r,screen,px,chunk:{...group,p:group.location}}
        }
      }
    }
    return solid||pick
  }
  location(x,y,through=this.cam.pivot){
    const c=this.cam
    const normal=Math.abs(dot(c.forward,Y))>.29&&!c.focus?Y:c.forward
    return c.onPlane(x,y,through,normal)
  }
  onSurface(d,x,y){
    if(d.chunk)return d.chunk.p
    const cam=this.cam,b=d.body
    const ray=cam.ray(x,y),q=sub(d.p,cam.eye),distToPlane=dot(q,ray)
    const across=sub(mul(ray,distToPlane),q)
    const toPoint=mad(across,ray,-Math.sqrt(Math.max(0,d.r*d.r-dot(across,across))))
    return mad(b.p,unit(toPoint,unit(sub(cam.eye,d.p))),b.r)
  }
  handle(){
    const d=this.cam.chart?.get(this.a.selected)
    if(!d||d.screen.z<0||d.body.dispersed||d.body.field&&this.a.world.engaged)return
    const rad=Math.max(13,d.px)
    const x=d.screen.x-(rad+35)*.8,y=d.screen.y+(rad+35)*.6
    return {x,y,r:rad,screen:d.screen,d}
  }
  down(e){
    if(this.transfer)this.cancel()
    const a=this.a,c=this.cam,id=this.id
    const x=this.x=e.clientX,y=this.y=e.clientY
    const handle=id==='hand'?this.handle():null
    const aim=handle&&Math.hypot(x-handle.x,y-handle.y)<18
    const hit=aim?handle.d:this.hit(x,y)
    if(hit&&!allowed(id,hit.body)){
      a.ui.notice(t('This tool is unavailable on that body.','Esta ferramenta não funciona nesse corpo.'));return true
    }
    if(id==='hand'&&!hit)return false
    if(id==='gravity')return true
    if(hit&&id!=='bodies'&&id!=='sculpt'&&id!=='swarm'&&id!=='hole'){
      a.selected=hit.body
    }
    const b=hit?.body
    const point=hit?this.onSurface(hit,x,y):this.location(x,y)
    const drag=this.drag={x,y,lastX:x,lastY:y,hit,b,point,aim,paused:a.paused,down:performance.now(),moved:false,velocity:[0,0],last:performance.now(),duration:0,shift:e.shiftKey}
    if(b?.field&&!b.field.sleep&&['mass','material','spin','slice','bomb','launch','ring'].includes(id)){
      drag.pending=true;a.paused=true
      const parent={id:b.id,p:[...b.p]}
      pickPiece(a,drag,true).then(part=>{
        if(this.drag!==drag)return
        a.paused=drag.paused
        if(part){
          drag.b=part;a.selected=part
          if(c.focus===b.id){
            // Changing the address of an existing clump must not move
            // the observer. Keep following the pair's original centre.
            const fraction=part.mu/(b.mu+part.mu)
            c.focus=0;c.pivot=[...parent.p]
            c.auto=()=>b.field&&part.field===b.field?{
              pivot:mad(b.p,sub(part.p,b.p),fraction),range:c.goal
            }:null
          }
          const pos=c.chart.local(part.p,parent)
          const screen=c.project(pos)
          const px=part.r*c.chart.get(b).scale*c.height/(.684*Math.max(.001,screen.z))
          drag.hit={body:part,p:pos,screen,px,r:part.r*c.chart.get(b).scale}
          drag.point=this.onSurface(drag.hit,x,y)
        }
        drag.pending=false
        this.beginTool(drag)
        if(drag.latest)this.move(drag.latest)
        if(drag.up)this.up(drag.up)
      }).catch(error=>{console.error(error);this.cancel()})
      return true
    }
    this.beginTool(drag)
    return true
  }
  beginTool(drag){
    const a=this.a,c=this.cam,id=this.id
    const {x,y,b,hit,point}=drag
    if(id==='bodies'){
      $('notice').hidden=true
      const p=this.location(x,y)
      const source=strongest(p,a.bodies)
      let at=p
      const spec=types[this.v.key]
      if(source&&dist(source.p,p)<(source.r+spec.r)*1.05)at=mad(source.p,unit(sub(p,source.p)),(source.r+spec.r)*1.12)
      const v=this.v.orbit?orbitVelocity(at,a.bodies,null,a.gravity):source?.v||O
      drag.b=a.world.create(this.v.key,at,v)
      if(drag.b.ring)a.debris.ring(drag.b,...drag.b.ring)
      a.selected=drag.b
      drag.held=true;a.paused=true;drag.base=at
    }else if(id==='hole'){
      if(isHole(b)){a.world.remove(b);a.world.engaged=null}
      else{
        const p=this.location(x,y)
        const host=strongest(p,a.bodies)
        const hole=a.world.create('hole',p,host?.v)
        hole.mu=holeSizes[this.v.hole]
        a.selected=hole;$('notice').hidden=true
        if(host&&host!==hole)a.world.watch(host,hole,{force:true})
      }
    }else if(id==='nova')a.supernova(b,point)
    else if(id==='sculpt')a.paint(x,y,true)
    else if(id==='swarm')a.swarm(x,y,null)
    else if(!b){
      if(id==='anti')a.antimatter(null,point)
      else if(id!=='pull')a.ui.notice(t('Point at a world or a piece of debris.','Aponte para um corpo ou fragmento.'),1600)
    }else if(id==='mass'){a.tools.show()}
    else if(id==='material')this.compose(b,this.v.material)
    else if(id==='xray'){
      if(a.cut?.id===b.id)a.cut=null
      else{
        if(!isStar(b)&&!b.field){
          const f=a.world.materialize(b)
          f.sleep={center:[...O],axis:[...b.axis],rate:b.spin,angle:0}
        }
        a.cut={id:b.id,normal:[...c.dir]}
        this.rotateCut()
      }
    }else if(id==='launch')this.launch(b)
    else if(id==='anti')a.antimatter(b,point)
    else if(['hand','clone'].includes(id)){
      drag.base=[...(hit.chunk?.p||b.p)]
      drag.start=this.location(x,y,drag.base)
    }
    if(['slice','ring','bomb'].includes(id)&&b){
      drag.held=true;a.paused=true
    }
    if(['laser','heat','pull'].includes(id))this.continuous(.055)
    this.preview()
    return true
  }
  launch(target){
    const a=this.a,c=this.cam
    const b=a.world.create(this.v.projectile,O)
    const radius=target.r+b.r
    const speed=escapeSpeed(b,target)*Math.sqrt(a.gravity||1)*this.v.velocity
    const heading=unit(mad(c.right,c.up,.54))
    const tangent=unit(cross(c.dir,heading))
    const r=approachState(a.gravity*(b.mu+target.mu),radius,radius*2.87,speed,this.v.angle*DEG,heading,tangent)
    b.p=add(target.p,r.p);b.v=add(target.v,r.v)
    a.world.watch(target,b,{dir:c.dir,force:true})
    a.world.holdUntil=performance.now()+((c.chart.get(target)?.px??0)<80?1250:300)
  }
  move(e){
    const a=this.a,c=this.cam,d=this.drag,id=this.id
    const x=this.x=e.clientX,y=this.y=e.clientY
    this.shift=e.shiftKey
    if(!d)return
    const time=performance.now(),delta=time-d.last
    if(Math.hypot(x-d.x,y-d.y)>4)d.moved=true
    d.shift=e.shiftKey
    if(!d.moved)return
    if(d.pending){d.latest=e;return}
    if((id==='hand'||id==='clone')&&d.b?.field&&!d.tested&&!d.aim&&!d.b.field.sleep){
      d.tested=true;d.latest=e;d.pending=true;a.paused=true
      pickPiece(a,d).then(part=>{
        if(this.drag!==d)return
        if(part){
          d.hit={...d.hit,chunk:part}
          d.base=part.p
          d.start=this.location(d.x,d.y,d.base)
        }
        d.pending=false
        this.move(d.latest)
        if(d.up)this.up(d.up)
      }).catch(error=>{console.error(error);this.cancel()})
      return
    }
    if(id==='hand'||id==='bodies'||id==='clone'){
      if(!d.held){
        d.held=true;a.paused=true
        if(id==='clone'){
          d.b=a.clone(d.b,d.hit.chunk)
          if(!d.b){this.cancel();return}
          a.selected=d.b
          if(d.hit.chunk)d.hit={...d.hit,chunk:null}
        }
        if(!d.aim&&c.focus===d.b.id){c.focus=0;c.pivot=[...d.base]}
        c.stop(false)
      }
      const scale=1000/Math.max(5,delta)
      const k=delta>80?1:.54
      const vx=(x-d.lastX)*scale,vy=(y-d.lastY)*scale
      d.velocity=[mixSpeed(d.velocity[0],vx,k),mixSpeed(d.velocity[1],vy,k)]
      const body=d.b
      if(!d.aim&&id!=='bodies'){
        const shift=e.shiftKey?mul(Y,(d.y-y)*c.range*.684/c.height):sub(this.location(x,y,d.base),d.start)
        const target=add(d.base,shift)
        if(body.field){
          const f=body.field
          a.world.wake(f)
          const from=d.hit.chunk?(d.previous||d.base):body.p
          const member=f.members.find(m=>m.b===body)
          const options=d.hit.chunk?.mask?{mask:true}:d.hit.chunk?{hit:from,radius:d.hit.chunk.r*1.35}:{first:member.start,count:member.count}
          a.edit(f,'transform',{body,shift:sub(target,from),...options})
          d.previous=target
        }
        if(!d.hit.chunk)body.p=target
      }
      if(id!=='clone'){
        let [dx,dy]=d.aim?[d.x-x,d.y-y]:id==='bodies'?[x-d.x,y-d.y]:d.velocity
        const mag=Math.hypot(dx,dy),speed=60*(1-Math.exp(-mag/(d.aim||id==='bodies'?143:960)))
        dx/=mag||1;dy/=mag||1
        const start=d.aim||id==='bodies'?c.project(c.chart.at(body.p)):{x,y}
        let best,score=Infinity,offset=0
        for(const other of c.chart.bodies){
          if(other.body===body||other.screen.z<=0)continue
          const rx=other.screen.x-start.x,ry=other.screen.y-start.y
          const along=rx*dx+ry*dy
          const across=rx*dy-ry*dx
          const window=Math.max(30,other.px+Math.min(82,d.hit?.px||11))
          if(along<-4||Math.abs(across)>window+Math.min(49,along*.15))continue
          // Prefer a world centred on the aiming ray. A close moon at
          // the edge of the snap area must not block a distant direct hit.
          const cost=Math.abs(across)/window+.00023*along
          if(cost<score){score=cost;best=other.body;offset=clamp(across/window,-.97,.97)}
        }
        const pos=body.p,dominant=strongest(pos,a.bodies,body)
        const direction=unit(mad(mul(c.right,dx),c.up,-dy))
        const plane=Math.abs(dot(c.forward,Y))>.29&&!c.focus?Y:c.forward
        const projected=unit(mad(direction,c.forward,-dot(direction,plane)/dot(c.forward,plane)),direction)
        if(best&&!d.hit?.chunk){
          const tangent=unit(cross(c.forward,sub(pos,best.p)))
          d.solution=intercept(a,body,best,Math.max(.25,speed),offset,tangent)
        }else{
          const aim=e.shiftKey?mul(Y,-Math.sign(dy)):projected
          d.solution={speed,v:mad(dominant?.v||O,aim,speed)}
        }
        const preview=d.solution.target?previewShot(a,d.solution):d.solution.v
        const src=d.hit?.chunk?{...body,id:-1,p:d.previous||d.base,mu:d.hit.chunk.mu||body.mu,r:d.hit.chunk.r}:body
        a.aim=path(a,src,preview,d.solution.target)
      }
    }else if(id==='spin'&&d.b){
      const b=d.b,center=d.hit.screen
      const prev=Math.atan2(d.lastY-center.y,d.lastX-center.x)
      const now=Math.atan2(y-center.y,x-center.x)
      const turn=Math.atan2(Math.sin(prev-now),Math.cos(prev-now))
      const dw=turn*.32*this.v.spin*Math.sqrt(b.mu/b.r**3)
      if(isStar(b)){b.spin+=dw;b.flat=clamp(.46*b.spin*b.spin*b.r**3/b.mu,0,1.25)}
      else{
        const f=a.world.materialize(b)
        a.edit(f,'spin',{body:b,axis:c.dir,power:dw})
      }
      a.world.action(b,330)
    }else if(id==='sculpt')a.paint(x,y,false)
    else if(id==='swarm')a.swarm(x,y,d)
    d.lastX=x;d.lastY=y;d.last=time
  }
  up(e){
    const a=this.a,c=this.cam,d=this.drag,id=this.id
    if(!d)return
    if(d.pending){d.up=e;return}
    this.drag=null;a.aim=null
    if(d.held)a.paused=d.paused
    const b=d.b
    if(!b)return
    if(id==='hand'&&!d.moved){
      if(e.detail>=2)this.a.fly(b)
      return
    }
    if(id==='bodies'&&!d.moved){
      if(a.bodies.length===1||c.range>b.r*1500)a.fly(b)
      return
    }
    if(id==='hand'||id==='bodies'||id==='clone'){
      if(!d.moved)return
      const shot=d.solution,still=!d.launched&&(!shot||!d.aim&&id!=='bodies'&&performance.now()-d.last>142||shot.speed<.5)
      const overlap=a.bodies.find(v=>v!==b&&!v.dispersed&&dist(v.p,b.p)<1.06*(v.r+b.r))
      if(overlap&&!d.hit?.chunk){
        const old=b.p,before=b.v
        b.p=mad(overlap.p,unit(sub(b.p,overlap.p),c.right),(b.r+overlap.r)*1.4)
        b.v=orbitVelocity(b.p,a.bodies,b,a.gravity)
        if(b.field)a.edit(b.field,'transform',{shift:sub(b.p,old),motion:sub(b.v,before)})
        c.frame(mad(overlap.p,sub(b.p,overlap.p),.37),c.dir,(b.r+overlap.r)*4.14,1.5)
        a.ui.notice(t('Placed beside ','Posicionado ao lado de ')+label(overlap,pt))
        return
      }
      if(!still&&shot.target&&a.gravity&&a.bodies.length>2&&dist(b.p,shot.target.p)>120*(b.r+shot.target.r)&&!d.launched){
        return this.computeTransfer(d,e)
      }
      const old=[...b.v]
      const v=d.launched??(still?(id==='clone'?old:orbitVelocity(b.p,a.bodies,b,a.gravity)):shot.target?solveShot(a,shot):shot.v)
      if(b.field){
        if(d.hit?.chunk?.mask)a.edit(b.field,'transform',{mask:true,motion:sub(v,d.hit.chunk.v)})
        else if(d.hit?.chunk)a.edit(b.field,'velocity',{hit:d.previous||d.base,radius:d.hit.chunk.r*1.5,motion:sub(v,b.field.v)})
        else{
          const m=b.field.members.find(m=>m.b===b)
          a.edit(b.field,'transform',{motion:sub(v,old),first:m.start,count:m.count})
        }
      }
      if(!d.hit?.chunk)b.v=v
      if(!still&&shot.target){
        a.world.watch(shot.target,b,{force:true})
        a.tutorial?.thrown()
      }else if(!still)a.world.action(b,520)
    }else if(id==='slice'){
      const across=unit(mad(mul(c.right,e.clientX-d.x),c.up,d.y-e.clientY),c.right)
      const normal=unit(cross(c.dir,across))
      const hit=d.moved?d.point:b.p
      const f=a.world.materialize(b)
      a.edit(f,'slice',{body:b,hit,axis:normal,radius:b.r*.13,power:this.v.slice*Math.sqrt(b.mu/b.r)})
      a.world.action(b,286)
    }else if(id==='bomb'){
      const strength=clamp((performance.now()-d.down)/1680,.095,1)
      const hit=this.v.core?b.p:d.point
      if(isStar(b))a.flare(b,d.point,strength*3)
      else{
        const f=a.world.materialize(b)
        a.edit(f,'bomb',{body:b,hit,radius:b.r*(.24+strength*1.35),power:Math.sqrt(2*b.mu/b.r)*(1.25+strength*1.23)})
      }
      a.world.action(b,220)
      if($('charge'))$('charge').style.width='0'
    }else if(id==='ring')a.ring(b,d,e)
  }
  computeTransfer(d,e){
    const a=this.a,s=d.solution
    const bodies=a.bodies.map(({mu,r,p,v})=>({mu,r,p,v}))
    const shot={...s,source:a.bodies.indexOf(s.source),target:a.bodies.indexOf(s.target)}
    const serial=++this.serial
    this.transfer=d;a.paused=true
    const commit=v=>{
      if(this.transfer!==d)return
      this.transfer=null;d.launched=v
      this.drag=d
      this.up(e)
    }
    try{
      this.worker??=new Transfer()
      this.worker.onmessage=event=>{if(event.data.serial===serial)commit(event.data.v)}
      this.worker.onerror=()=>{this.worker.terminate();this.worker=null;commit(solveShot(a,s))}
      this.worker.postMessage({serial,bodies,shot,gravity:a.gravity})
    }catch{commit(solveShot(a,s))}
  }
  continuous(dt){
    const d=this.drag
    if(!d||this.a.paused&&d.held)return
    const a=this.a,id=this.id,c=this.cam
    d.duration+=dt
    if(id==='bomb'&&$('charge'))$('charge').style.width=clamp(d.duration/1.68)*100+'%'
    if(!['laser','pull','heat'].includes(id))return
    const direct=this.hit(this.x,this.y)
    const b=d.b||direct?.body||a.selected||strongest(this.location(this.x,this.y),a.bodies)
    if(!b||!allowed(id,b))return
    d.b=b
    const draw=c.chart.get(b)
    if(!draw)return
    const hit=direct?.chunk?.p??this.onSurface(draw,this.x,this.y)
    const shift=d.shift?-1:1
    if(isStar(b)&&!(id==='heat'&&shift<0)){
      a.flare(b,hit,dt*3)
    }else if(id==='pull'&&special(b)){
      const point=c.onPlane(this.x,this.y,b.p)
      b.v=mad(b.v,unit(sub(point,b.p)),shift*this.v.pull*dt*44)
    }else if(!special(b)){
      const f=a.world.materialize(b)
      const v=Math.sqrt(b.mu/b.r)
      if(id==='laser'){
        a.edit(f,'laser',{body:b,hit,axis:c.ray(this.x,this.y),radius:b.r*this.v.beam*.01,power:dt*12*this.v.laser,values:[b.r*(.19+clamp(d.duration*.6)*2.1)]})
      }else if(id==='pull'){
        const point=c.onPlane(this.x,this.y,b.p)
        const radius=b.r*(this.v.pull<1?4.1:1.18)
        a.edit(f,'pull',{body:b,hit:point,radius,power:shift*dt*v*this.v.pull*1.78})
      }else{
        a.edit(f,'heat',{body:b,hit,radius:b.r*.56,power:shift*dt*this.v.heat*5})
      }
    }
    a.world.action(b,id==='pull'?190:155)
  }
  compose(b,index){
    const a=this.a
    const mu=4*Math.PI/3*b.r**3*materials[index]*6.6743e-11
    const k=mu/b.mu
    b.heat=index===3?1.65:index===2?-.5:0
    if(b.field){
      a.world.wake(b.field)
      a.edit(b.field,'material',{body:b,mass:k,values:[index,Math.sqrt(k)*acoustic[index]/acoustic[b.mat],b.heat]})
      b.field.solver.dt/=Math.max(1,Math.sqrt(k))
    }
    b.modified=true;b.mu=mu;b.mat=index
  }
  adjust(){
    const a=this.a,b=a.selected,s=a.tools.original
    if(!b||!s)return
    const r=s.r*this.v.size,mu=s.mu*this.v.mass
    if(b.field){
      const k=r/b.r,m=mu/b.mu
      a.world.wake(b.field)
      const speed=Math.sqrt(m/k)
      a.edit(b.field,'transform',{body:b,local:true,mass:m,values:[k,speed],motion:mul(sub(b.v,b.field.v),1-speed)})
      const mixed=b.field.members.length>1
      b.field.solver.h*=mixed?Math.max(k,1):k
      b.field.solver.dt*=mixed?Math.min(k/speed,1):k/speed
    }
    b.r=r;b.mu=mu
    if(this.cam.focus===b.id)this.cam.goal=Math.max(this.cam.goal,b.r*3.75)
  }
  rotateCut(){
    if(this.a.cut)this.a.cut.normal=rotate(this.cam.dir,this.cam.up,this.v.xray*DEG)
  }
  preview(){
    const a=this.a,c=this.cam,d=this.drag,id=this.id,x=this.x,y=this.y
    let svg=''
    if(!a.sandbox||a.hidden||a.debug||a.playback){this.svg.innerHTML='';return}
    const handle=id==='hand'?this.handle():null
    if(handle&&!d?.held){
      const {x,y,screen,r}=handle
      svg+=segment(screen.x-r*.8,screen.y+r*.6,x,y,stroke+' stroke-dasharray="3 4"')
      svg+='<circle cx="'+x+'" cy="'+y+'" r="12" fill="#171512" '+stroke+'/>'
      svg+=segment(x-5,y,x+5,y)+segment(x,y-5,x,y+5)
    }
    if(d?.solution){
      const s=d.solution
      svg+=hint(x,y,num(s.speed)+' km/s')
      if(s.target){
        const h=c.chart.get(s.target)
        if(h){
          svg+=circle(h.screen.x,h.screen.y,Math.max(16,h.px+8))
          svg+=hint(x,y+24,label(s.target,pt)+' · '+num(s.impact)+' km/s · '+num(Math.abs(s.angle)/DEG,0)+'°')
        }
      }
      if(d.aim)svg+=segment(d.x,d.y,x,y,stroke+' stroke-dasharray="4 4"')
    }else if(id!=='hand'&&x>0&&y>0&&document.elementFromPoint(x,y)===$('space')){
      const hit=d?.hit||this.hit(x,y)
      const r=hit?.px??64
      if(id==='slice')svg+=d?segment(d.x,d.y,x,y):segment(x-r,y,x+r,y,stroke+' stroke-dasharray="6 5"')
      else if(id==='ring'&&d&&hit){
        const h=hit.screen
        svg+=circle(h.x,h.y,Math.max(r*1.2,Math.hypot(x-h.x,y-h.y)))
      }else if(id==='launch'&&hit){
        const h=hit.screen
        const k=this.v.angle*DEG
        const qx=h.x+r*.79*Math.sin(k),qy=h.y-r*.79*Math.cos(k)
        svg+=circle(qx,qy,12)+segment(qx,qy,qx+105,qy-60,stroke+' stroke-dasharray="5 5"')
        svg+=hint(x,y,num(escapeSpeed(hit.body,types[this.v.projectile])*Math.sqrt(a.gravity||1)*this.v.velocity)+' km/s · '+this.v.angle+'°')
      }else if(id!=='gravity'){
        const size=({sculpt:this.v.brush*.01*innerHeight,swarm:this.v.cloud*.01*innerHeight,laser:this.v.beam*.01*r,
          heat:r*.43,anti:r*.01*this.v.anti,bomb:r*(.18+clamp((d?.duration||0)/1.68)),hole:19,pull:.47*r,bodies:clamp(types[this.v.key].r*innerHeight/(c.range*.684),6,240)})[id]??15
        const xx=id==='bomb'&&this.v.core&&hit?hit.screen.x:x
        const yy=id==='bomb'&&this.v.core&&hit?hit.screen.y:y
        svg+=circle(xx,yy,clamp(size,6,451),stroke+' opacity=".85"')
        if(id==='laser'&&d)svg+=segment(x+147,y-236,x,y,'stroke="#ffcf91" stroke-width="1.8"')
      }
    }
    if(this.last!==svg){this.svg.innerHTML=svg;this.last=svg}
  }
}
function mixSpeed(a,b,t){return a+(b-a)*t}