// Post chain. High: MSAA 4x beauty inside N8AO, background motion blur (the
// player car is masked out), thresholded bloom, then flare + AgX + grade.
// Low: single forward pass, lighter bloom, SMAA.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { N8AOPass } from 'n8ao';

const FULLSCREEN = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const MotionBlurShader = {
  uniforms: {
    tDiffuse: { value: null }, tDepth: { value: null },
    invViewProj: { value: new THREE.Matrix4() }, prevViewProj: { value: new THREE.Matrix4() },
    carInverse: { value: new THREE.Matrix4() }, carHalf: { value: new THREE.Vector3(1.12, 1.7, 2.45) },
    strength: { value: 0 }, cockpit: { value: 0 }, camPos: { value: new THREE.Vector3() }
  },
  vertexShader: FULLSCREEN,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform mat4 invViewProj, prevViewProj, carInverse;
    uniform vec3 carHalf, camPos;
    uniform float strength, cockpit;
    varying vec2 vUv;

    vec3 worldAt(vec2 uv) {
      vec4 p = invViewProj * vec4(uv * 2.0 - 1.0, textureLod(tDepth, uv, 0.0).x * 2.0 - 1.0, 1.0);
      return p.xyz / p.w;
    }
    bool isHero(vec3 w) {
      if (cockpit > 0.5 && distance(w, camPos) < 3.2) return true;
      vec3 l = (carInverse * vec4(w, 1.0)).xyz;
      return l.y > 0.035 && l.y < carHalf.y && abs(l.x) < carHalf.x && abs(l.z) < carHalf.z;
    }
    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 w = worldAt(vUv);
      if (strength <= 0.001 || isHero(w)) { gl_FragColor = base; return; }
      vec4 prev = prevViewProj * vec4(w, 1.0);
      vec2 vel = (vUv - (prev.xy / prev.w * 0.5 + 0.5)) * strength;
      float len = length(vel);
      if (len > 0.022) vel *= 0.022 / len;
      if (len < 0.0006) { gl_FragColor = base; return; }
      vec3 sum = base.rgb;
      float total = 1.0;
      for (int i = 1; i <= 8; i++) {
        vec2 uv = vUv - vel * (float(i) / 8.0 - 0.45);
        if (isHero(worldAt(uv))) continue;
        sum += textureLod(tDiffuse, uv, 0.0).rgb;
        total += 1.0;
      }
      gl_FragColor = vec4(sum / total, base.a);
    }`
};

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, tDepth: { value: null }, hasDepth: { value: 0 },
    toneMappingExposure: { value: 1 }, sunScreen: { value: new THREE.Vector3(0.5, 0.5, 0) },
    flareColor: { value: new THREE.Color(1, 0.7, 0.4) }, flare: { value: 0 }, aspect: { value: 1.7 },
    saturation: { value: 1.08 }, contrast: { value: 1.04 }, tint: { value: new THREE.Vector3(1, 1, 1) },
    vignette: { value: 0.32 }, fade: { value: 0 }
  },
  vertexShader: FULLSCREEN,
  fragmentShader: /* glsl */`
    #include <tonemapping_pars_fragment>
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform float hasDepth, flare, aspect, saturation, contrast, vignette, fade;
    uniform vec3 sunScreen, flareColor, tint;
    varying vec2 vUv;

    float sunVisibility() {
      if (hasDepth < 0.5) return 0.6;
      float seen = 0.0;
      for (int i = 0; i < 9; i++) {
        vec2 o = vec2(float(i % 3) - 1.0, float(i / 3) - 1.0) * vec2(0.006 / aspect, 0.006);
        seen += step(0.99999, textureLod(tDepth, sunScreen.xy + o, 0.0).x);
      }
      return seen / 9.0;
    }
    float disc(vec2 uv, vec2 c, float r) {
      vec2 d = (uv - c) * vec2(aspect, 1.0);
      return smoothstep(r, r * 0.55, length(d));
    }
    vec3 lensFlare(vec2 uv) {
      if (flare <= 0.0 || sunScreen.z < 0.5) return vec3(0.0);
      vec2 edge = abs(sunScreen.xy - 0.5);
      float onScreen = smoothstep(0.62, 0.42, max(edge.x, edge.y));
      if (onScreen <= 0.0) return vec3(0.0);
      float vis = sunVisibility() * onScreen;
      if (vis <= 0.0) return vec3(0.0);
      vec2 d = (uv - sunScreen.xy) * vec2(aspect, 1.0);
      float r = length(d);
      vec3 col = flareColor * (0.09 * exp(-r * 9.0) + 0.025 * exp(-r * 2.6));
      col += flareColor * 0.05 * exp(-abs(d.y) * 190.0) * exp(-abs(d.x) * 3.2);
      vec2 axis = vec2(0.5) - sunScreen.xy;
      col += flareColor * vec3(0.5, 0.8, 1.4) * 0.006 * disc(uv, sunScreen.xy + axis * 1.35, 0.045);
      col += flareColor * 0.007 * disc(uv, sunScreen.xy + axis * 1.7, 0.026);
      col += flareColor * vec3(0.6, 1.1, 1.0) * 0.004 * disc(uv, sunScreen.xy + axis * 2.15, 0.085);
      return col * vis * flare;
    }
    vec3 toSRGB(vec3 c) {
      return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    }
    void main() {
      vec3 color = texture2D(tDiffuse, vUv).rgb;
      color += lensFlare(vUv) * 6.0;
      color = AgXToneMapping(color);
      // grade in display space: warmth, contrast, saturation, gentle vignette
      vec3 g = toSRGB(clamp(color, 0.0, 1.0));
      float l = dot(g, vec3(0.2126, 0.7152, 0.0722));
      g = mix(vec3(l), g, saturation);
      g = (g - 0.5) * contrast + 0.5;
      g *= tint;
      vec2 v = (vUv - 0.5) * vec2(1.0, 0.82);
      g *= 1.0 - vignette * smoothstep(0.26, 0.78, length(v));
      g *= 1.0 - fade;
      g += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
      gl_FragColor = vec4(clamp(g, 0.0, 1.0), 1.0);
    }`
};

const LOOKS = {
  golden: { bloom: [0.1, 0.32, 3.2], saturation: 1.18, contrast: 1.12, tint: [1.02, 1.0, 0.965], flare: 0.45, flareColor: [1.0, 0.68, 0.38] },
  night: { bloom: [0.36, 0.45, 1.7], saturation: 1.04, contrast: 1.04, tint: [0.97, 1.0, 1.04], flare: 0.12, flareColor: [0.55, 0.68, 1.0] }
};

export class Post {
  constructor(renderer, scene, camera, quality) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.quality = quality;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const high = quality === 'high';
    const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });
    this.composer = new EffectComposer(renderer, target);
    this.composer.setPixelRatio(1);
    this.composer.setSize(size.x, size.y);
    this.ao = null;
    if (high) {
      const ao = new N8AOPass(scene, camera, size.x, size.y);
      ao.configuration.gammaCorrection = false;
      ao.configuration.aoRadius = 1.7;
      ao.configuration.distanceFalloff = 1.0;
      ao.configuration.intensity = 2.6;
      ao.configuration.aoSamples = 16;
      ao.configuration.denoiseSamples = 8;
      ao.configuration.denoiseRadius = 10;
      ao.configuration.halfRes = true;
      // the transparency-aware pass redraws the whole scene to keep AO off glass
      // and smoke, a quarter of the frame's CPU time for no visible gain
      ao.configuration.transparencyAware = false;
      ao.beautyRenderTarget.samples = 4;
      this.ao = ao;
      this.composer.addPass(ao);
      this.blur = new ShaderPass(MotionBlurShader);
      this.composer.addPass(this.blur);
    } else {
      const render = new RenderPass(scene, camera);
      this.composer.addPass(render);
      this.blur = null;
    }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x / (high ? 1 : 2), size.y / (high ? 1 : 2)), 0.2, 0.45, 1.4);
    this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(GradeShader);
    this.grade.material.toneMapped = false;
    this.composer.addPass(this.grade);
    if (!high) {
      this.smaa = new SMAAPass(size.x, size.y);
      this.composer.addPass(this.smaa);
    }
    this.prevViewProj = new THREE.Matrix4();
    this.viewProj = new THREE.Matrix4();
    this.hasPrev = false;
    this._v = new THREE.Vector3();
  }

  setMode(name) {
    const look = LOOKS[name];
    this.look = look;
    [this.bloom.strength, this.bloom.radius, this.bloom.threshold] = look.bloom;
    const u = this.grade.uniforms;
    u.saturation.value = look.saturation;
    u.contrast.value = look.contrast;
    u.tint.value.set(...look.tint);
    u.flareColor.value.setRGB(...look.flareColor);
  }

  setSize(width, height) {
    this.composer.setSize(width, height);
    if (this.ao) this.ao.setSize(width, height);
    this.hasPrev = false;
  }

  /** Forget the previous camera (after cuts), so nothing streaks. */
  cut() { this.hasPrev = false; }

  render(dt, { sunDir, hero = null, speed = 0, nitro = false, cockpit = false, fade = 0 } = {}) {
    const camera = this.camera;
    camera.updateMatrixWorld();
    this.viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const depth = this.ao ? this.ao.beautyRenderTarget.depthTexture : null;
    if (this.blur) {
      const u = this.blur.uniforms;
      u.tDepth.value = depth;
      u.invViewProj.value.copy(this.viewProj).invert();
      u.prevViewProj.value.copy(this.hasPrev ? this.prevViewProj : this.viewProj);
      if (hero) u.carInverse.value.copy(hero.matrixWorld).invert();
      u.camPos.value.copy(camera.position);
      u.cockpit.value = cockpit ? 1 : 0;
      const amount = THREE.MathUtils.smoothstep(speed, 16, 52) * (nitro ? 0.75 : 0.5);
      u.strength.value = this.hasPrev ? amount * Math.min(1.5, (1 / 60) / Math.max(dt, 1e-3)) : 0;
    }
    const g = this.grade.uniforms;
    g.toneMappingExposure.value = this.renderer.toneMappingExposure;
    g.hasDepth.value = depth ? 1 : 0;
    g.tDepth.value = depth;
    g.aspect.value = camera.aspect;
    g.fade.value = fade;
    if (sunDir) {
      const p = this._v.copy(camera.position).addScaledVector(sunDir, 1000).project(camera);
      const ahead = this._forward ||= new THREE.Vector3();
      camera.getWorldDirection(ahead);
      g.sunScreen.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5, ahead.dot(sunDir) > 0.2 ? 1 : 0);
      g.flare.value = this.look.flare;
    }
    this.composer.render(dt);
    this.prevViewProj.copy(this.viewProj);
    this.hasPrev = true;
  }

  dispose() {
    this.composer.dispose();
    if (this.ao) this.ao.dispose?.();
  }
}
