import { ArrowRight, Pause, Play } from 'lucide-react'
import { useState } from 'react'
import { app as a } from '../controller'
import { sources } from '../science/catalog'
import { phase } from '../science/labs'
import { mod } from '../science/orbit'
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
  Switch,
  ToolFooter,
} from '../ui/bits'
import { Diagram, Globe, LabSignal, useMotion } from './Diagrams'

export function moonNames() {
  const { tr } = a.l
  return [
    tr('Lua nova', 'New Moon'),
    tr('Crescente', 'Waxing crescent'),
    tr('Quarto crescente', 'First quarter'),
    tr('Gibosa crescente', 'Waxing gibbous'),
    tr('Lua cheia', 'Full Moon'),
    tr('Gibosa minguante', 'Waning gibbous'),
    tr('Quarto minguante', 'Last quarter'),
    tr('Minguante', 'Waning crescent'),
  ]
}
function Apparent({ angle, tilt }: { angle: number; tilt: boolean }) {
  const p = phase(angle, tilt)
  const r = 81,
    side = p.waxing ? 1 : -1,
    arc = Array.from({ length: 97 }, (_, j) => (Math.PI * j) / 96)
  const coords = [
    ...arc.map(t => [side * r * Math.sin(t), -r * Math.cos(t)]),
    ...arc
      .slice()
      .reverse()
      .map(t => [side * p.x * r * Math.sin(t), -r * Math.cos(t)]),
  ]
  return (
    <g transform="translate(400 145)">
      <circle r={r} fill="#101927" stroke="#536679" />
      <clipPath id="lit">
        <polygon points={coords.map(v => v.join(',')).join(' ')} />
      </clipPath>
      <g clipPath="url(#lit)">
        <Globe id="moon" r={r} x={0} y={0} />
      </g>
      <circle r={r} fill="none" stroke="#a2bcd1" opacity=".5" />
    </g>
  )
}
function Eclipse({ solar, offset, step }: { solar: boolean; offset: number; step: number }) {
  const { tr } = a.l
  const body = solar ? 'moon' : 'earth',
    receiver = solar ? 'earth' : 'moon',
    shadeRadius = solar ? 13 : 32
  const y = 147 + (solar ? 0 : offset)
  const shift = solar ? offset * 0.46 : 0

  return (
    <Diagram
      label={tr(
        'Corte lateral do alinhamento. Sombra central e penumbra.',
        'Side view of alignment with central shadow and penumbra.',
      )}
      height={293}
    >
      <path d="M50 147H499" stroke="#a2c4df" strokeDasharray="5 6" opacity=".5" />
      <Globe id="sun" x={48} y={147} r={40} />
      <text x={48} y={218}>
        {tr('Sol', 'Sun')}
      </text>
      <path
        d={'M48 106L217 ' + (147 + shift + shadeRadius) + ' M48 188L217 ' + (147 + shift - shadeRadius)}
        fill="none"
        stroke="#ffe6a7"
        opacity=".62"
      />
      {step > 0 && (
        <>
          <path
            d={
              'M217 ' +
              (147 + shift - shadeRadius) +
              ' L490 ' +
              (46 + shift * 2.6) +
              'V' +
              (248 + shift * 2.6) +
              'L217 ' +
              (147 + shift + shadeRadius) +
              'Z'
            }
            fill="#4e6b92"
            opacity=".46"
          />
          <path
            d={
              'M217 ' +
              (147 + shift - shadeRadius) +
              'L490 ' +
              (solar ? 147 + shift * 2.6 : 136) +
              ' V' +
              (solar ? 147 + shift * 2.6 : 158) +
              ' L217 ' +
              (147 + shift + shadeRadius) +
              'Z'
            }
            fill="#000308"
          />
          <text x={341} y={109 + shift * 1.42} fill="#eee">
            {tr('Penumbra', 'Penumbra')}
          </text>
          <path
            d={'M325 ' + (148 + shift * 1.6) + 'L308 ' + (190 + shift * 1.4)}
            stroke="#ffcc80"
            strokeDasharray="3 4"
          />
          <text className="gold" x={301} y={207 + shift * 1.4}>
            Umbra
          </text>
        </>
      )}
      <Globe id={body} x={217} y={147 + shift} r={shadeRadius} outline />
      <text x={217} y={79 + shift}>
        {a.l.name(body)}
      </text>
      <g transform={'translate(422 ' + y + ')'}>
        <Globe id={receiver} x={0} y={0} r={solar ? 35 : 14} />
        {step === 2 && !offset && !solar && <circle r={14} fill="#7b201dbb" />}
        {solar && <circle cx={-35} r={4.5} fill="#ffda89" stroke="#543500" />}
      </g>
      <text x={422} y={y - 51}>
        {a.l.name(receiver)}
      </text>
      {!solar && <circle cx={185} cy={147} r="4.5" fill="#ffda89" />}
      {step === 2 && (
        <>
          <path
            d={solar ? 'M387 ' + y + 'L364 245' : 'M185 147L158 245'}
            stroke="#ffcc80"
            strokeDasharray="3 4"
          />
          <text className="gold" x={solar ? 365 : 158} y={266}>
            {tr('Observador', 'Observer')}
          </text>
        </>
      )}
    </Diagram>
  )
}
export function Phases() {
  const { tr, n } = a.l
  const [angle, setAngle] = useState(90),
    [tilted, tilt] = useState(true),
    [km, setKm] = useState(384400),
    [playing, run] = useState(false)
  const [mode, set] = useState<'phases' | 'solar' | 'lunar'>('phases'),
    [step, advance] = useState(0)
  const names = moonNames(),
    p = phase(angle, tilted, km),
    solar = mode === 'solar',
    eclipse = mode !== 'phases'
  const reset = () => {
    run(false)
    set('phases')
    advance(0)
    tilt(true)
    setAngle(90)
    setKm(384400)
  }
  const change = (value: number) => {
    run(false)
    setAngle(value)
    if (Math.abs(value - 180) < 1) a.interact('phase', 'full')
  }
  useMotion(playing, 24, dt => setAngle(old => mod(old + dt, 360)))
  const text = [
    tr(
      'Alinhe os três centros em um esquema visto de lado. A ilustração aumenta corpos e inclinação.',
      'Align three centers in a side view. The diagram exaggerates size and inclination.',
    ),
    solar
      ? tr(
          'A Lua bloqueia parte da luz que chegaria à Terra. A região mais escura é a umbra, cercada pela penumbra.',
          'The Moon intercepts light headed for Earth. The darkest region is the umbra, surrounded by the penumbra.',
        )
      : tr(
          'A Terra intercepta luz que chegaria à Lua. O cone central é a umbra. Na penumbra, só parte do Sol está coberta.',
          'Earth intercepts light headed to the Moon. The central cone is the umbra. Only part of the Sun is covered in the penumbra.',
        ),
    tilted
      ? tr(
          'Longe da linha de nós, a inclinação afasta a Lua da linha das sombras. O eclipse deixa de ocorrer.',
          'Away from the line of nodes, tilt carries the Moon away from shadow alignment. The eclipse no longer occurs.',
        )
      : tr(
          'O ponto dourado representa o observador terrestre. Ative a inclinação para comparar uma passagem longe dos nós.',
          'The gold dot is the observer on Earth. Enable tilt to compare a passage far from the nodes.',
        ),
  ]
  return (
    <Dialog
      title={tr('Fases da Lua e eclipses', 'Moon phases and eclipses')}
      kind="wide lab"
      footer={<ToolFooter reset={reset} />}
    >
      <div className="tool-body">
        <LabSignal
          id={3}
          task={tr('Mova o ciclo até 180° na vista de fases.', 'Move the phase cycle to 180°.')}
        />
        <Segments
          value={mode}
          label={tr('Experimento', 'Experiment')}
          items={[
            ['phases', tr('Fases', 'Phases')],
            ['solar', tr('Eclipse solar', 'Solar eclipse')],
            ['lunar', tr('Eclipse lunar', 'Lunar eclipse')],
          ]}
          onChange={v => {
            set(v)
            advance(0)
            tilt(v === 'phases')
            setAngle(v === 'lunar' ? 180 : v === 'solar' ? 0 : 90)
            run(false)
          }}
        />
        <div className="split-lab">
          <div className="stack">
            <div className="stage">
              <div className="stage-title">
                {eclipse
                  ? tr('Alinhamento lateral', 'Side alignment')
                  : tr('Vista externa e da Terra', 'External and Earth views')}{' '}
                <span>{tr('Esquema', 'Schematic')}</span>
              </div>
              {eclipse ? (
                <Eclipse solar={solar} offset={tilted ? (solar ? 91 : 78) : 0} step={step} />
              ) : (
                <Diagram label={names[p.index] + ' · ' + n(p.frac * 100) + '%'} height={304}>
                  <circle cx={125} cy={143} r={90} stroke="#7185a8" fill="none" strokeDasharray="3 4" />
                  {[84, 144, 204].map(y => (
                    <path
                      key={y}
                      d={'M282 ' + y + ' h-47'}
                      stroke="#ffcb7f"
                      markerEnd="url(#tip)"
                      strokeWidth="1.5"
                    />
                  ))}
                  <text x={260} y={60} className="gold">
                    {tr('Luz', 'Light')}
                  </text>
                  <path
                    d={'M125 143L' + (125 + 90 * p.x) + ' ' + (143 - 90 * p.y)}
                    stroke="#77d8ef"
                    strokeDasharray="4 3"
                  />
                  <Globe id="earth" x={125} y={143} r={28} outline />
                  <path d="M125 115A28 28 0 0 0 125 171Z" fill="#050b16" opacity=".71" />
                  <g transform={'translate(' + (125 + 90 * p.x) + ' ' + (143 - 90 * p.y) + ')'}>
                    <Globe id="moon" x={0} y={0} r={15} />
                    <path d="M0 -15A15 15 0 0 0 0 15Z" fill="#09101b" opacity=".93" />
                  </g>
                  <Apparent angle={angle} tilt={tilted} />
                  <text x={125} y={282}>
                    {tr('Acima da órbita', 'Above the orbit')}
                  </text>
                  <text x={400} y={282}>
                    {tr('Vista terrestre', 'Earth view')}
                  </text>
                </Diagram>
              )}
              <div className="legend">
                {eclipse
                  ? tr('Tamanhos e distâncias exagerados', 'Sizes and distances exaggerated')
                  : tr('Norte para cima · luz vinda da direita', 'North up · sunlight from right')}
              </div>
            </div>
            <Note>
              {eclipse
                ? text[step]
                : tr(
                    'A Lua recebe luz em uma metade. A fase muda com a fração dessa metade que vemos da Terra. A sombra da Terra só interfere no eclipse lunar.',
                    'Sunlight falls on one half of the Moon. The phase changes with how much of that half we see from Earth. Earth’s shadow intervenes only in a lunar eclipse.',
                  )}
            </Note>
          </div>
          <div className="stack">
            {eclipse ? (
              <>
                <div className="kicker">
                  {tr('Etapa', 'Step')} {step + 1} / 3
                </div>
                <h3>
                  {
                    [
                      tr('Alinhamento', 'Alignment'),
                      tr('Umbra e penumbra', 'Umbra and penumbra'),
                      tr('Ponto de observação', 'Viewpoint'),
                    ][step]
                  }
                </h3>
                <div className="actions">
                  <Button disabled={!step} onClick={() => advance(step - 1)}>
                    {tr('Anterior', 'Previous')}
                  </Button>
                  <Button primary onClick={() => advance((step + 1) % 3)}>
                    {step === 2 ? tr('Repetir', 'Replay') : tr('Próxima', 'Next')}
                    <ArrowRight size={14} />
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="between">
                  <h3>{names[p.index]}</h3>
                  {!a.reduce && (
                    <Icon
                      icon={playing ? Pause : Play}
                      label={
                        playing ? tr('Pausar ciclo', 'Pause cycle') : tr('Animar ciclo', 'Animate cycle')
                      }
                      onClick={() => run(!playing)}
                    />
                  )}
                </div>
                <div className="value-xl">
                  {n(p.frac * 100, 1)}% <span>{tr('iluminada', 'illuminated')}</span>
                </div>
                <Range
                  label={tr('Ângulo do ciclo', 'Cycle angle')}
                  min={0}
                  max={360}
                  value={angle}
                  onChange={change}
                  unit="°"
                />
                <div className="pair-grid">
                  {[0, 2, 4, 6].map(i => (
                    <Button key={i} className="small" active={i === p.index} onClick={() => change(i * 45)}>
                      {names[i]}
                    </Button>
                  ))}
                </div>
              </>
            )}
            <Switch
              label={tr('Inclinação orbital · 5,16°', 'Orbital tilt · 5.16°')}
              checked={tilted}
              onChange={tilt}
              help={
                tilted
                  ? tr(
                      'Neste esquema o alinhamento fica longe dos nós.',
                      'Alignment here is far from the nodes.',
                    )
                  : tr('Plano sem inclinação · hipótese', 'Zero inclination · hypothetical')
              }
            />
            <Range
              label={tr('Distância Terra–Lua', 'Earth–Moon distance')}
              min={360000}
              max={406000}
              step={100}
              value={km}
              onChange={setKm}
              unit=" km"
            />
            <Metrics
              items={[
                [tr('Diâmetro aparente do Sol', 'Sun angular diameter'), n(p.sunDeg, 3) + '°'],
                [tr('Diâmetro aparente da Lua', 'Moon angular diameter'), n(p.moonDeg, 3) + '°'],
              ]}
            />
          </div>
        </div>
        <Info title={tr('Geometria e limites', 'Geometry and limits')}>
          <p>
            {tr(
              'Luz solar paralela, fração geométrica (1 − cos θ cos i) / 2 sem descontar sombras. Diâmetro angular = 2 arcsen(raio/distância), visto do centro da Terra com Sol a 1 UA. O controle de distância só altera o tamanho aparente calculado. As sombras são conceituais. Não há previsão de data, local ou tipo de cobertura.',
              'Parallel sunlight, geometric fraction (1 − cos θ cos i) / 2 without eclipse shadows. Angular diameter = 2 arcsin(radius/distance) from Earth’s center, Sun at 1 AU. Distance only changes calculated angular size. Shadows are conceptual. No date, location or coverage type is predicted.',
            )}
          </p>
          <Link href={sources.phases}>NASA · {tr('Fases', 'Phases')}</Link>
          <Link href={sources.eclipses}>NASA · Eclipses</Link>
        </Info>
      </div>
    </Dialog>
  )
}
