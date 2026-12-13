// Time-jump presets. Three honest categories:
//   'model'      – found by searching this application's approximate orbit model (not an official ephemeris)
//   'historical' – a date read from a cited source
//   'schematic'  – involves a hypothetical or illustrative object
//   'definition' – a conventional reference instant
import { nextMoonPhase, nextOpposition, nextPerihelion, findCrossing, lunarEclipseType, solarEclipseType, eclipticLatitudeFrom } from '../core/astro.js';
import { positionKm } from '../core/ephemeris.js';
import { subsolarPoint } from '../core/orientation.js';
import { jdToSimMs, simMsToJD, TIME_RANGE, v3 } from '../core/units.js';
import { MISSIONS, missionEventMs } from './missions.js';

const lat = (jd) => subsolarPoint('earth', jd).lat;

/** Next equinox of the model: the sub-solar latitude on Earth crosses zero. Returns { jd, which: 'march' | 'september' }. */
export function nextEquinox(jd, dir = 1) {
  const t = findCrossing(lat, jd + dir * 0.01, dir, 1, 400);
  if (t === null) return null;
  return { jd: t, which: lat(t + 0.5) > lat(t - 0.5) ? 'march' : 'september' };
}
/** Next solstice of the model: the sub-solar latitude stops changing. Returns { jd, which: 'june' | 'december' }. */
export function nextSolstice(jd, dir = 1) {
  const slope = (t) => (lat(t + 0.5) - lat(t - 0.5)) * 50;
  const t = findCrossing(slope, jd + dir * 0.01, dir, 1, 400);
  if (t === null) return null;
  return { jd: t, which: lat(t) > 0 ? 'june' : 'december' };
}
/**
 * Next eclipse of the model. kind: 'lunar' | 'solar'. Scans up to `maxLunations` syzygies and
 * classifies each with the simplified laboratory geometry. Returns { jd, type } or null.
 */
export function nextEclipse(kind, jd, dir = 1, maxLunations = 30) {
  let t0 = jd + dir * 0.01;
  for (let k = 0; k < maxLunations; k++) {
    const t = nextMoonPhase(kind === 'lunar' ? 180 : 0, t0, dir);
    if (t === null) return null;
    const e = positionKm('earth', t), m = positionKm('moon', t);
    const beta = eclipticLatitudeFrom(m, e), dMoon = v3.dist(m, e), dSun = v3.len(e);
    const r = kind === 'lunar' ? lunarEclipseType(beta, dMoon, dSun) : solarEclipseType(beta, dMoon, dSun);
    if (r.type !== 'none') return { jd: t, type: r.type };
    t0 = t + dir * 2;
  }
  return null;
}

const mission = (id, index) => { const m = MISSIONS.find((x) => x.id === id); return { m, e: m.events[index] }; };
const hist = (id, mid, index, title) => {
  const { m, e } = mission(mid, index);
  return { id, kind: 'historical', title, url: m.url, focus: e.focus, system: !!e.system, find: () => ({ ms: missionEventMs(e) }) };
};

