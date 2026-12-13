// Localized names, search aliases and short descriptions for every catalog entry.
// Every entry carries Portuguese (pt-BR) and English side by side.

export const NAMES = {
  sun: { pt: 'Sol', en: 'Sun' }, mercury: { pt: 'Mercúrio', en: 'Mercury' }, venus: { pt: 'Vênus', en: 'Venus' },
  earth: { pt: 'Terra', en: 'Earth' }, mars: { pt: 'Marte', en: 'Mars' }, jupiter: { pt: 'Júpiter', en: 'Jupiter' },
  saturn: { pt: 'Saturno', en: 'Saturn' }, uranus: { pt: 'Urano', en: 'Uranus' }, neptune: { pt: 'Netuno', en: 'Neptune' },
  moon: { pt: 'Lua', en: 'Moon' }, phobos: { pt: 'Fobos', en: 'Phobos' }, deimos: { pt: 'Deimos', en: 'Deimos' },
  io: { pt: 'Io', en: 'Io' }, europa: { pt: 'Europa', en: 'Europa' }, ganymede: { pt: 'Ganimedes', en: 'Ganymede' }, callisto: { pt: 'Calisto', en: 'Callisto' },
  enceladus: { pt: 'Encélado', en: 'Enceladus' }, titan: { pt: 'Titã', en: 'Titan' },
  miranda: { pt: 'Miranda', en: 'Miranda' }, ariel: { pt: 'Ariel', en: 'Ariel' }, umbriel: { pt: 'Umbriel', en: 'Umbriel' },
  titania: { pt: 'Titânia', en: 'Titania' }, oberon: { pt: 'Oberon', en: 'Oberon' }, triton: { pt: 'Tritão', en: 'Triton' },
  charon: { pt: 'Caronte', en: 'Charon' }, pluto: { pt: 'Plutão', en: 'Pluto' }, ceres: { pt: 'Ceres', en: 'Ceres' },
  eris: { pt: 'Éris', en: 'Eris' }, haumea: { pt: 'Haumea', en: 'Haumea' }, makemake: { pt: 'Makemake', en: 'Makemake' },
  vesta: { pt: 'Vesta', en: 'Vesta' }, comet: { pt: 'Cometa didático', en: 'Teaching comet' },
  asteroidBelt: { pt: 'Cinturão de asteroides', en: 'Asteroid belt' }, kuiperBelt: { pt: 'Cinturão de Kuiper', en: 'Kuiper Belt' },
  heliosphere: { pt: 'Heliosfera', en: 'Heliosphere' }, oortCloud: { pt: 'Nuvem de Oort', en: 'Oort Cloud' },
};

export const KIND_NAMES = {
  star: { pt: 'Estrela', en: 'Star' }, planet: { pt: 'Planeta', en: 'Planet' }, moon: { pt: 'Lua', en: 'Moon' },
  dwarf: { pt: 'Planeta anão', en: 'Dwarf planet' }, asteroid: { pt: 'Asteroide', en: 'Asteroid' },
  comet: { pt: 'Cometa hipotético', en: 'Hypothetical comet' }, region: { pt: 'Região esquemática', en: 'Schematic region' },
};
export const GROUP_NAMES = {
  star: { pt: 'Estrela', en: 'Star' }, planets: { pt: 'Planetas', en: 'Planets' }, moons: { pt: 'Luas', en: 'Moons' },
  dwarfs: { pt: 'Planetas anões', en: 'Dwarf planets' }, small: { pt: 'Corpos menores', en: 'Small bodies' },
  regions: { pt: 'Regiões e estruturas', en: 'Regions and structures' },
};

