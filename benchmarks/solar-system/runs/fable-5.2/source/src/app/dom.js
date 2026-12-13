// Small DOM toolkit: element builder, inline icons, live-region announcements, toasts, a layer
// stack so Escape always closes the top-most thing, and an accessible modal dialog.
import { T } from '../i18n.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** h('button', { class: 'btn', onclick: fn, 'aria-label': '…' }, 'text', childEl, …) */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k in el && k !== 'list' && k !== 'form' && typeof v !== 'string') { try { el[k] = v; } catch { el.setAttribute(k, v); } }
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  add(el, children);
  return el;
}
export function add(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c === undefined || c === null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
/** Null-safe replacement for el.append(...): skips null/undefined/false and flattens arrays (native append prints "null"). */
export const put = (el, ...children) => add(el, children);
export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
export const frag = (...children) => add(document.createDocumentFragment(), children);

// ---- icons (24x24, stroke) ----------------------------------------------------------------------
const P = {
  play: 'M7 4.5v15l12-7.5z', pause: 'M7 4.5v15M17 4.5v15',
  stepBack: 'M18 5v14L8 12zM6 5v14', stepFwd: 'M6 5v14l10-7zM18 5v14',
  reverse: 'M12 6L4 12l8 6zM20 6l-8 6 8 6z', forward: 'M12 6l8 6-8 6zM4 6l8 6-8 6z',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3.5 2',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  search: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4.6-4.6',
  menu: 'M4 6h16M4 12h16M4 18h16', close: 'M6 6l12 12M18 6L6 18',
  settings: 'M12 15.2a3.2 3.2 0 100-6.4 3.2 3.2 0 000 6.4zM19.4 13.5l1.6 1.2-1.7 3-1.9-.7a7 7 0 01-1.8 1l-.3 2h-3.4l-.3-2a7 7 0 01-1.8-1l-1.9.7-1.7-3 1.6-1.2a7 7 0 010-2l-1.6-1.2 1.7-3 1.9.7a7 7 0 011.8-1l.3-2h3.4l.3 2a7 7 0 011.8 1l1.9-.7 1.7 3-1.6 1.2a7 7 0 010 2z',
  help: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.6 9.3a2.5 2.5 0 114 2c-.9.6-1.6 1.1-1.6 2.2M12 16.8v.2',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z',
  target: 'M12 20a8 8 0 100-16 8 8 0 000 16zM12 15a3 3 0 100-6 3 3 0 000 6zM12 2v4M12 18v4M2 12h4M18 12h4',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  compass: 'M12 21a9 9 0 100-18 9 9 0 000 18zM15.5 8.5l-2 5-5 2 2-5z',
  book: 'M5 4h9a4 4 0 014 4v12H9a4 4 0 01-4-4zM5 16a4 4 0 014-4h9',
  tools: 'M14.5 6.5a4 4 0 005 5L11 20a2.1 2.1 0 01-3-3l8.5-8.5zM14.5 6.5L17 4',
  layers: 'M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5',
  camera: 'M4 8h3l1.5-2.5h7L17 8h3v11H4zM12 16.5a3.2 3.2 0 100-6.4 3.2 3.2 0 000 6.4z',
  share: 'M16 8a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM6 14.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM16 21a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM8.2 10.8l5.6-3.2M8.2 13.2l5.6 3.2',
  download: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M4 19h16', upload: 'M12 15V4M7.5 8.5L12 4l4.5 4.5M4 19h16',
  ruler: 'M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2',
  compare: 'M4 5h6v14H4zM14 9h6v10h-6z',
  flask: 'M9 3h6M10 3v6l-5 9a2 2 0 001.8 3h10.4a2 2 0 001.8-3l-5-9V3M7.5 15h9',
  rocket: 'M12 3c3.5 2.5 5 6 5 10l-2 3H9l-2-3c0-4 1.5-7.500 5-10zM9 16l-2.500 4 3.500-1M15 16l2.500 4-3.500-1M12 10.5a1.500 1.500 0 100-3 1.500 1.500 0 000 3z',
  route: 'M6 19a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM18 10a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM8.500 16.500H14a3.500 3.500 0 000-7h-3a3.500 3.500 0 010-7h4.500',
  check: 'M5 12.5l4.500 4.500L19 7.500',
  left: 'M14.500 5l-7 7 7 7', right: 'M9.500 5l7 7-7 7', up: 'M5 14.500l7-7 7 7', down: 'M5 9.500l7 7 7-7',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7.500v.200',
  warning: 'M12 3.500L2.500 20h19zM12 10v5M12 17.300v.200',
  globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c2.800 2.500 2.800 15.500 0 18M12 3c-2.800 2.500-2.800 15.500 0 18',
  orbit: 'M12 14a2 2 0 100-4 2 2 0 000 4zM3 12c0-3.300 4-6 9-6s9 2.700 9 6-4 6-9 6-9-2.700-9-6zM19.500 7.500v.100',
  tag: 'M3.500 12.500V4h8.500l8.500 8.500-8.500 8.500zM8 8.500v.100',
  pin: 'M12 21s6.500-6 6.500-11A6.500 6.500 0 005.500 10c0 5 6.500 11 6.500 11zM12 12.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z',
  note: 'M5 4h14v11l-5 5H5zM14 20v-5h5M8.500 9h7M8.500 12.500h4',
  keyboard: 'M3 7h18v10H3zM7 10.500v.100M10.500 10.500v.100M14 10.500v.100M17.500 10.500v.100M8 14h8',
  list: 'M8 6h12M8 12h12M8 18h12M4 6v.100M4 12v.100M4 18v.100',
  map: 'M9 4L3 6.500v13.500L9 17.500l6 2.500 6-2.500V4l-6 2.500zM9 4v13.500M15 6.500V20',
  trash: 'M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13M10.500 11v5.500M13.500 11v5.500',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  record: 'M12 19a7 7 0 100-14 7 7 0 000 14z',
  speaker: 'M4 9.500h3.500L12 5.500v13l-4.500-4H4zM15.500 9a4.500 4.500 0 010 6M18 6.500a8 8 0 010 11',
  back: 'M9 6l-6 6 6 6M3 12h12a6 6 0 016 6v1',
  scale: 'M12 4v16M5 8h14M5 8l-2.500 6a3 3 0 005 0zM19 8l-2.500 6a3 3 0 005 0zM8 20h8',
  frame: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M12 14.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z',
  external: 'M14 4h6v6M20 4l-9 9M18 13.500V20H4V6h6.500',
  bolt: 'M13 3L5 13.500h6L10 21l8-10.500h-6z',
  sparkle: 'M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM18.500 16l.700 2 2 .700-2 .700-.700 2-.700-2-2-.700 2-.700z',
  trail: 'M4 18c3-1 4-4 6-6s5-2 6-5 3-3 4-3M4 18v.100',
  reset: 'M4.500 12a7.500 7.500 0 107.500-7.500c-2.300 0-4.300 1-5.700 2.600M6 3.500v4h4',
  pan: 'M12 3v18M3 12h18M12 3l-2.500 2.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l-2.500 2.500',
  expand: 'M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6',
  filter: 'M4 5h16l-6 7.500V19l-4 1.500v-8z',
};
export const ICON_NAMES = Object.keys(P);
export function icon(name, size = 18, filled = false) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', size); svg.setAttribute('height', size);
  svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false'); svg.classList.add('ico');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', P[name] || P.info);
  path.setAttribute('fill', filled ? 'currentColor' : 'none'); path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.7'); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-linejoin', 'round');
  svg.append(path);
  return svg;
}

