import { AU, DAY, DEG, TAU, Y, X, Z, add, sub, mul, rotate } from './math.js'

// Mean radii, standard gravitational parameters, sidereal hours,
// obliquity and Kepler elements. The y-axis is ecliptic north.
export const catalog = {}
function entry(key, en, pt, r, mu, hours, tilt, kind, detail, ptDetail, orbit = null, parent = null) {
  catalog[key] = { key, en, pt, r, mu, hours, tilt, kind, detail, ptDetail, orbit, parent }
}
entry(
  'sun',
  'Sun',
  'Sol',
  695700,
  132712440041,
  609.12,
  7.25,
  'star',
  'The light on your face left this surface eight minutes ago.',
  'A luz que chega ao seu rosto saiu daqui há oito minutos.',
)
// a in AU, eccentricity, inclination, mean longitude, longitude of periapsis, ascending node
entry(
  'mercury',
  'Mercury',
  'Mercúrio',
  2439.4,
  22031.86855,
  1407.51,
  0.034,
  'rock',
  'Here the Sun can stop in the sky and briefly reverse direction.',
  'Aqui o Sol pode parar no céu e até andar para trás por um instante.',
  [0.38709927, 0.20563593, 7.004979, 252.25032, 77.4578, 48.3308],
  'sun',
)
entry(
  'venus',
  'Venus',
  'Vênus',
  6051.8,
  324858.592,
  5832.54,
  177.36,
  'haze',
  'Venus takes longer to turn once than to circle the Sun.',
  'Vênus leva mais tempo para girar sobre si do que para dar a volta no Sol.',
  [0.72333566, 0.00677672, 3.39468, 181.9791, 131.6025, 76.6798],
  'sun',
)
entry(
  'earth',
  'Earth',
  'Terra',
  6371,
  398600.4355,
  23.93447,
  23.439,
  'rock',
  'Every ocean you see shares a single, unbroken surface.',
  'Todos os oceanos que você vê formam uma única superfície contínua.',
  [1.00000261, 0.01671123, -0.0000153, 100.46457, 102.93768, 0],
  'sun',
)
entry(
  'mars',
  'Mars',
  'Marte',
  3389.5,
  42828.3758,
  24.62296,
  25.19,
  'rock',
  'Valles Marineris cuts a canyon more than 4,000 km long.',
  'O desfiladeiro de Valles Marineris se estende por mais de 4.000 km.',
  [1.52371034, 0.0933941, 1.84969, -4.55343, -23.94363, 49.55954],
  'sun',
)
entry(
  'jupiter',
  'Jupiter',
  'Júpiter',
  69911,
  126686531.9,
  9.925,
  3.13,
  'gas',
  'The Great Red Spot is a storm wider than Earth.',
  'A Grande Mancha Vermelha é uma tempestade maior que a Terra.',
  [5.202887, 0.04838624, 1.304397, 34.39644, 14.72848, 100.4739],
  'sun',
)
entry(
  'saturn',
  'Saturn',
  'Saturno',
  58232,
  37931206.2,
  10.55,
  26.73,
  'gas',
  'A sheet of ice fragments spans more than twice the width of the planet.',
  'Uma camada de fragmentos de gelo se estende por mais que o dobro do diâmetro do planeta.',
  [9.53667594, 0.05386179, 2.48599, 49.95424, 92.59888, 113.6624],
  'sun',
)
entry(
  'uranus',
  'Uranus',
  'Urano',
  25362,
  5793951.3,
  17.24,
  97.77,
  'gas',
  'A summer at the pole means 42 years of sunlight.',
  'Um verão no polo significa 42 anos de luz solar.',
  [19.1891646, 0.04725744, 0.77264, 313.2381, 170.95428, 74.01693],
  'sun',
)
entry(
  'neptune',
  'Neptune',
  'Netuno',
  24622,
  6835099.5,
  16.11,
  28.32,
  'gas',
  'The fastest winds in the Solar System race across these clouds.',
  'Os ventos mais rápidos do Sistema Solar atravessam estas nuvens.',
  [30.0699228, 0.00859048, 1.77004, -55.12003, 44.96476, 131.78423],
  'sun',
)
entry(
  'pluto',
  'Pluto',
  'Plutão',
  1188.3,
  869.6138,
  153.2928,
  122.53,
  'ice',
  'A glacier of nitrogen fills the western half of the bright heart.',
  'Uma geleira de nitrogênio ocupa a metade oeste do coração claro.',
  [39.482, 0.2488, 17.14, 238.93, 224.07, 110.3],
  'sun',
)
// Satellite semimajor axes are in km. Phases illustrate the systems.
entry(
  'moon',
  'Moon',
  'Lua',
  1737.4,
  4902.8001,
  655.728,
  6.68,
  'rock',
  'The dark seas are vast plains of ancient lava.',
  'Os mares escuros são imensas planícies de lava antiga.',
  [384400, 0.0549, 5.145, 160, 83.35, 125.08],
  'earth',
)
entry(
  'io',
  'Io',
  'Io',
  1821.49,
  5959.916,
  42.459,
  0.05,
  'rock',
  'Jupiter’s pull flexes Io enough to fuel hundreds of volcanoes.',
  'A gravidade de Júpiter deforma Io e alimenta centenas de vulcões.',
  [421800, 0.0041, 0.036, 235, 84, 43],
  'jupiter',
)
entry(
  'europa',
  'Europa',
  'Europa',
  1560.8,
  3202.739,
  85.228,
  0.1,
  'ice',
  'Long fractures trace the pull of Jupiter across the ice.',
  'Fraturas longas registram a atração de Júpiter sobre o gelo.',
  [671100, 0.0094, 0.466, 48, 88, 219],
  'jupiter',
)
entry(
  'ganymede',
  'Ganymede',
  'Ganimedes',
  2631.2,
  9887.834,
  171.71,
  0.33,
  'ice',
  'The largest moon in the Solar System has its own magnetic field.',
  'A maior lua do Sistema Solar tem campo magnético próprio.',
  [1070400, 0.0013, 0.177, 118, 192, 63],
  'jupiter',
)
entry(
  'callisto',
  'Callisto',
  'Calisto',
  2410.3,
  7179.289,
  400.536,
  0.0,
  'ice',
  'Almost every bright scar marks an ancient impact.',
  'Quase toda cicatriz clara marca um impacto antigo.',
  [1882700, 0.0074, 0.192, 326, 52, 298],
  'jupiter',
)
entry(
  'titan',
  'Titan',
  'Titã',
  2574.73,
  8978.138,
  382.69,
  0.3,
  'haze',
  'Methane rain feeds lakes hidden under the amber haze.',
  'Chuvas de metano alimentam lagos sob a névoa âmbar.',
  [1221870, 0.0288, 0.3485, 47, 186, 28],
  'saturn',
)
entry(
  'enceladus',
  'Enceladus',
  'Encélado',
  252.1,
  7.21037,
  32.886,
  0.02,
  'ice',
  'Jets at the south pole spray an underground ocean into space.',
  'Jatos no polo sul lançam água de um oceano subterrâneo ao espaço.',
  [238020, 0.0047, 0.009, 211, 342, 15],
  'saturn',
)
entry(
  'triton',
  'Triton',
  'Tritão',
  1353.4,
  1427.598,
  141.044,
  156.8,
  'ice',
  'Triton orbits against Neptune’s rotation.',
  'Tritão orbita no sentido contrário à rotação de Netuno.',
  [354759, 0.000016, 156.87, 208, 20, 177],
  'neptune',
)
entry(
  'charon',
  'Charon',
  'Caronte',
  606,
  105.88,
  153.2928,
  0,
  'ice',
  'Charon and Pluto always show one another the same face.',
  'Caronte e Plutão mantêm sempre a mesma face voltada um para o outro.',
  [19596, 0.0002, 0.001, 74, 24, 0],
  'pluto',
)
entry(
  'vesta',
  'Vesta',
  'Vesta',
  262.7,
  17.2882,
  5.342,
  27,
  'asteroid',
  'A colossal impact excavated almost the entire south pole.',
  'Um impacto colossal escavou quase todo o polo sul.',
  [2.3615, 0.08874, 7.14, 235, 150.99, 103.8],
  'sun',
)
entry(
  'ceres',
  'Ceres',
  'Ceres',
  469.7,
  62.6284,
  9.074,
  4,
  'asteroid',
  'Salt deposits glint from the floor of Occator Crater.',
  'Depósitos de sal brilham no fundo da cratera Occator.',
  [2.767, 0.0758, 10.59, 250, 153.9, 80.3],
  'sun',
)
entry(
  'pallas',
  'Pallas',
  'Palas',
  256,
  13.9,
  7.813,
  84,
  'asteroid',
  'A tilted orbit lifts Pallas high above the asteroid belt.',
  'Uma órbita inclinada eleva Palas bem acima do cinturão de asteroides.',
  [2.773, 0.23, 34.84, 186, 123, 173],
  'sun',
)
entry(
  'halley',
  'Halley',
  'Halley',
  5.5,
  0.0000147,
  52.8,
  112,
  'comet',
  'Sunlight pushes dust into a curved tail while the solar wind draws a straight one.',
  'A luz curva a cauda de poeira e o vento solar estica a de íons.',
  [17.83, 0.96714, 162.26, 171.6, 169.75, 58.42],
  'sun',
)
export const solarKeys = Object.keys(catalog)
entry('red', 'Red dwarf', 'Anã vermelha', 180000, 2.8e10, 144, 9, 'star', '', '')
entry('blue', 'Blue giant', 'Gigante azul', 3150000, 1.53e12, 38, 21, 'star', '', '')
entry('hole', 'Black hole', 'Buraco negro', 5800, 1.3271244e11, 24, 0, 'hole', '', '')
entry('iron', 'Iron sphere', 'Esfera de ferro', 2060, 19352, 35, 3, 'rock', '', '')
entry('chunk', 'Rock', 'Rocha', 46, 0.08, 9, 13, 'asteroid', '', '')
entry('anti', 'Antimatter', 'Antimatéria', 960, 1210, 12, 0, 'anti', '', '')
entry('remnant', 'Stellar remnant', 'Remanescente estelar', 9800, 8.1e10, 0.25, 11, 'star', '', '')

