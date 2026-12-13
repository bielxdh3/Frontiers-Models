varying vec2 tex;
uniform sampler2D noiseMap;
uniform float phase,exposure,enhanced,ratio;
void main(){
 vec2 p=(tex-.5)*10.;
 float r=length(p)*ratio;
 vec2 dir=p/max(length(p),.0001);
 float edge=max(0.,r-1.);
 vec2 swirl=dir*.30+phase*.1;
 float w=texture2D(noiseMap,swirl).r;
 float x=texture2D(noiseMap,dir*1.24+vec2(edge*.37+phase,w*.06)).r;
 float v=texture2D(noiseMap,dir*3.43+vec2(-phase+edge*.16,w*.06)).r;
 float tongue=(.38*x+.62*v);
 float filaments=.14+.72*x+.31*w;
 float inner=exp(-edge*17.)*(.23+.62*tongue);
 float prominence=smoothstep(.47,.84,tongue-edge*(4.6-x*2.5))*.72;
 float haze=exp(-2.5*edge)*.39*filaments+exp(-edge*1.5)*.175;
 float ray=pow(max(0.,w),2.)*exp(-edge*2.35)*.14;
 float halo=haze+ray;
 vec3 sun=mix(vec3(1.,.69,.37),vec3(1.,.304,.062),enhanced);
 vec3 color=sun*(inner+prominence+halo)+vec3(1.,.57,.20)*exp(-edge*63.)*.61;
 color*=1.-smoothstep(3.4,4.94,r);
 gl_FragColor=vec4(color*sqrt(exposure),1.);
}

