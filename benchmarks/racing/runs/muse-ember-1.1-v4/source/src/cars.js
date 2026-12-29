import * as THREE from 'three';
import { tex } from './textures.js';

export const LIVERIES = [
  {name:'Rosso Corsa', color:0x9e0f1e, accent:0x111111, number:7},
  {name:'Celeste', color:0x2e7fb8, accent:0xf2f2f2, number:12},
  {name:'Giallo', color:0xf2b705, accent:0x1a1a1a, number:3},
  {name:'British Green', color:0x0d5c34, accent:0xd8c98a, number:21},
  {name:'Pearl White', color:0xe8e6df, accent:0xc1272d, number:44},
  {name:'Stealth Violet', color:0x3b2d5c, accent:0x7dd0ff, number:9},
];
const CAR_SPECS = {
  gt: {name:'Volante GT', len:4.55, wid:1.92, frontAxle:1.42, rearAxle:-1.43, wheelR:0.34, wheelW:0.31, beltY:0.94, roofY:1.27, hoodY:0.90, deckY:0.98, noseY:0.74, spoiler:'wing'},
  hatch: {name:'Stradale R', len:4.35, wid:1.97, frontAxle:1.36, rearAxle:-1.26, wheelR:0.33, wheelW:0.32, beltY:0.99, roofY:1.43, hoodY:0.96, deckY:1.02, noseY:0.80, spoiler:'roof'},
};
function box(w,h,d,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z); m.rotation.set(rx,ry,rz); m.castShadow=true; m.receiveShadow=true; return m;
}
function shadowBlobTexture(){
  const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d');
  const gr=g.createRadialGradient(64,64,8,64,64,62); gr.addColorStop(0,'rgba(0,0,0,0.85)'); gr.addColorStop(0.7,'rgba(0,0,0,0.45)'); gr.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gr; g.fillRect(0,0,128,128);
  const t=new THREE.CanvasTexture(c); return t;
}
let _blobTex=null;
function extrudeProfile(points, arcs, width, mat, bevel=0.035){
  // points: [longitudinal, height]; arcs: [{cx(hold long),cy,r}] inserted into outline at bottom in order given by outline fn
  const shape=new THREE.Shape();
  // outline traced by caller via points list including special {arc} markers handled in buildLowerBody; here generic polygon
  points.forEach((p,i)=>{ if(i===0) shape.moveTo(p[0],p[1]); else shape.lineTo(p[0],p[1]); });
  shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth:Math.max(0.05,width-bevel*2), bevelEnabled:true, bevelThickness:bevel, bevelSize:bevel, bevelSegments:3, steps:1, curveSegments:24});
  geo.rotateY(-Math.PI/2); // shape X -> world +Z (front), extrusion -> world -X
  geo.computeBoundingBox(); const c=new THREE.Vector3(); geo.boundingBox.getCenter(c);
  geo.translate(-c.x,0,-c.z);
  const m=new THREE.Mesh(geo,mat); m.castShadow=true; m.receiveShadow=true; return m;
}
function archRadius(spec){ return spec.wheelR+0.11; }
function buildLowerBody(spec, mat){
  const L=spec.len/2, yb=0.16;
  const shape=new THREE.Shape();
  const R=archRadius(spec);
  const arch=(cx)=>{
    const dy=yb-spec.wheelR; const dx=Math.sqrt(Math.max(0.001,R*R-dy*dy));
    const a0=Math.atan2(dy,-dx), a1=Math.atan2(dy,dx);
    shape.lineTo(cx-dx,yb); shape.absarc(cx,spec.wheelR,R,a0,a1,true); shape.lineTo(cx+dx,yb);
  };
  shape.moveTo(-L+0.06,yb);
  shape.lineTo(spec.rearAxle-R-0.02,yb); arch(spec.rearAxle);
  shape.lineTo(spec.frontAxle-R-0.02,yb); arch(spec.frontAxle);
  shape.lineTo(L-0.18,yb);
  shape.quadraticCurveTo(L+0.02,0.34,L,spec.noseY); // front face/nose
  shape.quadraticCurveTo(L-0.25,spec.hoodY+0.03,1.15,spec.hoodY); // hood
  shape.lineTo(0.62,0.68); // cowl drops to cabin floor level (dash covers this edge)
  shape.lineTo(-1.28,0.68); // cabin floor (seats/bulkheads sit above)
  shape.lineTo(-L+0.35,spec.deckY); // shoulder/deck
  shape.quadraticCurveTo(-L,0.72,-L+0.03,0.42); // rear face
  shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth:spec.wid-0.14, bevelEnabled:true, bevelThickness:0.07, bevelSize:0.07, bevelSegments:4, steps:1, curveSegments:28});
  geo.rotateY(-Math.PI/2);
  geo.computeBoundingBox(); const c=new THREE.Vector3(); geo.boundingBox.getCenter(c); geo.translate(-c.x,0,-c.z);
  const m=new THREE.Mesh(geo,mat); m.castShadow=true; m.receiveShadow=true; return m;
}
function buildCabin(spec, paintMat, glassMat, trimMat, isGT, interiorMat){
  const g=new THREE.Group();
  const w=spec.wid-0.40;
  const shieldBaseZ=0.98, roofFrontZ=isGT?0.40:0.60, roofRearZ=isGT?-0.80:-1.02, rearBaseZ=isGT?-1.34:-1.28;
  const belt=spec.beltY, roofY=spec.roofY;
  const slopeGlass=(z1,y1,z2,y2)=>{
    const len=Math.hypot(z2-z1,y2-y1);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,len),glassMat);
    m.position.set(0,(y1+y2)/2,(z1+z2)/2);
    m.rotation.x=Math.atan2(z2-z1,y2-y1);
    m.renderOrder=6; return m;
  };
  g.add(slopeGlass(shieldBaseZ,belt+0.02,roofFrontZ,roofY-0.03));
  g.add(slopeGlass(rearBaseZ,belt+0.02,roofRearZ,roofY-0.03));
  for(const sx of [-1,1]){
    const side=new THREE.Mesh(new THREE.BoxGeometry(0.018,roofY-belt-0.08,Math.abs(roofRearZ-roofFrontZ)+0.18),glassMat);
    side.position.set(sx*(w/2),(belt+roofY)/2,(roofFrontZ+roofRearZ)/2); side.renderOrder=6; g.add(side);
  }
  const roofLen=Math.abs(roofRearZ-roofFrontZ)+0.36;
  const roof=box(w+0.05,0.07,roofLen,paintMat,0,roofY+0.02,(roofFrontZ+roofRearZ)/2);
  g.add(roof);
  const spine=box(w*0.55,0.055,roofLen*0.82,paintMat,0,roofY+0.075,(roofFrontZ+roofRearZ)/2);
  g.add(spine);
  const headliner=box(w-0.08,0.03,roofLen-0.08,interiorMat,0,roofY-0.045,(roofFrontZ+roofRearZ)/2);
  headliner.castShadow=false; g.add(headliner);
  const pillar=(x,z1,y1,z2,y2,thick)=>{
    const len=Math.hypot(z2-z1,y2-y1);
    return box(thick,len,thick*1.25,paintMat,x,(y1+y2)/2,(z1+z2)/2, Math.atan2(z2-z1,y2-y1),0,0);
  };
  for(const sx of [-1,1]){
    const x=sx*(w/2-0.02);
    g.add(pillar(x,shieldBaseZ,belt,roofFrontZ,roofY,0.06));
    g.add(pillar(x,-0.05,belt,-0.05,roofY,0.055));
    g.add(pillar(x,rearBaseZ,belt,roofRearZ,roofY, isGT?0.15:0.10));
    g.add(box(0.03,0.05,Math.abs(rearBaseZ-shieldBaseZ),trimMat,sx*(w/2+0.005),belt+0.02,(shieldBaseZ+rearBaseZ)/2));
  }
  return g;
}
const wheelGeoCache={};
function wheelGeos(r,w){
  const key=r+'_'+w;
  if(wheelGeoCache[key]) return wheelGeoCache[key];
  const tireGeo=new THREE.CylinderGeometry(r,r,w,56,3,true);
  // tread ripple: alternate radius by angular segment
  const pos=tireGeo.attributes.position;
  for(let i=0;i<pos.count;i++){ const x=pos.getX(i), y=pos.getY(i); const ang=Math.atan2(y,x);
    const ripple=1+0.022*Math.sign(Math.sin(ang*28)); pos.setX(i,x*ripple); pos.setY(i,y*ripple); }
  tireGeo.computeVertexNormals(); tireGeo.rotateZ(Math.PI/2); // axis -> X
  const rimGeo=new THREE.CylinderGeometry(r*0.66,r*0.66,w*0.82,36,1); rimGeo.rotateZ(Math.PI/2);
  const sidewallGeo=new THREE.TorusGeometry(r*0.80,r*0.19,12,40); sidewallGeo.rotateY(Math.PI/2);
  const lipGeo=new THREE.TorusGeometry(r*0.64,r*0.045,10,36); lipGeo.rotateY(Math.PI/2);
  const discGeo=new THREE.CylinderGeometry(r*0.52,r*0.52,w*0.34,36,1); discGeo.rotateZ(Math.PI/2);
  const out={tireGeo,rimGeo,lipGeo,discGeo,sidewallGeo};
  wheelGeoCache[key]=out; return out;
}
function buildWheel(spec, mats, front){
  const steer=new THREE.Group();
  const spin=new THREE.Group(); steer.add(spin);
  const geos=wheelGeos(spec.wheelR,spec.wheelW);
  const tire=new THREE.Mesh(geos.tireGeo,mats.rubber); tire.castShadow=true; spin.add(tire);
  for(const sgn of [-1,1]){
    const sw=new THREE.Mesh(new THREE.TorusGeometry(spec.wheelR*0.80,spec.wheelR*0.19,12,40),mats.rubber);
    sw.geometry=geos.sidewallGeo; sw.position.x=sgn*spec.wheelW*0.36; spin.add(sw);
    const lip=new THREE.Mesh(geos.lipGeo,mats.rim); lip.position.x=sgn*spec.wheelW*0.42; spin.add(lip);
  }
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(spec.wheelR*0.64,spec.wheelR*0.64,spec.wheelW*0.8,32,1,true).rotateZ(Math.PI/2),mats.rim);
  spin.add(barrel);
  for(let i=0;i<5;i++){ const a=i/5*Math.PI*2;
    for(const xo of [-0.30,0.30]){ const sp=box(spec.wheelW*0.34,spec.wheelR*0.56,0.062,mats.rim,0,0,0);
      sp.position.set(xo*spec.wheelW, Math.cos(a)*spec.wheelR*0.31, Math.sin(a)*spec.wheelR*0.31);
      sp.rotation.x=-a+Math.PI/2; spin.add(sp); } }
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.055,spec.wheelW*0.9,20).rotateZ(Math.PI/2),mats.chrome); spin.add(hub);
  const disc=new THREE.Mesh(geos.discGeo,mats.brakeDisc); spin.add(disc);
  const cal=box(spec.wheelW*0.5,0.13,0.09,mats.caliper,0,spec.wheelR*0.28,spec.wheelR*0.42); steer.add(cal);
  return {steer,spin};
}
function numberRoundel(n){
  const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d');
  g.fillStyle='#f4f1e8'; g.beginPath(); g.arc(128,128,120,0,Math.PI*2); g.fill();
  g.lineWidth=10; g.strokeStyle='#151515'; g.stroke();
  g.fillStyle='#151515'; g.font='bold 130px Arial'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(String(n),128,136);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}
