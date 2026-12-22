// Z3: the coastal village. Church and plaza first, then three tiers of houses
// that front the street and climb the hillside behind it, with alleys, garden
// walls, lanterns and street furniture. Pure placement (DOM-free).
import { boxPoints } from './site.js';

export const ARCHETYPES = ['townhouse', 'shop', 'stone', 'villa', 'tower', 'cottage'];

const SHAPE = {
  townhouse: { w: [6.5, 8.5], d: [7.5, 9.5], floors: [2, 3], roofs: ['gableX', 'gableX', 'hip'], walls: ['plaster', 'plaster', 'redPlaster'] },
  shop: { w: [7.5, 10], d: [7.5, 9], floors: [2, 3], roofs: ['hip', 'flat', 'gableX'], walls: ['plaster', 'painted'] },
  stone: { w: [6.5, 9], d: [7.5, 9.5], floors: [2, 2], roofs: ['gableZ', 'gableX'], walls: ['stone', 'rustic'] },
  villa: { w: [10, 12.5], d: [8, 10], floors: [2, 2], roofs: ['hip'], walls: ['plaster', 'painted'] },
  tower: { w: [5.2, 6.4], d: [6.5, 8], floors: [3, 3], roofs: ['flat'], walls: ['plaster', 'painted', 'redPlaster'] },
  cottage: { w: [6, 7.5], d: [6.5, 8], floors: [1, 2], roofs: ['gableX', 'gableZ'], walls: ['painted', 'plaster', 'stone'] }
};

export const PALETTE = {
  walls: [0xeee7da, 0xf4f0e6, 0xead6a8, 0xd9a35a, 0xd7937e, 0xf0d58a, 0xbfd3da, 0xc3caae, 0xe7ab8c, 0xeedfc4, 0xcf7f62],
  trim: [0xf1ece0, 0xf1ece0, 0xcfc3a8, 0xe9dcc0],
  shutters: [0x2c5f8a, 0x3a6e49, 0x74452a, 0x93372b, 0x2e7570, 0x5d7fa8, 0xd8d2c0],
  doors: [0x5a3620, 0x2c4d6e, 0x3b5a3a, 0x6e2f24, 0x3a2a1e],
  awnings: [0xb83a2e, 0x2f5f8a, 0xd8a43a, 0x3d7a55, 0xd9d0bd]
};

const LAMP = { color: 0xffa04a };

