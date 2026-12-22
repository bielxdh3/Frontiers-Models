// A few short lessons, each asking for one thing, and out of the way as soon as something happens. Skippable at any moment.
import type { App } from '../app/app.ts';
import { BRASS } from '../app/tools.ts';
import type { Body } from '../app/world.ts';
import { DEG, type V3, add, cross, dist, dot, len, lerp3, mul, norm, smooth, sub } from '../math.ts';
import type { Line } from '../render/renderer.ts';
import { h, setText, toggle } from './dom.ts';
import { ofName, t, theName } from './i18n.ts';
import type { SandboxUi } from './sandbox.ts';

const SEEN = 'orbitarium.lesson';
type Step = 'throw' | 'look' | 'tools' | 'end';
const ORDER: Step[] = ['throw', 'look', 'tools', 'end'];

export class Tutorial {
  private title = h('h2'); private text = h('p'); private dots = h('div', { class: 'dots', 'aria-hidden': 'true' }, ...ORDER.map(() => h('i'))); private leave = h('button', { class: 'btn', onclick: () => { const back = this.step === 'throw' && this.wait === 0 ? this.was : null; this.stop(); back?.(); } });
  readonly root = h('div', { class: 'lesson gone', role: 'status' }, this.title, this.text, h('footer', {}, this.leave, this.dots));
  /** marks in space that show what is meant */
  lines: Line[] = [];
  private step: Step | null = null; private a: Body | null = null; private b: Body | null = null; private t = 0; private wait = 0; private hint = false; private hooked: unknown = null; private slow = false; /** back to where the visitor was before the first lesson moved the view */ private was: (() => void) | null = null;
  constructor(private app: App, private ui: SandboxUi) {}

  /** The first time somebody comes in. */
  first() { let seen = false; try { seen = localStorage.getItem(SEEN) !== null; } catch { /* no storage: it is shown again, which does no harm */ } if (!seen) this.start(); }
  start() {
    const { app, ui } = this, sb = app.sandbox; if (!sb || !ui.box) return; sb.replay.stop(); try { localStorage.setItem(SEEN, '1'); } catch { /* as above */ }
    if (this.hooked !== ui.box) { this.hooked = ui.box; ui.box.onThrow.push((b, at) => this.thrown(b, at)); } ui.box.active.cancel(); ui.box.select('hand'); app.selected = null; app.clock.paused = false; if (!app.exploring) app.setScale(true);
    if (!this.choose()) { sb.restart(); this.choose(); } if (!this.a || !this.b) return; const c = app.cam, wide = c.isOverview, from = c.anchor, off = [...c.offset] as V3, up = [...c.up] as V3; this.was = () => { if (wide || !from?.alive) app.overview(); else c.flyTo(from, { off, up, time: 1.8 }); }; app.clock.chosen = 7200; this.slow = true; this.view(this.a, this.b); this.go('throw');
  }
  /** A small world and a larger one, both whole and at large. Mars and Earth if they are there. */
  private choose(): boolean {
    const w = this.app.world, ok = (b: Body | undefined): b is Body => !!b && b.alive && !b.leaving && b.matter === null && b.rest === null, free = w.bodies.filter((b) => ok(b) && b.kind !== 'star' && b.kind !== 'blackhole' && b.kind !== 'asteroid' && b.kind !== 'comet' && (w.hostOf(b)?.kind ?? 'star') === 'star').sort((x, y) => x.mass - y.mass); const m = w.byId('mars'), e = w.byId('earth');
    if (ok(m) && ok(e)) { this.a = m; this.b = e; return true; } if (free.length > 1) { this.a = free[0]; this.b = free[1]; return true; } this.a = this.b = null; return false;
  }
  /** Both of them side by side, lit from behind us, seen a little from above. */
  private view(a: Body, b: Body) {
    const { app } = this, S = app.scale, w = app.world, tan = Math.tan(app.cam.fov / 2), asp = innerWidth / innerHeight, sun = w.stars()[0]; let open = 0.6, off: V3 = [0, -1, 0], shift: [number, number] = [0, 0];
    for (let i = 0; i < 9; i++) {
      const A = S.base(a.pos, w.origin, open), B = S.base(b.pos, w.origin, open), d = sub(B, A), m = mul(add(A, B), 0.5), D = Math.max(len(d) / (2 * tan * asp * 0.36), 8 * b.radius), f = norm([d[0], d[1], 0]); let side: V3 = [-f[1], f[0], 0]; const s = sun ? sub(S.base(sun.pos, w.origin, open), m) : ([0, -1, 0] as V3); if (dot(side, s) < 0) side = mul(side, -1);
      const dir = norm(add(mul(side, Math.cos(38 * DEG)), [0, 0, Math.sin(38 * DEG)])), eye = add(m, mul(dir, D)), fwd = mul(dir, -1), right = norm(cross(fwd, [0, 0, 1])), up = cross(right, fwd), v = sub(B, eye), z = dot(v, fwd); off = sub(eye, B); shift = [dot(v, right) / (z * tan * asp), dot(v, up) / (z * tan) + 0.10]; open = S.openness(Math.min(dist(eye, A), dist(eye, B)));
    }
    app.cam.flyTo(b, { off, up: [0, 0, 1], time: 2.8, shift });
  }

