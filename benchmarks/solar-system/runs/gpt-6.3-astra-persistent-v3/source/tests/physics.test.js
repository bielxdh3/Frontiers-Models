import test from 'node:test'
import assert from 'node:assert/strict'
import {AU,DAY,X,Y,Z,O,TAU,DEG,unit,mad,dist,len,mul,sub,add,dot,cross,escapeSpeed,approachState,rotate} from '../src/math.js'
import {solarSystem,body,curve} from '../src/catalog.js'
import {Chart,HOME} from '../src/chart.js'
import {advance,encounter} from '../src/physics/orbits.js'
import {rigidFit} from '../src/physics/coalesce.js'
import {intercept,solveShot} from '../src/physics/aim.js'
const near=(a,b,eps)=>assert.ok(Math.abs(a-b)<eps,'Expected '+a+' ≈ '+b+' ± '+eps)

test('the two charts are independent of physical positions and invert across interplanetary ranges',()=>{
 const all=solarSystem(),before=structuredClone(all)
 for(const range of [28000,1e8,2e9,HOME]){
   for(const amount of [0,.25,1]){
     const chart=new Chart(range,amount,all)
     for(const b of all){
       const p=chart.at(b.p)
       if(!amount){assert.deepEqual(p,b.p);assert.equal(chart.get(b).r,b.r)}
       assert.ok(dist(chart.unmap(p),b.p)<.005)
     }
   }
 }
 assert.deepEqual(all,before)
})
test('a contacting pair shares its drawn scale even in an overview',()=>{
 const a=body('earth',1),b=body('mars',2)
 b.p=[a.r+b.r,0,0]
 for(const d of [4*a.r,3e7,HOME]){
   const c=new Chart(d,1,[a,b]),x=c.get(a),y=c.get(b)
   near(dist(x.p,y.p)/(x.r+y.r),1,1e-7)
 }
})
test('zero gravity gives straight paths and no spin discontinuity',()=>{
 const planets=solarSystem(),b=planets[3],start=structuredClone(b)
 for(let i=0;i<160;i++)advance(planets,60,0)
 assert.ok(dist(mad(start.p,start.v,9600),b.p)<.00001)
 assert.deepEqual(start.v,b.v)
 near(Math.cos(b.angle),Math.cos(start.angle+9600*start.spin),1e-9)
})
for(const [factor,angle] of [[1,0],[2,55],[5,0],[1,45]]){
 test('unforced contact at '+factor+'× escape and '+angle+' degrees',()=>{
   const a=body('earth',1),b=body('mars',2)
   const r=a.r+b.r,v=factor*escapeSpeed(a,b)
   Object.assign(b,approachState(a.mu+b.mu,r,r*2.95,v,angle*DEG))
   const momentum=mul(b.v,b.mu)
   let t=0
   while(dist(a.p,b.p)>r&&t<5000){
     advance([a,b],.1);t+=.1
   }
   const rel=sub(b.v,a.v),normal=unit(sub(a.p,b.p))
   near(len(rel),v,.003)
   near(Math.acos(Math.min(1,dot(unit(rel),normal)))/DEG,angle,.025)
   assert.ok(dist(mad(mul(a.v,a.mu),b.v,b.mu),momentum)<.001)
 })
}
test('the solar-mass flyby has zero specific energy at a 265,000 km periapsis',()=>{
 const a=body('hole',1),b=body('earth',2)
 const mu=a.mu+b.mu,q=265000
 Object.assign(b,approachState(mu,q,820000,Math.sqrt(2*mu/q),Math.PI*.5))
 near(.5*dot(b.v,b.v)-mu/len(b.p),0,1e-6)
 near(encounter(a,b).peri,q,.001)
})
test('a year of unforced integration retains every natural satellite and bounded energy',()=>{
 const all=solarSystem(),initial=structuredClone(all)
 const moons=all.filter(b=>b.host)
 const radii=moons.map(b=>[Infinity,0])
 const energy=()=>{
   let sum=0
   for(let i=0;i<all.length;i++){
     const b=all[i]
     sum+=.5*b.mu*dot(b.v,b.v)
     for(let j=0;j<i;j++)sum-=b.mu*all[j].mu/dist(b.p,all[j].p)
   }
   return sum
 }
 const start=energy()
 for(let i=0;i<365*DAY/300;i++){
   advance(all,300)
   if(i%30===0)moons.forEach((m,k)=>{
     const d=dist(m.p,all[m.host-1].p)/m.a
     radii[k][0]=Math.min(radii[k][0],d)
     radii[k][1]=Math.max(radii[k][1],d)
   })
 }
 const drift=Math.abs(energy()/start-1)
 console.log('Annual relative energy drift',drift,'Satellite distances / semimajor axis',JSON.stringify(moons.map((b,i)=>[b.key,...radii[i].map(x=>Number(x.toFixed(4)))])))
 assert.ok(drift<.00001)
 for(const [lo,hi] of radii){assert.ok(lo>.83&&hi<1.19)}
})
test('a measured rigid clump retains its spin and translation while an escaping stream cannot sleep',()=>{
 const axis=Z,pos=[512,329,320],vel=[7,-1,4]
 const blocks=[X,Y,Z,mul(X,-1),mul(Y,-1),mul(Z,-1)].map(q=>({mu:10,p:add(q,pos),v:mad(vel,cross(axis,q),.71),spin:O,live:64,r:.00001}))
 const state=rigidFit(blocks,1.4)
 assert.ok(state)
 assert.equal(state.mass,60)
 near(state.rate,.71,1e-8);assert.ok(dist(state.v,vel)<1e-8)
 blocks[1].p[0]+=90
 assert.equal(rigidFit(blocks,1.4),undefined)
})
test('the launch correction reaches the moving target under full solar gravity after release',()=>{
 const bodies=solarSystem(),a=bodies[3],b=bodies[4],app={bodies,gravity:1}
 const shot=intercept(app,a,b,53,0,unit(cross(Y,sub(a.p,b.p))))
 a.v=solveShot(app,shot)
 let d=dist(a.p,b.p),time=0
 const start=d
 for(let i=0;i<48000;i++){
   const dt=Math.min(300,.05*d/len(sub(a.v,b.v)))
   advance(bodies,dt)
   time+=dt
   const gap=dist(a.p,b.p)
   if(gap>d||gap<a.r+b.r)break
   d=gap
 }
 console.log('Moving target test',start,time,d,dist(a.p,b.p))
 assert.ok(dist(a.p,b.p)<=a.r+b.r)
})