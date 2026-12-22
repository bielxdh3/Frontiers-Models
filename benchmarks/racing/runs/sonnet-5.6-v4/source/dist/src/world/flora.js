// Vegetation in strata: canopy trees in noise-driven groves, saplings, shrub
// clusters, grass tufts and groundcover, plus distant trees on the hills.
// Runs last so it fills in around every building and prop.
import { saturate } from '../core/math.js';
import { createNoise2D } from '../core/rng.js';

const TRUNK = { pine: 0.34, olive: 0.4, cypress: 0.32, palm: 0.3 };

const CANOPY = {
  Z1: { mix: [['pine', 4], ['olive', 4], ['cypress', 2]], density: 0.4, near: 19, far: 48, sides: [1] },
  Z2: { mix: [['pine', 5], ['olive', 3], ['cypress', 2]], density: 0.5, near: 10.5, far: 40, sides: [1] },
  Z3: { mix: [['cypress', 4], ['olive', 4], ['pine', 1]], density: 0.22, near: 9, far: 62, sides: [-1, 1] },
  Z4: { mix: [['pine', 9], ['olive', 5], ['cypress', 3]], density: 0.82, near: 5.2, far: 50, sides: [-1, 1] }
};

export function placeFlora(site, out) {
  const { track, layout, world, terrain } = site;
  const rng = site.rng('flora');
  const noise = createNoise2D(world.seed + '/flora');
  const length = track.length;

  // trees keep their own spacing grid so groves can be denser than structures allow
  const trunks = new Map();
  const spaced = (x, z, min) => {
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (const t of trunks.get((Math.floor(x / 6) + i) * 8192 + Math.floor(z / 6) + j) || []) {
          if ((t[0] - x) ** 2 + (t[1] - z) ** 2 < min * min) return false;
        }
      }
    }
    return true;
  };
  const claim = (x, z) => {
    const key = Math.floor(x / 6) * 8192 + Math.floor(z / 6);
    if (!trunks.has(key)) trunks.set(key, []);
    trunks.get(key).push([x, z]);
  };
  for (const t of out.trees) claim(t.x, t.z);

  const pick = (mix) => {
    let total = 0;
    for (const [, w] of mix) total += w;
    let r = rng.range(0, total);
    for (const [name, w] of mix) if ((r -= w) <= 0) return name;
    return mix[0][0];
  };
  const inset = (s, side) => layout.barrier(s, side) - track.at(s).halfW; // barrier distance past the edge
  const tree = (species, x, z, scale) => {
    if (terrain.inVista(x, z)) return; // keep the mirador's view of the shore open
    const r = TRUNK[species] * scale;
    const { y, sunk } = site.footing(x, z, r);
    out.trees.push({ species, x, y, z, rot: rng.range(0, 6.3), scale });
    claim(x, z);
    site.objects.push({ kind: `tree-${species}`, x, y, z, r, h: 7 * scale, sunk });
  };

  // ---------------------------------------------------------------- canopy
  for (let s = 0; s < length; s += 5.2) {
    const zone = track.zoneAt(s);
    const cfg = CANOPY[zone];
    for (const side of cfg.sides) {
      for (let k = 0; k < (zone === 'Z4' ? 7 : 4); k++) {
        const f = track.at(s + rng.range(-2.6, 2.6));
        const reach = rng() ** 1.35;
        const d = f.halfW + Math.max(cfg.near, inset(f.s, side) + 1.4) + reach * (cfg.far - cfg.near);
        const x = f.x + f.rx * side * d, z = f.z + f.rz * side * d;
        const grove = noise.fbm(x / 34, z / 34, 3);
        if (rng() > cfg.density * saturate((grove - 0.3) * 3.4)) continue;
        if (site.clearance(x, z, 16) < 4.2 || site.coast(x, z) < 4 || terrain.height(x, z) < 1.7) continue;
        if (site.steepness(x, z) > 0.42 || site.occupied({ x, z, r: 2.1 }) || !spaced(x, z, 3.1)) continue;
        let species = pick(cfg.mix);
        const toZ1 = track.deltaS(s, track.startS);
        if (zone === 'Z4' && ((toZ1 > 0 && toZ1 < 520 && rng.chance(0.4)) || rng.chance(0.03))) species = 'palm';
        const young = rng.chance(0.16);
        tree(species, x, z, young ? rng.range(0.42, 0.62) : rng.range(0.8, 1.22));
      }
    }
  }

  // ---------------------------------------------------------------- shrubs and groundcover
  const shrub = (species, x, z, scale, y = null) => {
    out.shrubs.push({ species, x, y: y ?? site.ground(x, z) - 0.05, z, rot: rng.range(0, 6.3), scale });
  };
  const SHRUBS = {
    Z1: [['oleander', 4], ['bougain', 2], ['broad', 2], ['broom', 1], ['herb', 2]],
    Z2: [['broom', 4], ['herb', 3], ['broad', 2], ['agave', 1.5]],
    Z3: [['broad', 3], ['oleander', 2], ['herb', 2], ['bougain', 0.6]],
    Z4: [['broad', 6], ['herb', 4], ['ivy', 3], ['broom', 1.5], ['oleander', 0.8]]
  };
  for (let s = 0; s < length; s += 2.1) {
    const zone = track.zoneAt(s);
    if (layout.onBridge(s)) continue;
    for (const side of [-1, 1]) {
      const tries = zone === 'Z4' ? 3 : zone === 'Z3' ? 1 : 1;
      for (let k = 0; k < tries; k++) {
        const f = track.at(s + rng.range(-1, 1));
        const seaward = side < 0 && (zone === 'Z1' || zone === 'Z2');
        const min = Math.max(zone === 'Z3' ? 8 : 2.7, inset(f.s, side) + 0.75);
        const d = f.halfW + min + rng() ** 1.8 * (zone === 'Z4' ? 30 : seaward ? 7 : 24);
        const x = f.x + f.rx * side * d, z = f.z + f.rz * side * d;
        const clump = noise.fbm(x / 13 + 71, z / 13, 3);
        const chance = zone === 'Z4' ? 0.9 : zone === 'Z3' ? 0.18 : zone === 'Z1' && side < 0 ? 0.04 : 0.45;
        if (rng() > chance * saturate((clump - 0.36) * 3.6)) continue;
        if (site.clearance(x, z, 12) < 2.6 || terrain.height(x, z) < 0.9 || site.coast(x, z) < 2) continue;
        if (site.occupied({ x, z, r: 0.75 }) || !spaced(x, z, 0.8)) continue;
        const species = seaward ? rng.pick(['herb', 'broom', 'broad']) : pick(SHRUBS[zone]);
        const far = saturate((d - f.halfW - 8) / 20);
        shrub(species, x, z, rng.range(0.65, 1.15) * (1 + far * 0.45) * (seaward ? 0.6 : 1));
      }
    }
  }

  // ---------------------------------------------------------------- woodland understory
  // head-high thickets between the trunks close the gaps, so the woods read as a mass
  for (let s = 0; s < length; s += 2.6) {
    if (track.zoneAt(s) !== 'Z4' || layout.onBridge(s)) continue;
    for (const side of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const f = track.at(s + rng.range(-1.3, 1.3));
        const d = f.halfW + Math.max(5.6, inset(f.s, side) + 2.2) + rng() ** 1.4 * 24;
        const x = f.x + f.rx * side * d, z = f.z + f.rz * side * d;
        if (noise.fbm(x / 17 - 40, z / 17 + 12, 3) < 0.46) continue;
        if (site.clearance(x, z, 12) < 3.6 || terrain.height(x, z) < 1.5 || site.coast(x, z) < 3) continue;
        if (site.steepness(x, z) > 0.5 || site.occupied({ x, z, r: 1.3 }) || !spaced(x, z, 1.5)) continue;
        shrub(rng.chance(0.75) ? 'broad' : 'ivy', x, z, rng.range(1.5, 2.6));
      }
    }
  }

  // ---------------------------------------------------------------- grass tufts
  const tuft = (species, x, z, scale) => out.grass.push({ species, x, y: site.ground(x, z) - 0.03, z, rot: rng.range(0, 6.3), scale });
  for (let s = 0; s < length; s += 0.85) {
    const zone = track.zoneAt(s);
    if (zone === 'Z3' || layout.onBridge(s)) continue;
    for (const side of [-1, 1]) {
      const f = track.at(s + rng.range(-0.4, 0.4));
      const gap = inset(f.s, side);
      const clump = noise.fbm(s / 9 + side * 20, side * 3.7, 3);
      const sandy = zone === 'Z1' && side < 0;
      const gravel = zone === 'Z2';
      // tufts hugging the barrier and straggling onto the verge
      if (rng() < saturate((clump - 0.38) * 3) * (gravel ? 0.45 : sandy ? 0.5 : 0.9)) {
        const d = f.halfW + rng.range(Math.max(0.95, gap - 0.9), gap + 1.5);
        const x = f.x + f.rx * side * d, z = f.z + f.rz * side * d;
        if (site.clearance(x, z, 8) > 0.8 && !site.occupied({ x, z, r: 0.2 }) && terrain.height(x, z) > 0.6) {
          tuft(sandy || gravel || (zone === 'Z4' && rng.chance(0.35)) ? 'dryGrass' : 'grass', x, z, rng.range(0.45, 0.85));
        }
      }
      // meadow clumps further out
      if (rng() < (zone === 'Z4' ? 0.75 : 0.4)) {
        const d = f.halfW + gap + 1.2 + rng() ** 1.6 * (sandy ? 7 : 20);
        const x = f.x + f.rx * side * d, z = f.z + f.rz * side * d;
        if (noise.fbm(x / 8, z / 8 + 9, 3) < 0.52) continue;
        if (site.clearance(x, z, 8) < 2 || terrain.height(x, z) < 0.9 || site.coast(x, z) < 3 || site.occupied({ x, z, r: 0.35 })) continue;
        tuft(sandy || zone === 'Z2' || rng.chance(0.3) ? 'dryGrass' : rng.chance(0.18) ? 'herbTuft' : 'grass', x, z, rng.range(0.65, 1.2));
      }
    }
  }

  // ---------------------------------------------------------------- cliff ledges
  for (const run of out.cliffs) {
    for (const { s, column } of run) {
      if (!rng.chance(0.34)) continue;
      const row = rng.int(3, column.length - 2);
      const f = track.at(s);
      const top = row >= column.length - 3;
      // a small clump rooted in a ledge, its base sunk into the rock
      for (let k = rng.int(1, 3); k > 0; k--) {
        const [x, y, z] = column[Math.max(1, row - rng.int(0, 1))];
        const along = rng.range(-0.7, 0.7);
        shrub(rng.pick(top ? ['broom', 'broad', 'ivy'] : ['herb', 'ivy', 'agave', 'ivy', 'broom']), x + f.rx * 0.1 + f.fx * along, z + f.rz * 0.1 + f.fz * along, rng.range(0.4, 0.85), y - 0.38);
      }
    }
  }

  // ---------------------------------------------------------------- distant trees
  for (let x = -760; x <= 760; x += 9.5) {
    for (let z = -560; z <= 380; z += 9.5) {
      const px = x + rng.range(-4, 4), pz = z + rng.range(-4, 4);
      const d = site.farDistance(px, pz);
      if (d < 46 || d > 420) continue;
      const grove = noise.fbm(px / 90 + 5, pz / 90, 4);
      if (rng() > saturate((grove - 0.36) * 4.5) * (d < 120 ? 0.9 : 0.66)) continue;
      if (site.coast(px, pz) < 7 || terrain.height(px, pz) < 2.2 || site.steepness(px, pz) > 0.4) continue;
      if (terrain.inVista(px, pz) || site.occupied({ x: px, z: pz, r: 2.5 })) continue;
      out.farTrees.push({ species: rng.chance(0.62) ? 'pine' : rng.chance(0.55) ? 'cypress' : 'olive', x: px, y: terrain.height(px, pz) - 0.15, z: pz, rot: rng.range(0, 6.3), scale: rng.range(0.75, 1.3) });
    }
  }
  // a few wind-bent pines on the larger islets
  for (const islet of world.def.islets) {
    for (let i = 0; i < islet.r / 3; i++) {
      const a = rng.range(0, 6.3), r = rng.range(0.15, 0.55) * islet.r;
      const x = islet.x + Math.cos(a) * r, z = islet.z + Math.sin(a) * r;
      if (islet.r < 14 || terrain.height(x, z) < 2.2 || site.occupied({ x, z, r: 2 })) continue;
      out.farTrees.push({ species: 'pine', x, y: terrain.height(x, z) - 0.15, z, rot: rng.range(0, 6.3), scale: rng.range(0.55, 0.85) });
    }
  }
}
