// Loading screen: three orbits that close as shaders, maps and settled planets really arrive.
import { h, setText } from './dom.ts';
import { type Key, t } from './i18n.ts';

const R = [26, 42, 58];
export class Loading {
  readonly root: HTMLElement;
  private arcs: SVGCircleElement[]; private what: HTMLElement; private done = [0, 0, 0];
  constructor() {
    const orbit = R.map((r, i) => `<circle class="o" cx="70" cy="70" r="${r}" stroke-width="1"/><circle class="d" cx="70" cy="70" r="${r}" stroke-width="1.6" stroke-dasharray="${2 * Math.PI * r}" stroke-dashoffset="${2 * Math.PI * r}" transform="rotate(${-90 + i * 40} 70 70)"/><g style="transform-origin:70px 70px;animation:turn ${[5.5, 10, 17][i]}s linear infinite"><circle class="p" cx="${70 + r}" cy="70" r="${[2.6, 3.6, 3][i]}"/></g>`).join('');
    const mark = h('div', { class: 'mark', html: `<svg class="orrery" viewBox="0 0 140 140"><circle class="s" cx="70" cy="70" r="8"/>${orbit}</svg>` });
    this.what = h('div', { class: 'what', role: 'status' }, t('loading')); mark.append(h('h1', {}, 'ORBITARIUM'), this.what);
    this.root = h('div', { class: 'veil' }, mark); document.body.append(this.root);
    this.arcs = [...this.root.querySelectorAll<SVGCircleElement>('.d')];
  }
  /** stage 0 shaders, 1 maps, 2 settled matter; `share` is work finished over work to do */
  set(stage: 0 | 1 | 2, share: number) {
    this.done[stage] = Math.max(this.done[stage], Math.min(1, share));
    this.arcs[stage].setAttribute('stroke-dashoffset', String(2 * Math.PI * R[stage] * (1 - this.done[stage])));
    const names: Key[] = ['loadShaders', 'loadMaps', 'loadMatter'], open = this.done.findIndex((d) => d < 1);
    setText(this.what, open < 0 ? t('loadReady') : t(names[open]));
  }
  finish() { this.root.classList.add('gone'); this.root.style.opacity = '0'; this.root.style.pointerEvents = 'none'; setTimeout(() => this.root.remove(), 1300); }
}
/** One clear message when the machine cannot run this. */
export function message(title: string, text: string) {
  document.querySelector('.veil')?.remove();
  document.body.append(h('div', { class: 'veil gone', style: 'opacity:1' }, h('div', { class: 'note' }, h('div', { html: '<svg class="orrery" viewBox="0 0 140 140" style="width:7rem;height:7rem"><circle class="o" cx="70" cy="70" r="42"/><circle class="s" cx="70" cy="70" r="10"/><circle class="p" cx="100" cy="41" r="4"/></svg>' }), h('h1', {}, title), h('p', {}, text))));
}
