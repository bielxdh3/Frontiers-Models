// Sky, image-based light, sun/moon with cascaded shadows, and directional
// aerial perspective. Every lit material registers here so CSM and fog apply.
import * as THREE from 'three';
import { CSM } from 'three/addons/csm/CSM.js';
import { bakeClouds } from './clouds.js';

export const MODES = {
  golden: {
    sunColor: 0xffbd80, sunIntensity: 5.6, envIntensity: 0.8, background: 0.62, exposure: 0.8,
    fog: 0x7f8ea6, fogSun: 0xc48a62, density: 0.0006, clouds: true, bounce: 0.65,
    ground: [0.075, 0.052, 0.036]
  },
  night: {
    sunColor: 0x9db8ff, sunIntensity: 0.4, envIntensity: 0.2, background: 0.11, exposure: 1.05,
    fog: 0x080d18, fogSun: 0x141c2e, density: 0.00085, bounce: 0
  }
};

let fogPatched = false;
function patchFog() {
  if (fogPatched) return;
  fogPatched = true;
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n  varying float vFogDepth;\n  varying vec3 vFogView;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n  vFogDepth = - mvPosition.z;\n  vFogView = mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform vec3 fogSunDirView;
  uniform vec3 fogSunColor;
  varying float vFogDepth;
  varying vec3 vFogView;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif`;
  C.fog_fragment = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  float fogSunAmount = pow( max( dot( normalize( vFogView ), fogSunDirView ), 0.0 ), 5.0 );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( fogColor, fogSunColor, fogSunAmount ), fogFactor );
#endif`;
}

export class Atmosphere {
  constructor(renderer, scene, camera, assets, quality) {
    patchFog();
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.assets = assets;
    this.fogUniforms = { fogSunDirView: { value: new THREE.Vector3() }, fogSunColor: { value: new THREE.Color() } };
    this.sunDir = new THREE.Vector3(0, 1, 0);
    this.lightDir = new THREE.Vector3(0, 1, 0);
    const high = quality === 'high';
    const far = high ? 260 : 170;
    this.csm = new CSM({
      camera, parent: scene,
      cascades: high ? 3 : 2,
      maxFar: far,
      mode: 'custom',
      customSplitsCallback: (cascades, near, maxFar, breaks) => {
        if (cascades === 3) breaks.push(22 / far, 80 / far, 1);
        else breaks.push(30 / far, 1);
      },
      shadowMapSize: high ? 2048 : 1536,
      lightDirection: new THREE.Vector3(-1, -0.3, 0).normalize(),
      lightIntensity: 1,
      lightNear: 1,
      lightFar: 900,
      lightMargin: 220,
      shadowBias: -0.00015
    });
    this.csm.fade = true;
    const normalBias = [0.025, 0.07, 0.2];
    const radius = [2.2, 1.6, 1.2];
    this.csm.lights.forEach((l, i) => {
      l.shadow.normalBias = normalBias[i];
      l.shadow.radius = radius[i];
    });
    this.csm.updateFrustums();
    // light bounced off warm stone and sand: fills the shade the blue sky leaves cold
    this.bounce = new THREE.HemisphereLight(0xffd2a8, 0xa87250, 0);
    scene.add(this.bounce);
    // cascades are redrawn on a schedule of our own, see update()
    for (const l of this.csm.lights) l.shadow.autoUpdate = false;
    this.tick = 0;
    this.stale = 2;
    this.lastEye = new THREE.Vector3();
    this.lastLook = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.env = {};
    this.carEnv = {};
    this.registered = new Set();
    this.mode = null;
  }

  /** Hook a lit material into CSM + aerial perspective, with an optional shader patch. */
  register(material, patch = null, key = '') {
    this.csm.setupMaterial(material);
    const csmHook = material.onBeforeCompile;
    const uniforms = this.fogUniforms;
    material.onBeforeCompile = (shader, renderer) => {
      csmHook.call(material, shader, renderer);
      shader.uniforms.fogSunDirView = uniforms.fogSunDirView;
      shader.uniforms.fogSunColor = uniforms.fogSunColor;
      if (patch) patch(shader, renderer);
    };
    const cacheKey = `atmo:${key}`;
    material.customProgramCacheKey = () => cacheKey;
    this.registered.add(material);
    return material;
  }

  /** Fog uniforms for unlit/custom shader materials (water, particles). */
  addFog(uniforms) {
    uniforms.fogSunDirView = this.fogUniforms.fogSunDirView;
    uniforms.fogSunColor = this.fogUniforms.fogSunColor;
    return uniforms;
  }

  setMode(name) {
    const m = MODES[name];
    const sky = this.assets.skies[name];
    this.mode = name;
    this.params = m;
    if (m.clouds && !sky.clouded) {
      const clear = sky.texture;
      sky.texture = bakeClouds(this.renderer, clear, sky.sunDir);
      sky.clouded = true;
      clear.dispose();
      clear.image = null; // the scan's pixels are no longer needed
    }
    if (!this.env[name]) this.env[name] = this.pmrem.fromEquirectangular(sky.texture).texture;
    if (!this.carEnv[name]) this.carEnv[name] = m.ground ? this.#overGround(sky.texture, m.ground) : this.env[name];
    this.scene.background = sky.texture;
    this.scene.backgroundIntensity = m.background;
    this.scene.environment = this.env[name];
    this.scene.environmentIntensity = m.envIntensity;
    this.sunDir.copy(sky.sunDir);
    this.lightDir.copy(sky.lightDir);
    this.csm.lightDirection.copy(sky.lightDir).negate();
    this.csm.lights.forEach((l) => {
      l.color.setHex(m.sunColor);
      l.intensity = m.sunIntensity;
    });
    this.bounce.intensity = m.bounce;
    this.scene.fog = new THREE.FogExp2(m.fog, m.density);
    this.fogUniforms.fogSunColor.value.setHex(m.fogSun);
    this.renderer.toneMappingExposure = m.exposure;
    this.stale = 2;
  }

  /** The sky over dark ground: lacquer needs a horizon to reflect, and the scan has none. */
  #overGround(sky, color) {
    const room = new THREE.Scene();
    room.background = sky;
    const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(...color) }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.7;
    room.add(ground);
    const { texture } = this.pmrem.fromScene(room, 0, 0.1, 1000, { size: 512 });
    ground.geometry.dispose();
    ground.material.dispose();
    return texture;
  }

  update() {
    this.fogUniforms.fogSunDirView.value.copy(this.sunDir).transformDirection(this.camera.matrixWorldInverse);
    this.csm.update();
    // Near cascade every frame, the next every other one, the far one (almost
    // only still scenery) every fourth. A light not redrawn keeps the matrix it
    // was drawn with, so the old map stays registered with the world.
    this.tick = (this.tick + 1) % 4;
    // after a cut everything is redrawn at once
    this.camera.getWorldDirection(this.look);
    if (this.camera.position.distanceToSquared(this.lastEye) > 16 || this.look.dot(this.lastLook) < 0.97) this.stale = Math.max(this.stale, 1);
    this.lastEye.copy(this.camera.position);
    this.lastLook.copy(this.look);
    this.csm.lights.forEach((light, i) => {
      light.shadow.needsUpdate = this.stale > 0 || i === 0 || (i === 1 && this.tick % 2 === 1) || (i === 2 && this.tick === 2);
    });
    if (this.stale > 0) this.stale--;
  }

  /** Call after changing camera FOV or aspect. */
  refit() {
    this.csm.updateFrustums();
  }
}
