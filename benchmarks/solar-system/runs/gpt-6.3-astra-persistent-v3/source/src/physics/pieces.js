import {O,sub,add,mul,mad,dist,dot,len,unit} from '../math.js'

// Find the connected component hit by a ray in an actual snapshot. This runs
// only when a user picks up already resolved matter. It has no effect on
// which links survive the next force step.
export function pieceAt(data,start,count,eye,ray){
  const stride=20
  // A second gesture can begin while time is still paused.
  for(let i=17;i<data.length;i+=stride)if(data[i]===147)data[i]=0
  let best=Infinity,root=-1,live=0,h=0
  for(let k=start;k<start+count;k++){
    const i=k*stride
    if(!(data[i+3]>0))continue
    const delta=sub(data.subarray(i,i+3),eye)
    const along=dot(delta,ray)
    const distance2=Math.max(0,dot(delta,delta)-along*along)
    const radius=data[i+11]
    h=Math.max(h,radius)
    live++
    const near=along-Math.sqrt(Math.max(0,radius*radius-distance2))
    if(along>0&&distance2<1.48*radius*radius&&near<best){best=near;root=k}
  }
  if(root<0||!live)return
  const cells=new Map()
  const cell=h*1.47
  const key=(x,y,z)=>x+4096*(y+4096*z)
  const bucket=i=>key(Math.floor(data[i]/cell),Math.floor(data[i+1]/cell),Math.floor(data[i+2]/cell))
  for(let k=start;k<start+count;k++){
    const i=k*stride
    if(!data[i+3])continue
    const index=bucket(i)
    if(!cells.has(index))cells.set(index,[])
    cells.get(index).push(k)
  }
  const seen=new Uint8Array(count)
  const pending=[root]
  seen[root-start]=1
  let p=[...O],v=[...O],mass=0,volume=0
  const offsets=[]
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)offsets.push(key(x,y,z))
  for(let next=0;next<pending.length;next++){
    const k=pending[next],i=k*stride,cellId=bucket(i)
    const pos=data.subarray(i,i+3),m=data[i+3]
    p=mad(p,pos,m);v=mad(v,data.subarray(i+4,i+7),m)
    mass+=m;volume+=data[i+11]**3*.7071
    for(const offset of offsets){
      const local=cells.get(cellId+offset)
      if(!local)continue
      for(const other of local){
        if(seen[other-start])continue
        const j=other*stride
        const x=data[i]-data[j],y=data[i+1]-data[j+1],z=data[i+2]-data[j+2]
        if(x*x+y*y+z*z>.73**2*(data[i+11]+data[j+11])**2)continue
        pending.push(other)
        seen[other-start]=1
      }
    }
  }
  if(pending.length>=live*.97)return
  const r=Math.cbrt(volume*3/(4*Math.PI))
  const extracted=new Float32Array(Math.ceil(pending.length/64)*64*stride)
  let n=0
  for(let i=0;i<count;i++)if(seen[i]){
    const j=(i+start)*stride
    extracted.set(data.subarray(j,j+stride),n*stride)
    data[j+17]=147
    n++
  }
  return {p:mul(p,1/mass),v:mul(v,1/mass),mu:mass,r,live:n,data:extracted}
}

// Assign an already disconnected piece an address of its own for property
// edits. Keep it in the same force solve and preserve every site's position,
// velocity, temperature and original colour in the particle view.
export function addressPiece(app,field,source,data,part){
  const stride=20,count=part.data.length/stride
  const oldMass=source.mu,frac=part.mu/oldMass
  if(!(frac>0 && frac<1) || !field.reserve(field.solver.count+count))return
  const b=app.world.create(source.key,part.p,part.v)
  for(const key of ['mat','heat','spin','tilt','angle','axis','pose','modified','sculpted']){
    if(source[key]!==undefined)b[key]=structuredClone(source[key])
  }
  b.mu=part.mu
  b.r=source.r*Math.cbrt(frac)
  b.ring=null
  b.fragment=true
  source.v=mad(source.v,sub(source.v,b.v),frac/(1-frac))
  source.p=mad(source.p,sub(source.p,b.p),frac/(1-frac))
  source.mu=oldMass-b.mu
  source.r*=Math.cbrt(1-frac)
  const live=field.alive
  for(let j=0;j<data.length;j+=stride){
    if(data[j+17]===147){data[j+3]=0;data[j+17]=0}
  }
  for(let j=0;j<part.live*stride;j+=stride){
    if(!part.data[j+16])part.data[j+16]=part.data[j+12]
    part.data[j+12]=b.id
  }
  field.app.device.queue.writeBuffer(field.solver.data,0,data)
  field.add(b,null,part.data)
  field.alive=live
  field.editing=true
  return b
}

export async function pickPiece(app,d,assign=false){
  const b=d.b,f=b.field,c=app.camera
  const member=f.members.find(m=>m.b===b)
  if(!member||f.sleep)return
  const data=await f.solver.read()
  if(f.dead||app.pointer.drag!==d)return
  const display=c.chart.get(b)
  if(!display)return
  const eye=add(sub(b.p,f.p),mul(sub(c.eye,display.p),1/display.scale))
  const part=pieceAt(data,member.start,member.count,eye,c.ray(d.x,d.y))
  if(!part)return
  part.p=add(f.p,part.p);part.v=add(f.v,part.v)
  if(assign)return addressPiece(app,f,b,data,part)
  f.app.device.queue.writeBuffer(f.solver.data,0,data)
  part.mask=true
  return part
}