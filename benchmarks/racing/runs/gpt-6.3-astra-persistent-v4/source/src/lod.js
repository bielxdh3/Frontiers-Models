import * as T from 'three'
import {group,geometry,join} from './kit.js'
// Use smaller wheel meshes when a full diameter projects to a few dozen
// pixels. Hubs, orientation and spinning axles are shared with LOD0.
function rollingProxy(car){
 const {k,m}=car
 const tire=new T.LatheGeometry([
   [.243,-.112],[m.radius-.048,-.124],[m.radius,-.092],[m.radius,.092],
   [m.radius-.033,.124],[.254,.121],[.249,.107]].map(([r,x])=>new T.Vector2(r,x)),24).rotateZ(-Math.PI/2)
 const rim=[new T.TorusGeometry(.248,.017,4,24).rotateY(Math.PI/2).translate(.117,0,0),new T.CylinderGeometry(.054,.059,.054,12).rotateZ(Math.PI/2).translate(.113,0,0)]
 for(let j=0;j<10;j++)rim.push(new T.BoxGeometry(.019,.226,.023).translate(.117,.138,0).rotateX(j*Math.PI/5))
 const disc=new T.CylinderGeometry(.225,.225,.04,16).rotateZ(Math.PI/2).translate(.048,0,0)
 const spokes=join(rim)
 for(let {hub,spindle} of car.hubs){
   const simplified=group(spindle,'Wheel at distance')
   geometry(simplified,tire,k.rubber,'Sidewall')
   geometry(simplified,disc,k.shadow,'Brake')
   geometry(simplified,spokes,k.rim,'Forging')
   simplified.scale.x=Math.sign(hub.position.x);simplified.visible=false
 }
}
function shellProxy(car){
 const {body,cab,k}=car
 let near=group(body,'Coachwork LOD0'),far=group(body,'Coachwork LOD1')
 for(let child of body.children.slice())if(child.isMesh)near.add(child)
 // Preserve the original panels, apertures and lighting silhouettes.
 const include=new Set([k.paint,k.stripe,k.glass,k.tail,k.stop,k.head,k.day,k.trim,k.shadow])
 let combined=new Map()
 for(let o of near.children){
    if(!include.has(o.material))continue
    if(!combined.has(o.material))combined.set(o.material,[])
    combined.get(o.material).push(o.geometry)
 }
 for(let [mat,parts] of combined)geometry(far,join(parts),mat,'Distant '+mat.name)
 for(let part of cab.body.children){
   if(part.isMesh&&part.material===k.hide)geometry(far,part.geometry,k.hide,'Cabin silhouette')
 }
 far.visible=false
 return {near,far}
}
export function vehicleDetail(car,player){
 if(!car.detail){
   rollingProxy(car)
   car.detail=shellProxy(car)
   car.root.traverse(o=>{
     if(!o.isMesh)return
     let m=o.material,k=car.k
     o.castShadow=(m===k.paint||m===k.rubber||m===k.hide&&o.parent===car.cab.body)
     o.userData.lodOnly=o.parent===car.detail.far||o.parent.name==='Wheel at distance'
   })
 }
 car.player=player
}
export function carDistance(car,distance,low,cockpit){
 const {detail,cab}=car
 if(!detail)return
 const far=distance>(low?18:25)&&!car.player
 detail.near.visible=!far;detail.far.visible=far
 cab.body.visible=!far
 cab.steering.parent.visible=cockpit||distance<8.75
 cab.driverGroup.visible=!cockpit
 for(let {hub,spindle} of car.hubs){
   const reduced=distance>(low?10:15)&&!car.player
   spindle.children[0].visible=!reduced
   spindle.children[1].visible=reduced
   hub.children[1].visible=!reduced
 }
}
export function prepareScene(pipe){
 const list=[]
 for(const parent of pipe.scene.children){
   if(!parent.isGroup||parent.name.startsWith('Chassis')||parent.name==='Night illumination')continue
   parent.traverse(o=>{
     if(!o.isMesh)return
     let a=parent.name,b=o.name
     if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
     const bounds=o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere
     if(!bounds)return
     let [hi,lo,cast]=[478,326,176]
     if(a==='Heightfield'){hi=1340;lo=931;cast=203}
     if(a==='Pavement'){hi=920;lo=684;cast=0}
     if(a==='Intertidal rock pools'){hi=367;lo=232;cast=133}
     if(a==='Borgo'){
       const street=b.includes('street'),fitting=b.includes('fitting')
       if(fitting||b.includes('furniture'))[hi,lo,cast]=[120,92,47]
       else if(b.includes('Ward')){
         if(b.includes('Shutters')||b.includes('Window surrounds'))[hi,lo,cast]=[street?218:163,143,86]
         else [hi,lo,cast]=[457,321,177]
       }
     }
     if(a==='Festa della costa')[hi,lo,cast]=[163,114,74]
     if(a==='Capo alto'||a==='Waterfront'||a==='Descent'){
       [hi,lo,cast]=b.includes('Scree')?[322,254,139]:b.includes('Viaduct')?[650,493,218]:[381,246,143]
     }
     if(o.userData.stratum){
       const stratum=o.userData.stratum
       if(stratum==='canopy')[hi,lo,cast]=[364,238,164]
       if(stratum==='shrub')[hi,lo,cast]=[139,93,74]
       if(stratum==='cover')[hi,lo,cast]=[78,57,0]
       if(o.userData.farFlora)lo*=.7
     }
     list.push({o,hi,lo,cast:o.castShadow?cast:0,c:bounds.center,r:bounds.radius})
   })
 }
 pipe.spatial=list
}
export function cull(pipe,camera){
 if(!pipe.spatial)return
 const p=camera.position,low=pipe.low,all=camera.isOrthographicCamera
 for(let i=0;i<pipe.spatial.length;i++){
    let {o,c,r,hi,lo,cast}=pipe.spatial[i]
    const d=Math.max(0,Math.sqrt((p.x-c.x)**2+(p.z-c.z)**2+(p.y-c.y)**2)-r)
    o.visible=all||d<(low?lo:hi)
    o.castShadow=cast>0&&!all&&d<cast*(low?.61:1)
 }
}
