import * as T from 'three';
import {V} from './render.js';
import {box,mesh,rod,group,batch,patch} from './model.js';
import {random,wrap} from './track.js';
import {botany} from './plants.js';
import {sea} from './surfaces.js';
const {sin,cos,abs,max,min,PI}=Math;
export function scenery(t,scene,assets,clock,night){
 const rng=random(1738),{pbr}=assets,flora=botany(assets,clock),store=new Map(),sections=[];
 const stone=pbr('stone',1),metal=pbr('metal',1,{metalness:.54}),wood=pbr('wood',1),rock=pbr('cliff',1),concrete=pbr('curb',1);
 const teal=new T.MeshStandardMaterial({color:0x08323b}),red=new T.MeshStandardMaterial({color:0xf2411e}),ivory=new T.MeshStandardMaterial({color:0xffecd3}),bulb=new T.MeshBasicMaterial({color:0xffe5cb});
 const root=new T.Group();scene.add(root);
 function place(s,d,kind,radius=0,scale=1,sunk=false){
  const p=t.at(s,d),y=t.ray(p.x,p.z,s);
  if(!Number.isFinite(y))return;
  if(radius&&abs(d)-p.w<3+radius)return;
  const ob={s,d,x:p.x,y,z:p.z,h:p.h,scale,kind,rigid:!!radius,radius,sunk};
  t.obstacles.push(ob);return ob
 }
 function instance(ob,template,yaw=0,k=1){
  if(!ob)return;
  const index=Math.floor(wrap(ob.s,t.L)/85);
  const o=new T.Object3D();o.position.set(ob.x,ob.y,ob.z);o.rotation.y=-ob.h+yaw;o.scale.set(ob.scale,ob.scale*k,ob.scale);o.updateMatrix();
  for(let child of template.children){
   if(!store.has(child))store.set(child,new Map());
   const list=store.get(child);if(!list.has(index))list.set(index,[]);list.get(index).push(o.matrix.clone())
  }
 }
 function finish(){
  for(let [child,sectors] of store)for(let [ix,arr] of sectors){
   let m=new T.InstancedMesh(child.geometry,child.material,arr.length);
   arr.forEach((matrix,i)=>m.setMatrixAt(i,matrix));m.castShadow=m.receiveShadow=true;
   m.name=child.material.name;root.add(m);m.computeBoundingSphere();sections.push(m)
  }
  store.clear()
 }
 function sprout(s,d,spec,scale){
  const ob=place(s,d,spec,['palm','pine','olive','cypress'].includes(spec)?.38*scale:0,scale);
  if(ob)instance(ob,flora.plant(spec),rng()*6.28,.86+rng()*.28);
  return ob
 }
 function across(s,d,y=0){
  let p=t.at(s,d);return [p.x,t.ray(p.x,p.z,s)+y,p.z]
 }
 function anchor(ob){
  const g=group(root,ob.x,ob.y,ob.z);g.rotation.y=-ob.h;return g
 }
 const rockMesh=new T.Group();
 let geo=new T.DodecahedronGeometry(1,2),pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
  let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),r=.91+sin(x*4+z*7)*.093+.08*cos(z*8-y*5);
  pos.setXYZ(i,x*r,y*r*.8,z*r)
 }
 geo.computeVertexNormals();mesh(rockMesh,rock,geo);
 const rocks=[];
 for(let i=0;i<22;i++){
  let s=-55+Math.floor(i/4)*46+rng()*14,scale=.48+1.26*rng(),d=19+5.3*rng();
  const ob=place(s,d,'boulder',scale,scale,true);
  if(!ob)continue;
  instance(ob,rockMesh,rng()*6.28);
  if(ob.y<.48)rocks.push(ob);
 }
 for(let i=0;i<63;i++){
  const s=-110+405*rng();let scale=1.18+rng()*5.1;
  let ob=place(s,-14-scale-rng()*9,'boulder',scale,scale,true);instance(ob,rockMesh,rng()*PI)
 }
 sea(scene,t,assets,rocks,clock,night);
 // Salt-worn sea wall with individual coping stones and contrasting race bands.
 const unit=new T.Group();box(unit,stone,0,.275,0,.46,.89,3.03);box(unit,concrete,0,.754,0,.56,.109,2.997);
 batch(unit);
 const post=new T.Group();box(post,wood,0,.57,0,.112,1.39,.112);batch(post);
 const banner=new T.Group();rod(banner,metal,[0,-.17,0],[0,4.78,0],.047,.032);
 for(let j=0;j<5;j++){
  const h=j*.54;
  patch(banner,j===1?ivory:red,[[[0,1.91+h,0],[.11,1.91+h,-.73]],[[0,2.452+h,0],[.11,2.452+h,-.73]]]).material.side=T.DoubleSide
 }
 batch(banner);
 const cables=group(root);
 for(let i=-38;i<95;i++){
  let s=i*3.02;
  instance(place(s,7.42,'wall'),unit);
  instance(place(s,-7.84,'post'),post);
  if(i%8===0&&i<66)instance(place(s,7.93,'pennant'),banner,-.58);
  for(let y of [.64,1.013])rod(cables,wood,across(s,-7.84,y),across(s+3.02,-7.84,y),.035,.035,5)
 }
 batch(cables);
 for(let s=-112;s<291;s+=1.1){
  for(let side of [-1,1]){
   for(let j=0;j<3;j++)sprout(s+rng()*2,(6.1+rng()*(side>0?4:9))*side,'grass',rng()*.81+.44);
   if(side<0&&rng()<.47)sprout(s,-9.5-rng()*7,'bush',.62+rng()*1.81);
   if(rng()<.082)sprout(s,(10.8+rng()*3.7)*side,'palm',.75+rng()*.74)
  }
 }
 const gate=anchor(place(0,0,'gantry'));
 for(let k of [-1,1]){
  box(gate,teal,6.72*k,3,0,.62,6.4,.62);box(gate,red,6.72*k,1.28,0,.64,2.58,.64);
  for(let j=0;j<4;j++)box(gate,ivory,6.72*k,2.75+.17*j,0,.65,.072,.65);
  rod(gate,teal,[6.72*k,4.15,0],[4.68*k,6.15,0],.181);
  box(gate,bulb,k*4.85,5.38,.12,2.44,.082,.34)
 }
 box(gate,teal,0,6.26,0,14.44,1.51,.77);
 for(let y of [5.55,7])box(gate,red,0,y,0,14.51,.12,.82);
 let canvas=document.createElement('canvas');canvas.width=2048;canvas.height=192;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#062935';ctx.fillRect(0,0,2048,192);
 ctx.fillStyle='#fff9ea';ctx.font='italic 900 140px Arial';ctx.textAlign='center';ctx.fillText('P O R T O    L U M E',1024,148);
 for(let i=0;i<5;i++)for(let a of [0,1856])for(let j=0;j<4;j++)if((i+j)%2)ctx.fillRect(a+i*38,j*48,38,48);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 mesh(gate,new T.MeshBasicMaterial({map:tex}),new T.PlaneGeometry(14.31,1.34),0,6.27,.393);
 batch(gate);
 finish();
 return {root,store,sections,rocks,rockMesh,metal,wood,stone,concrete,bulb,red,ivory,teal,rng,flora,place,instance,finish,sprout,across,anchor}
}
