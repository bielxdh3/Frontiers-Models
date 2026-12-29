import type { CarSpec, Difficulty, GameSettings, LiverySpec, QualityPreset, ScreenState, TimeOfDay } from '../types';
import type { CarState } from '../car/physics';
import type { Track } from '../world/track';
import { CAR_SPECS, LIVERIES } from '../car/specs';

export interface HudCallbacks {
  onStartRace(): void;
  onOpenGarage(): void;
  onOpenSetup(): void;
  onBackToMenu(): void;
  onResume(): void;
  onRestart(): void;
  onUpdateSettings(partial: Partial<GameSettings>): void;
  onToggleCamera(): void;
}

export interface RaceStanding {
  id: string;
  name: string;
  number: string;
  color: string;
  isPlayer: boolean;
  finished: boolean;
  finishTime: number;
  projected: boolean;
  position: number;
}

function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '--:--.---';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec - Math.floor(sec)) * 1000);
  return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export class GameUI {
  private readonly root: HTMLElement;
  private minimapPath = '';
  private minimapBounds = { minX: 0, maxX: 1, minZ: 0, maxZ: 1 };
  private hudEl: HTMLElement | null = null;
  private currentScreen: ScreenState = 'loading';
  private hideHud = false;

  constructor(container: HTMLElement, private readonly cb: HudCallbacks) {
    this.root = container;
  }

  initMinimap(track: Track): void {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const f of track.frames) {
      if (f.position.x < minX) minX = f.position.x;
      if (f.position.x > maxX) maxX = f.position.x;
      if (f.position.z < minZ) minZ = f.position.z;
      if (f.position.z > maxZ) maxZ = f.position.z;
    }
    const pad = 45;
    minX -= pad; maxX += pad; minZ -= pad; maxZ += pad;
    this.minimapBounds = { minX, maxX, minZ, maxZ };
    const mapX = (x: number) => ((x - minX) / (maxX - minX)) * 160 + 10;
    const mapY = (z: number) => ((z - minZ) / (maxZ - minZ)) * 160 + 10;
    const pts: string[] = [];
    for (let i = 0; i < track.frameCount; i += 6) {
      const p = track.frames[i].position;
      pts.push(`${i === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(1)},${mapY(p.z).toFixed(1)}`);
    }
    pts.push('Z');
    this.minimapPath = pts.join(' ');
  }

  setHudHidden(hidden: boolean): void {
    this.hideHud = hidden;
    if (this.hudEl) this.hudEl.style.display = hidden ? 'none' : '';
  }

  renderLoading(pct: number, label: string): void {
    this.currentScreen = 'loading';
    this.root.innerHTML = `
      <div class="screen-loading">
        <div class="brand-wordmark">
          <div class="brand-kicker">MEDITERRANEAN GRAND CIRCUIT</div>
          <h1>COSTA AURELIA</h1>
        </div>
        <div class="load-track">
          <div class="load-fill" style="width:${pct}%"></div>
        </div>
        <div class="load-meta">${pct}% · ${label}</div>
      </div>`;
  }

  renderScreen(
    screen: ScreenState,
    settings: GameSettings,
    standings?: RaceStanding[],
    countdownText?: string
  ): void {
    this.currentScreen = screen;
    this.hudEl = null;

    if (screen === 'menu') {
      this.root.innerHTML = `
        <div class="screen-menu">
          <div class="menu-scrim"></div>
          <div class="menu-content">
            <div class="brand-kicker">MEDITERRANEAN GRAND CIRCUIT</div>
            <h1 class="menu-title">COSTA<br/>AURELIA</h1>
            <div class="menu-actions">
              <button class="btn-primary" id="btn-race">RACE</button>
              <button class="btn-ghost" id="btn-garage">GARAGE</button>
              <button class="btn-ghost" id="btn-setup">RACE SETUP</button>
            </div>
            <div class="menu-chips">
              <span>${CAR_SPECS[settings.carId].name}</span>
              <span>${settings.timeOfDay === 'night' ? 'NIGHT' : 'GOLDEN HOUR'}</span>
              <span>${settings.laps} LAPS · ${settings.difficulty.toUpperCase()}</span>
            </div>
          </div>
          <div class="menu-hint">WASD / ARROWS · SHIFT NITRO · C CAMERA · ESC PAUSE</div>
        </div>`;
      this.bind('#btn-race', () => this.cb.onStartRace());
      this.bind('#btn-garage', () => this.cb.onOpenGarage());
      this.bind('#btn-setup', () => this.cb.onOpenSetup());
      return;
    }

    if (screen === 'garage') {
      const car = CAR_SPECS[settings.carId];
      const liv = LIVERIES[settings.liveryIndex];
      this.root.innerHTML = `
        <div class="screen-garage">
          <div class="panel-top">
            <button class="btn-inline" id="btn-back">← MENU</button>
            <div class="panel-title">GARAGE</div>
            <button class="btn-inline accent" id="btn-tod">${settings.timeOfDay === 'night' ? 'NIGHT' : 'GOLDEN HOUR'}</button>
          </div>
          <div class="garage-card">
            <div class="car-tabs">
              ${Object.values(CAR_SPECS).map(c => `<button class="chip ${c.id === settings.carId ? 'active' : ''}" data-car="${c.id}">${c.name}</button>`).join('')}
            </div>
            <h2 class="car-name">${car.name}</h2>
            <div class="car-sub">${car.subtitle}</div>
            <div class="stat-list">
              <div class="stat-row"><span>TOP SPEED</span><div class="stat-bar"><i style="width:${car.statSpeed}%"></i></div></div>
              <div class="stat-row"><span>ACCEL</span><div class="stat-bar"><i style="width:${car.statAccel}%"></i></div></div>
              <div class="stat-row"><span>HANDLING</span><div class="stat-bar"><i style="width:${car.statHandling}%"></i></div></div>
            </div>
            <div class="livery-label">LIVERY · ${liv.name.toUpperCase()} #${liv.number}</div>
            <div class="swatch-row">
              ${LIVERIES.map((l, idx) => `<button class="swatch ${idx === settings.liveryIndex ? 'active' : ''}" data-liv="${idx}" style="background:${l.primary};border-color:${l.accent}" title="${l.name}"></button>`).join('')}
            </div>
            <button class="btn-primary wide" id="btn-go-setup">CONTINUE TO SETUP</button>
          </div>
        </div>`;
      this.bind('#btn-back', () => this.cb.onBackToMenu());
      this.bind('#btn-tod', () => this.cb.onUpdateSettings({ timeOfDay: settings.timeOfDay === 'golden_hour' ? 'night' : 'golden_hour' }));
      this.bind('#btn-go-setup', () => this.cb.onOpenSetup());
      this.root.querySelectorAll('[data-car]').forEach(el => {
        el.addEventListener('click', () => this.cb.onUpdateSettings({ carId: el.getAttribute('data-car') as CarSpec['id'] }));
      });
      this.root.querySelectorAll('[data-liv]').forEach(el => {
        el.addEventListener('click', () => this.cb.onUpdateSettings({ liveryIndex: Number(el.getAttribute('data-liv')) }));
      });
      return;
    }

    if (screen === 'setup') {
      this.root.innerHTML = `
        <div class="screen-setup">
          <div class="panel-top">
            <button class="btn-inline" id="btn-back">← MENU</button>
            <div class="panel-title">RACE SETUP</div>
            <button class="btn-inline" id="btn-garage">GARAGE</button>
          </div>
          <div class="setup-card">
            <div class="setup-group">
              <label>LAPS</label>
              <div class="seg-row">
                <button class="seg ${settings.laps === 3 ? 'active' : ''}" data-laps="3">3 LAPS</button>
                <button class="seg ${settings.laps === 6 ? 'active' : ''}" data-laps="6">6 LAPS</button>
              </div>
            </div>
            <div class="setup-group">
              <label>DIFFICULTY</label>
              <div class="seg-row">
                ${(['easy', 'normal', 'hard'] as Difficulty[]).map(d => `<button class="seg ${settings.difficulty === d ? 'active' : ''}" data-diff="${d}">${d.toUpperCase()}</button>`).join('')}
              </div>
            </div>
            <div class="setup-group">
              <label>TIME OF DAY</label>
              <div class="seg-row">
                <button class="seg ${settings.timeOfDay === 'golden_hour' ? 'active' : ''}" data-tod="golden_hour">GOLDEN HOUR</button>
                <button class="seg ${settings.timeOfDay === 'night' ? 'active' : ''}" data-tod="night">NIGHT</button>
              </div>
            </div>
            <div class="setup-group">
              <label>GRAPHICS QUALITY</label>
              <div class="seg-row">
                <button class="seg ${settings.quality === 'high' ? 'active' : ''}" data-q="high">HIGH</button>
                <button class="seg ${settings.quality === 'low' ? 'active' : ''}" data-q="low">LOW</button>
              </div>
            </div>
            <button class="btn-primary wide" id="btn-start">START RACE</button>
          </div>
        </div>`;
      this.bind('#btn-back', () => this.cb.onBackToMenu());
      this.bind('#btn-garage', () => this.cb.onOpenGarage());
      this.bind('#btn-start', () => this.cb.onStartRace());
      this.root.querySelectorAll('[data-laps]').forEach(el => el.addEventListener('click', () => this.cb.onUpdateSettings({ laps: Number(el.getAttribute('data-laps')) as 3 | 6 })));
      this.root.querySelectorAll('[data-diff]').forEach(el => el.addEventListener('click', () => this.cb.onUpdateSettings({ difficulty: el.getAttribute('data-diff') as Difficulty })));
      this.root.querySelectorAll('[data-tod]').forEach(el => el.addEventListener('click', () => this.cb.onUpdateSettings({ timeOfDay: el.getAttribute('data-tod') as TimeOfDay })));
      this.root.querySelectorAll('[data-q]').forEach(el => el.addEventListener('click', () => this.cb.onUpdateSettings({ quality: el.getAttribute('data-q') as QualityPreset })));
      return;
    }

    if (screen === 'paused') {
      this.root.innerHTML = `
        <div class="screen-modal">
          <div class="modal-card">
            <h2>PAUSED</h2>
            <div class="vol-row"><span>MASTER</span><input id="vol-master" type="range" min="0" max="1" step="0.05" value="${settings.masterVol}" /></div>
            <div class="vol-row"><span>SFX</span><input id="vol-sfx" type="range" min="0" max="1" step="0.05" value="${settings.sfxVol}" /></div>
            <div class="vol-row"><span>MUSIC</span><input id="vol-music" type="range" min="0" max="1" step="0.05" value="${settings.musicVol}" /></div>
            <div class="seg-row">
              <button class="seg ${settings.quality === 'high' ? 'active' : ''}" data-q="high">HIGH</button>
              <button class="seg ${settings.quality === 'low' ? 'active' : ''}" data-q="low">LOW</button>
            </div>
            <div class="controls-strip">W/S/A/D or Arrows · Shift Nitro · C Camera · Esc Pause</div>
            <button class="btn-primary wide" id="btn-resume">RESUME</button>
            <button class="btn-ghost wide" id="btn-restart">RESTART</button>
            <button class="btn-ghost wide" id="btn-menu">MAIN MENU</button>
          </div>
        </div>`;
      this.bind('#btn-resume', () => this.cb.onResume());
      this.bind('#btn-restart', () => this.cb.onRestart());
      this.bind('#btn-menu', () => this.cb.onBackToMenu());
      this.root.querySelector('#vol-master')?.addEventListener('input', e => this.cb.onUpdateSettings({ masterVol: Number((e.target as HTMLInputElement).value) }));
      this.root.querySelector('#vol-sfx')?.addEventListener('input', e => this.cb.onUpdateSettings({ sfxVol: Number((e.target as HTMLInputElement).value) }));
      this.root.querySelector('#vol-music')?.addEventListener('input', e => this.cb.onUpdateSettings({ musicVol: Number((e.target as HTMLInputElement).value) }));
      this.root.querySelectorAll('[data-q]').forEach(el => el.addEventListener('click', () => this.cb.onUpdateSettings({ quality: el.getAttribute('data-q') as QualityPreset })));
      return;
    }

    if (screen === 'results' && standings) {
      this.root.innerHTML = `
        <div class="screen-modal">
          <div class="modal-card results-card">
            <div class="brand-kicker">RACE COMPLETE</div>
            <h2>P${standings.find(s => s.isPlayer)?.position ?? 1} FINISH</h2>
            <table class="results-table">
              <thead><tr><th>POS</th><th>CAR</th><th>#</th><th>TIME</th></tr></thead>
              <tbody>
                ${standings.map(s => `
                  <tr class="${s.isPlayer ? 'me' : ''}">
                    <td>${s.position}</td>
                    <td><i class="dot" style="background:${s.color}"></i>${s.name}</td>
                    <td>${s.number}</td>
                    <td>${s.projected ? '≈ ' : ''}${fmtTime(s.finishTime)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
            <div class="seg-row">
              <button class="btn-primary wide" id="btn-again">RACE AGAIN</button>
              <button class="btn-ghost wide" id="btn-menu">MAIN MENU</button>
            </div>
          </div>
        </div>`;
      this.bind('#btn-again', () => this.cb.onRestart());
      this.bind('#btn-menu', () => this.cb.onBackToMenu());
      return;
    }

    // Active Racing / Grid Intro / Countdown HUD
    this.root.innerHTML = `
      <div class="hud-layer" style="${this.hideHud ? 'display:none' : ''}">
        <div class="hud-top-left">
          <div class="hud-pos"><small>POS</small><strong id="h-pos">1</strong><span>/6</span></div>
          <div class="hud-lap"><small>LAP</small><strong id="h-lap">1</strong><span>/${settings.laps}</span></div>
        </div>
        <div class="hud-top-right">
          <div class="hud-timers">
            <div><small>CUR</small><span id="h-cur">0:00.000</span></div>
            <div><small>BEST</small><span id="h-best">--:--.---</span></div>
          </div>
        </div>
        <div class="hud-zone" id="h-zone">WATERFRONT</div>
        ${screen === 'countdown' || countdownText ? `<div class="hud-countdown" id="h-cd">${countdownText ?? ''}</div>` : ''}
        <div class="hud-bottom-left">
          <svg class="hud-minimap" viewBox="0 0 180 180" id="h-map">
            <path d="${this.minimapPath}" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="5.5" stroke-linejoin="round"/>
            <path d="${this.minimapPath}" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="2.2" stroke-linejoin="round"/>
            <g id="h-map-dots"></g>
          </svg>
        </div>
        <div class="hud-bottom-right">
          <div class="tacho-wrap">
            <svg class="tacho-svg" viewBox="0 0 220 130">
              <path d="M 20 112 A 90 90 0 1 1 200 112" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="11" stroke-linecap="round"/>
              <path id="h-rpm-arc" d="M 20 112 A 90 90 0 1 1 200 112" fill="none" stroke="url(#rpmGrad)" stroke-width="11" stroke-linecap="round" stroke-dasharray="405" stroke-dashoffset="300"/>
              <defs>
                <linearGradient id="rpmGrad" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0%" stop-color="#38bdf8"/>
                  <stop offset="68%" stop-color="#f59e0b"/>
                  <stop offset="100%" stop-color="#ef4444"/>
                </linearGradient>
              </defs>
            </svg>
            <div class="tacho-center">
              <div class="tacho-gear" id="h-gear">1</div>
              <div class="tacho-speed"><span id="h-spd">0</span><small>KM/H</small></div>
            </div>
          </div>
          <div class="nitro-meter">
            <span class="nitro-lbl">N2O</span>
            <div class="nitro-track"><div class="nitro-fill" id="h-nitro" style="width:100%"></div></div>
          </div>
        </div>
      </div>`;
    this.hudEl = this.root.querySelector('.hud-layer');
  }

  updateHud(
    player: CarState,
    allCars: CarState[],
    position: number,
    lapsTotal: number,
    curLapTime: number,
    bestLapTime: number,
    zoneLabel: string,
    countdownText?: string
  ): void {
    if (!this.hudEl || this.hideHud) return;
    const set = (id: string, val: string) => {
      const el = this.hudEl!.querySelector(id);
      if (el) el.textContent = val;
    };
    set('#h-pos', String(position));
    set('#h-lap', String(Math.min(lapsTotal, player.lap)));
    set('#h-cur', fmtTime(curLapTime));
    set('#h-best', bestLapTime > 0 ? fmtTime(bestLapTime) : '--:--.---');
    set('#h-zone', zoneLabel.toUpperCase());
    set('#h-spd', String(Math.round(player.speedKmh)));
    set('#h-gear', player.gear === 0 ? 'R' : String(player.gear));
    if (countdownText !== undefined) set('#h-cd', countdownText);

    const rpmFrac = Math.max(0, Math.min(1, player.rpm / player.spec.redlineRpm));
    const arc = this.hudEl.querySelector('#h-rpm-arc');
    if (arc) arc.setAttribute('stroke-dashoffset', String((1 - rpmFrac) * 405));

    const nf = this.hudEl.querySelector('#h-nitro') as HTMLElement | null;
    if (nf) {
      nf.style.width = `${Math.round(player.nitro)}%`;
      nf.classList.toggle('active', player.nitroActive);
    }

    // Minimap dots
    const dotsG = this.hudEl.querySelector('#h-map-dots');
    if (dotsG) {
      const { minX, maxX, minZ, maxZ } = this.minimapBounds;
      const mx = (x: number) => ((x - minX) / (maxX - minX)) * 160 + 10;
      const my = (z: number) => ((z - minZ) / (maxZ - minZ)) * 160 + 10;
      dotsG.innerHTML = allCars
        .map(c => `<circle cx="${mx(c.position.x).toFixed(1)}" cy="${my(c.position.z).toFixed(1)}" r="${c.isPlayer ? 5.6 : 3.8}" fill="${c.isPlayer ? '#f59e0b' : '#ffffff'}" stroke="${c.isPlayer ? '#0f172a' : 'none'}" stroke-width="1.5"/>`)
        .join('');
    }
  }

  private bind(sel: string, fn: () => void): void {
    this.root.querySelector(sel)?.addEventListener('click', fn);
  }

  getScreen(): ScreenState {
    return this.currentScreen;
  }
}