export function placeVillage(site, out) {
  const track = site.track;
  const zone = track.zones.find((z) => z.id === 'Z3');
  const rng = site.rng('village');
  const s0 = zone.s0, length = track.deltaS(zone.s0, zone.s1);

  church(site, out, s0 + 255);

  const last = { '-1': '', '1': '' };
  const pickType = (side, row) => {
    const bag = row === 0
      ? ['townhouse', 'townhouse', 'townhouse', 'shop', 'shop', 'stone', 'stone', 'villa', 'tower', 'cottage']
      : ['townhouse', 'townhouse', 'stone', 'stone', 'villa', 'tower', 'cottage', 'cottage'];
    let type = rng.pick(bag);
    if (type === last[side]) type = rng.pick(bag);
    last[side] = type;
    return type;
  };

  const tryBuilding = (s, side, row, type) => {
    const setback = row === 0 ? (rng.chance(0.14) ? rng.range(5.0, 6.8) : 3.45) : row === 1 ? rng.range(16, 21) : row === 2 ? rng.range(31, 40) : rng.range(47, 60);
    const b = tryHouse(site, out, rng, {
      s, side, type, setback, row, detail: row === 0 ? 2 : row === 1 ? 1 : 0,
      jitter: row === 0 ? 0 : 0.22, margin: row === 0 ? 0.02 : 0.6, maxSlope: row === 0 ? 2.2 : 4, maxFloors: row >= 2 ? 2 : 3
    });
    if (b && row === 0) dress(site, out, rng, b, setback);
    return b;
  };

  // side streets climb away from the main road; reserve them before building
  for (const [at, side, length] of [[112, -1, 46], [405, -1, 50], [615, -1, 44], [338, 1, 36], [540, 1, 34]]) {
    sideStreet(site, out, rng, track.wrapS(s0 + at), side, length);
  }

  // ---------------------------------------------------------------- tiers
  for (const row of [0, 1, 2, 3]) {
    for (const side of [-1, 1]) {
      if (row >= 2 && side > 0) continue; // the seaward side stays open for views
      let walked = row === 0 ? 3 : rng.range(0, 6);
      while (walked < length - 9) {
        const s = track.wrapS(s0 + walked);
        const b = tryBuilding(s, side, row, pickType(side, row));
        if (!b) { walked += 1.6; continue; }
        let gap;
        if (row === 0) {
          gap = rng.chance(0.2) ? rng.range(2.6, 4.2) : rng.range(0.12, 0.5);
          if (gap > 2) alley(site, out, rng, track.wrapS(s0 + walked + b.w), side, gap);
        } else if (row === 1) gap = rng.range(0.8, 4.5) + (side > 0 && rng.chance(0.3) ? rng.range(6, 12) : 0);
        else gap = row === 2 ? rng.range(2, 11) : rng.range(5, 18);
        walked += b.w + gap;
      }
    }
  }

  // ---------------------------------------------------------------- street lights
  // strings of warm bulbs high across the street
  for (let k = 0; k < 5; k++) {
    const s = track.wrapS(s0 + 60 + k * 140 + rng.range(-20, 20));
    const f = track.at(s);
    const left = site.offset(s, -(f.halfW + 3.5)), right = site.offset(s + rng.range(-6, 6), f.halfW + 3.5);
    out.strings.push({ a: [left.x, f.y + 6.4, left.z], b: [right.x, f.y + 6.2, right.z], sag: 0.7 });
    for (const t of [0.3, 0.7]) out.lamps.push({ x: left.x + (right.x - left.x) * t, y: f.y + 5.8, z: left.z + (right.z - left.z) * t, color: LAMP.color, radius: 7, power: 0.55 });
  }
}

/**
 * One house `setback` metres beyond the road edge, if it fits there; records
 * its footprint and returns its description, or null.
 */
export function tryHouse(site, out, rng, { s, side, type, setback, row = 0, detail = 1, jitter = 0, margin = 0.6, maxSlope = 4, maxFloors = 3 }) {
  const track = site.track;
  const spec = SHAPE[type];
  const w = rng.range(...spec.w), d = rng.range(...spec.d);
  const floors = Math.min(maxFloors, rng.int(...spec.floors));
  const centre = track.wrapS(s + w / 2);
  const f = track.at(centre);
  const { x, z } = site.offset(centre, side * (f.halfW + setback + d / 2));
  const rot = site.facing(centre, side) + (jitter ? rng.range(-jitter, jitter) : 0);
  const points = boxPoints(x, z, w, d, rot);
  if (points.some(([px, pz]) => site.clearance(px, pz, 12) < 3.4)) return null;
  if (site.occupied({ x, z, w, d, rot }, margin)) return null;
  const [lo, hi] = site.groundRange(points);
  if (hi - lo > maxSlope || lo < 1.6) return null;
  // the door sill sits on the ground in front of the door
  const c = Math.cos(rot), sn = Math.sin(rot);
  const floor = site.ground(x + (d / 2 + 0.3) * sn, z + (d / 2 + 0.3) * c);
  const wallKind = rng.pick(spec.walls);
  const b = {
    type, row, detail, s: centre, side, x, z, rot, w, d, floors,
    y: lo - 0.05, floor: Math.max(floor, lo), top: hi,
    storey: rng.range(3.0, 3.25),
    wall: wallKind, color: wallKind === 'stone' || wallKind === 'rustic' ? 0xffffff : rng.pick(PALETTE.walls),
    trim: rng.pick(PALETTE.trim), shutter: rng.pick(PALETTE.shutters), door: rng.pick(PALETTE.doors), awning: rng.pick(PALETTE.awnings),
    roof: rng.pick(spec.roofs), roofTiles: rng.chance(0.75) ? 'clay' : 'ceramic',
    seed: rng.int(1, 1e9),
    balcony: floors > 1 && rng.chance(type === 'villa' ? 1 : type === 'townhouse' ? 0.65 : 0.25),
    awningOn: type === 'shop' || (row === 0 && rng.chance(0.14)),
    chimney: rng.chance(type === 'stone' || type === 'cottage' ? 0.9 : 0.55),
    flowers: rng.chance(0.55),
    sign: type === 'shop' ? rng.int(0, 7) : -1
  };
  site.object({ kind: `house-${type}`, building: true, x, y: b.y, z, w, d, h: floors * b.storey + 2.5, rot, sunk: hi - b.y });
  out.buildings.push(b);
  return b;
}

