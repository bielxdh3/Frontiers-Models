import { S, snapshot, validate } from './store'
import { byId as B } from './catalog'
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
} from './ui'
import { result } from './panels'
const collections = {
  views: 'Vistas|Views',
  dates: 'Datas|Dates',
  notes: 'Diário|Journal',
  fav: 'Favoritos|Favorites',
  history: 'Medições|Measures',
}
const labels = {
  views: 'Salvar vista|Save view',
  dates: 'Marcar instante|Bookmark instant',
  notes: 'Anotar|Write note',
}
const filename = () => S.selected + '-' + new Date(S.clock.t).toISOString().slice(0, 10)
let url = '',
  audio,
  master,
  nodes = [],
  imported,
  recorder,
  videoUrl = '',
  recordTimer
function collection() {
  const k = S.list,
    items = S.db[k],
    q = norm(S.collectionQuery || '')
  return (
    items
      .map((x, i) => {
        const id = k === 'fav' ? x : x.id
        if (!norm([B[id].name, x.title, x.text].join(' ')).includes(q)) return ''
        if (k === 'fav')
          return (
            '<div class="row">' +
            result(B[x]) +
            btn('fav', 'Remover favorito|Remove favorite', 'StarOff', '', 'icon', x) +
            '</div>'
          )
        return (
          '<section class="nest extra"><div class="between"><b>' +
          esc(x.title) +
          '</b><small>' +
          name(x.id) +
          ' · ' +
          date(x.t, true) +
          ' UTC</small></div>' +
          (x.text
            ? '<p style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(x.text) + '</p>'
            : note(
                x.layers.relative ? 'Escala relativa|Relative scale' : 'Escala de exploração|Exploration scale',
              )) +
          '<div class="row">' +
          button('revisit', 'Revisitar|Revisit', 'Orbit', 'soft', i) +
          (k !== 'history'
            ? btn('edit', 'Editar|Edit', 'Pencil', '', 'icon', i) +
              btn('duplicate', 'Duplicar|Duplicate', 'Copy', '', 'icon', i)
            : '') +
          btn('delete', 'Excluir|Delete', 'Trash2', '', 'icon right danger', i) +
          '</div></section>'
        )
      })
      .join('') || note('Nenhum registro aqui.|No matching entries.')
  )
}
function shared() {
  return JSON.stringify({ version: 1, scene: snapshot(name(S.selected)) }, null, 2)
}
export function personal(id) {
  const db = S.db,
    k = S.list,
    edit = S.edit
  switch (id) {
    case 'album':
      return (
        tabs('collection', collections, k) +
        '<div class="between"><input id="findSaved" type="search" aria-label="' +
        tr('Pesquisar registros|Find entries') +
        '" placeholder="' +
        tr('Pesquisar|Search') +
        '" value="' +
        esc(S.collectionQuery || '') +
        '">' +
        (labels[k] ? button('create', labels[k], 'Plus', 'primary', k) : '') +
        button('clear', tr('Limpar |Clear ') + tr(collections[k]), 'Trash2', 'danger', k) +
        '</div><div id="saved">' +
        collection() +
        '</div><hr>' +
        note(
          'Dados locais. A exportação inclui suas notas, sem fotos ou vídeo. A cena compartilhada exclui suas notas.|Local data. Export includes notes without photos or video. Shared scenes exclude your notes.',
        ) +
        '<div class="wrap">' +
        button('export', 'Exportar JSON|Export JSON', 'Download', 'soft') +
        button('import', 'Importar|Import', 'Upload', 'soft') +
        bt('share', 'Compartilhar cena|Share view', 'Share2') +
        button('deleteAll', 'Apagar dados locais|Erase local data', 'Trash2', 'danger') +
        '</div><input id="file" type="file" accept=".json,application/json" hidden><p id="importError" class="error" role="alert"></p>'
      )
    case 'edit':
      return (
        H(labels[edit.kind]) +
        note(name(edit.item.id) + ' · ' + date(edit.item.t, true) + ' UTC') +
        '<label>' +
        tr('Título|Title') +
        '<input id="entryTitle" maxlength="80" class="block" value="' +
        esc(edit.item.title) +
        '" autofocus></label>' +
        (edit.kind === 'notes'
          ? '<label>' +
            tr('Observação|Observation') +
            '<textarea id="text" maxlength="1600">' +
            esc(edit.item.text) +
            '</textarea></label>'
          : edit.kind === 'views'
            ? toggle('restoreDate', 'Restaurar data original|Restore original date', edit.item.restore)
            : '') +
        '<p class="error" role="alert"></p>' +
        button('saveEntry', 'Salvar|Save', 'Check', 'primary') +
        note('Esc mantém o rascunho nesta sessão.|Esc keeps the draft in this session.')
      )
    case 'share':
      return (
        note(
          'Cena portátil. Reabra o arquivo em Meu observatório → Importar. Nenhum dado é enviado.|Portable scene. Reopen in My observatory → Import. No data is sent.',
        ) +
        '<textarea aria-label="JSON" id="public" readonly>' +
        esc(shared()) +
        '</textarea><div class="wrap">' +
        button('copy', 'Copiar|Copy', 'Copy', 'soft') +
        button('sceneFile', 'Baixar cena|Download scene', 'Download', 'primary') +
        '</div><p id="copyState"></p>'
      )
    case 'import':
      return imported.scene
        ? H('Cena|Scene') +
            note(name(imported.scene.id) + ' · ' + date(imported.scene.t, true) + ' UTC') +
            button('accept', 'Abrir cena|Open scene', 'Orbit', 'primary')
        : H('Substituir os dados locais?|Replace local data?') +
            Object.entries(collections)
              .map(([k, t]) => row(t, db[k].length + ' → ' + imported[k].length))
              .join('') +
            note(
              'Preferências e progresso também serão substituídos. Feche para cancelar.|Preferences and progress will also be replaced. Close to cancel.',
            ) +
            button('accept', 'Substituir dados|Replace data', 'Check', 'primary')
    case 'confirm':
      return (
        note(
          S.confirm === 'all'
            ? 'Apagar todas as notas, datas, vistas, medições, favoritos e progresso deste navegador?|Erase all notes, dates, views, measurements, favorites and progress from this browser?'
            : S.confirm === 'progress'
              ? 'Apagar o progresso das atividades e tours?|Clear activity and tour progress?'
              : typeof S.confirm === 'number'
                ? tr('Excluir |Delete ') + esc(db[k][S.confirm].title) + '?'
                : tr('Limpar a coleção |Clear collection ') + tr(collections[k]) + '?',
        ) +
        button('acceptDelete', 'Excluir|Delete', 'Trash2', 'danger soft') +
        button('close', 'Cancelar|Cancel')
      )
    case 'photoResult':
      return videoUrl
        ? '<video class="captured" controls src="' +
            videoUrl +
            '"></video><a download="observatory.webm" href="' +
            videoUrl +
            '">' +
            tr('Baixar vídeo|Download video') +
            '</a>'
        : url
          ? '<img class="captured" alt="' +
            tr('Prévia da captura|Capture preview') +
            '" src="' +
            url +
            '"><a class="gold" download="' +
            filename() +
            '.png" href="' +
            url +
            '">' +
            tr('Baixar PNG|Download PNG') +
            '</a>' +
            note('Texturas · Solar System Scope, CC BY 4.0')
          : note('Não foi possível capturar. Tente a qualidade baixa.|Unable to capture. Try low quality.')
  }
}
function revisit(ctx, x) {
  ctx.closeModal()
  if (x.restore !== false) ctx.jump(x.t)
  ctx.setTarget(x.id)
  if (x.layers) {
    Object.assign(S.p, x.layers)
    ctx.travel({ ...x.v })
  } else ctx.focus(x.id)
  S.panel = ''
  S.measure = null
}
function startEdit(ctx, kind, i = -1) {
  const item =
    i < 0
      ? kind === 'notes'
        ? { id: S.selected, t: S.clock.t, text: '', title: name(S.selected) }
        : snapshot(name(S.selected))
      : structuredClone(S.db[kind][i])
  if (S.edit?.kind !== kind || S.edit.index !== i || S.edit.item.id !== item.id)
    S.edit = { kind, index: i, item }
  ctx.open('edit')
}
function checkText(s) {
  return s.trim() && !/[<>\x00-\x08]/.test(s)
}
function stopAudio() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  nodes.forEach((n) => n.stop())
  nodes = []
  if (audio) audio.close().catch(() => {})
  audio = null
  S.audio = false
}
async function startAudio(ctx) {
  try {
    audio = new AudioContext()
    await audio.resume()
    master = audio.createGain()
    master.gain.value = 0.025
    master.connect(audio.destination)
    if (S.p.ambience)
      for (let f of [82.41, 123.47, 164.9]) {
        const o = audio.createOscillator()
        o.frequency.value = f
        o.connect(master)
        o.start()
        nodes.push(o)
      }
    S.audio = true
    if (!S.p.ambience && !S.p.feedback && !S.p.narrate) ctx.pref('feedback', true)
    ctx.render()
  } catch {
    stopAudio()
    ctx.toast('Áudio indisponível|Audio unavailable')
  }
}
document.addEventListener('click', (e) => {
  if (!S.audio || !S.p.feedback || !e.target.closest('button')) return
  const osc = audio.createOscillator(),
    g = audio.createGain()
  osc.frequency.value = 640
  g.gain.setValueAtTime(0.55, audio.currentTime)
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.08)
  osc.connect(g)
  g.connect(master)
  osc.start()
  osc.stop(audio.currentTime + 0.085)
})
function videoSupported() {
  return (
    typeof MediaRecorder !== 'undefined' &&
    !!HTMLCanvasElement.prototype.captureStream &&
    MediaRecorder.isTypeSupported('video/webm')
  )
}
export function photoBar() {
  const p = S.photo
  return (
    '<div class="glass photoBar"><div class="row">' +
    btn('leavePhoto', 'Sair da foto|Exit photo', 'X', '', 'icon') +
    btn('photoSettings', 'Composição|Composition', 'SlidersHorizontal', '', 'icon ' + (p.options ? 'on' : '')) +
    btn(
      'freezePhoto',
      S.clock.playing ? 'Pausar|Pause' : 'Retomar|Resume',
      S.clock.playing ? 'Pause' : 'Play',
      '',
      'icon',
    ) +
    button('capture', 'PNG', 'Camera', 'primary', '', p.recording ? 'disabled' : '') +
    (videoSupported()
      ? button('video', p.recording ? 'Parar|Stop' : 'Vídeo|Video', 'Video', p.recording ? 'danger' : '')
      : note('Vídeo indisponível|Video unavailable')) +
    '</div>' +
    (p.options
      ? '<div class="wrap">' +
        range('fov', 'FOV', 14, 65, p.fov, 1, '°') +
        range('exposure', 'Exposição|Exposure', 25, 200) +
        range('background', 'Fundo|Sky', 0, 100) +
        field(
          'aspect',
          'Formato|Aspect',
          { 0: 'Tela|Screen', 1: '1 ∶ 1', 1.77778: '16 ∶ 9', 0.8: '4 ∶ 5' },
          p.aspect,
        ) +
        '</div><div class="wrap">' +
        toggle('photoLabels', 'Nomes|Labels', S.p.labels !== 'none') +
        toggle('photoOrbits', 'Órbitas|Orbits', S.p.orbits !== 'none') +
        toggle('guides', 'Grade|Guides', p.guides) +
        toggle('caption', 'Legenda|Caption', p.caption) +
        (!S.failed ? toggle('hi', 'PNG até 2×|PNG up to 2×', p.hi) : '') +
        '</div><div class="row">' +
        button('shotEarth', 'Terra|Earth', 'Globe') +
        button('shotSaturn', 'Saturno|Saturn', 'Orbit') +
        note('Vídeo até 12 s|Video up to 12 s') +
        '</div>'
      : '') +
    '</div>'
  )
}
function compose(ctx, high = false) {
  const { scene } = ctx
  if (scene.el.width * scene.el.height > 16777216) throw Error('size')
  const previous = scene.factor
  let c
  try {
    if (high && scene.gl) {
      const ratio = Math.min(
        2 * previous,
        Math.sqrt(16000000 / (scene.w * scene.h)),
        scene.gl.capabilities.maxTextureSize / Math.max(scene.w, scene.h),
      )
      scene.factor = ratio
      scene.gl.setSize(Math.round(scene.w * ratio), Math.round(scene.h * ratio), false)
    }
    scene.draw()
    c = scene.snapshot()
  } finally {
    if (high && scene.gl) {
      scene.factor = previous
      scene.gl.setSize(Math.round(scene.w * previous), Math.round(scene.h * previous), false)
      scene.dirty = true
    }
  }
  const g = c.getContext('2d'),
    k = Math.max(12, Math.floor(c.width / 80))
  if (S.photo.caption) {
    g.fillStyle = '#020916c4'
    g.fillRect(0, c.height - k * 4, c.width, k * 4)
    g.fillStyle = '#fff'
    g.font = k + 'px sans-serif'
    g.fillText(
      name(S.selected) +
        ' · ' +
        date(S.clock.t, true) +
        ' UTC · ≈ ' +
        tr(S.p.relative ? 'Escala relativa|Relative scale' : 'Exploração|Exploration'),
      k,
      c.height - 2.4 * k,
      c.width - 2 * k,
    )
    g.fillStyle = '#b9c4d7'
    g.fillText(
      'Solar System Scope · CC BY 4.0 · solarsystemscope.com/textures',
      k,
      c.height - k,
      c.width - 2 * k,
    )
  }
  return c
}
function revoke() {
  if (url) URL.revokeObjectURL(url)
  if (videoUrl) URL.revokeObjectURL(videoUrl)
  url = videoUrl = ''
}
function stopVideo() {
  if (recorder?.state === 'recording') recorder.stop()
  if (S.photo) S.photo.recording = false
  clearTimeout(recordTimer)
}
let output,
  lastFrame = 0
