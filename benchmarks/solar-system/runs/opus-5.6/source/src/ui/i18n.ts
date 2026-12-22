// Every word on screen, in Brazilian Portuguese and in English. The browser's language decides.
export type Lang = 'pt' | 'en';
export const lang: Lang = (navigator.languages?.[0] ?? navigator.language ?? 'en').toLowerCase().startsWith('pt') ? 'pt' : 'en';
const locale = lang === 'pt' ? 'pt-BR' : 'en-US';

const T = {
  // observation
  overview: ['Visão geral', 'Overview'],
  overviewTip: ['Voltar a ver o sistema inteiro (O)', 'Back to the whole system (O)'],
  exploration: ['Exploração', 'Exploration'],
  explorationTip: ['Planetas aumentados e mais próximos, para viajar', 'Planets drawn larger and closer together, for travelling'],
  proportional: ['Proporcional', 'Proportional'],
  proportionalTip: ['Tamanhos e distâncias reais', 'True sizes and true distances'],
  play: ['Continuar (Espaço)', 'Play (Space)'], pause: ['Pausar (Espaço)', 'Pause (Space)'],
  speedTip: ['Velocidade do tempo', 'Speed of time'],
  enterSandbox: ['Entrar no sandbox', 'Enter the sandbox'],
  enterSandboxTip: ['O mesmo sistema, agora nas suas mãos', 'The same system, now in your hands'],
  second: ['1 segundo', '1 second'],
  paused: ['Tempo parado', 'Time is paused'],
  skip: ['Clique ou tecle para pular', 'Click or press any key to skip'],
  // facts
  diameter: ['Diâmetro', 'Diameter'], day: ['Um dia', 'One day'], year: ['Um ano', 'One year'], orbit: ['Uma volta', 'One orbit'], temp: ['Temperatura', 'Temperature'], mass: ['Massa', 'Mass'], speed: ['Velocidade', 'Speed'],
  // loading
  loading: ['Preparando o céu', 'Preparing the sky'],
  loadShaders: ['Afinando a luz', 'Tuning the light'], loadMaps: ['Trazendo os planetas', 'Bringing in the planets'], loadMatter: ['Assentando a matéria dos planetas', 'Settling the matter inside planets'], loadReady: ['Pronto', 'Ready'],
  noGpuTitle: ['O Orbitarium precisa de WebGPU', 'Orbitarium needs WebGPU'],
  noGpuText: ['Abra esta página no Chrome ou no Edge atualizados, em um computador com placa de vídeo, e confira se a aceleração de hardware está ligada.', 'Open this page in an up-to-date Chrome or Edge, on a computer with a graphics card, and check that hardware acceleration is on.'],
  lostTitle: ['A placa de vídeo reiniciou', 'The graphics card was reset'], lostText: ['Recarregando o céu…', 'Bringing the sky back…'], lostOften: ['Isso já aconteceu algumas vezes seguidas. Feche outros programas pesados e recarregue a página.', 'This has happened a few times in a row. Close other demanding programs and reload the page.'],
  // sandbox chrome
  clearAll: ['Limpar tudo', 'Clear all'], clearAllTip: ['Remove todos os corpos, inclusive o Sol', 'Removes every body, the Sun included'],
  restart: ['Reiniciar', 'Restart'], restartTip: ['Volta ao momento em que você entrou', 'Back to the moment you came in'],
  leave: ['Sair', 'Leave'], leaveTip: ['Volta ao sistema original, intacto', 'Back to the untouched original'],
  replay: ['Rever', 'Replay'], replayTip: ['Rever os últimos segundos em câmera lenta', 'Watch the last seconds again in slow motion'],
  scenarios: ['Cenários', 'Scenarios'], scenariosTip: ['Doze situações prontas para mexer', 'Twelve situations, ready to play with'],
  closeReplay: ['Voltar ao presente', 'Back to the present'], closeReplayTip: ['Tudo continua de onde estava', 'Everything goes on from where it was'], replaying: ['Momento da reprise', 'Moment of the replay'], slowMotion: ['Reprise, 3× mais lenta', 'Replay, 3× slower'],
  help: ['Tutorial', 'Tutorial'], helpTip: ['Abrir o tutorial', 'Open the tutorial'],
  lessonSkip: ['Pular', 'Skip'], lessonDone: ['Entendi', 'Got it'],
  lesson_throw: ['Arremesse um planeta', 'Throw a planet'], lesson_throwText: ['Pegue {a}, leve a mão na direção {of} e solte com ela ainda em movimento.', 'Grab {a}, swing it towards {b}, and let go while your hand is still moving.'], lesson_miss: ['Essa passou longe. Pegue de novo e mire até {b} acender.', 'That one went wide. Grab it again and aim until {b} lights up.'],
  lesson_look: ['Dê a volta', 'Take a walk around'], lesson_lookText: ['Arraste o espaço vazio para girar a vista. A roda do mouse aproxima e afasta.', 'Drag empty space to turn the view. The mouse wheel takes you closer or farther away.'],
  lesson_tools: ['Tem mais dezenove', 'Nineteen more'], lesson_toolsText: ['Aquilo era só a mão. As outras ferramentas estão aqui embaixo: escolha uma.', 'That was only the hand. The other tools are down here: pick one.'],
  lesson_end: ['O resto é seu', 'The rest is yours'], lesson_endText: ['O painel à direita diz o que cada ferramenta faz. Cenários monta situações inteiras, e Reiniciar traz tudo de volta.', 'The panel on the right says what each tool does. Scenarios sets up whole situations, and Restart brings everything back.'],
  particles: ['partículas', 'particles'], fps: ['quadros/s', 'frames/s'],
  close: ['Fechar', 'Close'],
  release: ['Soltar', 'Let go'], normal: ['Normal', 'Normal'],
  unavailable: ['Não funciona em', 'Does not work on'], onStar: ['estrelas', 'stars'], onHole: ['buracos negros', 'black holes'],
  impact: ['Impacto', 'Impact'], angle: ['ângulo', 'angle'], headOn: ['Em cheio', 'Dead centre'], nearCentre: ['Perto do centro', 'Near the centre'], target: ['Alvo', 'Target'], chosen: ['Colocar', 'Place'], solar: ['Sistema Solar inteiro', 'Whole Solar System'], grazing: ['De raspão', 'Grazing'], offCentre: ['Fora do centro', 'Off centre'],
} as const;
export type Key = keyof typeof T;
export const t = (k: Key): string => T[k][lang === 'pt' ? 0 : 1];

