// The sandbox controls: the hotbar of twenty tools, the panel of the tool in
// hand, short messages and the gravity reminder.

import { TOOL_GROUPS, type Tool, type ToolId, type Setting } from '../sandbox/tools/types';
import { say, type Word } from '../sandbox/tools/words';
import { TOOL_ICONS } from './toolicons';
import { lang } from './i18n';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

const $ = (id: string) => document.getElementById(id)!;

/** The look of a catalogue choice: a little globe of its own map, or a star. */
function swatch(name: string): HTMLElement {
  const s = el('span', 'swatch');
  if (name.startsWith('star-')) s.classList.add(name);
  else if (name === 'solar') {
    s.classList.add('solar');
    s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="12" cy="12" r="2.6" fill="currentColor"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="10"/><circle cx="17.2" cy="9" r="1.4" fill="currentColor"/></svg>';
  } else s.style.backgroundImage = `url(assets/thumbs/${name}.png)`;
  return s;
}

export class Toolbar {
  private bar = $('hotbar');
  private panel = $('panel');
  private toastEl = $('toast');
  private chip = $('gravity-chip') as HTMLButtonElement;
  private readoutEl = $('readout');
  private tiles = new Map<ToolId, HTMLButtonElement>();
  private settings: Setting[] = [];
  private signature = '';
  private statusEl: HTMLElement | null = null;
  private hideToast = 0;
  private gravity = 1;

  constructor(pick: (id: ToolId) => void, normalGravity: () => void) {
    this.bar.setAttribute('aria-label', say('tools'));
    for (const group of TOOL_GROUPS) {
      const g = el('div', 'group');
      for (const id of group) {
        const b = el('button', 'tile');
        b.type = 'button';
        b.dataset.tool = id;
        b.dataset.tooltip = say(`${id}Tip` as Word);
        b.setAttribute('aria-pressed', 'false');
        b.innerHTML = TOOL_ICONS[id];
        b.append(el('span', '', say(id as Word)));
        b.addEventListener('click', () => pick(id));
        this.tiles.set(id, b);
        g.append(b);
      }
      this.bar.append(g);
    }
    this.chip.addEventListener('click', () => normalGravity());
  }

  show(on: boolean): void {
    this.bar.hidden = !on;
    this.panel.hidden = !on;
    if (!on) {
      this.chip.hidden = true;
      this.readout(null);
      this.toastEl.classList.remove('on');
    }
    this.signature = '';
  }

  /** Builds or refreshes the panel of the tool in hand. */
  render(tool: Tool): void {
    for (const [id, b] of this.tiles) b.setAttribute('aria-pressed', String(id === tool.id));
    const list = tool.settings();
    this.settings = list;
    const signature = `${tool.id}|${list.map((s) => `${s.kind}:${s.id}:${s.kind === 'choice' ? s.options.map((o) => o.id).join() : ''}`).join(';')}`;
    if (signature !== this.signature) {
      this.signature = signature;
      this.build(tool);
    }
    this.update(tool);
  }

  private build(tool: Tool): void {
    const head = el('header');
    head.innerHTML = TOOL_ICONS[tool.id];
    head.append(el('h2', '', say(tool.id as Word)));
    const hint = el('p', 'hint', say(`${tool.id}Hint` as Word));
    const body = el('div', 'settings');
    this.settings.forEach((s, i) => body.append(this.control(tool, s, i)));
    this.statusEl = el('p', 'tool-status');
    this.panel.replaceChildren(head, hint, body, this.statusEl);
    this.panel.dataset.tool = tool.id;
  }

  private at<K extends Setting['kind']>(i: number, kind: K): Extract<Setting, { kind: K }> | null {
    const s = this.settings[i];
    return s?.kind === kind ? (s as Extract<Setting, { kind: K }>) : null;
  }

