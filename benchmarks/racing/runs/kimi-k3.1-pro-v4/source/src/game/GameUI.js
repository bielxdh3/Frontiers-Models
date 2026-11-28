import { clamp, formatTime } from '../core/math.js';

const button = (action, label, className = '') => `<button class="ui-button ${className}" data-action="${action}">${label}</button>`;
const choices = (key, values, current) => values.map(([value, label]) => `<button data-set="${key}" data-value="${value}" class="choice ${String(current) === String(value) ? 'selected' : ''}">${label}</button>`).join('');

export class GameUI {
  constructor(root, { onAction = () => {}, onSetting = () => {}, onVolume = () => {} }) {
    this.root = root; this.onAction = onAction; this.onSetting = onSetting; this.onVolume = onVolume;
    this.config = { carType: 'GT', livery: 0, laps: 3, difficulty: 'Normal', lighting: 'Golden Hour', quality: 'High' };
    this.currentScreen = 'menu'; this.lastResults = null; this.markers = [];
    const liveries = ['Corsa', 'Azzurra', 'Ivory', 'Graphite', 'Verde', 'Viola'];
    this.element = document.createElement('div'); this.element.className = 'game-ui'; this.element.innerHTML = `
      <section class="screen menu-screen" data-screen="menu">
        <div class="brand"><span>COSTA</span><strong>AZZURRA</strong><small>GRAND TOURING · 2026</small></div>
        <div class="menu-actions">${button('garage', 'RACE WEEKEND', 'primary')}${button('settings', 'SETTINGS')}</div>
        <div class="menu-foot"><span>3.019 KM COASTAL CIRCUIT</span><span>GOLDEN HOUR / NIGHT</span></div>
      </section>
      <section class="screen panel-screen hidden" data-screen="garage">
        <div class="eyebrow">01 / YOUR MACHINE</div><h1>GARAGE</h1>
        <div class="choice-row car-choice">${choices('carType', [['GT', 'AURELIA GT'], ['Roadster', 'VENTO R']], 'GT')}</div>
        <div class="spec-line"><span>REAR-WHEEL DRIVE</span><span>6-SPEED</span><span>MINI-NITRO</span></div>
        <div class="eyebrow">LIVERY</div><div class="choice-row livery-choice">${liveries.map((name, i) => `<button data-set="livery" data-value="${i}" class="livery livery-${i} ${i === 0 ? 'selected' : ''}" aria-label="${name}"><i></i><span>0${i + 1}</span></button>`).join('')}</div>
        <div class="screen-actions">${button('menu', 'BACK')}${button('setup', 'RACE SETUP', 'primary')}</div>
      </section>
      <section class="screen panel-screen setup-screen hidden" data-screen="setup">
        <div class="eyebrow">02 / RACE CONTROL</div><h1>SET UP</h1>
        <div class="setup-grid">
          <label>LAPS</label><div class="choice-row">${choices('laps', [[3, '3 LAPS'], [6, '6 LAPS']], 3)}</div>
          <label>DIFFICULTY</label><div class="choice-row">${choices('difficulty', ['Easy', 'Normal', 'Hard'].map(x => [x, x.toUpperCase()]), 'Normal')}</div>
          <label>TIME OF DAY</label><div class="choice-row">${choices('lighting', [['Golden Hour', 'GOLDEN HOUR'], ['Night', 'NIGHT']], 'Golden Hour')}</div>
          <label>RENDERING</label><div class="choice-row">${choices('quality', ['High', 'Low'].map(x => [x, x.toUpperCase()]), 'High')}</div>
        </div>
        <div class="screen-actions">${button('garage', 'BACK')}${button('start', 'START RACE', 'primary')}</div>
      </section>
      <section class="screen panel-screen hidden" data-screen="settings">
        <div class="eyebrow">SYSTEM / SETTINGS</div><h1>SETTINGS</h1>
        ${this.settingsMarkup()}<div class="screen-actions">${button('menu', 'BACK', 'primary')}</div>
      </section>
      <div class="hud hidden" data-screen="hud">
        <div class="hud-position"><span>POSITION</span><strong data-ref="position">1<small>/6</small></strong><em data-ref="lap">LAP 1/3</em></div>
        <div class="hud-times"><div><span>CURRENT</span><b data-ref="current">0:00.000</b></div><div><span>BEST LAP</span><b data-ref="best">--:--.---</b></div></div>
        <div class="minimap-shell"><span>COSTA AZZURRA</span><svg class="minimap" viewBox="0 0 200 160"><path class="map-shadow" data-ref="map-shadow"/><path class="map-line" data-ref="map-line"/><g data-ref="markers"></g></svg><small>LIVE TRACK</small></div>
        <div class="nitro-shell"><svg viewBox="0 0 180 130"><path class="nitro-track" d="M25 110 A65 65 0 0 1 155 110"/><path class="nitro-fill" data-ref="nitro-arc" d="M25 110 A65 65 0 0 1 155 110"/></svg><div><span>MINI</span><strong>NITRO</strong><em data-ref="nitro-value">100%</em></div></div>
        <div class="tach-shell"><svg viewBox="0 0 240 180"><path class="tach-track" d="M30 145 A90 90 0 0 1 210 145"/><path class="tach-fill" data-ref="tach-arc" d="M30 145 A90 90 0 0 1 210 145"/><g class="tach-needle" data-ref="needle"><path d="M116 145 L120 58 L124 145 Z"/><circle cx="120" cy="145" r="9"/></g></svg><div class="speed"><strong data-ref="speed">000</strong><span>KM/H</span></div><div class="gear"><span>GEAR</span><b data-ref="gear">1</b></div><div class="rpm-label">RPM × 1000</div></div>
      </div>
      <div class="countdown hidden" data-ref="countdown"></div><div class="grid-caption hidden" data-ref="grid">FORMATION GRID <span>·</span> 5.0</div>
      <section class="overlay hidden" data-screen="pause"><div class="overlay-card"><div class="eyebrow">RACE CONTROL</div><h1>PAUSED</h1>${button('resume', 'RESUME', 'primary')}${button('restart', 'RESTART RACE')}${button('menu', 'MAIN MENU')}${this.settingsMarkup()}<div class="controls">W / RT THROTTLE · S / LT BRAKE · A D / STICK STEER<br>SHIFT / A NITRO · C / Y CAMERA · ESC / START PAUSE</div></div></section>
      <section class="overlay hidden" data-screen="results"><div class="overlay-card results-card"><div class="eyebrow">OFFICIAL CLASSIFICATION</div><h1>RACE COMPLETE</h1><div data-ref="results"></div><div class="screen-actions">${button('menu', 'MAIN MENU')}${button('restart', 'RACE AGAIN', 'primary')}</div></div></section>
      <div class="audio-note" data-ref="audio-note">CLICK TO ENABLE AUDIO</div>`;
    root.appendChild(this.element);
    this.element.addEventListener('click', event => {
      const target = event.target.closest('button'); if (!target) return;
      if (target.dataset.set) {
        let value = target.dataset.value;
        if (['livery', 'laps'].includes(target.dataset.set)) value = Number(value);
        this.config[target.dataset.set] = value; this.select(target.dataset.set, value); this.onSetting(target.dataset.set, value, this.config);
      } else if (target.dataset.action) this.onAction(target.dataset.action, this.config);
    });
    this.element.addEventListener('input', event => { if (event.target.dataset.volume) this.onVolume(event.target.dataset.volume, Number(event.target.value)); });
  }

