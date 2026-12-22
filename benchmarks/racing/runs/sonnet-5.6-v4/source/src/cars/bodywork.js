// Exterior of one car: the lofted panels, glazing and cabin lining, then every
// bolted-on part. Built once per design and shared by all cars of that model.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { lerp } from '../core/math.js';
import { RING_DIVISIONS } from './designs.js';
import { Loft, Shell, cap, patch, seam, skin } from './loft.js';
import { Bucket, at, box, cyl, plate, profile, rod, slab } from './parts.js';

const TINT = { paint: 0xffffff, mirror: 0xffffff, glass: 0xffffff, lens: 0xffffff, matte: 0x0a0a0b, gloss: 0x0c0d0f, cabin: 0x55585f, chrome: 0xffffff, lamp: 0xffffff };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const AXIS_Z = [Math.PI / 2, 0, 0];

export function makeLoft(design) {
  return new Loft(design);
}

function classifier(design, loft) {
  const g = design.glass;
  const inWell = (z) => design.wells.some((w) => Math.abs(z - w.z) < w.r);
  return (z, j, t, z0, z1, t0, t1) => {
    if (inWell(z0) !== inWell(z1)) {
      const zi = inWell(z0) ? z0 : z1;
      if (loft.cut(zi, t0) || loft.cut(zi, t1)) return 'matte';
    }
    if (j === 0) return 'matte';
    if (j <= 2 && inWell(z)) return 'matte';
    if (j === 1) return 'gloss';
    if ((j === 7 || j === 8) && z > g.side.front && z < g.side.rear(t)) return z > g.bPillar[0] && z < g.bPillar[1] ? 'gloss' : 'glass';
    const screen = z > g.windshield[0] && z < g.windshield[1];
    if (j === 10 && (screen || (z > g.rear[0] && z < g.rear[1]))) return 'glass';
    if (j === 9 && screen) return 'gloss';
    return 'paint';
  };
}

/** Panel gaps, rubber seals and vents drawn on the loft surface. */
function surfaceDetails(loft, shell, design) {
  const gap = (knots, width = 0.0075) => seam(loft, shell, 'matte', knots, { width, offset: 0.003 });
  const seal = (knots, width = 0.022) => seam(loft, shell, 'gloss', knots, { width, offset: 0.0045 });
  const d = design.doorLines;
  gap([[d.front, d.bottom], [d.front, d.top]]);
  gap([[d.rear, d.bottom], [d.rear, d.top]]);
  gap([[d.front, d.bottom], [d.rear, d.bottom]]);
  const h = design.hood;
  gap([[h.front, h.t], [h.rear, h.t]]);
  gap([[h.front, h.t], [h.front, 11]]);
  gap([[h.rear, h.t], [h.rear, 11]]);
  for (const z of design.bumpers) gap([[z, 2.2], [z, 5.9]]);
  if (design.deck) {
    const k = design.deck;
    gap([[k.z0, k.t], [k.z1, k.t]]);
    gap([[k.z1, k.t], [k.z1, 11]]);
  }

  const g = design.glass;
  const s = g.side;
  seal([[s.front, 7.03], [s.rear(7), 7.03]]);
  seal([[s.front + 0.04, 8.99], [s.rear(9), 8.99]], 0.03);
  seal([[s.rear(7), 7.02], [s.rear(8), 8], [s.rear(9), 9]], 0.06);
  seal([[s.front, 7.02], [s.front, 9]], 0.035);
  seal([[g.windshield[0], 9.05], [g.windshield[0], 11]], 0.04);
  seal([[g.windshield[1], 9.05], [g.windshield[1], 11]], 0.03);
  seal([[g.rear[0], 10], [g.rear[0], 11]], 0.035);
  seal([[g.rear[1], 10], [g.rear[1], 11]], 0.035);
  seal([[g.rear[0], 10], [g.rear[1], 10]], 0.03);

  // wipers parked on the screen
  seam(loft, shell, 'matte', [[g.windshield[0] + 0.035, 10.08], [g.windshield[0] + 0.13, 10.94]], { width: 0.018, offset: 0.016 });

  for (const v of design.vents) {
    const shape = (u, w) => [u + v.slant * (w - 0.5), w];
    patch(loft, shell, 'matte', { z0: v.z0, z1: v.z1, t0: v.t0, t1: v.t1, offset: 0.0045, shape });
    // a raised rim around each opening catches the light and sets it into the body
    const corner = (u, w) => [lerp(v.z0, v.z1, u + v.slant * (w - 0.5)), lerp(v.t0, v.t1, w)];
    seam(loft, shell, 'gloss', [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1), corner(0, 0)], { width: 0.022, offset: 0.008 });
    for (let k = 1; k <= 3; k++) {
      const t = lerp(v.t0, v.t1, k / 4), lean = v.slant * (k / 4 - 0.5) * (v.z1 - v.z0);
      seam(loft, shell, 'gloss', [[v.z0 + lean + 0.015, t], [v.z1 + lean - 0.015, t]], { width: 0.014, offset: 0.012 });
    }
  }
  const louvre = design.deckSlats;
  if (louvre) {
    for (let k = 0; k < louvre.count; k++) {
      const z = lerp(louvre.z0, louvre.z1, k / (louvre.count - 1));
      seam(loft, shell, 'matte', [[z, louvre.t0], [z, louvre.t1]], { width: 0.042, offset: 0.006 });
    }
  }
}