function record(ctx) {
  const photo = S.photo
  try {
    const image = compose(ctx)
    output = document.createElement('canvas')
    const k = Math.min(1, 1280 / Math.max(image.width, image.height))
    output.width = Math.floor((image.width * k) / 2) * 2
    output.height = Math.floor((image.height * k) / 2) * 2
    const stream = output.captureStream(24),
      chunks = []
    recorder = new MediaRecorder(stream, { mimeType: 'video/webm' })
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      output = null
      if (S.photo !== photo) return
      if (chunks.length) {
        revoke()
        videoUrl = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }))
        ctx.open('photoResult')
      } else ctx.toast('Vídeo indisponível. Use PNG.|Video unavailable. Use PNG.')
    }
    recorder.onerror = stopVideo
    recorder.start()
    photo.recording = true
    photo.options = false
    recordTimer = setTimeout(stopVideo, 12000)
  } catch {
    stopVideo()
    ctx.toast('Não foi possível gravar. Use PNG.|Recording unavailable. Use PNG.')
  }
}
export function updateCapture(ctx) {
  if (output && S.photo?.recording && performance.now() - lastFrame > 41) {
    lastFrame = performance.now()
    try {
      output.getContext('2d').drawImage(compose(ctx), 0, 0, output.width, output.height)
    } catch {
      stopVideo()
    }
  }
}
export function personalAction(ctx, a, v, el) {
  const k = S.list,
    db = S.db,
    p = S.photo
  switch (a) {
    case 'typing':
      if (el.id === 'findSaved') {
        S.collectionQuery = v
        $('#saved').innerHTML = collection()
      }
      if (el.id === 'entryTitle') S.edit.item.title = v
      if (el.id === 'text') S.edit.item.text = v
      if (el.id === 'file' && el.files[0]) {
        const f = el.files[0]
        el.value = ''
        Promise.resolve()
          .then(async () => {
            if (f.size > 2000000) throw Error('size')
            const next = validate(JSON.parse(await f.text()))
            if (S.modal !== 'album' || !el.isConnected) return
            imported = next
            ctx.open('import')
          })
          .catch(() => {
            if ($('#importError'))
              $('#importError').textContent = tr(
                'Arquivo inválido. Use o formato JSON v1 até 2 MB. Nenhum registro alterado.|Invalid file. Use JSON v1 up to 2 MB. No records changed.',
              )
          })
      }
      if (el.dataset.key === 'fov') {
        p.fov = +v
        ctx.scene.dirty = true
      }
      return false
    case 'change': {
      const key = el.dataset.key
      if (key === 'restoreDate') S.edit.item.restore = v
      else if (['aspect', 'guides', 'caption', 'fov', 'hi'].includes(key)) p[key] = v
      else if (key === 'photoOrbits') S.p.orbits = v ? 'all' : 'none'
      else if (key === 'photoLabels') S.p.labels = v ? 'all' : 'none'
      else return false
      break
    }
    case 'view':
    case 'bookmark':
    case 'note':
    case 'create':
      startEdit(ctx, { view: 'views', bookmark: 'dates', note: 'notes' }[a] || v)
      break
    case 'edit':
      startEdit(ctx, k, Number(v))
      break
    case 'saveEntry': {
      const { kind, index, item } = S.edit
      if (!checkText(item.title) || (kind === 'notes' && !checkText(item.text))) {
        document.querySelector('#dialog .error').textContent = tr(
          'Preencha os campos sem sinais de maior ou menor.|Fill the fields without angle brackets.',
        )
        return false
      }
      if (index === -1) db[kind].unshift(item)
      else db[kind][index] = item
      S.list = kind
      S.edit = null
      ctx.save('Registro salvo|Entry saved')
      if (S.stack.at(-1)?.id === 'album') ctx.act('pop')
      else ctx.closeModal()
      break
    }
    case 'collection':
      S.collectionQuery = ''
      S.list = v
      break
    case 'duplicate': {
      const item = structuredClone(db[k][v])
      item.title = item.title.slice(0, 73) + ' (2)'
      db[k].unshift(item)
      ctx.save()
      break
    }
    case 'prevMark':
    case 'nextMark': {
      const list = db.dates.slice().sort((x, y) => (a === 'nextMark' ? x.t - y.t : y.t - x.t))
      const item = list.find((x) => (a === 'nextMark' ? x.t > S.clock.t : x.t < S.clock.t)) || list[0]
      if (item) {
        if (S.measure) {
          ctx.jump(item.t)
          ctx.closeModal()
        } else revisit(ctx, item)
      } else $('#dialog .error').textContent = tr('Marque um instante primeiro.|Bookmark an instant first.')
      break
    }
    case 'revisit':
      revisit(ctx, db[k][v])
      break
    case 'deleteAll':
    case 'clear':
    case 'delete':
      S.confirm = a === 'deleteAll' ? 'all' : a === 'clear' ? v : Number(v)
      ctx.open('confirm')
      break
    case 'acceptDelete':
      if (typeof S.confirm === 'number') db[k].splice(S.confirm, 1)
      else if (S.confirm === 'progress') {
        db.done = []
        db.tours = []
        db.sequence = null
      } else if (S.confirm === 'all') {
        for (let key of Object.keys(db)) if (Array.isArray(db[key])) db[key] = []
        db.sequence = null
        db.preset = null
      } else db[S.confirm] = []
      S.edit = null
      ctx.save()
      ctx.act('pop')
      break
    case 'export':
      download('observatory.json', JSON.stringify(db, null, 2), 'application/json')
      break
    case 'sceneFile':
      download(filename() + '.json', shared(), 'application/json')
      break
    case 'copy': {
      const text = $('#public')
      text.select()
      navigator.clipboard
        ?.writeText(text.value)
        .then(() => {
          if ($('#copyState')) $('#copyState').textContent = tr('Copiado|Copied')
        })
        .catch(() => {})
      $('#copyState').textContent = tr(
        'Texto selecionado. Use Copiar no seu dispositivo.|Text selected. Use Copy on your device.',
      )
      return false
    }
    case 'import':
      $('#file').click()
      return false
    case 'accept':
      if (imported.scene) revisit(ctx, imported.scene)
      else {
        S.db = imported
        S.p = { ...imported.p }
        S.edit = null
        ctx.closeModal()
        ctx.save('Dados importados|Data imported')
      }
      imported = null
      break
    case 'sound':
    case 'mute':
      if (S.audio) stopAudio()
      else startAudio(ctx)
      break
    case 'suspend':
      stopVideo()
      if (S.audio) stopAudio()
      break
    case 'photo':
      if (p) return false
      ctx.dismiss()
      ctx.closeModal()
      if (S.tour) ctx.act('pauseTour')
      S.photo = {
        options: false,
        aspect: 0,
        fov: 24,
        guides: false,
        caption: true,
        prev: { playing: S.clock.playing, view: { ...S.view }, selected: S.selected, p: { ...S.p } },
      }
      S.clock.playing = false
      S.p.labels = 'none'
      S.p.orbits = 'none'
      S.clean = false
      $('#toast').textContent = ''
      break
    case 'freezePhoto':
      S.clock.playing = !S.clock.playing
      break
    case 'photoSettings':
      p.options = !p.options
      break
    case 'shotEarth':
    case 'shotSaturn': {
      const id = a === 'shotEarth' ? 'earth' : 'saturn'
      S.selected = id
      ctx.focus(id)
      if (id === 'earth') S.view.yaw += 0.69
      break
    }
    case 'leavePhoto':
      stopVideo()
      revoke()
      S.clock.playing = p.prev.playing
      S.p = p.prev.p
      S.selected = p.prev.selected
      S.photo = null
      ctx.scene.flight = null
      S.view = p.prev.view
      break
    case 'capture': {
      try {
        compose(ctx, p.hi).toBlob((blob) => {
          if (S.photo !== p) return
          revoke()
          if (blob) url = URL.createObjectURL(blob)
          ctx.open('photoResult')
        }, 'image/png')
      } catch {
        ctx.toast('Falha na captura. Tente uma resolução menor.|Capture failed. Try a lower resolution.')
      }
      break
    }
    case 'video':
      if (p.recording) stopVideo()
      else record(ctx)
      break
    default:
      return false
  }
  return true
}
