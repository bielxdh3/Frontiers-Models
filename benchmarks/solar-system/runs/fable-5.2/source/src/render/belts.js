// Schematic populations: the main asteroid belt and Kuiper Belt as representative Keplerian particles
// advanced on the GPU, a schematic Oort Cloud shell, and the hypothetical comet's coma and tails.
// None of these particles is a catalogued object; the interface labels them as representative.
import * as THREE from 'three';
import { BELT_VERT, BELT_FRAG, CLOUD_VERT, CLOUD_FRAG, CORONA_VERT, GLOW_FRAG } from './glsl.js';
import { mulberry32, DEG, TAU, AU_KM, J2000_JD, eclToRender, v3 } from '../core/units.js';
import { HELIO_DU_AT_1AU, AU_IN_DU_TRUE } from '../core/scale.js';
import { cometActivity, velocityKms } from '../core/ephemeris.js';

const GAUSS_K = 0.01720209895;
const REBASE_DAYS = 1500;

function rayleigh(rnd, sigma) { return sigma * Math.sqrt(-2 * Math.log(1 - rnd() * 0.999999)); }

function makeBelt(kind, count, seed) {
  const rnd = mulberry32(seed);
  const orb = new Float32Array(count * 4), P = new Float32Array(count * 3), Q = new Float32Array(count * 3), look = new Float32Array(count * 2);
  const M0 = new Float64Array(count), n = new Float64Array(count);
  const p = [0, 0, 0], q = [0, 0, 0];
  for (let k = 0; k < count; k++) {
    let a, e, inc;
    if (kind === 'main') {
      do { a = 2.12 + 1.16 * Math.pow(rnd(), 0.85); }
      while ([2.502, 2.825, 2.958].some((gap) => Math.abs(a - gap) < 0.022) || (a > 3.27 && rnd() < 0.8));   // Kirkwood gaps
      e = Math.min(0.32, rayleigh(rnd, 0.085)); inc = Math.min(30, rayleigh(rnd, 6.5));
    } else {
      const u = rnd();
      if (u < 0.2) { a = 39.4 + (rnd() - 0.5) * 0.5; e = 0.1 + rnd() * 0.18; inc = Math.min(30, rayleigh(rnd, 8)); }           // 3:2 resonance
      else if (u < 0.85) { a = 42 + rnd() * 5.6; e = Math.min(0.2, rayleigh(rnd, 0.05)); inc = Math.min(32, rayleigh(rnd, rnd() < 0.6 ? 2.6 : 12)); } // classical
      else { a = 30 + rnd() * 25; e = 0.05 + rnd() * 0.3; inc = Math.min(36, rayleigh(rnd, 11)); }
    }
    const node = rnd() * TAU, w = rnd() * TAU, i = inc * DEG;
    const cO = Math.cos(node), sO = Math.sin(node), cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(i), si = Math.sin(i);
    eclToRender([cO * cw - sO * sw * ci, sO * cw + cO * sw * ci, sw * si], p);
    eclToRender([-cO * sw - sO * cw * ci, -sO * sw + cO * cw * ci, cw * si], q);
    P.set(p, k * 3); Q.set(q, k * 3);
    M0[k] = rnd() * TAU; n[k] = GAUSS_K / Math.pow(a, 1.5);
    orb[k * 4] = a; orb[k * 4 + 1] = e; orb[k * 4 + 2] = M0[k]; orb[k * 4 + 3] = n[k];
    look[k * 2] = 0.55 + 1.6 * Math.pow(rnd(), 4); look[k * 2 + 1] = 0.35 + 0.65 * rnd();
  }
  return { orb, P, Q, look, M0, n, count };
}

