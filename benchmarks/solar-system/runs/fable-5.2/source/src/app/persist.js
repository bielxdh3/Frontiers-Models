// Versioned local persistence. Pure logic (no DOM): everything read from storage or from an imported
// file goes through sanitize(), which never throws and never trusts its input.
import { TIME_RANGE } from '../core/units.js';
import { BODY } from '../data/catalog.js';

export const SCHEMA = 1;
export const APP_ID = 'observatorio-sistema-solar';
export const STORAGE_KEY = `${APP_ID}/v${SCHEMA}`;

const bool = (def) => ({ type: 'bool', def });
const en = (values, def) => ({ type: 'enum', values, def });
const num = (min, max, def) => ({ type: 'num', min, max, def });

/** Every persisted preference, its type, bounds and default. */
export const SETTING_SPECS = {
  lang: en(['pt', 'en'], 'pt'),
  units: en(['km', 'au', 'lt'], 'km'),
  quality: en(['auto', 'low', 'medium', 'high'], 'auto'),
  preset: en(['custom', 'cinematic', 'classroom', 'study', 'lowpower'], 'custom'),
  motion: en(['system', 'reduce', 'full'], 'system'),
  contrast: bool(false),
  textScale: num(0.9, 1.4, 1),
  labels: bool(true),
  labelDensity: en(['few', 'normal', 'many'], 'normal'),
  orbits: bool(true), trails: bool(false), belts: bool(true), oort: bool(true), heliosphere: bool(false), distanceRings: bool(false),
  atmospheres: bool(true), planetRings: bool(true), stars: bool(true), milkyWay: bool(true), axes: bool(false),
  barycenters: bool(false), nightLights: bool(true), naturalColor: bool(false), eclipseShadows: bool(true),
  showMoons: bool(true), showDwarfs: bool(true), showSmall: bool(true),
  minimap: bool(true),
  starBrightness: num(0.2, 1.6, 1),
  ambient: num(0, 0.3, 0.035),
  animate: bool(true),
  autoOrbit: bool(false),
  sunLock: bool(false),
  pauseAtBoundary: bool(true),
  narration: bool(false),
  stepUnit: en(['hour', 'day', 'week', 'month', 'year'], 'day'),
  onboardingDone: bool(false),
};

export const LIMITS = { favorites: 64, viewpoints: 60, bookmarks: 100, journal: 200, name: 60, note: 2000 };

export function defaultSettings() {
  return Object.fromEntries(Object.entries(SETTING_SPECS).map(([k, s]) => [k, s.def]));
}
export function defaults() {
  return { schema: SCHEMA, settings: defaultSettings(), favorites: [], viewpoints: [], bookmarks: [], journal: [], progress: { activities: {}, tours: {} } };
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const fin = (v) => typeof v === 'number' && Number.isFinite(v);
const str = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, max) : null);
const inRange = (ms) => fin(ms) && ms >= TIME_RANGE.MIN_MS && ms <= TIME_RANGE.MAX_MS;
const idOk = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v);
const vec3 = (v) => Array.isArray(v) && v.length === 3 && v.every(fin);

export function sanitizeSetting(key, value) {
  const s = SETTING_SPECS[key];
  if (!s) return undefined;
  if (s.type === 'bool') return typeof value === 'boolean' ? value : s.def;
  if (s.type === 'enum') return s.values.includes(value) ? value : s.def;
  if (s.type === 'num') return fin(value) ? Math.min(s.max, Math.max(s.min, value)) : s.def;
  return s.def;
}

/** A camera state as produced by CameraRig.getState(). Returns a clean copy or null. */
export function sanitizeCamera(c) {
  if (!isObj(c) || ![c.az, c.el, c.dist].every(fin) || !(c.dist > 0) || c.dist > 3e10) return null;
  const out = { focus: null, pivot: null, pan: [0, 0, 0], az: c.az, el: Math.max(-1.553, Math.min(1.553, c.el)), dist: c.dist, fov: fin(c.fov) ? Math.min(80, Math.max(12, c.fov)) : 45 };
  if (typeof c.focus === 'string' && BODY[c.focus] && BODY[c.focus].sim === 'full') { out.focus = c.focus; if (vec3(c.pan)) out.pan = c.pan.slice(); }
  else if (vec3(c.pivot)) out.pivot = c.pivot.slice();
  else return null;
  return out;
}

