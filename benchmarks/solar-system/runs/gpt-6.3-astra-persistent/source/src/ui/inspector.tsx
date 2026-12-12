import {
  ArrowLeftRight,
  BookOpen,
  Bookmark,
  Camera,
  ChevronRight,
  Eye,
  Focus,
  Moon,
  Orbit,
  PenLine,
  Ruler,
  Star,
  Target,
  X,
} from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { stories } from '../content/bodies'
import { app as a } from '../controller'
import { convert } from '../locale'
import {
  AU,
  DATA_DATE,
  DAY,
  bodyLink,
  catalog,
  children,
  diameter,
  giants,
  host,
  kindNames,
  mapped,
  sbdbLink,
  solarDay,
  sources,
  vtad,
  type Id,
  type Minor,
} from '../science/catalog'
import { small } from '../science/elements'
import { cometActivity, elements, mod, norm, position, relative, velocity } from '../science/orbit'
import type { Tab } from '../state'
import { Button, Icon, Link, Metrics, Note, Switch, Term, Thumb, useLive } from './bits'
import { ObjectRow, SheetToggle } from './navigation'
export const unitValue = (km: number, p = 1) => a.l.n(convert(km, a.prefs.units), p) + ' ' + a.prefs.units
export const rotation = (id: Id) => {
  const b = catalog[id],
    { tr, duration } = a.l
  return b.spin
    ? duration(Math.abs(b.spin) * DAY, 4) + (b.spin < 0 ? ' · ' + tr('retrógrada', 'retrograde') : '')
    : undefined
}
export const temperature = (id: Id) => {
  const b = catalog[id],
    { tr, n } = a.l
  if (!b.kelvin) return undefined
  return (
    (id === 'sun' ? n(b.kelvin, 0) + ' K' : n(b.kelvin - 273.15, 0) + ' °C · ' + n(b.kelvin, 0) + ' K') +
    (giants.includes(id) ? ' · ≈1 bar' : id === 'sun' ? ' · ' + tr('efetiva', 'effective') : '')
  )
}
export function fact(id: Id, key: string): string {
  const b = catalog[id],
    { tr, duration, n, scientific } = a.l
  const na = tr('Não se aplica', 'Not applicable'),
    unknown = tr('Sem valor na base', 'Not in dataset')
  switch (key) {
    case 'diameter':
      return unitValue(diameter(id), 2)
    case 'radius':
      return unitValue(b.radius, 2)
    case 'mass':
      return b.mass ? scientific(b.mass) + ' kg' : id === 'comet' ? na : tr('Incerta', 'Uncertain')
    case 'gravity':
      return b.gravity ? scientific(b.gravity) + ' m/s²' : unknown
    case 'density':
      return b.density ? n(b.density, 4) + ' g/cm³' : unknown
    case 'period':
      return b.period ? duration(b.period * DAY, 4) : na
    case 'spin':
      return rotation(id) ?? (id === 'eris' ? tr('Em discussão', 'Disputed') : unknown)
    case 'day':
      return solarDay(b) ? duration(solarDay(b)! * DAY, 4) : na
    case 'tilt':
      return b.tilt != null ? n(b.tilt, 3) + '°' : unknown
    case 'e':
      return b.e != null ? n(b.e, 5) : na
    case 'i':
      return b.i != null ? n(Math.abs(b.i), 3) + '°' : na
    case 'temp':
      return temperature(id) ?? unknown
    case 'moons':
      return b.known != null ? n(b.known, 0) : na
    case 'a':
      return b.a ? unitValue(b.a, 0) : na
    default:
      return na
  }
}
function LiveData({ id, compact = false }: { id: Id; compact?: boolean }) {
  const c = useLive(),
    { n, name, tr, au } = a.l,
    b = catalog[id]
  if (id === 'sun')
    return <Metrics items={[[tr('Temperatura efetiva', 'Effective temperature'), fact(id, 'temp')]]} />
  const moon = b.kind === 'moon',
    km = norm(relative(id, c.time))
  const items: [ReactNode, ReactNode][] = [
    [
      moon ? tr('Distância a ', 'Distance to ') + name(b.parent!) : tr('Distância ao Sol', 'Distance to Sun'),
      moon ? unitValue(km) : n(km / AU, 4) + ' ' + au,
    ],
  ]
  if (!compact) {
    items.push([tr('Entre centros', 'Between centers'), unitValue(km, 0)])
    if (moon)
      items.push([
        tr('Distância ao Sol', 'Distance to Sun'),
        n(norm(position(id, c.time)) / AU, 5) + ' ' + au,
      ])
    items.push([
      tr('Velocidade orbital local', 'Local orbital speed'),
      n(norm(velocity(id, c.time)), 3) + ' km/s',
    ])
    items.push([
      tr('Fase orbital média', 'Mean orbital phase'),
      n(mod(requireMean(id, c.time), 360), 1) + '°',
    ])
  }
  return (
    <>
      <Metrics items={items} />
      {id === 'comet' && (
        <>
          <div className="between">
            <b>{tr('Atividade ilustrativa', 'Illustrative activity')}</b>
            <span>{n(cometActivity(km / AU) * 100, 1)}%</span>
          </div>
          <progress value={cometActivity(km / AU)} max={1} />
          <small>
            {tr(
              'Resposta simplificada a 1/r². A intensidade não prevê brilho aparente.',
              'Simplified 1/r² response. Intensity does not predict apparent brightness.',
            )}
          </small>
          <Button
            onClick={() => {
              a.changeTime(Date.UTC(2000, 0, 1, 12))
              a.focus('comet')
            }}
          >
            {tr('Ver no periélio', 'See at perihelion')}
          </Button>
          <div className="actions">
            {[45, 120, 365].map(d => (
              <Button
                className="small"
                key={d}
                onClick={() => {
                  a.changeTime(Date.UTC(2000, 0, 1 + d, 12))
                  a.focus('comet')
                }}
              >
                +{d} d
              </Button>
            ))}
          </div>
          <small>
            {tr(
              'Dias após o periélio hipotético em J2000. A cena usa a mesma data.',
              'Days since the hypothetical J2000 perihelion. The main clock follows the example.',
            )}
          </small>
        </>
      )}
    </>
  )
}
const requireMean = (id: Id, t: number) => (elements(id, t).M * 180) / Math.PI
function Overview({ id }: { id: Id }) {
  const b = catalog[id],
    { tr, local, name } = a.l
  const [first, ...more] = local(stories[id]).split(' | ')
  const root = host(id),
    moons = children(root)
  return (
    <div className="col overview-text">
      <p>{first}</p>
      <div className="facts-panel">
        <Metrics
          items={[
            [<Term id="diameter">{tr('Diâmetro médio', 'Mean diameter')}</Term>, fact(id, 'diameter')],
            [
              id === 'sun'
                ? tr('Rotação equatorial', 'Equatorial rotation')
                : tr('Período orbital', 'Orbital period'),
              fact(id, id === 'sun' ? 'spin' : 'period'),
            ],
          ]}
        />
        <LiveData id={id} compact />
      </div>
      {moons.length > 0 && (
        <Button icon={Moon} className="wide" onClick={() => a.system(id)}>
          {b.kind === 'moon'
            ? tr('Sistema de ', 'System of ') + name(root)
            : tr('Explorar luas', 'Explore moons')}{' '}
          <ChevronRight size={15} aria-hidden />
        </Button>
      )}
      <ul>
        {more.map(f => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {b.kind === 'dwarf' && (
        <Note>
          {tr(
            'Um planeta anão orbita o Sol e tem gravidade suficiente para adquirir forma quase redonda, mas compartilha sua vizinhança orbital com uma população de outros corpos.',
            'A dwarf planet orbits the Sun and is massive enough to be nearly round, yet shares its orbital neighborhood with a population of other bodies.',
          )}
        </Note>
      )}
      {a.hint === 'selection' && (
        <small>
          {tr(
            'Um clique inspeciona. Clique duas vezes para viajar. Use Visão geral para voltar.',
            'Click once to inspect. Double-click to travel. Use Overview to return.',
          )}
        </small>
      )}
    </div>
  )
}
function Data({ id }: { id: Id }) {
  const { tr, name, n, au } = a.l,
    b = catalog[id],
    moon = b.kind === 'moon'
  const rows: [ReactNode, ReactNode][] = []
  const put = (key: string, label: string, term?: string) =>
    rows.push([term ? <Term id={term}>{label}</Term> : label, fact(id, key)])
  put('diameter', tr('Diâmetro médio', 'Mean diameter'), 'diameter')
  put('radius', tr('Raio médio', 'Mean radius'))
  if (id !== 'comet') {
    put('mass', tr('Massa', 'Mass'), 'mass')
    put('density', tr('Densidade', 'Density'), 'density')
    put(
      'gravity',
      moon || id === 'vesta' || id === 'sun'
        ? tr('Gravidade média¹', 'Mean gravity¹')
        : tr('Gravidade equatorial¹', 'Equatorial gravity¹'),
      'gravity',
    )
    put(
      'temp',
      id === 'sun'
        ? tr('Temperatura efetiva', 'Effective temperature')
        : tr('Temperatura média', 'Mean temperature'),
    )
  }
  put(
    'spin',
    moon ? tr('Rotação modelada', 'Modeled spin') : tr('Rotação sideral', 'Sidereal rotation'),
    'sidereal',
  )
  if (id !== 'sun') {
    if (!moon) put('day', tr('Dia solar médio', 'Mean solar day'), 'solar')
    put('period', tr('Período orbital', 'Orbital period'), 'revolution')
    rows.push([tr('Semieixo maior', 'Semi-major axis'), moon ? unitValue(b.a!) : n(b.a! / AU, 5) + ' ' + au])
    put('e', tr('Excentricidade', 'Eccentricity'), 'eccentricity')
    put('i', tr('Inclinação orbital', 'Orbital inclination'), 'inclination')
  }
  if (!moon) put('tilt', tr('Inclinação axial', 'Axial tilt'), 'tilt')
  if (b.known != null) {
    put('moons', tr('Luas conhecidas', 'Known moons') + ' · ' + DATA_DATE)
    rows.push([
      tr('Luas exibidas', 'Moons shown'),
      children(id).filter(x => a.visible.has(x)).length +
        ' / ' +
        children(id).length +
        ' ' +
        tr('no catálogo', 'in catalog'),
    ])
  }
  return (
    <div className="col">
      {id !== 'sun' && (
        <>
          <div className="kicker">{tr('Agora no modelo', 'Now in the model')} ≈</div>
          <LiveData id={id} />
          <hr />
        </>
      )}
      <div className="kicker">{tr('Dados de referência', 'Reference data')}</div>
      <Metrics items={rows} />
      {b.ring && (
        <Note>
          {tr('Faixa de anéis representada, do centro', 'Ring band shown, from center')} ≈{' '}
          {unitValue(b.ring[0], 0)} – {unitValue(b.ring[1], 0)}
        </Note>
      )}
      {id !== 'comet' && (
        <small>
          {giants.includes(id)
            ? tr(
                '¹ Nível de referência próximo de 1 bar. Não há superfície sólida exposta.',
                '¹ Reference level near 1 bar. There is no exposed solid surface.',
              )
            : moon || id === 'sun' || id === 'vesta'
              ? tr('¹ GM/r² no raio médio, sem rotação.', '¹ GM/r² at mean radius, without rotation.')
              : tr('¹ Referência equatorial do JPL.', '¹ JPL equatorial reference.')}
        </small>
      )}
      {moon && (
        <small>
          {tr('Órbita em torno de ', 'Orbit around ') +
            name(b.parent!) +
            '. ' +
            tr(
              'Rotação síncrona idealizada. Inclinação medida no plano local do JPL.',
              'Idealized synchronous spin. Inclination measured in the local JPL reference plane.',
            )}
        </small>
      )}
      {b.period && (
        <Button icon={Orbit} onClick={() => a.orbit(id)}>
          {tr('Observar uma órbita', 'Observe one orbit')}
        </Button>
      )}
    </div>
  )
}
function System({ id }: { id: Id }) {
  const { tr, name } = a.l
  const parent = host(id),
    moons = children(parent)
  return (
    <div className="col">
      {id !== parent && (
        <>
          <small>{tr('Corpo central', 'Parent body')}</small>
          <ObjectRow id={parent} />
        </>
      )}
      <Button primary icon={Orbit} onClick={() => a.system(id)}>
        {tr('Enquadrar sistema', 'Frame system')}
      </Button>
      <Metrics
        items={[
          [tr('Luas exibidas', 'Moons shown'), moons.filter(x => a.visible.has(x)).length],
          [tr('Luas conhecidas', 'Known moons') + ' · ' + DATA_DATE, catalog[parent].known],
        ]}
      />
      <div className="kicker">{tr('Neste catálogo', 'In this catalog')}</div>
      {moons.map(m => (
        <ObjectRow key={m} id={m} selected={id === m} />
      ))}
      <Switch
        checked={a.settings.tidal}
        onChange={tidal => a.prefsPatch({ tidal })}
        label={tr('Marcar face síncrona', 'Mark locked hemisphere')}
        help={tr(
          'Selecione uma lua. O ponto e a seta indicam a face que acompanha o planeta, sem libração.',
          'Select a moon. The point and arrow show the parent-facing hemisphere without libration.',
        )}
      />
      <small>
        {tr(
          'O movimento local é calculado a partir do centro de ',
          'Local motion is evaluated from the center of ',
        ) +
          name(parent) +
          '. ' +
          (a.settings.scale === 'explore'
            ? tr('Espaçamento local ajustado.', 'Adjusted local spacing.')
            : tr('Distâncias e raios proporcionais.', 'Proportional radii and distances.'))}
      </small>
    </div>
  )
}
export function Sources({ id }: { id: Id }) {
  const { tr, name } = a.l,
    b = catalog[id]
  const moon = b.kind === 'moon',
    minor = id in small
  return (
    <div className="col sources">
      <Note>
        {tr('Dados conferidos em ', 'Data checked on ') + DATA_DATE}.{' '}
        {id === 'comet'
          ? tr(
              'Órbita, tamanho e nome inventados para a demonstração.',
              'Invented orbit, size and name for this demonstration.',
            )
          : moon
            ? tr(
                'Elementos médios J2000 com plano fixo. Fase e orientação são ilustrativas.',
                'J2000 mean elements with fixed plane. Phase and orientation are illustrative.',
              )
            : minor
              ? tr('Elementos fixos do SBDB. Época JD TDB ', 'Fixed SBDB elements. Epoch JD TDB ') +
                small[id as Minor][1] +
                '. ' +
                tr('Maior incerteza longe da época.', 'Uncertainty grows away from epoch.')
              : id === 'sun'
                ? tr(
                    'Raio nominal e temperatura efetiva. Rotação diferencial aproximada por um período.',
                    'Nominal radius and effective temperature. Differential rotation represented by one period.',
                  )
                : tr(
                    'Elementos JPL de 1800 a 2050. A Terra representa o baricentro Terra–Lua.',
                    'JPL elements for 1800–2050. Earth represents the Earth–Moon barycenter.',
                  )}
      </Note>
      <Link href={bodyLink(id)}>NASA · {id === 'comet' ? tr('Cometas', 'Comets') : name(id)}</Link>
      {id !== 'comet' && (
        <Link href={moon ? sources.moons : id === 'sun' ? sources.constantsIAU : sources.planets}>
          {id === 'sun' ? 'IAU' : 'JPL'} · {tr('Parâmetros físicos', 'Physical parameters')}
        </Link>
      )}
      {minor && <Link href={sbdbLink(id as Minor)}>JPL · Small-Body Database</Link>}
      {(b.kind === 'planet' || moon) && (
        <Link href={moon ? sources.satelliteOrbits : sources.elements}>
          JPL · {tr('Elementos orbitais', 'Orbital elements')}
        </Link>
      )}
      {b.pole && <Link href={sources.poles}>JPL · {tr('Polos e rotação', 'Poles and spin')}</Link>}
      {b.known !== undefined && (
        <Link href={sources.counts}>JPL · {tr('Descobertas de satélites', 'Satellite discoveries')}</Link>
      )}
      {b.kelvin && id !== 'sun' && (
        <Link href={sources.temperature}>NASA · {tr('Temperaturas', 'Temperatures')}</Link>
      )}
      {b.ring && (
        <Link href={'https://pds-rings.seti.org/' + id + '/' + id + '_tables.html'}>
          PDS · {tr('Anéis', 'Rings')}
        </Link>
      )}
      <hr />
      <h3>{tr('Representação visual', 'Visual representation')}</h3>
      <p>
        {mapped.includes(id)
          ? tr(
              'Mapas de cor adaptados. Cores, relevo aparente e iluminação são interpretações.',
              'Adapted color maps. Color, apparent relief and lighting are interpretations.',
            )
          : tr(
              'Ilustração procedural. Textura e detalhes de superfície não são um levantamento geográfico.',
              'Procedural illustration. Texture and surface detail do not represent a geographic survey.',
            )}
      </p>
      {vtad.includes(id) ? (
        <>
          <Link href={'https://science.nasa.gov/resource/' + id + '-3d-model/'}>NASA · VTAD</Link>
          <small>
            {tr(
              'Cor adaptada de um modelo 3D educacional da NASA. Cobertura e detalhe variam.',
              'Adapted from a NASA educational 3D model. Coverage and detail vary.',
            )}
          </small>
          {host(id) === 'uranus' && (
            <Note>
              {tr(
                'Em áreas sem cobertura, misturamos um reflexo atenuado do hemisfério observado. Esses detalhes são ilustrativos.',
                'Unobserved regions blend a muted reflection of the imaged hemisphere. These details are illustrative.',
              )}
            </Note>
          )}
        </>
      ) : (
        mapped.includes(id) && <Link href={sources.textures}>Solar System Scope · CC BY 4.0</Link>
      )}
      {a.engine?.failures.some(path => path.includes(id)) && (
        <Note tone="warm">
          {tr(
            'Mapa indisponível. Mostrando material de reserva.',
            'Map unavailable. Showing fallback material.',
          )}
        </Note>
      )}
      <Button icon={BookOpen} onClick={() => a.open('model')}>
        {tr('Sobre o modelo', 'About the model')}
      </Button>
    </div>
  )
}
function RulerSummary() {
  useLive()
  const { tr, n, name } = a.l,
    r = a.ruler!,
    m = a.currentMeasure
  return (
    <Button
      className="ruler-summary"
      icon={Ruler}
      onClick={() => {
        a.inspector = false
        a.expanded = false
        a.update()
      }}
    >
      <span>
        {tr('Voltar à régua', 'Back to ruler')} ·{' '}
        {r.frozen !== null ? tr('Congelada', 'Frozen') : tr('Ao vivo', 'Live')}
        <small>
          {name(r.a)} ↔ {name(r.b)}
          {m ? ' · ≈ ' + n(m.km, 0) + ' km' : ''}
        </small>
      </span>
    </Button>
  )
}
export function Inspector() {
  const { tr, name, local } = a.l,
    id = a.selected!,
    b = catalog[id]
  const tabs: [Tab, string][] = [
    ['overview', tr('Resumo', 'Overview')],
    ['data', tr('Dados', 'Data')],
  ]
  if (children(host(id)).length)
    tabs.push(['system', b.kind === 'moon' ? tr('Sistema', 'System') : tr('Luas', 'Moons')])
  tabs.push(['sources', tr('Fontes', 'Sources')])
  const follow = a.camera.mode === 'follow' && a.camera.target === id
  const scroll = useRef<HTMLDivElement>(null)
  useEffect(() => {
    scroll.current?.scrollTo(0, 0)
    a.interact(a.tab, id)
  }, [a.tab, id])
  return (
    <aside
      className="panel drawer inspector"
      data-cover="sheet"
      aria-label={tr('Inspetor de ', 'Inspector for ') + name(id)}
    >
      <SheetToggle />
      <div className="inspect-head">
        <Thumb id={id} size={id === 'saturn' ? 38 : 49} />
        <div className="grow">
          <small className="kicker">
            {local(kindNames[b.kind])}
            {b.kind === 'moon' ? ' · ' + name(b.parent!) : ''}
          </small>
          <h2>{name(id)}</h2>
        </div>
        <Icon
          icon={Star}
          active={a.favorites.includes(id)}
          label={tr('Favorito', 'Favorite')}
          onClick={() => a.favorite(id)}
        />
        <Icon
          icon={X}
          label={tr('Fechar inspetor', 'Close inspector')}
          onClick={() => {
            a.inspector = false
            a.expanded = false
            a.update()
          }}
        />
      </div>
      <div className="inspect-actions">
        <Button primary icon={Focus} onClick={() => a.focus(id)}>
          {tr('Focar', 'Focus')}
        </Button>
        <Button active={follow} icon={Target} onClick={() => a.run('follow')}>
          {follow ? tr('Seguindo', 'Following') : tr('Seguir', 'Follow')}
        </Button>
        <Icon icon={Camera} label={tr('Fotografar', 'Photograph')} onClick={() => a.enterPhoto()} />
      </div>
      {a.ruler && <RulerSummary />}
      <div className="tabs">
        {tabs.map(([key, t]) => (
          <button
            type="button"
            key={key}
            aria-pressed={a.tab === key}
            onClick={() => {
              a.tab = key
              a.update()
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div ref={scroll} className="scroll">
        {!a.visible.has(id) && (
          <Note tone="warm">
            {tr('Astro oculto.', 'Object hidden.')}{' '}
            <Button icon={Eye} onClick={() => a.showObject(id, true)}>
              {tr('Mostrar astro', 'Show object')}
            </Button>
          </Note>
        )}
        {a.tab === 'overview' ? (
          <Overview id={id} />
        ) : a.tab === 'data' ? (
          <Data id={id} />
        ) : a.tab === 'system' ? (
          <System id={id} />
        ) : (
          <Sources id={id} />
        )}
        <div className="two-actions">
          <Button icon={ArrowLeftRight} onClick={() => a.run('compare')}>
            {tr('Comparar', 'Compare')}
          </Button>
          <Button icon={Ruler} onClick={() => a.startRuler()}>
            {a.ruler ? tr('Nova medição', 'New reading') : tr('Medir', 'Measure')}
          </Button>
          <Button icon={Bookmark} onClick={() => a.edit('view')}>
            {tr('Salvar vista', 'Save view')}
          </Button>
          <Button icon={PenLine} onClick={() => a.edit('note')}>
            {tr('Anotar', 'Add note')}
          </Button>
        </div>
      </div>
    </aside>
  )
}
