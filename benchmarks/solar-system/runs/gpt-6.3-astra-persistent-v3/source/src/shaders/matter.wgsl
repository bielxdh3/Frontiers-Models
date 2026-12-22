// Lagrangian particles. Distances in km, G*m for particle mass,
// specific thermal energy in MJ/kg (km²/s²). No scenario information.
struct Particle {
  p:vec4f,             // local position, mu
  v:vec4f,             // local velocity, thermal energy
  rest:vec4f,          // material coordinates, reference volume
  spec:vec4f           // kernel range, wave speed, origin, material
}
struct Field {
  p:vec4f,             // position, mu
  v:vec4f,             // velocity, surface radius
  spec:vec4f           // sink kind and tool inputs
}
struct Params {
  dt:f32, gravity:f32, count:f32, fields:f32,
  drag:f32, step:f32, reserved:vec2f
}
struct State {
  g:vec3f, n:u32,
  pressure:f32, invDensity:f32, wave:f32, rho0:f32
}
@group(0) @binding(0) var<storage,read> src:array<Particle>;
@group(0) @binding(1) var<storage,read_write> dst:array<Particle>;
@group(0) @binding(2) var<storage,read_write> states:array<State>;
@group(0) @binding(3) var<storage,read_write> neighbors:array<u32>;
@group(0) @binding(4) var<uniform> u:Params;
@group(0) @binding(5) var<storage,read> fields:array<Field>;

const maxNeighbors=96u;
const kernel=3.3422538; // 21 / 2 pi, normalized 3-D C2 Wendland kernel
fn square(x:f32)->f32{return x*x;}
fn cube(x:f32)->f32{return x*x*x;}
var<workgroup> tile:array<vec4f,128>;
var<workgroup> sizes:array<vec2f,128>;

// Direct mutual gravity including all ejecta, with a compact neighbor
// list for the hydrodynamic interaction. Tiles are shared across 128 lanes.
@compute @workgroup_size(128)
fn density(@builtin(global_invocation_id) id:vec3u,@builtin(local_invocation_index) lane:u32){
  let i=id.x;
  let count=u32(u.count);
  let a=src[min(i,count-1u)];
  let h=a.spec.x;
  let soft2=0.0175*h*h;
  var g=vec3f(0.);
  var n=0u;
  var densitySum=0.;
  for(var base=0u; base<count; base+=128u){
    let idx=base+lane;
    let load=src[min(idx,count-1u)];
    tile[lane]=load.p;
    sizes[lane]=vec2f(load.spec.x,load.rest.w);
    workgroupBarrier();
    let end=min(count-base,128u);
    for(var k=0u; k<end; k++){
      let b=tile[k];
      let r=b.xyz-a.p.xyz;
      let d=dot(r,r);
      let inv=inverseSqrt(d+soft2+.0175*square(sizes[k].x));
      g+=r*(max(0.,b.w)*cube(inv));
      let sv=sizes[k];
      if(d<square(max(h,sv.x)) && b.w>0.){
        let q=min(1.,sqrt(d)/h);
        densitySum+=sv.y*square(square(1.-q))*(1.+4.*q);
        if(i!=base+k && n<maxNeighbors){
          neighbors[i*maxNeighbors+n]=base+k;
          n++;
        }
      }
    }
    workgroupBarrier();
  }
  if(i>=count){return;}
  let rho=max(0.1,kernel*densitySum/cube(h));
  let material=floor(a.spec.w);
  let gas=material==4.;
  let cs=a.spec.y;
  // Tait-like cold pressure plus thermal pressure. A small tensile
  // strength binds unmelted rock. It falls away as the material melts.
  let heat=a.v.w;
  let phase=select(1.,0.27,material==2.);
  let cohesion=select(0.0035,0.,gas)*(1.-smoothstep(0.,phase*1.8,heat));
  let cold=square(cs)*max(-cohesion,0.25*(square(square(min(2.4,rho)))-1.));
  let hot=select(0.58,0.4,gas)*rho*heat;
  // Above the hydrostatic range the compressive modulus depends on
  // material. Volatile ice contributes more vapor pressure per unit heat.
  let compression=max(0.,cold-square(cs)*.19);
  let stiffness=select(select(select(0.,.24,material==1.),-.14,material==3.),-.4,gas);
  let vapor=select(0.,hot*.68*smoothstep(.18,.95,heat),material==2.);
  let pressure=(cold+stiffness*compression+hot+vapor)/square(rho);
  states[i]=State(g*u.gravity,n,pressure,1./rho,cs+sqrt(heat),a.p.w/a.rest.w);
}

