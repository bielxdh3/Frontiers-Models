import { missions, tours, glossary, tasks } from './content'
import { menu, titles } from './panels'
import { S } from './store'
import { byId as B, links } from './catalog'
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
import { AU, C } from './elements'
const stopIds = (n) => tours[n][1].split(' ')
const stops = (t) => stopIds(t.n)
const selected = (t) => stops(t)[t.index]
function story(t) {
  const b = B[selected(t)]
  if (t.n === 5) return missions[t.index][0] + ' · ' + tr(missions[t.index][7])
  if (t.n === 3)
    return (
      tr('Diâmetro médio de |Mean diameter of ') +
      dist(b.d) +
      '. ' +
      tr('Em diâmetros terrestres|In Earth diameters') +
      ' ≈ ' +
      num(b.d / B.earth.d, 3) +
      '. ' +
      tr('Compare o disco com o espaço entre órbitas.|Compare the disk with the space between orbits.')
    )
  if (t.n === 4)
    return b.id === 'sun'
      ? tr(
          'A luz deixa a fotosfera. No vácuo percorre 299.792,458 quilômetros por segundo.|Light leaves the photosphere. In vacuum it travels 299,792.458 kilometres per second.',
        )
      : tr('Ao longo de um semieixo maior a luz viaja por |Light travels one semi-major axis in ') +
          num(b.a / C / 60, 1) +
          ' min. ' +
          tr('Esse tempo cresce na mesma proporção que a distância.|That time grows in proportion to distance.')
  if (t.n === 1 && t.index === 2)
    return tr(
      'A Lua gira uma vez por volta. Procure o ponto na face que acompanha a Terra.|The Moon turns once per orbit. Look for the mark on the face that tracks Earth.',
    )
  return tr(b.story)
}
function silence() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}
function playStop(ctx, move = true) {
  const t = S.tour,
    id = selected(t)
  silence()
  t.remaining = Math.max(8500, story(t).length * 70)
  t.paused = false
  t.visits.add(t.index)
  S.panel = ''
  S.measure = null
  S.pickEnd = null
  ctx.closeModal()
  if (move) {
    ctx.setTarget(id)
    const local = t.n === 1 && t.index === 2
    Object.assign(
      S.p,
      {
        labels: 'system',
        orbits: local ? 'system' : 'none',
        axis: ['uranus', 'earth'].includes(id),
        lock: local || !!B[id].parent,
        relative: false,
      },
      t.overridden,
    )
    if (local) {
      S.selected = 'moon'
      ctx.focus('earth', 'local')
    } else
      ctx.focus(id, 'focus', { zoom: id === 'saturn' ? 1.08 : t.n === 3 ? 1.4 : 0.93 + 0.1 * (t.index % 3) })
  }
  if (S.p.narrate && S.audio && 'speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(name(id) + '. ' + story(t))
    u.lang = S.p.lang === 'en' ? 'en-US' : 'pt-BR'
    u.onerror = (e) => {
      if (!['interrupted', 'canceled'].includes(e.error))
        ctx.toast('Voz indisponível. Continue pelo texto.|Voice unavailable. Continue with text.')
    }
    window.speechSynthesis.speak(u)
  }
}
function exit(ctx) {
  const t = S.tour
  if (!t) return
  silence()
  S.p = { ...S.db.p }
  S.selected = t.id
  S.tour = null
  S.panel = ''
  S.measure = null
  ctx.travel(t.view)
}
export function tourTick(ctx, dt) {
  const t = S.tour
  if (
    !t ||
    t.paused ||
    !t.auto ||
    S.modal ||
    S.photo ||
    document.querySelector('.tourbar:hover,.tourbar:focus-within')
  )
    return
  t.remaining -= Math.min(500, dt)
  if (t.remaining <= 0) ctx.act('tourNext')
}
function taskBar() {
  const t = tasks[S.db.sequence]
  if (!t || S.panel || S.modal || S.welcome) return ''
  return (
    '<section class="glass task"><p>' +
    tr(t[2]) +
    '</p><div class="wrap">' +
    bt('exercise', 'Verificar|Check', 'Check', 'primary') +
    bt(titles[t[3]] ? t[3] : 'catalog', 'Investigar|Investigate', 'Search') +
    button('stopTask', 'Sair|Exit', 'X') +
    '</div></section>'
  )
}
export function tourBar() {
  const t = S.tour
  if (!t) return taskBar()
  const list = stops(t)
  return (
    '<section class="glass tourbar"><div class="between"><span class="tag">' +
    tr(tours[t.n][0]) +
    ' · ' +
    (t.index + 1) +
    ' / ' +
    list.length +
    '</span>' +
    field('stop', '', Object.fromEntries(list.map((k, i) => [i, i + 1 + ' · ' + name(k)])), t.index).replace(
      'aria-label=""',
      'aria-label="' + tr('Parada|Stop') + '"',
    ) +
    btn('exitTour', 'Sair do tour|Exit tour', 'X', '', 'icon') +
    '</div><p>' +
    story(t) +
    '</p><div class="row">' +
    btn(
      'tourPrev',
      'Anterior|Previous',
      'ChevronLeft',
      '',
      'icon soft',
      '',
      '' + (t.index === 0 ? 'disabled' : ''),
    ) +
    button(
      t.paused ? 'resumeTour' : 'pauseTour',
      t.paused ? 'Retomar|Resume' : 'Pausar|Pause',
      t.paused ? 'Play' : 'Pause',
      'soft',
    ) +
    btn('restartStop', 'Reiniciar parada|Restart stop', 'RotateCcw', '', 'icon') +
    button('auto', t.auto ? 'Automático|Automatic' : 'Manual', 'Clock', t.auto ? 'on' : '') +
    button('detail', 'Detalhes|Details', 'Info') +
    button(
      'tourNext',
      t.index === list.length - 1 ? 'Concluir|Finish' : 'Próxima|Next',
      'ChevronRight',
      'primary right',
    ) +
    '</div></section>'
  )
}
function articles(q) {
  return (
    glossary
      .map(([a, b, c, k, s], i) =>
        norm([a, b, c].join(' ')).includes(norm(q))
          ? '<details class="nest" ' +
            (i === 0 && !q ? 'open' : '') +
            '><summary>' +
            tr(a) +
            '</summary><p>' +
            tr(b) +
            '</p><details><summary>' +
            tr('Saiba mais|Learn more') +
            '</summary>' +
            note(c) +
            '</details><div class="wrap">' +
            bt(k, ...titles[k], 'soft') +
            link(links[s], 'Fonte|Source') +
            '</div></details>'
          : '',
      )
      .join('') || note('Nenhuma definição encontrada.|No definition found.')
  )
}
function passed(n) {
  const l = S.lab,
    m = S.measure,
    sel = S.selected
  return [
    sel === 'earth',
    S.comparison.includes('earth') &&
      S.comparison.includes('mars') &&
      S.ref === 'earth' &&
      S.tried === 'compare',
    sel === 'venus' && S.tab === 'data',
    l.lunar === 180 && S.tried === 'phase',
    S.observed === 'mercury',
    l.tilt === 0 && S.tried === 'seasons',
    S.view.target === 'saturn' && S.view.mode === 'focus',
    S.view.mode === 'local' && S.view.target === 'jupiter',
    l.weight === 60 && B[l.planet]?.g * 60 < 120 && S.tried === 'orbit',
    S.sentLight,
    l.scale === 'both' && l.amount === 10 && l.unit === 'cm' && l.reference === 'earth',
    sel === 'eris' && S.tab === 'sources',
  ][n]
}
export function learn(id) {
  const db = S.db,
    total = db.done.length
  switch (id) {
    case 'learn':
      return (
        menu([
          'tours',
          'activities',
          'glossary',
          'missions',
          'seasons',
          'phase',
          'orbit',
          'lab',
          'beyond',
          'album',
        ]) +
        H('Diário de descobertas|Discovery journal') +
        row('Desafios|Challenges', total + ' / 12') +
        row('Astros visitados|Bodies visited', db.visited.length) +
        row('Tours|Tours', db.tours.length + ' / 6') +
        note(
          total >= 12
            ? '★ Astrônomo · 12 desafios|★ Astronomer · 12 challenges'
            : total >= 4
              ? '★ Investigador · 4 desafios|★ Investigator · 4 challenges'
              : db.visited.length >= 3
                ? '★ Explorador · 3 visitas|★ Explorer · 3 visits'
                : 'Comece selecionando um planeta.|Start by selecting a planet.',
        ) +
        (db.sequence != null ? bt('exercise', 'Continuar desafio|Resume challenge', 'Target', 'primary') : '') +
        bt('help', 'Descobertas e ajuda|Discoveries and help', 'CircleHelp')
      )
    case 'tours':
      return (
        tours
          .map(([title, s], i) =>
            btn(
              'startTour',
              title,
              '',
              thumb(s.split(' ')[0], 33) +
                '<span>' +
                tr(title) +
                (db.tours.includes(i) ? ' ✓' : '') +
                '<small>' +
                stopIds(i).length +
                tr(' paradas| stops') +
                '</small></span>' +
                ic('Play'),
              'result',
              i,
            ),
          )
          .join('') +
        note(
          'Passe no seu ritmo ou ative o avanço automático. Sair restaura a câmera e as camadas. Ajustes manuais permanecem.|Advance manually or use automatic pacing. Exit restores camera and layers. Manual preference changes persist.',
        )
      )
    case 'glossary':
      return (
        '<input id="terms" type="search" aria-label="' +
        tr('Termo|Term') +
        '" value="' +
        esc(S.term || '') +
        '" placeholder="' +
        tr('Pesquisar termos|Search terms') +
        '" class="block"><div id="articles" class="stack extra">' +
        articles(S.term || '') +
        '</div>'
      )
    case 'missions':
      return (
        field(
          'mission',
          'Destino|Destination',
          { all: 'Todos|All', ...Object.fromEntries(missions.map((m) => [m[1], name(m[1])])) },
          S.mission || 'all',
        ) +
        note(
          'Marcos históricos em UTC. Sem telemetria ou indicação de atividade atual. Fontes consultadas em 12/12/2026.|Historical UTC milestones. No telemetry or current status. Sources checked 2026-12-12.',
        ) +
        '<div class="grid2">' +
        missions
          .map(([title, id, agency, type, start, event, end, text, url], i) =>
            S.mission && S.mission !== 'all' && id !== S.mission
              ? ''
              : '<article class="nest"><b class="gold">' +
                title +
                '</b> · ' +
                agency +
                note(tr(type) + ' · ' + name(id)) +
                row('Lançamento|Launch', start) +
                row('Encontro|Encounter', event) +
                (end ? row('Fim|End', end) : '') +
                '<p class="extra">' +
                tr(text) +
                '</p>' +
                button('missionJump', name(id), 'CalendarDays', 'soft', i) +
                link(url, 'NASA') +
                '</article>',
          )
          .join('') +
        '</div>' +
        button('startTour', tours[5][0], 'Route', 'primary extra', 5)
      )
    case 'activities':
      return (
        '<div class="grid2">' +
        tasks
          .map(([title, start, goal], i) =>
            btn(
              'task',
              title,
              '',
              '<span>' +
                String(i + 1).padStart(2, '0') +
                ' · ' +
                tr(title) +
                (db.done.includes(i) ? ' ✓' : '') +
                '<small>' +
                tr(goal) +
                '</small></span>',
              'result soft',
              i,
            ),
          )
          .join('') +
        '</div><div class="wrap extra">' +
        button('task', 'Iniciar sequência|Start sequence', 'Play', 'primary', db.sequence ?? 0) +
        button('resetTasks', 'Limpar progresso|Clear progress', 'Trash2', 'danger') +
        '</div>'
      )
    case 'exercise': {
      const n = db.sequence ?? 0,
        t = tasks[n],
        ok = passed(n)
      if (ok && !db.done.includes(n)) {
        db.done.push(n)
        S.saveProgress = true
      }
      return (
        H(t[0]) +
        '<p>' +
        tr(t[2]) +
        '</p>' +
        note(ok ? '✓ ' + tr(t[5]) : tr('Confira a configuração. |Check the configuration. ') + tr(t[4])) +
        (ok && n < 11
          ? button('task', 'Próxima atividade|Next activity', 'ArrowRight', 'primary', n + 1)
          : '') +
        '<div class="wrap">' +
        button('close', 'Voltar à cena|Back to scene', 'Orbit', 'soft') +
        bt(titles[t[3]] ? t[3] : 'catalog', 'Investigar|Investigate', 'Search') +
        button('stopTask', 'Sair|Exit', 'X') +
        '</div>'
      )
    }
    case 'finish':
      return (
        H('Continue explorando|Keep exploring') +
        note(
          'Investigue o que viu com uma atividade opcional.|Try an optional activity about what you just saw.',
        ) +
        bt('activities', ...titles.activities, 'primary')
      )
  }
}
export function learnAction(ctx, a, v, el) {
  const t = S.tour,
    db = S.db
  switch (a) {
    case 'typing':
      if (el.id === 'terms') {
        S.term = v
        $('#articles').innerHTML = articles(v)
      }
      return false
    case 'change':
      if (el.dataset.key === 'stop') {
        t.index = Number(v)
        playStop(ctx)
      } else if (el.dataset.key === 'mission') S.mission = v
      else return false
      break
    case 'startTour':
      if (t) exit(ctx)
      ctx.dismiss()
      S.tour = {
        n: Number(v || 0),
        index: 0,
        paused: false,
        auto: false,
        visits: new Set(),
        view: { ...S.view },
        id: S.selected,
        overridden: {},
      }
      S.clean = false
      playStop(ctx)
      break
    case 'pauseTour':
      if (t) {
        t.paused = true
        silence()
        ctx.scene.flight = null
      }
      break
    case 'resumeTour':
    case 'restartStop':
      if (t) playStop(ctx)
      break
    case 'auto':
      t.auto = !t.auto
      document.activeElement.blur()
      break
    case 'exitTour':
      exit(ctx)
      break
    case 'tourPrev':
      if (t.index > 0) t.index--
      playStop(ctx)
      break
    case 'tourNext':
      if (t.index < stops(t).length - 1) {
        t.index++
        playStop(ctx)
        document.activeElement?.blur()
      } else {
        if (t.visits.size >= Math.ceil(stops(t).length * 0.8) && !db.tours.includes(t.n)) {
          db.tours.push(t.n)
          ctx.save()
        }
        exit(ctx)
        ctx.open('finish')
      }
      break
    case 'detail':
      ctx.act('pauseTour')
      ctx.open('inspect')
      break
    case 'missionJump': {
      const m = missions[v]
      ctx.jump(Date.parse(m[5] + 'T00:00:00Z'))
      ctx.setTarget(m[1])
      ctx.open('inspect')
      ctx.focus(m[1])
      break
    }
    case 'task': {
      if (t) exit(ctx)
      ctx.closeModal()
      db.sequence = Number(v)
      S.tried = ''
      S.sentLight = false
      S.observed = ''
      S.panel = ''
      S.measure = null
      const entry = tasks[v]
      ctx.setTarget(entry[1])
      ctx.save()
      if ([3, 5, 8, 10].includes(+v)) S.lab = {}
      ctx.travel(ctx.home())
      break
    }
    case 'stopTask':
      db.sequence = null
      ctx.save()
      ctx.closeModal()
      break
    case 'resetTasks':
      S.confirm = 'progress'
      ctx.open('confirm')
      break
    default:
      return false
  }
  return true
}
