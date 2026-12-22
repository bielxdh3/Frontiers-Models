// Multiple length scales of Keplerian ring particles. The finer
// annular patches track the camera in co-moving orbital coordinates.
struct Ice {
  @builtin(position) pos:vec4f,
  @location(0) uv:vec2f,
  @location(1) tint:vec4f,
  @location(2) sun:vec3f,
  @location(3) seed:f32
}
@vertex fn iceVertex(@builtin(vertex_index) corner:u32,@builtin(instance_index) particle:u32)->Ice{
  let body=bodies[particle/262144u];
  let i=particle%262144u;
  let p=body.center.xyz/body.center.w;
  let pole=body.pole.xyz;
  let normalHeight=dot(p,pole);
  let nearest=-p+normalHeight*pole;
  let planeX=normalize(cross(pole,vec3f(0.,0.,1.)));
  let planeY=normalize(cross(planeX,pole));
  let localAngle=atan2(dot(nearest,planeY),dot(nearest,planeX));
  let u=card(corner);
  let step=i/65536u;
  let span=array<f32,4>(1.88,.29,.044,.0065)[step];
  let cell=span/256.;
  let rr=length(nearest);
  let row=floor(rr/cell)-128.+f32(i%256u);
  let r0=max(.1,row*cell);
  let period=frame.screen.w*body.misc.z*inverseSqrt(r0*r0*r0);
  let angleStep=tau/round(tau*r0/cell);
  let shifted=(localAngle-period)/angleStep;
  let column=floor(shifted)-128.+f32((i/256u)%256u);
  let random=u32(row)*751u+u32(abs(column-round(column*angleStep/tau)*tau/angleStep+4096.))*27011u;
  let theta=(column+hashUint(random))*angleStep+period;
  let radius=r0+cell*hashUint(random+190u);
  let rock=hashUint(random+1365u);
  let x=radius*(planeX*cos(theta)+planeY*sin(theta));
  let ice=ringMap(radius,body);
  let cc=p+x+pole*(hashUint(random+55u)-.5)*(.00019+cell*.46);
  let d=length(cc);
  let rad=cell*(.05+.32*pow(rock,4.8));
  let visible=(1.-smoothstep(.35,.49,d/span))*smoothstep(.009,.06,d/span);
  let pixels=clamp(rad*frame.screen.z/max(.00001,cc.z),.75,108.);
  let gone=cc.z<=0.||visible<.002||hashUint(random+68u)>ice.a*1.25;
  var point=pixelPosition(cc)+u*pixels;
  if(gone){point=vec2f(-1.);}
  let dir=body.light.xyz;
  let shade=select(1.,.47,dot(dir,x)<0.&&length(x-dot(dir,x)*dir)<1.);
  let color=mix(ice.rgb,vec3f(.79,.86,.95),.72)*(.39+1.32*hashUint(random+4u))*shade;
  return Ice(pixelClip(point,depthFor(cc.z*body.center.w)),u,vec4f(color,visible),dir,rock*7.);
}
@fragment fn iceFragment(v:Ice)->@location(0) vec4f{
  let k=vec3f(v.uv,v.seed);
  let bump=noise(k*3.);
  let r2=dot(v.uv,v.uv)+.47*(bump-.38);
  if(r2>.85){discard;}
  let n=normalize(vec3f(v.uv.x,-v.uv.y,-sqrt(1.-r2))+.34*vec3f(noise(k*17.),noise(k*8.),noise(k*7.))-.17);
  let light=dot(n,v.sun);
  let tint=(.27+1.25*max(0.,light))*(.48+.88*noise(k*6.))+.21*pow(1.-abs(n.z),5.);
  return vec4f(v.tint.rgb*tint,v.tint.a);
}