import pathlib
def sub(path,pairs):
    p=pathlib.Path(path); s=p.read_text()
    for a,b in pairs:
        if a not in s: print('MISS',path,a[:80])
        s=s.replace(a,b)
    p.write_text(s)

sub('src/cars.js',[
# step the extruded body down through the cabin so no paint lid crosses the cockpit
("""  shape.quadraticCurveTo(L-0.25,spec.hoodY+0.03,1.15,spec.hoodY); // hood
  shape.lineTo(0.55,spec.beltY); // cowl to beltline
  shape.lineTo(-L+0.35,spec.deckY); // shoulder/deck""",
 """  shape.quadraticCurveTo(L-0.25,spec.hoodY+0.03,1.15,spec.hoodY); // hood
  shape.lineTo(0.62,0.68); // cowl drops to cabin floor level (dash covers this edge)
  shape.lineTo(-1.28,0.68); // cabin floor (seats/bulkheads sit above)
  shape.lineTo(-L+0.35,spec.deckY); // shoulder/deck"""),
# beltline rails capping the cutout + hood shoulders
("""  // fender flares (torus half over each arch, both sides)""",
 """  for(const sx of [-1,1]){
    bodyG.add(box(0.07,0.09,2.32,paint,sx*(W/2-0.02),spec.beltY-0.03,-0.18)); // beltline rail over door cutout
    bodyG.add(box(0.07,0.07,1.15,paint,sx*(W/2-0.28),spec.hoodY+0.03,1.55,-0.05,0,0)); // hood shoulder
  }
  // fender flares (torus half over each arch, both sides)"""),
# cabin floor carpet over the stepped extrude top + raised console
("""  interior.add(box(0.34,0.16,0.85,interiorMat,0,0.52,0.05)); // console""",
 """  interior.add(box(1.50,0.05,1.95,interiorMat,0,0.69,-0.08)); // cabin floor
  interior.add(box(0.34,0.16,0.85,interiorMat,0,0.70,0.05)); // console"""),
("lever.position.set(0,0.66,0.18);","lever.position.set(0,0.84,0.18);"),
("interior.add(box(0.07,0.07,0.07,plastic,0,0.76,0.15));","interior.add(box(0.07,0.07,0.07,plastic,0,0.94,0.15));"),
# beam dimmer
("beamMat.opacity=on?0.10:0;","beamMat.opacity=on?0.045:0;"),
])

sub('src/main.js',[
("const eyeLocal=new THREE.Vector3(0.37,1.07,0.02);","const eyeLocal=new THREE.Vector3(0.37,1.04,0.12);"),
# night tuning
("if(bgNight){ scene.background=bgNight; scene.backgroundIntensity=0.5; }","if(bgNight){ scene.background=bgNight; scene.backgroundIntensity=0.34; }"),
("renderer.toneMappingExposure=0.95;","renderer.toneMappingExposure=0.88;"),
("moonLight.intensity=0.55; hemiLight.intensity=0.14;","moonLight.intensity=0.5; hemiLight.intensity=0.10;"),
("for(const m of world.nightMats) m.emissiveIntensity=night?2.6:0.07;","for(const m of world.nightMats) m.emissiveIntensity=night?1.5:0.07;"),
("world.group.userData.lampPoolMat.opacity=night?0.20:0;","world.group.userData.lampPoolMat.opacity=night?0.12:0;"),
# poses reset to golden unless night pose
("if(name==='s10-baixa-vila'){ applyQuality('low'); }",
 "if(name!=='s13-night-coast'&&name!=='s14-night-village') applyTimeOfDay('golden');\n    if(name==='s10-baixa-vila'){ applyQuality('low'); }"),
# S8 spread
("""      placeAtS(player,z2+120,0.2,31,-0.25); placeAtS(allCars[1],z2+122,2.5,31.5); placeAtS(allCars[2],z2+118,-2.4,30.5);
      placeAtS(allCars[3],z2+126,0.4,29);""",
 """      placeAtS(player,z2+120,-1.6,31,-0.25); placeAtS(allCars[1],z2+123,1.9,31.5); placeAtS(allCars[2],z2+117,-3.5,30.5);
      placeAtS(allCars[3],z2+132,0.2,29);"""),
# S7 gorge-side dynamic camera
("""      const pos=smp.pos.clone().addScaledVector(smp.left,19).addScaledVector(smp.tan,-7);
      pos.y=smp.pos.y-4.2;
      const look=smp.pos.clone().addScaledVector(smp.tan,5); look.y-=5.2; setCam(pos,look,54); break; }""",
 """      const candA=smp.pos.clone().addScaledVector(smp.left,24).addScaledVector(smp.tan,-9);
      const candB=smp.pos.clone().addScaledVector(smp.left,-24).addScaledVector(smp.tan,-9);
      const pos=(track.terrainHeight(candA.x,candA.z)<track.terrainHeight(candB.x,candB.z))?candA:candB;
      pos.y=track.terrainHeight(pos.x,pos.z)+2.4;
      const look=smp.pos.clone().addScaledVector(smp.tan,4); look.y-=4.5; setCam(pos,look,54); break; }"""),
])

sub('src/world.js',[
# water colours darker (shader output is tone-mapped by OutputPass, so keep linear values low)
("vec3 deep=mix(vec3(0.005,0.038,0.085),vec3(0.004,0.02,0.05),uNight);",
 "vec3 deep=mix(vec3(0.003,0.022,0.05),vec3(0.004,0.02,0.05),uNight);"),
("vec3 shalC=mix(vec3(0.03,0.23,0.29),vec3(0.01,0.06,0.10),uNight);",
 "vec3 shalC=mix(vec3(0.012,0.105,0.135),vec3(0.01,0.06,0.10),uNight);"),
("col+=vec3(0.5,0.65,0.8)*fres*0.24*(1.0-uNight*0.55);",
 "col+=vec3(0.5,0.65,0.8)*fres*0.11*(1.0-uNight*0.55);"),
# lamp pools smaller
("const poolGeo=new THREE.CircleGeometry(4.2,20).rotateX(-Math.PI/2);",
 "const poolGeo=new THREE.CircleGeometry(3.1,20).rotateX(-Math.PI/2);"),
])
print('done')
