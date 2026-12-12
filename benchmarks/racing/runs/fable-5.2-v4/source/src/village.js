// Coastal village (Z3): street-facing rows built along the spline, a second depth layer on the slopes, a church landmark
// and a plaza. Every building is modeled in code: recessed windows with reveals/sills/shutters, doors, balconies, awnings,
// tiled roofs with overhangs and chimneys. Footprints are OBBs checked with SAT so no two buildings overlap.
import * as THREE from 'three';
import { GB } from './geo.js';
import { register, patch } from './materials.js';
import { clamp, lerp, mulberry32, wrap } from './util.js';

const PLASTERS = [['white_rough_plaster', 0xffffff], ['yellow_plaster', 0xffffff], ['painted_plaster_wall', 0xf2e6d2], ['worn_plaster_wall', 0xf5ead8], ['red_plaster_weathered', 0xf0d6c8], ['blue_plaster_weathered', 0xe8eef2], ['clay_plaster', 0xf4dcc0], ['plastered_stone_wall', 0xffffff]];
const AWN = [[0.72, 0.16, 0.12], [0.12, 0.3, 0.5], [0.16, 0.42, 0.26], [0.86, 0.62, 0.16]];
export function satOverlap(a, b, pad = 0) { // oriented boxes {x,z,hx,hz,yaw}
  const ax = [[Math.cos(a.yaw), -Math.sin(a.yaw)], [Math.sin(a.yaw), Math.cos(a.yaw)], [Math.cos(b.yaw), -Math.sin(b.yaw)], [Math.sin(b.yaw), Math.cos(b.yaw)]]; const dx = b.x - a.x, dz = b.z - a.z;
  for (const [ux, uz] of ax) { const proj = (o) => Math.abs((Math.cos(o.yaw) * ux - Math.sin(o.yaw) * uz)) * o.hx + Math.abs((Math.sin(o.yaw) * ux + Math.cos(o.yaw) * uz)) * o.hz; if (Math.abs(dx * ux + dz * uz) > proj(a) + proj(b) + pad) return false; } return true;
}
// local frame of a building: +X along the facade, +Y up, -Z towards the street (facade plane at z = 0), +Z into the block
function wallWithOpenings(gb, x0, x1, y0, y1, z, ops, flip = false) { // wall in the XY plane facing -Z (or +Z if flip); ops = [{x,y,w,h}] (x,y = lower-left), non-overlapping, arranged in rows
  const nz = flip ? 1 : -1; const q = (ax, ay, bx, by) => { if (bx - ax < 1e-3 || by - ay < 1e-3) return; const s = gb.uvScale; const u = (x) => x / s, v = (y) => y / s; const p = flip ? [[bx, ay], [ax, ay], [ax, by], [bx, by]] : [[ax, ay], [bx, ay], [bx, by], [ax, by]];
    const i = p.map(c => gb.vert(c[0], c[1], z, 0, 0, nz, u(c[0]), v(c[1]))); gb.idx.push(i[0], i[2], i[1], i[0], i[3], i[2]); };
  const rows = new Map(); for (const o of ops) { const k = o.y.toFixed(2) + ':' + o.h.toFixed(2); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(o); }
  const bands = [...rows.values()].sort((a, b) => a[0].y - b[0].y); let y = y0;
  for (const band of bands) { const by = band[0].y, bh = band[0].h; q(x0, y, x1, by); band.sort((a, b) => a.x - b.x); let x = x0; for (const o of band) { q(x, by, o.x, by + bh); x = o.x + o.w; } q(x, by, x1, by + bh); y = by + bh; }
  q(x0, y, x1, y1);
}
function reveal(gb, o, z, depth) { const { x, y, w, h } = o; const z1 = z + depth; // inner faces of the opening
  gb.quad([x, y, z], [x, y + h, z], [x, y + h, z1], [x, y, z1]); gb.quad([x + w, y, z1], [x + w, y + h, z1], [x + w, y + h, z], [x + w, y, z]); gb.quad([x, y + h, z], [x + w, y + h, z], [x + w, y + h, z1], [x, y + h, z1]); gb.quad([x, y, z1], [x + w, y, z1], [x + w, y, z], [x, y, z]); }
