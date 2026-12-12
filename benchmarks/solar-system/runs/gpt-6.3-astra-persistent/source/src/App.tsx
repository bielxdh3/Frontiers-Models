import { assetPath } from './assetPath'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/space-grotesk/index.css'
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  CalendarDays,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Compass,
  Ellipsis,
  Eye,
  FastForward,
  Info,
  Keyboard,
  Layers,
  LayoutGrid,
  Loader,
  Map as MapIcon,
  Maximize,
  Minimize,
  Minus,
  MoveDiagonal2,
  Orbit,
  PanelLeftOpen,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Rewind,
  RotateCcw,
  Scan,
  Search,
  Settings,
  SkipBack,
  SkipForward,
  Tags,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import React, { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { app as a } from './controller'
import { calendar, rateLabel, iso } from './locale'
import { prepareOffline } from './offline'
import { DAY, major } from './science/catalog'
import { Button, Icon, Thumb, useApp, useLive } from './ui/bits'
import { Inspector, Navigator, PopupLayer, ScaleHint, TimePanel } from './ui/explorer'
import './ui/modes.css'
import './ui/shell.css'
import './ui/theme.css'
import './ui/tools.css'
import { Dialogs, SpecialModes, ToolLayer } from './ui/workspace'

function Header() {
  const { tr } = a.l
  const open = a.pop,
    section = open === 'learn' ? 'learn' : open === 'tools' ? 'tools' : 'explore'
  return (
    <header data-cover="top" className="header">
      <button
        type="button"
        className="brand"
        data-pop
        onClick={() => (innerWidth <= 650 ? a.togglePopup('explore') : a.run('resetView'))}
        title={tr('Restaurar vista (R)', 'Reset view (R)')}
      >
        <img alt="" width="43" height="43" src={assetPath('/mark.svg')} />
        <span>
          <strong>{tr('Observatório', 'Solar System')}</strong>{' '}
          <small>{tr('do Sistema Solar', 'Observatory')}</small>
        </span>
        <span className="sr">
          {innerWidth <= 650 ? tr('Explorar', 'Explore') : tr('Visão geral', 'Overview')}
        </span>
      </button>
      <nav aria-label={tr('Navegação principal', 'Main navigation')} data-pop>
        {(
          [
            ['explore', Compass, tr('Explorar', 'Explore')],
            ['learn', BookOpen, tr('Aprender', 'Learn')],
            ['tools', LayoutGrid, tr('Ferramentas', 'Tools')],
          ] as const
        ).map(([id, I, label]) => (
          <button
            type="button"
            key={id}
            aria-expanded={open === id}
            aria-label={label}
            className={'nav-link ' + (section === id ? 'selected' : '')}
            onClick={() => a.togglePopup(id)}
          >
            <I size={18} aria-hidden />
            <span>{label}</span>
            {id !== 'explore' && <ChevronDown className="chev" size={13} aria-hidden />}
          </button>
        ))}
      </nav>
      <div className="commands">
        <button
          type="button"
          className="search-launch"
          aria-label={tr('Buscar astro ou ação', 'Search objects or actions')}
          title={tr('Pesquisar (/)', 'Search (/)')}
          data-pop
          onClick={() => a.run('search')}
        >
          <Search size={17} aria-hidden />
          <span>{tr('Buscar astro', 'Search objects')}</span>
          <kbd>/</kbd>
        </button>
        <span className="sep" />
        <Icon
          icon={Camera}
          label={tr('Modo foto', 'Photo mode')}
          hint={tr('Modo foto (P)', 'Photo mode (P)')}
          onClick={() => a.run('photo')}
        />
        <Icon
          icon={BookMarked}
          className="desk-journal"
          label={tr('Diário de observação', 'Observation journal')}
          onClick={() => a.openLibrary()}
        />
        <Icon icon={Settings} label={tr('Configurações', 'Settings')} onClick={() => a.open('settings')} />
      </div>
    </header>
  )
}
function PlanetsRail() {
  const { name, tr } = a.l
  if (a.navigator) return null
  return (
    <aside
      className={'rail panel ' + (!a.rail ? 'folded' : '')}
      data-cover="left"
      aria-label={tr('Navegador de astros', 'Object navigator')}
    >
      <Icon
        icon={PanelLeftOpen}
        label={tr('Abrir catálogo', 'Open catalog')}
        onClick={() => {
          a.navigator = true
          a.dismissWelcome()
          a.pauseTour()
          a.update()
        }}
      />
      {a.rail && (
        <>
          <hr />
          {major.map(id => (
            <button
              type="button"
              key={id}
              className={'planet-btn ' + (a.selected === id ? 'chosen' : '')}
              aria-label={name(id)}
              onClick={() => a.select(id, true)}
            >
              <Thumb
                id={id}
                size={
                  id === 'sun'
                    ? 27
                    : id === 'jupiter'
                      ? 28
                      : id === 'saturn'
                        ? 22
                        : id === 'mercury'
                          ? 17
                          : id === 'mars'
                            ? 20
                            : 24
                }
              />
              <span className="callout">{name(id)}</span>
            </button>
          ))}
          <hr />
          <Icon
            icon={Ellipsis}
            label={tr('Mais astros', 'More objects')}
            onClick={() => {
              a.navigator = true
              a.pauseTour()
              a.dismissWelcome()
              a.update()
            }}
          />
        </>
      )}
    </aside>
  )
}
function CompactTime() {
  const c = useLive(),
    { tr, n, lang } = a.l
  const date = calendar(c.time, lang, a.prefs.date, true)
  const speed = (c.direction < 0 ? '−' : '') + n(c.rate, 2) + '×'
  const label = tr('Calendário e linha do tempo', 'Calendar and timeline') + ' · ' + date + ' UTC · ' + speed
  return (
    <div className="glass compact-time" role="group" aria-label={tr('Tempo da simulação', 'Simulation time')}>
      <button
        type="button"
        className="compact-date"
        aria-label={label}
        title={label}
        onClick={() => a.togglePopup('time')}
      >
        <span>{date}</span>
        <b>{speed}</b>
      </button>
      <Icon
        size={16}
        icon={c.paused ? Play : Pause}
        label={c.paused ? tr('Reproduzir', 'Play') : tr('Pausar', 'Pause')}
        onClick={() => a.run('play')}
      />
    </div>
  )
}
function SceneStatus() {
  const { tr, name } = a.l
  const { mode, target } = a.camera
  const active = a.selected || a.local || target
  const label = {
    free: tr('Câmera livre', 'Free camera'),
    follow: tr('Seguindo', 'Following'),
    focus: tr('Foco', 'Focus'),
    overview: tr('Visão geral', 'Overview'),
    wide: tr('Sistema completo', 'Full system'),
    system: tr('Sistema local', 'Local system'),
    belt: name('belt'),
    kuiper: name('kuiper'),
  }[mode]
  const compact = !!(a.inspector || a.ruler) && matchMedia('(max-width:650px), (max-height:550px)').matches
  return (
    <div className={'top-status' + (compact ? ' show-clock' : '')} data-cover={compact ? 'top' : ''} data-pop>
      <button
        type="button"
        className="view-switch glass"
        onClick={() => a.togglePopup('view')}
        aria-expanded={a.pop === 'view'}
      >
        <span className="hot-dot" />
        <span className="view-name">
          {label}
          {(a.selected || a.local) && <strong> · {name(active)}</strong>}
        </span>{' '}
        <ChevronDown size={14} aria-hidden />
      </button>
      {a.inspector && (
        <Icon
          className="glass status-reset"
          label={tr('Restaurar vista', 'Reset view')}
          icon={Scan}
          onClick={() => a.run('resetView')}
        />
      )}
      {compact && <CompactTime />}
      {a.selected && !a.inspector && !a.tour && !a.ruler && (
        <Icon
          className="glass status-eye"
          icon={Info}
          label={tr('Inspecionar', 'Inspect') + ' ' + name(a.selected)}
          onClick={() => {
            a.inspector = true
            a.update()
          }}
        />
      )}
      {(a.history.length > 0 || a.future.length > 0) && (
        <div className="history glass">
          <Icon
            size={17}
            icon={ChevronLeft}
            disabled={!a.history.length}
            label={tr('Vista anterior', 'Previous view')}
            onClick={() => a.navigate()}
          />
          <Icon
            size={17}
            icon={ChevronRight}
            disabled={!a.future.length}
            label={tr('Próxima vista', 'Next view')}
            onClick={() => a.navigate(true)}
          />
        </div>
      )}
    </div>
  )
}
function SceneControls() {
  const { tr } = a.l,
    p = a.settings
  return (
    <>
      <div className="layers-launch" data-cover="" data-pop>
        <button
          type="button"
          className="glass"
          aria-expanded={a.pop === 'layers'}
          aria-label={tr('Camadas', 'Layers')}
          onClick={() => a.togglePopup('layers')}
        >
          <Layers aria-hidden size={18} />
          <span>{tr('Camadas', 'Layers')}</span>
          <ChevronDown aria-hidden size={14} />
        </button>
      </div>
      <div className="camera-tools" data-cover={innerWidth <= 650 ? '' : 'right'}>
        <div className="panel slim" role="group" aria-label={tr('Navegação da câmera', 'Camera navigation')}>
          <Icon icon={Plus} label={tr('Aproximar', 'Zoom in')} onClick={() => a.engine?.control('in')} />
          <Icon icon={Minus} label={tr('Afastar', 'Zoom out')} onClick={() => a.engine?.control('out')} />
          <hr />
          <Icon
            icon={Scan}
            label={tr('Restaurar vista', 'Reset view')}
            hint={tr('Restaurar vista (R)', 'Reset view (R)')}
            onClick={() => a.run('resetView')}
          />
        </div>
        <div className="panel slim" role="group" aria-label={tr('Exibição', 'Display')}>
          <Icon
            icon={Orbit}
            active={p.paths !== 'none'}
            label={tr('Órbitas', 'Orbits')}
            hint={tr('Alternar órbitas (O)', 'Toggle orbits (O)')}
            onClick={() => a.run('orbits')}
          />
          <Icon
            icon={Tags}
            active={p.labels !== 'none'}
            label={tr('Nomes', 'Labels')}
            hint={tr('Alternar nomes (L)', 'Toggle labels (L)')}
            onClick={() => a.run('labels')}
          />
        </div>
      </div>
    </>
  )
}
function Welcome() {
  const { tr } = a.l,
    touch = matchMedia('(pointer:coarse)').matches
  return (
    <section className="welcome panel" data-cover="welcome" aria-labelledby="hello">
      <Icon
        className="dismiss"
        icon={X}
        size={17}
        label={tr('Dispensar boas-vindas', 'Dismiss welcome')}
        onClick={() => {
          a.dismissWelcome()
          a.update()
        }}
      />
      <div className="kicker">
        <i />
        {tr('Boas-vindas', 'Welcome')}
      </div>
      <h1 id="hello">{tr('Explore o Sistema Solar', 'Explore the Solar System')}</h1>
      <p>
        {touch
          ? tr(
              'Arraste para girar, pince para aproximar e toque em um astro para inspecionar.',
              'Drag to orbit, pinch to zoom and tap a body to inspect it.',
            )
          : tr(
              'Arraste para girar, use a roda para aproximar e clique em um astro para inspecionar.',
              'Drag to orbit, scroll to zoom and click a body to inspect it.',
            )}
      </p>
      <div className="welcome-actions">
        <Button
          primary
          onClick={() => {
            a.dismissWelcome()
            a.update()
          }}
        >
          {tr('Explorar livremente', 'Explore freely')}
          <ArrowRight aria-hidden size={16} />
        </Button>
        <Button icon={Play} onClick={() => a.run('grand')}>
          {tr('Tour guiado', 'Grand Tour')}
        </Button>
      </div>
      <button type="button" className="learn-keys" onClick={() => a.run('help')}>
        <Keyboard size={17} aria-hidden />
        {tr('Conhecer os controles', 'Learn the controls')}
      </button>
    </section>
  )
}
function ClockDock() {
  const c = useLive()
  const { tr, lang, n } = a.l
  const back = c.direction < 0
  return (
    <div
      className="clock panel"
      data-pop
      data-cover="bottom"
      role="group"
      aria-label={tr('Tempo da simulação', 'Simulation time')}
    >
      <button
        className="when"
        title={tr('Calendário e linha do tempo', 'Calendar and timeline')}
        aria-expanded={a.pop === 'time'}
        onClick={() => a.togglePopup('time')}
      >
        <span className="sr">{tr('Calendário e linha do tempo', 'Calendar and timeline')}</span>
        <CalendarDays size={19} aria-hidden />
        <span>
          <strong>{calendar(c.time, lang, a.prefs.date)}</strong>
          <small>{iso(c.time).slice(11, 19)} UTC</small>
        </span>
        <ChevronDown size={14} aria-hidden />
      </button>
      <span className="sep" />
      <div className="transport">
        <Icon
          icon={back ? FastForward : Rewind}
          active={back}
          label={tr('Inverter tempo', 'Reverse time')}
          hint={
            back
              ? tr('Voltar ao sentido direto', 'Return to forward playback')
              : tr('Inverter o sentido do tempo', 'Reverse playback direction')
          }
          size={18}
          onClick={() => a.run('reverse')}
        />
        <Icon
          className="skip"
          icon={SkipBack}
          label={tr('Voltar um dia', 'Step back one day')}
          size={17}
          onClick={() => a.step(-DAY)}
        />
        <Icon
          className={'play ' + (back ? 'back' : '')}
          icon={c.paused ? Play : Pause}
          label={c.paused ? tr('Reproduzir', 'Play') : tr('Pausar', 'Pause')}
          hint={tr('Reproduzir ou pausar (Espaço)', 'Play or pause (Space)')}
          size={19}
          onClick={() => a.run('play')}
        />
        <Icon
          className="skip"
          icon={SkipForward}
          label={tr('Avançar um dia', 'Step forward one day')}
          size={17}
          onClick={() => a.step(DAY)}
        />
      </div>
      <span className="sep" />
      <button
        className="rate"
        onClick={() => a.togglePopup('speed')}
        title={tr('Velocidade do tempo', 'Time speed')}
        aria-expanded={a.pop === 'speed'}
      >
        <span className="sr">{tr('Velocidade do tempo', 'Time speed')}</span>
        <span>
          <strong>
            {back ? '−' : ''}
            {n(c.rate, 3)}×
          </strong>
          <small>{c.paused ? tr('Pausado', 'Paused') : rateLabel(c.rate, lang)}</small>
        </span>
        <ChevronDown size={14} aria-hidden />
      </button>
      <Icon
        className="reset-time"
        icon={RotateCcw}
        label={tr('Reiniciar simulação', 'Reset simulation')}
        hint={tr('Restaurar a data e a velocidade iniciais', 'Restore starting date and speed')}
        size={17}
        onClick={() => a.run('resetTime')}
      />
    </div>
  )
}
function Corners() {
  const { tr, name } = a.l
  const fullscreen = !!document.fullscreenElement
  return (
    <>
      <div className="scale-status" data-cover="" data-pop>
        <button
          type="button"
          className="scale-switch"
          aria-expanded={a.pop === 'size'}
          title={tr('Tamanhos e distâncias', 'Sizes and distances')}
          onClick={() => a.togglePopup('size')}
        >
          <MoveDiagonal2 size={17} aria-hidden />
          {a.settings.scale === 'explore'
            ? tr('Escala de exploração', 'Exploration scale')
            : tr('Escala relativa', 'Relative scale')}{' '}
          <ChevronDown size={14} aria-hidden />
        </button>
        <button type="button" className="substatus" onClick={() => a.open('model')}>
          ≈ {tr('Modelo aproximado', 'Approximate model')} <span>·</span> {tr('Ref.', 'Frame')}{' '}
          {name(a.local || 'sun')}
        </button>
      </div>
      <div className="utility">
        <Icon
          icon={a.prefs.muted || !a.voice.active ? VolumeX : Volume2}
          label={tr('Som', 'Sound')}
          data-pop
          onClick={() => a.togglePopup('volume')}
        />
        <Icon
          icon={MapIcon}
          label={tr('Mapa de orientação', 'Orientation map')}
          active={a.displayMap}
          onClick={() => a.prefsPatch({ map: !a.settings.map })}
        />
        <Icon icon={CircleHelp} label={tr('Ajuda', 'Help')} onClick={() => a.run('help')} />
        <Icon
          icon={fullscreen ? Minimize : Maximize}
          label={fullscreen ? tr('Sair da tela cheia', 'Exit fullscreen') : tr('Tela cheia', 'Fullscreen')}
          onClick={() => a.run('fullscreen')}
        />
      </div>
    </>
  )
}
function MapPanel({ mapRef }: { mapRef: React.RefObject<HTMLCanvasElement | null> }) {
  const { tr, name } = a.l
  return (
    <aside hidden={!a.displayMap} className="map panel" data-cover="">
      <div className="between">
        <b>
          {name(a.local || 'sun')} · {tr('Mapa', 'Map')}
        </b>
        <Icon
          label={tr('Ocultar mapa', 'Hide map')}
          icon={X}
          size={16}
          onClick={() => a.prefsPatch({ map: false })}
        />
      </div>
      <button
        type="button"
        aria-label={tr(
          'Mapa orbital. Selecione uma região ou pressione Enter para ver de cima.',
          'Orbit map. Select a region or press Enter for top view.',
        )}
        onClick={e => {
          if (!e.detail) {
            a.preset('top')
            return
          }
          const b = e.currentTarget.getBoundingClientRect(),
            id = a.engine?.mapSelect(
              ((e.clientX - b.x) * 152) / b.width,
              ((e.clientY - b.y) * 152) / b.height,
            )
          if (id) a.select(id, true)
        }}
      >
        <canvas width="304" height="304" ref={mapRef} />
      </button>
      <small>
        {a.settings.scale === 'relative' ? tr('Linear', 'Linear') : tr('Comprimido', 'Compressed')} · △{' '}
        {tr('câmera', 'camera')}
      </small>
      <button type="button" className="text-link" onClick={() => a.preset('top')}>
        {tr('Vista superior', 'Top view')}
      </button>
    </aside>
  )
}

function OrbitProgress() {
  const c = useLive()
  if (!c.orbit && !c.boundary && (c.rate < DAY || c.paused)) return null
  const compact = !!(a.inspector || a.ruler) && matchMedia('(max-width:650px), (max-height:550px)').matches
  const { tr, n } = a.l
  return (
    <div
      className="speed-notice glass"
      data-cover={compact ? (innerWidth <= 650 && innerHeight >= 500 ? 'top' : 'bottom') : ''}
    >
      {c.orbit ? (
        <>
          {tr('Uma órbita', 'One orbit')} ·{' '}
          {n((100 * (c.time - c.orbit.from)) / (c.orbit.to - c.orbit.from), 0)}%{' '}
          <Icon
            icon={X}
            size={15}
            label={tr('Cancelar observação', 'Cancel observation')}
            onClick={() => {
              c.cancelOrbit()
              c.paused = true
              a.update()
            }}
          />
        </>
      ) : c.boundary ? (
        tr('Limite do modelo · pausado', 'Model limit · paused')
      ) : (
        <button type="button" onClick={() => a.open('model')}>
          {tr('Alta velocidade · rotação pode parecer invertida', 'High speed · spin may appear reversed')}
        </button>
      )}
    </div>
  )
}
function keys(e: KeyboardEvent) {
  if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return
  const owned = e.target as HTMLElement
  const typing = owned?.matches('input,select,textarea,[contenteditable=true]')
  if (e.key === 'Escape') {
    if (a.stopped || e.repeat) return
    e.preventDefault()
    if (
      owned === a.engine?.overlay &&
      !a.pop &&
      !a.tour &&
      !a.inspector &&
      !a.clean &&
      !a.photo &&
      !a.ruler &&
      !a.lesson &&
      !a.navigator &&
      !a.welcome &&
      !a.clock.orbit
    ) {
      owned.blur()
      return
    }
    a.escape()
    return
  }
  if (typing || a.stopped || a.capture.shot) return
  if (owned === a.engine?.overlay) {
    const controls: Record<string, string> = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowDown: 'down',
      ArrowUp: 'up',
      '+': 'in',
      '=': 'in',
      '-': 'out',
    }
    if (controls[e.key]) {
      e.preventDefault()
      a.engine.control(controls[e.key], e.shiftKey ? -1 : 1)
      return
    }
  }
  if (e.repeat || (e.key === ' ' && owned?.closest('button,summary,a'))) return
  const actions = {
    ' ': 'play',
    r: 'resetView',
    l: 'labels',
    o: 'orbits',
    '/': 'search',
    f: 'focus',
    g: 'follow',
    c: 'compare',
    p: 'photo',
    h: 'clean',
    '?': 'help',
    m: 'mute',
  } as const
  const command = actions[e.key.toLowerCase() as keyof typeof actions]
  if (!command || (a.photo && !['photo', 'labels', 'orbits'].includes(command))) return
  e.preventDefault()
  a.run(command)
}
function Recovery() {
  const { tr } = a.l,
    e = a.engine
  if (!e?.ready && !e?.lost && !e?.fallback)
    return (
      <div className="load-panel">
        <Loader size={18} />
        {tr('Preparando a cena', 'Preparing scene')}
      </div>
    )
  if (!e) return null
  if (e.lost || e.fallback || e.failed)
    return (
      <aside className="recover panel">
        <span>
          {e.lost
            ? tr(
                'Conexão gráfica interrompida. Aguardando restauração.',
                'Graphics context lost. Waiting for recovery.',
              )
            : e.fallback
              ? tr(
                  '3D indisponível. Diagrama interativo em uso.',
                  '3D unavailable. Showing an interactive diagram.',
                )
              : tr(
                  'Alguns mapas falharam. Ilustrações de reserva em uso.',
                  'Some maps failed. Fallback illustrations in use.',
                )}
        </span>
        <Button icon={RefreshCw} onClick={() => e.retry()}>
          {tr('Tentar novamente', 'Retry')}
        </Button>
      </aside>
    )
  if (e.refining) return <small className="refining">{tr('Refinando detalhes…', 'Refining details…')}</small>
  return null
}
function App() {
  const s = useApp(),
    { tr } = s.l
  const gl = useRef<HTMLCanvasElement>(null),
    hud = useRef<HTMLCanvasElement>(null),
    map = useRef<HTMLCanvasElement>(null)
  useEffect(() => prepareOffline(s.update), [])
  useLayoutEffect(() => s.mount(gl.current!, hud.current!, map.current!), [])
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (a.pop && !(e.target as HTMLElement).closest('[data-pop],dialog')) a.togglePopup(null)
    }
    const feedback = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('button')) s.voice.click(s.prefs)
    }
    window.addEventListener('keydown', keys)
    document.addEventListener('pointerdown', close)
    document.addEventListener('click', feedback)
    return () => {
      window.removeEventListener('keydown', keys)
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('click', feedback)
    }
  }, [])
  const panel = s.inspector || s.ruler
  const p = s.prefs
  return (
    <main
      className={[
        'observatory',
        p.large ? 'large' : '',
        p.contrast ? 'contrast' : '',
        s.reduce ? 'reduced' : '',
        p.simple ? 'simple' : '',
        panel ? 'panel-right' : '',
        s.expanded ? 'sheet-expanded' : '',
        s.navigator ? 'nav-open' : '',
        s.tour ? 'touring' : '',
        s.lesson ? 'has-lesson' : '',
        s.pop ? 'popping' : '',
        s.welcome ? 'intro' : '',
      ].join(' ')}
      style={{ '--opacity': p.opacity } as CSSProperties}
    >
      <canvas ref={gl} className="scene" aria-hidden />
      <canvas
        ref={hud}
        className="scene interaction"
        tabIndex={0}
        role="region"
        aria-label={tr(
          'Cena do Sistema Solar. Setas para girar, Shift e setas para deslocar, mais e menos para zoom. Tab para os controles.',
          'Solar System scene. Arrow keys orbit, Shift and arrows pan, plus and minus zoom. Tab for controls.',
        )}
      />
      <div className="vignette" aria-hidden />
      {!s.clean && !s.photo && (
        <>
          <Header />
          <PlanetsRail />
          <SceneStatus />
          <SceneControls />
          <Corners />
          <Navigator />
          {s.inspector && s.selected && <Inspector key={s.selected} />}
          {s.welcome && !s.navigator && !panel && !s.pop && !s.tool && <Welcome />}
          <ClockDock />
          <OrbitProgress />
          <ScaleHint />
          <PopupLayer />
          {['speed', 'time'].includes(s.pop || '') && <TimePanel key={s.pop} />}
        </>
      )}
      <MapPanel mapRef={map} />
      {s.clean && (
        <Button className="restore-ui panel" icon={Eye} onClick={() => s.run('clean')}>
          {tr('Mostrar controles', 'Show controls')}
        </Button>
      )}
      {!s.clean && <SpecialModes />}
      <Recovery />
      <ToolLayer />
      <Dialogs />
      {s.notice && !s.stopped && (
        <div className="toast" role="status">
          {s.notice}
        </div>
      )}
      <div aria-live="polite" className="sr">
        {s.announcement}
      </div>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
