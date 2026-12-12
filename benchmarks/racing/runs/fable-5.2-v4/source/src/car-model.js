// Procedural car modeling: two distinct panelized bodies (hood, fenders, doors, quarters, roof, pillars, bumpers, splitter,
// diffuser, skirts, mirrors, spoiler), real wheel-arch cutouts with liners, chassis-parented wheels, and playable cockpit interiors.
// Local frame: +Z forward, +Y up, +X = driver's left. y = 0 is the ground at rest.
import * as THREE from 'three';
import { GB } from './geo.js';
import { register, patch } from './materials.js';
import { clamp, lerp, smoothstep } from './util.js';

// monotone cubic interpolation through keys [[z, v], ...]
function curve(keys) {
  const n = keys.length, xs = keys.map(k => k[0]), ys = keys.map(k => k[1]); const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i]; const s = a * a + b * b; if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  return (x) => { if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1]; let i = 0; while (x > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]; };
}

export const CAR_DESIGNS = {
  gt: {
    zR: -2.25, zF: 2.25, zf: 1.32, zr: -1.36, halfTrack: 0.815, wheelR: 0.335, tireW: 0.275, rimR: 0.245, archR: 0.4, ySill: 0.2, yFloor: 0.165,
    wSill: [[-2.25, 0.66], [-1.9, 0.86], [-1.0, 0.90], [0.8, 0.90], [1.85, 0.86], [2.25, 0.60]],
    wBody: [[-2.25, 0.70], [-2.1, 0.87], [-1.8, 0.955], [-1.36, 0.975], [-0.6, 0.955], [0.3, 0.945], [1.32, 0.965], [1.85, 0.93], [2.1, 0.82], [2.25, 0.64]],
    yCrease: [[-2.25, 0.63], [-1.36, 0.66], [0, 0.56], [1.32, 0.60], [2.25, 0.50]],
    wBelt: [[-2.25, 0.62], [-1.9, 0.81], [-1.36, 0.865], [-0.4, 0.84], [0.6, 0.84], [1.32, 0.845], [1.9, 0.77], [2.25, 0.55]],
    yBelt: [[-2.25, 0.86], [-1.8, 0.93], [-1.0, 0.92], [0, 0.86], [0.9, 0.81], [1.32, 0.785], [1.8, 0.71], [2.1, 0.62], [2.25, 0.57]],
    yTopC: [[-2.25, 0.90], [-1.7, 0.975], [-1.2, 1.0], [0.95, 0.875], [1.6, 0.80], [2.1, 0.665], [2.25, 0.60]],
    zCowl: 0.95, zRoofF: 0.22, zRoofR: -0.55, zRearBase: -1.28, roofH: 1.2, roofW: 0.575, cowlW: 0.76, rearBaseW: 0.70, dlo: [-1.02, 0.78], bPillar: -0.36,
    doorF: 0.72, doorR: -0.52, nose: 0.17, tail: 0.09, wing: { z: -2.02, y: 1.19, span: 1.72, chord: 0.34 }, mirrorZ: 0.74,
    seat: { x: 0.37, y: 0.30, z: -0.38 }, eye: [0.37, 1.0, -0.26], dashY: 0.80, dashZ: 0.66, wheelPos: [0.37, 0.78, 0.36], spokes: 5,
    front: { grille: [0.08, 0.50, 0.62], lightsV: [0.72, 0.93], lightsU: [0.56, 0.93] }, rear: { bar: true, barV: [0.70, 0.80], diffV: [0.04, 0.34] },
  },
  hatch: {
    zR: -2.08, zF: 2.08, zf: 1.24, zr: -1.30, halfTrack: 0.83, wheelR: 0.33, tireW: 0.265, rimR: 0.235, archR: 0.42, ySill: 0.22, yFloor: 0.18,
    wSill: [[-2.08, 0.72], [-1.85, 0.88], [-1.0, 0.91], [0.8, 0.91], [1.75, 0.87], [2.08, 0.64]],
    wBody: [[-2.08, 0.78], [-1.96, 0.905], [-1.3, 0.985], [-0.5, 0.95], [0.4, 0.95], [1.24, 0.98], [1.75, 0.935], [1.98, 0.845], [2.08, 0.68]],
    yCrease: [[-2.08, 0.72], [-1.3, 0.71], [0, 0.63], [1.24, 0.65], [2.08, 0.57]],
    wBelt: [[-2.08, 0.72], [-1.9, 0.85], [-1.3, 0.875], [0, 0.86], [1.24, 0.855], [1.8, 0.785], [2.08, 0.60]],
    yBelt: [[-2.08, 0.99], [-1.3, 1.0], [0, 0.955], [0.9, 0.905], [1.5, 0.845], [2.0, 0.745], [2.08, 0.705]],
    yTopC: [[-2.08, 1.0], [0.9, 0.965], [1.5, 0.905], [2.0, 0.79], [2.08, 0.735]],
    zCowl: 0.9, zRoofF: 0.3, zRoofR: -1.5, zRearBase: -1.98, roofH: 1.425, roofW: 0.61, cowlW: 0.77, rearBaseW: 0.74, dlo: [-1.42, 0.74], bPillar: -0.3,
    doorF: 0.7, doorR: -0.46, nose: 0.13, tail: 0.06, wing: { z: -1.78, y: 1.455, span: 1.3, chord: 0.36, roof: true }, mirrorZ: 0.72,
    seat: { x: 0.38, y: 0.42, z: -0.3 }, eye: [0.38, 1.17, -0.2], dashY: 0.94, dashZ: 0.62, wheelPos: [0.38, 0.92, 0.34], spokes: 6,
    front: { grille: [0.07, 0.56, 0.70], lightsV: [0.66, 0.90], lightsU: [0.50, 0.92], upper: true }, rear: { bar: false, barV: [0.60, 0.86], diffV: [0.04, 0.28] },
  },
};

// grid of points -> smooth patch with normals derived only from this patch (hard edges between patches = crisp creases)
function gridPatch(gb, P, flip = false, uvFn = null) {
  const ns = P.length, nr = P[0].length;
  const at = (i, j) => P[clamp(i, 0, ns - 1)][clamp(j, 0, nr - 1)]; const N = [];
  let score = 0; const mode = flip; const away = mode && mode.away; const ref = Array.isArray(mode) ? mode : (away || null);
  for (let i = 0; i < ns; i++) for (let j = 0; j < nr; j++) {
    const p = at(i, j), a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), d = at(i, j - 1);
    const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; N.push(nx, ny, nz);
    if (ref) score -= (away ? 0 : nx * (p[0] - ref[0])) + ny * (p[1] - ref[1]) + nz * (p[2] - ref[2]); else score += nx * p[0] + ny * (p[1] - 0.55) + nz * p[2] * 0.4;
  }
  if (mode === 'out') flip = score < 0; else if (mode === 'in') flip = score > 0; else if (away) flip = score > 0; else if (ref) flip = score < 0;
  const base = gb.count; const s = flip ? -1 : 1; let k = 0;
  for (let i = 0; i < ns; i++) for (let j = 0; j < nr; j++) { const p = P[i][j]; const uv = uvFn ? uvFn(p) : [p[2] * 0.5, p[1] * 0.5 + p[0] * 0.5]; gb.vert(p[0], p[1], p[2], s * N[k], s * N[k + 1], s * N[k + 2], uv[0], uv[1]); k += 3; }
  for (let i = 0; i < ns - 1; i++) for (let j = 0; j < nr - 1; j++) { const a = base + i * nr + j, b = a + nr, c = b + 1, d = a + 1; flip ? gb.idx.push(a, c, b, a, d, c) : gb.idx.push(a, b, c, a, c, d); }
}
const mirrorX = (P) => P.map(row => row.map(p => [-p[0], p[1], p[2]]));