export function buildCar(modelKey, livery){
  const spec={...CAR_SPECS[modelKey]}; spec.wheelbaseLen=spec.frontAxle-spec.rearAxle; const isGT=modelKey==='gt';
  const paint=new THREE.MeshPhysicalMaterial({color:livery.color, metalness:0.12, roughness:0.30, clearcoat:1, clearcoatRoughness:0.08, envMapIntensity:0.82});
  const paintDark=new THREE.MeshPhysicalMaterial({color:new THREE.Color(livery.color).multiplyScalar(0.72), metalness:0.25, roughness:0.4, clearcoat:0.8, envMapIntensity:1.1});
  const glass=new THREE.MeshPhysicalMaterial({color:0x354e5c, metalness:0, roughness:0.05, transparent:true, opacity:0.68, envMapIntensity:1.5, side:THREE.DoubleSide, depthWrite:false});
  const carbon=new THREE.MeshStandardMaterial({color:0x15171a, roughness:0.55, metalness:0.35});
  const plastic=new THREE.MeshStandardMaterial({color:0x1c1e20, roughness:0.9, metalness:0.05});
  const chrome=new THREE.MeshStandardMaterial({color:0xd8dde2, roughness:0.18, metalness:1});
  const rubber=new THREE.MeshStandardMaterial({color:0x17181a, roughness:0.97, metalness:0});
  const rim=new THREE.MeshStandardMaterial({color:0x9aa1a8, roughness:0.32, metalness:0.92});
  const brakeDisc=new THREE.MeshStandardMaterial({color:0x9aa0a6, roughness:0.4, metalness:0.9});
  const caliper=new THREE.MeshStandardMaterial({color:0xc1272d, roughness:0.5, metalness:0.3});
  const headMat=new THREE.MeshStandardMaterial({color:0xdfeaf5, emissive:0xbfe0ff, emissiveIntensity:0.6, roughness:0.2, metalness:0.1});
  const tailMat=new THREE.MeshStandardMaterial({color:0x550000, emissive:0xff1a1a, emissiveIntensity:1.2, roughness:0.3});
  const interiorMat=new THREE.MeshStandardMaterial({color:0x232529, roughness:0.95, metalness:0.02});
  const seatMat=new THREE.MeshStandardMaterial({color:0x2e3238, roughness:1, metalness:0});
  const accentMat=new THREE.MeshStandardMaterial({color:livery.accent, roughness:0.6, metalness:0.1});
  const mats={paint,paintDark,glass,carbon,plastic,chrome,rubber,rim,brakeDisc,caliper,headMat,tailMat,interiorMat,seatMat,accentMat};
  const chassis=new THREE.Group(); chassis.name='chassis_'+modelKey;
  const bodyG=new THREE.Group(); bodyG.name='body_roll_pitch'; chassis.add(bodyG); // roll/pitch subgroup
  bodyG.add(buildLowerBody(spec,paint));
  bodyG.add(buildCabin(spec,paint,glass,plastic,isGT,interiorMat));
  const L=spec.len/2, W=spec.wid;
  // hood panel + creases
  for(const sx of [-1,1]) bodyG.add(box(0.035,0.012,0.92,paintDark,sx*0.44,spec.hoodY+0.022,1.55,-0.045,0,0));
  for(const sx of [-1,1]){
    bodyG.add(box(0.07,0.09,2.32,paint,sx*(W/2-0.02),spec.beltY-0.03,-0.18)); // beltline rail over door cutout
    bodyG.add(box(0.07,0.07,1.15,paint,sx*(W/2-0.28),spec.hoodY+0.03,1.55,-0.05,0,0)); // hood shoulder
  }
  // fender flares (torus half over each arch, both sides)
  const R=archRadius(spec);
  for(const ax of [spec.frontAxle,spec.rearAxle]) for(const sx of [-1,1]){
    const tor=new THREE.Mesh(new THREE.TorusGeometry(R+0.015,0.034,10,28,Math.PI),paintDark);
    tor.position.set(sx*(W/2+0.005),spec.wheelR,ax); tor.rotation.y=Math.PI/2; tor.rotation.x=0; tor.rotation.z=0;
    tor.geometry.rotateX(0); tor.castShadow=true; bodyG.add(tor);
    // inner liner
    const liner=new THREE.Mesh(new THREE.CylinderGeometry(R-0.015,R-0.015,W*0.78,24,1,true,0,Math.PI),new THREE.MeshStandardMaterial({color:0x0c0d0e,roughness:1,side:THREE.DoubleSide}));
    liner.rotation.z=Math.PI/2; liner.rotation.y=Math.PI/2; liner.position.set(0,spec.wheelR,ax); bodyG.add(liner);
  }
  // doors + handles + number roundels
  const numTex=numberRoundel(livery.number);
  const numMat=new THREE.MeshStandardMaterial({map:numTex,transparent:true,roughness:0.5,polygonOffset:true,polygonOffsetFactor:-2});
  for(const sx of [-1,1]){
    const door=box(0.025,0.52,1.42,paintDark,sx*(W/2+0.012),0.64,0.12); bodyG.add(door);
    bodyG.add(box(0.03,0.045,0.22,carbon,sx*(W/2+0.03),0.82,-0.42));
    const disc=new THREE.Mesh(new THREE.CircleGeometry(0.26,28),numMat);
    disc.position.set(sx*(W/2+0.028),0.66,0.18); disc.rotation.y=sx*Math.PI/2; bodyG.add(disc);
    // side skirt + mirror
    bodyG.add(box(0.09,0.13,1.55,carbon,sx*(W/2-0.06),0.24,0));
    const stalk=box(0.05,0.16,0.05,plastic,sx*(W/2+0.02),1.02,0.82,0,0,sx*0.3); bodyG.add(stalk);
    const mir=box(0.06,0.11,0.20,paint,sx*(W/2+0.10),1.08,0.84); bodyG.add(mir);
    const mirG=new THREE.Mesh(new THREE.PlaneGeometry(0.16,0.08),chrome); mirG.position.set(sx*(W/2+0.065),1.08,0.84); mirG.rotation.y=sx>0?-Math.PI/2:Math.PI/2; bodyG.add(mirG);
  }
  // front: grille, slats, splitter, lights
  const grille=box(1.28,0.30,0.07,carbon,0,0.47,L+0.015,0.18,0,0); bodyG.add(grille);
  for(let i=0;i<4;i++) bodyG.add(box(1.20,0.025,0.02,chrome,0,0.38+i*0.07,L+0.055,0.18,0,0));
  bodyG.add(box(1.66,0.04,0.26,carbon,0,0.15,L-0.03));
  for(const sx of [-1,1]){
    const hl=box(0.52,0.11,0.10,plastic,sx*0.63,0.70,L-0.06,0, -sx*0.38,0); bodyG.add(hl);
    const lens=box(0.46,0.07,0.03,headMat,sx*0.66,0.70,L+0.005,0,-sx*0.38,0); bodyG.add(lens);
    bodyG.add(box(0.40,0.025,0.02,headMat,sx*0.64,0.60,L+0.02,0,-sx*0.3,0));
    // intake corner
    bodyG.add(box(0.30,0.20,0.06,carbon,sx*0.72,0.40,L+0.01,0,-sx*0.25,0));
  }
  // rear: tail bar, plate, diffuser+fins, exhausts
  for(let i=-1;i<=1;i++) bodyG.add(box(0.52,0.09,0.04,tailMat,i*0.54,0.76,-L-0.015));
  bodyG.add(box(1.55,0.24,0.12,carbon,0,0.42,-L-0.02));
  bodyG.add(box(1.25,0.16,0.42,carbon,0,0.20,-L-0.10,0.35,0,0));
  for(let i=-2;i<=2;i++) bodyG.add(box(0.03,0.18,0.36,plastic,i*0.26,0.19,-L-0.12,0.35,0,0));
  const plate=box(0.52,0.15,0.02,new THREE.MeshStandardMaterial({color:0xe9e7df,roughness:0.6}),0,0.58,-L-0.085);
  bodyG.add(plate);
  const flames=[];
  for(const sx of [-1,1]){
    const ex=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.05,0.22,20).rotateX(Math.PI/2),chrome);
    ex.position.set(sx*0.52,0.30,-L-0.14); bodyG.add(ex);
    const fl=new THREE.Mesh(new THREE.ConeGeometry(0.07,0.55,14),new THREE.MeshBasicMaterial({color:0x66baff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
    fl.rotation.x=-Math.PI/2; fl.position.set(sx*0.52,0.30,-L-0.38); fl.visible=false; bodyG.add(fl); flames.push(fl);
  }
  // spoiler variants
  if(spec.spoiler==='wing'){
    const wing=box(1.52,0.045,0.34,carbon,0,1.24,-L+0.22,0.14,0,0); bodyG.add(wing);
    for(const sx of [-1,1]){ bodyG.add(box(0.03,0.20,0.30,carbon,sx*0.74,1.20,-L+0.22,0.14,0,0));
      bodyG.add(box(0.05,0.34,0.08,carbon,sx*0.34,1.02,-L+0.18,0.25,0,0)); }
  } else {
    bodyG.add(box(1.35,0.05,0.30,paint,0,1.36,-L+0.18,0.30,0,0)); // ducktail/roof-edge lip
    bodyG.add(box(1.30,0.035,0.22,carbon,0,1.52,-L+0.30,0.1,0,0));
  }
  // wheels parented to chassis (same render step update in main)
  const wheels={};
  const addWheel=(key,x,z,front)=>{
    const w=buildWheel(spec,mats,front); w.steer.position.set(x,spec.wheelR,z); w.steer.name='wheel_'+key;
    chassis.add(w.steer); wheels[key]=w; return w;
  };
  addWheel('FL',-(W/2-0.06),spec.frontAxle,true); addWheel('FR',(W/2-0.06),spec.frontAxle,true);
  addWheel('RL',-(W/2-0.06),spec.rearAxle,false); addWheel('RR',(W/2-0.06),spec.rearAxle,false);
  // contact shadow blob
  if(!_blobTex) _blobTex=shadowBlobTexture();
  const blob=new THREE.Mesh(new THREE.PlaneGeometry(spec.len+0.55,spec.wid+0.45),new THREE.MeshBasicMaterial({map:_blobTex,transparent:true,depthWrite:false,opacity:0.85}));
  blob.rotation.x=-Math.PI/2; blob.position.y=0.025; blob.renderOrder=2; chassis.add(blob);
  // ---- cockpit interior ----
  const interior=new THREE.Group(); interior.name='cockpit'; bodyG.add(interior);
  const dashY=0.74;
  interior.add(box(1.55,0.30,0.44,interiorMat,0,dashY,0.66,0.10,0,0)); // dash
  interior.add(box(1.58,0.07,0.46,plastic,0,dashY+0.17,0.64,0.10,0,0)); // top pad
  interior.add(box(0.55,0.42,0.18,interiorMat,0,0.68,0.46,-0.35,0,0)); // center stack
  const screenMat=new THREE.MeshStandardMaterial({color:0x06222a,emissive:0x1fb6c9,emissiveIntensity:0.9,roughness:0.3});
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(0.36,0.22),screenMat); screen.position.set(0,0.76,0.36); screen.rotation.x=-0.55; screen.rotation.y=Math.PI; interior.add(screen);
  for(let i=0;i<4;i++) interior.add(box(0.09,0.03,0.02,new THREE.MeshStandardMaterial({emissive:i%2?0xff5533:0x33ff88,emissiveIntensity:1.2,color:0x111111}),-0.18+i*0.12,0.66,0.44,-0.55,0,0));
  interior.add(box(1.52,0.52,0.34,interiorMat,0,0.64,0.62)); // lower dash / footwell bulkhead
  interior.add(box(1.50,0.62,0.12,interiorMat,0,0.72,-0.58,-0.15,0,0)); // rear bulkhead
  for(const sx2 of [-1,1]) interior.add(box(0.045,0.44,1.35,seatMat,sx2*0.73,0.72,0.12)); // door cards
  interior.add(box(1.50,0.05,1.95,interiorMat,0,0.69,-0.08)); // cabin floor
  interior.add(box(0.34,0.16,0.85,interiorMat,0,0.70,0.05)); // console
  const lever=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.20,10),chrome); lever.position.set(0,0.84,0.18); lever.rotation.x=0.3; interior.add(lever);
  interior.add(box(0.07,0.07,0.07,plastic,0,0.94,0.15));
  // seats
  for(const sx of [-1,1]){
    const x=sx*0.37;
    interior.add(box(0.54,0.13,0.52,seatMat,x,0.52,0.02));
    const back=box(0.54,0.58,0.13,seatMat,x,0.84,-0.26,-0.22,0,0); interior.add(back);
    interior.add(box(0.26,0.15,0.11,seatMat,x,1.17,-0.34,-0.22,0,0));
    interior.add(box(0.10,0.48,0.05,accentMat,x,0.82,-0.18,-0.22,0,0));
    interior.add(box(0.44,0.06,0.36,plastic,x,0.36,0.02)); // rails/base
    for(const bx of [-1,1]) interior.add(box(0.09,0.26,0.40,seatMat,x+bx*0.24,0.66,-0.10,-0.15,0,0));
  }
  // instrument cluster with needles
  const needles=[];
  const cluster=new THREE.Group(); cluster.position.set(0.37,0.92,0.58); cluster.rotation.x=0.35; interior.add(cluster);
  cluster.add(box(0.52,0.20,0.10,plastic,0,0,0));
  for(const gx of [-0.13,0.13]){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(0.075,0.012,8,28),new THREE.MeshStandardMaterial({color:0x0a0c0e,emissive:0xffaa33,emissiveIntensity:0.55}));
    ring.position.set(gx,0,-0.055); ring.rotation.y=Math.PI; cluster.add(ring);
    const pivot=new THREE.Group(); pivot.position.set(gx,0,-0.06); cluster.add(pivot);
    const needle=box(0.008,0.062,0.006,new THREE.MeshStandardMaterial({color:0xff3322,emissive:0xff2211,emissiveIntensity:1.4}),0,0.028,0);
    needle.castShadow=false; pivot.add(needle); needles.push(pivot);
  }
  // steering wheel (rotates with input)
  const col=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.34,10),plastic);
  col.position.set(0.37,0.86,0.59); col.rotation.x=Math.PI/2-0.5; interior.add(col);
  const wheelPivot=new THREE.Group(); wheelPivot.name='steering_wheel';
  wheelPivot.position.set(0.37,0.92,0.50); wheelPivot.rotation.x=0.5; interior.add(wheelPivot);
  const wheelSpin=new THREE.Group(); wheelPivot.add(wheelSpin);
  const rimT=new THREE.Mesh(new THREE.TorusGeometry(0.185,0.022,12,36),plastic); rimT.castShadow=false; wheelSpin.add(rimT);
  for(let i=0;i<3;i++){ const a=i/3*Math.PI*2+Math.PI/2; const sp=box(0.035,0.17,0.025,plastic,Math.cos(a)*0.085,Math.sin(a)*0.085,0,0,0,-a+Math.PI/2); sp.castShadow=false; wheelSpin.add(sp); }
  const hub2=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.055,0.05,20).rotateX(Math.PI/2),plastic); wheelSpin.add(hub2);
  // rearview mirror
  interior.add(box(0.03,0.10,0.03,plastic,-0.05,1.20,0.70,-0.3,0,0));
  const rvm=box(0.30,0.10,0.025,plastic,-0.05,1.17,0.66,-0.25,0,0); interior.add(rvm);
  const rvmFace=new THREE.Mesh(new THREE.PlaneGeometry(0.27,0.08),new THREE.MeshStandardMaterial({color:0xb8c4cc,metalness:1,roughness:0.12}));
  rvmFace.position.set(-0.05,1.17,0.645); rvmFace.rotation.x=-0.25; rvmFace.rotation.y=Math.PI; interior.add(rvmFace);
  // headlight beam (night) — spot + cone, attached to chassis so sync is exact
  const spot=new THREE.SpotLight(0xffe6bb,0,60,0.52,0.45,1.2);
  spot.position.set(0,0.72,L-0.1); chassis.add(spot);
  const spotTarget=new THREE.Object3D(); spotTarget.position.set(0,0.1,L+16); chassis.add(spotTarget); spot.target=spotTarget;
  chassis.add(spot.target);
  const beamMat=new THREE.MeshBasicMaterial({color:0xffdf9e,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const beam=new THREE.Mesh(new THREE.ConeGeometry(2.4,15,24,1,true),beamMat);
  beam.rotation.x=Math.PI/2+Math.PI; beam.position.set(0,0.62,L+7.2); beam.visible=false; chassis.add(beam);
  // stats
  let tris=0; const matSet=new Set();
  chassis.traverse(o=>{ if(o.isMesh){ const g=o.geometry; tris += g.index? g.index.count/3 : g.attributes.position.count/3; matSet.add(o.material.uuid); }});
  const glassMeshes=[]; chassis.traverse(o=>{ if(o.isMesh&&o.material===glass) glassMeshes.push(o); });
  return {group:chassis, bodyG, wheels, wheelSpin, needles, mats, spec, modelKey, livery, glassMeshes,
    spot, beam, beamMat, flames, tris:Math.round(tris), materialCount:matSet.size,
    setNight(on){ spot.intensity=on?260:0; beam.visible=on; beamMat.opacity=on?0.015:0; headMat.emissiveIntensity=on?4.2:0.6; tailMat.emissiveIntensity=on?2.2:1.2; },
    setBrake(on){ tailMat.emissiveIntensity=on?5: (spot.intensity>0?2.2:1.2); },
    setNitro(on,t){ for(const f of flames){ f.visible=on; f.material.opacity=on?0.85:0; f.scale.set(1,1,1+0.25*Math.sin(t*40)); } }};
}
