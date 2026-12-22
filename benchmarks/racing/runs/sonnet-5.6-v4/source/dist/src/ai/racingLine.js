// Minimum-curvature racing line inside the road, plus the speed each car can
// carry along it (cornering limit, then a backward braking pass).
import { clamp, mod } from '../core/math.js';
import { BASE_MU, lowSpeedGrip } from '../physics/vehicle.js';

const G = 9.81;
export const LINE_SPACING = 4;

export function buildRacingLine(world) {
  const { track } = world;
  const n = Math.round(track.length / LINE_SPACING);
  const ds = track.length / n;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const f = track.at(i * ds);
    pts.push({ s: i * ds, x: f.x, z: f.z, rx: f.rx, rz: f.rz, halfW: f.halfW, tanBank: f.tanBank, grade: f.grade });
  }
  const d = new Float64Array(n);
  const lim = pts.map((p) => p.halfW - 1.55);
  const px = (i) => { const p = pts[i]; return p.x + p.rx * d[i]; };
  const pz = (i) => { const p = pts[i]; return p.z + p.rz * d[i]; };
  // multi-resolution relaxation of the bending energy (long waves first)
  for (const stride of [8, 4, 2, 1]) {
    for (let it = 0; it < 420; it++) {
      for (let i = 0; i < n; i++) {
        const a = mod(i - 2 * stride, n), b = mod(i - stride, n), c = mod(i + stride, n), e = mod(i + 2 * stride, n);
        const tx = (4 * (px(b) + px(c)) - (px(a) + px(e))) / 6;
        const tz = (4 * (pz(b) + pz(c)) - (pz(a) + pz(e))) / 6;
        const p = pts[i];
        const move = (tx - px(i)) * p.rx + (tz - pz(i)) * p.rz;
        d[i] = clamp(d[i] + move * 0.55, -lim[i], lim[i]);
      }
    }
  }
  const x = new Float64Array(n), z = new Float64Array(n), curv = new Float64Array(n), hdg = new Float64Array(n);
  for (let i = 0; i < n; i++) { x[i] = px(i); z[i] = pz(i); }
  for (let i = 0; i < n; i++) {
    const p = mod(i - 1, n), q = mod(i + 1, n);
    hdg[i] = Math.atan2(x[q] - x[p], -(z[q] - z[p]));
    const a = mod(i - 2, n), c = mod(i + 2, n);
    const abx = x[i] - x[a], abz = z[i] - z[a], bcx = x[c] - x[i], bcz = z[c] - z[i], acx = x[c] - x[a], acz = z[c] - z[a];
    const cross = abx * bcz - abz * bcx; // positive = turning right
    const l = Math.hypot(abx, abz) * Math.hypot(bcx, bcz) * Math.hypot(acx, acz) || 1;
    curv[i] = (2 * cross) / l;
  }
  return { n, ds, pts, d, x, z, curv, hdg, length: track.length };
}

export function lineAt(line, arr, s) {
  const f = mod(s, line.length) / line.ds;
  const i = Math.floor(f) % line.n, j = (i + 1) % line.n, k = f - Math.floor(f);
  return arr[i] + (arr[j] - arr[i]) * k;
}

/** Heading of the line at s (interpolated without wrap-around artefacts). */
export function lineHeading(line, s) {
  const f = mod(s, line.length) / line.ds;
  const i = Math.floor(f) % line.n, j = (i + 1) % line.n, k = f - Math.floor(f);
  let d = line.hdg[j] - line.hdg[i];
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  return line.hdg[i] + d * k;
}

/** Target speed along the line for one car and skill level. */
export function speedProfile(line, spec, skill) {
  const n = line.n;
  const v = new Float64Array(n);
  const mu = BASE_MU * spec.grip * skill.grip;
  const df = spec.downforce / spec.mass;
  const vmax = spec.topSpeed + 1;
  for (let i = 0; i < n; i++) {
    const k = Math.abs(line.curv[i]);
    const bankHelp = Math.max(-0.05, line.pts[i].tanBank * Math.sign(line.curv[i]));
    // grip depends on the speed we are solving for; a few passes settle it
    let speed = vmax;
    for (let it = 0; it < 4; it++) {
      const grip = mu * lowSpeedGrip(speed);
      const den = k - grip * df;
      speed = den > 1e-4 ? Math.min(vmax, Math.sqrt((G * (grip + bankHelp)) / den)) : vmax;
    }
    v[i] = speed;
  }
  const brakeMax = Math.min(spec.brakeForce / spec.mass, mu * G * 0.9) * skill.brake;
  for (let pass = 0; pass < 3; pass++) {
    for (let i = n - 1; i >= 0; i--) {
      const next = v[(i + 1) % n];
      const lat = (next * next * Math.abs(line.curv[i])) / (mu * lowSpeedGrip(next) * G);
      const circle = Math.sqrt(Math.max(0.18, 1 - lat * lat));
      const a = brakeMax * circle + (spec.drag * next * next) / spec.mass + G * line.pts[i].grade;
      v[i] = Math.min(v[i], Math.sqrt(next * next + 2 * Math.max(2, a) * line.ds));
    }
  }
  return v;
}
