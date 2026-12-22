// The sandbox screen: twenty tools in one row, a slim strip of time above them, one panel, one quiet corner.
import type { App } from '../app/app.ts';
import type { Sandbox } from '../app/sandbox.ts';
import { SCENARIOS } from '../app/scenarios.ts';
import { Hand, Launch, Pull, type Setting, Spin, type Tool, Toolbox } from '../app/tools.ts';
import { Antimatter, Bodies, Bomb, Clone, EARTH_MASS, Gravity, Heat, Hole, Laser, Mass, Material, Ring, SUN_MASS, Sculpt, Slice, Supernova, Swarm, Xray } from '../app/tools2.ts';
import { len } from '../math.ts';
import type { Line } from '../render/renderer.ts';
import { h, setText, slider, toggle } from './dom.ts';
import { duration, km, lang, nameOf, num, pick, sig, t } from './i18n.ts';
import { icon } from './icons.ts';
import { type ObserveUi, Pace } from './observe.ts';
import { thumb } from './thumbs.ts';
import { GROUPS, SCENES, TOOLS } from './tooltext.ts';
import { Tutorial } from './tutorial.ts';

type Pair = readonly [string, string];
const many = (n: number, one: Pair, more: Pair) => `${n >= 100 ? num(Math.round(n)) : sig(n)} ${pick(n < 2 && Math.abs(n - 1) < 0.05 ? one : more)}`;
/** Masses in things people can picture. */
export function massWords(m: number): string {
  if (m >= 0.045 * SUN_MASS) return many(m / SUN_MASS, ['Sol', 'Sun'], ['sóis', 'Suns']);
  if (m >= 60 * EARTH_MASS) return many(m / 1898.1, ['Júpiter', 'Jupiter'], ['Júpiteres', 'Jupiters']);
  if (m >= 0.095 * EARTH_MASS) return many(m / EARTH_MASS, ['Terra', 'Earth'], ['Terras', 'Earths']);
  if (m >= 0.005) return many(m / 0.07346, ['Lua', 'Moon'], ['Luas', 'Moons']);
  return lang === 'pt' ? `${sig(m * 1e6)} × 10¹⁸ kg` : `${sig(m * 1e6)} × 10¹⁸ kg`;
}
const kms = (v: number) => `${v < 10 ? num(v, 1) : num(Math.round(v))} km/s`;

export class SandboxUi {
  readonly hotbar = h('div', { class: 'bar hotbar gone', role: 'toolbar' });
  readonly strip = h('div', { class: 'bar strip gone' });
  readonly panel = h('div', { class: 'tool gone' });
  readonly corner = h('div', { class: 'bar corner' });
  private readonly counted = h('b'); private readonly pace_ = h('b'); readonly count = h('div', { class: 'count gone' }, h('div', {}, this.counted, ` ${t('particles')}`), h('div', {}, this.pace_, ` ${t('fps')}`));
  readonly note = h('div', { class: 'readout' }, h('span'), h('small'));
  readonly sheet = h('div', { class: 'sheet gone' });
  readonly tutorial: Tutorial;
  box: Toolbox | null = null; private sb: Sandbox | null = null; private xray: Xray | null = null;
  private tiles = new Map<string, HTMLButtonElement>(); private pace: Pace; private playBtn: HTMLButtonElement; readonly replayBtn: HTMLButtonElement; readonly sceneBtn: HTMLButtonElement; private refresh: (() => void)[] = []; private open_ = false; private sheetOpen = false;
  /** while the past is shown: how far back we are, and a line to move along */
  private ago = h('output'); private line = slider(0, 1000, 1, 0, (v) => this.sb?.replay.seek(v / 1000), { 'aria-label': t('replaying') }); private past = h('div', { class: 'past' }, h('span', {}, t('slowMotion')), this.line, this.ago);