function gableRoof(K, w, d, y, rise, over = 0.4) { const g = K.roof; const x0 = -w / 2 - over, x1 = w / 2 + over, zf = -over, zb = d + over, zm = d / 2; const yr = y + rise, ye = y - over * rise / (d / 2);
  const slope = Math.hypot(d / 2 + over, rise + (y - ye)); const s = g.uvScale;
  g.quad([x0, ye, zf], [x0, yr, zm], [x1, yr, zm], [x1, ye, zf], [0, 0, slope / s, (x1 - x0) / s].length ? null : null); g.quad([x1, ye, zb], [x1, yr, zm], [x0, yr, zm], [x0, ye, zb]);
  // underside + fascia so the overhang has thickness
  K.wood.quad([x1, ye - 0.05, zf], [x1, yr - 0.05, zm], [x0, yr - 0.05, zm], [x0, ye - 0.05, zf]); K.wood.quad([x0, ye - 0.05, zb], [x0, yr - 0.05, zm], [x1, yr - 0.05, zm], [x1, ye - 0.05, zb]);
  K.wood.quad([x0, ye - 0.14, zf], [x0, ye, zf], [x1, ye, zf], [x1, ye - 0.14, zf]); K.wood.quad([x1, ye - 0.14, zb], [x1, ye, zb], [x0, ye, zb], [x0, ye - 0.14, zb]);
  g.box(0, yr + 0.03, zm, x1 - x0, 0.1, 0.28); // ridge cap
  return (wall) => { for (const sx of [-w / 2, w / 2]) { const a = wall.vert(sx, y, 0, Math.sign(sx), 0, 0, 0, y / wall.uvScale), b = wall.vert(sx, y, d, Math.sign(sx), 0, 0, d / wall.uvScale, y / wall.uvScale), c = wall.vert(sx, yr, zm, Math.sign(sx), 0, 0, zm / wall.uvScale, yr / wall.uvScale); sx < 0 ? wall.idx.push(a, c, b) : wall.idx.push(a, b, c); } };
}
function hipRoof(K, w, d, y, rise, over = 0.45) { const g = K.roof; const x0 = -w / 2 - over, x1 = w / 2 + over, zf = -over, zb = d + over; const ins = Math.min(w, d) / 2 + over; const ye = y - 0.12, yr = y + rise; const rx0 = x0 + ins, rx1 = x1 - ins, rz0 = zf + ins, rz1 = zb - ins;
  if (w >= d) { g.quad([x0, ye, zf], [rx0, yr, (zf + zb) / 2], [rx1, yr, (zf + zb) / 2], [x1, ye, zf]); g.quad([x1, ye, zb], [rx1, yr, (zf + zb) / 2], [rx0, yr, (zf + zb) / 2], [x0, ye, zb]); const tri = (a, b, c) => { const n = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c), new THREE.Vector3(...a))).normalize(); const i = [a, b, c].map(p => g.vert(p[0], p[1], p[2], n.x, n.y, n.z, p[2] / g.uvScale, p[1] / g.uvScale)); g.idx.push(i[0], i[1], i[2]); };
    tri([x0, ye, zb], [rx0, yr, (zf + zb) / 2], [x0, ye, zf]); tri([x1, ye, zf], [rx1, yr, (zf + zb) / 2], [x1, ye, zb]); }
  else { g.quad([x0, ye, zb], [(x0 + x1) / 2, yr, rz1], [(x0 + x1) / 2, yr, rz0], [x0, ye, zf]); g.quad([x1, ye, zf], [(x0 + x1) / 2, yr, rz0], [(x0 + x1) / 2, yr, rz1], [x1, ye, zb]); const tri = (a, b, c) => { const n = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c), new THREE.Vector3(...a))).normalize(); const i = [a, b, c].map(p => g.vert(p[0], p[1], p[2], n.x, n.y, n.z, p[0] / g.uvScale, p[1] / g.uvScale)); g.idx.push(i[0], i[1], i[2]); };
    tri([x0, ye, zf], [(x0 + x1) / 2, yr, rz0], [x1, ye, zf]); tri([x1, ye, zb], [(x0 + x1) / 2, yr, rz1], [x0, ye, zb]); }
  K.wood.box(0, ye - 0.06, (zf + zb) / 2, x1 - x0, 0.12, zb - zf, 't');
}
function windowUnit(K, o, z, rnd, { shutters = true, lit = false, door = false, shop = false } = {}) {
  const depth = 0.2; reveal(K.white, o, z, depth); const { x, y, w, h } = o;
  K.glass.color(lit ? 1 : 0, lit ? 0.5 + rnd() * 0.5 : 0, 0);
  if (door) { K.door.quad([x, y, z + depth], [x + w, y, z + depth], [x + w, y + h, z + depth], [x, y + h, z + depth], [0, 0, 1, 1]); K.stone.box(x + w / 2, y - 0.08, z - 0.22, w + 0.5, 0.17, 0.5); return; }
  K.glass.quad([x, y, z + depth], [x + w, y, z + depth], [x + w, y + h, z + depth], [x, y + h, z + depth], [0, 0, 1, 1]);
  const f = 0.05; const fr = K.white; // frame + mullions
  fr.box(x + w / 2, y + f / 2, z + depth - 0.03, w, f, 0.05); fr.box(x + w / 2, y + h - f / 2, z + depth - 0.03, w, f, 0.05); fr.box(x + f / 2, y + h / 2, z + depth - 0.03, f, h, 0.05); fr.box(x + w - f / 2, y + h / 2, z + depth - 0.03, f, h, 0.05);
  if (shop) { for (let k = 1; k < 3; k++) fr.box(x + w * k / 3, y + h / 2, z + depth - 0.03, 0.04, h, 0.04); return; }
  fr.box(x + w / 2, y + h / 2, z + depth - 0.03, 0.04, h, 0.04); fr.box(x + w / 2, y + h * 0.6, z + depth - 0.03, w, 0.035, 0.04);
  K.stone.box(x + w / 2, y - 0.045, z - 0.05, w + 0.24, 0.09, 0.22); // sill
  if (shutters) { const sw = w / 2 - 0.01; for (const sx of [x - sw / 2 - 0.02, x + w + sw / 2 + 0.02]) { K.shutter.push(); K.shutter.translate(sx, y + h / 2, z - 0.035); K.shutter.box(0, 0, 0, sw, h, 0.045, '', [0, 0]); K.shutter.pop(); } }
}
// build one house into the kit. Returns lamp anchor (local) or null.
function house(K, rnd, spec) {
  const { w, d, floors, type, plaster, night } = spec; const fh = type === 'cottage' ? 2.7 : 2.95; const wallH = floors * fh + (type === 'terrace' ? 0.9 : 0.25); const wall = K.plaster[plaster];
  const tint = 0.86 + rnd() * 0.14; wall.color(tint, tint, tint * (0.97 + rnd() * 0.03)); K.white.color(0.93, 0.92, 0.9);
  // plinth (extends below the floor to bury into sloping ground) + flat apron towards the sidewalk
  K.stone.box(0, -1.35, d / 2, w + 0.12, 3.3, d + 0.12, 'tb'); K.stone.box(0, 0.42, -0.04, w + 0.04, 0.5, 0.09, 'b'); K.stone.box(0, -0.02, -0.28, w, 0.1, 0.56, 'b');
  // openings grid
  const bays = Math.max(1, Math.floor(w / 2.35)); const bw = w / bays; const front = [], back = []; const doorBay = type === 'shop' ? -1 : Math.floor(rnd() * bays); const units = [];
  for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) {
    const cx = -w / 2 + bw * (b + 0.5); let o, kind = 'win';
    if (f === 0 && type === 'shop') { o = { x: cx - bw * 0.39, y: 0.35, w: bw * 0.78, h: 2.15 }; kind = b === Math.floor(bays / 2) ? 'door' : 'shop'; if (kind === 'door') o = { x: cx - 0.6, y: 0.02, w: 1.2, h: 2.4 }; }
    else if (f === 0 && b === doorBay) { o = { x: cx - 0.52, y: 0.02, w: 1.04, h: 2.2 }; kind = 'door'; }
    else if (f > 0 && type === 'balcony' && b === Math.floor(bays / 2)) { o = { x: cx - 0.6, y: f * fh + 0.02, w: 1.2, h: 2.2 }; kind = 'bdoor'; }
    else { const ww = Math.min(1.15, bw * 0.5), hh = f === 0 ? 1.35 : 1.5; o = { x: cx - ww / 2, y: f * fh + (f === 0 ? 1.0 : 0.82), w: ww, h: hh }; if (rnd() < 0.08 && f > 0) continue; }
    front.push(o); units.push([o, kind, f]);
  }
  // doors are taller than windows: split rows by exact y/h (handled by wallWithOpenings banding) — keep doors in their own bands by nudging
  const bandFix = (ops) => { const out = []; const byF = new Map(); for (const o of ops) { const f = Math.floor((o.y + 0.5) / fh); if (!byF.has(f)) byF.set(f, []); byF.get(f).push(o); } return byF; };
  const byF = bandFix(front); let y = 0;
  for (let f = 0; f < floors; f++) { const ops = byF.get(f) || []; const y1 = f === floors - 1 ? wallH : (f + 1) * fh; // each floor: split into columns so different-height openings are fine
    for (let b = 0; b < bays; b++) { const cx0 = -w / 2 + bw * b, cx1 = cx0 + bw; const o = ops.filter(q => q.x >= cx0 - 1e-3 && q.x + q.w <= cx1 + 1e-3); wallWithOpenings(wall, cx0, cx1, y, y1, 0, o); } y = y1; }
  for (const [o, kind, f] of units) { const lit = night && rnd() < 0.5; if (kind === 'door') windowUnit(K, o, 0, rnd, { door: true }); else if (kind === 'shop') windowUnit(K, o, 0, rnd, { shop: true, shutters: false, lit: rnd() < 0.8 }); else windowUnit(K, o, 0, rnd, { shutters: kind === 'win' && spec.shutters, lit });
    if (kind === 'bdoor') { const bx = o.x + o.w / 2, by = o.y - 0.06; K.stone.box(bx, by - 0.07, -0.42, 2.0, 0.14, 0.86); const m = K.metal; for (let k = 0; k <= 8; k++) m.box(bx - 0.96 + k * 0.24, by + 0.48, -0.82, 0.025, 0.95, 0.025); for (const sx of [-0.97, 0.97]) for (let k = 0; k < 3; k++) m.box(bx + sx, by + 0.48, -0.2 - k * 0.24, 0.025, 0.95, 0.025); m.box(bx, by + 0.96, -0.82, 1.98, 0.04, 0.05); for (const sx of [-0.97, 0.97]) m.box(bx + sx, by + 0.96, -0.42, 0.05, 0.04, 0.82); }
  }
  // sides + back (back gets simple windows)
  wall.quad([-w / 2, 0, d], [-w / 2, 0, 0], [-w / 2, wallH, 0], [-w / 2, wallH, d]); wall.quad([w / 2, 0, 0], [w / 2, 0, d], [w / 2, wallH, d], [w / 2, wallH, 0]);
  for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) { if (rnd() < 0.35) continue; const cx = -w / 2 + bw * (b + 0.5); back.push({ x: cx - 0.5, y: f * fh + 0.9, w: 1.0, h: 1.3 }); }
  { let yb = 0; const bf = bandFix(back); for (let f = 0; f < floors; f++) { const y1 = f === floors - 1 ? wallH : (f + 1) * fh; for (let b = 0; b < bays; b++) { const cx0 = -w / 2 + bw * b, cx1 = cx0 + bw; const o = (bf.get(f) || []).filter(q => q.x >= cx0 - 1e-3 && q.x + q.w <= cx1 + 1e-3); wallWithOpenings(wall, cx0, cx1, yb, y1, d, o, true); } yb = y1; }
    for (const o of back) { K.glass.color(night && rnd() < 0.45 ? 1 : 0, rnd(), 0); K.glass.quad([o.x + o.w, o.y, d - 0.12], [o.x, o.y, d - 0.12], [o.x, o.y + o.h, d - 0.12], [o.x + o.w, o.y + o.h, d - 0.12], [0, 0, 1, 1]); K.white.quad([o.x + o.w, o.y, d], [o.x + o.w, o.y, d - 0.12], [o.x + o.w, o.y + o.h, d - 0.12], [o.x + o.w, o.y + o.h, d]); K.white.quad([o.x, o.y, d - 0.12], [o.x, o.y, d], [o.x, o.y + o.h, d], [o.x, o.y + o.h, d - 0.12]); K.white.quad([o.x, o.y + o.h, d - 0.12], [o.x, o.y + o.h, d], [o.x + o.w, o.y + o.h, d], [o.x + o.w, o.y + o.h, d - 0.12]); K.stone.box(o.x + o.w / 2, o.y - 0.04, d + 0.04, o.w + 0.2, 0.08, 0.2); } }
  // roof per archetype
  let top = wallH;
  if (type === 'terrace') { K.stone.box(0, wallH - 0.92, d / 2, w - 0.5, 0.06, d - 0.5, 'b'); K.white.box(0, wallH + 0.04, 0, w + 0.1, 0.08, 0.34); K.white.box(0, wallH + 0.04, d, w + 0.1, 0.08, 0.34); K.white.box(-w / 2, wallH + 0.04, d / 2, 0.34, 0.08, d); K.white.box(w / 2, wallH + 0.04, d / 2, 0.34, 0.08, d);
    wall.quad([-w / 2 + 0.25, wallH - 0.9, 0.25], [w / 2 - 0.25, wallH - 0.9, 0.25], [w / 2 - 0.25, wallH, 0.25], [-w / 2 + 0.25, wallH, 0.25]); wall.quad([w / 2 - 0.25, wallH - 0.9, d - 0.25], [-w / 2 + 0.25, wallH - 0.9, d - 0.25], [-w / 2 + 0.25, wallH, d - 0.25], [w / 2 - 0.25, wallH, d - 0.25]); wall.quad([-w / 2 + 0.25, wallH - 0.9, d - 0.25], [-w / 2 + 0.25, wallH - 0.9, 0.25], [-w / 2 + 0.25, wallH, 0.25], [-w / 2 + 0.25, wallH, d - 0.25]); wall.quad([w / 2 - 0.25, wallH - 0.9, 0.25], [w / 2 - 0.25, wallH - 0.9, d - 0.25], [w / 2 - 0.25, wallH, d - 0.25], [w / 2 - 0.25, wallH, 0.25]);
    if (rnd() < 0.6) { K.metal.box(w * 0.2, wallH - 0.3, d * 0.6, 0.7, 1.2, 0.7); } top = wallH + 0.1; }
  else if (type === 'tower' || type === 'villa') { hipRoof(K, w, d, wallH, type === 'tower' ? 2.0 : 1.5); top = wallH + (type === 'tower' ? 2.0 : 1.5); }
  else if (type === 'cottage') { const g = K.roof; const over = 0.4; const y0 = wallH + 1.2, y1 = wallH - 0.1; g.quad([-w / 2 - over, y0, d + over], [-w / 2 - over, y1 - 0.2, -over], [w / 2 + over, y1 - 0.2, -over], [w / 2 + over, y0, d + over]); K.wood.quad([w / 2 + over, y0 - 0.06, d + over], [w / 2 + over, y1 - 0.26, -over], [-w / 2 - over, y1 - 0.26, -over], [-w / 2 - over, y0 - 0.06, d + over]);
    for (const sx of [-w / 2, w / 2]) { const a = wall.vert(sx, wallH, 0, Math.sign(sx), 0, 0, 0, 0), b = wall.vert(sx, wallH, d, Math.sign(sx), 0, 0, d / 2.5, 0), c = wall.vert(sx, wallH + 1.15, d, Math.sign(sx), 0, 0, d / 2.5, 0.5); sx < 0 ? wall.idx.push(a, c, b) : wall.idx.push(a, b, c); } wall.quad([w / 2, wallH, d], [-w / 2, wallH, d], [-w / 2, wallH + 1.15, d], [w / 2, wallH + 1.15, d]); top = y0; }
  else { const rise = d * 0.27; const gables = gableRoof(K, w, d, wallH, rise); gables(wall); top = wallH + rise; }
  if (type !== 'terrace' && rnd() < 0.75) { const cx = (rnd() - 0.5) * w * 0.6, cz = d * (0.3 + rnd() * 0.4); wall.box(cx, top - 0.3, cz, 0.6, 1.7, 0.6, 'b'); K.roof.box(cx, top + 0.6, cz, 0.78, 0.1, 0.78); }
  // awning for shops, flower boxes, wall lantern
  if (type === 'shop') { const c = AWN[Math.floor(rnd() * AWN.length)]; const g = K.fabric; const n = Math.max(4, Math.round(w / 0.5)); for (let k = 0; k < n; k++) { const a = -w / 2 + 0.2 + (w - 0.4) * k / n, b = -w / 2 + 0.2 + (w - 0.4) * (k + 1) / n; k % 2 ? g.color(0.92, 0.9, 0.84) : g.color(c[0], c[1], c[2]); g.quad([a, 2.42, -1.35], [b, 2.42, -1.35], [b, 2.92, -0.02], [a, 2.92, -0.02]); g.quad([a, 2.22, -1.35], [b, 2.22, -1.35], [b, 2.42, -1.35], [a, 2.42, -1.35]); g.quad([b, 2.42, -1.35], [a, 2.42, -1.35], [a, 2.92, -0.02], [b, 2.92, -0.02]); } for (const sx of [-w / 2 + 0.2, w / 2 - 0.2]) K.metal.box(sx, 2.45, -0.68, 0.03, 0.03, 1.36); }
  if (spec.flowers) for (const [o, kind, f] of units) if (kind === 'win' && f > 0 && rnd() < 0.5) { K.fabric.color(0.45, 0.2, 0.14); K.fabric.box(o.x + o.w / 2, o.y - 0.18, -0.2, o.w, 0.16, 0.2); K.fabric.color(0.75 + rnd() * 0.2, 0.15 + rnd() * 0.3, 0.2 + rnd() * 0.3); K.fabric.box(o.x + o.w / 2, o.y - 0.04, -0.2, o.w * 0.9, 0.14, 0.18, 'b'); }
  let lamp = null; if (spec.lamp) { const lx = (rnd() < 0.5 ? -1 : 1) * (w / 2 - 0.5); K.metal.box(lx, 3.55, -0.38, 0.04, 0.04, 0.76); K.metal.box(lx, 3.35, -0.2, 0.03, 0.4, 0.03); K.metal.box(lx, 3.42, -0.74, 0.2, 0.05, 0.2); K.lamp.box(lx, 3.25, -0.74, 0.17, 0.28, 0.17); K.metal.box(lx, 3.09, -0.74, 0.2, 0.04, 0.2); lamp = [lx, 3.25, -0.74]; }
  return { top, lamp, doorX: -w / 2 + bw * ((type === 'shop' ? Math.floor(bays / 2) : doorBay) + 0.5) };
}

