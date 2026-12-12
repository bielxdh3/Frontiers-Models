import { major, byId as B } from './catalog'
import { S } from './store'
import { ic, btn, button, bt, tr, num, rateDesc, date, name, scaleText, thumb, close } from './ui'
const quick = (a, t, i, cl = '') => btn(a, t, i, '', 'icon ' + cl)
const popup = (key, t, i, cl = '') => btn('open', t, i, '', 'icon ' + cl, key)
export const modes = {
  overview: 'Visão geral|Overview',
  focus: 'Foco|Focus',
  follow: 'Seguindo|Following',
  free: 'Livre|Free',
  local: 'Sistema local|Local system',
}
export function chrome() {
  const { p, view: v, clock: c } = S
  if (S.clean)
    return (
      '<div class="restore glass">' +
      quick('clean', 'Mostrar interface · H|Show controls · H', 'Eye') +
      '</div>'
    )
  if (S.photo) return ''
  const title = tr('Observatório|Observatory')
  return `<header>
 <button class="brand" data-act="reset" title="${tr('Visão geral · R|Overview · R')}"><img src="/mark.svg" alt=""><span>${title}<small>${tr('do sistema solar|Solar System')}</small></span></button>
 <nav class="glass">${button('explore', 'Explorar|Explore', 'Compass', 'on')}${bt('learn', 'Aprender|Learn', 'BookOpen')}${bt('tools', 'Ferramentas|Tools', 'Shapes')}</nav>
 <div class="actions">${btn('open', 'Buscar astro · /|Search bodies · /', 'Search', '<span>' + tr('Buscar astro|Find body') + '</span><kbd>/</kbd>', 'search glass', 'catalog')}${quick('photo', 'Modo foto · P|Photo mode · P', 'Camera', 'glass')}${popup('settings', 'Configurações|Settings', 'Settings2', 'glass')}</div>
 </header>
 <aside class="navigator glass ${S.nav ? 'expanded' : ''}">${
   S.nav
     ? `<div class="navtitle">${tr('Sistema Solar|Solar System')}${quick('nav', 'Recolher lista|Collapse list', 'PanelLeftClose')}</div>
 <div class="navlist">${major.map((id) => btn('select', name(id), '', thumb(id, 24) + '<span>' + name(id) + '</span>' + (S.db.fav.includes(id) ? ic('Star') : ''), S.selected === id && S.panel === 'inspect' ? 'active' : '', id)).join('')}</div>
 ${button('open', 'Catálogo completo|Full catalog', 'LayoutGrid', 'all', 'catalog')}`
     : quick('nav', 'Navegar por astros|Browse bodies', 'PanelLeftOpen')
 }</aside>
 <div class="rail ${S.panel ? 'hasPanel' : ''}"><div class="glass">
 ${popup('layers', 'Camadas|Layers', 'Layers3')}${popup('camera', 'Câmera e vistas|Camera and views', 'Orbit')}${quick('clean', 'Ocultar interface · H|Hide controls · H', 'Scan')}${quick('fullscreen', 'Tela cheia|Fullscreen', 'Maximize')}</div>
 <div class="glass">${quick('in', 'Aproximar|Zoom in', 'Plus')}${quick('reset', 'Visão geral · R|Overview · R', 'ScanLine')}${quick('out', 'Afastar|Zoom out', 'Minus')}</div></div>
 ${S.welcome && !S.panel && !S.tour ? `<section class="welcome glass"><div class="weltext">${ic('Sparkles')}<strong>${tr('Boas-vindas ao Observatório|Welcome to the Observatory')}</strong>${quick('dismiss', 'Dispensar|Dismiss', 'X')}</div><div class="welactions">${button('startTour', 'Iniciar tour|Start tour', 'Route', 'primary', '0')}${button('dismiss', 'Explorar livremente|Explore freely', '', 'soft')}${bt('help', 'Controles|Controls', 'Gamepad2')}</div></section>` : ''}
 <div class="orientation">
 <button id="locator" title="${tr('Mapa superior na escala da cena. Clique para focar.|Top view at scene scale. Click to focus.')}"><canvas id="map" width="200" height="200"></canvas></button>
 ${btn('open', 'Referencial e câmera|Frame and camera', '', `<b>${tr(modes[v.mode])}${v.mode === 'overview' || v.mode === 'free' ? '' : ' · ' + name(v.target)}</b><small>${tr('Ref. |Frame ')}${name(v.mode === 'local' ? v.target : 'sun')} · ≈ ${tr('Modelo|Model')}</small>`, 'status', 'camera')}
 </div>
 <footer class="glass timebar">
 ${btn('open', 'Calendário UTC|UTC calendar', 'CalendarDays', '<span><b id="date">' + date(c.t) + '</b><small id="utc">' + new Date(c.t).toISOString().slice(11, 19) + ' UTC</small></span>', 'info calendar', 'calendar')}
 <i></i><div class="playback">
 ${quick('reverse', 'Inverter direção|Reverse direction', 'Undo2', c.dir < 0 ? 'on' : '')}
 ${quick('previous', 'Recuar um passo|Step back', 'SkipBack', 'step')}
 ${quick('play', c.playing ? 'Pausar · Espaço|Pause · Space' : 'Reproduzir · Espaço|Play · Space', c.playing ? 'Pause' : 'Play', 'play')}
 ${quick('next', 'Avançar um passo|Step forward', 'SkipForward', 'step')}
 </div>
 ${btn('open', 'Velocidade e passos|Speed and steps', '', '<span><b>' + (c.dir < 0 ? '−' : '') + num(c.rate) + '× ' + ic('ChevronDown') + '</b><small>' + (c.playing ? rateDesc() : tr('Pausado|Paused')) + '</small></span>', 'info speed', 'speed')}
 <i></i>${btn('open', scaleText(), 'Scaling', '<span><small>' + tr('Escala|Scale') + '</small><b>' + tr(p.relative ? 'Relativa|Relative' : 'Exploração|Exploration') + ' ' + ic('ChevronDown') + '</b></span>', 'info scale', 'scale')}
 </footer>
 <div class="corner">${S.audio ? quick('mute', 'Silenciar|Mute', 'Volume2', 'glass') : ''}${popup('help', 'Ajuda e atalhos|Help and shortcuts', 'CircleHelp', 'glass')}</div>
 ${S.failed || S.lost ? '<div class="warning glass">' + tr(S.failed ? '3D indisponível · diagrama simplificado|3D unavailable · simplified diagram' : 'Gráficos interrompidos · restaurando|Graphics interrupted · recovering') + '</div>' : ''}
 `
}
