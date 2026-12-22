// Road surface, kerbs, verges and village sidewalks, all extruded from the same
// samples and world.roadHeight() that physics drives on. Markings, rubbered
// line, patches, sand drifts and pine litter are layers inside the road shader,
// so nothing floats or z-fights.
import * as THREE from 'three';
import { mod, saturate, smoothstep } from '../core/math.js';
import { VERGE } from '../world/world.js';
import { NOISE, addNightLights, addWorldVaryings } from './glsl.js';
import { groundWeights } from './ground.js';

const CHUNK = 64; // metres per mesh, for culling

class Ribbon {
  constructor(extra = {}) {
    this.pos = []; this.nor = []; this.uv = []; this.index = [];
    this.extra = Object.fromEntries(Object.entries(extra).map(([k, size]) => [k, { size, data: [] }]));
    this.prev = null;
  }
  /** Add a ring of points; consecutive rings are stitched left to right. */
  ring(points) {
    const base = this.pos.length / 3;
    for (const p of points) {
      this.pos.push(p.x, p.y, p.z);
      this.nor.push(p.nx ?? 0, p.ny ?? 1, p.nz ?? 0);
      this.uv.push(p.u, p.v);
      for (const key in this.extra) this.extra[key].data.push(...p[key]);
    }
    if (this.prev && this.prev.count === points.length) {
      const a = this.prev.base;
      for (let i = 0; i < points.length - 1; i++) {
        this.index.push(a + i, a + i + 1, base + i + 1, a + i, base + i + 1, base + i);
      }
    }
    this.prev = { base, count: points.length };
  }
  cut() { this.prev = null; }
  mesh(material, { flat = false } = {}) {
    if (!this.index.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    for (const key in this.extra) g.setAttribute(key, new THREE.Float32BufferAttribute(this.extra[key].data, this.extra[key].size));
    g.setIndex(this.index);
    if (flat) g.computeVertexNormals();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material);
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    return m;
  }
}

function slopeNormal(f, out = {}) {
  const gx = f.grade * f.fx - f.tanBank * f.rx;
  const gz = f.grade * f.fz - f.tanBank * f.rz;
  const l = Math.hypot(gx, 1, gz);
  out.nx = -gx / l; out.ny = 1 / l; out.nz = -gz / l;
  return out;
}

function lineTexture(line, length) {
  const n = 1024;
  const data = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const s = (i / n) * length;
    const x = s / line.ds, k = Math.floor(x) % line.n, t = x - Math.floor(x);
    const d = line.d[k] + (line.d[(k + 1) % line.n] - line.d[k]) * t;
    data[i] = THREE.DataUtils.toHalfFloat(d);
  }
  const texture = new THREE.DataTexture(data, n, 1, THREE.RedFormat, THREE.HalfFloatType);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

function roadMaterial(assets, atmosphere, night, world, line) {
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.52, 0.52, 0.53),
    map: assets.tiled('asphalt_04', 'diff', 5.2),
    normalMap: assets.tiled('asphalt_04', 'nor', 5.2),
    roughnessMap: assets.tiled('asphalt_04', 'arm', 5.2),
    aoMap: assets.tiled('asphalt_04', 'arm', 5.2),
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughness: 0.98,
    envMapIntensity: 0.9
  });
  const slots = [];
  for (let k = 0; k < 6; k++) {
    const g = world.gridSlot(k);
    slots.push(new THREE.Vector2(g.s, g.d));
  }
  const uniforms = {
    lineTex: { value: lineTexture(line, world.track.length) },
    crackMap: { value: assets.get('asphalt_02', 'diff') },
    sandMap: { value: assets.get('sand_01', 'diff') },
    litterMap: { value: assets.get('forrest_ground_01', 'diff') },
    trackLength: { value: world.track.length },
    startS: { value: world.track.startS },
    gridSlots: { value: slots }
  };
  atmosphere.register(material, (shader) => {
    addWorldVaryings(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 road;\nattribute vec2 drift;\nvarying vec3 vRoad;\nvarying vec2 vDrift;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = road;\nvDrift = drift;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D lineTex;
        uniform sampler2D crackMap;
        uniform sampler2D sandMap;
        uniform sampler2D litterMap;
        uniform float trackLength;
        uniform float startS;
        uniform vec2 gridSlots[6];
        varying vec3 vRoad;
        varying vec2 vDrift;
        ${NOISE}
        float bandAA(float x, float halfWidth) {
          float fw = max(fwidth(x), 0.004);
          return 1.0 - smoothstep(halfWidth - fw, halfWidth + fw, abs(x));
        }`)
      .replace('#include <map_fragment>', ROAD_FRAGMENT)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor - rubber * 0.2, 0.05, 1.0);
        roughnessFactor = mix(roughnessFactor, 0.55, paint);
        roughnessFactor = mix(roughnessFactor, 0.97, cover);`);
    addNightLights(shader, night, { cars: true });
  }, 'road');
  return material;
}

