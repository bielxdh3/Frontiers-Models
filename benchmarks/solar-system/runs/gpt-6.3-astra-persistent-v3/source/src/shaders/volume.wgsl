// Resample the solver's moving material coordinates onto a local volume.
// One short list per spatial cell limits the number of kernel tests.
struct Parcel{p:vec4f, rest:vec4f, info:vec4f, motion:vec4f}
struct Input{start:u32,count:u32,grid:u32,unused:u32,offset:vec4f}
@group(0) @binding(0) var<storage,read> data:array<Parcel>;
@group(0) @binding(1) var<storage,read_write> counts:array<atomic<u32>>;
@group(0) @binding(2) var<storage,read_write> entries:array<u32>;
@group(0) @binding(3) var field:texture_storage_3d<rgba16float,write>;
@group(0) @binding(4) var displacement:texture_storage_3d<rgba16float,write>;
@group(0) @binding(5) var<uniform> job:Input;

const width=3.36;
const stride=768u;
fn address(i:vec3u)->u32{return i.x+i.y*16u+i.z*256u;}
@compute @workgroup_size(128)
fn scatter(@builtin(global_invocation_id) thread:vec3u){
  if(thread.x>=job.count){return;}
  let idx=job.start+thread.x;
  let a=data[idx];
  let center=(a.p.xyz-job.offset.xyz)/width+.5;
  let h=1.28*a.rest.w/width;
  let lo=vec3i(max(floor((center-h)*16.),vec3f(0.)));
  let hi=vec3i(min(floor((center+h)*16.),vec3f(15.)));
  for(var z=lo.z;z<=hi.z;z++){
    for(var y=lo.y;y<=hi.y;y++){
      for(var x=lo.x;x<=hi.x;x++){
        let margin=max(vec3f(0.),abs(center*16.-vec3f(f32(x),f32(y),f32(z))-.5)-.5);
        if(dot(margin,margin)>h*h*256.){continue;}
        let cell=address(vec3u(u32(x),u32(y),u32(z)));
        let place=atomicAdd(&counts[cell],1u);
        if(place<stride){entries[cell*stride+place]=idx;}
      }
    }
  }
}
@compute @workgroup_size(4,4,4)
fn sampleField(@builtin(global_invocation_id) cell:vec3u){
  let bucket=address(cell*16u/job.grid);
  let count=min(stride,atomicLoad(&counts[bucket]));
  let p=((vec3f(cell)+.5)/f32(job.grid)-.5)*width+job.offset.xyz;
  var weight=0.;
  var shift=vec3f(0.);
  var dispersion=0.;
  var e=0.;
  var metal=0.;
  var damage=0.;
  var layer=0.;
  for(var j=0u;j<count;j++){
    let a=data[entries[bucket*stride+j]];
    let v=a.p.xyz-p;
    let r2=dot(v,v);
    let h=1.28*a.rest.w;
    if(r2<h*h){
      let q=sqrt(r2)/h;
      let g=(1.-q)*(1.-q);
      let w=.476837*a.info.x*g*g*(1.+4.*q);
      let d=a.p.xyz-a.rest.xyz;
      weight+=w;shift+=w*d;dispersion+=w*dot(d,d);
      e+=w*a.p.w;
      metal+=w*select(0.,1.,floor(a.info.z)==1.);
      damage+=w*fract(a.info.z)*2.;
      layer+=w*length(a.rest.xyz);
    }
  }
  let inv=1./max(weight,.00001);
  shift*=inv;
  let variance=sqrt(max(0.,dispersion*inv-dot(shift,shift)));
  let temperature=e*inv;
  // A compact, low-strain neighborhood can transport a detailed surface.
  // Once its material coordinates diverge, use the density isosurface.
  let attached=(1.-smoothstep(.033,.142,variance))*(1.-smoothstep(.08,.85,temperature))*job.offset.w*(1.-smoothstep(.06,.69,damage*inv));
  let rhoBoundary=(weight-.39)*.166;
  let mapped=min(1.-length(p-shift),(weight-.042)*.42);
  let coord=abs((vec3f(cell)+.5)/f32(job.grid)-.5);
  let edge=smoothstep(.39,.476,max(max(coord.x,coord.y),coord.z));
  let sdf=mix(mix(rhoBoundary,mapped,attached*smoothstep(.032,.136,weight)),-.085,edge);
  textureStore(field,cell,vec4f(sdf,temperature,metal*inv,layer*inv));
  textureStore(displacement,cell,vec4f(shift,attached));
}