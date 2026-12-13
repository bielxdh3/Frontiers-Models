import {pilot} from './pilot.mjs'
import {clamp,mix,smooth} from '../src/route.js'
export function robot(race,contact=true){
  let c=race.me
  let lane=0,x=c.odo
  if(x<85)lane=mix(2.35,0,smooth(21,85,x))
  if(contact&&x>221&&x<318)lane=-7.43*smooth(221,255,x)*(1.-smooth(276,318,x))
  let input=pilot(race.w,c,lane,.965)
  input.boost=x>51&&x<167||x>1280&&x<1360||x>3085&&x<3215
  if(input.boost)input.throttle=1
  return input
}
