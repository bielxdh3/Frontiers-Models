// DOM menu screens, driven the same way by mouse, keyboard and gamepad. A screen
// is data: a title, a list of rows and an optional side panel.
import { svgText } from './type.js';

const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class Menus {
  constructor(root, { cue = () => {} } = {}) {
    this.root = root;
    this.cue = cue;
    this.screen = null;
    this.index = 0;
  }

  get open() { return !!this.screen; }

  /**
   * screen: { id, title, kicker, rows, panel?: () => html, foot?, back?, layout? }
   * rows: { type: 'button'|'choice'|'slider'|'swatches', label, ... }
   */
  show(screen, index = 0) {
    this.screen = screen;
    this.index = index;
    const el = document.createElement('section');
    el.className = `screen screen-${screen.id}${screen.layout ? ` layout-${screen.layout}` : ''}`;
    el.innerHTML = `
      <div class="column">
        <header>
          ${screen.kicker ? `<p class="kicker">${escape(screen.kicker)}</p>` : ''}
          <h1>${screen.title.map((line, i) => svgText(line, { height: screen.titleSize || 54, weight: 1.1, className: i ? 'accent' : '' })).join('')}</h1>
        </header>
        <div class="rows"></div>
      </div>
      <aside class="panel"></aside>
      <footer>${escape(screen.foot || 'ARROWS / WASD  choose     ENTER  select     BACKSPACE / ESC  back     Gamepad supported')}</footer>`;
    this.root.replaceChildren(el);
    this.element = el;
    this.refresh();
  }

  close() {
    this.screen = null;
    this.root.replaceChildren();
  }

  /** Redraw the rows and the side panel after a value or the focus changed. */
  refresh() {
    if (!this.screen) return;
    const list = this.element.querySelector('.rows');
    list.replaceChildren(...this.screen.rows.map((row, i) => this.#row(row, i)));
    const panel = this.element.querySelector('.panel');
    panel.innerHTML = this.screen.panel ? this.screen.panel() : '';
    panel.hidden = !this.screen.panel;
  }

  #row(row, i) {
    const el = document.createElement('div');
    el.className = `row row-${row.type}${i === this.index ? ' focus' : ''}${row.primary ? ' primary' : ''}`;
    el.setAttribute('role', 'button');
    el.dataset.id = row.id || row.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const label = `<span class="label">${escape(row.label)}</span>`;
    if (row.type === 'button') el.innerHTML = label;
    else if (row.type === 'choice') {
      el.innerHTML = `${label}<span class="value"><b class="arrow" data-step="-1">‹</b><em>${escape(row.text())}</em><b class="arrow" data-step="1">›</b></span>`;
    } else if (row.type === 'slider') {
      const v = Math.round(row.get() * 10);
      el.innerHTML = `${label}<span class="value"><b class="arrow" data-step="-1">‹</b><span class="meter">${Array.from({ length: 10 }, (_, k) => `<i class="${k < v ? 'on' : ''}"></i>`).join('')}</span><b class="arrow" data-step="1">›</b></span>`;
    } else if (row.type === 'swatches') {
      el.innerHTML = `${label}<span class="value swatches">${row.options.map((o, k) => `<i class="swatch${k === row.get() ? ' on' : ''}" data-pick="${k}" style="--a:${o.a};--b:${o.b}"></i>`).join('')}</span><span class="note">${escape(row.text())}</span>`;
    }
    el.addEventListener('pointerenter', () => this.#focus(i));
    el.addEventListener('click', (event) => {
      this.#focus(i, false);
      const step = event.target.closest('[data-step]');
      const pick = event.target.closest('[data-pick]');
      if (pick) this.#apply(() => row.set(+pick.dataset.pick));
      else if (step) this.#apply(() => row.change(+step.dataset.step));
      else if (row.type === 'button') this.#activate(row);
      else if (row.change) this.#apply(() => row.change(1));
    });
    return el;
  }

  #focus(i, sound = true) {
    if (i === this.index) return;
    this.index = i;
    if (sound) this.cue('navigate');
    // only the highlight moves, so hovering does not rebuild what is under the pointer
    this.element.querySelectorAll('.row').forEach((el, k) => el.classList.toggle('focus', k === i));
  }

  #apply(change) {
    this.cue('navigate');
    const screen = this.screen;
    change();
    if (this.screen === screen) this.refresh();
  }

  #activate(row) {
    this.cue('confirm');
    row.action();
  }

  handle(action) {
    if (!this.screen) return false;
    const rows = this.screen.rows, row = rows[this.index];
    if (action === 'up' || action === 'down') this.#focus((this.index + (action === 'up' ? rows.length - 1 : 1)) % rows.length);
    else if ((action === 'left' || action === 'right') && row.change) this.#apply(() => row.change(action === 'left' ? -1 : 1));
    else if (action === 'confirm') {
      if (row.type === 'button') this.#activate(row);
      else if (row.change) this.#apply(() => row.change(1));
    } else if ((action === 'back' || action === 'pause') && this.screen.back) {
      this.cue('back');
      this.screen.back();
    } else return false;
    return true;
  }
}
