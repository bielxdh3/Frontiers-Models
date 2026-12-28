import pathlib
def sub(path, pairs):
    p=pathlib.Path(path); s=p.read_text()
    for a,b in pairs:
        if a not in s: print('MISS',path,a[:70])
        s=s.replace(a,b)
    p.write_text(s)

# textures aliases
sub('src/textures.js', [(
"""  return {
    map: load('Diffuse',res), normalMap: load('nor_dx',res), roughnessMap: load('Rough',res), aoMap: load('AO',res),
  };""",
"""  const map=load('Diffuse',res), normalMap=load('nor_dx',res), roughnessMap=load('Rough',res), aoMap=load('AO',res);
  return { map, Diffuse:map, normalMap, nor_dx:normalMap, roughnessMap, Rough:roughnessMap, aoMap, AO:aoMap };""")])

# main fixes
sub('src/main.js', [
("let composer=null,ssaoPass=null,bloomPass=null,smaaPass=null,useComposer=false,softwareRenderer=false;",
 "let composer=null,ssaoPass=null,bloomPass=null,smaaPass=null,useComposer=false,softwareRenderer=false,gpuNameStr='unknown';"),
("softwareRenderer=/swiftshader|llvmpipe|software/i.test(String(rn)); renderer.userData.gpuName=rn;",
 "softwareRenderer=/swiftshader|llvmpipe|software/i.test(String(rn)); gpuNameStr=String(rn||'unknown');"),
("out.renderer={gpu:renderer.userData.gpuName||'unknown',software:softwareRenderer,",
 "out.renderer={gpu:gpuNameStr,software:softwareRenderer,"),
# use puresky HDRI for golden
("const g=await loadEnv('assets/hdri/venice_sunset_2k.hdr'); bgGolden=g.tex; envGolden=g.env;",
 "const g=await loadEnv('assets/hdri/belfast_sunset_puresky_2k.hdr'); bgGolden=g.tex; envGolden=g.env;"),
# exposure / bloom / fog tuning
("scene.backgroundIntensity=0.92;","scene.backgroundIntensity=0.62;"),
("scene.fog=new THREE.FogExp2(0xe8b183,0.00040);","scene.fog=new THREE.FogExp2(0xe8b183,0.00026);"),
("bloomPass=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),0.38,0.55,0.86);",
 "bloomPass=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),0.26,0.5,0.92);"),
("renderer.toneMappingExposure=1.10;","renderer.toneMappingExposure=1.02;"),
# hide screens in poses
("pose:async(name)=>{ const prevMode=mode; mode='pose';",
 "pose:async(name)=>{ mode='pose'; showScreen(null); camYawSmooth=null; camPosSmooth=null;"),
# correct player grid slot
("const s=((START_LINE_S-16)%track.length+track.length)%track.length;\n  placeAtS(rec,s,2.6,0);",
 "const s=((START_LINE_S-33)%track.length+track.length)%track.length;\n  placeAtS(rec,s,2.6,0);"),
])

# world fixes: boulder offsets, water colours, palm fronds, noisy canopy
sub('src/world.js', [
# boulder Z4 placement further out
("const sc=0.8+rng()*2.2; pts.push({x:p.x,z:p.z,y:track.terrainHeight(p.x,p.z),sc,ry:rng()*6.28,rigid:sc>1.5}); }",
 "const sc=0.8+rng()*2.2; pts.push({x:p.x,z:p.z,y:track.terrainHeight(p.x,p.z),sc,ry:rng()*6.28,rigid:sc>1.5}); }"),
("const side=rng()<0.5?-1:1; const p=smp.pos.clone().addScaledVector(smp.left,side*(smp.width/2+6+rng()*40));",
 "const side=rng()<0.5?-1:1; const p=smp.pos.clone().addScaledVector(smp.left,side*(smp.width/2+8+rng()*40));"),
# water deep/shallow richer colours
("vec3 deep=mix(vec3(0.015,0.09,0.16),vec3(0.004,0.02,0.05),uNight);",
 "vec3 deep=mix(vec3(0.008,0.055,0.11),vec3(0.004,0.02,0.05),uNight);"),
("vec3 shalC=mix(vec3(0.10,0.42,0.45),vec3(0.01,0.06,0.10),uNight);",
 "vec3 shalC=mix(vec3(0.05,0.30,0.34),vec3(0.01,0.06,0.10),uNight);"),
# palm fronds: build along +X drooping
("""      const frondGeo=new THREE.ConeGeometry(0.42,3.4,6); frondGeo.scale(1,1,0.35); frondGeo.translate(0,1.7,0); frondGeo.rotateX(Math.PI/2.25);
      // cone now points roughly outward/down from origin""",
 """      const frondGeo=new THREE.ConeGeometry(0.38,3.6,6); frondGeo.scale(1,1,0.32); frondGeo.translate(0,1.8,0); frondGeo.rotateZ(-Math.PI/2.15); frondGeo.rotateZ(-0.38);
      // cone axis along +X, drooping tip"""),
("for(let k=0;k<8;k++){ const a=k/8*Math.PI*2+t.ry; setInst(fronds,idx++,t.x,topY,t.z,-a,0,t.sc,t.sc,t.sc); }",
 "for(let k=0;k<9;k++){ const a=k/9*Math.PI*2+t.ry; setInst(fronds,idx++,t.x,topY,t.z,-a,0,t.sc*1.15,t.sc*1.15,t.sc*1.15); }"),
("const fronds=new THREE.InstancedMesh(frondGeo,palmMat,list.length*8);",
 "const fronds=new THREE.InstancedMesh(frondGeo,palmMat,list.length*9);"),
# noisy canopy geometry helper usage: pine/olive icosahedron detail1 displaced
("function buildFlora(track,group,mats,rng){",
 """function noisyIco(rng,jit=0.16){
  const g=new THREE.IcosahedronGeometry(1,1); const p=g.attributes.position; const v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); const s=1+(Math.sin(v.x*12.9+v.y*7.7+v.z*9.3)*0.5+ (rng()-0.5))*jit; v.multiplyScalar(s); p.setXYZ(i,v.x,v.y,v.z); }
  g.computeVertexNormals(); return g;
}
function buildFlora(track,group,mats,rng){"""),
])
# replace canopy geos (two occurrences of IcosahedronGeometry(1,1) in flora pine/olive blocks)
p=pathlib.Path('src/world.js'); s=p.read_text()
s=s.replace("const list=placements.pine; const geo=new THREE.IcosahedronGeometry(1,1);","const list=placements.pine; const geo=noisyIco(rng,0.22);")
s=s.replace("const list=placements.olive; const geo=new THREE.IcosahedronGeometry(1,1);","const list=placements.olive; const geo=noisyIco(rng,0.20);")
s=s.replace("const N=750; const geo=new THREE.IcosahedronGeometry(1,1);","const N=750; const geo=noisyIco(rng,0.24);")
# pine canopy less disc-like: raise centre sphere, reduce radius
s=s.replace("setInst(im,idx++,px,top+(k===0?0.5:-0.3)*t.sc,pz,t.ry+k,0, (k===0?3.4:2.4)*t.sc,0.75*t.sc,(k===0?3.4:2.4)*t.sc);",
            "setInst(im,idx++,px,top+(k===0?0.9:-0.1)*t.sc,pz,t.ry+k,0, (k===0?3.0:2.2)*t.sc,1.15*t.sc,(k===0?3.0:2.2)*t.sc);")
p.write_text(s)
print('done')
