struct Vertex {
  @builtin(position) clip:vec4f,
  @location(0) uv:vec2f
}
@vertex fn full(@builtin(vertex_index) id:u32)->Vertex{
  let uv=vec2f(f32((id<<1u)&2u),f32(id&2u));
  return Vertex(vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.),uv);
}
@group(0) @binding(0) var samp:sampler;
@group(0) @binding(1) var inputTex:texture_2d<f32>;
@fragment fn blit(v:Vertex)->@location(0) vec4f{return textureSample(inputTex,samp,v.uv);}
@fragment fn reduce(v:Vertex)->@location(0) vec4f{
  let pixel=0.75/vec2f(textureDimensions(inputTex));
  var total=vec3f(0.);
  for(var y=-1;y<=1;y++){
    for(var x=-1;x<=1;x++){
      let uv=v.uv+vec2f(f32(x),f32(y))*pixel;
      let c=textureSampleLevel(inputTex,samp,uv,0.).rgb;
      let w=select(1.,2.,x==0)*select(1.,2.,y==0);
      total+=c*w;
    }
  }
  return vec4f(total/16.,1.);
}
@group(0) @binding(2) var pyramid:texture_2d<f32>;
@group(0) @binding(3) var<uniform> lens:array<vec4f,8>;
@group(0) @binding(4) var zBuffer:texture_depth_2d;
fn film(c:vec3f)->vec3f{
  let a=c*(2.29*c+0.065);
  let b=c*(2.13*c+.59)+.175;
  return pow(clamp(a/b,vec3f(0.),vec3f(1.)),vec3f(.454545));
}
fn hash(p:vec2f)->f32{return fract(52.982*fract(dot(p,vec2f(.06711056,.00583715))));}
@fragment fn finish(v:Vertex)->@location(0) vec4f{
  var uv=v.uv;
  let dims=lens[0].xy;
  let hole=lens[6];
  let behind=hole.z>0.&&textureLoad(zBuffer,vec2i(v.clip.xy),0)>hole.w-.00001;
  let r=(v.clip.xy-hole.xy)/max(.000001,hole.z);
  let distance=length(r);
  let bend=clamp(1./(distance*distance+.001),0.,1.25);
  if(behind){
    uv-=r*(hole.z/dims)*bend*1.6*smoothstep(0.8,1.55,distance);
  }
  var col=textureSampleLevel(inputTex,samp,uv,0.).rgb;
  let glow=textureSampleLevel(pyramid,samp,uv,1.).rgb*.066+
           textureSampleLevel(pyramid,samp,uv,2.5).rgb*.063+
           textureSampleLevel(pyramid,samp,uv,4.1).rgb*.061+
           textureSampleLevel(pyramid,samp,uv,5.7).rgb*.056;
  col+=max(vec3f(0.),glow*.61-vec3f(.031))+max(vec3f(0.),glow-vec3f(.125))*.34;
  let sun=lens[4];
  if(sun.w>.00001){
    let radial=length(v.clip.xy-sun.xy);
    let d=radial/max(1.,sun.z);
    let air=lens[5].x;
    let halo=.49*exp(-1.35*d)+.032*exp(-.455*d)+.0038*exp(-.177*d);
    let bloom=exp(-radial/(dims.y*.069))*.12+exp(-radial/(dims.y*.195))*.006;
    col+=sun.w*mix(vec3f(1.,.685,.378),vec3f(1.,.45,.137),air)*
      (halo*(1.-.88*air)+bloom*(.22+1.5*air));
    col+=sun.w*air*vec3f(1.,.726,.51)*(exp(-radial/9.)*5.2+exp(-radial/37.)*.42);
  }
  if(behind){
    let ring=exp(-abs(distance-1.13)*36.)*.8;
    col=(col+vec3f(1.,.64,.27)*ring)*smoothstep(.98,1.035,distance);
  }
  let vig=1.-.32*dot(v.uv-.5,v.uv-.5);
  let noise=(hash(floor(v.clip.xy))-.5)/255.;
  return vec4f(film(max(col*lens[3].w*vig,vec3f(0.)))+noise,1.);
}