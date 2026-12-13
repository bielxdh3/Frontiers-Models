// Body navigator: the keyboard- and screen-reader-friendly way to reach every catalog entry.
import { h, clear, icon, iconButton, announce, put } from '../app/dom.js';
import { T, L } from '../i18n.js';
import { BODIES, BODY, GROUPS, childrenOf } from '../data/catalog.js';
import { GROUP_NAMES } from '../data/texts.js';
import { nameOf, subtitleOf, bodyDot, searchBodies } from './common.js';

export function mountNavigator(app, ui) {
  const listEl = h('div', { class: 'nav-list' });
  const count = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
  const input = h('input', {
    type: 'search', class: 'input nav-filter', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search',
    oninput: () => render(),
    onkeydown: (e) => {
      if (e.key === 'Escape' && input.value) { e.preventDefault(); e.stopPropagation(); input.value = ''; render(); }
      else if (e.key === 'ArrowDown') { const b = listEl.querySelector('.nav-item'); if (b) { e.preventDefault(); b.focus(); } }
      else if (e.key === 'Enter') { const b = listEl.querySelector('.nav-item'); if (b) { e.preventDefault(); b.click(); } }
    },
  });
  const title = h('h2', { class: 'panel-title' });
  const closeBtn = iconButton('close', { label: '', class: 'btn-ghost', onclick: () => ui.setPanel('nav', false) });
  const head = h('header', { class: 'panel-head' }, title, closeBtn);
  const filterLabel = h('label', { class: 'sr-only', for: 'nav-filter' });
  input.id = 'nav-filter';
  const el = h('aside', { class: 'panel panel-nav', 'aria-labelledby': 'nav-title' }, head, h('div', { class: 'panel-tools' }, filterLabel, h('div', { class: 'input-wrap' }, icon('search', 16), input)), count, listEl);
  title.id = 'nav-title';

  function item(id) {
    const def = BODY[id], sel = app.state.selected === id;
    const hidden = def.sim === 'full' && !app.isShown(def);
    const fav = app.isFavorite(id);
    return h('li', null, h('button', {
      type: 'button', class: `nav-item ${sel ? 'is-current' : ''} ${def.kind === 'moon' ? 'is-moon' : ''}`, 'data-id': id, 'aria-current': sel ? 'true' : null, tabindex: '-1',
      onclick: () => { app.select(id, { focus: true }); if (ui.isNarrow()) ui.setPanel('nav', false); },
      onpointerenter: () => app.hover(id), onpointerleave: () => app.hover(null), onfocus: () => app.hover(id), onblur: () => app.hover(null),
    }, bodyDot(id, def.kind === 'moon' ? 9 : 12),
    h('span', { class: 'nav-name' }, nameOf(id), def.kind === 'moon' || def.kind === 'region' || def.hypothetical ? h('small', { class: 'nav-sub', text: def.hypothetical ? T('hipotético', 'hypothetical') : (def.kind === 'region' ? T('esquemático', 'schematic') : nameOf(def.parent)) }) : null),
    fav ? h('span', { class: 'nav-flag', title: T('Favorito', 'Favourite') }, icon('star', 13, true), h('span', { class: 'sr-only', text: T('favorito', 'favourite') })) : null,
    hidden ? h('span', { class: 'nav-flag nav-hidden', text: T('oculto', 'hidden') }) : null));
  }
  function group(titleText, ids, key) {
    if (!ids.length) return null;
    const hid = `nav-g-${key}`;
    return h('section', { class: 'nav-group' }, h('h3', { class: 'nav-group-title', id: hid }, titleText, h('span', { class: 'nav-count', text: String(ids.length) })), h('ul', { class: 'nav-ul', 'aria-labelledby': hid }, ids.map(item)));
  }
  function render() {
    const focusedId = document.activeElement && listEl.contains(document.activeElement) ? document.activeElement.dataset.id : null;
    clear(listEl);
    const q = input.value.trim();
    if (q) {
      const ids = searchBodies(q);
      count.textContent = ids.length ? T(`${ids.length} resultado(s)`, `${ids.length} result(s)`) : T('Nenhum resultado', 'No results');
      if (!ids.length) {
        put(listEl, h('div', { class: 'empty' }, h('p', { text: T(`Nada encontrado para “${q}”.`, `Nothing found for “${q}”.`) }), h('p', { class: 'hint', text: T('Tente o nome de um planeta, lua ou região, em português ou inglês.', 'Try the name of a planet, moon or region, in Portuguese or English.') }),
          h('button', { type: 'button', class: 'btn btn-small', onclick: () => { input.value = ''; render(); input.focus(); } }, T('Limpar a busca', 'Clear the search'))));
      } else put(listEl, group(T('Resultados', 'Results'), ids, 'results'));
    } else {
      count.textContent = '';
      const favs = app.data.favorites.filter((id) => BODY[id]);
      put(listEl, group(T('Favoritos', 'Favourites'), favs, 'fav'));
      for (const g of GROUPS) {
        let ids = BODIES.filter((b) => g.kinds.includes(b.kind)).map((b) => b.id);
        if (g.id === 'moons') {                                    // moons listed under their parent, in catalog order
          const parents = [...new Set(ids.map((id) => BODY[id].parent))];
          ids = parents.flatMap((p) => childrenOf(p));
        }
        put(listEl, group(L(GROUP_NAMES[g.id]), ids, g.id));
      }
    }
    const items = [...listEl.querySelectorAll('.nav-item')];
    const tab = items.find((b) => b.dataset.id === (focusedId || app.state.selected)) || items[0];
    if (tab) tab.tabIndex = 0;
    if (focusedId) { const again = items.find((b) => b.dataset.id === focusedId); if (again) again.focus({ preventScroll: true }); }
  }
  // roving tabindex: one tab stop for the whole list, arrows move inside it
  listEl.addEventListener('keydown', (e) => {
    const items = [...listEl.querySelectorAll('.nav-item')], i = items.indexOf(document.activeElement);
    if (i < 0) return;
    let j = null;
    if (e.key === 'ArrowDown') j = Math.min(items.length - 1, i + 1);
    else if (e.key === 'ArrowUp') { if (i === 0) { e.preventDefault(); input.focus(); return; } j = i - 1; }
    else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = items.length - 1;
    else if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ') { input.focus(); return; }   // typing starts a search
    if (j === null) return;
    e.preventDefault(); e.stopPropagation();
    items[i].tabIndex = -1; items[j].tabIndex = 0; items[j].focus();
  });
  function texts() {
    title.textContent = T('Corpos', 'Bodies');
    closeBtn.setAttribute('aria-label', T('Fechar o navegador de corpos', 'Close the body navigator')); closeBtn.title = closeBtn.getAttribute('aria-label');
    el.setAttribute('aria-label', T('Navegador de corpos', 'Body navigator'));
    input.placeholder = T('Filtrar: Terra, lua, anão…', 'Filter: Earth, moon, dwarf…');
    filterLabel.textContent = T('Filtrar corpos por nome', 'Filter bodies by name');
  }
  texts(); render();
  app.on('lang', () => { texts(); render(); });
  app.on('selection', () => render());
  app.on('collections', (c) => { if (c.kind === 'favorites' || c.kind === '*') render(); });
  app.on('settings', (s) => { if (s.key === '*' || /^show|preset/.test(s.key)) render(); });
  return { el, focus: () => { const cur = listEl.querySelector('.nav-item[tabindex="0"]') || input; cur.focus({ preventScroll: true }); announce(T('Navegador de corpos aberto.', 'Body navigator open.')); } };
}