const ROAD_FRAGMENT = /* glsl */`
  #include <map_fragment>
  float roadD = vRoad.x, roadS = vRoad.y, roadHW = vRoad.z;
  vec2 rc = vec2(roadD, roadS);
  // second sample at another scale breaks the repeat
  vec3 alt = texture2D(map, mat2(0.8, 0.6, -0.6, 0.8) * rc / 17.0 + 0.31).rgb * diffuse;
  diffuseColor.rgb = mix(diffuseColor.rgb, alt, smoothstep(0.34, 0.66, vnoise(rc * 0.08)) * 0.7);
  // resurfaced patches, cracked stretches and tar seams
  float tone = vnoise(vec2(roadD * 0.28, roadS * 0.035));
  diffuseColor.rgb *= mix(0.82, 1.14, tone) * mix(0.93, 1.07, vnoise(rc * vec2(1.3, 0.45)));
  float cracked = smoothstep(0.62, 0.72, vnoise(vec2(roadD * 0.16 + 4.0, roadS * 0.021)));
  vec3 crackTex = texture2D(crackMap, rc / 4.3).rgb;
  diffuseColor.rgb = mix(diffuseColor.rgb, crackTex * diffuse * 1.25, cracked);
  float seam = bandAA(fract(roadS / 61.0 + 0.13) * 61.0 - 30.5, 0.025);
  diffuseColor.rgb *= 1.0 - 0.28 * seam;
  // rubbered-in racing line
  float dl = texture2D(lineTex, vec2(roadS / trackLength, 0.5)).r;
  float tracks = smoothstep(0.62, 0.12, abs(abs(roadD - dl) - 0.82));
  float rubber = tracks * (0.45 + 0.55 * vnoise(vec2(roadD * 3.1, roadS * 0.09)));
  diffuseColor.rgb *= 1.0 - 0.34 * rubber;
  // paint: edge lines, centre dashes, start line, grid boxes
  float wear = 0.5 * vnoise(rc * 9.0) + 0.5 * vnoise(rc * 1.1);
  float rs = mod(roadS - startS + trackLength * 0.5, trackLength) - trackLength * 0.5;
  float paint = bandAA(abs(roadD) - (roadHW - 0.4), 0.065);
  float nearGrid = step(-34.0, rs) * step(rs, 6.0);
  paint = max(paint, bandAA(roadD, 0.055) * step(fract(roadS / 9.0), 0.42) * (1.0 - nearGrid));
  for (int k = 0; k < 6; k++) {
    float a = mod(roadS - gridSlots[k].x + trackLength * 0.5, trackLength) - trackLength * 0.5;
    float l = roadD - gridSlots[k].y;
    float front = bandAA(a - 2.7, 0.08) * bandAA(l, 1.25);
    float sides = bandAA(abs(l) - 1.2, 0.06) * bandAA(a - 2.0, 0.75);
    paint = max(paint, max(front, sides));
  }
  paint *= 0.45 + 0.55 * smoothstep(0.18, 0.55, wear);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.61, 0.56), paint);
  float startBand = bandAA(rs, 1.2) * bandAA(roadD, roadHW - 0.5);
  float checker = mod(floor((rs + 1.2) / 0.6) + floor((roadD + roadHW) / 0.6), 2.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.018), vec3(0.68), checker), startBand * (0.72 + 0.28 * wear));
  // wind-blown sand on the seaward edge, pine needles under the trees
  float sandNoise = fbm3(vec2(roadS * 0.16, roadD * 0.55));
  float reach = 3.4 * smoothstep(0.42, 0.8, sandNoise) + 0.25;
  float sand = vDrift.x * smoothstep(roadHW - reach, roadHW - reach * 0.25, -roadD) * (0.55 + 0.45 * vnoise(rc * 5.0));
  vec3 sandColor = texture2D(sandMap, rc / 3.1).rgb * vec3(1.45, 1.3, 1.2);
  diffuseColor.rgb = mix(diffuseColor.rgb, sandColor, clamp(sand, 0.0, 1.0));
  float litterNoise = fbm3(vec2(roadS * 0.4, roadD * 0.8) + 20.0);
  float litter = vDrift.y * smoothstep(roadHW - 2.3 * litterNoise, roadHW + 0.2, abs(roadD)) * smoothstep(0.35, 0.7, vnoise(rc * 3.4) * 0.6 + litterNoise * 0.6);
  vec3 litterColor = texture2D(litterMap, rc / 2.2).rgb * vec3(1.05, 0.9, 0.62);
  diffuseColor.rgb = mix(diffuseColor.rgb, litterColor, clamp(litter, 0.0, 1.0));
  float cover = clamp(sand + litter, 0.0, 1.0);
  paint *= 1.0 - cover;
`;

