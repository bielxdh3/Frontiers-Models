import { z } from 'zod'
import { catalog, isId, MAX, MIN, type Id } from './science/catalog'

const body = z.custom<Id>(isId)
const range = (a: number, b: number) => z.number().min(a).max(b)
const t = range(MIN, MAX)
const plain = (max: number) =>
  z
    .string()
    .max(max)
    .refine(
      s => !/[\x00-\x08\x0B\x0C\x0E-\x1F]|<\/?(?:script|iframe|embed|object|svg)\b|javascript\s*:/i.test(s),
    )
const vector = z.tuple([range(-500, 500), range(-500, 500), range(-500, 500)])
export const cameraSchema = z.strictObject({
  mode: z.enum(['overview', 'system', 'focus', 'follow', 'free', 'belt', 'kuiper', 'wide']),
  target: body,
  yaw: range(-3600, 3600),
  sunYaw: range(-180, 180).optional(),
  pitch: range(-90, 90),
  roll: range(-360, 360),
  zoom: range(0.000001, 1e7),
  pan: vector,
})
export type Camera = z.infer<typeof cameraSchema>
export const overview = (): Camera => ({
  mode: 'overview',
  target: 'sun',
  yaw: 265,
  pitch: 27,
  roll: 13,
  zoom: 1,
  pan: [0, 0, 0],
})
const overlaySchema = z.strictObject({
  scale: z.enum(['explore', 'relative']),
  labels: z.enum(['major', 'system', 'selection', 'favorites', 'none']),
  paths: z.enum(['all', 'selection', 'system', 'none']),
  density: z.enum(['low', 'normal', 'high']),
  moons: z.boolean(),
  dwarfs: z.boolean(),
  asteroids: z.boolean(),
  kuiper: z.boolean(),
  comet: z.boolean(),
  faint: z.boolean(),
  axes: z.boolean(),
  plane: z.boolean(),
  nodes: z.boolean().default(false),
  apsides: z.boolean(),
  velocity: z.boolean(),
  tidal: z.boolean(),
  grid: z.boolean(),
  ecliptic: z.boolean(),
  cardinal: z.boolean(),
  gridAlpha: range(0, 1),
  eclipticAlpha: range(0, 1),
  cardinalAlpha: range(0, 1),
  trail: z.boolean(),
  trailDays: range(0.1, 3652.5),
  fade: z.boolean(),
})
export type Overlays = z.infer<typeof overlaySchema>
export const prefSchema = overlaySchema.extend({
  lang: z.enum(['pt', 'en']),
  presentation: z.enum(['natural', 'enhanced']),
  quality: z.enum(['auto', 'low', 'medium', 'high']),
  units: z.enum(['km', 'mi']),
  date: z.enum(['locale', 'iso']),
  contrast: z.boolean(),
  large: z.boolean(),
  motion: z.enum(['system', 'reduce', 'full']),
  opacity: range(0.65, 1),
  bg: range(0, 1.5),
  exposure: range(0.3, 2.4),
  map: z.boolean(),
  simple: z.boolean(),
  lights: z.boolean(),
  ambient: z.boolean(),
  voice: z.boolean(),
  feedback: z.boolean(),
  muted: z.boolean(),
})
export type Prefs = z.infer<typeof prefSchema>
export function defaults(): Prefs {
  return {
    lang: 'pt',
    presentation: 'enhanced',
    quality: 'auto',
    units: 'km',
    date: 'locale',
    contrast: false,
    large: false,
    motion: 'system',
    opacity: 0.94,
    bg: 1,
    exposure: 1,
    map: false,
    simple: false,
    lights: true,
    scale: 'explore',
    labels: 'major',
    paths: 'all',
    density: 'normal',
    moons: false,
    dwarfs: false,
    asteroids: false,
    kuiper: false,
    comet: false,
    faint: false,
    axes: false,
    plane: false,
    nodes: false,
    apsides: false,
    velocity: false,
    tidal: false,
    grid: false,
    ecliptic: false,
    cardinal: false,
    gridAlpha: 0.4,
    eclipticAlpha: 0.3,
    cardinalAlpha: 0.8,
    trail: false,
    trailDays: 30,
    fade: true,
    ambient: false,
    voice: false,
    feedback: false,
    muted: true,
  }
}
export const overlays = (p: Prefs) =>
  overlaySchema.parse(Object.fromEntries(Object.keys(overlaySchema.shape).map(k => [k, p[k as keyof Prefs]])))
