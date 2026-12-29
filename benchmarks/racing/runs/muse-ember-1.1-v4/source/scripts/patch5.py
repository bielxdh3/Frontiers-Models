import pathlib
def sub(path,pairs):
    p=pathlib.Path(path); s=p.read_text()
    for a,b in pairs:
        if a not in s: print('MISS',path,a[:80])
        s=s.replace(a,b)
    p.write_text(s)

sub('src/cars.js',[
# dash moved back so it sits behind windshield plane
("interior.add(box(1.55,0.30,0.44,interiorMat,0,dashY,0.80,0.10,0,0)); // dash",
 "interior.add(box(1.55,0.30,0.44,interiorMat,0,dashY,0.66,0.10,0,0)); // dash"),
("interior.add(box(1.58,0.07,0.46,plastic,0,dashY+0.17,0.78,0.10,0,0)); // top pad",
 "interior.add(box(1.58,0.07,0.46,plastic,0,dashY+0.17,0.64,0.10,0,0)); // top pad"),
("interior.add(box(0.55,0.42,0.18,interiorMat,0,0.72,0.52,-0.35,0,0)); // center stack",
 "interior.add(box(0.55,0.42,0.18,interiorMat,0,0.68,0.46,-0.35,0,0)); // center stack"),
("screen.position.set(0,0.80,0.42);","screen.position.set(0,0.76,0.36);"),
("const cluster=new THREE.Group(); cluster.position.set(0.37,0.95,0.64);","const cluster=new THREE.Group(); cluster.position.set(0.37,0.95,0.58);"),
("wheelPivot.position.set(0.37,0.97,0.54);","wheelPivot.position.set(0.37,0.97,0.50);"),
("col.position.set(0.37,0.90,0.63);","col.position.set(0.37,0.90,0.59);"),
# interior tub panels (occlude bodywork from cockpit, read as door cards/footwell from outside)
("""  interior.add(box(0.34,0.16,0.85,interiorMat,0,0.52,0.05)); // console""",
 """  interior.add(box(1.52,0.52,0.34,interiorMat,0,0.64,0.62)); // lower dash / footwell bulkhead
  interior.add(box(1.50,0.62,0.12,interiorMat,0,0.72,-0.58,-0.15,0,0)); // rear bulkhead
  for(const sx2 of [-1,1]) interior.add(box(0.045,0.44,1.35,seatMat,sx2*0.73,0.72,0.12)); // door cards
  interior.add(box(0.34,0.16,0.85,interiorMat,0,0.52,0.05)); // console"""),
# remove raised hood plate, keep flush creases
("const hood=box(1.10,0.018,0.98,paintDark,0,spec.hoodY+0.028,1.55,-0.045,0,0); bodyG.add(hood);\n  ",""),
("for(const sx of [-1,1]) bodyG.add(box(0.05,0.02,0.95,paint,sx*0.55,spec.hoodY+0.055,1.55,-0.045,0,0));",
 "for(const sx of [-1,1]) bodyG.add(box(0.035,0.012,0.92,paintDark,sx*0.44,spec.hoodY+0.022,1.55,-0.045,0,0));"),
# glass stronger
("color:0x425e6e, metalness:0, roughness:0.06, transparent:true, opacity:0.60,",
 "color:0x354e5c, metalness:0, roughness:0.05, transparent:true, opacity:0.68,"),
])

sub('src/world.js',[
("for(let s=z3s0;s<z3s1;s+=12.5){","for(let s=z3s0;s<z3s1;s+=10.5){"),
("for(let s=z3s0+6;s<z3s1;s+=17){","for(let s=z3s0+6;s<z3s1;s+=13){"),
("for(const side of [-1,1]){ if(rng()<0.2) continue; addBuilding(s+(rng()-0.5)*4, side, 19+rng()*5, 1); }",
 "for(const side of [-1,1]){ if(rng()<0.12) continue; addBuilding(s+(rng()-0.5)*4, side, 19+rng()*5, 1); }"),
("uv.setXY(i,x/26,z/26);","uv.setXY(i,x/15,z/15);"),
("shrubMat=foliageMaterial(0x55663a)","shrubMat=foliageMaterial(0x46562f)"),
("""      setInst(im,placed,p.x,gy+0.18*sc*2,p.z,rng()*6.28,0,sc*1.6,sc,sc*1.6); placed++;""",
 """      setInst(im,placed,p.x,gy+0.18*sc*2,p.z,rng()*6.28,0,sc*1.6,sc,sc*1.6);
      im.setColorAt(placed,new THREE.Color().setHSL(0.21+rng()*0.07,0.34,0.24+rng()*0.15)); placed++;"""),
])

sub('src/main.js',[
("const eyeLocal=new THREE.Vector3(0.37,1.14,-0.10);","const eyeLocal=new THREE.Vector3(0.37,1.07,0.02);"),
("const lookLocal=new THREE.Vector3(0.33,1.02,16);","const lookLocal=new THREE.Vector3(0.33,1.00,16);"),
("fm.emissiveIntensity=night?0.25:0.55;","fm.emissiveIntensity=night?0.18:0.30;"),
("""      const pos=smp.pos.clone().addScaledVector(smp.left,34).addScaledVector(smp.tan,-16); pos.y=smp.pos.y+7;
      const look=smp.pos.clone(); look.y-=2.5; setCam(pos,look,56); break; }""",
 """      const pos=smp.pos.clone().addScaledVector(smp.left,30).addScaledVector(smp.tan,-14);
      pos.y=track.terrainHeight(pos.x,pos.z)+3.2;
      const look=smp.pos.clone(); look.y-=3.0; setCam(pos,look,56); break; }"""),
("setCam(new THREE.Vector3(cx,1650,cz+40),new THREE.Vector3(cx,0,cz),50,new THREE.Vector3(0,0,-1)); break; }",
 "setCam(new THREE.Vector3(cx,1080,cz+40),new THREE.Vector3(cx,0,cz),55,new THREE.Vector3(0,0,-1)); break; }"),
("sunLight.shadow.bias=-0.0004; sunLight.shadow.normalBias=0.06;",
 "sunLight.shadow.bias=-0.00015; sunLight.shadow.normalBias=0.30;"),
("bloomPass=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),0.26,0.5,0.92);",
 "bloomPass=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),0.20,0.5,0.92);"),
("scene.backgroundIntensity=0.62;","scene.backgroundIntensity=0.52;"),
])
print('done')
