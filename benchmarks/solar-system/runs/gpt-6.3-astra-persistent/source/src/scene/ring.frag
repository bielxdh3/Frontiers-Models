varying vec2 tex;
varying vec3 n,viewDir;
uniform sampler2D profile;
uniform float ringMin,ringMax,exposure,isSaturn,enhanced,kind;
uniform vec3 light,axis;
void main(){
 float u=tex.x;
 vec4 m=texture2D(profile,vec2(u,.5));
 float radial=mix(ringMin,ringMax,u);
 // n is the radial unit vector in the equatorial plane.
 vec3 r=normalize(n)*radial;
 float h=dot(r,light);
 float s=length(r-min(0.,h)*light);
 float shadow=mix(.105,1.,smoothstep(.96,1.035,s));
 float a=m.a;
 float stripes=sin(u*936.)*.07+sin(538.*u)*.055;
 vec3 base=mix(vec3(.34,.275,.218),vec3(1.,.91,.74),smoothstep(.02,.33,m.r))*(.94+stripes);
 if(isSaturn<.5){
   float e=abs(sin(u*19.+kind*3.));
   a=(.045+.46*pow(e,30.)+smoothstep(.95,.97,u)*.23)*(.42+enhanced*.58);
   base=kind==4.?vec3(.48,.34,.22):vec3(.64,.78,.85);
 }else{
   a=clamp(a*1.04,0.,.985);
   a*=1.-.72*(smoothstep(.686,.69,u)-smoothstep(.738,.743,u));
 }
 float irradiance=.43+.67*sqrt(abs(dot(axis,light)))+.13*enhanced;
 if(dot(axis,light)*dot(axis,normalize(viewDir))<0.) irradiance*=.73;
 gl_FragColor=vec4(base*shadow*irradiance*exposure,a);
 #include <colorspace_fragment>
}

