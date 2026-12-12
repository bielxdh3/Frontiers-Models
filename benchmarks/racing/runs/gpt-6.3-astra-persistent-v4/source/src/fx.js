import * as T from 'three'
import {seed,clamp} from './route.js'
import {surface} from './kit.js'
function exhaust(pipe){
 const material=new T.ShaderMaterial({name:'Exhaust flame',transparent:true,depthWrite:false,
   blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{time:pipe.u.time},
   vertexShader:`varying vec2 coord;
   void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float time;varying vec2 coord;
   void main(){
    float t=coord.y;
    float flicker=.792+.19*sin(17.*t-38.*time+4.*sin(coord.x*6.283+time*18.));
    vec3 fire=mix(vec3(.2,.77,3.2),vec3(1.58,.22,.028),smoothstep(.32,.91,t));
    gl_FragColor=vec4(fire,(1.-smoothstep(.014,1.,t))*flicker*.585);
   }`})
 const g=surface(9,9,(u,t)=>{
   const a=u*6.2831853,r=.043*(1.-t*t)*(.87+.28*Math.sin(t*5.))
   return [r*Math.cos(a),r*Math.sin(a)+.024*t,.622*t]
 })
 return Array.from({length:6},()=>{
   const rig=new T.Group();rig.visible=false;rig.name='Nitro jets'
   for(let i=0;i<4;i++)rig.add(new T.Mesh(g,material))
   pipe.scene.add(rig)
   return rig
 })
}
export class Effects{
 constructor(pipe){
   const N=510,geom=new T.BufferGeometry(),points=new Float32Array(3*N),tints=new Float32Array(N*4),sizes=new Float32Array(N)
   geom.setAttribute('position',new T.BufferAttribute(points,3))
   geom.setAttribute('tint',new T.BufferAttribute(tints,4))
   geom.setAttribute('radius',new T.BufferAttribute(sizes,1))
   this.fire=exhaust(pipe);this.geom=geom;this.items=[];this.rand=seed(3106);this.count=N
   const m=new T.ShaderMaterial({name:'Exhaust and tire mist',transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 tint;attribute float radius;varying vec4 c;
      void main(){c=tint;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(radius/(-p.z),1.,226.);}`,
    fragmentShader:`varying vec4 c;
      void main(){vec2 p=2.*gl_PointCoord-1.;float a=1.-dot(p,p);
      if(a<=0.)discard;
      gl_FragColor=vec4(c.rgb,c.a*a*a);}`})
   this.points=new T.Points(geom,m);this.points.name='Exhaust and contact';this.points.frustumCulled=false
   pipe.scene.add(this.points)
 }
 clear(){for(const f of this.fire)f.visible=false;this.items.length=0;this.geom.setDrawRange(0,0)}
 update(cars,dt,pipe){
   const R=this.rand
   for(let c of cars){
     let plume=c.boost>.15,slip=c.slip>.346,grit=['sand','dirt'].includes(c.ground)
     const rig=this.fire[c.id]
     rig.visible=plume
     if(plume){
        rig.position.set(c.x,c.y,c.z)
        rig.rotation.set(c.grade+c.pitch,-c.h,c.bank+c.roll,'YXZ')
        for(let i=0;i<4;i++){
           const jet=rig.children[i],left=i<2?-1:1
           jet.visible=!c.type||i%2===0
           jet.position.set(left*(c.type?.678:i%2?.724:.602),.263+(i%2)*.016,c.m.length/2-.013-(i%2)*.036)
           jet.scale.set(.92,.92,c.boost*(.49+R()*.84))
        }
     }
     if(!plume&&!slip&&!grit||Math.abs(c.v)<2)continue
     const x=Math.cos(c.h),z=Math.sin(c.h)
     for(let s of [-1,1]){
       if(plume)for(let j=0;j<3;j++){
         const l=s*(c.type?.68:.662)+(R()-.5)*.116,d=c.m.length/2+.156+R()*.352
         this.items.push({x:c.x+x*l-z*d,y:c.y+.264-d*Math.sin(c.grade)+l*Math.sin(c.bank),z:c.z+z*l+x*d,
          vx:-z*6,vy:.4+R()*.65,vz:x*6,size:.021+R()*.026,life:.027,age:0,color:R()<.63?[.27,1.12,4.6]:[3.74,1.2,.12],alpha:.643})
       }
       if(grit||slip){
         let l=s*.81
         this.items.push({x:c.x+x*l-z*c.m.rear,y:c.y+.17,z:c.z+z*l+x*c.m.rear,vx:R()*1.3-.7,vy:.6+R(),vz:R()*1.6-.8,
           size:.65+R()*.72,life:.83,age:0,color:grit?[.677,.469,.26]:[.613,.638,.699],alpha:(grit?.482:.263*c.slip)*(pipe.night?.216:1)})
       }
     }
   }
   const at=this.geom.attributes
   let cnt=0
   this.items=this.items.filter(p=>{
     if(p.age>p.life)return false
     const t=p.age/p.life
     at.position.setXYZ(cnt,p.x,p.y,p.z);at.radius.setX(cnt,pipe.screen.beauty.height*p.size*(.62+t))
     at.tint.setXYZW(cnt,...p.color,p.alpha*(1.-t)**1.33);cnt++
     p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.age+=dt
     return true
   })
   if(this.items.length>this.count)this.items.splice(0,this.items.length-this.count)
   for(let v of Object.values(at))v.needsUpdate=true
   this.geom.setDrawRange(0,Math.min(cnt,this.count))
 }
}
