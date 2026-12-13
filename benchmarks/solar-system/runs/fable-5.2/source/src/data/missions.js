// Missions layer: historically sourced dates only. Spacecraft trajectories are NOT simulated; jumping
// to an event shows where the bodies were on that date according to the approximate orbit model.
// Every date below was read from the cited NASA page on the date in MISSIONS_CHECKED.
export const MISSIONS_CHECKED = '2026-12-12';

const ev = (date, focus, pt, en, extra = {}) => ({ date, focus, label: { pt, en }, ...extra });

export const MISSIONS = [
  {
    id: 'apollo11', name: 'Apollo 11', target: 'moon', url: 'https://www.nasa.gov/mission/apollo-11/',
    about: { pt: 'Primeiro pouso tripulado na Lua.', en: 'First crewed landing on the Moon.' },
    events: [
      ev('1969-07-16', 'earth', 'Lançamento', 'Launch'),
      ev('1969-07-20', 'moon', 'Pouso na Lua', 'Moon landing'),
      ev('1969-07-24', 'earth', 'Retorno à Terra', 'Return to Earth'),
    ],
  },
  {
    id: 'viking1', name: 'Viking 1', target: 'mars', url: 'https://science.nasa.gov/mission/viking-1/',
    about: { pt: 'Orbitador e módulo de pouso em Marte.', en: 'Mars orbiter and lander.' },
    events: [
      ev('1975-08-20', 'earth', 'Lançamento', 'Launch'),
      ev('1976-06-19', 'mars', 'Entrada em órbita de Marte', 'Mars orbit insertion'),
      ev('1976-07-20', 'mars', 'Pouso em Marte', 'Mars landing'),
    ],
  },
  {
    id: 'voyager1', name: 'Voyager 1', target: 'saturn', url: 'https://science.nasa.gov/mission/voyager/voyager-1/',
    about: { pt: 'Sobrevoou Júpiter e Saturno; é o objeto humano mais distante.', en: 'Flew past Jupiter and Saturn; it is the most distant human-made object.' },
    events: [
      ev('1977-09-05', 'earth', 'Lançamento', 'Launch'),
      ev('1979-03-05', 'jupiter', 'Sobrevoo de Júpiter', 'Jupiter flyby', { system: true }),
      ev('1980-11-12', 'saturn', 'Sobrevoo de Saturno', 'Saturn flyby', { system: true }),
      ev('2004-12-16', 'sun', 'Cruzou o choque de terminação', 'Crossed the termination shock', { fitAu: 110 }),
      ev('2012-08-25', 'sun', 'Entrou no espaço interestelar', 'Entered interstellar space', { fitAu: 140 }),
    ],
    note: { pt: 'Em 21 de agosto de 2024 estava a 164,7 UA do Sol.', en: 'On 21 August 2024 it was 164.7 AU from the Sun.' },
  },
  {
    id: 'voyager2', name: 'Voyager 2', target: 'neptune', url: 'https://science.nasa.gov/mission/voyager/voyager-2/',
    about: { pt: 'A única sonda a visitar Urano e Netuno.', en: 'The only spacecraft to visit Uranus and Neptune.' },
    events: [
      ev('1977-08-20', 'earth', 'Lançamento', 'Launch'),
      ev('1979-07-09', 'jupiter', 'Sobrevoo de Júpiter', 'Jupiter flyby', { system: true }),
      ev('1981-08-26', 'saturn', 'Sobrevoo de Saturno', 'Saturn flyby', { system: true, dateNote: { pt: '25–26 de agosto, conforme o fuso da fonte', en: '25–26 August, depending on the time zone of the source' } }),
      ev('1986-01-24', 'uranus', 'Sobrevoo de Urano', 'Uranus flyby', { system: true }),
      ev('1989-08-25', 'neptune', 'Sobrevoo de Netuno', 'Neptune flyby', { system: true }),
      ev('2007-08-30', 'sun', 'Cruzou o choque de terminação', 'Crossed the termination shock', { fitAu: 110 }),
      ev('2018-11-05', 'sun', 'Cruzou a heliopausa', 'Crossed the heliopause', { fitAu: 140 }),
    ],
  },
  {
    id: 'galileo', name: 'Galileo', target: 'jupiter', url: 'https://science.nasa.gov/mission/galileo/',
    about: { pt: 'Primeiro orbitador de Júpiter.', en: 'First Jupiter orbiter.' },
    events: [
      ev('1989-10-18', 'earth', 'Lançamento', 'Launch'),
      ev('1995-12-07', 'jupiter', 'Entrada em órbita de Júpiter', 'Jupiter orbit insertion', { system: true }),
      ev('2003-09-21', 'jupiter', 'Fim da missão (mergulho em Júpiter)', 'End of mission (plunge into Jupiter)'),
    ],
  },
  {
    id: 'cassini', name: 'Cassini–Huygens', target: 'saturn', url: 'https://science.nasa.gov/mission/cassini/',
    about: { pt: 'Orbitador de Saturno; a sonda Huygens pousou em Titã.', en: 'Saturn orbiter; the Huygens probe landed on Titan.' },
    events: [
      ev('1997-10-15', 'earth', 'Lançamento', 'Launch'),
      ev('2004-07-01', 'saturn', 'Entrada em órbita de Saturno', 'Saturn orbit insertion', { system: true }),
      ev('2005-01-14', 'titan', 'Pouso da Huygens em Titã', 'Huygens landing on Titan'),
      ev('2017-09-15', 'saturn', 'Fim da missão (mergulho em Saturno)', 'End of mission (plunge into Saturn)'),
    ],
  },
  {
    id: 'messenger', name: 'MESSENGER', target: 'mercury', url: 'https://science.nasa.gov/mission/messenger/',
    about: { pt: 'Primeiro orbitador de Mercúrio.', en: 'First Mercury orbiter.' },
    events: [
      ev('2004-08-03', 'earth', 'Lançamento', 'Launch'),
      ev('2011-03-18', 'mercury', 'Entrada em órbita de Mercúrio', 'Mercury orbit insertion'),
      ev('2015-04-30', 'mercury', 'Fim da missão (impacto em Mercúrio)', 'End of mission (impact on Mercury)'),
    ],
  },
  {
    id: 'newhorizons', name: 'New Horizons', target: 'pluto', url: 'https://science.nasa.gov/mission/new-horizons/',
    about: { pt: 'Primeiro sobrevoo de Plutão e de um objeto do Cinturão de Kuiper.', en: 'First flyby of Pluto and of a Kuiper Belt object.' },
    events: [
      ev('2006-01-19', 'earth', 'Lançamento', 'Launch'),
      ev('2007-02-28', 'jupiter', 'Sobrevoo de Júpiter', 'Jupiter flyby', { system: true }),
      ev('2015-07-14T11:49:00Z', 'pluto', 'Máxima aproximação de Plutão (11:49 UTC)', 'Closest approach to Pluto (11:49 UTC)', { system: true }),
      ev('2019-01-01', 'sun', 'Sobrevoo de Arrokoth (Cinturão de Kuiper)', 'Arrokoth flyby (Kuiper Belt)', { fitAu: 50 }),
    ],
  },
  {
    id: 'dawn', name: 'Dawn', target: 'ceres', url: 'https://science.nasa.gov/mission/dawn/',
    about: { pt: 'Orbitou Vesta e depois Ceres.', en: 'Orbited Vesta and then Ceres.' },
    events: [
      ev('2007-09-27', 'earth', 'Lançamento', 'Launch'),
      ev('2011-07-15', 'vesta', 'Entrada em órbita de Vesta', 'Vesta orbit insertion'),
      ev('2012-09-04', 'vesta', 'Partida de Vesta', 'Departure from Vesta'),
      ev('2015-03-06', 'ceres', 'Entrada em órbita de Ceres', 'Ceres orbit insertion'),
      ev('2018-11-01', 'ceres', 'Fim da missão', 'End of mission'),
    ],
  },
  {
    id: 'curiosity', name: 'Curiosity (MSL)', target: 'mars', url: 'https://science.nasa.gov/mission/msl-curiosity/',
    about: { pt: 'Veículo explorador na cratera Gale, em Marte.', en: 'Rover in Gale crater, Mars.' },
    events: [ev('2011-11-26', 'earth', 'Lançamento', 'Launch'), ev('2012-08-06', 'mars', 'Pouso em Marte', 'Mars landing')],
  },
  {
    id: 'juno', name: 'Juno', target: 'jupiter', url: 'https://science.nasa.gov/mission/juno/',
    about: { pt: 'Orbitador polar de Júpiter.', en: 'Polar orbiter of Jupiter.' },
    events: [ev('2011-08-05', 'earth', 'Lançamento', 'Launch'), ev('2016-07-04', 'jupiter', 'Entrada em órbita de Júpiter', 'Jupiter orbit insertion', { system: true })],
  },
  {
    id: 'perseverance', name: 'Perseverance (Mars 2020)', target: 'mars', url: 'https://science.nasa.gov/mission/mars-2020-perseverance/',
    about: { pt: 'Veículo explorador na cratera Jezero, em Marte.', en: 'Rover in Jezero crater, Mars.' },
    events: [ev('2020-07-30', 'earth', 'Lançamento', 'Launch'), ev('2021-02-18', 'mars', 'Pouso em Marte', 'Mars landing')],
  },
  {
    id: 'parker', name: 'Parker Solar Probe', target: 'sun', url: 'https://science.nasa.gov/mission/parker-solar-probe/',
    about: { pt: 'Sonda que atravessa a coroa solar.', en: 'A probe that flies through the Sun\'s corona.' },
    events: [ev('2018-08-12', 'earth', 'Lançamento', 'Launch')],
  },
];

