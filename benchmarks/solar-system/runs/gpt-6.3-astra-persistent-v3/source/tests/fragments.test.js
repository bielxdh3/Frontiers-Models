import test from 'node:test'
import assert from 'node:assert/strict'
import {X,Y,Z,O,add,mul,dist} from '../src/math.js'
import {pieceAt,addressPiece} from '../src/physics/pieces.js'
import {coalesce} from '../src/physics/coalesce.js'
import {body} from '../src/catalog.js'

function makePair(){
 const data=new Float32Array(64*20)
 for(let i=0;i<6;i++){
   data.set([i%3-1,i>2?3:0,0,1,0,i>2?1:-1,0,i,0,0,0,1,5,0,1,0,0,0,0,10],i*20)
 }
 return data
}
test('a new pick on a paused field replaces its earlier mask',()=>{
 const data=makePair()
 const a=pieceAt(data,0,64,[0,0,-3],Z)
 const b=pieceAt(data,0,64,[0,3,-3],Z)
 assert.equal(a.live,3)
 assert.equal(b.live,3)
 assert.deepEqual(b.p,[0,3,0])
 for(let i=0;i<6;i++)assert.equal(data[20*i+17],i<3?0:147)
 assert.equal(pieceAt(data,0,64,[0,7,-5],Z),undefined)
})
test('addressing a separated piece preserves GM, momentum, centre and per-site state',()=>{
 const data=makePair(),part=pieceAt(data,0,64,[0,3,-3],Z)
 const source=body('earth',5,[0,1.5,0])
 source.mu=6
 const app={world:{create:(key,p,v)=>body(key,9,p,v)},device:{queue:{writeBuffer(){}}}}
 const field={app,alive:6,solver:{count:64},reserve:()=>true,add:(b,t,a)=>{b.sites=a}}
 const next=addressPiece(app,field,source,data,part)
 assert.equal(next.mu+source.mu,6)
 assert.deepEqual(add(mul(next.p,next.mu),mul(source.p,source.mu)),[0,9,0])
 assert.deepEqual(add(mul(next.v,next.mu),mul(source.v,source.mu)),O)
 assert.equal(field.alive,6)
 for(let i=0;i<3;i++){
   assert.equal(next.sites[20*i+7],i+3)
   assert.equal(next.sites[20*i+12],9)
   assert.equal(next.sites[20*i+16],5)
   assert.equal(data[20*(i+3)+3],0)
 }
})
test('a long stream prevents coalescence even with a compact average',()=>{
 const b={mu:45,r:1.4}
 const f={app:{gravity:1,world:{},camera:{}},age:30000,p:O,v:O,
   clusters:[X,Y,Z,mul(X,-1),mul(Y,-1),mul(Z,-1)].map(p=>({mu:7.5,p,v:O,spin:O,live:64,r:.08})),
   members:[{b,span:14,count:384,heat:.25,radius:1}],solver:{count:384}}
 coalesce(f);assert.equal(f.calm,0);assert.equal(f.sleep,undefined)
 f.members[0].span=.1
 f.age+=800;coalesce(f);assert.equal(f.calm,1)
 f.age+=800;coalesce(f);assert.ok(f.sleep)
 assert.equal(b.mu,45);assert.equal(dist(b.p,O),0)
})