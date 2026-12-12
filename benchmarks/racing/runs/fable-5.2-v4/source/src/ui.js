// Menus and overlays (DOM): loading, main menu, garage, race setup, pause/settings, results.
import { LIVERIES, fmtTime } from './race.js';
import { CAR_SPECS } from './vehicle.js';
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const CAR_INFO = {
  gt: { cls: 'Mid-engined GT coupé', stats: { 'TOP SPEED': 0.92, 'ACCELERATION': 0.84, 'HANDLING': 0.9 }, blurb: 'Low, sharp and high-revving. Rewards clean lines.' },
  hatch: { cls: 'Wide-body sport hatch', stats: { 'TOP SPEED': 0.82, 'ACCELERATION': 0.9, 'HANDLING': 0.8 }, blurb: 'Torquey and playful. Forgiving when it slides.' },
};
export class UI {
  constructor(root, game) {
    this.game = game; this.root = root; this.layer = h('div', 'ui-layer'); root.appendChild(this.layer);
    this.load = h('div', 'ui-loading', `<div class="ld-box"><div class="ld-title">COSTA DOURADA</div><div class="ld-sub">COASTAL CIRCUIT</div><div class="ld-bar"><i></i></div><div class="ld-txt">Loading</div></div>`); root.appendChild(this.load);
    this.cur = null;
    window.addEventListener('keydown', (e) => {
      if (this.load.classList.contains('on')) return; const btns = [...this.layer.querySelectorAll('button:not([disabled])')]; if (!btns.length) return; const i = btns.indexOf(document.activeElement);
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      if (e.code === 'ArrowDown' || e.code === 'ArrowRight') { btns[(i + 1) % btns.length].focus(); e.preventDefault(); } else if (e.code === 'ArrowUp' || e.code === 'ArrowLeft') { btns[(i - 1 + btns.length) % btns.length].focus(); e.preventDefault(); }
    });
  }
  loading(on, text = 'Loading', frac = null) { this.load.classList.toggle('on', on); if (on) { this.load.querySelector('.ld-txt').textContent = text; if (frac !== null) this.load.querySelector('.ld-bar i').style.width = Math.round(frac * 100) + '%'; } }
  btn(label, fn, cls = '') { const b = h('button', 'btn ' + cls, label); b.addEventListener('click', () => { if (this.game.audio) this.game.audio.click(); fn(); }); return b; }
  choice(label, opts, get, set) {
    const row = h('div', 'opt-row'); row.appendChild(h('div', 'opt-lbl', label)); const g = h('div', 'opt-grp');
    for (const [val, txt] of opts) { const b = this.btn(txt, () => { set(val); for (const c of g.children) c.classList.toggle('sel', c === b); }, 'seg' + (get() === val ? ' sel' : '')); g.appendChild(b); }
    row.appendChild(g); return row;
  }
  slider(label, key) { const row = h('div', 'opt-row'); row.appendChild(h('div', 'opt-lbl', label)); const s = h('input'); s.type = 'range'; s.min = 0; s.max = 100; s.value = Math.round(this.game.settings[key] * 100); s.addEventListener('input', () => { this.game.settings[key] = s.value / 100; this.game.saveSettings(); }); row.appendChild(s); return row; }
  show(state) {
    const G = this.game, L = this.layer; L.innerHTML = ''; L.className = 'ui-layer s-' + state; this.cur = state; let first = null;
    if (state === 'menu') {
      const p = h('div', 'panel menu'); p.appendChild(h('div', 'logo', `<div class="l1">COSTA</div><div class="l2">DOURADA</div><div class="l3">COASTAL CIRCUIT · ${(G.T.length / 1000).toFixed(1)} KM · 4 SECTORS</div>`));
      p.appendChild(first = this.btn('RACE', () => G.goto('garage'), 'primary')); p.appendChild(this.btn('SETTINGS', () => this.openSettings('menu')));
      p.appendChild(h('div', 'keys', `<b>W / ↑</b>throttle<b>S / ↓</b>brake<b>A D / ← →</b>steer<br><b>SHIFT</b>nitro<b>C</b>camera<b>ESC</b>pause<span> · gamepad supported</span>`)); L.appendChild(p);
    } else if (state === 'garage') {
      const p = h('div', 'panel side'); p.appendChild(h('div', 'ttl', '<span>01</span>GARAGE'));
      const cars = h('div', 'cars');
      for (const id of ['gt', 'hatch']) {
        const c = this.btn('', () => { G.sel.car = id; G.setShowroom(); this.show('garage'); }, 'car' + (G.sel.car === id ? ' sel' : '')); const inf = CAR_INFO[id];
        c.innerHTML = `<div class="c-name">${CAR_SPECS[id].name}</div><div class="c-cls">${inf.cls}</div>` + Object.entries(inf.stats).map(([k, v]) => `<div class="stat"><span>${k}</span><i><b style="width:${v * 100}%"></b></i></div>`).join('') + `<div class="c-blurb">${inf.blurb}</div>`;
        cars.appendChild(c); if (G.sel.car === id) first = c;
      }
      p.appendChild(cars); p.appendChild(h('div', 'sub', 'LIVERY')); const lv = h('div', 'liveries');
      LIVERIES.forEach((l, i) => { const b = this.btn('', () => { G.sel.livery = i; G.setShowroom(); this.show('garage'); }, 'liv' + (G.sel.livery === i ? ' sel' : '')); b.title = l.name; b.innerHTML = `<i style="background:${hex(l.color)}"></i><i style="background:${hex(l.accent)}"></i>`; lv.appendChild(b); });
      p.appendChild(lv); p.appendChild(h('div', 'liv-name', `${LIVERIES[G.sel.livery].name} · #${LIVERIES[G.sel.livery].num}`));
      const nav = h('div', 'nav'); nav.appendChild(this.btn('BACK', () => G.goto('menu'))); nav.appendChild(this.btn('NEXT', () => G.goto('setup'), 'primary')); p.appendChild(nav); L.appendChild(p);
    } else if (state === 'setup') {
      const p = h('div', 'panel side'); p.appendChild(h('div', 'ttl', '<span>02</span>RACE SETUP'));
      p.appendChild(this.choice('LAPS', [[3, '3'], [6, '6']], () => G.sel.laps, v => G.sel.laps = v));
      p.appendChild(this.choice('DIFFICULTY', [['easy', 'EASY'], ['normal', 'NORMAL'], ['hard', 'HARD']], () => G.sel.difficulty, v => G.sel.difficulty = v));
      p.appendChild(this.choice('TIME OF DAY', [['golden', 'GOLDEN HOUR'], ['night', 'NIGHT']], () => G.sel.mode, v => G.sel.mode = v));
      p.appendChild(h('div', 'summary', `<div><span>CIRCUIT</span>Costa Dourada — ${(G.T.length / 1000).toFixed(2)} km</div><div><span>GRID</span>6 cars · you start P6</div><div><span>CAR</span>${CAR_SPECS[G.sel.car].name} · ${LIVERIES[G.sel.livery].name}</div>`));
      const nav = h('div', 'nav'); nav.appendChild(this.btn('BACK', () => G.goto('garage'))); nav.appendChild(first = this.btn('START RACE', () => G.startRace(), 'primary')); p.appendChild(nav); L.appendChild(p);
    } else if (state === 'intro') {
      L.appendChild(h('div', 'intro', `<div class="i1">COSTA DOURADA</div><div class="i2">${G.sel.laps} LAPS · ${G.sel.difficulty.toUpperCase()} · ${G.sel.mode === 'night' ? 'NIGHT' : 'GOLDEN HOUR'}</div><div class="i3">STARTING GRID — P6 OF 6</div>`));
    } else if (state === 'pause') {
      const p = h('div', 'panel center'); p.appendChild(h('div', 'ttl', 'PAUSED')); p.appendChild(first = this.btn('RESUME', () => G.togglePause(false), 'primary')); p.appendChild(this.btn('RESTART RACE', () => G.restart()));
      p.appendChild(this.btn('SETTINGS', () => this.openSettings('pause'))); p.appendChild(this.btn('QUIT TO MENU', () => G.quitToMenu())); L.appendChild(p);
    } else if (state === 'settings') {
      const p = h('div', 'panel center wide'); p.appendChild(h('div', 'ttl', 'SETTINGS'));
      p.appendChild(this.choice('GRAPHICS', [['high', 'HIGH'], ['low', 'LOW']], () => G.settings.quality, v => { G.settings.quality = v; G.saveSettings(); G.modeApplied = false; G.applyMode(G.gfx.mode || G.sel.mode, v); }));
      p.appendChild(this.slider('MASTER VOLUME', 'volMaster')); p.appendChild(this.slider('ENGINE', 'volEngine')); p.appendChild(this.slider('EFFECTS', 'volSfx')); p.appendChild(this.slider('AMBIENCE', 'volAmbience'));
      p.appendChild(first = this.btn('BACK', () => this.show(this.settingsBack), 'primary')); L.appendChild(p);
    } else if (state === 'results') {
      const R = G.race.results; const p = h('div', 'panel center wide results'); const me = R.find(r => r.isPlayer); p.appendChild(h('div', 'ttl', `RESULTS <em>P${me.pos} / 6</em>`));
      const tb = h('div', 'res-table'); tb.appendChild(h('div', 'res-row head', '<span>POS</span><span>DRIVER</span><span>CAR</span><span>BEST LAP</span><span>TOTAL</span>'));
      for (const r of R) tb.appendChild(h('div', 'res-row' + (r.isPlayer ? ' me' : ''), `<span>${r.pos}</span><span><i style="background:${hex(LIVERIES[r.livery].color)}"></i>${r.name}</span><span>${CAR_SPECS[r.model].name}</span><span>${fmtTime(r.best)}</span><span>${fmtTime(r.time, r.approx)}</span>`));
      p.appendChild(tb); p.appendChild(h('div', 'res-note', '≈ projected time for cars still on track when you crossed the line'));
      const nav = h('div', 'nav'); nav.appendChild(this.btn('MAIN MENU', () => G.quitToMenu())); nav.appendChild(this.btn('GARAGE', () => { G.clearRace(); G.goto('garage'); })); nav.appendChild(first = this.btn('RACE AGAIN', () => G.startRace(), 'primary')); p.appendChild(nav); L.appendChild(p);
    }
    if (first) setTimeout(() => first.focus(), 0);
  }
  openSettings(back) { this.settingsBack = back; this.show('settings'); }
}
