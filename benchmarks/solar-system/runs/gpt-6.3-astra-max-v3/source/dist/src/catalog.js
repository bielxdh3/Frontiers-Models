import { AU, DAY, TAU, rad, zero, mul, add, unit, cross, rotate } from './math.js'
export const pt = navigator.language.toLowerCase().startsWith('pt')
export const tr = (en, br) => (pt ? br : en)
export const Z = [0, 0, 1]
// name, name, volumetric radius, GM, sidereal day (hours), tilt, map, material,
// parent, semimajor axis (AU for heliocentric bodies), e, i, initial longitude, periapsis
export const entries = [
  ['Sun', 'Sol', 695700, 132712440018, 609.12, 7.25, 0, 4, -1, 0, 0, 0, 0, 0],
  ['Mercury', 'Mercúrio', 2439.7, 22031.9, 1407.51, 0.034, 1, 0, 0, 0.3871, 0.2056, 7, 157, 77.46],
  ['Venus', 'Vênus', 6051.8, 324859, 5832.54, 177.36, 2, 0, 0, 0.72333, 0.00677, 3.395, 246, 131.6],
  ['Earth', 'Terra', 6371, 398600.44, 23.93447, 23.44, 3, 0, 0, 1, 0.01671, 0, 322, 102.94],
  ['Mars', 'Marte', 3389.5, 42828.38, 24.623, 25.19, 4, 0, 0, 1.5237, 0.0934, 1.85, 49, -23.94],
  ['Jupiter', 'Júpiter', 69911, 126686534, 9.925, 3.13, 5, 4, 0, 5.2029, 0.04839, 1.304, 199, 14.73],
  ['Saturn', 'Saturno', 58232, 37931206, 10.56, 26.73, 6, 4, 0, 9.537, 0.05386, 2.486, 350, 92.6],
  ['Uranus', 'Urano', 25362, 5793951, 17.24, 97.77, 7, 4, 0, 19.189, 0.04726, 0.773, 143, 170.95],
  ['Neptune', 'Netuno', 24622, 6835099, 16.11, 28.32, 8, 4, 0, 30.07, 0.00859, 1.77, 43, 44.96],
  ['Pluto', 'Plutão', 1188.3, 869.61, 153.29, 122.53, 19, 2, 0, 39.482, 0.2488, 17.14, 207, 224],
  ['Moon', 'Lua', 1737.4, 4902.8, 655.72, 6.68, 9, 0, 3, 384400, 0.0549, 5.145, 28, 318],
  ['Io', 'Io', 1821.49, 5959.92, 42.46, 0.04, 14, 0, 5, 421800, 0.0041, 0.04, 38, 84],
  ['Europa', 'Europa', 1560.8, 3202.74, 85.23, 0.1, 15, 2, 5, 671100, 0.0094, 0.47, 148, 63],
  ['Ganymede', 'Ganimedes', 2631.2, 9887.83, 171.71, 0.33, 16, 2, 5, 1070400, 0.0013, 0.2, 298, 26],
  ['Callisto', 'Calisto', 2410.3, 7179.28, 400.54, 0.4, 17, 2, 5, 1882700, 0.0074, 0.28, 208, 31],
  ['Titan', 'Titã', 2574.8, 8978.14, 382.69, 0.3, 2, 2, 6, 1221870, 0.0288, 0.35, 163, 186],
  ['Enceladus', 'Encélado', 252.1, 7.21, 32.88, 0, 21, 2, 6, 238040, 0.0047, 0.01, 267, 13],
  ['Triton', 'Tritão', 1353.4, 1427.6, 141.04, 157, 18, 2, 8, 354759, 0.000016, 156.87, 116, 277],
  ['Charon', 'Caronte', 606, 105.88, 153.29, 122.53, 20, 2, 9, 19596, 0.0002, 0, 221, 0],
  ['Vesta', 'Vesta', 262.7, 17.29, 5.342, 27, 10, 0, 0, 2.361, 0.089, 7.14, 104, 152],
  ['Ceres', 'Ceres', 469.7, 62.63, 9.074, 4, 10, 2, 0, 2.766, 0.078, 10.59, 167, 73],
  ['Pallas', 'Palas', 256, 13.6, 7.81, 84, 10, 0, 0, 2.77, 0.23, 34.84, 270, 123],
  ['1P / Halley', '1P / Halley', 5.5, 0.00000147, 52.8, 66, 10, 2, 0, 17.834, 0.9671, 162.26, 31, 152],
  ['Red dwarf', 'Anã vermelha', 218000, 3.52e10, 320, 8, 0, 4, -1],
  ['Blue giant', 'Gigante azul', 3320000, 9.56e11, 71, 15, 0, 4, -1],
  ['Iron sphere', 'Esfera de ferro', 1590, 8720, 98, 10, 1, 1, -1],
  ['Black hole', 'Buraco negro', 4820, 132712440018, 0, 0, 0, 4, -1],
  ['Sculpture', 'Escultura', 6371, 398600, 0, 0, 10, 0, -1],
  ['Remnant', 'Remanescente', 8120, 1.86e10, 2, 14, 0, 4, -1],
]
const prose = [
  [
    'Light from here takes eight minutes to reach Earth.',
    'A luz daqui leva oito minutos para chegar à Terra.',
  ],
  ['Two years pass between one sunrise and the next.', 'Entre dois amanheceres se passam dois anos.'],
  ['Under the clouds, the Sun rises in the west.', 'Sob as nuvens, o Sol nasce no oeste.'],
  [
    'A thin blue line holds nearly all the air we breathe.',
    'Uma fina linha azul guarda quase todo o ar que respiramos.',
  ],
  [
    'Valles Marineris stretches more than 4,000 km across the equator.',
    'Valles Marineris se estende por mais de 4.000 km junto ao equador.',
  ],
  [
    'A storm wider than Earth turns in the southern clouds.',
    'Uma tempestade maior que a Terra gira nas nuvens do sul.',
  ],
  [
    'The broad, bright rings are mostly water ice.',
    'Os vastos anéis brilhantes são feitos sobretudo de gelo de água.',
  ],
  ['One long season lasts about 21 Earth years.', 'Cada estação dura cerca de 21 anos terrestres.'],
  ['Winds race faster than sound on Earth.', 'Os ventos superam a velocidade do som na Terra.'],
  [
    'A glacier of nitrogen ice fills half of its bright heart.',
    'Uma geleira de nitrogênio ocupa metade do coração claro.',
  ],
  [
    'The dark plains are ancient rivers of solidified lava.',
    'As planícies escuras são antigos derrames de lava.',
  ],
  [
    'Volcanoes lift sulfur high above this restless moon.',
    'Vulcões lançam enxofre acima desta lua inquieta.',
  ],
  ['An ocean may lie below the fractured ice.', 'Sob o gelo rachado pode haver um oceano.'],
  ['The largest moon has a magnetic field of its own.', 'A maior das luas tem seu próprio campo magnético.'],
  [
    'Billions of years of impacts cover the dark surface.',
    'Uma história de bilhões de anos de impactos marca a superfície.',
  ],
  ['Methane rains into lakes beneath the amber haze.', 'Chove metano nos lagos sob a névoa âmbar.'],
  [
    'Ice from the south pole replenishes Saturn’s E ring.',
    'O gelo do polo sul abastece o anel E de Saturno.',
  ],
  [
    'This icy moon goes against Neptune’s spin.',
    'Esta lua gelada orbita no sentido oposto à rotação de Netuno.',
  ],
  [
    'Pluto and Charon always show each other the same face.',
    'Plutão e Caronte sempre mostram a mesma face um ao outro.',
  ],
  ['An enormous impact carved out the south pole.', 'Um impacto enorme escavou o polo sul.'],
  ['Bright salt deposits glimmer in Occator crater.', 'Depósitos de sal brilham na cratera Occator.'],
  [
    'A steeply tilted orbit carries Pallas above the belt.',
    'A órbita inclinada leva Palas para bem acima do cinturão.',
  ],
  ['Two tails stream away from the Sun.', 'Duas caudas se estendem na direção oposta ao Sol.'],
]
export const fact = (i) => prose[i]?.[+pt] || ''
export const name = (i) => entries[i][+pt]
let next = 1
export function body(i, p = zero(), v = zero()) {
  const [, , r, mu, hr, tilt, map, mat, parent, a, e, inc, lon, peri] = entries[i]
  const axis = rotate([Math.sin(tilt * rad), 0, Math.cos(tilt * rad)], Z, i === 6 ? 1.33 : 0.26)
  const b = {
    key: next++,
    id: i,
    r,
    mu,
    p,
    v,
    spin: hr ? TAU / (hr * 3600) : 0,
    axis,
    map,
    mat,
    phase: i === 4 ? 1.38 : i === 3 ? -0.9 : i === 5 ? -0.65 : 0,
    star: [0, 23, 24, 28].includes(i),
    hole: i === 26,
    parent: null,
    a: a * (parent === 0 ? AU : 1),
    e,
    inc: inc * rad,
    lon: lon * rad,
    peri: peri * rad,
    age: 0,
    flare: 0,
    hot: 0,
  }
  if (i === 6) b.ring = [1.16, 2.36, 0]
  return b
}
export function orbit(b, parent, theta = b.lon) {
  const f = theta - b.peri,
    l = b.a * (1 - b.e * b.e),
    R = l / (1 + b.e * Math.cos(f))
  const pole = b.id === 10 || b.id === 17 || parent.id === 0 ? Z : parent.axis
  const u = unit(cross([0, 1, 0], pole)),
    w = rotate(cross(pole, u), u, b.inc)
  const x = add(mul(u, Math.cos(theta)), mul(w, Math.sin(theta))),
    y = add(mul(u, -Math.sin(theta)), mul(w, Math.cos(theta)))
  return [
    mul(x, R),
    mul(add(mul(y, 1 + b.e * Math.cos(f)), mul(x, b.e * Math.sin(f))), Math.sqrt((parent.mu + b.mu) / l)),
  ]
}
export function solar() {
  const all = []
  for (let i = 0; i <= 22; i++) {
    const b = body(i),
      parent = all[entries[i][8]]
    if (parent) {
      b.parent = parent.key
      const [r, v] = orbit(b, parent)
      b.p = add(parent.p, r)
      b.v = add(parent.v, v)
      if (i === 18) {
        const q = b.mu / (parent.mu + b.mu)
        parent.p = add(parent.p, mul(r, -q))
        parent.v = add(parent.v, mul(v, -q))
        b.p = add(parent.p, r)
        b.v = add(parent.v, v)
      }
    }
    all.push(b)
  }
  return all
}
export function duration(s) {
  const [d, en, br] =
    s >= DAY * 365
      ? [DAY * 365.25, 'yr', 'ano']
      : s >= DAY
        ? [DAY, 'd', 'd']
        : s >= 3600
          ? [3600, 'h', 'h']
          : s >= 60
            ? [60, 'min', 'min']
            : [1, 's', 's']
  return (
    (s / d).toLocaleString(pt ? 'pt-BR' : 'en-US', { maximumFractionDigits: s / d < 10 ? 1 : 0 }) +
    ' ' +
    tr(en, br)
  )
}
