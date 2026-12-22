// Every body of the observatory with real physical values (SI units).

import type { CompositionName } from '../physics/compositions';

export const AU = 1.495978707e11;
export const DAY = 86400;

export type BodyKind = 'star' | 'planet' | 'dwarf' | 'moon' | 'asteroid' | 'comet' | 'blackhole';

export interface Text {
  en: string;
  pt: string;
}

export interface Appearance {
  /** Texture base name in assets/tex, or a procedural style. */
  map: string | null;
  normal?: string;
  height?: string; // radial displacement map
  heightScale?: number; // metres from 0..1 of the height map
  night?: string;
  clouds?: string;
  water?: string;
  cubeSize?: number;
  style: 'rock' | 'earth' | 'gas' | 'ice' | 'cloud' | 'star' | 'comet';
  flattening?: number;
  atmosphere?: AtmosphereSpec;
  rings?: boolean;
  plume?: 'io' | 'enceladus';
  /** Tint applied to the disc when seen as a point/marker. */
  color: [number, number, number];
  /** Multiplies the surface colour (stars: their light); the fourth value is how much. */
  tint?: [number, number, number, number];
  /** Surface temperature of a molten world, K. */
  molten?: number;
}

export interface AtmosphereSpec {
  height: number; // m
  rayleigh: [number, number, number]; // 1/m at surface
  rayleighH: number; // scale height, m
  mie: number; // 1/m
  mieH: number;
  mieColor: [number, number, number];
  g: number; // Mie phase asymmetry
}

export interface BodyDef {
  id: string;
  kind: BodyKind;
  name: Text;
  parent?: string;
  mass: number;
  radius: number;
  composition: CompositionName;
  appearance: Appearance;
  /** IAU rotation: pole RA/Dec (deg), prime meridian W0 (deg) and rate (deg/day). */
  rotation: [number, number, number, number];
  blurb: Text;
  facts: { en: [string, string][]; pt: [string, string][] };
}

const thinHaze = (height: number, rayleigh: [number, number, number], rayleighH: number, mie: number, mieH: number, mieColor: [number, number, number] = [1, 1, 1], g = 0.76): AtmosphereSpec => ({ height, rayleigh, rayleighH, mie, mieH, mieColor, g });

