// Positions in km, velocities in km/s, masses as GM in km³/s².
export const PI = Math.PI, TAU = 2 * PI, DEG = PI / 180
export const G = 6.67430e-20, AU = 149597870.7, DAY = 86400
export const X = [1,0,0], Y = [0,1,0], Z = [0,0,1], O = [0,0,0]
export const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const mul = (a,t) => [a[0]*t,a[1]*t,a[2]*t]
export const mad = (a,b,t) => [a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t]
export const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const len = a => Math.sqrt(dot(a,a))
export const dist = (a,b) => len(sub(a,b))
export const unit = (a,fallback=X) => len(a)>1e-13 ? mul(a,1/len(a)) : [...fallback]
export const clamp = (x,lo=0,hi=1) => Math.min(Math.max(x,lo),hi)
export const mix = (a,b,t) => a+(b-a)*t
export const lerp = (a,b,t) => mad(a,sub(b,a),t)
export const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const approach = (a,b,d) => mix(a,b,1-Math.exp(-d))
export function rotate(v,n,t) {
  const c=Math.cos(t), s=Math.sin(t)
  return mad(mad(mul(v,c),cross(n,v),s),n,(1-c)*dot(n,v))
}
export function slerp(a,b,t){
  let ax=cross(a,b), theta=Math.atan2(len(ax),dot(a,b))
  if(len(ax)<1e-8)ax=cross(a,Math.abs(a[1])<.9?Y:X)
  return rotate(a,unit(ax),theta*t)
}
export function random(seed=9386){
  let x=seed|0
  return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}
}
export function ball(rnd){
  const y=rnd()*2-1, a=rnd()*TAU, d=Math.sqrt(1-y*y)
  return [d*Math.cos(a),y,d*Math.sin(a)]
}

// Incoming two-body conic. Energy sets the starting speed and specific
// angular momentum sets the tangential component, including parabolic shots.
export function approachState(mu,contact,range,impact,angle,radial=X,side=Y){
  const vt=impact*contact*Math.sin(angle)/range
  const v2=impact*impact+2*mu*(1/range-1/contact)
  if(v2<vt*vt-1e-7)throw new RangeError('Start is outside the requested orbit')
  return {p:mul(radial,range),v:mad(mul(radial,-Math.sqrt(Math.max(v2-vt*vt,0))),side,vt)}
}

export function escapeSpeed(a,b) {return Math.sqrt(2*(a.mu+b.mu)/(a.r+b.r))}