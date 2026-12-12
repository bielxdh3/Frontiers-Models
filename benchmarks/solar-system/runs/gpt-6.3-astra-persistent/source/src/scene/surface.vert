varying vec2 tex;
varying vec3 n, viewDir;
void main(){
  tex=uv;
  n=normalize(mat3(modelMatrix)*normal);
  vec4 point=modelViewMatrix*vec4(position,1.);
  viewDir=-point.xyz*mat3(viewMatrix);
  gl_Position=projectionMatrix*point;
}

