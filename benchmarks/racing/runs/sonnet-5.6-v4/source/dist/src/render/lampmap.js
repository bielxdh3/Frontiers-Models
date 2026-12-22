// Street lamps are far too many to be real lights, so their light is baked once
// into a world-space irradiance map that every lit surface samples at night.
// RGB = irradiance, A = height of the lamps lighting that spot / 64.
import * as THREE from 'three';

const CELL = 1.25;

export function bakeLampMap(lamps) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const l of lamps) {
    const reach = l.radius * 1.8;
    x0 = Math.min(x0, l.x - reach); z0 = Math.min(z0, l.z - reach);
    x1 = Math.max(x1, l.x + reach); z1 = Math.max(z1, l.z + reach);
  }
  const nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL);
  const light = new Float32Array(nx * nz * 3), height = new Float32Array(nx * nz), weight = new Float32Array(nx * nz);
  const color = new THREE.Color();
  for (const l of lamps) {
    color.set(l.color);
    const reach = l.radius * 1.8, core = l.radius * 0.45;
    const i0 = Math.max(0, Math.floor((l.x - reach - x0) / CELL)), i1 = Math.min(nx - 1, Math.ceil((l.x + reach - x0) / CELL));
    const j0 = Math.max(0, Math.floor((l.z - reach - z0) / CELL)), j1 = Math.min(nz - 1, Math.ceil((l.z + reach - z0) / CELL));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const d2 = (x0 + (i + 0.5) * CELL - l.x) ** 2 + (z0 + (j + 0.5) * CELL - l.z) ** 2;
        if (d2 >= reach * reach) continue;
        const k = j * nx + i;
        const window = (1 - d2 / (reach * reach)) ** 2;
        const power = (l.power * window) / (1 + d2 / (core * core));
        light[k * 3] += color.r * power;
        light[k * 3 + 1] += color.g * power;
        light[k * 3 + 2] += color.b * power;
        // the height is spread wider than the light so filtering never dips it
        height[k] += window * l.y;
        weight[k] += window;
      }
    }
  }
  const data = new Uint16Array(nx * nz * 4);
  const half = THREE.DataUtils.toHalfFloat;
  for (let k = 0; k < nx * nz; k++) {
    for (let c = 0; c < 3; c++) data[k * 4 + c] = half(light[k * 3 + c]);
    data[k * 4 + 3] = half(weight[k] > 0 ? height[k] / weight[k] / 64 : 0);
  }
  const texture = new THREE.DataTexture(data, nx, nz, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return { texture, rect: new THREE.Vector4(x0, z0, 1 / (nx * CELL), 1 / (nz * CELL)) };
}
