varying vec2 tex;
varying vec3 n,viewDir;
uniform sampler2D surface,noiseMap,clouds,lights,profile;
uniform vec3 light,tint,axis;
uniform float kind,enhanced,exposure,phase,lighting,ringMin,ringMax,cloudPhase,small,details;
void main(){
 vec3 normal=normalize(n), view=normalize(viewDir);
 float mu=max(dot(normal,view),0.);
 float rim=1.-mu;
 float d=dot(normal,light);
 vec3 albedo=texture2D(surface,tex).rgb;
 vec3 color;
 if(kind==1.){
   // Multiscale solar granulation. The palette and time variation are illustrative.
   vec2 p=tex*vec2(2.,1.);
   float a=texture2D(noiseMap,p*3.+vec2(phase,0.)).r;
   float b=texture2D(noiseMap,p*13.+vec2(a*.07,phase*.35)).r;
   float granule=texture2D(noiseMap,p*5.+.04*b).g;
   float f=clamp(.5*albedo.r+.67*albedo.g+.29*a+.28*b+.19*granule-.56,.0,1.);
   f=clamp(f*1.14+small*.04,0.,1.);
   color=mix(vec3(.62,.033,.001),vec3(1.65,.37,.009),smoothstep(.0,.46,f));
   color=mix(color,vec3(1.78,1.02,.18),smoothstep(.40,1.,f));
   color=mix(mix(vec3(.86,.58,.28),vec3(1.74,1.48,1.00),f),color,enhanced);
   color*=.73+.34*sqrt(mu);
   color+=vec3(1.,.33,.04)*pow(rim,5.)*.95;
 }else{
   float spec=0.;
   float twilight=smoothstep(-.17,.23,d);
   float ambient=mix(.009,.05,enhanced)+enhanced*small*.079;
   float power=max(.0,d);
   float diffuse=pow(power+.0001,.86)*(1.15+.21*small)+ambient;
   float influence=0.;
   if(kind==2.){
     float water=smoothstep(.005,.065,albedo.b-albedo.r*.92);
     float cloud=texture2D(clouds,vec2(tex.x+cloudPhase,tex.y)).r;
     vec3 ocean=albedo*vec3(.85,1.18,1.55)+vec3(.002,.023,.068);
     albedo=mix(albedo*1.12,ocean,water);
     albedo=mix(albedo,vec3(1.),clamp(cloud*1.04,0.,1.));
     spec=pow(max(0.,dot(reflect(-light,normal),view)),64.)*water*(1.-cloud)*.54*twilight;
     influence=.79;
     ambient*=.53; diffuse=pow(power+.0001,.86)*1.24+ambient;
   }
   if(kind==3.) diffuse=pow(power+.0001,.73)*1.26+ambient*.5;
   if(kind==4.) albedo=pow(albedo,vec3(1.07))*vec3(1.25,1.,.89);
   if(kind==5.){
     albedo*=vec3(1.06,1.03,.96);
     float h=dot(light,axis);
     float t= -dot(normal,axis)/(abs(h)>.0001?h:.0001);
     float r=length(normal+light*t);
     if(t>0.&&r>ringMin&&r<ringMax){
       float a=texture2D(profile,vec2((r-ringMin)/(ringMax-ringMin),.5)).a;
       diffuse*=1.-smoothstep(.0,.05,abs(h))*a*.72;
     }
   }
   if(kind==6.||kind==7.){
     float band=.976+.035*sin(tex.y*112.)+.023*sin(tex.y*62.);
     if(kind==6.) albedo=mix(albedo*vec3(.67,.92,1.1),vec3(.29,.69,.78),.35)*band;
     if(kind==7.) albedo=mix(vec3(.21,.54,.72)*(.75+.82*albedo.g),albedo*vec3(1.,1.16,1.28),.14+.73*enhanced)*band;
   }
   if(kind==8.)albedo*=vec3(1.17,1.14,1.09);
   if(kind==10.)albedo=mix(vec3(.029,.026,.019),albedo*vec3(.45,.18,.115),.67);
   if(kind==9.){
    albedo=albedo*vec3(1.36,.87,.56)+vec3(.14,.04,.012)*pow(rim,1.75);
    influence=.73;
   }
   // A modest fill keeps the night-side silhouette legible in enhanced mode.
   diffuse+=smoothstep(-.6,.23,d)*.068*enhanced;
   color=albedo*diffuse*lighting+spec;
   color=color/(1.+.27*color);
   if(kind==2.){
     vec3 night=texture2D(lights,tex).rgb;
     color+=max(night-vec3(.014,.016,.036),vec3(0.))*(1.-smoothstep(-.27,.01,d))*.8;
   }
   color+=tint*pow(rim,kind==9.?2.15:3.35)*(.14+influence+.2*small)*(.12+.88*twilight);
   color+=vec3(.006,.009,.017)*enhanced*rim;
 }
 gl_FragColor=vec4(color*exposure,1.);
 #include <colorspace_fragment>
}

