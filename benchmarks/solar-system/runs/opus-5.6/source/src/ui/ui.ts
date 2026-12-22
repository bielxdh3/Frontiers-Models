// Puts the interface together and decides what is on screen.
import type { App } from '../app/app.ts';
import { h, toggle } from './dom.ts';
import { t } from './i18n.ts';
import { Names } from './names.ts';
import { ObserveUi } from './observe.ts';
import { SandboxUi } from './sandbox.ts';
import './style.css';

export class Ui {
  readonly root = document.getElementById('ui')!;
  readonly names: Names; readonly observe: ObserveUi; readonly sandbox: SandboxUi;
  private chrome = false; private hidden = false; private skip = h('div', { class: 'skip' }, t('skip'));
  constructor(private app: App) {
    this.names = new Names(app, (b) => app.visit(b));
    this.observe = new ObserveUi(app, () => app.enterSandbox()); this.sandbox = new SandboxUi(app, this.observe);
    this.root.append(this.names.root, this.observe.back, this.observe.right, this.observe.bar, this.observe.card, ...this.sandbox.parts, this.skip);
  }
  /** The opening plays without any interface; then it settles in. */
  setChrome(on: boolean) { this.chrome = on; if (on) { this.skip.style.opacity = '0'; setTimeout(() => this.skip.remove(), 700); } }
  toggleHidden() { this.hidden = !this.hidden; toggle(this.root, 'off', this.hidden); }
  update(dt: number) {
    const { app } = this, sel = app.world.byUid(app.selected);
    const play = app.sandbox !== null; this.names.target = this.sandbox.box?.target?.uid ?? null; this.names.update(dt, !this.chrome || (play && app.dots));
    this.observe.update(sel, this.chrome, play); this.sandbox.update();
    document.body.style.cursor = this.names.hover !== null ? 'pointer' : '';
  }
}
