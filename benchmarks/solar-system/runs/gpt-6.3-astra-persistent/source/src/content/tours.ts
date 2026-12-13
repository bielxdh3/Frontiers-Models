import { type Id, type Pair } from '../science/catalog'
import type { Overlays, Tool } from '../state'

export type Stop = {
  id: Id
  text: Pair
  action?: Tool | 'system' | 'measure' | 'inspect' | 'photo'
  mode?: 'system' | 'overview' | 'follow' | 'belt'
  overlays?: Partial<Overlays>
  side?: number
  mission?: number
}
export type Tour = { title: Pair; subtitle: Pair; stops: Stop[]; lesson: number }
const stop = (id: Id, pt: string, en: string, extra: Partial<Stop> = {}): Stop => ({
  id,
  text: [pt, en],
  ...extra,
})
export const tours: Tour[] = [
  {
    title: ['Grande tour', 'Grand Tour'],
    subtitle: ['Do Sol aos gigantes de gelo', 'From the Sun to the ice giants'],
    lesson: 0,
    stops: [
      stop(
        'sun',
        'A luz que banha os planetas nasce nesta estrela. Observe a granulação da fotosfera e o brilho da coroa, aqui realçados para revelar a textura.',
        'The light on every planet comes from this star. Look at the texture of the photosphere and the glow of the corona, enhanced here for clarity.',
        { action: 'model' },
      ),
      stop(
        'mercury',
        'O menor planeta dá uma volta no Sol em cerca de 88 dias terrestres. As crateras guardam uma história de impactos.',
        'The smallest planet circles the Sun in about 88 Earth days. Its craters preserve a history of impacts.',
        { side: -57, action: 'kepler' },
      ),
      stop(
        'venus',
        'Esta camada clara de nuvens esconde uma superfície muito quente. A atmosfera densa de Vênus retém calor com grande eficiência.',
        'These bright clouds conceal a very hot surface. The dense atmosphere of Venus traps heat very effectively.',
        { action: 'compare', side: 30 },
      ),
      stop(
        'earth',
        'Oceanos, nuvens e continentes passam sob a luz solar. A faixa que separa o dia da noite se chama terminador.',
        'Oceans, clouds and continents rotate through sunlight. The boundary between day and night is the terminator.',
        { action: 'seasons', side: 72 },
      ),
      stop(
        'moon',
        'A Lua acompanha a Terra enquanto as duas viajam ao redor do Sol. A linha tracejada liga a face marcada à Terra no modelo de rotação sincronizada.',
        'The Moon travels with Earth as both circle the Sun. A dashed line joins the marked face to Earth in our synchronous rotation model.',
        { mode: 'system', overlays: { tidal: true }, action: 'phases' },
      ),
      stop(
        'mars',
        'A poeira rica em ferro dá a Marte seus tons de ferrugem. Procure as calotas polares e compare a duração do dia com a da Terra.',
        'Iron-rich dust gives Mars its rust tones. Look for polar caps and compare the length of a day with Earth’s.',
        { side: -42, action: 'compare' },
      ),
      stop(
        'ceres',
        'Entre Marte e Júpiter, uma população de pequenos corpos compartilha uma vasta região. Os pontos representam uma amostra do cinturão, onde orbita Ceres.',
        'Between Mars and Jupiter small bodies share a vast region. These points represent a sample of the belt where Ceres orbits.',
        { mode: 'belt', overlays: { asteroids: true }, action: 'inspect' },
      ),
      stop(
        'jupiter',
        'Faixas de nuvens atravessam o maior planeta. Entre elas gira a Grande Mancha Vermelha, uma tempestade cuja posição no mapa é ilustrativa.',
        'Cloud bands wrap around the largest planet. The Great Red Spot is a storm, shown at an illustrative longitude on this map.',
        { action: 'system', side: 36 },
      ),
      stop(
        'saturn',
        'Centenas de faixas de gelo e rocha orbitam no plano do equador. A divisão de Cassini separa dois dos anéis mais brilhantes.',
        'Icy and rocky material orbits in the equatorial plane. The Cassini Division separates two of the brightest rings.',
        { action: 'photo', side: 48 },
      ),
      stop(
        'uranus',
        'O eixo de Urano é tão inclinado que o planeta parece rolar de lado. Os anéis tênues ajudam a localizar seu equador.',
        'Uranus is tilted so far that it appears to roll on its side. The faint rings help locate its equator.',
        { overlays: { axes: true, faint: true }, side: -71, action: 'seasons' },
      ),
      stop(
        'neptune',
        'A cerca de 30 unidades astronômicas do Sol, Netuno recebe muito menos energia por área que a Terra. A luz leva horas para chegar aqui.',
        'About 30 astronomical units from the Sun, Neptune receives much less energy per area than Earth. Sunlight takes hours to reach it.',
        { action: 'measure', side: 58 },
      ),
      stop(
        'pluto',
        'Além de Netuno, Plutão e Caronte formam um par singular. Acompanhe o sistema até escalas ainda maiores na viagem além dos planetas.',
        'Beyond Neptune, Pluto and Charon form a remarkable pair. The distance journey takes you farther into the outer Solar System.',
        { mode: 'system', action: 'beyond' },
      ),
    ],
  },
  {
    title: ['Terra e Lua', 'Earth and Moon'],
    subtitle: ['Luz, fases e movimento sincronizado', 'Light, phases and synchronous motion'],
    lesson: 3,
    stops: [
      stop(
        'earth',
        'Observe o lado iluminado. A luz do Sol cria o dia, e a rotação leva cada região ao encontro da noite.',
        'Watch the bright hemisphere. Sunlight makes day, and rotation carries each region into night.',
        { side: 77, action: 'seasons' },
      ),
      stop(
        'moon',
        'A Terra e a Lua se deslocam juntas. Nesta vista, a distância local foi reduzida para caber na tela. Meça a distância entre os centros.',
        'Earth and the Moon move together. Local distance has been compressed for this view. Measure the distance between their centers.',
        { mode: 'system', action: 'measure' },
      ),
      stop(
        'moon',
        'O ponto dourado representa a face voltada para a Terra. Para manter a mesma face apontada para o planeta, a Lua gira uma vez por órbita.',
        'The gold point marks the Earth-facing side. To keep one face turned toward the planet, the Moon spins once per orbit.',
        { overlays: { tidal: true }, side: -44, action: 'phases' },
      ),
      stop(
        'earth',
        'A fase lunar depende de onde olhamos. Experimente mudar o ângulo no laboratório e descubra por que um eclipse exige um alinhamento especial.',
        'The lunar phase depends on the viewing direction. Change the angle in the lab to see why an eclipse requires a special alignment.',
        { mode: 'system', action: 'phases' },
      ),
    ],
  },
  {
    title: ['Gigantes e suas luas', 'Giants and their moons'],
    subtitle: ['Quatro destinos, muitos mundos', 'Four destinations, many worlds'],
    lesson: 7,
    stops: [
      stop(
        'jupiter',
        'Íntima vizinhança de Júpiter, as quatro luas galileanas completam suas órbitas em tempos diferentes. Compare Io e Calisto.',
        'Here are the four Galilean moons of Jupiter. They complete their orbits in different times. Compare Io and Callisto.',
        { mode: 'system', action: 'compare' },
      ),
      stop(
        'europa',
        'O gelo de Europa é cortado por longas fraturas. As linhas desta ilustração sugerem a textura da superfície.',
        'Long fractures cross Europa’s ice. These illustrative lines suggest the character of the surface.',
        { side: -35 },
      ),
      stop(
        'saturn',
        'Titã se destaca por sua atmosfera espessa. Mais perto dos anéis, Encélado tem uma superfície gelada e brilhante.',
        'Titan stands out for its thick atmosphere. Closer to the rings, Enceladus has a bright icy surface.',
        { mode: 'system', action: 'system' },
      ),
      stop(
        'uranus',
        'As cinco grandes luas acompanham a inclinação do sistema de Urano. Gire a câmera e observe o plano das órbitas.',
        'The five large moons share the unusual tilt of the Uranian system. Orbit the camera to inspect their orbital plane.',
        { mode: 'system', overlays: { faint: true, axes: true } },
      ),
      stop(
        'triton',
        'Tritão descreve uma órbita retrógrada em torno de Netuno. Compare o sentido da velocidade com a rotação do planeta.',
        'Triton follows a retrograde orbit around Neptune. Compare the velocity direction with the spin of the planet.',
        { mode: 'system', overlays: { velocity: true }, action: 'system' },
      ),
    ],
  },
  {
    title: ['Entender a escala', 'Understanding scale'],
    subtitle: ['O tamanho dos mundos e do espaço vazio', 'Worlds and the empty space between them'],
    lesson: 10,
    stops: [
      stop(
        'sun',
        'A escala de exploração aproxima os planetas e amplia seus discos. É isso que permite encontrar tantos mundos de uma só vez.',
        'Exploration scale brings planets closer together and enlarges their disks. That makes it possible to find so many worlds at once.',
        { mode: 'overview', action: 'scale' },
      ),
      stop(
        'earth',
        'Agora uma única régua vale para tamanhos e distâncias. Os pequenos círculos localizam planetas menores que um pixel.',
        'Now one ruler applies to sizes and distances. The small circles locate planets smaller than a pixel.',
        { mode: 'overview', overlays: { scale: 'relative' }, action: 'scale' },
      ),
      stop(
        'earth',
        'Esta é a separação proporcional entre a Terra e a Lua. Compare o espaço entre elas com o diâmetro do planeta.',
        'This is the proportional separation of Earth and the Moon. Compare the empty space with Earth’s diameter.',
        { mode: 'system', overlays: { scale: 'relative' }, action: 'measure' },
      ),
      stop(
        'jupiter',
        'O diâmetro médio de Júpiter equivale a quase onze Terras. Experimente enfileirar os planetas usando uma única escala.',
        'Jupiter is nearly eleven Earth diameters across. Try lining the planets up at one common scale.',
        { action: 'scale', side: -60 },
      ),
    ],
  },
  {
    title: ['A viagem da luz', 'Light across the Solar System'],
    subtitle: ['Dois centros, um sinal e um atraso', 'Two centers, one signal and a delay'],
    lesson: 9,
    stops: [
      stop(
        'sun',
        'No vácuo, a luz percorre cerca de 300 mil quilômetros por segundo. O tempo de viagem cresce na mesma proporção que a distância.',
        'In a vacuum, light travels about 300 thousand kilometers per second. Travel time increases in proportion to distance.',
        { action: 'measure' },
      ),
      stop(
        'moon',
        'Um sinal de rádio da Terra alcança a Lua em pouco mais de um segundo. O tempo de ida e volta seria aproximadamente o dobro.',
        'A radio signal from Earth reaches the Moon in just over a second. The round trip would take roughly twice as long.',
        { mode: 'system', action: 'measure' },
      ),
      stop(
        'mars',
        'A distância entre Marte e a Terra varia com as duas órbitas. Inverta o tempo e observe o atraso de um sinal mudar.',
        'The distance from Earth to Mars varies with both orbits. Reverse time and watch the signal delay change.',
        { mode: 'overview', action: 'measure' },
      ),
      stop(
        'neptune',
        'Até Netuno, o atraso é de horas. Na régua, o pulso animado usa uma distância congelada e leva três segundos na tela.',
        'At Neptune, the delay is measured in hours. The ruler’s pulse animation holds distance fixed and takes three seconds on screen.',
        { action: 'measure' },
      ),
    ],
  },
  {
    title: ['Siga as descobertas', 'Follow the discoveries'],
    subtitle: ['Marcos da exploração espacial', 'Milestones of space exploration'],
    lesson: 11,
    stops: [
      stop(
        'moon',
        'Em 1969, a Apollo 11 levou duas pessoas à superfície da Lua. Rochas retornaram para análise na Terra.',
        'In 1969 Apollo 11 carried two people to the Moon’s surface. Rocks returned to Earth for analysis.',
        { mission: 0, action: 'missions' },
      ),
      stop(
        'neptune',
        'Em 1989, a Voyager 2 passou por Netuno e registrou a atividade de Tritão. Esta é uma vista do destino.',
        'In 1989 Voyager 2 flew past Neptune and observed activity on Triton. This view shows the destination.',
        { mode: 'system', mission: 1, action: 'missions' },
      ),
      stop(
        'saturn',
        'Cassini iniciou a exploração orbital de Saturno em 2004. A sonda Huygens desceu pela atmosfera de Titã no ano seguinte.',
        'Cassini began orbiting Saturn in 2004. The Huygens probe descended through Titan’s atmosphere the following year.',
        { mission: 2, action: 'missions' },
      ),
      stop(
        'mars',
        'Em 2012, o rover Curiosity pousou na cratera Gale, onde encontrou evidências de ambientes antigos com água.',
        'In 2012 Curiosity landed in Gale crater, where it found evidence of ancient watery environments.',
        { mission: 3, action: 'missions' },
      ),
      stop(
        'ceres',
        'Depois de visitar Vesta, a missão Dawn entrou em órbita de Ceres em 2015 e investigou suas regiões brilhantes.',
        'After visiting Vesta, Dawn entered orbit around Ceres in 2015 and investigated its bright regions.',
        { mission: 4, action: 'missions' },
      ),
      stop(
        'pluto',
        'Em julho de 2015, a New Horizons revelou planícies de gelo em Plutão. O mapa atual usa uma reconstrução educacional da NASA.',
        'In July 2015 New Horizons revealed plains of ice on Pluto. This map is an educational reconstruction from NASA.',
        { mission: 5, action: 'missions' },
      ),
    ],
  },
]