export const BODIES: BodyDef[] = [
  {
    id: 'sun', kind: 'star', name: { en: 'Sun', pt: 'Sol' }, mass: 1.98892e30, radius: 6.957e8, composition: 'gas',
    rotation: [286.13, 63.87, 84.176, 14.1844],
    appearance: { map: null, style: 'star', color: [1.0, 0.82, 0.55] },
    blurb: { en: 'A star so large that a million Earths would fit inside it.', pt: 'Uma estrela tão grande que caberiam um milhão de Terras dentro dela.' },
    facts: {
      en: [['Surface', '5,500 °C'], ['Core', '15 million °C'], ['Light to Earth', '8 min 20 s'], ['Share of all mass', '99.86%']],
      pt: [['Superfície', '5.500 °C'], ['Núcleo', '15 milhões °C'], ['Luz até a Terra', '8 min 20 s'], ['Parte de toda a massa', '99,86%']],
    },
  },
  {
    id: 'mercury', kind: 'planet', name: { en: 'Mercury', pt: 'Mercúrio' }, parent: 'sun', mass: 3.3011e23, radius: 2.4397e6, composition: 'dense',
    rotation: [281.0103, 61.4155, 329.5988, 6.1385108],
    appearance: { map: 'mercury', normal: 'mercury_normal', cubeSize: 1024, style: 'rock', color: [0.62, 0.58, 0.54] },
    blurb: { en: 'The smallest planet, scarred by four billion years of impacts.', pt: 'O menor planeta, marcado por quatro bilhões de anos de impactos.' },
    facts: {
      en: [['Year', '88 days'], ['Day and night', '176 days'], ['Temperature', '−180 to 430 °C'], ['Iron core', '85% of radius']],
      pt: [['Ano', '88 dias'], ['Dia e noite', '176 dias'], ['Temperatura', '−180 a 430 °C'], ['Núcleo de ferro', '85% do raio']],
    },
  },
  {
    id: 'venus', kind: 'planet', name: { en: 'Venus', pt: 'Vênus' }, parent: 'sun', mass: 4.8675e24, radius: 6.0518e6, composition: 'rocky',
    rotation: [272.76, 67.16, 160.2, -1.4813688],
    appearance: { map: 'venus', cubeSize: 1024, style: 'cloud', color: [0.93, 0.82, 0.6], atmosphere: thinHaze(9.0e4, [2.6e-6, 2.9e-6, 2.3e-6], 15000, 1.6e-5, 7000, [1.0, 0.9, 0.68], 0.7) },
    blurb: { en: 'A furnace wrapped in thick clouds of sulphuric acid.', pt: 'Uma fornalha envolta em nuvens densas de ácido sulfúrico.' },
    facts: {
      en: [['Surface', '464 °C'], ['Pressure', '92 × Earth'], ['One turn', '243 days'], ['Spins', 'backwards']],
      pt: [['Superfície', '464 °C'], ['Pressão', '92 × a da Terra'], ['Uma rotação', '243 dias'], ['Gira', 'ao contrário']],
    },
  },
  {
    id: 'earth', kind: 'planet', name: { en: 'Earth', pt: 'Terra' }, parent: 'sun', mass: 5.97237e24, radius: 6.371e6, composition: 'rocky',
    rotation: [0, 90, 190.147, 360.9856235],
    appearance: {
      map: 'earth_day', night: 'earth_night', clouds: 'earth_clouds', water: 'earth_water', normal: 'earth_normal', cubeSize: 2048, style: 'earth', color: [0.42, 0.56, 0.86],
      atmosphere: thinHaze(1.0e5, [5.8e-6, 1.35e-5, 3.31e-5], 8500, 4.0e-6, 1200),
    },
    blurb: { en: 'The only world we know where rivers, clouds and life share one surface.', pt: 'O único mundo que conhecemos onde rios, nuvens e vida dividem a mesma superfície.' },
    facts: {
      en: [['Year', '365.25 days'], ['Ocean cover', '71%'], ['Moon distance', '384,400 km'], ['Tilt', '23.4°']],
      pt: [['Ano', '365,25 dias'], ['Cobertura de oceanos', '71%'], ['Distância da Lua', '384.400 km'], ['Inclinação', '23,4°']],
    },
  },
  {
    id: 'moon', kind: 'moon', name: { en: 'Moon', pt: 'Lua' }, parent: 'earth', mass: 7.342e22, radius: 1.7374e6, composition: 'silicate',
    rotation: [269.9949, 66.5392, 38.3213, 13.17635815],
    appearance: { map: 'moon', normal: 'moon_normal', cubeSize: 2048, style: 'rock', color: [0.7, 0.69, 0.67] },
    blurb: { en: 'Born from a giant collision, it still keeps the same face toward us.', pt: 'Nascida de uma colisão gigante, ainda mostra sempre a mesma face.' },
    facts: {
      en: [['Orbit', '27.3 days'], ['Drifting away', '3.8 cm a year'], ['Gravity', '1/6 of Earth'], ['Far side', 'seen in 1959']],
      pt: [['Órbita', '27,3 dias'], ['Afastando-se', '3,8 cm por ano'], ['Gravidade', '1/6 da Terra'], ['Lado oculto', 'visto em 1959']],
    },
  },
  {
    id: 'mars', kind: 'planet', name: { en: 'Mars', pt: 'Marte' }, parent: 'sun', mass: 6.4171e23, radius: 3.3895e6, composition: 'rocky',
    rotation: [317.681, 52.886, 176.63, 350.89198226],
    appearance: {
      map: 'mars', normal: 'mars_normal', height: 'mars_height', heightScale: 29400, cubeSize: 2048, style: 'rock', color: [0.9, 0.5, 0.3],
      atmosphere: thinHaze(6.0e4, [9.0e-7, 7.0e-7, 4.5e-7], 11000, 5.0e-6, 9000, [1.0, 0.72, 0.5], 0.72),
    },
    blurb: { en: 'A cold desert with the largest volcano and deepest canyons known.', pt: 'Um deserto frio com o maior vulcão e os cânions mais profundos conhecidos.' },
    facts: {
      en: [['Day', '24 h 37 min'], ['Olympus Mons', '22 km high'], ['Valles Marineris', '4,000 km long'], ['Average', '−60 °C']],
      pt: [['Dia', '24 h 37 min'], ['Olympus Mons', '22 km de altura'], ['Valles Marineris', '4.000 km'], ['Média', '−60 °C']],
    },
  },
  {
    id: 'vesta', kind: 'asteroid', name: { en: 'Vesta', pt: 'Vesta' }, parent: 'sun', mass: 2.5908e20, radius: 2.627e5, composition: 'rocky',
    rotation: [309.031, 42.235, 285.39, 1617.333],
    appearance: { map: 'vesta', normal: 'vesta_normal', height: 'vesta_height', heightScale: 63000, cubeSize: 512, style: 'rock', color: [0.68, 0.64, 0.58] },
    blurb: { en: 'A protoplanet whose south pole was blasted into a giant basin.', pt: 'Um protoplaneta cujo polo sul foi aberto numa bacia gigantesca.' },
    facts: {
      en: [['Diameter', '525 km'], ['Year', '3.6 years'], ['Central peak', '22 km'], ['Visited', 'Dawn, 2011']],
      pt: [['Diâmetro', '525 km'], ['Ano', '3,6 anos'], ['Pico central', '22 km'], ['Visitado', 'Dawn, 2011']],
    },
  },
  {
    id: 'ceres', kind: 'dwarf', name: { en: 'Ceres', pt: 'Ceres' }, parent: 'sun', mass: 9.393e20, radius: 4.697e5, composition: 'icy',
    rotation: [291.43, 66.76, 170.65, 952.15],
    appearance: { map: 'ceres', normal: 'ceres_normal', height: 'ceres_height', heightScale: 113000, cubeSize: 512, style: 'rock', color: [0.55, 0.53, 0.5] },
    blurb: { en: 'The largest body in the asteroid belt, with bright salt spots.', pt: 'O maior corpo do cinturão de asteroides, com manchas claras de sal.' },
    facts: {
      en: [['Diameter', '940 km'], ['Year', '4.6 years'], ['Water ice', 'about 25%'], ['Visited', 'Dawn, 2015']],
      pt: [['Diâmetro', '940 km'], ['Ano', '4,6 anos'], ['Gelo de água', 'cerca de 25%'], ['Visitado', 'Dawn, 2015']],
    },
  },
  {
    id: 'pallas', kind: 'asteroid', name: { en: 'Pallas', pt: 'Palas' }, parent: 'sun', mass: 2.04e20, radius: 2.56e5, composition: 'rocky',
    rotation: [33, -3, 38, 1105.8],
    appearance: { map: 'pallas', normal: 'pallas_normal', height: 'pallas_height', heightScale: 61000, cubeSize: 512, style: 'rock', color: [0.6, 0.62, 0.66] },
    blurb: { en: 'A battered asteroid on a steeply tilted orbit.', pt: 'Um asteroide castigado numa órbita muito inclinada.' },
    facts: {
      en: [['Diameter', '512 km'], ['Year', '4.6 years'], ['Orbit tilt', '35°'], ['Found', '1802']],
      pt: [['Diâmetro', '512 km'], ['Ano', '4,6 anos'], ['Órbita inclinada', '35°'], ['Descoberto', '1802']],
    },
  },
  {
    id: 'hygiea', kind: 'asteroid', name: { en: 'Hygiea', pt: 'Hígia' }, parent: 'sun', mass: 8.7e19, radius: 2.17e5, composition: 'icy',
    rotation: [306, 30, 0, 624.0],
    appearance: { map: 'hygiea', normal: 'hygiea_normal', height: 'hygiea_height', heightScale: 52000, cubeSize: 512, style: 'rock', color: [0.5, 0.46, 0.42] },
    blurb: { en: 'A dark, almost round asteroid rebuilt after a huge collision.', pt: 'Um asteroide escuro e quase redondo, remontado após uma grande colisão.' },
    facts: {
      en: [['Diameter', '434 km'], ['Year', '5.6 years'], ['Colour', 'very dark'], ['Found', '1849']],
      pt: [['Diâmetro', '434 km'], ['Ano', '5,6 anos'], ['Cor', 'muito escura'], ['Descoberto', '1849']],
    },
  },
  {
    id: 'jupiter', kind: 'planet', name: { en: 'Jupiter', pt: 'Júpiter' }, parent: 'sun', mass: 1.89819e27, radius: 6.9911e7, composition: 'gas',
    rotation: [268.056595, 64.495303, 284.95, 870.536],
    appearance: { map: 'jupiter', cubeSize: 2048, style: 'gas', flattening: 0.0649, color: [0.86, 0.74, 0.6], atmosphere: thinHaze(5.0e5, [5.0e-8, 8.0e-8, 1.3e-7], 90000, 1.3e-7, 60000, [1.0, 0.95, 0.88], 0.6) },
    blurb: { en: 'A giant of storms that holds more mass than all other planets together.', pt: 'Um gigante de tempestades com mais massa que todos os outros planetas juntos.' },
    facts: {
      en: [['Day', '9 h 56 min'], ['Great Red Spot', 'wider than Earth'], ['Known moons', 'more than 90'], ['Mass', '318 Earths']],
      pt: [['Dia', '9 h 56 min'], ['Grande Mancha', 'maior que a Terra'], ['Luas conhecidas', 'mais de 90'], ['Massa', '318 Terras']],
    },
  },
  {
    id: 'io', kind: 'moon', name: { en: 'Io', pt: 'Io' }, parent: 'jupiter', mass: 8.9319e22, radius: 1.8216e6, composition: 'silicate',
    rotation: [268.05, 64.5, 200.39, 203.4889538],
    appearance: { map: 'io', normal: 'io_normal', cubeSize: 1024, style: 'rock', plume: 'io', color: [0.92, 0.82, 0.42] },
    blurb: { en: 'The most volcanic world known, kneaded by Jupiter’s tides.', pt: 'O mundo mais vulcânico que se conhece, amassado pelas marés de Júpiter.' },
    facts: {
      en: [['Active volcanoes', 'over 400'], ['Plumes', 'up to 400 km'], ['Orbit', '42 hours'], ['Water', 'almost none']],
      pt: [['Vulcões ativos', 'mais de 400'], ['Plumas', 'até 400 km'], ['Órbita', '42 horas'], ['Água', 'quase nada']],
    },
  },
  {
    id: 'europa', kind: 'moon', name: { en: 'Europa', pt: 'Europa' }, parent: 'jupiter', mass: 4.7998e22, radius: 1.5608e6, composition: 'icy',
    rotation: [268.08, 64.51, 36.022, 101.3747235],
    appearance: { map: 'europa', normal: 'europa_normal', cubeSize: 1024, style: 'ice', color: [0.86, 0.8, 0.72] },
    blurb: { en: 'A shell of cracked ice over an ocean deeper than any on Earth.', pt: 'Uma casca de gelo rachado sobre um oceano mais fundo que qualquer um da Terra.' },
    facts: {
      en: [['Ice shell', '15–25 km'], ['Ocean', '2× Earth’s water'], ['Orbit', '3.55 days'], ['Craters', 'very few']],
      pt: [['Casca de gelo', '15–25 km'], ['Oceano', '2× a água da Terra'], ['Órbita', '3,55 dias'], ['Crateras', 'muito poucas']],
    },
  },
  {
    id: 'ganymede', kind: 'moon', name: { en: 'Ganymede', pt: 'Ganimedes' }, parent: 'jupiter', mass: 1.4819e23, radius: 2.6341e6, composition: 'icy',
    rotation: [268.2, 64.57, 44.064, 50.3176081],
    appearance: { map: 'ganymede', normal: 'ganymede_normal', cubeSize: 1024, style: 'ice', color: [0.66, 0.62, 0.56] },
    blurb: { en: 'The largest moon of all, with its own magnetic field.', pt: 'A maior lua de todas, com campo magnético próprio.' },
    facts: {
      en: [['Diameter', '5,268 km'], ['Bigger than', 'Mercury'], ['Orbit', '7.15 days'], ['Ocean', 'hidden under ice']],
      pt: [['Diâmetro', '5.268 km'], ['Maior que', 'Mercúrio'], ['Órbita', '7,15 dias'], ['Oceano', 'sob o gelo']],
    },
  },
  {
    id: 'callisto', kind: 'moon', name: { en: 'Callisto', pt: 'Calisto' }, parent: 'jupiter', mass: 1.0759e23, radius: 2.4103e6, composition: 'icy',
    rotation: [268.72, 64.83, 259.51, 21.5710715],
    appearance: { map: 'callisto', normal: 'callisto_normal', cubeSize: 1024, style: 'ice', color: [0.45, 0.4, 0.34] },
    blurb: { en: 'An ancient surface, saturated with craters.', pt: 'Uma superfície antiga, coberta de crateras até o limite.' },
    facts: {
      en: [['Orbit', '16.7 days'], ['Valhalla basin', '3,800 km'], ['Surface age', '4 billion years'], ['Radiation', 'low for Jupiter']],
      pt: [['Órbita', '16,7 dias'], ['Bacia Valhalla', '3.800 km'], ['Idade da superfície', '4 bilhões de anos'], ['Radiação', 'baixa para Júpiter']],
    },
  },
  {
    id: 'saturn', kind: 'planet', name: { en: 'Saturn', pt: 'Saturno' }, parent: 'sun', mass: 5.6834e26, radius: 5.8232e7, composition: 'gas',
    rotation: [40.589, 83.537, 38.9, 810.7939024],
    appearance: { map: 'saturn', cubeSize: 1024, style: 'gas', flattening: 0.098, rings: true, color: [0.9, 0.8, 0.58], atmosphere: thinHaze(4.5e5, [4.5e-8, 7.0e-8, 1.1e-7], 80000, 1.4e-7, 60000, [1.0, 0.93, 0.8], 0.6) },
    blurb: { en: 'Its rings are billions of pieces of ice, thinner than a building is tall.', pt: 'Seus anéis são bilhões de pedaços de gelo, mais finos que um prédio.' },
    facts: {
      en: [['Rings span', '280,000 km'], ['Thickness', 'about 10 m'], ['Day', '10 h 33 min'], ['Density', 'less than water']],
      pt: [['Anéis', '280.000 km'], ['Espessura', 'cerca de 10 m'], ['Dia', '10 h 33 min'], ['Densidade', 'menor que a água']],
    },
  },
  {
    id: 'enceladus', kind: 'moon', name: { en: 'Enceladus', pt: 'Encélado' }, parent: 'saturn', mass: 1.08022e20, radius: 2.521e5, composition: 'icy',
    rotation: [40.66, 83.52, 6.32, 262.7318996],
    appearance: { map: 'enceladus', normal: 'enceladus_normal', cubeSize: 1024, style: 'ice', plume: 'enceladus', color: [0.93, 0.95, 0.98] },
    blurb: { en: 'Jets of ice from its south pole feed one of Saturn’s rings.', pt: 'Jatos de gelo do polo sul alimentam um dos anéis de Saturno.' },
    facts: {
      en: [['Diameter', '504 km'], ['Albedo', 'reflects 99%'], ['Orbit', '33 hours'], ['Ocean', 'salty, under ice']],
      pt: [['Diâmetro', '504 km'], ['Brilho', 'reflete 99%'], ['Órbita', '33 horas'], ['Oceano', 'salgado, sob o gelo']],
    },
  },
  {
    id: 'titan', kind: 'moon', name: { en: 'Titan', pt: 'Titã' }, parent: 'saturn', mass: 1.3452e23, radius: 2.5747e6, composition: 'icy',
    rotation: [39.4827, 83.4279, 186.5855, 22.5769768],
    appearance: { map: 'titan', cubeSize: 512, style: 'cloud', color: [0.86, 0.62, 0.3], atmosphere: thinHaze(4.0e5, [1.6e-6, 2.2e-6, 3.6e-6], 60000, 7.0e-6, 45000, [1.0, 0.66, 0.3], 0.65) },
    blurb: { en: 'A moon with a thick orange sky, and lakes of methane below.', pt: 'Uma lua com céu laranja e espesso, e lagos de metano abaixo.' },
    facts: {
      en: [['Atmosphere', '1.5 × Earth’s'], ['Rain', 'methane'], ['Orbit', '16 days'], ['Landing', 'Huygens, 2005']],
      pt: [['Atmosfera', '1,5 × a da Terra'], ['Chuva', 'de metano'], ['Órbita', '16 dias'], ['Pouso', 'Huygens, 2005']],
    },
  },
  {
    id: 'uranus', kind: 'planet', name: { en: 'Uranus', pt: 'Urano' }, parent: 'sun', mass: 8.681e25, radius: 2.5362e7, composition: 'icegiant',
    rotation: [257.311, -15.175, 203.81, -501.1600928],
    appearance: { map: 'uranus', cubeSize: 512, style: 'gas', flattening: 0.0229, color: [0.66, 0.86, 0.9], atmosphere: thinHaze(3.0e5, [1.5e-7, 4.2e-7, 5.6e-7], 40000, 1.0e-7, 30000, [0.85, 0.97, 1.0], 0.55) },
    blurb: { en: 'An ice giant tipped on its side, rolling around the Sun.', pt: 'Um gigante de gelo tombado, rolando em volta do Sol.' },
    facts: {
      en: [['Tilt', '98°'], ['Year', '84 years'], ['Coldest air', '−224 °C'], ['Visited', 'once, 1986']],
      pt: [['Inclinação', '98°'], ['Ano', '84 anos'], ['Ar mais frio', '−224 °C'], ['Visitado', 'uma vez, 1986']],
    },
  },
  {
    id: 'neptune', kind: 'planet', name: { en: 'Neptune', pt: 'Netuno' }, parent: 'sun', mass: 1.02413e26, radius: 2.4622e7, composition: 'icegiant',
    rotation: [299.36, 43.46, 249.978, 541.1397757],
    appearance: { map: 'neptune', cubeSize: 512, style: 'gas', flattening: 0.0171, color: [0.42, 0.55, 0.95], atmosphere: thinHaze(3.0e5, [1.0e-7, 2.6e-7, 7.0e-7], 40000, 1.0e-7, 30000, [0.8, 0.9, 1.0], 0.55) },
    blurb: { en: 'The windiest planet, found by mathematics before it was seen.', pt: 'O planeta mais ventoso, encontrado pela matemática antes de ser visto.' },
    facts: {
      en: [['Winds', '2,100 km/h'], ['Year', '165 years'], ['Found', '1846'], ['Visited', 'once, 1989']],
      pt: [['Ventos', '2.100 km/h'], ['Ano', '165 anos'], ['Descoberto', '1846'], ['Visitado', 'uma vez, 1989']],
    },
  },
  {
    id: 'triton', kind: 'moon', name: { en: 'Triton', pt: 'Tritão' }, parent: 'neptune', mass: 2.139e22, radius: 1.3534e6, composition: 'icy',
    rotation: [299.36, 41.17, 296.53, -61.2572637],
    appearance: { map: 'triton', normal: 'triton_normal', cubeSize: 1024, style: 'ice', color: [0.86, 0.76, 0.72] },
    blurb: { en: 'A captured world orbiting backwards, with geysers of nitrogen.', pt: 'Um mundo capturado que orbita ao contrário, com gêiseres de nitrogênio.' },
    facts: {
      en: [['Orbit', 'retrograde'], ['Surface', '−235 °C'], ['Period', '5.9 days'], ['Fate', 'spiralling inward']],
      pt: [['Órbita', 'retrógrada'], ['Superfície', '−235 °C'], ['Período', '5,9 dias'], ['Destino', 'caindo devagar']],
    },
  },
  {
    id: 'pluto', kind: 'dwarf', name: { en: 'Pluto', pt: 'Plutão' }, parent: 'sun', mass: 1.303e22, radius: 1.1883e6, composition: 'icy',
    rotation: [132.993, -6.163, 302.695, 56.3625225],
    appearance: { map: 'pluto', normal: 'pluto_normal', cubeSize: 1024, style: 'ice', color: [0.86, 0.74, 0.62], atmosphere: thinHaze(2.0e5, [9.0e-8, 1.5e-7, 3.4e-7], 50000, 4.0e-8, 40000, [0.7, 0.8, 1.0], 0.7) },
    blurb: { en: 'A small frozen world with a heart-shaped plain of nitrogen ice.', pt: 'Um pequeno mundo gelado com uma planície de nitrogênio em forma de coração.' },
    facts: {
      en: [['Year', '248 years'], ['Sunlight', '1,000× weaker'], ['Mountains', 'water ice, 3 km'], ['Visited', '2015']],
      pt: [['Ano', '248 anos'], ['Luz do Sol', '1.000× mais fraca'], ['Montanhas', 'de gelo, 3 km'], ['Visitado', '2015']],
    },
  },
  {
    id: 'charon', kind: 'moon', name: { en: 'Charon', pt: 'Caronte' }, parent: 'pluto', mass: 1.586e21, radius: 6.06e5, composition: 'icy',
    rotation: [132.993, -6.163, 122.695, 56.3625225],
    appearance: { map: 'charon', normal: 'charon_normal', cubeSize: 512, style: 'ice', color: [0.62, 0.58, 0.56] },
    blurb: { en: 'So large that Pluto and Charon circle a point between them.', pt: 'Tão grande que Plutão e Caronte giram em torno de um ponto entre eles.' },
    facts: {
      en: [['Size', 'half of Pluto'], ['Orbit', '6.4 days'], ['Red north pole', 'from Pluto’s gas'], ['Locked', 'face to face']],
      pt: [['Tamanho', 'metade de Plutão'], ['Órbita', '6,4 dias'], ['Polo norte avermelhado', 'gás vindo de Plutão'], ['Travados', 'face a face']],
    },
  },
  {
    id: 'encke', kind: 'comet', name: { en: 'Comet Encke', pt: 'Cometa Encke' }, parent: 'sun', mass: 7e13, radius: 2.4e3, composition: 'icy',
    rotation: [0, 60, 0, 786],
    appearance: { map: 'encke', normal: 'encke_normal', height: 'encke_height', cubeSize: 512, style: 'comet', color: [0.72, 0.86, 1.0] },
    blurb: { en: 'The comet that returns most often, trailing gas and dust.', pt: 'O cometa que volta com mais frequência, soltando gás e poeira.' },
    facts: {
      en: [['Period', '3.3 years'], ['Nucleus', '4.8 km'], ['Meteor shower', 'Taurids'], ['Tail', 'points away from the Sun']],
      pt: [['Período', '3,3 anos'], ['Núcleo', '4,8 km'], ['Chuva de meteoros', 'Táuridas'], ['Cauda', 'aponta para longe do Sol']],
    },
  },
];

