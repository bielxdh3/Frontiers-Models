import { ArrowLeft, BookOpen, Orbit, Search, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { app as a } from '../controller'
import { has } from '../locale'
import { type Pair, sources } from '../science/catalog'
import { Button, Dialog, Icon, Info, Link, Row } from './bits'

type Example =
  | 'perspective'
  | 'scale'
  | 'compare'
  | 'kepler'
  | 'seasons'
  | 'phases'
  | 'model'
  | 'ruler'
  | 'moon'
  | 'venus'
  | 'apsides'
  | 'earth'
  | 'beyond'
type Article = {
  title: Pair
  lead: Pair
  deeper: Pair
  demo: Example
  next: string
  syn: string
  source: string
}
const glossary = 'https://science.nasa.gov/learn/basics-of-space-flight/glossary/'
const article = (
  title: Pair,
  lead: Pair,
  deeper: Pair,
  demo: Example,
  next: string,
  syn = '',
  source = glossary,
): Article => ({ title, lead, deeper, demo, next, syn, source })
export const topics: Record<string, Article> = {
  au: article(
    ['Unidade astronômica', 'Astronomical unit'],
    [
      'A unidade astronômica é uma régua conveniente para o Sistema Solar.',
      'The astronomical unit is a handy ruler for the Solar System.',
    ],
    [
      'Uma UA equivale exatamente a 149.597.870,7 km. A distância real da Terra ao Sol varia ao redor desse valor.',
      'One AU is exactly 149,597,870.7 km. Earth’s distance from the Sun varies around that value.',
    ],
    'scale',
    'light',
    'au ua km distância distance',
    sources.constants,
  ),
  light: article(
    ['Tempo-luz', 'Light-time'],
    [
      'Tempo necessário para a luz atravessar uma distância no vácuo.',
      'Time light takes to cross a distance in vacuum.',
    ],
    [
      'Dividimos a separação entre centros pela velocidade da luz, 299.792,458 km/s. A régua não calcula o movimento do receptor durante o percurso.',
      'Divide center separation by the speed of light, 299,792.458 km/s. The ruler does not solve the motion of the receiver during transit.',
    ],
    'ruler',
    'au',
    'radio sinal travel',
    sources.constants,
  ),
  diameter: article(
    ['Diâmetro', 'Diameter'],
    ['Largura de uma esfera medida pelo centro.', 'The width of a sphere measured through the center.'],
    [
      'O diâmetro é duas vezes o raio. Para um corpo achatado, usamos o dobro do raio médio publicado, que pode diferir do diâmetro equatorial.',
      'Diameter is twice radius. For flattened worlds we use twice the published mean radius, which can differ from equatorial diameter.',
    ],
    'scale',
    'density',
    'tamanho size raio radius',
    sources.planets,
  ),
  mass: article(
    ['Massa', 'Mass'],
    [
      'Medida da inércia de um corpo, expressa em quilogramas.',
      'A measure of a body’s inertia, expressed in kilograms.',
    ],
    [
      'Um objeto conserva sua massa ao viajar da Terra para a Lua. Seu peso muda porque a aceleração da gravidade é diferente.',
      'An object keeps its mass when moved from Earth to the Moon. Its weight changes because gravitational acceleration differs.',
    ],
    'kepler',
    'gravity',
    'peso weight kg',
  ),
  gravity: article(
    ['Gravidade', 'Gravity'],
    ['Atração entre corpos com massa.', 'The attraction between objects with mass.'],
    [
      'Fora de um corpo esférico isolado, g = GM/r². Dobrar a distância ao centro reduz a aceleração a um quarto. A massa de teste cancela na aceleração.',
      'Outside an isolated spherical body, g = GM/r². Doubling distance to the center cuts acceleration to a quarter. Test mass cancels from acceleration.',
    ],
    'kepler',
    'mass',
    'peso weight newton força force',
    sources.gravity,
  ),
  density: article(
    ['Densidade', 'Density'],
    ['Quanta massa existe em certo volume.', 'Mass contained in a given volume.'],
    [
      'A densidade média é a massa total dividida pelo volume. Em um gigante gasoso, a densidade local pode mudar muito com a profundidade.',
      'Mean density is total mass divided by volume. Local density can vary greatly with depth inside a gas giant.',
    ],
    'compare',
    'diameter',
    'volume',
    sources.planets,
  ),
  rotation: article(
    ['Rotação', 'Rotation'],
    ['Giro de um corpo em torno do próprio eixo.', 'The spin of a body about its own axis.'],
    [
      'O sentido retrógrado de Vênus contrasta com o da maioria dos planetas. Um sinal negativo no período indica direção, não uma duração negativa.',
      'Retrograde Venus spins in the opposite sense to most planets. A minus sign on its spin period denotes direction, not negative duration.',
    ],
    'venus',
    'sidereal',
    'spin giro',
  ),
  revolution: article(
    ['Translação', 'Revolution'],
    ['Movimento de um corpo ao redor de outro.', 'The motion of one body around another.'],
    [
      'O período orbital mede o tempo de uma volta. Para massas de teste ao redor do mesmo centro, seu quadrado cresce com o cubo do semieixo maior.',
      'Orbital period measures one revolution. For test masses around the same center its square grows with the cube of the semi-major axis.',
    ],
    'kepler',
    'eccentricity',
    'ano year orbit revolução período',
    sources.gravity,
  ),
  sidereal: article(
    ['Dia sideral', 'Sidereal day'],
    [
      'Uma rotação medida em relação a direções distantes.',
      'A rotation measured relative to distant directions.',
    ],
    [
      'A Terra completa o giro sideral em cerca de 23 h 56 min. Nesse intervalo, também avança em sua órbita.',
      'Earth completes a sidereal spin in about 23 h 56 min. In that interval Earth also advances along its orbit.',
    ],
    'earth',
    'solar',
    'sideral rotation',
  ),
  solar: article(
    ['Dia solar', 'Solar day'],
    [
      'Intervalo entre duas passagens sucessivas do Sol pelo meridiano local.',
      'The interval between successive transits of the Sun across a local meridian.',
    ],
    [
      'O valor médio depende da rotação e da órbita. Para Vênus, os sentidos opostos encurtam o dia solar em relação ao seu giro sideral.',
      'The average depends on spin and orbit. On Venus, opposite directions shorten the solar day compared with its sidereal spin.',
    ],
    'venus',
    'rotation',
    'sol solar',
  ),
  inclination: article(
    ['Inclinação orbital', 'Orbital inclination'],
    [
      'Ângulo entre um plano orbital e um plano escolhido como referência.',
      'Angle between an orbital plane and a chosen reference plane.',
    ],
    [
      'Planetas usam a eclíptica J2000. Para uma lua usamos o plano da tabela do JPL. Um ângulo maior que 90° descreve uma órbita retrógrada nesse referencial.',
      'Planets use the J2000 ecliptic. For a moon we use the plane in the JPL table. An angle over 90° describes retrograde motion in that frame.',
    ],
    'phases',
    'frame',
    'plano eclíptica node',
    sources.satelliteOrbits,
  ),
  eccentricity: article(
    ['Excentricidade', 'Eccentricity'],
    [
      'Número que descreve quanto uma órbita se afasta do círculo.',
      'A number describing how far an orbit departs from a circle.',
    ],
    [
      'O círculo tem e = 0. Uma elipse fechada tem e menor que 1. Mantendo o semieixo, aumentar e diminui o periastro sem mudar o período ideal.',
      'A circle has e = 0. A bound ellipse has e below 1. At fixed semi-major axis, larger e reduces periapsis without changing the ideal period.',
    ],
    'kepler',
    'perihelion',
    'elipse Kepler ellipse',
    sources.gravity,
  ),
  tilt: article(
    ['Inclinação axial', 'Axial tilt'],
    [
      'Desvio do eixo de giro em relação à perpendicular ao plano da órbita.',
      'Tilt of the spin axis relative to the orbital plane normal.',
    ],
    [
      'Durante a translação terrestre os hemisférios se alternam na exposição à luz. A inclinação muda a altura do Sol e a duração do dia.',
      'As Earth orbits, the hemispheres take turns leaning toward the light. Tilt changes both the Sun’s elevation and day length.',
    ],
    'seasons',
    'inclination',
    'estações seasons eixo axis obliquidade',
    sources.tilt,
  ),
  perihelion: article(
    ['Periélio', 'Perihelion'],
    ['Ponto da órbita mais próximo do Sol.', 'The point of the orbit closest to the Sun.'],
    [
      'Na elipse kepleriana a distância no periélio é a(1 − e). É onde a velocidade orbital é máxima.',
      'For a Kepler ellipse perihelion distance is a(1 − e). Orbital speed is highest there.',
    ],
    'apsides',
    'aphelion',
    'periastro periapsis',
    sources.gravity,
  ),
  aphelion: article(
    ['Afélio', 'Aphelion'],
    ['Ponto da órbita mais distante do Sol.', 'The point of the orbit farthest from the Sun.'],
    [
      'A distância máxima vale a(1 + e). A área varrida em um intervalo de tempo é igual à varrida no mesmo intervalo no periélio.',
      'Maximum distance is a(1 + e). The area swept in an interval equals that swept over the same time at perihelion.',
    ],
    'kepler',
    'perihelion',
    'apoastro apoapsis',
    sources.gravity,
  ),
  locking: article(
    ['Rotação síncrona', 'Tidal locking'],
    [
      'Quando rotação e órbita mantêm uma mesma face voltada para o corpo central.',
      'Spin and orbital motion keep one face toward the parent body.',
    ],
    [
      'Na Lua há pequenas oscilações aparentes chamadas librações. O marcador didático segue a direção da Terra sem essas oscilações.',
      'The Moon has small apparent oscillations called librations. Our teaching marker tracks the direction of Earth without these oscillations.',
    ],
    'moon',
    'phase',
    'maré tidal synchronous',
    sources.phases,
  ),
  phase: article(
    ['Fase lunar', 'Lunar phase'],
    [
      'Forma da parte ensolarada da Lua visível da Terra.',
      'Shape of the sunlit portion of the Moon visible from Earth.',
    ],
    [
      'Quando a Lua está quase na direção do Sol, a face voltada para nós fica em grande parte escura. Em oposição vemos quase toda a metade iluminada.',
      'Near the direction of the Sun, the Moon’s near side is mostly dark. At opposition we see almost the entire illuminated half.',
    ],
    'phases',
    'eclipse',
    'lua moon crescente',
    sources.phases,
  ),
  eclipse: article(
    ['Eclipse', 'Eclipse'],
    [
      'Alinhamento em que um corpo bloqueia luz que atingiria outro.',
      'An alignment where one body blocks light headed to another.',
    ],
    [
      'O plano orbital lunar é inclinado. Um eclipse exige alinhamento perto de um nó, onde esse plano cruza a eclíptica.',
      'The lunar orbital plane is tilted. An eclipse needs alignment near a node, where this plane crosses the ecliptic.',
    ],
    'phases',
    'inclination',
    'umbra penumbra sombra shadow',
    sources.eclipses,
  ),
  barycenter: article(
    ['Baricentro', 'Barycenter'],
    [
      'Centro de massa compartilhado por dois ou mais corpos.',
      'The shared center of mass of two or more bodies.',
    ],
    [
      'A tabela planetária representa a Terra e a Lua por seu baricentro. Aqui o centro terrestre acompanha esse ponto como aproximação. A posição lunar é somada separadamente.',
      'The planetary table uses the Earth–Moon barycenter. Our Earth center follows that point approximately. Lunar position is added separately.',
    ],
    'moon',
    'frame',
    'center centro de massa',
    sources.elements,
  ),
  frame: article(
    ['Referencial', 'Reference frame'],
    [
      'Origem e eixos usados para descrever posição e movimento.',
      'The origin and axes used to describe position and motion.',
    ],
    [
      'Para estudar o sistema de luas, subtraímos a posição do planeta. Seguir um objeto com a câmera não altera a distância heliocêntrica.',
      'To study a moon system we subtract the planet’s position. Camera follow leaves heliocentric distance unchanged.',
    ],
    'perspective',
    'barycenter',
    'coordenadas coordinates J2000 retrógrado retrograde apparent motion movimento aparente',
    'https://science.nasa.gov/learn/basics-of-space-flight/chapter2-1/',
  ),
  model: article(
    ['Sobre o modelo', 'About the model'],
    [
      'O observatório separa o cálculo físico do desenho em tela.',
      'The observatory separates physical calculations from screen presentation.',
    ],
    [
      'Consulte o modelo para ver épocas, unidades, mapeamento, efeitos visuais e limites de precisão.',
      'Open the model details for epochs, units, display mapping, visual effects and precision limits.',
    ],
    'model',
    'au',
    'escala scale fontes sources',
    sources.elements,
  ),
}
function example(demo: Example, id: string) {
  if (demo === 'ruler') {
    a.closeTool(true)
    a.startRuler('sun', 'earth')
  } else if (demo === 'moon') {
    a.closeTool(true)
    a.system('moon')
    if (id === 'locking') a.prefsPatch({ tidal: true })
  } else if (demo === 'earth' || demo === 'venus') {
    a.select(demo, true)
    a.tab = 'data'
    a.update()
  } else if (demo === 'apsides') {
    a.select('mercury', false, false)
    a.resetView()
    a.prefsPatch({ apsides: true, paths: 'selection' })
  } else if (demo === 'compare') a.openComparison(['earth', 'saturn'])
  else {
    if (id === 'eccentricity') a.sample = { ...a.sample, e: 0.65 }
    a.open(demo)
  }
}
export function Glossary() {
  const { tr, local } = a.l
  const [search, change] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const current = topics[a.currentTerm]
  const results = Object.entries(topics).filter(([id, b]) => has([id, ...b.title, b.syn].join(' '), search))
  const follow = (id: string) =>
    a.term(id, { id: a.currentTerm, y: box.current?.parentElement?.scrollTop || 0 })
  function back() {
    const prev = a.articleTrail.pop()
    if (prev) {
      a.currentTerm = prev.id
      a.articleScroll = prev.y
      a.update()
    } else if (current) {
      a.currentTerm = ''
      a.articleScroll = 0
      a.update()
    } else a.closeTool()
  }
  useLayoutEffect(() => {
    box.current?.parentElement?.scrollTo(0, a.articleScroll)
  }, [a.currentTerm])
  return (
    <Dialog title={tr('Enciclopédia', 'Encyclopedia')} kind="mid" back={current ? back : undefined}>
      <div className="stack" ref={box}>
        {current ? (
          <article className="stack">
            <div className="kicker">{tr('Glossário interativo', 'Interactive glossary')}</div>
            <h1>{local(current.title)}</h1>
            <p className="article-lead">{local(current.lead)}</p>
            <Info title={tr('Em mais detalhes', 'In more detail')}>
              <p>{local(current.deeper)}</p>
            </Info>
            <Button icon={Orbit} primary onClick={() => example(current.demo, a.currentTerm)}>
              {tr('Explorar exemplo', 'Explore example')}
            </Button>
            <Link href={current.source}>{tr('Referência NASA / JPL', 'NASA / JPL reference')}</Link>
            <hr />
            <Row
              icon={BookOpen}
              onClick={() => follow(current.next)}
              detail={tr('Conceito relacionado', 'Related concept')}
            >
              {local(topics[current.next].title)}
            </Row>
            <Button onClick={back} icon={ArrowLeft}>
              {tr('Voltar', 'Back')}
            </Button>
          </article>
        ) : (
          <>
            <div className="search-field">
              <Search size={17} aria-hidden />
              <input
                data-initial
                type="text"
                value={search}
                onChange={e => change(e.target.value)}
                aria-label={tr('Pesquisar termos', 'Search terms')}
                placeholder={tr('Pesquisar termos…', 'Search terms…')}
              />
              {search && <Icon icon={X} label={tr('Limpar', 'Clear')} onClick={() => change('')} />}
            </div>
            <div>
              {results.map(([id, b]) => (
                <Row key={id} icon={BookOpen} onClick={() => follow(id)} detail={local(b.lead)}>
                  {local(b.title)}
                </Row>
              ))}
              {!results.length && (
                <div className="empty">
                  {tr('Nenhum termo encontrado.', 'No matching terms.')}
                  <Button onClick={() => change('')}>{tr('Mostrar todos', 'Show all')}</Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Dialog>
  )
}
