import * as T from 'three';
import {clamp} from './track.js';
const {sin,cos,max}=Math;
export function overhead(camera,t){
 const {rows}=t,x=rows.map(r=>r.x),z=rows.map(r=>r.z);
 let cx=(Math.max(...x)+Math.min(...x))/2,cz=(Math.min(...z)+Math.max(...z))/2;
 camera.position.set(cx,1030,cz);camera.up.set(0,0,-1);camera.lookAt(cx,0,cz);camera.fov=60;camera.far=2200;camera.updateProjectionMatrix()
}
export function chase(camera,c,t,delta,snap=false){
 const h=c.h-c.yaw*.16,forward=new T.Vector3(sin(h),c.grade,-cos(h));
 let target=new T.Vector3(c.x,c.y+1.88,c.z),pull=6.1;
 for(let d=.4;d<=6.2;d+=.35){
  const p=t.nearest(c.x-d*forward.x,c.z-d*forward.z,c.s-d);
  if(Math.abs(p.d)>p.w+1.15){pull=d-.3;break}
 }
 camera.userData.arm=snap?pull:Math.min(pull,(camera.userData.arm??pull)+delta*4);
 let dest=target.clone().addScaledVector(forward,-camera.userData.arm);
 camera.up.set(0,1,0);camera.position.lerp(dest,snap||camera.position.distanceToSquared(dest)>36||!delta?1:1-Math.exp(-delta*23));
 let floor=t.ray(camera.position.x,camera.position.z,c.s-6);
 if(Number.isFinite(floor))camera.position.y=max(camera.position.y,floor+.46);
 camera.lookAt(target.addScaledVector(forward,14).add(new T.Vector3(0,-3.4,0)));
 camera.fov=60+clamp(c.v*.24,0,11)+(c.boost?4:0);camera.updateProjectionMatrix()
}
