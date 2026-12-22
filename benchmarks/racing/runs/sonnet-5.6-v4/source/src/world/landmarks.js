// The fixed set pieces: start gantry, lighthouse, stone arch bridge and the
// cliff-top overlook. DOM-free; the render side reads the same records.

/**
 * Longitudinal layout of the bridge, shared by placement and rendering:
 * solid abutments, three arches and two piers. Positions are metres from the
 * bridge start.
 */
export function bridgeLayout(track) {
  const length = track.deltaS(track.bridge.s0, track.bridge.s1);
  const abutment = 7, pier = 3.2;
  const span = (length - abutment * 2 - pier * 2) / 3;
  const arches = [0, 1, 2].map((i) => ({ from: abutment + i * (span + pier), to: abutment + i * (span + pier) + span }));
  const piers = [0, 1].map((i) => ({ from: arches[i].to, to: arches[i + 1].from }));
  return { s0: track.bridge.s0, length, abutment, arches, piers };
}

export function placeLandmarks(site, out) {
  gantry(site, out);
  lighthouse(site, out);
  bridge(site, out);
  overlook(site, out);
}

function gantry(site, out) {
  const t = site.track;
  const s = t.startS;
  const f = t.at(s);
  const reach = f.halfW + 3.75;
  const posts = [-1, 1].map((side) => {
    const x = f.x + f.rx * side * reach, z = f.z + f.rz * side * reach;
    const y = site.ground(x, z) - 0.1;
    site.object({ kind: 'gantry-post', x, y, z, r: 0.4, h: 7.6 });
    return { x, y, z };
  });
  out.gantry = { s, x: f.x, y: f.y, z: f.z, rx: f.rx, rz: f.rz, fx: f.fx, fz: f.fz, heading: f.heading, halfW: f.halfW, reach, posts };
  out.lamps.push({ x: f.x, y: f.y + 6, z: f.z, color: 0xfff1dc, radius: 16, power: 1.1 });
}

function lighthouse(site, out) {
  const islet = site.world.def.islets.find((i) => i.name === 'lighthouse');
  const { y, sunk } = site.footing(islet.x, islet.z, 3.4);
  site.object({ kind: 'lighthouse', x: islet.x, y, z: islet.z, r: 3.4, h: 25, sunk });
  // the keeper's house beside the tower
  const hx = islet.x + 8.5, hz = islet.z - 2;
  const house = site.footing(hx, hz, 4);
  site.object({ kind: 'keeper-house', x: hx, y: house.y, z: hz, w: 7, d: 5.5, h: 5, rot: 0.3, sunk: house.sunk });
  out.lighthouse = { x: islet.x, y, z: islet.z, floor: site.ground(islet.x, islet.z), house: { x: hx, y: house.y, z: hz, floor: house.top, rot: 0.3 } };
  out.lamps.push({ x: hx - 2, y: house.top + 2.5, z: hz + 3.4, color: 0xffa04a, radius: 8, power: 1.0 });
}

function bridge(site, out) {
  const t = site.track;
  if (!t.bridge) return;
  const layout = bridgeLayout(t);
  for (const p of layout.piers) {
    const s = t.wrapS(layout.s0 + (p.from + p.to) / 2);
    const f = t.at(s);
    const width = 2 * (f.halfW + 1.5);
    const rot = Math.atan2(f.fx, f.fz);
    let lo = Infinity, hi = -Infinity;
    for (const d of [-width / 2, -width / 4, 0, width / 4, width / 2]) {
      for (const a of [-(p.to - p.from) / 2, (p.to - p.from) / 2]) {
        const y = site.terrain.height(f.x + f.rx * d + f.fx * a, f.z + f.rz * d + f.fz * a);
        lo = Math.min(lo, y); hi = Math.max(hi, y);
      }
    }
    const y = lo - 0.1;
    site.object({ kind: 'bridge-pier', x: f.x, y, z: f.z, w: width, d: p.to - p.from, h: f.y - 1.6 - y, rot, sunk: hi - y + 0.1 });
  }
  out.bridge = layout;
}

function overlook(site, out) {
  const t = site.track;
  const zone = t.zones.find((z) => z.id === 'Z2');
  const s = t.wrapS(site.world.def.vista?.s ?? zone.s0 + 638);
  const f = t.at(s);
  const side = -1;
  const inner = f.halfW + 1.85, depth = 5.6, width = 17;
  const c = site.offset(s, side * (inner + depth / 2));
  const rot = site.facing(s, side);
  const top = site.world.roadHeight(s, side * f.halfW) - 0.02;
  const look = { s, side, x: c.x, z: c.z, rot, width, depth, inner, top };
  out.overlook = look;
  site.reserve({ x: c.x, z: c.z, w: width + 1, d: depth + 1, rot });
  const cos = Math.cos(rot), sin = Math.sin(rot);
  // local +z faces the road; -z is the sea edge
  const at = (lx, lz) => [c.x + lx * cos + lz * sin, c.z - lx * sin + lz * cos];
  const put = (type, lx, lz, r, turn = 0, extra = {}) => {
    const [x, z] = at(lx, lz);
    out.props.push({ type, x, y: top, z, rot: rot + turn, ...extra });
    site.objects.push({ kind: type, x, y: top, z, r, h: 1.5, grounded: false });
  };
  put('bench', -3.5, -0.9, 0.5, Math.PI);
  put('bench', 3.5, -0.9, 0.5, Math.PI);
  put('telescope', 0.4, -depth / 2 + 0.55, 0.25, Math.PI);
  put('infoSign', -6.4, -0.4, 0.3, 0.25);
  put('lampIron', 7.6, -depth / 2 + 0.6, 0.12);
  const [lx, lz] = at(7.6, -depth / 2 + 0.6);
  out.lamps.push({ x: lx, y: top + 3.9, z: lz, color: 0xffa04a, radius: 9, power: 1.0 });
  for (const sx of [-1, 1]) {
    const [x, z] = at(sx * (width / 2 - 0.8), 1.2);
    out.props.push({ type: 'planter', x, y: top, z, rot });
    out.plants.push({ species: 'agave', x, y: top + 0.55, z, rot: sx, scale: 1.1 });
  }
}
