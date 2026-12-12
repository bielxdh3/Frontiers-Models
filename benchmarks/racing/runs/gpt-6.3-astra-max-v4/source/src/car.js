import * as T from 'three';
import {add,box,group,mesh,patch,rod,batch} from './model.js';
import {mounts} from './drive.js';
import {clamp,mix} from './track.js';
const {PI,sin,cos,abs,sqrt,max,min}=Math;
export const colors=[0xe84219,0xe6e9ef,0x18b5a2,0xf4b527,0x334ce0,0x9e1e46],numbers=['07','23','51','88','16','42'];
const std=(color,props={})=>new T.MeshStandardMaterial({color,side:T.DoubleSide,...props});
const lit=(color,intensity=1)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity),side:T.DoubleSide});
const arc=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
function label(width,height,draw){
 const cvs=document.createElement('canvas');cvs.width=width;cvs.height=height;
 let ctx=cvs.getContext('2d'),tex=new T.CanvasTexture(cvs);tex.colorSpace=T.SRGBColorSpace;
 draw?.(ctx);return {ctx,tex,mat:new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,depthWrite:false})}
}
function interior(body,assets,hatch,trim,plastic,accent){
 let cabin=group(body);cabin.name='cockpit';
 let seat=assets.pbr('hide',1,{color:0x393840,roughness:.92,side:T.DoubleSide});
 for(let s of [-1,1]){
  box(cabin,seat,s*.411,.36,.24,.56,.19,.59,.06);
  box(cabin,seat,s*.411,.67,.58,.56,.76,.175,.07).rotation.x=.18;
  box(cabin,seat,s*.411,1.02,.662,.32,.26,.165,.065);
  for(let j of [-1,1])box(cabin,plastic,s*.411+j*.245,.64,.475,.093,.55,.25,.04).rotation.x=.18;
  box(cabin,plastic,s*.773,.54,0,.08,.57,1.64,.035);
  box(cabin,trim,s*.766,.735,.1,.02,.028,.84);
  box(cabin,seat,s*.751,.575,.136,.084,.09,.56,.04);
 }
 box(cabin,plastic,0,.208,0,1.57,.056,1.67);box(cabin,plastic,0,.4,-.05,.235,.44,1.55,.06);
 box(cabin,trim,0,.59,.006,.224,.066,.42,.03);
 rod(cabin,plastic,[0,.6,0],[0,.76,-.07],.033,.044,12);
 box(cabin,plastic,0,1.27+(hatch?.165:0),.42,1.223,.029,hatch?1.48:1.05,.012);const xs=arc(30,i=>1.76*(i-.5));
 patch(cabin,seat,[[.47,-.44],[.69,-.395],[.775,-.392],[.807,-.44],[.82,-.53],[.76,-1.02],[.37,-1.03]].map(([y,z])=>xs.map(x=>[x,y+.026*Math.exp(-((x+.39)**2)*21),z+.079*x*x])));
 box(cabin,plastic,0,.62,-.68,1.7,.28,.52,.04);
 for(let y of [.69,.706,.722,.738])box(cabin,trim,.34,y,-.365,.74,.004,.024);
 box(cabin,accent,.14,.66,-.363,1.28,.01,.024);
 for(let i=0;i<6;i++)box(cabin,i===2?accent:trim,-.1+i*.04,.599,-.356,.028,.02,.017,.005);
 box(cabin,plastic,-.389,.928,-.556,.508,.188,.17,.035);
 box(cabin,trim,0,1.215,-.348,.272,.068,.038,.018);rod(cabin,plastic,[0,1.21,-.38],[0,hatch?1.46:1.31,-.19],.018);
 box(cabin,plastic,0,1.216,-.377,.294,.084,.046,.023);
 batch(cabin);
 const wheel=group(cabin,-.39,.704,-.245);wheel.name='steering wheel';
 const hoop=mesh(wheel,seat,new T.TorusGeometry(.169,.02,14,72));
 box(wheel,plastic,0,-.012,0,.14,.104,.049,.026);
 box(wheel,accent,0,.169,0,.02,.045,.041,.004);
 for(let sign of [-1,1]){
  box(wheel,trim,sign*.104,-.012,0,.115,.041,.018,.006).rotation.z=sign*.17;
  box(wheel,plastic,sign*.081,-.019,.009,.035,.046,.012,.004);
  box(wheel,trim,sign*.036,-.093,0,.024,.134,.015,.004).rotation.z=-sign*.2;
  box(wheel,accent,sign*.013,0,.027,.013,.023,.004).rotation.z=-.34;
  box(cabin,trim,-.39+sign*.132,.714,-.279,.031,.104,.017,.008);
 }
 batch(wheel);
 let screen=label(768,240),panel=mesh(cabin,screen.mat,new T.PlaneGeometry(.468,.145),-.389,.932,-.468);
 panel.name='dash readout';panel.rotation.x=-.1;panel.castShadow=false;
 function update(c){
  wheel.rotation.z=-c.steer*5.4;
  const ctx=screen.ctx;ctx.fillStyle='#061116';ctx.fillRect(0,0,768,240);
  ctx.fillStyle='#f5faf9';ctx.textAlign='center';ctx.font='italic bold 132px Arial';ctx.fillText(Math.round(abs(c.v)*3.6),360,162);
  ctx.font='bold 31px Arial';ctx.fillStyle='#9bbcc4';ctx.fillText('KM/H',536,158);ctx.fillText('N₂O',100,209);
  ctx.font='bold 100px Arial';ctx.fillStyle='#ffbd56';ctx.fillText(c.v<-.15?'R':c.gear,124,157);
  for(let i=0;i<35;i++){
   ctx.fillStyle=i>c.rpm/238?'#1a343f':i>28?'#f94121':'#eefffa';ctx.fillRect(37+i*20,18,16,31)
  }
  ctx.fillStyle='#32f5e1';ctx.fillRect(172,185,520*c.nitro,24);
  screen.tex.needsUpdate=true;
 }
 return {wheel,update,cabin}
}
function rim(assets,rubber,alloy,trim,plastic,red){
 const wheel=new T.Group();
 const points=[[.11,.238],[.132,.25],[.142,.294],[.136,.324],[.119,.342],[-.119,.342],[-.136,.324],[-.142,.294],[-.13,.25],[-.11,.238],[.11,.238]];
 const tyre=new T.LatheGeometry(points.map(([x,r])=>new T.Vector2(r,x)),72);tyre.rotateZ(-PI/2);mesh(wheel,rubber,tyre);
 for(let d of [-.088,-.059,0,.059,.088])mesh(wheel,plastic,new T.TorusGeometry(.341,.0035,4,56),d,0,0).rotation.y=PI/2;
 for(let i=0;i<44;i++){
  const a=i/44*PI*2;
  for(let s of [-1,1])rod(wheel,plastic,[s*.116,.341*cos(a),.341*sin(a)],[s*.062,.341*cos(a+.061),.341*sin(a+.061)],.0028,.002,4)
 }
 const axle=(x,r,w,m)=>rod(wheel,m,[x-w/2,0,0],[x+w/2,0,0],r,r,48);
 axle(0,.237,.13,plastic);axle(.078,.199,.019,trim);axle(.106,.062,.092,alloy);axle(.155,.034,.012,plastic);
 for(let [d,r,w,m] of [[.132,.242,.011,alloy],[.138,.251,.004,trim],[.141,.216,.005,alloy],[.09,.157,.002,plastic],[.09,.182,.002,plastic]]){
  mesh(wheel,m,new T.TorusGeometry(r,w,6,64),d,0,0).rotation.y=PI/2
 }
 for(let i=0;i<10;i++){
  let a=i*PI*.2;
  for(let k of [-1,1]){
   patch(wheel,alloy,[[.051,.14,a-.22,a+.22],[.143,.117,a+k*.087-.08,a+k*.087+.08],[.244,.136,a+k*.145-.046,a+k*.145+.046]].map(([r,x,l,h])=>[[x,r*cos(l),r*sin(l)],[x+.008,r*cos(h),r*sin(h)]]))
  }
  if(i%2)axle(.156,.009,.008,trim).position.add(new T.Vector3(0,.046*cos(a),.046*sin(a)));
  for(let k=0;k<4;k++){
   let b=a+k*.146;
   rod(wheel,plastic,[.088,.173*cos(b),.173*sin(b)],[.092,.173*cos(b),.173*sin(b)],.004,.004,5)
  }
 }
 return batch(wheel)
}
export function createCar(assets,hatch=false,color=0){
 const car=new T.Group();car.name=hatch?'Vela RS':'Orsa GT';
 const body=group(car);body.name='suspended panels';let shell=group(body);
 const paint=new T.MeshPhysicalMaterial({name:'lacquer',color:colors[color],metalness:.57,roughness:.225,clearcoat:1,clearcoatRoughness:.085,side:T.DoubleSide,envMapIntensity:1.38});
 const glass=new T.MeshPhysicalMaterial({name:'smoked glass',color:0x243845,metalness:.3,roughness:.068,clearcoat:1,opacity:.51,transparent:true,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.55});
 const plastic=std(0x121419,{roughness:.69}),black=std(0x06080a),trim=std(0xaab3b7,{metalness:.94,roughness:.23}),alloy=std(0x41424b,{roughness:.24,metalness:.86});
 const red=std(0xe43114),lamp=lit(0xe8faff,3),tail=lit(0xff1206,2),reverse=lit(0x626571),accent=lit(0xfa6028);
 const tire=assets.pbr('tire',1,{color:0x292932,normalScale:new T.Vector2(.45,.45)});
 const H=hatch?1.475:1.304,W=hatch?.985:1,F=hatch?-2.11:-2.3,R=hatch?2.025:2.23;
 // Station lines describe panel boundaries in longitudinal order, in metres.
 let stations=[[F,.79,.548,.57],[F+.095,.887,.61,.61],[F+.31,.954,.692,.686],[-1.78,.971,.751,.725],[-1.55,.993,.815,.747],[-1.34,1,.835,.757],[-1.095,.991,.817,.774],[-.83,.967,.81,.797],[-.54,.948,.81,.807],[0,.929,.816,.82],[.52,.95,.846,.84],[.875,.987,.88,.871],[1.18,1.008,.907,.896],[1.43,1.013,.912,.899],[1.78,.993,.897,.871],[R-.114,.942,.868,.838],[R,.873,.805,.827]];
 function line(z){
  let j=stations.findIndex(a=>a[0]>=z);if(j<1)j=z<=F?1:stations.length-1;
  let a=stations[j-1],b=stations[j],t=clamp((z-a[0])/(b[0]-a[0]),0,1);
  return [mix(a[1],b[1],t)*W,mix(a[2],b[2],t)+(hatch?.067:0),mix(a[3],b[3],t)+(hatch?.062:0)]
 }
 const recess=.421;
 let code=label(512,208,c=>{c.fillStyle='#eef0e8';c.fillRect(0,0,512,208);c.fillStyle='#141718';c.font='italic 1000 200px Arial';c.textAlign='center';c.fillText(numbers[color],256,177)});
 for(let side of [-1,1]){
  const panel=(mat,rows)=>patch(shell,mat,rows.map(r=>r.map(([x,y,z])=>[side*x,y,z])));
  for(let [start,end] of [[F,-.824],[-.816,.762],[.77,R]]){
   const zs=arc(64,u=>mix(start,end,u));
   panel(paint,zs.map(z=>{
    const [w,y]=line(z),delta=abs(abs(z)-1.34);
    let bottom=delta<recess?.342+sqrt(recess*recess-delta*delta):.172;
    const swell=z>-.8&&z<.8?.026*(1-z*z):0;
    return [[w-.073-swell,bottom,z],[w-.052-swell,bottom+.085*(y-bottom),z],[w-.018-swell,mix(bottom,y,.56),z],[w-.011,mix(bottom,y,.74),z],[w,mix(bottom,y,.9),z],[w-.017,y,z]]
   }));
   panel(paint,zs.map(z=>{
    let [w,y,h]=line(z);return [[w-.017,y,z],[w-.056,y+.021,z],[w-.11,y+.024,z],[.784,mix(h,y,.56)+.013,z],[z>-.938&&z<(hatch?1.73:1.61)?.787:.59,h,z]]
   }));
  }
  for(let [a,b] of [[F,-.938],[hatch?1.73:1.61,R]]){
   panel(paint,arc(22,u=>{let z=mix(a,b,u),h=line(z)[2];return [[0,h+.019,z],[.28,h+.017,z],[.48,h+.008,z],[.585,h,z]]}))
  }
  for(let center of [-1.34,1.34]){
   const sections=arc(46,f=>{
    let z=center+recess*cos(f*PI),y=.342+recess*sin(f*PI);return {z,y,w:line(z)[0]-.054}
   });
   panel(black,sections.map(({z,y,w})=>[[w,y,z],[.575,y,z]]));
   panel(hatch?plastic:paint,sections.map(({z,y,w})=>[[w-.027,y,z],[w+.016,y+.006,z],[w+.023,y+.023,z+(z-center)*.045]]));
   for(let dir of [-1,1]){
    let z=center+dir*recess;
    panel(black,[[[.58,.163,z],[.92,.163,z]],[[.58,.35,z],[.92,.35,z]]])
   }
  }
  panel(plastic,[[[.803,.11,-.91],[.947,.12,-.905],[.966,.164,-.905],[.88,.205,-.905]],[[.81,.1,.921],[.971,.105,.921],[.993,.223,.912],[.876,.288,.91]]]);
  panel(paint,[[[.956,.155,-.906],[.964,.18,-.906]],[[.985,.195,.9],[.986,.224,.9]]]);
  box(shell,alloy,side*.932,hatch?.797:.735,.523,.026,.036,.175,.012);
  // Windshield, cant rails, quarters and sloping backlight.
  let roofStart=hatch?-.293:-.158,roofEnd=hatch?1.319:.743,tall=hatch?.067:0;
  let a=[.8,.816+tall,-.893],b=[.639,H-.059,roofStart],c=[.647,H-.063,roofEnd],d=[.838,.883+tall,hatch?1.563:1.39];
  panel(glass,[[[0,.801+tall,-.987],a],[[0,H-.016,roofStart-.064],b]]);
  panel(glass,[[a,[.82,.853+tall,.45],d],[b,[.639,H-.058,.45],c]]);
  panel(glass,[[[0,H-.026,roofEnd+.038],c],[[0,.919+tall,hatch?1.842:1.765],d]]);
  panel(hatch?plastic:paint,arc(19,f=>{
   const z=mix(roofStart,roofEnd,f),lift=.025*sin(f*PI);
   return [[0,H+lift,z-.067+f*.107],[.51,H-.014+lift,z],[.616,H-.035+lift,z],[.66,H-.067,z]]
  }));
  const pillar=(m,a,b,w)=>rod(shell,m,[side*a[0],a[1],a[2]],[side*b[0],b[1],b[2]],w,w,8);
  pillar(black,a,b,.043);pillar(paint,[.822,a[1],a[2]],[.66,b[1],b[2]],.035);
  pillar(plastic,b,c,.035);pillar(plastic,a,d,.024);
  pillar(plastic,[.812,.84+tall,.46],[.642,H-.053,.46],hatch?.052:.032);
  panel(paint,[[[.653,H-.065,roofEnd-.115],c,[.542,H-.041,roofEnd+.07]],[[.841,d[1],d[2]-.17],d,[.66,d[1]+.026,d[2]+.315]]]);
  pillar(paint,c,d,.054);
  if(hatch)panel(plastic,[[[.647,H-.063,roofEnd],[.44,H-.072,roofEnd+.035]],[[.889,.915,1.829],[.446,.938,1.836]]]);
  pillar(black,[.834,.837+tall,-.582],[1.017,.898+tall,-.569],.026);
  box(shell,plastic,side*1.05,.925+tall,-.566,.253,.107,.185,.045);
  box(shell,paint,side*1.05,.952+tall,-.581,.255,.072,.17,.032);
  box(shell,trim,side*1.052,.927+tall,-.469,.201,.068,.013,.006);
  let decal=mesh(shell,code.mat,new T.PlaneGeometry(.48,.199),side*.933,.572,-.18);decal.rotation.y=side*PI/2;
  // Headlamp pockets, LED blades and intake lips wrap around each front corner.
  const y=hatch?.068:0;
  panel(paint,[[[0,.152,F+.033],[.55,.174,F+.044],[.79,.169,F+.028],[.9,.176,F+.129]],[[0,.589+y,F],[.55,.57+y,F],[.79,.549+y,F],[.891,.61+y,F+.106]]]);
  panel(black,[[[.506,.461+y,F-.024],[.796,.451+y,F-.021],[.912,.535+y,F+.142]],[[.433,.557+y,F-.014],[.806,.582+y,F-.006],[.933,.663+y,F+.18]]]);
  for(let j=0;j<2;j++)panel(lamp,[[[.489,.528+y-.036*j,F-.028],[.79,.543+y-.036*j,F-.029],[.916,.619+y-.036*j,F+.14]],[[.47,.548+y-.036*j,F-.028],[.79,.562+y-.036*j,F-.029],[.922,.636+y-.036*j,F+.14]]]);
  panel(black,[[[.559,.184,F-.017],[.796,.171,F-.007],[.882,.204,F+.068]],[[.644,.421,F-.018],[.803,.423,F-.016],[.902,.495,F+.089]]]);
  for(let j=0;j<4;j++)box(shell,alloy,side*(.706+j*.009),.211+j*.047,F-.022,.181-j*.015,.013,.026);
  panel(black,[[[0,.159,F-.025],[.53,.168,F-.021]],[[0,.462,F-.018],[.403,.462,F-.018]]]);
  for(let i=0;i<8;i++)box(shell,plastic,side*.219,.181+i*.035,F-.024,.425,.009,.012);
  panel(plastic,[[[0,.095,F-.082],[.581,.095,F-.079],[.924,.11,F+.024],[.942,.128,F+.337]],[[0,.139,F-.081],[.581,.147,F-.068],[.925,.149,F+.03],[.946,.153,F+.346]]]);
  panel(paint,[[[0,.188,R],[.699,.192,R],[.872,.185,R-.052],[.937,.192,R-.112]],[[0,.843+y,R],[.69,.829+y,R],[.871,.804+y,R],[.943,.868+y,R-.117]]]);
  panel(plastic,[[[0,.537,R+.014],[.835,.547,R+.011],[.955,.622,R-.134]],[[0,.766+y,R+.021],[.874,.761+y,R+.023],[.962,.768+y,R-.123]]]);
  panel(black,[[[0,.108,R+.05],[.903,.118,R-.002]],[[0,.394,R+.032],[.879,.41,R+.012]]]);
  for(let j=0;j<3;j++)box(shell,plastic,side*(.13+.14*j),.19,R+.032,.024,.176,.16);
  for(let j=0;j<2;j++)panel(tail,[[[hatch?.51:.32,.689+y-j*.063,R+.032],[.807,.684+y-j*.054,R+.029],[.967,.724+y-j*.054,R-.137]],[[hatch?.5:.297,.718+y-j*.063,R+.032],[.817,.715+y-j*.054,R+.03],[.966,.752+y-j*.054,R-.137]]]);
  box(shell,reverse,side*.585,.581,R+.035,.276,.022,.021);
  for(let j=0;j<(hatch?1:2);j++){
   const x=side*(.625+j*.131);rod(shell,trim,[x,.24,R-.155],[x,.24,R+.103],.063,.063,24);rod(shell,black,[x,.24,R+.104],[x,.24,R+.107],.053,.053,24)
  }
  let wingY=hatch?H+.049:1.045,wingZ=hatch?1.581:R-.042;
  pillar(plastic,[.635,hatch?H-.09:.841,wingZ-.085],[.636,wingY,wingZ],.026);
  box(shell,plastic,side*.89,wingY,wingZ,.018,.098,.29,.008);
  box(shell,plastic,side*.45,wingY,wingZ,.901,.038,.238,.013).rotation.x=-.12;
 }
 box(shell,black,0,.18,0,1.23,.081,3.94);box(shell,plastic,0,.419,R+.026,.562,.161,.056,.018);
 let plate=label(512,128,c=>{c.fillStyle='#edeada';c.fillRect(0,0,512,128);c.font='bold 82px Arial';c.fillStyle='#171a20';c.textAlign='center';c.fillText((hatch?'VELA':'ORSA')+'  '+numbers[color],256,95)});
 mesh(shell,plate.mat,new T.PlaneGeometry(.498,.129),0,.428,R+.057);
 batch(shell);
 const cockpit=interior(body,assets,hatch,trim,plastic,accent);
 let template=rim(assets,tire,alloy,trim,plastic,red);
 const hubs=mounts.map(([x,z],i)=>{
  let hub=group(car,x,.342,z);hub.name='hub '+i;
  const w=template.clone();w.scale.x=Math.sign(x);hub.add(w);
  box(hub,red,Math.sign(x)*.105,.006,.163,.034,.167,.064,.01);return hub
 });
 // Soft analytical occlusion footprint on the contact plane.
 let shade=mesh(car,new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
 vertexShader:'varying vec2 v; void main(){ v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 v;void main(){vec2 d=pow(abs(v-.5)*2.,vec2(3.)); gl_FragColor=vec4(.002,.003,.004,.86*(1.-smoothstep(.12,1.,d.x+d.y)));}'}),new T.PlaneGeometry(2.97,5.65),0,.022,0);
 shade.rotation.x=-PI/2;
 function sync(c,inside=false){
  car.position.set(c.x,c.y,c.z);car.rotation.set(c.grade,-c.h,c.bank,'YXZ');
  body.rotation.set(-c.pitch,0,c.roll);glass.visible=!inside;
  for(let [i,hub] of hubs.entries()){
   let [x,z]=mounts[i];
   hub.position.y=.342+clamp(c.contacts[i]-c.y+z*sin(c.grade)-x*sin(c.bank),-.028,.028);
   hub.rotation.y=i<2?-Math.atan(tanSteer(c.steer,x)):0;
   hub.children[0].rotation.x=-c.spin;
  }
  tail.color.set(0xff1606).multiplyScalar(c.acc<-2?9:2.7);reverse.color.set(c.v<-.1?0xffffe2:0x604d49);
  if(inside)cockpit.update(c)
 }
 return {car,body,hubs,paint,glass,cockpit,lamp,tail,sync,code,plate}
}
function tanSteer(a,x){return Math.tan(a)/(1-x*Math.tan(a)/2.68)}
export function cockpitView(cam,model,c){
 model.body.updateWorldMatrix(true,false);
 const eye=new T.Vector3(-.39-c.roll*.26,1.112+c.pitch*.18+sin(c.spin*2)*.001,.392);
 cam.position.copy(model.body.localToWorld(eye));cam.up.set(0,1,0);
 model.body.getWorldQuaternion(cam.quaternion);cam.rotateX(-.19);cam.rotateY(-c.steer*.27);
 cam.fov=c.boost?79:76;cam.updateProjectionMatrix()
}
