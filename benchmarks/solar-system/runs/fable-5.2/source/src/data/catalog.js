// Celestial catalog: stable identifiers, classification, raw physical values with units implied by
// the field name, visual parameters and source keys. No localized prose here (see texts.js).
// Value states: a number, or one of the explicit markers below (never a silent zero).
import { DATA_CHECKED } from './elements.js';

export const NA = Object.freeze({ state: 'na' });                 // not applicable to this kind of body
export const UNAVAILABLE = Object.freeze({ state: 'unavailable' }); // exists, but not included in this bundled dataset
export const UNKNOWN = Object.freeze({ state: 'unknown' });         // not measured / not known

// checked = date this build re-read the page; null = cited from the published reference without re-fetching.
export const SOURCES = {
  jplApprox: { org: 'NASA/JPL SSD', title: 'Approximate Positions of the Planets (Standish & Williams)', url: 'https://ssd.jpl.nasa.gov/planets/approx_pos.html', checked: DATA_CHECKED },
  jplPhys: { org: 'NASA/JPL SSD', title: 'Planetary Physical Parameters', url: 'https://ssd.jpl.nasa.gov/planets/phys_par.html', checked: DATA_CHECKED },
  jplSatElem: { org: 'NASA/JPL SSD', title: 'Planetary Satellite Mean Elements', url: 'https://ssd.jpl.nasa.gov/sats/elem/', checked: DATA_CHECKED },
  jplSatPhys: { org: 'NASA/JPL SSD', title: 'Planetary Satellite Physical Parameters', url: 'https://ssd.jpl.nasa.gov/sats/phys_par/', checked: DATA_CHECKED },
  jplSatDisc: { org: 'NASA/JPL SSD', title: 'Planetary Satellite Discovery Circumstances', url: 'https://ssd.jpl.nasa.gov/sats/discovery.html', checked: DATA_CHECKED },
  sbdb: { org: 'NASA/JPL SSD', title: 'Small-Body Database (SBDB API)', url: 'https://ssd-api.jpl.nasa.gov/doc/sbdb.html', checked: DATA_CHECKED },
  jplOrbits: { org: 'NASA/JPL SSD', title: 'Orbits & Ephemerides', url: 'https://ssd.jpl.nasa.gov/orbits.html', checked: null },
  nssdc: { org: 'NASA NSSDCA', title: 'Planetary Fact Sheets', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/', checked: DATA_CHECKED },
  nssdcRings: { org: 'NASA NSSDCA', title: 'Planetary Rings Fact Sheets', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html', checked: null },
  nasaFacts: { org: 'NASA Science', title: 'Solar System Facts', url: 'https://science.nasa.gov/solar-system/solar-system-facts/', checked: DATA_CHECKED },
  nasaMoons: { org: 'NASA Science', title: 'Moons: Facts', url: 'https://science.nasa.gov/solar-system/moons/facts/', checked: DATA_CHECKED },
  nasaDwarf: { org: 'NASA Science', title: 'Dwarf Planets', url: 'https://science.nasa.gov/dwarf-planets/', checked: DATA_CHECKED },
  nasaKuiper: { org: 'NASA Science', title: 'Kuiper Belt Facts', url: 'https://science.nasa.gov/solar-system/kuiper-belt/facts/', checked: DATA_CHECKED },
  nasaOort: { org: 'NASA Science', title: 'Oort Cloud Facts', url: 'https://science.nasa.gov/solar-system/oort-cloud/facts/', checked: DATA_CHECKED },
  nasaComets: { org: 'NASA Science', title: 'Comet Facts', url: 'https://science.nasa.gov/solar-system/comets/facts/', checked: DATA_CHECKED },
  nasaEclipses: { org: 'NASA Science', title: 'Eclipses and the Moon', url: 'https://science.nasa.gov/moon/eclipses/?lv=true', checked: DATA_CHECKED },
  nasaPhases: { org: 'NASA Science', title: 'Moon Phases', url: 'https://science.nasa.gov/moon/moon-phases/', checked: DATA_CHECKED },
  nasaSeasons: { org: 'NASA Science', title: "Earth's spin, tilt and orbit", url: 'https://science.nasa.gov/learn/heat/resource/earths-spin-tilt-and-orbit/', checked: DATA_CHECKED },
  nasaVoyager: { org: 'NASA Science', title: 'Voyager: Interstellar Mission', url: 'https://science.nasa.gov/mission/voyager/interstellar-mission/', checked: DATA_CHECKED },
  iauRot: { org: 'IAU WGCCRE', title: 'Archinal et al. (2018), Report on Cartographic Coordinates and Rotational Elements: 2015', url: 'https://doi.org/10.1007/s10569-017-9805-5', checked: null },
  almanac: { org: 'USNO / HMNAO', title: 'The Astronomical Almanac — low-precision formulae for the Moon', url: 'https://aa.usno.navy.mil/publications/asa', checked: null },
  lieske: { org: 'Lieske (1998), via Meeus', title: 'Galilean satellite ephemerides E5 — mean motions', url: 'https://doi.org/10.1051/aas:1998182', checked: null },
  irwin2024: { org: 'Irwin et al. (2024), MNRAS 527', title: "Modelling the seasonal cycle of Uranus's colour and magnitude, and comparison with Neptune", url: 'https://doi.org/10.1093/mnras/stad3761', checked: null },
  procedural: { org: 'This application', title: 'Procedurally generated illustrative texture (seeded, generated in the browser)', url: null, checked: DATA_CHECKED },
};

export const MOON_COUNT_NOTE = { asOf: '2026-10', source: 'jplSatDisc', also: 'nasaMoons' };

/** @typedef {'star'|'planet'|'moon'|'dwarf'|'asteroid'|'comet'|'region'} BodyKind */
/** sim: 'full' = simulated body; 'schematic' = contextual structure; 'info' = informational reference. */
const B = [];
const add = (o) => { B.push(Object.freeze(o)); };

add({
  id: 'sun', kind: 'star', sim: 'full', parent: null, color: '#ffd27a', color2: '#ff9a3c',
  R: { mean: 695700, eq: 695700 }, flattening: 0, massKg: 1.9884e30, density: 1.408, albedo: NA,
  temp: { k: 5772, kind: 'effective' }, luminosityW: 3.828e26, spectral: 'G2 V', tiltToEcliptic: 7.25,
  moons: NA, visual: { recipe: 'sun' }, src: ['nssdc', 'iauRot'],
});

const planet = (id, o) => add({ id, kind: 'planet', sim: 'full', parent: 'sun', ...o });
planet('mercury', {
  color: '#9c948a', color2: '#6f6860', R: { eq: 2440.53, mean: 2439.4 }, flattening: 0, massKg: 0.330103e24, density: 5.4289,
  albedo: 0.106, orbitYears: 0.2408467, temp: { k: 440, kind: 'average', lo: 590, hi: 725, rangeKind: 'sunward' },
  moons: { known: 0, shown: [] }, visual: { recipe: 'mercury', bump: 1.0 }, src: ['jplPhys', 'jplApprox', 'nssdc', 'iauRot'],
});
planet('venus', {
  color: '#e6d3a3', color2: '#c9a96a', R: { eq: 6051.8, mean: 6051.8 }, flattening: 0, massKg: 4.86731e24, density: 5.243,
  albedo: 0.65, orbitYears: 0.61519726, temp: { k: 737, kind: 'average' }, pressureBar: 92,
  moons: { known: 0, shown: [] }, visual: { recipe: 'venus', atmo: { color: '#f3e2b8', height: 0.03, strength: 0.75 } }, src: ['jplPhys', 'jplApprox', 'nssdc', 'iauRot'],
});
planet('earth', {
  color: '#4f86d9', color2: '#2f6b3c', R: { eq: 6378.1366, mean: 6371.0084, polar: 6356.7519 }, flattening: 0.0033528, massKg: 5.97217e24, density: 5.5134,
  albedo: 0.367, orbitYears: 1.0000174, temp: { k: 288, kind: 'average' }, pressureBar: 1,
  moons: { known: 1, shown: ['moon'] }, visual: { recipe: 'earth', aux: true, bump: 0.6, atmo: { color: '#6ea8ff', height: 0.028, strength: 1.0 }, night: true },
  src: ['jplPhys', 'jplApprox', 'nssdc', 'iauRot'],
});
planet('mars', {
  color: '#c96a45', color2: '#8a4a30', R: { eq: 3396.19, mean: 3389.50, polar: 3376.20 }, flattening: 0.00589, massKg: 0.641691e24, density: 3.9340,
  albedo: 0.150, orbitYears: 1.8808476, temp: { k: 214, kind: 'average', lo: 184, hi: 242, rangeKind: 'viking1' }, pressureBar: 0.01,
  moons: { known: 2, shown: ['phobos', 'deimos'] }, visual: { recipe: 'mars', bump: 0.8, atmo: { color: '#e0a57c', height: 0.014, strength: 0.3 } },
  src: ['jplPhys', 'jplApprox', 'nssdc', 'iauRot'],
});
planet('jupiter', {
  color: '#d2b48c', color2: '#a9744f', R: { eq: 71492, mean: 69911, polar: 66854 }, flattening: 0.06487, massKg: 1898.125e24, density: 1.3262,
  albedo: 0.52, orbitYears: 11.862615, temp: { k: 165, kind: 'oneBar' }, giant: 'gas',
  moons: { known: 115, shown: ['io', 'europa', 'ganymede', 'callisto'] },
  visual: { recipe: 'jupiter', atmo: { color: '#e9d7b8', height: 0.012, strength: 0.35 }, rings: { profile: 'jupiter', inner: 1.29, outer: 1.81, faint: true } },
  src: ['jplPhys', 'jplApprox', 'nssdc', 'iauRot', 'jplSatDisc'],
});
planet('saturn', {
  color: '#e3cf9b', color2: '#b99b62', R: { eq: 60268, mean: 58232, polar: 54364 }, flattening: 0.09796, massKg: 568.317e24, density: 0.6871,
  albedo: 0.47, orbitYears: 29.447498, temp: { k: 134, kind: 'oneBar' }, giant: 'gas',
  moons: { known: 293, shown: ['enceladus', 'titan'] },
  visual: { recipe: 'saturn', atmo: { color: '#efe0b4', height: 0.012, strength: 0.3 }, rings: { profile: 'saturn', inner: 1.110, outer: 2.330 } },
  src: ['jplPhys', 'jplApprox', 'nssdc', 'iauRot', 'jplSatDisc', 'nssdcRings'],
});
planet('uranus', {
  color: '#a6e0e3', color2: '#74c3cc', R: { eq: 25559, mean: 25362, polar: 24973 }, flattening: 0.02293, massKg: 86.8099e24, density: 1.270,
  albedo: 0.51, orbitYears: 84.016846, temp: { k: 76, kind: 'oneBar' }, giant: 'ice',
  moons: { known: 29, shown: ['miranda', 'ariel', 'umbriel', 'titania', 'oberon'] },
  visual: { recipe: 'uranus', atmo: { color: '#c9f1f2', height: 0.012, strength: 0.35 }, rings: { profile: 'uranus', inner: 1.60, outer: 2.02, faint: true } },
  src: ['jplPhys', 'jplApprox', 'nssdc', 'iauRot', 'jplSatDisc', 'nssdcRings'],
});
planet('neptune', {
  color: '#6f9de0', color2: '#3f63c4', R: { eq: 24764, mean: 24622, polar: 24341 }, flattening: 0.01708, massKg: 102.4092e24, density: 1.638,
  albedo: 0.41, orbitYears: 164.79132, temp: { k: 72, kind: 'oneBar' }, giant: 'ice',
  moons: { known: 16, shown: ['triton'] },
  visual: { recipe: 'neptune', atmo: { color: '#a9c8ff', height: 0.012, strength: 0.35 }, rings: { profile: 'neptune', inner: 1.65, outer: 2.56, faint: true }, natural: { tint: [0.72, 0.9, 0.98], amount: 0.62 } },
  src: ['jplPhys', 'jplApprox', 'nssdc', 'iauRot', 'jplSatDisc', 'irwin2024', 'nssdcRings'],
});

const moon = (id, parent, o) => add({ id, kind: 'moon', sim: 'full', parent, moons: NA, ...o });
moon('moon', 'earth', {
  color: '#b9b6b0', color2: '#7f7c78', R: { mean: 1737.4 }, density: 3.344, albedo: 0.12,
  temp: { kind: 'range', lo: 95, hi: 390, rangeKind: 'equatorDiurnal' }, tiltToOrbit: 6.68,
  visual: { recipe: 'moon', bump: 1.0 }, src: ['jplSatPhys', 'almanac', 'nssdc', 'jplSatElem', 'iauRot'],
});
moon('phobos', 'mars', { color: '#7d736b', color2: '#5a524c', R: { mean: 11.08 }, shape: [1.18, 0.83, 1.0], irregular: 0.16, density: 1.872, temp: UNAVAILABLE, visual: { recipe: 'phobos', bump: 1.4 }, src: ['jplSatPhys', 'jplSatElem', 'nssdc'] });
moon('deimos', 'mars', { color: '#8f867c', color2: '#6b635b', R: { mean: 6.2 }, shape: [1.2, 0.84, 0.98], irregular: 0.12, density: 1.471, temp: UNAVAILABLE, visual: { recipe: 'deimos', bump: 1.0 }, src: ['jplSatPhys', 'jplSatElem', 'nssdc'] });
moon('io', 'jupiter', { color: '#e3cf5f', color2: '#c9862e', R: { mean: 1821.49 }, density: 3.5276, temp: UNAVAILABLE, visual: { recipe: 'io', bump: 0.4 }, src: ['jplSatPhys', 'jplSatElem', 'lieske'] });
moon('europa', 'jupiter', { color: '#d8cfc0', color2: '#9a6f52', R: { mean: 1560.80 }, density: 3.0130, temp: UNAVAILABLE, visual: { recipe: 'europa', bump: 0.3 }, src: ['jplSatPhys', 'jplSatElem', 'lieske'] });
moon('ganymede', 'jupiter', { color: '#a99f90', color2: '#6f665c', R: { mean: 2631.20 }, density: 1.9416, temp: UNAVAILABLE, visual: { recipe: 'ganymede', bump: 0.6 }, src: ['jplSatPhys', 'jplSatElem', 'lieske'] });
moon('callisto', 'jupiter', { color: '#6e6257', color2: '#4a4139', R: { mean: 2410.30 }, density: 1.8340, temp: UNAVAILABLE, visual: { recipe: 'callisto', bump: 0.8 }, src: ['jplSatPhys', 'jplSatElem', 'lieske'] });
moon('enceladus', 'saturn', { color: '#f2f5f7', color2: '#bcd6e6', R: { mean: 252.10 }, density: 1.6097, temp: UNAVAILABLE, visual: { recipe: 'enceladus', bump: 0.5 }, src: ['jplSatPhys', 'jplSatElem'] });
moon('titan', 'saturn', { color: '#d99a3d', color2: '#a86a1f', R: { mean: 2574.76 }, density: 1.8814, temp: UNAVAILABLE, visual: { recipe: 'titan', atmo: { color: '#e9a851', height: 0.09, strength: 1.0, outer: '#8d93e0' } }, src: ['jplSatPhys', 'jplSatElem'] });
moon('miranda', 'uranus', { color: '#b7b7ba', color2: '#8a8a8f', R: { mean: 235.8 }, density: 1.178, temp: UNAVAILABLE, illustrative: true, visual: { recipe: 'miranda', bump: 0.9 }, src: ['jplSatPhys', 'jplSatElem'] });
moon('ariel', 'uranus', { color: '#c4c2bf', color2: '#94918d', R: { mean: 578.9 }, density: 1.539, temp: UNAVAILABLE, illustrative: true, visual: { recipe: 'ariel', bump: 0.7 }, src: ['jplSatPhys', 'jplSatElem'] });
moon('umbriel', 'uranus', { color: '#77777a', color2: '#55555a', R: { mean: 584.7 }, density: 1.523, temp: UNAVAILABLE, illustrative: true, visual: { recipe: 'umbriel', bump: 0.7 }, src: ['jplSatPhys', 'jplSatElem'] });
moon('titania', 'uranus', { color: '#a8a29c', color2: '#7d7770', R: { mean: 788.9 }, density: 1.653, temp: UNAVAILABLE, illustrative: true, visual: { recipe: 'titania', bump: 0.7 }, src: ['jplSatPhys', 'jplSatElem'] });
moon('oberon', 'uranus', { color: '#9a8f88', color2: '#6e645e', R: { mean: 761.4 }, density: 1.664, temp: UNAVAILABLE, illustrative: true, visual: { recipe: 'oberon', bump: 0.7 }, src: ['jplSatPhys', 'jplSatElem'] });
moon('triton', 'neptune', { color: '#cdb9b4', color2: '#8fa3a8', R: { mean: 1352.60 }, density: 2.0649, temp: UNAVAILABLE, visual: { recipe: 'triton', bump: 0.5 }, src: ['jplSatPhys', 'jplSatElem', 'nssdc'] });
// Charon: density derived here from the JPL GM (106.1 km^3/s^2) and mean radius (606.0 km); the
// tabulated figure transcribed for it (1.853) is Pluto's value and is inconsistent with that GM and radius.
moon('charon', 'pluto', { color: '#9a9896', color2: '#6b5049', R: { mean: 606.0 }, density: 1.705, derived: ['density'], temp: UNAVAILABLE, visual: { recipe: 'charon', bump: 0.7 }, src: ['jplSatPhys', 'jplSatElem'] });

const dwarf = (id, o) => add({ id, kind: 'dwarf', sim: 'full', parent: 'sun', ...o });
dwarf('ceres', {
  // shape = local-axis radii (prime-meridian axis, pole, third axis) as fractions of the draw radius
  color: '#8a8782', color2: '#5f5c58', R: { eq: 482.1, mean: 469.7 }, shape: [1, 0.925, 1], massKg: 938.416e18, density: 2.162, albedo: 0.090, orbitYears: 4.61,
  temp: UNAVAILABLE, moons: { known: 0, shown: [] }, visual: { recipe: 'ceres', bump: 0.9 }, src: ['jplPhys', 'sbdb', 'iauRot', 'nasaMoons'],
});
dwarf('pluto', {
  color: '#c9a98a', color2: '#7a4a3a', R: { eq: 1188.3, mean: 1188.3 }, massKg: 13024.6e18, density: 1.853, albedo: 0.3, orbitYears: 247.92065,
  temp: { kind: 'range', lo: 24, hi: 38, rangeKind: 'surface' }, moons: { known: 5, shown: ['charon'] },
  visual: { recipe: 'pluto', bump: 0.6, atmo: { color: '#a8c6ff', height: 0.025, strength: 0.1 } }, src: ['jplPhys', 'sbdb', 'iauRot', 'nssdc', 'jplSatDisc'],
});
dwarf('haumea', {
  color: '#e9ecef', color2: '#a3564a', R: { eq: 870, mean: 715 }, shape: [1.33, 0.59, 0.98], massKg: 4006e18, density: 2.6, albedo: 0.72, orbitYears: 284.81,
  temp: UNAVAILABLE, moons: { known: 2, shown: [] }, illustrative: true, uncertain: ['R', 'density', 'shape'],
  visual: { recipe: 'haumea', bump: 0.3 }, src: ['jplPhys', 'sbdb', 'nasaMoons'],
});
dwarf('makemake', {
  color: '#c08a6c', color2: '#8c5a44', R: { eq: 717, mean: 714 }, massKg: 3100e18, density: 2.1, albedo: 0.81, orbitYears: 307.54,
  temp: UNAVAILABLE, moons: { known: 1, shown: [], provisional: true }, illustrative: true, uncertain: ['massKg', 'density'],
  visual: { recipe: 'makemake', bump: 0.3 }, src: ['jplPhys', 'sbdb', 'nasaMoons'],
});
dwarf('eris', {
  color: '#e6e4e0', color2: '#b9b6b0', R: { eq: 1200, mean: 1200, sigma: 50 }, massKg: 16600e18, density: 2.3, albedo: 0.84, orbitYears: 557.56,
  temp: UNAVAILABLE, moons: { known: 1, shown: [] }, illustrative: true, uncertain: ['R', 'density', 'rotation'],
  visual: { recipe: 'eris', bump: 0.2 }, src: ['jplPhys', 'sbdb', 'nasaDwarf'],
});

add({
  id: 'vesta', kind: 'asteroid', sim: 'full', parent: 'sun', color: '#a39f98', color2: '#6f6b65',
  R: { mean: 261.385, eq: 284.62 }, shape: [1, 0.795, 0.974], irregular: 0.07, density: 3.460, albedo: 0.4228, orbitYears: 1325.389042911101 / 365.25,
  temp: UNAVAILABLE, moons: { known: 0, shown: [] }, visual: { recipe: 'vesta', bump: 1.2 }, src: ['sbdb', 'iauRot'],
});
add({
  id: 'comet', kind: 'comet', sim: 'full', parent: 'sun', hypothetical: true, color: '#bfe3ff', color2: '#fff1c9',
  R: { mean: 2.5 }, shape: [1.3, 0.8, 0.9], irregular: 0.3, density: UNKNOWN, albedo: UNKNOWN, temp: NA, moons: NA,
  illustrative: true, visual: { recipe: 'comet', bump: 1.5 }, src: ['nasaComets'],
});

// Schematic contextual structures (rendered as representative particles / regions, never as catalogued objects).
const region = (id, o) => add({ id, kind: 'region', sim: 'schematic', parent: 'sun', ...o });
region('asteroidBelt', { color: '#a89a86', extentAu: [2.1, 3.3], layer: 'belts', src: ['nasaFacts'] });
region('kuiperBelt', { color: '#8fa7c4', extentAu: [30, 50], layer: 'belts', src: ['nasaKuiper'] });
region('heliosphere', { color: '#7fd0e6', extentAu: [80, 122], layer: 'heliosphere', src: ['nasaFacts', 'nasaVoyager'] });
region('oortCloud', { color: '#9fb4d8', extentAu: [2000, 100000], layer: 'oort', src: ['nasaOort', 'nasaFacts'] });

export const BODIES = Object.freeze(B);
export const BODY = Object.freeze(Object.fromEntries(B.map((b) => [b.id, b])));
export const SIMULATED = BODIES.filter((b) => b.sim === 'full');
export const SIM_IDS = SIMULATED.map((b) => b.id);
export const MAJOR_IDS = ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'moon'];
export const childrenOf = (id) => BODIES.filter((b) => b.parent === id && b.sim === 'full' && b.kind === 'moon').map((b) => b.id);
/** Radius used to draw and frame a body: equatorial where defined, otherwise the volumetric mean. */
export const drawRadiusKm = (b) => b.R.eq ?? b.R.mean;

export const GROUPS = [
  { id: 'star', kinds: ['star'] },
  { id: 'planets', kinds: ['planet'] },
  { id: 'moons', kinds: ['moon'] },
  { id: 'dwarfs', kinds: ['dwarf'] },
  { id: 'small', kinds: ['asteroid', 'comet'] },
  { id: 'regions', kinds: ['region'] },
];

// Ring geometry in units of the planet's equatorial radius (NSSDCA ring fact sheets; Saturn radii in km / 60268).
export const RING_FEATURES = {
  saturn: [
    { id: 'D', inner: 1.110, outer: 1.236 }, { id: 'C', inner: 1.239, outer: 1.527 }, { id: 'B', inner: 1.527, outer: 1.951 },
    { id: 'cassini', inner: 1.951, outer: 2.027, gap: true }, { id: 'A', inner: 2.027, outer: 2.269 },
    { id: 'encke', inner: 2.2139, outer: 2.2193, gap: true }, { id: 'keeler', inner: 2.2646, outer: 2.2653, gap: true }, { id: 'F', inner: 2.324, outer: 2.328 },
  ],
  uranus: [1.637, 1.652, 1.666, 1.750, 1.786, 1.834, 1.863, 1.900, 2.006], // 6,5,4,alpha,beta,eta,gamma,delta,epsilon
  jupiter: [{ id: 'halo', inner: 1.29, outer: 1.72 }, { id: 'main', inner: 1.72, outer: 1.81 }],
  neptune: [1.692, 2.148, 2.32, 2.541], // Galle, Le Verrier, Arago, Adams
};