export function birth(key, p = [0, 0, 0], v = [0, 0, 0], id = 1) {
  const c = catalog[key],
    tilt = c.tilt * DEG
  const axis = rotate(Y, Z, tilt)
  return {
    id,
    key,
    kind: c.kind,
    p: p.slice(),
    v: v.slice(),
    r: c.r,
    mu: c.mu,
    axis,
    spin: TAU / (c.hours * 3600),
    angle: 0,
    phase: key === 'mars' ? -119 * DEG : 0,
    parent: 0,
    heat: 0,
    mat: key === 'iron' ? 1 : null,
    rings: key === 'saturn' ? [{ inner: 1.14, outer: 2.34, ice: true, natural: true }] : [],
  }
}
export function isMinor(b) {
  return b.kind === 'asteroid' || b.kind === 'comet'
}
export function isStar(b) {
  return b.kind === 'star'
}
export function isSink(b) {
  return isStar(b) || b.kind === 'hole'
}
export function isMoon(b) {
  return !!catalog[b.key].parent && catalog[b.key].parent !== 'sun'
}

// Solve Kepler's equation and differentiate the same ellipse for velocity.
// Recoil is applied to each primary so the elements describe barycentres.
export function kepler(key, t = 0) {
  const c = catalog[key],
    parent = catalog[c.parent],
    moon = c.parent !== 'sun'
  const [A, e, inc, L, peri, node] = c.orbit
  const a = A * (moon ? 1 : AU),
    n = Math.sqrt((parent.mu + c.mu) / a ** 3)
  const M = ((L - peri) * DEG + n * t) % TAU
  let E = M + Math.sign(Math.sin(M)) * 0.7 * e
  for (let j = 0; j < 8; j++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
  const k = Math.sqrt(1 - e * e),
    w = n / (1 - e * Math.cos(E))
  function basis(p) {
    let q = rotate(rotate(rotate(p, Y, (peri - node) * DEG), X, inc * DEG), Y, node * DEG)
    if (moon && key !== 'moon') q = rotate(q, Z, parent.tilt * DEG)
    return q
  }
  return {
    p: basis([a * (Math.cos(E) - e), 0, -a * k * Math.sin(E)]),
    v: basis([-a * w * Math.sin(E), 0, -a * w * k * Math.cos(E)]),
  }
}
export function solarSystem(epoch = 3269 * DAY) {
  const bodies = solarKeys.map((key, i) => birth(key, [0, 0, 0], [0, 0, 0], i + 1))
  const sys = {
    bodies,
    epoch,
    time: 0,
    next: bodies.length + 1,
    gravity: 1,
    solar: true,
    events: [],
    crowds: [],
  }
  for (const b of bodies) b.parent = solarKeys.indexOf(catalog[b.key].parent) + 1
  observe(sys)
  return sys
}
export function observe(sys) {
  const time = sys.time + sys.epoch
  const [sun] = sys.bodies
  sun.p = [0, 0, 0]
  sun.v = [0, 0, 0]
  for (const b of sys.bodies) {
    b.angle = (b.spin * sys.time) % TAU
    if (!b.parent) continue
    const a = sys.bodies[b.parent - 1]
    const o = kepler(b.key, time)
    b.p = add(a.p, o.p)
    b.v = add(a.v, o.v)
    if (isMoon(b) && b.key !== 'moon')
      b.axis = rotate(Y, Z, (catalog[a.key].tilt + (b.key === 'triton' ? 156.87 : catalog[b.key].tilt)) * DEG)
  }
  for (const b of sys.bodies) {
    if (!isMoon(b)) continue
    const a = sys.bodies[b.parent - 1],
      f = b.mu / (a.mu + b.mu)
    const p = mul(sub(b.p, a.p), f),
      v = mul(sub(b.v, a.v), f)
    a.p = sub(a.p, p)
    a.v = sub(a.v, v)
    for (const child of sys.bodies)
      if (child.parent === a.id) {
        child.p = sub(child.p, p)
        child.v = sub(child.v, v)
      }
  }
  return sys
}
