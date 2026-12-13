import * as T from 'three'
import { AU, catalog, type Id, ids } from '../science/catalog'
import {
  atE,
  days,
  elements,
  lightDirection,
  mul,
  pole,
  type Positions,
  spin,
  sub,
  TAU,
  type Vec,
  world,
} from '../science/orbit'
import { compress, KM, project, radius } from '../science/scale'
import type { Prefs } from '../state'
import { Assets, hash, seed } from './assets'
import type { Rig } from './camera'
import coronaFragment from './corona.frag?raw'
import ringFragment from './ring.frag?raw'
import skyFragment from './sky.frag?raw'
import fragmentShader from './surface.frag?raw'
import vertexShader from './surface.vert?raw'

const v3 = (a: Vec) => new T.Vector3(...a)
const Y = new T.Vector3(0, 1, 0)
export type Quality = 'low' | 'medium' | 'high'
export type Space = {
  time: number
  positions: Positions
  helio: Positions
  visible: Set<Id>
  prefs: Prefs
  quality: Quality
  selected: Id | null
  local: Id | null
  focus: Id
  blend: number
}
export const showPath = (id: Id, s: Space) => {
  const { paths } = s.prefs
  if (id === 'sun' || paths === 'none') return false
  if (paths === 'selection') return s.selected === id
  if (paths === 'system') return s.local ? catalog[id].parent === s.local : catalog[id].parent === 'sun'
  return !s.local || catalog[id].parent === s.local
}
function shape(id: Id) {
  const geo = new T.SphereGeometry(1, 72, 48),
    pos = geo.attributes.position
  const v = new T.Vector3(),
    r = hash(id) % 21
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const { x, y, z } = v
    const f =
      id === 'haumea'
        ? 1
        : 1 +
          0.06 * Math.sin(4 * x + r) * Math.cos(y * 4 - z * 3) +
          0.054 * Math.cos(z * 6 + r + y * 3 + x * 2) +
          0.024 * Math.sin(15 * x + 3 * z) * Math.sin(9 * z + y * 6)
    v.multiplyScalar(f).multiply(
      id === 'haumea' ? new T.Vector3(1.41, 0.72, 0.98) : new T.Vector3(1.16, 0.84, 1.02),
    )
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  return geo
}
function ringGeometry(min: number, max: number) {
  const g = new T.RingGeometry(min, max, 320, 1)
  g.rotateX(-Math.PI / 2)
  const { uv, position, normal } = g.attributes
  for (let i = 0; i < uv.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(position, i)
    uv.setXY(i, v.length() > (min + max) * 0.5 ? 1 : 0, 0.5)
    v.normalize()
    normal.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}
function asUniforms(values: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { value }]))
}
// In a compressed view some path segments project onto the face of their enlarged
// body or the Sun. Fade these fragments at the limb instead of drawing through it.
function pathMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: asUniforms({
      anchor: new T.Vector3(),
      origin: new T.Vector3(),
      bodyRadius: 1,
      starRadius: 1,
      tone: new T.Color(0x8193b4),
      alpha: 0.4,
    }),
    vertexShader: `
   varying vec3 eye;
   void main(){
    vec4 v=modelViewMatrix*vec4(position,1.);
    eye=v.xyz;
    gl_Position=projectionMatrix*v;
   }`,
    fragmentShader: `
   varying vec3 eye;
   uniform vec3 anchor,origin,tone;
   uniform float bodyRadius,starRadius,alpha;
   float visible(vec3 center,float r){
    vec3 ray=normalize(eye);
    if(dot(center,ray)<=0.)return 1.;
    float d=length(cross(center,ray));
    return smoothstep(.99*r,1.13*r,d);
   }
   void main(){
    float a=alpha*visible(anchor,bodyRadius)*visible(origin,starRadius);
    gl_FragColor=vec4(tone,a);
    #include <colorspace_fragment>
   }`,
  })
}
const kindOrder = [
  '',
  'sun',
  'earth',
  'moon',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'mars',
  'titan',
  'comet',
]
class Globe {
  group = new T.Group()
  surface: T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  ring?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  orbit?: T.LineLoop<T.BufferGeometry, T.ShaderMaterial>
  halo?: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>
  irregular: boolean
  private orbitStamp = ''
  private basis = new T.Quaternion()
  private axis: T.Vector3
  private b
  private u
  constructor(
    readonly id: Id,
    geometry: T.BufferGeometry,
  ) {
    const b = (this.b = catalog[id])
    this.irregular = ['vesta', 'comet', 'deimos', 'phobos', 'haumea'].includes(id)
    this.axis = v3(world(pole(id)))
    this.basis.setFromUnitVectors(Y, this.axis)
    this.group.quaternion.copy(this.basis)
    const tint =
      id === 'earth'
        ? 0x71cbff
        : id === 'mars'
          ? 0xfe9d6c
          : id === 'venus'
            ? 0xf7cd8c
            : id === 'titan'
              ? 0xfba03b
              : id === 'neptune'
                ? 0x5daaff
                : 0x888b8d
    const uniforms = (this.u = asUniforms({
      surface: null,
      noiseMap: null,
      profile: null,
      clouds: null,
      lights: null,
      light: new T.Vector3(),
      tint: new T.Color(tint),
      axis: this.axis,
      cloudPhase: 0,
      phase: 0,
      lighting: 1,
      enhanced: 1,
      isSaturn: +(id === 'saturn'),
      ringMin: (b.ring?.[0] || 0) / b.radius,
      ringMax: (b.ring?.[1] || 0) / b.radius,
      kind: kindOrder.indexOf(id),
      exposure: 1,
      ratio: 1,
      small: 0,
      details: 0,
    }))
    this.surface = new T.Mesh(
      this.irregular ? shape(id) : geometry,
      new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader }),
    )
    this.group.add(this.surface)
    if (b.ring) {
      this.ring = new T.Mesh(
        ringGeometry(b.ring[0] / b.radius, b.ring[1] / b.radius),
        new T.ShaderMaterial({
          uniforms,
          vertexShader,
          fragmentShader: ringFragment,
          transparent: true,
          side: T.DoubleSide,
          depthWrite: false,
          forceSinglePass: true,
        }),
      )
      this.ring.renderOrder = 3
      this.group.add(this.ring)
    }
    if (id === 'sun') {
      this.halo = new T.Mesh(
        new T.PlaneGeometry(10, 10),
        new T.ShaderMaterial({
          uniforms,
          vertexShader,
          fragmentShader: coronaFragment,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      )
      this.halo.renderOrder = 2
      this.halo.frustumCulled = false
    } else {
      const geo = new T.BufferGeometry()
      geo.setAttribute(
        'position',
        new T.BufferAttribute(new Float32Array((b.kind === 'moon' ? 160 : 512) * 3), 3),
      )
      this.orbit = new T.LineLoop(geo, pathMaterial())
      this.orbit.frustumCulled = false
    }
  }
  sync(s: Space, rig: Rig, assets: Assets, geos: T.SphereGeometry[], height: number) {
    const { positions, helio, blend, prefs: p, time } = s
    const { group, id, orbit, ring, u, b } = this
    const on = (group.visible = s.visible.has(id))
    if (orbit) orbit.visible = on && showPath(id, s)
    if (this.halo) this.halo.visible = on
    if (!on) return
    const center = rig.view!.center,
      origin = positions[id]
    const rad = radius(id, blend)
    group.position.set(...sub(origin, center))
    group.scale.setScalar(rad)
    const d = group.position.distanceTo(rig.camera.position)
    const px = (height * rad) / (Math.max(0.0000000001, d) * 2 * Math.tan((rig.camera.fov * Math.PI) / 360))
    if (!this.irregular)
      this.surface.geometry =
        geos[px < 10 ? 0 : px < 54 || s.quality === 'low' ? 1 : s.quality === 'high' ? 3 : 2]
    const large = px > 45 && s.quality !== 'low'
    u.surface.value = assets.get(id, large)
    ;(u.light.value as T.Vector3).set(...world(lightDirection(helio[id])))
    u.enhanced.value = +(p.presentation === 'enhanced')
    u.small.value = Math.max(0, Math.min(1, (92 - px) / 58))
    u.exposure.value = p.exposure
    if (id === 'earth') {
      u.clouds.value = assets.get('clouds', large)
      u.lights.value = p.lights ? assets.get('night', large) : null
      u.cloudPhase.value = (days(time) * 0.027) % 1
    }
    if (this.halo) {
      const halo = this.halo
      u.noiseMap.value = assets.get('noise')
      u.phase.value = (days(time) * 0.027) % 1
      halo.position.copy(group.position)
      halo.quaternion.copy(rig.camera.quaternion)
      halo.scale.setScalar(rad)
      u.ratio.value = Math.sqrt(Math.max(0.04, 1 - (rad / d) ** 2))
      halo.visible = px > 0.4 && d > rad
    }
    if (ring) {
      ring.visible = id === 'saturn' || p.faint
      u.profile.value = assets.get('rings')
    }
    if (b.kind === 'moon') {
      // Map the same prime meridian to the parent irrespective of its surface spin.
      const { u: U, v: V } = elements(id, time)
      const north = v3(world(U))
        .cross(v3(world(V)))
        .normalize()
      const dir = v3(sub(positions[b.parent!], origin)).normalize()
      const z = dir.clone().cross(north).normalize()
      group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(dir, north, z))
    } else {
      this.surface.rotation.y = spin(id, time) + (id === 'earth' ? 1.6 : id === 'jupiter' ? -0.28 : 0)
    }
    if (orbit?.visible) {
      const stamp = Math.floor(days(time) / 14) + '/' + blend
      if (stamp !== this.orbitStamp) {
        const el = elements(id, time)
        const a = orbit.geometry.attributes.position
        for (let i = 0; i < a.count; i++) a.setXYZ(i, ...project(id, atE(el, (TAU * i) / a.count), blend))
        a.needsUpdate = true
        this.orbitStamp = stamp
      }
      const parent = positions[b.parent!]
      orbit.position.set(...sub(parent, center))
      const active = id === s.selected
      const line = orbit.material.uniforms
      line.anchor.value.copy(group.position).applyMatrix4(rig.camera.matrixWorldInverse)
      line.origin.value
        .set(...center)
        .negate()
        .applyMatrix4(rig.camera.matrixWorldInverse)
      line.starRadius.value = radius('sun', blend)
      line.bodyRadius.value = rad
      line.tone.value.setHex(active ? 0x61e5ff : b.kind === 'moon' ? 0x78bce7 : 0x8193b4)
      line.alpha.value = active ? 0.78 : p.contrast ? 0.68 : b.kind === 'planet' ? 0.405 : 0.34
    }
  }
}
class Belt {
  points: T.Points<T.BufferGeometry, T.PointsMaterial>
  private stamp = -1
  private source: number[] = []
  constructor(readonly outer: boolean) {
    const count = outer ? 4300 : 3700
    const r = seed(outer ? 15 : 84)
    const color = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      this.source.push(
        r() * TAU,
        outer ? 31 + r() * 18 : 2.1 + r() * 1.16,
        (r() + r() + r() - 1.5) * (outer ? 0.17 : 0.065),
      )
      const a = r() ** 2 * 0.82 + 0.1
      color.set(outer ? [a * 0.53, a * 0.75, a] : [a, a * 0.83, a * 0.65], i * 3)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3))
    geo.setAttribute('color', new T.BufferAttribute(color, 3))
    this.points = new T.Points(
      geo,
      new T.PointsMaterial({
        size: 1.6,
        transparent: true,
        opacity: 0.62,
        vertexColors: true,
        sizeAttenuation: false,
        depthWrite: false,
      }),
    )
    this.points.frustumCulled = false
  }
  update(s: Space, center: Vec) {
    this.points.visible = !s.local && (this.outer ? s.prefs.kuiper : s.prefs.asteroids)
    if (!this.points.visible) return
    this.points.position.set(...mul(center, -1))
    const pos = this.points.geometry.attributes.position
    if (s.blend !== this.stamp) {
      for (let i = 0; i < pos.count; i++) {
        const j = i * 3,
          a = this.source[j],
          au = this.source[j + 1],
          r = compress(au) * (1 - s.blend) + au * AU * KM * s.blend
        pos.setXYZ(i, Math.cos(a) * r, this.source[j + 2] * r, Math.sin(a) * r)
      }
      pos.needsUpdate = true
      this.stamp = s.blend
    }
    this.points.geometry.setDrawRange(0, Math.round(pos.count * (s.quality === 'low' ? 0.35 : 1)))
  }
}
export class World {
  scene = new T.Scene()
  spheres = [16, 40, 84, 144].map(n => new T.SphereGeometry(1, n, n / 2))
  globes = new Map<Id, Globe>()
  sky = new T.Mesh(
    new T.SphereGeometry(1, 72, 48),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthTest: false,
      depthWrite: false,
      uniforms: { dust: { value: null }, gain: { value: 1 } },
      vertexShader:
        'varying vec2 tex;void main(){tex=uv;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
      fragmentShader: skyFragment,
    }),
  )
  belts = [new Belt(false), new Belt(true)]
  constructor(readonly assets: Assets) {
    this.sky.renderOrder = -8
    this.sky.frustumCulled = false
    this.sky.rotation.set(0.17, 0.24, -0.23)
    this.scene.add(this.sky, ...this.belts.map(b => b.points))
    for (const id of ids) {
      const g = new Globe(id, this.spheres[0])
      this.globes.set(id, g)
      this.scene.add(g.group)
      if (g.orbit) this.scene.add(g.orbit)
      if (g.halo) this.scene.add(g.halo)
    }
  }
  update(s: Space, rig: Rig, height: number) {
    this.sky.material.uniforms.dust.value = this.assets.get('sky')
    this.sky.material.uniforms.gain.value = s.prefs.bg
    for (const g of this.globes.values()) g.sync(s, rig, this.assets, this.spheres, height)
    for (const b of this.belts) b.update(s, rig.view!.center)
  }
  dispose() {
    const geos = new Set<T.BufferGeometry>(this.spheres)
    this.scene.traverse(o => {
      if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) {
        geos.add(o.geometry)
        o.material.dispose()
      }
    })
    geos.forEach(g => g.dispose())
    this.assets.dispose()
  }
}
