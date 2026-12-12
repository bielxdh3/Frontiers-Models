import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Search,
  X,
} from 'lucide-react'
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { app as a } from '../controller'
import { convert } from '../locale'
import { csv, saveText } from '../media'
import { catalog, diameter, ids, type Id } from '../science/catalog'
import { BodySelect, Button, Dialog, Icon, Note, Switch, Thumb } from '../ui/bits'
import { fact, unitValue } from '../ui/inspector'
import { matches, ObjectRow } from '../ui/navigation'
import { LocaleControls } from '../ui/preferences'

export function Lineup({
  objects,
  sync = false,
  zoom = 1,
  select,
  title,
  small = false,
}: {
  objects: Id[]
  sync?: boolean
  zoom?: number
  select?: (id: Id) => void
  title: string
  small?: boolean
}) {
  const { name, n, tr } = a.l
  const box = useRef<HTMLDivElement>(null),
    [width, set] = useState(600)
  const [hover, mark] = useState<Id | null>(null)
  const track = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  const measureEdges = () => {
    const el = track.current
    if (!el) return
    const left = el.scrollLeft > 1,
      right = el.scrollLeft + el.clientWidth + 1 < el.scrollWidth
    setEdges(old => (old.left === left && old.right === right ? old : { left, right }))
  }
  useLayoutEffect(() => {
    measureEdges()
  }, [width, objects.join(), zoom, a.prefs.large])
  const step = (dir: number) => {
    const el = track.current
    if (el)
      el.scrollBy({
        left: dir * Math.round(el.clientWidth * 0.74),
        behavior: a.reduce ? 'instant' : 'smooth',
      })
  }
  useLayoutEffect(() => {
    const obs = new ResizeObserver(entries => {
      const w = entries[0].contentRect.width
      if (w) set(w)
    })
    obs.observe(box.current!)
    return () => obs.disconnect()
  }, [])
  const maximum = Math.max(...objects.map(diameter))
  const limit = small ? 112 : width < 500 ? 124 : 166
  // The label and touch target occupy space even on a subpixel body. Fit the
  // entire row using one common scale, with extra room for Saturn's ring graphic.
  const cell = (id: Id, scale: number) =>
    Math.max(diameter(id) * scale * (id === 'saturn' ? 1.8 : 1.02) + 10, a.prefs.large ? 87 : 72)
  // 12px inset per side, 8px row gaps and 3px either side of each button.
  const available = width - 27 - 8 * (objects.length - 1) - 6 * objects.length
  const fits = (scale: number) => objects.reduce((sum, id) => sum + cell(id, scale), 0) <= available
  let low = 0,
    high = limit / maximum
  if (!fits(high) && fits(72 / maximum)) {
    for (let i = 0; i < 22; i++) {
      const mid = (low + high) / 2
      if (fits(mid)) low = mid
      else high = mid
    }
    high = low
  }
  const pxPerKm = high * zoom
  const distance = convert(Math.min(116, width * 0.22) / pxPerKm, a.prefs.units)
  const bar =
    10 ** Math.floor(Math.log10(distance)) *
    ([5, 2, 1].find(v => distance / 10 ** Math.floor(Math.log10(distance)) >= v) || 1)
  const barPX = (bar * pxPerKm) / (a.prefs.units === 'mi' ? 1 / 1.609344 : 1)
  const selected = hover && objects.includes(hover) ? hover : null
  return (
    <div className={'lineup stage' + (sync ? ' rotating' : '')} ref={box}>
      <div className="stage-title">
        {title}
        <span>{tr('Diâmetro linear', 'Linear diameter')}</span>
        {(edges.left || edges.right) && (
          <div className="lineup-scroll">
            <Icon
              icon={ChevronLeft}
              label={tr('Ver astros à esquerda', 'Show objects on the left')}
              disabled={!edges.left}
              onClick={() => step(-1)}
            />
            <Icon
              icon={ChevronRight}
              label={tr('Ver astros à direita', 'Show objects on the right')}
              disabled={!edges.right}
              onClick={() => step(1)}
            />
          </div>
        )}
      </div>
      <div
        ref={track}
        className="lineup-track"
        onScroll={measureEdges}
        role="region"
        aria-label={title}
        tabIndex={0}
      >
        <div className="lineup-items" style={{ minHeight: Math.max(limit, maximum * pxPerKm) + 49 }}>
          {objects.map(id => {
            const d = pxPerKm * diameter(id)
            return (
              <button
                type="button"
                key={id}
                title={name(id) + ' · ≈ ' + unitValue(diameter(id), 2)}
                aria-label={name(id) + ' · ≈ ' + unitValue(diameter(id), 2)}
                className="specimen"
                onPointerEnter={() => mark(id)}
                onPointerLeave={() => mark(null)}
                onFocus={() => mark(id)}
                onBlur={() => mark(null)}
                onClick={() => {
                  mark(id)
                  select?.(id)
                }}
                style={{
                  minWidth: cell(id, pxPerKm),
                  height: Math.max(limit, maximum * pxPerKm) + 46,
                }}
              >
                <Thumb id={id} size={d} />
                <span className="specimen-label">{name(id)}</span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="stage-foot">
        <span className="scale-bar" style={{ '--bar': barPX + 'px' } as CSSProperties}>
          {n(bar, 2)} {a.prefs.units}
        </span>
        <span>
          {selected
            ? name(selected) + ' · ≈ ' + unitValue(diameter(selected), 2)
            : tr('Toque nos discos para ler os valores', 'Select disks to read values')}
        </span>
      </div>
    </div>
  )
}
const pairs: Id[][] = [
  ['earth', 'mars'],
  ['earth', 'venus'],
  ['jupiter', 'saturn'],
  ['earth', 'moon'],
  ['pluto', 'charon'],
]
export function Compare() {
  const { tr, name, scientific } = a.l,
    [sync, toggle] = useState(false),
    [search, setQ] = useState(''),
    [pick, setPick] = useState<number | null>(null)
  const objects = a.compare,
    ref = a.reference
  const reference = catalog[ref]
  function ratio(id: Id, key: 'radius' | 'mass') {
    const x = catalog[id][key],
      base = reference[key]
    return x && base ? scientific(x / base) + '×' : '—'
  }
  const fields: [string, (id: Id) => string][] = [
    [tr('Diâmetro médio', 'Mean diameter'), id => fact(id, 'diameter')],
    [tr('Diâmetro / ', 'Diameter / ') + name(ref), id => ratio(id, 'radius')],
    [tr('Massa', 'Mass'), id => fact(id, 'mass')],
    [tr('Massa / ', 'Mass / ') + name(ref), id => ratio(id, 'mass')],
    [tr('Gravidade¹', 'Gravity¹'), id => fact(id, 'gravity')],
    [tr('Densidade', 'Density'), id => fact(id, 'density')],
    [tr('Rotação sideral²', 'Sidereal spin²'), id => fact(id, 'spin')],
    [tr('Dia solar médio', 'Mean solar day'), id => fact(id, 'day')],
    [tr('Período orbital', 'Orbital period'), id => fact(id, 'period')],
    [tr('Corpo central', 'Central body'), id => (catalog[id].parent ? name(catalog[id].parent!) : '—')],
    [tr('Temperatura³', 'Temperature³'), id => fact(id, 'temp')],
    [tr('Inclinação axial', 'Axial tilt'), id => fact(id, 'tilt')],
  ]
  const notes = tr(
    '¹ Referência equatorial para planetas. Para luas, GM/r² no raio médio. ² Rotação síncrona idealizada nas luas. ³ Temperaturas médias, a aproximadamente 1 bar nos gigantes, e efetiva no Sol.',
    '¹ Equatorial reference for planets. Moon values use GM/r² at mean radius. ² Idealized synchronous rotation for moons. ³ Mean temperatures, about 1 bar for giants, effective temperature for the Sun.',
  )
  const exportTable = () => {
    const table = [
      [tr('≈ Escala linear de diâmetros', '≈ Linear diameter scale'), ...objects.map(name)],
      [tr('Referência', 'Reference'), name(ref)],
      ...fields.map(([label, read]) => [label, ...objects.map(id => read(id))]),
      [notes],
    ]
    saveText(csv(table), 'comparison-' + a.prefs.lang + '.csv', 'text/csv')
  }
  const candidates = ids.filter(id => !objects.includes(id) && matches(id, search))
  const update = (id: Id) => {
    if (pick === null) return
    const next = [...objects]
    next[pick] = id
    a.setCompare(next)
    setPick(null)
    setQ('')
  }
  function reorder(i: number, j: number) {
    const next = [...objects]
    ;[next[i], next[j]] = [next[j], next[i]]
    a.setCompare(next)
  }
  const setRef = (id: Id) => {
    a.reference = id
    if (id === 'earth' && a.compare.includes('mars')) a.interact('ratio', 'earth')
    a.update()
  }
  return (
    <Dialog
      title={tr('Comparar astros', 'Compare objects')}
      kind="wide comparison"
      footer={
        <>
          <Button icon={ArrowLeft} onClick={() => a.closeTool()}>
            {tr('Voltar', 'Back')}
          </Button>
          <Button primary icon={Download} onClick={exportTable}>
            {tr('Exportar tabela', 'Export table')} · CSV
          </Button>
        </>
      }
    >
      <div className="stack">
        <div className="row compare-presets">
          {pairs.map(([x, y]) => (
            <Button
              key={x + y}
              className="small"
              active={objects.join() === x + ',' + y}
              onClick={() => {
                a.setCompare([x, y])
                setPick(null)
              }}
            >
              {name(x)} + {name(y)}
            </Button>
          ))}
        </div>
        <div className="object-chips">
          {objects.map((id, i) => (
            <div className="object-chip" key={id}>
              <button
                type="button"
                onClick={() => {
                  setPick(i)
                  setQ('')
                }}
                aria-label={tr('Trocar ', 'Replace ') + name(id)}
              >
                <Thumb id={id} size={21} />
                {name(id)}
                <ChevronDown size={14} aria-hidden />
              </button>
              {i > 0 && (
                <Icon
                  icon={ChevronLeft}
                  label={tr('Mover para a esquerda', 'Move left') + ' · ' + name(id)}
                  size={16}
                  onClick={() => reorder(i, i - 1)}
                />
              )}
              {i < objects.length - 1 && (
                <Icon
                  icon={ChevronRight}
                  label={tr('Mover para a direita', 'Move right') + ' · ' + name(id)}
                  size={16}
                  onClick={() => reorder(i, i + 1)}
                />
              )}
              {objects.length > 2 && (
                <Icon
                  icon={X}
                  label={tr('Remover ', 'Remove ') + name(id)}
                  size={15}
                  onClick={() => {
                    a.setCompare(objects.filter(k => k !== id))
                    setPick(null)
                  }}
                />
              )}
            </div>
          ))}
          {objects.length < 4 && (
            <Button
              icon={Plus}
              onClick={() => {
                setPick(objects.length)
                setQ('')
              }}
            >
              {tr('Adicionar', 'Add')}
            </Button>
          )}
        </div>
        {pick !== null && (
          <div className="lookup">
            <div className="between">
              <div className="search-field">
                <Search size={16} aria-hidden />
                <input
                  type="text"
                  aria-label={tr('Buscar para comparar', 'Search for comparison')}
                  placeholder={tr('Nome do astro', 'Object name')}
                  autoFocus
                  value={search}
                  onChange={e => setQ(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && candidates[0]) update(candidates[0])
                    if (e.key === 'Escape') {
                      e.preventDefault()
                      setPick(null)
                    }
                  }}
                />
              </div>
              <Icon
                icon={X}
                label={tr('Cancelar troca', 'Cancel replacement')}
                onClick={() => setPick(null)}
              />
            </div>
            <div className="lookup-list">
              {candidates.length ? (
                candidates.map(id => <ObjectRow key={id} id={id} onSelect={() => update(id)} />)
              ) : (
                <small>{tr('Nenhum outro astro encontrado.', 'No other matching objects.')}</small>
              )}
            </div>
          </div>
        )}
        <Lineup
          objects={objects}
          sync={sync}
          select={setRef}
          title={tr('Tamanhos relativos', 'Relative sizes')}
        />
        <div className="between compare-controls">
          <BodySelect
            options={objects}
            label={tr('Referência para proporções', 'Reference for ratios')}
            value={ref}
            onChange={setRef}
          />
          <Switch
            checked={sync}
            label={tr('Rotação sincronizada', 'Synchronized rotation')}
            onChange={toggle}
            help={tr('Somente visual, mesma velocidade', 'Presentation only, same speed')}
            disabled={a.reduce}
          />
        </div>
        {a.lesson?.id === 1 && (
          <Note tone={a.lesson.ok ? 'good' : ''}>
            {a.lesson.ok
              ? tr('Proporção verificada. Volte à atividade.', 'Ratio checked. Return to the activity.')
              : tr(
                  'Escolha a Terra como referência tocando no disco.',
                  'Choose Earth as reference by selecting its disk.',
                )}
          </Note>
        )}
        <div
          className="table-scroll"
          tabIndex={0}
          aria-label={tr(
            'Tabela comparativa, role para ver todos os astros',
            'Comparison table, scroll for all objects',
          )}
        >
          <table className="data-table">
            <caption>
              {tr(
                'Medidas aproximadas · discos sem os anéis',
                'Approximate measurements · disks exclude rings',
              )}
            </caption>
            <thead>
              <tr>
                <th>{tr('Grandeza', 'Quantity')}</th>
                {objects.map(id => (
                  <th key={id}>
                    {name(id)}
                    {id === ref ? ' ✧' : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fields.map(([label, read]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {objects.map(id => (
                    <td key={id}>{read(id)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <small>{notes}</small>
        <LocaleControls />
        <button type="button" className="text-link" onClick={() => a.open('scale')}>
          {tr('Explorar a escala real', 'Explore actual scale')} <ArrowRight size={16} />
        </button>
      </div>
    </Dialog>
  )
}
