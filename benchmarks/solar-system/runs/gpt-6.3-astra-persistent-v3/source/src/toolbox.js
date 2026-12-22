import { $, btn, rangeFill } from './ui.js'
import { icon } from './icons.js'
import { t, number, name } from './i18n.js'
import { catalog, solarKeys, isStar } from './catalog.js'
import { G, clamp } from './math.js'
import { escape } from './impact.js'
import { preview } from './resources.js'
import { maps, alias } from './textures.js'

export const tools = [
  [
    'hand',
    'Hand',
    'Mão',
    'Drag a world and release in motion. Pull its handle to aim.',
    'Arraste e solte em movimento. Puxe a alça para mirar.',
  ],
  [
    'launch',
    'Launch',
    'Lançar',
    'Click a target to fire. The speed is measured at impact.',
    'Clique no alvo para disparar. A velocidade é a do impacto.',
  ],
  [
    'pull',
    'Pull',
    'Puxar',
    'Hold to draw matter toward you. Shift pushes it away.',
    'Segure para atrair matéria. Shift afasta.',
  ],
  [
    'spin',
    'Spin',
    'Girar',
    'Drag around a world to spin it up. Reverse to brake.',
    'Arraste em volta de um astro. Inverta para frear.',
  ],
  [
    'bodies',
    'Bodies',
    'Corpos',
    'Click to place. Drag to give the new body a push.',
    'Clique para criar. Arraste para dar impulso.',
  ],
  [
    'swarm',
    'Swarm',
    'Enxame',
    'Paint a stream of rocks in the direction of their flight.',
    'Pinte uma chuva de rochas na direção do voo.',
  ],
  [
    'ring',
    'Ring',
    'Anel',
    'Drag from the planet out to the edge of a new ring.',
    'Arraste do planeta até a borda do novo anel.',
  ],
  [
    'sculpt',
    'Sculpt',
    'Esculpir',
    'Draw with rock in paused time. Play to let gravity take over.',
    'Desenhe com rocha em pausa. Dê play para soltar.',
  ],
  [
    'laser',
    'Laser',
    'Laser',
    'Hold and sweep across matter. Stay still to drill through.',
    'Segure e percorra a superfície. Pare para perfurar.',
  ],
  [
    'slice',
    'Slice',
    'Fatiar',
    'Draw a line through a world to split it along that plane.',
    'Trace uma linha pelo astro para dividi-lo nesse plano.',
  ],
  [
    'bomb',
    'Bomb',
    'Bomba',
    'Hold to charge. Release to detonate.',
    'Segure para carregar. Solte para detonar.',
  ],
  [
    'hole',
    'Black hole',
    'Buraco negro',
    'Click to place a black hole. Click it again to remove it.',
    'Clique para criar um buraco negro. Clique nele para remover.',
  ],
  [
    'mass',
    'Mass',
    'Massa',
    'Select a body and adjust its mass and radius.',
    'Selecione um corpo para alterar a massa e o raio.',
  ],
  [
    'heat',
    'Heat',
    'Calor',
    'Hold to melt the surface. Hold Shift to freeze it.',
    'Segure para derreter a superfície. Shift congela.',
  ],
  [
    'material',
    'Material',
    'Material',
    'Choose a material and click a world to change its density.',
    'Escolha um material e clique no astro para mudar a densidade.',
  ],
  [
    'clone',
    'Clone',
    'Clonar',
    'Drag a copy away from a world or a clump of debris.',
    'Arraste uma cópia de um astro ou de seus fragmentos.',
  ],
  [
    'gravity',
    'Gravity',
    'Gravidade',
    'Change the strength of gravity everywhere.',
    'Mude a força da gravidade em todo o universo.',
  ],
  [
    'supernova',
    'Supernova',
    'Supernova',
    'Click a star to collapse it. Empty skies get a new star.',
    'Clique numa estrela para implodi-la. Se não houver, crie uma.',
  ],
  [
    'anti',
    'Antimatter',
    'Antimatéria',
    'Place a piece on a surface or in its path.',
    'Coloque um pedaço na superfície ou no caminho do astro.',
  ],
  [
    'xray',
    'X-ray',
    'Raio X',
    'Click a body to see its layers. Rotate the section below.',
    'Clique no astro para ver as camadas. Gire a seção abaixo.',
  ],
]
export const scenarios = [
  ['Slow encounter', 'Encontro lento'],
  ['Grazing blow', 'De raspão'],
  ['Fast head-on', 'Choque frontal'],
  ['Birth of the Moon', 'Nascimento da Lua'],
  ['Planet and black hole', 'Planeta e buraco negro'],
  ['The Moon falls', 'A queda da Lua'],
  ['The intruder', 'O intruso'],
  ['Doughnut world', 'Mundo em anel'],
  ['Earth meets Jupiter', 'Terra e Júpiter'],
  ['Asteroid storm', 'Chuva de asteroides'],
  ['Two suns', 'Dois sóis'],
  ['The Sun is gone', 'O Sol desapareceu'],
]
export const defaults = () => ({
  projectile: 'mars',
  speed: 0,
  requestedSpeed: null,
  angle: 32,
  force: 1,
  spin: 1,
  create: 'earth',
  orbit: false,
  density: 1,
  ice: 'ice',
  brush: 0.088,
  power: 1,
  spread: 0.83,
  core: 'core',
  hole: 5.52,
  mass: 1,
  radius: 1,
  temp: 1,
  mat: '0',
  gravity: 1,
  anti: 0.215,
  cut: 0,
})
export const forbidden = (tool, b) =>
  !b
    ? false
    : b.kind === 'hole'
      ? ['laser', 'slice', 'bomb', 'heat', 'material', 'spin', 'anti', 'xray'].includes(tool)
      : isStar(b)
        ? ['slice', 'material'].includes(tool)
        : false