@compute @workgroup_size(128)
fn integrate(@builtin(global_invocation_id) id:vec3u) {
  let i=id.x;
  if(i>=u32(u.count)){return;}
  var a=src[i];
  if(a.p.w<=0.){dst[i]=a;return;}
  let s=states[i];
  var acc=s.g;
  var work=0.;
  var conduction=0.;
  var neighborWeight=0.;

  for(var k=0u; k<s.n; k++){
    let j=neighbors[i*maxNeighbors+k];
    let t=states[j];
    let b=src[j];
    let r=a.p.xyz-b.p.xyz;
    let dv=a.v.xyz-b.v.xyz;
    let d=sqrt(dot(r,r)+1e-7);
    let invH=1./a.spec.x;
    let invJ=1./b.spec.x;
    let dh1=cube(max(0.,1.-d*invH))*cube(invH)*square(invH);
    let dh2=cube(max(0.,1.-d*invJ))*cube(invJ)*square(invJ);
    // Symmetric kernel gradient and equal/opposite pair forces.
    let factor=20.*kernel*b.rest.w*t.rho0/max(s.rho0+t.rho0,1e-35);
    let grad=factor*(dh1+dh2);
    let rate=dot(dv,r);
    let h=0.5*(a.spec.x+b.spec.x);
    let approach=max(0.,-rate)*h/(d*d+0.02*h*h);
    let visc=(0.38*(s.wave+t.wave)+1.4*approach)*approach*min(2.,0.5*(s.invDensity+t.invDensity));
    let force=grad*(s.pressure+t.pressure+visc);
    acc+=force*r;
    let exchange=0.5*grad*(-rate);
    work+=exchange*(visc+0.58*(s.invDensity*a.v.w+t.invDensity*b.v.w));
    let weight=grad*d*d;
    conduction+=(b.v.w-a.v.w)*weight;
    neighborWeight+=weight;
  }
  for(var k=0u;k<u32(u.fields);k++){
    let f=fields[k];
    let r=f.p.xyz+f.v.xyz*u.step-a.p.xyz;
    let d2=dot(r,r);
    let rad=f.v.w;
    let inv=inverseSqrt(max(d2,rad*rad));
    acc+=r*(f.p.w*u.gravity*cube(inv));
    // Tidal dissipation is proportional to the local gradient of
    // gravitational acceleration across a smoothing length.
    if(f.spec.x>=1.){
      let tide=f.p.w*u.gravity*cube(inv);
      work+=.0092*square(a.spec.x*tide)*min(150.,inverseSqrt(max(tide,1e-12)));
    }
    if(f.spec.x>=1. && d2<rad*rad){
      // Preserve the sink index in the removed parcel until readback.
      a.p.w=-f32(k+1u);
      dst[i]=a;
      return;
    }
  }
  let dt=u.dt;
  let cooling=0.000045*(1.+0.13*min(a.v.w,20.));
  let heat=max(0.,a.v.w+dt*(work+0.0012*conduction/max(1.,neighborWeight)-cooling*a.v.w));
  let v=(a.v.xyz+acc*dt)*u.drag;
  a.p=vec4f(a.p.xyz+v*dt,a.p.w);
  a.v=vec4f(v,min(heat,3000.));
  // Save irreversible loss of the original surface on melted parcels.
  // The integer part is material. The fractional half is a damage bit.
  let material=floor(a.spec.w);
  let meltEnergy=select(select(1.35,.46,material==2.),28.,material==4.);
  if(heat>meltEnergy){a.spec.w=material+.5;}
  dst[i]=a;
}