export function buildVillage(W, S, assets, scene) {
  const T = W.T, H = W.H; const seed = (W.json.seed || 1) + 4242; const rnd = mulberry32(seed);
  const newKit = () => { const K = { plaster: PLASTERS.map(() => { const g = new GB(); g.uvScale = 2.6; return g; }), stone: new GB(), roof: new GB(), wood: new GB(), shutter: new GB(), glass: new GB(), metal: new GB(), fabric: new GB(), white: new GB(), lamp: new GB(), door: new GB(), cobble: new GB(), water: new GB() }; K.stone.uvScale = 1.6; K.roof.uvScale = 2.2; K.wood.uvScale = 1.5; K.shutter.uvScale = 1.2; K.white.uvScale = 2; K.cobble.uvScale = 2.4; return K; };
  const mats = { plaster: PLASTERS.map(([id, col]) => assets.pbr(id, { color: col, vertexColors: true })), stone: assets.pbr('stone_wall_04', {}), roof: assets.pbr('clay_roof_tiles_02', { side: THREE.DoubleSide }), wood: assets.pbr('weathered_planks', { color: 0x8a7a68, side: THREE.DoubleSide }), shutter: assets.pbr('wood_shutter', { color: 0x6f8f8a }), door: assets.pbr('rough_pine_door', { color: 0xb09a80 }),
    metal: assets.pbr('metal_plate', { color: 0x2a2c2e, metal: 0.8 }), fabric: assets.pbr('leather_white', { vertexColors: true, side: THREE.DoubleSide, repeat: 2 }), white: assets.pbr('white_rough_plaster', { color: 0xf4f1ea, vertexColors: false }), cobble: assets.pbr('cobblestone_floor_04', {}),
    water: register(Object.assign(new THREE.MeshStandardMaterial({ color: 0x2f6f78, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.85 }), { name: 'fountain-water' })) };
  // fabric_pattern_07 ships without a diffuse map: use its normal/roughness only with vertex colours
  
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a0f13, roughness: 0.22, metalness: 0.0, envMapIntensity: 0.22 }); glass.name = 'window-glass';
  patch(glass, 'litwin', sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aLit; varying vec3 vLit;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vLit = aLit;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLit; uniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.82, 0.55), vLit.g) * vLit.r * uNight * 2.6;'); }); mats.glass = register(glass);
  const lampM = new THREE.MeshStandardMaterial({ color: 0xfff2d8, roughness: 0.4, emissive: 0xffc070, emissiveIntensity: 0.15 }); lampM.name = 'lantern-glass'; mats.lamp = register(lampM); W.lampMaterial = lampM;
  const buildings = [], lamps = [], kits = new Map(); const TYPES = ['gable', 'balcony', 'shop', 'tower', 'cottage', 'terrace', 'villa']; const typeCount = {};
  const kitFor = (x, z) => { const k = Math.floor(x / 220) + ',' + Math.floor(z / 220); if (!kits.has(k)) kits.set(k, newKit()); return kits.get(k); };
  const edgeDist = (x, z) => { const n = T.nearest(x, z, 90); return n ? Math.abs(n.lat) - T.hw[n.i] : 1e3; };
  const tryPlace = (cx, cz, yaw, w, d, floorY, type, opts = {}) => {
    // footprint centre is at local (0, d/2); yaw maps local +Z to the "away from street" direction
    const sn = Math.sin(yaw), cs = Math.cos(yaw); const bx = cx + sn * d / 2, bz = cz + cs * d / 2; const box = { x: bx, z: bz, hx: w / 2 + 0.06, hz: d / 2 + 0.06, yaw: -yaw };
    for (const b of buildings) if (Math.hypot(b.x - bx, b.z - bz) < 40 && satOverlap(box, b, 0.05)) return null;
    // exclusion: every footprint corner + edge midpoints >= 3 m from the asphalt edge
    for (const [lx, lz] of [[-w / 2, 0], [0, 0], [w / 2, 0], [-w / 2, d], [w / 2, d], [-w / 2, d / 2], [w / 2, d / 2]]) { const px = cx + cs * lx + sn * lz, pz = cz - sn * lx + cs * lz; if (edgeDist(px, pz) < 3.0) return null; }
    if (Math.hypot(bx - T.plaza.x, bz - T.plaza.z) < T.plaza.r + Math.hypot(w, d) / 2 && !opts.plazaOk) return null;
    const K = kitFor(bx, bz); const all = [...K.plaster, K.stone, K.roof, K.wood, K.shutter, K.glass, K.metal, K.fabric, K.white, K.lamp, K.door];
    for (const g of all) { g.push(); g.translate(cx, floorY, cz); g.rotY(yaw); }
    const r2 = mulberry32(seed + buildings.length * 7919); const floors = opts.floors || { gable: 2, balcony: 3, shop: 2, tower: 4, cottage: 1, terrace: 2 + (r2() < 0.4 ? 1 : 0), villa: 2 }[type];
    const res = house(K, r2, { w, d, floors, type, plaster: opts.plaster !== undefined ? opts.plaster : Math.floor(r2() * PLASTERS.length), shutters: r2() < 0.75, flowers: r2() < 0.5, lamp: !!opts.lamp, night: true });
    for (const g of all) g.pop();
    if (res.lamp) { const lx = res.lamp[0], lz = res.lamp[2]; lamps.push({ x: cx + cs * lx + sn * lz, y: floorY + res.lamp[1], z: cz - sn * lx + cs * lz }); }
    const b = Object.assign(box, { type, w, d, floorY, top: floorY + res.top, cx, cz, door: { x: cx + cs * res.doorX, y: floorY, z: cz - sn * res.doorX } }); buildings.push(b); typeCount[type] = (typeCount[type] || 0) + 1;
    S.collider({ box: true, x: bx, z: bz, hx: w / 2, hz: d / 2, yaw: -yaw, top: floorY + res.top, kind: 'building' }); S.objects.push({ kind: 'building:' + type, x: bx, z: bz, y: floorY, r: Math.hypot(w, d) / 2, building: true, hx: w / 2, hz: d / 2, yaw: -yaw, minGround: 0 });
    return b;
  };
  // ---- layer 1: street rows on both sides of the village core
  const [v0, v1] = T.villageRange; const P = T.plaza; let rowUnits = 0; const gaps = [];
  for (const side of [0, 1]) { const sg = side ? 1 : -1; let s = v0 * T.ds + 2; let prev = null; let n = 0;
    while (s < v1 * T.ds - 6) {
      const inPlaza = side === P.side && s > (P.from - 2) * T.ds - 1 && s < (P.to + 2) * T.ds + 1; if (inPlaza) { s += 2; prev = null; continue; }
      const r = mulberry32(seed + Math.round(s * 13) + side * 7); const type = ['gable', 'balcony', 'shop', 'gable', 'terrace', 'tower', 'cottage', 'shop', 'balcony'][Math.floor(r() * 9)]; let w = { gable: 6.4, balcony: 5.4, shop: 7.4, tower: 5.2, cottage: 6.2, terrace: 6.8 }[type] + r() * 1.6; let d = 8 + r() * 2.5;
      let placed = null;
      for (let attempt = 0; attempt < 5 && !placed; attempt++) { const fi = (s + w / 2) / T.ds; const i = wrap(Math.round(fi), T.N); const curv = T.curv[i]; const outside = curv * sg < 0; const off = T.hw[i] + 3.08 + (outside ? w * w * Math.abs(curv) / 8 + 0.06 : 0);
        const p = T.pos(fi, sg * off); const ax = T.rx[i] * sg, az = T.rz[i] * sg; const yaw = Math.atan2(ax, az); const floorY = T.at(T.y, fi) + sg * (T.hw[i] + 2.6) * Math.tan(T.at(T.bank, fi)) + 0.14;
        placed = tryPlace(p.x, p.z, yaw, w, d, floorY, type, { lamp: n % 2 === 0 }); if (!placed) { d = Math.max(5.2, d * 0.85); if (attempt >= 2) w = Math.max(4.4, w * 0.9); } }
      if (placed) { rowUnits++; n++; if (prev) gaps.push([prev, placed, sg]); prev = placed; s += w + (r() < 0.14 ? 1.6 + r() * 1.4 : 0.0); } else { s += 1.2; }
    } }
  // garden walls closing the gaps between neighbouring facades (so the street wall is continuous)
  { const K0 = () => kitFor(0, 0); for (const [a, b, sg] of gaps) { const corner = (q, sx) => { const yaw = -q.yaw; const cs = Math.cos(yaw), sn = Math.sin(yaw); return [q.cx + cs * sx * q.w / 2, q.cz - sn * sx * q.w / 2]; };
      // facing corners: the pair with the smallest distance
      let best = null; for (const sa of [-1, 1]) for (const sb of [-1, 1]) { const pa = corner(a, sa), pb = corner(b, sb); const dd = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]); if (!best || dd < best[0]) best = [dd, pa, pb]; }
      const [dd, pa, pb] = best; if (dd < 0.25 || dd > 7) continue; const K = kitFor((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2); const g = K.stone; const y = Math.min(a.floorY, b.floorY); const mx = (pa[0] + pb[0]) / 2, mz = (pa[1] + pb[1]) / 2; const yaw = Math.atan2(pb[0] - pa[0], pb[1] - pa[1]);
      g.push(); g.translate(mx, y, mz); g.rotY(yaw); g.box(0, 0.6, 0, 0.36, 4.2, dd + 0.05, 'b'); g.pop(); K.roof.push(); K.roof.translate(mx, y, mz); K.roof.rotY(yaw); K.roof.box(0, 2.76, 0, 0.5, 0.1, dd + 0.1); K.roof.pop(); } }
  // ---- plaza: paving, fountain, benches, church landmark at the back
  const KP = kitFor(P.x, P.z); const pi = P.i; const ax = T.rx[pi] * P.sg, az = T.rz[pi] * P.sg; // away-from-road direction
  { const g = KP.cobble; const c = g.vert(P.x, P.y, P.z, 0, 1, 0, P.x / g.uvScale, P.z / g.uvScale); const b = g.count; const N = 48; for (let k = 0; k <= N; k++) { const a = k / N * Math.PI * 2; const rr = P.r - 0.4; const x = P.x + Math.cos(a) * rr, z = P.z + Math.sin(a) * rr; g.vert(x, P.y, z, 0, 1, 0, x / g.uvScale, z / g.uvScale); } for (let k = 0; k < N; k++) g.idx.push(c, b + k + 1, b + k);
    // skirt down into the terrain so the edge never floats
    for (let k = 0; k < N; k++) { const a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2; const rr = P.r - 0.4; KP.stone.quad([P.x + Math.cos(a0) * rr, P.y - 1.2, P.z + Math.sin(a0) * rr], [P.x + Math.cos(a0) * rr, P.y, P.z + Math.sin(a0) * rr], [P.x + Math.cos(a1) * rr, P.y, P.z + Math.sin(a1) * rr], [P.x + Math.cos(a1) * rr, P.y - 1.2, P.z + Math.sin(a1) * rr]); }
    const st = KP.stone; st.push(); st.translate(P.x, P.y, P.z); st.cyl(0, 0, 0, 0.55, 3.1, 3.1, 24, false); st.cyl(0, 0, 0.0, 0.55, 2.75, 2.75, 24, false); for (let k = 0; k < 24; k++) { const a0 = k / 24 * 6.2832, a1 = (k + 1) / 24 * 6.2832; st.quad([Math.cos(a0) * 2.75, 0.55, Math.sin(a0) * 2.75], [Math.cos(a0) * 3.1, 0.55, Math.sin(a0) * 3.1], [Math.cos(a1) * 3.1, 0.55, Math.sin(a1) * 3.1], [Math.cos(a1) * 2.75, 0.55, Math.sin(a1) * 2.75]); }
    st.cyl(0, 0, 0, 1.5, 0.32, 0.26, 10, false); st.cyl(0, 0, 1.5, 1.62, 1.05, 1.15, 16, true); st.cyl(0, 0, 1.62, 2.3, 0.16, 0.12, 8, false); st.cyl(0, 0, 2.3, 2.38, 0.5, 0.55, 12, true); st.pop();
    KP.water.push(); KP.water.translate(P.x, P.y, P.z); KP.water.disc(0, 0.42, 0, 2.75, 24, 1); KP.water.disc(0, 1.6, 0, 1.0, 16, 1); KP.water.pop(); S.collider({ x: P.x, z: P.z, r: 3.1, top: P.y + 2.4, kind: 'fountain' }); S.objects.push({ kind: 'fountain', x: P.x, z: P.z, y: P.y, r: 3.1 });
    // benches + planters around the fountain
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3; const x = P.x + Math.cos(a) * 8.5, z = P.z + Math.sin(a) * 8.5; if (edgeDist(x, z) < 3.6) continue; const w2 = KP.wood, m = KP.metal; for (const g2 of [w2, m, KP.stone]) { g2.push(); g2.translate(x, P.y, z); g2.rotY(-a + Math.PI / 2); }
      w2.box(0, 0.45, 0, 1.7, 0.06, 0.45); w2.box(0, 0.78, -0.22, 1.7, 0.34, 0.05); m.box(-0.75, 0.22, 0, 0.06, 0.45, 0.42); m.box(0.75, 0.22, 0, 0.06, 0.45, 0.42); for (const g2 of [w2, m, KP.stone]) g2.pop(); S.collider({ x, z, r: 0.8, top: P.y + 1, kind: 'bench' }); S.objects.push({ kind: 'bench', x, z, y: P.y, r: 0.8 }); }
  }
  // church: nave + bell tower, facing the plaza/street
  { const off = T.hw[pi] + 3.4 + P.r * 2 + 9; const cx = T.x[pi] + ax * off, cz = T.z[pi] + az * off; const yaw = Math.atan2(ax, az); const fy = P.y; const K = kitFor(cx, cz); const all = [...K.plaster, K.stone, K.roof, K.wood, K.glass, K.metal, K.white, K.door, K.lamp, K.shutter, K.fabric];
    const w = 11, d = 19, hN = 9.5; const sn = Math.sin(yaw), cs = Math.cos(yaw); const box = { x: cx + sn * d / 2, z: cz + cs * d / 2, hx: w / 2 + 3.2, hz: d / 2 + 0.3, yaw: -yaw }; let ok = true; for (const b of buildings) if (satOverlap(box, b, 0.2)) ok = false;
    if (ok) { for (const g of all) { g.push(); g.translate(cx, fy, cz); g.rotY(yaw); } const wall = K.plaster[0]; wall.color(0.97, 0.96, 0.93);
      K.stone.box(0, -1.4, d / 2, w + 0.4, 3.4, d + 0.4, 'tb'); for (let k = 0; k < 4; k++) K.stone.box(0, 0.05 + k * 0.0 - k * 0.16 + 0.32, -0.6 - k * 0.38, 5.2 + k * 0.5, 0.16, 0.5);
      const door = { x: -1.25, y: 0.5, w: 2.5, h: 4.0 }; wallWithOpenings(wall, -w / 2, w / 2, 0, hN, 0, [door]); reveal(K.white, door, 0, 0.35); K.door.quad([door.x, door.y, 0.35], [door.x + door.w, door.y, 0.35], [door.x + door.w, door.y + door.h, 0.35], [door.x, door.y + door.h, 0.35], [0, 0, 2, 1]);
      K.glass.color(1, 0.7, 0); K.glass.push(); K.glass.translate(0, 6.9, -0.02); K.glass.rotX(-Math.PI / 2); K.glass.disc(0, 0, 0, 1.15, 20, 1); K.glass.pop(); K.white.push(); K.white.translate(0, 6.9, -0.04); K.white.rotX(-Math.PI / 2); for (let k = 0; k < 20; k++) { const a0 = k / 20 * 6.2832, a1 = (k + 1) / 20 * 6.2832; K.white.quad([Math.cos(a0) * 1.15, 0, Math.sin(a0) * 1.15], [Math.cos(a1) * 1.15, 0, Math.sin(a1) * 1.15], [Math.cos(a1) * 1.4, 0, Math.sin(a1) * 1.4], [Math.cos(a0) * 1.4, 0, Math.sin(a0) * 1.4]); } K.white.pop();
      const sideOps = []; for (let k = 0; k < 4; k++) sideOps.push({ x: 2.4 + k * 4.2, y: 4.2, w: 1.1, h: 3.2 });
      for (const sx of [-1, 1]) { const g = wall; g.push(); g.translate(sx * w / 2, 0, sx > 0 ? 0 : d); g.rotY(sx > 0 ? -Math.PI / 2 : Math.PI / 2); wallWithOpenings(g, 0, d, 0, hN, 0, sideOps); g.pop(); for (const o of sideOps) { for (const gg of [K.glass, K.white]) { gg.push(); gg.translate(sx * w / 2, 0, sx > 0 ? 0 : d); gg.rotY(sx > 0 ? -Math.PI / 2 : Math.PI / 2); } K.glass.color(1, 0.3, 0); K.glass.quad([o.x, o.y, 0.3], [o.x + o.w, o.y, 0.3], [o.x + o.w, o.y + o.h, 0.3], [o.x, o.y + o.h, 0.3], [0, 0, 1, 1]); reveal(K.white, o, 0, 0.3); for (const gg of [K.glass, K.white]) gg.pop(); } }
      wall.quad([w / 2, 0, d], [-w / 2, 0, d], [-w / 2, hN, d], [w / 2, hN, d]); { const g = K.roof, ov = 0.5, rise = 3.6; const yr = hN + rise, ye = hN - 0.15; g.quad([-w / 2 - ov, ye, d + ov], [0, yr, d + ov], [0, yr, -ov], [-w / 2 - ov, ye, -ov]); g.quad([w / 2 + ov, ye, -ov], [0, yr, -ov], [0, yr, d + ov], [w / 2 + ov, ye, d + ov]);
        K.wood.quad([-w / 2 - ov, ye - 0.06, -ov], [0, yr - 0.06, -ov], [0, yr - 0.06, d + ov], [-w / 2 - ov, ye - 0.06, d + ov]); K.wood.quad([w / 2 + ov, ye - 0.06, d + ov], [0, yr - 0.06, d + ov], [0, yr - 0.06, -ov], [w / 2 + ov, ye - 0.06, -ov]); g.box(0, yr + 0.03, d / 2, 0.3, 0.1, d + 2 * ov);
        for (const zz of [0, d]) { const a = wall.vert(-w / 2, hN, zz, 0, 0, zz ? 1 : -1, 0, 0), b = wall.vert(w / 2, hN, zz, 0, 0, zz ? 1 : -1, 4, 0), c = wall.vert(0, yr - 0.1, zz, 0, 0, zz ? 1 : -1, 2, 1.4); zz ? wall.idx.push(a, b, c) : wall.idx.push(a, c, b); }
        K.metal.box(0, yr + 0.9, 0.1, 0.08, 1.7, 0.08); K.metal.box(0, yr + 1.25, 0.1, 0.8, 0.08, 0.08); }
      // bell tower on the left front corner
      const tw = 4.4, tH = 19, tx = -w / 2 - tw / 2 + 0.6, tz = tw / 2 + 0.5; K.stone.box(tx, -1.4, tz, tw + 0.3, 3.4, tw + 0.3, 'tb');
      const belfry = [{ x: -0.8, y: 14.2, w: 1.6, h: 3.0 }]; for (let k = 0; k < 4; k++) { wall.push(); wall.translate(tx, 0, tz); wall.rotY(k * Math.PI / 2); wall.translate(0, 0, -tw / 2); wallWithOpenings(wall, -tw / 2, tw / 2, 0, tH, 0, belfry); wall.pop(); K.white.push(); K.white.translate(tx, 0, tz); K.white.rotY(k * Math.PI / 2); K.white.translate(0, 0, -tw / 2); reveal(K.white, belfry[0], 0, 0.5); K.white.box(0, tH + 0.12, -0.1, tw + 0.5, 0.24, 0.3); K.white.box(0, 13.4, -0.06, tw + 0.3, 0.2, 0.2); K.white.pop(); }
      K.metal.box(tx, 15.6, tz, 0.12, 0.12, tw - 1); K.metal.push(); K.metal.translate(tx, 0, tz); K.metal.cyl(0, 0, 14.6, 15.5, 0.55, 0.3, 10, true); K.metal.pop(); wall.box(tx, 13.9, tz, tw - 1, 0.3, tw - 1);
      { const g = K.roof; const y0 = tH + 0.24, y1 = tH + 4.2, h2 = tw / 2 + 0.35; const P4 = [[-h2, -h2], [h2, -h2], [h2, h2], [-h2, h2]]; for (let k = 0; k < 4; k++) { const a = P4[k], b = P4[(k + 1) % 4]; const A = [tx + a[0], y0, tz + a[1]], B = [tx + b[0], y0, tz + b[1]], C = [tx, y1, tz]; const n = new THREE.Vector3().subVectors(new THREE.Vector3(...C), new THREE.Vector3(...A)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...B), new THREE.Vector3(...A))).normalize(); const i = [A, B, C].map((p, q) => g.vert(p[0], p[1], p[2], n.x, n.y, n.z, q === 2 ? 1 : q * 2, q === 2 ? 2 : 0)); g.idx.push(i[0], i[2], i[1]); } K.metal.box(tx, y1 + 0.6, tz, 0.07, 1.3, 0.07); K.metal.box(tx, y1 + 0.85, tz, 0.6, 0.07, 0.07); }
      for (const g of all) g.pop();
      const b = Object.assign(box, { type: 'church', w: w + 6, d, floorY: fy, top: fy + 23, cx, cz }); buildings.push(b); typeCount.church = 1; S.collider({ box: true, x: box.x, z: box.z, hx: box.hx, hz: box.hz, yaw: -yaw, top: fy + 23, kind: 'church' }); S.objects.push({ kind: 'building:church', x: box.x, z: box.z, y: fy, r: 12, building: true, hx: box.hx, hz: box.hz, yaw: -yaw }); W.landmark = { x: tx * cs + tz * sn + cx, z: -tx * sn + tz * cs + cz, y: fy + 15, type: 'church' };
      lamps.push({ x: cx - sn * 1.2, y: fy + 5.2, z: cz - cs * 1.2 }); }
  }
  // plaza frontage: houses around the square (second layer seen across the open space)
  for (let k = 0; k < 9; k++) { const a = Math.atan2(az, ax) + (k - 4) * 0.42 + Math.PI * 0; const ang = Math.atan2(az, ax) + (k < 4 ? -1 : 1) * (0.62 + (k % 4) * 0.36); const rr = P.r + 8.5; const x = P.x + Math.cos(ang) * rr, z = P.z + Math.sin(ang) * rr; const yaw = Math.atan2(Math.cos(ang), Math.sin(ang)); const r = mulberry32(seed + k * 31); tryPlace(x, z, yaw, 6.5 + r() * 2, 8, P.y, ['shop', 'balcony', 'gable', 'terrace'][k % 4], { plazaOk: true, lamp: true }); }
  // ---- layer 2 + outskirts: detached houses on the slopes behind the rows and along the rest of Z3
  const R3 = T.zoneRanges[2]; let layer2 = 0;
  for (let i = R3.from + 20; i < R3.to - 10; i += Math.round(11 / T.ds)) for (const side of [0, 1]) { const sg = side ? 1 : -1; const r = mulberry32(seed + i * 17 + side * 3); const core = T.village[i]; if (r() < (core ? 0.3 : 0.6)) continue;
    for (const ring of core ? [0, 1] : [0]) { const off = T.hw[i] + (core ? 17 + ring * 13 + r() * 5 : 7.5 + r() * 16); const p = T.pos(i, sg * off); const gy = H.heightAt(p.x, p.z); if (gy < 3 || H.normalAt(p.x, p.z).y < 0.86) continue; const yaw = Math.atan2(-T.rx[i] * sg, -T.rz[i] * sg) + (r() - 0.5) * 0.5 + Math.PI; const type = ['villa', 'gable', 'cottage', 'tower', 'villa', 'terrace'][Math.floor(r() * 6)]; const w = 7 + r() * 3, d = 7 + r() * 2.5;
      // ground the floor on the highest terrain point of the footprint (plinth buries the rest)
      let mx = -1e9; const sn = Math.sin(yaw), cs = Math.cos(yaw); for (const [lx, lz] of [[-w / 2, 0], [w / 2, 0], [-w / 2, d], [w / 2, d], [0, d / 2]]) mx = Math.max(mx, H.heightAt(p.x + cs * lx + sn * lz, p.z - sn * lx + cs * lz)); let mn = 1e9; for (const [lx, lz] of [[-w / 2, 0], [w / 2, 0], [-w / 2, d], [w / 2, d]]) mn = Math.min(mn, H.heightAt(p.x + cs * lx + sn * lz, p.z - sn * lx + cs * lz)); if (mx - mn > 2.4) continue;
      if (tryPlace(p.x, p.z, yaw, w, d, mx + 0.12, type, {})) layer2++; } }
  // ---- build meshes
  const group = new THREE.Group(); group.name = 'village'; let tris = 0;
  for (const K of kits.values()) { const add = (gb, mat, opt = {}) => { if (!gb.count) return; const geo = gb.build({ color: !!opt.color }); if (opt.lit) { geo.setAttribute('aLit', geo.getAttribute('color')); geo.deleteAttribute('color'); } const m = new THREE.Mesh(geo, mat); m.castShadow = opt.cast !== false; m.receiveShadow = true; group.add(m); tris += gb.triangles; };
    K.plaster.forEach((g, k) => add(g, mats.plaster[k], { color: true })); add(K.stone, mats.stone); add(K.roof, mats.roof); add(K.wood, mats.wood); add(K.shutter, mats.shutter); add(K.door, mats.door); add(K.metal, mats.metal); add(K.white, mats.white); add(K.cobble, mats.cobble, { cast: false }); add(K.water, mats.water, { cast: false }); add(K.lamp, mats.lamp, { cast: false });
    if (K.glass.count) { const geo = K.glass.build({ color: true }); geo.setAttribute('aLit', geo.getAttribute('color')); geo.deleteAttribute('color'); const m = new THREE.Mesh(geo, mats.glass); m.castShadow = false; m.receiveShadow = true; group.add(m); tris += K.glass.triangles; }
    if (K.fabric.count) { const m = new THREE.Mesh(K.fabric.build({ color: true }), mats.fabric); m.castShadow = true; m.receiveShadow = true; group.add(m); tris += K.fabric.triangles; } }
  scene.add(group);
  const stats = { units: buildings.length, streetRowUnits: rowUnits, secondLayerUnits: layer2, archetypes: Object.keys(typeCount).filter(k => k !== 'church'), typeCount, triangles: Math.round(tris), streetLength: Math.round((v1 - v0) * T.ds), wallLamps: lamps.length, landmark: W.landmark ? 'church with bell tower' : null };
  return { group, buildings, lamps, stats };
}