  private control(tool: Tool, s: Setting, i: number): HTMLElement {
    const row = el('div', `setting k-${s.kind}`);
    row.dataset.id = s.id;
    if (s.kind === 'choice') {
      row.append(el('span', 'label-text', s.label));
      const box = el('div', s.grid ? 'swatches' : 'choices');
      box.setAttribute('role', 'radiogroup');
      box.setAttribute('aria-label', s.label);
      for (const o of s.options) {
        const b = el('button', s.grid ? 'pick' : 'choice');
        b.type = 'button';
        b.dataset.value = o.id;
        b.setAttribute('role', 'radio');
        if (s.grid) {
          b.append(swatch(o.swatch ?? o.id), el('span', 'pick-name', o.label));
          b.dataset.tooltip = o.label;
        } else {
          b.textContent = o.label;
          b.dataset.tooltip = `${s.label}: ${o.label}`;
        }
        b.addEventListener('click', () => {
          this.at(i, 'choice')?.set(o.id);
          this.render(tool);
        });
        box.append(b);
      }
      row.append(box);
    } else if (s.kind === 'range') {
      const top = el('span', 'label-text', s.label);
      top.append(el('b', 'value'));
      const input = el('input');
      input.type = 'range';
      input.min = String(s.min);
      input.max = String(s.max);
      input.step = String(s.step);
      input.setAttribute('aria-label', s.label);
      // a slider cannot carry a tooltip of its own: its row does
      row.dataset.tooltip = say('dragSet');
      input.addEventListener('input', () => {
        const range = this.at(i, 'range');
        if (!range) return;
        const v = Number(input.value);
        range.set(v);
        this.paintRange(input, row, range.text(v));
      });
      row.append(top, input);
    } else if (s.kind === 'toggle') {
      const b = el('button', 'switch');
      b.type = 'button';
      b.setAttribute('role', 'switch');
      b.append(el('span', '', s.label), el('i'));
      b.addEventListener('click', () => {
        const t = this.at(i, 'toggle');
        if (!t) return;
        t.set(!t.value);
        this.render(tool);
      });
      row.append(b);
    } else {
      const b = el('button', 'action', s.label);
      b.type = 'button';
      b.dataset.tooltip = say(`${s.id}Tip` as Word);
      b.addEventListener('click', () => {
        this.at(i, 'button')?.run();
        this.render(tool);
      });
      row.append(b);
    }
    return row;
  }

  private paintRange(input: HTMLInputElement, row: HTMLElement, text: string): void {
    const min = Number(input.min), max = Number(input.max);
    input.style.setProperty('--fill', `${((Number(input.value) - min) / (max - min)) * 100}%`);
    row.querySelector('.value')!.textContent = text;
  }

  private update(tool: Tool): void {
    const rows = this.panel.querySelectorAll<HTMLElement>('.setting');
    this.settings.forEach((s, i) => {
      const row = rows[i];
      if (!row) return;
      if (s.kind === 'choice') {
        row.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
          const on = b.dataset.value === s.value;
          b.setAttribute('aria-checked', String(on));
        });
      } else if (s.kind === 'range') {
        const input = row.querySelector('input')!;
        if (document.activeElement !== input) input.value = String(s.value);
        this.paintRange(input, row, s.text(Number(input.value)));
      } else if (s.kind === 'toggle') {
        const b = row.querySelector('button')!;
        b.setAttribute('aria-checked', String(s.value));
        b.dataset.tooltip = say(s.value ? 'turnOff' : 'turnOn');
      }
      else row.querySelector('button')!.disabled = !!s.disabled;
    });
    this.status(tool);
  }

  status(tool: Tool): void {
    if (!this.statusEl) return;
    const text = tool.status?.() ?? '';
    if (this.statusEl.textContent !== text) this.statusEl.textContent = text;
  }

  toast(text: string): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('on');
    window.clearTimeout(this.hideToast);
    this.hideToast = window.setTimeout(() => this.toastEl.classList.remove('on'), 2600);
  }

  setGravity(g: number): void {
    if (g === this.gravity && this.chip.hidden === (g === 1)) return;
    this.gravity = g;
    this.chip.hidden = g === 1;
    this.chip.textContent = `${say('gravityChip')} ${g.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US', { maximumFractionDigits: 2 })}× · ${say('normal')}`;
  }

  /** The particle view's count and frame rate. */
  readout(text: string | null): void {
    this.readoutEl.hidden = text === null;
    if (text !== null && this.readoutEl.textContent !== text) this.readoutEl.textContent = text;
  }
}