type Pair = readonly [string, string];
export const pick = (p: Pair): string => p[lang === 'pt' ? 0 : 1];

export const NAMES: Record<string, Pair> = {
  sun: ['Sol', 'Sun'], mercury: ['Mercúrio', 'Mercury'], venus: ['Vênus', 'Venus'], earth: ['Terra', 'Earth'], moon: ['Lua', 'Moon'], mars: ['Marte', 'Mars'], jupiter: ['Júpiter', 'Jupiter'],
  io: ['Io', 'Io'], europa: ['Europa', 'Europa'], ganymede: ['Ganimedes', 'Ganymede'], callisto: ['Calisto', 'Callisto'], saturn: ['Saturno', 'Saturn'], enceladus: ['Encélado', 'Enceladus'], titan: ['Titã', 'Titan'],
  uranus: ['Urano', 'Uranus'], neptune: ['Netuno', 'Neptune'], triton: ['Tritão', 'Triton'], pluto: ['Plutão', 'Pluto'], charon: ['Caronte', 'Charon'], ceres: ['Ceres', 'Ceres'], vesta: ['Vesta', 'Vesta'], pallas: ['Palas', 'Pallas'], hygiea: ['Hígia', 'Hygiea'],
  encke: ['Cometa Encke', 'Comet Encke'],
  asteroid: ['Asteroide', 'Asteroid'], ironball: ['Bola de ferro', 'Iron ball'], star: ['Estrela', 'Star'], reddwarf: ['Anã vermelha', 'Red dwarf'], bluestar: ['Estrela azul', 'Blue star'], whitedwarf: ['Anã branca', 'White dwarf'], remnant: ['Remanescente', 'Remnant'], blackhole: ['Buraco negro', 'Black hole'],
  theia: ['Theia', 'Theia'], world: ['Mundo novo', 'New world'], rogue: ['Intruso', 'Intruder'], fragment: ['Fragmento', 'Fragment'], newmoon: ['Lua jovem', 'Young moon'], ringworld: ['Mundo-rosquinha', 'Doughnut world'],
};
export const nameOf = (id: string) => pick(NAMES[id] ?? [id, id]);
/** The name as it stands in a sentence: "a Terra", "the Moon". */
export const theName = (id: string) => (lang === 'pt' ? ({ earth: 'a ', moon: 'a ', sun: 'o ' } as Record<string, string>)[id] ?? '' : id === 'moon' || id === 'sun' ? 'the ' : '') + nameOf(id);
/** "da Terra", "of Mars" */
export const ofName = (id: string) => (lang === 'pt' ? `d${theName(id).match(/^[ao] /) ? theName(id) : `e ${nameOf(id)}`}` : `of ${theName(id)}`);

