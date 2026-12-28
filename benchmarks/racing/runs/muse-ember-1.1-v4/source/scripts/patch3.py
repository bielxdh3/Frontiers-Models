import pathlib, re
def sub(path,pairs):
    p=pathlib.Path(path); s=p.read_text()
    for a,b in pairs:
        if a not in s: print('MISS',path,a[:80])
        s=s.replace(a,b)
    p.write_text(s); return s

# ---- cars.js cabin rebuild ----
p=pathlib.Path('src/cars.js'); s=p.read_text()
start=s.index('function buildCabin(')
end=s.index('const wheelGeoCache={};')
new_cabin = r'''function buildCabin(spec, paintMat, glassMat, trimMat, isGT, interiorMat){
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
  const roof=box(w+0.05,0.055,roofLen,paintMat,0,roofY+0.012,(roofFrontZ+roofRearZ)/2);
  g.add(roof);
  const headliner=box(w-0.08,0.03,roofLen-0.08,interiorMat,0,roofY-0.045,(roofFrontZ+roofRearZ)/2);
  headliner.castShadow=false; g.add(headliner);
  const pillar=(x,z1,y1,z2,y2,thick)=>{
    const len=Math.hypot(z2-z1,y2-y1);
    return box(thick,len,thick*1.6,trimMat,x,(y1+y2)/2,(z1+z2)/2, Math.atan2(z2-z1,y2-y1),0,0);
  };
  for(const sx of [-1,1]){
    const x=sx*(w/2-0.02);
    g.add(pillar(x,shieldBaseZ,belt,roofFrontZ,roofY,0.07));
    g.add(pillar(x,-0.05,belt,-0.05,roofY,0.055));
    g.add(pillar(x,rearBaseZ,belt,roofRearZ,roofY, isGT?0.17:0.11));
    g.add(box(0.03,0.05,Math.abs(rearBaseZ-shieldBaseZ),trimMat,sx*(w/2+0.005),belt+0.02,(shieldBaseZ+rearBaseZ)/2));
  }
  return g;
}
'''
s=s[:start]+new_cabin+s[end:]
s=s.replace("bodyG.add(buildCabin(spec,paint,glass,plastic,isGT));","bodyG.add(buildCabin(spec,paint,glass,plastic,isGT,interiorMat));")
# glass + paint tweaks
s=s.replace("const glass=new THREE.MeshPhysicalMaterial({color:0x8fb4c4, metalness:0, roughness:0.05, transparent:true, opacity:0.42, envMapIntensity:1.6, side:THREE.DoubleSide, depthWrite:false});",
"const glass=new THREE.MeshPhysicalMaterial({color:0x61808f, metalness:0, roughness:0.06, transparent:true, opacity:0.52, envMapIntensity:1.5, side:THREE.DoubleSide, depthWrite:false});")
s=s.replace("const paint=new THREE.MeshPhysicalMaterial({color:livery.color, metalness:0.25, roughness:0.34, clearcoat:1, clearcoatRoughness:0.08, envMapIntensity:1.25});",
"const paint=new THREE.MeshPhysicalMaterial({color:livery.color, metalness:0.12, roughness:0.30, clearcoat:1, clearcoatRoughness:0.08, envMapIntensity:0.95});")
s=s.replace("{name:'Rosso Corsa', color:0xb01020,","{name:'Rosso Corsa', color:0x9e0f1e,")
# bigger bevel on lower body
s=s.replace("const geo=new THREE.ExtrudeGeometry(shape,{depth:spec.wid-0.07, bevelEnabled:true, bevelThickness:0.035, bevelSize:0.035, bevelSegments:3, steps:1, curveSegments:28});",
"const geo=new THREE.ExtrudeGeometry(shape,{depth:spec.wid-0.14, bevelEnabled:true, bevelThickness:0.07, bevelSize:0.07, bevelSegments:4, steps:1, curveSegments:28});")
# hood panel flush subtle
s=s.replace("const hood=box(1.18,0.035,1.05,paintDark,0,spec.hoodY+0.045,1.55,-0.045,0,0); bodyG.add(hood);",
"const hood=box(1.10,0.018,0.98,paintDark,0,spec.hoodY+0.028,1.55,-0.045,0,0); bodyG.add(hood);")
# flare tube thinner
s=s.replace("const tor=new THREE.Mesh(new THREE.TorusGeometry(R+0.015,0.05,10,28,Math.PI),paintDark);",
"const tor=new THREE.Mesh(new THREE.TorusGeometry(R+0.015,0.034,10,28,Math.PI),paintDark);")
p.write_text(s)

# ---- wheel redesign ----
p=pathlib.Path('src/cars.js'); s=p.read_text()
start=s.index('function buildWheel('); end=s.index('function numberRoundel(')
new_wheel=r'''function buildWheel(spec, mats, front){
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
'''
s=s[:start]+new_wheel+s[end:]
# wheelGeos: open tyre + sidewall geo
s=s.replace("const tireGeo=new THREE.CylinderGeometry(r,r,w,56,3);","const tireGeo=new THREE.CylinderGeometry(r,r,w,56,3,true);")
s=s.replace("rimGeo.rotateZ(Math.PI/2);","rimGeo.rotateZ(Math.PI/2);\n  const sidewallGeo=new THREE.TorusGeometry(r*0.80,r*0.19,12,40); sidewallGeo.rotateY(Math.PI/2);")
s=s.replace("const out={tireGeo,rimGeo,lipGeo,discGeo};","const out={tireGeo,rimGeo,lipGeo,discGeo,sidewallGeo};")
# rim lighter
s=s.replace("const rim=new THREE.MeshStandardMaterial({color:0x2a2d31, roughness:0.35, metalness:0.9});",
"const rim=new THREE.MeshStandardMaterial({color:0x9aa1a8, roughness:0.32, metalness:0.92});")
s=s.replace("const rubber=new THREE.MeshStandardMaterial({color:0x101112, roughness:0.98, metalness:0});",
"const rubber=new THREE.MeshStandardMaterial({color:0x17181a, roughness:0.97, metalness:0});")
p.write_text(s)

