// Command palette: one search box for bodies, commands and glossary terms. Commands come from the
// shared action registry, so the palette can never drift from the buttons and shortcuts.
import { h, clear, icon, openDialog, put } from '../app/dom.js';
import { T, L } from '../i18n.js';
import { BODY } from '../data/catalog.js';
import { fold } from '../data/texts.js';
import { GLOSSARY } from '../data/glossary.js';
import { nameOf, subtitleOf, bodyDot, searchBodies } from './common.js';
import { openEncyclopedia } from './learn.js';

const GROUPS = { time: { pt: 'Tempo', en: 'Time' }, view: { pt: 'Vista', en: 'View' }, layers: { pt: 'Camadas', en: 'Layers' }, tools: { pt: 'Ferramentas', en: 'Tools' }, learn: { pt: 'Aprender', en: 'Learn' }, app: { pt: 'Aplicativo', en: 'App' } };
const SUGGESTED = ['view.overview', 'time.now', 'tool.measure', 'learn.tours', 'scale.toggle', 'app.help'];

export function openPalette(app) {
  const { actions } = app;
  const d = openDialog({ title: T('Buscar corpos e comandos', 'Search bodies and commands'), className: 'dialog-palette', initialFocus: '#pal-input' });
  const list = h('ul', { class: 'pal-list', role: 'listbox', id: 'pal-list', 'aria-label': T('Resultados', 'Results') });
  const status = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
  const input = h('input', {
    type: 'text', id: 'pal-input', class: 'input pal-input', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'pal-list', 'aria-autocomplete': 'list', autocomplete: 'off', spellcheck: 'false',
    placeholder: T('Digite um nome ou comando: “titã”, “órbitas”, “eclipse”…', 'Type a name or command: “titan”, “orbits”, “eclipse”…'),
    'aria-label': T('Buscar corpos e comandos', 'Search bodies and commands'),
  });
  let results = [], active = 0;

  function compute(q) {
    const out = [];
    const f = fold(q);
    if (!f) {
      const favs = app.data.favorites.filter((id) => BODY[id]).slice(0, 4);
      for (const id of [...new Set([...favs, 'earth', 'moon', 'jupiter', 'saturn'])].slice(0, 6)) out.push({ type: 'body', id });
      for (const id of SUGGESTED) if (actions.isEnabled(id)) out.push({ type: 'action', id });
      return out;
    }
    for (const id of searchBodies(q).slice(0, 8)) out.push({ type: 'body', id });
    const words = f.split(/\s+/);
    const acts = [];
    for (const a of actions.list()) {
      if (a.hidden || !actions.isEnabled(a.id)) continue;
      const title = fold(actions.title(a.id)), hay = `${title} ${fold(a.keywords || '')} ${fold(a.id.replace(/[._]/g, ' '))}`;
      if (!words.every((w) => hay.includes(w))) continue;
      acts.push({ type: 'action', id: a.id, score: title.startsWith(f) ? 3 : title.split(/\s+/).some((w) => w.startsWith(words[0])) ? 2 : 1 });
    }
    acts.sort((a, b) => b.score - a.score);
    out.push(...acts.slice(0, 12));
    for (const g of GLOSSARY) { const t = fold(L(g.term)); if (words.every((w) => t.includes(w))) out.push({ type: 'term', id: g.id, term: g }); }
    return out;
  }
  function run(r) {
    d.close();
    if (r.type === 'body') app.select(r.id, { focus: true });
    else if (r.type === 'action') actions.run(r.id);
    else openEncyclopedia(app, 'glossary', r.id);
  }
  function draw() {
    clear(list);
    results = compute(input.value); active = Math.min(active, Math.max(0, results.length - 1));
    if (!results.length) {
      put(list, h('li', { class: 'empty', role: 'presentation' }, h('p', { text: T(`Nada encontrado para “${input.value.trim()}”.`, `Nothing found for “${input.value.trim()}”.`) }), h('p', { class: 'hint', text: T('Tente o nome de um corpo, de uma camada ou de uma ferramenta.', 'Try the name of a body, a layer or a tool.') })));
      status.textContent = T('Nenhum resultado', 'No results'); input.removeAttribute('aria-activedescendant');
      return;
    }
    results.forEach((r, i) => {
      let left, main, sub, right = null;
      if (r.type === 'body') { left = bodyDot(r.id, 14); main = nameOf(r.id); sub = subtitleOf(r.id); }
      else if (r.type === 'action') {
        const a = actions.get(r.id);
        left = icon(a.checked ? (actions.isChecked(r.id) ? 'check' : 'minus') : 'bolt', 16); main = actions.title(r.id);
        sub = `${L(GROUPS[a.group] || GROUPS.app)}${a.checked ? ` · ${actions.isChecked(r.id) ? T('ligado', 'on') : T('desligado', 'off')}` : ''}`;
        if (actions.keyHint(r.id)) right = h('kbd', { text: actions.keyHint(r.id) });
      } else { left = icon('book', 16); main = L(r.term.term); sub = T('Glossário', 'Glossary'); }
      put(list, h('li', { class: `pal-item ${i === active ? 'is-active' : ''}`, role: 'option', id: `pal-o-${i}`, 'aria-selected': String(i === active), onclick: () => run(r), onpointermove: () => { if (active !== i) { active = i; mark(); } } },
        h('span', { class: 'pal-ico' }, left), h('span', { class: 'pal-main' }, main, h('small', { class: 'pal-sub', text: sub })), right));
    });
    input.setAttribute('aria-activedescendant', `pal-o-${active}`);
    status.textContent = T(`${results.length} resultado(s)`, `${results.length} result(s)`);
  }
  function mark() {
    [...list.children].forEach((li, i) => { li.classList.toggle('is-active', i === active); li.setAttribute('aria-selected', String(i === active)); });
    input.setAttribute('aria-activedescendant', `pal-o-${active}`);
    const cur = list.children[active]; if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
  }
  input.addEventListener('input', () => { active = 0; draw(); });
  input.addEventListener('keydown', (e) => {
    if (!results.length && e.key !== 'Escape') return;
    if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % results.length; mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + results.length) % results.length; mark(); }
    else if (e.key === 'Home' && results.length) { e.preventDefault(); active = 0; mark(); }
    else if (e.key === 'End' && results.length) { e.preventDefault(); active = results.length - 1; mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (results[active]) run(results[active]); }
  });
  put(d.body, h('div', { class: 'input-wrap pal-wrap' }, icon('search', 18), input), status, list,
    h('p', { class: 'hint pal-hint', text: T('↑ ↓ para escolher · Enter para abrir · Esc para fechar', '↑ ↓ to choose · Enter to open · Esc to close') }));
  draw();
  return d;
}
