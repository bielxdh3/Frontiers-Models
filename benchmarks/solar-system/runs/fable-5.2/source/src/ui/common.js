// Small shared UI pieces: body chips, badges, key/value rows, search ranking, external links.
import { h, icon } from '../app/dom.js';
import { T, L } from '../i18n.js';
import { BODIES, BODY, SOURCES } from '../data/catalog.js';
import { NAMES, ALIASES, KIND_NAMES, fold } from '../data/texts.js';

export const nameOf = (id) => (NAMES[id] ? L(NAMES[id]) : id);
export const kindOf = (id) => L(KIND_NAMES[BODY[id].kind]);

/** "Lua de Júpiter" / "Planeta" / "Região esquemática" */
export function subtitleOf(id) {
  const def = BODY[id];
  if (def.kind === 'moon') return T(`Lua de ${nameOf(def.parent)}`, `Moon of ${nameOf(def.parent)}`);
  if (def.kind === 'planet' && def.giant) return def.giant === 'gas' ? T('Planeta · gigante gasoso', 'Planet · gas giant') : T('Planeta · gigante de gelo', 'Planet · ice giant');
  return kindOf(id);
}

export function bodyDot(id, size = 12) {
  const def = BODY[id];
  const el = h('span', { class: `dot dot-${def.kind}`, 'aria-hidden': 'true' });
  el.style.width = el.style.height = `${size}px`;
  el.style.background = def.kind === 'region' ? 'transparent' : `radial-gradient(circle at 35% 30%, ${def.color}, ${def.color2 || def.color})`;
  if (def.kind === 'region') el.style.borderColor = def.color;
  return el;
}
export function bodyChip(id, onclick, { pressed = null, title = null } = {}) {
  return h('button', { type: 'button', class: 'chip chip-body', onclick, 'aria-pressed': pressed === null ? null : String(pressed), title }, bodyDot(id, 10), h('span', { text: nameOf(id) }));
}

const BADGES = {
  model: { cls: 'model', pt: 'Calculado pelo modelo', en: 'Computed by the model' },
  historical: { cls: 'sourced', pt: 'Data histórica (fonte citada)', en: 'Historical date (cited source)' },
  sourced: { cls: 'sourced', pt: 'Valor de fonte citada', en: 'Value from a cited source' },
  schematic: { cls: 'schematic', pt: 'Esquemático', en: 'Schematic' },
  hypothetical: { cls: 'schematic', pt: 'Hipotético', en: 'Hypothetical' },
  definition: { cls: 'neutral', pt: 'Definição', en: 'Definition' },
  reference: { cls: 'neutral', pt: 'Valor de referência (não reconsultado)', en: 'Reference value (not re-checked)' },
  derived: { cls: 'model', pt: 'Calculado', en: 'Derived' },
  illustrative: { cls: 'schematic', pt: 'Ilustrativo', en: 'Illustrative' },
  uncertain: { cls: 'warn', pt: 'Incerto', en: 'Uncertain' },
  live: { cls: 'live', pt: 'Agora no modelo', en: 'Now in the model' },
};
export function badge(kind, text = null) {
  const b = BADGES[kind] || BADGES.definition;
  return h('span', { class: `badge badge-${b.cls}`, text: text || T(b.pt, b.en) });
}
export const badgeText = (kind) => { const b = BADGES[kind] || BADGES.definition; return T(b.pt, b.en); };

/** <div class="kv"><dt>label</dt><dd>value <small>note</small></dd></div> */
export function kv(label, value, { note = null, badges = [], live = null } = {}) {
  const dd = h('dd', null, h('span', { class: 'kv-value', 'data-live': live }, value), badges.map((b) => badge(b)), note ? h('small', { class: 'kv-note', text: note }) : null);
  return h('div', { class: 'kv' }, h('dt', { text: label }), dd);
}
export const section = (title, ...children) => h('section', { class: 'sec' }, title ? h('h3', { class: 'sec-title', text: title }) : null, children);

