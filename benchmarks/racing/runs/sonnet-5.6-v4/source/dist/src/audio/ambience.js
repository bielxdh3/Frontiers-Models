// Zone beds cross-faded along the lap (sea and gulls, cliff wind, village,
// woodland), calmer and cricket-heavy at night, plus the church bells.
import { smoothstep } from '../core/math.js';

const BEDS = {
  Z1: { day: { 'amb-surf': 0.95, 'amb-gulls': 0.55 }, night: { 'amb-surf': 0.75, 'amb-crickets': 0.25 } },
  Z2: { day: { 'amb-wind': 0.85, 'amb-surf': 0.3 }, night: { 'amb-wind': 0.55, 'amb-crickets': 0.3, 'amb-surf': 0.25 } },
  Z3: { day: { 'amb-village': 0.75 }, night: { 'amb-village': 0.22, 'amb-crickets': 0.45 } },
  Z4: { day: { 'amb-birds': 0.75, 'amb-cicadas': 0.34 }, night: { 'amb-crickets': 0.85, 'amb-wind': 0.14 } }
};
const BLEND = 140; // metres either side of a zone boundary
const BELL_RANGE = 280;

export class Ambience {
  constructor(mixer, track, church) {
    this.mixer = mixer;
    this.track = track;
    this.church = church;
    const names = ['amb-surf', 'amb-gulls', 'amb-wind', 'amb-village', 'amb-birds', 'amb-cicadas', 'amb-crickets'];
    this.loops = Object.fromEntries(names.map((n) => [n, mixer.loop(mixer.sample(n), mixer.bus.ambience)]));
    if (church) {
      const p = (this.tower = mixer.ctx.createPanner());
      p.panningModel = 'equalpower';
      p.distanceModel = 'linear';
      p.refDistance = 30;
      p.maxDistance = BELL_RANGE;
      p.positionX.value = church.x;
      p.positionY.value = (church.y || 0) + 24;
      p.positionZ.value = church.z;
      p.connect(mixer.bus.ambience);
    }
    this.bellTimer = 6;
  }

  update(dt, s, night, listener) {
    const track = this.track;
    const weights = {};
    let total = 0;
    for (const zone of track.zones) {
      const away = track.inRange(s, zone.s0, zone.s1) ? 0 : Math.min(Math.abs(track.deltaS(s, zone.s0)), Math.abs(track.deltaS(s, zone.s1)));
      total += weights[zone.id] = 1 - smoothstep(0, BLEND, away);
    }
    const mix = {};
    for (const [id, weight] of Object.entries(weights)) {
      if (!weight) continue;
      for (const [name, level] of Object.entries(BEDS[id][night ? 'night' : 'day'])) mix[name] = (mix[name] || 0) + level * Math.sqrt(weight / total);
    }
    for (const [name, loop] of Object.entries(this.loops)) loop.set(mix[name] || 0, 1, 0.4);

    if (!this.tower) return;
    this.bellTimer -= dt;
    if (this.bellTimer <= 0 && Math.hypot(listener.x - this.church.x, listener.z - this.church.z) < BELL_RANGE * 0.9) {
      this.mixer.shot(this.mixer.sample('bells'), this.tower, { gain: night ? 0.55 : 0.9 });
      this.bellTimer = night ? 80 : 45;
    }
  }
}
