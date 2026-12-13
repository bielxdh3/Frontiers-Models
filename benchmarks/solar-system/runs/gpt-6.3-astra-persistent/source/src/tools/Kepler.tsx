import { ArrowLeftRight, Bookmark, Download, Lightbulb, Pause, Play, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { app as a } from '../controller'
import { saveText } from '../media'
import { catalog, G, ids, sources } from '../science/catalog'
import { baseline, gravity, twoBody, type Sandbox } from '../science/labs'
import { mod } from '../science/orbit'
import { BodySelect, Button, Dialog, Info, Link, Metrics, Note, Range, Switch, ToolFooter } from '../ui/bits'
import { Diagram, Globe, LabSignal, Prediction, useMotion } from './Diagrams'

export function Kepler() {
  const { tr, n, name, au, scientific } = a.l
  const [params, set] = useState<Sandbox>({ ...a.sample })
  const [phase, advance] = useState(0.033),
    [playing, run] = useState(false),
    [areas, toggle] = useState(true)
  const [comparison, compare] = useState(false),
    [predict, guess] = useState(false)
  const { mass, a: axis, e, body, kg } = params
  const value = (t: number) => twoBody(mass, axis, e, t),
    orbit = value(phase),
    base = twoBody(1, 1, baseline.e, phase)
  // The two orbits share their focus and a single length scale. The
  // left and right extents about that focus need not be symmetric.
  const left = Math.max(orbit.apo, comparison ? 1 + baseline.e : 0)
  const right = Math.max(orbit.peri, comparison ? 1 - baseline.e : 0)
  const px = Math.min(178 / Math.max(axis, comparison ? 1 : axis), 396 / (left + right))
  const scaleY = px * axis * Math.sqrt(1 - e * e)
  const origin = 260 + ((left - right) * px) / 2
  const orbitCenter = origin - px * axis * e
  const bodyData = catalog[body]
  const weight = gravity(bodyData.mass!, bodyData.radius, kg),
    earth = gravity(catalog.earth.mass!, catalog.earth.radius, kg)
  const change = (changes: Partial<Sandbox>) => {
    const next = { ...params, ...changes }
    set(next)
    a.sample = next
    if (next.body === 'moon' && next.kg === 70) a.interact('gravity', 'moon')
  }
  const reset = () => {
    run(false)
    set({ ...baseline })
    a.sample = { ...baseline }
    advance(0.033)
    compare(false)
    guess(false)
    toggle(true)
  }
  const yearSeconds = 12
  useMotion(playing, 365.25 / (yearSeconds * orbit.period), amount => advance(x => mod(x + amount, 1)))
  const areasPath = (start: number) => {
    const points = Array.from({ length: 45 }, (_, i) => {
      const pos = value(start + (i / 44) * 0.085)
      return origin + pos.x * px + ' ' + (195 - pos.y * px)
    })
    return 'M' + origin + ' 195 L' + points.join(' L') + 'Z'
  }
  const title = tr('Modelo hipotético de dois corpos', 'Hypothetical two-body model')
  const assumptions = tr(
    'Órbita elíptica, massa de teste desprezível e corpo central esférico. O cálculo ignora rotação, forma irregular, atmosfera e perturbações.',
    'Elliptical orbit, negligible test mass and spherical central body. Spin, irregular shape, atmosphere and perturbations are omitted.',
  )
  const exportData = () =>
    saveText(
      [
        title,
        assumptions,
        'G = ' + scientific(G) + ' m³ kg⁻¹ s⁻²',
        tr('Massa central', 'Central mass') +
          ' = ' +
          n(mass, 4) +
          ' M☉ (' +
          scientific(mass * catalog.sun.mass!) +
          ' kg)',
        'a = ' + n(axis, 4) + ' ' + au,
        'e = ' + n(e, 5),
        'T = ' + n(orbit.period, 5) + ' d',
        tr('Periastro', 'Periapsis') + ' = ' + n(orbit.peri, 5) + ' ' + au,
        tr('Apoastro', 'Apoapsis') + ' = ' + n(orbit.apo, 5) + ' ' + au,
        'v = ' + n(orbit.v, 4) + ' km/s',
        'Δt/T = ' + n(phase, 6),
        name(body) + ' · r = ' + n(bodyData.radius, 5) + ' km · M = ' + scientific(bodyData.mass!) + ' kg',
        'g = ' + n(weight.g, 5) + ' m/s²',
        'm = ' + kg + ' kg',
        'W = ' + n(weight.weight, 4) + ' N',
      ].join('\n'),
      'kepler-' + a.prefs.lang + '.txt',
      'text/plain',
    )
  const otherAxis = axis <= 5 ? axis * 2 : axis / 2
  const distanceEffect = twoBody(mass, otherAxis, e, phase)
  return (
    <Dialog
      title={tr('Gravidade e órbitas', 'Gravity and orbits')}
      kind="wide lab"
      footer={<ToolFooter reset={reset} />}
    >
      <div className="tool-body">
        <LabSignal
          id={8}
          task={tr(
            'Na seção Peso e massa, selecione a Lua e use 70 kg.',
            'In Weight and mass, choose the Moon and use 70 kg.',
          )}
        />
        <div className="between wrap">
          <span className="badge warm">{title}</span>
          <small>{tr('1 ano juliano = 12 s na tela', '1 Julian year = 12 s on screen')}</small>
        </div>
        <div className="split-lab">
          <div className="col">
            <div className="stage">
              <div className="stage-title">
                {tr('Caminho orbital', 'Orbital path')}
                <span>
                  1 {au} = {n(px)} {tr('unid. gráficas', 'diagram units')}
                </span>
              </div>
              <Diagram
                label={
                  tr('Órbita com o Sol em um foco. ', 'Orbit with Sun at one focus. ') +
                  'e = ' +
                  n(e) +
                  ' · T = ' +
                  n(orbit.period) +
                  ' d'
                }
                height={392}
              >
                {[1, 2, 3, 4].map(k => (
                  <circle
                    key={k}
                    cx={260}
                    cy={195}
                    r={k * 44.5}
                    fill="none"
                    stroke="#83a8bf"
                    strokeOpacity=".14"
                    strokeDasharray="3 6"
                  />
                ))}
                <path d="M34 195H486M260 23V367" stroke="#abcce8" strokeOpacity=".15" />
                {comparison && (
                  <ellipse
                    cx={origin - px * baseline.e}
                    cy={195}
                    rx={px}
                    ry={px * Math.sqrt(1 - baseline.e ** 2)}
                    fill="none"
                    stroke="#c7b9ff"
                    opacity=".9"
                    strokeDasharray="5 5"
                  />
                )}
                {areas &&
                  [0, 0.45].map((t, i) => (
                    <path
                      key={t}
                      d={areasPath(t)}
                      fill={i ? '#ffca72' : '#57defb'}
                      fillOpacity=".24"
                      strokeOpacity=".75"
                      stroke={i ? '#ffca72' : '#57defb'}
                    />
                  ))}
                <ellipse
                  cx={orbitCenter}
                  cy={195}
                  rx={px * axis}
                  ry={scaleY}
                  fill="none"
                  stroke="#77dcfa"
                  strokeWidth="1.6"
                />
                <Globe x={origin} y={195} id="sun" r={Math.min(12, Math.max(4, 7 + Math.log2(mass) * 2))} />
                <line
                  x1={origin}
                  y1={195}
                  x2={origin + orbit.x * px}
                  y2={195 - orbit.y * px}
                  stroke="#8db6d4"
                  strokeDasharray="3 4"
                />
                <circle
                  cx={origin + orbit.x * px}
                  cy={195 - orbit.y * px}
                  r="10"
                  stroke="#91f2ff"
                  strokeOpacity=".6"
                  fill="#72dff426"
                />
                <circle cx={origin + orbit.x * px} cy={195 - orbit.y * px} r="5.8" fill="#b8f5ff" />
                <text x={orbitCenter - px * axis} y={222}>
                  {tr('Apoastro', 'Apoapsis')}
                </text>
                <text x={orbitCenter + px * axis} y={px * axis < 45 ? 245 : 222}>
                  {tr('Periastro', 'Periapsis')}
                </text>
              </Diagram>
              <div className="legend">
                <span className="cyan">● {n(orbit.v)} km/s</span>
                <span>{tr('Tamanhos simbólicos', 'Symbolic sizes')}</span>
                {comparison && <span>┄ 1 {au}</span>}
              </div>
            </div>
            <Range
              label={tr('Fração do período', 'Fraction of period')}
              value={phase}
              display={n(phase * 100, 1) + '%'}
              min={0}
              max={1}
              step={0.001}
              onChange={v => {
                run(false)
                advance(v)
              }}
            />
            <div className="actions">
              <Button
                icon={Lightbulb}
                active={predict}
                onClick={() => {
                  guess(!predict)
                  run(false)
                }}
              >
                {tr('Prever', 'Predict')}
              </Button>
              <Button primary icon={playing ? Pause : Play} onClick={() => run(!playing)}>
                {playing ? tr('Pausar', 'Pause') : tr('Executar', 'Run')}
              </Button>
              <Button icon={RotateCcw} onClick={reset}>
                {tr('Reiniciar', 'Reset')}
              </Button>
            </div>
          </div>
          <div className="stack">
            <div className="pair-grid">
              {(
                [
                  [tr('Circular', 'Circular'), 1, 0],
                  [tr('Elíptica', 'Elliptical'), 1, 0.66],
                  [n(0.5) + ' ' + au, 0.5, 0.12],
                  ['2 ' + au, 2, 0.12],
                ] as const
              ).map(([label, d, x]) => (
                <Button className="small" onClick={() => change({ a: d, e: x })} key={label}>
                  {label}
                </Button>
              ))}
            </div>
            <Range
              label={tr('Massa central', 'Central mass')}
              value={mass}
              min={0.1}
              max={5}
              step={0.05}
              unit=" M☉"
              onChange={mass => change({ mass })}
            />
            <Range
              label={tr('Semieixo maior', 'Semi-major axis')}
              value={axis}
              min={0.2}
              max={10}
              step={0.05}
              unit={' ' + au}
              onChange={a => change({ a })}
            />
            <Range
              label={tr('Excentricidade', 'Eccentricity')}
              value={e}
              min={0}
              max={0.9}
              step={0.01}
              display={n(e, 4)}
              onChange={e => change({ e })}
            />
            <Metrics
              items={[
                [tr('Período', 'Period'), n(orbit.period) + ' d'],
                [tr('Periastro', 'Periapsis'), n(orbit.peri, 4) + ' ' + au],
                [tr('Apoastro', 'Apoapsis'), n(orbit.apo, 4) + ' ' + au],
              ]}
            />
            <Switch
              label={tr('Áreas iguais', 'Equal areas')}
              checked={areas}
              onChange={toggle}
              help={tr(
                'Cada setor cobre 8,5% do período. Observe a velocidade perto do periastro.',
                'Each sector spans 8.5% of the period. Observe the speed at periapsis.',
              )}
            />
            <Button icon={ArrowLeftRight} active={comparison} onClick={() => compare(!comparison)}>
              {tr('Comparar com a base', 'Compare to baseline')}
            </Button>
          </div>
        </div>
        {predict && (
          <Prediction
            question={tr(
              'Se dobrarmos o semieixo com a mesma massa, o período…',
              'If we double the semi-major axis at fixed mass, the period…',
            )}
            answers={[
              tr('Dobra', 'Doubles'),
              tr('Aumenta cerca de 2,83×', 'Grows about 2.83×'),
              tr('Não muda', 'Stays the same'),
            ]}
            correct={1}
            explain={tr(
              'O período cresce com a potência 3/2 da distância. √8 ≈ 2,83.',
              'Period grows with distance to the 3/2 power. √8 ≈ 2.83.',
            )}
          />
        )}
        {comparison && (
          <Note>
            {tr('Base', 'Baseline')} · 1 M☉ · 1 {au} · {n(base.period)} d.{' '}
            {tr('Período relativo', 'Relative period')} · {n(orbit.period / base.period, 4)}×.{' '}
            {tr('Com a sua massa central e semieixo de ', 'With your central mass and a semi-major axis of ')}
            {n(otherAxis, 3)} {au} → {n(distanceEffect.period)} d.
          </Note>
        )}
        <hr />
        <h3>{tr('Peso e massa', 'Weight and mass')}</h3>
        <div className="split-lab gravity">
          <div className="col">
            <BodySelect
              label={tr('Mundo de referência', 'Reference world')}
              options={ids.filter(i => !!catalog[i].mass)}
              value={body}
              onChange={body => change({ body })}
            />
            <Range
              label={tr('Massa do objeto de teste', 'Test-object mass')}
              min={1}
              max={500}
              value={kg}
              unit=" kg"
              onChange={kg => change({ kg })}
            />
            <small>
              {tr(
                'Mudar esta massa altera o peso, sem alterar a órbita.',
                'Changing this mass affects weight without changing the orbit.',
              )}
            </small>
          </div>
          <div className="data-block">
            <Metrics
              items={[
                [tr('Raio médio', 'Mean radius'), n(bodyData.radius, 2) + ' km'],
                ['g', n(weight.g, 5) + ' m/s²'],
                [tr('Peso em ', 'Weight on ') + name(body), n(weight.weight, 2) + ' N'],
                [tr('Peso na Terra', 'Weight on Earth'), n(earth.weight, 2) + ' N'],
              ]}
            />
          </div>
        </div>
        <Note>
          {assumptions}{' '}
          {tr(
            'Aceita apenas órbitas ligadas com 0 ≤ e ≤ 0,9. Nos gigantes, o raio médio aproxima o nível de 1 bar. O valor esférico pode diferir da gravidade equatorial do catálogo.',
            'Only bound orbits with 0 ≤ e ≤ 0.9. Giant mean radii approximate the 1-bar level. Spherical gravity can differ from catalog equatorial gravity.',
          )}
        </Note>
        <Info title={tr('Equações e referências', 'Equations and references')}>
          <b>T = 2π√(a³/GM) · g = GM/r² · W = mg</b>
          <p>
            {tr(
              'Usamos kg, m e s. O período não depende da excentricidade com a e M fixos. A velocidade vem da equação de vis-viva.',
              'Inputs use kg, m and s. Period is independent of eccentricity at fixed a and M. Speed follows the vis-viva equation.',
            )}
          </p>
          <Link href={sources.gravity}>NASA · Kepler</Link>
          <Link href={sources.constants}>JPL · G</Link>
        </Info>
        <div className="actions">
          <Button
            icon={Bookmark}
            onClick={() => {
              run(false)
              a.edit('experiment', undefined, { ...params })
            }}
          >
            {tr('Salvar experimento', 'Save experiment')}
          </Button>
          <Button icon={Download} onClick={exportData}>
            {tr('Exportar hipótese', 'Export hypothesis')}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
