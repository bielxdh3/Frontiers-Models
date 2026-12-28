import pathlib
def sub(path,pairs):
    p=pathlib.Path(path); s=p.read_text()
    for a,b in pairs:
        if a not in s: print('MISS',path,a[:80])
        s=s.replace(a,b)
    p.write_text(s)

# cars: collect glass meshes for cockpit hiding
sub('src/cars.js',[
("return {group:chassis, bodyG, wheels, wheelSpin, needles, mats, spec, modelKey, livery,",
 """const glassMeshes=[]; chassis.traverse(o=>{ if(o.isMesh&&o.material===glass) glassMeshes.push(o); });
  return {group:chassis, bodyG, wheels, wheelSpin, needles, mats, spec, modelKey, livery, glassMeshes,"""),
("envMapIntensity:0.95});","envMapIntensity:0.82});"),
])

sub('src/main.js',[
# hide glass in cockpit, restore in chase
("""    camera.position.copy(eye); camera.lookAt(look);
    player.car.beam.visible=false;""",
 """    camera.position.copy(eye); camera.lookAt(look);
    player.car.beam.visible=false;
    for(const gm of (player.car.glassMeshes||[])) gm.visible=false;"""),
("""  // chase
  player.car.beam.visible=(setup.tod==='night');""",
 """  // chase
  for(const gm of (player.car.glassMeshes||[])) gm.visible=true;
  player.car.beam.visible=(setup.tod==='night');"""),
# S3 camera: on the waterline looking along the beach
("""    case 's3-praia-espuma': {
      placeAtS(player,150,1.2,0);
      const smp=track.sampleAt(210); const seaSign=smp.left.z>0?1:-1;
      const pos=smp.pos.clone().addScaledVector(smp.left,seaSign*30); pos.y=track.terrainHeight(pos.x,pos.z)+1.25;
      const lookS=track.sampleAt(330); const look=lookS.pos.clone(); look.y+=0.6; setCam(pos,look,58); break; }""",
 """    case 's3-praia-espuma': {
      placeAtS(player,150,1.2,0);
      const smp=track.sampleAt(215); const seaSign=smp.left.z>0?1:-1;
      const pos=smp.pos.clone().addScaledVector(smp.left,seaSign*37); pos.y=Math.max(track.terrainHeight(pos.x,pos.z),0.1)+1.5;
      const lookS=track.sampleAt(345); const look=lookS.pos.clone().addScaledVector(lookS.left,seaSign*36); look.y=0.35; setCam(pos,look,58); break; }"""),
# S7 camera in the gorge looking at bridge side
("""      const pos=smp.pos.clone().addScaledVector(smp.left,30).addScaledVector(smp.tan,-14);
      pos.y=track.terrainHeight(pos.x,pos.z)+3.2;
      const look=smp.pos.clone(); look.y-=3.0; setCam(pos,look,56); break; }""",
 """      const pos=smp.pos.clone().addScaledVector(smp.left,19).addScaledVector(smp.tan,-7);
      pos.y=smp.pos.y-4.2;
      const look=smp.pos.clone().addScaledVector(smp.tan,5); look.y-=5.2; setCam(pos,look,54); break; }"""),
# S4 slightly lower/closer
("const pos=smp.pos.clone().addScaledVector(smp.left,innerSide*17).addScaledVector(smp.tan,-8); pos.y=smp.pos.y+11;",
 "const pos=smp.pos.clone().addScaledVector(smp.left,innerSide*14).addScaledVector(smp.tan,-7); pos.y=smp.pos.y+7;"),
# S12 framing
("setCam(new THREE.Vector3(cx,1080,cz+40),new THREE.Vector3(cx,0,cz),55,new THREE.Vector3(0,0,-1)); break; }",
 "setCam(new THREE.Vector3(cx,980,cz+170),new THREE.Vector3(cx,0,cz+120),55,new THREE.Vector3(0,0,-1)); break; }"),
])

sub('src/world.js',[
# blotchy (non-banded) dry-grass variation
("tmp.lerp(cDry, clamp(0.35+0.5*Math.sin(x*0.013+z*0.017),0,1));",
 "tmp.lerp(cDry, clamp(0.5+0.5*Math.sin(x*0.021+Math.sin(z*0.017)*2.1+Math.sin(x*0.005)*1.3)*Math.cos(z*0.019+Math.sin(x*0.013)*1.7),0,1)*0.85);"),
# subtler foam cells on open water
("col=mix(col, vec3(0.85,0.92,0.94)*(1.0-uNight*0.75), foamBand*0.35);",
 "col=mix(col, vec3(0.85,0.92,0.94)*(1.0-uNight*0.75), foamBand*0.18);"),
])
print('done')