/** A cobbled side street with steps, pots and lamps, running inland or seaward. */
function sideStreet(site, out, rng, s, side, length) {
  const f = site.track.at(s);
  const dir = [f.rx * side, f.rz * side];
  const at = (d, across = 0) => [f.x + dir[0] * (f.halfW + d) + f.fx * across, f.z + dir[1] * (f.halfW + d) + f.fz * across];
  const width = 4.2;
  const [cx, cz] = at(3.4 + length / 2);
  const rot = site.facing(s, side);
  site.reserve({ x: cx, z: cz, w: width + 0.3, d: length, rot });
  out.streets.push({ s, side, from: f.halfW + 3.3, length, width, x: f.x, z: f.z, dir, along: [f.fx, f.fz], rot });
  for (let d = 9; d < length - 4; d += rng.range(9, 14)) {
    const wall = rng.chance(0.5) ? 1 : -1;
    const [x, z] = at(d, wall * (width / 2 - 0.25));
    const y = site.ground(x, z);
    if (rng.chance(0.55)) {
      out.props.push({ type: 'lampIron', x, y, z, rot });
      site.objects.push({ kind: 'lamp', x, y, z, r: 0.12, h: 4.2 });
      out.lamps.push({ x, y: y + 3.9, z, color: LAMP.color, radius: 9, power: 1.0 });
    } else {
      out.props.push({ type: 'pot', x, y, z, rot: rng.range(0, 6.3), scale: rng.range(1, 1.4) });
      out.plants.push({ species: rng.pick(['potGreen', 'potFlower', 'potBougain']), x, y: y + 0.45, z, rot: rng.range(0, 6.3), scale: rng.range(0.9, 1.3) });
    }
  }
  if (rng.chance(0.8)) {
    const d = rng.range(8, 18);
    const a = at(d, -width / 2 - 0.1), b = at(d + rng.range(-1, 1), width / 2 + 0.1);
    const y = site.ground(...at(d)) + rng.range(3.6, 4.6);
    out.laundry.push({ a: [a[0], y, a[1]], b: [b[0], y + rng.range(-0.3, 0.3), b[1]], seed: rng.int(1, 1e9) });
  }
}

