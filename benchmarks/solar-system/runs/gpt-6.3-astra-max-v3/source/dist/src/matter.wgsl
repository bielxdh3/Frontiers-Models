// Each workgroup represents a moving mass monopole. Short range interactions
// use a spatial hash rebuilt after every kick. The rest vector is advected.
struct Grain { x:vec4f, v:vec4f, rest:vec4f, tag:vec4f }
struct Frame { x:vec4f, v:vec4f, a:vec4f, props:vec4f }
struct Node { loc:vec4f, owner:u32, pad:f32, r:f32, s:f32 }
struct Params { dt:f32, gravity:f32, cell:f32, count:u32, groups:u32, n:u32, settling:u32, offset:u32 }
struct Grid { head:array<atomic<u32>,32768>, next:array<u32> }
@group(0) @binding(0) var<uniform> sim:Params;
@group(0) @binding(1) var<storage,read> frames:array<Frame>;
@group(0) @binding(2) var<storage,read> src:array<Grain>;
@group(0) @binding(3) var<storage,read_write> dst:array<Grain>;
@group(0) @binding(4) var<storage,read_write> grid:Grid;
@group(0) @binding(5) var<storage,read_write> nodes:array<Node>;
@group(0) @binding(6) var<storage,read> ordering:array<u32>;
fn hash(v:vec3i)->u32{
 let k=vec3u(v)*vec3u(73856093u,19349663u,83492791u);
 return (k.x^k.y^k.z)&32767u;
}
fn body(i:u32)->Frame{return frames[sim.offset+i];}
var<workgroup> sum:array<vec4f,32>;
var<workgroup> bounds:array<f32,32>;
@compute @workgroup_size(128)
fn clearGrid(@builtin(global_invocation_id) gid:vec3u){atomicStore(&grid.head[gid.x],0u);}
@compute @workgroup_size(32)
fn build(@builtin(global_invocation_id) gid:vec3u,@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) w:vec3u){
 let i=ordering[gid.x];
 let p=src[i]; let b=body(u32(p.tag.x));
 if(p.x.w>0.0){
  let key=hash(vec3i(floor((p.x.xyz+b.x.xyz)/sim.cell)));
  grid.next[i]=atomicExchange(&grid.head[key],i+1u);
 }
 sum[k]=vec4f(p.x.xyz*p.x.w,p.x.w);
 workgroupBarrier();
 for(var j=16u;j>0u;j>>=1u){
  if(k<j){sum[k]+=sum[k+j];}
  workgroupBarrier();
 }
 let cm=sum[0].xyz/max(sum[0].w,1e-22);
 bounds[k]=select(0.,length(p.x.xyz-cm),p.x.w>0.);
 workgroupBarrier();
 for(var j=16u;j>0u;j>>=1u){
  if(k<j){bounds[k]=max(bounds[k],bounds[k+j]);}
  workgroupBarrier();
 }
 if(k==0u){nodes[w.x]=Node(vec4f(cm,sum[0].w),u32(p.tag.x),bounds[0],p.rest.w,0.);}
}
@compute @workgroup_size(64)
fn integrate(@builtin(global_invocation_id) gid:vec3u){
 let i=ordering[gid.x];
 if(gid.x>=sim.count){return;}
 var p=src[i];
 if(p.x.w<=0.){dst[i]=p;return;}
 let owner=u32(p.tag.x);let b=body(owner);
 let pos=p.x.xyz;let v=p.v.xyz;let h=p.rest.w;
 let wp=pos+b.x.xyz;
 var a=-b.a.xyz;var temp=p.v.w;
 var near=0.;
 let dt=sim.dt;
 // Long range gravity, evaluated in each owner's translating frame.
 if(sim.gravity>0.){
  var field=vec3f(0.);
  let home=nodes[gid.x/32u];
  let local=pos-home.loc.xyz;
  // Symmetric group pairs. Resolve near pairs directly, and use a tidal
  // expansion about each mass centre for separated groups.
  for(var j=0u;j<sim.groups;j++){
   let m=nodes[j];
   if(m.loc.w==0.){continue;}
   let offset=body(m.owner).x.xyz-b.x.xyz;
   let d=offset+(m.loc.xyz-home.loc.xyz);
   let span=1.04*(home.pad+m.pad);
   let r2=dot(d,d);
   if(r2>span*span){
    let t=inverseSqrt(r2);
    field+=(d*(1.+3.*dot(d,local)*t*t)-local)*(m.loc.w*t*t*t);
   }else{
    for(var k=0u;k<32u;k++){
     let ix=ordering[32u*j+k];let other=src[ix].x;
     let dif=offset+(other.xyz-pos);
     let soft=.36*(h+src[ix].rest.w);
     let t=inverseSqrt(dot(dif,dif)+soft*soft);
     field+=dif*(other.w*t*t*t);
    }
   }
  }
  a+=field*sim.gravity;
 }
 for(var j=0u;j<sim.n;j++){
  let f=body(j);
  if(f.a.w>0.||j==owner){continue;}
  let d=(f.x.xyz-b.x.xyz)-pos;
  let r2=dot(d,d);
  let t=inverseSqrt(max(r2,f.v.w*f.v.w));
  a+=d*(f.x.w*sim.gravity*t*t*t);
  if((f.props.y==1.||f.props.y==2.||(f.props.y==3.&&b.props.z>0.)) && r2<f.v.w*f.v.w){
   p.tag.z=p.x.w;p.x.w=0.;p.tag.y=-1.-f32(j);dst[i]=p;return;
  }
  if(f.props.y==1.||f.props.y==2.){
   let tide=sim.gravity*f.x.w*t*t*t*min(length(pos),h*4.);
   temp+=dt*(.001*pow(min(1.,f.v.w*t*4.),3.)+.046*tide*length(v)/max(1.,b.props.x*b.props.x));
  }
 }
 // Dissipative contact, cohesion and pressure from thermal energy.
 let cell=vec3i(floor(wp/sim.cell));let c=b.props.x;
 var dv=vec3f(0.);var heating=0.;
 for(var z=-1;z<=1;z++){for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){
  var key=hash(cell+vec3i(x,y,z));var idx=atomicLoad(&grid.head[key]);
  for(var n=0;idx!=0u && n<160;n++){
   let j=idx-1u;idx=grid.next[j]; if(j==i){continue;}
   let q=src[j];let other=u32(q.tag.x);let o=body(other);
   if(any(vec3i(floor((q.x.xyz+o.x.xyz)/sim.cell))!=cell+vec3i(x,y,z))){continue;}
   let delta=(q.x.xyz-pos)+(o.x.xyz-b.x.xyz);
   let r2=dot(delta,delta);let H=.5*(h+q.rest.w);
   if(r2>1.55*H*H){continue;}
   let l=sqrt(r2+.0000001*H*H);let dir=delta/l;
   let u=(q.v.xyz-v)+(o.v.xyz-b.v.xyz);
   let rel=dot(u,dir);
   let cs=max(c,o.props.x);
   let weight=2.*q.x.w/(p.x.w+q.x.w);
   let melt=clamp(.55*(temp+q.v.w),0.,1.);
   let overlap=1.-l/H;
   let fall=smoothstep(-.23,.02,overlap);
   let shock=max(0.,.5*(temp+q.v.w)-.82);
   let compression=max(0.,overlap+.056*melt+.038*shock);
   let k=cs*dt/H;
   let cohesive=select(1.,.13,p.tag.z==2.||q.tag.z==2.||p.tag.z==4.||q.tag.z==4.);
   let pressure=(compression*(1.85+compression*5.)-min(.013,max(0.,-overlap)*.4)*(1.-melt)*cohesive)*cs;
   let drag=min(.15,k*.46)*fall;
   let damping=min(0.,rel)*drag+max(0.,rel)*drag*.26;
   dv+=weight*(dir*(damping-k*pressure*fall)+(u-rel*dir)*drag*mix(.19,.043,melt));
   heating+=weight*(.85*abs(rel*damping)/max(1.,c*c)+.004*(q.v.w-temp)*k*fall);
   near+=fall;
  }
 }}}
 var vel=v+a*dt+dv;
 temp=clamp(temp+heating-dt*temp*(.000024+.00021*max(0.,1.-near*.18)),-1.,4.);
 if(sim.settling>0u){vel*=.85;temp=0.;}
 let layer=floor(p.tag.y);
 let scorch=select(layer%2.,layer%2.+2.,(layer>=2.||temp>.18)&&sim.settling==0u);
 p.tag.y=scorch+min(near,.5e2)*.01;
 p.v=vec4f(vel,temp);p.x=vec4f(pos+vel*dt,p.x.w);
 dst[i]=p;
}

