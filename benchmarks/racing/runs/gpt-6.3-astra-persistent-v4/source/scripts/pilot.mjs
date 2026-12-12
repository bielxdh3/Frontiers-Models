import {angle,clamp} from '../src/route.js'
import {axisFor} from '../src/drive.js'
// Steering robot for the handling test. Applies only ordinary pedals and wheel.
export function pilot(world,c,offset=0,pace=1){
  const r=world.r,v=Math.max(0,c.v),look=6+v*.37
  const target=r.pose(c.s+look,offset)
  const bearing=angle(Math.atan2(target.x-c.x,c.z-target.z)-c.h)
  const yaw=Math.atan((c.m.front+c.m.rear)*2*Math.sin(bearing)/look)
  const steer=yaw*(1.03+v*v*.00011)+.042*bearing
  let vmax=42
  for(let a=0;a<140;a+=3){
    const k=Math.abs(r.at(Math.round((c.s+a)/r.ds)).k)
    const ceiling=Math.max(21.61,Math.sqrt(9.54/Math.max(.0001,k)))
    vmax=Math.min(vmax,Math.sqrt(ceiling**2+2*7*Math.max(0,a-v*.39)))
  }
  const error=vmax*pace-v
  return {throttle:clamp(.48+error*.55),brake:clamp(-error*.56),axis:axisFor(steer,v),boost:false}
}