  settingsMarkup() {
    return `<div class="settings-row"><label>RENDER QUALITY</label><div class="choice-row">${choices('quality', ['High', 'Low'].map(x => [x, x.toUpperCase()]), this?.config?.quality || 'High')}</div></div>
      <div class="volume-row"><label>MASTER</label><input data-volume="master" type="range" min="0" max="1" step="0.01" value="0.8"></div>
      <div class="volume-row"><label>SFX</label><input data-volume="sfx" type="range" min="0" max="1" step="0.01" value="0.8"></div>
      <div class="volume-row"><label>MUSIC</label><input data-volume="music" type="range" min="0" max="1" step="0.01" value="0.35"></div>`;
  }

  select(key, value) {
    this.element.querySelectorAll(`[data-set="${key}"]`).forEach(element => element.classList.toggle('selected', element.dataset.value === String(value)));
    if (key === 'quality') this.config.quality = value;
  }
  ref(name) { return this.element.querySelector(`[data-ref="${name}"]`); }
  setScreen(name) {
    this.currentScreen = name;
    this.element.querySelectorAll('[data-screen]').forEach(element => {
      const show = element.dataset.screen === name || (element.dataset.screen === 'hud' && ['grid', 'countdown', 'racing', 'pause'].includes(name));
      element.classList.toggle('hidden', !show);
    });
    this.element.classList.toggle('night-ui', this.config.lighting === 'Night');
    this.ref('audio-note').classList.add('hidden');
  }
  showCountdown(value) {
    const element = this.ref('countdown'); element.textContent = value > 0 ? value : 'GO'; element.classList.remove('hidden');
    element.classList.remove('pulse'); void element.offsetWidth; element.classList.add('pulse');
  }
  hideCountdown() { this.ref('countdown').classList.add('hidden'); }

