import * as T from 'three'
import { catalog, host, type Id } from '../science/catalog'
import {
  add,
  clamp,
  dot,
  lightDirection,
  mix,
  mod,
  mul,
  norm,
  pole,
  RAD,
  sub,
  unit,
  world,
  type Positions,
  type Vec,
} from '../science/orbit'
import { extent, radius } from '../science/scale'
import { overview, type Camera } from '../state'

export type Rect = { x: number; y: number; w: number; h: number }
export interface SceneSize extends Rect {
  width: number
  height: number
  portrait: boolean
}
export function angleView(direction: Vec) {
  const v = unit(direction)
  return { yaw: Math.atan2(v[0], v[2]) / RAD, pitch: Math.asin(clamp(v[1], -1, 1)) / RAD }
}
export const aim = (id: Id, position: Vec, mode: Camera['mode'] = 'focus', azimuth = 51): Camera => {
  const light = angleView(world(lightDirection(position)))
  let { yaw, pitch } =
    id === 'sun'
      ? { yaw: 34, pitch: 13 }
      : mode === 'system'
        ? { yaw: light.yaw + 36, pitch: 48 }
        : {
            yaw: light.yaw + azimuth,
            pitch: clamp(light.pitch * 0.65 + (id === 'saturn' ? 22 : 12), -70, 70),
          }
  if (id === 'saturn' && mode !== 'system') {
    const N = world(pole(id)),
      sun = world(lightDirection(position))
    const l = dot(N, sun),
      up = l > 0 ? 1 : -1
    const x = unit(sub(sun, mul(N, l)))
    const y = new T.Vector3(...N).cross(new T.Vector3(...x)).toArray()
    const inPlane = add(mul(x, Math.cos(azimuth * RAD)), mul(y, Math.sin(azimuth * RAD)))
    const d = angleView(add(inPlane, mul(N, 0.47 * up)))
    yaw = d.yaw
    pitch = d.pitch
  }
  return {
    ...overview(),
    mode,
    target: id,
    yaw,
    pitch,
    roll: 0,
    sunYaw: mode === 'focus' && id !== 'sun' ? light.yaw : undefined,
    zoom: id === 'comet' ? 0.21 : 1,
  }
}
export function axisView(id: Id, polar: boolean): Camera {
  const p = world(pole(id))
  const base = polar ? p : unit([p[2], 0, -p[0]])
  return { ...overview(), mode: 'follow', target: id, roll: 0, ...angleView(norm(base) ? base : [1, 0, 0]) }
}
export const wideMode = (c: Camera) => ['overview', 'free', 'wide', 'belt', 'kuiper'].includes(c.mode)
const delta = (a: number, b: number) => mod(b - a + 180, 360) - 180
const smooth = (u: number) => u * u * (3 - 2 * u)
export const vec = (a: T.Vector3) => a.toArray() as Vec
type Frame = {
  center: Vec
  yaw: number
  pitch: number
  roll: number
  distance: number
  cx: number
  cy: number
}
const baseFov = 22
const tangent = Math.tan((baseFov * RAD) / 2)
function frame(c: Camera, positions: Positions, size: SceneSize, blend: number): Frame {
  const { x, y, w, h, height, portrait } = size
  const wide = wideMode(c)
  const narrow = portrait && wide
  const offset = wide ? 1 : extent(c.target, blend, c.mode === 'system')
  const center = add(positions[c.target], mul(c.pan, offset))
  let half = 0
  if (wide) {
    const whole = c.mode === 'wide',
      belt = c.mode === 'belt',
      kuiper = c.mode === 'kuiper'
    const span = whole ? Math.max(104, 260 * blend) : belt ? 36 - 27 * blend : kuiper ? 96 + 31 * blend : 66.5
    const vertical = whole || belt || kuiper || Math.abs(c.pitch) > 40 ? span : 32
    half = Math.max(((narrow ? vertical : span) * height) / w, ((narrow ? span : vertical) * height) / h)
  } else {
    const padding = c.mode === 'system' ? 1.13 : catalog[c.target].ring ? 1.18 : 1.27
    half = (offset * padding * height) / Math.min(w, h)
  }
  const distance = Math.max(
    (half * tangent ** -1) / c.zoom,
    wide ? 0.000003 : radius(c.target, blend) * 1.025,
  )
  return {
    center,
    yaw: c.yaw,
    pitch: c.pitch,
    roll: c.roll + (narrow ? 71 : 0),
    distance,
    cx: x + w / 2,
    cy: y + h * (narrow ? 0.55 : 0.5),
  }
}
export class Rig {
  camera = new T.PerspectiveCamera(baseFov, 1, 0.01, 5000)
  view?: Frame
  private flight?: { start: number; duration: number; origin: Frame }
  private request = 0
  private refit?: { start: number; cx: number; cy: number; scale: number }
  private prev?: SceneSize
  private lastBase = 0
  private startScale = 0
  private scaleTime = -1
  private scaleTarget = 0
  blend = 0
  get moving() {
    return !!this.flight || this.blend !== this.scaleTarget || !!this.refit
  }
  setScale(relative: boolean, now: number, reduce: boolean) {
    const v = +relative
    if (v !== this.scaleTarget) {
      this.startScale = this.blend
      this.scaleTime = now
      this.scaleTarget = v
    }
    if (!this.view || reduce || this.scaleTime < 0) this.blend = v
    else if (this.blend !== v) {
      const t = smooth(clamp((now - this.scaleTime) / 700, 0, 1))
      this.blend = t === 1 ? v : this.startScale * (1 - t) + t * v
    }
  }
  settle() {
    this.flight = undefined
    this.refit = undefined
  }
  update(
    c: Camera,
    ticket: number,
    positions: Positions,
    size: SceneSize,
    now: number,
    reduce: boolean,
    fov = baseFov,
    physical?: Positions,
  ) {
    // Focus holds the chosen light angle. Follow keeps the offset in the inertial frame.
    const bearing =
      c.mode === 'focus' && c.sunYaw != null && physical
        ? delta(c.sunYaw, angleView(world(lightDirection(physical[c.target]))).yaw)
        : 0
    const dst = frame({ ...c, yaw: c.yaw + bearing }, positions, size, this.blend),
      prev = this.view
    const base = dst.distance
    const p = this.prev
    const resize = p && (p.w !== size.w || p.h !== size.h || p.x !== size.x || p.y !== size.y)
    if ((ticket !== this.request || resize) && prev && !reduce) {
      if (ticket !== this.request) {
        this.flight = {
          start: now,
          duration: clamp(560 + Math.abs(Math.log(prev.distance / dst.distance)) * 130, 640, 1540),
          origin: prev,
        }
        this.refit = undefined
      } else if (!this.flight && p && p.width === size.width && p.height === size.height)
        this.refit = {
          start: now,
          cx: prev.cx,
          cy: prev.cy,
          scale: prev.distance / (this.lastBase || prev.distance),
        }
    }
    this.request = ticket
    this.prev = size
    this.lastBase = base
    if (reduce) this.settle()
    if (this.flight) {
      const { start, duration, origin: o } = this.flight
      const u = clamp((now - start) / duration, 0, 1),
        k = smooth(u)
      if (u === 1) this.flight = undefined
      else {
        const travel = norm(sub(dst.center, o.center))
        dst.center = mix(o.center, dst.center, k)
        dst.yaw = o.yaw + delta(o.yaw, dst.yaw) * k
        dst.roll = o.roll + delta(o.roll, dst.roll) * k
        dst.pitch = o.pitch * (1 - k) + dst.pitch * k
        dst.distance =
          Math.exp(Math.log(o.distance) * (1 - k) + Math.log(dst.distance) * k) +
          travel * 4 * k * (1 - k) * 1.42
        dst.cx = o.cx * (1 - k) + dst.cx * k
        dst.cy = o.cy * (1 - k) + dst.cy * k
      }
    } else if (this.refit) {
      const { start, cx, cy, scale } = this.refit,
        k = smooth(clamp((now - start) / 280, 0, 1))
      if (k === 1) this.refit = undefined
      dst.cx = cx + (dst.cx - cx) * k
      dst.cy = cy + (dst.cy - cy) * k
      dst.distance *= scale + (1 - scale) * k
    }
    this.view = dst
    const { width, height } = size,
      cam = this.camera,
      a = dst.yaw * RAD,
      b = dst.pitch * RAD
    cam.position
      .set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
      .multiplyScalar(dst.distance)
    cam.lookAt(0, 0, 0)
    cam.rotateZ(dst.roll * RAD)
    cam.near = Math.max(1e-11, dst.distance * 0.00025)
    cam.far = Math.max(800, dst.distance * 8)
    cam.fov = fov
    cam.setViewOffset(width, height, width / 2 - dst.cx, height / 2 - dst.cy, width, height)
    cam.updateMatrixWorld()
    return dst
  }
  free(c: Camera): Camera {
    if (!this.view || !this.prev) return c
    const { center, yaw, pitch, roll, distance } = this.view
    const next: Camera = {
      ...c,
      mode: 'free',
      target: 'sun',
      yaw,
      pitch,
      roll: roll - (this.prev.portrait ? 71 : 0),
      pan: [...center],
      zoom: 1,
    }
    const ref = frame(next, { sun: [0, 0, 0] } as Positions, this.prev, this.blend)
    next.zoom = clamp(ref.distance / distance, 0.000001, 1e7)
    this.settle()
    return next
  }
  manual(c: Camera, dx: number, dy: number, zoom = 1, pan = false) {
    if (!this.view || !this.prev) return c
    if (this.flight) c = this.free(c)
    this.settle()
    c = { ...c }
    if (pan) {
      const right = new T.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0)
      const up = new T.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1)
      const size = wideMode(c) ? 1 : extent(c.target, this.blend, c.mode === 'system')
      const ratio =
        (2 * Math.tan((this.camera.fov * RAD) / 2) * this.view.distance) / (this.prev.height * size)
      const shift = vec(right.multiplyScalar(-dx * ratio).addScaledVector(up, dy * ratio))
      c.pan = add(c.pan, shift).map(v => clamp(v, -360, 360)) as Vec
    } else {
      c.yaw = mod(c.yaw - dx * 0.27 + 180, 360) - 180
      c.pitch = clamp(c.pitch + dy * 0.26, -89.9, 89.9)
    }
    const sat = c.mode === 'system' ? host(c.target) : c.target
    const min = wideMode(c) ? radius('sun', this.blend) * 1.08 : radius(sat, this.blend) * 1.055
    c.zoom = clamp(c.zoom * zoom, 0.15, Math.max(c.zoom, (this.view.distance * c.zoom) / min))
    return c
  }
}
