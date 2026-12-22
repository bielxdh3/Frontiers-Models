struct Grain {pos:vec4f,vel:vec4f,rest:vec4f,prop:vec4f,aux:vec4f}
struct Edit {
  mode:vec4f,        // operation, first, end, brush radius
  hit:vec4f,         // local position, impulse or heat
  dir:vec4f,         // axis, surface speed at escape
  anchor:vec4f,      // reference body position, radius
  motion:vec4f,      // bulk velocity and new mass ratio
  value:vec4f,       // scalar parameters by operation
  translation:vec4f, // additional offsets
}
@group(0) @binding(0) var<storage,read_write> data:array<Grain>;
@group(0) @binding(1) var<uniform> cmd:Edit;
fn rotateAxis(p:vec3f,u:vec3f,t:f32)->vec3f{
  return p*cos(t)+cross(u,p)*sin(t)+u*dot(u,p)*(1.-cos(t));
}
@compute @workgroup_size(64)
fn brush(@builtin(global_invocation_id) inv:vec3u){
  let i=inv.x+u32(cmd.mode.y);
  if(i>=u32(cmd.mode.z)){return;}
  var a=data[i];
  if(a.pos.w<=0.||(cmd.translation.w>0.&&a.aux.y!=147.)){return;}
  let op=i32(cmd.mode.x);
  let h=cmd.mode.w;
  let dx=a.pos.xyz-cmd.hit.xyz;
  let r=length(dx);
  let radial=normalize(dx+vec3f(.00001));
  let center=a.pos.xyz-cmd.anchor.xyz;
  let plane=cmd.dir.xyz;
  let power=cmd.hit.w;
  let esc=cmd.dir.w;
  let height=dot(plane,dx);
  let transverse=dx-height*plane;
  let offset=length(transverse);
  let w=1.-smoothstep(.075*h,h,r);
  let width=1.-smoothstep(.16*h,h,offset);
  var v=a.vel.xyz;
  var p=a.pos.xyz;
  var heat=a.vel.w;
  var damage=a.prop.w;
  if(op==1){ // translate a clump, resize it, or move an entire reference frame
    if(h<0.||r<h){
      let f=cmd.value.x;
      p=cmd.anchor.xyz+center*f+cmd.translation.xyz;
      v=cmd.motion.xyz+v*cmd.value.y;
      a.pos.w*=cmd.motion.w;
      a.rest.w*=f;
      a.prop.z*=sqrt(cmd.motion.w/f);
      if(cmd.value.z>0.){a.prop.x=cmd.value.z;}
    }else if(cmd.value.w>0.){a.pos.w=0.;}
  }else if(op==2){
    // A spatially tapered acceleration, positive for attraction.
    v-=radial*w*power;
    heat+=abs(power)*w*.039;
  }else if(op==3){
    v+=cross(plane,center)*power;
  }else if(op==4){
    // Absorption along a narrow cylinder. The attenuating front travels into
    // the target as the user dwells, expelling hot material along both walls.
    let reach=cmd.value.x;
    let beam=width*(1.-smoothstep(reach,reach+h,height));
    let rim=normalize(transverse+vec3f(.0001));
    heat+=beam*power;
    v+=(rim*.47+sign(height-.26*cmd.anchor.w)*plane*.67)*beam*power*esc*.52;
    damage=max(damage,smoothstep(.12,.87,beam));
  }else if(op==5){
    let face=1.-smoothstep(.02*h,h,abs(height));
    v+=plane*sign(height)*power;
    heat+=face*(.52+power/max(.001,esc)*1.8);
    damage=max(damage,face);
    p+=plane*sign(height)*a.rest.w*.28;
  }else if(op==6){
    let kernel=1.-smoothstep(0.,h,r);
    v+=radial*kernel*power;
    heat+=kernel*power/max(.012,esc)*3.7;
    damage=max(damage,kernel);
  }else if(op==7){
    heat+=power*w;
    if(power>0.){
      v+=radial*(w*power*esc*.075*smoothstep(.75,4.,heat));
    }
  }else if(op==8){
    a.prop.y=cmd.value.x;
    a.pos.w*=cmd.motion.w;
    a.prop.z*=cmd.value.y;
    heat=cmd.value.z;
  }else if(op==9){
    // One expanding annihilation front. Removed cells have zero GM and can
    // never re-enter either the contact grid or rendered surface.
    if(r<h){a.pos.w=0.;}
    else{
      let border=1.-smoothstep(h,h+cmd.value.x,r);
      v+=radial*border*power;
      heat+=border*power/max(.001,esc)*12.;
      damage=max(damage,border);
    }
  }else if(op==10){
    let facing=clamp(-dot(normalize(center+.001),plane),0.,1.);
    let surface=smoothstep(.48,1.02,length(center)/cmd.anchor.w);
    let amount=power*surface*facing*facing;
    v+=(plane*.77+normalize(center+.001)*.61)*esc*amount;
    heat+=amount*6.2;
    damage=max(damage,clamp(amount*.7,0.,1.));
  }else if(op==11){
    let delta=rotateAxis(center,plane,cmd.value.x);
    p=delta;
    v=cross(plane,delta)*power;
  }else if(op==12){
    if(w>0.){
      v=mix(v,cmd.motion.xyz,smoothstep(.05,.65,w));
    }
  }
  a.pos=vec4f(p,a.pos.w);
  a.vel=vec4f(v,clamp(heat,-1.,100.));
  a.prop.w=damage;
  data[i]=a;
}