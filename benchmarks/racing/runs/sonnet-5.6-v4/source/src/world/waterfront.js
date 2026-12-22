// Z1: seafront promenade and beach. The road runs west here, so the sea is on
// the left (-1) behind the low seawall and the town is on the right (+1).
import { tryHouse } from './village.js';

export const BANNERS = ['COSTA DOURADA', 'GELATI SOLE', 'MARINA NOVA', 'CAFE DO PORTO', 'VENTO SUL', 'FARO CLUB', 'AZULEJO', 'SALINA VIVA'];

export function placeWaterfront(site, out) {
  const track = site.track;
  const zone = track.zones.find((z) => z.id === 'Z1');
  const s0 = zone.s0, length = track.deltaS(zone.s0, zone.s1);
  const rng = site.rng('waterfront');
  const start = track.startS;
  const nearStart = (s) => Math.abs(track.deltaS(start, s));
  const at = (s, d) => {
    const f = track.at(s);
    return { s, f, x: f.x + f.rx * d, z: f.z + f.rz * d };
  };
  const along = (step, fn, offset = 0) => {
    for (let a = offset; a < length; a += step) fn(track.wrapS(s0 + a), a);
  };
  const prop = (type, s, side, out_, { r = 0.3, h = 1.5, turn = 0, extra = {}, clear = 3.05 } = {}) => {
    const f = track.at(s);
    const p = at(s, side * (f.halfW + out_));
    if (site.clearance(p.x, p.z, 14) < clear || site.occupied({ x: p.x, z: p.z, r })) return null;
    const y = site.ground(p.x, p.z);
    const rot = site.facing(s, side) + turn;
    out.props.push({ type, x: p.x, y, z: p.z, rot, ...extra });
    site.object({ kind: type, x: p.x, y, z: p.z, r, h });
    return { x: p.x, y, z: p.z, rot };
  };

  // ---------------------------------------------------------------- paddock by the grid
  for (const [ds, out_] of [[-46, 7.6], [-37, 7.9], [-28, 7.7]]) {
    prop('tent', track.wrapS(start + ds), 1, out_, { r: 2.0, h: 3 });
  }
  for (const [ds, out_, type] of [[-52, 6.4, 'tyreStack'], [-22, 6.2, 'crates'], [-18, 7.4, 'tyreStack'], [-33, 5.2, 'crates'], [13, 6.6, 'kiosk'], [-60, 6.8, 'kiosk']]) {
    prop(type, track.wrapS(start + ds), 1, out_, { r: type === 'kiosk' ? 1.6 : 0.55, h: type === 'kiosk' ? 3.2 : 1.2 });
  }

  // ---------------------------------------------------------------- promenade
  along(25, (s) => {
    const p = prop('lampSea', s, 1, 3.7, { r: 0.16, h: 4.6 });
    if (p) out.lamps.push({ x: p.x, y: p.y + 4.2, z: p.z, color: 0xffac5c, radius: 11, power: 1.15 });
  }, 9);
  along(30, (s) => {
    if (nearStart(s) > 110) return;
    const p = prop('lampSea', s, -1, 4.45, { r: 0.16, h: 4.6, clear: 4 });
    if (p) out.lamps.push({ x: p.x, y: p.y + 4.2, z: p.z, color: 0xffac5c, radius: 11, power: 1.15 });
  }, 3);

  // flags behind the seawall, denser around the start
  for (let a = 4; a < length; ) {
    const s = track.wrapS(s0 + a);
    const p = prop('flagPole', s, -1, 3.82, { r: 0.07, h: 4.4, clear: 3.6 });
    if (p) out.flags.push({ x: p.x, y: p.y + 4.35, z: p.z, heading: track.at(s).heading, color: rng.pick([0xc93a2b, 0x1f6fb0, 0xf2c230, 0xf4f1ea, 0x2f8a63]), seed: rng() });
    a += nearStart(s) < 90 ? 11 : rng.range(34, 52);
  }

  // banners hung on the seawall face around the start
  let banner = 0;
  for (let ds = -76; ds <= 84; ds += 10.5) {
    out.banners.push({ s: track.wrapS(start + ds), side: -1, length: 6.4, text: BANNERS[banner++ % BANNERS.length], color: rng.pick([0x123a66, 0x8d1f1a, 0x1c5c46, 0xe9e2d0]) });
  }

  // palms, benches and planters on the land side
  along(17, (s) => {
    if (nearStart(s) < 9) return;
    const f = track.at(s);
    const p = at(s, f.halfW + rng.range(5.4, 6.4));
    if (site.clearance(p.x, p.z, 14) < 4.5 || site.occupied({ x: p.x, z: p.z, r: 0.5 }, 0.3)) return;
    const { y, sunk } = site.footing(p.x, p.z, 0.32);
    out.trees.push({ species: 'palm', x: p.x, y, z: p.z, rot: rng.range(0, 6.3), scale: rng.range(0.85, 1.12) });
    site.object({ kind: 'tree-palm', x: p.x, y, z: p.z, r: 0.32, h: 8, sunk });
  }, 17);
  along(39, (s) => prop('bench', s, 1, 4.3, { r: 0.55 }), 26);
  along(58, (s) => {
    const p = prop('planter', s, 1, 4.1, { r: 0.45 });
    if (p) out.plants.push({ species: rng.pick(['potBougain', 'potFlower', 'agave']), x: p.x, y: p.y + 0.55, z: p.z, rot: rng.range(0, 6.3), scale: rng.range(1, 1.35) });
  }, 44);
  along(83, (s) => prop('bin', s, 1, 3.45, { r: 0.22 }), 61);
  along(120, (s) => prop('lifeRing', s, -1, 3.8, { r: 0.1, clear: 3.5 }), 70);

  // ---------------------------------------------------------------- waterfront buildings
  const types = ['villa', 'shop', 'townhouse', 'cottage', 'shop', 'stone', 'townhouse', 'villa'];
  let walked = 20;
  let k = 0;
  while (walked < length - 20) {
    const s = track.wrapS(s0 + walked);
    const type = types[(k + rng.int(0, 2)) % types.length];
    const b = tryHouse(site, out, rng, { s, side: 1, type, setback: rng.range(12.5, 17), row: 1, detail: 1, jitter: 0.08, margin: 1.2, maxSlope: 3 });
    if (b) { k++; walked += b.w + (k % 4 === 0 ? rng.range(18, 34) : rng.range(2.5, 9)); } else walked += 4;
  }
  walked = 46;
  while (walked < length - 30) {
    const s = track.wrapS(s0 + walked);
    const b = tryHouse(site, out, rng, { s, side: 1, type: rng.pick(['townhouse', 'cottage', 'stone', 'villa', 'tower']), setback: rng.range(32, 50), row: 2, detail: 0, jitter: 0.3, margin: 2, maxSlope: 4, maxFloors: 2 });
    walked += b ? b.w + rng.range(9, 30) : 7;
  }

  // ---------------------------------------------------------------- beach
  let a = 14;
  while (a < length - 30) {
    const s = track.wrapS(s0 + a);
    const kind = rng.pick(['parasols', 'parasols', 'cabins', 'boats', 'parasols', 'lifeguard', 'boats']);
    a += rng.range(22, 44);
    if (nearStart(s) < 30 && kind !== 'parasols') continue;
    const f = track.at(s);
    if (kind === 'parasols') {
      const n = rng.int(3, 6);
      const colour = rng.pick([0xd8402f, 0x1f76b4, 0xf0bd35, 0x2e9170, 0xefe9da]);
      for (let i = 0; i < n; i++) {
        const q = at(track.wrapS(s + i * rng.range(3, 4.2)), -(f.halfW + rng.range(10, 19)));
        beachProp(site, out, rng, 'parasol', q, { r: 1.2, color: i % 2 ? colour : 0xf2ede0 });
      }
    } else if (kind === 'cabins') {
      const depth = rng.range(10.5, 13);
      const n = rng.int(4, 7);
      for (let i = 0; i < n; i++) {
        const q = at(track.wrapS(s + i * 2.5), -(f.halfW + depth));
        beachProp(site, out, rng, 'cabin', q, { r: 1.05, rot: site.facing(q.s, -1), color: [0x2c74b3, 0xf2ede0, 0xd8564a, 0xf2ede0, 0x3f9b86][i % 5] });
      }
    } else if (kind === 'boats') {
      for (let i = 0; i < rng.int(1, 3); i++) {
        const q = at(track.wrapS(s + i * 5.5), -(f.halfW + rng.range(22, 31)));
        beachProp(site, out, rng, 'boat', q, { r: 1.6, rot: site.facing(q.s, -1) + rng.range(-0.5, 0.5), color: rng.pick([0x1f5f8f, 0xc2402f, 0x2f7d5a, 0xf0e8d6]) });
      }
    } else {
      beachProp(site, out, rng, 'lifeguard', at(s, -(f.halfW + rng.range(18, 24))), { r: 1.3, rot: site.facing(s, -1) });
    }
  }
  // moored buoys out on the water
  for (let i = 0; i < 26; i++) {
    const s = track.wrapS(s0 + rng.range(0, length));
    const q = at(s, -rng.range(62, 100));
    if (site.terrain.height(q.x, q.z) > -1.2) continue;
    out.props.push({ type: 'buoy', x: q.x, y: 0, z: q.z, rot: rng.range(0, 6.3), color: rng.pick([0xd8402f, 0xf0bd35, 0xf2ede0]) });
  }
  // wooden jetty with a couple of boats moored to it
  jetty(site, out, rng, track.wrapS(start + 160));
  jetty(site, out, rng, track.wrapS(s0 + 96));
}

