import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { app as a } from '../controller'
import { catalog, sources } from '../science/catalog'
import { daylight } from '../science/labs'
import { RAD } from '../science/orbit'
import { Button, Dialog, Info, Link, Metrics, Range, ToolFooter } from '../ui/bits'
import { Diagram, Globe, LabSignal, Prediction } from './Diagrams'

export function Seasons() {
  const { tr, n } = a.l,
    base = catalog.earth.tilt!
  const [tilt, setTilt] = useState(base),
    [pos, setPos] = useState(90),
    [lat, setLat] = useState(-15)
  const data = daylight(tilt, pos, lat)
  const start = () => {
    setTilt(base)
    setPos(90)
    setLat(-15)
  }
  const change = (v: number) => {
    setTilt(v)
    if (v === 0) a.interact('tilt', 'zero')
  }
  const names = [
    tr('Primavera', 'Spring'),
    tr('Verão', 'Summer'),
    tr('Outono', 'Fall'),
    tr('Inverno', 'Winter'),
  ]
  const season = Math.floor(pos / 90) % 4
  const seasonName = (i: number) =>
    tilt === 0 ? tr('Sem ciclo de inclinação', 'No tilt cycle') : names[(season + i) % 4]
  const hour = data.hours
  const str =
    hour === undefined
      ? tr('Sol no horizonte', 'Sun on horizon')
      : hour === 0
        ? tr('Noite polar · 0 h', 'Polar night · 0 h')
        : hour === 24
          ? tr('Dia polar · 24 h', 'Polar day · 24 h')
          : n(hour, 2) + ' h'
  const r = 97,
    y = -r * Math.sin(lat * RAD),
    w = r * Math.cos(lat * RAD)
  const labels = [
    tr('Equinócio 1', 'Equinox 1'),
    tr('Solstício 1', 'Solstice 1'),
    tr('Equinócio 2', 'Equinox 2'),
    tr('Solstício 2', 'Solstice 2'),
  ]
  return (
    <Dialog
      title={tr('Estações e luz do dia', 'Seasons and daylight')}
      kind="wide lab"
      footer={<ToolFooter reset={start} />}
    >
      <div className="tool-body">
        <LabSignal id={5} task={tr('Reduza a inclinação até zero.', 'Reduce tilt to zero.')} />
        <div className="split-lab">
          <div className="stack">
            <div className="stage">
              <div className="stage-title">
                {tr('Luz sobre a Terra', 'Sunlight on Earth')}{' '}
                <span>{tr('Corte esquemático', 'Schematic section')}</span>
              </div>
              <Diagram
                label={
                  tr(
                    'Luz da esquerda. Eixo, equador e latitude selecionada. ',
                    'Light from the left. Axis, equator and selected latitude. ',
                  ) + str
                }
                height={305}
              >
                <Globe id="sun" x={49} y={148} r={31} />
                {[98, 148, 198].map(v => (
                  <path
                    key={v}
                    d={'M100 ' + v + 'H221'}
                    stroke="#ffcb80"
                    strokeWidth="1.7"
                    opacity=".85"
                    markerEnd="url(#tip)"
                  />
                ))}
                <text x={49} y={207} className="gold">
                  {tr('Sol', 'Sun')}
                </text>
                <text x={157} y={130}>
                  {tr('Luz solar', 'Sunlight')}
                </text>
                <g transform="translate(336 147)">
                  <Globe id="earth" x={0} y={0} r={r} outline />
                  <path d="M0 -97 A97 97 0 0 1 0 97 Z" fill="#020715" opacity=".84" />
                  <line x1={0} x2={0} y1={-r} y2={r} stroke="#f6f4d8" opacity=".5" />
                  <g transform={'rotate(' + -data.dec + ')'}>
                    <path d="M0 124V-123" stroke="#ffcc7e" strokeWidth="2.5" markerEnd="url(#tip)" />
                    <text y={-130} className="gold">
                      N
                    </text>
                    <text y={140} className="gold">
                      S
                    </text>
                    <line x1={-114} x2={114} stroke="#fff" strokeWidth="1.7" strokeDasharray="6 5" />
                    <line x1={-w} x2={w} y1={y} y2={y} stroke="#60f9fa" strokeWidth="3.5" />
                    <circle cx={-w} cy={y} r="5" fill="#79ffff" />
                  </g>
                </g>
                <g transform="translate(79,258)">
                  <ellipse rx={49} ry={26} fill="none" stroke="#8194af" />
                  <Globe id="sun" x={0} y={0} r={6} />
                  <circle cx={49 * Math.cos(pos * RAD)} cy={-26 * Math.sin(pos * RAD)} r={6} fill="#84ddff" />
                </g>
              </Diagram>
              <div className="legend">
                <span className="cyan">━ {tr('Latitude', 'Latitude')}</span>
                <span>┄ {tr('Equador', 'Equator')}</span>
                <span className="gold">━ {tr('Eixo projetado', 'Projected axis')}</span>
              </div>
            </div>
            <div className="data-block">
              <div className="between">
                <span>{tr('Duração do dia', 'Daylight length')}</span>
                <b>{str}</b>
              </div>
              <div className="sun-bar">
                <i style={{ width: ((hour ?? 0) / 24) * 100 + '%' }} />
              </div>
              <div className="between">
                <small>0 h</small>
                <small>12 h</small>
                <small>24 h</small>
              </div>
            </div>
          </div>
          <div className="stack">
            <div className="between">
              <h3>{tr('Geometria solar', 'Solar geometry')}</h3>
              <span className={'badge ' + (tilt !== base ? 'warm' : '')}>
                {tilt !== base ? tr('Hipótese', 'Hypothetical') : tr('Terra', 'Earth')}
              </span>
            </div>
            <Range
              label={tr('Inclinação do eixo', 'Axial tilt')}
              min={0}
              max={90}
              value={tilt}
              step={0.01}
              onChange={change}
              unit="°"
            />
            <Range
              label={tr('Longitude solar', 'Solar longitude')}
              value={pos}
              min={0}
              max={360}
              onChange={setPos}
              unit="°"
            />
            <div className="pair-grid">
              {labels.map((l, i) => (
                <Button key={l} className="small" active={pos === i * 90} onClick={() => setPos(i * 90)}>
                  {l}
                </Button>
              ))}
            </div>
            <Range
              label={tr('Latitude', 'Latitude')}
              value={lat}
              min={-90}
              max={90}
              onChange={setLat}
              display={n(Math.abs(lat)) + '° ' + (lat < 0 ? 'S' : lat > 0 ? 'N' : '')}
            />
            <Metrics
              items={[
                [tr('Declinação solar', 'Solar declination'), n(data.dec) + '°'],
                [tr('Hemisfério norte', 'Northern hemisphere'), seasonName(0)],
                [tr('Hemisfério sul', 'Southern hemisphere'), seasonName(2)],
                [tr('Altura ao meio-dia', 'Noon elevation'), n(data.noon) + '°'],
              ]}
            />
            <Button icon={RotateCcw} onClick={() => setTilt(base)}>
              {tr('Restaurar inclinação', 'Restore tilt')} · {n(base)}°
            </Button>
          </div>
        </div>
        <Prediction
          question={tr(
            'Se a inclinação fosse zero, o que ocorreria aos dias fora dos polos?',
            'With zero tilt, what would happen to days away from the poles?',
          )}
          answers={[
            tr('Cerca de 12 h de luz o ano todo', 'Around 12 h of light all year'),
            tr('Noites mais longas no verão', 'Longer summer nights'),
          ]}
          correct={0}
          onCorrect={() => change(0)}
          explain={tr(
            'Com o eixo perpendicular à órbita, a declinação fica em zero e o terminador divide cada paralelo ao meio.',
            'With the axis perpendicular to the orbit, declination stays at zero and the terminator bisects each parallel.',
          )}
        />
        <Info title={tr('Hipóteses e fonte', 'Assumptions and source')}>
          <p>
            {tr(
              'Corte meridiano equivalente, com o eixo projetado no plano da luz. O ângulo verdadeiro do eixo permanece no controle. Usamos horizonte plano, Sol pontual e dia de 24 h, sem refração. Nos polos durante o equinócio o Sol fica no horizonte. As estações indicam quadrantes, sem datas civis.',
              'Equivalent meridional section with the axis projected into the light plane. The control shows the actual tilt. Flat horizon, point Sun, 24 h day and no refraction. At a pole on the equinox the Sun sits on the horizon. Seasons indicate quadrants without calendar dates.',
            )}
          </p>
          <Link href={sources.tilt}>NASA · {tr('Rotação, inclinação e órbita', 'Spin, tilt and orbit')}</Link>
        </Info>
      </div>
    </Dialog>
  )
}