// Extra search terms (matching is case- and diacritic-insensitive, so accents need no duplicates).
export const ALIASES = {
  sun: ['sol', 'sun', 'estrela', 'star', 'helios'],
  mercury: ['mercurio', 'mercury'], venus: ['venus', 'estrela dalva', 'morning star', 'evening star'],
  earth: ['terra', 'earth', 'planeta azul', 'blue planet', 'mundo', 'world'],
  mars: ['marte', 'mars', 'planeta vermelho', 'red planet'],
  jupiter: ['jupiter', 'gigante gasoso', 'gas giant'], saturn: ['saturno', 'saturn', 'aneis', 'rings'],
  uranus: ['urano', 'uranus', 'gigante de gelo', 'ice giant'], neptune: ['netuno', 'neptune', 'neptuno'],
  moon: ['lua', 'moon', 'luna', 'satelite da terra'],
  phobos: ['fobos', 'phobos'], deimos: ['deimos'], io: ['io'], europa: ['europa'], ganymede: ['ganimedes', 'ganymede'], callisto: ['calisto', 'callisto'],
  enceladus: ['encelado', 'enceladus'], titan: ['tita', 'titan'], miranda: ['miranda'], ariel: ['ariel'], umbriel: ['umbriel'],
  titania: ['titania'], oberon: ['oberon'], triton: ['tritao', 'triton'], charon: ['caronte', 'charon'],
  pluto: ['plutao', 'pluto', 'planeta anao', 'dwarf planet'], ceres: ['ceres'], eris: ['eris'], haumea: ['haumea'], makemake: ['makemake'],
  vesta: ['vesta', 'asteroide', 'asteroid'], comet: ['cometa', 'comet', 'hipotetico', 'hypothetical', 'didatico'],
  asteroidBelt: ['cinturao de asteroides', 'asteroid belt', 'cinturao principal', 'main belt'],
  kuiperBelt: ['cinturao de kuiper', 'kuiper belt', 'kuiper'],
  heliosphere: ['heliosfera', 'heliosphere', 'heliopausa', 'heliopause', 'choque de terminacao', 'termination shock'],
  oortCloud: ['nuvem de oort', 'oort cloud', 'oort'],
};