function headlamps(loft, shell, bucket, design) {
  const h = design.headlamp;
  const taper = (u, v) => [u, 0.5 + (v - 0.5) * (1 - h.taper * u)];
  patch(loft, shell, 'gloss', { z0: h.z0, z1: h.z1, t0: h.t0, t1: h.t1, offset: 0.0055, shape: taper, nz: 12, nt: 10 });
  // polished reflector bowl behind the projectors, a clear cover over the whole unit
  const inset = (u, v) => taper(lerp(0.14, 0.82, u), lerp(0.16, 0.84, v));
  patch(loft, shell, 'chrome', { z0: h.z0, z1: h.z1, t0: h.t0, t1: h.t1, offset: 0.0068, shape: inset, nz: 10, nt: 8 });
  patch(loft, shell, 'lens', { z0: h.z0, z1: h.z1, t0: h.t0, t1: h.t1, offset: 0.024, shape: taper, nz: 12, nt: 10 });
  const mid = (h.t0 + h.t1) / 2, half = (h.t1 - h.t0) / 2;
  const tAt = (u, v) => mid + half * (v * 2 - 1) * (1 - h.taper * u);
  const zAt = (u) => lerp(h.z0, h.z1, u);
  // daytime running light: a blade along the inner and lower edges
  seam(loft, shell, 'lamp', [[zAt(0.06), tAt(0.06, 0.9)], [zAt(0.45), tAt(0.45, 0.9)], [zAt(0.94), tAt(0.94, 0.72)]], { width: 0.016, offset: 0.012 });
  seam(loft, shell, 'lamp', [[zAt(0.06), tAt(0.06, 0.9)], [zAt(0.05), tAt(0.05, 0.12)], [zAt(0.4), tAt(0.4, 0.08)]], { width: 0.012, offset: 0.012 });
  const p = V(), n = V();
  loft.projectors = []; // where the light comes out, for the glare
  for (const side of [1, -1]) {
    for (const [u, v, r] of [[0.3, 0.45, 0.034], [0.62, 0.52, 0.027]]) {
      loft.point(zAt(u), tAt(u, v), side, p);
      loft.normal(zAt(u), tAt(u, v), side, n);
      if (r > 0.03) loft.projectors.push(p.clone().addScaledVector(n, 0.03));
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n);
      const ring = new THREE.TorusGeometry(r, 0.007, 8, 24).rotateX(Math.PI / 2).applyQuaternion(q).translate(p.x + n.x * 0.012, p.y + n.y * 0.012, p.z + n.z * 0.012);
      bucket.add('chrome', ring);
      const dome = new THREE.SphereGeometry(r * 0.86, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1).applyQuaternion(q).translate(p.x + n.x * 0.008, p.y + n.y * 0.008, p.z + n.z * 0.008);
      bucket.add('lamp', dome);
    }
  }
}

