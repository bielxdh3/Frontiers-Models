// Shader sources. Three.js prepends "#version 300 es" and precision statements to ShaderMaterial
// programs, so GLSL ES 3.00 features (integer hashing, textureGrad) are available everywhere.

// ---- deterministic noise ------------------------------------------------------------------------
// Smooth value noise read from a seeded 64^3 RGBA lattice texture (see noiseTexture() in bake.js).
// The fractional coordinate is warped with a quintic so plain trilinear filtering yields C2 noise.
// A texture lookup instead of an arithmetic hash keeps the translated shader small: with hash-based
// noise the D3D shader compiler needed more than 20 s for a single planet recipe.
// Octave loops are written out as constant-guarded blocks and use textureLod (no implicit
// derivative), so every lookup is legal inside flow control and the compiler has nothing to unroll.
export const NOISE = /* glsl */`
uniform highp sampler3D uNoise;
const mat3 NROT = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64);
vec4 noise4(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return textureLod(uNoise, (i + f + 0.5) * 0.015625, 0.0);
}
vec3 hash33(vec3 p) { return texelFetch(uNoise, ivec3(mod(floor(p), 64.0)), 0).rgb; }
float gnoise(vec3 p) { return noise4(p).r * 2.0 - 1.0; }
#define OCTAVE(expr) p = NROT * p * 2.03 + vec3(17.13, 3.71, 9.27); a *= 0.5; s += a * (expr); n += a;
float fbm(vec3 p, int oct) {
  float a = 0.5, n = 0.5, s = 0.5 * gnoise(p);
  if (oct > 1) { OCTAVE(gnoise(p)) }
  if (oct > 2) { OCTAVE(gnoise(p)) }
  if (oct > 3) { OCTAVE(gnoise(p)) }
  if (oct > 4) { OCTAVE(gnoise(p)) }
  if (oct > 5) { OCTAVE(gnoise(p)) }
  if (oct > 6) { OCTAVE(gnoise(p)) }
  return s / n;
}
float rnoise(vec3 p) { float r = 1.0 - abs(gnoise(p)); return r * r; }
float ridged(vec3 p, int oct) {
  float a = 0.5, n = 0.5, s = 0.5 * rnoise(p);
  if (oct > 1) { OCTAVE(rnoise(p)) }
  if (oct > 2) { OCTAVE(rnoise(p)) }
  if (oct > 3) { OCTAVE(rnoise(p)) }
  if (oct > 4) { OCTAVE(rnoise(p)) }
  if (oct > 5) { OCTAVE(rnoise(p)) }
  return s / n;
}
vec3 vnoise3(vec3 p) { return noise4(p).gba * 2.0 - 1.0; }
vec3 fbm3(vec3 p, int oct) {                       // three decorrelated fBm values from one lookup per octave
  float a = 0.5, n = 0.5; vec3 s = 0.5 * vnoise3(p);
  if (oct > 1) { OCTAVE(vnoise3(p)) }
  if (oct > 2) { OCTAVE(vnoise3(p)) }
  if (oct > 3) { OCTAVE(vnoise3(p)) }
  if (oct > 4) { OCTAVE(vnoise3(p)) }
  return s / n;
}
vec3 warp3(vec3 q, float amt, int oct) { return q + amt * fbm3(q + vec3(13.7, 71.3, 37.9), oct); }
`;

