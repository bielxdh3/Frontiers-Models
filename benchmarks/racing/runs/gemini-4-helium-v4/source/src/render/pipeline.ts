import * as THREE from 'three';
import { CSM } from 'three/addons/csm/CSM.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { N8AOPass } from 'n8ao';
import type { AssetLibrary } from '../core/assets';
import type { QualityPreset, TimeOfDay } from '../types';

export interface PipelineAudit {
  csmActive: boolean;
  csmCascades: number;
  csmShadowMapSize: number;
  aoActive: boolean;
  aoMethod: string;
  toneMapping: string;
  antiAliasing: string;
  bloomActive: boolean;
  motionBlurActive: boolean;
  hdriMode: TimeOfDay;
}

/**
 * Commercial Desktop Rendering Pipeline (FIXED linear->sRGB single-pass AgX!).
 * NOTE: N8AOPass MUST have gammaCorrection = false when followed by OutputPass,
 * otherwise gamma is applied twice turning shadows milky grey!
 */
export class RenderPipeline {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly csm: CSM;
  public readonly sunDir = new THREE.Vector3(-0.36, 0.14, -0.92).normalize();
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly skyMesh: THREE.Mesh;

  private readonly pmrem: THREE.PMREMGenerator;
  private envGolden: THREE.Texture;
  private envNight: THREE.Texture;
  private composer: EffectComposer;
  private n8aoPass: N8AOPass;
  private bloomPass: UnrealBloomPass;
  private speedBlurPass: ShaderPass;
  private smaaPass: SMAAPass;
  private outputPass: OutputPass;

  public currentMode: TimeOfDay = 'golden_hour';
  public currentQuality: QualityPreset = 'high';
  private savedFogDensity = 0.00048;

  constructor(canvas: HTMLCanvasElement, assets: AssetLibrary) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#dba074', 0.00046);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / Math.max(1, window.innerHeight), 0.15, 8000);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();
    this.envGolden = this.pmrem.fromEquirectangular(assets.hdris.golden_hour).texture;
    this.envNight = this.pmrem.fromEquirectangular(assets.hdris.night).texture;

    // Sky dome displaying real HDRI sky with controlled luminance so clouds/stars read rich, never blown white!
    const skyGeom = new THREE.SphereGeometry(4800, 48, 28);
    const skyMat = new THREE.MeshBasicMaterial({
      map: assets.hdris.golden_hour,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      toneMapped: true,
      color: new THREE.Color('#d8b090'),
    });
    this.skyMesh = new THREE.Mesh(skyGeom, skyMat);
    this.skyMesh.name = 'sky_dome_hdri';
    this.skyMesh.rotation.y = Math.PI * 0.58;
    this.scene.add(this.skyMesh);

    // Cool sky / warm ground Hemisphere fill — low enough for crisp, DEEP warm-vs-cool shadows!
    this.hemiLight = new THREE.HemisphereLight('#5c88c4', '#382a1e', 0.34);
    this.scene.add(this.hemiLight);

    // Cascaded Shadow Maps (3 cascades, 2048^2 each, covering 0-250m)
    this.csm = new CSM({
      maxFar: 250,
      cascades: 3,
      mode: 'practical',
      parent: this.scene,
      shadowMapSize: 2048,
      lightDirection: this.sunDir.clone().negate(),
      camera: this.camera,
      lightIntensity: 3.6,
      lightMargin: 90,
      shadowBias: -0.00035,
    });
    this.csm.fade = true;
    for (const light of this.csm.lights) {
      light.shadow.normalBias = 0.04;
      light.color.set('#ffbd7a');
    }

