// Canvas HUD: position and lap, lap times, tachometer with speed and gear,
// nitro arc, minimap, countdown, lap and finish call-outs.
import { LIVERIES } from '../cars/liveries.js';
import { clamp, lerp, saturate } from '../core/math.js';
import { drawText, formatTime, textWidth } from './type.js';

const INK = '#f7f3ea';
const GOLD = '#ffb547';
const SEA = '#3fe0d6';
const RED = '#ff5243';
const GREEN = '#6dea7f';

const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

/**
 * Soft dark pool behind an instrument: contrast without a box. `flat` squashes
 * it into an ellipse so it hugs a line of lettering instead of reading as smoke.
 */
function shade(ctx, x, y, radius, alpha = 0.5, flat = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, flat);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  g.addColorStop(0, `rgba(7,11,22,${alpha})`);
  g.addColorStop(0.5, `rgba(7,11,22,${alpha * 0.6})`);
  g.addColorStop(1, 'rgba(7,11,22,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

export class Hud {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = world;
    this.map = null;
    this.path = [];
    const track = world.track;
    for (let s = 0; s < track.length; s += 8) {
      const f = track.at(s);
      this.path.push([f.x, f.z]);
    }
    const xs = this.path.map((p) => p[0]), zs = this.path.map((p) => p[1]);
    this.bounds = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
    this.resize();
    this.reset();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(window.innerWidth * dpr);
    this.canvas.height = Math.round(window.innerHeight * dpr);
    // design units are pixels of a 1080p screen
    this.k = Math.max(0.55, Math.min(this.canvas.width / 1920, this.canvas.height / 1080));
    this.map = null;
  }

  reset() {
    this.banner = null;   // countdown / finish
    this.callout = null;  // lap time, position change
    this.wrong = 0;
    this.lastPosition = null;
    this.positionFlash = 0;
    this.clock = 0;
  }

  event(event, race) {
    const me = race.player;
    if (event.type === 'countdown') this.banner = { text: String(event.n), color: INK, age: 0, life: 1 };
    else if (event.type === 'go') this.banner = { text: 'GO!', color: GREEN, age: 0, life: 1.3 };
    else if (event.type === 'lap' && event.car === me.id) {
      const earlier = me.lapTimes.slice(0, -1);
      const delta = earlier.length ? event.time - Math.min(...earlier) : null;
      const last = event.lap === race.laps - 1;
      this.callout = { title: last ? 'FINAL LAP' : `LAP ${event.lap}`, time: event.time, delta, age: 0, life: last ? 3.6 : 3 };
    } else if (event.type === 'finish' && event.car === me.id) this.banner = { text: 'FINISH', color: GOLD, age: 0, life: 6, chequered: true };
  }

  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.dirty = false;
  }

  draw(dt, race) {
    const ctx = this.ctx, k = this.k;
    const W = this.canvas.width, H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);
    this.dirty = true;
    this.clock += dt;
    const me = race.player, car = me.car;
    if (race.phase !== 'finished') {
      this.#position(ctx, k, race, me, dt);
      this.#times(ctx, k, W, race, me);
      this.#tach(ctx, k, W, H, car);
      this.#minimap(ctx, k, H, race);
      this.#wrongWay(ctx, k, W, H, dt, car);
      this.#hints(ctx, k, W, H, race);
    }
    this.#callout(ctx, k, W, dt);
    this.#banner(ctx, k, W, H, dt);
  }

  #position(ctx, k, race, me, dt) {
    const x = 48 * k, y = 44 * k;
    if (this.lastPosition !== null && me.position !== this.lastPosition && race.phase === 'racing') {
      this.positionFlash = 1;
      this.gained = me.position < this.lastPosition;
    }
    this.lastPosition = me.position;
    this.positionFlash = Math.max(0, this.positionFlash - dt * 1.2);
    const color = this.positionFlash > 0.05 ? (this.gained ? GREEN : RED) : INK;
    const grow = 1 + 0.16 * this.positionFlash;
    drawText(ctx, 'POS', x, y + 16 * k, 15 * k, { color: GOLD, weight: 1.05 });
    const w = drawText(ctx, String(me.position), x, y + (30 + 82 * grow) * k, 82 * grow * k, { color, weight: 1.15 });
    drawText(ctx, `/${race.entries.length}`, x + w + 6 * k, y + 112 * k, 34 * k, { color: 'rgba(247,243,234,0.75)' });

    const lx = x + 196 * k;
    drawText(ctx, 'LAP', lx, y + 16 * k, 15 * k, { color: GOLD, weight: 1.05 });
    const lap = clamp(me.lap, 1, race.laps);
    const lw = drawText(ctx, String(lap), lx, y + 76 * k, 46 * k, { weight: 1.1 });
    drawText(ctx, `/${race.laps}`, lx + lw + 5 * k, y + 76 * k, 26 * k, { color: 'rgba(247,243,234,0.75)' });
  }

  #times(ctx, k, W, race, me) {
    const x = W - 48 * k, y = 44 * k;
    const current = race.phase === 'racing' && me.lap >= 1 ? race.time - me.lapStart : race.time;
    drawText(ctx, 'TIME', x, y + 16 * k, 15 * k, { align: 'right', color: GOLD, weight: 1.05 });
    drawText(ctx, formatTime(current), x, y + 66 * k, 36 * k, { align: 'right', weight: 1.05 });
    drawText(ctx, 'BEST', x, y + 104 * k, 14 * k, { align: 'right', color: SEA, weight: 1.05 });
    drawText(ctx, formatTime(me.best), x, y + 138 * k, 23 * k, { align: 'right', color: me.best === null ? 'rgba(247,243,234,0.5)' : INK });
  }

  #tach(ctx, k, W, H, car) {
    const cx = W - 208 * k, cy = H - 182 * k, R = 128 * k;
    shade(ctx, cx, cy, 252 * k, 0.66);
    const top = Math.ceil((car.spec.redline + 400) / 1000) * 1000;
    const a0 = Math.PI * 0.75, sweep = Math.PI * 1.5;
    const angle = (rpm) => a0 + sweep * saturate(rpm / top);
    const arc = (r, from, to, width, style) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, from, to);
      ctx.lineWidth = width;
      ctx.strokeStyle = style;
      ctx.lineCap = 'butt';
      ctx.stroke();
    };
    const red = car.spec.redline * 0.92;
    arc(R, a0, a0 + sweep, 15 * k, 'rgba(235,240,255,0.16)');
    arc(R, angle(red), a0 + sweep, 15 * k, 'rgba(255,82,67,0.42)');
    const hot = car.rpm > red;
    const fill = ctx.createLinearGradient(cx - R, cy + R, cx + R, cy - R);
    fill.addColorStop(0, '#ff8a3d');
    fill.addColorStop(0.55, GOLD);
    fill.addColorStop(1, '#fff0c9');
    arc(R, a0, angle(Math.min(car.rpm, red)), 15 * k, fill);
    if (hot) arc(R, angle(red), angle(car.rpm), 15 * k, RED);

    for (let rpm = 0; rpm <= top; rpm += 500) {
      const a = angle(rpm), major = rpm % 1000 === 0;
      const r0 = R - (major ? 22 : 15) * k, r1 = R - 10 * k;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineWidth = (major ? 2.6 : 1.4) * k;
      ctx.strokeStyle = rpm >= red ? RED : 'rgba(247,243,234,0.8)';
      ctx.stroke();
      if (major) drawText(ctx, String(rpm / 1000), cx + Math.cos(a) * (R - 36 * k), cy + Math.sin(a) * (R - 36 * k) + 6 * k, 12 * k, { align: 'center', color: rpm >= red ? RED : INK, outline: null, weight: 1.1 });
    }
    const na = angle(car.rpm);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(na) * (R - 30 * k), cy + Math.sin(na) * (R - 30 * k));
    ctx.lineTo(cx + Math.cos(na) * (R + 11 * k), cy + Math.sin(na) * (R + 11 * k));
    ctx.lineWidth = 4 * k;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    const kmh = Math.round(Math.abs(car.forwardSpeed) * 3.6);
    drawText(ctx, String(kmh), cx, cy + 18 * k, 48 * k, { align: 'center', weight: 1.05 });
    drawText(ctx, 'KM/H', cx, cy + 44 * k, 12 * k, { align: 'center', color: 'rgba(247,243,234,0.7)', outline: null, weight: 1.1 });
    const gear = car.forwardSpeed < -0.3 ? 'R' : String(car.gear + 1);
    drawText(ctx, gear, cx, cy + R + 4 * k, 42 * k, { align: 'center', color: hot ? RED : GOLD, weight: 1.15 });

    // nitro: a segmented arc outside the dial, filling from the bottom up
    const nr = R + 30 * k, n0 = Math.PI * 0.76, span = Math.PI * 0.72, segments = 22;
    const active = car.nitroActive;
    ctx.save();
    if (active) {
      ctx.shadowColor = SEA;
      ctx.shadowBlur = 22 * k;
    }
    for (let i = 0; i < segments; i++) {
      const from = n0 + (span * i) / segments, to = n0 + (span * (i + 0.72)) / segments;
      const level = saturate(car.nitro * segments - i);
      arc(nr, from, to, 12 * k, 'rgba(235,240,255,0.15)');
      if (level > 0) arc(nr, from, lerp(from, to, level), 12 * k, active ? '#d9fffb' : SEA);
    }
    ctx.restore();
    const la = n0 + span + 0.11;
    drawText(ctx, 'NITRO', cx + Math.cos(la) * nr - 6 * k, cy + Math.sin(la) * nr + 2 * k, 13 * k, { align: 'center', color: active ? '#d9fffb' : SEA, weight: 1.15 });
  }

  #buildMap(k) {
    const size = Math.round(292 * k), pad = 24 * k;
    const b = this.bounds;
    const scale = (size - pad * 2) / Math.max(b.x1 - b.x0, b.z1 - b.z0);
    const ox = (size - (b.x1 - b.x0) * scale) / 2, oz = (size - (b.z1 - b.z0) * scale) / 2;
    const layer = document.createElement('canvas');
    layer.width = layer.height = size;
    const c = layer.getContext('2d');
    const at = (x, z) => [ox + (x - b.x0) * scale, oz + (z - b.z0) * scale];
    shade(c, size / 2, size / 2, size / 2, 0.55);
    c.beginPath();
    this.path.forEach(([x, z], i) => (i ? c.lineTo(...at(x, z)) : c.moveTo(...at(x, z))));
    c.closePath();
    c.lineJoin = c.lineCap = 'round';
    c.strokeStyle = 'rgba(5,9,18,0.75)';
    c.lineWidth = 10 * k;
    c.stroke();
    c.strokeStyle = 'rgba(247,243,234,0.9)';
    c.lineWidth = 3.6 * k;
    c.stroke();
    const f = this.world.track.at(this.world.track.startS);
    c.beginPath();
    c.moveTo(...at(f.x - f.rx * 26, f.z - f.rz * 26));
    c.lineTo(...at(f.x + f.rx * 26, f.z + f.rz * 26));
    c.strokeStyle = GOLD;
    c.lineWidth = 4 * k;
    c.stroke();
    this.map = { layer, at, size };
  }

  #minimap(ctx, k, H, race) {
    if (!this.map) this.#buildMap(k);
    const { layer, at, size } = this.map;
    const x0 = 34 * k, y0 = H - size - 30 * k;
    ctx.drawImage(layer, x0, y0);
    const me = race.player;
    for (const e of race.entries) {
      if (e === me) continue;
      const [x, y] = at(e.car.x, e.car.z);
      ctx.beginPath();
      ctx.arc(x0 + x, y0 + y, 5.4 * k, 0, Math.PI * 2);
      ctx.fillStyle = hex(LIVERIES[e.livery % LIVERIES.length].base);
      ctx.fill();
      ctx.lineWidth = 2 * k;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    const [x, y] = at(me.car.x, me.car.z);
    ctx.save();
    ctx.translate(x0 + x, y0 + y);
    ctx.rotate(me.car.heading);
    ctx.beginPath();
    ctx.moveTo(0, -11 * k);
    ctx.lineTo(7.5 * k, 8 * k);
    ctx.lineTo(0, 4 * k);
    ctx.lineTo(-7.5 * k, 8 * k);
    ctx.closePath();
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = 'rgba(5,9,18,0.9)';
    ctx.lineWidth = 2 * k;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  #wrongWay(ctx, k, W, H, dt, car) {
    const f = this.world.track.at(car.s);
    const facing = Math.sin(car.heading) * f.fx - Math.cos(car.heading) * f.fz;
    this.wrong = facing < -0.35 && car.speed > 4 ? this.wrong + dt : 0;
    if (this.wrong < 1) return;
    shade(ctx, W / 2, H * 0.3, 320 * k, 0.55, 0.3);
    const pulse = 0.65 + 0.35 * Math.sin(this.clock * 9);
    ctx.globalAlpha = pulse;
    drawText(ctx, 'WRONG WAY', W / 2, H * 0.3 + 22 * k, 46 * k, { align: 'center', color: RED, weight: 1.2 });
    ctx.globalAlpha = 1;
  }

  #hints(ctx, k, W, H, race) {
    const shown = race.phase === 'countdown' ? 1 : race.phase === 'racing' ? saturate(7 - race.time) : 0;
    if (shown <= 0) return;
    ctx.globalAlpha = shown * 0.85;
    drawText(ctx, 'W A S D  DRIVE     SHIFT  NITRO     C  CAMERA     ESC  PAUSE', W / 2, H - 34 * k, 13 * k, { align: 'center', weight: 1.1 });
    ctx.globalAlpha = 1;
  }

  #callout(ctx, k, W, dt) {
    const c = this.callout;
    if (!c) return;
    c.age += dt;
    if (c.age > c.life) { this.callout = null; return; }
    const alpha = saturate(c.age * 6) * saturate((c.life - c.age) * 2.5);
    const y = 92 * k - (1 - saturate(c.age * 5)) * 18 * k;
    ctx.globalAlpha = alpha;
    shade(ctx, W / 2, y + 26 * k, 230 * k, 0.4, 0.5);
    drawText(ctx, c.title, W / 2, y, 19 * k, { align: 'center', color: GOLD, weight: 1.15 });
    drawText(ctx, formatTime(c.time), W / 2, y + 46 * k, 32 * k, { align: 'center', weight: 1.05 });
    if (c.delta !== null) drawText(ctx, formatTime(c.delta, { sign: true }), W / 2, y + 80 * k, 20 * k, { align: 'center', color: c.delta <= 0 ? GREEN : RED, weight: 1.1 });
    ctx.globalAlpha = 1;
  }

  #banner(ctx, k, W, H, dt) {
    const b = this.banner;
    if (!b) return;
    b.age += dt;
    if (b.age > b.life) { this.banner = null; return; }
    const pop = 1 + 0.55 * Math.exp(-b.age * 14);
    const alpha = saturate(b.age * 12) * saturate((b.life - b.age) * 3);
    const height = (b.chequered ? 96 : 150) * k * pop;
    const y = H * 0.36;
    ctx.globalAlpha = alpha;
    shade(ctx, W / 2, y - height * 0.45, height * 2.6, 0.24, 0.45);
    if (b.chequered) {
      const half = textWidth(b.text, height) / 2 + 40 * k, cell = 17 * k;
      for (const [top, shift] of [[y - height - 58 * k, 1], [y + 24 * k, -1]]) {
        const offset = ((this.clock * 40 * shift) % (cell * 2) + cell * 2) % (cell * 2);
        ctx.save();
        ctx.beginPath();
        ctx.rect(W / 2 - half, top, half * 2, cell * 2);
        ctx.clip();
        for (let i = -2; i * cell < half * 2 + cell * 2; i++) {
          for (let j = 0; j < 2; j++) {
            ctx.fillStyle = (i + j) % 2 ? '#10141f' : INK;
            ctx.fillRect(W / 2 - half + i * cell + offset, top + j * cell, cell + 0.5, cell + 0.5);
          }
        }
        ctx.restore();
      }
    }
    drawText(ctx, b.text, W / 2, y, height, { align: 'center', color: b.color, weight: 1.15, outline: 'rgba(6,10,20,0.65)' });
    ctx.globalAlpha = 1;
  }
}
