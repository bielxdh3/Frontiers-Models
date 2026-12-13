// Background: an illustrative, seeded star field (not a star catalogue) and a baked schematic Milky Way.
// Both are drawn as directions only (w = 0), so they sit at infinity and never show parallax.
import * as THREE from 'three';
import { STAR_VERT, STAR_FRAG, SKY_VERT, SKY_FRAG } from './glsl.js';
import { blankTexture } from './bodies.js';
import { mulberry32, DEG } from '../core/units.js';

const sph = (lonDeg, latDeg) => {
  const lo = lonDeg * DEG, la = latDeg * DEG;
  return [Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)];
};
const PALETTE = [[0.72, 0.82, 1.0], [0.86, 0.91, 1.0], [1.0, 1.0, 1.0], [1.0, 0.96, 0.86], [1.0, 0.86, 0.66], [1.0, 0.74, 0.55]];
const WEIGHTS = [0.08, 0.2, 0.3, 0.22, 0.14, 0.06];

export class Sky {
  constructor(scene, count = 7000) {
    this.scene = scene;
    const rnd = mulberry32(20261212);
    const gp = sph(180.02, 29.81), gc = sph(266.84, -5.54);
    const gy = [gp[1] * gc[2] - gp[2] * gc[1], gp[2] * gc[0] - gp[0] * gc[2], gp[0] * gc[1] - gp[1] * gc[0]];
    const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), mag = new Float32Array(count);
    const M = 6.9, span = Math.pow(10, 0.45 * M) - 1;
    for (let k = 0; k < count; k++) {
      let d;
      if (rnd() < 0.42) {                       // concentrated toward the galactic plane
        const l = rnd() * Math.PI * 2, b = (rnd() + rnd() + rnd() - 1.5) * 0.28;
        const cb = Math.cos(b), x = cb * Math.cos(l), y = cb * Math.sin(l), z = Math.sin(b);
        d = [gc[0] * x + gy[0] * y + gp[0] * z, gc[1] * x + gy[1] * y + gp[1] * z, gc[2] * x + gy[2] * y + gp[2] * z];
      } else {
        const z = rnd() * 2 - 1, a = rnd() * Math.PI * 2, s = Math.sqrt(1 - z * z);
        d = [s * Math.cos(a), z, s * Math.sin(a)];
      }
      pos.set(d, k * 3);
      const m = Math.log10(1 + rnd() * span) / 0.45;                 // more faint stars than bright ones
      mag[k] = Math.min(3, Math.max(0.07, Math.pow(Math.pow(10, -0.4 * (m - 2.6)), 0.6)));
      let u = rnd(), c = 0; while (c < WEIGHTS.length - 1 && u > WEIGHTS[c]) { u -= WEIGHTS[c]; c++; }
      col.set(PALETTE[c], k * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aMag', new THREE.BufferAttribute(mag, 1));
    this.starUniforms = { uPixelRatio: { value: 1 }, uBrightness: { value: 1 }, uFovScale: { value: 1 } };
    this.stars = new THREE.Points(g, new THREE.ShaderMaterial({
      // Stars sit on the far plane and are depth-tested: additive points are drawn in the transparent
      // pass, after the planets, so without the test they would shine through every body.
      vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, uniforms: this.starUniforms,
      transparent: true, depthTest: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.stars.frustumCulled = false; this.stars.renderOrder = -9;
    scene.add(this.stars);

    this.skyUniforms = { uMap: { value: blankTexture() }, uBrightness: { value: 0 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: this.skyUniforms, side: THREE.BackSide, depthTest: true, depthWrite: false,
    }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; this.dome.visible = false;
    scene.add(this.dome);
    this.hasMilkyWay = false;
  }
  setMilkyWay(baked) {
    if (!baked) return;
    if (this._target) this._target.dispose();
    this._target = baked.target; this.skyUniforms.uMap.value = baked.texture; this.hasMilkyWay = true;
  }
  update(view, opts) {
    this.stars.visible = opts.stars;
    this.dome.visible = opts.milkyWay && this.hasMilkyWay;
    this.starUniforms.uPixelRatio.value = view.pixelRatio;
    this.starUniforms.uBrightness.value = opts.starBrightness;
    this.starUniforms.uFovScale.value = Math.min(1.6, Math.max(0.85, Math.sqrt(45 / view.fov)));
    this.skyUniforms.uBrightness.value = opts.starBrightness * 1.15;
  }
  dispose() {
    this.stars.geometry.dispose(); this.stars.material.dispose(); this.dome.geometry.dispose(); this.dome.material.dispose();
    if (this._target) this._target.dispose();
  }
}
