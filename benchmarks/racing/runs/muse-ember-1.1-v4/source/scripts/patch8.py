import pathlib
def sub(path,pairs):
    p=pathlib.Path(path); s=p.read_text()
    for a,b in pairs:
        if a not in s: print('MISS',path,a[:80])
        s=s.replace(a,b)
    p.write_text(s)

sub('src/cars.js',[
("const dashY=0.84;","const dashY=0.78;"),
("wheelPivot.position.set(0.37,0.97,0.50);","wheelPivot.position.set(0.37,0.92,0.50);"),
("col.position.set(0.37,0.90,0.59);","col.position.set(0.37,0.86,0.59);"),
("cluster.position.set(0.37,0.95,0.58);","cluster.position.set(0.37,0.92,0.58);"),
("beamMat.opacity=on?0.045:0;","beamMat.opacity=on?0.025:0;"),
])
sub('src/main.js',[
("const eyeLocal=new THREE.Vector3(0.37,1.04,0.12);","const eyeLocal=new THREE.Vector3(0.37,1.09,0.04);"),
("""      const candA=smp.pos.clone().addScaledVector(smp.left,24).addScaledVector(smp.tan,-9);
      const candB=smp.pos.clone().addScaledVector(smp.left,-24).addScaledVector(smp.tan,-9);
      const pos=(track.terrainHeight(candA.x,candA.z)<track.terrainHeight(candB.x,candB.z))?candA:candB;
      pos.y=track.terrainHeight(pos.x,pos.z)+2.4;
      const look=smp.pos.clone().addScaledVector(smp.tan,4); look.y-=4.5; setCam(pos,look,54); break; }""",
 """      const pos=smp.pos.clone().addScaledVector(smp.left,13).addScaledVector(smp.tan,-27);
      pos.y=smp.pos.y+1.4;
      const look=smp.pos.clone().addScaledVector(smp.tan,9); look.y-=6.0; setCam(pos,look,54); break; }"""),
])
# soft radial lamp pools
sub('src/world.js',[
("""    const poolMat=new THREE.MeshBasicMaterial({color:0xffb45e,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});""",
 """    const poolCanvas=document.createElement('canvas'); poolCanvas.width=poolCanvas.height=128;
    { const g2=poolCanvas.getContext('2d'); const gr=g2.createRadialGradient(64,64,4,64,64,62);
      gr.addColorStop(0,'rgba(255,255,255,0.9)'); gr.addColorStop(0.55,'rgba(255,255,255,0.35)'); gr.addColorStop(1,'rgba(255,255,255,0)');
      g2.fillStyle=gr; g2.fillRect(0,0,128,128); }
    const poolTex=new THREE.CanvasTexture(poolCanvas);
    const poolMat=new THREE.MeshBasicMaterial({color:0xffb45e,map:poolTex,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});"""),
])
print('done')