  constructor(private app: App, observe: ObserveUi) {
    GROUPS.forEach((g, gi) => {
      const row = h('div', { class: 'group', role: 'group', 'aria-label': pick(g.label) });
      g.tools.forEach((id, i) => { const T = TOOLS[id], b = h('button', { class: `tile${gi === 0 && i < 2 ? ' tl' : gi === 4 && i > 1 ? ' tr' : ''}`, 'data-tip': pick(T.tip), 'aria-pressed': 'false', html: `${icon(id)}<span>${pick(T.name)}</span>`, onclick: () => this.choose(id) }); this.tiles.set(id, b); row.append(b); });
      this.hotbar.append(row);
    });
    this.pace = new Pace(app); this.playBtn = h('button', { class: 'btn icon on', onclick: () => this.play() });
    this.replayBtn = h('button', { class: 'btn', 'data-tip': t('replayTip'), html: `${icon('replay')}<span>${t('replay')}</span>`, onclick: () => this.replay() });
    this.sceneBtn = h('button', { class: 'btn', 'data-tip': t('scenariosTip'), html: `${icon('scenarios')}<span>${t('scenarios')}</span>`, onclick: () => this.showSheet(!this.sheetOpen) });
    this.strip.append(this.replayBtn, this.playBtn, this.pace.root, this.past, this.sceneBtn); this.past.hidden = true;
    const quiet = (k: 'clearAll' | 'restart' | 'leave', f: () => void) => h('button', { class: 'btn below', 'data-tip': t(`${k}Tip`), onclick: f }, t(k));
    this.corner.append(quiet('clearAll', () => { this.calm(); this.sb?.clear(); }), quiet('restart', () => { this.calm(); this.sb?.restart(); }), quiet('leave', () => app.leaveSandbox()), h('button', { class: 'btn icon below', 'data-tip': t('helpTip'), 'aria-label': t('help'), html: icon('help'), onclick: () => this.tutorial.start() }));
    observe.right.prepend(this.corner); this.corner.hidden = true; this.tutorial = new Tutorial(app, this);
    for (const id of Object.keys(SCENES)) { const s = SCENES[id]; this.sheet.append(h('button', { class: 'scene', onclick: () => { this.showSheet(false); this.calm(); if (this.sb) SCENARIOS[id](this.sb); } }, h('b', {}, pick(s.name)), h('span', {}, pick(s.line)))); }
    addEventListener('pointerdown', (e) => { if (this.sheetOpen && !this.sheet.contains(e.target as Node) && !this.sceneBtn.contains(e.target as Node)) this.showSheet(false); }, true);
  }
  get parts(): HTMLElement[] { return [this.strip, this.hotbar, this.panel, this.count, this.sheet, this.tutorial.root, this.note]; }
  get lines(): Line[] { return this.sb?.replay.active ? [] : [...(this.box?.lines ?? []), ...this.tutorial.lines]; }
  plane() { return this.xray?.plane(false) ?? null; }
  star() { const x = this.xray, p = x?.plane(true); return x?.body && p ? { body: x.body, plane: p, open: x.open } : null; }
  /** Does the plane of the X-ray pass through this group of matter? */
  opens(o: object): boolean { const b = this.xray?.body; return !!b && (('bodies' in o && (o as { bodies: { body: unknown }[] }).bodies.some((t) => t.body === b)) || ('body' in o && (o as { body: unknown }).body === b) || ('near' in o && (o as { near: unknown }).near === b)); }

