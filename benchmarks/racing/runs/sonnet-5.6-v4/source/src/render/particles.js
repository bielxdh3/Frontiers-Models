// Tyre smoke, sand, dust and wall sparks: one ring buffer of camera-facing
// puffs. The CPU writes a slot once, when a puff is born; the vertex shader
// does all of its motion from the birth time.
import * as THREE from 'three';
import { saturate } from '../core/math.js';
import { createRng } from '../core/rng.js';

const MAX = 1600;
const SMOKE = 0, SAND = 1, GRAVEL = 2, DIRT = 3, SPARK = 4;
const GROUND = { sand: SAND, gravel: GRAVEL, grass: DIRT };
const RANGE = 110; // cars farther than this from the camera raise nothing

const VERTEX = /* glsl */`
attribute vec4 origin; // birth position, birth time
attribute vec4 drift;  // velocity, lifetime
attribute vec4 style;  // start size, end size, kind, opacity
uniform float time;
varying vec2 vUv;
varying vec2 vData;    // kind, opacity now
varying float vSeed;
varying float vGround;

void main() {
  float age = time - origin.w;
  float t = age / drift.w;
  if (age < 0.0 || t >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float kind = style.z;
  float seed = fract(origin.w * 17.31 + origin.x * 0.173 + origin.z * 0.319);
  float size = mix(style.x, style.y, sqrt(t));
  vec3 p = origin.xyz;
  if (kind > 3.5) {                                  // sparks fly and fall
    p += drift.xyz * age;
    p.y += 0.3 - 4.9 * age * age;
  } else {                                           // air drag soon stops a puff
    p += drift.xyz * (1.0 - exp(-2.4 * age)) / 2.4;
    p.y += size * 0.28 + age * (kind < 0.5 ? 0.6 : 0.2);
  }
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float a = seed * 6.2831 + age * (seed - 0.5) * 2.0;
  vec2 c = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy;
  if (kind > 3.5) { // a spark is a streak along its flight
    vec2 along = normalize((viewMatrix * vec4(drift.xyz - vec3(0.0, 9.8 * age, 0.0), 0.0)).xy + 1e-4);
    c = along * position.x * 4.0 + vec2(-along.y, along.x) * position.y * 0.45;
  }
  vec3 world = p + (right * c.x + up * c.y) * size;
  vUv = position.xy * 2.0;
  vData = vec2(kind, style.w * smoothstep(0.0, 0.1, t) * pow(1.0 - t, 1.3));
  vSeed = seed;
  vGround = world.y - origin.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}`;

const FRAGMENT = /* glsl */`
uniform vec3 light;
varying vec2 vUv;
varying vec2 vData;
varying float vSeed;
varying float vGround;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}

void main() {
  if (vData.x > 3.5) { // spark: a hot dot, added to the picture
    gl_FragColor = vec4(vec3(7.0, 3.0, 0.8) * max(0.0, 1.0 - dot(vUv, vUv)) * vData.y, 0.0);
    return;
  }
  float n = noise(vUv * 2.3 + vSeed * 31.0) * 0.65 + noise(vUv * 5.1 + vSeed * 7.0) * 0.35;
  float alpha = smoothstep(1.0, 0.2, length(vUv) + (n - 0.5) * 0.9) * vData.y * smoothstep(-0.02, 0.3, vGround);
  if (alpha < 0.004) discard;
  vec3 albedo = vData.x < 0.5 ? vec3(0.56, 0.56, 0.57) : vData.x < 1.5 ? vec3(0.55, 0.4, 0.23)
    : vData.x < 2.5 ? vec3(0.4, 0.36, 0.3) : vec3(0.3, 0.22, 0.13);
  vec3 color = albedo * light * (0.85 + 0.3 * vUv.y + 0.3 * (n - 0.5));
  gl_FragColor = vec4(color * alpha, alpha); // premultiplied
}`;

