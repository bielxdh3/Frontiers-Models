fn stoneDistance(b:World,q:vec3f)->f32{
  let p=material(b,q);
  let n=normalize(p);
  let seed=b.y.w*.54;
  let h=noise(n*2.5+seed)*.19+noise(n*6.+seed)*.085+noise(n*16.+seed)*.027+noise(n*61.)*.007;
  let distortion=select(vec3f(.91,1.16,1.),vec3f(1.22,.82,1.05),b.style.x==20.);
  let v=length(p*distortion);
  return select(v-.814-h,length(p)-.951-h*.25,b.y.w==21.);
}
@vertex fn globe(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Quad{
  let b=worlds[k];
  let r=select(1.12,1.4,b.style.x>=19.);
  return rectangle(i,k,r);
}
@fragment fn disk(f:Quad)->Result{
  let b=worlds[f.index];
  let k=i32(b.style.x);
  let ray=dir(f.clip.xy);
  let R=b.center.w;
  let axis=b.y.xyz;
  let flattening=b.style.w;
  let c=b.center.xyz/R;
  let center=c+axis*dot(c,axis)*flattening;
  let line=ray+axis*dot(ray,axis)*flattening;
  let rayL=normalize(line);
  let along=dot(center,rayL);
  if(along<=0.){discard;}
  let near=along*rayL-center;
  let impact=length(near);
  let distFromEye=length(c);
  let px=min(3000.,view.screen.y*.5/(view.right.w*distFromEye));
  let d=max(.00004,.58/px);
  var radius=1.;
  if(k==19||k==20){
    if(impact>1.28){discard;}
    var a=1.32;
    var q=near-rayL*a;
    for(var i=0;i<26;i++){
      let delta=stoneDistance(b,q);
      if(delta<.0016){break;}
      a-=max(.0016,.59*delta);
      q=near-rayL*a;
      if(a<-.62){discard;}
    }
    if(stoneDistance(b,q)>.004){discard;}
    let e=vec3f(.004,0.,0.);
    let n=normalize(vec3f(stoneDistance(b,q+e.xyy)-stoneDistance(b,q-e.xyy),
      stoneDistance(b,q+e.yxy)-stoneDistance(b,q-e.yxy),stoneDistance(b,q+e.yyx)-stoneDistance(b,q-e.yyx)));
    let t=along-a;
    let col=sunlight(b,n,normalize(material(b,q)),-ray,k,log2(330./max(1.,px)));
    return Result(vec4f(col,1.),zbuf(t*R*dot(ray,view.forward.xyz)));
  }
  if(impact>radius+d+.066||(impact>radius+d&&(k==0||k==19||k==20))){discard;}
  let z=sqrt(max(0.,radius*radius-impact*impact));
  let q=near-rayL*z;
  let rayT=(along-z)/length(line);
  let norm=normalize(q+axis*dot(q,axis)*flattening);
  let local=normalize(material(b,q));
  let mu=sat(-dot(ray,norm));
  let mip=log2(330./max(1.,px)/max(.20,mu));
  let edge=1.-smoothstep(radius-d,radius+d,impact);
  var color=vec3f(0.);
  var opacity=edge;
  var depth=zbuf(rayT*R*dot(ray,view.forward.xyz));
  if(k==0){
    color=sunColor(b,norm,local,mu,mip);
    if(view.cut.w==b.y.w&&dot(q,view.cut.xyz)>0.){
      let plane=-dot(c,view.cut.xyz)/dot(ray,view.cut.xyz);
      let r=length(ray*plane-c);
      if(r>1.||plane<rayT){discard;}
      depth=zbuf(plane*R*dot(ray,view.forward.xyz));
      color=mix(vec3f(4.,3.5,2.6),vec3f(1.35,.24,.015),r)*(.72+.25*step(.28,r)+.18*step(.72,r)+.15*noise(ray*64.));
    }
  }else{
    if(edge>0.){color=sunlight(b,norm,local,-ray,k,mip);}
    if(impact>radius-d){
      let outer=air(b,norm,ray,max(0.,impact-radius),k);
      opacity=max(edge,sat(length(outer)*2.5));
      color=(color*edge+(1.-edge)*outer)/max(.0001,opacity);
    }
  }
  if(opacity<.002){discard;}
  return Result(vec4f(color,opacity),depth);
}
@vertex fn rings(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->Quad{
  return rectangle(i,k,worlds[k].rings.y+.03);
}
@fragment fn ringPixels(f:Quad)->Result{
  let b=worlds[f.index];
  let ray=dir(f.clip.xy);
  let axis=b.y.xyz;
  let dotV=dot(ray,axis);
  let t=dot(b.center.xyz,axis)/dotV;
  if(t<=0.){discard;}
  let q=(ray*t-b.center.xyz)/b.center.w;
  let rad=length(q);
  let footprint=max(fwidth(rad),.000001);
  if(rad<b.rings.x||rad>b.rings.y){discard;}
  let band=ringBand(rad,b,clamp(log2(footprint*3800.),.0,9.));
  let L=b.light.xyz;
  let night=1.-smoothstep(.965,1.025,length(q-L*min(0.,dot(q,L))));
  let lit=1.-.965*night;
  let cosS=dot(axis,L);
  let face=dotV*cosS<0.;
  let reflectance=.40+.8*sqrt(abs(cosS));
  let transmission=(1.-.80*band.w)*(.52+1.26*pow(sat(dot(ray,L)),5.));
  let color=band.rgb*band.rgb*vec3f(1.07,1.03,1.)*(.017+lit*select(transmission,reflectance,face));
  let alpha=(1.-pow(1.-min(.999,band.a),1./max(.27,sqrt(abs(dotV)))))*b.rings.z;
  if(alpha<.003){discard;}
  return Result(vec4f(color,alpha),zbuf(dot(ray,view.forward.xyz)*t));
}