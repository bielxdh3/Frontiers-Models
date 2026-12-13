// One action registry shared by buttons, menus, keyboard shortcuts and the command palette, so a
// command behaves identically however it is invoked.
import { L } from '../i18n.js';

/**
 * Action definition:
 *   { id, title: {pt,en} | () => string, group, keys?: string[], run(arg), enabled?: () => boolean,
 *     checked?: () => boolean (toggle state), hidden?: boolean (not listed in the palette), keywords?: string }
 * Key notation: 'Space', 'Escape', 'R', '?', 'Ctrl+K', 'Shift+R', 'Home', 'ArrowLeft', '[', ','.
 */
export class Actions {
  constructor() { this.map = new Map(); this.order = []; this.listeners = new Set(); }
  register(def) {
    if (this.map.has(def.id)) throw new Error(`duplicate action ${def.id}`);
    this.map.set(def.id, def); this.order.push(def.id);
    return def;
  }
  registerAll(defs) { for (const d of defs) this.register(d); }
  get(id) { return this.map.get(id) || null; }
  title(id) { const a = this.map.get(id); return a ? (typeof a.title === 'function' ? a.title() : L(a.title)) : id; }
  keys(id) { const a = this.map.get(id); return a && a.keys ? a.keys : []; }
  keyHint(id) { const k = this.keys(id); return k.length ? keyLabel(k[0]) : ''; }
  isEnabled(id) { const a = this.map.get(id); return !!a && (!a.enabled || a.enabled()); }
  isChecked(id) { const a = this.map.get(id); return !!(a && a.checked && a.checked()); }
  /** Run an action. Returns false when it is unknown or disabled. */
  run(id, arg) {
    const a = this.map.get(id);
    if (!a || (a.enabled && !a.enabled())) return false;
    a.run(arg);
    for (const fn of this.listeners) fn(id, arg);
    return true;
  }
  onRun(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  list() { return this.order.map((id) => this.map.get(id)); }
  /** Find the action bound to a keyboard event, or null. */
  match(e) {
    const combo = comboOf(e);
    if (!combo) return null;
    for (const id of this.order) {
      const a = this.map.get(id);
      if (a.keys && a.keys.includes(combo)) return a;
    }
    return null;
  }
}

/** Normalise a KeyboardEvent to the notation used in action definitions. */
export function comboOf(e) {
  let key = e.key;
  if (!key || key === 'Shift' || key === 'Control' || key === 'Alt' || key === 'Meta' || key === 'Dead') return null;
  if (key === ' ' || key === 'Spacebar') key = 'Space';
  else if (key.length === 1) key = key.toUpperCase();
  const mods = [];
  if (e.ctrlKey || e.metaKey) mods.push('Ctrl');
  if (e.altKey) mods.push('Alt');
  // Shift is part of the combo only for named keys and letters; symbols such as '?' already include it.
  if (e.shiftKey && (key.length > 1 || /[A-Z]/.test(key))) mods.push('Shift');
  return [...mods, key].join('+');
}

const KEY_LABELS = { Space: { pt: 'Espaço', en: 'Space' }, Escape: { pt: 'Esc', en: 'Esc' }, ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };
export function keyLabel(combo) {
  return combo.split('+').map((part) => { const l = KEY_LABELS[part]; return l ? (typeof l === 'string' ? l : L(l)) : part; }).join(' + ');
}
