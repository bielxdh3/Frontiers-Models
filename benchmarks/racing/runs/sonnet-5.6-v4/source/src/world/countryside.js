// Z2 and Z4 built detail: utility lines, shrines, picnic spots, farmhouses,
// woodpiles and dry-stone walls.
import { bridgeLayout } from './landmarks.js';
import { tryHouse } from './village.js';

export function placeCountryside(site, out) {
  const track = site.track;
  const rng = site.rng('countryside');
  const zoneOf = (id) => track.zones.find((z) => z.id === id);
  const z2 = zoneOf('Z2'), z4 = zoneOf('Z4');
  const at = (s, d) => {
    const f = track.at(s);
    return { s, f, x: f.x + f.rx * d, z: f.z + f.rz * d };
  };
  const spot = (s, side, beyond, r) => {
    const f = track.at(s);
    const p = at(s, side * (f.halfW + beyond));
    if (site.clearance(p.x, p.z, 14) < 3.05 + r * 0.4 || site.occupied({ x: p.x, z: p.z, r }, 0.1)) return null;
    return p;
  };
  const place = (type, p, r, h, extra = {}) => {
    const y = site.ground(p.x, p.z);
    out.props.push({ type, x: p.x, y, z: p.z, rot: site.facing(p.s, p.side ?? 1), ...extra });
    site.object({ kind: type, x: p.x, y, z: p.z, r, h });
    return y;
  };

  // ---------------------------------------------------------------- bridge lanterns
  if (track.bridge) {
    const b = bridgeLayout(track);
    for (const a of [-2.5, b.length + 2.5]) {
      for (const side of [-1, 1]) {
        const s = track.wrapS(b.s0 + a);
        const p = spot(s, side, 3.6, 0.35);
        if (!p) continue;
        const y = place('obelisk', { ...p, side }, 0.35, 3.4);
        out.lamps.push({ x: p.x, y: y + 3.2, z: p.z, color: 0xffa04a, radius: 9, power: 0.9 });
      }
    }
  }

  // ---------------------------------------------------------------- telegraph lines
  const line = (zone, side, from, to, beyond) => {
    let previous = null;
    for (let a = from; a < to; a += 46) {
      const s = track.wrapS(zone.s0 + a);
      const p = spot(s, side, beyond + rng.range(-0.6, 0.6), 0.2);
      if (!p) { previous = null; continue; }
      const y = place('pole', { ...p, side }, 0.18, 8.4);
      const top = [p.x, y + 8.1, p.z];
      if (previous) out.strings.push({ a: previous, b: top, sag: 0.9, wire: true });
      previous = top;
    }
  };
  const l2 = track.deltaS(z2.s0, z2.s1), l4 = track.deltaS(z4.s0, z4.s1);
  line(z2, 1, 80, l2 - 60, 13);
  line(z4, 1, 40, 620, 5.6);

  // ---------------------------------------------------------------- shrines
  for (const [zone, a, side, beyond] of [[z2, 300, -1, 3.8], [z4, 520, 1, 5.5], [z4, 935, -1, 4.6]]) {
    const s = track.wrapS(zone.s0 + a);
    const p = spot(s, side, beyond, 0.5);
    if (!p) continue;
    const y = place('shrine', { ...p, side }, 0.5, 2.1);
    out.lamps.push({ x: p.x, y: y + 1.3, z: p.z, color: 0xff8a3c, radius: 4.5, power: 0.7 });
  }

  // ---------------------------------------------------------------- farmhouses in the woods
  for (const [a, side, setback] of [[130, -1, 24], [150, -1, 40], [375, 1, 22], [455, -1, 27], [930, 1, 20], [960, -1, 30], [250, 1, 36]]) {
    for (let tries = 0; tries < 8; tries++) {
      const s = track.wrapS(z4.s0 + a + tries * 9);
      const b = tryHouse(site, out, rng, { s, side, type: rng.pick(['stone', 'stone', 'cottage', 'villa']), setback: setback + rng.range(-3, 3), row: 1, detail: 1, jitter: 0.4, margin: 3, maxSlope: 3.6, maxFloors: 2 });
      if (!b) continue;
      const lamp = [b.x + Math.sin(b.rot) * (b.d / 2 + 0.5), b.z + Math.cos(b.rot) * (b.d / 2 + 0.5)];
      out.lamps.push({ x: lamp[0], y: b.floor + 2.8, z: lamp[1], color: 0xffa04a, radius: 7, power: 0.9 });
      out.props.push({ type: 'lantern', x: lamp[0], y: b.floor + 2.8, z: lamp[1], rot: b.rot });
      for (const [type, lx, lz] of [['woodpile', b.w / 2 + 1.4, 0], ['barrel', -b.w / 2 - 0.9, b.d / 2 - 0.6], ['hayBale', -b.w / 2 - 2.6, -1]]) {
        const c = Math.cos(b.rot), sn = Math.sin(b.rot);
        const x = b.x + lx * c + lz * sn, z = b.z - lx * sn + lz * c;
        if (site.clearance(x, z, 14) < 3.4 || site.occupied({ x, z, r: 0.5 })) continue;
        const y = site.ground(x, z);
        out.props.push({ type, x, y, z, rot: b.rot + rng.range(-0.2, 0.2) });
        site.object({ kind: type, x, y, z, r: 0.5, h: 1.2 });
      }
      break;
    }
  }

  // ---------------------------------------------------------------- picnic spots and milestones
  for (const [zone, a, side] of [[z4, 205, 1], [z4, 585, -1], [z4, 1000, 1]]) {
    for (let i = 0; i < 2; i++) {
      const s = track.wrapS(zone.s0 + a + i * 4.6);
      const p = spot(s, side, 6.4 + i * 1.2, 1.3);
      if (p) place('picnic', { ...p, side }, 1.3, 1);
    }
  }
  for (let s = 100; s < track.length; s += 250) {
    if (track.zoneAt(s) === 'Z3' || site.layout.onBridge(s)) continue;
    const side = track.zoneAt(s) === 'Z2' ? -1 : 1;
    const p = spot(s, side, 3.5, 0.2);
    if (p) place('milestone', { ...p, side }, 0.2, 0.8);
  }

  // ---------------------------------------------------------------- dry-stone walls
  for (const [zone, a, length, side, beyond] of [[z4, 90, 70, -1, 6.5], [z4, 280, 90, 1, 6], [z4, 640, 60, -1, 7], [z4, 840, 70, 1, 7.5], [z4, 1040, 30, -1, 5.4], [z2, 40, 60, -1, 3.4]]) {
    let previous = null;
    for (let k = 0; k <= length; k += 3.5) {
      const s = track.wrapS(zone.s0 + a + k);
      const f = track.at(s);
      const p = at(s, side * (f.halfW + beyond + Math.sin(k * 0.13) * 0.5));
      const fine = site.clearance(p.x, p.z, 14) > 3.3 && !site.occupied({ x: p.x, z: p.z, r: 0.4 });
      if (fine && previous && rng.chance(0.93)) out.walls.push({ a: previous, b: [p.x, p.z], h: rng.range(0.62, 0.8), dry: true });
      previous = fine ? [p.x, p.z] : null;
    }
  }
}
