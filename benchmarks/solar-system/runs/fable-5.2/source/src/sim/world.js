// World state: one deterministic snapshot of every simulated body for the current instant.
// Physical values (km, ecliptic J2000) and display values (du, renderer axes) are kept side by side
// and never mixed: tools read `km`, the renderer reads `pos`.
import { simMsToJD, eclToRender, v3, AU_KM, tierOfMs, DEG } from '../core/units.js';
import { positionKm, relativeKm, PARENT, systemBarycenterKm, moonGeocentricKm } from '../core/ephemeris.js';
import { bodyAxes, isLocked, rotationPeriodHours } from '../core/orientation.js';
import { ScaleMapper } from '../core/scale.js';
import { SIMULATED, BODY, drawRadiusKm } from '../data/catalog.js';
import { BARY_FRACTION, GM } from '../data/elements.js';

export const FRAMES = ['sun', 'earth'];

export class World {
  constructor() {
    this.scale = new ScaleMapper();
    this.simMs = NaN;
    this.jd = NaN;
    this.tier = 'primary';
    this.frame = 'sun';
    this.frameOrigin = [0, 0, 0];       // heliocentric display position of the frame's centre
    this.bodies = {};
    this.list = [];
    const order = [...SIMULATED].sort((a, b) => depth(a.id) - depth(b.id));
    for (const def of order) {
      const s = {
        id: def.id, def, parent: def.parent, radiusKm: drawRadiusKm(def),
        km: [0, 0, 0], rel: [0, 0, 0], helio: [0, 0, 0], pos: [0, 0, 0],
        radius: 1, distSunKm: 0, sunDir: [0, 1, 0],
        axes: { pole: [0, 0, 1], pm: [1, 0, 0], east: [0, 1, 0], spin: 1 },
        ax: [1, 0, 0], ay: [0, 1, 0], az: [0, 0, 1],            // local X (prime meridian), Y (pole), Z in renderer axes
        shape: def.shape || [1, 1 - (def.flattening || 0), 1],   // local-axis radii as fractions of the draw radius
        spinRate: 0,                                             // free rotation rate, rad per second (0 when tidally locked)
      };
      const ph = isLocked(def.id) ? null : rotationPeriodHours(def.id);
      if (ph) s.spinRate = (2 * Math.PI) / (ph * 3600);
      this.bodies[def.id] = s; this.list.push(s);
    }
    this.barycenters = {
      earth: { id: 'emb', of: 'earth', partner: 'moon', km: [0, 0, 0], pos: [0, 0, 0], insideParent: true },
      pluto: { id: 'plb', of: 'pluto', partner: 'charon', km: [0, 0, 0], pos: [0, 0, 0], insideParent: false },
    };
    this._dirty = true;
  }

  /** Recompute everything for a simulation instant (ms, UTC-labelled). Cheap enough to call every frame. */
  update(simMs, force = false) {
    if (!force && simMs === this.simMs && !this._dirty) return false;
    this.simMs = simMs; this.jd = simMsToJD(simMs); this.tier = tierOfMs(simMs); this._dirty = false;
    const jd = this.jd, sc = this.scale;
    for (const b of this.list) {
      if (b.id === 'sun') { b.km[0] = b.km[1] = b.km[2] = 0; b.helio[0] = b.helio[1] = b.helio[2] = 0; }
      else if (b.parent === 'sun') { positionKm(b.id, jd, b.km); v3.copy(b.km, b.rel); sc.helio(b.km, b.helio); }
      else {
        const par = this.bodies[b.parent];
        relativeKm(b.id, jd, b.rel); v3.add(par.km, b.rel, b.km);
        sc.local(b.rel, par.radiusKm, b.helio); v3.add(par.helio, b.helio, b.helio);
      }
      b.radius = sc.radius(b.radiusKm);
      b.distSunKm = v3.len(b.km);
      if (b.id !== 'sun') { eclToRender(b.km, b.sunDir); v3.norm(v3.scale(b.sunDir, -1, b.sunDir), b.sunDir); }
      bodyAxes(b.id, jd, b.axes);
      eclToRender(b.axes.pm, b.ax); eclToRender(b.axes.pole, b.ay); v3.cross(b.ax, b.ay, b.az);
    }
    const origin = this.bodies[this.frame] ? this.bodies[this.frame].helio : [0, 0, 0];
    v3.copy(origin, this.frameOrigin);
    for (const b of this.list) v3.sub(b.helio, this.frameOrigin, b.pos);
    for (const bc of Object.values(this.barycenters)) {
      const par = this.bodies[bc.of], mu = bc.of === 'earth' ? BARY_FRACTION.moon : BARY_FRACTION.charon;
      const off = v3.scale(this.bodies[bc.partner].rel, mu);
      v3.add(par.km, off, bc.km);
      bc.offsetKm = v3.len(off); bc.insideParent = bc.offsetKm < par.radiusKm;
      v3.add(par.pos, sc.local(off, par.radiusKm), bc.pos);
    }
    return true;
  }
  invalidate() { this._dirty = true; }
  setFrame(frame) { if (FRAMES.includes(frame) && frame !== this.frame) { this.frame = frame; this._dirty = true; } }

  /** Display position (frame-relative, renderer axes) of an arbitrary heliocentric point in km. */
  displayOfHelio(km, out = [0, 0, 0]) { return v3.sub(this.scale.helio(km, out), this.frameOrigin, out); }
  /**
   * Display position of a body at another instant, expressed in the frame as it is NOW translated by
   * the frame centre's position at THAT instant. Used for trails (shows apparent motion in the frame).
   */
  displayAt(id, jd, out = [0, 0, 0]) {
    const sc = this.scale, def = BODY[id];
    const helio = (bid, o) => {
      const p = PARENT[bid];
      if (bid === 'sun') { o[0] = o[1] = o[2] = 0; return o; }
      if (p === 'sun') return sc.helio(positionKm(bid, jd), o);
      const ph = helio(p, [0, 0, 0]);
      return v3.add(ph, sc.local(relativeKm(bid, jd), drawRadiusKm(BODY[p])), o);
    };
    helio(def.id, out);
    if (this.frame !== 'sun') v3.sub(out, helio(this.frame, [0, 0, 0]), out);
    return out;
  }
  get(id) { return this.bodies[id]; }
  /** Sunlight relative to Earth's mean distance (inverse-square law): 1 at 1 au. */
  sunlight(id) { const b = this.bodies[id]; return b && b.distSunKm > 0 ? (AU_KM / b.distSunKm) ** 2 : null; }
}

function depth(id) { let d = 0, p = PARENT[id]; while (p) { d++; p = PARENT[p]; } return d; }