export const sceneSchema = z.strictObject({
  version: z.literal(1),
  type: z.literal('scene'),
  selected: body.nullable(),
  camera: cameraSchema,
  time: t,
  overlays: overlaySchema,
})
export type SceneFile = z.infer<typeof sceneSchema>
export const experimentSchema = z.strictObject({
  mass: range(0.1, 5),
  a: range(0.2, 10),
  e: range(0, 0.9),
  kg: range(1, 500),
  body: body.refine(id => !!catalog[id]?.mass),
})
export const recordSchema = z
  .strictObject({
    key: z.string().regex(/^[A-Za-z0-9-]{1,64}$/),
    title: plain(90).refine(s => !!s.trim()),
    id: body.nullable(),
    time: t,
    type: z.enum(['view', 'note', 'mark', 'experiment']),
    scene: sceneSchema.optional(),
    restoreDate: z.boolean().optional(),
    note: plain(2400).optional(),
    parameters: experimentSchema.optional(),
    scale: z.enum(['explore', 'relative']),
  })
  .refine(r => (r.type === 'note' ? !!r.note?.trim() : r.type === 'experiment' ? !!r.parameters : !!r.scene))
export type Entry = z.infer<typeof recordSchema>
const unique = <T extends z.ZodType>(schema: T, n: number) =>
  z
    .array(schema)
    .max(n)
    .refine(a => new Set(a).size === a.length)
export const librarySchema = z.strictObject({
  version: z.literal(1),
  type: z.literal('observatory'),
  prefs: prefSchema,
  favorites: unique(body, 32),
  visited: unique(body, 32),
  recent: unique(body, 12),
  welcome: z.boolean(),
  entries: z
    .array(recordSchema)
    .max(500)
    .refine(a => new Set(a.map(r => r.key)).size === a.length),
  activities: unique(z.number().int().min(0).max(11), 12),
  sequence: z.number().int().min(0).max(11).nullable(),
  tours: unique(z.number().int().min(0).max(5), 6),
  discoveries: unique(z.number().int().min(0).max(4), 5),
})
export type Library = z.infer<typeof librarySchema>
export const emptyLibrary = (): Library => ({
  version: 1,
  type: 'observatory',
  prefs: defaults(),
  favorites: [],
  visited: [],
  recent: [],
  welcome: true,
  entries: [],
  activities: [],
  sequence: null,
  tours: [],
  discoveries: [],
})
export const KEY = 'solar-observatory:1'
export function decodeImport(raw: string) {
  if (new TextEncoder().encode(raw).length > 2_000_000) throw RangeError('File too large')
  return z.union([sceneSchema, librarySchema]).parse(JSON.parse(raw))
}
export function loadLocal() {
  let data = emptyLibrary(),
    problem: '' | 'invalid' | 'session' = ''
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      try {
        const parsed = JSON.parse(raw)
        if (parsed?.version !== 1 || parsed.type !== 'observatory') throw Error()
        const result = librarySchema.safeParse(parsed)
        if (result.success) data = result.data
        else {
          problem = 'invalid'
          for (const [key, schema] of Object.entries(librarySchema.shape)) {
            const r = schema.safeParse(parsed[key])
            if (r.success) Object.assign(data, { [key]: r.data })
          }
          if (Array.isArray(parsed.entries)) {
            const seen = new Set()
            data.entries = parsed.entries
              .slice(0, 500)
              .filter((e: Entry) => recordSchema.safeParse(e).success && !seen.has(e.key) && seen.add(e.key))
          }
        }
      } catch {
        problem = 'invalid'
      }
    }
  } catch {
    problem = 'session'
  }
  return { data, problem }
}
export type Tool =
  | 'compare'
  | 'scale'
  | 'seasons'
  | 'perspective'
  | 'phases'
  | 'kepler'
  | 'beyond'
  | 'missions'
  | 'activities'
  | 'tours'
  | 'glossary'
  | 'library'
  | 'share'
  | 'help'
  | 'settings'
  | 'model'
export type Popup =
  'learn' | 'tools' | 'search' | 'time' | 'speed' | 'view' | 'layers' | 'size' | 'pick' | 'explore' | 'volume'
export type Tab = 'overview' | 'data' | 'system' | 'sources'
export type Photo = {
  fov: number
  exposure: number
  bg: number
  labels: boolean
  paths: boolean
  guides: boolean
  aspect: 'auto' | '1:1' | '16:9' | '4:5' | '3:2'
  freeze: boolean
  caption: boolean
  size: 1 | 2
}
export type Ruler = {
  a: Id
  b: Id
  observer: Id
  frozen: number | null
  pick: 'a' | 'b' | null
  pulse: number | null
}
export type Shot = { url: string; width: number; height: number; video?: boolean }
