// Seamless, non-astrometric illustration. Stable seeded grain, dust lanes and pinpoints.
import sharp from 'sharp'
let state = 77913
const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
const W = 3584,
  H = 1792,
  image = new Float32Array(W * H * 3)
const pix = (x, y) => (((x + W) % W) + W * ((y + H) % H)) * 3
const mix = (a, b, k) => a + (b - a) * k,
  smooth = t => t * t * (3 - 2 * t)
const table = Float32Array.from({ length: 512 * 512 }, () => random())
function n(x, y, p) {
  x = (x + 5) * p
  y = (y + 5) * p
  const i = x | 0,
    j = y | 0,
    k = smooth(x - i),
    l = smooth(y - j)
  const a = i % p,
    b = (i + 1) % p,
    c = (j % p) * 512,
    d = ((j + 1) % p) * 512
  return mix(mix(table[a + c], table[b + c], k), mix(table[a + d], table[b + d], k), l)
}
function fbm(x, y) {
  return (
    0.35 * n(x, y, 8) +
    0.23 * n(x, y, 16) +
    0.17 * n(x, y, 32) +
    0.1 * n(x, y, 64) +
    0.07 * n(x, y, 128) +
    0.05 * n(x, y, 256) +
    0.03 * n(x, y, 512)
  )
}
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const a = x / W,
      b = y / H
    const I = pix(x, y)
    const xx = a + 0.06 * (n(a, b, 8) - 0.5),
      yy = b + 0.08 * (n(a + 0.5, b, 8) - 0.5)
    const broad = fbm(xx, yy)
    const structure = fbm(a + 0.06 * broad, b + 0.18 * broad)
    const arm = b - 0.47 + 0.215 * Math.sin(Math.PI * 2 * (a - 0.49)) + 0.13 * (broad - 0.5)
    const haze = Math.pow(Math.max(0.02, (structure - 0.23) * 2.4), 2.5) * Math.exp(-arm * arm * 24)
    const strip = Math.pow(Math.max(0, (broad - 0.23) * 2.4), 2.7) * Math.exp(-arm * arm * 160)
    const clouds = 0.8 * haze + strip * 0.8
    const grain = random() - 0.5
    const base = 2 + Math.pow(broad, 2) * 7 + grain * 1.9
    image[I] = base + clouds * 10
    image[I + 1] = base * 1.46 + clouds * 16
    image[I + 2] = base * 2.9 + clouds * 25
  }
function star(x, y, amp, r, colors, spark = false) {
  const size = Math.ceil(r * (spark ? 8 : 2))
  for (let j = -size; j <= size; j++)
    for (let i = -size; i <= size; i++) {
      const dx = i - (x % 1),
        dy = j - (y % 1),
        d2 = (dx * dx + dy * dy) / (r * r)
      const value =
        amp *
        (Math.exp(-d2 * 1.9) +
          (spark ? 0.11 * Math.exp(-d2 * 0.095) + 0.07 * Math.exp(-Math.abs(dx * dy) * 2 - d2 * 0.025) : 0))
      const index = pix(Math.floor(x) + i, Math.floor(y) + j)
      for (let k = 0; k < 3; k++) image[index + k] += colors[k] * value
    }
}
const palette = [
  [0.66, 0.79, 1],
  [0.88, 0.94, 1],
  [0.96, 0.95, 1],
  [0.5, 0.72, 1],
  [1, 0.86, 0.73],
]
for (let i = 0; i < 39000; i++) {
  const x = random() * W,
    y = random() * H
  const boost = i < 10500,
    bright = i < 105,
    amp = bright ? 240 + random() * 300 : boost ? 30 + 165 * random() ** 2 : 8 + random() * 60
  const radius = (bright ? 1.3 : boost ? 0.7 : 0.5) + random() * (bright ? 1 : 0.75)
  star(x, y, amp, radius, palette[Math.floor(random() * 5)], bright)
}
await sharp(Buffer.from(new Uint8ClampedArray(image)), { raw: { width: W, height: H, channels: 3 } })
  .webp({ quality: 93, effort: 5 })
  .toFile('public/maps/sky.webp')
const size = 256
const source = Buffer.alloc(size * size * 3)
for (let j = 0; j < size; j++)
  for (let i = 0; i < size; i++) {
    const a = i / size,
      b = j / size,
      k = (i + j * size) * 3
    source[k] = Math.max(0, Math.min(255, ((fbm(a, b) - 0.5) * 2 + 0.5) * 255))
    source[k + 1] = random() * 255
    source[k + 2] = n(a, b, 32) * 255
  }
await sharp(source, { raw: { width: size, height: size, channels: 3 } })
  .png()
  .toFile('public/maps/noise.png')
