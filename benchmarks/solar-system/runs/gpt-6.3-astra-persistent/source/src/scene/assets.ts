import { assetPath } from '../assetPath'
import * as T from 'three'
import { catalog, mapped, type Id } from '../science/catalog'
export const seed = (n: number) => () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
export const hash = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 309)
function procedural(key: string) {
  const id = key as Id,
    r = seed(hash(key))
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const g = c.getContext('2d')!
  if (key === 'sky') {
    g.fillStyle = '#030611'
    g.fillRect(0, 0, 512, 256)
    for (let k = 0; k < 420; k++) {
      g.globalAlpha = r()
      g.fillStyle = '#c1d2ff'
      g.fillRect(r() * 512, r() * 256, 0.7, 0.7)
    }
  } else if (key === 'rings') {
    for (let i = 0; i < 512; i++) {
      g.fillStyle = '#998975'
      g.globalAlpha = (i < 140 ? 0.32 : i < 350 ? 0.92 : i < 380 ? 0.03 : 0.57) * (0.74 + r() * 0.26)
      g.fillRect(i, 0, 1, 256)
    }
  } else if (key === 'noise') {
    const pixels = g.createImageData(512, 256)
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = r() * 255
      pixels.data[i + 3] = 255
    }
    g.putImageData(pixels, 0, 0)
  } else if (catalog[id]) {
    const illus = [
      'moon',
      'vesta',
      'mercury',
      'comet',
      'phobos',
      'deimos',
      'ganymede',
      'callisto',
      'ceres',
      'umbriel',
      'miranda',
      'oberon',
    ]
    const gaseous = ['venus', 'saturn', 'jupiter', 'titan', 'uranus', 'neptune'].includes(key)
    g.fillStyle = id === 'earth' ? '#193d85' : catalog[id].color
    g.fillRect(0, 0, 512, 256)
    if (id === 'earth') {
      // Schematic outlines when the local Blue Marble derivatives are missing.
      g.fillStyle = '#558364'
      for (const path of [
        [
          [17, 36],
          [83, 25],
          [191, 42],
          [142, 94],
          [107, 100],
          [90, 64],
        ],
        [
          [137, 110],
          [205, 130],
          [155, 208],
          [152, 164],
        ],
        [
          [243, 101],
          [270, 84],
          [330, 126],
          [284, 180],
          [271, 142],
          [241, 137],
        ],
        [
          [245, 84],
          [305, 33],
          [502, 39],
          [430, 77],
          [407, 117],
          [367, 85],
          [335, 92],
          [315, 74],
        ],
        [
          [423, 144],
          [466, 132],
          [481, 168],
          [421, 175],
        ],
      ]) {
        g.beginPath()
        path.forEach(([x, y]) => g.lineTo(x, y))
        g.fill()
      }
    }
    for (let i = 0; i < 3000; i++) {
      const x = r() * 512,
        y = r() * 256,
        s = 1 + 22 * r() ** 4
      g.fillStyle = r() > 0.5 ? '#fffcf5' : id === 'io' ? '#801401' : '#100d14'
      g.globalAlpha = 0.016 + r() * (id === 'sun' ? 0.21 : 0.105)
      g.beginPath()
      g.ellipse(
        x,
        y,
        gaseous ? 100 : s,
        gaseous ? r() * 7 : s * 0.64,
        gaseous ? 0.01 : r() * 3,
        0,
        Math.PI * 2,
      )
      g.fill()
    }
    if (gaseous) {
      for (let y = 0; y < 256; y++) {
        const wave = Math.sin(y * 0.2) + Math.sin(y * 0.63) * 0.36
        g.fillStyle = wave > 0 ? '#692f15' : 'white'
        g.globalAlpha = Math.abs(wave) * (id === 'jupiter' ? 0.26 : 0.08)
        g.fillRect(0, y, 512, 1)
      }
      if (id === 'jupiter') {
        g.fillStyle = '#aa4021'
        g.globalAlpha = 0.7
        g.beginPath()
        g.ellipse(222, 160, 31, 14, 0, 0, Math.PI * 2)
        g.fill()
      }
    }
    if (illus.includes(id) || id === 'io') {
      for (let i = 0; i < 1400; i++) {
        const x = r() * 512,
          y = r() * 256,
          s = 0.4 + r() ** 7 * (id === 'io' ? 6 : 11)
        g.globalAlpha = r() * 0.52 + 0.07
        g.beginPath()
        g.arc(x, y, s, 0, Math.PI * 2)
        const grad = g.createLinearGradient(x, y - s, x, y + s)
        grad.addColorStop(0, '#0c0809')
        grad.addColorStop(0.8, id === 'io' ? '#4f231a' : '#776e65')
        grad.addColorStop(1, '#fff3cc')
        g.fillStyle = grad
        g.fill()
        g.strokeStyle = '#ffefdc'
        g.lineWidth = 0.5
        g.stroke()
      }
    }
    if (['europa', 'enceladus', 'ariel', 'miranda', 'titania', 'triton'].includes(id)) {
      for (let i = 0; i < 90; i++) {
        const x = r() * 512,
          y = r() * 256
        g.globalAlpha = 0.1 + r() * 0.36
        g.strokeStyle = id === 'europa' ? '#683619' : '#4f7889'
        g.lineWidth = 0.2 + r()
        g.beginPath()
        g.moveTo(x, y)
        g.quadraticCurveTo(x + r() * 64, y + r() * 55, x + 80 * r(), y + 110 * r() - 55)
        g.stroke()
      }
    }
    if (id === 'pluto' || id === 'charon' || id === 'mars') {
      g.globalAlpha = 0.68
      g.fillStyle = id === 'charon' ? '#823919' : '#fff5ec'
      g.beginPath()
      g.ellipse(
        id === 'pluto' ? 200 : 256,
        id === 'pluto' ? 134 : 0,
        id === 'pluto' ? 46 : 350,
        id === 'pluto' ? 38 : 40,
        0.18,
        0,
        Math.PI * 2,
      )
      g.fill()
    }
  }
  const map = new T.CanvasTexture(c)
  return map
}
const colorMap = (name: string) => !['sky', 'noise', 'clouds'].includes(name)
export const pathFor = (key: string, full = false) =>
  assetPath(
    '/maps/' +
      key +
      (full || ['rings', 'sky', 'noise'].includes(key) ? '' : '-small') +
      (key === 'noise' ? '.png' : '.webp'),
  )
