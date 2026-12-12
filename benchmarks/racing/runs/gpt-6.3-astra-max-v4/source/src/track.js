export const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)), mix=(a,b,f)=>a+(b-a)*f;
export const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const wrap=(x,n)=>(x%n+n)%n, angle=x=>wrap(x+Math.PI,2*Math.PI)-Math.PI;
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const {hypot,sin,cos,abs,floor}=Math;
export function circuit(data) {
 const pts=data.points,n=pts.length,raw=[],zones=[],bridges=[];
 function spline(t) {
  let k=floor(t),u=t-k,v=1-u;
  return pts[0].map((_,i)=>(v**3*pts[wrap(k-1,n)][i]+(4-6*u*u+3*u**3)*pts[k%n][i]+(4-6*v*v+3*v**3)*pts[(k+1)%n][i]+u**3*pts[(k+2)%n][i])/6)
 }
 let L=0;
 for(let i=0;i<=n*100;i++){
  let p=spline(1+i/100),last=raw.at(-1);
  if(last)L+=hypot(p[0]-last.p[0],p[1]-last.p[1],p[2]-last.p[2]);
  raw.push({s:L,p});
  if(data.zones.includes(1+i/100))zones.push(L);
  if(data.bridge.includes(1+i/100))bridges.push(L)
 }
 const N=Math.ceil(L/1.1),ds=L/N,rows=[];
 const zone=s=>{let u=wrap(s,L);return u<zones[1]?1:u<zones[2]?2:u<zones[3]?3:4};
 const bridge=s=>s>bridges[0]&&s<bridges[1];
 let k=0;
 for(let i=0;i<N;i++){
  const s=i*ds;
  while(raw[k+1].s<s)k++;
  const a=raw[k],b=raw[k+1], [x,y,z,w,bank]=a.p.map((v,j)=>mix(v,b.p[j],(s-a.s)/(b.s-a.s)));
  rows.push({s,x,y,z,w:w/2,b:Math.tan(bank*Math.PI/180),i,zone:zone(s)});
 }
 const row=i=>rows[wrap(i,N)];
 rows.forEach((r,i)=>{const a=row(i-1),b=row(i+1);r.h=Math.atan2(b.x-a.x,a.z-b.z);r.g=(b.y-a.y)/(2*ds)});
 const cuts=[-32,-26,-21,-17,-14,-12,-10,-8,-6,-4,-2,-1,0,1,2,4,6,8,10,12,14,17,21,26,32];
 const roadCuts=[-1,-.94,-.80,-.5,0,.5,.80,.94,1];
 // Each cross section is shared between the renderer and the vertical ray queries.
 function profile(r,d){
  const a=abs(d),t=r.w+a,s=r.s,side=Math.sign(d),v=r.y+r.b*t*side;
  const coast=smooth(L-170,L,s)+(1-smooth(zones[1]-35,zones[1]+85,s));
  const cliff=smooth(zones[1],zones[1]+75,s)*(1-smooth(zones[2]-80,zones[2]+10,s));
  const town=smooth(zones[2]-30,zones[2]+50,s)*(1-smooth(zones[3]-30,zones[3]+40,s));
  const span=smooth(bridges[0]-5,bridges[0]+12,s)*(1-smooth(bridges[1]-12,bridges[1]+5,s));
  const rough=.38*sin(.31*s+.34*t)+.53*sin(.135*s-.81*t)+1.44*cos(.053*s+t*.09);
  let hill=side<0?(.54+.19*cos(s*.027))*a: .21*a;
  let height=mix(v,r.y+hill+rough,smooth(1,15,a));
  height=mix(height,r.y+(side<0?1:-1)*Math.max(a-8,0)*.19+.12*sin(s*.081),town*smooth(1,8,a));
  height=mix(height,side<0?r.y+Math.max(0,a-2)*1.48+rough*1.7:mix(r.y,-1,smooth(.5,29,a))+rough*.55,cliff*smooth(.5,6,a));
  if(side>0)height=mix(height,mix(v,-2.6+.5*sin(s*.045),smooth(0,31+1.9*cos(s*.046),a)),coast);
  return mix(height,r.y-16+rough,span*smooth(0,3,a))
 }
 rows.forEach((r,i)=>{
  r.k=angle(row(i+3).h-row(i-3).h)/(6*ds);
  function pt(d,y){return {x:r.x+cos(r.h)*d,y,z:r.z+sin(r.h)*d,d}}
  r.road=roadCuts.map(u=>pt(u*r.w,r.y+r.b*r.w*u));
  r.left=cuts.slice(12).map(a=>pt(-r.w-a,profile(r,-a)));
  r.right=cuts.slice(12).map(a=>pt(r.w+a,a?profile(r,a):r.y+r.b*r.w));
  r.left[0]=r.road[0];r.right[0]=r.road.at(-1);
 });
 function at(s,d=0){
  const t=wrap(s,L)/ds,i=floor(t),a=row(i),b=row(i+1),u=t-i,h=a.h+angle(b.h-a.h)*u;
  return {s,x:mix(a.x,b.x,u)+cos(h)*d,y:mix(a.y,b.y,u)+mix(a.b,b.b,u)*d,z:mix(a.z,b.z,u)+sin(h)*d,h,w:mix(a.w,b.w,u),k:mix(a.k,b.k,u),b:mix(a.b,b.b,u),g:mix(a.g,b.g,u),i}
 }
 function nearest(x,z,hint){
  let best=Infinity,m=0;
  const center=hint===undefined?0:Math.round(hint/ds);
  const r=hint===undefined?N:15;
  for(let i=hint===undefined?0:-r;i<r;i++){
   const a=row(center+i),b=row(center+i+1),dx=b.x-a.x,dz=b.z-a.z;
   const u=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
   let dist=(a.x+u*dx-x)**2+(a.z+u*dz-z)**2;
   if(dist<best){best=dist;m=(center+i+u)*ds}
  }
  const p=at(m);
  p.d=(x-p.x)*cos(p.h)+(z-p.z)*sin(p.h);return p;
 }
 function hit(x,z,a,b,c){
  const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,dx=x-a.x,dz=z-a.z,det=ux*vz-uz*vx;
  const u=(dx*vz-dz*vx)/det,v=(ux*dz-uz*dx)/det;
  if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001)return a.y+u*(b.y-a.y)+v*(c.y-a.y)
 }
 function ray(x,z,hint){
  const p=nearest(x,z,hint);
  for(let o of [0,1,-1,2,-2,3,-3]){
   let a=row(p.i+o),b=row(p.i+o+1);
   for(let part of [ 'road', p.d<0?'left':'right' ]){
    if(part==='road'&&abs(p.d)>p.w+.1)continue;
    let A=a[part],B=b[part];
    for(let j=0;j<A.length-1;j++){
     const y=hit(x,z,A[j],A[j+1],B[j])??hit(x,z,A[j+1],B[j+1],B[j]);
     if(y!==undefined)return y
    }
   }
  }
  return NaN
 }
 const obstacles=[],checkpoints=Array.from({length:Math.ceil(L/55)},(_,i)=>at(i*L/Math.ceil(L/55)));
 function surface(x,z,s){
  const ground=ray(x,z,s);
  if(zone(s)!==3&&abs(wrap(s,L)-1118)>9&&abs(wrap(s,L)-1772)>9)return ground;
  const p=nearest(x,z,s),along=wrap(p.s,L),a=abs(p.d)-p.w;
  if(along>=1118&&along<=1772&&a>0&&a<=3.54)return Math.max(ground,p.y+p.b*p.d+(a<=.275?.178:.147));
  return ground
 }
 function validateWorld(){
  const errors=[];let maxGrade=0,minRadius=Infinity,maxBank=0,edgeGap=0;
  for(let r of rows){
   maxGrade=Math.max(maxGrade,abs(r.g));minRadius=Math.min(minRadius,1/abs(r.k));maxBank=Math.max(maxBank,Math.atan(abs(r.b))*180/Math.PI);
   for(let [edge,land] of [[r.road[0],r.left],[r.road.at(-1),r.right]]){
    edgeGap=Math.max(edgeGap,abs(edge.y-land[0].y));
    if(land.some(p=>abs(p.d)<r.w-.001&&p.y>r.y+r.b*p.d+.02))errors.push('intrusion '+r.s)
   }
   if(!Number.isFinite(ray(r.x,r.z,r.s)))errors.push('hole '+r.s)
  }
  if(maxGrade>.14||minRadius<25||maxBank>12||edgeGap>.15||L<2500||L>3500)errors.push('track bounds');
  checkpoints.forEach((c,i)=>{if((i&&c.s<=checkpoints[i-1].s)||abs(nearest(c.x,c.z).d)>c.w)errors.push('checkpoint '+i)});
  const houses=[];
  for(let ob of obstacles){
   const p=nearest(ob.x,ob.z);
   if(ob.rigid&&abs(p.d)-p.w-ob.radius<3)errors.push(ob.kind+' clearance '+ob.s);
   if(!ob.sunk&&!(abs(ob.y-ray(ob.x,ob.z,ob.s))<=.30))errors.push(ob.kind+' height '+ob.s);
   if(ob.kind==='house'){
    for(let other of houses)if(hypot(ob.x-other.x,ob.z-other.z)<ob.radius+other.radius)errors.push('overlap '+ob.s);
    houses.push(ob)
   }
  }
  const result={L,zones,bridges,minRadius,maxBank,maxGrade,edgeGap,count:obstacles.length,errors};
  if(errors.length)throw Error(JSON.stringify(result));return result
 }
 return {L,N,ds,rows,row,at,ray,surface,nearest,checkpoints,zone,zones,bridges,bridge,obstacles,validateWorld}
}