export const EVENT_PRESETS = [
  { id: 'fullMoon', kind: 'model', title: { pt: 'Lua cheia', en: 'Full moon' }, focus: 'moon', find: (jd, dir) => ({ jd: nextMoonPhase(180, jd + dir * 0.01, dir) }) },
  { id: 'newMoon', kind: 'model', title: { pt: 'Lua nova', en: 'New moon' }, focus: 'moon', find: (jd, dir) => ({ jd: nextMoonPhase(0, jd + dir * 0.01, dir) }) },
  { id: 'firstQuarter', kind: 'model', title: { pt: 'Quarto crescente', en: 'First quarter' }, focus: 'moon', find: (jd, dir) => ({ jd: nextMoonPhase(90, jd + dir * 0.01, dir) }) },
  { id: 'lunarEclipse', kind: 'model', title: { pt: 'Eclipse lunar', en: 'Lunar eclipse' }, focus: 'moon', relative: true, find: (jd, dir) => { const r = nextEclipse('lunar', jd, dir); return r ? { jd: r.jd, eclipse: r.type } : null; } },
  { id: 'solarEclipse', kind: 'model', title: { pt: 'Eclipse solar', en: 'Solar eclipse' }, focus: 'earth', relative: true, find: (jd, dir) => { const r = nextEclipse('solar', jd, dir); return r ? { jd: r.jd, eclipse: r.type } : null; } },
  { id: 'equinox', kind: 'model', title: { pt: 'Equinócio', en: 'Equinox' }, focus: 'earth', find: (jd, dir) => { const r = nextEquinox(jd, dir); return r ? { jd: r.jd, season: r.which } : null; } },
  { id: 'solstice', kind: 'model', title: { pt: 'Solstício', en: 'Solstice' }, focus: 'earth', find: (jd, dir) => { const r = nextSolstice(jd, dir); return r ? { jd: r.jd, season: r.which } : null; } },
  { id: 'oppMars', kind: 'model', title: { pt: 'Oposição de Marte', en: 'Opposition of Mars' }, focus: 'mars', find: (jd, dir) => ({ jd: nextOpposition('mars', jd + dir * 0.01, dir) }) },
  { id: 'oppJupiter', kind: 'model', title: { pt: 'Oposição de Júpiter', en: 'Opposition of Jupiter' }, focus: 'jupiter', find: (jd, dir) => ({ jd: nextOpposition('jupiter', jd + dir * 0.01, dir) }) },
  { id: 'oppSaturn', kind: 'model', title: { pt: 'Oposição de Saturno', en: 'Opposition of Saturn' }, focus: 'saturn', find: (jd, dir) => ({ jd: nextOpposition('saturn', jd + dir * 0.01, dir) }) },
  { id: 'earthPerihelion', kind: 'model', title: { pt: 'Periélio da Terra', en: 'Perihelion of Earth' }, focus: 'earth', find: (jd, dir) => ({ jd: nextPerihelion('earth', jd + dir * 0.5, dir, 1) }) },
  { id: 'cometPerihelion', kind: 'schematic', title: { pt: 'Periélio do cometa didático', en: 'Perihelion of the teaching comet' }, focus: 'comet', find: (jd, dir) => ({ jd: nextPerihelion('comet', jd + dir * 0.5, dir, 5) }) },
  hist('apolloLanding', 'apollo11', 1, { pt: 'Apollo 11 pousa na Lua', en: 'Apollo 11 lands on the Moon' }),
  hist('voyager2Neptune', 'voyager2', 4, { pt: 'Voyager 2 em Netuno', en: 'Voyager 2 at Neptune' }),
  hist('cassiniArrival', 'cassini', 1, { pt: 'Cassini chega a Saturno', en: 'Cassini arrives at Saturn' }),
  hist('newHorizonsPluto', 'newhorizons', 2, { pt: 'New Horizons em Plutão', en: 'New Horizons at Pluto' }),
  { id: 'j2000', kind: 'definition', title: { pt: 'Época J2000.0', en: 'Epoch J2000.0' }, focus: 'sun', find: () => ({ ms: Date.parse('2000-01-01T11:58:56Z') }) },
];

/**
 * Resolve a preset from a starting instant. Returns { ms, detail } or null when no event is found
 * inside the supported time range. Never throws.
 */
export function resolveEvent(preset, fromMs, dir = 1) {
  try {
    const r = preset.find(simMsToJD(fromMs), dir);
    if (!r) return null;
    const ms = r.ms !== undefined ? r.ms : (Number.isFinite(r.jd) ? jdToSimMs(r.jd) : NaN);
    if (!Number.isFinite(ms) || ms < TIME_RANGE.MIN_MS || ms > TIME_RANGE.MAX_MS) return null;
    return { ms, eclipse: r.eclipse || null, season: r.season || null };
  } catch { return null; }
}