/**
 * Validate anything into a well-formed data bundle. Returns { data, issues } where issues lists
 * what was dropped or replaced (human-readable keys, for the import report).
 */
export function sanitize(raw) {
  const data = defaults(), issues = [];
  if (!isObj(raw)) { issues.push('root'); return { data, issues }; }
  if (isObj(raw.settings)) {
    for (const key of Object.keys(SETTING_SPECS)) {
      if (!(key in raw.settings)) continue;
      const v = sanitizeSetting(key, raw.settings[key]);
      if (v !== raw.settings[key]) issues.push(`settings.${key}`);
      data.settings[key] = v;
    }
    for (const key of Object.keys(raw.settings)) if (!SETTING_SPECS[key]) issues.push(`settings.${key} (unknown)`);
  } else if (raw.settings !== undefined) issues.push('settings');

  if (Array.isArray(raw.favorites)) {
    for (const id of raw.favorites) {
      if (typeof id === 'string' && BODY[id] && !data.favorites.includes(id) && data.favorites.length < LIMITS.favorites) data.favorites.push(id);
      else issues.push('favorites[]');
    }
  } else if (raw.favorites !== undefined) issues.push('favorites');

  const seen = new Set();
  const uid = (v, prefix) => { let id = idOk(v) ? v : `${prefix}-${seen.size + 1}`; while (seen.has(id)) id += 'x'; seen.add(id); return id; };

  if (Array.isArray(raw.viewpoints)) {
    for (const v of raw.viewpoints.slice(0, LIMITS.viewpoints)) {
      const cam = isObj(v) ? sanitizeCamera(v.cam) : null, name = isObj(v) ? str(v.name, LIMITS.name) : null;
      if (!cam || !name) { issues.push('viewpoints[]'); continue; }
      data.viewpoints.push({
        id: uid(v.id, 'vp'), name, cam, simMs: inRange(v.simMs) ? v.simMs : null,
        scale: v.scale === 'relative' ? 'relative' : 'exploration', frame: v.frame === 'earth' ? 'earth' : 'sun', created: fin(v.created) ? v.created : 0,
      });
    }
    if (raw.viewpoints.length > LIMITS.viewpoints) issues.push('viewpoints (truncated)');
  } else if (raw.viewpoints !== undefined) issues.push('viewpoints');

  if (Array.isArray(raw.bookmarks)) {
    for (const b of raw.bookmarks.slice(0, LIMITS.bookmarks)) {
      const name = isObj(b) ? str(b.name, LIMITS.name) : null;
      if (!name || !inRange(b.simMs)) { issues.push('bookmarks[]'); continue; }
      data.bookmarks.push({ id: uid(b.id, 'bm'), name, simMs: b.simMs, created: fin(b.created) ? b.created : 0 });
    }
    if (raw.bookmarks.length > LIMITS.bookmarks) issues.push('bookmarks (truncated)');
  } else if (raw.bookmarks !== undefined) issues.push('bookmarks');

  if (Array.isArray(raw.journal)) {
    for (const j of raw.journal.slice(0, LIMITS.journal)) {
      const text = isObj(j) ? str(j.text, LIMITS.note) : null;
      if (!text || !text.trim()) { issues.push('journal[]'); continue; }
      data.journal.push({
        id: uid(j.id, 'jn'), text, simMs: inRange(j.simMs) ? j.simMs : null,
        focus: typeof j.focus === 'string' && BODY[j.focus] ? j.focus : null, created: fin(j.created) ? j.created : 0,
      });
    }
    if (raw.journal.length > LIMITS.journal) issues.push('journal (truncated)');
  } else if (raw.journal !== undefined) issues.push('journal');

  if (isObj(raw.progress)) {
    if (isObj(raw.progress.activities)) {
      for (const [id, v] of Object.entries(raw.progress.activities).slice(0, 200)) {
        if (idOk(id) && isObj(v) && typeof v.done === 'boolean') data.progress.activities[id] = { done: v.done, at: fin(v.at) ? v.at : 0 };
        else issues.push('progress.activities[]');
      }
    }
    if (isObj(raw.progress.tours)) {
      for (const [id, v] of Object.entries(raw.progress.tours).slice(0, 50)) {
        if (idOk(id) && isObj(v) && fin(v.step) && v.step >= 0 && v.step < 200) data.progress.tours[id] = { step: Math.floor(v.step), done: v.done === true };
        else issues.push('progress.tours[]');
      }
    }
  } else if (raw.progress !== undefined) issues.push('progress');
  return { data, issues };
}

