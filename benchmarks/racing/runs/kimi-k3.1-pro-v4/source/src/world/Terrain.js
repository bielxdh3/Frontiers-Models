import * as THREE from 'three';
import { smoothstep } from '../core/math.js';
import { getBridgeSpan } from './Bridge.js';

export class Terrain {
  constructor(track, material, forestMaterial = null, zoneMaterials = {}) {
    this.track = track;
    this.bridgeSpan = getBridgeSpan(track);
    this.minX = -980; this.maxX = 850;
    this.minZ = -560; this.maxZ = 900;
    this.step = 7;
    const bridgeFrames = [];
    for (let s = this.bridgeSpan.start; s <= this.bridgeSpan.end; s += 4) bridgeFrames.push(track.frameAt(s).position);
    const bridgeBounds = {
      minX: Math.min(...bridgeFrames.map(p => p.x)) - 38, maxX: Math.max(...bridgeFrames.map(p => p.x)) + 38,
      minZ: Math.min(...bridgeFrames.map(p => p.z)) - 38, maxZ: Math.max(...bridgeFrames.map(p => p.z)) + 38,
    };
    const axis = (min, max, fineMin, fineMax) => {
      const values = new Set();
      for (let value = min; value < max; value += this.step) values.add(value);
      values.add(max);
      for (let value = Math.floor(fineMin); value <= Math.ceil(fineMax); value += 1) if (value > min && value < max) values.add(value);
      return [...values].sort((a, b) => a - b);
    };
    this.xs = axis(this.minX, this.maxX, bridgeBounds.minX, bridgeBounds.maxX);
    this.zs = axis(this.minZ, this.maxZ, bridgeBounds.minZ, bridgeBounds.maxZ);
    this.nx = this.xs.length;
    this.nz = this.zs.length;
    this.heights = new Float32Array(this.nx * this.nz);
    const positions = new Float32Array(this.nx * this.nz * 3);
    const uvs = new Float32Array(this.nx * this.nz * 2);
    const colors = new Float32Array(this.nx * this.nz * 3);
    for (let iz = 0; iz < this.nz; iz++) {
      for (let ix = 0; ix < this.nx; ix++) {
        const index = iz * this.nx + ix;
        const x = this.xs[ix], z = this.zs[iz];
        const y = this.computeHeight(x, z);
        this.heights[index] = y;
        positions[index * 3] = x; positions[index * 3 + 1] = y; positions[index * 3 + 2] = z;
        uvs[index * 2] = x / 18; uvs[index * 2 + 1] = z / 18;
        const dry = smoothstep(390, 540, z);
        colors[index * 3] = 0.72 + dry * 0.16;
        colors[index * 3 + 1] = 0.76 - dry * 0.12;
        colors[index * 3 + 2] = 0.62 - dry * 0.22;
      }
    }
    const indices = [], zoneIndices = { Z1: [], Z2: [], Z3: [], Z4: [] };
    const extendedGround = !!(forestMaterial && zoneMaterials.Z2 && zoneMaterials.Z3);
    for (let z = 0; z < this.nz - 1; z++) for (let x = 0; x < this.nx - 1; x++) {
      const a = z * this.nx + x, b = a + 1, c = a + this.nx, d = c + 1;
      if (!forestMaterial) { indices.push(a, c, b, b, c, d); continue; }
      for (const triangle of [[a, c, b], [b, c, d]]) {
        const cx = triangle.reduce((sum, index) => sum + positions[index * 3], 0) / 3;
        const cz = triangle.reduce((sum, index) => sum + positions[index * 3 + 2], 0) / 3;
        zoneIndices[track.nearest(cx, cz).zone].push(...triangle);
      }
    }
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (!forestMaterial) this.geometry.setIndex(indices);
    else {
      const zones = extendedGround ? [['Z1', 0], ['Z4', 1], ['Z2', 2], ['Z3', 3]] : [['Z1', 0], ['Z2', 0], ['Z3', 0], ['Z4', 1]];
      let start = 0, merged = [];
      for (const [zone, materialIndex] of zones) {
        const triangleIndices = zoneIndices[zone]; merged = merged.concat(triangleIndices);
        if (triangleIndices.length) this.geometry.addGroup(start, triangleIndices.length, materialIndex);
        start += triangleIndices.length;
      }
      this.geometry.setIndex(merged);
    }
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingSphere();
    this.mesh = new THREE.Mesh(this.geometry, forestMaterial ? [material, forestMaterial, ...(extendedGround ? [zoneMaterials.Z2, zoneMaterials.Z3] : [])] : material);
    this.mesh.name = 'Terrain heightfield + exact collider';
    this.mesh.receiveShadow = true;
    this.mesh.userData.heightfield = { nx: this.nx, nz: this.nz, step: this.step, bridgeStep: 1 };
  }

  naturalHeight(x, z) {
    const shore = 540 + Math.sin(x / 280) * 18;
    if (z > shore) return -1.3 - Math.min(18, (z - shore) * 0.032);
    const rolling = Math.sin(x * 0.008) * 4 + Math.cos(z * 0.011) * 3 + Math.sin((x + z) * 0.004) * 5;
    const inland = 3 + Math.max(0, 480 - z) * 0.075 + rolling;
    if (z <= shore - 140) return inland;
    const beach = 2.2 - (z - (shore - 100)) * 0.035;
    const blend = smoothstep(shore - 140, shore - 100, z);
    return inland * (1 - blend) + beach * blend;
  }

  computeHeight(x, z) {
    const natural = this.naturalHeight(x, z);
    const near = this.track.nearest(x, z);
    const half = near.width * 0.5;
    const d = Math.abs(near.lateral);
    const road = this.track.roadHeight(near, near.lateral) - 0.08;
    if (d <= half + 12) {
      if (near.s >= this.bridgeSpan.start && near.s <= this.bridgeSpan.end) {
        const t = (near.s - this.bridgeSpan.start) / (this.bridgeSpan.end - this.bridgeSpan.start);
        const opening = Math.pow(Math.sin(t * Math.PI), 1.15) * 14;
        const underDeck = 1 - smoothstep(half - 4.0, half - 1.2, d);
        return road - opening * underDeck;
      }
      return road;
    }
    if (near.zone === 'Z3') {
      const terrace = smoothstep(half + 48, half + 78, d);
      return road * (1 - terrace) + natural * terrace;
    }
    if (d >= half + 24) return natural;
    const blend = smoothstep(half + 12, half + 24, d);
    return road * (1 - blend) + natural * blend;
  }

  sampleHeight(x, z) {
    if (x < this.minX || z < this.minZ || x >= this.maxX || z >= this.maxZ) return this.naturalHeight(x, z);
    const lowerBound = (values, target) => {
      let low = 0, high = values.length - 1;
      while (low + 1 < high) { const middle = (low + high) >> 1; if (values[middle] <= target) low = middle; else high = middle; }
      return low;
    };
    const ix = lowerBound(this.xs, x), iz = lowerBound(this.zs, z);
    const tx = (x - this.xs[ix]) / (this.xs[ix + 1] - this.xs[ix]);
    const tz = (z - this.zs[iz]) / (this.zs[iz + 1] - this.zs[iz]);
    const h = (x0, z0) => this.heights[z0 * this.nx + x0];
    const a = h(ix, iz) * (1 - tx) + h(ix + 1, iz) * tx;
    const b = h(ix, iz + 1) * (1 - tx) + h(ix + 1, iz + 1) * tx;
    return a * (1 - tz) + b * tz;
  }
}