    // HDR Linear EffectComposer -> N8AO (gammaCorrection: false!) -> Bloom -> SpeedBlur -> OutputPass (AgX!) -> SMAA
    const w = window.innerWidth;
    const h = window.innerHeight;
    const rt = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      colorSpace: THREE.LinearSRGBColorSpace,
    });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.n8aoPass = new N8AOPass(this.scene, this.camera, w, h);
    this.n8aoPass.configuration.aoRadius = 1.6;
    this.n8aoPass.configuration.distanceFalloff = 1.1;
    this.n8aoPass.configuration.intensity = 1.85;
    this.n8aoPass.configuration.halfRes = true;
    this.n8aoPass.configuration.screenSpaceRadius = false;
    // CRITICAL FIX: disable internal gamma inside N8AO so OutputPass applies AgX + sRGB EXACTLY ONCE!
    this.n8aoPass.configuration.gammaCorrection = false;
    this.n8aoPass.setDisplayMode('Combined');
    this.composer.addPass(this.n8aoPass);

    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.16, 0.42, 1.35);
    this.composer.addPass(this.bloomPass);

    // Background-only radial speed blur (strictly never blurs hero car, cockpit, or HUD!)
    this.speedBlurPass = new ShaderPass({
      uniforms: {
        tDiffuse: { value: null },
        uBlurStrength: { value: 0.0 },
        uSunScreenPos: { value: new THREE.Vector2(0.42, 0.62) },
        uFlareStrength: { value: 0.06 },
        uFlareColor: { value: new THREE.Color('#ffa855') },
        uIsCockpit: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform float uBlurStrength;
        uniform vec2 uSunScreenPos;
        uniform float uFlareStrength;
        uniform vec3 uFlareColor;
        uniform float uIsCockpit;
        varying vec2 vUv;
        void main() {
          vec2 center = vec2(0.5, 0.42);
          vec2 toEdge = vUv - center;
          float d = length(toEdge);
          float carMask = smoothstep(0.30, 0.64, d);
          float strength = uBlurStrength * carMask * (1.0 - uIsCockpit);
          vec3 col = texture2D(tDiffuse, vUv).rgb;
          if (strength > 0.0005) {
            vec3 acc = col * 0.28;
            acc += texture2D(tDiffuse, vUv - toEdge * strength * 0.35).rgb * 0.20;
            acc += texture2D(tDiffuse, vUv - toEdge * strength * 0.72).rgb * 0.15;
            acc += texture2D(tDiffuse, vUv - toEdge * strength * 1.10).rgb * 0.12;
            acc += texture2D(tDiffuse, vUv + toEdge * strength * 0.35).rgb * 0.14;
            acc += texture2D(tDiffuse, vUv + toEdge * strength * 0.72).rgb * 0.11;
            col = acc;
          }
          float sunDist = length((vUv - uSunScreenPos) * vec2(1.5, 1.0));
          float halo = exp(-sunDist * 5.2) * uFlareStrength;
          col += uFlareColor * halo;
          // Subtle cinematic edge framing
          float vig = 1.0 - smoothstep(0.60, 1.16, d) * 0.22;
          gl_FragColor = vec4(col * vig, 1.0);
        }
      `,
    });
    this.composer.addPass(this.speedBlurPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    this.smaaPass = new SMAAPass();
    this.composer.addPass(this.smaaPass);

    this.applyMode('golden_hour', assets);
    this.applyQuality('high');
  }

  applyMode(mode: TimeOfDay, assets: AssetLibrary): void {
    this.currentMode = mode;
    const skyMat = this.skyMesh.material as THREE.MeshBasicMaterial;
    if (mode === 'golden_hour') {
      this.sunDir.set(-0.34, 0.135, -0.93).normalize();
      this.scene.environment = this.envGolden;
      this.scene.environmentIntensity = 0.72;
      skyMat.map = assets.hdris.golden_hour;
      // Rich warm golden-hour sunset sky (deep amber horizon + crisp blue zenith, NOT whitewashed!)
      skyMat.color.setRGB(0.55, 0.44, 0.36);
      skyMat.needsUpdate = true;
      (this.scene.fog as THREE.FogExp2).color.set('#d99362');
      this.savedFogDensity = 0.00046;
      (this.scene.fog as THREE.FogExp2).density = this.savedFogDensity;
      this.hemiLight.color.set('#5a86c6');
      this.hemiLight.groundColor.set('#35261a');
      this.hemiLight.intensity = 0.36;
      this.renderer.toneMappingExposure = 0.94;
      this.bloomPass.strength = 0.18;
      this.bloomPass.threshold = 1.25;
      for (const l of this.csm.lights) {
        l.color.set('#ffbd76');
        l.intensity = 3.6;
      }
      this.speedBlurPass.uniforms.uFlareColor.value.set('#ffa450');
    } else {
      // TRUE dark moody Mediterranean Night! Headlights + amber Z3 streetlamps pop dramatically!
      this.sunDir.set(-0.28, 0.36, -0.89).normalize();
      this.scene.environment = this.envNight;
      this.scene.environmentIntensity = 0.16;
      skyMat.map = assets.hdris.night;
      skyMat.color.setRGB(0.09, 0.12, 0.19);
      skyMat.needsUpdate = true;
      (this.scene.fog as THREE.FogExp2).color.set('#060c18');
      this.savedFogDensity = 0.00062;
      (this.scene.fog as THREE.FogExp2).density = this.savedFogDensity;
      this.hemiLight.color.set('#1e3256');
      this.hemiLight.groundColor.set('#070a10');
      this.hemiLight.intensity = 0.18;
      this.renderer.toneMappingExposure = 0.88;
      this.bloomPass.strength = 0.38;
      this.bloomPass.threshold = 0.82;
      for (const l of this.csm.lights) {
        l.color.set('#6d92cc');
        l.intensity = 0.34;
      }
      this.speedBlurPass.uniforms.uFlareColor.value.set('#6d95cc');
    }
    this.csm.lightDirection.copy(this.sunDir).negate().normalize();
  }

  setFogEnabled(enabled: boolean): void {
    (this.scene.fog as THREE.FogExp2).density = enabled ? this.savedFogDensity : 0.0;
  }

  applyQuality(q: QualityPreset): void {
    this.currentQuality = q;
    const isHigh = q === 'high';
    const dpr = isHigh ? Math.min(window.devicePixelRatio || 1, 1.5) : 0.78;
    this.renderer.setPixelRatio(dpr);
    this.n8aoPass.enabled = isHigh;
    this.bloomPass.enabled = isHigh;
    this.speedBlurPass.enabled = isHigh;
    this.smaaPass.enabled = isHigh;
    this.csm.lights.forEach((l, i) => {
      l.shadow.autoUpdate = isHigh || i === 0;
      l.castShadow = isHigh || i === 0;
    });
    this.resize(window.innerWidth, window.innerHeight);
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.csm.updateFrustums();
  }

  setupCSMMaterial(mat: THREE.Material): void {
    const prevCompile = mat.onBeforeCompile;
    this.csm.setupMaterial(mat);
    const csmCompile = mat.onBeforeCompile;
    if (prevCompile && prevCompile !== THREE.Material.prototype.onBeforeCompile) {
      mat.onBeforeCompile = (shader, renderer) => {
        csmCompile.call(mat, shader, renderer);
        prevCompile.call(mat, shader, renderer);
      };
    }
  }

  render(speedKmh: number, isCockpit: boolean, hideBlur = false): void {
    this.skyMesh.position.copy(this.camera.position);
    this.csm.update();

    const blur = hideBlur || isCockpit ? 0.0 : Math.max(0, Math.min(0.022, ((speedKmh - 85) / 175) * 0.022));
    this.speedBlurPass.uniforms.uBlurStrength.value = blur;
    this.speedBlurPass.uniforms.uIsCockpit.value = isCockpit ? 1.0 : 0.0;

    const sunWorld = this.camera.position.clone().addScaledVector(this.sunDir, 2000);
    sunWorld.project(this.camera);
    const inFront = sunWorld.z < 1.0;
    this.speedBlurPass.uniforms.uSunScreenPos.value.set(sunWorld.x * 0.5 + 0.5, sunWorld.y * 0.5 + 0.5);
    this.speedBlurPass.uniforms.uFlareStrength.value =
      inFront && this.currentMode === 'golden_hour' && !hideBlur ? 0.14 : (inFront && this.currentMode === 'night' && !hideBlur ? 0.03 : 0.0);

    if (this.currentQuality === 'high') {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  getAudit(): PipelineAudit {
    return {
      csmActive: this.csm.lights.length >= 3,
      csmCascades: this.csm.cascades,
      csmShadowMapSize: this.csm.shadowMapSize,
      aoActive: this.n8aoPass.enabled,
      aoMethod: 'N8AO',
      toneMapping: 'AgXToneMapping',
      antiAliasing: this.smaaPass.enabled ? 'SMAA + EffectComposer' : 'Hardware WebGL2',
      bloomActive: this.bloomPass.enabled,
      motionBlurActive: this.speedBlurPass.enabled,
      hdriMode: this.currentMode,
    };
  }
}