/** Serialise a bundle for a user-initiated export. */
export function exportBundle(data, now = Date.now()) {
  const clean = sanitize(data).data;
  return JSON.stringify({ app: APP_ID, schema: SCHEMA, exportedAt: new Date(now).toISOString(), data: clean }, null, 2);
}

/**
 * Parse and validate an exported file. Never throws.
 * Returns { ok: true, data, issues } or { ok: false, error: 'not-json' | 'not-ours' | 'newer-schema' | 'too-large' | 'empty' }.
 */
export function importBundle(text) {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, error: 'empty' };
  if (text.length > 4_000_000) return { ok: false, error: 'too-large' };
  let parsed;
  try { parsed = JSON.parse(text); } catch { return { ok: false, error: 'not-json' }; }
  if (!isObj(parsed) || parsed.app !== APP_ID || !isObj(parsed.data)) return { ok: false, error: 'not-ours' };
  if (!fin(parsed.schema) || parsed.schema < 1) return { ok: false, error: 'not-ours' };
  if (parsed.schema > SCHEMA) return { ok: false, error: 'newer-schema' };
  const { data, issues } = sanitize(parsed.data);
  return { ok: true, data, issues };
}

/** Merge an imported bundle into existing data (settings from the import win; collections are appended, de-duplicated). */
export function mergeBundles(current, incoming) {
  const out = sanitize(current).data;
  out.settings = { ...out.settings, ...incoming.settings };
  for (const id of incoming.favorites) if (!out.favorites.includes(id) && out.favorites.length < LIMITS.favorites) out.favorites.push(id);
  const key = { viewpoints: (v) => `${v.name}|${v.cam.focus}|${Math.round(v.cam.dist * 1000)}|${v.simMs}`, bookmarks: (b) => `${b.name}|${b.simMs}`, journal: (j) => `${j.text}|${j.created}` };
  for (const list of ['viewpoints', 'bookmarks', 'journal']) {
    const have = new Set(out[list].map(key[list])), ids = new Set(out[list].map((x) => x.id));
    for (const item of incoming[list]) {
      if (have.has(key[list](item)) || out[list].length >= LIMITS[list]) continue;
      let id = item.id; while (ids.has(id)) id += 'x'; ids.add(id);
      out[list].push({ ...item, id });
    }
  }
  for (const [id, v] of Object.entries(incoming.progress.activities)) if (v.done || !out.progress.activities[id]) out.progress.activities[id] = v;
  for (const [id, v] of Object.entries(incoming.progress.tours)) if (!out.progress.tours[id] || v.done) out.progress.tours[id] = v;
  return out;
}

/**
 * Storage wrapper. `storage` is a Storage-like object (localStorage) or null. When storage is
 * missing, blocked or full the app keeps working with in-memory state and reports `available: false`.
 */