export class Assets {
  low = new Map<string, T.Texture>()
  high = new Map<string, T.Texture>()
  pending = new Set<string>()
  failed = new Set<string>()
  fallback = new Set<string>()
  disposed = false
  constructor(private update: () => void) {}
  private setup(map: T.Texture, name: string) {
    map.colorSpace = colorMap(name) ? T.SRGBColorSpace : T.NoColorSpace
    map.wrapS = T.RepeatWrapping
    if (['sky', 'noise'].includes(name)) map.wrapT = T.RepeatWrapping
    map.anisotropy = name === 'rings' ? 4 : 2
    map.needsUpdate = true
    return map
  }
  get(key: string, high = false): T.Texture {
    const real = mapped.includes(key as Id) || ['rings', 'clouds', 'night', 'noise', 'sky'].includes(key)
    const full = real && high && !['rings', 'noise', 'sky'].includes(key)
    const cache = full ? this.high : this.low
    const existing = cache.get(key)
    if (existing) return existing
    const path = pathFor(key, full)
    if (real && !this.pending.has(path) && !this.failed.has(path)) {
      this.pending.add(path)
      const im = new Image()
      let done = false
      const finish = (ok: boolean) => {
        if (done) return
        done = true
        clearTimeout(timer)
        im.onload = im.onerror = null
        if (this.disposed) return
        this.pending.delete(path)
        if (ok) {
          cache.get(key)?.dispose()
          cache.set(key, this.setup(new T.Texture(im), key))
          this.fallback.delete(key)
        } else {
          this.failed.add(path)
          if (!full) this.fallback.add(key)
        }
        this.update()
      }
      const timer = window.setTimeout(() => finish(false), 12000)
      im.onload = () => finish(true)
      im.onerror = () => finish(false)
      im.src = path
    }
    if (full) return this.get(key)
    // Placeholder is separate from real textures to allow a retry after failure.
    let placeholder = this.low.get('_' + key)
    if (!placeholder) {
      placeholder = this.setup(procedural(key), key)
      this.low.set('_' + key, placeholder)
    }
    return placeholder
  }
  retry() {
    this.failed.clear()
    this.update()
  }
  dispose() {
    this.disposed = true
    for (const map of [this.low, this.high]) {
      map.forEach(m => m.dispose())
      map.clear()
    }
  }
}
