import * as T from 'three';
import {circuit,clamp,wrap,angle} from './track.js';
import {start,drive,dt} from './drive.js';
import {race,inputs,progress} from './race.js';
import {overhead,chase} from './view.js';
import {ground} from './ground.js';
import {pipeline,resources,V} from './render.js';
import {createCar,cockpitView,colors,numbers} from './car.js';
import {surfaces} from './surfaces.js';
import {scenery} from './scenery.js';
import {district,lighting} from './district.js';
import {display,showMenu} from './ui.js';
import {samples,mixer,record} from './sound.js';
const $=q=>document.querySelector(q),params=new URLSearchParams(location.search),dev=params.has('dev');
const {cos,sin,abs,min,max,hypot,PI}=Math;
function load(value,phase){
 $('#loader h1').textContent=phase;$('#loader progress').value=value;$('#loader output').value=Math.round(value)+'%'
}
const frame=()=>new Promise(ok=>requestAnimationFrame(ok));
async function boot(){
 const data=await (await fetch('track.json')).json(),t=circuit(data);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,innerWidth/innerHeight,.055,1450);
 const cfg={model:0,color:0,distance:0,get laps(){return this.distance?6:3},difficulty:1,night:0,quality:1,master:.82,sfx:.94,music:.37};
 const audioFiles=samples();
 const assets=await resources(['hide','tire','metal','road','sand','cliff','stone','wood','bark','dirt','curb','blade','leaf','plaster','roof','brick'],f=>load(f*64,'Loading coast'));
 const encoded=await audioFiles;
 load(65,'Shaping roads');await frame();
 const pipe=pipeline(scene,cam,assets);
 ground(scene,t,surfaces(t,assets));
 const clock={value:0},night={value:0};
 const props=scenery(t,scene,assets,clock,night);
 load(73,'Planting hills');await frame();
 const town=district(t,scene,assets,props,night),lights=lighting(scene,t,props,town);
 const models=Array.from({length:7},(_,i)=>createCar(assets,i===6||i!==0&&i%2===1,i%6));
 models.forEach(m=>scene.add(m.car));
 let active=[],world=dev?t.validateWorld():null;
 const ui=display(t);
 let keys={},mode='',previous='menu',r,showcase=0,delay=0,inside=false,auto=false,frozen=params.has('still'),audio,acc=0;
 let last=0,delta=0,snap=true,stage=-1,recorder,recorded,composite,output,busy=false,oldButtons=[],currentQuality=1;
 const cameraErrors=[],audit={frames:0,minGround:Infinity,turns:0};
 const fxs=[],sparks=new T.Group();scene.add(sparks);
 for(let j=0;j<31;j++){
  const obj=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{tint:{value:new T.Color()},opacity:{value:0}},transparent:true,depthWrite:false,
    vertexShader:'varying vec2 u; void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 u; uniform vec3 tint; uniform float opacity; void main(){float a=clamp(1.-2.*length(u),0.,1.);gl_FragColor=vec4(tint,opacity*a*a);}'}));
  sparks.add(obj);obj.visible=false;fxs.push(obj)
 }
 function particles(c){
  for(let j=0;j<fxs.length;j++){
   const o=fxs[j],f=((clock.value*(c.boost?6.5:2.42)+j*.343)%1),s=j%2?1:-1;
   o.visible=!inside&&(c.boost||c.surface==='sand'||c.surface==='dirt'||abs(c.slip)>.057)&&abs(c.v)>4;
   if(!o.visible)continue;
   const x=s*(c.boost?.679:.84)+.087*sin(j*81+f*7),z=(c.boost?2.3:1.45)+f*(c.boost?.94:3.01);
   o.position.set(c.x+cos(c.h)*x-sin(c.h)*z,c.y+.213+f*f*(c.boost?.17:.79)-c.grade*z,c.z+sin(c.h)*x+cos(c.h)*z);
   o.quaternion.copy(cam.quaternion);o.material.uniforms.tint.value.set(c.boost?(j%3?0x47c9ff:0xff7a29):c.surface==='road'?0xdededd:0xcdb08a).multiplyScalar(c.boost?3.3:1);
   o.scale.setScalar(c.boost?.169*(1-f):.31+f*.81);o.material.uniforms.opacity.value=(1-f)*(c.boost?.9:.16)
  }
 }
 function livery(){
  active=[models[cfg.model?6:0],...models.slice(1,6)];
  active.forEach((m,i)=>{
   let color=(cfg.color+i)%6;m.paint.color.set(colors[color]);
   let ctx=m.code.ctx;ctx.fillStyle='#f3f2ea';ctx.fillRect(0,0,512,208);ctx.fillStyle='#101619';ctx.font='italic 900 200px Arial';ctx.textAlign='center';ctx.fillText(numbers[color],256,177);m.code.tex.needsUpdate=true;
   ctx=m.plate.ctx;ctx.fillStyle='#f8f1dd';ctx.fillRect(0,0,512,128);ctx.fillStyle='#1a2027';ctx.font='bold 82px Arial';ctx.textAlign='center';ctx.fillText((m===models[6]||i%2?'VELA':'ORSA')+' '+numbers[color],256,95);m.plate.tex.needsUpdate=true
  })
 }
 function environment(){
  night.value=cfg.night;pipe.lighting(!!cfg.night);
  if(currentQuality!==cfg.quality){currentQuality=cfg.quality;pipe.size(!!cfg.quality)}
 }
 function reset(){
  r=race(t,cfg);r.length=t.L;inside=false;acc=0;keys={};snap=true;
  for(let m of models)m.car.visible=false;
  active.forEach(m=>m.car.visible=true)
 }
 function setMode(next){
  mode=next;snap=true;showMenu(mode,cfg,r);
  if(mode==='intro')delay=5;
  if(mode==='count'){delay=3;stage=4}
  if(mode==='results')audio?.tone(1047,.54,.18)
 }
 function unlock(){
  audio??=mixer(encoded,t,cfg);audio.ctx.resume();return audio.loaded
 }
 function action(key){
  if(key==='settings')previous=mode;
  if(key==='back')key=previous;
  if(key==='resume')key='race';
  if(key==='restart'||key==='start'){reset();key='intro'}
  if(key==='menu'){reset();auto=false}
  if(key==='garage'||key==='setup'||key==='menu')showcase=0;
  setMode(key)
 }
 function toggle(){
  if(mode==='race'){inside=!inside;audit.turns++;snap=true}
 }
 function pause(){
  if(mode==='race')setMode('pause');
  else if(mode==='pause')setMode('race');
  else if(mode==='settings')action('back')
 }
 $('#menu').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  unlock();audio.tone(b.classList.contains('primary')?824:554);
  if(b.dataset.opt){cfg[b.dataset.opt]=Number(b.dataset.index);environment();livery();showMenu(mode,cfg,r)}
  else action(b.dataset.action)
 };
 $('#menu').oninput=e=>{let key=e.target.dataset.volume;if(key){cfg[key]=Number(e.target.value);audio?.volume()}};
 window.addEventListener('keydown',e=>{
  if(e.repeat)return;
  keys[e.code]=true;
  if(e.code==='KeyC')toggle();if(e.code==='Escape')pause();
  if(e.code==='Enter'&&e.target===document.body)$('#menu button.primary')?.click();
  if(e.code.startsWith('Arrow'))e.preventDefault()
 });
 window.addEventListener('keyup',e=>keys[e.code]=false);
 window.addEventListener('blur',()=>{keys={};if(mode==='race'&&!dev)pause()});
 window.addEventListener('resize',()=>pipe.size(!!cfg.quality));
 function gamepad(){
  const game=navigator.getGamepads?.()[0];
  if(game){
   const b=game.buttons.map(k=>k.pressed);
   if(b[3]&&!oldButtons[3])toggle();
   if(b[9]&&!oldButtons[9])pause();
   if(b[0]&&!oldButtons[0]&&mode!=='race')$('#menu button.primary')?.click();
   oldButtons=b
  }return game
 }
 function update(seconds){
  const pad=gamepad(),u=inputs(keys,pad);
  if(mode!=='pause'&&mode!=='settings')clock.value+=seconds;
  showcase+=seconds;
  if(mode==='intro'||mode==='count'){
   delay-=seconds;
   if(mode==='count'&&Math.ceil(delay)<stage){stage=Math.ceil(delay);audio?.tone(stage>0?490:965,stage>0?.135:.41,.24)}
   if(delay<=0){setMode(mode==='intro'?'count':'race');seconds=0}
  }
  if(mode==='race'){
   acc+=seconds;
   while(acc>=dt){
    r.step(u,auto);acc-=dt;
    if(r.state.cars[0].finish){setMode('results');break}
   }
  }
  audio?.update(r,['intro','count','race'].includes(mode))
 }
 function restoreCam(){
  cam.up.set(0,1,0);cam.far=1450;cam.fov=60;cam.updateProjectionMatrix()
 }
 function compose(id=0){
  const cars=r.state.cars,c=cars[0],m=active[0],garage=!id&&['menu','garage','setup','results','settings'].includes(mode)&&!(mode==='settings'&&previous==='pause');
  const cockpit=id===15||(!id&&inside);
  restoreCam();
  for(let j=0;j<cars.length;j++){
   const model=active[j],b=cars[j];model.car.visible=(!j||(!garage&&![2,3,9,11,12].includes(id)))&&hypot(b.x-c.x,b.z-c.z)<230;
   if(model.car.visible)model.sync(b,!j&&cockpit)
  }
  if(garage||mode==='intro'||id===2){
   const isIntro=mode==='intro'&&!id;
   const a=id===2?.712:isIntro?1.51+(5-delay)*.336:mode==='garage'?.48+showcase*.263:.82+.21*sin(showcase*.217);
   const radius=id===2?6.226:isIntro?6.5+delay*1.44:7.85;
   cam.position.set(c.x+sin(a)*radius,c.y+(id===2?.86:isIntro?1.39+delay*.71:1.21),c.z-cos(a)*radius);
   const shift=garage?1.49:0;cam.lookAt(c.x+cos(a)*shift,c.y+.742,c.z+sin(a)*shift);
   cam.fov=garage?37.5:isIntro?56:37;
  }else if(id===12)overhead(cam,t);
  else if(id===3){cam.position.set(17.4,2.15,-78);cam.lookAt(22,.38,-89);cam.fov=57}
  else if(id===4){let p=t.at(c.s+6,-3.6);cam.position.set(p.x,p.y+2.97,p.z);cam.lookAt(c.x+5,c.y+.6,c.z+7)}
  else if(id===9){let p=t.at(c.s+7,3.89),q=t.at(c.s+15,5.37);cam.position.set(p.x,p.y+.46,p.z);cam.lookAt(q.x,q.y-.6,q.z);cam.fov=57}
  else if(id===11){
   let h=town.houses.find(o=>o.s>1370&&!o.tier&&o.d>0);
   let p=t.at(h.s-3.6,2.26);
   cam.position.set(p.x,p.y+1.37,p.z);cam.lookAt(c.x,c.y+1.23,c.z);cam.fov=48
  }else if(cockpit)cockpitView(cam,m,c);
  else chase(cam,c,t,delta,snap||id>0);
  snap=false;cam.updateProjectionMatrix();
  lights.update(garage||id===2?[c]:cars,!!cfg.night);particles(c);
  for(let sect of props.sections){
   const d=sect.boundingSphere.center.distanceTo(cam.position)-sect.boundingSphere.radius;
   const small=['leaf','blade','bark'].includes(sect.name);
   sect.visible=id===12||d<(small?(cfg.quality?252:142):380);
   sect.castShadow=d<(cfg.quality?138:72)
  }
  if(dev&&mode==='race'&&!id){
   const ground=t.ray(cam.position.x,cam.position.z,c.s-4);
   audit.frames++;audit.minGround=min(audit.minGround,cam.position.y-ground);
   if(!(cam.position.y>ground+.12)||!cockpit&&abs(t.nearest(cam.position.x,cam.position.z,c.s-4).d)>c.p.w+1.34)cameraErrors.push({s:c.s,ground,y:cam.position.y});
  }
  pipe.show(garage||cockpit||[2,3,9,11,12].includes(id)?0:abs(c.v));
  ui.render(r,id?([2,3,9,11,12].includes(id)?'static':'race'):mode,delay,cfg);
  if(id===12)ui.overview();
  if(output){output.drawImage(pipe.renderer.domElement,0,0);output.drawImage(ui.hud,0,0)}
 }
 function shot(id,hatch=false,atS,low=false){
  frozen=true;cfg.model=+hatch;cfg.color=hatch?1:0;cfg.night=+(id===13||id===14);cfg.quality=+(id!==10&&!low);
  environment();livery();reset();mode='race';showMenu('race',cfg,r);clock.value=1;
  let s=atS??({1:-44,2:-18,3:52,4:645,5:1274,6:2758,7:2040,8:447,9:657,10:1274,13:-52,14:1274,15:824})[id]??0,d=0;
  if(id===11){let h=town.houses.find(o=>o.s>1370&&!o.tier&&o.d>0);s=h.s;d=h.d-7.68}
  for(let j=0;j<6;j++){
   const gap=j?(id===8?[0,1.6,9,11,21,27]:[0,18,26,43,57,71])[j]:0;
   let lateral=j?j%2?-1.96:1.96:id===8?1.73:d;
   const c=start(t,s+gap,lateral,j);c.steer=id===15?.117:0;
   c.v=[2,3,11,12].includes(id)?0:27;c.rpm=6755;c.gear=4;c.dist=s+gap;c.best=Infinity;c.lapStart=0;c.lap=0;
   r.state.cars[j]=c;
  }
  r.state.time=s<0?2.21:s/27+3;
  if(atS===undefined&&[1,4,5,6,7,8,10,13,14,15].includes(id)){
   // Rolling starts and a short simulation approach keep the chase and cabin
   // frames reproducible while using the race controller and every contact.
   const gaps=id===8?[0,1.15,7.2,11.8,21.83,27.11]:[0,17.8,25,43,57,71];
   for(let j=0;j<6;j++){
    const lane=j?(j%2?-1.85:1.85):id===8?1.85:0;
    const b=r.state.cars[j],spawn=s-36+gaps[j];
    Object.assign(b,start(t,spawn,lane,j),{v:24,gear:3,rpm:7020,aim:lane,target:lane,next:Math.max(0,Math.ceil(spawn*t.checkpoints.length/t.L)),lapStart:0,lap:0,invalid:0,goal:cfg.laps,change:1e4,dist:spawn});
   }
   r.state.time=Math.max(.8,(s-36)/27+3);
   for(let j=0;j<310&&r.state.cars[0].s<s;j++)r.step({},true);
  }
  if(id===12){
   const old=scene.fog;scene.fog=new T.FogExp2(0x99bac4,.00001);compose(id);scene.fog=old
  }else compose(id)
 }
 function loop(now){
  if(!frozen){
   delta=clamp((now-last)*.001,0,.15);update(delta);compose()
  }
  last=now;requestAnimationFrame(loop)
 }
 load(84,'Warming engines');await frame();
 livery();reset();pipe.register();setMode('menu');
 for(let m of models)m.car.visible=true;
 await pipe.renderer.compileAsync(scene,cam);
 reset();
 load(96,'Starting grid');await frame();compose();
 $('#loader').hidden=true;requestAnimationFrame(loop);
 if(dev){
  window.dev={
   world:{...world,houses:town.houses.length},shot,get mode(){return mode},cfg,
   get status(){return {mode,inside,cfg,cameraErrors,audit,audio:audio?.stats(),...r.summary()}},
   freeze(value){frozen=value;last=performance.now()},auto(value){auto=value},paint(){compose()},
   advance(seconds,render=false){update(seconds);if(render)compose();return this.status},
   control(){const c=r.state.cars[0];return {speed:c.v,charge:c.nitro,yaw:angle(c.h-c.p.h),lane:c.lane}},
   placePlayer(){r.state.cars[0]=start(t,2,0);Object.assign(r.state.cars[0],{next:1,lap:0,lapStart:0,best:Infinity,goal:3,invalid:0})},
   cut(){
    let b=start(t,-2);Object.assign(b,{next:0,lap:0,best:Infinity,goal:3,invalid:0});
    for(let i=0;i<=t.checkpoints.length;i++){let s=t.L*i/t.checkpoints.length;b.s=s+.1;b.lane=i===7?8:0;progress(t,b,s-.1,2*i)}
    return {laps:b.lap,invalid:b.invalid}
   },
   async beginRecording(){
    await audio.loaded;
    composite=document.createElement('canvas');composite.width=1920;composite.height=1080;output=composite.getContext('2d',{alpha:false});
    recorder=await record(audio,composite);auto=true;this.freeze(false)
   },
   async endRecording(){
    this.freeze(true);recorded=await recorder();output=null;
    return {peakDB:recorded.peakDB,seconds:recorded.seconds,bytes:recorded.video.size,...audio.stats()}
   },
   async bytes(name,offset){
    const b=await recorded[name].slice(offset,offset+524288).arrayBuffer();
    const arr=new Uint8Array(b);let str='';
    for(let i=0;i<arr.length;i+=16384)str+=String.fromCharCode(...arr.subarray(i,i+16384));
    return btoa(str)
   },
   get length(){return t.L},
   get live(){return {pipe,models,scene,t,assets,town,lights,props,r,cam,ui,audio}},
   environment,compose,reset,setMode
  }
 }
}
boot().catch(e=>{document.querySelector('#loader h1').textContent='Load failed';throw e})
