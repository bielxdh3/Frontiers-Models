import pathlib
def sub(path,pairs):
    p=pathlib.Path(path); s=p.read_text()
    for a,b in pairs:
        if a not in s: print('MISS',path,a[:80])
        s=s.replace(a,b)
    p.write_text(s)

sub('src/cars.js',[
("const dashY=0.78;","const dashY=0.74;"),
("return box(thick,len,thick*1.6,paintMat,x,(y1+y2)/2,(z1+z2)/2, Math.atan2(z2-z1,y2-y1),0,0);",
 "return box(thick,len,thick*1.25,paintMat,x,(y1+y2)/2,(z1+z2)/2, Math.atan2(z2-z1,y2-y1),0,0);"),
("g.add(pillar(x,shieldBaseZ,belt,roofFrontZ,roofY,0.09));","g.add(pillar(x,shieldBaseZ,belt,roofFrontZ,roofY,0.06));"),
("g.add(pillar(x,rearBaseZ,belt,roofRearZ,roofY, isGT?0.20:0.13));","g.add(pillar(x,rearBaseZ,belt,roofRearZ,roofY, isGT?0.15:0.10));"),
])

sub('src/world.js',[
# foundations reach the lowest footprint corner
("buildings.push({pos:new THREE.Vector3(centre.x,gy,centre.z),gyRaw,basis,xAxis,frontDir,w,h,d,arch,floors,row,s,side});",
 """{ let gyMin=Infinity;
    for(const cx of [-0.5,0.5]) for(const cz of [-0.5,0.5]){
      const cp=centre.clone().addScaledVector(xAxis,cx*w).addScaledVector(frontDir,cz*d);
      gyMin=Math.min(gyMin,track.terrainHeight(cp.x,cp.z)); }
    buildings.push({pos:new THREE.Vector3(centre.x,gy,centre.z),gyRaw,gyMin,basis,xAxis,frontDir,w,h,d,arch,floors,row,s,side}); }"""),
("buildings.forEach((b,i)=>{ const baseY=(b.gyRaw!==undefined?b.gyRaw:b.pos.y)-1.3;",
 "buildings.forEach((b,i)=>{ const baseY=(b.gyMin!==undefined?b.gyMin:(b.gyRaw!==undefined?b.gyRaw:b.pos.y))-1.4;"),
# guardrail posts buried into slope
("const postGeo=new THREE.BoxGeometry(0.12,0.85,0.12); postGeo.translate(0,0.42,0);",
 "const postGeo=new THREE.BoxGeometry(0.12,1.7,0.12); postGeo.translate(0,0.38,0);"),
# foam at the actual waterline
("for(const latOff of [38,44]){","for(const latOff of [31,37]){"),
("lat0:seaSign*(latOff-1.6),lat1:seaSign*(latOff+1.6),terrainFollow:true,groundSink:0.12",
 "lat0:seaSign*(latOff-1.6),lat1:seaSign*(latOff+1.6),terrainFollow:true,groundSink:0.17"),
# darker sea
("vec3 shalC=mix(vec3(0.012,0.105,0.135),vec3(0.01,0.06,0.10),uNight);",
 "vec3 shalC=mix(vec3(0.006,0.052,0.072),vec3(0.01,0.06,0.10),uNight);"),
("col+=vec3(0.5,0.65,0.8)*fres*0.11*(1.0-uNight*0.55);",
 "col+=vec3(0.5,0.65,0.8)*fres*0.06*(1.0-uNight*0.55);"),
])

sub('src/main.js',[
# S15: clearer pose spot + visibly turned wheel
("""    case 's15-cockpit': {
      camMode='cockpit';
      placeAtS(player,z2+190,1.4,24,0.8);
      poseCam=null; break; }""",
 """    case 's15-cockpit': {
      camMode='cockpit';
      placeAtS(player,z2+560,1.2,24,0.35);
      poseCam=null; break; }"""),
# S7: chase-style on-bridge view showing deck, parapets, piers and gorge sides
("""      const pos=smp.pos.clone().addScaledVector(smp.left,13).addScaledVector(smp.tan,-27);
      pos.y=smp.pos.y+1.4;
      const look=smp.pos.clone().addScaledVector(smp.tan,9); look.y-=6.0; setCam(pos,look,54); break; }""",
 """      const pos=smp.pos.clone().addScaledVector(smp.left,7.5).addScaledVector(smp.tan,-15);
      pos.y=smp.pos.y+3.4;
      const look=smp.pos.clone().addScaledVector(smp.tan,14); look.y-=3.2; setCam(pos,look,56); break; }"""),
# S3: stand on wet sand at the waterline
("""      const pos=smp.pos.clone().addScaledVector(smp.left,seaSign*37); pos.y=Math.max(track.terrainHeight(pos.x,pos.z),0.1)+1.5;
      const lookS=track.sampleAt(345); const look=lookS.pos.clone().addScaledVector(lookS.left,seaSign*36); look.y=0.35; setCam(pos,look,58); break; }""",
 """      const pos=smp.pos.clone().addScaledVector(smp.left,seaSign*29); pos.y=Math.max(track.terrainHeight(pos.x,pos.z),0.15)+1.45;
      const lookS=track.sampleAt(345); const look=lookS.pos.clone().addScaledVector(lookS.left,seaSign*40); look.y=0.3; setCam(pos,look,58); break; }"""),
# S11: pick the flattest front-row building
("const b=(world.group.userData.buildingsDetailed||[]).find(x=>x.row===0);",
 """let b=null,bestScore=1e9;
      for(const cand of (world.group.userData.buildingsDetailed||[])){ if(cand.row!==0) continue;
        let mn=Infinity,mx=-Infinity;
        for(const cx of [-0.5,0.5]) for(const cz of [-0.5,0.5]){ const cp=cand.pos.clone().addScaledVector(cand.xAxis,cx*cand.w).addScaledVector(cand.frontDir,cz*cand.d);
          const hh=track.terrainHeight(cp.x,cp.z); mn=Math.min(mn,hh); mx=Math.max(mx,hh); }
        if(mx-mn<bestScore){ bestScore=mx-mn; b=cand; } }"""),
# S9: aim at the front wheel / road surface beside the car
("""      const st=player.state; const f=forwardVec(st.yaw), r=rightVec(st.yaw);
      const pos=st.pos.clone().addScaledVector(f,4.6).addScaledVector(r,-2.6); pos.y=st.pos.y+0.85;
      const look=st.pos.clone().addScaledVector(f,5.5); look.y=track.groundY(look.x,look.z)+0.15; setCam(pos,look,58); break; }""",
 """      const st=player.state; const f=forwardVec(st.yaw); const smp=track.sampleAt(st.progressS||60);
      const pos=st.pos.clone().addScaledVector(f,4.4).addScaledVector(smp.left,2.7); pos.y=st.pos.y+0.95;
      const look=st.pos.clone().addScaledVector(f,1.4).addScaledVector(smp.left,-0.7); look.y=st.pos.y+0.42; setCam(pos,look,56); break; }"""),
])
print('done')
