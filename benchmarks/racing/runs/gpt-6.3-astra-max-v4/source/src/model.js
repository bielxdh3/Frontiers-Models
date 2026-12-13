import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {V} from './render.js';
export function add(o,p,x=0,y=0,z=0){o.position.set(x,y,z);p.add(o);return o}
export const group=(p,...a)=>add(new T.Group(),p,...a);
export function mesh(p,m,g,...a){let obj=add(new T.Mesh(g,m),p,...a);obj.castShadow=!m.transparent;obj.receiveShadow=true;return obj}
export function box(o,m,x,y,z,w,h,l,b=0){
 return mesh(o,m,b?new RoundedBoxGeometry(w,h,l,1,b):new T.BoxGeometry(w,h,l),x,y,z)
}
export function rod(p,m,a,b,r,r2=r,n=8){
 let A=V(...a),B=V(...b),u=B.clone().sub(A),g=new T.CylinderGeometry(r2,r,u.length(),n);
 let o=mesh(p,m,g,...A.lerp(B,.5).toArray());o.quaternion.setFromUnitVectors(V(0,1,0),u.normalize());return o
}
export function patch(p,m,rows){
 let vertices=[],uv=[],indices=[],n=rows[0].length;
 rows.forEach((row,j)=>row.forEach((a,i)=>{
  let k=j*n+i;vertices.push(...a);uv.push(i/(n-1),j/(rows.length-1));
  if(i<n-1&&j<rows.length-1)indices.push(k,k+1,k+n,k+1,k+1+n,k+n)
 }));
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();return mesh(p,m,g)
}
export function batch(parent){
 const sets=new Map();parent.updateWorldMatrix(true,true);
 const inv=parent.matrixWorld.clone().invert();
 parent.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
  for(let name of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(name))g.deleteAttribute(name);
  g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
  if(!sets.has(o.material))sets.set(o.material,[]);sets.get(o.material).push(g)
 });
 parent.clear();
 for(let [mat,geos] of sets){let g=mergeGeometries(geos);mesh(parent,mat,g);for(let a of geos)a.dispose()}
 return parent
}
