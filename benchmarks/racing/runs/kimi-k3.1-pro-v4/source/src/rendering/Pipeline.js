import * as THREE from 'three';
import CSM from 'three-csm';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

export class RenderingPipeline {
  constructor(renderer, scene, camera) {
    this.renderer = renderer; this.scene = scene; this.camera = camera;
    this.quality = 'High'; this.mode = 'Golden Hour'; this.registered = new Set();
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.csm = new CSM({
      maxFar: 250, cascades: 3, shadowMapSize: 2048, camera, parent: scene,
      mode: 'custom', customSplitsCallback: (count, near, far) => [20 / far, 80 / far, 1],
      lightDirection: new THREE.Vector3(-1, -0.30, -0.18).normalize(),
      lightIntensity: 2.35, lightMargin: 120, shadowBias: -0.00012,
    });
    this.csm.fade = true;
    this.hemi = new THREE.HemisphereLight(0xa9c8e0, 0x40372e, 0.32); scene.add(this.hemi);
    const target = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(renderer, target);
    this.renderPass = new RenderPass(scene, camera); this.composer.addPass(this.renderPass);
    this.ao = new SSAOPass(scene, camera, innerWidth, innerHeight, 24);
    this.ao.kernelRadius = 0.85; this.ao.minDistance = 0.00015; this.ao.maxDistance = 0.025; this.composer.addPass(this.ao);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.22, 0.42, 1.35); this.composer.addPass(this.bloom);
    this.output = new OutputPass(); this.composer.addPass(this.output);
    this.smaa = new SMAAPass(); this.composer.addPass(this.smaa);
    this.hdris = {};
  }

  async load() {
    const loader = new RGBELoader();
    const [golden, goldenBackground, night] = await Promise.all([
      loader.loadAsync('./assets/hdri/venice_sunset_1k.hdr'),
      loader.loadAsync('./assets/hdri/kloppenheim_06_puresky_1k.hdr'),
      loader.loadAsync('./assets/hdri/qwantani_night_puresky_1k.hdr'),
    ]);
    golden.mapping = THREE.EquirectangularReflectionMapping; goldenBackground.mapping = THREE.EquirectangularReflectionMapping; night.mapping = THREE.EquirectangularReflectionMapping;
    this.hdris = { golden, goldenBackground, night };
    this.setMode('Golden Hour');
  }

  registerMaterial(material) {
    if (!material || this.registered.has(material) || material.isShaderMaterial) return;
    this.registered.add(material); this.csm.setupMaterial(material);
  }
  registerObject(root) {
    const materials = new Set();
    root.traverse(object => {
      if (!object.material) return;
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
    });
    materials.forEach(material => this.registerMaterial(material));
  }

  setMode(mode) {
    this.mode = mode;
    const night = mode === 'Night';
    const environment = night ? this.hdris.night : this.hdris.golden;
    const background = night ? this.hdris.night : this.hdris.goldenBackground;
    if (environment) this.scene.environment = environment;
    if (background) this.scene.background = background;
    this.scene.backgroundIntensity = night ? 0.02 : 0.42;
    this.scene.environmentIntensity = night ? 0.22 : 0.55;
    this.scene.backgroundBlurriness = night ? 0.03 : 0.0;
    this.hemi.intensity = night ? 0.18 : 0.32;
    this.hemi.color.set(night ? 0x47668a : 0xa9c8e0);
    this.csm.lights.forEach(light => { light.intensity = night ? 0.32 : 2.35; light.color.set(night ? 0x8da9d8 : 0xffc78e); });
    this.renderer.toneMappingExposure = night ? 0.82 : 0.88;
    this.bloom.strength = night ? 0.16 : 0.22;
    this.bloom.threshold = night ? 2.4 : 1.35;
    this.bloom.radius = night ? 0.25 : 0.42;
    const fogColor = night ? 0x101c31 : 0xb4b7aa;
    if (!this.scene.fog) this.scene.fog = new THREE.FogExp2(fogColor, night ? 0.0011 : 0.00065);
    this.scene.fog.color.set(fogColor); this.scene.fog.density = night ? 0.0011 : 0.00065;
  }

  precompile({ setLighting = mode => this.setMode(mode) } = {}) {
    const started = performance.now(), previous = { quality: this.quality, mode: this.mode };
    try {
      for (const quality of ['High', 'Low']) {
        for (const mode of ['Golden Hour', 'Night']) {
          this.setQuality(quality); setLighting(mode);
          this.renderer.setPixelRatio(0.25); this.composer.setPixelRatio(0.25);
          this.camera.updateMatrixWorld();
          this.renderer.compile(this.scene, this.camera);
          this.renderer.setRenderTarget(null); this.renderer.render(this.scene, this.camera);
          this.render();
        }
      }
    } finally {
      this.setQuality(previous.quality); setLighting(previous.mode);
    }
    return { compiled: true, programs: this.renderer.info.programs.length, milliseconds: performance.now() - started };
  }

  setQuality(quality) {
    this.quality = quality;
    const high = quality === 'High';
    const pixelRatio = Math.min(devicePixelRatio, high ? 1.5 : 0.75);
    this.ao.enabled = high;
    this.bloom.enabled = high;
    this.composer.renderTarget1.samples = high ? 4 : 0;
    this.composer.renderTarget2.samples = high ? 4 : 0;
    this.smaa.enabled = true;
    this.csm.shadowMapSize = high ? 2048 : 1024;
    this.csm.lights.forEach((light, i) => {
      light.shadow.mapSize.set(high ? 2048 : 1024, high ? 2048 : 1024);
      light.castShadow = high || i === 0;
      if (light.shadow.map) { light.shadow.map.dispose(); light.shadow.map = null; }
    });
    this.renderer.setPixelRatio(pixelRatio); this.composer.setPixelRatio(pixelRatio);
  }

  resize(width, height) {
    this.camera.aspect = width / height; this.camera.updateProjectionMatrix(); this.csm.updateFrustums();
    this.composer.setSize(width, height); this.ao.setSize(width, height);
  }
  render() {
    this.camera.updateMatrixWorld(); this.csm.update(); this.composer.render();
  }
  getStats() {
    return {
      quality: this.quality, lighting: this.mode,
      csm: { active: true, cascades: this.csm.cascades, activeCascades: this.csm.lights.filter(light => light.castShadow).length, shadowMapSize: this.csm.shadowMapSize, splitsMeters: [20, 80, 250] },
      ao: { type: 'SSAO', active: this.ao.enabled },
      toneMapping: this.renderer.toneMapping === THREE.ACESFilmicToneMapping ? 'ACES Filmic' : 'Other',
      msaaSamples: this.composer.renderTarget1.samples, smaa: this.smaa.enabled,
      bloom: this.bloom.enabled, hdri: Object.keys(this.hdris),
    };
  }
}