export const LINES: Record<string, Pair> = {
  sun: ['Uma estrela tão grande que 1,3 milhão de Terras caberiam dentro dela.', 'A star so large that 1.3 million Earths would fit inside it.'],
  mercury: ['Aqui, de um nascer do Sol ao outro, passam-se dois anos mercurianos.', 'From one sunrise to the next, two of its years go by.'],
  venus: ['O ar é denso o bastante para esmagar um submarino e quente o bastante para derreter chumbo.', 'Its air is thick enough to crush a submarine and hot enough to melt lead.'],
  earth: ['O único lugar conhecido de onde alguém olha de volta.', 'The only place we know of where someone is looking back.'],
  moon: ['Afasta-se de nós 3,8 cm por ano, mais ou menos o ritmo em que crescem as unhas.', 'It moves away from us 3.8 cm a year, about as fast as fingernails grow.'],
  mars: ['Seu grande cânion iria do Oiapoque ao Chuí.', 'Its great canyon would stretch from New York to Los Angeles.'],
  jupiter: ['Sua Grande Mancha Vermelha é uma tempestade mais larga que a Terra.', 'Its Great Red Spot is a storm wider than the Earth.'],
  io: ['O mundo mais vulcânico que conhecemos, amassado pela gravidade de Júpiter.', 'The most volcanic world we know, kneaded by Jupiter’s gravity.'],
  europa: ['Sob o gelo rachado parece haver mais água do que em todos os oceanos da Terra.', 'Beneath the cracked ice there seems to be more water than in all of Earth’s oceans.'],
  ganymede: ['A maior de todas as luas, maior até que Mercúrio.', 'The largest moon of all, bigger even than Mercury.'],
  callisto: ['Uma das superfícies mais antigas e cheias de crateras do Sistema Solar.', 'One of the oldest and most cratered surfaces in the Solar System.'],
  saturn: ['Anéis com 280 mil km de largura e, em geral, só uns dez metros de espessura.', 'Rings 280,000 km across and, in most places, only about ten metres thick.'],
  enceladus: ['Jatos de água salgada saem do polo sul e alimentam um dos anéis de Saturno.', 'Jets of salty water shoot from its south pole and feed one of Saturn’s rings.'],
  titan: ['Tem chuva, rios e lagos, tudo de metano líquido.', 'It has rain, rivers and lakes, all of liquid methane.'],
  uranus: ['Gira deitado: cada polo tem 42 anos seguidos de luz.', 'It spins on its side: each pole gets 42 years of daylight in a row.'],
  neptune: ['Tem os ventos mais rápidos já medidos num planeta: 2.000 km/h.', 'It has the fastest winds ever measured on a planet: 2,000 km/h.'],
  triton: ['Orbita ao contrário: Netuno provavelmente a capturou.', 'It orbits backwards: Neptune probably captured it.'],
  pluto: ['Seu coração claro é uma geleira de nitrogênio maior que a França.', 'Its bright heart is a glacier of nitrogen larger than France.'],
  charon: ['Tem metade da largura de Plutão: os dois giram em torno de um ponto no vazio.', 'Half as wide as Pluto: the two circle a point in empty space.'],
  ceres: ['O maior corpo do cinturão de asteroides, com manchas brilhantes de sal.', 'The largest body in the asteroid belt, with bright patches of salt.'],
  vesta: ['O asteroide mais brilhante, às vezes visível a olho nu.', 'The brightest asteroid, sometimes visible to the naked eye.'],
  pallas: ['Tem tantas crateras que já foi comparado a uma bola de golfe.', 'So cratered that it has been compared to a golf ball.'],
  hygiea: ['Quase redondo: foi despedaçado há muito tempo e se juntou de novo.', 'Nearly round: it was shattered long ago and gathered itself back together.'],
  encke: ['Volta a cada 3,3 anos, mais depressa que quase todos os cometas conhecidos.', 'It returns every 3.3 years, sooner than almost any other known comet.'],
};