# ---- world: village terraces, lit windows, flora density ----
sub('src/world.js',[
("const floors= arch===3? 3 : (rng()<0.45?2:2+(rng()<0.35?1:0));",
 "let floors= arch===3? 3 : (rng()<0.45?2:2+(rng()<0.35?1:0)); if(row>0) floors=Math.min(3,floors+1);"),
("const gy=track.terrainHeight(centre.x,centre.z);",
 "const gy=track.terrainHeight(centre.x,centre.z)+(row===1?2.1:row===2?4.6:0);"),
("buildings.forEach((b,i)=>{ m4.copy(b.basis).setPosition(b.pos.x,b.pos.y-1.1,b.pos.z); m4.scale(new THREE.Vector3(b.w+0.35,1.7,b.d+0.35)); im.setMatrixAt(i,m4); });",
 "buildings.forEach((b,i)=>{ m4.copy(b.basis).setPosition(b.pos.x,b.pos.y-1.1-(b.row||0)*1.3,b.pos.z); m4.scale(new THREE.Vector3(b.w+0.35,1.7+(b.row||0)*2.1,b.d+0.35)); im.setMatrixAt(i,m4); });"),
("const litMat=new THREE.MeshStandardMaterial({color:0x3a2c18,emissive:0xffb45e,emissiveIntensity:0.15,roughness:0.4});",
 "const litMat=new THREE.MeshStandardMaterial({color:0x2c241a,emissive:0xffb45e,emissiveIntensity:0.07,roughness:0.4});"),
("inst(new THREE.BoxGeometry(0.94,1.24,0.04),new THREE.MeshStandardMaterial({color:0xe6dcc4,roughness:0.8}),frames,()=>one);",
 "inst(new THREE.BoxGeometry(0.88,1.18,0.025),new THREE.MeshStandardMaterial({color:0xe6dcc4,roughness:0.8}),frames,()=>one);"),
("tryTree(0,track.zoneU.z2*track.length,55,pickByZone);","tryTree(0,track.zoneU.z2*track.length,90,pickByZone);"),
("const N=750; const geo=noisyIco(rng,0.24);","const N=1700; const geo=noisyIco(rng,0.24);"),
("const off=smp.width/2+3.4+rng()*46;","const off=smp.width/2+3.2+Math.pow(rng(),1.55)*44;"),
("const N=1100; const geo=new THREE.ConeGeometry(0.32,0.75,6); geo.translate(0,0.32,0);",
 "const N=2100; const geo=new THREE.ConeGeometry(0.26,0.62,6); geo.translate(0,0.26,0);"),
("const sc=0.6+rng()*1.1;\n      setInst(im,placed,p.x,gy-0.05,p.z,rng()*6.28,(rng()-0.5)*0.3,sc,sc,sc); placed++;",
 "const sc=0.35+rng()*0.65;\n      setInst(im,placed,p.x,gy-0.05,p.z,rng()*6.28,(rng()-0.5)*0.3,sc,sc,sc); placed++;"),
("grassMat=foliageMaterial(0x7d8a4a)","grassMat=foliageMaterial(0x65743c)"),
("palmMat=foliageMaterial(0x4d7a35)","palmMat=foliageMaterial(0x3e6829)"),
("const frondGeo=new THREE.ConeGeometry(0.38,3.6,6);","const frondGeo=new THREE.ConeGeometry(0.52,3.6,6);"),
])

# ---- main: cockpit eye, minimap in pose, lit day intensity, gear in pose, sky ----
sub('src/main.js',[
("const eyeLocal=new THREE.Vector3(0.37,1.15,0.14);","const eyeLocal=new THREE.Vector3(0.37,1.23,-0.08);"),
("const lookLocal=new THREE.Vector3(0.34,0.98,16);","const lookLocal=new THREE.Vector3(0.33,1.00,16);"),
("if(mode==='racing'||mode==='countdown') updateMinimap();","if(!$('hud').classList.contains('hidden')) updateMinimap();"),
("for(const m of world.nightMats) m.emissiveIntensity=night?2.4:0.22;","for(const m of world.nightMats) m.emissiveIntensity=night?2.6:0.07;"),
("hemiLight.intensity=0.38;","hemiLight.intensity=0.30;"),
("scene.environmentIntensity=0.5;","scene.environmentIntensity=0.38;"),
# gear/rpm sensible in poses
("""  rec.state.fwdSpeed=speed; rec.state.steerVis=steerVis; rec.state.rpmNorm=speed>20?0.72:0.32;""",
 """  rec.state.fwdSpeed=speed; rec.state.steerVis=steerVis;
  rec.state.gear=speed<11?1:speed<21?2:speed<33?3:speed<47?4:5;
  rec.state.rpmNorm=speed>20?0.72:(speed>6?0.5:0.24);"""),
# steering wheel a touch further
])
sub('src/cars.js',[
("wheelPivot.position.set(0.37,1.01,0.52);","wheelPivot.position.set(0.37,1.00,0.57);"),
("col.position.set(0.37,0.94,0.62);","col.position.set(0.37,0.93,0.66);"),
])
print('done')
