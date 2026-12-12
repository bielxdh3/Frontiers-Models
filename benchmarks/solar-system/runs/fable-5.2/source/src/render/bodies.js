// Scene objects for celestial bodies: surface mesh, atmosphere shell, rings, the Sun and the
// constant-size dots that keep distant bodies visible. All positions are camera-relative.
import * as THREE from 'three';
import {
  BODY_VERT, BODY_FRAG, ATMO_VERT, ATMO_FRAG, RING_VERT, RING_FRAG, SUN_FRAG, CORONA_VERT, CORONA_FRAG, DOT_VERT, DOT_FRAG,
} from './glsl.js';
import { ringTexture, noiseTexture } from './bake.js';
import { BODY } from '../data/catalog.js';
import { v3 } from '../core/units.js';

const _m4 = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
const BUMP_BASE = 0.055;

let _blank = null;
export function blankTexture() {
  if (!_blank) {
    _blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1, THREE.RGBAFormat);
    _blank.colorSpace = THREE.NoColorSpace; _blank.needsUpdate = true;
  }
  return _blank;
}

// ---- geometry --------------------------------------------------------------------------------
function lattice(ix, iy, iz, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(iz, 1440662683) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise3(x, y, z, seed) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t, n = (dx, dy, dz) => lattice(ix + dx, iy + dy, iz + dz, seed);
  return L(L(L(n(0, 0, 0), n(1, 0, 0), ux), L(n(0, 1, 0), n(1, 1, 0), ux), uy), L(L(n(0, 0, 1), n(1, 0, 1), ux), L(n(0, 1, 1), n(1, 1, 1), ux), uy), uz);
}
/** Lumpy sphere for small irregular bodies: radial displacement keeps texture directions unchanged. */
export function irregularGeometry(seed, amount, seg = 72) {
  const g = new THREE.SphereGeometry(1, seg, seg / 2);
  const pos = g.attributes.position, nor = g.attributes.normal;
  const disp = (x, y, z) => 1 + amount * ((vnoise3(x * 1.3 + 7, y * 1.3, z * 1.3, seed) + 0.5 * vnoise3(x * 2.9, y * 2.9 + 3, z * 2.9, seed + 1) + 0.25 * vnoise3(x * 6.1, y * 6.1, z * 6.1 + 5, seed + 2)) / 0.875 - 1) * 2;
  const d = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3();
  const eps = 0.02;
  for (let k = 0; k < pos.count; k++) {
    d.fromBufferAttribute(pos, k).normalize();
    t1.set(-d.z, 0, d.x); if (t1.lengthSq() < 1e-8) t1.set(1, 0, 0); t1.normalize(); t2.crossVectors(d, t1);
    p0.copy(d).multiplyScalar(disp(d.x, d.y, d.z));
    p1.copy(d).addScaledVector(t1, eps).normalize(); p1.multiplyScalar(disp(p1.x, p1.y, p1.z));
    p2.copy(d).addScaledVector(t2, eps).normalize(); p2.multiplyScalar(disp(p2.x, p2.y, p2.z));
    p1.sub(p0); p2.sub(p0); p1.cross(p2).normalize(); if (p1.dot(d) < 0) p1.negate();
    pos.setXYZ(k, p0.x, p0.y, p0.z); nor.setXYZ(k, p1.x, p1.y, p1.z);
  }
  g.computeBoundingSphere();
  return g;
}
export function sphereGeometries(detail) {
  return { hi: new THREE.SphereGeometry(1, detail, detail / 2), mid: new THREE.SphereGeometry(1, 48, 24), lo: new THREE.SphereGeometry(1, 20, 10) };
}
function ringGeometry(inner, outer, seg = 256) {
  const pos = new Float32Array((seg + 1) * 2 * 3), rad = new Float32Array((seg + 1) * 2), idx = [];
  for (let k = 0; k <= seg; k++) {
    const a = (k / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    pos.set([c * inner, 0, s * inner, c * outer, 0, s * outer], k * 6);
    rad[k * 2] = inner; rad[k * 2 + 1] = outer;
    if (k < seg) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aRad', new THREE.BufferAttribute(rad, 1));
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), outer);
  return g;
}

const col3 = (hex) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };

// ---- one body ---------------------------------------------------------------------------------
export class BodyView {
  constructor(state, env) {
    this.state = state; this.id = state.id; this.env = env;
    const def = state.def, vis = def.visual || {};
    this.def = def;
    this.pixelRadius = 0; this.distance = 1; this.onScreen = false;
    this.rel = new THREE.Vector3();
    this.textureLevel = 0;         // 0 none, 1 base, 2 detail
    this.tex = { base: null, detail: null, auxBase: null, auxDetail: null };
    this.spin = 0; this.spinSmoothed = false;
    const airless = !vis.atmo && def.kind !== 'planet' || ['mercury', 'moon'].includes(def.id);
    const giant = !!def.giant;
    const uniforms = {
      uMap: { value: blankTexture() }, uMapSize: { value: new THREE.Vector2(1, 1) }, uHasMap: { value: 0 }, uColor: { value: col3(def.color) },
      uAux: { value: blankTexture() }, uAuxOn: { value: 0 }, uCloudShift: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uRotW: { value: new THREE.Matrix3() }, uNormalW: { value: new THREE.Matrix3() },
      uBump: { value: (vis.bump || 0) * BUMP_BASE }, uAmbient: { value: 0.03 }, uLunar: { value: airless && !giant ? 0.7 : 0 },
      uWrap: { value: vis.atmo ? Math.min(0.25, vis.atmo.height * 3 * vis.atmo.strength) : 0 }, uSpec: { value: 1 }, uNight: { value: 1 }, uGain: { value: 1 },
      uAtmoColor: { value: vis.atmo ? col3(vis.atmo.color) : new THREE.Vector3() }, uAtmoRim: { value: vis.atmo ? 0.5 * vis.atmo.strength : 0 },
      uTwilight: { value: def.id === 'earth' ? new THREE.Vector3(1.0, 0.7, 0.48) : (def.id === 'mars' ? new THREE.Vector3(0.8, 0.84, 1.0) : new THREE.Vector3(1, 1, 1)) },
      uRing: { value: new THREE.Vector4(0, 0, 0, 1) }, uRingTex: { value: blankTexture() }, uRadius: { value: 1 },
      uOcc: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, uOccCount: { value: 0 }, uSunAngR: { value: 0.0046 },
      uShadowTint: { value: def.id === 'moon' ? new THREE.Vector3(0.11, 0.028, 0.012) : new THREE.Vector3(0, 0, 0) },
      uTint: { value: vis.natural ? new THREE.Vector3(...vis.natural.tint) : new THREE.Vector3(1, 1, 1) }, uTintAmount: { value: 0 },
    };
    const defines = {};
    if (vis.bump && env.quality.bump) defines.USE_BUMP = 1;
    if (vis.aux) defines.USE_AUX = 1;
    this.material = new THREE.ShaderMaterial({ vertexShader: BODY_VERT, fragmentShader: BODY_FRAG, uniforms, defines });
    this.uniforms = uniforms;
    this.geo = def.irregular ? { hi: irregularGeometry(def.id.length * 131 + def.id.charCodeAt(0), def.irregular), mid: null, lo: null } : env.geos;
    if (def.irregular) { this.geo.mid = this.geo.hi; this.geo.lo = env.geos.lo; }
    this.mesh = new THREE.Mesh(this.geo.mid, this.material);
    this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = true;
    this.mesh.userData.bodyId = def.id;
    env.scene.add(this.mesh);

    if (vis.atmo) {
      const a = vis.atmo;
      this.atmoUniforms = {
        uCenter: { value: new THREE.Vector3() }, uR: { value: 1 }, uRAtm: { value: 1 }, uStrength: { value: a.strength }, uSquash: { value: 1 },
        uSunDir: uniforms.uSunDir, uColor: { value: col3(a.outer || a.color) }, uPole: { value: new THREE.Vector3(0, 1, 0) },
        uSunset: { value: def.id === 'earth' ? new THREE.Vector3(1.0, 0.45, 0.2) : col3(a.color).multiplyScalar(0.8) },
      };
      this.atmo = new THREE.Mesh(env.geos.mid, new THREE.ShaderMaterial({
        vertexShader: ATMO_VERT, fragmentShader: ATMO_FRAG, uniforms: this.atmoUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      this.atmo.frustumCulled = false; this.atmo.renderOrder = 1;
      env.scene.add(this.atmo);
    }
    if (vis.rings) {
      const r = vis.rings, tex = ringTexture(def.id, r);
      this.ringDef = r;
      uniforms.uRingTex.value = tex;
      uniforms.uRing.value.set(r.inner, r.outer, r.faint ? 0.25 : 0.82, 1 - (def.flattening || 0));
      this.ringUniforms = {
        uRingTex: { value: tex }, uRing: uniforms.uRing, uSunDir: uniforms.uSunDir, uRotW: uniforms.uRotW, uRadius: uniforms.uRadius,
        uOpacity: { value: 1 }, uGain: { value: 1 }, uAmbient: { value: 0.02 },
      };
      this.ring = new THREE.Mesh(ringGeometry(r.inner, r.outer), new THREE.ShaderMaterial({
        vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: this.ringUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      }));
      this.ring.frustumCulled = false; this.ring.renderOrder = 2;
      env.scene.add(this.ring);
    }
  }

  /** level 1 = base texture (kept for the whole session), level 2 = detail texture for close-ups (droppable). */
  setTexture(baked, level) {
    if (!baked) return;
    const slot = level >= 2 ? 'detail' : 'base';
    if (this.tex[slot]) this.tex[slot].target.dispose();
    this.tex[slot] = baked;
    this._applyTexture();
  }
  setAux(baked, level) {
    if (!baked) return;
    const slot = level >= 2 ? 'auxDetail' : 'auxBase';
    if (this.tex[slot]) this.tex[slot].target.dispose();
    this.tex[slot] = baked;
    this._applyTexture();
  }
  dropDetail() {
    for (const slot of ['detail', 'auxDetail']) if (this.tex[slot]) { this.tex[slot].target.dispose(); this.tex[slot] = null; }
    this._applyTexture();
  }
  /** Forget every texture without touching GPU objects (after a lost WebGL context they are already gone). */
  forgetTextures() { this.tex = { base: null, detail: null, auxBase: null, auxDetail: null }; this._applyTexture(); }
  _applyTexture() {
    const u = this.uniforms, t = this.tex.detail || this.tex.base, a = this.tex.auxDetail || this.tex.auxBase;
    if (t) { u.uMap.value = t.texture; u.uMapSize.value.set(t.width, t.height); u.uHasMap.value = 1; }
    else { u.uMap.value = blankTexture(); u.uHasMap.value = 0; }
    u.uAux.value = a ? a.texture : blankTexture();
    u.uAuxOn.value = a ? 1 : 0;
    this.textureLevel = this.tex.detail ? 2 : (this.tex.base ? 1 : 0);
  }

  /** Per-frame placement. cam = absolute camera position (display units, float64 array). */
  update(cam, view, opts) {
    const s = this.state, u = this.uniforms;
    const rx = s.pos[0] - cam[0], ry = s.pos[1] - cam[1], rz = s.pos[2] - cam[2];
    this.rel.set(rx, ry, rz);
    const dist = Math.hypot(rx, ry, rz);
    this.distance = dist;
    const R = s.radius, sh = s.shape, maxAxis = Math.max(sh[0], sh[1], sh[2]);
    this.pixelRadius = (R * maxAxis) / Math.max(dist, 1e-9) * view.pxPerRad;
    const visible = opts.visible !== false && this.pixelRadius > 0.45;
    this.mesh.visible = visible;
    if (this.atmo) this.atmo.visible = visible && opts.atmospheres && this.pixelRadius > 3;
    if (this.ring) this.ring.visible = visible && opts.rings && this.pixelRadius > 1.5;
    if (!visible) return;
    this.mesh.geometry = this.pixelRadius > 160 ? this.geo.hi : (this.pixelRadius > 22 ? this.geo.mid : this.geo.lo);
    _x.set(s.ax[0], s.ax[1], s.ax[2]); _y.set(s.ay[0], s.ay[1], s.ay[2]); _z.set(s.az[0], s.az[1], s.az[2]);
    // At very high time rates a free-spinning body would turn by a large, effectively random angle each
    // frame (temporal aliasing). The drawn spin is then limited to a smooth rate; positions, the axis
    // direction and every number shown stay exact, and the interface says that spin is being smoothed.
    this.spinSmoothed = false;
    if (opts.spinStep && s.spinRate) {
      const step = s.spinRate * opts.spinStep;                  // true rotation during this frame, radians
      if (Math.abs(step) > 0.55) { this.spin += Math.sign(step) * 0.2; this.spinSmoothed = true; } else this.spin = 0;
    } else if (!opts.spinHold) this.spin = 0;
    if (this.spinSmoothed || (opts.spinHold && this.spin)) {
      const c = Math.cos(this.spin), sn = Math.sin(this.spin);   // rotate the prime meridian about the pole
      const xx = _x.x * c - _z.x * sn, xy = _x.y * c - _z.y * sn, xz = _x.z * c - _z.z * sn;
      _z.set(_x.x * sn + _z.x * c, _x.y * sn + _z.y * c, _x.z * sn + _z.z * c); _x.set(xx, xy, xz);
      this.spinSmoothed = true;
    }
    _m4.makeBasis(_x, _y, _z);
    this.mesh.quaternion.setFromRotationMatrix(_m4);
    this.mesh.position.set(rx, ry, rz);
    this.mesh.scale.set(R * sh[0], R * sh[1], R * sh[2]);
    u.uRotW.value.set(_x.x, _y.x, _z.x, _x.y, _y.y, _z.y, _x.z, _y.z, _z.z);
    u.uNormalW.value.set(_x.x / sh[0], _y.x / sh[1], _z.x / sh[2], _x.y / sh[0], _y.y / sh[1], _z.y / sh[2], _x.z / sh[0], _y.z / sh[1], _z.z / sh[2]);
    u.uSunDir.value.set(s.sunDir[0], s.sunDir[1], s.sunDir[2]);
    u.uRadius.value = R;
    u.uAmbient.value = opts.ambient;
    u.uGain.value = opts.gain;
    u.uSunAngR.value = Math.asin(Math.min(1, 695700 / Math.max(s.distSunKm, 695701)));
    if (this.def.visual.aux) {
      u.uCloudShift.value = opts.cloudShift; u.uNight.value = opts.nightLights ? 1 : 0;
    }
    if (this.def.visual.natural) u.uTintAmount.value = opts.naturalColor ? this.def.visual.natural.amount : 0;
    if (this.atmo) {
      const a = this.def.visual.atmo, au = this.atmoUniforms;
      this.atmo.position.copy(this.mesh.position); this.atmo.quaternion.copy(this.mesh.quaternion);
      const k = 1 + a.height;
      this.atmo.scale.set(R * sh[0] * k, R * sh[1] * k, R * sh[2] * k);
      au.uCenter.value.set(rx, ry, rz); au.uR.value = R; au.uRAtm.value = R * k;
      au.uPole.value.copy(_y); au.uSquash.value = 1 / sh[1];
      au.uStrength.value = a.strength * opts.gain;
    }
    if (this.ring) {
      this.ring.position.copy(this.mesh.position); this.ring.quaternion.copy(this.mesh.quaternion);
      this.ring.scale.setScalar(R);
      this.ringUniforms.uGain.value = opts.gain; this.ringUniforms.uAmbient.value = opts.ambient * 0.6;
      this.ringUniforms.uOpacity.value = this.ringDef.faint ? opts.faintRings : 1;
    }
  }
  /** Analytic eclipse shadows (Relative Scale only): occluders are spheres given relative to this body. */
  setOccluders(list) {
    const u = this.uniforms;
    const n = Math.min(4, list.length);
    for (let k = 0; k < n; k++) u.uOcc.value[k].set(list[k][0], list[k][1], list[k][2], list[k][3]);
    u.uOccCount.value = n;
  }
  dispose() {
    this.material.dispose();
    for (const slot in this.tex) if (this.tex[slot]) this.tex[slot].target.dispose();
    if (this.def.irregular) this.geo.hi.dispose();
    if (this.atmo) this.atmo.material.dispose();
    if (this.ring) { this.ring.geometry.dispose(); this.ring.material.dispose(); }
  }
}

// ---- the Sun ----------------------------------------------------------------------------------
export class SunView {
  constructor(state, env) {
    this.state = state; this.id = 'sun'; this.def = state.def; this.env = env;
    this.pixelRadius = 0; this.distance = 1; this.rel = new THREE.Vector3();
    this.uniforms = { uTime: { value: 0 }, uGain: { value: 1.12 }, uNormalW: { value: new THREE.Matrix3() }, uNoise: { value: noiseTexture() } };
    // The photosphere is authored directly in display colours: filmic tone mapping would bleach it to cream.
    this.material = new THREE.ShaderMaterial({ vertexShader: BODY_VERT, fragmentShader: SUN_FRAG, uniforms: this.uniforms, toneMapped: false });
    this.mesh = new THREE.Mesh(env.geos.hi, this.material);
    this.mesh.frustumCulled = false; this.mesh.userData.bodyId = 'sun';
    env.scene.add(this.mesh);
    this.coronaScale = 7;
    this.coronaUniforms = { uTime: this.uniforms.uTime, uGain: { value: 1.25 }, uSize: { value: 1 }, uScale: { value: this.coronaScale }, uNoise: this.uniforms.uNoise };
    this.corona = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: CORONA_VERT, fragmentShader: CORONA_FRAG, uniforms: this.coronaUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.corona.frustumCulled = false; this.corona.renderOrder = 3;
    env.scene.add(this.corona);
  }
  update(cam, view, opts) {
    const s = this.state;
    const rx = s.pos[0] - cam[0], ry = s.pos[1] - cam[1], rz = s.pos[2] - cam[2];
    this.rel.set(rx, ry, rz);
    const dist = Math.hypot(rx, ry, rz);
    this.distance = dist;
    this.pixelRadius = s.radius / Math.max(dist, 1e-9) * view.pxPerRad;
    const visible = opts.visible !== false && this.pixelRadius > 0.45;
    this.mesh.visible = visible; this.corona.visible = visible && this.pixelRadius > 1.2;
    this.uniforms.uTime.value = opts.animTime;
    if (!visible) return;
    this.mesh.geometry = this.pixelRadius > 160 ? this.env.geos.hi : this.env.geos.mid;
    _x.set(s.ax[0], s.ax[1], s.ax[2]); _y.set(s.ay[0], s.ay[1], s.ay[2]); _z.set(s.az[0], s.az[1], s.az[2]);
    _m4.makeBasis(_x, _y, _z);
    this.mesh.quaternion.setFromRotationMatrix(_m4);
    this.mesh.position.set(rx, ry, rz); this.mesh.scale.setScalar(s.radius);
    this.uniforms.uNormalW.value.set(_x.x, _y.x, _z.x, _x.y, _y.y, _z.y, _x.z, _y.z, _z.z);
    this.corona.position.set(rx, ry, rz);
    this.coronaUniforms.uSize.value = s.radius * this.coronaScale;
  }
  setOccluders() {}
  dispose() { this.material.dispose(); this.corona.geometry.dispose(); this.corona.material.dispose(); }
}

// ---- constant-pixel dots ------------------------------------------------------------------------
const DOT_PX = { star: 13, planet: 5.2, dwarf: 4.2, moon: 3.4, asteroid: 3.6, comet: 4.0 };
export class DotLayer {
  constructor(views, env) {
    this.views = views;
    const n = views.length;
    this.pos = new Float32Array(n * 3); this.size = new Float32Array(n); this.alpha = new Float32Array(n);
    const color = new Float32Array(n * 3);
    views.forEach((v, k) => { const c = new THREE.Color(v.def.color); c.lerp(new THREE.Color('#ffffff'), 0.35); color.set([c.r, c.g, c.b], k * 3); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.uniforms = { uPixelRatio: { value: 1 } };
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      vertexShader: DOT_VERT, fragmentShader: DOT_FRAG, uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.points.frustumCulled = false; this.points.renderOrder = 4;
    env.scene.add(this.points);
  }
  update(view, byId, opts) {
    this.uniforms.uPixelRatio.value = view.pixelRatio;
    this.views.forEach((v, k) => {
      this.pos[k * 3] = v.rel.x; this.pos[k * 3 + 1] = v.rel.y; this.pos[k * 3 + 2] = v.rel.z;
      const base = DOT_PX[v.def.kind] || 4;
      let a = 1 - smooth(1.2, 3.6, v.pixelRadius);
      if (v.def.kind === 'moon') {                      // hide a moon's dot while it is merged with its planet's
        const p = byId[v.def.parent];
        if (p) { _x.copy(v.rel).sub(p.rel); a *= smooth(5, 12, _x.length() / Math.max(v.distance, 1e-9) * view.pxPerRad); }
      }
      if (v.id === 'sun') a = Math.max(a, 0.9 * (1 - smooth(6, 30, v.pixelRadius)));
      if (opts.hidden && opts.hidden.has(v.id)) a = 0;
      this.alpha[k] = a * (v.id === 'sun' ? 1 : 0.95);
      this.size[k] = v.id === 'sun' ? Math.max(base, v.pixelRadius * 3.2) : base;
    });
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.aSize.needsUpdate = true; g.attributes.aAlpha.needsUpdate = true;
  }
  dispose() { this.points.geometry.dispose(); this.points.material.dispose(); }
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export { v3 };
