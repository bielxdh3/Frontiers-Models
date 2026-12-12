// Vegetation: 5 tree species + shrubs + grasses, modeled in code (trunks/branches as tapered tubes, crowns as scanned-leaf
// cards with radial normals), translucency + wind in the shader, placed deterministically from the terrain/zone data.
import * as THREE from 'three';
import { GB } from './geo.js';
import { register, patch } from './materials.js';
import { jitterGrid } from './scatter.js';
import { clamp, lerp, mulberry32, smoothstep, fbm } from './util.js';

function foliageMat(assets, id, { tint = 0xffffff, alphaTest = 0.5, trans = 1, rough = 0.72 } = {}) {
  const dir = `assets/foliage/${id}/${id}_`;
  const map = assets.texture(dir + 'Color.jpg', { srgb: true, repeat: false, aniso: 8 }), alpha = assets.texture(dir + 'Opacity.jpg', { repeat: false, aniso: 8 });
  const nrm = assets.texture(dir + 'NormalGL.jpg', { repeat: false, aniso: 8 });
  const m = new THREE.MeshStandardMaterial({ map, alphaMap: alpha, normalMap: nrm, normalScale: new THREE.Vector2(0.6, 0.6), alphaTest, side: THREE.DoubleSide, roughness: rough, metalness: 0, color: tint, envMapIntensity: 0.55 });
  m.name = 'foliage-' + id; m.userData.pbrSet = id + ' (ambientCG atlas)'; m.userData.foliage = true;
  patch(m, 'foliage' + trans, sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFol; uniform float uTime; uniform vec2 uWind; varying float vBright;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = instanceMatrix[3].xyz;
        #else
          vec3 ip = vec3(0.0);
        #endif
        float ph = ip.x * 0.37 + ip.z * 0.23; float ww = aFol.y; vBright = aFol.x;
        transformed.x += (sin(uTime * 1.3 + ph + position.y * 0.35) * 0.07 + sin(uTime * 4.7 + position.x * 3.1 + position.z * 2.3 + ph) * 0.018) * ww;
        transformed.z += (cos(uTime * 1.1 + ph * 1.3 + position.y * 0.3) * 0.05 + cos(uTime * 5.3 + position.x * 2.1 - position.z * 3.3) * 0.015) * ww;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunColor; uniform float uNight; varying float vBright;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vBright;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize( vNormal );') // radial normals must not flip on back faces
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float tb = max( dot( -normal, uSunDirView ), 0.0 ); float tv = pow( max( dot( -normalize( vViewPosition ), uSunDirView ), 0.0 ), 3.0 );
          totalEmissiveRadiance += diffuseColor.rgb * uSunColor * ( tb * 0.05 + tv * 0.075 ) * ${trans.toFixed(2)} * ( 1.0 - uNight ); }`);
    if (!sh.fragmentShader.includes('uniform vec3 uSunDirView')) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunDirView;');
  });
  register(m);
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: alpha, alphaTest, side: THREE.DoubleSide });
  return { mat: m, depth };
}
const finish = (gb) => { const g = gb.build({ color: true }); g.setAttribute('aFol', g.getAttribute('color')); g.deleteAttribute('color'); return g; };
// one textured card. c = base point, U = length dir, V = width dir, n = shading normal
function card(gb, c, U, V, L, Wd, uv, n, vert = false, bright = 1, wind = 1) {
  const [u0, v0, u1, v1] = uv; gb.color(bright, wind, 0); const hx = V[0] * Wd / 2, hy = V[1] * Wd / 2, hz = V[2] * Wd / 2, lx = U[0] * L, ly = U[1] * L, lz = U[2] * L;
  const a = vert ? [[u0, v0], [u0, v1], [u1, v1], [u1, v0]] : [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const i0 = gb.vert(c[0] - hx, c[1] - hy, c[2] - hz, n[0], n[1], n[2], a[0][0], a[0][1]), i1 = gb.vert(c[0] + lx - hx, c[1] + ly - hy, c[2] + lz - hz, n[0], n[1], n[2], a[1][0], a[1][1]);
  const i2 = gb.vert(c[0] + lx + hx, c[1] + ly + hy, c[2] + lz + hz, n[0], n[1], n[2], a[2][0], a[2][1]), i3 = gb.vert(c[0] + hx, c[1] + hy, c[2] + hz, n[0], n[1], n[2], a[3][0], a[3][1]);
  gb.idx.push(i0, i1, i2, i0, i2, i3);
}
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// tapered tube along a polyline of [x,y,z,r]
function tube(gb, pts, seg = 7, vScale = 0.5) {
  const base = gb.count; let acc = 0;
  for (let k = 0; k < pts.length; k++) { const p = pts[k], q = pts[Math.min(k + 1, pts.length - 1)], o = pts[Math.max(k - 1, 0)]; const t = norm([q[0] - o[0], q[1] - o[1], q[2] - o[2]]); const a = norm(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(t, a);
    if (k) acc += Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]);
    for (let s = 0; s <= seg; s++) { const th = s / seg * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th); const nx = a[0] * c + b[0] * sn, ny = a[1] * c + b[1] * sn, nz = a[2] * c + b[2] * sn; gb.vert(p[0] + nx * p[3], p[1] + ny * p[3], p[2] + nz * p[3], nx, ny, nz, s / seg * 2, acc * vScale); } }
  for (let k = 0; k < pts.length - 1; k++) for (let s = 0; s < seg; s++) { const i = base + k * (seg + 1) + s, j = i + seg + 1; gb.idx.push(i, j, j + 1, i, j + 1, i + 1); }
}
const SPRAY = [[0.07, 0.39, 0.90, 0.68], [0.03, 0.01, 0.93, 0.36], [0.27, 0.79, 0.72, 0.93]];
const SPRIG = [0.0, 0.0, 0.30, 1.0], LEAF5 = [[0.42, 0.05, 0.66, 0.95], [0.72, 0.05, 0.98, 0.95]];
const LEAF26 = []; for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) LEAF26.push([k / 3 + 0.012, r * 0.5 + 0.07, (k + 1) / 3 - 0.012, r * 0.5 + 0.43]);
const BLADE = [0.055, 0.165, 0.255, 0.345, 0.44, 0.535, 0.63, 0.74].map(c => [c - 0.04, 0.05, c + 0.04, 0.97]);
const STALK = [[0.0, 0.02, 0.2, 0.98], [0.2, 0.02, 0.48, 0.98], [0.5, 0.02, 0.75, 0.98], [0.75, 0.02, 1.0, 0.98]];

// crown made of cards on/inside an ellipsoid; `dir` picks card orientation
function crown(gb, rnd, { c, r, n, size, uvs, vert = false, droop = 0.2, inner = 0.55, up = 0.25, windBase = 0.5, hemi = false }) {
  for (let k = 0; k < n; k++) {
    let d; do { d = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]; } while (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] > 1 || (hemi && d[1] < -0.15)); d = norm(d);
    const rad = lerp(inner, 1, Math.sqrt(rnd())); const p = [c[0] + d[0] * r[0] * rad, c[1] + d[1] * r[1] * rad, c[2] + d[2] * r[2] * rad];
    const nrm = norm([d[0], d[1] * 0.8 + up, d[2]]); // radial normal, biased up
    let t = norm(cross(d, [0, 1, 0])); if (!isFinite(t[0]) || Math.hypot(t[0], t[1], t[2]) < 0.1) t = [1, 0, 0]; const b = cross(d, t); const a = rnd() * Math.PI * 2;
    // card lies roughly tangent to the crown, pointing outward a little and drooping
    let U = norm([t[0] * Math.cos(a) + b[0] * Math.sin(a) + d[0] * 0.55, t[1] * Math.cos(a) + b[1] * Math.sin(a) + d[1] * 0.55 - droop, t[2] * Math.cos(a) + b[2] * Math.sin(a) + d[2] * 0.55]);
    let V = norm(cross(U, d)); if (Math.hypot(V[0], V[1], V[2]) < 0.1) V = t; const s = size * (0.75 + rnd() * 0.5); const uv = uvs[Math.floor(rnd() * uvs.length)]; const asp = vert ? (uv[2] - uv[0]) / (uv[3] - uv[1]) : (uv[3] - uv[1]) / (uv[2] - uv[0]);
    card(gb, [p[0] - U[0] * s * 0.3, p[1] - U[1] * s * 0.3, p[2] - U[2] * s * 0.3], U, V, s, s * asp * (gb.aspect || 1), uv, nrm, vert, 0.38 + 0.62 * rad * rad + (rnd() - 0.5) * 0.16, windBase + rad * 0.5);
  }
}
function species(seed) {
  const out = {}; const mk = (name, variants, fn) => { out[name] = []; for (let v = 0; v < variants; v++) { const rnd = mulberry32(seed + name.length * 131 + v * 977); const bark = new GB(), leaf = new GB(), lod = new GB(); bark.color(1, 0, 0); fn(rnd, bark, leaf, lod, v); out[name].push({ bark: bark.count ? bark.build({ color: false }) : null, leaf: finish(leaf), lod: lod.count ? finish(lod) : null }); } };
  // 1) stone (umbrella) pine
  mk('pine', 3, (rnd, bark, leaf, lod) => {
    const h = 8.5 + rnd() * 3.5, lean = (rnd() - 0.5) * 1.2, lz = (rnd() - 0.5) * 1.0; tube(bark, [[0, -0.6, 0, 0.36], [lean * 0.15, h * 0.3, lz * 0.15, 0.27], [lean * 0.55, h * 0.65, lz * 0.5, 0.22], [lean, h * 0.86, lz, 0.17]], 8);
    const top = [lean, h * 0.86, lz]; const R = 3.6 + rnd() * 1.4;
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + rnd(); const e = [top[0] + Math.cos(a) * R * 0.72, h + 0.3 + rnd() * 0.5, top[2] + Math.sin(a) * R * 0.72]; tube(bark, [[top[0], top[1] - 0.3, top[2], 0.13], [lerp(top[0], e[0], 0.5), lerp(top[1], e[1], 0.62), lerp(top[2], e[2], 0.5), 0.085], [e[0], e[1], e[2], 0.035]], 5); }
    const c = [lean, h + 0.75, lz]; leaf.aspect = 1; crown(leaf, rnd, { c, r: [R, 1.5, R], n: 380, size: 1.25, uvs: SPRAY, droop: 0.12, inner: 0.35, up: 0.45, windBase: 0.5, hemi: true });
    crown(lod, rnd, { c, r: [R * 0.95, 1.35, R * 0.95], n: 46, size: 3.6, uvs: SPRAY.slice(0, 2), droop: 0.1, inner: 0.3, up: 0.5, windBase: 0.4, hemi: true });
  });
  // 2) cypress: tight column
  mk('cypress', 2, (rnd, bark, leaf, lod) => {
    const h = 9 + rnd() * 5, R = 0.95 + rnd() * 0.35; tube(bark, [[0, -0.5, 0, 0.22], [0, h * 0.5, 0, 0.14], [0, h * 0.95, 0, 0.03]], 6);
    const col = (gb, n, size) => { for (let k = 0; k < n; k++) { const t = Math.pow(rnd(), 0.8); const y = 0.5 + t * (h - 0.4); const rr = R * Math.sin(Math.PI * clamp(0.12 + t * 0.88, 0, 1)) * (0.85 + rnd() * 0.3) * (t < 0.2 ? 0.6 + t * 2 : 1); const a = rnd() * Math.PI * 2; const d = [Math.cos(a), 0, Math.sin(a)];
      const U = norm([d[0] * 0.28, 1, d[2] * 0.28]); const V = norm(cross(U, d)); const uv = SPRAY[Math.floor(rnd() * 2)]; const s = size * (0.8 + rnd() * 0.4); card(gb, [d[0] * rr * 0.7, y - s * 0.4, d[2] * rr * 0.7], U, V, s, s * 0.42, uv, norm([d[0], 0.25, d[2]]), false, 0.5 + 0.4 * rnd() + t * 0.12, 0.2 + t * 0.9); } };
    col(leaf, 300, 1.15); col(lod, 42, 3.0);
  });
  // 3) broadleaf (oak-like)
  mk('oak', 3, (rnd, bark, leaf, lod) => {
    const h = 3.6 + rnd() * 1.8; const R = 3.0 + rnd() * 1.1; tube(bark, [[0, -0.6, 0, 0.42], [0.1, h * 0.5, 0.05, 0.3], [0.2, h, 0.1, 0.24]], 8);
    const cs = [];
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + rnd(); const e = [Math.cos(a) * R * 0.62, h + 1.2 + rnd() * 1.9, Math.sin(a) * R * 0.62]; tube(bark, [[0.2, h - 0.2, 0.1, 0.2], [e[0] * 0.5, lerp(h, e[1], 0.55), e[2] * 0.5, 0.12], [e[0], e[1], e[2], 0.05]], 5); cs.push(e); }
    cs.push([0, h + 2.6, 0]); for (const e of cs) crown(leaf, rnd, { c: [e[0], e[1] + 0.3, e[2]], r: [R * 0.6, R * 0.48, R * 0.6], n: 170, size: 0.56, uvs: [SPRIG], vert: true, droop: 0.25, inner: 0.45, up: 0.3 });
    lod.aspect = 1.6; crown(lod, rnd, { c: [0, h + 2.0, 0], r: [R, R * 0.72, R], n: 70, size: 2.3, uvs: [SPRIG], vert: true, droop: 0.2, inner: 0.5, up: 0.35 });
  });
  // 4) olive: short gnarled trunk, airy silver crown
  mk('olive', 2, (rnd, bark, leaf, lod) => {
    const h = 1.5 + rnd() * 0.8; const R = 2.0 + rnd() * 0.7; tube(bark, [[0, -0.5, 0, 0.36], [0.12, h * 0.4, -0.08, 0.3], [-0.08, h * 0.8, 0.1, 0.25], [0.05, h, 0, 0.22]], 8);
    const cs = []; for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + rnd() * 1.2; const e = [Math.cos(a) * R * 0.6, h + 0.9 + rnd() * 1.1, Math.sin(a) * R * 0.6]; tube(bark, [[0.05, h - 0.15, 0, 0.17], [e[0] * 0.55, lerp(h, e[1], 0.6), e[2] * 0.55, 0.1], [e[0], e[1], e[2], 0.04]], 5); cs.push(e); }
    for (const e of cs) crown(leaf, rnd, { c: [e[0], e[1] + 0.15, e[2]], r: [R * 0.62, R * 0.45, R * 0.62], n: 150, size: 0.4, uvs: LEAF26, droop: 0.15, inner: 0.3, up: 0.35 });
    lod.aspect = 2.2; crown(lod, rnd, { c: [0, h + 1.2, 0], r: [R, R * 0.6, R], n: 60, size: 1.5, uvs: LEAF26, droop: 0.1, inner: 0.4, up: 0.4 });
  });
  // 5) palm: curved ringed trunk + arching fronds of real leaf blades
  mk('palm', 3, (rnd, bark, leaf, lod) => {
    const h = 6.5 + rnd() * 3.5, lean = (rnd() - 0.5) * 2.2, la = rnd() * 6.28; const pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8; const off = lean * t * t; pts.push([Math.cos(la) * off, -0.5 + t * (h + 0.5), Math.sin(la) * off, lerp(0.24, 0.15, t) + (k === 0 ? 0.1 : 0) + (k === 8 ? 0.03 : 0)]); } tube(bark, pts, 9, 0.8);
    const top = pts[8]; bark.sphere(top[0], top[1] + 0.05, top[2], 0.24, 0.3, 0.24, 8, 5);
    const frond = (gb, a, elev, len, nl, wLeaf) => { const d = [Math.cos(a), 0, Math.sin(a)]; const side = [-d[2], 0, d[0]]; let prev = null;
      for (let k = 0; k <= nl; k++) { const t = k / nl; const out = len * (t * Math.cos(elev) + 0.0), y = len * (t * Math.sin(elev) - t * t * (0.55 + 0.25 * Math.cos(elev))); const p = [top[0] + d[0] * (0.2 + out), top[1] + 0.25 + y, top[2] + d[2] * (0.2 + out)];
        if (prev && k > 1) { const ll = wLeaf * Math.sin(Math.PI * clamp(t * 0.92 + 0.06, 0, 1)) * (0.8 + rnd() * 0.4); for (const sg of [1, -1]) { const U = norm([side[0] * sg + d[0] * 0.35, -0.55 - t * 0.35, side[2] * sg + d[2] * 0.35]); const V = norm([d[0], (p[1] - prev[1]) / (len / nl), d[2]]); card(gb, p, U, V, ll, ll * 0.3, BLADE[Math.floor(rnd() * BLADE.length)], norm([d[0] * 0.5 + side[0] * sg * 0.3, 0.75, d[2] * 0.5 + side[2] * sg * 0.3]), true, 0.7 + rnd() * 0.3, 0.3 + t * 1.4); } }
        prev = p; }
      // rachis (thin strip so the frond reads as one leaf)
      for (let k = 0; k < nl; k++) { const t0 = k / nl, t1 = (k + 1) / nl; const f = (t) => [top[0] + d[0] * (0.2 + len * t * Math.cos(elev)), top[1] + 0.25 + len * (t * Math.sin(elev) - t * t * (0.55 + 0.25 * Math.cos(elev))), top[2] + d[2] * (0.2 + len * t * Math.cos(elev))]; const p0 = f(t0), p1 = f(t1); const U = norm([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]); const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); card(gb, p0, U, side, L, 0.05, [0.52, 0.3, 0.55, 0.6], [0, 1, 0], true, 0.55, 0.3 + t0); } };
    const nf = 22; for (let k = 0; k < nf; k++) { const ring = k % 3; frond(leaf, k / nf * Math.PI * 2 + rnd() * 0.3, [0.95, 0.45, -0.05][ring] + (rnd() - 0.5) * 0.25, 3.0 + rnd() * 0.9, 26, 1.0); }
    for (let k = 0; k < 9; k++) frond(lod, k / 9 * Math.PI * 2 + rnd() * 0.3, [0.8, 0.25, -0.1][k % 3], 3.3, 6, 1.6);
  });
  // shrubs + grasses (no trunk)
  mk('shrub', 3, (rnd, bark, leaf, lod, v) => { const R = 0.75 + rnd() * 0.5; crown(leaf, rnd, { c: [0, R * 0.45, 0], r: [R, R * 0.75, R], n: 120, size: 0.33, uvs: v === 2 ? LEAF26 : [SPRIG], vert: v !== 2, droop: 0.1, inner: 0.25, up: 0.4, hemi: true, windBase: 0.5 }); });
  mk('grass', 3, (rnd, bark, leaf, lod, v) => { const n = 7; for (let k = 0; k < n; k++) { const a = k / n * Math.PI + rnd() * 0.5; const V = [Math.cos(a), 0, Math.sin(a)]; const lean = 0.25 * (rnd() - 0.5); const U = norm([V[2] * lean, 1, -V[0] * lean]); const hgt = (v === 2 ? 0.95 : 0.6) * (0.7 + rnd() * 0.6); const uv = STALK[Math.floor(rnd() * 4)]; const w = hgt * (uv[2] - uv[0]) / 0.96 * 1.25; const off = [(rnd() - 0.5) * 0.5, -0.04, (rnd() - 0.5) * 0.5];
      const [u0, v0, u1, v1] = uv; leaf.color(0.8 + rnd() * 0.3, 0, 0); const i0 = leaf.vert(off[0] - V[0] * w / 2, off[1], off[2] - V[2] * w / 2, 0, 1, 0, u0, v0), i1 = leaf.vert(off[0] + V[0] * w / 2, off[1], off[2] + V[2] * w / 2, 0, 1, 0, u1, v0); leaf.color(1.0, 1.4, 0);
      const i2 = leaf.vert(off[0] + V[0] * w / 2 + U[0] * hgt, off[1] + hgt, off[2] + V[2] * w / 2 + U[2] * hgt, 0, 1, 0, u1, v1), i3 = leaf.vert(off[0] - V[0] * w / 2 + U[0] * hgt, off[1] + hgt, off[2] - V[2] * w / 2 + U[2] * hgt, 0, 1, 0, u0, v1); leaf.idx.push(i0, i1, i2, i0, i2, i3); } });
  mk('tuft', 2, (rnd, bark, leaf) => { for (let k = 0; k < 12; k++) { const a = rnd() * Math.PI * 2; const d = [Math.cos(a), 0, Math.sin(a)]; const lean = 0.25 + rnd() * 0.5; const U = norm([d[0] * lean, 1, d[2] * lean]); const V = [-d[2], 0, d[0]]; const hgt = 0.28 + rnd() * 0.3; card(leaf, [d[0] * 0.08 * rnd(), -0.03, d[2] * 0.08 * rnd()], U, V, hgt, hgt * 0.16, BLADE[Math.floor(rnd() * BLADE.length)], [d[0] * 0.3, 0.95, d[2] * 0.3], true, 0.8 + rnd() * 0.3, 1.2); } });
  return out;
}

export function buildFlora(W, S, assets) {
  const T = W.T, H = W.H; const seed = W.json.seed || 1; const sp = species(seed);
  const fm = { spray: foliageMat(assets, 'LeafSet019', { tint: 0x93a57c, trans: 0.8 }), sprayDark: foliageMat(assets, 'LeafSet019', { tint: 0x7f9a78, trans: 0.6 }), sprig: foliageMat(assets, 'LeafSet005', { tint: 0x9fad74, trans: 1.2 }), olive: foliageMat(assets, 'LeafSet026', { tint: 0x9fae93, alphaTest: 0.62, trans: 0.9 }),
    blade: foliageMat(assets, 'Foliage001', { tint: 0xbfd09a, trans: 1.3 }), stalk: foliageMat(assets, 'Foliage003', { tint: 0xe6dcae, alphaTest: 0.35, trans: 1.0 }), tuft: foliageMat(assets, 'Foliage001', { tint: 0xa9b878, trans: 1.0 }) };
  const bark = { pine: assets.pbr('pine_bark', {}), cypress: assets.pbr('bark_brown_02', { color: 0xb8a898 }), oak: assets.pbr('bark_brown_02', {}), olive: assets.pbr('bark_brown_02', { color: 0xcfc8bb }), palm: assets.pbr('palm_tree_bark', { color: 0x8f7f6c }) };
  const leafOf = { pine: fm.spray, cypress: fm.sprayDark, oak: fm.sprig, olive: fm.olive, palm: fm.blade };
  const trees = ['pine', 'cypress', 'oak', 'olive', 'palm'];
  for (const name of trees) sp[name].forEach((v, k) => {
    const lf = leafOf[name]; const parts = [{ geometry: v.bark, material: bark[name], cast: true, far: 430 }, { geometry: v.leaf, material: lf.mat, depth: lf.depth, cast: true, lod: 0, tint: true }]; if (v.lod) parts.push({ geometry: v.lod, material: lf.mat, depth: lf.depth, cast: false, lod: 1, tint: true });
    S.kind(name + k, parts, { far: 1500, lodDist: 105 });
  });
  ['pine', 'oak', 'cypress'].forEach((name, k) => S.kind('bg' + k, [{ geometry: sp[name][0].lod, material: leafOf[name].mat, cast: false, tint: true }], { far: 1700 }));
  sp.shrub.forEach((v, k) => S.kind('shrub' + k, [{ geometry: v.leaf, material: (k === 2 ? fm.olive : fm.sprig).mat, depth: (k === 2 ? fm.olive : fm.sprig).depth, cast: false, tint: true }], { far: 210 }));
  sp.grass.forEach((v, k) => S.kind('grass' + k, [{ geometry: v.leaf, material: fm.stalk.mat, cast: false, tint: true }], { far: 105 }));
  sp.tuft.forEach((v, k) => S.kind('tuft' + k, [{ geometry: v.leaf, material: fm.tuft.mat, cast: false, tint: true }], { far: 80 }));
  const stats = { species: trees.slice(), trees: 0, shrubs: 0, grass: 0, perZone: [{}, {}, {}, {}] };
  const P = T.plaza; const inPlaza = (x, z) => Math.hypot(x - P.x, z - P.z) < P.r + 9;
  const tree = (name, x, z, rnd, scale = 1, zi = -1) => {
    if (S.blocked(x, z, 2.2) || inPlaza(x, z)) return false; const v = Math.floor(rnd() * sp[name].length); const g = 0.8 + rnd() * 0.3; const col = new THREE.Color(g, g * (0.96 + rnd() * 0.08), g * 0.95);
    const ok = S.place(name + v, x, z, { yaw: rnd() * 6.28, scale: scale * (0.85 + rnd() * 0.35), sink: 0.1, color: col, collider: { r: name === 'cypress' ? 0.3 : 0.38, top: 30 } }); if (ok) { stats.trees++; if (zi >= 0) stats.perZone[zi][name] = (stats.perZone[zi][name] || 0) + 1; } return ok;
  };
  const info = (x, z) => { const y = H.heightAt(x, z); const nr = T.nearest(x, z, 90); const zw = H.zoneWeights(x, z); let zi = 0; if (nr) zi = T.zone[nr.i]; else { let b = 0; for (let k = 1; k < 4; k++) if (zw[k] > zw[b]) b = k; zi = b; }
    return { y, nr, zi, d: nr ? Math.abs(nr.lat) - T.hw[nr.i] : 200, coast: H.coastDist(x, z), slope: H.normalAt(x, z).y, sand: H.weightAt(H.wSand, x, z), forest: H.weightAt(H.wForest, x, z), grass: H.weightAt(H.wGrass, x, z) }; };
  // ---- trees near the circuit (species mix per zone)
  jitterGrid(-800, -780, 800, 150, 8.5, seed + 1, (x, z, rnd) => {
    const q = info(x, z); if (q.y < 1.6 || q.slope < 0.82 || q.coast < 10 || q.d < 5.2 || q.d > 170 || q.sand > 0.35) return; const r = rnd(); const dens = fbm(x / 60, z / 60, 2, seed + 77) * 0.5 + 0.5;
    if (q.zi === 3) { if (r > 0.34 + q.forest * 0.5 * dens + (q.d < 30 ? 0.12 : 0)) return; const s = rnd(); tree(s < 0.42 ? 'pine' : s < 0.72 ? 'oak' : s < 0.86 ? 'cypress' : 'olive', x, z, rnd, 1, 3); }
    else if (q.zi === 2) { if (T.village[q.nr ? q.nr.i : 0] && q.d < 20) return; if (r > 0.22) return; const s = rnd(); tree(s < 0.4 ? 'cypress' : s < 0.8 ? 'olive' : 'pine', x, z, rnd, 1, 2); }
    else if (q.zi === 1) { if (r > 0.085 || q.d < 9) return; tree(rnd() < 0.6 ? 'olive' : 'pine', x, z, rnd, 0.85, 1); }
    else { if (q.d < 14 || r > 0.1) return; tree(rnd() < 0.55 ? 'pine' : 'olive', x, z, rnd, 0.9, 0); }
  });
  // ---- Z4 woods: a second, denser stand close to the road so the canopy closes over the track
  jitterGrid(-800, -780, 800, 150, 5.6, seed + 11, (x, z, rnd) => { const q = info(x, z); if (q.zi !== 3 || q.y < 1.6 || q.slope < 0.8 || q.coast < 10 || q.d < 5.2 || q.d > 48 || q.sand > 0.35) return; if (rnd() > 0.42) return; const s = rnd(); tree(s < 0.5 ? 'pine' : s < 0.8 ? 'oak' : s < 0.9 ? 'cypress' : 'olive', x, z, rnd, 1.05, 3); });
  // ---- Z1 promenade palms: a planted row behind the land-side wall + loose groups at the top of the beach
  { const R0 = T.zoneRanges[0]; let k = 0; for (let i = R0.from; i < R0.to; i += Math.round(17 / T.ds)) { k++; for (const side of [0, 1]) { const sg = side ? 1 : -1; const lat = sg * (T.hw[i] + T.shoulder[side][i] + 4.3 + (k % 2) * 0.7); const p = T.pos(i, lat); const q = info(p.x, p.z); if (q.y < 1.5 || q.coast < 6) continue; const rnd = mulberry32(seed + i * 7 + side); if (side === 0 ? k % 2 === 0 : true) tree('palm', p.x, p.z, rnd, 1, 0); } } }
  jitterGrid(-700, -60, 700, 140, 13, seed + 5, (x, z, rnd) => { const q = info(x, z); if (q.zi !== 0 || q.y < 1.7 || q.y > 6 || q.coast < 12 || q.d < 8 || q.d > 60 || rnd() > 0.2) return; tree('palm', x, z, rnd, 0.9, 0); });
  // ---- wooded backdrop (far hills): large spacing, one cheap card-crown mesh per tree, no colliders (unreachable)
  jitterGrid(-1500, -1500, 1500, 300, 19, seed + 2, (x, z, rnd) => { const y = H.heightAt(x, z); if (y < 4) return; const nr = T.nearest(x, z, 175); if (nr) return; if (H.coastDist(x, z) < 40 || H.normalAt(x, z).y < 0.78) return; const dens = fbm(x / 140, z / 140, 3, seed + 99) * 0.5 + 0.5; if (rnd() > 0.2 + dens * 0.6) return; const s = rnd(); const g = 0.72 + rnd() * 0.3;
    S.place('bg' + (s < 0.5 ? 0 : s < 0.85 ? 1 : 2), x, z, { yaw: rnd() * 6.28, scale: 1.1 + rnd() * 0.5, color: new THREE.Color(g, g, g * 0.94), track: false }); stats.backdropTrees = (stats.backdropTrees || 0) + 1; });
  // ---- shrubs (understory + roadside), never rigid
  jitterGrid(-760, -760, 760, 150, 4.6, seed + 3, (x, z, rnd) => {
    const q = info(x, z); if (!q.nr || q.y < 1.4 || q.d < T.shoulder[q.nr.lat < 0 ? 0 : 1][q.nr.i] + 1.2 || q.d > 85 || q.sand > 0.5 || q.slope < 0.6) return; if (q.nr && T.bridge[q.nr.i] > 0.01 && q.d < 4) return;
    const p = [0.1, 0.16, 0.13, 0.5][q.zi] * (q.d < 22 ? 1.5 : 1); if (rnd() > p || S.blocked(x, z, 0.9) || inPlaza(x, z)) return; if (q.zi === 2 && T.village[q.nr.i] && q.d < 19) return;
    const g = 0.75 + rnd() * 0.35; if (S.place('shrub' + Math.floor(rnd() * 3), x, z, { yaw: rnd() * 6.28, scale: 0.8 + rnd() * 0.9, sink: 0.08, color: new THREE.Color(g, g, g * 0.92), ground: true })) { stats.shrubs++; }
  });
  // ---- grasses: dense fringe along the road edge (grounding transition) thinning with distance
  jitterGrid(-760, -760, 760, 150, 1.55, seed + 4, (x, z, rnd) => {
    const nr = T.nearest(x, z, 34); if (!nr) return; const side = nr.lat < 0 ? 0 : 1; const d = Math.abs(nr.lat) - T.hw[nr.i]; const sh = T.shoulder[side][nr.i]; if (d < sh - 0.5 || d > 30) return; if (T.bridge[nr.i] > 0.01) return;
    const zi = T.zone[nr.i]; if (zi === 2 && T.village[nr.i] && d < 20) return; const y = H.heightAt(x, z); if (y < 0.9) return; if (S.blocked(x, z, 0.3) || inPlaza(x, z)) return;
    const sand = H.weightAt(H.wSand, x, z); const near = 1 - smoothstep(sh, sh + 9, d); const p = (zi === 0 ? 0.2 + 0.2 * near : zi === 1 ? 0.3 + 0.3 * near : zi === 3 ? 0.55 + 0.35 * near : 0.34 + 0.4 * near) * (sand > 0.5 ? 0.55 : 1); if (rnd() > p) return;
    const dry = sand > 0.4 || zi === 1; const k = rnd(); const g = 0.75 + rnd() * 0.4; const col = dry ? new THREE.Color(g * 1.0, g * 0.95, g * 0.72) : new THREE.Color(g * 0.8, g * 0.95, g * 0.6);
    if (k < 0.45) S.place('tuft' + Math.floor(rnd() * 2), x, z, { yaw: rnd() * 6.28, scale: 0.9 + rnd() * 1.1, color: col }); else S.place('grass' + Math.floor(rnd() * 3), x, z, { yaw: rnd() * 6.28, scale: 0.7 + rnd() * 0.8, color: col }); stats.grass++;
  });
  return stats;
}
