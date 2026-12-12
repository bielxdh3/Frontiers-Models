import {
  ArrowLeftRight,
  ArrowUpRight,
  BookMarked,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  Command,
  Compass,
  EyeOff,
  Globe2,
  GraduationCap,
  HelpCircle,
  Info,
  Locate,
  Map,
  Moon,
  Move,
  NotebookPen,
  Orbit,
  PanelLeftClose,
  PanelLeftOpen,
  Route,
  Ruler,
  Satellite,
  Scale,
  Search,
  Share2,
  Star,
  Sun,
  Telescope,
  X,
} from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { app as a } from '../controller'
import { fold } from '../locale'
import {
  catalog,
  children,
  host,
  ids,
  isId,
  kindNames,
  names,
  regions,
  type Id,
  type Region,
} from '../science/catalog'
import { Button, Heading, Icon, Row, Select, Switch, Thumb } from './bits'
import { Layers, ScaleMenu, SoundSettings } from './preferences'
type Result = Id | Region
export const matches = (id: Result, q: string) => fold([...names[id], id].join(' ')).includes(fold(q))
const targets: Result[] = [...ids, ...regions]
export function ObjectRow({
  id,
  selected = false,
  onSelect,
  hidden = false,
  visited = false,
}: {
  id: Result
  selected?: boolean
  onSelect?: () => void
  hidden?: boolean
  visited?: boolean
}) {
  const { name, local, tr } = a.l
  const body = isId(id) ? catalog[id] : undefined
  return (
    <button
      type="button"
      className={'object-row' + (selected ? ' active' : '')}
      onClick={onSelect ?? (() => (isId(id) ? a.select(id, true) : a.region(id)))}
    >
      <span className="object-symbol">
        {isId(id) ? <Thumb id={id} size={id === 'saturn' ? 21 : 29} /> : <Orbit size={24} aria-hidden />}
      </span>
      <span>
        {name(id)}
        <small>
          {local(kindNames[body?.kind ?? (id as Region)])}
          {body?.kind === 'moon' ? ' · ' + name(body.parent!) : ''}
        </small>
      </span>
      {hidden && <EyeOff size={16} aria-label={tr('Oculto', 'Hidden')} />}
      {visited && <Check size={14} aria-label={tr('Visitado', 'Visited')} />}
      <ChevronRight aria-hidden size={16} />
    </button>
  )
}
function SearchList({ nav = false }: { nav?: boolean }) {
  const { name, tr } = a.l
  const [q, setQ] = useState(''),
    [filter, setFilter] = useState<'all' | 'favorites' | 'recent' | 'planet' | 'moon' | 'dwarf' | 'other'>(
      'all',
    )
  const [index, setIndex] = useState(0)
  const ref = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null)
  const empty = () => {
    setQ('')
    setFilter('all')
    setIndex(0)
    input.current?.focus()
  }
  const results = (
    filter === 'recent' ? a.library.recent : filter === 'favorites' ? a.favorites : targets
  ).filter(
    id =>
      (['recent', 'favorites', 'all'].includes(filter) ||
        (!isId(id)
          ? filter === 'other'
          : filter === 'other'
            ? !['planet', 'moon', 'dwarf'].includes(catalog[id].kind)
            : catalog[id].kind === filter)) &&
      matches(id, q),
  )
  // Prefer exact object names ("Io") over substrings such as "hélio".
  const term = fold(q)
  if (term) {
    const score = (id: Result) => {
      const keys = [names[id][0], names[id][1], id].map(fold)
      return keys.includes(term)
        ? 0
        : keys.some(s => s.startsWith(term))
          ? 1
          : keys.some(s => s.includes(term))
            ? 2
            : 3
    }
    results.sort((a, b) => score(a) - score(b))
  }
  const commands: [string, string, () => void][] = [
    [tr('Focar Saturno', 'Focus Saturn'), 'saturn saturno focus', () => a.select('saturn', true)],
    [
      a.clock.paused ? tr('Reproduzir tempo', 'Play time') : tr('Pausar tempo', 'Pause time'),
      'pausa pause play',
      () => a.run('play'),
    ],
    [tr('Comparar astros', 'Compare objects'), 'compare comparar', () => a.run('compare')],
    [tr('Alternar nomes', 'Toggle labels'), 'rótulos labels', () => a.run('labels')],
    [tr('Iniciar grande tour', 'Start Grand Tour'), 'tour visita', () => a.run('grand')],
    [tr('Restaurar vista', 'Reset view'), 'reset zoom', () => a.run('resetView')],
    [tr('Modo foto', 'Photo mode'), 'fotografar camera', () => a.run('photo')],
    [tr('Medir distância', 'Measure distance'), 'ruler régua', () => a.startRuler()],
  ]
  const actions = nav
    ? []
    : commands.filter(([label, aliases]) => fold(label + ' ' + aliases).includes(fold(q)))
  const total = results.length + actions.length
  const shortcuts = actions.map(([label, , fn], i) => (
    <button
      key={label}
      type="button"
      onClick={fn}
      className={'cmd-row' + (index === results.length + i ? ' current' : '')}
      data-index={results.length + i}
    >
      <Command aria-hidden size={16} />
      {label}
      <ArrowUpRight aria-hidden size={14} />
    </button>
  ))
  useEffect(() => {
    const el = ref.current?.querySelector('[data-index="' + index + '"]')
    el?.scrollIntoView({ block: 'nearest' })
  }, [index, q, filter])
  useLayoutEffect(() => {
    if (!nav || !matchMedia('(pointer:coarse)').matches) input.current?.focus()
  }, [nav])
  const groups: Record<string, string> = {
    star: tr('Estrela', 'Star'),
    planet: tr('Planetas', 'Planets'),
    moon: tr('Luas', 'Moons'),
    dwarf: tr('Planetas anões', 'Dwarf planets'),
    other: tr('Pequenos corpos', 'Small bodies'),
    region: tr('Regiões', 'Regions'),
  }
  const group = (id: Result) =>
    isId(id) ? (['asteroid', 'comet'].includes(catalog[id].kind) ? 'other' : catalog[id].kind) : 'region'
  const select = (id: Result) => {
    if (isId(id)) a.select(id, true)
    else a.region(id)
  }
  return (
    <>
      <div className="catalog-input">
        <div className="search-field">
          <Search size={18} aria-hidden />
          <input
            type="text"
            ref={input}
            value={q}
            autoComplete="off"
            spellCheck="false"
            placeholder={
              nav
                ? tr('Filtrar astros', 'Filter objects')
                : tr('Buscar astro ou comando…', 'Search objects or commands…')
            }
            aria-label={tr('Pesquisar no catálogo', 'Search catalog')}
            onChange={e => {
              setQ(e.target.value)
              setIndex(0)
            }}
            onKeyDown={e => {
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                setIndex((index + (e.key === 'ArrowDown' ? 1 : -1) + total) % (total || 1))
              }
              if (e.key === 'Enter' && !e.repeat) {
                e.preventDefault()
                if (results[index]) select(results[index])
                else actions[index - results.length]?.[2]()
              }
            }}
          />
          {q ? (
            <Icon size={16} icon={X} label={tr('Limpar busca', 'Clear search')} onClick={empty} />
          ) : (
            !nav && <kbd>Esc</kbd>
          )}
        </div>
        {nav ? (
          <Select
            hiddenLabel
            label={tr('Filtrar catálogo', 'Filter catalog')}
            value={filter}
            onChange={v => {
              setFilter(v)
              setIndex(0)
            }}
            items={[
              ['all', tr('Todo o catálogo', 'Entire catalog')],
              ['favorites', tr('Favoritos', 'Favorites')],
              ['recent', tr('Recentes', 'Recent')],
              ['planet', groups.planet],
              ['moon', groups.moon],
              ['dwarf', groups.dwarf],
              ['other', tr('Estrela, regiões e outros', 'Star, regions and others')],
            ]}
          />
        ) : (
          <Icon icon={X} label={tr('Fechar busca', 'Close search')} onClick={() => a.togglePopup(null)} />
        )}
      </div>
      <div className="sr" role="status">
        {total
          ? (results[index] ? name(results[index]) : actions[index - results.length]?.[0]) +
            ' · ' +
            (index + 1) +
            ' / ' +
            total
          : tr('Nada encontrado', 'No results')}
      </div>
      <div ref={ref} className="catalog-scroll scroll">
        {results.map((id, i) => (
          <div key={id}>
            {(!i || group(id) !== group(results[i - 1])) && !q && filter === 'all' && (
              <div className="kicker">{groups[group(id)]}</div>
            )}
            <div data-index={i} className={'catalog-result' + (index === i ? ' current' : '')}>
              <ObjectRow
                id={id}
                onSelect={() => select(id)}
                visited={isId(id) && a.library.visited.includes(id)}
                selected={id === a.selected}
                hidden={isId(id) && a.hidden.includes(id)}
              />
              {nav && isId(id) && (
                <Icon
                  icon={Star}
                  size={16}
                  label={tr('Favorito', 'Favorite') + ' · ' + name(id)}
                  active={a.favorites.includes(id)}
                  onClick={() => a.favorite(id)}
                />
              )}
            </div>
          </div>
        ))}
        {shortcuts.length > 0 && (
          <>
            <div className="kicker">{tr('Comandos', 'Commands')}</div>
            {shortcuts}
          </>
        )}
        {!total && (
          <div className="empty">
            <Telescope aria-hidden />
            <b>{tr('Nenhum resultado', 'No matches')}</b>
            <p>{tr('Tente outro nome ou limpe os filtros.', 'Try another name or clear the filters.')}</p>
            <Button onClick={empty}>{tr('Limpar filtros', 'Clear filters')}</Button>
          </div>
        )}
      </div>
    </>
  )
}
export function Navigator() {
  const { tr } = a.l
  return a.navigator ? (
    <aside
      className="drawer panel nav"
      data-cover="sheet"
      aria-label={tr('Catálogo de astros', 'Object catalog')}
    >
      <Heading
        close={() => {
          a.navigator = false
          a.update()
        }}
      >
        {tr('Catálogo', 'Catalog')}
      </Heading>
      <SearchList nav />
      <div className="drawer-foot">
        <span>
          <Check size={14} aria-hidden /> {tr('Visitado', 'Visited')}
        </span>
        <button className="text-link" onClick={() => a.openLibrary('favorites')}>
          <Star aria-hidden size={15} />
          {tr('Favoritos', 'Favorites')}
        </button>
      </div>
    </aside>
  ) : null
}
export function SheetToggle() {
  const { tr } = a.l
  return (
    <button
      type="button"
      className="drawer-toggle"
      aria-label={
        a.expanded ? tr('Recolher painel', 'Collapse panel') : tr('Expandir painel', 'Expand panel')
      }
      aria-expanded={a.expanded}
      onClick={() => {
        a.expanded = !a.expanded
        a.update()
      }}
    >
      <span />
    </button>
  )
}
function ViewMenu() {
  const { tr } = a.l
  return (
    <>
      <Row icon={Orbit} onClick={() => a.run('resetView')}>
        {tr('Visão geral', 'Overview')}
      </Row>
      <Row
        icon={PanelLeftOpen}
        onClick={() => {
          a.navigator = true
          a.dismissWelcome()
          a.pop = null
          a.pauseTour()
          a.update()
        }}
      >
        {tr('Catálogo de astros', 'Object catalog')}
      </Row>
      <Row icon={Scale} onClick={() => a.togglePopup('size')}>
        {tr('Escala', 'Scale')}
      </Row>
      <Row icon={Globe2} onClick={() => a.preset('wide')}>
        {tr('Enquadrar o sistema completo', 'Fit the full system')}
      </Row>
      <Row icon={Compass} onClick={() => a.preset('top')}>
        {tr('Acima da eclíptica', 'Above the ecliptic')}
      </Row>
      <Row icon={Camera} onClick={() => a.preset('low')}>
        {tr('Ângulo cinematográfico', 'Cinematic angle')}
      </Row>
      {a.selected && (
        <>
          <Row icon={Locate} onClick={() => a.preset('equator')}>
            {tr('Vista equatorial', 'Equatorial view')}
          </Row>
          <Row icon={Globe2} onClick={() => a.preset('polar')}>
            {tr('Vista polar', 'Polar view')}
          </Row>
          {children(host(a.selected)).length > 0 && (
            <Row icon={Moon} onClick={() => a.system(a.target)}>
              {tr('Sistema de ', 'System of ') + a.l.name(host(a.target))}
            </Row>
          )}
        </>
      )}
      <Row icon={Move} onClick={() => a.run('free')}>
        {tr('Câmera livre', 'Free camera')}
      </Row>
      <div className="actions">
        <Button className="small" disabled={!a.history.length} onClick={() => a.navigate()}>
          {tr('Anterior', 'Back')}
        </Button>
        <Button className="small" disabled={!a.future.length} onClick={() => a.navigate(true)}>
          {tr('Próxima', 'Forward')}
        </Button>
      </div>
      <hr />
      <div className="inner group">
        <Switch
          label={tr('Mapa de orientação', 'Orientation map')}
          checked={a.settings.map}
          onChange={map => {
            a.prefsPatch({ map })
            a.togglePopup(null)
          }}
        />
        <small>{tr('Deslocar a câmera', 'Pan camera')}</small>
        <div className="actions">
          {['left', 'up', 'down', 'right'].map((k, i) => (
            <Button
              key={k}
              aria-label={
                tr('Deslocar ', 'Pan ') +
                [
                  tr('à esquerda', 'left'),
                  tr('para cima', 'up'),
                  tr('para baixo', 'down'),
                  tr('à direita', 'right'),
                ][i]
              }
              onClick={() => a.engine?.control(k, -1)}
            >
              {'←↑↓→'[i]}
            </Button>
          ))}
        </div>
      </div>
    </>
  )
}
export function PopupLayer() {
  const { tr } = a.l
  const p = a.pop
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!p || !ref.current) return
    const opener = document.activeElement as HTMLElement
    if (p !== 'search')
      ref.current.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
    return () => {
      if (!a.tool && !a.inspector && !a.navigator && opener?.isConnected)
        opener.focus({ preventScroll: true })
    }
  }, [p])
  if (!p || p === 'speed' || p === 'time') return null
  const label = {
    learn: tr('Aprender', 'Learn'),
    tools: tr('Ferramentas', 'Tools'),
    explore: tr('Explorar', 'Explore'),
    pick: tr('Escolha um astro', 'Choose an object'),
    view: tr('Câmera e referencial', 'Camera and frame'),
    search: tr('Pesquisar', 'Search'),
    volume: tr('Som', 'Sound'),
    size: tr('Escala', 'Scale'),
    layers: tr('Camadas', 'Layers'),
  }[p]
  return (
    <section ref={ref} className={'pop panel ' + p} aria-label={label} data-pop>
      {p === 'search' ? (
        <SearchList />
      ) : (
        <Heading small close={() => a.togglePopup(null)}>
          {label}
        </Heading>
      )}
      {p === 'explore' && (
        <>
          <Row
            icon={PanelLeftOpen}
            onClick={() => {
              a.navigator = true
              a.pop = null
              a.pauseTour()
              a.update()
            }}
          >
            {tr('Catálogo de astros', 'Object catalog')}
          </Row>
          <Row icon={Search} onClick={() => a.run('search')}>
            {tr('Busca e comandos', 'Search and commands')}
          </Row>
          <Row icon={Orbit} onClick={() => a.run('resetView')}>
            {tr('Visão geral', 'Overview')}
          </Row>
          <Row icon={Map} onClick={() => a.togglePopup('view')}>
            {tr('Câmera e mapa', 'Camera and map')}
          </Row>
          <Row icon={Telescope} onClick={() => a.open('beyond')}>
            {tr('Além de Netuno', 'Beyond Neptune')}
          </Row>
          <Row icon={Star} onClick={() => a.openLibrary('favorites')}>
            {tr('Favoritos e vistas salvas', 'Favorites and saved views')}
          </Row>
          <Row icon={EyeOff} onClick={() => a.run('clean')}>
            {tr('Sem distrações', 'Distraction-free')}
          </Row>
          <Row
            icon={PanelLeftClose}
            onClick={() => {
              a.rail = !a.rail
              a.togglePopup(null)
            }}
          >
            {a.rail ? tr('Recolher atalhos', 'Collapse shortcuts') : tr('Exibir atalhos', 'Show shortcuts')}
          </Row>
          <Row icon={HelpCircle} onClick={() => a.run('help')}>
            {tr('Controles e ajuda', 'Controls and help')}
          </Row>
        </>
      )}
      {p === 'learn' && (
        <>
          <Row
            icon={Route}
            onClick={() => a.open('tours')}
            detail={tr('Seis viagens com paradas guiadas', 'Six journeys with guided stops')}
          >
            {tr('Tours guiados', 'Guided tours')}
          </Row>
          <Row
            icon={GraduationCap}
            onClick={() => a.open('activities')}
            detail={a.library.activities.length + ' / 12 ' + tr('concluídas', 'completed')}
          >
            {tr('Atividades', 'Activities')}
          </Row>
          <Row icon={BookOpen} onClick={() => a.term('')}>
            {tr('Enciclopédia', 'Encyclopedia')}
          </Row>
          <Row
            icon={Satellite}
            onClick={() => {
              a.mission = -1
              a.open('missions')
            }}
          >
            {tr('Missões espaciais', 'Space missions')}
          </Row>
          <Row icon={Telescope} onClick={() => a.open('beyond')}>
            {tr('Além de Netuno', 'Beyond Neptune')}
          </Row>
          <hr />
          <Row icon={Info} onClick={() => a.open('model')}>
            {tr('Sobre o modelo', 'About the model')}
          </Row>
          <Row icon={HelpCircle} onClick={() => a.run('help')}>
            {tr('Controles e ajuda', 'Controls and help')}
          </Row>
        </>
      )}
      {p === 'tools' && (
        <>
          <Row icon={ArrowLeftRight} onClick={() => a.run('compare')}>
            {tr('Comparar astros', 'Compare objects')}
          </Row>
          <Row icon={Ruler} onClick={() => a.startRuler()}>
            {tr('Medir distância', 'Measure distance')}
          </Row>
          <Row icon={Camera} onClick={() => a.enterPhoto()}>
            {tr('Modo foto', 'Photo mode')}
          </Row>
          <div className="kicker">{tr('Laboratórios', 'Laboratories')}</div>
          <Row icon={Scale} onClick={() => a.open('scale')}>
            {tr('Escala e proporções', 'Scale and proportion')}
          </Row>
          <Row icon={Sun} onClick={() => a.open('seasons')}>
            {tr('Estações e luz do dia', 'Seasons and daylight')}
          </Row>
          <Row icon={Moon} onClick={() => a.open('phases')}>
            {tr('Fases e eclipses', 'Phases and eclipses')}
          </Row>
          <Row icon={Globe2} onClick={() => a.open('perspective')}>
            {tr('Movimento aparente', 'Apparent motion')}
          </Row>
          <Row icon={Orbit} onClick={() => a.open('kepler')}>
            {tr('Gravidade e órbitas', 'Gravity and orbits')}
          </Row>
          <hr />
          <Row icon={NotebookPen} onClick={() => a.openLibrary()}>
            {tr('Diário e salvos', 'Journal and saves')}
          </Row>
          <Row icon={BookMarked} onClick={() => a.edit('view')}>
            {tr('Salvar vista', 'Save viewpoint')}
          </Row>
          <Row icon={Share2} onClick={() => a.open('share')}>
            {tr('Compartilhar vista', 'Share view')}
          </Row>
          <Row icon={EyeOff} onClick={() => a.run('clean')}>
            {tr('Sem distrações', 'Distraction-free')}
          </Row>
        </>
      )}
      {p === 'view' && <ViewMenu />}
      {p === 'layers' && (
        <div className="inner">
          <Layers />
        </div>
      )}
      {p === 'volume' && (
        <div className="inner">
          <SoundSettings />
        </div>
      )}
      {p === 'size' && (
        <div className="inner">
          <ScaleMenu />
        </div>
      )}
      {p === 'pick' && a.multi.ids.map(id => <ObjectRow key={id} id={id} onSelect={() => a.select(id)} />)}
    </section>
  )
}
