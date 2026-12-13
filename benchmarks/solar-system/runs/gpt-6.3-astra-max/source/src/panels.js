import { S } from './store'
import { byId as B, major, bodies, catalog, types, links } from './catalog'
import { AU, DAY } from './elements'
import { length, orbit, measure, clamp } from './model'
import {
  $,
  tr,
  esc,
  norm,
  ic,
  btn,
  button,
  field,
  toggle,
  range,
  thumb,
  num,
  au,
  dist,
  period,
  date,
  choices,
  type,
  link,
  row,
  tabs,
  note,
  bt,
  H,
  rates,
  rateDesc,
  name,
} from './ui'
export const titles = {
  motion: ['Movimento retrógrado|Retrograde motion', 'Orbit'],
  inspect: ['Detalhes|Inspector', 'ScanEye'],
  hits: ['Escolha um astro|Choose a body', 'Orbit'],
  catalog: ['Catálogo celeste|Celestial catalog', 'Search'],
  help: ['Controles e ajuda|Controls and help', 'CircleHelp'],
  camera: ['Câmera e referencial|Camera and frame', 'Orbit'],
  settings: ['Configurações|Settings', 'Settings2'],
  layers: ['Camadas|Layers', 'Layers3'],
  calendar: ['Data e hora|Date and time', 'CalendarDays'],
  speed: ['Controle do tempo|Time control', 'Timer'],
  scale: ['Escala da cena|Scene scale', 'Scaling'],
  tools: ['Ferramentas|Tools', 'Shapes'],
  learn: ['Aprender|Learn', 'BookOpen'],
  compare: ['Comparar astros|Compare bodies', 'Columns2'],
  measure: ['Régua de distância|Distance ruler', 'Ruler'],
  lab: ['Laboratório de escala|Scale laboratory', 'Scaling'],
  seasons: ['Estações e luz|Seasons and daylight', 'Sun'],
  orbit: ['Gravidade e órbitas|Gravity and orbits', 'Orbit'],
  phase: ['Fases e eclipses|Phases and eclipses', 'Moon'],
  beyond: ['Além de Netuno|Beyond Neptune', 'Telescope'],
  missions: ['Missões espaciais|Space missions', 'Rocket'],
  activities: ['Desafios|Challenges', 'Target'],
  glossary: ['Enciclopédia|Encyclopedia', 'BookOpen'],
  tours: ['Tours guiados|Guided tours', 'Route'],
  album: ['Meu observatório|My observatory', 'Notebook'],
  edit: ['Salvar registro|Save entry', 'Pencil'],
  import: ['Importar dados|Import data', 'Upload'],
  photoResult: ['Fotografia|Photograph', 'Camera'],
  share: ['Compartilhar cena|Share scene', 'Share2'],
  confirm: ['Confirmar exclusão|Confirm deletion', 'Trash2'],
  finish: ['Tour concluído|Tour complete', 'Flag'],
  prediction: ['Sua previsão|Your prediction', 'Lightbulb'],
  exercise: ['Atividade|Activity', 'Target'],
}
export function menu(ids) {
  return '<div class="tools">' + ids.map((id) => bt(id, ...titles[id], 'soft')).join('') + '</div>'
}
const actions = {
  focusSaturn: 'Focar Saturno|Focus Saturn',
  play: 'Reproduzir ou pausar|Play or pause',
  compare: 'Comparar|Compare',
  labels: 'Alternar nomes|Toggle labels',
  startTour: 'Grande tour|Grand tour',
  reset: 'Visão geral|Overview',
  photo: 'Fotografar|Take photo',
  clean: 'Ocultar interface|Hide interface',
}
export function result(b) {
  return btn(
    'select',
    name(b.id),
    '',
    thumb(b.id) +
      '<span>' +
      name(b.id) +
      (S.db.visited.includes(b.id) ? ' ✓' : '') +
      '<small>' +
      type(b) +
      (b.type === 'reference' ? tr(' · Ler| · Read') : b.r ? tr(' · Simulado| · Modeled') : '') +
      '</small></span>' +
      ic(S.db.fav.includes(b.id) ? 'Star' : 'ChevronRight'),
    'result',
    b.id,
  )
}
export function results() {
  let q = norm(S.query),
    f = S.filter,
    html = ''
  const list = f === 'recent' ? S.db.recent.map((x) => B[x]) : catalog
  for (let type of f === 'recent' ? ['recent'] : Object.keys(types)) {
    const found = list.filter(
      (b) =>
        (type === 'recent' || b.type === type) &&
        (f === 'all' || f === type || (f === 'fav' && S.db.fav.includes(b.id))) &&
        norm([b.name, b.id, b.aliases].join(' ')).includes(q),
    )
    if (found.length) html += H(types[type] || 'Recentes|Recent') + found.map(result).join('')
  }
  if (f === 'all' || f === 'actions') {
    const commands = Object.entries(actions)
      .filter(([k, t]) => norm(t).includes(q))
      .map(([a, t]) => button(a, t, 'Command', 'start block', '0'))
      .join('')
    if (commands) html += H('Comandos|Commands') + commands
  }
  return (
    html ||
    note('Nenhum resultado. Tente outro nome.|No results. Try another name.') +
      button('clearQuery', 'Limpar filtros|Clear filters', 'X', 'soft')
  )
}
export function dataRows(b) {
  const parent = b.parent ? name(b.parent) : name('sun')
  const o = orbit(b, S.clock.t)
  const solar =
    b.spin && b.period && (!b.parent || b.id === 'moon')
      ? 1 / Math.abs((b.tilt > 90 ? -1 : 1) / b.spin - 1 / (b.parent ? B.earth.period : b.period))
      : null
  const values = [
    ['Diâmetro médio|Mean diameter', dist(b.d, 1)],
    ['Massa|Mass', b.mass ? num(b.mass) + ' kg' : tr('Indisponível|Unavailable')],
    ['Gravidade GM/r²|Gravity GM/r²', b.g ? num(b.g, 4) + ' m/s²' : '—'],
    ['Densidade|Density', b.density ? num(b.density, 3) + ' g/cm³' : '—'],
    ['Rotação sideral|Sidereal rotation', period(b.spin)],
    ...(b.period
      ? [
          ['Período orbital|Orbital period', period(b.period)],
          ['Dia solar|Solar day', period(solar)],
          ['Semieixo maior|Semi-major axis', dist(o.a)],
          ['Excentricidade|Eccentricity', num(o.e, 5)],
          ['Inclinação orbital|Orbital inclination', num(o.i, 3) + '°'],
        ]
      : []),
    ['Inclinação do eixo|Axial tilt', b.tilt != null ? num(b.tilt) + '°' : '—'],
    [
      b.giant
        ? 'Nuvens · média|Clouds · mean'
        : b.id === 'sun'
          ? 'Fotosfera|Photosphere'
          : 'Temperatura média|Mean temperature',
      b.temp != null ? num(b.temp) + ' °C · ' + num(b.temp + 273.15, 1) + ' K' : '—',
    ],
  ]
  return (
    values.map((a) => row(...a)).join('') +
    (b.count != null
      ? row('Luas conhecidas|Known moons', b.count) + row('Luas exibidas|Displayed moons', b.children.length)
      : '') +
    note(
      '≈ 12/12/2026 · — dado indisponível ou sem definição no modelo. Gravidade sem rotação no raio ' +
        (b.eq ? 'equatorial' : 'médio') +
        (b.giant ? ' (nível de 1 bar).' : '.') +
        '|≈ 2026-12-12 · — unavailable or undefined in the model. Nonrotating gravity at the ' +
        (b.eq ? 'equatorial' : 'mean') +
        ' radius' +
        (b.giant ? ' (1 bar level).' : '.'),
    ) +
    (b.parent
      ? note(
          'Rotação síncrona idealizada. Inclinação em relação ao plano local, exceto a Lua (eclíptica).|Ideal synchronous spin. Inclination relative to the local plane, except the Moon (ecliptic).',
        )
      : '') +
    (b.period
      ? H('Agora no modelo|Model instant') +
        row(tr('Distância a |Distance to ') + parent, '<span id="radius"></span>') +
        (b.parent ? row('Até o Sol|To the Sun', '<span id="solarDistance"></span>') : '') +
        row('Fase média|Mean phase', '<span id="anomaly"></span>')
      : '') +
    bt('glossary', 'Consultar termos|Look up terms', 'BookOpen')
  )
}
function inspector() {
  const b = B[S.selected],
    id = b.id,
    tab = S.tab,
    fav = S.db.fav.includes(id)
  const contents = {
    intro: 'Resumo|Overview',
    ...(b.r ? { data: 'Dados|Data' } : {}),
    ...(b.children.length || b.parent ? { moons: 'Sistema|System' } : {}),
    sources: 'Fontes|Sources',
  }
  let html = `<div class="inspectorHead">${thumb(id, 49)}<div><small>${type(b)}</small><h2>${name(id)}</h2></div>${btn('fav', fav ? 'Remover favorito|Remove favorite' : 'Favoritar|Favorite', 'Star', '', 'icon right ' + (fav ? 'on' : ''), id, 'aria-pressed="' + fav + '"')}</div>`
  if (b.r)
    html +=
      '<div class="split">' +
      button('focus', 'Focar|Focus', 'Focus', 'primary') +
      button(
        'follow',
        'Seguir|Follow',
        'LocateFixed',
        'soft' + (S.view.mode === 'follow' && S.view.target === id ? ' on' : ''),
      ) +
      '</div>'
  html += tabs('tab', contents, tab)
  if (tab === 'data') return html + dataRows(b)
  if (tab === 'moons')
    return (
      html +
      button('local', 'Ver sistema|View system', 'Orbit', 'primary block') +
      (b.parent
        ? H('Corpo central|Parent') + result(B[b.parent])
        : row('Luas exibidas|Displayed moons', b.children.length) +
          row('Conhecidas · 12/12/2026|Known · 2026-12-12', b.count)) +
      B[b.parent || id].children.map((x) => result(B[x])).join('') +
      toggle('lock', 'Face voltada ao planeta|Parent-facing side') +
      note(
        'Marca na lua selecionada e direção do planeta. Rotação sincronizada ideal, sem libração.|Mark on selected moon and planet direction. Ideal locking without libration.',
      )
    )
  if (tab === 'sources')
    return (
      html +
      note('Consulta em 12/12/2026. Valores arredondados.|Retrieved Dec 12, 2026. Rounded values.') +
      (S.missingMaps?.some((k) => k.split('-')[0] === id)
        ? note(
            'Mapa ausente ou incompleto. Material alternativo ativo.|Missing map or incomplete detail. Alternate material active.',
          )
        : '') +
      link(b.url, 'NASA · ' + name(id)) +
      '<br>' +
      [
        ...(b.parent ? ['sat', 'satOrbit'] : b.el ? ['small'] : b.r ? ['planets', 'elements', 'facts'] : []),
        ...(b.count != null ? ['moons'] : []),
        'constants',
      ]
        .map((k) =>
          link(
            links[k],
            {
              sat: 'JPL · GM / R',
              satOrbit: 'JPL · Órbitas locais|JPL · Local orbits',
              small: 'JPL · SBDB',
              planets: 'JPL · Parâmetros|JPL · Parameters',
              elements: 'JPL · J2000',
              facts: 'NASA · Fact Sheet',
              moons: 'JPL · Satélites|JPL · Satellites',
              constants: 'JPL · Constantes|JPL · Constants',
            }[k],
          ),
        )
        .join('<br>') +
      note(
        b.map
          ? 'Textura adaptada, cor ilustrativa. Nuvens, manchas e rotação não mostram o clima ou a longitude em tempo real.|Adapted map, illustrative colour. Clouds, storms and spin do not show live weather or longitude.'
          : 'Representação procedural ilustrativa. Posições de pequenos corpos e satélites são didáticas.|Illustrative procedural rendering. Small body and satellite positions are educational.',
      ) +
      (b.map ? link(links.images, 'Solar System Scope') + ' ' + link(links.cc, 'CC BY 4.0') : '') +
      link('/assets.json', 'Créditos visuais|Visual credits') +
      bt('glossary', 'Sobre o modelo|About the model', 'Info')
    )
  html += '<p>' + tr(b.story) + '</p>'
  if (b.type === 'dwarf')
    html += note(
      'Um planeta anão orbita o Sol, tem forma aproximadamente arredondada e compartilha a vizinhança orbital com outros objetos.|A dwarf planet orbits the Sun, is roughly rounded and shares its orbital neighbourhood with other objects.',
    )
  if (!b.r)
    return (
      html +
      (id === 'belt'
        ? [result(B.ceres), result(B.vesta)].join('')
        : bt('beyond', 'Explorar distâncias|Explore distances', 'Telescope', 'primary'))
    )
  html +=
    row('Diâmetro médio|Mean diameter', dist(b.d, 1)) +
    row(b.period ? 'Órbita|Orbit' : 'Rotação equatorial|Equatorial spin', period(b.period || b.spin))
  if (b.period) html += row(tr('Agora até |Now to ') + name(b.parent || 'sun'), '<span id="radius"></span>')
  if (id === 'comet') html += row('Atividade ilustrativa|Illustrative activity', '<span id="activity"></span>')
  if (b.children.length || b.parent)
    html += button(
      'local',
      b.parent ? 'Ver sistema|View system' : tr('Explorar luas|Explore moons') + ' (' + b.children.length + ')',
      'Orbit',
      'block soft',
    )
  return (
    html +
    '<div class="grid2 extra">' +
    button('compare', 'Comparar|Compare', 'Columns2') +
    button('measure', 'Medir|Measure', 'Ruler') +
    button('view', 'Salvar vista|Save view', 'Bookmark') +
    button('photo', 'Fotografar|Photo', 'Camera') +
    '</div>' +
    button('note', 'Nova observação|New observation', 'Pencil', 'block') +
    (S.tour ? button('resumeTour', 'Retomar tour|Resume tour', 'Play', 'soft block') : '')
  )
}
export const labelModes = {
  major: 'Principais|Major',
  all: 'Todos|All',
  system: 'Sistema local|Local system',
  selected: 'Seleção|Selected',
  favorites: 'Favoritos|Favorites',
  none: 'Nenhum|None',
}
export const orbitModes = {
  all: 'Todas|All',
  system: 'Sistema|System',
  selected: 'Seleção|Selected',
  none: 'Nenhuma|None',
}
export function page(id) {
  const p = S.p,
    b = B[S.selected],
    c = S.clock
  switch (id) {
    case 'inspect':
      return (
        (S.db.sequence != null
          ? button('checkTask', 'Verificar desafio|Check challenge', 'Target', 'primary block')
          : '') + inspector()
      )
    case 'catalog':
      return (
        '<input id="query" type="search" aria-label="' +
        tr('Buscar|Search') +
        '" autofocus class="block" placeholder="' +
        tr('Nome, lua ou comando…|Name, moon or command…') +
        ' " value="' +
        esc(S.query) +
        '">' +
        field(
          'filter',
          'Mostrar|Show',
          {
            all: 'Tudo|All',
            ...types,
            fav: 'Favoritos|Favorites',
            recent: 'Recentes|Recent',
            actions: 'Comandos|Commands',
          },
          S.filter,
        ) +
        '<div id="results">' +
        results() +
        '</div>'
      )
    case 'hits':
      return S.hits.map((x) => result(B[x])).join('')
    case 'tools':
      return (
        menu([
          'compare',
          'measure',
          'lab',
          'seasons',
          'phase',
          'orbit',
          'beyond',
          'album',
          'share',
          'layers',
          'camera',
          'calendar',
          'scale',
          'help',
          'motion',
        ]) + button('photo', 'Modo foto|Photo mode', 'Camera', 'block soft extra')
      )
    case 'camera':
      return (
        bt(
          'motion',
          'Vista da Terra · movimento retrógrado|Earth view · retrograde motion',
          'Globe',
          'soft block',
        ) +
        '<div class="grid2">' +
        [
          ['back', 'Anterior|Back', 'ArrowLeft'],
          ['forward', 'Avançar|Forward', 'ArrowRight'],
          ['reset', 'Visão geral|Overview', 'Orbit'],
          ['free', 'Câmera livre|Free camera', 'Move3d'],
          ['top', 'Eclíptica|Ecliptic', 'CircleDot'],
          ['low', 'Ângulo baixo|Low angle', 'Mountain'],
          ['polar', 'Polo|Pole', 'Axis3d'],
          ['equator', 'Equador|Equator', 'Globe'],
          ['pan', 'Deslocar|Pan', 'Hand'],
          ['clean', 'Sem interface|Hide controls', 'Scan'],
          ['fullscreen', 'Tela cheia|Fullscreen', 'Maximize'],
          ['view', 'Salvar vista|Save view', 'Bookmark'],
        ]
          .map(([a, t, i]) =>
            button(
              a,
              t,
              i,
              S.pan && a === 'pan' ? 'on' : 'soft',
              '',
              (a === 'back' && !S.back.length) ||
                (a === 'forward' && !S.forward.length) ||
                (!b.r && ['polar', 'equator'].includes(a))
                ? 'disabled'
                : '',
            ),
          )
          .join('') +
        '</div>' +
        H('Referencial local|Local frame') +
        '<div class="wrap">' +
        ['earth', 'jupiter', 'saturn', 'pluto'].map((k) => button('system', name(k), '', 'soft', k)).join('') +
        '</div>' +
        note(
          'O mapa olha do norte da eclíptica. +X à direita, +Y acima. Escala da cena. O triângulo indica a câmera. Seguir move a câmera e preserva as medidas heliocêntricas.|The map looks down from ecliptic north. +X right, +Y up. Scene scale. The triangle marks camera direction. Follow moves the camera and preserves heliocentric measurements.',
        )
      )
    case 'layers':
      return (
        field('labels', 'Nomes|Labels', labelModes) +
        range('density', 'Máximo de nomes|Label limit', 1, 36) +
        field('orbits', 'Órbitas|Orbits', orbitModes) +
        range('lineOpacity', 'Opacidade das órbitas|Orbit opacity', 10, 100, p.lineOpacity, 1, '%') +
        [
          'belt',
          'kuiper',
          'minor',
          'satellites',
          'rings',
          'trails',
          'axis',
          'lock',
          'velocity',
          'apsides',
          'plane',
          'grid',
          'ecliptic',
        ]
          .map(
            (k, i) =>
              toggle(
                k,
                [
                  'Asteroides · amostra|Asteroids · sample',
                  'Kuiper · amostra|Kuiper · sample',
                  'Planetas anões e menores|Dwarf and minor bodies',
                  'Luas da seleção|Selected moons',
                  'Anéis de Urano realçados|Enhanced Uranus rings',
                  'Rastro do astro selecionado|Selected body trail',
                  'Eixo de rotação|Spin axis',
                  'Face da lua voltada ao planeta|Parent-facing lunar side',
                  'Velocidade orbital · 4 px por km/s|Orbital velocity · 4 px per km/s',
                  'Periastro e apoastro|Periapsis and apoapsis',
                  'Plano orbital|Orbital plane',
                  'Grade|Grid',
                  'Eclíptica|Ecliptic',
                ][i],
              ) +
              (['grid', 'ecliptic'].includes(k) && p[k]
                ? range(k + 'Opacity', 'Opacidade|Opacity', 1, 100)
                : k === 'trails' && p[k]
                  ? range('duration', 'Janela · dias|Window · days', 1, 3650) +
                    button('clearTrail', 'Limpar rastro|Clear trail', 'Eraser')
                  : ''),
          )
          .join('') +
        note(
          'Linha azul = órbita. Dourado gradual = trajetória passada até uma volta. Pontos dos cinturões só aparecem na escala de exploração.|Blue line = orbit. Fading gold = past track up to one revolution. Belt samples only appear at exploration scale.',
        ) +
        button('resetLayers', 'Restaurar camadas|Reset layers', 'RotateCcw', 'soft')
      )
    case 'scale':
      return (
        tabs('relative', { 0: 'Exploração|Exploration', 1: 'Relativa|Relative' }, +p.relative) +
        note(
          p.relative
            ? 'Uma única escala para raios, anéis e distâncias. Quase todos os discos são subpixel. Os círculos são localizadores. Use Focar para ver o astro.|One scale for radii, rings and distances. Most disks are subpixel. Circles are locators. Use Focus to see a body.'
            : 'Raios ampliados por potência, distâncias solares comprimidas por logaritmo. Luas têm separação local pela raiz da distância. Anéis em raios do planeta. Medidas usam quilômetros físicos.|Radii enlarged by power laws, solar distances compressed logarithmically. Local moon spacing varies with the square root of distance. Rings use planetary radii. Measurements use physical kilometres.',
        ) +
        '<div class="wrap">' +
        (b.r ? button('focus', tr('Focar |Focus ') + name(b.id), 'Focus', 'primary') : '') +
        bt('lab', ...titles.lab, 'soft') +
        '</div>'
      )
    case 'speed':
      return (
        H(
          (c.playing ? '' : tr('Pausado · |Paused · ')) +
            (c.dir < 0 ? '−' : '') +
            num(c.rate) +
            '× · ' +
            rateDesc(),
        ) +
        '<div class="grid3">' +
        Object.entries(rates)
          .map(([k, t]) =>
            button('rate', Number(k) <= 1000 ? num(+k) + '×' : t, '', c.rate == k ? 'on' : 'soft', k),
          )
          .join('') +
        '</div>' +
        range('log', 'Velocidade log₁₀|Log₁₀ speed', -2, 7.49968, Math.log10(c.rate), 0.01) +
        '<div class="row"><input id="custom" aria-label="' +
        tr('Taxa com sinal|Signed rate') +
        '" value="' +
        c.dir * c.rate +
        '">' +
        button('custom', 'Aplicar|Apply', '', 'primary') +
        '</div><div class="error" role="alert"></div>' +
        note(
          '±0,01 a 31.557.600× · 0 pausa. Uma semana = 7 dias. Amostragem rápida pode inverter o giro aparente.|±0.01 to 31,557,600× · 0 pauses. A week = 7 days. Fast sampling can reverse apparent spin.',
        ) +
        field(
          'step',
          'Passo|Step',
          {
            60: '1 min',
            3600: '1 h',
            86400: '1 d',
            604800: '7 d',
            ...(b.spin ? { [b.spin * DAY]: 'Rotação|Rotation' } : {}),
            ...(b.period ? { [b.period * DAY]: 'Órbita|Orbit' } : {}),
          },
          S.step,
        ) +
        '<div class="wrap">' +
        button('previous', 'Recuar|Step back', 'SkipBack') +
        button('next', 'Avançar|Step forward', 'SkipForward') +
        button('reverse', c.dir < 0 ? 'Reverso|Reverse' : 'Direto|Forward', 'Undo2') +
        '</div>' +
        (b.period
          ? button('complete', 'Observar uma órbita|Watch one orbit', 'Orbit', 'soft block') +
            note(
              'Todos os astros avançam juntos, até o limite de datas.|All bodies move together, up to the date limit.',
            )
          : '') +
        button('simReset', 'Reiniciar simulação|Reset simulation', 'RotateCcw') +
        bt('calendar', 'Calendário|Calendar', 'CalendarDays')
      )
    case 'calendar':
      return (
        H('<span id="instant">' + date(c.t, true) + '</span> UTC') +
        note('1800–2050 · UTC · ajustar a data pausa o tempo|1800–2050 · UTC · changing the date pauses time') +
        '<div class="wrap"><input id="when" type="datetime-local" aria-label="UTC" step="1" min="1800-01-01T00:00:00" max="2050-12-31T23:59:59" value="' +
        new Date(c.t).toISOString().slice(0, 19) +
        '">' +
        button('when', 'Ir|Go', '', 'primary') +
        button('now', 'Agora|Now', 'Clock') +
        '</div><div class="error" role="alert"></div>' +
        field(
          'span',
          'Janela ±|Window ±',
          {
            1: '1 d',
            30: '30 d',
            365: '365 d',
            3652: '10 ' + tr('anos|years'),
            36525: '100 ' + tr('anos|years'),
          },
          S.span,
        ) +
        range('scrub', 'Linha do tempo|Timeline', -1000, 1000, 0) +
        '<small class="between"><span>' +
        date(Math.max(Date.UTC(1800, 0, 1), S.anchor - S.span * 86400000)) +
        '</span><span>' +
        date(Math.min(Date.UTC(2051, 0, 1) - 1, S.anchor + S.span * 86400000)) +
        '</span></small>' +
        H('Marcadores|Bookmarks') +
        '<div class="wrap">' +
        button('bookmark', 'Marcar|Bookmark', 'Bookmark', 'soft') +
        button('prevMark', 'Anterior|Previous', 'ChevronLeft') +
        button('nextMark', 'Próximo|Next', 'ChevronRight') +
        '</div>' +
        button('simReset', 'Reiniciar simulação|Reset simulation', 'RotateCcw') +
        H('Eventos|Events') +
        button('historical', 'Apollo 11 · Histórico|Apollo 11 · Historical', 'Rocket', 'block start') +
        button(
          'periEvent',
          'Periélio da Terra · Aproximação|Earth perihelion · Approximation',
          'Sun',
          'block start',
        ) +
        bt('phase', 'Eclipse · Esquema|Eclipse · Schematic', 'Moon', 'block start')
      )
    case 'settings':
      return settingsPanel()
    case 'help':
      return help()
  }
}

