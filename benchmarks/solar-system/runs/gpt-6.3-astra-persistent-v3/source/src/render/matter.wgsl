struct Site { pos:vec4f,vel:vec4f,rest:vec4f,prop:vec4f,aux:vec4f }
struct Patch{
  origin:vec4f,       // relative to camera, scale factor
  rotation:vec4f,     // for coalesced bodies
  center:vec4f,       // pivot of a coalesced clump, source count
  params:vec4f,       // particle count, global particle opacity, reserved
}
@group(1) @binding(0) var<storage,read> sites:array<Site>;
@group(1) @binding(1) var<uniform> patchInfo:Patch;
@group(2) @binding(0) var front:texture_2d<f32>;
@group(2) @binding(1) var sums:texture_2d<f32>;
@group(2) @binding(2) var gradients:texture_2d<f32>;
@group(2) @binding(3) var layers:texture_2d<f32>;
fn slot(id:f32)->u32{
  for(var i=0u;i<u32(view.detail.y);i++){
    if(worlds[i].y.w==id){return i;}
  }
  return u32(patchInfo.params.z);
}
fn sitePosition(a:Site)->vec3f{
  let ax=patchInfo.rotation.xyz;
  let angle=patchInfo.rotation.w;
  let p=a.pos.xyz-patchInfo.center.xyz;
  let v=p*cos(angle)+cross(ax,p)*sin(angle)+ax*dot(ax,p)*(1.-cos(angle));
  return patchInfo.origin.xyz+v*patchInfo.origin.w;
}
struct Point{ @builtin(position) p:vec4f, @location(0) uv:vec2f, @location(1) tint:vec3f }
fn originColor(x:f32)->vec3f{
  return vec3f(.59)+.39*cos(vec3f(0.,4.19,2.095)+x*2.39996);
}
@vertex fn particle(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Point{
  let a=sites[k];
  let q=project(sitePosition(a));
  let c=corner(i);
  let rad=select(0.,1.74,a.pos.w>0.);
  return Point(vec4f(q.xy+c*2.*rad*q.w/view.screen.xy,q.zw),c,originColor(select(a.prop.x,a.aux.x,a.aux.x>0.)));
}
@fragment fn dotPixel(f:Point)->@location(0) vec4f{
  if(dot(f.uv,f.uv)>1.){discard;}
  return vec4f(f.tint,1.);
}

struct Splat{
  @builtin(position) clip:vec4f,
  @location(0) @interpolate(flat) position:vec4f,
  @location(1) @interpolate(flat) attrib:vec4f,
  @location(2) @interpolate(flat) movement:vec4f,
  @location(3) @interpolate(flat) tag:vec4f,
}
fn splat(i:u32,k:u32,wide:bool)->Splat{
  let a=sites[k];
  let index=slot(a.prop.x);
  let b=worlds[index];
  let pos=sitePosition(a);
  let h=a.rest.w*patchInfo.origin.w;
  let q=project(pos);
  let cd=smoothstep(.9,4.8,a.aux.w);
  let radius=mix(.029+.121*pow(hash(f32(k)+.77),3.),1.03,cd);
  let extent=select(radius,2.44,wide)*h;
  var alive=a.pos.w>0. && q.w>0. && extent>q.w*.0001;
  let cut=view.cut.w==b.y.w;
  let distanceToPlane=dot(pos-b.center.xyz,view.cut.xyz);
  if(cut&&distanceToPlane>h*radius){alive=false;}
  let offset=corner(i)*extent/(view.right.w*vec2f(view.forward.w,1.))*1.26;
  let projected=select(vec4f(2.,2.,0.,1.),vec4f(q.xy+offset,q.zw),alive);
  let movement=(pos-b.center.xyz)/b.center.w-worldCoord(b,a.rest.xyz);
  return Splat(projected,vec4f(pos,h),vec4f(radius,f32(index),a.aux.w,f32(k)),
    vec4f(movement,a.vel.w),vec4f(length(a.rest.xyz),a.prop.w,cd,min(4096.,dot(movement,movement))));
}
@vertex fn surfaceSite(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Splat{return splat(i,k,false);}
@vertex fn smoothSite(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Splat{return splat(i,k,true);}

struct Skin{ @location(0) data:vec4f,@builtin(frag_depth) depth:f32 }
@fragment fn zpass(f:Splat)->Skin{
  let ray=dir(f.clip.xy);
  let h=f.position.w;
  let center=f.position.xyz;
  let t=dot(ray,center);
  let diff=(t*ray-center)/h;
  let s=f.attrib.x*f.attrib.x-dot(diff,diff);
  if(s<0.){discard;}
  let b=worlds[u32(f.attrib.y)];
  let extent=sqrt(s)*h;
  var depth=t-extent;
  var cut=0.;
  if(view.cut.w==b.y.w){
    let normal=view.cut.xyz;
    if(dot(depth*ray-b.center.xyz,normal)>0.){
      let tplane=dot(b.center.xyz,normal)/dot(ray,normal);
      if(tplane<depth||tplane>t+extent){discard;}
      depth=tplane;cut=1.;
    }
  }
  return Skin(vec4f(depth,f.attrib.y+1.,h,cut),zbuf(depth*dot(ray,view.forward.xyz)));
}

struct Samples{
 @location(0) displacement:vec4f, @location(1) grad:vec4f, @location(2) attributes:vec4f
}
// Reconstruct a continuous surface by accumulating the local material
// displacement and the gradient of a compact kernel at the front interface.
@fragment fn gatherSite(f:Splat)->Samples{
  let top=textureLoad(front,vec2i(f.clip.xy),0);
  if(top.y!=f.attrib.y+1.){discard;}
  let p=dir(f.clip.xy)*top.x;
  let v=(p-f.position.xyz)/f.position.w;
  let kernel=1.-dot(v,v)*.161;
  if(kernel<=0.){discard;}
  let w=kernel*kernel*kernel;
  return Samples(f.movement*w,vec4f(v*w,w),f.tag*w);
}

@fragment fn melt(@builtin(position) pixel:vec4f)->Result{
  let ij=vec2i(pixel.xy);
  let data=textureLoad(front,ij,0);
  if(data.y<=0.){discard;}
  let b=worlds[u32(data.y)-1u];
  let ray=dir(pixel.xy);
  let grad=textureLoad(gradients,ij,0);
  if(grad.w<.002){discard;}
  let disp=textureLoad(sums,ij,0)/grad.w;
  let tag=textureLoad(layers,ij,0)/grad.w;
  let heated=disp.w*b.other.y;
  let diff=ray*data.x-b.center.xyz;
  let actual=diff/b.center.w;
  let base=actual-disp.xyz;
  let n0=normalize(base);
  let density=tag.z;
  let layer=tag.x;
  let damage=max(tag.y,smoothstep(.32,1.,heated));
  let deviation=sqrt(max(0.,tag.w-dot(disp.xyz,disp.xyz)));
  let localStrain=deviation/max(.001,data.z/b.center.w);
  let shape=min(length(disp.xyz),localStrain*.55);
  let loose=1.-smoothstep(.06,.38,density);
  let cut=data.w;
  let changed=max(max(damage,loose),max(cut,smoothstep(.045,.36,shape)));
  let position=b.center.xyz+b.center.w*disp.xyz;
  let t=dot(ray,position);
  let closest=(t*ray-position)/b.center.w;
  let impact=length(closest);
  let shell=1.-changed;
  let thickness=max(.001,1.12/pixelRadius(b));
  let bound=1.+changed*.135;
  if(impact>bound+thickness&&changed<.9){discard;}
  let z=sqrt(max(0.,1.-impact*impact));
  let adjusted=normalize(closest-z*ray);
  let ideal=t-z*b.center.w;
  let depth=mix(data.x,ideal,shell);
  var normal=normalize(mix(adjusted,normalize(grad.xyz+.00001),changed*.72));
  let local=material(b,normalize(mix(adjusted,n0,changed)));
  let level=log2(310./pixelRadius(b)/max(.28,abs(dot(normal,ray))));
  let orig=sunlight(b,normal,local,-ray,i32(b.style.x),level);
  let noisePos=material(b,base);
  let veins=fbm(noisePos*21.+2.9*noise(noisePos*9.));
  let grain=noise(noisePos*387.);
  let eddies=fbm(noisePos*79.+.74*veins);
  let patchiness=(veins-.5)*.95+(eddies-.5)*.96+(grain-.5)*.37;
  let damageColor=select(vec3f(.196,.137,.108),vec3f(.44,.39,.355),b.other.x<0.)*(1.+patchiness);
  let light=.09+.88*max(0.,dot(normal,b.light.xyz));
  let ash=mix(damageColor*damageColor,vec3f(.29,.4,.48),select(0.,.9,b.style.y==2.))*light;
  let interior=select((1.-smoothstep(.64,.84,layer))*smoothstep(.025,.22,shape),0.,b.other.x<0.);
  let hot=max(0.,heated+interior*.84);
  let cracks=.28+.72*smoothstep(.014,.145,abs(veins-.5)+.12*grain);
  let dispersed=1.-smoothstep(.0,.57,density);
  let cooling=mix(hot*.79,log(1.+hot)*(.25+grain*1.17),dispersed);
  let temp=max(0.,cooling*(.92+patchiness*1.37))*mix(cracks,1.,smoothstep(1.3,4.,hot));
  let coverage=max(max(damage,interior),smoothstep(.44,.99,localStrain));
  var col=mix(orig,ash,coverage)+thermal(temp);
  col+=vec3f(.76,.17,.037)*max(0.,temp)*.025;
  if(heated<0.){col=mix(col,vec3f(.74,.87,.98)*light,sat(-heated));}
  if(cut>.5){
    let core=1.-smoothstep(.43,.515,layer);
    let crust=smoothstep(.84,1.,layer);
    let mantle=mix(vec3f(.30,.035,.006),vec3f(1.36,.22,.014),1.-layer);
    let internal=mix(mantle,vec3f(3.25,1.61,.48),core);
    col=mix(internal,ash,crust)*(.85+patchiness)+thermal(heated*.74);
  }
  let alpha=mix(1.-smoothstep(bound-thickness,bound+thickness,impact),1.,changed);
  return Result(vec4f(col,alpha),zbuf(depth*dot(ray,view.forward.xyz)));
}

@vertex fn spray(@builtin(vertex_index) i:u32,@builtin(instance_index) instance:u32)->Point{
  let index=instance/28u;
  let a=sites[index];
  let origin=sitePosition(a);
  let r=a.rest.w*patchInfo.origin.w;
  let speed=length(a.vel.xyz);
  let k=f32(instance);
  let s=rand3(k+12.29);
  let v=rand3(k+6.81);
  let sparse=1.-smoothstep(.29,7.9,a.aux.w);
  if(a.pos.w<=0.||sparse<=0.||a.prop.y==5.){
    return Point(vec4f(2.,2.,0.,1.),vec2f(0),vec3f(0));
  }
  let pair=sites[min(index+1u,u32(patchInfo.params.x)-1u)];
  let delta=sitePosition(pair)-origin;
  let bridge=select(0.,1.,length(delta)<16.*r && pair.pos.w>0.);
  let motion=normalize(a.vel.xyz+.00001);
  let pos=origin+(s-.5)*r*(.74+1.15*v.y)*sparse+v.x*bridge*delta+
      motion*(v.y-.5)*min(speed*39.*patchInfo.origin.w,r*3.6)*sparse;
  let q=project(pos);
  let px=r*view.screen.y/(max(1.,q.w)*view.right.w*2.);
  let c=corner(i);
  let radius=clamp(px*(.011+.029*pow(s.z,5.)),.57,4.);
  let tint=thermal(log(1.+max(.0,a.vel.w))*(.19+2.19*v.z))*(.39+s.y*.71)+vec3f(.029,.023,.019);
  return Point(vec4f(q.xy+c*2.*q.w*radius/view.screen.xy,q.zw),c,tint*sparse);
}
@fragment fn ember(f:Point)->@location(0) vec4f{
  let r=dot(f.uv,f.uv);
  if(r>1.){discard;}
  return vec4f(f.tint*(1.-.79*r),1.);
}