/** Icon button with an accessible name and a tooltip. opts: { label, text, pressed, class, onclick, keys } */
export function iconButton(name, opts = {}) {
  const title = opts.keys ? `${opts.label} (${opts.keys})` : opts.label;
  const b = h('button', {
    type: 'button', class: `btn icon-btn ${opts.class || ''}`.trim(), 'aria-label': opts.label, title,
    'aria-pressed': opts.pressed === undefined ? null : String(!!opts.pressed), onclick: opts.onclick, disabled: opts.disabled || null,
  }, icon(name, opts.size || 18, opts.filled), opts.text ? h('span', { class: 'btn-text', text: opts.text }) : null);
  return b;
}

// ---- live regions and toasts ---------------------------------------------------------------------
let politeEl = null, assertEl = null, toastHost = null;
export function initLive(root = document.body) {
  politeEl = h('div', { class: 'sr-only', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
  assertEl = h('div', { class: 'sr-only', role: 'alert', 'aria-live': 'assertive', 'aria-atomic': 'true' });
  toastHost = h('div', { class: 'toasts', 'aria-hidden': 'false' });
  root.append(politeEl, assertEl, toastHost);
}
let annT = 0;
/** Screen-reader announcement. Text is cleared first so that repeating a message is announced again. */
export function announce(msg, assertive = false) {
  const el = assertive ? assertEl : politeEl;
  if (!el) return;
  el.textContent = '';
  clearTimeout(annT);
  annT = setTimeout(() => { el.textContent = msg; }, 40);
}
/** Visible, self-dismissing message. kind: 'info' | 'ok' | 'warn' | 'error'. Also announced. */
export function toast(msg, { kind = 'info', timeout = 5200, action = null, sticky = false } = {}) {
  if (!toastHost) return { close() {} };
  const el = h('div', { class: `toast toast-${kind}`, role: kind === 'error' || kind === 'warn' ? 'alert' : 'status' },
    icon(kind === 'ok' ? 'check' : kind === 'info' ? 'info' : 'warning', 18), h('div', { class: 'toast-msg', text: msg }));
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 180); };
  if (action) el.append(h('button', { type: 'button', class: 'btn btn-small', onclick: () => { action.run(); close(); } }, action.label));
  el.append(h('button', { type: 'button', class: 'btn icon-btn btn-ghost', 'aria-label': T('Dispensar aviso', 'Dismiss message'), onclick: close }, icon('close', 16)));
  toastHost.append(el);
  while (toastHost.children.length > 4) toastHost.firstChild.remove();
  if (!sticky) setTimeout(close, timeout);
  return { close };
}