export const BODY_BY_ID: Record<string, BodyDef> = Object.fromEntries(BODIES.map((b) => [b.id, b]));

/** Active vents: where they are and how they throw. */
export interface VentDef {
  body: string;
  lat: number;
  lon: number;
  /** Launch speed (m/s), gravity (m/s^2), spread from vertical (rad). */
  speed: number;
  gravity: number;
  spread: number;
  color: [number, number, number];
  /** Grain size (m) and brightness. */
  size: number;
  brightness: number;
  /** Comet jet: active only in sunlight, grains pushed away from the Sun. */
  sunlit?: boolean;
  /** How unequal the grain speeds are (0..1): high gives jets that fade, low an umbrella. */
  jitter?: number;
}

const ICE: [number, number, number] = [0.72, 0.84, 1.0];
export const VENTS: VentDef[] = [
  { body: 'io', lat: -18.7, lon: 104.7, speed: 1010, gravity: 1.796, spread: 0.55, color: [0.45, 0.6, 1.05], size: 22e3, brightness: 0.07 },
  { body: 'io', lat: -1.5, lon: -153.9, speed: 520, gravity: 1.796, spread: 0.62, color: [0.75, 0.76, 0.85], size: 12e3, brightness: 0.05 },
  // jets of the comet nucleus
  ...[[12, 20], [-24, 105], [38, 190], [-8, 265], [55, 320]].map(
    ([lat, lon], i): VentDef => ({ body: 'encke', lat, lon, speed: 11 + (i % 3) * 3, gravity: 0.016, spread: 0.2, color: [0.8, 0.82, 0.86], size: 150, brightness: 0.045, sunlit: true }),
  ),
  // the fissures around Enceladus' south pole
  ...[[-83, 30], [-86, 95], [-81, 150], [-88, 210], [-82, 265], [-85, 320], [-79, 355]].map(
    ([lat, lon], i): VentDef => ({ body: 'enceladus', lat, lon, speed: 165 + (i % 3) * 40, gravity: 0.11, spread: 0.09 + (i % 2) * 0.06, color: ICE, size: 5e3, brightness: 0.019 + (i % 3) * 0.005, jitter: 0.75 }),
  ),
];

