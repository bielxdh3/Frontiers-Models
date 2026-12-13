import { satellites, secular, small } from './elements'

export const DAY = 86400,
  AU = 149597870.7,
  C = 299792.458,
  G = 6.6743e-11
export const J2000 = Date.UTC(2000, 0, 1, 12),
  MIN = Date.UTC(1800, 0, 1),
  MAX = Date.UTC(2050, 0, 1)
export const DATA_DATE = '2026-12-12'
export const planetIds = Object.keys(secular) as Planet[]
export type Planet = keyof typeof secular
export type Moon = keyof typeof satellites
export type Minor = keyof typeof small
export type Id = 'sun' | Planet | Moon | Minor | 'comet'
export type Region = 'belt' | 'kuiper' | 'oort'
export type Pair = readonly [string, string]
export type Kind = 'star' | 'planet' | 'moon' | 'dwarf' | 'asteroid' | 'comet'
export type Body = {
  id: Id
  name: Pair
  kind: Kind
  color: string
  aliases: string
  parent?: Id
  radius: number
  mass?: number
  density?: number
  gravity?: number
  period?: number
  spin?: number
  tilt?: number
  kelvin?: number
  known?: number
  a?: number
  e?: number
  i?: number
  pole?: readonly [number, number]
  ring?: readonly [number, number]
}
export const names: Record<Id | Region, readonly [string, string, string, string?]> = {
  sun: ['Sol', 'Sun', '#ffbc58', 'solis helio estrela star'],
  mercury: ['Mercúrio', 'Mercury', '#c5bab2'],
  venus: ['Vênus', 'Venus', '#ffcf89', 'estrela dalva'],
  earth: ['Terra', 'Earth', '#69bfff', 'gaia mundo world telluric tellus blue planet planeta azul'],
  mars: ['Marte', 'Mars', '#ff8662', 'planeta vermelho red planet'],
  jupiter: ['Júpiter', 'Jupiter', '#eabd98', 'jove'],
  saturn: ['Saturno', 'Saturn', '#ead494', 'anéis rings'],
  uranus: ['Urano', 'Uranus', '#93e4ef'],
  neptune: ['Netuno', 'Neptune', '#779fff', 'neptuno'],
  moon: ['Lua', 'Moon', '#d0d6df', 'luna selene'],
  phobos: ['Fobos', 'Phobos', '#a59380'],
  deimos: ['Deimos', 'Deimos', '#c8b29c'],
  io: ['Io', 'Io', '#f2cc64'],
  europa: ['Europa', 'Europa', '#dfc9ad'],
  ganymede: ['Ganimedes', 'Ganymede', '#b6a394'],
  callisto: ['Calisto', 'Callisto', '#93857a'],
  titan: ['Titã', 'Titan', '#ffbf63'],
  enceladus: ['Encélado', 'Enceladus', '#d1edff'],
  miranda: ['Miranda', 'Miranda', '#c5b9ad'],
  ariel: ['Ariel', 'Ariel', '#d6d9df'],
  umbriel: ['Umbriel', 'Umbriel', '#938889'],
  titania: ['Titânia', 'Titania', '#ddcab9'],
  oberon: ['Oberon', 'Oberon', '#c2aaa3', 'oberão'],
  triton: ['Tritão', 'Triton', '#f1cdca'],
  charon: ['Caronte', 'Charon', '#b9b7b5'],
  ceres: ['Ceres', 'Ceres', '#a6a198', '1 Ceres'],
  pluto: ['Plutão', 'Pluto', '#e9bc9b', '134340'],
  eris: ['Éris', 'Eris', '#d2deee', '136199'],
  haumea: ['Haumea', 'Haumea', '#d0ddde', '136108'],
  makemake: ['Makemake', 'Makemake', '#d99978', '136472'],
  vesta: ['Vesta', 'Vesta', '#a6998f', '4 Vesta'],
  comet: ['Cometa Aurora', 'Comet Aurora', '#99e9fe', 'didático hipotético hypothetical demo'],
  belt: ['Cinturão de asteroides', 'Asteroid belt', '#b7b5b2', 'principal main'],
  kuiper: ['Cinturão de Kuiper', 'Kuiper Belt', '#819fc0', 'transnetunianos'],
  oort: ['Nuvem de Oort', 'Oort Cloud', '#c8dcff', 'cometas'],
}
export function isId(a: unknown): a is Id {
  return typeof a === 'string' && Object.hasOwn(catalog, a)
}
export const regions: Region[] = ['belt', 'kuiper', 'oort']
export const kindNames: Record<Kind | Region, Pair> = {
  star: ['Estrela', 'Star'],
  planet: ['Planeta', 'Planet'],
  moon: ['Lua', 'Moon'],
  dwarf: ['Planeta anão', 'Dwarf planet'],
  asteroid: ['Asteroide', 'Asteroid'],
  comet: ['Cometa hipotético', 'Hypothetical comet'],
  belt: ['Região esquemática', 'Schematic region'],
  kuiper: ['Região esquemática', 'Schematic region'],
  oort: ['Referência conceitual', 'Conceptual reference'],
}
export const giants: Id[] = ['jupiter', 'saturn', 'uranus', 'neptune']
export const major: Id[] = ['sun', ...planetIds]
export const vtad: Id[] = [
  'ariel',
  'callisto',
  'ceres',
  'charon',
  'enceladus',
  'europa',
  'ganymede',
  'io',
  'miranda',
  'oberon',
  'pluto',
  'titan',
  'titania',
  'triton',
  'umbriel',
  'vesta',
]
export const mapped: Id[] = [...major, 'moon', ...vtad]
export const textureCredit = 'Solar System Scope · CC BY 4.0   /   NASA VTAD'
export const catalog = {} as Record<Id, Body>
function add(id: Id, kind: Kind, params: Omit<Body, 'name' | 'id' | 'color' | 'kind' | 'aliases'>) {
  const [pt, en, color, aliases = ''] = names[id]
  catalog[id] = { id, kind, name: [pt, en], color, aliases, ...params }
}
// Physical fields use km, kg, g/cm³, m/s², days, degrees, kelvin.
// JPL physical parameters, mean radii. Atmospheric temperatures from NASA at ~1 bar.
add('sun', 'star', {
  radius: 695700,
  mass: 1.9884e30,
  density: 1.408,
  gravity: 274,
  spin: 25.38,
  tilt: 7.25,
  kelvin: 5772,
  pole: [286.13, 63.87],
})
// Mean radius, mass in 10^24 kg, density, equatorial g, signed spin, obliquity,
// mean °C, IAU satellite count, near-J2000 pole and illustrative main ring radii (km).
const physical: Record<
  Planet,
  [number, number, number, number, number, number, number, number, [number, number], [number, number]?]