export class Belt {
  constructor(scene, kind, count, color) {
    this.kind = kind; this.data = makeBelt(kind, count, kind === 'main' ? 4242 : 9191);
    const d = this.data, g = new THREE.BufferGeometry();
    this.orbAttr = new THREE.BufferAttribute(d.orb, 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('aOrb', this.orbAttr); g.setAttribute('aP', new THREE.BufferAttribute(d.P, 3)); g.setAttribute('aQ', new THREE.BufferAttribute(d.Q, 3));
    g.setAttribute('aLook', new THREE.BufferAttribute(d.look, 2));
    this.uniforms = {
      uT: { value: 0 }, uMix: { value: 0 }, uHelio: { value: HELIO_DU_AT_1AU }, uAuTrue: { value: AU_IN_DU_TRUE }, uPixelRatio: { value: 1 },
      uSizeScale: { value: 1 }, uOpacity: { value: 1 }, uCam: { value: new THREE.Vector3() }, uColor: { value: new THREE.Color(color) },
    };
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      vertexShader: BELT_VERT, fragmentShader: BELT_FRAG, uniforms: this.uniforms, transparent: true, depthWrite: false,
    }));
    this.points.frustumCulled = false; this.points.renderOrder = 0; this.points.visible = false;
    this.epoch = null;
    scene.add(this.points);
  }
  update(world, cam, view, visible, opacity) {
    this.points.visible = visible && opacity > 0.01;
    if (!this.points.visible) return;
    const d = this.data, jd = world.jd;
    if (this.epoch === null || Math.abs(jd - this.epoch) > REBASE_DAYS) {     // keep float32 phase precision
      this.epoch = jd;
      for (let k = 0; k < d.count; k++) d.orb[k * 4 + 2] = (d.M0[k] + d.n[k] * (jd - J2000_JD)) % TAU;
      this.orbAttr.needsUpdate = true;
    }
    const sun = world.get('sun').pos, u = this.uniforms;
    u.uT.value = jd - this.epoch; u.uMix.value = world.scale.mix; u.uPixelRatio.value = view.pixelRatio;
    u.uCam.value.set(cam[0] - sun[0], cam[1] - sun[1], cam[2] - sun[2]);
    u.uSizeScale.value = (this.kind === 'main' ? 1.0 : 2.2) * world.scale.radius(500) * view.pxPerRad * 1.4;
    u.uOpacity.value = opacity;
  }
  dispose() { this.points.geometry.dispose(); this.points.material.dispose(); }
}

