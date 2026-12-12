function mapStats(tex){
 if(!tex)return null
 const img=tex.image,src=img.currentSrc||img.src
 return {name:tex.name,path:src?new URL(src).pathname:'',width:img.width,height:img.height,anisotropy:tex.anisotropy,
   file:!!src&&img instanceof HTMLImageElement&&new URL(src).origin===location.origin&&!tex.isDataTexture&&!tex.isCanvasTexture}
}
export function audit(g){
 const {pipe,w,gpu}=g,gl=gpu.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info'),mats=new Map(),geometries=new Set()
 const flora={},invalid=[],emissions=[],types={},zones={}
 let objects=0,meshes=0,drawn=0,triangles=0
 pipe.scene.traverse(o=>{
    objects++
    if(o.isMesh){
      meshes++
      const m=o.material,geo=o.geometry
      if(!geometries.has(geo)){
        geometries.add(geo)
        const v=geo.attributes.position
        let bad=false
        for(let i=0;i<v.array.length;i++)if(!Number.isFinite(v.array[i])){bad=true;break}
        if(bad)invalid.push(o.name)
      }
      triangles+=(geo.index?.count||geo.attributes.position.count)*(o.count||1)/3
      if(m.isMeshStandardMaterial&&!mats.has(m.name)&&m.name!=='Solar glass'){
        mats.set(m.name,{name:m.name,albedo:mapStats(m.map),normal:mapStats(m.normalMap),rough:mapStats(m.roughnessMap),alpha:mapStats(m.alphaMap),source:m.userData.source})
      }else if(m.isMeshBasicMaterial&&!emissions.includes(m.name))emissions.push(m.name)
      if(o.isInstancedMesh&&o.userData.stratum){
         const {species,stratum,zone}=o.userData
         if(m.userData.transmission){
           flora[species]??={count:0,z4:0,stratum,alpha:mapStats(m.alphaMap),material:m.name}
           flora[species].count+=o.count
           if(zone===4)flora[species].z4+=o.count
         }
      }
    }
 })
 pipe.scene.traverseVisible(o=>{if(o.isMesh)drawn++})
 for(let p of w.buildings)types[p.archetype]=(types[p.archetype]||0)+1
 for(let p of w.props){const zone=w.r.zone(p.s);zones[zone]=(zones[zone]||0)+1}
 const high=pipe.screen,pass=high.passes,light=pipe.csm.lights
 const pg=gpu.info.programs||[]
 let shaders=new Set()
 // Probe the linked programs in this WebGL context. Avoid inferring a
 // shader feature just because the engine happens to support it.
 for(let p of pg)if(p.program){
   for(let handle of gl.getAttachedShaders(p.program)||[]){
      const text=gl.getShaderSource(handle)
      for(let [feature,word] of Object.entries({cliff:'triTex(',translucency:'back*transmission',ao:'float occ=',tone:'ACESFilmicToneMapping( color',blur:'float blur=',waves:'float surfDepth=',csm:'USE_CSM',bloom:'bloom.rgb*mix',wind:'bendPhase='})){
        if(text?.includes(word))shaders.add(feature)
      }
   }
 }
 const order=pipe.scene.getObjectByName('Borgo')
 return {world:pipe.validation,renderer:{gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),api:gl.getParameter(gl.VERSION),browser:navigator.userAgent,cpuThreads:navigator.hardwareConcurrency,objects,meshes,drawn,uniqueGeometry:geometries.size,invalid,totalSceneTrianglesIncludingLod:triangles,render:{...gpu.info.render},memory:{...gpu.info.memory},programs:pg.length},
   cars:g.carStats(),track:{length:w.r.length,zones:w.r.zones,climb:w.r.pose(w.r.z3).y-w.r.pose(w.r.z2).y,bridge:w.r.span,props:zones,checkpointCount:w.gates.length},
   lighting:{spotlights:pipe.nightRig.spots.map(o=>({name:o.name,intensity:o.intensity,isSpot:o.isSpotLight})),streetlamps:pipe.lamps.length,clampedEnv:pipe.lib.env.map(x=>({hdr:x.name,w:x.image.width,h:x.image.height}))},
   high:{active:!pipe.low,compiled:[...shaders],renderSteps:pass.map((m,i)=>({name:m.name,draws:high.draws[i]})),ssaoResolution:[high.a.width,high.a.height],target:[high.beauty.width,high.beauty.height],samples:high.beauty.samples,filter:gpu.shadowMap.type,csm:light.map(l=>({active:l.castShadow&&!!l.shadow.map,size:[l.shadow.map?.width,l.shadow.map?.height]})),splits:pipe.csm.breaks.map(x=>x*pipe.csm.maxFar),toneMapping:gpu.toneMapping,roadAnisotropy:pipe.roadMat.map.anisotropy,depth:high.beauty.depthTexture.isDepthTexture,normalProjection:pipe.landMat.userData.cladding},
   village:{units:order.userData.count,types,tiers:w.buildings.reduce((a,b)=>(a[b.tier]=(a[b.tier]||0)+1,a),{}),tower:pipe.tower.id,square:pipe.square},
   flora,materials:[...mats.values()],emissions,audio:g.audio.stats()}
}
