import { S, snapshot } from './store'
import { byId as B, bodies, major, links } from './catalog'
import { AU, C, DAY, MIN, MAX } from './elements'
import {
  point,
  orbit,
  length,
  measure,
  evaluate,
  season,
  lunar,
  experiment,
  gravity,
  rad,
  tau,
  clamp,
  solve,
} from './model'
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
  download,
  unitVal,
} from './ui'
const selected = () => S.comparison.map((id) => B[id])
const ids = 'sun mercury venus earth moon mars jupiter saturn uranus neptune pluto'.split(' ')
const ratios = (b, r) => num(b.d / r.d, 5) + '×'
const cmb = (b) => B[b.parent || 'sun']
const time = (s) =>
  s < 90
    ? num(s) + ' s'
    : s < 3600
      ? num(s / 60) + ' min'
      : s < 86400
        ? num(s / 3600) + ' h'
        : num(s / 86400) + ' d'
function comparisonRows() {
  const r = B[S.ref],
    u = S.p.units
  return [
    ['Ø ' + u, (b) => num(unitVal(b.d), 3)],
    ['Ø / ' + name(r.id), (b) => ratios(b, r)],
    ['Massa · kg|Mass · kg', (b) => num(b.mass)],
    [tr('Massa / |Mass / ') + name(r.id), (b) => (b.mass && r.mass ? num(b.mass / r.mass, 5) + '×' : '—')],
    ['GM/r² · m/s²', (b) => num(b.g, 4)],
    ['ρ · g/cm³', (b) => num(b.density, 4)],
    ['Rotação sideral|Sidereal spin', (b) => period(b.spin)],
    [
      'Dia solar|Solar day',
      (b) =>
        b.spin && b.period && (!b.parent || b.id === 'moon')
          ? period(1 / Math.abs((b.tilt > 90 ? -1 : 1) / b.spin - 1 / (b.parent ? B.earth.period : b.period)))
          : '—',
    ],
    ['Órbita|Orbit', (b) => period(b.period)],
    ['Centro|Centre', (b) => (b.period ? name(cmb(b).id) : '—')],
    ['T · K', (b) => (b.temp == null ? '—' : num(b.temp + 273.15, 1))],
    [
      'Nível térmico|Thermal level',
      (b) =>
        b.temp == null
          ? '—'
          : tr(b.giant ? 'Nuvens|Clouds' : b.id === 'sun' ? 'Fotosfera|Photosphere' : 'Superfície|Surface'),
    ],
  ].map(([title, fn]) => [tr(title), ...selected().map(fn)])
}
function table(rows) {
  return (
    '<div class="scrolltable"><table><thead><tr>' +
    rows[0].map((t) => '<th>' + t + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows
      .slice(1)
      .map((r) => '<tr>' + r.map((t) => '<td>' + t + '</td>').join('') + '</tr>')
      .join('') +
    '</tbody></table></div>'
  )
}
function csv(rows, title) {
  const content = rows
    .map((r) => r.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(','))
    .join('\r\n')
  download(title + '.csv', '\uFEFF' + content, 'text/csv;charset=utf-8')
}
function comparison() {
  const list = selected(),
    max = Math.max(...list.map((b) => b.d))
  return (
    '<div class="wrap">' +
    ['earth mars', 'earth venus', 'jupiter saturn', 'earth moon', 'pluto charon']
      .map((k) => button('pair', k.split(' ').map(name).join(' + '), '', 'soft', k))
      .join('') +
    '</div>' +
    '<div class="wrap">' +
    field('ref', 'Referência|Reference', choices(list), S.ref) +
    field('units', 'Unidade|Unit', { km: 'km', mi: 'mi' }) +
    field('lang', 'Idioma|Language', { 'pt-BR': 'PT', en: 'EN' }) +
    '</div>' +
    (list.length < 4
      ? '<div class="wrap"><input type="search" id="cmpSearch" aria-label="' +
        tr('Buscar para adicionar|Search to add') +
        '" placeholder="' +
        tr('Buscar astro|Find body') +
        '"><select aria-label="' +
        tr('Novo astro|New body') +
        '" id="cmpPick">' +
        compareOptions('') +
        '</select>' +
        button('addCmp', 'Adicionar|Add', 'Plus', 'soft') +
        '</div>'
      : '') +
    '<div class="lineup ' +
    (S.spinCompare && !S.reduced ? 'spinning' : '') +
    '">' +
    list
      .map(
        (b, i) =>
          '<article><div class="sample" title="' +
          dist(b.d, 2) +
          '">' +
          thumb(b.id, 100).replace('--sz:100px', '--sz:' + (100 * b.d) / max + '%') +
          '</div><strong>' +
          name(b.id) +
          '</strong><div class="row">' +
          btn('moveCmp', 'Trocar de posição|Swap position', 'ArrowLeftRight', '', 'icon', i) +
          (list.length > 2 ? btn('removeCmp', 'Remover|Remove', 'X', '', 'icon', i) : '') +
          '</div></article>',
      )
      .join('') +
    '</div>' +
    toggle('spinCompare', 'Rotação sincronizada ilustrativa|Illustrative synchronized spin', S.spinCompare) +
    note(
      'Ø médio · escala linear sem anéis. — indisponível ou não aplicável. Gigantes a 1 bar para gravidade. Valores aproximados.|Mean Ø · linear scale without rings. — unavailable or inapplicable. Giant gravity uses 1 bar. Approximate values.',
    ) +
    table([[tr('Dados ≈|Data ≈'), ...list.map((b) => name(b.id))], ...comparisonRows()]) +
    button('csvCompare', 'Exportar CSV|Export CSV', 'Download', 'soft extra')
  )
}
function compareOptions(q) {
  return bodies
    .filter((b) => !S.comparison.includes(b.id) && norm(b.name).includes(norm(q)))
    .map((b) => '<option value="' + b.id + '">' + name(b.id) + '</option>')
    .join('')
}
function ruler() {
  const m = S.measure
  if (!m) return ''
  return (
    (S.db.sequence != null
      ? button('checkTask', 'Verificar desafio|Check challenge', 'Target', 'primary block')
      : '') +
    ['a', 'b']
      .map(
        (k) =>
          '<div class="between">' +
          field('m.' + k, k.toUpperCase(), choices(), m[k]) +
          btn(
            'pickEnd',
            'Selecionar na cena|Pick in scene',
            'MousePointerClick',
            '',
            'icon ' + (S.pickEnd === k ? 'on' : ''),
            k,
          ) +
          '</div>',
      )
      .join('') +
    '<div class="split">' +
    button('swapMeasure', 'Inverter|Swap', 'ArrowLeftRight', 'soft') +
    button(
      'freeze',
      m.frozen ? 'Ao vivo|Go live' : 'Congelar|Freeze',
      m.frozen ? 'Play' : 'Snowflake',
      'soft',
    ) +
    '</div>' +
    '<div id="readout">' +
    reading() +
    '</div>' +
    field('m.observer', 'Observador|Observer', choices(), m.observer) +
    note(
      'Ângulo geométrico no observador, sem atraso da luz. A linha liga as posições atuais na escala visual. Valores entre centros em coordenadas físicas.|Geometric angle at the observer without light delay. The line joins current positions at display scale. Values use physical centre coordinates.',
    ) +
    button('pulse', 'Enviar pulso de luz|Send light pulse', 'Zap', 'primary block') +
    note(
      'Percurso ilustrado em 4 s entre pontos fixos ao iniciar. Sem movimento do receptor.|Trip illustrated over 4 s between endpoints fixed at launch. Receiver motion omitted.',
    ) +
    '<div class="wrap">' +
    button('holdMeasure', 'Guardar|Save', 'Bookmark', 'soft') +
    button('exportM', 'CSV', 'Download') +
    button('note', 'Anotar|Note', 'Pencil') +
    '</div>' +
    S.db.history
      .slice(0, 6)
      .map(
        (h) =>
          '<p class="nest extra">' + esc(h.title) + ' · ' + date(h.t, true) + ' UTC<br>' + esc(h.text) + '</p>',
      )
      .join('')
  )
}
function reading(text = false) {
  const m = S.measure,
    at = m.frozen || S.clock.t,
    v = measure(evaluate(at), m.a, m.b, m.observer)
  if (!v) return note('Escolha dois astros diferentes.|Choose two different bodies.')
  const rows = [
    ['Distância|Distance', num(v.km, 2) + ' km'],
    ['≈ ' + au(), num(v.au, 7)],
    ['Luz · ida|Light · one way', time(v.seconds)],
    [
      '∠ ' + name(m.observer),
      v.angle == null ? tr('Observador no extremo|Observer at endpoint') : num(v.angle, 3) + '°',
    ],
  ]
  if (text) return rows.map(([k, v]) => tr(k) + ' ' + v).join(' · ')
  return (
    H(tr(m.frozen ? 'Congelada|Frozen' : 'Ao vivo|Live')) +
    '<small>' +
    date(at, true) +
    ' UTC</small>' +
    rows.map((r) => row(...r)).join('')
  )
}
const base = {
  motionTarget: 'mars',
  offset: 0,
  motionCenter: Date.UTC(2025, 0, 16),
  scale: 'sizes',
  list: [...major.slice(1)],
  log: false,
  reference: 'earth',
  amount: 1,
  unit: 'cm',
  zoom: 1,
  tilt: 23.44,
  phase: 90,
  lat: -15,
  lunar: 90,
  inclined: true,
  eclipse: '',
  step: 0,
  mass: 1,
  a: 1,
  e: 0.25,
  M: 0.3,
  running: false,
  area: true,
  weight: 60,
  planet: 'earth',
  baseline: false,
  beyond: 0,
  origin: 'sun',
  prediction: '',
}
function selectedLab() {
  return S.lab
}
const put = (s, k) => s.replaceAll('data-key="', 'data-key="lab.')
const slide = (k, t, min, max, step = 1, u = '') => put(range(k, t, min, max, S.lab[k], step, u))
const option = (k, t, items) => put(field(k, t, items, S.lab[k]))
const check = (k, t) => put(toggle(k, t, S.lab[k]))
function svg(content, height = 315) {
  return (
    '<svg viewBox="0 0 520 ' +
    height +
    '" class="diagram" role="img" aria-label="' +
    tr('Diagrama do modelo descrito abaixo|Diagram of the model described below') +
    '"><defs><radialGradient id="sun"><stop stop-color="#fff1b9"/><stop offset="1" stop-color="#ffab36"/></radialGradient><linearGradient id="earth"><stop stop-color="#74daff"/><stop offset=".5" stop-color="#3472bc"/><stop offset=".501" stop-color="#132334"/></linearGradient></defs>' +
    content +
    '</svg>'
  )
}
const label = (x, y, t, c = '#dceaff', anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${c}">${t}</text>`
const circle = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const line = (x, y, X, Y, c = '#7e98b7', dash = '') =>
  `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="1.7" stroke-dasharray="${dash}"/>`
const oval = (x, y, a, b, c = '#59718c') =>
  `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="none" stroke="${c}" stroke-width="1.7"/>`
const presets = (arr) =>
  '<div class="wrap">' + arr.map(([k, t]) => button('preset', t, '', 'soft', k)).join('') + '</div>'
const ctrl = (id) => {
  const l = S.lab
  switch (id) {
    case 'lab':
      return (
        tabs(
          'scaleTab',
          { sizes: 'Diâmetros|Sizes', distance: 'Distâncias|Distances', both: 'Escala única|True scale' },
          l.scale,
        ) +
        '<div class="wrap">' +
        ids
          .map((id) =>
            button(
              'lineup',
              name(id),
              '',
              l.list.includes(id) ? 'on' : 'soft',
              id,
              'aria-pressed="' + l.list.includes(id) + '"',
            ),
          )
          .join('') +
        '</div>' +
        (l.scale === 'distance' ? check('log', 'Eixo logarítmico|Logarithmic axis') : '') +
        slide('zoom', 'Zoom · ×', 1, 10, 0.2) +
        H('Se o diâmetro fosse…|If the diameter were…') +
        option('reference', 'Referência|Reference', choices()) +
        option('unit', 'Unidade|Unit', { mm: 'mm', cm: 'cm', m: 'm', in: 'in', ft: 'ft' }) +
        slide('amount', 'Diâmetro|Diameter', 0.1, 100, 0.1) +
        button('exportLab', 'Exportar tabela|Export table', 'Download', 'soft')
      )
    case 'seasons':
      return (
        presets([
          ['spring', 'Equinócio|Equinox'],
          ['north', 'Solstício N|Solstice N'],
          ['south', 'Solstício S|Solstice S'],
        ]) +
        slide('tilt', 'Inclinação hipotética|Hypothetical tilt', 0, 90, 0.01, '°') +
        slide('phase', 'Posição orbital|Orbital position', 0, 360, 1, '°') +
        slide('lat', 'Latitude · N + / S −|Latitude · N + / S −', -89.9, 89.9, 0.1, '°') +
        H('E se o eixo fosse vertical?|What if the axis were upright?') +
        presets([
          ['equal', 'Dias iguais|Equal days'],
          ['vary', 'Dias variáveis|Varying days'],
        ]) +
        note('Selecione uma previsão para zerar a inclinação.|Predict to set tilt to zero.') +
        link(links.tilt, 'NASA · Terra|NASA · Earth')
      )
    case 'phase':
      return (
        slide('lunar', 'Ciclo lunar|Lunar cycle', 0, 360, 1, '°') +
        check('inclined', 'Inclinação simplificada · 5,16°|Simplified tilt · 5.16°') +
        presets([
          ['new', 'Nova|New'],
          ['quarter', 'Quarto crescente|First quarter'],
          ['full', 'Cheia|Full'],
          ['last', 'Quarto minguante|Last quarter'],
        ]) +
        H('Eclipse esquemático|Schematic eclipse') +
        presets([
          ['solar', 'Solar'],
          ['lunar', 'Lunar'],
          ['explain', 'Próximo passo|Next step'],
        ]) +
        note(
          'A inclinação desloca a Lua acima ou abaixo da linha de sombra. O diagrama separa os alinhamentos das fases comuns. Sem previsão de datas.|Tilt lifts the Moon above or below the shadow line. This diagram separates alignments from ordinary phases. No date predictions.',
        ) +
        link(links.moon, 'NASA · Eclipses')
      )
    case 'orbit':
      return (
        presets([
          ['round', 'Circular'],
          ['ellipse', 'Elíptica|Elliptical'],
          ['one', '1 ' + au()],
          ['two', '2 ' + au()],
        ]) +
        slide('mass', 'Massa central · M☉|Central mass · M☉', 0.1, 5, 0.1) +
        slide('a', 'a · ' + au(), 0.2, 5, 0.1) +
        slide('e', 'Excentricidade|Eccentricity', 0, 0.9, 0.01) +
        check('area', 'Áreas em tempos iguais|Equal-time areas') +
        check('baseline', 'Comparar com 1 UA, 1 M☉|Compare with 1 AU, 1 M☉') +
        '<div class="wrap">' +
        button('predict', 'Prever|Predict', 'Lightbulb', 'soft') +
        button('run', l.running ? 'Pausar|Pause' : 'Executar|Run', l.running ? 'Pause' : 'Play', 'primary') +
        button('storeOrbit', 'Salvar|Save', 'Save') +
        (S.db.preset ? button('restoreOrbit', 'Carregar|Load', 'Upload') : '') +
        button('exportOrbit', 'Exportar|Export', 'Download') +
        '</div>' +
        H('Massa e peso|Mass and weight') +
        option('planet', 'Astro|Body', choices(bodies.filter((b) => b.mass))) +
        slide('weight', 'Massa de teste · kg|Test mass · kg', 1, 250)
      )
    case 'motion':
      return (
        option('motionTarget', 'Planeta|Planet', { mars: B.mars.name, jupiter: B.jupiter.name }) +
        slide('offset', 'Dias desde o centro|Days from centre', -120, 120, 2) +
        presets([
          ['opposition', 'Exemplo · 2025|Example · 2025'],
          ['model', 'Data da simulação|Simulation date'],
        ]) +
        note(
          'Observe quando o movimento muda de sentido. A Terra passa por dentro da órbita do planeta. O vetor entre os dois muda de direção enquanto os dois avançam ao redor do Sol.|Look for a reversal. Earth moves past the planet on an inside track. The direction between them changes while both continue around the Sun.',
        ) +
        link(links.elements, 'JPL · J2000')
      )
    case 'beyond':
      return (
        option('origin', 'Origem|Origin', { sun: B.sun.name, earth: B.earth.name }) +
        tabs('far', Object.fromEntries(milestones().map(([v], i) => [i, i + 1])), l.beyond) +
        '<div class="split">' +
        button('far', 'Anterior|Previous', 'ChevronLeft', 'soft', Math.max(0, l.beyond - 1)) +
        button('far', 'Próximo|Next', 'ChevronRight', 'soft', Math.min(4, l.beyond + 1)) +
        '</div>' +
        note(
          'Distâncias de referência no mesmo raio. A Terra é colocada a 1 UA. Cada etapa muda o alcance da régua linear.|Reference distances along a single ray. Earth is placed at 1 AU. Each step changes the range of the linear ruler.',
        ) +
        button('planets', 'Voltar aos planetas|Return to planets', 'Orbit', 'primary')
      )
  }
}
function milestones() {
  return [
    [
      30,
      'Netuno|Neptune',
      'O último planeta grande fica a cerca de 30 UA. Compare seu alcance com a escala das próximas etapas.|The last major planet lies at about 30 AU. Compare its reach with the scale in the next steps.',
      B.neptune.url,
    ],
    [
      50,
      'Cinturão de Kuiper|Kuiper belt',
      'Entre 30 e 50 UA, mundos gelados como Plutão ocupam a região além dos planetas.|Between 30 and 50 AU, icy worlds such as Pluto occupy the region beyond the planets.',
      links.kuiper,
    ],
    [
      120,
      'Heliosfera|Heliosphere',
      'Em torno de 120 UA nas direções das Voyager, muda o domínio do vento solar. A fronteira varia com a direção e o tempo.|Around 120 AU along the Voyager paths, the solar wind gives way to interstellar plasma. The boundary varies with direction and time.',
      'https://science.nasa.gov/mission/voyager/',
    ],
    [
      2000,
      'Nuvem de Oort · interior|Oort cloud · inner',
      'O limite interno proposto fica em torno de 2.000 a 5.000 UA. A atração do Sol continua bem além da heliosfera.|The proposed inner edge lies around 2,000 to 5,000 AU. Solar gravity extends far beyond the heliosphere.',
      links.oort,
    ],
    [
      100000,
      'Nuvem de Oort · exterior|Oort cloud · outer',
      'Estimativas do limite externo variam de 10.000 a 100.000 UA. Na régua, os planetas ocupam só 0,03% do trecho.|Outer estimates range from 10,000 to 100,000 AU. The planets occupy only 0.03% of this ruler.',
      links.oort,
    ],
  ]
}
function scaleRows() {
  const l = S.lab,
    k = l.amount / B[l.reference].d
  return [
    [tr('Astro|Body'), 'Ø ' + l.unit, 'a · ' + l.unit, 'a · ' + au()],
    ...l.list.map((id) => {
      const b = B[id]
      return [
        name(id) + (b.parent ? ' / ' + name(b.parent) : ''),
        num(b.d * k, 5),
        b.a ? num(b.a * k, 4) : '—',
        b.a ? num(b.a / AU, 5) : '—',
      ]
    }),
  ]
}
function scaleDescription() {
  return tr(
    S.lab.scale === 'sizes'
      ? 'Diâmetros lineares|Linear diameters'
      : S.lab.scale === 'both'
        ? 'Diâmetros e órbitas · escala linear única|Diameters and orbits · one linear scale'
        : S.lab.log
          ? 'Semieixo maior · log₁₀(1 + UA)|Semi-major axis · log₁₀(1 + AU)'
          : 'Semieixo maior · linear|Semi-major axis · linear',
  )
}
function scaleDiagram(l) {
  const size = l.scale === 'sizes',
    log = l.scale === 'distance' && l.log,
    items = l.list.map((id) => B[id])
  let s = '',
    f = (x) => (log ? Math.log10(1 + x / AU) : x),
    max = Math.max(...items.map((b) => f(b.a || b.r) + (!log ? b.r : 0)), 1e-6)
  if (size) {
    const k = (440 / items.reduce((s, b) => s + b.d, 0)) * l.zoom
    let x = 18,
      y = Math.max(...items.map((b) => b.r)) * k + 16
    items.forEach((b, i) => {
      let r = k * b.r
      x += r
      s += circle(x, y, r, b.color) + label(x, y + r + 20, i + 1)
      x += r + 6
    })
    s +=
      line(20, 2 * y + 32, 120, 2 * y + 32, '#ffd18a') +
      label(134, 2 * y + 37, dist(100 / k), '#ffd18a', 'start')
    s = svg(s, 2 * y + 60)
  } else {
    let h = items.length * 31 + 62
    s += line(50, h - 38, 490, h - 38)
    for (let i = 0; i <= 4; i++) {
      let v = (i * 0.25 * max) / l.zoom
      s += label(50 + 110 * i, h - 14, num(log ? 10 ** v - 1 : v / AU, 3))
    }
    items.forEach((b, i) => {
      const x = 50 + (440 * f(b.a || 0) * l.zoom) / max,
        y = 22 + i * 31,
        r = l.scale === 'both' ? (b.r * 440 * l.zoom) / max : 4
      s +=
        label(18, y + 6, i + 1) +
        line(50, y, x, y, '#374e67') +
        circle(x, y, r, b.color) +
        oval(x, y, 7, 7, b.color)
    })
    s = svg(s, h)
  }
  return (
    H(scaleDescription()) +
    s +
    note(
      'Ordem da tabela. a é a distância orbital ao centro indicado, inclusive Terra para a Lua. Círculos vazios são localizadores. Zoom recorta o final.|Table order. a is orbital distance to the indicated centre, including Earth for the Moon. Hollow rings locate bodies. Zoom crops the far end.',
    ) +
    table(scaleRows())
  )
}

function diagram(id) {
  const l = S.lab,
    blue = '#8bd9ff',
    gold = '#ffd18a'
  if (id === 'lab') return scaleDiagram(l)
  if (id === 'motion') {
    const samples = [],
      centre = clamp(l.motionCenter, MIN + 120 * DAY * 1000, MAX - 120 * DAY * 1000)
    let last
    for (let i = -120; i <= 120; i += 2) {
      const t = centre + i * DAY * 1000
      const a = point(B.earth, orbit(B.earth, t)),
        b = point(B[l.motionTarget], orbit(B[l.motionTarget], t))
      const [x, y, z] = b.map((v, j) => v - a[j])
      let lon = Math.atan2(y, x) / rad
      if (last != null) lon += Math.round((last - lon) / 360) * 360
      last = lon
      samples.push({ lon, lat: Math.atan2(z, Math.hypot(x, y)) / rad })
    }
    const rangeFor = (k) => [Math.min(...samples.map((v) => v[k])), Math.max(...samples.map((v) => v[k]))]
    const [x0, x1] = rangeFor('lon'),
      [y0, y1] = rangeFor('lat')
    const coords = samples.map(({ lon, lat }) => [
      72 + (403 * (lon - x0)) / (x1 - x0),
      244 - (187 * (lat - y0)) / (y1 - y0),
    ])
    const j = Math.round((l.offset + 120) / 2),
      p = samples[j]
    let s =
      line(56, 38, 56, 260) +
      line(56, 260, 491, 260) +
      label(268, 307, tr('Longitude eclíptica · °|Ecliptic longitude · °')) +
      label(55, 25, tr('Lat. °|Lat. °'))
    for (let i = 0; i < 4; i++)
      s +=
        label(74 + 132 * i, 279, num(x0 + ((x1 - x0) * i) / 3, 1)) +
        label(49, 247 - 62 * i, num(y0 + ((y1 - y0) * i) / 3, 1), '#dceaff', 'end')
    coords.forEach(([x, y], i) => {
      if (i) s += line(...coords[i - 1], x, y, x < coords[i - 1][0] ? gold : blue)
      if (i % 10 === 0) s += circle(x, y, 3, blue)
    })
    s += circle(...coords[j], 7, gold)
    return (
      H(name(l.motionTarget) + ' · ' + tr('Referencial da Terra|Earth frame')) +
      svg(s) +
      row('UTC', date(centre + (2 * j - 120) * DAY * 1000)) +
      row('λ · β', num(p.lon) + '° · ' + num(p.lat) + '°') +
      note(
        'Dourado = longitude decrescente, movimento retrógrado. Pontos a cada 20 dias. Ângulos geocêntricos simplificados, longitude contínua. Sem tempo-luz, aberração ou posição na superfície.|Gold = decreasing longitude, retrograde motion. Dots every 20 days. Simplified geocentric angles, unwrapped longitude. Light delay, aberration and surface location omitted.',
      )
    )
  }
  if (id === 'beyond') {
    const [a, t, description, url] = milestones()[l.beyond],
      d = a - (l.origin === 'earth' ? 1 : 0)
    let s =
      circle(43, 128, 12, gold) +
      line(43, 128, 475, 128) +
      circle(475, 128, 9, blue) +
      label(48, 91, name(l.origin)) +
      label(470, 91, num(d, 0) + ' ' + au(), blue, 'end')
    for (let i = 0; i < 5; i++)
      s += line(43 + i * 108, 142, 43 + i * 108, 155) + label(43 + i * 108, 177, num((d * i) / 4, 1))
    s += circle(43 + ((30 - a + d) * 432) / d, 128, 4, '#e5eeff')
    return (
      H(tr(t)) +
      svg(s, 205) +
      row('Régua linear|Linear ruler', num(d) + ' ' + au()) +
      row('Tempo-luz|Light-time', time((d * AU) / C)) +
      '<p class="extra">' +
      tr(description) +
      '</p>' +
      link(url, 'NASA') +
      note('Ponto branco = Netuno|White dot = Neptune')
    )
  }
  if (id === 'seasons') {
    const { hours, dec } = season(l.tilt, l.phase, l.lat),
      a = l.lat * rad,
      x = 342,
      y = 139,
      shift = Math.sin(a) * 90,
      width = Math.cos(a) * 90
    let s = circle(51, 139, 36, 'url(#sun)') + circle(x, y, 90, 'url(#earth)')
    for (let j = 0; j < 5; j++)
      s += line(100, j * 30 + 79, 232, j * 30 + 79, gold) + label(231, j * 30 + 84, '›', gold)
    s +=
      '<g transform="rotate(' +
      -dec +
      ' ' +
      x +
      ' ' +
      y +
      ')">' +
      line(x, 21, x, 254) +
      label(x, 17, 'N') +
      label(x, 273, 'S') +
      line(x - 90, y, x + 90, y, '#e2e9f7', '5 3') +
      line(x - width, y - shift, x + width, y - shift, gold) +
      '</g>'
    s +=
      line(54, 287, 466, 287, '#344567') +
      line(54, 287, 54 + (hours * 412) / 24, 287, gold) +
      label(260, 310, num(hours, 1) + ' h', gold)
    const seasons =
      Math.abs(dec) < 0.001
        ? ['Equinócio|Equinox', 'Equinócio|Equinox']
        : dec > 0
          ? ['Verão · mais luz|Summer · more light', 'Inverno · menos luz|Winter · less light']
          : ['Inverno · menos luz|Winter · less light', 'Verão · mais luz|Summer · more light']
    return (
      svg(s) +
      row('N · S', seasons.map(tr).join(' · ')) +
      row('Declinação solar|Solar declination', num(dec) + '°') +
      row(
        'Luz na latitude|Daylight at latitude',
        num(hours) +
          ' h' +
          (hours === 0
            ? tr(' · noite polar| · polar night')
            : hours === 24
              ? tr(' · dia polar| · polar day')
              : ''),
      ) +
      note(
        'Corte pelo meridiano solar. Linha tracejada = equador, dourada = latitude. Horizonte plano, Sol pontual, sem refração. Os polos exatos ficam fora do controle.|Solar meridian section. Dashed line = equator, gold = latitude. Flat horizon, point Sun, no refraction. Exact poles excluded.',
      ) +
      (l.prediction
        ? note(
            'Sem inclinação, a duração modelada fica em 12 h para todas as latitudes disponíveis.|With no tilt, model daylight stays at 12 hours at every available latitude.',
          )
        : '')
    )
  }
  if (id === 'phase') {
    const a = l.lunar * rad,
      x = 192 - 104 * Math.cos(a),
      y = 144 + 103 * Math.sin(a),
      { fraction, offset } = lunar(l.lunar, l.inclined)
    let s =
      circle(2, 144, 52, 'url(#sun)') +
      oval(192, 144, 104, 103) +
      circle(192, 144, 29, 'url(#earth)') +
      circle(x, y, 15, 'url(#earth)') +
      line(x, y, 192, 144, blue, '4 4') +
      label(192, 196, name('earth')) +
      label(188, 22, tr('Vista externa|External view'))
    const R = 68,
      X = 416,
      Y = 144,
      dir = l.lunar <= 180 ? 1 : -1
    s += circle(X, Y, R, '#192233')
    let pts = []
    for (let i = -68; i <= 68; i++) pts.push(X + dir * Math.sqrt(R * R - i * i) + ',' + (Y + i))
    for (let i = 68; i >= -68; i--)
      pts.push(X + dir * (1 - 2 * fraction) * Math.sqrt(R * R - i * i) + ',' + (Y + i))
    s +=
      '<polygon points="' +
      pts.join(' ') +
      '" fill="#ece6da"/>' +
      label(X, 240, tr('Da Terra|From Earth')) +
      label(X, 55, num(fraction * 100, 1) + '%', gold)
    let phase = [
      'Nova|New',
      'Crescente|Waxing crescent',
      'Quarto crescente|First quarter',
      'Gibosa crescente|Waxing gibbous',
      'Cheia|Full',
      'Gibosa minguante|Waning gibbous',
      'Quarto minguante|Last quarter',
      'Minguante|Waning crescent',
    ][Math.round(l.lunar / 45) % 8]
    if (l.eclipse) {
      const solar = l.eclipse === 'solar',
        R = solar ? 16 : 29,
        r = solar ? 29 : 16
      s +=
        label(260, 293, tr('Corte da sombra · esquema|Shadow section · schematic')) +
        circle(44, 370, 44, 'url(#sun)') +
        '<polygon points="190,' +
        (370 - R) +
        ' 485,293 485,447 190,' +
        (370 + R) +
        '" fill="#9b9fb746"/><polygon points="190,' +
        (370 - R) +
        ' 474,370 190,' +
        (370 + R) +
        '" fill="#020307"/>' +
        circle(190, 370, R, solar ? '#c7cbd0' : '#469be0') +
        circle(377, 370, r, solar ? '#327ac1' : '#ad7853') +
        circle(solar ? 348 : 219, 370, 4, gold) +
        label(306, 363, 'Umbra') +
        label(400, 325, 'Penumbra') +
        label(263, 424, tr('● Observador|● Observer'), gold)
    }
    return (
      H(tr(phase)) +
      svg(s, l.eclipse ? 453 : 279) +
      row('Fora do plano|Out of plane', num(offset) + '°') +
      row(
        'Ø aparente · ☉ / ☾|Apparent Ø · ☉ / ☾',
        num((2 * Math.asin(B.sun.r / AU)) / rad, 3) +
          '° / ' +
          num((2 * Math.asin(B.moon.r / B.moon.a)) / rad, 3) +
          '°',
      ) +
      note(
        l.eclipse
          ? [
              '1 · Identifique o astro entre o Sol e o receptor.|1 · Identify the body between Sun and receiver.',
              '2 · A umbra bloqueia todo o disco solar. A penumbra bloqueia uma parte.|2 · The umbra blocks the whole solar disk. The penumbra blocks part of it.',
              '3 · Restaure a inclinação e observe o deslocamento. O alinhamento pode falhar.|3 · Restore tilt and note the offset. Alignment can be missed.',
            ][l.step]
          : 'A fração mostra o lado iluminado visível, antes de qualquer ocultação. O esquema usa raios exagerados. Os ângulos usam distâncias médias.|The fraction shows the visible sunlit side before any occultation. Radii are exaggerated in the diagram. Angles use mean distances.',
      ) +
      (!l.inclined ? note('Experimento sem inclinação|Zero-tilt experiment') : '')
    )
  }
  if (id === 'orbit') {
    const { T, q, Q, E, v } = experiment(l.mass, l.a, l.e, l.M),
      A = 190 * Math.min(1, l.a / 2),
      b = A * Math.sqrt(1 - l.e ** 2),
      X = 260 + A * l.e,
      Y = 153
    const xy = (e) => [260 + A * Math.cos(e), Y - 0.71 * b * Math.sin(e)]
    let s = oval(260, Y, A, b * 0.71)
    if (l.area)
      for (let start of [-0.33, Math.PI - 0.33]) {
        let points = [[X, Y]]
        for (let i = 0; i <= 32; i++) points.push(xy(solve(start + (i * 0.66) / 32, l.e)))
        s += '<polygon points="' + points.join(' ') + '" fill="#547e9a88" stroke="#78b6d1"/>'
      }
    s +=
      circle(X, Y, 7 + Math.sqrt(l.mass) * 5, 'url(#sun)') +
      circle(...xy(E), 7, blue) +
      label(50, 135, 'Q') +
      label(467, 135, 'q') +
      label(260, 313, 'a = ' + num(l.a) + ' ' + au())
    const body = B[l.planet],
      g = gravity(body.mass, body.eq || body.r)
    return (
      svg(s, 327) +
      row('Período|Period', num(T) + ' d') +
      row('q · Q', num(q, 3) + ' · ' + num(Q, 3) + ' ' + au()) +
      row('Velocidade|Speed', num(v) + ' km/s') +
      (l.baseline ? row('T / T₀', num(T / experiment(1, 1, 0, 0).T, 3) + '×') : '') +
      row(name(body.id) + ' · g', num(g, 4) + ' m/s²') +
      row('Peso W = mg|Weight W = mg', num(g * l.weight) + ' N') +
      note(
        'T = 2π√(a³/GM). Áreas azuis iguais em tempos iguais. Plano em perspectiva, enquadramento automático. Somente elipses ligadas. g = GM/r² usa raio equatorial se disponível, médio se não. Gigantes a 1 bar. Sem rotação, forma, arrasto ou perturbações. A massa de teste só altera o peso.|T = 2π√(a³/GM). Equal blue areas in equal times. Tilted plane, automatic framing. Bound ellipses only. g = GM/r² uses equatorial radius if available, otherwise mean. Giants at 1 bar. Shape, rotation, drag and perturbations omitted. Test mass only changes weight.',
      )
    )
  }
}
const labs = ['lab', 'phase', 'orbit', 'seasons', 'beyond', 'motion']
export function tool(id) {
  if (id === 'compare') return comparison()
  if (id === 'measure') return ruler()
  if (id === 'prediction')
    return (
      H(
        'Dobrar a órbita com a mesma massa multiplica o período por…|Doubling orbital size at fixed mass multiplies the period by…',
      ) +
      presets([
        ['linear', '2×'],
        ['kepler', '≈ 2,83×|≈ 2.83×'],
      ]) +
      note(S.predicted || '')
    )
  if (!labs.includes(id)) return
  S.lab = { ...structuredClone(base), ...S.lab }
  return (
    '<div class="between"><span class="tag">' +
    tr(
      ['phase', 'seasons', 'orbit'].includes(id)
        ? 'Modelo hipotético|Hypothetical model'
        : 'Escala didática|Teaching scale',
    ) +
    '</span>' +
    button('resetLab', 'Reiniciar laboratório|Reset laboratory', 'RotateCcw') +
    '</div><div class="labgrid"><div id="diagram">' +
    diagram(id) +
    '</div><div class="labcontrols">' +
    ctrl(id) +
    '</div></div>' +
    button('close', 'Voltar à vista anterior|Return to previous view', 'ArrowLeft', 'soft extra')
  )
}
let last = 0
export function scienceUpdate(ctx, elapsed) {
  if (S.measure && $('#readout') && performance.now() - last > 250) {
    last = performance.now()
    $('#readout').innerHTML = reading()
  }
  if (S.modal === 'orbit' && S.lab.running) {
    const l = S.lab
    l.M =
      (l.M +
        ((Math.min(200, elapsed) * tau) / 12000) * clamp(365.25 / experiment(l.mass, l.a, l.e, 0).T, 0.07, 5)) %
      tau
    if (performance.now() - last > 45) {
      last = performance.now()
      $('#diagram').innerHTML = diagram('orbit')
    }
  }
}
export function toolAction(ctx, a, v, el) {
  const l = S.lab,
    m = S.measure,
    k = el?.dataset.key || '',
    b = B[S.selected],
    cmp = S.comparison
  switch (a) {
    case 'typing':
    case 'change':
      if (el.id === 'cmpSearch') {
        $('#cmpPick').innerHTML = compareOptions(v)
        return false
      }
      if (k.startsWith('lab.') && (a === 'change' || el.type === 'range')) {
        const key = k.slice(4)
        l[key] = el.type === 'range' ? +v : v
        if (['lunar', 'inclined'].includes(key)) l.eclipse = ''
        if (a === 'typing') {
          $('#diagram').innerHTML = diagram(S.modal)
          return false
        }
        break
      }
      if (a === 'typing') return false
      if (k === 'ref') S.ref = v
      else if (k === 'spinCompare') S.spinCompare = v
      else if (k.startsWith('m.')) {
        m[k.slice(2)] = v
        m.frozen = 0
        m.pulse = 0
      } else return false
      break
    case 'compare':
      if (b.r) {
        S.comparison = [b.id, b.id === 'earth' ? 'mars' : 'earth']
        S.ref = b.id
      }
      ctx.open('compare')
      break
    case 'pair':
      S.comparison = v.split(' ')
      S.ref = S.comparison[0]
      break
    case 'addCmp':
      if ($('#cmpPick').value && cmp.length < 4) cmp.push($('#cmpPick').value)
      break
    case 'moveCmp': {
      const i = Number(v),
        j = (i + 1) % cmp.length
      ;[cmp[i], cmp[j]] = [cmp[j], cmp[i]]
      break
    }
    case 'removeCmp':
      cmp.splice(Number(v), 1)
      if (!cmp.includes(S.ref)) S.ref = cmp[0]
      break
    case 'csvCompare':
      csv([[tr('≈ Diâmetro linear|≈ Linear diameter'), ...cmp.map(name)], ...comparisonRows()], 'comparison')
      break
    case 'measure':
      ctx.open('measure')
      break
    case 'pickEnd':
      S.pickEnd = v
      ctx.toast('Selecione um astro na cena ou no catálogo.|Select a body in the scene or catalog.')
      break
    case 'chooseEnd':
      if (B[v].r) {
        m[S.pickEnd] = v
        m.frozen = 0
        m.pulse = 0
        S.pickEnd = null
      }
      break
    case 'swapMeasure':
      ;[m.a, m.b] = [m.b, m.a]
      m.pulse = 0
      break
    case 'freeze':
      m.frozen = m.frozen ? null : S.clock.t
      break
    case 'pulse':
      if (m.a !== m.b) {
        if ([m.a, m.b].sort().join() === 'earth,sun') S.sentLight = true
        m.from = S.state[m.a].v
        m.to = S.state[m.b].v
        m.pulse = performance.now()
      }
      break
    case 'holdMeasure':
      if (m.a !== m.b) {
        S.db.history.unshift({
          id: m.a,
          title: name(m.a) + ' → ' + name(m.b),
          text: reading(true),
          t: m.frozen || S.clock.t,
        })
        S.db.history.length = Math.min(24, S.db.history.length)
        ctx.save('Medição salva|Measurement saved')
      }
      break
    case 'exportM':
      csv(
        [['UTC', 'A → B', '≈'], ...S.db.history.map((m) => [new Date(m.t).toISOString(), m.title, m.text])],
        'measurements',
      )
      break
    case 'lineup':
      if (l.list.includes(v)) {
        if (l.list.length > 1) l.list = l.list.filter((x) => x !== v)
      } else l.list.push(v)
      break
    case 'scaleTab':
      l.scale = v
      l.zoom = 1
      break
    case 'resetLab':
      S.lab = structuredClone(base)
      break
    case 'far':
      l.beyond = Number(v)
      break
    case 'planets':
      ctx.closeModal()
      ctx.travel(ctx.home())
      break
    case 'exportLab':
      csv([[scaleDescription(), name(l.reference), l.amount + ' ' + l.unit], ...scaleRows()], 'scale')
      break
    case 'run':
      l.running = !l.running
      break
    case 'predict':
      S.predicted = ''
      ctx.open('prediction')
      break
    case 'preset':
      if (v === 'model' || v === 'opposition') {
        l.offset = 0
        l.motionCenter =
          v === 'model' ? S.clock.t : l.motionTarget === 'mars' ? Date.UTC(2025, 0, 16) : Date.UTC(2024, 11, 7)
      }
      if (v === 'linear' || v === 'kepler') {
        S.predicted =
          tr(v === 'kepler' ? 'Correto. |Correct. ' : 'Tente de novo. |Try again. ') +
          'T ∝ a³ᐟ² · √8 ≈ ' +
          num(Math.sqrt(8))
        break
      }
      if (['solar', 'lunar'].includes(v)) {
        l.eclipse = v
        l.lunar = v === 'solar' ? 0 : 180
        l.inclined = false
        l.step = 0
      }
      if (v === 'explain') {
        if (!l.eclipse) {
          l.eclipse = 'solar'
          l.lunar = 0
          l.inclined = false
          l.step = 0
        } else l.step = (l.step + 1) % 3
      }
      if (['new', 'quarter', 'full', 'last'].includes(v)) {
        l.eclipse = ''
        l.lunar = ['new', 'quarter', 'full', 'last'].indexOf(v) * 90
      }
      if (['spring', 'north', 'south'].includes(v)) l.phase = { spring: 0, north: 90, south: 270 }[v]
      if (['equal', 'vary'].includes(v)) {
        l.prediction = v
        l.tilt = 0
      }
      if (v === 'round' || v === 'ellipse') l.e = v === 'round' ? 0 : 0.67
      if (v === 'one' || v === 'two') l.a = v === 'one' ? 1 : 2
      break
    case 'storeOrbit':
      S.db.preset = { a: l.a, mass: l.mass, e: l.e }
      ctx.save('Experimento salvo|Experiment saved')
      break
    case 'restoreOrbit':
      Object.assign(l, S.db.preset)
      break
    case 'exportOrbit':
      download(
        'orbit.txt',
        tr(
          'HIPOTÉTICO · dois corpos, massa de teste desprezível, sem perturbações|HYPOTHETICAL · two bodies, negligible test mass, no perturbations',
        ) +
          '\nM = ' +
          num(l.mass) +
          ' M☉ · a = ' +
          num(l.a) +
          ' ' +
          au() +
          ' · e = ' +
          num(l.e) +
          '\nT = ' +
          num(experiment(l.mass, l.a, l.e, 0).T) +
          ' d',
      )
      break
    default:
      return false
  }
  return true
}