  initializeMap(track) {
    this.track = track;
    const xs = track.samples.map(sample => sample.position.x), zs = track.samples.map(sample => sample.position.z);
    this.mapBounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    const points = track.samples.filter((_, i) => i % 8 === 0).map(sample => { const [x, y] = this.mapPoint(sample.position); return `${x.toFixed(1)},${y.toFixed(1)}`; });
    const path = `M${points.join(' L')} Z`;
    this.ref('map-shadow').setAttribute('d', path); this.ref('map-line').setAttribute('d', path);
    const colors = ['#ffcf87', '#68d4ef', '#ef766b', '#a8e083', '#d7a0e8', '#f2f0e8'];
    this.markers = colors.map((color, i) => {
      const marker = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); marker.setAttribute('r', i === 0 ? '4.2' : '3'); marker.setAttribute('fill', color); marker.classList.add('map-car');
      this.ref('markers').appendChild(marker); return marker;
    });
    this.ref('tach-arc').style.strokeDasharray = '282.75'; this.ref('nitro-arc').style.strokeDasharray = '204.21';
  }
  mapPoint(position) {
    const b = this.mapBounds, x = 12 + (position.x - b.minX) / (b.maxX - b.minX) * 176, y = 148 - (position.z - b.minZ) / (b.maxZ - b.minZ) * 132;
    return [x, y];
  }

  update(session, player, cars) {
    if (this.track && ['grid', 'countdown', 'racing', 'pause'].includes(session.state)) {
      const position = session.standings.find(entry => entry.car === player)?.position || 1;
      this.ref('position').innerHTML = `${position}<small>/6</small>`;
      this.ref('lap').textContent = `LAP ${Math.min(session.config?.laps || 3, player.completedLaps + 1)}/${session.config?.laps || 3}`;
      this.ref('current').textContent = formatTime(player.currentLapTime);
      this.ref('best').textContent = formatTime(player.bestLap);
      this.ref('speed').textContent = String(Math.round(player.speedKmh)).padStart(3, '0'); this.ref('gear').textContent = player.gear;
      const rpm = clamp((player.rpm - 800) / 7200, 0, 1);
      this.ref('needle').setAttribute('transform', `rotate(${-90 + rpm * 180} 120 145)`);
      this.ref('tach-arc').style.strokeDashoffset = String(282.75 * (1 - rpm));
      this.ref('nitro-arc').style.strokeDashoffset = String(204.21 * (1 - player.nitro)); this.ref('nitro-value').textContent = `${Math.round(player.nitro * 100)}%`;
      cars.forEach((car, i) => { const [x, y] = this.mapPoint(car.position); this.markers[i]?.setAttribute('cx', x); this.markers[i]?.setAttribute('cy', y); });
      this.ref('grid').classList.toggle('hidden', session.state !== 'grid');
      if (session.state === 'grid') this.ref('grid').innerHTML = `FORMATION GRID <span>·</span> ${Math.max(0, session.gridRemaining).toFixed(1)}`;
    }
    if (session.state === 'results' && this.lastResults !== session.results) {
      this.lastResults = session.results;
      this.ref('results').innerHTML = `<div class="result-header"><span>POS</span><span>DRIVER</span><span>TIME</span></div>${session.results.map(result => `<div class="result-row ${result.id === 'player' ? 'player-result' : ''}"><b>${result.position}</b><span>${result.id === 'player' ? 'YOU' : result.id.toUpperCase()}</span><strong>${result.displayTime}</strong></div>`).join('')}`;
      this.setScreen('results');
    }
  }
}
