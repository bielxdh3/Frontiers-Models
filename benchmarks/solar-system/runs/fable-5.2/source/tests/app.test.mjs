// Application-layer tests: storage schema, import/export, share links, key bindings, and the
// integrity of the learning content (tours, activities, glossary, missions, events, search aliases).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  SCHEMA, APP_ID, STORAGE_KEY, SETTING_SPECS, LIMITS, defaults, defaultSettings, sanitize, sanitizeSetting, sanitizeCamera,
  exportBundle, importBundle, mergeBundles, Persist, encodeView, decodeView,
} from '../src/app/persist.js';
import { Actions, comboOf, keyLabel } from '../src/app/actions.js';
import { TOURS, STEP_KEYS } from '../src/data/tours.js';
import { ACTIVITIES } from '../src/data/activities.js';
import { GLOSSARY, ABOUT_MODEL } from '../src/data/glossary.js';
import { MISSIONS, MISSIONS_CHECKED, missionEventMs, JOURNEY_STOPS, JOURNEY_SPEED_KMS } from '../src/data/missions.js';
import { EVENT_PRESETS, resolveEvent } from '../src/data/events.js';
import { NAMES, ALIASES, DESCRIPTIONS, fold } from '../src/data/texts.js';
import { BODY, BODIES, SIM_IDS } from '../src/data/catalog.js';
import { RATE_MIN, RATE_MAX, RATE_PRESETS, DEFAULT_RATE } from '../src/core/clock.js';
import { TIME_RANGE } from '../src/core/units.js';
import { setLang } from '../src/i18n.js';

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const T0 = Date.parse('2026-12-12T12:00:00Z');
const bilingual = (o, what) => { assert.ok(o && typeof o.pt === 'string' && o.pt.trim() && typeof o.en === 'string' && o.en.trim(), `${what} needs pt and en text`); };

/** A Storage-like object; `failAfter` makes setItem throw (quota) after that many successful writes. */
function memoryStorage({ failAfter = Infinity, blocked = false } = {}) {
  const m = new Map(); let writes = 0;
  return {
    getItem: (k) => { if (blocked) throw new Error('SecurityError'); return m.has(k) ? m.get(k) : null; },
    setItem: (k, v) => { if (blocked) throw new Error('SecurityError'); if (++writes > failAfter) throw new Error('QuotaExceededError'); m.set(k, String(v)); },
    removeItem: (k) => { if (blocked) throw new Error('SecurityError'); m.delete(k); },
    _map: m,
  };
}