function cloudPoints(scene, count, renderOrder = 0) {
  const g = new THREE.BufferGeometry();
  const attr = { position: new Float32Array(count * 3), aColor: new Float32Array(count * 3), aSize: new Float32Array(count), aAlpha: new Float32Array(count) };
  g.setAttribute('position', new THREE.BufferAttribute(attr.position, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aColor', new THREE.BufferAttribute(attr.aColor, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(attr.aSize, 1));
  g.setAttribute('aAlpha', new THREE.BufferAttribute(attr.aAlpha, 1));
  const uniforms = { uPixelRatio: { value: 1 }, uOpacity: { value: 1 }, uSizeScale: { value: 1 }, uMinPx: { value: 1.2 }, uMaxPx: { value: 6 } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  points.frustumCulled = false; points.renderOrder = renderOrder; points.visible = false;
  scene.add(points);
  return { points, attr, uniforms, geometry: g };
}

/** Schematic Oort Cloud: a thick shell from 2,000 to 100,000 au. Hypothesised, never directly observed. */
export class OortCloud {
  constructor(scene, count = 5000) {
    this.count = count; this.c = cloudPoints(scene, count); this.mix = null;
    const rnd = mulberry32(777), a = this.c.attr;
    this.dir = new Float32Array(count * 3); this.au = new Float64Array(count);
    for (let k = 0; k < count; k++) {
      const inner = rnd() < 0.35;                                  // flattened inner cloud, spherical outer cloud
      const r = inner ? 2000 * Math.pow(10, rnd()) : 20000 * Math.pow(5, rnd());
      let z = rnd() * 2 - 1; if (inner) z *= 0.35;
      const t = rnd() * TAU, s = Math.sqrt(1 - z * z);
      this.dir.set([s * Math.cos(t), z, s * Math.sin(t)], k * 3); this.au[k] = r;
      a.aColor.set([0.62, 0.72, 0.9], k * 3); a.aSize[k] = 0.6 + rnd(); a.aAlpha[k] = 0.25 + 0.45 * rnd();
    }
    this.c.uniforms.uMinPx.value = 1.3; this.c.uniforms.uMaxPx.value = 3.2;
  }
  update(world, cam, view, visible, opacity) {
    const p = this.c.points;
    p.visible = visible && opacity > 0.01;
    if (!p.visible) return;
    if (this.mix !== world.scale.mix) {
      const pos = this.c.attr.position;
      for (let k = 0; k < this.count; k++) {
        const d = world.scale.helioDistance(this.au[k] * AU_KM);
        pos[k * 3] = this.dir[k * 3] * d; pos[k * 3 + 1] = this.dir[k * 3 + 1] * d; pos[k * 3 + 2] = this.dir[k * 3 + 2] * d;
      }
      this.c.geometry.attributes.position.needsUpdate = true; this.mix = world.scale.mix;
    }
    const sun = world.get('sun').pos;
    p.position.set(sun[0] - cam[0], sun[1] - cam[1], sun[2] - cam[2]);
    const u = this.c.uniforms;
    u.uPixelRatio.value = view.pixelRatio; u.uOpacity.value = opacity;
    u.uSizeScale.value = world.scale.helioDistance(120 * AU_KM) * view.pxPerRad;
  }
  dispose() { this.c.geometry.dispose(); this.c.points.material.dispose(); }
}

/**
 * Coma, ion tail and dust tail of the hypothetical comet. Lengths follow an illustrative activity
 * law (see cometActivity) and are mapped through the display scale like every other distance.
 */
export class CometTails {
  constructor(scene) {
    const N_ION = 420, N_DUST = 760, N_COMA = 240;
    this.count = N_ION + N_DUST + N_COMA; this.c = cloudPoints(scene, this.count, 2);
    const rnd = mulberry32(31337), a = this.c.attr, g = () => (rnd() + rnd() + rnd() - 1.5) * 0.82;
    this.local = new Float32Array(this.count * 3);      // x along the anti-sun axis, y toward where the comet came from, z normal
    let k = 0;
    for (let j = 0; j < N_ION; j++, k++) {
      const t = Math.pow(rnd(), 0.75);
      this.local.set([t, g() * 0.012 * (0.4 + t), g() * 0.012 * (0.4 + t)], k * 3);
      a.aColor.set([0.42, 0.66, 1.0], k * 3); a.aSize[k] = 0.012 + 0.02 * rnd(); a.aAlpha[k] = 0.34 * (1 - t) * (0.5 + rnd());
    }
    for (let j = 0; j < N_DUST; j++, k++) {
      const t = Math.pow(rnd(), 0.9) * 0.72, spread = 0.03 + 0.13 * t;
      this.local.set([t * (1 - 0.25 * t), 0.55 * t * t + g() * spread, g() * spread * 0.45], k * 3);
      a.aColor.set([1.0, 0.92, 0.74], k * 3); a.aSize[k] = 0.02 + 0.035 * rnd(); a.aAlpha[k] = 0.26 * (1 - t / 0.72) * (0.4 + rnd());
    }
    for (let j = 0; j < N_COMA; j++, k++) {
      this.local.set([g() * 0.02 + 0.004, g() * 0.02, g() * 0.02], k * 3);
      a.aColor.set([0.72, 0.95, 0.86], k * 3); a.aSize[k] = 0.016 + 0.02 * rnd(); a.aAlpha[k] = 0.3 * (0.4 + rnd());
    }
    this.c.uniforms.uMinPx.value = 1.0; this.c.uniforms.uMaxPx.value = 22;
    // the coma itself is one smooth glow, so it also reads well from right next to the nucleus
    this.comaUniforms = { uSize: { value: 1 }, uColor: { value: new THREE.Color(0.55, 0.95, 0.8) }, uOpacity: { value: 0 } };
    this.coma = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: CORONA_VERT, fragmentShader: GLOW_FRAG, uniforms: this.comaUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.coma.frustumCulled = false; this.coma.renderOrder = 2; this.coma.visible = false;
    scene.add(this.coma);
    this.activity = 0; this.lengthKm = 0; this.comaKm = 0;
    this._x = new THREE.Vector3(); this._y = new THREE.Vector3(); this._z = new THREE.Vector3(); this._m = new THREE.Matrix4();
  }
  update(world, cam, view, visible) {
    const p = this.c.points, comet = world.get('comet');
    const rAu = comet.distSunKm / AU_KM;
    this.activity = cometActivity(rAu);
    this.lengthKm = this.activity * 0.45 * AU_KM;
    this.comaKm = Math.sqrt(this.activity) * 9e4;
    p.visible = visible && this.activity > 0.003;
    this.coma.visible = p.visible;
    if (!p.visible) return;
    {
      const edge = world.displayOfHelio(v3.addScaled(comet.km, v3.norm(v3.copy(comet.km)), this.comaKm));
      const size = Math.max(v3.dist(edge, comet.pos), comet.radius * (1.5 + 3.5 * Math.sqrt(this.activity)));
      this.coma.position.set(comet.pos[0] - cam[0], comet.pos[1] - cam[1], comet.pos[2] - cam[2]);
      // from inside the coma the glow would wash out the whole view: fade it as the camera approaches
      const near = Math.min(1, Math.max(0.06, v3.dist(cam, comet.pos) / (size * 7)));
      this.comaUniforms.uSize.value = size; this.comaUniforms.uOpacity.value = (0.2 + 0.6 * Math.sqrt(this.activity)) * near;
    }
    // displayed tail length: map the physical end point through the display scale
    const away = v3.norm(v3.copy(comet.km));
    const endKm = v3.addScaled(comet.km, away, this.lengthKm);
    const end = world.displayOfHelio(endKm);
    const L = Math.max(v3.dist(end, comet.pos), comet.radius * 6);
    const ax = v3.scale(comet.sunDir, -1);                          // anti-sun (renderer axes)
    const vel = eclToRender(velocityKms('comet', world.jd));
    let lag = v3.scale(vel, -1);                                    // dust lags behind the motion
    lag = v3.addScaled(lag, ax, -v3.dot(lag, ax)); if (v3.len(lag) < 1e-9) lag = [0, 1, 0]; v3.norm(lag, lag);
    const nz = v3.cross(ax, lag);
    this._x.set(ax[0], ax[1], ax[2]).multiplyScalar(L); this._y.set(lag[0], lag[1], lag[2]).multiplyScalar(L); this._z.set(nz[0], nz[1], nz[2]).multiplyScalar(L);
    this._m.makeBasis(this._x, this._y, this._z);
    this._m.setPosition(comet.pos[0] - cam[0], comet.pos[1] - cam[1], comet.pos[2] - cam[2]);
    if (!this._filled) { this.c.attr.position.set(this.local); this.c.geometry.attributes.position.needsUpdate = true; this._filled = true; }
    p.matrixAutoUpdate = false; p.matrix.copy(this._m); p.matrixWorldNeedsUpdate = true;
    const u = this.c.uniforms;
    u.uPixelRatio.value = view.pixelRatio; u.uOpacity.value = Math.min(1, 0.25 + this.activity);
    u.uSizeScale.value = L * view.pxPerRad;
  }
  dispose() { this.c.geometry.dispose(); this.c.points.material.dispose(); this.coma.geometry.dispose(); this.coma.material.dispose(); }
}