/** Raised lip around each wheel arch. */
function arches(loft, bucket, design) {
  const flare = design.flare;
  const material = flare.paint ? 'paint' : 'gloss';
  for (const w of design.wells) {
    const path = [];
    for (let y = 0.2; y < w.y - 0.01; y += 0.035) path.push({ z: w.z - w.r, y, nz: -1, ny: 0 });
    for (let a = 180; a >= 0; a -= 6) {
      const r = (a * Math.PI) / 180;
      path.push({ z: w.z + Math.cos(r) * w.r, y: w.y + Math.sin(r) * w.r, nz: Math.cos(r), ny: Math.sin(r) });
    }
    for (let y = w.y - 0.02; y > 0.19; y -= 0.035) path.push({ z: w.z + w.r, y, nz: 1, ny: 0 });
    const surfaceX = (z, y) => loft.xy(z, loft.tAtHeight(z, y))[0];
    for (const side of [1, -1]) {
      const pos = [], index = [];
      for (const q of path) {
        const oz = q.z + q.nz * flare.width, oy = q.y + q.ny * flare.width;
        const xi = surfaceX(q.z + q.nz * 0.003, q.y + q.ny * 0.003);
        const xo = surfaceX(oz, oy);
        const lip = Math.max(xi, xo) + flare.depth;
        pos.push((xi - 0.035) * side, q.y, q.z, lip * side, q.y, q.z, lip * side, q.y + q.ny * flare.width * 0.45, q.z + q.nz * flare.width * 0.45, (xo - 0.002) * side, oy, oz);
      }
      for (let i = 0; i < path.length - 1; i++) {
        for (let k = 0; k < 3; k++) {
          const A = i * 4 + k, B = (i + 1) * 4 + k;
          if (side > 0) index.push(A, B, B + 1, A, B + 1, A + 1);
          else index.push(A, B + 1, B, A, A + 1, B + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(index);
      g.computeVertexNormals();
      bucket.add(material, g, TINT[material]);
    }
  }
}

/** A closed bar following the curve of the tail, used for the rear lamps. */
function curvedBar(x0, x1, y0, y1, zAt, proud, depth) {
  const n = 12, pos = [], index = [];
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0, x1, i / n), z = zAt(x) + proud;
    pos.push(x, y0, z - depth, x, y0 + 0.004, z, x, y1 - 0.004, z, x, y1, z - depth);
  }
  const forward = x1 > x0;
  const quad = (a, b, c, d) => (forward ? index.push(a, b, c, a, c, d) : index.push(a, c, b, a, d, c));
  for (let i = 0; i < n; i++) {
    const A = i * 4, B = (i + 1) * 4;
    for (let k = 0; k < 3; k++) quad(A + k, B + k, B + k + 1, A + k + 1);
  }
  quad(0, 1, 2, 3);
  quad(n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

function rearEnd(loft, bucket, design) {
  const zMax = loft.zMax, bulge = design.tail.bulge;
  const zAt = (x) => zMax + bulge * (1 - Math.min(1, (x / 0.9) ** 2));
  for (const l of design.tailLamps) {
    for (const s of [1, -1]) {
      bucket.add('gloss', curvedBar(s * (l.x0 - 0.022), s * (l.x1 + 0.018), l.y0 - 0.02, l.y1 + 0.02, zAt, 0.012, 0.07), TINT.gloss);
      // two stacked light guides read as a signature at night
      const h = (l.y1 - l.y0) / 2;
      bucket.add('tail', curvedBar(s * l.x0, s * l.x1, l.y0, l.y0 + h * 0.84, zAt, 0.026, 0.03));
      bucket.add('tail', curvedBar(s * (l.x0 + 0.05), s * l.x1, l.y1 - h * 0.84, l.y1, zAt, 0.026, 0.03));
    }
  }
  for (const l of design.roundLamps ?? []) {
    for (const s of [1, -1]) {
      const z = zAt(l.x);
      bucket.add('gloss', cyl(l.r + 0.014, l.r + 0.02, 0.07, 32), TINT.gloss, at(s * l.x, l.y, z - 0.018, ...AXIS_Z));
      bucket.add('chrome', new THREE.TorusGeometry(l.r + 0.009, 0.005, 8, 32), TINT.chrome, at(s * l.x, l.y, z + 0.018));
      bucket.add('tail', new THREE.TorusGeometry(l.r * 0.74, 0.01, 10, 32), 0xffffff, at(s * l.x, l.y, z + 0.018));
      bucket.add('tail', new THREE.SphereGeometry(l.r * 0.34, 16, 10).scale(1, 1, 0.45), 0xffffff, at(s * l.x, l.y, z + 0.018));
    }
  }
  const bar = design.tailBar;
  if (bar) {
    bucket.add('gloss', curvedBar(-bar.half - 0.03, bar.half + 0.03, bar.y0 - 0.02, bar.y1 + 0.02, zAt, 0.012, 0.06), TINT.gloss);
    bucket.add('tail', curvedBar(-bar.half, bar.half, bar.y0, bar.y1, zAt, 0.022, 0.025));
  }
  const half = design.id === 'falco' ? 0.56 : 0.74, mid = design.plateY;
  bucket.add('matte', curvedBar(-half, half, mid - 0.085, mid + 0.085, zAt, 0.006, 0.05), TINT.matte);
  for (const y of [-0.055, -0.02, 0.02, 0.055]) bucket.add('gloss', curvedBar(-half + 0.015, half - 0.015, mid + y - 0.005, mid + y + 0.005, zAt, 0.009, 0.01), TINT.gloss);
  const rv = design.reverse;
  for (const s of [1, -1]) bucket.add('reverse', curvedBar(s * rv.x0, s * rv.x1, rv.y - 0.022, rv.y + 0.022, zAt, 0.016, 0.03));

  // number plate with a stylised registration
  const pz = zAt(0.2) + 0.012;
  bucket.add('cabin', box(0.46, 0.115, 0.012, 0.008), 0xe9e8e2, at(0, design.plateY, pz));
  bucket.add('cabin', box(0.035, 0.1, 0.004, 0.002), 0x1650a0, at(-0.2, design.plateY, pz + 0.007));
  [0.026, 0.022, 0.028, 0.012, 0.024, 0.026, 0.022].forEach((w, i) => {
    bucket.add('matte', box(w, i === 3 ? 0.012 : 0.064, 0.004, 0.002), 0x101114, at(-0.14 + i * 0.047, design.plateY, pz + 0.007));
  });

  const d = design.diffuser;
  bucket.add('matte', profile([[d.z - 0.3, d.y0 - 0.05], [d.z + 0.02, d.y0], [d.z + 0.075, d.y0 + 0.07], [d.z + 0.02, d.y1], [d.z - 0.24, d.y1 - 0.02]], -d.half, d.half), TINT.matte);
  for (let i = 0; i < 5; i++) {
    const x = -d.half * 0.78 + (d.half * 1.56 * i) / 4;
    bucket.add('gloss', profile([[d.z - 0.22, d.y0 - 0.018], [d.z + 0.07, d.y0 - 0.004], [d.z + 0.085, d.y0 + 0.055], [d.z - 0.2, d.y0 + 0.05]], x - 0.007, x + 0.007, 0.003), TINT.gloss);
  }
  const e = design.exhaust;
  for (const s of [1, -1]) {
    const tip = new THREE.LatheGeometry([[e.r * 0.74, -0.04], [e.r * 0.82, 0.06], [e.r * 0.92, 0.07], [e.r, 0.058], [e.r * 0.96, -0.08]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
    bucket.add('chrome', tip, TINT.chrome, at(s * e.x, e.y, e.z - 0.05, Math.PI / 2, 0, 0));
    bucket.add('matte', cyl(e.r * 0.76, e.r * 0.76, 0.02, 24), 0x030303, at(s * e.x, e.y, e.z - 0.055, ...AXIS_Z));
  }
}

function frontEnd(loft, bucket, design) {
  const z = loft.zMin - design.nose.bulge;
  const falco = design.id === 'falco';
  const w = falco ? 0.46 : 0.4, y0 = falco ? 0.235 : 0.2, y1 = falco ? 0.455 : 0.325;
  const mouth = [[-w * 0.82, y0], [w * 0.82, y0], [w, (y0 + y1) / 2], [w * 0.88, y1], [-w * 0.88, y1], [-w, (y0 + y1) / 2]];
  bucket.add('matte', slab(mouth, 0.05, 0.008), 0x050506, at(0, 0, z - 0.008));
  const surround = 'gloss';
  for (let i = 0; i < mouth.length; i++) {
    const [ax, ay] = mouth[i], [bx, by] = mouth[(i + 1) % mouth.length];
    bucket.add(surround, rod(V(ax, ay, z - 0.012), V(bx, by, z - 0.012), 0.011, 0.011, 6), TINT[surround]);
  }
  const slats = falco ? 3 : 1;
  for (let i = 1; i <= slats; i++) {
    const y = lerp(y0, y1, i / (slats + 1));
    bucket.add('gloss', box(w * 1.75, 0.012, 0.02, 0.004), TINT.gloss, at(0, y, z - 0.012));
  }
  // nose emblem
  const p = loft.point(loft.zMin + 0.1, 11, 1, V()), n = loft.normal(loft.zMin + 0.1, 10.96, 1, V());
  n.x = 0; n.normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n);
  bucket.add('chrome', new THREE.TorusGeometry(0.03, 0.006, 8, 24).applyQuaternion(q).translate(0, p.y + n.y * 0.008, p.z + n.z * 0.008));
  bucket.add('chrome', new THREE.ConeGeometry(0.017, 0.028, 3).rotateX(Math.PI / 2).applyQuaternion(q).translate(0, p.y + n.y * 0.01, p.z + n.z * 0.01));

  const s = design.splitter;
  // air dam: closes the gap between the splitter blade and the nose above it
  const lift = loft.ring(loft.zMin)[0][1] + 0.025;
  bucket.add('matte', box(s.half * 1.36, lift - s.y, 0.09, 0.02), TINT.matte, at(0, (lift + s.y) / 2, loft.zMin + 0.055));
  const outline = [[-s.half, s.z1], [-s.half * 0.96, s.z0 + 0.13], [-s.half * 0.66, s.z0 + 0.012], [-s.half * 0.3, s.z0], [s.half * 0.3, s.z0], [s.half * 0.66, s.z0 + 0.012], [s.half * 0.96, s.z0 + 0.13], [s.half, s.z1]];
  bucket.add('gloss', plate(outline, s.y - 0.012, 0.024), 0x111316);
  for (const side of [1, -1]) {
    bucket.add('gloss', plate([[side * 0.78, s.z0 + 0.13], [side * (s.half + 0.015), s.z0 + 0.2], [side * (s.half + 0.012), s.z0 + 0.33], [side * 0.82, s.z0 + 0.3]], 0.3, 0.012), 0x111316);
  }
}

function mirrorHousing() {
  const g = new THREE.SphereGeometry(1, 28, 18);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  const welded = mergeVertices(g);
  const p = welded.attributes.position;
  const squash = (v, k) => Math.sign(v) * Math.abs(v) ** k;
  for (let i = 0; i < p.count; i++) {
    let z = p.getZ(i);
    const nose = Math.max(0, -z); // teardrop: the cap tapers to a point into the airflow
    const taper = 1 - 0.42 * nose * nose;
    z = z > 0.4 ? 0.4 + (z - 0.4) * 0.04 : z < 0 ? z * 1.25 : z; // flat back face around the glass
    p.setXYZ(i, squash(p.getX(i), 0.74) * 0.108 * taper, squash(p.getY(i), 0.8) * 0.05 * taper - 0.006 * nose, z * 0.092);
  }
  welded.computeVertexNormals();
  return welded;
}

function sideParts(loft, bucket, design) {
  const k = design.skirt;
  for (const s of [1, -1]) {
    bucket.add('gloss', plate([[s * 0.8, k.z0], [s * k.x, k.z0 + 0.05], [s * (k.x + 0.02), k.z1 - 0.04], [s * 0.8, k.z1]], 0.112, 0.055, 0.01), TINT.gloss);

    // teardrop door mirror with a flat glass face on a slim stalk
    const m = design.mirror;
    bucket.add('paint', mirrorHousing(), TINT.paint, at(s * m.x, m.y, m.z, 0, s * 0.1, 0));
    bucket.add('gloss', box(0.176, 0.086, 0.008, 0.004), TINT.gloss, at(s * m.x, m.y, m.z + 0.04, 0, s * 0.1, 0));
    bucket.add('mirror', box(0.158, 0.07, 0.004, 0.002), TINT.mirror, at(s * m.x, m.y, m.z + 0.045, 0, s * 0.1, 0));
    const foot = loft.point(m.z - 0.02, 6.8, s, V());
    bucket.add('gloss', rod(V(foot.x - s * 0.02, foot.y - 0.01, m.z - 0.02), V(s * (m.x - 0.075), m.y - 0.025, m.z), 0.017, 0.013, 10), TINT.gloss);

    const h = design.handle;
    const p = loft.point(h.z, h.t, s, V()), n = loft.normal(h.z, h.t, s, V());
    const q = new THREE.Quaternion().setFromUnitVectors(V(s, 0, 0), n);
    bucket.add('matte', box(0.008, 0.042, 0.17, 0.003).applyQuaternion(q).translate(p.x + n.x * 0.002, p.y + n.y * 0.002, p.z), TINT.matte);
    bucket.add('chrome', box(0.014, 0.018, 0.14, 0.006).applyQuaternion(q).translate(p.x + n.x * 0.012, p.y + n.y * 0.012, p.z), TINT.chrome);
  }
}

function aero(loft, bucket, design) {
  const w = design.wing;
  // cambered blade, nose down at the rear
  const c = w.chord;
  const foil = [[-0.5, 0], [-0.43, 0.016], [-0.2, 0.026], [0.15, 0.022], [0.5, 0.012], [0.5, 0.004], [0.1, -0.004], [-0.3, -0.008], [-0.46, -0.008]].map(([u, v]) => [w.z + u * c, w.y + v + Math.max(0, u) * c * 0.14]);
  bucket.add('gloss', profile(foil, -w.span, w.span, 0.003), 0x101215);
  for (const s of [1, -1]) {
    const x = s * (w.span + 0.008);
    bucket.add('gloss', profile([[w.z - c * 0.55, w.y - 0.035], [w.z + c * 0.55, w.y - 0.02], [w.z + c * 0.62, w.y + 0.085], [w.z - c * 0.15, w.y + 0.045]], x - 0.008, x + 0.008, 0.003), TINT.gloss);
    if (w.roof) {
      bucket.add('gloss', profile([[w.z - 0.2, w.y - 0.055], [w.z + 0.02, w.y - 0.01], [w.z - 0.14, w.y - 0.008]], s * 0.5 - 0.02, s * 0.5 + 0.02), TINT.gloss);
    } else {
      const deck = loft.point(w.z - 0.14, 9.3, s, V()).y - 0.015;
      const px = s * w.post;
      bucket.add('gloss', profile([[w.z - 0.2, deck], [w.z - 0.07, deck], [w.z + 0.05, w.y], [w.z - 0.03, w.y + 0.004]], px - 0.011, px + 0.011), TINT.gloss);
      bucket.add('chrome', box(0.04, 0.014, 0.16, 0.005), TINT.chrome, at(px, deck + 0.014, w.z - 0.135));
    }
  }
  if (w.roof) bucket.add('matte', box(w.span * 2, 0.022, 0.05, 0.008), TINT.matte, at(0, w.y - 0.03, w.z - 0.16));
  // shark-fin aerial
  const zr = design.glass.windshield[1] + 0.62;
  const yr = loft.point(zr, 11, 1, V()).y - 0.008;
  if (design.id === 'falco') bucket.add('gloss', profile([[1.0, 1.32], [1.19, 1.318], [1.18, 1.395], [1.13, 1.39]], -0.01, 0.01, 0.003), TINT.gloss);
  else bucket.add('gloss', profile([[zr - 0.18, yr], [zr, yr - 0.006], [zr - 0.01, yr + 0.055], [zr - 0.06, yr + 0.05]], -0.009, 0.009, 0.003), TINT.gloss);
}

const cache = new Map();

/** Returns the merged exterior for a design (cached). */
export function bodyFor(design) {
  let entry = cache.get(design.id);
  if (entry) return entry;
  const loft = makeLoft(design);
  const g = design.glass;
  const zs = loft.samples([
    g.windshield[0], g.windshield[1], g.rear[0], g.rear[1], g.side.front, ...g.bPillar,
    g.side.rear(7.25), g.side.rear(7.75), g.side.rear(8.25), g.side.rear(8.75), ...design.cabin
  ], 0.042);
  const ts = loft.ringSamples(RING_DIVISIONS);
  const shell = new Shell();
  const [c0, c1] = design.cabin;
  skin(loft, shell, {
    zs, ts, classify: classifier(design, loft),
    inner: (z, j, name) => (z > c0 && z < c1 && j >= 2 && name !== 'glass' ? 'cabin' : null)
  });
  cap(loft, shell, ts, -1, 0, 'paint', design.nose.bulge, (t) => (t < design.nose.dark ? 'matte' : 'paint'));
  cap(loft, shell, ts, 1, zs.length - 1, 'paint', design.tail.bulge, (t) => (t < design.tail.dark ? 'gloss' : 'paint'));
  surfaceDetails(loft, shell, design);

  const bucket = new Bucket();
  headlamps(loft, shell, bucket, design);
  for (const [name, geometry] of shell.geometries()) bucket.add(name, geometry, TINT[name]);
  arches(loft, bucket, design);
  rearEnd(loft, bucket, design);
  frontEnd(loft, bucket, design);
  sideParts(loft, bucket, design);
  aero(loft, bucket, design);
  entry = { loft, bucket };
  cache.set(design.id, entry);
  return entry;
}