/** Instant (ms, UTC) of a mission event. Date-only entries are placed at 12:00 UTC by convention. */
export function missionEventMs(e) {
  return Date.parse(e.date.length > 10 ? e.date : `${e.date}T12:00:00Z`);
}

// ---- Distance journey beyond Neptune ----------------------------------------------------------------
// basis: 'model' = computed live from the orbit model; 'sourced' = NASA page read for this build;
// 'schematic' = drawn only as an approximate outline; 'definition'; 'reference' = widely published
// value quoted without being re-read for this build.
export const JOURNEY_STOPS = [
  { id: 'earth', au: 1, basis: 'definition', body: 'earth', title: { pt: 'Terra', en: 'Earth' },
    text: { pt: 'Por definição, 1 UA é aproximadamente a distância média da Terra ao Sol.', en: 'By definition, 1 AU is roughly Earth\'s mean distance from the Sun.' } },
  { id: 'jupiter', au: 5.2, basis: 'model', body: 'jupiter', title: { pt: 'Júpiter', en: 'Jupiter' },
    text: { pt: 'O maior planeta. A partir daqui a luz do Sol já é 27 vezes mais fraca que na Terra.', en: 'The largest planet. From here sunlight is already 27 times weaker than at Earth.' } },
  { id: 'neptune', au: 30.1, basis: 'model', body: 'neptune', title: { pt: 'Netuno', en: 'Neptune' },
    text: { pt: 'O último planeta. A luz do Sol leva cerca de quatro horas para chegar aqui.', en: 'The last planet. Sunlight takes about four hours to get here.' } },
  { id: 'kuiper', au: [30, 50], basis: 'sourced', src: 'nasaKuiper', layer: 'belts', title: { pt: 'Cinturão de Kuiper', en: 'Kuiper Belt' },
    text: { pt: 'Um disco de corpos gelados de cerca de 30 a 50 UA. Plutão, Haumea e Makemake ficam aqui.', en: 'A disc of icy bodies from about 30 to 50 AU. Pluto, Haumea and Makemake live here.' } },
  { id: 'shock', au: [80, 100], basis: 'schematic', src: 'nasaFacts', layer: 'heliosphere', title: { pt: 'Choque de terminação', en: 'Termination shock' },
    text: { pt: 'Onde o vento solar desacelera bruscamente, a cerca de 80–100 UA. O anel desenhado é esquemático: a forma real não é um círculo.', en: 'Where the solar wind slows abruptly, at about 80–100 AU. The ring drawn is schematic: the real shape is not a circle.' } },
  { id: 'heliopause', au: 120, basis: 'schematic', src: 'nasaVoyager', layer: 'heliosphere', title: { pt: 'Heliopausa', en: 'Heliopause' },
    text: { pt: 'A fronteira da bolha do vento solar. A Voyager 1 a cruzou em 25 de agosto de 2012 e a Voyager 2 em 5 de novembro de 2018.', en: 'The edge of the solar-wind bubble. Voyager 1 crossed it on 25 August 2012 and Voyager 2 on 5 November 2018.' } },
  { id: 'voyager1', au: 164.7, basis: 'sourced', url: 'https://science.nasa.gov/mission/voyager/voyager-1/', asOf: '2024-08-21', title: { pt: 'Voyager 1', en: 'Voyager 1' },
    text: { pt: 'O objeto humano mais distante: 164,7 UA do Sol em 21 de agosto de 2024. A sonda não é simulada; este é um marco datado.', en: 'The most distant human-made object: 164.7 AU from the Sun on 21 August 2024. The spacecraft is not simulated; this is a dated marker.' } },
  { id: 'scattered', au: 1000, basis: 'sourced', src: 'nasaKuiper', title: { pt: 'Disco disperso', en: 'Scattered disc' },
    text: { pt: 'Corpos gelados em órbitas muito alongadas, que chegam a cerca de 1.000 UA.', en: 'Icy bodies on very elongated orbits, reaching out to about 1,000 AU.' } },
  { id: 'oortInner', au: [2000, 5000], basis: 'schematic', src: 'nasaOort', layer: 'oort', title: { pt: 'Borda interna da Nuvem de Oort', en: 'Inner edge of the Oort Cloud' },
    text: { pt: 'Região teorizada, nunca observada diretamente. Sua borda interna é estimada entre 2.000 e 5.000 UA.', en: 'A theorised region, never observed directly. Its inner edge is estimated at between 2,000 and 5,000 AU.' } },
  { id: 'oortOuter', au: [10000, 100000], basis: 'schematic', src: 'nasaOort', layer: 'oort', title: { pt: 'Borda externa da Nuvem de Oort', en: 'Outer edge of the Oort Cloud' },
    text: { pt: 'Estimada entre 10.000 e 100.000 UA: no limite superior, mais de um terço do caminho até a estrela mais próxima.', en: 'Estimated at between 10,000 and 100,000 AU: at the upper limit, more than a third of the way to the nearest star.' } },
  { id: 'lightYear', au: 63241.077, basis: 'definition', title: { pt: 'Um ano-luz', en: 'One light-year' },
    text: { pt: 'A distância que a luz percorre em um ano: cerca de 63.241 UA.', en: 'The distance light travels in one year: about 63,241 AU.' } },
  { id: 'proxima', au: 268550, basis: 'reference', title: { pt: 'Proxima Centauri', en: 'Proxima Centauri' },
    text: { pt: 'A estrela mais próxima do Sol, a cerca de 4,25 anos-luz (aproximadamente 268.600 UA). Não faz parte do modelo.', en: 'The nearest star to the Sun, about 4.25 light-years away (roughly 268,600 AU). It is not part of the model.' } },
];
/** Illustrative cruising speed used for "how long would it take": roughly Voyager 1's speed away from the Sun. */
export const JOURNEY_SPEED_KMS = 17;
