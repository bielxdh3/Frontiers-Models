import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const V=(x,y,z)=>new T.Vector3(x,y,z)
export const add=(parent,child,name,x=0,y=0,z=0)=>{
  child.name=name;parent.add(child);child.position.set(x,y,z);return child
}
export const group=(parent,name,x,y,z)=>add(parent,new T.Group(),name,x,y,z)
export const geometry=(parent,geo,mat,name,x=0,y=0,z=0)=>{
  const obj=add(parent,new T.Mesh(geo,mat),name,x,y,z)
  obj.castShadow=!mat.transparent&&mat.isMeshStandardMaterial===true
  obj.receiveShadow=mat.isMeshStandardMaterial===true
  return obj
}
// A patch in parametric coordinates. Orientation can be flipped for the
// opposite side of a symmetrical part without negative-scale transforms.
export function surface(n,m,fn,reverse=false){
 const verts=[],idx=[],uv=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/m
   let [x,y,z,s=u,t=v]=fn(u,v,i,j)
   verts.push(x,y,z);uv.push(s,t)
   if(i&&j){
     let c=j*(n+1)+i,b=c-n-1,a=b-1,d=c-1
     if(!reverse)idx.push(a,b,c,a,c,d)
     else idx.push(a,c,b,a,d,c)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
export function tube(points,r=.01,sides=6,segments=points.length*2,closed=false){
  const path=new T.CatmullRomCurve3(points.map(p=>V(...p)),closed)
  return new T.TubeGeometry(path,segments,r,sides,closed)
}
const up=V(0,1,0)
export function bar(a,b,r=.01,r2=r,sides=8){
  const p=V(...a),q=V(...b),v=q.clone().sub(p),middle=p.addScaledVector(v,.5)
  return new T.CylinderGeometry(r2,r,v.length(),sides).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize())).translate(...middle.toArray())
}
export function brick(x,y,z,w,h,d,r=0,rot=null,detail=1){
  const g=r?new RoundedBoxGeometry(w,h,d,detail,r):new T.BoxGeometry(w,h,d)
  if(rot)g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rot)))
  return g.translate(x,y,z)
}
export function ellipsoid(x,y,z,w,h,d,segs=16){
  return new T.SphereGeometry(1,segs,Math.max(6,Math.floor(segs*.625))).scale(w,h,d).translate(x,y,z)
}
export function join(parts){
  if(parts.length===1)return parts[0]
  let indexed=parts.every(p=>p.index)
  return mergeGeometries(indexed?parts:parts.map(p=>p.index?p.toNonIndexed():p),false)
}
export class Batch{
  constructor(){this.parts=new Map()}
  push(m,...geo){if(!this.parts.has(m))this.parts.set(m,[]);this.parts.get(m).push(...geo);return this}
  box(m,...args){return this.push(m,brick(...args))}
  ball(m,...args){return this.push(m,ellipsoid(...args))}
  tube(m,...args){return this.push(m,tube(...args))}
  beam(m,...args){return this.push(m,bar(...args))}
  patch(m,...args){return this.push(m,surface(...args))}
  build(parent,name){
    for(let [mat,parts] of this.parts){
      const g=join(parts);g.computeBoundingSphere()
      geometry(parent,g,mat,name+' · '+mat.name)
    }
    this.parts.clear()
    return parent
  }
}
export function shade(mat,shader,key){
 const orig=mat.onBeforeCompile,cache=mat.customProgramCacheKey()
 mat.onBeforeCompile=function(s,r){orig.call(this,s,r);shader(s)}
 mat.customProgramCacheKey=()=>cache+':'+key
 return mat
}
export function named(name,mat){mat.name=name;return mat}
export function flat(name,color,power=1,opts={}){return named(name,new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),...opts}))}
export function disposeTree(root){
 const materials=new Set(),geos=new Set()
 root.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)materials.add(o.material)})
 for(let g of geos)g.dispose()
 for(let m of materials)m.dispose()
}
