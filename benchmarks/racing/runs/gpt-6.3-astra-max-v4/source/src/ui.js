import {numbers,colors} from './car.js';
import {drivers} from './race.js';
import {clamp,wrap} from './track.js';
const pad=n=>String(n).padStart(2,'0');
export function timer(s){
 if(!Number.isFinite(s))return '–:––.–––';
 return Math.floor(s/60)+':'+pad(Math.floor(s)%60)+'.'+String(Math.floor(s*1000)%1000).padStart(3,'0')
}
export function showMenu(mode,cfg,r){
 const menu=document.querySelector('#menu');
 const button=(key,label,on=false)=>'<button data-action="'+key+'" class="'+(on?'primary':'')+'">'+label+'</button>';
 function select(label,name,options){
  return '<label>'+label+'<div>'+options.map((v,i)=>'<button class="'+(+cfg[name]===i?'on':'')+'" data-opt="'+name+'" data-index="'+i+'">'+v+'</button>').join('')+'</div></label>'
 }
 const quality=select('Quality','quality',['Low','High']),sun=select('Light','night',['Golden hour','Night']);
 const settings=contents=>'<div class="settings">'+contents+'</div>';
 const title=(small,large)=>'<small>'+small+'</small><h1>'+large+'</h1>';
 let html='',nav='';
 if(mode==='menu'){
  html='<small>03.00 KM &nbsp; / &nbsp; Mediterranean coast</small><h1 class="mast">Porto<br><span>Lume</span></h1><p>Six drivers. One stretch of coast.</p>';
  nav=button('garage','Drive',true)+button('settings','Settings')
 }else if(mode==='garage'){
  html=title('01 &nbsp; / &nbsp; Garage &nbsp; • &nbsp; Nº '+numbers[cfg.color],cfg.model?'Vela RS':'Orsa GT')+
   '<p>'+(cfg.model?'Short rear overhang &nbsp; / &nbsp; High roof':'Long bonnet &nbsp; / &nbsp; Low fastback')+'</p>'+
   settings(select('Car','model',['Orsa GT','Vela RS'])+sun)+
   '<nav>'+colors.map((c,i)=>'<button aria-label="Livery '+numbers[i]+'" data-opt="color" data-index="'+i+'" class="swatch '+(cfg.color===i?'on':'')+'" style="background:#'+c.toString(16).padStart(6,'0')+'"></button>').join('')+'</nav>';
  nav=button('setup','Race setup',true)+button('menu','Back')
 }else if(mode==='setup'){
  html=title('02 &nbsp; / &nbsp; Grid of six','Race setup')+
   settings(select('Laps','distance',['3','6'])+select('Difficulty','difficulty',['Easy','Normal','Hard'])+sun+quality);
  nav=button('start','Start race',true)+button('garage','Back')
 }else if(mode==='pause'){
  html=title('Race suspended','Paused');
  nav=button('resume','Resume',true)+button('restart','Restart')+button('settings','Settings')+button('menu','Main menu')
 }else if(mode==='settings'){
  html=title('Preferences','Settings')+settings(quality+['master','sfx','music'].map(k=>'<label>'+k+'<input type="range" data-volume="'+k+'" value="'+cfg[k]+'" min="0" max="1" step=".01"></label>').join(''))+
   '<p>W A S D &nbsp; / &nbsp; Arrows &nbsp; — &nbsp; Drive<br>Shift &nbsp; — &nbsp; Nitro &nbsp; · &nbsp; C &nbsp; — &nbsp; Camera &nbsp; · &nbsp; Esc &nbsp; — &nbsp; Pause<br>Gamepad &nbsp; / &nbsp; Triggers, left stick, A or RB, Y, Start</p>';
  nav=button('back','Done',true)
 }else if(mode==='results'){
  const order=r.rank(),player=order.findIndex(c=>!c.id);
  html=title('Finish &nbsp; / &nbsp; '+cfg.laps+' laps','P'+(player+1)+' &nbsp; Results')+
   '<table>'+order.map((c,i)=>'<tr class="'+(c.id?'':'player')+'"><td>0'+(i+1)+'</td><td>'+drivers[c.id]+'</td><td>'+(c.finish?timer(c.finish):'≈ '+timer(r.state.time*cfg.laps*r.length/Math.max(c.dist,1)))+'</td></tr>').join('')+'</table>';
  nav=button('restart','Race again',true)+button('menu','Main menu')
 }
 menu.innerHTML=html?'<div class="super"><b><i></i> Porto Lume</b><span>Coastal circuit &nbsp; / &nbsp; '+(cfg.night?'Night':'Golden hour')+'</span></div><section>'+html+'<nav>'+nav+'</nav></section><footer>W A S D &nbsp; Drive &nbsp; / &nbsp; Shift &nbsp; Nitro &nbsp; / &nbsp; C &nbsp; View</footer>':''
}
export function display(t){
 const hud=document.querySelector('#hud');hud.width=1920;hud.height=1080;
 const g=hud.getContext('2d');const yellow='#edff37',ice='#70f9ee',white='#fffdf4',pale='#d5e6ec';
 const map=new Path2D(),xs=t.rows.map(r=>r.x),zs=t.rows.map(r=>r.z);
 const midX=(Math.min(...xs)+Math.max(...xs))*.5,midZ=(Math.min(...zs)+Math.max(...zs))*.5;
 const coord=c=>[203+(c.x-midX)*.268,851+(c.z-midZ)*.268];
 t.rows.forEach((p,i)=>{if(!(i%5))map.lineTo(...coord(p))});map.closePath();
 function txt(text,x,y,size,col=white,align='left',weight=800,italic=true){
  g.textAlign=align;g.fillStyle=col;g.font=(italic?'italic ':'')+weight+' '+size+'px "Segoe UI",Arial,sans-serif';g.fillText(text,x,y)
 }
 function arc(x,y,r,w,a,b,color){
  g.beginPath();g.arc(x,y,r,a,b);g.lineWidth=w;g.strokeStyle=color;g.stroke()
 }
 function fade(x,y,r){
  let gr=g.createRadialGradient(x,y,1,x,y,r);
  gr.addColorStop(0,'#03131ea6');gr.addColorStop(1,'#06233300');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)
 }
 function render(r,mode,count,cfg){
  g.clearRect(0,0,1920,1080);
  if(!['race','count','intro'].includes(mode))return;
  if(mode==='intro'){fade(930,880,596);txt('P O R T O    L U M E',960,892,70,white,'center');txt(cfg.laps+' LAPS   /   '+(cfg.night?'NIGHT':'GOLDEN HOUR'),960,940,23,yellow,'center');return}
  const {cars,time}=r.state,c=cars[0];
  fade(141,81,362);fade(1815,89,419);fade(1696,889,304);fade(203,854,243);
  g.save();g.shadowColor='#00101bc2';g.shadowBlur=9;g.shadowOffsetY=3;
  txt('POSITION',76,72,20,pale,'left',700,false);txt('LAP',263,72,20,pale,'left',700,false);
  txt(pad(r.rank().findIndex(a=>!a.id)+1),68,149,80,yellow);txt('/ 06',176,144,31);
  txt(Math.min(cfg.laps,c.lap+1),255,149,80);txt('/ '+cfg.laps,315,144,31);
  txt('LAP',1560,86,20,pale);txt(timer(Math.max(0,time-c.lapStart)),1846,91,43,white,'right');
  txt('BEST',1560,132,20,pale);txt(timer(c.best),1846,136,31,ice,'right');
  g.lineWidth=12;g.strokeStyle='#10202a99';g.stroke(map);g.lineWidth=5.2;g.strokeStyle='#faf9fa';g.stroke(map);
  for(let m of cars.slice().reverse()){
   g.save();g.translate(...coord(m));g.rotate(m.h);g.fillStyle=m.id?'#f46136':yellow;
   g.beginPath();if(m.id)g.arc(0,0,6.75,0,7);else{g.moveTo(0,-15);g.lineTo(12,12);g.lineTo(0,7);g.lineTo(-12,12)}
   g.closePath();g.lineWidth=2;g.strokeStyle='#17242d';g.stroke();g.fill();g.restore()
  }
  const x=1686,y=877,begin=2.51,span=4.27;
  arc(x,y,153,15,begin,begin+span,'#14272f9c');
  arc(x,y,153,12,begin,begin+span*c.rpm/8380,c.rpm>7350?'#ff542e':white);
  for(let j=0;j<=40;j++){
   let a=begin+j*span/40;arc(x,y,174,j%5?6:15,a,a+.011,j>34?'#ff5525':white)
  }
  txt(c.v<-.1?'R':c.gear,x,y-61,47,yellow,'center');
  txt(Math.round(Math.abs(c.v)*3.6),x,y+37,109,white,'center',900);
  txt('KM/H',x,y+73,21,pale,'center');
  txt('N₂O',x-128,y+121,25,ice);
  for(let j=0;j<18;j++){g.fillStyle=c.nitro*18>j?(c.boost?yellow:ice):'#617982bd';g.beginPath();let px=x-62+10.5*j;g.moveTo(px,y+103);g.lineTo(px+8,y+103);g.lineTo(px+3,y+121);g.lineTo(px-5,y+121);g.fill()}
  if(mode==='count'||time<.69)txt(mode==='count'?Math.ceil(count):'GO',960,381,156,yellow,'center',900);
  if(c.dirty)txt('OFF TRACK    /    LAP INVALID',960,171,26,yellow,'center');
  g.restore()
 }
 function overview(){
  const u=p=>[975+(p.x-midX)*.982,540+(p.z-midZ)*.982];
  const bg=g.createLinearGradient(0,0,1920,1080);bg.addColorStop(0,'#112934');bg.addColorStop(1,'#074451');
  g.fillStyle=bg;g.fillRect(0,0,1920,1080);
  const shape=new Path2D();
  t.rows.forEach((p,i)=>{if(!(i%3))shape.lineTo(...u(p))});shape.closePath();
  g.lineCap='round';g.lineJoin='round';g.lineWidth=76;g.strokeStyle='#297c79';g.stroke(shape);g.fillStyle='#2d4943';g.fill(shape);
  g.lineWidth=31;g.strokeStyle='#081920';g.stroke(shape);
  const names=['WATERFRONT','CLIFFSIDE','VILLAGE','WOODS'],swatches=[yellow,'#ff8750',ice,'#fcf6e6'];
  for(let i=0;i<4;i++){
   const sector=new Path2D();
   for(let r of t.rows)if(r.zone===i+1)sector.lineTo(...u(r));
   let color=swatches[i];g.lineWidth=13;g.strokeStyle=color;g.stroke(sector);
   txt('0'+(i+1)+'     '+names[i],1452,367+101*i,28,color);
   txt(Math.round((t.zones[i+1]||t.L)-t.zones[i])+' m',1527,400+101*i,21,pale,'left',500,false)
  }
  for(let i of [0,...t.bridges]){
   let [x,y]=u(t.at(i));g.fillStyle='#142431';g.fillRect(x-19,y-7,38,14);g.fillStyle=white;
   for(let j=0;j<6;j++)g.fillRect(x-18+j*6,y-6+6*(j%2),6,6)
  }
  txt('PORTO',82,425,106,white,'left',900);txt('LUME',78,514,112,yellow,'left',900);
  txt('C O A S T A L    C I R C U I T',90,579,22,ice);
  txt((t.L/1000).toFixed(3)+' KM',90,670,44);
  txt('START   /   FINISH',1375,u(t.at(0))[1]+7,17,yellow);
  txt('N',1800,114,27,white,'center');txt('^',1800,86,28,yellow,'center');
  g.fillStyle=white;g.fillRect(92,937,196.4,5);txt('200 m',92,921,19,white)
 }
 return {hud,render,overview}
}
