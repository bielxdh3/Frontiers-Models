import * as T from 'three'
export function geometry(sheet){
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(sheet.xyz,3))
  g.setAttribute('data',new T.BufferAttribute(sheet.attr,4))
  g.setIndex(new T.BufferAttribute(sheet.index,1))
  g.computeVertexNormals()
  return g
}
export function overview(w){
  const b=w.terrain.box,z=(b.z0+b.z1)*.5,x=(b.x0+b.x1)*.5
  const height=(b.x1-b.x0)*.582,width=height*16/9
  const c=new T.OrthographicCamera(-width,width,height,-height,1,2000)
  c.position.set(x,1050,z);c.up.set(-1,0,0);c.lookAt(x,0,z)
  return c
}
export function positionCam(camera,cam){
  camera.position.set(cam.x,cam.y,cam.z)
  camera.lookAt(cam.tx,cam.ty,cam.tz)
  if(camera.fov!==cam.fov){camera.fov=cam.fov;camera.updateProjectionMatrix()}
}
