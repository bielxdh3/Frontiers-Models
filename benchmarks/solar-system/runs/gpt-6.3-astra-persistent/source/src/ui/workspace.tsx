import { BookOpen, CheckCircle2, Circle, Clock3, Focus, Keyboard, Move, Orbit, RotateCcw } from 'lucide-react'
import { assetPath } from '../assetPath'
import { app as a } from '../controller'
import { DATA_DATE, sources } from '../science/catalog'
import { Beyond } from '../tools/Beyond'
import { Compare } from '../tools/Compare'
import { Kepler } from '../tools/Kepler'
import { Phases } from '../tools/Phases'
import { ScaleLab } from '../tools/Scale'
import { Perspective } from '../tools/Perspective'
import { Seasons } from '../tools/Seasons'
import { Activities, Lesson } from './activities'
import { Button, Dialog, Info, Link, Metrics, Note } from './bits'
import { Glossary } from './glossary'
import { Editor, ImportDialog, Library, Share } from './library'
import { Missions } from './missions'
import { PhotoMode } from './photo'
import { ScaleMenu, SettingsPanel } from './preferences'
import { RulerPanel } from './ruler'
import { TourCard, TourPicker } from './tours'

function Help() {
  const { tr } = a.l,
    touch = matchMedia('(pointer:coarse)').matches
  const goals = [
    tr('Visitar um planeta', 'Visit a planet'),
    tr('Seguir uma lua', 'Follow a moon'),
    tr('Inverter o tempo', 'Reverse time'),
    tr('Comparar dois astros', 'Compare two objects'),
    tr('Investigar uma escala', 'Inspect a scale'),
  ]
  const shortcut: [string, string][] = [
    [tr('Espaço', 'Space'), tr('Reproduzir ou pausar', 'Play or pause')],
    ['R', tr('Restaurar apenas a vista', 'Reset view only')],
    ['O', tr('Órbitas', 'Orbit paths')],
    ['L', tr('Nomes', 'Labels')],
    ['/', tr('Busca e comandos', 'Search and commands')],
    ['F', tr('Focar seleção', 'Focus selection')],
    ['G', tr('Seguir ou liberar a câmera', 'Follow or free camera')],
    ['C', tr('Comparar', 'Compare')],
    ['P', tr('Modo foto e captura', 'Photo mode and capture')],
    ['H', tr('Ocultar ou exibir interface', 'Hide or show interface')],
    ['M', tr('Silenciar áudio', 'Mute audio')],
    ['?', tr('Ajuda', 'Help')],
    ['Esc', tr('Fechar a camada atual', 'Close the current layer')],
  ]
  return (
    <Dialog title={tr('Controles e ajuda', 'Controls and help')} kind="mid">
      <div className="stack">
        <div className="guide">
          <Move aria-hidden />
          <p>
            {touch
              ? tr(
                  'Arraste para girar. Pince para aproximar ou afastar. Com dois dedos, desloque a cena.',
                  'Drag to orbit. Pinch to zoom in or out. Use two fingers to pan.',
                )
              : tr(
                  'Arraste para girar e role para aproximar. Desloque com Shift e arraste, ou use o botão direito.',
                  'Drag to orbit and scroll to zoom. Shift-drag or right-drag to pan.',
                )}
          </p>
          <Focus aria-hidden />
          <p>
            {tr(
              'Toque em um astro para inspecionar. Focar mantém o ângulo de iluminação. Seguir acompanha o astro com orientação fixa no espaço. Toque duas vezes para viajar.',
              'Select a body to inspect it. Focus holds the lighting angle. Follow keeps a fixed direction in space as the target moves. Double-tap to travel.',
            )}
          </p>
          <Orbit aria-hidden />
          <p>
            {tr(
              'O menu de câmera contém a visão geral, o mapa e as setas de deslocamento. A vista anterior fica no histórico.',
              'The camera menu contains overview, map and pan buttons. Your previous view is in history.',
            )}
          </p>
          <Clock3 aria-hidden />
          <p>
            {tr(
              'Abra a data para voltar no tempo, ou a taxa para escolher outra velocidade. A simulação para enquanto a página está oculta.',
              'Open the date to travel in time, or the rate to change speed. The simulation stops while the page is hidden.',
            )}
          </p>
          <Keyboard aria-hidden />
          <p>
            {tr(
              'Com foco na cena, use as setas, Shift + setas e + / −. Tab avança para os controles. Esc sai da interação.',
              'With scene focus, use arrows, Shift + arrows and + / −. Tab moves to the controls. Esc leaves interaction.',
            )}
          </p>
        </div>
        <Info title={tr('Atalhos do teclado', 'Keyboard shortcuts')}>
          <Metrics items={shortcut.map(([key, text]) => [text, <kbd>{key}</kbd>])} />
        </Info>
        <Info
          title={
            tr('Primeiras descobertas', 'First discoveries') + ' · ' + a.library.discoveries.length + '/5'
          }
        >
          {goals.map((g, i) => {
            const Icon = a.library.discoveries.includes(i) ? CheckCircle2 : Circle
            return (
              <div className="row" key={g}>
                <Icon
                  size={16}
                  aria-label={
                    a.library.discoveries.includes(i) ? tr('Feito', 'Done') : tr('Pendente', 'Open')
                  }
                />
                {g}
              </div>
            )
          })}
        </Info>
        <Button onClick={() => a.open('model')} icon={BookOpen}>
          {tr('Sobre o modelo', 'About the model')}
        </Button>
        <Button
          icon={RotateCcw}
          onClick={() => {
            a.closeTool(true)
            a.exitTour()
            a.resetView()
            a.ruler = null
            a.lesson = null
            a.welcome = true
            a.library.welcome = true
            a.tutorialHints.clear()
            a.persist()
            a.update()
          }}
        >
          {tr('Reiniciar tutorial', 'Restart tutorial')}
        </Button>
      </div>
    </Dialog>
  )
}
function Model() {
  const { tr } = a.l
  return (
    <Dialog title={tr('Sobre o modelo', 'About the model')}>
      <div className="stack">
        <div className="kicker">J2000 · 1800–2050 · ≈</div>
        <p>
          {tr(
            'As posições são aproximações educacionais. Os oito planetas usam elementos keplerianos com taxas seculares da tabela 1 do JPL. A origem é o Sol e a referência é a eclíptica média de J2000. A posição terrestre representa o baricentro Terra–Lua.',
            'Positions are educational approximations. Eight planets use Keplerian elements and secular rates from JPL table 1. The origin is the Sun and the frame is the mean ecliptic of J2000. Earth represents the Earth–Moon barycenter.',
          )}
        </p>
        <Note>
          {tr(
            'O relógio usa UTC como aproximação do tempo dinâmico TDB. 1× equivale a um segundo modelado por segundo real. Não há correções de tempo-luz, relatividade ou integração de interações mútuas. Não use para prever eclipses ou navegação.',
            'The UTC clock approximates the dynamical time TDB. At 1×, one modeled second passes per real second. There are no light-time or relativistic corrections or integrations of mutual perturbations. Unsuitable for eclipse forecasts or navigation.',
          )}
        </Note>
        <h3>{tr('Régua e perspectiva', 'Scale and perspective')}</h3>
        <ScaleMenu />
        <p>
          {tr(
            'Exploração usa uma curva radial linear por trechos. O raio visual cresce com a potência 0,375 do raio real, com limite para o Sol e um fator menor para luas e pequenos corpos. Nas luas, os semieixos começam em 3,9 raios visuais do planeta e crescem por ordem orbital. Os anéis usam quilômetros em proporção ao raio médio.',
            'Exploration uses a piecewise linear radial curve. Display radii grow with physical radius to power 0.375, capped for the Sun and scaled down for moons and small bodies. Moon semimajor axes begin at 3.9 displayed planet radii and increase by orbital rank. Rings use kilometer ratios to mean radius.',
          )}
        </p>
        <p>
          {tr(
            'Na escala relativa, o mesmo fator vale para cada quilômetro. A perspectiva afeta o tamanho aparente. As medições sempre usam as posições físicas. A moldura de uma família de luas translada com o planeta, sem girar com a superfície.',
            'Relative scale maps every kilometer equally. Perspective still affects apparent size. Measurements always use physical positions. A local moon frame translates with its planet and does not spin with its surface.',
          )}
        </p>
        <Info title={tr('Órbitas, velocidades e orientação', 'Orbits, velocities and orientation')}>
          <p>
            {tr(
              'O solucionador usa M = E − e sen(E). A transformação para a cena é (X, Z, −Y). +Z é o norte eclíptico e +X aponta para o equinócio de referência. Vetores de velocidade usam diferenças de posições separadas por dois segundos.',
              'The solver uses M = E − e sin(E). The scene transform is (X, Z, −Y). +Z is ecliptic north and +X points to the reference equinox. Velocity vectors use position differences across two seconds.',
            )}
          </p>
          <p>
            {tr(
              'Elementos médios de luas e elementos osculadores de pequenos corpos ficam fixos em suas épocas. Os planos locais e as rotações são simplificados. A incerteza das fases cresce com o tempo. A alta velocidade, a amostragem pode inverter o movimento aparente.',
              'Mean moon elements and osculating small-body elements are held at their epochs. Local planes and spins are simplified. Phase uncertainty grows with time. Fast playback can make sampled motion appear reversed.',
            )}
          </p>
        </Info>
        <Info title={tr('Luz e imagens', 'Light and imagery')}>
          <p>
            {tr(
              'Mapas adaptados, nuvens, luzes noturnas estáticas, tempestades, coroa e cor dos planetas são ilustrativos. Não há sensores ao vivo. Os pontos dos cinturões são amostras. O campo estelar é gerado e não serve como carta celeste.',
              'Adapted maps, clouds, static night lights, storms, corona and planetary colors are illustrative. There are no live sensors. Belts show samples. The generated starfield is unsuitable as a sky chart.',
            )}
          </p>
          <Link href={sources.textures}>Solar System Scope</Link>
          <Link href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Link>
          <Link href="https://www.nasa.gov/nasa-brand-center/images-and-media/">
            NASA · Visualization Technology Applications and Development (VTAD)
          </Link>
          <small>
            {tr(
              'Mapas de cor adaptados de 16 modelos educacionais. Obra independente, sem endosso institucional.',
              'Adapted base colors from 16 educational models. Independent work, without institutional endorsement.',
            )}
          </small>
          <Link href={assetPath('/asset-manifest.json')}>
            {tr('Manifesto e adaptações', 'Asset manifest and adaptations')}
          </Link>
          <Link href={assetPath('/third-party.txt')}>
            {tr('Licenças de software e fontes', 'Software and font licenses')}
          </Link>
        </Info>
        <h3>
          {tr('Fontes', 'Sources')} · {DATA_DATE}
        </h3>
        <small>
          {tr(
            'As contagens têm data de consulta fixa. Apenas uma seleção de luas é exibida. Consulte Fontes no inspetor para cada objeto.',
            'Counts have a fixed retrieval date. Only a curated set of moons is shown. See Sources in the inspector for each object.',
          )}
        </small>
        <Link href={sources.elements}>
          JPL · {tr('Posições planetárias aproximadas', 'Approximate planetary positions')}
        </Link>
        <Link href={sources.planets}>JPL · {tr('Parâmetros físicos', 'Physical parameters')}</Link>
        <Link href={sources.constants}>JPL · {tr('Constantes astronômicas', 'Astronomical constants')}</Link>
        <Link href={sources.satelliteOrbits}>JPL · {tr('Elementos de satélites', 'Satellite elements')}</Link>
        <Link href={sources.counts}>JPL · {tr('Contagem de luas', 'Satellite counts')}</Link>
        <Link href={sources.system}>NASA · {tr('Sistema Solar', 'Solar System')}</Link>
      </div>
    </Dialog>
  )
}
export function ToolLayer() {
  if (a.tool === 'beyond') return <Beyond />
  if (a.tool === 'glossary') return <Glossary />
  if (a.tool === 'missions') return <Missions />
  if (a.tool === 'tours') return <TourPicker />
  if (a.tool === 'activities') return <Activities />
  if (a.tool === 'seasons') return <Seasons />
  if (a.tool === 'perspective') return <Perspective />
  if (a.tool === 'phases') return <Phases />
  if (a.tool === 'kepler') return <Kepler />
  if (a.tool === 'compare') return <Compare />
  if (a.tool === 'scale') return <ScaleLab />
  if (a.tool === 'library') return <Library />
  if (a.tool === 'share') return <Share />
  if (a.tool === 'settings') return <SettingsPanel />
  if (a.tool === 'help') return <Help />
  if (a.tool === 'model') return <Model />
  return null
}
export function SpecialModes() {
  if (a.photo) return <PhotoMode />
  return (
    <>
      {a.ruler && !a.inspector && <RulerPanel />}
      {a.tour && <TourCard />}
      {a.lesson && <Lesson key={a.lesson.id} />}
    </>
  )
}
export function Dialogs() {
  const { tr } = a.l
  return (
    <>
      {a.editor && <Editor />}
      {a.pendingImport && <ImportDialog />}
      {a.confirm && (
        <Dialog
          title={tr('Confirmar', 'Confirm')}
          kind="mini"
          close={() => {
            a.confirm = null
            a.update()
          }}
        >
          <div className="stack">
            <p>{a.confirm.title}</p>
            <div className="actions">
              <Button
                data-initial
                onClick={() => {
                  a.confirm = null
                  a.update()
                }}
              >
                {tr('Cancelar', 'Cancel')}
              </Button>
              <Button
                className="danger"
                onClick={() => {
                  const op = a.confirm?.fn
                  a.confirm = null
                  op?.()
                  a.update()
                }}
              >
                {tr('Confirmar', 'Confirm')}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}