/** Lanterns, pots, climbers and furniture belonging to one street-front house. */
function dress(site, out, rng, b, setback) {
  const c = Math.cos(b.rot), sn = Math.sin(b.rot);
  const world = (lx, lz) => [b.x + lx * c + lz * sn, b.z - lx * sn + lz * c];
  const front = b.d / 2;
  if (rng.chance(0.55)) {
    const lx = (rng.chance(0.5) ? -1 : 1) * (b.w / 2 - 0.45);
    const [x, z] = world(lx, front + 0.42);
    out.props.push({ type: 'lantern', x, y: b.floor + 3.0, z, rot: b.rot });
    out.lamps.push({ x, y: b.floor + 3.0, z, color: LAMP.color, radius: 7.5, power: 1.0 });
  }
  if (rng.chance(0.6)) {
    const n = rng.int(1, 3);
    for (let i = 0; i < n; i++) {
      const lx = rng.range(-b.w / 2 + 0.5, b.w / 2 - 0.5);
      const [x, z] = world(lx, front + 0.28);
      if (site.clearance(x, z, 12) < 3.3) continue;
      const y = site.ground(x, z);
      out.props.push({ type: 'pot', x, y, z, rot: rng.range(0, 6.3), scale: rng.range(0.8, 1.25) });
      out.plants.push({ species: rng.pick(['potGreen', 'potGreen', 'potFlower', 'potBougain']), x, y: y + 0.38, z, rot: rng.range(0, 6.3), scale: rng.range(0.75, 1.1) });
    }
  }
  if (rng.chance(0.16)) {
    const species = rng.chance(0.65) ? 'bougain' : 'ivy';
    const lx = (rng.chance(0.5) ? -1 : 1) * (b.w / 2 - 0.35);
    // a wandering stem that spreads as it climbs, kept on its own facade
    const n = rng.int(9, 17);
    let wander = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      wander = Math.max(-0.8, Math.min(0.8, wander + rng.range(-0.4, 0.4)));
      const spread = 0.15 + u * (species === 'bougain' ? 0.95 : 0.45);
      const across = Math.max(-b.w / 2 + 0.3, Math.min(b.w / 2 - 0.3, lx + wander + rng.range(-spread, spread)));
      const [x, z] = world(across, front + 0.14);
      out.plants.push({ species: `wall-${species}`, x, y: b.floor + 0.35 + u * b.floors * b.storey * 0.85 + rng.range(-0.25, 0.25), z, rot: b.rot, scale: rng.range(0.55, 0.95) * (0.85 + u * 0.4) });
    }
  }
  if (setback > 4.6) {
    // a small terrace: low wall with a gap, tables or a bench
    for (const [from, to] of [[-b.w / 2 + 0.2, -0.9], [0.9, b.w / 2 - 0.2]]) {
      const a = world(from, front + setback - 3.45), e = world(to, front + setback - 3.45);
      if ([a, e, [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2]].every(([x, z]) => site.clearance(x, z, 12) > 3.25)) out.walls.push({ a, b: e, h: 0.75 });
    }
    const [x, z] = world(rng.range(-1.5, 1.5), front + 0.9);
    if (site.clearance(x, z, 12) > 3.6) {
      const type = b.type === 'shop' ? 'cafeSet' : 'bench';
      out.props.push({ type, x, y: site.ground(x, z), z, rot: b.rot });
    }
  } else if (rng.chance(0.07)) {
    const [x, z] = world(rng.range(-b.w / 2 + 1, b.w / 2 - 1), front + 0.3);
    if (site.clearance(x, z, 12) > 3.3) out.props.push({ type: 'bicycle', x, y: site.ground(x, z), z, rot: b.rot + rng.range(-0.08, 0.08) });
  }
}

/** A gap between two houses: passage arch, steps, laundry, barrels, a lamp post. */
function alley(site, out, rng, s, side, gap) {
  const f = site.track.at(s);
  const at = (along, d) => {
    const p = site.offset(site.track.wrapS(s + along), side * (f.halfW + d));
    return { x: p.x, z: p.z };
  };
  const rot = site.facing(s, side);
  if (rng.chance(0.3)) {
    const p = at(gap / 2, 3.75);
    out.props.push({ type: 'passage', x: p.x, y: site.ground(p.x, p.z), z: p.z, rot, width: gap + 0.1 });
  }
  if (rng.chance(0.55)) {
    const a = at(0.05, 6.5), b = at(gap - 0.05, 6.8 + rng.range(0, 2));
    const y = f.y + rng.range(3.4, 4.6);
    out.laundry.push({ a: [a.x, y, a.z], b: [b.x, y + rng.range(-0.4, 0.4), b.z], seed: rng.int(1, 1e9) });
  }
  if (rng.chance(0.5)) {
    const p = at(rng.range(0.7, gap - 0.7), rng.range(8, 11));
    const y = site.ground(p.x, p.z);
    out.props.push({ type: rng.pick(['barrel', 'crates', 'barrel', 'woodpile']), x: p.x, y, z: p.z, rot: rng.range(0, 6.3) });
  }
  if (rng.chance(0.55)) {
    const p = at(gap / 2, 3.7 + rng.range(0, 0.2));
    if (site.clearance(p.x, p.z, 12) > 3.55 && !site.occupied({ x: p.x, z: p.z, r: 0.12 })) {
      const y = site.ground(p.x, p.z);
      out.props.push({ type: 'lampIron', x: p.x, y, z: p.z, rot });
      site.object({ kind: 'lamp', x: p.x, y, z: p.z, r: 0.12, h: 4.2 });
      out.lamps.push({ x: p.x, y: y + 3.9, z: p.z, color: LAMP.color, radius: 10, power: 1.25 });
    }
  }
}