  private go(s: Step) {
    this.step = s; this.t = 0; this.wait = 0; this.hint = false; this.say(); toggle(this.root, 'gone', false); toggle(this.ui.hotbar, 'pointing', s === 'tools'); this.dots.querySelectorAll('i').forEach((d, i) => toggle(d, 'on', i === ORDER.indexOf(s))); setText(this.leave, t(s === 'end' ? 'lessonDone' : 'lessonSkip'));
  }
  private say() { const s = this.step; if (!s) return; const a = this.a?.id ?? 'mars', b = this.b?.id ?? 'earth', fill = (x: string) => x.replace('{a}', theName(a)).replaceAll('{b}', theName(b)).replace('{of}', ofName(b)); setText(this.title, t(`lesson_${s}` as 'lesson_throw')); setText(this.text, fill(t(this.hint ? 'lesson_miss' : `lesson_${s}Text` as 'lesson_throwText'))); }
  stop() { if (this.step === null && this.root.classList.contains('gone')) return; if (this.slow) { this.slow = false; if (this.app.clock.chosen === 7200) this.app.clock.chosen = null; } this.step = null; this.lines = []; toggle(this.root, 'gone', true); toggle(this.ui.hotbar, 'pointing', false); }
  /** Something has been thrown: now is the time to watch, not to read. */
  private thrown(b: Body, at: Body | null) {
    if (this.step !== 'throw') return; if (!at) { this.hint = true; this.say(); return; } void b; if (this.slow) { this.slow = false; this.app.clock.chosen = null; } this.lines = []; toggle(this.root, 'gone', true); this.wait = 1;
  }
  /** A tool has been picked. */
  did(id: string) { if (this.step === 'tools' && id !== 'hand') this.go('end'); }

  frame(dt: number) {
    const s = this.step; this.lines = []; if (!s) return; const { app } = this; this.t += dt;
    if (s === 'throw') {
      if (this.wait > 0) { const w = app.sandbox?.watch; this.wait += dt; if (w?.hit) this.wait = Math.max(this.wait, 100); if (this.wait > 107 || (this.wait > 34 && this.wait < 100)) this.go('look'); return; }
      const { a, b } = this; if (!a?.alive || !b?.alive || a.grabbed || app.cam.mode === 'flight' || !this.ui.box) return; const A = app.scale.drawn.get(a), B = app.scale.drawn.get(b); if (!A || !B) return; const p = sub(A.x, app.camPos), q = sub(B.x, app.camPos), px = (v: V3) => (2 * len(v) * Math.tan(app.cam.fov / 2)) / innerHeight, aim = this.ui.box.aim, beat = (this.t / 1.7) % 1, ring = (v: V3, R: number, k: number, r: number) => { const l = aim.circle(v, R + r * px(v), app.cam.fwd, mul(BRASS, k) as [number, number, number], 1.8); this.lines.push(l); };
      ring(p, A.R, 1, 9); ring(p, A.R, 0.9 * (1 - beat), 9 + 16 * beat); ring(q, B.R, 0.55, 9);
      // a short streak runs from one to the other: this is the way the hand should go
      const f0 = smooth(0, 1, beat * 1.15 - 0.15), f1 = smooth(0, 1, Math.min(1, beat * 1.15)), n = 14, pts = new Float32Array(n * 4); for (let i = 0; i < n; i++) pts.set([...lerp3(p, q, 0.06 + 0.86 * (f0 + ((f1 - f0) * i) / (n - 1))), i / (n - 1)], i * 4); this.lines.push({ points: pts, color: [...BRASS, 0.9 * Math.sin(Math.PI * beat)], width: 2.2, dash: 0 });
    } else if (s === 'look') { if (app.cam.taken > app.cam.clock - this.t) { this.wait += dt; if (this.wait > 1.6) this.go('tools'); } }
    else if (s === 'end' && this.t > 11) this.stop();
  }
}
