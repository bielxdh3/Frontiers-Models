@fragment fn sky(@builtin(position) f:vec4f)->@location(0) vec4f{
  let ray=dir(f.xy);
  let galactic=normalize(vec3f(ray.x*.928-ray.y*.373,ray.y*.928+ray.x*.373,ray.z));
  let uv=sphereUV(galactic)+vec2f(.48,-.062);
  let dust=textureSampleLevel(maps,sam,uv,19,.26).rgb;
  var color=vec3f(.00024,.00039,.00086)+dust*dust*vec3f(.023,.027,.044)*view.extra.z;
  if(view.sun.w>0.){
    let d=length(view.sun.xyz);
    let sun=view.sun.xyz/d;
    let size=view.sun.w/d;
    let offset=length(ray-sun);
    let px=offset*view.screen.y/(view.right.w*2.);
    let glow=pow((size+.0011)/(offset+.0011),1.75);
    let visibility=1.-smoothstep(.035,.175,size);
    color+=vec3f(1.,.58,.215)*(.27*glow+.064*exp(-offset/(.032+size))*visibility)*(.004+visibility);
    color+=vec3f(.17,.125,.094)*exp(-offset/(.21+size))*visibility*.093;
    if(size<.00075){color+=vec3f(1.,.94,.78)*exp(-px*.61)*min(7.,size*18000.);}
  }
  if(view.shell.w>0.){
    let source=view.shell.xyz;
    let radius=view.shell.w;
    let t=dot(source,ray);
    let delta=t*ray-source;
    let d=length(delta)/radius;
    let inside=length(source)<radius;
    if(t>0. || inside){
      let w=normalize(delta-ray*sqrt(max(.1,radius*radius-dot(delta,delta))));
      let distortion=fbm(w*12.);
      let u=d+.046*(distortion-.5)+.016*(noise(w*105.)-.5);
      let front=exp(-abs(1.-u)*55.);
      let curl=fbm(w*38.+distortion*5.);
      let mist=exp(-abs(.92-u)*7.)*smoothstep(.15,.7,curl);
      let gasLight=vec3f(1.,.18,.021)*mist*.79+vec3f(2.5,1.18,.35)*front*(.22+curl);
      let corona=vec3f(1.,.39,.13)*pow(max(0.,1.-d),5.)*3.;
      color+=(gasLight+corona)*select(1.,.08,inside);
    }
  }
  return vec4f(color,1.);
}
struct Star { @builtin(position) p:vec4f,@location(0) pos:vec2f,@location(1) color:vec3f }
@vertex fn stars(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Star{
  let f=f32(k);
  let d=rand3(f+8.33);
  let u=d.x*2.-1.;
  let a=d.y*TAU;
  let r=sqrt(max(0.,1.-u*u));
  let point=project(vec3f(r*cos(a),u,r*sin(a)));
  let offset=corner(i);
  let weight=pow(d.z,10.);
  let size=.93+1.64*weight;
  let color=mix(vec3f(.61,.76,1.),vec3f(1.,.85,.69),hash(f+.43));
  let mag=.016+weight*(.17+1.78*pow(hash(f+1.77),11.));
  return Star(vec4f(point.xy+offset*size*2./view.screen.xy*point.w,point.w*.99999,point.w),offset,color*mag*view.extra.z);
}
@fragment fn starDot(f:Star)->@location(0) vec4f{
  let r=dot(f.pos,f.pos);
  return vec4f(f.color*(exp(-r*8.)+.052*exp(-r*2.6)),1.);
}