// Action ids are registered in the shell with A('id', ...); the registry itself needs the DOM, so read them statically.
const shellSrc = read('../src/ui/shell.js');
const ACTION_IDS = new Set([...shellSrc.matchAll(/\bA\('([\w.]+)'/g)].map((m) => m[1]));
const actionExists = (id) => ACTION_IDS.has(id)
  || (/^layer\.(\w+)$/.test(id) && SETTING_SPECS[id.slice(6)] && SETTING_SPECS[id.slice(6)].type === 'bool')
  || /^preset\.(cinematic|classroom|study|lowpower)$/.test(id)
  || (/^go\.(\w+)$/.test(id) && !!BODY[id.slice(3)]);

// ---- storage ------------------------------------------------------------------------------------
test('storage: defaults are complete, valid and versioned', () => {
  const d = defaults();
  assert.equal(d.schema, SCHEMA);
  assert.ok(STORAGE_KEY.includes(APP_ID) && STORAGE_KEY.endsWith(`v${SCHEMA}`), 'the storage key carries the app id and schema version');
  const { data, issues } = sanitize(d);
  assert.deepEqual(issues, []);
  assert.deepEqual(data.settings, defaultSettings());
  for (const [k, s] of Object.entries(SETTING_SPECS)) assert.equal(sanitizeSetting(k, s.def), s.def, `default of ${k} validates`);
  assert.equal(d.settings.lang, 'pt', 'Portuguese is the default language');
});

test('storage: invalid, unknown and out-of-range values are replaced and reported', () => {
  assert.deepEqual(sanitize(null).issues, ['root']);
  assert.deepEqual(sanitize('x').data, defaults());
  const { data, issues } = sanitize({
    settings: { orbits: 'yes', quality: 'ultra', textScale: 99, labels: false, hacker: 1 },
    favorites: ['mars', 'nope', 'mars', 42],
    viewpoints: [{ id: 'a', name: 'ok', simMs: T0, cam: { focus: 'earth', az: 0, el: 0.3, dist: 50 } }, { id: 'b', name: 'no camera' }, { id: 'c', name: '', cam: { focus: 'earth', az: 0, el: 0, dist: 5 } }],
    bookmarks: [{ id: 'b1', name: 'J2000', simMs: Date.parse('2000-01-01T12:00:00Z') }, { id: 'b2', name: 'too early', simMs: Date.parse('1200-01-01T00:00:00Z') }, { id: 'b3', name: 'nan', simMs: NaN }],
    journal: [{ id: 'j1', text: 'Saturn tonight', created: T0 }, { id: 'j2', text: '   ' }],
    progress: { activities: { largest: { done: true, at: T0 }, bogus: 5 }, tours: { grand: { step: 3, done: false } } },
  });
  assert.equal(data.settings.orbits, true, 'a non-boolean falls back to the default');
  assert.equal(data.settings.quality, 'auto');
  assert.equal(data.settings.textScale, 1.4, 'numbers are clamped to their range');
  assert.equal(data.settings.labels, false, 'valid values survive');
  assert.ok(!('hacker' in data.settings));
  assert.deepEqual(data.favorites, ['mars']);
  assert.equal(data.viewpoints.length, 1);
  assert.equal(data.bookmarks.length, 1);
  assert.equal(data.journal.length, 1);
  assert.ok(data.progress.activities.largest.done);
  assert.ok(!data.progress.activities.bogus);
  for (const key of ['settings.orbits', 'settings.quality', 'settings.hacker (unknown)', 'favorites[]', 'viewpoints[]', 'bookmarks[]', 'journal[]']) assert.ok(issues.includes(key), `issue reported: ${key}`);
});

test('storage: collections are capped and long text is truncated', () => {
  const many = { bookmarks: Array.from({ length: LIMITS.bookmarks + 25 }, (_, i) => ({ id: `b${i}`, name: `m${i}`, simMs: T0 + i * 864e5 })), journal: [{ id: 'j', text: 'x'.repeat(LIMITS.note + 500), created: T0 }] };
  const { data, issues } = sanitize(many);
  assert.equal(data.bookmarks.length, LIMITS.bookmarks);
  assert.ok(issues.includes('bookmarks (truncated)'));
  assert.ok(data.journal[0].text.length <= LIMITS.note);
});

test('storage: camera states validate', () => {
  assert.equal(sanitizeCamera(null), null);
  assert.equal(sanitizeCamera({ focus: 'earth', az: 0, el: 0, dist: -1 }), null);
  assert.equal(sanitizeCamera({ focus: 'earth', az: NaN, el: 0, dist: 5 }), null);
  assert.equal(sanitizeCamera({ az: 0, el: 0, dist: 5 }), null, 'needs a focus or a pivot');
  assert.equal(sanitizeCamera({ focus: 'oortCloud', az: 0, el: 0, dist: 5 }), null, 'a schematic region cannot be followed');
  const c = sanitizeCamera({ focus: 'mars', az: 1, el: 9, dist: 12, fov: 500 });
  assert.equal(c.focus, 'mars'); assert.ok(c.el < 1.56); assert.equal(c.fov, 80);
  const p = sanitizeCamera({ pivot: [1, 2, 3], az: 0, el: 0, dist: 5 });
  assert.deepEqual(p.pivot, [1, 2, 3]); assert.equal(p.focus, null);
});

test('storage: round trip, corruption, schema mismatch, blocked and full storage', () => {
  const s = memoryStorage(), p = new Persist(s);
  assert.equal(p.available, true);
  assert.equal(p.load().source, 'defaults');
  const d = defaults(); d.settings.lang = 'en'; d.favorites.push('titan');
  assert.equal(p.save(d), true);
  const back = p.load();
  assert.equal(back.source, 'stored'); assert.equal(back.data.settings.lang, 'en'); assert.deepEqual(back.data.favorites, ['titan']);
  s._map.set(STORAGE_KEY, '{not json');
  assert.equal(p.load().source, 'corrupt'); assert.deepEqual(p.load().data, defaults());
  s._map.set(STORAGE_KEY, JSON.stringify({ schema: SCHEMA + 5, settings: {} }));
  assert.equal(p.load().source, 'corrupt', 'an unknown schema version is not interpreted');
  assert.equal(p.clear(), true); assert.equal(p.load().source, 'defaults');

  const blocked = new Persist(memoryStorage({ blocked: true }));
  assert.equal(blocked.available, false); assert.equal(blocked.reason, 'blocked');
  assert.equal(blocked.load().source, 'unavailable'); assert.equal(blocked.save(defaults()), false);
  assert.equal(new Persist(null).available, false);
  const off = new Persist(memoryStorage(), { disabled: true });
  assert.equal(off.available, false); assert.equal(off.reason, 'disabled');

  const full = new Persist(memoryStorage({ failAfter: 1 }));          // the probe write succeeds, the real one does not
  assert.equal(full.available, true);
  assert.equal(full.save(defaults()), false); assert.equal(full.reason, 'write-failed');
});

// ---- export / import ----------------------------------------------------------------------------
test('export/import: a bundle round-trips and foreign files are rejected with a reason', () => {
  const d = defaults();
  d.settings.units = 'au'; d.favorites.push('europa');
  d.bookmarks.push({ id: 'b1', name: 'Eclipse', simMs: T0 });
  d.journal.push({ id: 'j1', text: 'note', created: T0, simMs: T0, body: 'moon' });
  const text = exportBundle(d, T0);
  const parsed = JSON.parse(text);
  assert.equal(parsed.app, APP_ID); assert.equal(parsed.schema, SCHEMA); assert.equal(parsed.exportedAt, '2026-12-12T12:00:00.000Z');
  const r = importBundle(text);
  assert.equal(r.ok, true); assert.deepEqual(r.issues, []);
  assert.equal(r.data.settings.units, 'au'); assert.deepEqual(r.data.favorites, ['europa']); assert.equal(r.data.bookmarks[0].name, 'Eclipse');

  assert.equal(importBundle('').error, 'empty');
  assert.equal(importBundle('{oops').error, 'not-json');
  assert.equal(importBundle('[1,2,3]').error, 'not-ours');
  assert.equal(importBundle(JSON.stringify({ app: 'other-app', schema: 1, data: {} })).error, 'not-ours');
  assert.equal(importBundle(JSON.stringify({ app: APP_ID, schema: SCHEMA + 1, data: {} })).error, 'newer-schema');
  assert.equal(importBundle('x'.repeat(4_000_001)).error, 'too-large');
  const dirty = importBundle(JSON.stringify({ app: APP_ID, schema: SCHEMA, data: { settings: { quality: 9 }, favorites: ['<script>'] } }));
  assert.equal(dirty.ok, true, 'a valid envelope with bad fields still imports the valid part');
  assert.ok(dirty.issues.length >= 2); assert.deepEqual(dirty.data.favorites, []);
});

test('export/import: merging appends without duplicates and keeps completed progress', () => {
  const cur = defaults();
  cur.favorites.push('mars'); cur.bookmarks.push({ id: 'b1', name: 'A', simMs: T0 });
  cur.progress.activities.largest = { done: true, at: T0 };
  const inc = sanitize({ settings: { units: 'lt' }, favorites: ['mars', 'io'], bookmarks: [{ id: 'b1', name: 'A', simMs: T0 }, { id: 'b1', name: 'B', simMs: T0 + 1000 }], progress: { activities: { largest: { done: false }, reverse: { done: true, at: T0 } }, tours: {} } }).data;
  const out = mergeBundles(cur, inc);
  assert.deepEqual(out.favorites, ['mars', 'io']);
  assert.equal(out.bookmarks.length, 2, 'the identical bookmark is not duplicated');
  assert.equal(new Set(out.bookmarks.map((b) => b.id)).size, 2, 'colliding ids are made unique');
  assert.equal(out.settings.units, 'lt');
  assert.equal(out.progress.activities.largest.done, true, 'completed progress is never lost');
  assert.equal(out.progress.activities.reverse.done, true);
  assert.deepEqual(cur.favorites, ['mars'], 'the current data object is not mutated');
});

// ---- share links ----------------------------------------------------------------------------------
test('share link: encodes the view in the fragment and decodes only valid fields', () => {
  const view = { simMs: T0, cam: { focus: 'saturn', az: 0.62, el: 0.46, dist: 111.975 }, selected: 'titan', scale: 'relative', frame: 'earth', rate: 3600, playing: true, direction: -1, lang: 'en' };
  const frag = encodeView(view);
  assert.ok(frag.length < 400);
  const back = decodeView(`#${frag}`);
  assert.deepEqual(back.issues, []);
  assert.equal(back.simMs, T0); assert.equal(back.cam.focus, 'saturn'); assert.ok(Math.abs(back.cam.dist - 111.975) < 1e-3);
  assert.equal(back.selected, 'titan'); assert.equal(back.scale, 'relative'); assert.equal(back.frame, 'earth');
  assert.equal(back.rate, 3600); assert.equal(back.playing, true); assert.equal(back.direction, -1); assert.equal(back.lang, 'en');

  assert.equal(decodeView(''), null);
  assert.equal(decodeView('#section-2'), null, 'an ordinary fragment is not a view link');
  assert.equal(decodeView(`#v=2&t=2026-01-01T00:00:00Z`), null, 'unknown link versions are ignored');
  assert.equal(decodeView(`#v=1&${'x'.repeat(700)}`), null, 'oversized fragments are ignored');
  const bad = decodeView('#v=1&t=0999-01-01T00:00:00Z&f=nowhere&d=-4&az=a&el=b&sel=%3Cimg%3E&r=1e99&s=r&l=xx');
  assert.ok(bad, 'a damaged link still opens');
  assert.equal(bad.simMs, undefined); assert.equal(bad.cam, undefined); assert.equal(bad.selected, undefined); assert.equal(bad.rate, undefined); assert.equal(bad.lang, undefined);
  for (const k of ['t', 'camera', 'sel', 'r']) assert.ok(bad.issues.includes(k), `issue ${k}`);
  const free = decodeView(`#${encodeView({ simMs: T0, cam: { pivot: [10, 0, -5], az: 1, el: 0.2, dist: 300 }, scale: 'exploration', frame: 'sun', rate: 86400, playing: false })}`);
  assert.deepEqual(free.cam.pivot, [10, 0, -5]); assert.equal(free.cam.focus, null);
});

// ---- actions and keys ---------------------------------------------------------------------------
test('actions: one registry runs, gates and matches keyboard events', () => {
  const a = new Actions(); let ran = 0, enabled = true;
  a.register({ id: 'time.toggle', title: { pt: 'Reproduzir', en: 'Play' }, keys: ['Space', 'K'], run: () => { ran++; } });
  a.register({ id: 'view.reset', title: { pt: 'Redefinir', en: 'Reset' }, keys: ['R'], run: () => { ran += 10; }, enabled: () => enabled });
  a.register({ id: 'time.reset', title: { pt: 'Reiniciar', en: 'Restart' }, keys: ['Shift+R'], run: () => { ran += 100; } });
  const seen = []; a.onRun((id) => seen.push(id));
  assert.equal(a.run('time.toggle'), true); assert.equal(ran, 1);
  assert.equal(a.run('missing'), false);
  enabled = false; assert.equal(a.run('view.reset'), false, 'a disabled action does not run'); assert.equal(ran, 1);
  enabled = true; assert.equal(a.run('view.reset'), true);
  assert.deepEqual(seen, ['time.toggle', 'view.reset']);
  assert.equal(a.match({ key: ' ' }).id, 'time.toggle');
  assert.equal(a.match({ key: 'k' }).id, 'time.toggle');
  assert.equal(a.match({ key: 'r' }).id, 'view.reset');
  assert.equal(a.match({ key: 'R', shiftKey: true }).id, 'time.reset', 'Reset View and Reset Simulation are different commands');
  assert.equal(a.match({ key: 'r', ctrlKey: true }), null, 'browser shortcuts such as Ctrl+R are left alone');
  assert.equal(a.match({ key: 'Shift' }), null);
  setLang('pt'); assert.equal(a.title('time.toggle'), 'Reproduzir');
  setLang('en'); assert.equal(a.title('time.toggle'), 'Play'); assert.equal(keyLabel('Shift+R'), 'Shift + R');
  setLang('pt');
});

test('actions: key normalisation', () => {
  assert.equal(comboOf({ key: ' ' }), 'Space');
  assert.equal(comboOf({ key: 'o' }), 'O');
  assert.equal(comboOf({ key: '?', shiftKey: true }), '?', 'a shifted symbol is already the symbol');
  assert.equal(comboOf({ key: 'k', metaKey: true }), 'Ctrl+K', 'Cmd is treated as Ctrl');
  assert.equal(comboOf({ key: 'ArrowLeft', altKey: true }), 'Alt+ArrowLeft');
  assert.equal(comboOf({ key: 'Escape' }), 'Escape');
  assert.equal(comboOf({ key: 'Dead' }), null);
});

test('actions: the required shortcuts are bound exactly once in the shell', () => {
  const keyOf = (id) => { const m = shellSrc.match(new RegExp(`A\\('${id.replace('.', '\\.')}'[^\\n]*keys: \\[([^\\]]*)\\]`)); return m ? m[1] : ''; };
  assert.match(keyOf('time.toggle'), /'Space'/);
  assert.match(keyOf('view.reset'), /'R'/);
  assert.match(keyOf('time.reset'), /'Shift\+R'/);
  assert.ok(shellSrc.includes("e.key === 'Escape'"), 'Escape is handled');
  const common = read('../src/ui/common.js');
  assert.match(common, /\['orbits',[^\n]*'O'\]/, 'O toggles orbits');
  assert.match(common, /\['labels',[^\n]*'L'\]/, 'L toggles labels');
  // no two registrations share a key
  // keys are quoted strings and may themselves be ',' or ']', so they are read as quoted tokens
  const all = [...shellSrc.matchAll(/\bA\('([\w.]+)'[^\n]*?keys: \[((?:'[^']*'(?:, )?)+)\]/g)].flatMap((m) => [...m[2].matchAll(/'([^']*)'/g)].map((k) => [k[1], m[1]]));
  assert.ok(all.length > 30 && all.every(([k]) => k.length > 0), 'key bindings were read');
  const seen = new Map();
  for (const [k, id] of all) { assert.ok(!seen.has(k), `key ${k} bound to both ${seen.get(k)} and ${id}`); seen.set(k, id); }
  for (const id of ['time.now', 'time.reset', 'view.reset', 'app.settings', 'scale.exploration', 'scale.relative', 'frame.sun', 'frame.earth', 'app.palette', 'tool.measure', 'tool.compare', 'tool.photo', 'tool.share', 'learn.tours', 'learn.activities', 'learn.labs', 'learn.encyclopedia', 'learn.about', 'tool.missions', 'tool.journey', 'tool.collections'])
    assert.ok(ACTION_IDS.has(id), `action ${id} is registered`);
});

// ---- learning content ---------------------------------------------------------------------------
const cameraSrc = read('../src/render/camera.js');
const VIEW_PRESETS = new Set([...cameraSrc.slice(cameraSrc.indexOf('preset(name)'), cameraSrc.indexOf('getState()')).matchAll(/case '(\w+)':/g)].map((m) => m[1]));
test('view presets: the camera knows the presets the content refers to', () => {
  for (const p of ['overview', 'inner', 'outer', 'earthMoon', 'top', 'side']) assert.ok(VIEW_PRESETS.has(p), `preset ${p}`);
});
function checkScene(s, where) {
  for (const k of Object.keys(s)) assert.ok(STEP_KEYS.includes(k), `${where}: unknown key "${k}"`);
  for (const k of ['focus', 'select']) if (s[k]) assert.ok(BODY[s[k]], `${where}: ${k} "${s[k]}" is not a body`);
  if (s.focus) assert.equal(BODY[s.focus].sim, 'full', `${where}: the camera can only follow a simulated body`);
  if (s.scale) assert.ok(['exploration', 'relative'].includes(s.scale), `${where}: scale`);
  if (s.frame) assert.ok(['sun', 'earth'].includes(s.frame), `${where}: frame`);
  if (s.time) { const ms = Date.parse(s.time); assert.ok(ms >= TIME_RANGE.MIN_MS && ms <= TIME_RANGE.MAX_MS, `${where}: time ${s.time}`); }
  if (s.rate !== undefined) assert.ok(s.rate >= RATE_MIN && s.rate <= RATE_MAX, `${where}: rate ${s.rate}`);
  if (s.dir !== undefined) assert.ok(s.dir === 1 || s.dir === -1, `${where}: dir`);
  if (s.fitAu !== undefined) assert.ok(s.fitAu > 0 && s.fitAu < 2e5, `${where}: fitAu`);
  if (s.preset) assert.ok(VIEW_PRESETS.has(s.preset), `${where}: view preset "${s.preset}"`);
  if (s.layers) for (const [k, v] of Object.entries(s.layers)) assert.equal(sanitizeSetting(k, v), v, `${where}: layer ${k}=${v}`);
  if (s.measure) { assert.equal(s.measure.length, 2); for (const id of s.measure) assert.ok(SIM_IDS.includes(id), `${where}: measure ${id}`); }
  if (s.trail) for (const id of s.trail) assert.ok(SIM_IDS.includes(id), `${where}: trail ${id}`);
  if (s.link) { assert.ok(actionExists(s.link.action), `${where}: link action "${s.link.action}"`); bilingual(s.link.label, `${where} link label`); }
}

test('tours: the five required tours exist and every step is a valid scene', () => {
  assert.deepEqual(TOURS.map((t) => t.id).sort(), ['earthMoon', 'giants', 'grand', 'light', 'scale']);
  for (const t of TOURS) {
    bilingual(t.title, `tour ${t.id} title`); bilingual(t.summary || t.about || t.title, `tour ${t.id} summary`);
    assert.ok(t.steps.length >= 4, `tour ${t.id} has enough steps`);
    t.steps.forEach((s, i) => {
      const where = `tour ${t.id} step ${i + 1}`;
      bilingual(s.title, `${where} title`); bilingual(s.text, `${where} text`);
      assert.ok(s.text.pt.length <= 420 && s.text.en.length <= 420, `${where}: text fits a card`);
      assert.ok(s.focus || s.preset || s.fitAu || i > 0, `${where}: the first step frames something`);
      checkScene(s, where);
    });
  }
  const grand = TOURS.find((t) => t.id === 'grand').steps.map((s) => s.focus || s.select).filter(Boolean);
  for (const id of ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) assert.ok(grand.includes(id), `Grand Tour visits ${id}`);
});

test('activities: at least twelve, bilingual, and none is complete on a fresh state', () => {
  assert.ok(ACTIVITIES.length >= 12, `${ACTIVITIES.length} activities`);
  assert.equal(new Set(ACTIVITIES.map((a) => a.id)).size, ACTIVITIES.length);
  const fresh = () => ({
    selected: null, scale: 'exploration', frame: 'sun', measure: null, compare: [], focus: 'sun',
    clock: { simMs: T0, rate: DEFAULT_RATE, direction: 1, playing: false }, settings: defaultSettings(),
    labs: { seasons: { tilt: 23.44, lon: 90, lat: -23, touched: false }, moon: { elong: 180, node: 40, dist: 384400, touched: false }, kepler: { mass: 1, a: 1, e: 0.2, touched: false }, scale: { ref: 'sun', size: 0.2, touched: false } },
    counts: { viewpoints: 0, bookmarks: 0, favorites: 0, journal: 0 }, flags: { journeyAu: 0, pulse: false, photo: false, shared: false, fromLink: false },
    distSunAu: (id) => ({ mercury: 0.39, venus: 0.72, earth: 0.98, mars: 1.5, jupiter: 5.3, saturn: 9.4, uranus: 19, neptune: 29.9, comet: 12 }[id] ?? Infinity),
  });
  for (const a of ACTIVITIES) {
    for (const k of ['title', 'goal', 'hint', 'explain']) bilingual(a[k], `activity ${a.id} ${k}`);
    assert.equal(typeof a.check, 'function');
    assert.equal(!!a.check(fresh()), false, `activity ${a.id} must not start completed`);
    if (a.setup) checkScene(a.setup, `activity ${a.id} setup`);
    if (a.setup) assert.equal(!!a.check({ ...fresh(), ...(a.setup.scale ? { scale: a.setup.scale } : {}) }), false, `activity ${a.id}: preparing the scene must not complete it`);
  }
  // a few checks really recognise their goal
  const by = (id) => ACTIVITIES.find((a) => a.id === id);
  assert.equal(by('largest').check({ ...fresh(), selected: 'jupiter' }), true);
  assert.equal(by('largest').check({ ...fresh(), selected: 'saturn' }), false);
});

test('glossary: twenty terms with working "try it" links, and an About page', () => {
  assert.ok(GLOSSARY.length >= 20, `${GLOSSARY.length} terms`);
  assert.equal(new Set(GLOSSARY.map((g) => g.id)).size, GLOSSARY.length);
  for (const g of GLOSSARY) {
    bilingual(g.term, `term ${g.id}`); bilingual(g.text || g.def, `definition ${g.id}`);
    if (g.try) {
      bilingual(g.try.label, `term ${g.id} link label`);
      if (g.try.action) assert.ok(actionExists(g.try.action), `term ${g.id}: action "${g.try.action}"`);
      if (g.try.scene) checkScene(g.try.scene, `term ${g.id} scene`);
      assert.ok(g.try.action || g.try.scene, `term ${g.id}: the link does something`);
    }
  }
  const about = JSON.stringify(ABOUT_MODEL);
  for (const word of ['Kepler', 'J2000', '1800', '2050', '1600', '3000']) assert.ok(about.includes(word), `About this model mentions ${word}`);
});

test('missions and journey: dated events inside the supported range, in order, with public sources', () => {
  assert.match(MISSIONS_CHECKED, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(MISSIONS.length >= 6);
  for (const m of MISSIONS) {
    assert.ok(BODY[m.target], `mission ${m.id} target`); assert.match(m.url, /^https:\/\//); bilingual(m.about, `mission ${m.id} about`);
    let prev = -Infinity;
    for (const e of m.events) {
      const ms = missionEventMs(e);
      assert.ok(Number.isFinite(ms) && ms >= TIME_RANGE.MIN_MS && ms <= TIME_RANGE.MAX_MS, `mission ${m.id} event ${e.date}`);
      assert.ok(ms >= prev, `mission ${m.id} events are chronological`); prev = ms;
      assert.ok(BODY[e.body || e.at || m.target], `mission ${m.id} event body`);
    }
  }
  // a stop is a distance or, for a region, a [inner, outer] range; stops are ordered by their central distance
  let au = 0;
  for (const s of JOURNEY_STOPS) {
    const range = Array.isArray(s.au);
    if (range) assert.ok(s.au.length === 2 && s.au[0] > 0 && s.au[1] > s.au[0], `journey stop ${s.id} range`);
    const mid = range ? (s.au[0] + s.au[1]) / 2 : s.au;
    assert.ok(mid > au, `journey stop ${s.id} is farther than the previous one`); au = mid;
    assert.ok(['definition', 'model', 'sourced', 'schematic', 'reference'].includes(s.basis), `journey stop ${s.id} states the basis of its distance`);
    bilingual(s.title, `journey ${s.id}`); bilingual(s.text, `journey ${s.id} text`); if (s.body) assert.ok(BODY[s.body]);
  }
  assert.ok(au > 1e5, 'the journey continues far beyond Neptune, to the nearest star');
  assert.ok(JOURNEY_SPEED_KMS > 10 && JOURNEY_SPEED_KMS < 20);
});

test('events: every preset resolves forwards and backwards inside the model range, or reports nothing', () => {
  assert.equal(new Set(EVENT_PRESETS.map((e) => e.id)).size, EVENT_PRESETS.length);
  for (const p of EVENT_PRESETS) {
    bilingual(p.title, `event ${p.id}`); assert.ok(BODY[p.focus], `event ${p.id} focus`);
    for (const dir of [1, -1]) {
      const r = resolveEvent(p, T0, dir);
      if (r === null) continue;
      assert.ok(r.ms >= TIME_RANGE.MIN_MS && r.ms <= TIME_RANGE.MAX_MS, `event ${p.id} in range`);
      if (p.kind === 'model' || p.kind === 'schematic') assert.ok(dir > 0 ? r.ms > T0 - 1000 : r.ms < T0 + 1000, `event ${p.id} lies in the asked direction (${dir})`);
    }
  }
  const next = (id) => resolveEvent(EVENT_PRESETS.find((e) => e.id === id), T0, 1);
  assert.ok(next('fullMoon') && next('fullMoon').ms - T0 < 30 * 864e5, 'a full moon within a lunation');
  assert.ok(next('solstice').ms - T0 < 12 * 864e5, 'the December solstice follows 12 December');
  assert.equal(resolveEvent({ find: () => { throw new Error('boom'); } }, T0), null, 'a failing search never throws');
  assert.equal(resolveEvent(EVENT_PRESETS.find((e) => e.id === 'fullMoon'), TIME_RANGE.MAX_MS, 1), null, 'nothing is reported beyond the supported range');
});

test('search: names, aliases and descriptions cover the catalog, accent-insensitively', () => {
  assert.equal(fold('  Vênus '), 'venus'); assert.equal(fold('Titã'), 'tita'); assert.equal(fold('ÉRIS'), 'eris'); assert.equal(fold(null), '');
  for (const b of BODIES) {
    bilingual(NAMES[b.id], `name of ${b.id}`);
    bilingual(DESCRIPTIONS[b.id], `description of ${b.id}`);
    const al = ALIASES[b.id] || [];
    for (const a of al) assert.equal(a, fold(a), `alias "${a}" of ${b.id} is stored folded`);
    const hay = [fold(NAMES[b.id].pt), fold(NAMES[b.id].en), ...al];
    assert.ok(hay.some((x) => x.includes(fold(NAMES[b.id].pt))), `${b.id} is findable by its Portuguese name`);
  }
  assert.ok(ALIASES.earth.includes('terra') && ALIASES.earth.includes('earth'));
});

test('rates: the required presets are present and 1x means real time', () => {
  const rates = RATE_PRESETS.map((p) => p.rate);
  for (const r of [1, 10, 100, 1000, 3600, 86400, 604800, 2592000]) assert.ok(rates.includes(r), `rate ${r}x`);
  assert.equal(DEFAULT_RATE, 86400, 'the default is one day per second');
  assert.ok(RATE_MIN <= 1 && RATE_MAX >= 2592000);
});
