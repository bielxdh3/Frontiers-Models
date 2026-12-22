// Boulders: sea stacks and shore rocks (some with foam rings), scree at the
// cliff foot, the ravine under the bridge and the odd field boulder.

export function placeRocks(site, out) {
  const { track, terrain, world } = site;
  const rng = site.rng('rocks');
  const rock = (x, z, r, extra = {}) => {
    const record = { x, z, r, h: r * rng.range(0.75, 1.25), seed: rng.int(1, 1e9), ...extra };
    out.rocks.push(record);
    return record;
  };
  // a sea rock whose underside would hang in clear water gets a footing on the bed
  // (drawn without touching the random stream, so the layout stays put)
  const seat = (record) => {
    const bed = terrain.height(record.x, record.z);
    if (bed >= 0 || record.y - record.h * 0.1 - bed < 0.15) return;
    const top = record.y + record.h * 0.45, h = (top - bed + 0.35) / 1.18;
    out.rocks.push({ x: record.x, z: record.z, r: record.r * 0.8, h, y: top - h, seed: record.seed + 1, sea: true, foot: true });
  };

  // ---------------------------------------------------------------- the shoreline
  const near = (x, z, max) => site.farDistance(x, z) < max;
  const coast = world.def.coast;
  for (let i = 0; i < coast.length; i++) {
    const [ax, az, type] = coast[i];
    const [bx, bz] = coast[(i + 1) % coast.length];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    let nx = dz / len, nz = -dx / len;
    if (site.coast(ax + dx / 2 + nx * 8, az + dz / 2 + nz * 8) > 0) { nx = -nx; nz = -nz; } // point out to sea
    const step = type === 'beach' ? 16 : 6.5;
    for (let a = rng.range(0, step); a < len; a += step * rng.range(0.6, 1.5)) {
      const out_ = type === 'beach' ? rng.range(2, 26) : rng.range(-1.5, 13);
      const x = ax + (dx * a) / len + nx * out_, z = az + (dz * a) / len + nz * out_;
      if (!terrain.inBounds(x, z) || !near(x, z, 190) || site.clearance(x, z, 14) < 6) continue;
      if (type === 'beach' && rng.chance(0.45)) continue;
      const count = rng.int(1, type === 'beach' ? 3 : 4);
      for (let k = 0; k < count; k++) {
        const r = (type === 'beach' ? rng.range(0.4, 1.3) : rng.range(0.7, 3.1)) * (k ? 0.55 : 1);
        const px = x + (k ? rng.range(-3.5, 3.5) : 0), pz = z + (k ? rng.range(-3.5, 3.5) : 0);
        const bed = terrain.height(px, pz);
        const y = bed > 0 ? bed - r * 0.3 : Math.max(bed, -r * 0.45);
        seat(rock(px, pz, r, { y, sea: bed < 0.35 && y + r > 0.15 }));
      }
    }
  }
  // tumbled outcrops right at the water's edge along the beaches
  const tide = site.rng('outcrops');
  for (let i = 0; i < coast.length; i++) {
    const [ax, az, type] = coast[i];
    const [bx, bz] = coast[(i + 1) % coast.length];
    if (type !== 'beach') continue;
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    let nx = dz / len, nz = -dx / len;
    if (site.coast(ax + dx / 2 + nx * 8, az + dz / 2 + nz * 8) > 0) { nx = -nx; nz = -nz; }
    for (let a = tide.range(10, 50); a < len; a += tide.range(48, 80)) {
      const x = ax + (dx * a) / len, z = az + (dz * a) / len;
      if (!terrain.inBounds(x, z) || !near(x, z, 150) || site.clearance(x, z, 14) < 8) continue;
      // find the actual waterline along the outward normal
      let out_ = -12;
      while (out_ < 14 && terrain.height(x + nx * out_, z + nz * out_) > 0.05) out_ += 0.5;
      const count = tide.int(8, 13);
      for (let k = 0; k < count; k++) {
        const r = k < 2 ? tide.range(0.8, 1.35) : tide.range(0.16, 0.55);
        const along = tide.range(-5, 5) * (k < 2 ? 0.5 : 1), across = tide.range(-1.8, 2.6);
        const px = x + (dx / len) * along + nx * (out_ + across), pz = z + (dz / len) * along + nz * (out_ + across);
        const bed = terrain.height(px, pz);
        const y = Math.max(bed, -0.3) - r * 0.22;
        seat(rock(px, pz, r, { y, sea: bed < 0.3, outcrop: true }));
      }
    }
  }

  // shingle along the waterline: small stones half-buried in the sand, in patches
  const shingle = site.rng('shingle');
  for (let i = 0; i < coast.length; i++) {
    const [ax, az, type] = coast[i];
    const [bx, bz] = coast[(i + 1) % coast.length];
    if (type !== 'beach') continue;
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    let nx = dz / len, nz = -dx / len;
    if (site.coast(ax + dx / 2 + nx * 8, az + dz / 2 + nz * 8) > 0) { nx = -nx; nz = -nz; }
    let stony = 0;
    for (let a = 0; a < len; a += shingle.range(0.3, 0.9)) {
      stony = stony > 0 ? stony - 1 : shingle.chance(0.06) ? shingle.int(8, 30) : 0;
      const x = ax + (dx * a) / len, z = az + (dz * a) / len;
      if (!terrain.inBounds(x, z) || !near(x, z, 110) || site.clearance(x, z, 14) < 8) continue;
      let out_ = -12;
      while (out_ < 14 && terrain.height(x + nx * out_, z + nz * out_) > 0.1) out_ += 0.5;
      for (let k = stony ? shingle.int(2, 5) : shingle.int(0, 1); k > 0; k--) {
        const r = shingle.range(0.05, 0.15) * (shingle.chance(0.07) ? 2 : 1);
        const along = shingle.range(-0.6, 0.6), across = shingle.range(-2.4, 1.6);
        const px = x + (dx / len) * along + nx * (out_ + across), pz = z + (dz / len) * along + nz * (out_ + across);
        const bed = terrain.height(px, pz);
        if (bed > -0.7) rock(px, pz, r, { y: bed - r * 0.45, sea: bed < 0.1, shingle: true });
      }
    }
  }

  // rings of rock around the islets
  for (const islet of world.def.islets) {
    const n = Math.round(islet.r * 0.9);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rng.range(-0.2, 0.2);
      const d = islet.r * rng.range(0.78, 1.08);
      const x = islet.x + Math.cos(a) * d, z = islet.z + Math.sin(a) * d;
      if (site.clearance(x, z, 14) < 8) continue;
      const r = rng.range(0.9, islet.r > 20 ? 3.6 : 2.4);
      seat(rock(x, z, r, { y: Math.max(terrain.height(x, z) - r * 0.35, -r * 0.4), sea: true }));
    }
  }

  // ---------------------------------------------------------------- scree at the cliff foot
  for (const run of out.cliffs) {
    for (const { s } of run) {
      const f = track.at(s);
      const drop = (beyond, r, solid) => {
        const d = f.halfW + beyond;
        const x = f.x + f.rx * d + f.fx * rng.range(-0.6, 0.6), z = f.z + f.rz * d + f.fz * rng.range(-0.6, 0.6);
        if (site.clearance(x, z, 12) < 3.05 + r * 0.5) return;
        const record = rock(x, z, r, { y: site.ground(x, z) - r * 0.25, scree: true });
        if (solid) site.object({ kind: 'rock', x, y: record.y, z, r: r * 0.9, h: record.h });
      };
      if (rng.chance(0.75)) drop(rng.range(3.35, 4.1), rng.range(0.1, 0.3), false);
      if (rng.chance(0.1)) { const r = rng.range(0.55, 1.15); drop(3.45 + r * 0.9, r, true); }
    }
  }

  // ---------------------------------------------------------------- ravine and hillsides
  const boulder = (x, z, r) => {
    if (site.clearance(x, z, 16) < 3.6 + r || site.occupied({ x, z, r }, 0.2)) return;
    const bed = terrain.height(x, z);
    if (bed < 0.5) return;
    const record = rock(x, z, r, { y: bed - r * 0.32 });
    site.object({ kind: 'rock', x, y: record.y, z, r: r * 0.85, h: record.h });
  };
  if (track.bridge) {
    const rv = terrain.ravine;
    for (let i = 0; i < 90; i++) {
      const along = rng.range(-90, 90), across = rng.range(-20, 20);
      boulder(rv.x + rv.rx * along - rv.rz * across, rv.z + rv.rz * along + rv.rx * across, rng.range(0.4, 2));
    }
  }
  const z4 = track.zones.find((z) => z.id === 'Z4'), z2 = track.zones.find((z) => z.id === 'Z2');
  for (const [zone, count] of [[z4, 150], [z2, 90]]) {
    const length = track.deltaS(zone.s0, zone.s1);
    for (let i = 0; i < count; i++) {
      const f = track.at(zone.s0 + rng.range(0, length));
      const d = rng.sign() * rng.range(f.halfW + 7, f.halfW + 40);
      boulder(f.x + f.rx * d, f.z + f.rz * d, rng.range(0.35, 1.3));
    }
  }
}