  // ---------------------------------------------------------------- coming and going
  open(sb: Sandbox) {
    this.sb = sb; const box = (this.box = new Toolbox(sb)), hand = new Hand(box), launch = new Launch(box), spin = new Spin(box), bodies = new Bodies(box), hole = new Hole(box), mass = new Mass(box); this.xray = new Xray(box);
    box.say = (p) => pick(p); box.place = (e) => (e < 0.06 ? t('headOn') : e < 0.42 ? t('nearCentre') : e < 0.76 ? t('offCentre') : t('grazing'));
    box.words = (b) => { const T = TOOLS[box.active.id], what = pick(T.name); return b.kind === 'star' ? (lang === 'pt' ? `${what} não age em estrelas` : `${what} does nothing to stars`) : lang === 'pt' ? `${what} não age em buracos negros` : `${what} does nothing to black holes`; };
    const impact = (f: { hit: { speed: number; angle: number } | null }) => (f.hit ? `${t('impact')} ${kms(f.hit.speed)} · ${Math.round(f.hit.angle)}°` : ''); hand.words = { speed: kms, impact, rel: (b) => `${t('target')}: ${nameOf(b.id)}` }; bodies.words = { speed: kms, impact };
    spin.words = (b) => { const w = len(b.omega); return w > 0 ? `${t('day')}: ${duration((2 * Math.PI) / w / 3.6)}` : ''; }; hole.words = massWords; mass.words = { mass: massWords, size: (r) => km(r * 2000) }; mass.onPick = () => { if (box.active === mass) this.fill(mass); };
    box.add(hand, launch, new Pull(box), spin, bodies, new Swarm(box), new Ring(box), new Sculpt(box), new Laser(box), new Slice(box), new Bomb(box), hole, mass, new Heat(box), new Material(box), new Clone(box), new Gravity(box), new Supernova(box), new Antimatter(box), this.xray);
    box.onSelect.push(() => this.mark()); this.open_ = true; this.corner.hidden = false; this.mark(); this.tutorial.first();
  }
  shut() { this.showSheet(false); this.tutorial.stop(); this.box?.active.exit(); this.box = null; this.xray = null; this.sb = null; this.open_ = false; this.corner.hidden = true; this.note.style.opacity = '0'; for (const p of [this.hotbar, this.strip, this.panel, this.count]) toggle(p, 'gone', true); }
  /** Back to an undisturbed state before the scene changes under the tools. */
  private calm() { this.sb?.replay.stop(); this.box?.active.cancel(); this.box?.select('hand'); this.app.selected = null; }
  choose(id: string) { this.showSheet(false); this.box?.select(id); this.tutorial.did(id); }
  private play() { if (this.sb?.replay.active) this.sb.replay.toggle(); else this.app.togglePause(); }
  /** The last seconds again, or back to the present. */
  private replay() { const r = this.sb?.replay; if (!r) return; this.showSheet(false); if (r.active) { r.stop(); return; } this.box?.active.cancel(); this.box?.select('hand'); this.tutorial.stop(); r.start(); }
  private showSheet(on: boolean) { this.sheetOpen = on; toggle(this.sheet, 'gone', !on); toggle(this.sceneBtn, 'on', on); }

  key(code: string): boolean {
    const past = this.sb?.replay; if (past?.active) switch (code) { case 'Escape': past.stop(); return true; case 'Space': past.toggle(); return true; case 'KeyP': this.app.dots = !this.app.dots; return true; case 'KeyH': return false; default: return false; }
    switch (code) {
      case 'Escape': if (this.sheetOpen) { this.showSheet(false); return true; } this.box?.active.cancel(); this.box?.select('hand'); if (this.app.cam.mode === 'flight') this.app.cam.interrupt(); return true;
      case 'KeyP': this.app.dots = !this.app.dots; return true;
      default: return false;
    }
  }

  // ---------------------------------------------------------------- the panel of the active tool
  private mark() { const a = this.box?.active; if (!a) return; for (const [id, b] of this.tiles) { const on = id === a.id; toggle(b, 'on', on); b.setAttribute('aria-pressed', String(on)); } this.fill(a); }
  private fill(a: Tool) {
    const T = TOOLS[a.id]; this.refresh = []; const parts: (HTMLElement | string)[] = [h('h2', {}, pick(T.name)), h('p', {}, pick(T.line))];
    for (const s of a.settings) parts.push(...this.control(s, a));
    if (a.not.length) parts.push(h('div', { class: 'no' }, `${t('unavailable')} ${a.not.map((k) => t(k === 'star' ? 'onStar' : 'onHole')).join(lang === 'pt' ? ' nem em ' : ' or ')}.`)); this.panel.replaceChildren(...parts);
  }
  private control(s: Setting, tool: Tool): HTMLElement[] {
    if (s.kind === 'slider') {
      const out = h('output'), steps = 1000, put = (v: number) => Math.round(((v - s.min) / (s.max - s.min)) * steps), id = `s${Math.random().toString(36).slice(2, 8)}`, input = slider(0, steps, 1, put(s.get()), (v) => { s.set(s.min + (v / steps) * (s.max - s.min)); show(); }, { id, 'aria-label': pick(s.label) }), show = () => { setText(out, s.show(s.get())); }; show();
      this.refresh.push(() => { show(); input.put(put(s.get())); }); return [h('div', { class: 'set' }, h('label', { for: id }, pick(s.label)), out, input)];
    }
    if (s.kind === 'seg') {
      const pics = s.options.length > 5, btns = s.options.map((o) => h('button', pics ? { class: 'slot', 'data-tip': pick(o.label), 'aria-label': pick(o.label), onclick: () => { s.set(o.value as never); sync(); } } : { class: 'chip', onclick: () => { s.set(o.value as never); sync(); } }, pics ? thumb(String(o.value)) : pick(o.label))), out = h('output'), sync = () => { btns.forEach((b, i) => toggle(b, 'on', s.options[i].value === s.get())); if (pics) setText(out, pick(s.options.find((o) => o.value === s.get())!.label)); for (const r of this.refresh) if (r !== sync) r(); }; sync(); this.refresh.push(sync);
      return [h('div', { class: 'set' }, h('label', {}, pick(s.label)), pics ? out : '', h('div', { class: pics ? 'grid six' : 'seg' }, ...btns))];
    }
    if (s.kind === 'catalogue') {
      const out = h('output'), btns = CATALOGUE.map((id) => h('button', { class: 'slot', 'data-tip': label(id), 'aria-label': label(id), onclick: () => { s.set(id); sync(); if (id === 'solar') this.app.selected = null; } }, thumb(id))), sync = () => { CATALOGUE.forEach((id, i) => toggle(btns[i], 'on', id === s.get())); setText(out, label(s.get())); }; sync(); this.refresh.push(sync);
      return [h('div', { class: 'set' }, h('label', {}, t('chosen')), out, h('div', { class: 'grid' }, ...btns))];
    }
    const b = h('button', { class: `wide${s.quiet ? ' quiet' : ''}`, onclick: () => s.run() }, pick(s.label)), sync = () => { b.disabled = !s.on(); }; sync(); this.refresh.push(sync); void tool; return [b];
  }

