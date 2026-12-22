// Furniture that follows the racing line around the whole lap: reflectors on the
// barriers, chevrons and warning signs at corners, braking boards and tyre walls.

import { BANNERS } from './waterfront.js';

export function findCorners(track) {
  const corners = [];
  const samples = track.samples;
  const n = samples.length;
  for (let i = 0; i < n; i++) {
    const k = Math.abs(samples[i].curv);
    if (k < 1 / 75) continue;
    let peak = true;
    for (let j = -35; j <= 35 && peak; j++) if (Math.abs(samples[(i + j + n) % n].curv) > k) peak = false;
    if (!peak || corners.some((c) => Math.abs(track.deltaS(c.s, samples[i].s)) < 40)) continue;
    corners.push({ s: samples[i].s, turn: Math.sign(samples[i].curv), radius: 1 / k });
  }
  return corners;
}

export function placeRoadside(site, out) {
  const { track, layout } = site;
  const rng = site.rng('roadside');
  const at = (s, d) => {
    const f = track.at(s);
    return { x: f.x + f.rx * d, z: f.z + f.rz * d, heading: f.heading, halfW: f.halfW };
  };
  const sign = (type, s, side, beyond, r, extra = {}) => {
    const f = track.at(s);
    const p = at(s, side * (f.halfW + beyond));
    if (site.clearance(p.x, p.z, 14) < 3.05 + r || site.occupied({ x: p.x, z: p.z, r })) return false;
    const y = site.ground(p.x, p.z);
    out.props.push({ type, x: p.x, y, z: p.z, rot: Math.atan2(-f.fx, -f.fz), ...extra });
    site.object({ kind: type, x: p.x, y, z: p.z, r, h: 2 });
    return true;
  };
  // where a sign can stand on this side, or null if the cliff or houses are there
  const standoff = (s, side) => {
    const type = layout.barrierType(s, side);
    if (type === 'rock' || type === 'sidewalk' || layout.onBridge(s)) return null;
    return Math.max(3.4, layout.barrier(s, side) - track.at(s).halfW + 0.65);
  };

  const corners = findCorners(track);
  for (const corner of corners) {
    if (track.zoneAt(corner.s) === 'Z3') continue;
    const outer = -corner.turn;
    if (corner.radius < 70) {
      for (const ds of [-11, -3.5, 4, 11.5]) {
        const s = track.wrapS(corner.s + ds);
        const beyond = standoff(s, outer);
        if (beyond) sign('chevron', s, outer, beyond, 0.35, { turn: corner.turn });
      }
    }
    const warn = track.wrapS(corner.s - 75);
    const side = standoff(warn, 1) ? 1 : -1;
    const beyond = standoff(warn, side);
    if (beyond) sign('warnSign', warn, side, beyond, 0.12, { turn: corner.turn });
    if (corner.radius < 55) {
      for (const [ds, label] of [[-50, '50'], [-100, '100']]) {
        const s = track.wrapS(corner.s + ds);
        const b = standoff(s, outer);
        if (b) sign('brakeBoard', s, outer, b, 0.18, { label });
      }
      for (let ds = -8; ds <= 8; ds += 1.5) {
        const s = track.wrapS(corner.s + ds);
        const b = standoff(s, outer);
        if (b) sign('tyreStack', s, outer, b + 0.9, 0.42, { color: Math.round(ds / 1.5) % 2 ? 0xc9342b : 0xece8dd });
      }
    }
  }
  // village entry boards
  const z3 = track.zones.find((z) => z.id === 'Z3');
  sign('placeSign', track.wrapS(z3.s0 - 14), 1, 3.6, 0.3, { label: 'VILA DOURADA' });
  sign('placeSign', track.wrapS(z3.s1 + 16), 1, 4.1, 0.3, { label: 'BOSQUE REAL' });

  // Z2: the climb is race-dressed on the seaward side, with flags beyond the
  // parapet and sponsor banners hung on it
  const z2 = track.zones.find((z) => z.id === 'Z2');
  const climb = track.deltaS(z2.s0, z2.s1);
  for (let a = 6; a < climb; a += 12.5) {
    const s = track.wrapS(z2.s0 + a), beyond = standoff(s, -1);
    if (!beyond) continue;
    const p = at(s, -(track.at(s).halfW + Math.max(3.82, beyond)));
    if (site.clearance(p.x, p.z, 14) < 3.12 || site.occupied({ x: p.x, z: p.z, r: 0.07 })) continue;
    const y = site.ground(p.x, p.z);
    out.props.push({ type: 'flagPole', x: p.x, y, z: p.z, rot: 0 });
    site.object({ kind: 'flagPole', x: p.x, y, z: p.z, r: 0.07, h: 4.4 });
    out.flags.push({ x: p.x, y: y + 4.35, z: p.z, heading: p.heading, color: rng.pick([0xc93a2b, 0x1f6fb0, 0xf2c230, 0xf4f1ea, 0x2f8a63]), seed: rng() });
  }
  for (let a = 20, i = 3; a < climb; a += 34) {
    const s = track.wrapS(z2.s0 + a);
    if (layout.barrierType(s, -1) !== 'parapet') continue;
    out.banners.push({ s, side: -1, length: 6.4, text: BANNERS[i++ % BANNERS.length], color: rng.pick([0x123a66, 0x8d1f1a, 0x1c5c46, 0xe9e2d0]) });
  }

  // no 100 m of the lap is left bare: thin stretches get delineator posts
  const bins = new Array(Math.ceil(track.length / 100)).fill(0);
  for (const p of out.props) bins[Math.floor(track.wrapS(track.project(p.x, p.z, -1, {}).s) / 100)]++;
  for (const b of out.banners) bins[Math.floor(track.wrapS(b.s) / 100)]++;
  for (let i = 0; i < bins.length; i++) {
    for (let k = 0; bins[i] < 14 && k < 32; k++) {
      const s = track.wrapS(i * 100 + 2 + k * 3.1), side = k % 2 ? -1 : 1;
      const use = standoff(s, side) ? side : -side, beyond = standoff(s, use);
      if (beyond && sign('marker', s, use, beyond, 0.08)) bins[i]++;
    }
  }

  // reflectors are fixed to the barriers themselves, so they add no obstacles
  const height = { seawall: 0.66, rail: 0.92, parapet: 0.99, rock: 0.78, guardrail: 0.76, fence: 1.1 };
  for (let s = 3; s < track.length; s += 7.5) {
    for (const side of [-1, 1]) {
      const type = layout.barrierType(s, side);
      if (!(type in height)) continue;
      const p = at(s, side * (layout.barrier(s, side) + (type === 'rock' ? 0.14 : type === 'guardrail' ? 0.07 : 0.05)));
      const y = site.world.roadHeight(s, side * Math.min(layout.barrier(s, side), p.halfW + 4)) + height[type];
      out.reflectors.push({ x: p.x, y, z: p.z, heading: p.heading, color: side > 0 ? 0xd7301f : 0xe9e9e9, phase: rng() });
    }
  }
}
