// A cloud layer baked into an equirectangular sky once, on the GPU: scattered
// altocumulus lit from the sun's side over thin streaks of cirrus, projected on
// a flat layer so they crowd together towards the horizon. The result replaces
// the sky texture, so the background, the image-based light and the sea all
// reflect the same clouds.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const FRAGMENT = /* glsl */`
  precision highp float;
  uniform sampler2D source;
  uniform vec3 sunDir;
  uniform vec3 litWarm, litCool, shade;
  varying vec2 vUv;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p, int octaves) {
    float sum = 0.0, amp = 0.5;
    mat2 turn = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 8; i++) {
      if (i >= octaves) break;
      sum += amp * noise(p);
      p = turn * p + 7.1;
      amp *= 0.5;
    }
    return sum;
  }
  // puffs gathered into ragged groups, with clear sky between them
  float puffs(vec2 p) {
    vec2 warp = vec2(fbm(p * 0.7 + 3.0, 4), fbm(p * 0.7 + 11.0, 4)) - 0.5;
    vec2 q = p + warp * 1.6;
    float groups = smoothstep(0.3, 0.56, fbm(p * 0.23 + 19.0, 4));
    float body = fbm(q * 1.3, 7);
    return smoothstep(0.43, 0.68, body) * groups;
  }

  void main() {
    vec4 sky = texture2D(source, vUv);
    float phi = (vUv.x - 0.5) * 6.2831853, theta = (vUv.y - 0.5) * 3.14159265;
    vec3 d = vec3(cos(theta) * cos(phi), sin(theta), cos(theta) * sin(phi));
    if (d.y <= 0.0) { gl_FragColor = sky; return; }
    vec2 p = d.xz / (d.y + 0.075);
    vec2 toSun = normalize(sunDir.xz);
    float mu = max(dot(d, sunDir), 0.0);

    float cover = puffs(p * 0.85);
    // less cloud between the puff and the sun: that side catches the light
    float shadowed = puffs(p * 0.85 + toSun * 0.14);
    float lit = clamp(0.72 + (cover - shadowed) * 1.9 - cover * 0.14, 0.0, 1.0);
    vec3 light = mix(litCool, litWarm, pow(mu, 3.0)) * (1.0 + 2.2 * pow(mu, 24.0));
    vec3 cloud = mix(sky.rgb * 0.72 + shade, light, lit);
    // thin edges glow when the sun is behind them
    cloud += litWarm * pow(mu, 10.0) * (1.0 - cover) * 0.9;

    // long streaks of cirrus higher up
    vec2 w = mat2(0.86, -0.5, 0.5, 0.86) * p;
    float streak = smoothstep(0.52, 0.86, fbm(vec2(w.x * 0.33, w.y * 2.1) + fbm(w * 0.6, 3) * 1.4, 6));
    float wisps = streak * smoothstep(0.35, 0.6, fbm(w * 0.19 + 4.0, 3));

    float horizon = smoothstep(0.012, 0.085, d.y);
    vec3 color = mix(sky.rgb, light * 0.85 + sky.rgb * 0.25, wisps * 0.42 * horizon);
    color = mix(color, cloud, cover * 0.88 * horizon);
    gl_FragColor = vec4(color, 1.0);
  }
`;

/** Returns a new equirect texture: `source` with clouds. `sunDir` is world space. */
export function bakeClouds(renderer, source, sunDir) {
  const { width, height } = source.image;
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false,
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping
  });
  const material = new THREE.ShaderMaterial({
    uniforms: {
      source: { value: source },
      sunDir: { value: sunDir.clone().normalize() },
      litWarm: { value: new THREE.Color().setRGB(2.7, 1.4, 0.72) },
      litCool: { value: new THREE.Color().setRGB(1.5, 1.06, 0.96) },
      shade: { value: new THREE.Color().setRGB(0.05, 0.035, 0.06) }
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: FRAGMENT,
    depthTest: false, depthWrite: false
  });
  const quad = new FullScreenQuad(material);
  const previous = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  quad.render(renderer);
  renderer.setRenderTarget(previous);
  quad.dispose();
  material.dispose();
  target.texture.mapping = THREE.EquirectangularReflectionMapping;
  target.texture.userData.source = source.userData.source;
  return target.texture;
}
