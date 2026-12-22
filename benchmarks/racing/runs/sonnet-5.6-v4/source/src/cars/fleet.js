// All cars of a race: rigs, level of detail, the pool of real headlamp beams,
// the lamp glow fed to the road shaders, and what the tyres raise.
import * as THREE from 'three';
import { createCarMaterials } from './materials.js';
import { CarRig } from './rig.js';
import { Particles } from '../render/particles.js';

// the spots light what stands up (cars, walls, trees); the pool on the road is
// drawn by the night-light shader chunk, which gets one entry per car
const BEAM = 100;
const POOL = { own: 2.0, rival: 0.8 };

// The air lit by a headlamp: a flattened cone of soft additive light, brightest
// through its middle and gone before its end, so it never shows an edge
const GLOW_LENGTH = 11;
function beamGlow() {
  const geometry = new THREE.CylinderGeometry(0.07, 1.55, GLOW_LENGTH, 28, 1, true)
    .translate(0, -GLOW_LENGTH / 2, 0).rotateX(Math.PI / 2).scale(1, 0.4, 1);
  geometry.computeVertexNormals();
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { strength: { value: 0 } },
    vertexShader: /* glsl */`
      varying float vAlong;
      varying vec3 vN, vV;
      void main() {
        vAlong = -position.z / ${GLOW_LENGTH.toFixed(1)};
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalMatrix * normal;
        vV = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float strength;
      varying float vAlong;
      varying vec3 vN, vV;
      void main() {
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float fall = smoothstep(0.0, 0.07, vAlong) * pow(1.0 - clamp(vAlong, 0.0, 1.0), 1.6);
        float near = smoothstep(0.8, 3.5, length(vV));
        gl_FragColor = vec4(vec3(1.0, 0.91, 0.76) * strength * fall * pow(facing, 1.5) * near, 1.0);
      }`
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'beam-glow';
  mesh.matrixAutoUpdate = false;
  mesh.visible = false;
  return mesh;
}

export class Fleet {
  constructor(stage) {
    this.stage = stage;
    this.materials = createCarMaterials(stage.assets, stage.atmosphere);
    this.rigs = [];
    this.pool = new Map(); // one rig per car and livery, reused between races
    this.particles = new Particles(stage);
    this._v = new THREE.Vector3();
    this._f = new THREE.Vector3();

    // two beams for the player, one each for the closest rivals
    const low = stage.quality === 'low';
    this.beams = Array.from({ length: low ? 2 : 5 }, () => {
      const light = new THREE.SpotLight(0xfff0d6, 0, 85, 0.42, 0.7, 1.7);
      light.visible = false;
      stage.scene.add(light, light.target);
      return light;
    });
    this.glows = this.beams.map(() => stage.scene.add(beamGlow()).children.at(-1));
    stage.onMode((mode) => {
      this.materials.setMode(mode);
      for (const beam of this.beams) beam.visible = mode === 'night';
      for (const glow of this.glows) glow.visible = false;
    });
  }

  /** Put one rig on the road per race entry. */
  setEntries(entries) {
    this.particles.clear();
    for (const rig of this.rigs) this.stage.scene.remove(rig.group);
    this.rigs = entries.map((e) => {
      const key = `${e.car.spec.id}:${e.livery}:${e.player ? 1 : 0}`;
      let rig = this.pool.get(key);
      if (!rig) this.pool.set(key, (rig = new CarRig(e.car.spec.id, e.livery, this.materials, { isPlayer: e.player })));
      this.stage.scene.add(rig.group);
      return rig;
    });
    this.player = entries.findIndex((e) => e.player);
    return this.rigs;
  }

  update(entries, dt, time, camera, cockpit) {
    const detail = this.stage.quality === 'low' ? 14 : 38;
    const order = [];
    for (let i = 0; i < this.rigs.length; i++) {
      const rig = this.rigs[i], car = entries[i].car;
      const distance = this._v.set(car.x, car.y, car.z).distanceTo(camera.position);
      rig.setDetail(distance < detail);
      rig.setView(cockpit && i === this.player);
      rig.update(car, dt, time);
      order.push([i === this.player ? -1 : distance, i]);
    }
    order.sort((a, b) => a[0] - b[0]);
    this.#lights(entries, order, cockpit);
    this.particles.update(entries, dt, time, camera);
  }

  #lights(entries, order, cockpit) {
    const night = this.materials.night;
    const tails = this.stage.night.tailLights.value;
    for (let k = 0; k < tails.length; k++) {
      const entry = order[k];
      if (!entry) { tails[k].w = 0; continue; }
      const rig = this.rigs[entry[1]];
      rig.group.updateMatrixWorld();
      const p = this._v.copy(rig.tailAnchor).applyMatrix4(rig.group.matrixWorld);
      tails[k].set(p.x, p.y, p.z, night ? (rig.braking ? 1.1 : 0.26) : rig.braking ? 0.3 : 0);
    }

    const heads = this.stage.night.headLights.value, dirs = this.stage.night.headDirs.value;
    for (let k = 0; k < heads.length; k++) {
      const entry = order[k];
      if (!entry || !night) { heads[k].w = 0; continue; }
      const rig = this.rigs[entry[1]], car = entries[entry[1]].car, own = entry[1] === this.player;
      const fx = Math.sin(car.heading), fz = -Math.cos(car.heading), nose = car.spec.length / 2 - 0.2;
      heads[k].set(car.x + fx * nose, car.y + 0.6, car.z + fz * nose, own ? POOL.own : POOL.rival);
      dirs[k].set(fx, fz, own ? 64 : 40, 0);
    }
    if (!night) return;
    for (const glow of this.glows) glow.visible = false;

    let n = 0;
    for (const [, index] of order) {
      const rig = this.rigs[index];
      const own = index === this.player;
      const anchors = own && this.beams.length > 1 ? rig.lampAnchor : [null];
      for (const anchor of anchors) {
        const beam = this.beams[n++];
        if (!beam) return;
        const local = anchor || this._f.set(0, rig.lampAnchor[0].y, rig.lampAnchor[0].z);
        rig.group.updateMatrixWorld();
        beam.position.copy(local).applyMatrix4(rig.group.matrixWorld);
        beam.target.position.set(local.x * 1.35, local.y - 1.3, local.z - 22).applyMatrix4(rig.group.matrixWorld);
        beam.target.updateMatrixWorld();
        beam.intensity = own ? BEAM : BEAM * 0.9;
        beam.distance = own ? 90 : 55;
        // from inside the cabin your own beams have no visible cone
        const glow = this.glows[n - 1];
        glow.visible = !(own && cockpit);
        glow.matrix.makeTranslation(local.x, local.y, local.z - 0.15).premultiply(rig.group.matrixWorld);
        glow.matrixWorldNeedsUpdate = true;
        glow.material.uniforms.strength.value = anchor ? 0.24 : 0.3;
      }
    }
    for (; n < this.beams.length; n++) this.beams[n].intensity = 0;
  }
}
