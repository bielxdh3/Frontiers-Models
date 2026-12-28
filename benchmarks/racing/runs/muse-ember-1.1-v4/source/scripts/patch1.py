import pathlib
p=pathlib.Path('src/game.js'); s=p.read_text()
if 'wheelbaseLen||' not in s:
    s=s.replace('spec.wheelbaseLen','(spec.wheelbaseLen||(spec.frontAxle-spec.rearAxle))')
    p.write_text(s)
p=pathlib.Path('src/main.js'); s=p.read_text()
s=s.replace('function collideAll(dt){','function collideAll(dt,statics=true){')
s=s.replace("  // buildings OBB + church + rigid obstacles + guardrail\n  const buildings=","  // buildings OBB + church + rigid obstacles + guardrail\n  if(!statics) return;\n  const buildings=")
s=s.replace('      collideAll(sdt);','      collideAll(sdt,false);')
s=s.replace("    if(mode==='racing') raceLogic(simDt);","    collideAll(sdt,true);\n    if(mode==='racing') raceLogic(simDt);")
old="""    if(world.group.userData.lampPoolMat) world.group.userData.lampPoolMat.opacity=night?0.20:0;
  }"""
new="""    if(world.group.userData.lampPoolMat) world.group.userData.lampPoolMat.opacity=night?0.20:0;
    for(const fm of (world.group.userData.foliageMats||[])){ fm.emissive.set(night?0x0a1408:0x59471e); fm.emissiveIntensity=night?0.25:0.55; }
  }"""
if old in s: s=s.replace(old,new)
p.write_text(s)
print('ok')
