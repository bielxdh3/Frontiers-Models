import { Pause, Play, StepBack, StepForward } from 'lucide-react'
import { useMemo, useState } from 'react'
import { app as a } from '../controller'
import { calendar, iso } from '../locale'
import { AU, catalog, planetIds, sources } from '../science/catalog'
import { type Vec } from '../science/orbit'
import {
  dayMs,
  limitCenter,
  pathPoints,
  reversal,
  skyTrack,
  traceLength,
  type Observer,
  type Target,
} from '../science/perspective'
import {
  Button,
  Dialog,
  Icon,
  Info,
  Link,
  Metrics,
  Note,
  Range,
  Segments,
  Select,
  ToolFooter,
} from '../ui/bits'
import { Globe, useMotion } from './Diagrams'
const targets = planetIds.filter((id): id is Target => id !== 'earth')
export function Perspective() {
  const { name, n, au, tr, lang } = a.l
  const initial = targets.find(i => i === a.target) ?? 'mars'
  const [target, setTarget] = useState<Target>(initial),
    [observer, setObserver] = useState<Observer>('earth')
  const [near, setNear] = useState(true),
    [playing, play] = useState(false)
  const [day, setDay] = useState(90)
  const time = a.clock.time
  const center = useMemo(() => (near ? reversal(target, time) : limitCenter(time)), [near, time, target])
  const track = useMemo(() => skyTrack(target, observer, center), [target, observer, center])
  const path = useMemo(() => pathPoints(target, center), [target, center])
  const earthPath = useMemo(() => pathPoints('earth', center), [center])
  const earth = useMemo(() => skyTrack(target, 'earth', center), [target, center])
  const i = Math.round(day),
    selected = track[i]
  const reset = () => {
    setTarget(initial)
    setObserver('earth')
    setNear(true)
    setDay(90)
    play(false)
  }
  useMotion(playing, 12, dt => {
    if (day + dt >= traceLength) {
      setDay(traceLength)
      play(false)
    } else setDay(day + dt)
  })
  const { body, origin, longitude, latitude, rate, distance } = selected
  const min = Math.min(...track.map(s => s.change)),
    max = Math.max(...track.map(s => s.change))
  const x = (j: number) => 52 + (404 * j) / traceLength,
    y = (v: number) => 160 - (132 * (v - min)) / (max - min || 1)
  const sky = track.map(({ change }, j) => (j ? 'L' : 'M') + x(j) + ' ' + y(change)).join(' ')
  const size = Math.max(catalog.earth.a! * 1.02, catalog[target].a! * (1 + catalog[target].e!))
  const left = (v: Vec) => 245 + (v[0] * 126) / size,
    top = (v: Vec) => 145 - (v[1] * 126) / size
  const way = (points: Vec[]) => points.map(p => left(p) + ',' + top(p)).join(' ')
  const direct = tr('Direto', 'Direct'),
    retro = tr('Retrógrado aparente', 'Apparent retrograde')
  const motion = rate < 0 ? retro : direct
  const date = (t: number) => calendar(t, lang, a.prefs.date)
  const change = (v: number) => {
    setDay(v)
    play(false)
  }
  const tick = [0, traceLength / 2, traceLength]
  const step = (side: number) => change(Math.min(traceLength, Math.max(0, i + 7 * side)))
  const interval = near
    ? tr('Em torno da inversão aparente pela Terra', 'Around apparent reversal from Earth')
    : tr('Em torno da data da simulação', 'Around the simulation date')
  const outer = catalog[target].a! > AU
  return (
    <Dialog
      title={tr('Movimento aparente', 'Apparent motion')}
      kind="wide lab"
      footer={<ToolFooter reset={reset} />}
    >
      <div className="tool-body">
        <div className="between">
          <Select
            label={tr('Planeta observado', 'Planet to observe')}
            value={target}
            items={targets.map(x => [x, name(x)])}
            onChange={x => {
              setTarget(x)
              change(90)
            }}
          />
          <Segments
            label={tr('Referencial', 'Reference frame')}
            items={[
              ['earth', tr('Da Terra', 'From Earth')],
              ['sun', tr('Do Sol', 'From the Sun')],
            ]}
            value={observer}
            onChange={setObserver}
          />
        </div>
        <div className="split-lab">
          <div className="stack">
            <div className="stage">
              <div className="stage-title">
                {tr('Linha de visada', 'Line of sight')}{' '}
                <span>
                  {name(observer)} → {name(target)}
                </span>
              </div>
              <svg
                viewBox="0 0 490 290"
                className="diagram"
                role="img"
                aria-label={name(observer) + ' → ' + name(target) + ' ≈ ' + n(distance / AU, 4) + ' ' + au}
              >
                <polyline
                  points={way(earthPath)}
                  fill="none"
                  stroke="#769cc3"
                  strokeWidth="1.1"
                  opacity=".73"
                />
                <polyline
                  points={way(path)}
                  fill="none"
                  stroke={catalog[target].color}
                  strokeWidth="1.1"
                  opacity=".66"
                />
                <line
                  x1={left(origin)}
                  x2={left(body)}
                  y1={top(origin)}
                  y2={top(body)}
                  stroke="#7fe7ff"
                  strokeDasharray="6 4"
                  strokeWidth="2"
                />
                <Globe id="sun" r={11} x={245} y={145} />
                <Globe
                  id="earth"
                  r={7}
                  x={left(earth[i].origin)}
                  y={top(earth[i].origin)}
                  outline={observer === 'earth'}
                />
                <Globe id={target} r={8} x={left(body)} y={top(body)} />
                <text x="61" y="37">
                  +Y ↑
                </text>
                <text x="431" y="37">
                  +X →
                </text>
              </svg>
              <div className="legend">
                <span className="cyan">━ {name('earth')}</span>
                <span style={{ color: catalog[target].color }}>━ {name(target)}</span>
                <span>{tr('Eclíptica · discos simbólicos', 'Ecliptic · symbolic disks')}</span>
              </div>
            </div>
            <div className="data-block">
              <Range
                min={0}
                max={traceLength}
                value={i}
                display={date(selected.time)}
                onChange={change}
                label={tr('Dia do exemplo', 'Sample day')}
              />
              <div className="between">
                <Icon
                  icon={StepBack}
                  label={tr('Recuar 7 dias', 'Back 7 days')}
                  disabled={i === 0}
                  onClick={() => step(-1)}
                />
                <Button
                  icon={playing ? Pause : Play}
                  onClick={() => {
                    if (i === traceLength) setDay(0)
                    play(!playing)
                  }}
                >
                  {playing ? tr('Pausar', 'Pause') : tr('Reproduzir', 'Play')} · 12 d/s
                </Button>
                <Icon
                  icon={StepForward}
                  label={tr('Avançar 7 dias', 'Forward 7 days')}
                  disabled={i === traceLength}
                  onClick={() => step(1)}
                />
              </div>
            </div>
          </div>
          <div className="stack">
            <div className="stage">
              <div className="stage-title">
                {tr('Variação em longitude', 'Longitude change')}
                <span>° · {traceLength} d</span>
              </div>
              <svg
                className="diagram"
                viewBox="0 0 500 212"
                role="img"
                aria-label={motion + ' · ' + name(target) + ' · ' + n(rate, 3) + '°/d'}
              >
                {[min, (max + min) / 2, max].map(v => (
                  <g key={v}>
                    <path d={'M52 ' + y(v) + 'H456'} stroke="#687c9266" />
                    <text x="26" y={y(v) + 5}>
                      {n(v, 1)}°
                    </text>
                  </g>
                ))}
                {tick.map(j => (
                  <text key={j} x={x(j)} y="193">
                    {iso(track[j].time).slice(0, 10)}
                  </text>
                ))}
                <path d={sky} fill="none" stroke="#77e1fc" strokeWidth="2.4" />
                {track.map(
                  (v, j) =>
                    j > 0 &&
                    v.advance < 0 && (
                      <line
                        key={j}
                        x1={x(j - 1)}
                        x2={x(j)}
                        y1={y(track[j - 1].change)}
                        y2={y(v.change)}
                        stroke="#ffc478"
                        strokeLinecap="round"
                        strokeWidth="3.4"
                      />
                    ),
                )}
                <line x1={x(i)} x2={x(i)} y1="13" y2="166" stroke="white" strokeDasharray="3 4" />
                <circle
                  cx={x(i)}
                  cy={y(selected.change)}
                  r="5.5"
                  fill={rate < 0 ? '#ffc478' : '#77e1fc'}
                  stroke="white"
                  strokeWidth="2"
                />
              </svg>
              <div className="legend">
                <span className="cyan">↗ {direct}</span>
                <span className="gold">↘ {retro}</span>
              </div>
            </div>
            <div className="between">
              <b className={rate < 0 ? 'gold' : 'cyan'}>{motion}</b>
              <b className="numeric">{n(rate, 4)}°/d</b>
            </div>
            <Metrics
              items={[
                [tr('Longitude eclíptica', 'Ecliptic longitude'), n(longitude, 3) + '°'],
                [tr('Latitude eclíptica', 'Ecliptic latitude'), n(latitude, 3) + '°'],
                [tr('Distância ao observador', 'Observer distance'), n(distance / AU, 5) + ' ' + au],
              ]}
            />
            <small>{interval} · UTC ≈</small>
            <div className="pair-grid">
              <Button
                className="small"
                active={near}
                onClick={() => {
                  setNear(true)
                  change(90)
                }}
              >
                {tr('Buscar inversão', 'Find reversal')}
              </Button>
              <Button
                className="small"
                active={!near}
                onClick={() => {
                  setNear(false)
                  change(Math.round((time - limitCenter(time)) / dayMs) + 90)
                }}
              >
                {tr('Data da simulação', 'Simulation date')}
              </Button>
            </div>
          </div>
        </div>
        <Note>
          {(outer
            ? tr(
                'A Terra ultrapassa o planeta exterior. Por algumas semanas a linha de visada gira no sentido oposto, embora os dois planetas mantenham o sentido orbital.',
                'Earth overtakes the outer planet. For a few weeks the sightline swings back even as both planets keep orbiting the same way.',
              )
            : tr(
                'O planeta interior ultrapassa a Terra. A direção vista da Terra pode recuar sem inverter o movimento orbital.',
                'The inner planet overtakes Earth. Its direction seen from Earth can temporarily run backward while it keeps orbiting forward.',
              )) +
            ' ' +
            tr(
              'Alterne o referencial no mesmo dia e compare o sinal da inclinação do gráfico.',
              'Switch frames on the same day and compare the sign of the graph’s slope.',
            )}
        </Note>
        <Info title={tr('Geometria e limites', 'Geometry and limits')}>
          <p>
            {tr(
              'Subtraímos a posição do observador da posição do alvo e calculamos a longitude no plano da eclíptica J2000. A curva acumula a mudança diária, passando por 360° sem saltos. A busca procura intervalos com longitude decrescente em passos de dois dias e centra a vista em um deles.',
              'We subtract the observer’s position from the target’s position and calculate longitude in the J2000 ecliptic frame. The plot accumulates daily changes without a jump at 360°. The search samples two-day steps for intervals of decreasing longitude and centers on one.',
            )}
          </p>
          <p>
            {tr(
              'Os centros são geométricos. A Terra representa o baricentro Terra–Lua. Sem tempo-luz, aberração ou horizonte de um lugar específico. O exemplo usa um relógio separado.',
              'Geometric centers with Earth represented by the Earth–Moon barycenter. Light-time, aberration and an observer’s local horizon are omitted. The demonstration runs on a separate clock.',
            )}
          </p>
          <Link href={sources.elements}>
            JPL · {tr('Posições planetárias aproximadas', 'Approximate planetary positions')}
          </Link>
        </Info>
      </div>
    </Dialog>
  )
}