export function carMaterials(assets, livery) {
  const paint = new THREE.MeshPhysicalMaterial({ color: livery.color, metalness: 0.55, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 1.25 }); paint.name = 'car-paint';
  const accent = new THREE.Color(livery.accent);
  patch(paint, 'livery', sh => {
    sh.uniforms.uAccent = { value: accent };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; uniform vec3 uAccent;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float ax = abs(vObj.x); float aa = fwidth(vObj.x) * 1.5;
        float stripes = (smoothstep(0.075 - aa, 0.075 + aa, ax) - smoothstep(0.205 - aa, 0.205 + aa, ax)) * step(0.55, vObj.y) * step(ax, 0.6);
        float ay = fwidth(vObj.y) * 1.5; float side = (smoothstep(0.30 - ay, 0.30 + ay, vObj.y) - smoothstep(0.37 - ay, 0.37 + ay, vObj.y)) * step(0.6, ax) * step(abs(vObj.z), 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, uAccent, clamp(stripes + side, 0.0, 1.0));`);
  });
  const M = {
    paint: register(paint),
    glass: register(Object.assign(new THREE.MeshPhysicalMaterial({ color: 0x0b1114, metalness: 0.0, roughness: 0.03, transparent: true, opacity: 0.74, envMapIntensity: 1.9, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.0 }), { name: 'car-glass' })),
    trim: register(Object.assign(new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.62, metalness: 0.0, envMapIntensity: 0.7 }), { name: 'car-trim-plastic' })),
    carbon: register(Object.assign(new THREE.MeshPhysicalMaterial({ color: 0x151617, roughness: 0.32, metalness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }), { name: 'car-carbon' })),
    chrome: register(Object.assign(new THREE.MeshStandardMaterial({ color: 0xd8dadc, roughness: 0.12, metalness: 1.0, envMapIntensity: 1.4 }), { name: 'car-chrome' })),
    rim: register(Object.assign(new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.3, metalness: 0.95, envMapIntensity: 1.2 }), { name: 'car-rim' })),
    disc: register(Object.assign(new THREE.MeshStandardMaterial({ color: 0x8a8d90, roughness: 0.38, metalness: 0.9 }), { name: 'car-brake-disc' })),
    caliper: register(Object.assign(new THREE.MeshStandardMaterial({ color: livery.accent, roughness: 0.4, metalness: 0.3 }), { name: 'car-caliper' })),
    head: register(Object.assign(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 1.2, roughness: 0.2 }), { name: 'car-headlight' })),
    tail: register(Object.assign(new THREE.MeshStandardMaterial({ color: 0x500606, emissive: 0xff1508, emissiveIntensity: 1.0, roughness: 0.3 }), { name: 'car-taillight' })),
    brake: register(Object.assign(new THREE.MeshStandardMaterial({ color: 0x500606, emissive: 0xff1a0a, emissiveIntensity: 0.3, roughness: 0.3 }), { name: 'car-brakelight' })),
    reverse: register(Object.assign(new THREE.MeshStandardMaterial({ color: 0xdddddd, emissive: 0xffffff, emissiveIntensity: 0.0, roughness: 0.3 }), { name: 'car-reverselight' })),
    liner: register(Object.assign(new THREE.MeshStandardMaterial({ color: 0x060606, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), { name: 'car-arch-liner' })),
  };
  const rub = assets.set('rubberized_track'); M.tire = register(Object.assign(new THREE.MeshStandardMaterial({ color: 0x1a1a1a, normalMap: rub.normalMap, roughness: 0.92, metalness: 0, envMapIntensity: 0.5 }), { name: 'car-tire-rubber' })); M.tire.normalScale.set(0.9, 0.9); M.tire.userData.pbrSet = 'rubberized_track(normal)';
  const lea = assets.set('leather_white'); M.interior = register(Object.assign(new THREE.MeshStandardMaterial({ color: 0x24211f, map: lea.map, normalMap: lea.normalMap, roughness: 0.78, metalness: 0, envMapIntensity: 0.5, side: THREE.DoubleSide }), { name: 'car-interior' })); M.interior.userData.pbrSet = 'leather_white';
  M.seat = register(Object.assign(new THREE.MeshStandardMaterial({ color: livery.accent, map: lea.map, normalMap: lea.normalMap, roughness: 0.7, metalness: 0, envMapIntensity: 0.5 }), { name: 'car-seat-leather' })); M.seat.color.lerp(new THREE.Color(0x1a1614), 0.86); M.seat.userData.pbrSet = 'leather_white';
  return M;
}

function buildWheel(D, M) {
  const R = D.wheelR, W = D.tireW, rr = D.rimR; const spin = new THREE.Group(); spin.name = 'wheelSpin'; let tris = 0;
  // tyre: lathe around the X axis with rounded shoulders and 3 circumferential grooves
  const prof = []; const hw = W / 2; const shoulder = 0.045;
  prof.push([-hw + 0.012, rr - 0.004], [-hw, rr + 0.02], [-hw, R - shoulder * 1.1], [-hw + 0.012, R - shoulder * 0.45], [-hw + shoulder, R - 0.006]);
  const grooves = [-0.055, 0, 0.055];
  let x = -hw + shoulder + 0.01; for (const g of grooves) { prof.push([g - 0.011, R], [g - 0.008, R - 0.009], [g + 0.008, R - 0.009], [g + 0.011, R]); }
  prof.push([hw - shoulder, R - 0.006], [hw - 0.012, R - shoulder * 0.45], [hw, R - shoulder * 1.1], [hw, rr + 0.02], [hw - 0.012, rr - 0.004]);
  const tg = new GB(); const SEG = 44;
  for (let k = 0; k < prof.length - 1; k++) { const a = prof[k], b = prof[k + 1]; let nx = (b[1] - a[1]), nr = -(b[0] - a[0]); const l = Math.hypot(nx, nr) || 1; nx /= l; nr /= l; nx = -nx; nr = -nr; const base = tg.count;
    for (let s = 0; s <= SEG; s++) { const th = s / SEG * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th); for (const p of [a, b]) tg.vert(p[0], p[1] * c, p[1] * sn, nx, nr * c, nr * sn, p[0] * 6 + 0.5, s / SEG * 22); }
    for (let s = 0; s < SEG; s++) { const i0 = base + s * 2; tg.idx.push(i0, i0 + 1, i0 + 3, i0, i0 + 3, i0 + 2); } }
  const tire = new THREE.Mesh(tg.build(), M.tire); tire.castShadow = true; spin.add(tire); tris += tg.triangles;
  // rim: barrel + outer lip + spokes + hub + lug nuts
  const rg = new GB(); const out = hw - 0.02; // outer face at +x side of the *left* wheel (mirrored for the right)
  const lathe = (pr, seg = 36) => { for (let k = 0; k < pr.length - 1; k++) { const a = pr[k], b = pr[k + 1]; let nx = (b[1] - a[1]), nr = -(b[0] - a[0]); const l = Math.hypot(nx, nr) || 1; nx /= l; nr /= l; const base = rg.count;
    for (let s = 0; s <= seg; s++) { const th = s / seg * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th); for (const p of [a, b]) rg.vert(p[0], p[1] * c, p[1] * sn, nx, nr * c, nr * sn, s / seg, p[0]); }
    for (let s = 0; s < seg; s++) { const i0 = base + s * 2; rg.idx.push(i0, i0 + 3, i0 + 1, i0, i0 + 2, i0 + 3); } } };
  lathe([[out, rr + 0.004], [out + 0.006, rr - 0.012], [out - 0.02, rr - 0.03], [-hw + 0.03, rr - 0.035], [-hw + 0.012, rr - 0.004]]); // barrel (seen from outside-in)
  lathe([[out - 0.01, 0.05], [out + 0.004, 0.045], [out + 0.008, 0.0]], 20); // centre cap
  const ns = D.spokes; for (let k = 0; k < ns; k++) { const a0 = k / ns * Math.PI * 2; for (const da of ns === 5 ? [-0.11, 0.11] : [0]) { const a = a0 + da; rg.push(); rg.rotX(a);
      // spoke: tapered beam from hub (r 0.05) to rim (r rr-0.03), dished inward towards the hub
      const r0 = 0.05, r1 = rr - 0.028; const w0 = ns === 5 ? 0.02 : 0.03, w1 = ns === 5 ? 0.013 : 0.02; const x0 = out - 0.005, x1 = out - 0.035;
      const A = [x0, r0, -w0], B = [x0, r0, w0], C = [x1 + 0.03, r1, w1], Dd = [x1 + 0.03, r1, -w1], A2 = [x0 - 0.03, r0, -w0], B2 = [x0 - 0.03, r0, w0], C2 = [x1, r1, w1], D2 = [x1, r1, -w1];
      rg.quad(B, A, Dd, C); rg.quad(A, A2, D2, Dd); rg.quad(B2, B, C, C2); rg.quad(A2, B2, C2, D2); rg.pop(); } }
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + 0.3; rg.push(); rg.rotX(a); rg.translate(out + 0.002, 0.075, 0); rg.rotZ(-Math.PI / 2); rg.cyl(0, 0, 0, 0.012, 0.011, 0.011, 6, true); rg.pop(); }
  const rim = new THREE.Mesh(rg.build(), M.rim); rim.castShadow = true; spin.add(rim); tris += rg.triangles;
  // brake disc (spins)
  const dg = new GB(); dg.push(); dg.rotZ(-Math.PI / 2); dg.cyl(0, 0, out - 0.085, out - 0.06, 0.2, 0.2, 28, true); dg.cyl(0, 0, out - 0.06, out - 0.04, 0.085, 0.085, 16, true); dg.pop();
  const disc = new THREE.Mesh(dg.build(), M.disc); spin.add(disc); tris += dg.triangles;
  // caliper (does not spin): hugging the disc at the front-top
  const cg = new GB(); for (let k = 0; k <= 6; k++) { const a = 0.55 + k / 6 * 0.9; const c = Math.cos(a), s = Math.sin(a); cg.push(); cg.translate(out - 0.075, 0.172 * c, 0.172 * s); cg.rotX(a - Math.PI / 2); cg.box(0, 0, 0, 0.07, 0.035, 0.05); cg.pop(); }
  const caliper = new THREE.Mesh(cg.build(), M.caliper); tris += cg.triangles;
  return { spin, caliper, tris };
}

export function buildCar(model, assets, livery, opts = {}) {
  const D = CAR_DESIGNS[model]; const M = carMaterials(assets, livery);
  const wSill = curve(D.wSill), wBody = curve(D.wBody), yCr = curve(D.yCrease), wBelt = curve(D.wBelt), yBelt = curve(D.yBelt), yTopC = curve(D.yTopC);
  const zR = D.zR, zF = D.zF, Ra = D.archR, yAx = D.wheelR; const arches = [D.zf, D.zr];
  const g = { paint: new GB(), glass: new GB(), trim: new GB(), carbon: new GB(), chrome: new GB(), head: new GB(), tail: new GB(), brake: new GB(), reverse: new GB(), liner: new GB(), interior: new GB(), seat: new GB() };
  // fender flare: gentle bulge + lip around each arch
  const flare = (z, y) => { let f = 0; for (const zc of arches) { const d = Math.hypot(z - zc, y - yAx); f = Math.max(f, 0.022 * Math.exp(-Math.pow((d - Ra - 0.05) / 0.13, 2)) * smoothstep(-0.1, 0.25, y - yAx + 0.25)); } return f; };
  const sideX = (z, y) => { const ys = D.ySill, yc = yCr(z), yb = yBelt(z); let x;
    if (y <= yc) { const t = clamp((y - ys) / (yc - ys), 0, 1); x = lerp(wSill(z), wBody(z), Math.pow(t, 0.62)); }
    else { const t = clamp((y - yc) / (yb - yc), 0, 1); x = lerp(wBody(z), wBelt(z), t * t * 0.72 + t * 0.28); }
    return x + flare(z, y); };
  const lowerEdge = (z) => { for (const zc of arches) { const dz = Math.abs(z - zc); if (dz < Ra) return Math.min(yBelt(z) - 0.05, Math.max(D.ySill, yAx + Math.sqrt(Ra * Ra - dz * dz))); } return D.ySill; };
  // top surface (hood / deck) height across the width
  const topY = (z, u) => { const a = Math.pow(Math.abs(u), 2.3); return yTopC(z) * (1 - a) + yBelt(z) * a; };
  const noseZ = (u, k = 1) => D.nose * (1 - Math.pow(Math.abs(u), 2.2)) * k, tailZ = (u, k = 1) => -D.tail * (1 - Math.pow(Math.abs(u), 2.2)) * k;
  // ---------- side panels (3 panels per side, each split at the crease line, with wheel-arch cutouts)
  const gap = 0.004; const panels = [[zR, D.doorR - gap], [D.doorR + gap, D.doorF - gap], [D.doorF + gap, zF]];
  const stationsFor = (z0, z1) => { const st = new Set(); const n = Math.ceil((z1 - z0) / 0.055); for (let i = 0; i <= n; i++) st.add(+(z0 + (z1 - z0) * i / n).toFixed(4));
    for (const zc of arches) for (let k = 0; k <= 36; k++) { const z = zc - Ra * Math.cos(k / 36 * Math.PI); if (z > z0 && z < z1) st.add(+z.toFixed(4)); }
    return [...st].sort((a, b) => a - b); };
  for (const [z0, z1] of panels) {
    const zs = stationsFor(z0, z1); const lower = [], upper = [];
    for (const z of zs) { const lo = lowerEdge(z), yc = yCr(z), yb = yBelt(z); const rowL = [], rowU = [];
      const loC = Math.min(lo, yc); for (let j = 0; j <= 4; j++) { const y = lerp(loC, yc, j / 4); rowL.push([sideX(z, Math.max(y, lo)), Math.max(y, lo), z]); }
      const upLo = Math.max(lo, yc); for (let j = 0; j <= 6; j++) { const y = lerp(upLo, yb, j / 6); rowU.push([sideX(z, y), y, z]); }
      lower.push(rowL); upper.push(rowU); }
    gridPatch(g.paint, lower, 'out'); gridPatch(g.paint, upper, 'out'); gridPatch(g.paint, mirrorX(lower), 'out'); gridPatch(g.paint, mirrorX(upper), 'out');
  }
  // dark inner shell behind the panel gaps + door shut lines
  for (const zd of [D.doorR, D.doorF]) for (const sg of [1, -1]) { const P = []; for (const dz of [-0.012, 0.012]) { const row = []; for (let j = 0; j <= 8; j++) { const y = lerp(D.ySill, yBelt(zd), j / 8); row.push([sg * (sideX(zd, y) - 0.012), y, zd + dz]); } P.push(row); } gridPatch(g.trim, P, 'out'); }
  // arch lips + wheel-well liners (dark, recessed half cylinders closed on the inside)
  for (const zc of arches) for (const sg of [1, -1]) {
    const N = 28; const lip = [], lin = [];
    for (let k = 0; k <= N; k++) { const a = Math.PI * k / N; const z = zc - Ra * Math.cos(a), y = Math.min(yBelt(z) - 0.05, Math.max(D.ySill, yAx + Ra * Math.sin(a))); const xo = sideX(z, y); lip.push([[sg * xo, y, z], [sg * (xo - 0.035), y, z]]); lin.push([[sg * (xo - 0.035), y, z], [sg * 0.47, y, z]]); }
    gridPatch(g.paint, lip, [sg * 0.9, yAx, zc]); gridPatch(g.liner, lin, [sg * 0.7, yAx, zc]);
    const lg = g.liner; const c = lg.vert(sg * 0.47, yAx, zc, sg, 0, 0, 0.5, 0.5); const b = lg.count; for (let k = 0; k <= N; k++) { const a = Math.PI * k / N; lg.vert(sg * 0.47, Math.max(D.ySill, yAx + Ra * Math.sin(a)), zc - Ra * Math.cos(a), sg, 0, 0, 0, 0); } for (let k = 0; k < N; k++) sg > 0 ? lg.idx.push(c, b + k + 1, b + k) : lg.idx.push(c, b + k, b + k + 1);
  }
  // side skirts (carbon) between the arches + flat underbody
  for (const sg of [1, -1]) { const P = []; const z0 = D.zr + Ra + 0.02, z1 = D.zf - Ra - 0.02; for (let i = 0; i <= 12; i++) { const z = lerp(z0, z1, i / 12); P.push([[sg * (wSill(z) + 0.012), D.ySill + 0.035, z], [sg * (wSill(z) + 0.03), D.ySill - 0.01, z], [sg * (wSill(z) + 0.02), D.yFloor - 0.03, z], [sg * (wSill(z) - 0.12), D.yFloor - 0.035, z]]); } gridPatch(g.carbon, P, 'out'); }
  { const P = []; for (let i = 0; i <= 20; i++) { const z = lerp(zR + 0.1, zF - 0.05, i / 20); const narrow = arches.some(zc => Math.abs(z - zc) < Ra + 0.03); const w = narrow ? 0.47 : wSill(z) - 0.1; P.push([[-w, D.yFloor - 0.02, z], [0, D.yFloor - 0.02, z], [w, D.yFloor - 0.02, z]]); } gridPatch(g.trim, P, 'out'); }
  // ---------- hood + rear deck (full-width crowned patches; front edge follows the nose curvature)
  const topPatch = (zA, zB, endKind) => { const P = []; const nz = 22, nu = 20; for (let i = 0; i <= nz; i++) { const row = []; for (let j = 0; j <= nu; j++) { const u = -1 + 2 * j / nu; const t = i / nz; let z = lerp(zA, zB, t); const zc = clamp(z, zR, zF);
        let zz = z; if (endKind === 'front') zz = lerp(zA, zF + noseZ(u), t); if (endKind === 'rear') zz = lerp(zR + tailZ(u), zB, t);
        const zl = clamp(zz, zR, zF); row.push([u * wBelt(zl), topY(zl, u), zz]); } P.push(row); } return P; };
  gridPatch(g.paint, topPatch(D.zCowl, zF, 'front'), 'out');
  if (D.zRearBase > zR + 0.15) gridPatch(g.paint, topPatch(zR, D.zRearBase, 'rear'), 'out');
  // hood shut lines
  for (const sg of [1, -1]) { const P = []; for (let i = 0; i <= 14; i++) { const z = lerp(D.zCowl - 0.02, zF - 0.25, i / 14); const u = 0.9; P.push([[sg * (u * wBelt(z) - 0.004), topY(z, u) + 0.0025, z], [sg * (u * wBelt(z) + 0.004), topY(z, u) + 0.0022, z]]); } gridPatch(g.trim, P, 'out'); }
  // ---------- greenhouse: belt -> roof edge (side glass / pillars) and roof edge -> centre (windscreen / roof / rear glass)
  const gE = (z) => { // roof-edge line: [halfWidth, height]
    if (z >= D.zRoofF) { const t = clamp((D.zCowl - z) / (D.zCowl - D.zRoofF), 0, 1); const s = Math.pow(t, 0.8); return [lerp(D.cowlW, D.roofW, s), lerp(yBelt(D.zCowl) + 0.015, D.roofH - 0.045, Math.sin(s * Math.PI / 2) * 0.35 + s * 0.65)]; }
    if (z >= D.zRoofR) { const t = (D.zRoofF - z) / (D.zRoofF - D.zRoofR); return [D.roofW + 0.012 * Math.sin(t * Math.PI), D.roofH - 0.045 - 0.012 * t]; }
    const t = clamp((D.zRoofR - z) / (D.zRoofR - D.zRearBase), 0, 1); const s = Math.pow(t, 1.25); return [lerp(D.roofW, D.rearBaseW, s), lerp(D.roofH - 0.057, yBelt(D.zRearBase) + 0.015, s)]; };
  const gC = (z) => { // roof centre height
    if (z >= D.zRoofF) { const t = clamp((D.zCowl - z) / (D.zCowl - D.zRoofF), 0, 1); const s = Math.pow(t, 0.8); return lerp(yTopC(D.zCowl) + 0.01, D.roofH, Math.sin(s * Math.PI / 2) * 0.35 + s * 0.65); }
    if (z >= D.zRoofR) { const t = (D.zRoofF - z) / (D.zRoofF - D.zRoofR); return D.roofH + 0.008 * Math.sin(t * Math.PI) - 0.014 * t; }
    const t = clamp((D.zRoofR - z) / (D.zRoofR - D.zRearBase), 0, 1); return lerp(D.roofH - 0.014, yTopC(D.zRearBase) + 0.012, Math.pow(t, 1.25)); };
  const beltIn = (z) => [wBelt(z) - 0.03, yBelt(z) + 0.012];
  const sidePatch = (zA, zB, n) => { const P = []; for (let i = 0; i <= n; i++) { const z = lerp(zA, zB, i / n); const b = beltIn(z), e = gE(z); const row = []; for (let j = 0; j <= 5; j++) { const t = j / 5; row.push([lerp(b[0], e[0], t) + 0.012 * Math.sin(t * Math.PI), lerp(b[1], e[1], t), z]); } P.push(row); } return P; };
  const topG = (zA, zB, n, nu = 16) => { const P = []; for (let i = 0; i <= n; i++) { const z = lerp(zA, zB, i / n); const e = gE(z), c = gC(z); const row = []; for (let j = 0; j <= nu; j++) { const u = -1 + 2 * j / nu; row.push([u * e[0], c - (c - e[1]) * Math.pow(Math.abs(u), 2.6), z + (z > D.zRoofF ? 0.06 * (1 - u * u) * ((D.zCowl - z) / (D.zCowl - D.zRoofF) < 1 ? 1 : 0) * (1 - (D.zCowl - z) / (D.zCowl - D.zRoofF)) : 0)]); } P.push(row); } return P; };
  const [dl0, dl1] = D.dlo; const pil = 0.045;
  for (const sg of [1, -1]) { const fl = 'out'; const mx = (P) => sg > 0 ? P : mirrorX(P);
    gridPatch(g.paint, mx(sidePatch(D.zRearBase, dl0, 8)), fl); gridPatch(g.paint, mx(sidePatch(dl1, D.zCowl, 6)), fl); // C and A pillars
    gridPatch(g.glass, mx(sidePatch(dl0, D.bPillar - pil, 10)), fl); gridPatch(g.glass, mx(sidePatch(D.bPillar + pil, dl1, 10)), fl);
    gridPatch(g.trim, mx(sidePatch(D.bPillar - pil, D.bPillar + pil, 2)), fl);
    // window sill ledge
    const L = []; for (let i = 0; i <= 30; i++) { const z = lerp(D.zRearBase, D.zCowl, i / 30); const b = beltIn(z); L.push([[sg * wBelt(z), yBelt(z), z], [sg * b[0], b[1], z]]); } gridPatch(g.trim, L, 'out');
    // roof rail / A-pillar / C-pillar trim strips framing the glass
    const Rr = []; for (let i = 0; i <= 40; i++) { const z = lerp(D.zRearBase + 0.02, D.zCowl - 0.02, i / 40); const e = gE(z); Rr.push([[sg * (e[0] + 0.006), e[1] - 0.03, z], [sg * (e[0] + 0.012), e[1] + 0.004, z], [sg * (e[0] - 0.035), e[1] + 0.012, z]]); } gridPatch(g.paint, Rr, 'out');
  }
  gridPatch(g.glass, topG(D.zRoofF, D.zCowl, 10), 'out'); gridPatch(g.paint, topG(D.zRoofR, D.zRoofF, 10), 'out'); gridPatch(g.glass, topG(D.zRearBase, D.zRoofR, 10), 'out');
  // cowl panel (wiper tray) closing hood -> windscreen
  { const P = []; for (let j = 0; j <= 16; j++) { const u = -1 + 2 * j / 16; P.push([[u * wBelt(D.zCowl), topY(D.zCowl, u), D.zCowl], [u * D.cowlW, yBelt(D.zCowl) + 0.015 + (yTopC(D.zCowl) - yBelt(D.zCowl)) * (1 - Math.pow(Math.abs(u), 2.6)), D.zCowl + 0.0]]); } gridPatch(g.trim, P, 'out'); }
  // ---------- front + rear fascias (bumpers) with real recessed openings
  const fascia = (front) => {
    const zE = front ? zF : zR; const sgn = front ? 1 : -1; const NU = 36, NV = 16; const cfg = front ? D.front : D.rear;
    const outline = (y) => { const yc = yCr(zE), yb = yBelt(zE); if (y <= yc) return lerp(wSill(zE), wBody(zE), Math.pow(clamp((y - D.ySill) / (yc - D.ySill), 0, 1), 0.62)); return lerp(wBody(zE), wBelt(zE), clamp((y - yc) / (yb - yc), 0, 1)); };
    const pt = (u, v) => { const yTop = topY(zE, u); const y = lerp(D.ySill - 0.02, yTop, v); const w = outline(Math.min(y, yBelt(zE))); const bul = front ? noseZ(u, 0.55 + 0.45 * v) : tailZ(u, 0.6 + 0.4 * v); return [u * w, y, zE + bul + sgn * 0.018 * Math.sin(v * Math.PI) * (1 - u * u) - sgn * 0.11 * Math.pow(1 - v, 2.2) - sgn * 0.05 * Math.pow(Math.abs(u), 5)]; };
    // openings in (u,v) index space
    const holes = []; const ui = (u) => Math.round((u + 1) / 2 * NU), vi = (v) => Math.round(v * NV);
    if (front) { const [v0, v1, uw] = cfg.grille; holes.push({ i0: ui(-uw), i1: ui(uw), j0: vi(v0), j1: vi(v1), mat: 'trim', depth: 0.09 });
      for (const sg of [1, -1]) { const a = ui(sg * cfg.lightsU[0]), b = ui(sg * cfg.lightsU[1]); holes.push({ i0: Math.min(a, b), i1: Math.max(a, b), j0: vi(cfg.lightsV[0]), j1: vi(cfg.lightsV[1]), mat: 'head', depth: 0.045, lens: true }); }
      if (cfg.upper) holes.push({ i0: ui(-0.42), i1: ui(0.42), j0: vi(0.70), j1: vi(0.86), mat: 'trim', depth: 0.05 });
    } else { holes.push({ i0: ui(-0.62), i1: ui(0.62), j0: vi(cfg.diffV[0]), j1: vi(cfg.diffV[1]), mat: 'carbon', depth: 0.10, fins: true });
      if (cfg.bar) { holes.push({ i0: ui(-0.9), i1: ui(0.9), j0: vi(cfg.barV[0]), j1: vi(cfg.barV[1]), mat: 'tail', depth: 0.02, lens: true, brakeInner: true }); }
      else for (const sg of [1, -1]) { const a = ui(sg * 0.58), b = ui(sg * 0.94); holes.push({ i0: Math.min(a, b), i1: Math.max(a, b), j0: vi(cfg.barV[0]), j1: vi(cfg.barV[1]), mat: 'tail', depth: 0.025, lens: true, brakeInner: true }); }
    }
    const inHole = (i, j) => holes.find(h => i >= h.i0 && i < h.i1 && j >= h.j0 && j < h.j1);
    // surface with holes: emit per-cell quads but shared smooth normals
    const gb = g.paint; const base = gb.count; const P = []; for (let i = 0; i <= NU; i++) { const row = []; for (let j = 0; j <= NV; j++) row.push(pt(-1 + 2 * i / NU, j / NV)); P.push(row); }
    const at = (i, j) => P[clamp(i, 0, NU)][clamp(j, 0, NV)];
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const p = at(i, j), a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), d = at(i, j - 1); const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; gb.vert(p[0], p[1], p[2], sgn * nx / l, sgn * ny / l, sgn * nz / l, p[0], p[1]); }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { if (inHole(i, j)) continue; const a = base + i * (NV + 1) + j, b = a + NV + 1, c = b + 1, d = a + 1; front ? gb.idx.push(a, b, c, a, c, d) : gb.idx.push(a, c, b, a, d, c); }
    // recessed boxes
    for (const h of holes) {
      const dz = -sgn * h.depth; const back = []; for (let i = h.i0; i <= h.i1; i++) { const row = []; for (let j = h.j0; j <= h.j1; j++) { const p = at(i, j); row.push([p[0], p[1], p[2] + dz]); } back.push(row); }
      gridPatch(g[h.mat], back, !front);
      if (h.brakeInner) { // brighter inner segments = brake light
        const bi = []; const q0 = h.i0 + Math.round((h.i1 - h.i0) * 0.2), q1 = h.i1 - Math.round((h.i1 - h.i0) * 0.2); for (let i = q0; i <= q1; i++) { const row = []; for (let j = h.j0; j <= h.j1; j++) { const p = at(i, j); const t = (j - h.j0) / (h.j1 - h.j0); row.push([p[0], lerp(p[1], (at(i, h.j0)[1] + at(i, h.j1)[1]) / 2, 0.45), p[2] + dz * 0.6]); } bi.push(row); } gridPatch(g.brake, bi, !front);
      }
      // walls
      const wall = (pts) => { const Pw = pts.map(p => [[p[0], p[1], p[2]], [p[0], p[1], p[2] + dz]]); return Pw; };
      const bottom = [], top = [], left = [], right = []; for (let i = h.i0; i <= h.i1; i++) { bottom.push(at(i, h.j0)); top.push(at(i, h.j1)); } for (let j = h.j0; j <= h.j1; j++) { left.push(at(h.i0, j)); right.push(at(h.i1, j)); }
      const wm = h.mat === 'head' || h.mat === 'tail' ? 'chrome' : 'trim';
      gridPatch(g[wm], wall(bottom), front); gridPatch(g[wm], wall(top), !front); gridPatch(g[wm], wall(left), !front); gridPatch(g[wm], wall(right), front);
      if (h.lens) { const lens = []; for (let i = h.i0; i <= h.i1; i++) { const row = []; for (let j = h.j0; j <= h.j1; j++) { const p = at(i, j); row.push([p[0], p[1], p[2] - sgn * 0.002]); } lens.push(row); } gridPatch(g.glass, lens, !front); }
      if (h.fins) for (let k = -3; k <= 3; k++) { const u = k / 3 * 0.5; const pb = pt(u, h.j0 / NV), ptp = pt(u, h.j1 / NV); g.carbon.push(); g.carbon.box(pb[0], (pb[1] + ptp[1]) / 2, zE + dz * 0.4, 0.012, ptp[1] - pb[1], Math.abs(dz) * 1.2); g.carbon.pop(); }
      if (h.mat === 'trim' && front) { // grille slats
        for (let k = 1; k <= 3; k++) { const v = lerp(h.j0, h.j1, k / 4) / NV; const pl = pt(-1 + 2 * h.i0 / NU, v), pr = pt(-1 + 2 * h.i1 / NU, v); g.carbon.box((pl[0] + pr[0]) / 2, pl[1], zE + dz * 0.45, Math.abs(pr[0] - pl[0]), 0.012, 0.03); }
      }
    }
    return pt;
  };
  const fpt = fascia(true), rpt = fascia(false);
  // splitter + rear exhausts + number plate recess
  g.carbon.box(0, D.ySill - 0.03, zF - 0.06, wBody(zF) * 2 - 0.1, 0.02, 0.2);
  for (const sg of model === 'gt' ? [0.13, -0.13] : [0.5, -0.5]) { g.chrome.push(); g.chrome.translate(sg, D.ySill + (model === 'gt' ? 0.28 : 0.06), zR - 0.02); g.chrome.rotX(Math.PI / 2); g.chrome.cyl(0, 0, -0.06, 0.12, 0.048, 0.052, 14, false); g.chrome.pop(); g.trim.push(); g.trim.translate(sg, D.ySill + (model === 'gt' ? 0.28 : 0.06), zR + 0.06); g.trim.rotX(Math.PI / 2); g.trim.disc(0, 0, 0, 0.046, 12, 1); g.trim.pop(); }
  // reverse lights (small white lenses low on the rear bumper)
  for (const sg of [1, -1]) { const p = rpt(sg * 0.42, 0.42); g.reverse.box(p[0], p[1], p[2] - 0.004, 0.11, 0.03, 0.01); }
  // ---------- mirrors
  for (const sg of [1, -1]) { const z = D.mirrorZ, x = wBelt(z), y = yBelt(z) + 0.035; g.trim.push(); g.trim.translate(sg * (x + 0.02), y + 0.02, z); g.trim.box(sg * 0.04, 0, 0, 0.12, 0.022, 0.05); g.trim.pop();
    g.paint.sphere(sg * (x + 0.135), y + 0.06, z - 0.005, 0.078, 0.048, 0.042, 12, 8); g.chrome.push(); g.chrome.translate(sg * (x + 0.135), y + 0.06, z - 0.036); g.chrome.quad([-0.06, -0.036, 0], [-0.06, 0.036, 0], [0.06, 0.036, 0], [0.06, -0.036, 0]); g.chrome.pop(); }
  // ---------- wing / spoiler
  { const w = D.wing; const hs = w.span / 2; const P = []; const NU = 12; const foil = [[0, 0], [0.25, 0.028], [0.6, 0.03], [1, 0.012], [1, 0.0], [0.6, -0.008], [0.25, -0.01], [0, 0]];
    for (const fp of foil) { const row = []; for (let j = 0; j <= NU; j++) { const u = -1 + 2 * j / NU; row.push([u * hs, w.y + fp[1] - 0.02 * u * u + (w.roof ? 0 : 0), w.z + w.chord * (0.5 - fp[0]) - 0.03 * u * u]); } P.push(row); }
    gridPatch(g.carbon, P, { away: [0, w.y + 0.01, w.z] });
    if (!w.roof) { for (const sg of [1, -1]) { g.carbon.box(sg * hs, w.y - 0.02, w.z, 0.014, 0.16, w.chord + 0.04); const px = sg * 0.42; const yb = topY(clamp(w.z, zR, zF), px / wBelt(clamp(w.z, zR, zF))); g.carbon.push(); g.carbon.translate(px, 0, w.z + 0.02); g.carbon.box(0, (yb + w.y) / 2 - 0.01, 0, 0.018, w.y - yb + 0.02, 0.1); g.carbon.pop(); } }
    else { for (const sg of [1, -1]) g.carbon.box(sg * hs, w.y - 0.03, w.z + 0.04, 0.014, 0.09, w.chord); const P2 = []; for (let j = 0; j <= NU; j++) { const u = -1 + 2 * j / NU; const e = gE(D.zRoofR); P2.push([[u * hs, w.y - 0.012, w.z + w.chord * 0.5], [u * e[0], gC(D.zRoofR) - (gC(D.zRoofR) - e[1]) * Math.pow(Math.abs(u), 2.6) + 0.004, D.zRoofR + 0.02]]); } gridPatch(g.paint, P2, 'out'); }
  }
  // ---------- interior (visible through the glass and from the cockpit camera)
  const I = g.interior; const fl = D.yFloor + 0.02; const cabF = D.zCowl - 0.12, cabR = D.zRearBase + 0.25, cw = wBelt(0) - 0.07;
  I.box(0, fl + 0.01, (cabF + cabR) / 2, cw * 2, 0.02, cabF - cabR, 'b'); // floor
  I.box(0, fl + 0.14, (cabF + cabR) / 2 - 0.1, 0.24, 0.26, cabF - cabR - 0.5, 'b'); // centre tunnel / console
  for (const sg of [1, -1]) { // door cards (inner faces)
    const P = []; for (let i = 0; i <= 14; i++) { const z = lerp(cabR, cabF + 0.15, i / 14); const b = beltIn(z); P.push([[sg * (wSill(z) - 0.08), fl, z], [sg * (wBody(z) - 0.09), yCr(z), z], [sg * (b[0] - 0.02), b[1] - 0.01, z]]); } gridPatch(I, P, 'in');
    // inner pillar / roof trims so the cabin is closed when seen from inside
    for (const [za, zb, n] of [[D.zRearBase, dl0, 6], [dl1, D.zCowl, 6], [D.bPillar - pil, D.bPillar + pil, 2]]) { const S = sidePatch(za, zb, n).map(r => r.map(p => [sg * (p[0] - 0.015), p[1], p[2]])); gridPatch(I, S, 'in'); }
  }
  gridPatch(I, topG(D.zRoofR, D.zRoofF, 8).map(r => r.map(p => [p[0] * 0.985, p[1] - 0.018, p[2]])), 'in'); // headliner
  I.box(0, yBelt(cabR) - 0.06, cabR - 0.08, cw * 2, 0.03, 0.4); // parcel shelf
  I.box(0, (fl + yBelt(cabR)) / 2, cabR - 0.02, cw * 2, yBelt(cabR) - fl, 0.04); // rear bulkhead
  // dashboard: sculpted section swept across the cabin with a binnacle hump in front of the driver
  { const P = []; const NX = 28; const sec = [[0.02, -0.34], [-0.10, -0.30], [-0.16, -0.14], [-0.17, -0.04], [-0.12, 0.0], [0.0, 0.015], [0.2, 0.0], [0.34, -0.03]]; // [dz (towards the rear negative), dy]
    for (const s of sec) { const row = []; for (let j = 0; j <= NX; j++) { const x = lerp(-cw, cw, j / NX); const hump = 0.07 * Math.exp(-Math.pow((x - D.seat.x) / 0.19, 2)) * smoothstep(-0.2, -0.02, s[0]) * (1 - smoothstep(0.0, 0.2, s[0])); const cen = 0.02 * Math.exp(-Math.pow(x / 0.2, 2)); row.push([x, D.dashY + s[1] + hump + (s[1] > -0.1 ? cen : 0), D.dashZ + s[0] - 0.02 * Math.cos(x / cw * Math.PI / 2)]); } P.push(row); }
    gridPatch(I, P, [0, D.dashY + 0.5, D.dashZ - 0.8]); }
  // centre screen + vents + cluster housing
  g.trim.push(); g.trim.translate(0, D.dashY - 0.09, D.dashZ - 0.185); g.trim.rotX(-0.3); g.trim.box(0, 0, 0, 0.3, 0.16, 0.012); g.trim.pop();
  for (const x of [-cw + 0.12, cw - 0.12, -0.24, 0.24]) g.chrome.box(x, D.dashY - 0.06, D.dashZ - 0.175, 0.1, 0.045, 0.008);
  // rear-view mirror housing
  g.trim.box(0, gC(D.zRoofF) - 0.075, D.zRoofF + 0.03, 0.22, 0.055, 0.03); g.trim.box(0, gC(D.zRoofF) - 0.035, D.zRoofF + 0.03, 0.02, 0.04, 0.02);
  // seats
  const S = g.seat; for (const sg of [1, -1]) { const sx = sg * D.seat.x, sy = D.seat.y, sz = D.seat.z; S.push(); S.translate(sx, sy, sz); S.box(0, 0.05, 0.02, 0.48, 0.12, 0.5); S.box(0.22 * 1, 0.1, 0.02, 0.07, 0.16, 0.46); S.box(-0.22, 0.1, 0.02, 0.07, 0.16, 0.46);
    S.push(); S.translate(0, 0.1, -0.24); S.rotX(-0.22); S.box(0, 0.32, 0, 0.46, 0.62, 0.1); S.box(0.21, 0.3, 0.05, 0.07, 0.5, 0.14); S.box(-0.21, 0.3, 0.05, 0.07, 0.5, 0.14); S.box(0, 0.7, 0.0, 0.26, 0.2, 0.09); S.pop(); S.pop(); }
  // ---------- assemble
  const chassis = new THREE.Group(); chassis.name = 'chassis'; const meshes = {}; let tris = 0;
  for (const k of Object.keys(g)) { if (!g[k].count) continue; if (g[k].p.some(v => v !== v)) console.error('NaN in car geometry', k); const mesh = new THREE.Mesh(g[k].build({ color: false }), M[k]); mesh.name = 'car-' + k; mesh.castShadow = k !== 'glass' && k !== 'interior' && k !== 'seat'; mesh.receiveShadow = k !== 'glass'; if (k === 'glass') mesh.renderOrder = 5; chassis.add(mesh); meshes[k] = mesh; tris += g[k].triangles; }
  // steering wheel (own node, rotates with steering input around the column axis)
  const col = new THREE.Group(); col.name = 'steeringColumn'; col.position.set(...D.wheelPos); col.rotation.x = 0.36; // column tilted towards the driver
  const sw = new THREE.Group(); sw.name = 'steeringWheel'; const wg = new GB(); const RW = 0.175, rt = 0.017;
  for (let i = 0; i <= 36; i++) { /* torus rim */ } { const base = wg.count; const NS = 36, NT = 10; for (let i = 0; i <= NS; i++) { const a = i / NS * Math.PI * 2; for (let j = 0; j <= NT; j++) { const b = j / NT * Math.PI * 2; const r = RW + rt * Math.cos(b); wg.vert(r * Math.cos(a), r * Math.sin(a), rt * Math.sin(b), Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b), i / NS * 6, j / NT); } } for (let i = 0; i < NS; i++) for (let j = 0; j < NT; j++) { const a = base + i * (NT + 1) + j, b = a + NT + 1; wg.idx.push(a, b, b + 1, a, b + 1, a + 1); } }
  wg.box(0, 0, 0.01, 0.1, 0.08, 0.04); wg.box(-0.09, 0.0, 0.012, 0.16, 0.035, 0.018); wg.box(0.09, 0.0, 0.012, 0.16, 0.035, 0.018); wg.box(0, -0.085, 0.012, 0.035, 0.16, 0.018); wg.box(0, 0.168, 0.0, 0.03, 0.024, 0.04);
  const swMesh = new THREE.Mesh(wg.build({ color: false }), M.interior); sw.add(swMesh); tris += wg.triangles; col.add(sw);
  const colG = new GB(); colG.push(); colG.rotX(Math.PI / 2); colG.cyl(0, 0, 0.0, 0.3, 0.03, 0.035, 10, false); colG.pop(); col.add(new THREE.Mesh(colG.build({ color: false }), M.trim)); chassis.add(col);
  // instrument cluster (live canvas readout, emissive) inside the binnacle
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const ctex = new THREE.CanvasTexture(cv); ctex.colorSpace = THREE.SRGBColorSpace;
  const cluster = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.1125), new THREE.MeshBasicMaterial({ map: ctex, toneMapped: false, fog: false })); cluster.name = 'instrumentCluster';
  cluster.position.set(D.seat.x, D.dashY + 0.012, D.dashZ - 0.158); cluster.rotation.set(0.32, Math.PI, 0); chassis.add(cluster);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.1), M.trim); hood.position.set(D.seat.x, D.dashY + 0.078, D.dashZ - 0.13); chassis.add(hood);
  // wheels: hub (suspension travel) -> steer (yaw) -> spin (pitch). All children of the chassis.
  const wheels = []; const wm = buildWheel(D, M); tris += wm.tris * 4;
  const mounts = [[D.halfTrack, D.zf, true], [-D.halfTrack, D.zf, true], [D.halfTrack, D.zr, false], [-D.halfTrack, D.zr, false]];
  for (const [x, z, front] of mounts) { const hub = new THREE.Group(); hub.name = 'wheelHub'; hub.position.set(x, D.wheelR, z); const steer = new THREE.Group(); steer.name = 'wheelSteer'; const spin = wm.spin.clone(); const cal = wm.caliper.clone();
    if (x < 0) { spin.scale.x = -1; cal.scale.x = -1; } // mirror so the dished face points outward
    steer.add(spin); steer.add(cal); hub.add(steer); chassis.add(hub); wheels.push({ hub, steer, spin, front, x, z }); }
  // number roundels (door + hood)
  const ncv = document.createElement('canvas'); ncv.width = ncv.height = 256; const nc = ncv.getContext('2d'); nc.clearRect(0, 0, 256, 256); nc.fillStyle = '#' + new THREE.Color(livery.accent).getHexString(); nc.beginPath(); nc.arc(128, 128, 120, 0, Math.PI * 2); nc.fill(); nc.fillStyle = '#' + new THREE.Color(livery.color).getHexString(); nc.font = 'bold 150px "Arial Narrow", Arial, sans-serif'; nc.textAlign = 'center'; nc.textBaseline = 'middle'; nc.fillText(String(livery.num), 128, 138);
  const ntex = new THREE.CanvasTexture(ncv); ntex.colorSpace = THREE.SRGBColorSpace; ntex.anisotropy = 8;
  const nmat = register(new THREE.MeshPhysicalMaterial({ map: ntex, transparent: true, roughness: 0.35, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false, side: THREE.DoubleSide })); nmat.name = 'car-number-decal';
  const dg = new GB(); for (const sg of [1, -1]) { const zc = (D.doorF + D.doorR) / 2 + 0.02, yc2 = (D.ySill + yBelt(zc)) / 2 + 0.06, r = 0.2; const P = []; for (let i = 0; i <= 6; i++) { const row = []; for (let j = 0; j <= 6; j++) { const z = zc + (i / 6 - 0.5) * 2 * r * -sg, y = yc2 + (j / 6 - 0.5) * 2 * r; row.push([sg * (sideX(z, y) + 0.002), y, z]); } P.push(row); }
    const b = dg.count; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const p = P[i][j]; dg.vert(p[0], p[1], p[2], sg, 0.2, 0, i / 6, j / 6); } for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const a = b + i * 7 + j, c = a + 7; dg.idx.push(a, c, c + 1, a, c + 1, a + 1); } }
  const decals = new THREE.Mesh(dg.build({ color: false }), nmat); decals.renderOrder = 2; chassis.add(decals);
  const root = new THREE.Group(); root.name = 'car-' + model; root.add(chassis);
  const stats = { model, triangles: tris, materials: Object.values(M).length + 1, wheelsParentedToChassis: wheels.every(w => w.hub.parent === chassis), hasCockpit: true, steeringWheelNode: sw.name };
  root.userData = { design: D, stats }; chassis.traverse(o => { if (o.isMesh) { o.frustumCulled = false; const gg = o.geometry; const nt = (gg.index ? gg.index.count : gg.attributes.position.count) / 3; if (nt < 350) o.castShadow = false; /* small trim parts: no visible shadow, one draw less per cascade */ } });
  return { root, chassis, wheels, steeringWheel: sw, materials: M, cluster: { canvas: cv, tex: ctex }, design: D, stats, meshes };
}