> = {
  mercury: [2439.4, 0.330103, 5.4289, 3.7, 58.6462, 0.034, 167, 0, [281.01, 61.416]],
  venus: [6051.8, 4.86731, 5.243, 8.87, -243.018, 177.36, 464, 0, [272.76, 67.16]],
  earth: [6371.0084, 5.97217, 5.5134, 9.8, 0.99726968, 23.44, 15, 1, [0, 90]],
  mars: [3389.5, 0.641691, 3.934, 3.71, 1.02595676, 25.19, -65, 2, [317.681, 52.887]],
  jupiter: [69911, 1898.125, 1.3262, 24.79, 0.41354, 3.13, -110, 115, [268.057, 64.495], [92000, 129000]],
  saturn: [58232, 568.317, 0.6871, 10.44, 0.44401, 26.73, -140, 293, [40.589, 83.537], [66900, 140200]],
  uranus: [25362, 86.8099, 1.27, 8.87, -0.71833, 97.77, -195, 29, [257.311, -15.175], [38000, 51200]],
  neptune: [24622, 102.4092, 1.638, 11.15, 0.67125, 28.32, -200, 16, [299.36, 43.46], [41900, 62930]],
}
for (const id of planetIds) {
  const [[a, e, i], rates] = secular[id]
  const [radius, m, density, gravity, spin, tilt, celsius, known, pole, ring] = physical[id]
  add(id, 'planet', {
    parent: 'sun',
    radius,
    mass: m * 1e24,
    density,
    gravity,
    spin,
    tilt,
    kelvin: celsius + 273.15,
    known,
    pole,
    ring,
    a: a * AU,
    e,
    i,
    period: (36525 * 360) / rates[3],
  })
}
for (const id of Object.keys(small) as Minor[]) {
  const [, , a, e, , , i, , period] = small[id]
  const facts: Record<Minor, Partial<Body> & { radius: number }> = {
    ceres: { radius: 469.7, mass: 9.38416e20, spin: 0.37809042, known: 0, density: 2.162, gravity: 0.27 },
    pluto: {
      radius: 1188.3,
      mass: 1.30246e22,
      spin: -6.3872,
      known: 5,
      density: 1.853,
      gravity: 0.62,
      tilt: 122.53,
      kelvin: 48.15,
      pole: [132.993, -6.163],
    },
    eris: { radius: 1200, mass: 1.66e22, known: 1, density: 2.3, gravity: 0.77 },
    haumea: { radius: 715, mass: 4.006e21, spin: 0.1631, known: 2, density: 2.6, gravity: 0.35 },
    makemake: { radius: 714, spin: 0.937, known: 1 },
    vesta: { radius: 522.77 / 2, mass: 17.2882844e9 / G, density: 3.46, spin: 5.3421276322 / 24 },
  }
  add(id, id === 'vesta' ? 'asteroid' : 'dwarf', { parent: 'sun', ...facts[id], a: a * AU, e, i, period })
}
for (const id of Object.keys(satellites) as Moon[]) {
  const [parent, radius, gm, density, a, e, , , i, , period] = satellites[id]
  add(id, 'moon', {
    parent,
    radius,
    mass: (gm * 1e9) / G,
    density,
    gravity: (gm * 1000) / radius ** 2,
    period,
    spin: period,
    a,
    e,
    i,
  })
}
add('comet', 'comet', {
  parent: 'sun',
  radius: 5,
  spin: 0.55,
  period: Math.sqrt(8 ** 3) * 365.25,
  a: 8 * AU,
  e: 0.91,
  i: 24,
})
export const ids = Object.keys(catalog) as Id[]
export const children = (id: Id) => ids.filter(k => catalog[k].kind === 'moon' && catalog[k].parent === id)
export const host = (id: Id) => (catalog[id].kind === 'moon' ? catalog[id].parent! : id)
export const solarDay = (b: Body) =>
  b.spin && b.period && b.kind !== 'moon' ? 1 / Math.abs(1 / b.spin - 1 / b.period) : undefined