const names = (key) => name({ key })
const percent = (x) => Math.round(x * 100) + '%'
const factor = (x) => number(x, 2) + '×'
const degrees = (x) => number(x) + '°'
const matNames = [
  t('Rock', 'Rocha'),
  t('Iron', 'Ferro'),
  t('Ice', 'Gelo'),
  t('Lava', 'Lava'),
  t('Gas', 'Gás'),
]
function list(words, values) {
  return words.map((text, i) => [values ? values[i] : String(i), text])
}

export class Toolbox {
  constructor(box) {
    this.box = box
    this.settings = box.opts
    const nav = $('tools')
    nav.replaceChildren()
    for (let i = 0; i < 5; i++) {
      const section = document.createElement('div')
      section.className = 'family'
      for (const [key, en, br, info, infoPt] of tools.slice(i * 4, i * 4 + 4)) {
        const button = btn(document.createElement('button'), key, t(en, br), t(info, infoPt))
        button.dataset.tool = key
        button.onclick = () => {
          button.blur()
          box.app.input(() => box.choose(key))
        }
        section.appendChild(button)
      }
      nav.appendChild(section)
    }
    $('presets').innerHTML =
      '<div class="panelhead"><h2>' +
      t('Scenarios', 'Cenários') +
      '</h2><button class="close" aria-label="' +
      t('Close', 'Fechar') +
      '">' +
      icon('close') +
      '</button></div><div class="sceneGrid"></div>'
    $('presets').querySelector('.close').onclick = () => this.presets(false)
    for (const [j, pair] of scenarios.entries()) {
      const button = document.createElement('button')
      button.dataset.scene = j
      const label = t(...pair)
      button.setAttribute('aria-label', label)
      button.innerHTML = '<i>' + String(j + 1).padStart(2, '0') + '</i>' + label
      button.onclick = () => {
        this.presets(false)
        box.app.input(() => box.scenario(j))
      }
      $('presets').querySelector('.sceneGrid').appendChild(button)
    }
    this.render()
  }
  presets(visible) {
    $('presets').hidden = !visible
    $('scenarios').classList.toggle('active', visible)
    $('panel').hidden = visible || !!this.box.replay
  }
  updateTarget(b) {
    if (b?.id === this.lastId && this.box.tool === this.lastTool) return
    this.render()
  }
  render() {
    const box = this.box,
      tool = box.tool,
      o = box.opts
    const info = tools.find((row) => row[0] === tool)
    const el = $('panel'),
      b = box.selected()
    this.lastId = b?.id
    this.lastTool = tool
    for (const item of $('tools').querySelectorAll('[data-tool]')) {
      const active = item.dataset.tool === tool
      item.classList.toggle('active', active)
      item.setAttribute('aria-pressed', active)
    }
    const block = forbidden(tool, b)
    const panelTitle = t(info[1], info[2])
    el.innerHTML =
      '<div class="panelhead">' +
      icon(tool) +
      '<h2>' +
      panelTitle +
      '</h2></div><p>' +
      t(info[3], info[4]) +
      '</p>'
    if (block) {
      const message = document.createElement('div')
      message.className = 'hint'
      message.textContent = t('Unavailable on ', 'Indisponível em ') + name(b)
      el.appendChild(message)
    }
    const row = (label, extra = '') => {
      const r = document.createElement('div')
      r.className = 'setting'
      if (label)
        r.innerHTML = '<div class="line"><span>' + label + '</span><output>' + extra + '</output></div>'
      el.appendChild(r)
      return r
    }
    const slider = (id, label, min, max, step, fmt = factor, disabled = false) => {
      o[id] = clamp(+o[id], min, max)
      const r = row(label, fmt(o[id])),
        s = document.createElement('input')
      Object.assign(s, {
        type: 'range',
        min,
        max,
        step,
        value: o[id],
        disabled: disabled || block,
        id: 'opt-' + id,
      })
      s.setAttribute('aria-label', label)
      s.dataset.tip = label
      s.oninput = () => {
        o[id] = +s.value
        if (id === 'speed') o.requestedSpeed = o.speed
        rangeFill(s)
        r.querySelector('output').textContent = fmt(o[id])
        box.app.input(() => box.adjust(id))
      }
      r.appendChild(s)
      rangeFill(s)
    }
    const options = (id, label, items) => {
      const r = row(label)
      r.classList.add('segmented')
      for (const [value, txt] of items) {
        const el = document.createElement('button')
        el.dataset.value = value
        el.dataset.tip = txt
        el.textContent = txt
        el.classList.toggle('active', o[id] === value)
        el.setAttribute('aria-pressed', o[id] === value)
        el.onclick = () => {
          o[id] = value
          box.adjust(id)
          this.render()
        }
        r.appendChild(el)
      }
    }
    const action = (label, cb, disabled = false) => {
      const el = document.createElement('button')
      el.className = 'action'
      el.textContent = label
      el.dataset.tip = label
      el.onclick = cb
      el.disabled = disabled
      row().appendChild(el)
      return el
    }
    const pick = (id, keys) => {
      const r = row()
      r.classList.add('picker')
      for (const key of keys) {
        const e = document.createElement('button')
        const label = names(key)
        e.setAttribute('aria-label', label)
        e.dataset.body = key
        e.dataset.tip = label
        e.classList.toggle('selected', o[id] === key)
        const src = maps[alias[key] || key][0]
        e.innerHTML = '<i class="' + key + '" style="background-image:url(' + preview(src) + ')"></i>'
        e.onclick = () => {
          o[id] = key
          box.adjust(id)
          this.render()
        }
        r.appendChild(e)
      }
    }
    switch (tool) {
      case 'hand':
        if (b) {
          const line = row(t('Selected', 'Seleção'), name(b))
          line.classList.add('compact')
        }
        break
      case 'launch': {
        const keys = ['vesta', 'iron', 'moon', 'mars', 'earth', 'jupiter']
        pick('projectile', keys)
        row(t('Projectile', 'Projétil'), names(o.projectile)).classList.add('compact')
        const target = box.hoverBody || b || catalog.earth,
          shot = catalog[o.projectile]
        const v = escape((target.mu + shot.mu) * box.world.gravity, target.r + shot.r)
        // A flyover of a massive target must not change the user's chosen speed.
        o.speed = o.requestedSpeed ?? 0
        slider(
          'speed',
          t('Impact speed', 'Velocidade de impacto'),
          Math.ceil(v * 10) / 10,
          Math.ceil(Math.max(70, v * 3)),
          0.1,
          (v) => number(v, 1) + ' km/s',
        )
        slider('angle', t('Impact angle', 'Ângulo de impacto'), 0, 83, 1, degrees)
        break
      }
      case 'pull':
        slider('force', t('Strength', 'Intensidade'), 0.1, 3, 0.05)
        break
      case 'spin':
        slider('spin', t('Torque', 'Torque'), 0.1, 3, 0.05)
        break
      case 'bodies': {
        const r = row(t('Body', 'Corpo'))
        const s = document.createElement('select')
        s.id = 'catalog'
        s.setAttribute('aria-label', t('Body', 'Corpo'))
        const keys = [...solarKeys, 'red', 'blue', 'iron', 'chunk']
        s.innerHTML = keys.map((k) => '<option value="' + k + '">' + names(k) + '</option>').join('')
        s.value = o.create
        s.onchange = () => {
          o.create = s.value
          s.blur()
          this.render()
        }
        r.appendChild(s)
        pick('create', ['earth', 'moon', 'mars', 'jupiter', 'saturn', 'sun'])
        options('orbit', t('Motion', 'Movimento'), [
          [false, t('At rest', 'Em repouso')],
          [true, t('In orbit', 'Em órbita')],
        ])
        action(t('Load Solar System', 'Carregar Sistema Solar'), () => box.restoreSolar())
        break
      }
      case 'swarm':
        slider('density', t('Density', 'Densidade'), 0.25, 3, 0.25)
        break
      case 'ring':
        options('ice', t('Grains', 'Grãos'), [
          ['ice', matNames[2]],
          ['rock', matNames[0]],
        ])
        break
      case 'sculpt':
        slider('brush', t('Brush size', 'Tamanho do pincel'), 0.035, 0.22, 0.005, percent)
        action(t('Release to gravity', 'Soltar na gravidade'), () => box.releaseShape(), !box.painting)
        break
      case 'laser':
        slider('power', t('Power', 'Potência'), 0.25, 3, 0.05)
        break
      case 'slice':
        slider('spread', t('Separation', 'Separação'), 0, 1.6, 0.02, percent)
        break
      case 'bomb':
        options('core', t('Depth', 'Profundidade'), [
          ['surface', t('Surface', 'Superfície')],
          ['core', t('Core', 'Núcleo')],
        ])
        row(t('Charge', 'Carga'), '0%').innerHTML += '<div class="charge"><i></i></div>'
        break
      case 'hole':
        slider('hole', t('Mass', 'Massa'), -1, 7.2, 0.01, (x) =>
          x < 4 ? number(10 ** x, 1) + ' M⊕' : number(10 ** x / 332946, 2) + ' M☉',
        )
        break
      case 'mass':
        row(t('Body', 'Corpo'), b ? name(b) : t('Select a body', 'Selecione')).classList.add('compact')
        slider('mass', t('Mass', 'Massa'), 0.05, 8, 0.01, factor, !b)
        slider('radius', t('Radius', 'Raio'), 0.1, 4, 0.01, factor, !b)
        break
      case 'heat':
        slider('temp', t('Intensity', 'Intensidade'), 0.1, 3, 0.05)
        break
      case 'material':
        options('mat', '', list(matNames))
        break
      case 'gravity':
        slider('gravity', t('Gravity', 'Gravidade'), 0, 10, 0.05)
        action(t('Restore 1×', 'Restaurar 1×'), () => {
          o.gravity = 1
          box.adjust('gravity')
          this.render()
        })
        break
      case 'anti':
        slider('anti', t('Radius', 'Raio'), 0.08, 0.52, 0.01, percent)
        break
      case 'xray':
        slider('cut', t('Plane angle', 'Ângulo do plano'), -85, 85, 1, degrees)
        break
    }
    if (tool !== 'bomb' && el.lastElementChild.tagName === 'P') el.lastElementChild.style.marginBottom = '0'
    if (tool === 'hand' && !b) el.classList.add('quiet')
    else el.classList.remove('quiet')
  }
}
