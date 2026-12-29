import pathlib
def sub(path,pairs):
    p=pathlib.Path(path); s=p.read_text()
    for a,b in pairs:
        if a not in s: print('MISS',path,a[:80])
        s=s.replace(a,b)
    p.write_text(s)

# ---- cars: pillars paint, roof crown, seats/dash lower, splitter ----
sub('src/cars.js',[
# pillars use paint by passing paintMat instead of trim for A/C: change buildCabin signature usage: trimMat param currently plastic; we'll recolour inside by using paintMat for A/C pillars
("g.add(pillar(x,shieldBaseZ,belt,roofFrontZ,roofY,0.07));","g.add(pillar(x,shieldBaseZ,belt,roofFrontZ,roofY,0.09));"),
("g.add(pillar(x,rearBaseZ,belt,roofRearZ,roofY, isGT?0.17:0.11));","g.add(pillar(x,rearBaseZ,belt,roofRearZ,roofY, isGT?0.20:0.13));"),
# roof crown: add raised centre spine after roof box
("""  const roof=box(w+0.05,0.055,roofLen,paintMat,0,roofY+0.012,(roofFrontZ+roofRearZ)/2);
  g.add(roof);""",
 """  const roof=box(w+0.05,0.07,roofLen,paintMat,0,roofY+0.02,(roofFrontZ+roofRearZ)/2);
  g.add(roof);
  const spine=box(w*0.55,0.055,roofLen*0.82,paintMat,0,roofY+0.075,(roofFrontZ+roofRearZ)/2);
  g.add(spine);"""),
# pillar material: use paintMat for A/C by swapping trimMat arg at call: buildCabin receives plastic as trimMat; change pillar() to use paintMat
("return box(thick,len,thick*1.6,trimMat,x,(y1+y2)/2,(z1+z2)/2, Math.atan2(z2-z1,y2-y1),0,0);",
 "return box(thick,len,thick*1.6,paintMat,x,(y1+y2)/2,(z1+z2)/2, Math.atan2(z2-z1,y2-y1),0,0);"),
# glass darker
("color:0x61808f, metalness:0, roughness:0.06, transparent:true, opacity:0.52,",
 "color:0x425e6e, metalness:0, roughness:0.06, transparent:true, opacity:0.60,"),
# seats lower
("interior.add(box(0.54,0.13,0.52,seatMat,x,0.56,0.02));","interior.add(box(0.54,0.13,0.52,seatMat,x,0.52,0.02));"),
("const back=box(0.54,0.66,0.13,seatMat,x,0.92,-0.26,-0.22,0,0); interior.add(back);",
 "const back=box(0.54,0.58,0.13,seatMat,x,0.84,-0.26,-0.22,0,0); interior.add(back);"),
("interior.add(box(0.26,0.16,0.11,seatMat,x,1.28,-0.34,-0.22,0,0));",
 "interior.add(box(0.26,0.15,0.11,seatMat,x,1.17,-0.34,-0.22,0,0));"),
("interior.add(box(0.10,0.55,0.05,accentMat,x,0.90,-0.18,-0.22,0,0));",
 "interior.add(box(0.10,0.48,0.05,accentMat,x,0.82,-0.18,-0.22,0,0));"),
("for(const bx of [-1,1]) interior.add(box(0.09,0.30,0.40,seatMat,x+bx*0.24,0.72,-0.10,-0.15,0,0));",
 "for(const bx of [-1,1]) interior.add(box(0.09,0.26,0.40,seatMat,x+bx*0.24,0.66,-0.10,-0.15,0,0));"),
# dash lower
("const dashY=0.92;","const dashY=0.84;"),
("cluster.position.set(0.37,1.00,0.66);","cluster.position.set(0.37,0.95,0.64);"),
("wheelPivot.position.set(0.37,1.00,0.57);","wheelPivot.position.set(0.37,0.97,0.54);"),
("col.position.set(0.37,0.93,0.66);","col.position.set(0.37,0.90,0.63);"),
# splitter smaller
("bodyG.add(box(1.72,0.045,0.42,carbon,0,0.14,L+0.10));","bodyG.add(box(1.66,0.04,0.26,carbon,0,0.15,L-0.03));"),
])