// ---- layer stack: Escape closes the top-most open layer ------------------------------------------
const stack = [];
export const layers = {
  push(layer) { stack.push(layer); return () => layers.remove(layer); },
  remove(layer) { const i = stack.indexOf(layer); if (i >= 0) stack.splice(i, 1); },
  top() { return stack[stack.length - 1] || null; },
  /** Close the top layer. Returns true when something was closed. */
  closeTop() { const l = stack[stack.length - 1]; if (!l) return false; l.close(); return true; },
  get size() { return stack.length; },
  hasModal() { return stack.some((l) => l.modal); },
};

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
// tabIndex < 0 excludes the inactive members of roving-tabindex groups (tabs, list items), which are buttons too
export function focusables(el) { return [...el.querySelectorAll(FOCUSABLE)].filter((n) => n.tabIndex >= 0 && (n.offsetParent !== null || n === document.activeElement)); }
/** Keep Tab focus inside `el`. Returns a function that removes the trap. */
export function trapFocus(el) {
  const onKey = (e) => {
    if (e.key !== 'Tab') return;
    const f = focusables(el); if (!f.length) { e.preventDefault(); return; }
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || !el.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  el.addEventListener('keydown', onKey);
  return () => el.removeEventListener('keydown', onKey);
}

let dialogSeq = 0;
/**
 * Modal dialog. Returns { el, body, footer, close, setTitle }. Focus is trapped, Escape and the
 * backdrop close it, and focus returns to the element that opened it.
 */
export function openDialog({ title, className = '', wide = false, onClose = null, closeLabel = null, initialFocus = null } = {}) {
  const id = `dlg-${++dialogSeq}`;
  const opener = document.activeElement;
  const titleEl = h('h2', { id: `${id}-t`, class: 'dialog-title', text: title });
  const body = h('div', { class: 'dialog-body' });
  const footer = h('div', { class: 'dialog-footer' });
  const closeBtn = iconButton('close', { label: closeLabel || T('Fechar', 'Close'), class: 'btn-ghost dialog-close', onclick: () => api.close() });
  const box = h('div', { class: `dialog ${wide ? 'dialog-wide' : ''} ${className}`.trim(), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': `${id}-t`, tabindex: '-1' },
    h('header', { class: 'dialog-head' }, titleEl, closeBtn), body, footer);
  const back = h('div', { class: 'backdrop', onmousedown: (e) => { if (e.target === back) api.close(); } }, box);
  document.body.append(back);
  const release = trapFocus(box);
  let closed = false;
  const api = {
    el: box, body, footer, backdrop: back,
    setTitle(t) { titleEl.textContent = t; },
    close() {
      if (closed) return; closed = true;
      release(); layers.remove(layer); back.remove();
      if (onClose) onClose();
      if (opener && opener.focus && document.contains(opener)) opener.focus({ preventScroll: true });
    },
  };
  const layer = { close: () => api.close(), modal: true, el: box };
  layers.push(layer);
  requestAnimationFrame(() => {
    const target = (initialFocus && box.querySelector(initialFocus)) || focusables(body)[0] || closeBtn;
    target.focus({ preventScroll: true });
  });
  return api;
}

/**
 * Popup menu anchored to an element or to a point { x, y } (viewport pixels).
 * items: [{ label, icon?, run, checked? (boolean -> checkbox item), keys?, disabled?, hint? } | { separator: true } | { heading: 'text' }]
 * Arrow keys / Home / End move, Escape or an outside click closes, focus returns to the opener.
 */
export function openMenu(anchor, items, { label = '', className = '', onClose = null } = {}) {
  const opener = document.activeElement;
  const menu = h('div', { class: `menu ${className}`.trim(), role: 'menu', 'aria-label': label, tabindex: '-1' });
  let closed = false;
  const close = (refocus = true) => {
    if (closed) return; closed = true;
    layers.remove(layer); menu.remove();
    document.removeEventListener('pointerdown', outside, true); window.removeEventListener('resize', onResize);
    if (anchor instanceof Element) anchor.setAttribute('aria-expanded', 'false');
    if (onClose) onClose();
    if (refocus && opener && opener.focus && document.contains(opener)) opener.focus({ preventScroll: true });
  };
  const onResize = () => close(false);
  for (const it of items) {
    if (!it) continue;
    if (it.separator) { menu.append(h('div', { class: 'menu-sep', role: 'separator' })); continue; }
    if (it.heading) { menu.append(h('div', { class: 'menu-heading', role: 'presentation', text: it.heading })); continue; }
    const isCheck = typeof it.checked === 'boolean';
    menu.append(h('button', {
      type: 'button', class: `menu-item ${isCheck && it.checked ? 'is-checked' : ''}`, role: isCheck ? 'menuitemcheckbox' : 'menuitem', tabindex: '-1',
      'aria-checked': isCheck ? String(it.checked) : null, disabled: it.disabled || null,
      onclick: () => { close(!it.keepFocus); it.run(); },
    }, it.icon ? icon(it.icon, 17) : (isCheck ? h('span', { class: 'menu-check', 'aria-hidden': 'true' }, it.checked ? icon('check', 15) : null) : null),
    h('span', { class: 'menu-label' }, it.label, it.hint ? h('small', { class: 'hint', text: it.hint }) : null),
    it.keys ? h('kbd', { class: 'menu-keys', text: it.keys }) : null));
  }
  const btns = () => [...menu.querySelectorAll('.menu-item:not([disabled])')];
  menu.addEventListener('keydown', (e) => {
    const list = btns(), i = list.indexOf(document.activeElement);
    let j = null;
    if (e.key === 'ArrowDown') j = (i + 1) % list.length;
    else if (e.key === 'ArrowUp') j = (i - 1 + list.length) % list.length;
    else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = list.length - 1;
    else if (e.key === 'Tab') { e.preventDefault(); close(); return; }
    else if (e.key.length === 1 && /\S/.test(e.key)) {            // type-ahead on the first letter
      const k = e.key.toLowerCase();
      const next = list.findIndex((b, n) => n > i && b.textContent.trim().toLowerCase().startsWith(k));
      j = next >= 0 ? next : list.findIndex((b) => b.textContent.trim().toLowerCase().startsWith(k));
      if (j < 0) j = null;
    }
    if (j !== null && list[j]) { e.preventDefault(); e.stopPropagation(); list[j].focus(); }
  });
  const outside = (e) => { if (!menu.contains(e.target) && !(anchor instanceof Element && anchor.contains(e.target))) close(false); };
  document.body.append(menu);
  // position: below (or above) the anchor, kept inside the viewport
  const vw = window.innerWidth, vh = window.innerHeight, mw = menu.offsetWidth, mh = menu.offsetHeight;
  let x, y;
  if (anchor instanceof Element) {
    const r = anchor.getBoundingClientRect();
    x = r.left; y = r.bottom + 6;
    if (y + mh > vh - 8) y = Math.max(8, r.top - mh - 6);
    anchor.setAttribute('aria-expanded', 'true');
  } else { x = anchor.x; y = anchor.y; if (y + mh > vh - 8) y = Math.max(8, vh - mh - 8); }
  x = Math.max(8, Math.min(x, vw - mw - 8));
  menu.style.left = `${Math.round(x)}px`; menu.style.top = `${Math.round(y)}px`;
  menu.style.maxHeight = `${Math.max(120, vh - 16)}px`;
  const layer = { close: () => close(true), modal: false, el: menu };
  layers.push(layer);
  setTimeout(() => { if (closed) return; document.addEventListener('pointerdown', outside, true); window.addEventListener('resize', onResize); }, 0);
  const first = btns()[0]; if (first) first.focus({ preventScroll: true }); else menu.focus();
  return { el: menu, close };
}

/** Confirmation dialog returning a promise<boolean>. */
export function confirmDialog({ title, message, confirmLabel, cancelLabel, danger = false }) {
  return new Promise((resolve) => {
    let result = false;
    const d = openDialog({ title, className: 'dialog-confirm', onClose: () => resolve(result) });
    d.body.append(h('p', { text: message }));
    d.footer.append(
      h('button', { type: 'button', class: 'btn', onclick: () => d.close() }, cancelLabel || T('Cancelar', 'Cancel')),
      h('button', { type: 'button', class: `btn ${danger ? 'btn-danger' : 'btn-primary'}`, onclick: () => { result = true; d.close(); } }, confirmLabel || T('Confirmar', 'Confirm')),
    );
  });
}

/**
 * Accessible tab list. tabs: [{ id, label, render(panelEl) }]. Arrow keys move between tabs,
 * Home/End jump to the ends. Returns { el, select(id), current() }.
 */
export function tabView(tabs, { initial = null, onChange = null, label = '' } = {}) {
  const uid = `tabs-${++dialogSeq}`;
  const list = h('div', { class: 'tablist', role: 'tablist', 'aria-label': label });
  const panel = h('div', { class: 'tabpanel', role: 'tabpanel', tabindex: '0' });
  let current = null;
  const buttons = tabs.map((t) => h('button', {
    type: 'button', class: 'tab', role: 'tab', id: `${uid}-${t.id}`, 'aria-selected': 'false', tabindex: '-1',
    onclick: () => select(t.id, true),
    onkeydown: (e) => {
      const i = tabs.findIndex((x) => x.id === current);
      let j = null;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); select(tabs[j].id, true); buttons[j].focus(); }
    },
  }, t.label));
  add(list, buttons);
  function select(id, user = false) {
    const t = tabs.find((x) => x.id === id) || tabs[0];
    current = t.id;
    buttons.forEach((b, k) => { const on = tabs[k].id === current; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; b.classList.toggle('on', on); });
    panel.setAttribute('aria-labelledby', `${uid}-${t.id}`);
    clear(panel); t.render(panel);
    if (user && onChange) onChange(current);
  }
  const el = h('div', { class: 'tabs' }, list, panel);
  select(initial || tabs[0].id);
  return { el, panel, select, current: () => current, refresh: () => select(current) };
}

