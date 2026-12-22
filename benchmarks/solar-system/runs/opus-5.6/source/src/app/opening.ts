// The first ten seconds. Earth's night side, the Sun over the limb, then one long pull back to the whole system.
import { DEG, type Q4, type V3, add, cross, len, mad, mul, norm, qAxis, qRot, qSlerp, smooth, sub } from '../math.ts';
import { CameraRig, OVERVIEW_PITCH } from './camera.ts';
import type { App } from './app.ts';

export class Opening {
  t = 0; active = true;
  private readonly rise = 6.4; private readonly total = 13.2; private pulled = false;
  constructor(private app: App) {
    const e = app.world.byId('earth')!; app.cam.anchor = e; app.cam.mode = 'script'; app.cam.isOverview = false; this.place(0); app.scene.exposure = 3.4; app.clock.rate = 90;
  }
  /** Low over the night side, drifting towards the dawn. */
  private place(dt: number) {
    const { app } = this, e = app.world.byId('earth')!, sun = app.world.byId('sun')!; this.t += dt;
    const L = norm(sub(sun.pos, e.pos)), pole = norm(e.omega), side = norm(cross(pole, L)), up = norm(cross(L, side)), D = 1.62;
    // angle between straight down and the Sun: the limb is at asin(1/D); start below it, end a little above
    const limb = Math.asin(1 / D), k = smooth(0, this.rise + 1.2, this.t), ang = limb - 5.2 * DEG + k * 9.4 * DEG, tilt = 17 * DEG;
    const plane = norm(add(mul(side, -Math.cos(tilt)), mul(up, Math.sin(tilt)))); // the direction we drift in
    const nadir = norm(add(mul(L, Math.cos(ang)), mul(plane, Math.sin(ang)))), off = mul(nadir, -D * e.radius);
    app.cam.offset = off;
    // look along the limb towards where the light will come from, with the ground in the lower part of the view
    const zen = mul(nadir, -1), ahead = norm(mad(L, zen, -(L[0] * zen[0] + L[1] * zen[1] + L[2] * zen[2]))), dip = Math.PI / 2 - limb - 1.0 * DEG + 5.0 * DEG;
    let view = norm(add(mul(ahead, Math.cos(dip)), mul(zen, -Math.sin(dip)))); view = qRot(qAxis(zen, 11 * DEG), view); app.cam.q = CameraRig.lookAt(view, qRot(qAxis(view, -5 * DEG), zen)); app.cam.up = zen;
  }
  /** Backs away from the Sun so that the Earth recedes in front of it, then opens out to the whole system. */
  private pull(dt: number) {
    const { app } = this, { cam, scale } = app, e = app.world.byId('earth')!, sun = app.world.byId('sun')!, xe = scale.drawn.get(e)!.x, xs = scale.drawn.get(sun)!.x;
    if (!this.pulled) { this.pulled = true; this.u0 = norm(cam.offset); this.r0 = len(cam.offset); this.q0 = [...cam.q] as Q4; const d = sub(e.pos, sun.pos); this.az = Math.atan2(d[1], d[0]) - 0.42; }
    this.t += dt; const x = Math.min(1, (this.t - this.rise) / (this.total - this.rise)), k = x * x * x * (x * (x * 6 - 15) + 10);
    const D = cam.overviewDistance(this.az), end = add(xs, [Math.cos(this.az) * Math.cos(OVERVIEW_PITCH) * D, Math.sin(this.az) * Math.cos(OVERVIEW_PITCH) * D, Math.sin(OVERVIEW_PITCH) * D]);
    const L = norm(sub(xs, xe)), up: V3 = [0, 0, 1], um = norm(add(mul(L, -1), mul(up, 0.115))), rel = sub(end, xe), u1 = norm(rel), r1 = len(rel);
    const g = 1 - k, u = norm(add(add(mul(this.u0, g * g * g), mul(um, 3.4 * k * g)), mul(u1, k * k * k))), r = Math.exp(Math.log(this.r0) * (1 - k) + Math.log(r1) * k);
    cam.offset = mul(u, r); const p = add(xe, cam.offset), toE = norm(sub(xe, p)), toS = norm(sub(xs, p)), look = norm(add(mul(toE, 0.42 * (1 - smooth(0.35, 0.85, k))), toS));
    cam.q = qSlerp(this.q0, CameraRig.lookAt(look, up), smooth(0.0, 0.34, x));
    if (x >= 1) { cam.rebase(sun); cam.offset = sub(end, xs); cam.up = up; cam.mode = 'orbit'; cam.isOverview = true; this.end(false); }
  }
  private u0: V3 = [1, 0, 0]; private r0 = 1; private q0: Q4 = [0, 0, 0, 1]; private az = 0;
  update(dt: number) { if (!this.active) return; if (this.t < this.rise) this.place(dt); else this.pull(dt); }
  end(skip: boolean) {
    if (!this.active) return; this.active = false; const { app } = this;
    if (skip) { const e = app.world.byId('earth')!, sun = app.world.byId('sun')!, d = sub(e.pos, sun.pos); app.cam.mode = 'orbit'; app.cam.flyOverview(1.7, Math.atan2(d[1], d[0]) - 0.42); }
    app.ui.setChrome(true);
  }
}