export const diameter = (id: Id) => catalog[id].radius * 2
export const sources = {
  elements: 'https://ssd.jpl.nasa.gov/planets/approx_pos.html',
  planets: 'https://ssd.jpl.nasa.gov/planets/phys_par.html',
  constants: 'https://ssd.jpl.nasa.gov/astro_par.html',
  poles: 'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc',
  temperature: 'https://science.nasa.gov/resource/solar-system-temperatures/',
  moons: 'https://ssd.jpl.nasa.gov/sats/phys_par/',
  satelliteOrbits: 'https://ssd.jpl.nasa.gov/sats/elem/',
  counts: 'https://ssd.jpl.nasa.gov/sats/discovery.html',
  system: 'https://science.nasa.gov/solar-system/solar-system-facts/',
  orbits: 'https://ssd.jpl.nasa.gov/orbits.html',
  textures: 'https://www.solarsystemscope.com/textures/',
  tilt: 'https://science.nasa.gov/learn/heat/resource/earths-spin-tilt-and-orbit/',
  phases: 'https://science.nasa.gov/moon/moon-phases/',
  eclipses: 'https://science.nasa.gov/moon/eclipses/',
  oort: 'https://science.nasa.gov/solar-system/oort-cloud/facts/',
  kuiper: 'https://science.nasa.gov/solar-system/kuiper-belt/facts/',
  belt: 'https://science.nasa.gov/solar-system/asteroids/facts/',
  comet: 'https://science.nasa.gov/solar-system/comets/facts/',
  gravity: 'https://science.nasa.gov/solar-system/orbits-and-keplers-laws/',
  constantsIAU: 'https://arxiv.org/abs/1510.07674',
  rings: 'https://pds-rings.seti.org/saturn/saturn_rings_table.html',
}
export function bodyLink(id: Id | Region) {
  const base = 'https://science.nasa.gov/'
  if (!isId(id) || id === 'comet') return sources[id]
  if (id === 'moon') return base + 'moon/facts/'
  if (id === 'vesta') return base + 'solar-system/asteroids/4-vesta/'
  if (id === 'charon') return base + 'dwarf-planets/pluto/moons/charon/'
  if (['eris', 'makemake', 'haumea'].includes(id)) return base + 'dwarf-planets/' + id + '/'
  if (catalog[id].kind === 'moon') return base + host(id) + '/moons/' + id + '/'
  if (catalog[id].kind === 'dwarf') return base + 'dwarf-planets/' + id + '/facts/'
  return base + id + '/facts/'
}
export const sbdbLink = (id: Minor) =>
  'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=' + small[id][0]
