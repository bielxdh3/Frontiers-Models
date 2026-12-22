// The things that move or switch: flags and laundry in the wind, the lighthouse
// beam and the start lights on the gantry.
import * as THREE from 'three';
import { createRng } from '../core/rng.js';
import { rgb } from './builder.js';
import { addNightLights } from './glsl.js';

const WIND = new THREE.Vector2(0.86, -0.51).normalize(); // onshore
const LINEN = [0xf4f1ea, 0xf4f1ea, 0x4a7bb0, 0xc94f3d, 0xe0b44a, 0x6f9b6b, 0x2f3a55, 0xe9d9c4];

export function buildCloth(flags, laundry) {
  const position = [], normal = [], color = [], cloth = [], uv = [], index = [];
  /** Grid of (nu x nv) cells; point(s, t) gives position and the sway vector. */
  const patch = (nu, nv, width, height, n, tint, point) => {
    const base = position.length / 3;
    const c = rgb(tint);
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const [p, sway] = point(i / nu, j / nv);
        position.push(...p);
        uv.push((i / nu) * width, (j / nv) * height); // metres, for the weave
        normal.push(...n);
        color.push(...c);
        cloth.push(...sway);
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1;
        index.push(a, b, e, a, e, d);
      }
    }
  };

  for (const f of flags) {
    const phase = f.seed * 6.28;
    patch(10, 5, 1.15, 0.72, [-WIND.y, 0, WIND.x], f.color, (s, t) => [
      [f.x + WIND.x * 1.15 * s, f.y - 0.74 + 0.72 * t - 0.1 * s * s, f.z + WIND.y * 1.15 * s],
      [-WIND.y, WIND.x, 0.17 * s, phase + s * 5.5]
    ]);
  }

  for (const line of laundry) {
    const rng = createRng(line.seed);
    const [a, b] = [line.a, line.b];
    const length = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (length < 1.4) continue;
    const ux = (b[0] - a[0]) / length, uz = (b[2] - a[2]) / length;
    const height = (t) => a[1] + (b[1] - a[1]) * t - 0.25 * 4 * t * (1 - t);
    let cursor = 0.5;
    while (cursor < length - 0.9) {
      const w = Math.min(rng.range(0.4, 0.95), length - 0.5 - cursor), h = rng.range(0.45, 1.05);
      const phase = rng.range(0, 6.3), from = cursor;
      patch(2, 3, w, h, [-uz, 0, ux], rng.pick(LINEN), (s, t) => {
        const d = from + w * s;
        return [[a[0] + ux * d, height(d / length) - h * t, a[2] + uz * d], [-uz, ux, 0.09 * t, phase + s * 1.6]];
      });
      cursor += w + rng.range(0.12, 0.35);
    }
  }

  if (!index.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.setAttribute('cloth', new THREE.Float32BufferAttribute(cloth, 4));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeBoundingSphere();
  return g;
}

export function createClothMaterial(assets, atmosphere, night) {
  // flat shading takes the normal from the displaced surface itself; the weave
  // scan averages light grey, so the multiplier keeps the dyed colours true
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(2.13, 2.1, 2.05), vertexColors: true, side: THREE.DoubleSide, flatShading: true,
    map: assets.tiled('fabric', 'diff', 0.6), normalMap: assets.tiled('fabric', 'nor', 0.6), roughnessMap: assets.tiled('fabric', 'rough', 0.6),
    roughness: 1, metalness: 0
  });
  material.name = 'cloth';
  atmosphere.register(material, (shader) => {
    shader.uniforms.time = night.time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 cloth;\nuniform float time;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.xz += cloth.xy * cloth.z * sin(time * 6.0 - cloth.w);
        transformed.y += cloth.z * 0.3 * sin(time * 8.3 - cloth.w * 1.7);`);
    addNightLights(shader, night);
  }, 'cloth');
  return material;
}

/** Two opposite beams sweeping from the lantern. */
export function createBeacon(at, night) {
  const length = 150;
  const geometry = new THREE.ConeGeometry(7, length, 24, 1, true).translate(0, -length / 2, 0).rotateZ(Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    uniforms: { time: night.time },
    vertexShader: /* glsl */`
      uniform float time;
      varying vec3 vNormalView;
      varying vec3 vView;
      varying float vAlong;
      void main() {
        float a = time * 0.55;
        mat3 spin = mat3(cos(a), 0.0, -sin(a), 0.0, 1.0, 0.0, sin(a), 0.0, cos(a));
        vec4 mv = modelViewMatrix * vec4(spin * position, 1.0);
        vNormalView = normalize(normalMatrix * (spin * normal));
        vView = -mv.xyz;
        vAlong = 1.0 - uv.y;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vNormalView;
      varying vec3 vView;
      varying float vAlong;
      void main() {
        float soft = pow(abs(dot(normalize(vNormalView), normalize(vView))), 2.0);
        float alpha = soft * pow(max(1.0 - vAlong, 0.0), 1.6) * smoothstep(0.0, 0.03, vAlong) * 0.11;
        gl_FragColor = vec4(vec3(1.0, 0.85, 0.58) * 2.5 * alpha, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
  });
  material.name = 'beacon';
  const group = new THREE.Group();
  group.name = 'beacon';
  group.position.set(at.x, at.y, at.z);
  for (const turn of [0, Math.PI]) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.y = turn;
    mesh.frustumCulled = false; // the shader swings it
    group.add(mesh);
  }
  return group;
}

/** Five lamps under the gantry: red one by one, then all green. */
export function createStartLights(gantry, atmosphere) {
  const geometry = new THREE.CircleGeometry(0.17, 24);
  const lenses = gantry.lenses.map(([x, y, z]) => {
    const material = new THREE.MeshStandardMaterial({ color: 0x1a0605, emissive: 0xff1a0a, emissiveIntensity: 0, roughness: 0.25 });
    atmosphere.register(material, null, 'lens');
    const lens = new THREE.Mesh(geometry, material);
    lens.position.set(x, y, z);
    lens.rotation.y = gantry.rot;
    lens.translateZ(0.006);
    lens.name = 'start-light';
    return lens;
  });
  let shown = '';
  return {
    lenses,
    update(phase, countdown, raceTime) {
      let lit = 0, green = false;
      if (phase === 'countdown') lit = Math.min(5, Math.floor((3 - countdown) / 0.55) + 1);
      else if (phase === 'racing' && raceTime < 2.5) { lit = 5; green = true; }
      const key = `${lit}${green}`;
      if (key === shown) return;
      shown = key;
      lenses.forEach((lens, i) => {
        lens.material.emissive.setHex(green ? 0x1cff55 : 0xff1a0a);
        lens.material.emissiveIntensity = i < lit ? (green ? 5 : 9) : 0;
      });
    }
  };
}