/** Labelled toggle switch (a real checkbox underneath). */
export function toggle(label, checked, onChange, { hint = null, disabled = false } = {}) {
  const input = h('input', { type: 'checkbox', class: 'switch-input', checked: !!checked, disabled: disabled || null, onchange: () => onChange(input.checked) });
  return h('label', { class: `switch ${disabled ? 'is-disabled' : ''}` }, input, h('span', { class: 'switch-track', 'aria-hidden': 'true' }),
    h('span', { class: 'switch-label' }, label, hint ? h('small', { class: 'hint', text: hint }) : null));
}

/** Labelled <select>. options: [{ value, label }] */
export function selectField(label, value, options, onChange, { hint = null, id = null } = {}) {
  const sid = id || `sel-${++dialogSeq}`;
  const sel = h('select', { id: sid, class: 'select', onchange: () => onChange(sel.value) }, options.map((o) => h('option', { value: o.value, selected: String(o.value) === String(value) || null }, o.label)));
  sel.value = String(value);
  return h('div', { class: 'field' }, h('label', { for: sid, class: 'field-label', text: label }), sel, hint ? h('small', { class: 'hint', text: hint }) : null);
}

/** Labelled range slider with a live value read-out. */
export function rangeField(label, value, { min, max, step = 1, format = (v) => String(v), onInput, hint = null }) {
  const sid = `rng-${++dialogSeq}`;
  const out = h('output', { class: 'range-value', for: sid, text: format(value) });
  const input = h('input', { type: 'range', id: sid, class: 'range', min, max, step, value, oninput: () => { const v = Number(input.value); out.textContent = format(v); input.setAttribute('aria-valuetext', format(v)); onInput(v); } });
  input.setAttribute('aria-valuetext', format(value));
  const el = h('div', { class: 'field field-range' }, h('div', { class: 'field-row' }, h('label', { for: sid, class: 'field-label', text: label }), out), input, hint ? h('small', { class: 'hint', text: hint }) : null);
  el.input = input; el.output = out;
  el.set = (v) => { input.value = v; out.textContent = format(Number(v)); input.setAttribute('aria-valuetext', format(Number(v))); };
  return el;
}

/** Re-render a container without dropping keyboard focus: the control at the same position is focused again. */
export function keepFocus(container, render) {
  const active = document.activeElement, sel = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]';
  const idx = active && container.contains(active) ? [...container.querySelectorAll(sel)].indexOf(active) : -1;
  render();
  if (idx >= 0) { const list = container.querySelectorAll(sel), t = list[Math.min(idx, list.length - 1)]; if (t) t.focus({ preventScroll: true }); }
}

/** Trigger a local file download from a Blob (nothing leaves the machine). */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename, style: { display: 'none' } });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
export const prefersReducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isTyping = (el) => !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
