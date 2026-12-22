// The interface of Observation: time, the way into the sandbox, one card, one switch, one way back.
import type { App } from '../app/app.ts';
import { MAX_RATE, MIN_RATE } from '../app/clock.ts';
import { type Body, orbitAbout } from '../app/world.ts';
import { AU, SPEC } from '../sim/catalog.ts';
import { len, sub } from '../math.ts';
import { h, setText, slider, toggle } from './dom.ts';
import { LINES, TEMPS, degC, duration, km, nameOf, pick, rateWords, sig, t } from './i18n.ts';
import { icon } from './icons.ts';

const SPAN = Math.log(MAX_RATE / MIN_RATE);
export class Pace {
  readonly root = h('div', { class: 'pace' });
  private words = h('span', { class: 'words' }); private val = h('span'); private s: ReturnType<typeof slider>;
  constructor(private app: App) {
    this.words.append(t('second'), h('i', {}, '='), this.val);
    this.s = slider(0, 1000, 1, 0, (v) => { app.clock.chosen = Math.exp((v / 1000) * SPAN) * MIN_RATE; app.clock.touched = app.real; }, { 'aria-label': t('speedTip') });
    this.root.append(this.words, this.s);
  }
  update() {
    const c = this.app.clock, shown = c.paused ? c.rate : c.achieved;
    setText(this.val, rateWords(shown)); this.s.put(Math.round((Math.log(Math.max(MIN_RATE, c.rate) / MIN_RATE) / SPAN) * 1000));
    toggle(this.root, 'limited', !c.paused && c.achieved < c.rate * 0.8);
  }
}

export class ObserveUi {
  readonly back = h('div', { class: 'top-left gone' }, h('button', { class: 'btn tl below', 'data-tip': t('overviewTip'), html: icon('back') + `<span>${t('overview')}</span>`, onclick: () => this.app.overview() }));
  readonly right = h('div', { class: 'top-right' });
  readonly bar = h('div', { class: 'bar main-bar' });
  readonly card = h('div', { class: 'card gone' });
  private pace: Pace; private playBtn: HTMLButtonElement; private scaleBtns: HTMLButtonElement[]; private shown: number | null = null;
  constructor(private app: App, enter: () => void) {
    this.pace = new Pace(app);
    this.playBtn = h('button', { class: 'btn icon on', onclick: () => app.togglePause() });
    this.bar.append(this.pace.root, this.playBtn, h('button', { class: 'btn prime', 'data-tip': t('enterSandboxTip'), html: icon('sandbox') + `<span>${t('enterSandbox')}</span>`, onclick: enter }));
    this.scaleBtns = [h('button', { class: 'btn below tr', 'data-tip': t('explorationTip'), onclick: () => app.setScale(true) }, t('exploration')), h('button', { class: 'btn below tr', 'data-tip': t('proportionalTip'), onclick: () => app.setScale(false) }, t('proportional'))];
    this.right.append(h('div', { class: 'bar' }, ...this.scaleBtns));
  }
  private facts(b: Body) {
    const s = SPEC.get(b.id), rows: [string, string][] = [[t('diameter'), km(b.radius * 2000)]], w = len(b.omega);
    if (w > 0) rows.push([t('day'), b.id === 'mercury' ? duration(4222.6) : b.id === 'venus' ? duration(2802) : b.id === 'earth' ? duration(24) : duration((2 * Math.PI) / w / 3.6)]);
    const host = this.app.world.hostOf(b);
    if (host) { const o = orbitAbout(b, host, this.app.nbody.gravity); if (o && o.a > 0 && o.e < 1) rows.push([host.kind === 'star' ? t('year') : t('orbit'), duration((2 * Math.PI * Math.sqrt(o.a ** 3 / o.mu)) / 3.6)]); }
    const temp = TEMPS[b.id]; if (s && temp !== undefined) rows.push([t('temp'), degC(temp)]);
    return rows;
  }
  update(selected: Body | undefined, show: boolean, sandbox: boolean) {
    this.pace.update();
    const c = this.app.clock, state = c.paused ? 'play' : 'pause';
    if (this.playBtn.dataset.s !== state) { this.playBtn.dataset.s = state; this.playBtn.innerHTML = icon(state); this.playBtn.dataset.tip = t(state); this.playBtn.setAttribute('aria-label', t(state)); }
    this.scaleBtns.forEach((x, i) => toggle(x, 'on', (i === 0) === this.app.exploring));
    toggle(this.back, 'gone', !show || (this.app.cam.isOverview && this.app.cam.mode !== 'flight')); toggle(this.right, 'gone', !show); toggle(this.bar, 'gone', !show || sandbox); if (sandbox) { toggle(this.card, 'gone', true); this.shown = null; return; }
    if (selected && selected.uid !== this.shown) {
      this.shown = selected.uid; const line = LINES[selected.id];
      this.card.replaceChildren(h('h2', {}, nameOf(selected.id)), line ? h('p', {}, pick(line)) : '', h('dl', { class: 'facts' }, ...this.facts(selected).slice(0, 4).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))));
    }
    if (!selected) this.shown = null;
    toggle(this.card, 'gone', !show || !selected);
  }
}
void AU; void sub; void sig;