function beachProp(site, out, rng, type, q, { r, rot = rng.range(0, 6.3), color }) {
  if (site.coast(q.x, q.z) < 3 || site.clearance(q.x, q.z, 14) < 4.5 || site.occupied({ x: q.x, z: q.z, r }, 0.1)) return;
  const { y, sunk, top } = site.footing(q.x, q.z, r);
  if (top - y > 0.55) return;
  const base = (y + top) / 2;
  out.props.push({ type, x: q.x, y: base, z: q.z, rot, color });
  site.object({ kind: type, x: q.x, y: base, z: q.z, r, h: 2, sunk: Math.max(sunk, top - base + 0.05) });
}

/** A plank jetty from the beach out into the sea. */
function jetty(site, out, rng, s) {
  const f = site.track.at(s);
  const dir = [-f.rx, -f.rz];
  let start = -1;
  for (let d = 16; d < 90; d += 1) {
    if (site.terrain.height(f.x + dir[0] * d, f.z + dir[1] * d) < 0.35) { start = d - 3; break; }
  }
  if (start < 0) return;
  const length = 30;
  out.jetties.push({ x: f.x + dir[0] * start, z: f.z + dir[1] * start, dir, length, width: 2.6, y: 0.75 });
  for (const [d, side] of [[18, 1], [26, -1]]) {
    const x = f.x + dir[0] * (start + d) + f.fx * side * 3.2, z = f.z + dir[1] * (start + d) + f.fz * side * 3.2;
    if (site.terrain.height(x, z) < -0.5) out.props.push({ type: 'boat', x, y: -0.12, z, rot: Math.atan2(dir[0], dir[1]) + rng.range(-0.12, 0.12), color: rng.pick([0x1f5f8f, 0xc2402f, 0x2f7d5a, 0xf0e8d6]), afloat: true });
  }
}
