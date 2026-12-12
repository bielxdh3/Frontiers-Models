// In-race HUD: position, lap, timers, speed/gear/tacho dial, nitro gauge, minimap, banners, countdown.
import { clamp, lerp, wrap } from './util.js';
import { fmtTime, LIVERIES } from './race.js';
const ORD = ['', 'ST', 'ND', 'RD', 'TH', 'TH', 'TH'];
export class Hud {
  constructor(root, T) {
    this.T = T; const el = this.el = document.createElement('div'); el.className = 'hud'; el.style.display = 'none';
    el.innerHTML = `
      <div class="hud-pos"><span class="pos-n">1</span><span class="pos-o">ST</span><span class="pos-of">/ 6</span></div>
      <div class="hud-lap"><div class="lbl">LAP</div><div class="val"><span class="lap-n">1</span><span class="lap-of">/3</span></div></div>
      <div class="hud-times"><div class="row big"><span class="lbl">TIME</span><span class="t-cur">0:00.000</span></div><div class="row"><span class="lbl">LAST</span><span class="t-last">--:--.---</span></div><div class="row"><span class="lbl">BEST</span><span class="t-best">--:--.---</span></div></div>
      <div class="hud-order"></div>
      <canvas class="hud-map" width="260" height="260"></canvas>
      <canvas class="hud-dial" width="340" height="250"></canvas>
      <div class="hud-banner"></div><div class="hud-count"></div><div class="hud-warn"></div><div class="hud-cam"></div>`;
    root.appendChild(el); const q = (s) => el.querySelector(s);
    this.posN = q('.pos-n'); this.posO = q('.pos-o'); this.lapN = q('.lap-n'); this.lapOf = q('.lap-of'); this.tCur = q('.t-cur'); this.tLast = q('.t-last'); this.tBest = q('.t-best'); this.order = q('.hud-order');
    this.map = q('.hud-map'); this.dial = q('.hud-dial'); this.banner = q('.hud-banner'); this.count = q('.hud-count'); this.warn = q('.hud-warn'); this.cam = q('.hud-cam');
    this.bannerT = 0; this.lastCount = ''; this.lastOrder = ''; this.buildMap();
  }
  show(v) { this.el.style.display = v ? 'block' : 'none'; }
  buildMap() { const T = this.T; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < T.N; i += 4) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
    const s = 228 / Math.max(x1 - x0, z1 - z0); this.mx = (x) => 130 + (x - (x0 + x1) / 2) * s; this.mz = (z) => 130 + (z - (z0 + z1) / 2) * s;
    const c = document.createElement('canvas'); c.width = c.height = 260; const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
    const path = () => { g.beginPath(); for (let i = 0; i <= T.N; i += 3) { const k = i % T.N; i ? g.lineTo(this.mx(T.x[k]), this.mz(T.z[k])) : g.moveTo(this.mx(T.x[k]), this.mz(T.z[k])); } g.closePath(); };
    g.strokeStyle = 'rgba(6,10,14,0.75)'; g.lineWidth = 9; path(); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 4; path(); g.stroke();
    const i = T.startIndex; g.save(); g.translate(this.mx(T.x[i]), this.mz(T.z[i])); g.rotate(Math.atan2(T.rz[i], T.rx[i])); g.fillStyle = '#ffcf40'; g.fillRect(-8, -2, 16, 4); g.restore(); this.mapBase = c; }
  flash(text, sub = '', dur = 2.2) { this.banner.innerHTML = `<div class="b1">${text}</div>` + (sub ? `<div class="b2">${sub}</div>` : ''); this.banner.classList.add('on'); this.bannerT = dur; }
  setCountdown(txt) { if (txt === this.lastCount) return; this.lastCount = txt; this.count.textContent = txt; this.count.classList.remove('pop'); void this.count.offsetWidth; if (txt) this.count.classList.add('pop'); }
  update(dt, race, camMode) {
    const pl = race.player, v = pl.car, T = this.T; if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) this.banner.classList.remove('on'); }
    this.posN.textContent = pl.position; this.posO.textContent = ORD[pl.position]; this.lapN.textContent = Math.min(race.opts.laps, pl.lap + 1); this.lapOf.textContent = '/' + race.opts.laps;
    this.tCur.textContent = fmtTime(race.raceOn && pl.startedLap && !pl.finished ? race.raceTime - pl.lapStart : (race.raceOn && !pl.finished ? race.raceTime : 0)); this.tLast.textContent = fmtTime(pl.lapTimes.length ? pl.lapTimes[pl.lapTimes.length - 1] : null); this.tBest.textContent = fmtTime(pl.best);
    const ord = race.entries.slice().sort((a, b) => a.position - b.position); const key = ord.map(e => e.slot).join(''); if (key !== this.lastOrder) { this.lastOrder = key; this.order.innerHTML = ord.map(e => `<div class="o-row${e.isPlayer ? ' me' : ''}"><span class="o-p">${e.position}</span><span class="o-c" style="background:#${LIVERIES[e.livery].color.toString(16).padStart(6, '0')}"></span><span class="o-n">${e.name}</span></div>`).join(''); }
    this.warn.textContent = pl.missed ? 'MISSED CHECKPOINT — RETURN TO THE TRACK' : (v.wrongWay ? 'WRONG WAY' : ''); this.warn.style.display = this.warn.textContent ? 'block' : 'none';
    // minimap
    const m = this.map.getContext('2d'); m.clearRect(0, 0, 260, 260); m.drawImage(this.mapBase, 0, 0);
    for (const e of ord.slice().reverse()) { const x = this.mx(e.car.p[0]), z = this.mz(e.car.p[2]); m.beginPath(); m.arc(x, z, e.isPlayer ? 7 : 5, 0, 7); m.fillStyle = e.isPlayer ? '#ffffff' : '#' + LIVERIES[e.livery].color.toString(16).padStart(6, '0'); m.fill(); m.lineWidth = e.isPlayer ? 3 : 1.5; m.strokeStyle = e.isPlayer ? '#ff8a1f' : 'rgba(0,0,0,0.8)'; m.stroke(); }
    // dial
    const d = this.dial.getContext('2d'), s = v.spec; d.clearRect(0, 0, 340, 250); const cx = 205, cy = 150, r = 96, a0 = Math.PI * 0.75, a1 = Math.PI * 2.1; const f = clamp(v.rpm / s.maxRpm, 0, 1), red = 0.87;
    d.lineCap = 'butt'; d.lineWidth = 15; d.strokeStyle = 'rgba(8,12,16,0.62)'; d.beginPath(); d.arc(cx, cy, r, a0, a1); d.stroke();
    d.strokeStyle = 'rgba(220,40,30,0.55)'; d.beginPath(); d.arc(cx, cy, r, lerp(a0, a1, red), a1); d.stroke();
    d.strokeStyle = f > red ? '#ff5234' : '#f4f6f8'; d.beginPath(); d.arc(cx, cy, r, a0, lerp(a0, a1, f)); d.stroke();
    d.fillStyle = 'rgba(255,255,255,0.75)'; d.font = '600 13px Bahnschrift, "Segoe UI", Arial'; d.textAlign = 'center'; for (let k = 0; k <= Math.floor(s.maxRpm / 1000); k++) { const a = lerp(a0, a1, k * 1000 / s.maxRpm); d.fillText(String(k), cx + Math.cos(a) * (r - 22), cy + Math.sin(a) * (r - 22) + 5); d.fillRect(cx + Math.cos(a) * (r + 9) - 1, cy + Math.sin(a) * (r + 9) - 1, 2, 2); }
    d.fillStyle = '#fff'; d.font = '700 62px Bahnschrift, "Segoe UI", Arial'; d.fillText(String(Math.round(v.speed * 3.6)), cx, cy + 14); d.font = '600 13px Bahnschrift, "Segoe UI", Arial'; d.fillStyle = 'rgba(255,255,255,0.7)'; d.fillText('KM/H', cx, cy + 34);
    d.fillStyle = f > 0.93 ? '#ff5234' : '#ffcf40'; d.font = '700 34px Bahnschrift, "Segoe UI", Arial'; d.fillText(v.reverse ? 'R' : String(v.gear), cx, cy + 76);
    // nitro gauge: segmented arc on the left of the dial
    const n0 = Math.PI * 0.72, n1 = Math.PI * 1.28, nr = r + 30; d.lineWidth = 11; for (let k = 0; k < 10; k++) { const a = lerp(n1, n0, k / 10), b = lerp(n1, n0, (k + 0.82) / 10); d.strokeStyle = (k + 0.5) / 10 <= v.nitro ? (v.nitroActive ? '#aef0ff' : '#35b5ee') : 'rgba(8,12,16,0.6)'; d.beginPath(); d.arc(cx, cy, nr, b, a); d.stroke(); }
    d.fillStyle = v.nitroActive ? '#aef0ff' : 'rgba(255,255,255,0.75)'; d.font = '700 13px Bahnschrift, "Segoe UI", Arial'; d.fillText('NITRO', cx - nr + 4, cy + 86);
    this.cam.textContent = camMode === 'cockpit' ? 'COCKPIT  ·  C' : 'CHASE  ·  C';
  }
}