// ---- helpers shared by bake recipes ------------------------------------------------------------
export const BAKE_HELPERS = /* glsl */`
float gLon, gLat;                      // degrees: east longitude and latitude of the texel being baked
// Point the mask helpers at another direction. Recipes call setLL(warped p) before placing named
// features, so hand-placed ellipses get organic outlines, and setLL(p) to return to the true texel.
void setLL(vec3 p) { gLat = degrees(asin(clamp(p.y, -1.0, 1.0))); gLon = degrees(atan(-p.z, p.x)); }
vec3 sph(float lonDeg, float latDeg) {
  float lo = radians(lonDeg), la = radians(latDeg);
  return vec3(cos(la) * cos(lo), sin(la), -cos(la) * sin(lo));
}
float angTo(vec3 p, float lonDeg, float latDeg) { return degrees(acos(clamp(dot(p, sph(lonDeg, latDeg)), -1.0, 1.0))); }
// soft circular patch: 1 inside, 0 beyond radDeg, edge softness as a fraction of the radius
float capMask(vec3 p, float lonDeg, float latDeg, float radDeg, float soft) {
  return 1.0 - smoothstep(radDeg * (1.0 - soft), radDeg, angTo(p, lonDeg, latDeg));
}
// soft elliptical patch in a local tangent frame (rx east-west, ry north-south, degrees)
float ellMask(vec3 p, float lonDeg, float latDeg, float rx, float ry, float soft) {
  float dl = mod(gLon - lonDeg + 540.0, 360.0) - 180.0;
  vec2 d = vec2(dl * cos(radians(latDeg)), gLat - latDeg) / vec2(rx, ry);
  return (1.0 - smoothstep(1.0 - soft, 1.0, length(d))) * step(abs(dl), 170.0);
}
// Super-Gaussian dome that equals 0.42 exactly on the ellipse outline. Recipes SUM several of these
// and threshold near 0.42: touching neighbours merge into one region, separated ones stay apart.
float ellG(float lonDeg, float latDeg, float rx, float ry) {
  float dl = mod(gLon - lonDeg + 540.0, 360.0) - 180.0;
  vec2 d = vec2(dl * cos(radians(latDeg)), gLat - latDeg) / vec2(rx, ry);
  float r2 = dot(d, d);
  return exp(-0.8675 * r2 * r2);
}
float bandMask(float latDeg, float c, float halfWidth, float soft) {
  return 1.0 - smoothstep(halfWidth, halfWidth + soft, abs(latDeg - c));
}
// Cratered terrain from a 3D cell lattice (seamless on the sphere).
// Returns relief (rim > 0, floor < 0); 'bright' accumulates fresh ejecta/ray brightness.
float craters(vec3 p, float freq, float density, float seed, float fresh, inout float bright) {
  vec3 q = p * freq; vec3 ci = floor(q); float h = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 cell = ci + vec3(float(x), float(y), float(z));
    vec3 r1 = hash33(cell + seed);
    if (r1.x > density) continue;
    vec3 r2 = hash33(cell + seed + 23.0);
    vec3 c = cell + 0.5 + (r2 - 0.5) * 0.6;
    float R = mix(0.14, 0.42, r1.y * r1.y);
    float d = length(q - c) / R;
    if (d < 2.3) {
      float age = r1.z;
      float bowl = d < 1.0 ? (d * d - 1.0) : 0.0;
      float rim = exp(-(d - 1.0) * (d - 1.0) * 14.0) * 0.4;
      h += (bowl * 0.85 + rim) * R * mix(1.0, 0.3, age);
      if (age < fresh) {
        vec3 dir = normalize(q - c);
        float streak = smoothstep(-0.1, 0.5, gnoise(dir * 5.0 + cell * 1.7));
        bright += (streak * exp(-d * 1.1) * 1.6 * (1.0 - smoothstep(1.5, 2.3, d)) + (d < 1.0 ? 0.5 : 0.0)) * (1.0 - age / max(fresh, 1e-4));
      }
    }
  }
  return h;
}
// A named impact feature with rays (hand-placed): returns ray brightness, relief through 'h'.
float rayCrater(vec3 p, float lonDeg, float latDeg, float radDeg, float rayDeg, inout float h) {
  vec3 c = sph(lonDeg, latDeg);
  float a = degrees(acos(clamp(dot(p, c), -1.0, 1.0)));
  float d = a / radDeg;
  h += (d < 1.0 ? (d * d - 1.0) * 0.7 : 0.0) * 0.05 + exp(-(d - 1.0) * (d - 1.0) * 12.0) * 0.03;
  vec3 dir = normalize(p - c * dot(p, c) + vec3(1e-6, 0.0, 0.0));
  float streak = smoothstep(-0.05, 0.5, gnoise(dir * 6.0 + c * 31.0)) * smoothstep(-0.3, 0.3, gnoise(dir * 15.0 + c * 7.0));
  return (streak * exp(-a / rayDeg) + (d < 1.2 ? 0.6 : 0.0)) * (1.0 - smoothstep(rayDeg * 2.5, rayDeg * 3.5, a));
}
`;