/** Mean surface or cloud-top temperature, Celsius. */
export const TEMPS: Record<string, number | [number, number]> = { sun: 5500, mercury: [-180, 430], venus: 464, earth: 15, moon: [-173, 127], mars: -63, jupiter: -108, io: -143, europa: -171, ganymede: -163, callisto: -139, saturn: -139, enceladus: -198, titan: -179, uranus: -197, neptune: -201, triton: -235, pluto: -229, charon: -220, ceres: -105, vesta: -104, pallas: -109, hygiea: -109, encke: -30 };

const nf = (d = 0) => new Intl.NumberFormat(locale, { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const num = (x: number, d = 0) => nf(d).format(x);
/** At most three significant digits, in plain notation. */
export const sig = (x: number) => new Intl.NumberFormat(locale, { maximumSignificantDigits: 3 }).format(x);
export const km = (x: number) => `${x >= 100 ? num(Math.round(x)) : sig(x)} km`;
export const degC = (x: number | [number, number]) => (Array.isArray(x) ? `${num(x[0])} ${lang === 'pt' ? 'a' : 'to'} ${num(x[1])} °C` : `${num(x)} °C`);

/** Hours in natural words: "10 h 33 min", "24 days". */
export function duration(hours: number): string {
  const h = Math.abs(hours), pt = lang === 'pt';
  if (h < 48) { const w = Math.floor(h), m = Math.round((h - w) * 60); return m === 60 ? `${w + 1} h` : m && h < 30 ? `${w} h ${m} min` : `${w} h`; }
  const d = h / 24; if (d < 900) return `${d < 20 ? num(d, 1) : num(Math.round(d))} ${pt ? 'dias' : 'days'}`;
  const y = d / 365.25; return `${y < 20 ? num(y, 1) : num(Math.round(y))} ${pt ? 'anos da Terra' : 'Earth years'}`;
}

/** The pace of time in plain words. */
export function rateWords(secondsPerSecond: number): string {
  const s = secondsPerSecond, pt = lang === 'pt';
  const unit = (v: number, one: Pair, many: Pair) => { const r = v < 10 ? Math.round(v * 10) / 10 : Math.round(v); return `${num(r, 1)} ${pick(r < 2 && r <= 1 ? one : many)}`; };
  if (s < 0.05) return pt ? 'parado' : 'still';
  if (s < 90) return unit(s, ['segundo', 'second'], ['segundos', 'seconds']);
  if (s < 5400) return unit(s / 60, ['minuto', 'minute'], ['minutos', 'minutes']);
  if (s < 129600) return unit(s / 3600, ['hora', 'hour'], ['horas', 'hours']);
  if (s < 3888000) return unit(s / 86400, ['dia', 'day'], ['dias', 'days']);
  if (s < 28000000) return unit(s / 2629800, ['mês', 'month'], ['meses', 'months']);
  return unit(s / 31557600, ['ano', 'year'], ['anos', 'years']);
}