/** The church, its bell tower and the plaza in front of it. */
function church(site, out, at) {
  const track = site.track;
  const s = track.wrapS(at);
  const f = track.at(s);
  const side = -1;
  const rot = site.facing(s, side);
  const centre = site.offset(s, side * (f.halfW + 30));
  const c = Math.cos(rot), sn = Math.sin(rot);
  const world = (lx, lz) => [centre.x + lx * c + lz * sn, centre.z - lx * sn + lz * c];
  const nave = { x: centre.x, z: centre.z, w: 12, d: 20 };
  const [tx, tz] = world(-9.0, 7.0);
  const tower = { x: tx, z: tz, w: 6, d: 6 };
  const [lo, hi] = site.groundRange([...boxPoints(nave.x, nave.z, nave.w, nave.d, rot), ...boxPoints(tower.x, tower.z, 6, 6, rot)]);
  const [fx, fz] = world(0, 10.4);
  const floor = site.ground(fx, fz);
  site.object({ kind: 'church', building: true, x: nave.x, y: lo - 0.05, z: nave.z, w: nave.w, d: nave.d, h: 13, rot, sunk: hi - lo + 0.1 });
  site.object({ kind: 'bell-tower', building: true, x: tower.x, y: lo - 0.05, z: tower.z, w: 6, d: 6, h: 27, rot, sunk: hi - lo + 0.1 });
  out.church = { x: centre.x, z: centre.z, rot, y: lo - 0.05, floor, tower: { x: tx, z: tz } };

  // plaza: fountain, benches, trees and lamps between church and street
  const plaza = site.offset(s, side * (f.halfW + 11.5));
  out.plaza = { x: plaza.x, z: plaza.z, rot, w: 22, d: 14 };
  site.reserve({ x: plaza.x, z: plaza.z, w: 24, d: 15, rot });
  const pw = (lx, lz) => [plaza.x + lx * c + lz * sn, plaza.z - lx * sn + lz * c];
  const fountain = pw(3.5, -0.5);
  out.props.push({ type: 'fountain', x: fountain[0], y: site.ground(...fountain), z: fountain[1], rot });
  site.objects.push({ kind: 'fountain', x: fountain[0], y: site.ground(...fountain), z: fountain[1], r: 1.7, h: 2.2 });
  for (const [lx, lz, turn] of [[-6, -4.5, 0], [6.5, -4.8, 0], [-9, 1, Math.PI / 2], [10, 2, -Math.PI / 2]]) {
    const p = pw(lx, lz);
    out.props.push({ type: 'bench', x: p[0], y: site.ground(...p), z: p[1], rot: rot + turn });
  }
  for (const [lx, lz, species] of [[-8, 4.5, 'olive'], [8.5, 5.0, 'olive'], [-9.5, -5, 'pine'], [9.8, -5.5, 'cypress'], [-2, -5.5, 'cypress']]) {
    const p = pw(lx, lz);
    if (site.clearance(p[0], p[1], 14) < 4) continue;
    const { y, sunk } = site.footing(p[0], p[1], 0.35);
    out.trees.push({ species, x: p[0], y, z: p[1], rot: lx * 0.7, scale: species === 'pine' ? 0.8 : 0.9 });
    site.objects.push({ kind: `tree-${species}`, x: p[0], y, z: p[1], r: 0.35, h: 6, sunk });
  }
  for (const [lx, lz] of [[-10.8, 6.4], [10.8, 6.4], [0, -6.6]]) {
    const p = pw(lx, lz);
    if (site.clearance(p[0], p[1], 14) < 3.6) continue;
    const y = site.ground(...p);
    out.props.push({ type: 'lampIron', x: p[0], y, z: p[1], rot });
    site.objects.push({ kind: 'lamp', x: p[0], y, z: p[1], r: 0.12, h: 4.2 });
    out.lamps.push({ x: p[0], y: y + 3.9, z: p[1], color: LAMP.color, radius: 11, power: 1.3 });
  }
  // the tower is floodlit at night
  out.lamps.push({ x: tx + 3.5 * sn, y: floor + 1.0, z: tz + 3.5 * c, color: 0xffc27a, radius: 9, power: 1.2 });
}
