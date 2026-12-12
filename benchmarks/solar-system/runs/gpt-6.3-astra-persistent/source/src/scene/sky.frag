varying vec2 tex;
uniform sampler2D dust;
uniform float gain;
void main(){
 // Stationary at infinity. The texture is a decorative, seamless seeded field.
 vec3 sky=texture2D(dust,tex*vec2(4.,4.)+vec2(.21,.25)).rgb;
 float fade=smoothstep(.0,.065,tex.y)*smoothstep(.0,.065,1.-tex.y);
 gl_FragColor=vec4(mix(vec3(.004,.008,.017),sky,gain*fade),1.);
}