function kerbMaterial(assets, atmosphere, night) {
  const material = new THREE.MeshStandardMaterial({
    map: assets.tiled('concrete_floor_worn_001', 'diff', 2.2),
    normalMap: assets.tiled('concrete_floor_worn_001', 'nor', 2.2),
    roughnessMap: assets.tiled('concrete_floor_worn_001', 'arm', 2.2),
    aoMap: assets.tiled('concrete_floor_worn_001', 'arm', 2.2),
    roughness: 0.9,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  atmosphere.register(material, (shader) => {
    addWorldVaryings(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 road;\nvarying vec3 vRoad;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = road;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vRoad;\n${NOISE}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float grain = dot(diffuseColor.rgb, vec3(0.333));
        float fw = max(fwidth(vRoad.y / 2.6), 0.001);
        float stripe = clamp(0.5 - (abs(fract(vRoad.y / 2.6) - 0.5) - 0.25) / fw, 0.0, 1.0);
        vec3 paint = mix(vec3(0.74, 0.72, 0.68), vec3(0.45, 0.028, 0.02), stripe);
        paint *= 0.45 + 1.7 * grain;
        float chipped = smoothstep(0.62, 0.8, vnoise(vRoad.xy * vec2(4.0, 2.3)) * 0.65 + vnoise(vRoad.xy * 17.0) * 0.35);
        float scuff = 1.0 - 0.45 * smoothstep(0.5, 0.0, vRoad.x) * vnoise(vRoad.xy * vec2(2.0, 0.4));
        diffuseColor.rgb = mix(paint * scuff, diffuseColor.rgb * 0.9, chipped);`);
    addNightLights(shader, night, { cars: true });
  }, 'kerb');
  return material;
}

function stoneMaterial(assets, atmosphere, night, id, tile, color) {
  const material = new THREE.MeshStandardMaterial({
    color,
    map: assets.tiled(id, 'diff', tile),
    normalMap: assets.tiled(id, 'nor', tile),
    roughnessMap: assets.tiled(id, 'arm', tile),
    aoMap: assets.tiled(id, 'arm', tile),
    roughness: 1
  });
  atmosphere.register(material, (shader) => addNightLights(shader, night, { cars: true }), 'stone');
  return material;
}

export function buildRoad(world, line, { assets, atmosphere, night, ground }) {
  const { track, layout } = world;
  const group = new THREE.Group();
  group.name = 'road';
  const materials = {
    road: roadMaterial(assets, atmosphere, night, world, line),
    kerb: kerbMaterial(assets, atmosphere, night),
    curb: stoneMaterial(assets, atmosphere, night, 'concrete_wall_003', 1.6, new THREE.Color(0.72, 0.7, 0.66)),
    sidewalk: stoneMaterial(assets, atmosphere, night, 'pavement_02', 2.8, new THREE.Color(0.92, 0.9, 0.86))
  };
  const add = (ribbon, material, name, shadow = false) => {
    const mesh = ribbon.mesh(material);
    if (!mesh) return;
    mesh.name = name;
    mesh.castShadow = shadow;
    group.add(mesh);
  };

  const z1 = track.zones.find((z) => z.id === 'Z1'), z4 = track.zones.find((z) => z.id === 'Z4');
  const rampIn = (s, zone, fade) => {
    if (!track.inRange(s, zone.s0, zone.s1)) return 0;
    return smoothstep(0, fade, mod(s - zone.s0, track.length)) * smoothstep(0, fade, mod(zone.s1 - s, track.length));
  };

  const n = track.count;
  const perChunk = Math.round(CHUNK / track.ds);
  const f = {};
  const weights = new Float32Array(8);
  for (let start = 0; start < n; start += perChunk) {
    const end = Math.min(start + perChunk, n);
    const road = new Ribbon({ road: 3, drift: 2 });
    const kerbs = [new Ribbon({ road: 3 }), new Ribbon({ road: 3 })];
    const verges = [new Ribbon({ splatA: 4, splatB: 4 }), new Ribbon({ splatA: 4, splatB: 4 })];
    const curbs = [new Ribbon(), new Ribbon()];
    const walks = [new Ribbon(), new Ribbon()];
    for (let k = start; k <= end; k++) {
      const i = k % n;
      const s = k === n ? 0 : track.samples[i].s;
      const v = k === n ? track.length : track.samples[i].s;
      track.at(s, f);
      const nrm = slopeNormal(f);
      const hw = f.halfW;
      const at = (d, lift = 0) => ({ x: f.x + f.rx * d, y: world.roadHeight(s, d) + lift, z: f.z + f.rz * d });
      const edgeY = (d) => f.y - Math.max(-hw, Math.min(hw, d)) * f.tanBank;

      // asphalt
      const sand = z1 ? rampIn(s, z1, 30) : 0;
      const litter = z4 ? rampIn(s, z4, 40) : 0;
      const ds = [-1, -0.72, -0.4, 0, 0.4, 0.72, 1].map((t) => t * hw);
      road.ring(ds.map((d) => ({ ...at(d), ...nrm, u: d, v, road: [d, v, hw], drift: [sand, litter] })));

      const bridge = layout.onBridge(s);
      const village = bridge || track.zoneAt(s) === 'Z3';
      for (const side of [-1, 1]) {
        const si = side < 0 ? 0 : 1;
        // lateral order must run left -> right so triangles face up
        const order = (arr) => (side < 0 ? arr.slice().reverse() : arr);
        // kerbs
        if (!village && layout.kerbAt(s, side)) {
          kerbs[si].ring(order([0, 0.22, 0.48, 0.72, 0.95]).map((o) => {
            const d = side * (hw + o);
            return { ...at(d, 0.002), ...nrm, u: o, v, road: [o, v, hw] };
          }));
        } else kerbs[si].cut();

        if (village) {
          verges[si].cut();
          const ys = [0, 0.05, 0.1, 0.2, 0.32];
          curbs[si].ring(order(ys).map((o) => {
            const d = side * (hw + o);
            const p = at(d, o === 0 ? 0.001 : 0);
            const tilt = o > 0.04 && o < 0.22;
            return { ...p, nx: tilt ? -side * f.rx * 0.8 : 0, ny: tilt ? 0.6 : 1, nz: tilt ? -side * f.rz * 0.8 : 0, u: o * 3, v };
          }));
          const outer = bridge ? 1.35 : VERGE;
          const pts = order(bridge ? [0.32, 0.8, outer] : [0.32, 1.5, 2.8, VERGE, VERGE + 0.03]).map((o) => {
            const d = side * (hw + o);
            const drop = o > VERGE ? -0.3 : 0;
            const y = edgeY(d) + 0.12 + drop;
            return { x: f.x + f.rx * d, y, z: f.z + f.rz * d, nx: drop ? side * f.rx : 0, ny: drop ? 0 : 1, nz: drop ? side * f.rz : 0, u: o, v };
          });
          walks[si].ring(pts);
        } else {
          curbs[si].cut();
          walks[si].cut();
          if ((k - start) % 2 === 0 || k === end) {
            const zone = track.zoneAt(s);
            verges[si].ring(order([0, 0.5, 1.3, 2.5, VERGE]).map((o) => {
              const d = side * (hw + o);
              const x = f.x + f.rx * d, z = f.z + f.rz * d;
              const y = edgeY(d) - 0.004 - 0.02 * saturate(o / VERGE);
              const coast = world.terrain.coast[world.terrain.vertexAt(x, z)];
              const beach = world.terrain.beach[world.terrain.vertexAt(x, z)];
              groundWeights(x, z, { coast, beach, zone, edge: o, side }, weights);
              return { x, y, z, ...nrm, u: o, v, splatA: [weights[0], weights[1], weights[2], weights[3]], splatB: [weights[4], weights[5], weights[6], weights[7]] };
            }));
          }
        }
      }
    }
    add(road, materials.road, `road_${start}`);
    for (let si = 0; si < 2; si++) {
      add(kerbs[si], materials.kerb, `kerb_${start}_${si}`);
      add(verges[si], ground, `verge_${start}_${si}`);
      add(curbs[si], materials.curb, `curb_${start}_${si}`);
      add(walks[si], materials.sidewalk, `walk_${start}_${si}`);
    }
  }
  return { group, materials };
}