export const DESCRIPTIONS = {
  sun: {
    pt: 'A estrela no centro do Sistema Solar: uma esfera de plasma que concentra cerca de 99,8 % da massa de todo o sistema. A luz que ela emite leva pouco mais de 8 minutos para chegar à Terra.',
    en: 'The star at the centre of the Solar System: a sphere of plasma holding about 99.8% of the mass of the whole system. The light it emits takes a little over 8 minutes to reach Earth.',
  },
  mercury: {
    pt: 'O menor planeta e o mais próximo do Sol. Sem atmosfera significativa para reter calor, tem dias escaldantes e noites geladas. Gira três vezes em torno do eixo a cada duas voltas ao redor do Sol.',
    en: 'The smallest planet and the closest to the Sun. With no significant atmosphere to hold heat, its days are scorching and its nights are freezing. It spins three times for every two trips around the Sun.',
  },
  venus: {
    pt: 'Quase do tamanho da Terra, coberto por nuvens espessas sobre uma atmosfera densa de dióxido de carbono. O efeito estufa faz dele o planeta mais quente, e sua rotação é lenta e no sentido contrário ao da maioria dos planetas.',
    en: 'Almost the size of Earth, wrapped in thick clouds over a dense carbon-dioxide atmosphere. The greenhouse effect makes it the hottest planet, and it rotates slowly in the opposite sense to most planets.',
  },
  earth: {
    pt: 'Nosso planeta: o único mundo conhecido com oceanos de água líquida na superfície e com vida. A inclinação de seu eixo, cerca de 23,4°, é a causa das estações do ano.',
    en: 'Our planet: the only world known to have oceans of liquid water on its surface, and life. The tilt of its axis, about 23.4°, is what causes the seasons.',
  },
  mars: {
    pt: 'Um mundo frio e desértico com atmosfera rarefeita de dióxido de carbono, calotas polares, o vulcão Olympus Mons e o sistema de cânions Valles Marineris. Seu dia dura pouco mais de 24 horas.',
    en: 'A cold desert world with a thin carbon-dioxide atmosphere, polar caps, the volcano Olympus Mons and the Valles Marineris canyon system. Its day lasts a little over 24 hours.',
  },
  jupiter: {
    pt: 'O maior planeta: um gigante gasoso de hidrogênio e hélio com faixas de nuvens e a Grande Mancha Vermelha, uma tempestade maior que a Terra. Tem mais que o dobro da massa de todos os outros planetas somados.',
    en: 'The largest planet: a gas giant of hydrogen and helium with cloud bands and the Great Red Spot, a storm larger than Earth. It has more than twice the mass of all the other planets combined.',
  },
  saturn: {
    pt: 'Gigante gasoso famoso por seu sistema de anéis, formados principalmente por gelo de água. É o planeta menos denso: sua densidade média é menor que a da água.',
    en: 'A gas giant famous for its ring system, made mostly of water ice. It is the least dense planet: its mean density is lower than that of water.',
  },
  uranus: {
    pt: 'Gigante de gelo que gira praticamente deitado: seu eixo é inclinado cerca de 98° em relação à órbita. O metano da atmosfera lhe dá o tom azul-esverdeado.',
    en: 'An ice giant that spins almost on its side: its axis is tilted about 98° from its orbit. Methane in the atmosphere gives it a blue-green tint.',
  },
  neptune: {
    pt: 'O planeta mais distante do Sol: um gigante de gelo azul com os ventos mais rápidos já medidos no Sistema Solar. Foi localizado em 1846 por cálculos matemáticos antes de ser observado.',
    en: 'The most distant planet from the Sun: a blue ice giant with the fastest winds measured in the Solar System. It was located in 1846 by mathematical prediction before it was observed.',
  },
  moon: {
    pt: 'O único satélite natural da Terra. Em rotação sincronizada, mostra sempre a mesma face para nós. Suas fases resultam do ângulo entre Sol, Terra e Lua, e não da sombra da Terra.',
    en: "Earth's only natural satellite. In synchronous rotation, it always shows us the same face. Its phases come from the angle between Sun, Earth and Moon, not from Earth's shadow.",
  },
  phobos: {
    pt: 'A maior e mais interna das duas luas de Marte, pequena e irregular. Orbita tão perto que completa uma volta em menos de oito horas, mais depressa do que Marte gira.',
    en: "The larger and inner of Mars's two moons, small and irregular. It orbits so close that it completes a lap in under eight hours, faster than Mars rotates.",
  },
  deimos: {
    pt: 'A lua menor e mais externa de Marte, um corpo irregular de poucos quilômetros que leva cerca de 30 horas para completar uma órbita.',
    en: "Mars's smaller, outer moon, an irregular body a few kilometres across that takes about 30 hours to complete an orbit.",
  },
  io: {
    pt: 'O corpo com maior atividade vulcânica conhecida no Sistema Solar, aquecido pelas marés que Júpiter provoca em seu interior. Sua superfície é coberta por compostos de enxofre.',
    en: 'The most volcanically active body known in the Solar System, heated by the tides Jupiter raises in its interior. Its surface is coated with sulfur compounds.',
  },
  europa: {
    pt: 'Lua de Júpiter com uma crosta de gelo riscada por fraturas. As evidências indicam um oceano de água líquida sob o gelo.',
    en: 'A moon of Jupiter with an icy crust criss-crossed by fractures. The evidence points to an ocean of liquid water beneath the ice.',
  },
  ganymede: {
    pt: 'A maior lua do Sistema Solar, maior que o planeta Mercúrio, e a única lua conhecida com campo magnético próprio.',
    en: 'The largest moon in the Solar System, bigger than the planet Mercury, and the only moon known to have its own magnetic field.',
  },
  callisto: {
    pt: 'Lua de Júpiter com uma das superfícies mais antigas e mais crateradas do Sistema Solar. A bacia Valhalla é sua maior estrutura de impacto.',
    en: 'A moon of Jupiter with one of the oldest and most heavily cratered surfaces in the Solar System. The Valhalla basin is its largest impact structure.',
  },
  enceladus: {
    pt: 'Pequena lua gelada e muito brilhante de Saturno. Jatos de vapor de água e gelo saem de fraturas no polo sul, alimentados por um oceano subterrâneo.',
    en: 'A small, very bright icy moon of Saturn. Jets of water vapour and ice erupt from fractures at its south pole, fed by a subsurface ocean.',
  },
  titan: {
    pt: 'A maior lua de Saturno e a única lua com atmosfera densa, rica em nitrogênio. Tem nuvens, chuva, rios e mares de metano e etano líquidos.',
    en: "Saturn's largest moon and the only moon with a dense atmosphere, rich in nitrogen. It has clouds, rain, rivers and seas of liquid methane and ethane.",
  },
  miranda: {
    pt: 'Pequena lua de Urano com um terreno surpreendentemente variado, de cânions profundos a regiões de sulcos concêntricos. Só foi visitada pela Voyager 2, em 1986.',
    en: 'A small moon of Uranus with a surprisingly varied terrain, from deep canyons to regions of concentric grooves. It has been visited only by Voyager 2, in 1986.',
  },
  ariel: { pt: 'Lua de Urano com superfície relativamente clara, cortada por vales e falhas.', en: 'A moon of Uranus with a relatively bright surface cut by valleys and faults.' },
  umbriel: { pt: 'A mais escura das grandes luas de Urano, com uma superfície antiga e muito craterada.', en: "The darkest of Uranus's large moons, with an old, heavily cratered surface." },
  titania: { pt: 'A maior lua de Urano, com crateras e longos vales de falha.', en: 'The largest moon of Uranus, with craters and long fault valleys.' },
  oberon: { pt: 'A mais externa das grandes luas de Urano, com uma superfície antiga e craterada.', en: "The outermost of Uranus's large moons, with an old, cratered surface." },
  triton: {
    pt: 'A maior lua de Netuno. Orbita no sentido contrário ao da rotação do planeta, o que sugere que foi capturada. A Voyager 2 observou plumas ativas em sua superfície gelada.',
    en: "Neptune's largest moon. It orbits in the opposite sense to the planet's rotation, which suggests it was captured. Voyager 2 saw active plumes on its icy surface.",
  },
  charon: {
    pt: 'A maior lua de Plutão, com cerca de metade do diâmetro dele. Os dois giram em torno de um ponto comum situado no espaço entre eles e mostram sempre a mesma face um ao outro.',
    en: "Pluto's largest moon, about half its diameter. The two circle a common point that lies in the space between them, and each always shows the same face to the other.",
  },
  pluto: {
    pt: 'Planeta anão do Cinturão de Kuiper, visitado pela sonda New Horizons em 2015. Tem montanhas de gelo de água e uma grande planície de gelo de nitrogênio em forma de coração.',
    en: 'A dwarf planet of the Kuiper Belt, visited by the New Horizons probe in 2015. It has mountains of water ice and a large heart-shaped plain of nitrogen ice.',
  },
  ceres: {
    pt: 'O maior objeto do cinturão de asteroides e o único planeta anão do Sistema Solar interno. A sonda Dawn encontrou depósitos brilhantes de sais na cratera Occator.',
    en: 'The largest object in the asteroid belt and the only dwarf planet in the inner Solar System. The Dawn probe found bright salt deposits in Occator crater.',
  },
  eris: {
    pt: 'Planeta anão distante, quase do tamanho de Plutão e um pouco mais massivo. Sua descoberta, anunciada em 2005, motivou a definição de planeta adotada em 2006.',
    en: 'A distant dwarf planet, almost the size of Pluto and slightly more massive. Its discovery, announced in 2005, prompted the definition of a planet adopted in 2006.',
  },
  haumea: {
    pt: 'Planeta anão alongado do Cinturão de Kuiper que gira muito depressa, completando uma volta em cerca de quatro horas. Tem duas luas conhecidas e um anel.',
    en: 'An elongated dwarf planet of the Kuiper Belt that spins very fast, turning once in about four hours. It has two known moons and a ring.',
  },
  makemake: {
    pt: 'Planeta anão do Cinturão de Kuiper, avermelhado e coberto por gelos como o de metano.',
    en: 'A dwarf planet of the Kuiper Belt, reddish and covered with ices such as methane.',
  },
  vesta: {
    pt: 'Um dos maiores asteroides do cinturão principal, estudado em órbita pela sonda Dawn. Uma enorme bacia de impacto domina seu hemisfério sul.',
    en: 'One of the largest asteroids in the main belt, studied from orbit by the Dawn probe. A huge impact basin dominates its southern hemisphere.',
  },
  comet: {
    pt: 'Um cometa hipotético, criado para este observatório: não corresponde a nenhum objeto catalogado. Sua órbita alongada mostra como a coma e as caudas crescem perto do Sol e apontam para longe dele.',
    en: 'A hypothetical comet created for this observatory: it does not correspond to any catalogued object. Its elongated orbit shows how the coma and tails grow near the Sun and point away from it.',
  },
  asteroidBelt: {
    pt: 'Região entre as órbitas de Marte e Júpiter onde orbita a maioria dos asteroides conhecidos. As partículas mostradas são representativas, e não objetos catalogados; o cinturão real é quase todo espaço vazio.',
    en: 'The region between the orbits of Mars and Jupiter where most known asteroids orbit. The particles shown are representative, not catalogued objects; the real belt is almost entirely empty space.',
  },
  kuiperBelt: {
    pt: 'Região em forma de disco além de Netuno, de cerca de 30 a 50 UA do Sol, povoada por corpos gelados como Plutão. As partículas mostradas são representativas.',
    en: 'A disc-shaped region beyond Neptune, from about 30 to 50 AU from the Sun, populated by icy bodies such as Pluto. The particles shown are representative.',
  },
  heliosphere: {
    pt: 'A bolha criada pelo vento solar. Os anéis mostrados são esquemáticos: o choque de terminação fica a cerca de 80–100 UA e a heliopausa, já cruzada pelas duas Voyager, fica mais além. A forma real não é uma esfera perfeita.',
    en: 'The bubble blown by the solar wind. The rings shown are schematic: the termination shock lies at about 80–100 AU and the heliopause, already crossed by both Voyagers, lies farther out. The real shape is not a perfect sphere.',
  },
  oortCloud: {
    pt: 'Uma nuvem esférica hipotética de corpos gelados, de cerca de 2.000–5.000 UA até 10.000–100.000 UA do Sol. Nunca foi observada diretamente: sua existência é inferida das órbitas de cometas de longo período.',
    en: 'A hypothesised spherical cloud of icy bodies, from about 2,000–5,000 AU out to 10,000–100,000 AU from the Sun. It has never been observed directly: its existence is inferred from the orbits of long-period comets.',
  },
};

/** Strip diacritics and case for search matching. */
export function fold(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