  // ---------------------------------------------------------------- every frame
  /** Runs the tools with everything where it will be drawn. */
  frame(dt: number) { if (this.sb?.replay.active) return; if (this.box && this.open_) this.box.frame(dt); this.tutorial.frame(dt); }
  update() {
    if (!this.open_) return; const { app, box } = this, c = app.clock, r_ = this.sb!.replay, past = r_.active, state = (past ? !r_.playing : c.paused) ? 'play' : 'pause'; toggle(this.strip, 'gone', false); toggle(this.strip, 'low', past); toggle(this.hotbar, 'gone', past); toggle(this.panel, 'gone', past || this.sheetOpen);
    if (this.replayBtn.dataset.on !== String(past)) { this.replayBtn.dataset.on = String(past); this.replayBtn.innerHTML = `${icon(past ? 'back' : 'replay')}<span>${t(past ? 'closeReplay' : 'replay')}</span>`; this.replayBtn.dataset.tip = t(past ? 'closeReplayTip' : 'replayTip'); toggle(this.replayBtn, 'prime', past); this.past.hidden = !past; this.pace.root.hidden = past; this.sceneBtn.hidden = past; } this.replayBtn.disabled = !past && !r_.ready;
    if (past) { this.line.put(Math.round(r_.place * 1000)); setText(this.ago, `−${num(Math.max(0, (1 - r_.place) * r_.length), 1)} s`); } else this.pace.update(); if (this.playBtn.dataset.s !== state) { this.playBtn.dataset.s = state; this.playBtn.innerHTML = icon(state); this.playBtn.dataset.tip = t(state); this.playBtn.setAttribute('aria-label', t(state)); }
    for (const f of this.refresh) f(); toggle(this.count, 'gone', !app.dots); if (app.dots) { setText(this.counted, num(app.matter.total + app.rings.total)); setText(this.pace_, num(Math.round(app.fps))); }
    const r = past ? null : box?.readout, [a, b] = this.note.children as unknown as [HTMLElement, HTMLElement]; if (r && r.text) { setText(a, r.text); setText(b, r.sub ?? ''); const w = this.note.offsetWidth, x = r.x + 22 + w > innerWidth - 12 ? r.x - 22 - w : r.x + 22; this.note.style.transform = `translate(${Math.round(x)}px,${Math.round(Math.max(12, r.y - 34))}px)`; this.note.style.opacity = '1'; } else this.note.style.opacity = '0';
  }
}

const CATALOGUE = ['sun', 'reddwarf', 'bluestar', 'whitedwarf', 'asteroid', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'io', 'europa', 'ganymede', 'callisto', 'saturn', 'enceladus', 'titan', 'uranus', 'neptune', 'triton', 'pluto', 'charon', 'ceres', 'vesta', 'pallas', 'hygiea', 'encke', 'ironball', 'solar'];
const label = (id: string) => (id === 'solar' ? t('solar') : nameOf(id));