export function extLink(url, text) {
  return h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', class: 'ext' }, text, icon('external', 13), h('span', { class: 'sr-only', text: T(' (abre em nova aba)', ' (opens in a new tab)') }));
}
export function sourceItem(key) {
  const s = SOURCES[key]; if (!s) return null;
  const checked = s.checked ? T(`conferido em ${s.checked}`, `checked on ${s.checked}`) : T('citado da referência publicada, não reconsultado nesta compilação', 'cited from the published reference, not re-read for this build');
  return h('li', { class: 'src' }, h('strong', { text: s.org }), ' — ', s.url ? extLink(s.url, s.title) : h('span', { text: s.title }), h('small', { class: 'hint', text: ` (${checked})` }));
}

/** Rank catalog entries for a query (case- and diacritic-insensitive, names in both languages plus aliases). */
export function searchBodies(query) {
  const q = fold(query);
  if (!q) return BODIES.map((b) => b.id);
  const out = [];
  for (const b of BODIES) {
    const names = [NAMES[b.id].pt, NAMES[b.id].en].map(fold);
    const extra = [...(ALIASES[b.id] || []), KIND_NAMES[b.kind].pt, KIND_NAMES[b.kind].en, b.id].map(fold);
    let score = 0;
    for (const n of names) {
      if (n === q) score = Math.max(score, 100);
      else if (n.startsWith(q)) score = Math.max(score, 85);
      else if (n.split(/\s+/).some((w) => w.startsWith(q))) score = Math.max(score, 70);
      else if (n.includes(q)) score = Math.max(score, 50);
    }
    for (const n of extra) {
      if (n === q) score = Math.max(score, 80);
      else if (n.startsWith(q)) score = Math.max(score, 60);
      else if (q.length > 2 && n.includes(q)) score = Math.max(score, 35);
    }
    if (b.parent && b.kind === 'moon') { const pn = [NAMES[b.parent].pt, NAMES[b.parent].en].map(fold); if (pn.some((n) => n === q || (q.length > 2 && n.startsWith(q)))) score = Math.max(score, 30); }
    if (score > 0) out.push([b.id, score]);
  }
  return out.sort((a, c) => c[1] - a[1]).map((x) => x[0]);
}

/** Scene layers in menu order: [settings key, label, optional shortcut key]. */
export const LAYERS = [
  ['labels', { pt: 'Rótulos', en: 'Labels' }, 'L'], ['orbits', { pt: 'Órbitas', en: 'Orbits' }, 'O'], ['trails', { pt: 'Rastros', en: 'Trails' }, 'T'],
  ['barycenters', { pt: 'Baricentros', en: 'Barycenters' }], ['axes', { pt: 'Eixo de rotação do selecionado', en: 'Rotation axis of the selection' }, 'X'],
  ['distanceRings', { pt: 'Anéis de distância (UA)', en: 'Distance rings (AU)' }], ['belts', { pt: 'Cinturões (esquemáticos)', en: 'Belts (schematic)' }],
  ['heliosphere', { pt: 'Heliosfera (esquemática)', en: 'Heliosphere (schematic)' }], ['oort', { pt: 'Nuvem de Oort (esquemática)', en: 'Oort Cloud (schematic)' }],
  ['planetRings', { pt: 'Anéis dos planetas', en: 'Planetary rings' }], ['atmospheres', { pt: 'Atmosferas', en: 'Atmospheres' }],
  ['stars', { pt: 'Estrelas de fundo', en: 'Background stars' }], ['milkyWay', { pt: 'Via Láctea', en: 'Milky Way' }],
  ['showMoons', { pt: 'Luas', en: 'Moons' }], ['showDwarfs', { pt: 'Planetas anões', en: 'Dwarf planets' }], ['showSmall', { pt: 'Asteroide e cometa', en: 'Asteroid and comet' }],
];

export const SCALE_NAMES = { exploration: { pt: 'Exploração', en: 'Exploration' }, relative: { pt: 'Relativa', en: 'Relative' } };
export const FRAME_NAMES = { sun: { pt: 'Sol', en: 'Sun' }, earth: { pt: 'Terra', en: 'Earth' } };