export class Particles {
  constructor(stage) {
    const quad = new THREE.PlaneGeometry(1, 1);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = quad.index;
    geometry.setAttribute('position', quad.attributes.position);
    const attribute = (name) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
      a.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, a);
      return a;
    };
    this.origin = attribute('origin');
    this.drift = attribute('drift');
    this.style = attribute('style');
    geometry.instanceCount = MAX;
    this.uniforms = { time: { value: 0 }, light: { value: new THREE.Color(1, 1, 1) } };
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT,
      transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor
    });
    material.name = 'particles';
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.name = 'particles';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    stage.scene.add(this.mesh);
    stage.onMode((mode) => {
      if (mode === 'night') this.uniforms.light.value.setRGB(0.1, 0.12, 0.18);
      else this.uniforms.light.value.setRGB(1.5, 1.14, 0.82);
    });
    this.rng = createRng(20260);
    this.due = new Map(); // fractions of a puff still owed, per emitter
    this.clear();
  }

  clear() {
    this.origin.array.fill(-1e4);
    this.origin.needsUpdate = true;
    this.next = 0;
    this.aliveUntil = 0;
    this.due.clear();
  }

  /** How many puffs an emitter owes this frame at `rate` per second. */
  #count(key, rate, dt) {
    const owed = (this.due.get(key) || 0) + rate * dt;
    const n = Math.floor(owed);
    this.due.set(key, owed - n);
    return n;
  }

  #spawn(time, x, y, z, vx, vy, vz, life, size0, size1, kind, opacity) {
    const i = this.next;
    this.next = (i + 1) % MAX;
    this.origin.array.set([x, y, z, time], i * 4);
    this.drift.array.set([vx, vy, vz, life], i * 4);
    this.style.array.set([size0, size1, kind, opacity], i * 4);
    this.aliveUntil = Math.max(this.aliveUntil, time + life);
    this.born = true;
  }

  update(entries, dt, time, camera) {
    this.uniforms.time.value = time;
    if (dt <= 0) return;
    this.born = false;
    const r = this.rng;
    const jitter = (size) => (r() - 0.5) * 2 * size;
    for (let i = 0; i < entries.length; i++) {
      const car = entries[i].car;
      const dx = car.x - camera.position.x, dz = car.z - camera.position.z;
      if (car.airborne || dx * dx + dz * dz > RANGE * RANGE) continue;
      const spec = car.spec, speed = car.speed;
      const paved = car.surfaceRoll === 'asphalt' || car.surfaceRoll === 'kerb';
      const smoke = paved ? saturate((car.slip - 0.22) * 1.7) : 0;
      const dust = paved ? 0 : saturate((speed - 3) / 18);
      const sparks = car.scraping > 0.12 ? car.scraping : 0;
      if (smoke + dust + sparks === 0) continue;
      const fx = Math.sin(car.heading), fz = -Math.cos(car.heading), rx = -fz, rz = fx;
      const wheel = (along, side) => [car.x + fx * along + rx * side * spec.track * 0.5, car.z + fz * along + rz * side * spec.track * 0.5];

      if (smoke > 0) {
        for (const side of [-1, 1]) {
          for (let n = this.#count(`${i}s${side}`, 34 * smoke, dt); n > 0; n--) {
            const [x, z] = wheel(-spec.b - r() * 0.4, side);
            this.#spawn(time, x, car.y, z, car.vx * 0.22 + jitter(0.9), 0.2 + r() * 0.5, car.vz * 0.22 + jitter(0.9),
              0.8 + r() * 0.9, 0.4, 1.7 + r() * 1.1, SMOKE, 0.42 * smoke);
          }
        }
      }
      if (dust > 0) {
        const kind = GROUND[car.surfaceRoll] ?? DIRT;
        for (const [name, along, rate] of [['r', -spec.b, 24], ['f', spec.a, 9]]) {
          for (const side of [-1, 1]) {
            for (let n = this.#count(`${i}d${name}${side}`, rate * dust, dt); n > 0; n--) {
              const [x, z] = wheel(along - r() * 0.5, side);
              this.#spawn(time, x, car.y, z, car.vx * 0.32 + jitter(1.3), 0.5 + r() * 1.1, car.vz * 0.32 + jitter(1.3),
                0.6 + r() * 0.8, 0.4, 1.5 + r() * 1.2, kind, 0.4 * dust);
            }
          }
        }
      }
      if (sparks > 0) {
        // the wall is on the side of the road the car has run to
        const frame = car.world.track.at(car.s);
        const side = Math.sign(car.d) * Math.sign(rx * frame.rx + rz * frame.rz) || 1;
        for (let n = this.#count(`${i}k`, 110 * sparks, dt); n > 0; n--) {
          const along = jitter(spec.length * 0.4);
          const x = car.x + fx * along + rx * side * spec.width * 0.5, z = car.z + fz * along + rz * side * spec.width * 0.5;
          this.#spawn(time, x, car.y, z, car.vx * 0.55 + jitter(2.2), r() * 3.2, car.vz * 0.55 + jitter(2.2),
            0.2 + r() * 0.4, 0.13, 0.04, SPARK, 1);
        }
      }
    }
    if (this.born) this.origin.needsUpdate = this.drift.needsUpdate = this.style.needsUpdate = true;
    this.mesh.visible = time < this.aliveUntil;
  }
}
