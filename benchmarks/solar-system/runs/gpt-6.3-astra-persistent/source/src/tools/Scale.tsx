import { Check, Download, Plus, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useState } from 'react'
import { app as a } from '../controller'
import { csv, saveText } from '../media'
import { AU, catalog, children, diameter, ids, major, type Id } from '../science/catalog'
import { miniature } from '../science/scale'
import { BodySelect, Button, Dialog, Icon, Note, Segments, ToolFooter } from '../ui/bits'
import { unitValue } from '../ui/inspector'
import { Lineup } from './Compare'
type View = 'sizes' | 'distances' | 'combined'
export const compactLength = (m: number, custom: boolean) => {
  const { n, scientific } = a.l
  if (custom) {
    const ft = m / 0.3048
    return ft >= 5280 ? n(ft / 5280, 4) + ' mi' : ft >= 1 ? n(ft, 3) + ' ft' : scientific(ft * 12) + ' in'
  }
  return m >= 1000
    ? n(m / 1000, 4) + ' km'
    : m >= 1
      ? n(m, 4) + ' m'
      : m >= 0.01
        ? n(m * 100, 4) + ' cm'
        : scientific(m * 1000) + ' mm'
}
const initial: Id[] = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']
export function ScaleLab() {
  const { name, n, tr, au } = a.l
  const [mode, setMode] = useState<View>('sizes'),
    [ref, setRef] = useState<Id>('earth'),
    [cm, setCm] = useState(1),
    [custom, setCustom] = useState(false)
  const [origin, setOrigin] = useState<Id>('sun'),
    [selected, setSelection] = useState<Id[]>(initial),
    [log, setLog] = useState(false),
    [zoom, setZoom] = useState(1)
  const [cmText, edit] = useState('1'),
    [invalid, flag] = useState(false),
    [current, highlight] = useState<Id>('earth')
  const base: Id[] =
    origin === 'sun'
      ? [...major, 'ceres', 'pluto', 'eris', 'vesta', 'haumea', 'makemake']
      : [origin, ...children(origin)]
  const reset = () => {
    setMode('sizes')
    setRef('earth')
    setCm(1)
    edit('1')
    setCustom(false)
    setOrigin('sun')
    setSelection(initial)
    setLog(false)
    setZoom(1)
    flag(false)
    highlight('earth')
  }
  useEffect(() => {
    a.discover(4)
  }, [])
  const title =
    mode === 'sizes'
      ? tr('Tamanhos relativos', 'Relative sizes')
      : mode === 'distances'
        ? tr('Distâncias relativas', 'Relative distances')
        : tr('Escala real combinada', 'Combined true scale')
  const logarithmic = mode === 'distances' && log
  const combined = mode === 'combined'
  const level = mode === 'sizes' ? selected : [origin, ...selected.filter(i => i !== origin)]
  const active = level.includes(current) ? current : level.at(-1)!
  const distance = (id: Id) => (id === origin ? 0 : catalog[id].a!)
  const max = Math.max(...level.map(i => distance(i) + catalog[i].radius), 1)
  const kmPer = origin === 'sun' ? AU : 1000,
    unit = origin === 'sun' ? au : tr('mil km', 'thousand km')
  const ruler = logarithmic
    ? tr('Logarítmica · log₁₀(1 + r)', 'Logarithmic · log₁₀(1 + r)')
    : tr('Linear', 'Linear')
  const scale = logarithmic ? Math.log10(1 + max / kmPer) : max / kmPer
  // In compact systems (notably Mars and Phobos) the primary can fill much of
  // the chart. Reserve its negative extent, then rescale every length together.
  const primary = catalog[origin].radius
  const pxPerKm = combined
    ? Math.min(704 / (max + primary), 54 / Math.max(...level.map(id => catalog[id].radius)))
    : 704 / max
  const axisWidth = max * pxPerKm
  const axisStart = combined ? 400 - ((max - primary) * pxPerKm) / 2 : 48
  const divisions = axisWidth < 340 ? 2 : 5
  const x = (r: number) =>
    axisStart + (axisWidth * (logarithmic ? Math.log10(1 + r / kmPer) : r / kmPer)) / scale
  // Stack nearby tick labels without displacing the physical markers.
  const lanes = [-100, -100, -100, -100, -100]
  const labelPos = new Map<Id, { tx: number; y: number }>()
  for (const id of level.slice().sort((a, b) => distance(a) - distance(b))) {
    const px = x(distance(id)),
      half = name(id).length * 3.8 + 8
    let row = lanes.findIndex(last => last + half < px)
    if (row < 0) row = lanes.indexOf(Math.min(...lanes))
    const tx = Math.min(799 - half, Math.max(lanes[row] + half, px))
    lanes[row] = tx + half
    labelPos.set(id, { tx, y: 14 + row * 18 })
  }
  const familiar = (m: number) => compactLength(m, custom)
  const changeRef = (id: Id) => {
    setRef(id)
    a.interact('scale', id)
  }
  const update = (s: string) => {
    edit(s)
    const value = Number(s.trim().replace(',', '.')) * (custom ? 2.54 : 1)
    if (!Number.isFinite(value) || value < 0.01 || value > 100000) {
      flag(true)
      return
    }
    flag(false)
    setCm(value)
  }
  const assign = (v: number) => {
    edit(String(+(v / (custom ? 2.54 : 1)).toPrecision(7)))
    flag(false)
    setCm(v)
  }
  const choose = (id: Id) => {
    const next = selected.includes(id) ? selected.filter(k => k !== id) : [...selected, id]
    if (!next.length || !next.some(k => k !== origin)) return
    setSelection(base.filter(k => next.includes(k)))
    setZoom(1)
  }
  const table = level.map(id => {
    const { cm: diam } = miniature(id, ref, cm)
    const d = distance(id)
    return [
      name(id),
      unitValue(diameter(id), 2),
      n(d / kmPer, 6) + ' ' + unit,
      familiar(diam / 100),
      familiar((d * cm) / diameter(ref) / 100),
    ]
  })
  const labels = [
    tr('Astro', 'Body'),
    tr('Diâmetro médio', 'Mean diameter'),
    tr('Semieixo', 'Semi-major axis'),
    tr('Diâmetro na maquete', 'Model diameter'),
    tr('Distância na maquete', 'Model distance'),
  ]
  const exportTable = () =>
    saveText(
      csv([
        [title, mode === 'sizes' ? tr('Diâmetro linear', 'Linear diameter') : ruler],
        [tr('Centro', 'Origin'), name(origin)],
        [tr('Referência', 'Reference'), name(ref), familiar(cm / 100)],
        labels,
        ...table,
      ]),
      'scale-' + mode + '.csv',
      'text/csv',
    )
  return (
    <Dialog
      title={tr('Laboratório de escala', 'Scale laboratory')}
      kind="wide"
      footer={<ToolFooter reset={reset} />}
    >
      <div className="tool-body">
        <Segments
          label={tr('Vista', 'View')}
          value={mode}
          onChange={v => {
            setMode(v)
            setZoom(1)
          }}
          items={[
            ['sizes', tr('Tamanhos relativos', 'Relative sizes')],
            ['distances', tr('Distâncias relativas', 'Relative distances')],
            ['combined', tr('Escala real combinada', 'Combined true scale')],
          ]}
        />
        <div className="row">
          <BodySelect
            label={tr('Centro do sistema', 'System center')}
            value={origin}
            options={['sun', ...ids.filter(i => children(i).length)]}
            onChange={v => {
              setOrigin(v)
              setSelection(v === 'sun' ? initial : [v, ...children(v)])
              setZoom(1)
              highlight(v)
            }}
          />
          {mode === 'distances' && (
            <Segments
              label={tr('Eixo', 'Axis')}
              value={log ? 'log' : 'linear'}
              items={[
                ['linear', tr('Linear', 'Linear')],
                ['log', tr('Logarítmico', 'Logarithmic')],
              ]}
              onChange={v => setLog(v === 'log')}
            />
          )}
          <div className="line">
            <Icon
              icon={ZoomOut}
              label={tr('Reduzir régua', 'Zoom out')}
              disabled={zoom === 1}
              onClick={() => setZoom(zoom / 2)}
            />
            <b>{zoom}×</b>
            <Icon
              icon={ZoomIn}
              label={tr('Ampliar régua', 'Zoom in')}
              disabled={zoom === (mode === 'sizes' ? 4 : 16)}
              onClick={() => setZoom(zoom * 2)}
            />
          </div>
        </div>
        <div className="chip-bar">
          {base.slice(0, origin === 'sun' ? 15 : 6).map(id => (
            <Button
              className="small"
              key={id}
              active={level.includes(id)}
              disabled={id === origin && mode !== 'sizes'}
              onClick={() => choose(id)}
            >
              {level.includes(id) ? <Check size={13} aria-hidden /> : <Plus size={13} aria-hidden />}
              {name(id)}
            </Button>
          ))}
        </div>
        {mode === 'sizes' ? (
          <Lineup objects={level} title={title} zoom={zoom} select={highlight} />
        ) : (
          <>
            <div className="stage">
              <div className="stage-title">
                {ruler}
                <span>
                  {tr('Semieixo a partir de ', 'Semi-major axis from ') + name(origin) + ' · ' + unit}
                </span>
              </div>
              <div
                className="diagram-pan"
                tabIndex={0}
                aria-label={tr('Régua de distâncias', 'Distance scale')}
              >
                <svg
                  className="scale-svg"
                  style={{ width: zoom * 100 + '%', minWidth: 568 * zoom }}
                  role="img"
                  viewBox="0 0 800 210"
                  aria-label={
                    ruler +
                    ' · ' +
                    level.map(i => name(i) + ' ' + n(distance(i) / kmPer) + ' ' + unit).join(', ')
                  }
                >
                  <path
                    d={'M' + axisStart + ' 107 H' + (axisStart + axisWidth)}
                    stroke="#6b91a9"
                    strokeWidth=".8"
                  />
                  {Array.from({ length: divisions + 1 }, (_, i) => {
                    const value = logarithmic ? 10 ** ((scale * i) / divisions) - 1 : (scale * i) / divisions
                    return (
                      <g key={i} transform={'translate(' + (axisStart + (axisWidth * i) / divisions) + ',0)'}>
                        <path d="M0 168V177" stroke="#90b1c4" />
                        <text y="198" textAnchor="middle" fill="#b4c8df" fontSize="12">
                          {n(value, 2)}
                        </text>
                      </g>
                    )
                  })}
                  {level.map(id => {
                    const r = distance(id),
                      px = x(r),
                      size = pxPerKm * catalog[id].radius
                    const { tx, y } = labelPos.get(id)!
                    return (
                      <g key={id}>
                        <title>{name(id) + ' · ' + n(r / kmPer, 6) + ' ' + unit + ' · ' + ruler}</title>
                        <line
                          x1={tx}
                          x2={px}
                          y1={y + 7}
                          y2={combined ? Math.min(99, 102 - size) : 99}
                          stroke={catalog[id].color}
                          opacity=".58"
                          strokeDasharray="3 4"
                        />
                        <circle
                          cx={px}
                          cy={107}
                          r={combined ? size : Math.min(7, 4 + size)}
                          fill={catalog[id].color}
                        />
                        <circle
                          cx={px}
                          cy={107}
                          r={Math.max(9, combined ? size + 4 : 10)}
                          stroke={active === id ? '#70e3ff' : catalog[id].color}
                          opacity={active === id ? 1 : 0.63}
                          fill="none"
                          strokeWidth={active === id ? 1.5 : 1}
                        />
                        <text
                          x={tx}
                          y={y}
                          textAnchor="middle"
                          fill={active === id ? '#6de2ff' : '#dce9fb'}
                          fontSize="12.5"
                        >
                          {name(id)}
                        </text>
                      </g>
                    )
                  })}
                </svg>
              </div>
              <div className="stage-foot">
                <span>
                  {name(active)} · {n(distance(active) / kmPer, 5)} {unit}
                </span>
                {combined && <span>{tr('○ localizador', '○ locator')}</span>}
              </div>
            </div>
            <Note>
              {combined
                ? tr(
                    'O mesmo fator vale para o diâmetro e a distância. Os círculos vazios localizam discos quase invisíveis. Compare o espaço vazio com a vista de tamanhos.',
                    'The same factor applies to diameter and distance. Hollow circles locate nearly invisible disks. Compare the empty space to the sizes view.',
                  )
                : tr(
                    'A posição mede o semieixo maior, sem representar a fase atual. Os discos são símbolos.',
                    'Position encodes the semi-major axis without the current orbital phase. Disks are symbols.',
                  ) +
                  ' ' +
                  (logarithmic
                    ? tr(
                        'Intervalos iguais representam fatores iguais em 1 + r.',
                        'Equal steps represent equal factors in 1 + r.',
                      )
                    : tr(
                        'Intervalos iguais representam distâncias iguais.',
                        'Equal steps represent equal distances.',
                      ))}
            </Note>
          </>
        )}
        <div className="miniature">
          <div className="row">
            <BodySelect
              label={tr('Astro de referência', 'Reference body')}
              value={ref}
              onChange={changeRef}
            />
            <label className="field grow">
              <span>
                {tr('Diâmetro na maquete', 'Model diameter')} ({custom ? 'in' : 'cm'})
              </span>
              <input
                inputMode="decimal"
                value={cmText}
                onChange={e => update(e.target.value)}
                aria-invalid={invalid}
              />
            </label>
            <Segments
              label={tr('Unidades da maquete', 'Model units')}
              value={custom ? 'in' : 'cm'}
              onChange={v => {
                setCustom(v === 'in')
                edit(String(+(cm / (v === 'in' ? 2.54 : 1)).toPrecision(7)))
                flag(false)
              }}
              items={[
                ['cm', 'cm / m'],
                ['in', 'in / ft'],
              ]}
            />
          </div>
          {invalid && (
            <small className="error">
              {tr(
                'Escolha um valor de 0,01 a 100.000 cm. Mantivemos a última medida válida.',
                'Enter 0.01 to 100,000 cm. Showing the last valid size.',
              )}
            </small>
          )}
          <div className="row">
            <span>
              {tr('Se ', 'If ') + name(ref) + tr(' tivesse ', ' were ')}
              <b>{familiar(cm / 100)}</b>…
            </span>
            <Button className="small" onClick={() => assign(1)}>
              1 cm
            </Button>
            <Button className="small" onClick={() => assign(6.7)}>
              {tr('Bola de tênis', 'Tennis ball')} ≈ {n(6.7)} cm
            </Button>
            <Button className="small" onClick={() => assign(22)}>
              {tr('Bola de futebol', 'Soccer ball')} ≈ 22 cm
            </Button>
          </div>
        </div>
        {a.lesson?.id === 10 && (
          <Note tone={a.lesson.ok ? 'good' : ''}>
            {a.lesson.ok
              ? tr(
                  'Referência alterada. Veja os diâmetros na maquete.',
                  'Reference changed. Inspect the model diameters.',
                )
              : tr(
                  'Use o Sol como referência da maquete.',
                  'Use the Sun as the reference for the scale model.',
                )}
          </Note>
        )}
        <div className="table-scroll" tabIndex={0}>
          <table className="data-table">
            <caption>
              {tr('Medidas aproximadas', 'Approximate measurements')} · {name(origin)} ·{' '}
              {mode === 'sizes' ? title : ruler}
            </caption>
            <thead>
              <tr>
                {labels.map(t => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.map(([label, ...values], i) => (
                <tr key={label} className={active === level[i] ? 'selected' : ''}>
                  <th scope="row">
                    <button type="button" onClick={() => highlight(level[i])}>
                      {label}
                    </button>
                  </th>
                  {values.map((v, j) => (
                    <td key={j}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button icon={Download} onClick={exportTable}>
          {tr('Exportar escala', 'Export scale')} · CSV
        </Button>
      </div>
    </Dialog>
  )
}
