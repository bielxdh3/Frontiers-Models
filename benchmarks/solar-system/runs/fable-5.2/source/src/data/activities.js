// Learning activities. Each one has a goal, a hint, an optional scene set-up (same step format as
// the tours) and a `check(ctx)` predicate evaluated against the live state, so completion is
// detected from what the learner actually did, not from clicking "done".
//
// ctx: { selected, scale, frame, measure: [a, b] | null, compare: [ids], clock: { simMs, rate, direction, playing },
//        settings, labs: { seasons, moon, kepler, scale }, counts: { viewpoints, bookmarks, favorites, journal },
//        flags: { journeyAu, pulse, photo, shared }, distSunAu(id), focus }
import { lunarEclipseType, moonLatitude, LAB_BODIES } from '../core/astro.js';

const pair = (m, a, b) => !!m && ((m[0] === a && m[1] === b) || (m[0] === b && m[1] === a));
const utcDay = (ms) => new Date(ms).toISOString().slice(0, 10);

export const ACTIVITIES = [
  {
    id: 'largest', level: 1,
    title: { pt: 'Encontre o maior planeta', en: 'Find the largest planet' },
    goal: { pt: 'Selecione o planeta com o maior diâmetro do Sistema Solar.', en: 'Select the planet with the largest diameter in the Solar System.' },
    hint: { pt: 'Use o navegador de corpos ou a busca. A aba "Dados" do inspetor mostra o raio de cada planeta.', en: 'Use the body navigator or the search. The inspector\'s "Data" tab shows each planet\'s radius.' },
    explain: { pt: 'Júpiter tem 142.984 km de diâmetro equatorial: cabem mais de 1.300 Terras em seu volume.', en: 'Jupiter is 142,984 km across at the equator: more than 1,300 Earths would fit in its volume.' },
    check: (c) => c.selected === 'jupiter',
  },
  {
    id: 'moonLight', level: 1,
    title: { pt: 'Terra–Lua em tempo-luz', en: 'Earth–Moon in light-time' },
    goal: { pt: 'Use a ferramenta de medição entre a Terra e a Lua e leia o tempo que a luz leva.', en: 'Use the measuring tool between Earth and the Moon and read how long light takes.' },
    hint: { pt: 'Abra Ferramentas → Medir e escolha Terra e Lua.', en: 'Open Tools → Measure and choose Earth and Moon.' },
    explain: { pt: 'Cerca de 1,3 segundo. A distância varia entre aproximadamente 357 mil e 407 mil km porque a órbita da Lua é elíptica.', en: 'About 1.3 seconds. The distance varies between roughly 357 thousand and 407 thousand km because the Moon\'s orbit is elliptical.' },
    setup: { preset: 'earthMoon', select: 'moon' },
    check: (c) => pair(c.measure, 'earth', 'moon'),
  },
  {
    id: 'reverse', level: 1,
    title: { pt: 'Faça o tempo voltar', en: 'Run time backwards' },
    goal: { pt: 'Inverta o sentido do tempo e deixe a simulação rodando para trás.', en: 'Reverse the direction of time and leave the simulation running backwards.' },
    hint: { pt: 'Na barra de tempo, o botão de sentido é separado do botão de pausa e do controle de velocidade.', en: 'In the time bar, the direction button is separate from the pause button and from the speed control.' },
    explain: { pt: 'As leis do movimento orbital funcionam nos dois sentidos: o modelo calcula a posição de cada corpo para qualquer instante, passado ou futuro.', en: 'The laws of orbital motion work both ways: the model computes each body\'s position for any instant, past or future.' },
    check: (c) => c.clock.direction < 0 && c.clock.playing,
  },
  {
    id: 'trueScale', level: 2,
    title: { pt: 'A Lua na distância real', en: 'The Moon at its true distance' },
    goal: { pt: 'Mude para a escala relativa e enquadre a Terra para ver onde a Lua realmente fica.', en: 'Switch to the relative scale and frame Earth to see where the Moon really is.' },
    hint: { pt: 'O seletor de escala fica no canto da cena. Depois use "Ver sistema" no inspetor da Terra.', en: 'The scale switch is in the corner of the scene. Then use "View system" in Earth\'s inspector.' },
    explain: { pt: 'Na escala real, a Lua fica a cerca de 30 diâmetros terrestres. Quase todas as ilustrações a desenham perto demais.', en: 'At true scale, the Moon lies about 30 Earth diameters away. Almost every illustration draws it far too close.' },
    check: (c) => c.scale === 'relative' && (c.focus === 'earth' || c.focus === 'moon'),
  },
  {
    id: 'retrograde', level: 3,
    title: { pt: 'Marte anda para trás?', en: 'Does Mars go backwards?' },
    goal: { pt: 'Mude para o referencial da Terra, ligue os rastros e selecione Marte para ver o laço do movimento retrógrado aparente.', en: 'Switch to Earth\'s reference frame, turn on the trails and select Mars to see the loop of apparent retrograde motion.' },
    hint: { pt: 'Referencial: Terra, no canto da cena. Use uma velocidade de 1 semana por segundo ou mais e olhe de cima.', en: 'Frame: Earth, in the corner of the scene. Use a speed of 1 week per second or more and look from above.' },
    explain: { pt: 'Marte nunca inverte seu movimento. O laço aparece porque a Terra, mais rápida, ultrapassa Marte por dentro: é um efeito do ponto de vista.', en: 'Mars never reverses its motion. The loop appears because faster Earth overtakes Mars on the inside: it is an effect of the point of view.' },
    setup: { frame: 'earth', layers: { trails: true }, select: 'mars', fitAu: 3, el: 1.4, rate: 604800, play: true, scale: 'exploration' },
    check: (c) => c.frame === 'earth' && c.settings.trails && c.selected === 'mars',
  },
  {
    id: 'noTilt', level: 2,
    title: { pt: 'Uma Terra sem estações', en: 'An Earth without seasons' },
    goal: { pt: 'No laboratório das estações, ajuste a inclinação do eixo para 0° e veja o que acontece com a duração do dia.', en: 'In the seasons laboratory, set the axial tilt to 0° and see what happens to the length of the day.' },
    hint: { pt: 'Aprender → Laboratórios → Estações. Mude também a latitude e a posição na órbita.', en: 'Learn → Laboratories → Seasons. Also change the latitude and the position in the orbit.' },
    explain: { pt: 'Sem inclinação, todo lugar teria 12 horas de luz durante o ano inteiro. As estações vêm da inclinação do eixo, e não da distância ao Sol.', en: 'With no tilt, everywhere would have 12 hours of daylight all year round. Seasons come from the tilt of the axis, not from the distance to the Sun.' },
    check: (c) => c.labs.seasons.touched && Math.abs(c.labs.seasons.tilt) < 0.25,
  },
  {
    id: 'lunarEclipse', level: 3,
    title: { pt: 'Produza um eclipse lunar total', en: 'Produce a total lunar eclipse' },
    goal: { pt: 'No laboratório da Lua, coloque a Lua cheia perto de um nodo da órbita até o eclipse ser total.', en: 'In the Moon laboratory, place the full Moon near a node of its orbit until the eclipse is total.' },
    hint: { pt: 'Fase: Lua cheia (180°). Depois ajuste a distância angular ao nodo para perto de 0° ou 180°.', en: 'Phase: full moon (180°). Then adjust the angular distance from the node to near 0° or 180°.' },
    explain: { pt: 'A Lua precisa atravessar a sombra da Terra. Como sua órbita é inclinada 5,1°, isso só acontece quando a Lua cheia ocorre perto do cruzamento dos dois planos.', en: 'The Moon must pass through Earth\'s shadow. Because its orbit is tilted 5.1°, this happens only when a full moon occurs near where the two planes cross.' },
    check: (c) => {
      const m = c.labs.moon;
      if (!m.touched || Math.abs(((m.elong % 360) + 360) % 360 - 180) > 2) return false;
      return lunarEclipseType(moonLatitude(LAB_BODIES.moonInclination, m.node), m.dist).type === 'total';
    },
  },
  {
    id: 'kepler3', level: 3,
    title: { pt: 'A terceira lei de Kepler', en: 'Kepler\'s third law' },
    goal: { pt: 'No laboratório de órbitas, encontre uma órbita em torno de uma estrela como o Sol com período de 8 anos.', en: 'In the orbit laboratory, find an orbit around a Sun-like star with a period of 8 years.' },
    hint: { pt: 'Mantenha a massa em 1 massa solar e altere o semieixo maior. O quadrado do período é igual ao cubo do semieixo.', en: 'Keep the mass at 1 solar mass and change the semi-major axis. The square of the period equals the cube of the semi-major axis.' },
    explain: { pt: 'Com T² = a³, um período de 8 anos pede a = 4 UA (8² = 4³ = 64). A excentricidade não altera o período.', en: 'With T² = a³, a period of 8 years needs a = 4 AU (8² = 4³ = 64). Eccentricity does not change the period.' },
    check: (c) => c.labs.kepler.touched && Math.abs(c.labs.kepler.mass - 1) < 0.051 && Math.abs(Math.sqrt(c.labs.kepler.a ** 3 / c.labs.kepler.mass) - 8) < 0.15,
  },
  {
    id: 'apollo', level: 1,
    title: { pt: 'Viaje a 20 de julho de 1969', en: 'Travel to 20 July 1969' },
    goal: { pt: 'Leve o relógio da simulação ao dia do pouso da Apollo 11.', en: 'Take the simulation clock to the day Apollo 11 landed.' },
    hint: { pt: 'Clique na data da barra de tempo para abrir o calendário, ou use Ferramentas → Missões.', en: 'Click the date in the time bar to open the calendar, or use Tools → Missions.' },
    explain: { pt: 'Naquele dia a Lua estava em fase crescente, vista da Terra. O observatório mostra a configuração calculada pelo modelo aproximado, e não imagens da missão.', en: 'On that day the Moon was a waxing crescent, as seen from Earth. The observatory shows the configuration computed by the approximate model, not mission imagery.' },
    check: (c) => utcDay(c.clock.simMs) === '1969-07-20',
  },
  {
    id: 'neptuneLight', level: 2,
    title: { pt: 'A luz até Netuno', en: 'Light to Neptune' },
    goal: { pt: 'Meça a distância do Sol a Netuno e descubra quantas horas a luz do Sol leva para chegar lá.', en: 'Measure the distance from the Sun to Neptune and find how many hours sunlight takes to get there.' },
    hint: { pt: 'Ferramentas → Medir, com Sol e Netuno. Nas configurações você pode mudar a unidade para tempo-luz.', en: 'Tools → Measure, with Sun and Neptune. In the settings you can change the unit to light-time.' },
    explain: { pt: 'Pouco mais de 4 horas. Ao meio-dia em Netuno, o Sol é cerca de 900 vezes mais fraco que na Terra.', en: 'A little over 4 hours. At noon on Neptune, the Sun is about 900 times fainter than on Earth.' },
    check: (c) => pair(c.measure, 'sun', 'neptune'),
  },
  {
    id: 'compare', level: 1,
    title: { pt: 'Compare a Terra e Marte', en: 'Compare Earth and Mars' },
    goal: { pt: 'Abra a comparação com a Terra e Marte lado a lado e compare gravidade e duração do dia.', en: 'Open the comparison with Earth and Mars side by side and compare gravity and length of day.' },
    hint: { pt: 'Ferramentas → Comparar. Você pode informar uma massa para ver o peso em cada mundo.', en: 'Tools → Compare. You can enter a mass to see the weight on each world.' },
    explain: { pt: 'Marte tem cerca de 38 % da gravidade da Terra e um dia apenas 40 minutos mais longo.', en: 'Mars has about 38% of Earth\'s gravity and a day only 40 minutes longer.' },
    check: (c) => c.compare.includes('earth') && c.compare.includes('mars'),
  },
  {
    id: 'viewpoint', level: 1,
    title: { pt: 'Guarde um ponto de vista', en: 'Save a viewpoint' },
    goal: { pt: 'Enquadre uma cena de que você goste e salve-a como ponto de vista.', en: 'Frame a scene you like and save it as a viewpoint.' },
    hint: { pt: 'Ferramentas → Coleções → Pontos de vista → Salvar vista atual.', en: 'Tools → Collections → Viewpoints → Save current view.' },
    explain: { pt: 'Um ponto de vista guarda a câmera, a data, a escala e o referencial. Fica salvo apenas neste navegador e pode ser exportado em um arquivo.', en: 'A viewpoint stores the camera, the date, the scale and the reference frame. It is saved only in this browser and can be exported to a file.' },
    check: (c) => c.counts.viewpoints > 0,
  },
  {
    id: 'comet', level: 2,
    title: { pt: 'O cometa perto do Sol', en: 'The comet near the Sun' },
    goal: { pt: 'Leve o tempo até o periélio do cometa didático e selecione-o para ver as caudas.', en: 'Take time to the perihelion of the teaching comet and select it to see its tails.' },
    hint: { pt: 'Barra de tempo → Eventos → Periélio do cometa didático.', en: 'Time bar → Events → Perihelion of the teaching comet.' },
    explain: { pt: 'As caudas apontam para longe do Sol, e não para trás do movimento: são empurradas pela luz e pelo vento solar. Este cometa é hipotético.', en: 'The tails point away from the Sun, not behind the motion: they are pushed by sunlight and the solar wind. This comet is hypothetical.' },
    check: (c) => c.selected === 'comet' && c.distSunAu('comet') < 1.3,
  },
  {
    id: 'oort', level: 2,
    title: { pt: 'Até a Nuvem de Oort', en: 'Out to the Oort Cloud' },
    goal: { pt: 'Na jornada além de Netuno, avance até pelo menos 2.000 UA do Sol.', en: 'In the journey beyond Neptune, travel out to at least 2,000 AU from the Sun.' },
    hint: { pt: 'Ferramentas → Jornada além de Netuno. A escala da régua é logarítmica.', en: 'Tools → Journey beyond Neptune. The ruler uses a logarithmic scale.' },
    explain: { pt: 'A Nuvem de Oort é uma hipótese apoiada pelas órbitas dos cometas de longo período: nenhum de seus corpos foi observado no lugar.', en: 'The Oort Cloud is a hypothesis supported by the orbits of long-period comets: none of its bodies has been observed in place.' },
    check: (c) => c.flags.journeyAu >= 2000,
  },
  {
    id: 'barycenter', level: 3,
    title: { pt: 'O centro de Plutão e Caronte', en: 'The centre of Pluto and Charon' },
    goal: { pt: 'Na escala relativa, com os baricentros visíveis, enquadre o sistema de Plutão e veja em torno de que ponto os dois giram.', en: 'At relative scale, with barycenters visible, frame the Pluto system and see which point the two circle.' },
    hint: { pt: 'Selecione Plutão, use "Ver sistema" e ligue "Baricentros" nas camadas.', en: 'Select Pluto, use "View system" and turn on "Barycenters" in the layers.' },
    explain: { pt: 'O baricentro fica fora de Plutão, no espaço entre os dois. Por isso muitos descrevem o par como um sistema duplo.', en: 'The barycenter lies outside Pluto, in the space between the two. That is why many describe the pair as a double system.' },
    setup: { focus: 'pluto', system: true, select: 'pluto', rate: 21600, play: true },
    check: (c) => c.scale === 'relative' && c.settings.barycenters && c.settings.labels && (c.focus === 'pluto' || c.focus === 'charon'),
  },
];