export function live() {
  const b = B[S.selected],
    s = S.state?.[b.id],
    c = S.clock
  function set(id, v) {
    const el = document.getElementById(id)
    if (el) el.textContent = v
  }
  if (s) {
    if ($('#radius')) set('radius', dist(length(s.local)))
    if ($('#solarDistance')) set('solarDistance', dist(length(s.p)))
    if (s.o && $('#anomaly')) set('anomaly', num(((((s.o.m * 180) / Math.PI) % 360) + 360) % 360) + '°')
    if ($('#activity')) set('activity', num(100 * Math.min(1, (AU / length(s.p)) ** 2)) + '%')
  }
  if ($('#instant')) set('instant', date(c.t, true))
  if ($('#fps')) set('fps', num(S.fps, 0) + ' fps · ' + $('#space').width + ' × ' + $('#space').height)
}

function settingsPanel() {
  return (
    field('lang', 'Idioma|Language', { 'pt-BR': 'Português (Brasil)', en: 'English' }) +
    field('units', 'Distâncias|Distances', { km: 'km', mi: 'mi' }) +
    toggle('iso', 'Data ISO · UTC|ISO date · UTC') +
    H('Perfis visuais|Visual presets') +
    '<div class="grid2">' +
    ['Cinema|Cinema', 'Sala de aula|Classroom', 'Estudo|Study', 'Economia|Low power']
      .map((t, i) => button('profile', t, '', 'soft', i))
      .join('') +
    '</div>' +
    field('quality', 'Qualidade|Quality', {
      auto: 'Adaptativa|Adaptive',
      low: 'Baixa|Low',
      high: 'Alta|High',
    }) +
    toggle('enhance', 'Realçado|Enhanced') +
    note(
      'Desative para o modo natural. Ambos usam cor interpretada. O realce ilumina o lado escuro. Estrelas são ilustrativas.|Turn off for Natural. Both use interpreted colour. Enhancement lights the night side. Stars are illustrative.',
    ) +
    range('exposure', 'Exposição|Exposure', 25, 200, S.p.exposure, 1, '%') +
    range('background', 'Fundo · 0 para limpar|Background · 0 for clean', 0, 100, S.p.background, 1, '%') +
    range('opacity', 'Opacidade dos painéis|Panel opacity', 70, 100, S.p.opacity, 1, '%') +
    toggle('large', 'Texto maior|Large type') +
    toggle('reduced', 'Reduzir movimento|Reduce motion') +
    toggle('contrast', 'Alto contraste|High contrast') +
    H('Áudio opcional|Optional audio') +
    toggle('ambience', 'Ambiente artístico|Artistic ambience') +
    toggle('feedback', 'Sons dos controles|Control sounds') +
    ('speechSynthesis' in window
      ? toggle('narrate', 'Narrar tours|Narrate tours')
      : note('Narração indisponível. Os tours incluem texto.|Narration unavailable. Tours include text.')) +
    button('sound', S.audio ? 'Silenciar|Mute' : 'Ativar áudio|Enable audio', 'Volume2', 'soft') +
    H('Diagnóstico|Diagnostics') +
    note('<span id="fps">…</span>') +
    (S.canCache
      ? S.cache === 'ready'
        ? note(
            'Cópia local pronta. Reabra nesta origem para usar offline.|Local copy ready. Reopen this origin to use offline.',
          )
        : S.cache === 'loading'
          ? note('Armazenando recursos locais…|Caching local resources…')
          : button(
              'offline',
              S.cache === 'failed'
                ? 'Falha ao armazenar · tentar novamente|Cache failed · retry'
                : 'Preparar uso offline|Prepare offline use',
              'Download',
              'soft',
            )
      : note(
          'Uso offline indisponível nesta prévia. A sessão carregada segue disponível.|Offline storage unavailable here. Loaded session remains usable.',
        )) +
    button('retry', 'Tentar mapas novamente|Retry maps', 'RefreshCw') +
    button(
      'visualReset',
      'Restaurar preferências visuais|Reset visual preferences',
      'RotateCcw',
      'soft block',
    ) +
    bt('album', 'Dados locais|Local data', 'HardDrive') +
    bt('help', 'Ajuda|Help', 'CircleHelp')
  )
}
function help() {
  const touch = matchMedia('(pointer:coarse)').matches
  return (
    H('Exploração|Exploration') +
    note(
      touch
        ? 'Arraste para girar. Aproxime com dois dedos. Toque para selecionar e use Focar. Desloque com dois dedos.|Drag to orbit. Pinch to zoom. Tap to select and use Focus. Pan with two fingers.'
        : 'Arraste para girar e use a roda para aproximar. Clique para inspecionar. Clique outra vez para focar. Shift + arrastar desloca a câmera.|Drag to orbit and scroll to zoom. Click to inspect. Click again to focus. Shift + drag pans the camera.',
    ) +
    note(
      'Com foco na cena, use setas, Shift + setas, + e −. Tab sai da cena. A moldura restaura a vista geral.|With scene focus, use arrows, Shift + arrows, + and −. Tab leaves the scene. The frame resets the view.',
    ) +
    Object.entries({
      '/': 'Busca e comandos|Search and commands',
      Space: 'Pausar ou retomar|Play or pause',
      R: 'Restaurar vista|Reset view',
      O: 'Órbitas|Orbits',
      L: 'Nomes|Labels',
      F: 'Focar|Focus',
      T: 'Seguir|Follow',
      C: 'Comparar|Compare',
      P: 'Foto|Photo',
      H: 'Interface|Interface',
      Esc: 'Voltar ou fechar|Back or close',
    })
      .map(([k, t]) => row(t, '<kbd>' + k + '</kbd>'))
      .join('') +
    '<details><summary>' +
    tr('Descobertas|Discoveries') +
    ' · ' +
    S.db.discover.length +
    '/5</summary>' +
    Object.entries({
      visit: 'Visite um planeta|Visit a planet',
      moon: 'Siga uma lua|Follow a moon',
      reverse: 'Inverta o tempo|Reverse time',
      compare: 'Compare dois astros|Compare two bodies',
      scale: 'Investigue a escala|Inspect scale',
    })
      .map(([k, t]) => row(t, S.db.discover.includes(k) ? '✓' : '○'))
      .join('') +
    '</details>' +
    button('tutorial', 'Reiniciar tutorial|Restart tutorial', 'RotateCcw') +
    bt('glossary', 'Sobre o modelo|About the model', 'Info')
  )
}