# ---- world: bridge arch under deck, village terrace/plinth, foliage smooth, palm flatten ----
sub('src/world.js',[
("arch.position.set(smp.pos.x,smp.pos.y-5.2,smp.pos.z);","arch.position.set(smp.pos.x,smp.pos.y-11.4,smp.pos.z);"),
# village: store raw ground + bigger terraces
("const gy=track.terrainHeight(centre.x,centre.z)+(row===1?2.1:row===2?4.6:0);",
 "const gyRaw=track.terrainHeight(centre.x,centre.z); const gy=gyRaw+(row===1?5.5:row===2?11:0);"),
("buildings.push({pos:new THREE.Vector3(centre.x,gy,centre.z),basis,xAxis,frontDir,w,h,d,arch,floors,row,s,side});",
 "buildings.push({pos:new THREE.Vector3(centre.x,gy,centre.z),gyRaw,basis,xAxis,frontDir,w,h,d,arch,floors,row,s,side});"),
("buildings.forEach((b,i)=>{ m4.copy(b.basis).setPosition(b.pos.x,b.pos.y-1.1-(b.row||0)*1.3,b.pos.z); m4.scale(new THREE.Vector3(b.w+0.35,1.7+(b.row||0)*2.1,b.d+0.35)); im.setMatrixAt(i,m4); });",
 "buildings.forEach((b,i)=>{ const baseY=(b.gyRaw!==undefined?b.gyRaw:b.pos.y)-1.3; m4.copy(b.basis).setPosition(b.pos.x,baseY,b.pos.z); m4.scale(new THREE.Vector3(b.w+0.35,(b.pos.y-baseY)+0.7,b.d+0.35)); im.setMatrixAt(i,m4); });"),
("const litMat=new THREE.MeshStandardMaterial({color:0x2c241a,","const litMat=new THREE.MeshStandardMaterial({color:0x35424e,"),
# smooth noisy spheres for foliage
("""function noisyIco(rng,jit=0.16){
  const g=new THREE.IcosahedronGeometry(1,1); const p=g.attributes.position; const v=new THREE.Vector3();""",
 """function noisyIco(rng,jit=0.16){
  const g=new THREE.SphereGeometry(1,12,9); const p=g.attributes.position; const v=new THREE.Vector3();"""),
# palm frond flatten correct axis (local X -> vertical after droop rotation)
("const frondGeo=new THREE.ConeGeometry(0.52,3.6,6); frondGeo.scale(1,1,0.32); frondGeo.translate(0,1.8,0); frondGeo.rotateZ(-Math.PI/2.15); frondGeo.rotateZ(-0.38);",
 "const frondGeo=new THREE.ConeGeometry(0.52,3.6,6); frondGeo.scale(0.32,1,1); frondGeo.translate(0,1.8,0); frondGeo.rotateZ(-Math.PI/2.15); frondGeo.rotateZ(-0.52);"),
# water deeper
("vec3 shalC=mix(vec3(0.05,0.30,0.34),vec3(0.01,0.06,0.10),uNight);",
 "vec3 shalC=mix(vec3(0.03,0.23,0.29),vec3(0.01,0.06,0.10),uNight);"),
("vec3 deep=mix(vec3(0.008,0.055,0.11),vec3(0.004,0.02,0.05),uNight);",
 "vec3 deep=mix(vec3(0.005,0.038,0.085),vec3(0.004,0.02,0.05),uNight);"),
])

# ---- main: cockpit eye lower, S6 pose away from bridge + higher cam, chase pose heights ----
sub('src/main.js',[
("const eyeLocal=new THREE.Vector3(0.37,1.23,-0.08);","const eyeLocal=new THREE.Vector3(0.37,1.14,-0.10);"),
("const lookLocal=new THREE.Vector3(0.33,1.00,16);","const lookLocal=new THREE.Vector3(0.33,1.02,16);"),
("""    case 's6-bosque-luz': {
      placeAtS(player,z4,0.3,30); placeAtS(allCars[3],z4+42,-1.7,27);
      chaseCam(player,7.2,1.9,64); break; }""",
 """    case 's6-bosque-luz': {
      placeAtS(player,z4-120,0.3,30); placeAtS(allCars[3],z4-78,-1.7,27);
      chaseCam(player,8.2,2.5,64); break; }"""),
("chaseCam(player,7.4,2.0,64); break; }","chaseCam(player,8.0,2.3,64); break; }"), # s5 (first occurrence replaced both? replace all occurrences in python - ok)
])
print('done')
