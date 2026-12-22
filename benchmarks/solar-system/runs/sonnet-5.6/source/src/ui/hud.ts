// The few controls of observation mode: overview, scale switch, the bottom bar
// and the card of the selected body.

import { ICONS } from './icons';
import { lang, t, rateLabel, type Key } from './i18n';
import { RATES } from '../world/clock';
import type { Body } from '../world/world';

export interface HudActions {
  overview(): void;
  setScale(proportional: boolean): void;
  togglePlay(): void;
  setRate(rate: number): void;
  enterSandbox(): void;
  leaveSandbox(): void;
  restartSandbox(): void;
  clearSandbox(): void;
}

export interface HudState {
  paused: boolean;
  /** Rate shown in the speed control: the pick, or the automatic rate. */
  rate: number;
  /** Rate actually achieved, when it differs from the requested one. */
  achieved: number | null;
  atOverview: boolean;
  proportional: boolean;
  /** Enough of the last seconds is kept to watch them again. */
  replayReady: boolean;
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export class Hud {
  private last: Partial<HudState> = {};
  private slider = $<HTMLInputElement>('speed');
  private card = $('card');
  private cardBody: Body | null = null;

  constructor(actions: HudActions) {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
    for (const el of document.querySelectorAll<HTMLElement>('[data-t]')) el.textContent = t(el.dataset.t as Key);
    for (const el of document.querySelectorAll<HTMLElement>('[data-tip]')) {
      el.dataset.tooltip = t(el.dataset.tip as Key);
      // a visible name stays the accessible name; the tip only describes it
      el.setAttribute(el.textContent?.trim() ? 'aria-description' : 'aria-label', t(el.dataset.tip as Key));
    }
    for (const el of document.querySelectorAll<HTMLElement>('[data-label]')) el.setAttribute('aria-label', t(el.dataset.label as Key));
    for (const el of document.querySelectorAll<HTMLElement>('[data-icon]')) el.insertAdjacentHTML('afterbegin', ICONS[el.dataset.icon as keyof typeof ICONS]);

    $('back').addEventListener('click', () => actions.overview());
    $('scale-explore').addEventListener('click', () => actions.setScale(false));
    $('scale-true').addEventListener('click', () => actions.setScale(true));
    $('play').addEventListener('click', () => actions.togglePlay());
    $('enter').addEventListener('click', () => actions.enterSandbox());
    $('leave').addEventListener('click', () => actions.leaveSandbox());
    $('restart').addEventListener('click', () => actions.restartSandbox());
    $('clear').addEventListener('click', () => actions.clearSandbox());
    this.slider.max = String(RATES.length - 1);
    this.slider.addEventListener('input', () => actions.setRate(RATES[Number(this.slider.value)]));
    // keys belong to the scene, so controls give focus back after a click
    document.addEventListener('pointerup', (e) => {
      const b = (e.target as HTMLElement).closest('button, input');
      if (b) setTimeout(() => (b as HTMLElement).blur(), 0);
    });
  }

  setSandbox(on: boolean): void {
    document.body.classList.toggle('sandbox', on);
    $('session').hidden = !on;
    $('enter').hidden = on;
    $('replay').hidden = $('scenarios').hidden = !on;
  }

  update(s: HudState): void {
    const l = this.last;
    if (s.paused !== l.paused) {
      const play = $('play');
      play.innerHTML = s.paused ? ICONS.play : ICONS.pause;
      play.dataset.tooltip = t(s.paused ? 'play' : 'pause');
      play.setAttribute('aria-label', play.dataset.tooltip);
      $('bar').classList.toggle('paused', s.paused);
    }
    const label = s.paused ? t('paused') : s.achieved !== null ? rateLabel(s.achieved) : rateLabel(s.rate);
    const rateEl = $('rate');
    if (rateEl.textContent !== label) rateEl.textContent = label;
    rateEl.classList.toggle('slowed', !s.paused && s.achieved !== null);
    let index = 0;
    for (let i = 1; i < RATES.length; i++) if (Math.abs(Math.log(RATES[i] / s.rate)) < Math.abs(Math.log(RATES[index] / s.rate))) index = i;
    if (document.activeElement !== this.slider) this.slider.value = String(index);
    this.slider.style.setProperty('--fill', `${(Number(this.slider.value) / (RATES.length - 1)) * 100}%`);
    if (s.replayReady !== l.replayReady) {
      const b = $<HTMLButtonElement>('replay');
      b.disabled = !s.replayReady;
      b.dataset.tooltip = t(s.replayReady ? 'replayTip' : 'replayEmptyTip');
      b.setAttribute('aria-description', b.dataset.tooltip);
    }
    if (s.atOverview !== l.atOverview) ($('back') as HTMLButtonElement).disabled = s.atOverview;
    if (s.proportional !== l.proportional) {
      $('scale-explore').setAttribute('aria-pressed', String(!s.proportional));
      $('scale-true').setAttribute('aria-pressed', String(s.proportional));
    }
    this.last = { ...s };
  }

  showCard(body: Body | null): void {
    if (body === this.cardBody) return;
    this.cardBody = body;
    if (!body) {
      this.card.classList.remove('open');
      return;
    }
    const d = body.def;
    this.card.querySelector('h2')!.textContent = d.name[lang];
    this.card.querySelector('p')!.textContent = d.blurb[lang];
    const list = this.card.querySelector('dl')!;
    list.replaceChildren(
      ...d.facts[lang].flatMap(([k, v]) => {
        const dt = document.createElement('dt');
        dt.textContent = k;
        const dd = document.createElement('dd');
        dd.textContent = v;
        const row = document.createElement('div');
        row.append(dt, dd);
        return [row];
      }),
    );
    // restart the entrance so switching bodies reads as a change
    this.card.classList.remove('open');
    void this.card.offsetWidth;
    this.card.classList.add('open');
  }
}