// ---- full-screen bake pass ---------------------------------------------------------------------
export const BAKE_VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
export const bakeFrag = (recipeGlsl, entry = 'surface') => /* glsl */`
varying vec2 vUv;
uniform float uSeed;
uniform sampler2D uMask;
${NOISE}
${BAKE_HELPERS}
${recipeGlsl}
void main() {
  float lon = (vUv.x - 0.5) * 6.28318530718, lat = (vUv.y - 0.5) * 3.14159265359;
  gLon = degrees(lon); gLat = degrees(lat);
  vec3 p = vec3(cos(lat) * cos(lon), sin(lat), -cos(lat) * sin(lon));
  vec4 s = ${entry}(p);
  gl_FragColor = vec4(pow(clamp(s.rgb, 0.0, 1.0), vec3(1.0 / 2.2)), clamp(s.a, 0.0, 1.0));
}
`;

// ---- bodies ------------------------------------------------------------------------------------
export const BODY_VERT = /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
uniform mat3 uNormalW;
varying vec3 vDir;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec3 vRelW;
void main() {
  vDir = normalize(position);
  vNormalW = normalize(uNormalW * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  vRelW = wp.xyz - modelMatrix[3].xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
  #include <logdepthbuf_vertex>
}
`;

export const BODY_FRAG = /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D uMap;
uniform vec2 uMapSize;
uniform float uHasMap;
uniform vec3 uColor;
uniform sampler2D uAux;
uniform float uAuxOn;
uniform float uCloudShift;
uniform vec3 uSunDir;
uniform mat3 uRotW;
uniform float uBump, uAmbient, uLunar, uWrap, uSpec, uNight, uGain;
uniform vec3 uAtmoColor;
uniform float uAtmoRim;
uniform vec3 uTwilight;
uniform vec4 uRing;
uniform sampler2D uRingTex;
uniform float uRadius;
uniform vec4 uOcc[4];
uniform int uOccCount;
uniform float uSunAngR;
uniform vec3 uShadowTint;
uniform vec3 uTint;
uniform float uTintAmount;
varying vec3 vDir;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec3 vRelW;

float sunVisibility(vec3 P) {
  float vis = 1.0;
  for (int i = 0; i < 4; i++) {
    if (i >= uOccCount) break;
    vec3 toOcc = uOcc[i].xyz - P;
    float dist = length(toOcc);
    float along = dot(toOcc, uSunDir);
    if (along <= 0.0 || dist <= uOcc[i].w) continue;
    float b = asin(clamp(uOcc[i].w / dist, 0.0, 1.0));
    float sep = atan(length(cross(toOcc, uSunDir)), along);
    float a = uSunAngR;
    float f;
    if (sep >= a + b) f = 0.0;
    else if (sep <= abs(a - b)) f = b >= a ? 1.0 : (b * b) / (a * a);
    else {
      float x = (a * a - b * b + sep * sep) / (2.0 * sep);
      float y = sqrt(max(a * a - x * x, 0.0));
      float area = a * a * acos(clamp(x / a, -1.0, 1.0)) + b * b * acos(clamp((sep - x) / b, -1.0, 1.0)) - sep * y;
      f = clamp(area / (PI * a * a), 0.0, 1.0);
    }
    vis *= 1.0 - f;
  }
  return vis;
}
float ringShadow(vec3 P) {
  if (uRing.z <= 0.0) return 1.0;
  vec3 n = uRotW[1];
  float dn = dot(uSunDir, n);
  if (abs(dn) < 1e-4) return 1.0;
  float t = -dot(P, n) / dn;
  if (t <= 0.0) return 1.0;
  float r = length(P + uSunDir * t) / uRadius;
  if (r < uRing.x || r > uRing.y) return 1.0;
  float op = texture2D(uRingTex, vec2((r - uRing.x) / (uRing.y - uRing.x), 0.5)).a;
  return 1.0 - op * uRing.z;
}
void main() {
  #include <logdepthbuf_fragment>
  vec3 d = normalize(vDir);
  float lat = asin(clamp(d.y, -1.0, 1.0));
  float u1 = atan(-d.z, d.x) * 0.15915494309 + 0.5;
  float u2 = fract(u1 + 0.5) - 0.5;
  vec2 gA = vec2(dFdx(u1), dFdy(u1)), gB = vec2(dFdx(u2), dFdy(u2));
  vec2 gu = dot(gA, gA) < dot(gB, gB) ? gA : gB;
  float v = lat * 0.31830988618 + 0.5;
  vec2 uv = vec2(u1, v);
  vec2 ddx = vec2(gu.x, dFdx(v)), ddy = vec2(gu.y, dFdy(v));
  vec4 tex = textureGrad(uMap, uv, ddx, ddy);
  vec3 albedo = mix(uColor, pow(tex.rgb, vec3(2.2)), uHasMap);
  albedo = mix(albedo, dot(albedo, vec3(0.2126, 0.7152, 0.0722)) * uTint * 1.6, uTintAmount);

  vec3 Ng = normalize(vNormalW);
  vec3 N = Ng;
  #ifdef USE_BUMP
  if (uHasMap > 0.5 && uBump > 0.0) {
    vec2 ts = 1.0 / uMapSize;
    float hE = textureGrad(uMap, uv + vec2(ts.x, 0.0), ddx, ddy).a - textureGrad(uMap, uv - vec2(ts.x, 0.0), ddx, ddy).a;
    float hN = textureGrad(uMap, uv + vec2(0.0, ts.y), ddx, ddy).a - textureGrad(uMap, uv - vec2(0.0, ts.y), ddx, ddy).a;
    float cl = max(cos(lat), 0.12);
    vec3 eL = normalize(vec3(d.z, 0.0, -d.x) + vec3(1e-6, 0.0, 0.0));
    vec3 nL = cross(d, eL);
    float kE = hE / (2.0 * ts.x * 6.28318530718 * cl), kN = hN / (2.0 * ts.y * 3.14159265359);
    N = normalize(Ng - uBump * (kE * (uRotW * eL) + kN * (uRotW * nL)));
  }
  #endif

  vec3 L = uSunDir;
  vec3 V = normalize(-vPosW);
  float mu0g = dot(Ng, L);
  float mu0 = dot(N, L);
  float mu = max(dot(N, V), 1e-3);
  float lam = clamp((mu0 + uWrap) / (1.0 + uWrap), 0.0, 1.0);
  float ls = mu0 > 0.0 ? min(2.0 * mu0 / (mu0 + mu), 1.6) : 0.0;
  float diff = mix(lam, ls, uLunar) * smoothstep(-0.03 - uWrap, 0.05 - uWrap * 0.5, mu0g);
  float vis = ringShadow(vRelW) * sunVisibility(vRelW);
  vec3 sunCol = mix(uTwilight, vec3(1.0), smoothstep(0.0, 0.2, mu0g));
  vec3 light = sunCol * diff * vis + uShadowTint * diff * (1.0 - vis);
  vec3 col = albedo * (light + uAmbient);

  #ifdef USE_AUX
  if (uAuxOn > 0.5) {
    vec4 aux = textureGrad(uAux, uv, ddx, ddy);
    vec2 cuv = uv + vec2(uCloudShift, 0.0);
    float cloud = textureGrad(uAux, cuv, ddx, ddy).r;
    float lamG = clamp((mu0g + 0.12) / 1.12, 0.0, 1.0);
    vec3 Hh = normalize(L + V);
    float glint = pow(max(dot(Ng, Hh), 0.0), 110.0) * 1.3 + pow(max(dot(Ng, Hh), 0.0), 16.0) * 0.1;
    col += sunCol * glint * aux.b * uSpec * vis * step(0.0, mu0g);
    float cshadow = textureGrad(uAux, cuv + vec2(0.004, 0.002), ddx, ddy).r;
    col *= 1.0 - 0.32 * cshadow * smoothstep(0.0, 0.3, mu0g);
    vec3 cloudCol = vec3(0.96, 0.97, 1.0) * (sunCol * lamG * vis + uAmbient + uShadowTint * (1.0 - vis));
    col = mix(col, cloudCol, smoothstep(0.02, 0.85, cloud) * 0.94);
    float nightSide = 1.0 - smoothstep(-0.16, 0.02, mu0g);
    col += vec3(1.0, 0.74, 0.42) * aux.g * uNight * nightSide * (1.0 - cloud * 0.75);
  }
  #endif

  float rim = pow(1.0 - max(dot(Ng, V), 0.0), 3.2);
  col += uAtmoColor * uAtmoRim * rim * smoothstep(-0.12, 0.3, mu0g) * (0.35 + 0.65 * vis);

  gl_FragColor = vec4(col * uGain, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ---- atmosphere shell (additive limb glow) -----------------------------------------------------
export const ATMO_VERT = /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vPosW;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
  #include <logdepthbuf_vertex>
}
`;
export const ATMO_FRAG = /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uCenter;
uniform float uR, uRAtm, uStrength, uSquash;
uniform vec3 uSunDir, uColor, uSunset, uPole;
varying vec3 vPosW;
// stretch space along the pole so an oblate planet becomes a sphere of its equatorial radius
vec3 sq(vec3 v) { return v + uPole * dot(v, uPole) * (uSquash - 1.0); }
void main() {
  #include <logdepthbuf_fragment>
  vec3 ray = normalize(vPosW);
  vec3 ro = sq(-uCenter), rd = normalize(sq(ray));
  float b = length(ro - rd * dot(ro, rd));
  float x = (b - uR) / (uRAtm - uR);
  float glow = b >= uR ? exp(-x * 3.6) * (1.0 - smoothstep(0.7, 1.0, x)) : pow(b / uR, 14.0) * 0.55;
  vec3 n = normalize(vPosW - uCenter);
  float mu0 = dot(n, uSunDir);
  float fwd = pow(max(dot(ray, uSunDir), 0.0), 5.0);
  float day = smoothstep(-0.26 - 0.35 * fwd, 0.22, mu0);
  vec3 col = mix(uSunset, uColor, smoothstep(-0.08, 0.38, mu0));
  gl_FragColor = vec4(col * glow * day * uStrength * (1.0 + 1.8 * fwd), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ---- planetary rings ---------------------------------------------------------------------------
export const RING_VERT = /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute float aRad;
varying float vRad;
varying vec3 vPosW;
varying vec3 vRelW;
void main() {
  vRad = aRad;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  vRelW = wp.xyz - modelMatrix[3].xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
  #include <logdepthbuf_vertex>
}
`;
export const RING_FRAG = /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D uRingTex;
uniform vec4 uRing;
uniform vec3 uSunDir;
uniform mat3 uRotW;
uniform float uRadius, uOpacity, uGain, uAmbient;
varying float vRad;
varying vec3 vPosW;
varying vec3 vRelW;
void main() {
  #include <logdepthbuf_fragment>
  float t = (vRad - uRing.x) / (uRing.y - uRing.x);
  vec4 rt = texture2D(uRingTex, vec2(t, 0.5));
  float op = rt.a * uOpacity;
  if (op < 0.003) discard;
  vec3 n = uRotW[1];
  vec3 V = normalize(-vPosW);
  float sunSide = dot(uSunDir, n), viewSide = dot(V, n);
  // shadow of the oblate planet: squash space along the pole so the planet becomes a sphere
  float k = 1.0 / uRing.w;
  vec3 Ps = vRelW + n * dot(vRelW, n) * (k - 1.0);
  vec3 Ls = normalize(uSunDir + n * sunSide * (k - 1.0));
  float bq = dot(Ps, Ls);
  float shadow = 1.0;
  if (bq < 0.0) shadow = smoothstep(0.985, 1.02, sqrt(max(dot(Ps, Ps) - bq * bq, 0.0)) / uRadius);
  float incid = pow(abs(sunSide), 0.35);
  vec3 col;
  if (sunSide * viewSide > 0.0) col = rt.rgb * (0.25 + 0.75 * incid);
  else col = rt.rgb * 2.6 * (1.0 - rt.a) * (1.0 - rt.a) * incid;
  col = col * shadow + rt.rgb * uAmbient;
  gl_FragColor = vec4(col * uGain, op);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ---- the Sun (animated photosphere) and its corona billboard -----------------------------------
export const SUN_FRAG = /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uTime, uGain;
varying vec3 vDir;
varying vec3 vNormalW;
varying vec3 vPosW;
${NOISE}
void main() {
  #include <logdepthbuf_fragment>
  vec3 p = normalize(vDir);
  float mu = max(dot(normalize(vNormalW), normalize(-vPosW)), 0.0);
  float t = uTime;
  float gran = fbm(p * 34.0 + vec3(0.0, t * 0.06, t * 0.02), 3);
  float cells = fbm(p * 7.0 + vec3(t * 0.012, 0.0, t * 0.009), 4);
  float latBand = smoothstep(0.6, 0.34, abs(p.y)) * smoothstep(0.04, 0.16, abs(p.y));
  float sn = fbm(p * 11.0 + vec3(41.0, t * 0.0015, 7.0), 3) * (0.55 + 0.45 * fbm(p * 2.6 + 9.0, 2));
  float penumbra = smoothstep(0.3, 0.36, sn) * latBand, umbra = smoothstep(0.38, 0.43, sn) * latBand;
  float faculae = smoothstep(0.2, 0.5, fbm(p * 9.0 + vec3(3.0, 11.0, t * 0.004), 3)) * latBand;
  float limb = 0.34 + 0.66 * pow(mu, 0.5);
  vec3 col = mix(vec3(0.98, 0.33, 0.05), vec3(1.0, 0.80, 0.40), limb) * (0.55 + 0.45 * limb);
  col *= 1.0 + 0.1 * gran + 0.1 * cells + 0.16 * faculae * (1.0 - mu);
  col *= 1.0 - 0.4 * penumbra - 0.42 * umbra;
  gl_FragColor = vec4(col * uGain, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
export const CORONA_VERT = /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
uniform float uSize;
varying vec2 vQ;
void main() {
  vQ = position.xy;
  vec4 mv = viewMatrix * vec4(modelMatrix[3].xyz, 1.0);
  mv.xy += position.xy * uSize;
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}
`;
export const CORONA_FRAG = /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uTime, uGain, uScale;
varying vec2 vQ;
${NOISE}
void main() {
  #include <logdepthbuf_fragment>
  float r = length(vQ) * uScale;                 // in solar radii
  if (r < 0.9) discard;
  float ang = atan(vQ.y, vQ.x);
  vec3 dir = vec3(cos(ang), sin(ang), 0.0);
  float streams = 0.6 + 0.4 * fbm(dir * 2.6 + vec3(0.0, 0.0, uTime * 0.01), 3) + 0.25 * fbm(dir * 9.0 + vec3(5.0, 0.0, uTime * 0.02), 2);
  float glow = pow(max(r, 1.0), -3.4) * streams + 0.007 * pow(max(r, 1.0), -1.6);
  glow *= 1.0 - smoothstep(uScale * 0.6, uScale, r);
  glow *= smoothstep(0.9, 1.02, r);
  vec3 col = mix(vec3(0.95, 0.86, 0.78), vec3(1.0, 0.93, 0.82), exp(-(r - 1.0) * 1.3));
  gl_FragColor = vec4(col * glow * uGain, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ---- soft round glow billboard (comet coma); uses CORONA_VERT -----------------------------------
export const GLOW_FRAG = /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uColor;
uniform float uOpacity;
varying vec2 vQ;
void main() {
  #include <logdepthbuf_fragment>
  float r2 = dot(vQ, vQ);
  if (r2 > 1.0) discard;
  float g = (exp(-r2 * 7.0) + 0.25 * exp(-r2 * 1.6)) * (1.0 - r2);
  gl_FragColor = vec4(uColor * g * uOpacity, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ---- constant-pixel-size dots so far-away bodies stay visible ------------------------------------
export const DOT_VERT = /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 aColor;
attribute float aSize;
attribute float aAlpha;
uniform float uPixelRatio;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vColor = aColor; vAlpha = aAlpha;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uPixelRatio;
  #include <logdepthbuf_vertex>
}
`;
export const DOT_FRAG = /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
varying vec3 vColor;
varying float vAlpha;
void main() {
  #include <logdepthbuf_fragment>
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r = length(q);
  float a = (1.0 - smoothstep(0.35, 1.0, r)) * vAlpha;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vColor * (0.8 + 0.6 * (1.0 - smoothstep(0.0, 0.45, r))), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ---- star field and baked Milky Way --------------------------------------------------------------
export const STAR_VERT = /* glsl */`
attribute vec3 aColor;
attribute float aMag;
uniform float uPixelRatio, uBrightness, uFovScale;
varying vec3 vColor;
varying float vI;
void main() {
  vec4 mv = viewMatrix * vec4(position, 0.0);
  gl_Position = projectionMatrix * vec4(mv.xyz, 1.0);
  gl_Position.z = gl_Position.w * 0.999999;
  float flux = aMag * uBrightness;
  float size = clamp(1.1 + sqrt(flux) * 2.3, 1.0, 5.5) * uFovScale;
  gl_PointSize = size * uPixelRatio;
  vI = clamp(flux, 0.0, 1.6);
  vColor = aColor;
}
`;
export const STAR_FRAG = /* glsl */`
varying vec3 vColor;
varying float vI;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float a = exp(-dot(q, q) * 3.2) * vI;
  gl_FragColor = vec4(vColor * a, 1.0);
  #include <colorspace_fragment>
}
`;
export const SKY_VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 mv = viewMatrix * vec4(position, 0.0);
  gl_Position = projectionMatrix * vec4(mv.xyz, 1.0);
  gl_Position.z = gl_Position.w * 0.999999;
}
`;
export const SKY_FRAG = /* glsl */`
uniform sampler2D uMap;
uniform float uBrightness;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  vec2 uv = vec2(atan(-d.z, d.x) * 0.15915494309 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830988618 + 0.5);
  vec3 c = pow(texture2D(uMap, uv).rgb, vec3(2.2));
  gl_FragColor = vec4(c * uBrightness, 1.0);
  #include <colorspace_fragment>
}
`;

// ---- fat lines with relative-to-eye precision (orbits, trails, overlays) --------------------------
export const LINE_VERT = /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 aLo;       // low part of the vertex position ("position" carries the high part)
attribute vec3 aTan;      // unit tangent of the curve
attribute float aSide;
attribute float aParam;
uniform vec3 uDHi, uDLo;
uniform float uWidth, uViewH, uTanHalf;
varying float vParam;
varying float vSide;
varying float vDist;
void main() {
  vec3 rel = (uDHi + position) + (uDLo + aLo);
  vec4 mv = viewMatrix * vec4(rel, 1.0);
  vec3 tg = mat3(viewMatrix) * aTan;
  float tl = length(tg);
  tg = tl > 0.0 ? tg / tl : vec3(1.0, 0.0, 0.0);
  vec3 side = cross(tg, normalize(mv.xyz));
  float sl = length(side);
  side = sl > 1e-5 ? side / sl : vec3(0.0, 1.0, 0.0);
  float px = 2.0 * uTanHalf * max(-mv.z, 0.0) / uViewH;
  // never thinner than ~1.6 px: a sub-pixel ribbon breaks into dashes, so thin lines get dimmer instead
  mv.xyz += side * aSide * max(uWidth, 1.6) * 0.5 * px;
  gl_Position = projectionMatrix * mv;
  vParam = aParam; vSide = aSide; vDist = length(mv.xyz);
  #include <logdepthbuf_vertex>
}
`;
export const LINE_FRAG = /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uColor;
uniform float uOpacity, uPhase, uBase, uMode, uDash, uNear, uWidth;
varying float vParam;
varying float vSide;
varying float vDist;
void main() {
  #include <logdepthbuf_fragment>
  float edge = (1.0 - smoothstep(0.35, 1.0, abs(vSide))) * min(1.0, uWidth / 1.6);
  if (uNear > 0.0) edge *= smoothstep(uNear, uNear * 3.0, vDist);   // do not stab through a body seen up close
  float a;
  if (uMode < 0.5) {                                  // orbit: brightest just behind the body
    float behind = fract(uPhase - vParam);
    a = mix(1.0, uBase, smoothstep(0.0, 0.7, behind));
  } else if (uMode < 1.5) {                           // trail: fades with age
    a = pow(1.0 - clamp(vParam, 0.0, 1.0), 1.6);
  } else {                                            // plain / dashed overlay
    a = uDash > 0.0 ? step(0.5, fract(vParam * uDash)) : 1.0;
  }
  a *= edge * uOpacity;
  if (a < 0.004) discard;
  gl_FragColor = vec4(uColor, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ---- belts: Keplerian particles advanced on the GPU -----------------------------------------------
export const BELT_VERT = /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec4 aOrb;      // a (au), e, mean anomaly at the rebase epoch (rad), mean motion (rad/day)
attribute vec3 aP;        // unit vector to periapsis (renderer axes)
attribute vec3 aQ;        // in-plane perpendicular
attribute vec2 aLook;     // size, brightness
uniform float uT;         // days since the rebase epoch
uniform float uMix, uHelio, uAuTrue, uPixelRatio, uSizeScale, uOpacity;
uniform vec3 uCam;        // camera position minus frame origin, display units
varying float vA;
void main() {
  float M = aOrb.z + aOrb.w * uT;
  float e = aOrb.y;
  float E = M + e * sin(M);
  for (int k = 0; k < 4; k++) E -= (E - e * sin(E) - M) / (1.0 - e * cos(E));
  vec3 pos = aOrb.x * ((cos(E) - e) * aP + sqrt(1.0 - e * e) * sin(E) * aQ);     // au
  float r = max(length(pos), 1e-6);
  float dE = uHelio * sqrt(r), dT = r * uAuTrue;
  float d = uMix <= 0.0 ? dE : (uMix >= 1.0 ? dT : exp(mix(log(dE), log(dT), uMix)));
  vec3 disp = pos / r * d - uCam;
  vec4 mv = viewMatrix * vec4(disp, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = max(-mv.z, 1e-3);
  float s = aLook.x * uSizeScale / dist;
  gl_PointSize = clamp(s, 1.7, 4.5) * uPixelRatio;
  vA = aLook.y * uOpacity * clamp(s / 1.7, 0.5, 1.0);
  #include <logdepthbuf_vertex>
}
`;
export const BELT_FRAG = /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uColor;
varying float vA;
void main() {
  #include <logdepthbuf_fragment>
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float a = (1.0 - smoothstep(0.3, 1.0, length(q))) * vA;
  if (a < 0.004) discard;
  gl_FragColor = vec4(uColor, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ---- static point clouds positioned relative to the camera (Oort cloud shell, comet tails) -------
export const CLOUD_VERT = /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute float aSize;
attribute float aAlpha;
attribute vec3 aColor;
uniform float uPixelRatio, uOpacity, uSizeScale, uMinPx, uMaxPx;
varying float vA;
varying vec3 vColor;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = max(-mv.z, 1e-6);
  float s = aSize * uSizeScale / dist;
  gl_PointSize = clamp(s, uMinPx, uMaxPx) * uPixelRatio;
  // particles that would be larger than the cap are seen from inside the cloud: fade them out instead of
  // drawing a few giant blobs
  vA = aAlpha * uOpacity * clamp(s / uMinPx, 0.2, 1.0) * (1.0 - smoothstep(uMaxPx * 0.7, uMaxPx * 1.6, s));
  vColor = aColor;
  #include <logdepthbuf_vertex>
}
`;
export const CLOUD_FRAG = /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
varying float vA;
varying vec3 vColor;
void main() {
  #include <logdepthbuf_fragment>
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float a = exp(-dot(q, q) * 2.4) * vA;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vColor * a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
