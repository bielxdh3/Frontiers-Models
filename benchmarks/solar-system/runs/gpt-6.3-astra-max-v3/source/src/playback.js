import { clamp, lerp, mix, TAU } from './math.js'

// The history owns its data. Only the interpolated copy is ever presented
// to the renderer, picking code and camera projectors.
export function captureFrame(g) {
  return {
    at: g.elapsed,
    time: g.time,
    span: g.cam.span,
    center: g.cam.center.slice(),
    nova: structuredClone(g.nova),
    rocks: g.rocks?.slice(),
    bodies: g.bodies.map((b) => {
      const { spatial, voxels, cache, ...keep } = b
      return {
        ...keep,
        p: b.p.slice(),
        v: b.v.slice(),
        axis: b.axis.slice(),
        cloud: b.cloud?.slice(),
        band: b.band?.slice(),
      }
    }),
  }
}
function tween(prev, next, t, stride, pool) {
  if (!prev || !next || prev.length !== next.length) return prev
  const dest = pool?.length === prev.length ? pool : new Float32Array(prev.length)
  dest.set(prev)
  for (let j = 0; j < prev.length; j += stride) {
    for (let i = j; i < j + 3; i++) dest[i] = mix(prev[i], next[i], t)
    if (stride === 16) dest[j + 7] = mix(prev[j + 7], next[j + 7], t)
  }
  return dest
}
export function seek(g) {
  const i = g.history.findIndex((f) => f.at >= g.cursor)
  if (i < 0) {
    g.replay()
    return
  }
  const a = g.history[Math.max(0, i - 1)],
    b = g.history[i]
  const t = clamp((g.cursor - a.at) / Math.max(0.00001, b.at - a.at))
  const old = g.bodies
  g.bodies = a.bodies.map((src) => {
    const dst = b.bodies.find((o) => o.key === src.key)
    if (!dst || !!src.frozen !== !!dst.frozen) return { ...src }
    const prev = old.find((o) => o.key === src.key && o.interpolated)
    const phase = src.phase + t * Math.atan2(Math.sin(dst.phase - src.phase), Math.cos(dst.phase - src.phase))
    return {
      ...src,
      phase,
      p: lerp(src.p, dst.p, t),
      v: lerp(src.v, dst.v, t),
      cloud: tween(src.cloud, dst.cloud, t, 16, prev?.cloud),
      band: tween(src.band, dst.band, t, 16, prev?.band),
      interpolated: src.cloud?.length === dst.cloud?.length && src.band?.length === dst.band?.length,
    }
  })
  g.time = mix(a.time, b.time, t)
  g.nova = a.nova && b.nova ? { ...a.nova, r: mix(a.nova.r, b.nova.r, t) } : a.nova
  g.rocks = tween(a.rocks, b.rocks, t, 12, g.playRocks)
  g.playRocks = g.rocks
  if (!g.cam.manual) {
    g.cam.center = lerp(a.center, b.center, t)
    g.cam.goal = g.cam.span = mix(a.span, b.span, t)
  }
}