export class Persist {
  constructor(storage, { disabled = false } = {}) {
    this.storage = null; this.available = false; this.reason = disabled ? 'disabled' : null; this.lastError = null;
    if (disabled) return;
    try {
      if (!storage) throw new Error('no storage');
      const probe = `${STORAGE_KEY}/probe`;
      storage.setItem(probe, '1'); storage.removeItem(probe);
      this.storage = storage; this.available = true;
    } catch (err) { this.reason = 'blocked'; this.lastError = String(err && err.message ? err.message : err); }
  }
  /** Returns { data, issues, source } with source in 'stored' | 'defaults' | 'corrupt' | 'unavailable'. */
  load() {
    if (!this.available) return { data: defaults(), issues: [], source: 'unavailable' };
    let text = null;
    try { text = this.storage.getItem(STORAGE_KEY); } catch (err) { this.available = false; this.reason = 'blocked'; return { data: defaults(), issues: [], source: 'unavailable' }; }
    if (text === null) return { data: defaults(), issues: [], source: 'defaults' };
    let raw;
    try { raw = JSON.parse(text); } catch { return { data: defaults(), issues: ['json'], source: 'corrupt' }; }
    if (!isObj(raw) || raw.schema !== SCHEMA) return { data: defaults(), issues: ['schema'], source: 'corrupt' };
    const { data, issues } = sanitize(raw);
    return { data, issues, source: 'stored' };
  }
  save(data) {
    if (!this.available) return false;
    try { this.storage.setItem(STORAGE_KEY, JSON.stringify({ ...sanitize(data).data, schema: SCHEMA })); return true; }
    catch (err) { this.lastError = String(err && err.message ? err.message : err); this.reason = 'write-failed'; return false; }
  }
  clear() {
    if (!this.available) return false;
    try { this.storage.removeItem(STORAGE_KEY); return true; } catch { return false; }
  }
}

// ---- shareable view links (URL fragment only: nothing is sent anywhere) ---------------------------
/** Encode a view into a URL fragment string (without the leading '#'). */
export function encodeView(v) {
  const p = new URLSearchParams();
  p.set('v', '1');
  if (inRange(v.simMs)) p.set('t', new Date(Math.round(v.simMs / 1000) * 1000).toISOString().replace('.000Z', 'Z'));
  const c = v.cam && sanitizeCamera(v.cam);
  if (c) {
    if (c.focus) p.set('f', c.focus); else p.set('pv', c.pivot.map((x) => +x.toPrecision(7)).join(','));
    p.set('d', String(+c.dist.toPrecision(6))); p.set('az', c.az.toFixed(4)); p.set('el', c.el.toFixed(4));
  }
  if (v.selected && BODY[v.selected]) p.set('sel', v.selected);
  p.set('s', v.scale === 'relative' ? 'r' : 'e');
  p.set('fr', v.frame === 'earth' ? 'earth' : 'sun');
  if (fin(v.rate)) p.set('r', String(Math.round(v.rate)));
  p.set('p', v.playing ? '1' : '0');
  if (v.direction < 0) p.set('dir', '-1');
  if (v.lang === 'pt' || v.lang === 'en') p.set('l', v.lang);
  return p.toString();
}
/** Decode and validate a fragment. Returns null when it is not a view link; otherwise only valid fields. */
export function decodeView(fragment) {
  const text = String(fragment || '').replace(/^#/, '');
  if (!text || text.length > 600) return null;
  let p;
  try { p = new URLSearchParams(text); } catch { return null; }
  if (p.get('v') !== '1') return null;
  const out = { issues: [] };
  if (p.has('t')) { const ms = Date.parse(p.get('t')); if (inRange(ms)) out.simMs = ms; else out.issues.push('t'); }
  const d = Number(p.get('d')), az = Number(p.get('az')), el = Number(p.get('el'));
  if (p.has('d')) {
    const cam = { az, el, dist: d, fov: 45 };
    if (p.has('f')) cam.focus = p.get('f'); else if (p.has('pv')) cam.pivot = p.get('pv').split(',').map(Number);
    const c = sanitizeCamera(cam);
    if (c) out.cam = c; else out.issues.push('camera');
  }
  if (p.has('sel')) { const id = p.get('sel'); if (BODY[id]) out.selected = id; else out.issues.push('sel'); }
  if (p.has('s')) out.scale = p.get('s') === 'r' ? 'relative' : 'exploration';
  if (p.has('fr')) out.frame = p.get('fr') === 'earth' ? 'earth' : 'sun';
  if (p.has('r')) { const r = Number(p.get('r')); if (fin(r) && r >= 1 && r <= 3.2e8) out.rate = r; else out.issues.push('r'); }
  if (p.has('p')) out.playing = p.get('p') === '1';
  if (p.get('dir') === '-1') out.direction = -1;
  if (p.get('l') === 'pt' || p.get('l') === 'en') out.lang = p.get('l');
  return out;
}
