// The Scenarios list above the time strip: twelve cards, one click each.

import { SCENARIOS, type Scenario } from '../sandbox/scenarios';
import { lang, t } from './i18n';

const glyph = (body: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

/** A small drawing of each situation. */
const GLYPHS: Record<string, string> = {
  slow: glyph('<circle cx="9" cy="13.5" r="5.5"/><circle cx="17" cy="8.5" r="3.6"/>'),
  grazing: glyph('<circle cx="10" cy="15" r="5.5"/><path d="M3 5.5h15"/><path d="m15.5 2.5 3.5 3-3.5 3"/>'),
  fast: glyph('<circle cx="12" cy="12" r="4"/><path d="M2 12h4M18 12h4M3.8 9.4 6.4 12l-2.6 2.6M20.2 9.4 17.6 12l2.6 2.6"/>'),
  'moon-birth': glyph('<circle cx="9.5" cy="14" r="5.5"/><circle cx="18.5" cy="5.5" r="2.2"/><path d="M13.5 5.2h.01M17 11h.01M18.5 14.5h.01M16.6 17.8h.01M20.6 9.4h.01"/>'),
  'black-hole': glyph('<circle cx="14" cy="13" r="3" fill="currentColor"/><ellipse cx="14" cy="13" rx="8" ry="3" transform="rotate(-20 14 13)"/><path d="M2.5 4.5c3.4.4 6 1.8 7.6 4.6"/>'),
  'moon-falls': glyph('<circle cx="8.5" cy="15.5" r="5.5"/><circle cx="18.5" cy="5.5" r="2.4"/><path d="m16.6 7.4-3.3 3.3M13.2 7.9v2.9h2.9"/>'),
  intruder: glyph('<circle cx="10.5" cy="13" r="4.2"/><ellipse cx="10.5" cy="13" rx="9" ry="3" transform="rotate(-18 10.5 13)"/><circle cx="19.5" cy="4.5" r="2"/><path d="m18 6-2.4 2.6"/>'),
  doughnut: glyph('<ellipse cx="12" cy="12.5" rx="9.5" ry="6.5"/><path d="M8 11.5c.9 1.4 2.3 2.1 4 2.1s3.1-.7 4-2.1M9.2 12.8c.7-1 1.7-1.5 2.8-1.5s2.1.5 2.8 1.5"/>'),
  jupiter: glyph('<circle cx="14" cy="12" r="8"/><path d="M6.4 9.5h15.2M6.4 14.5h15.2"/><circle cx="3" cy="17" r="1.6"/>'),
  storm: glyph('<circle cx="15.5" cy="15.5" r="5.5"/><path d="M4 4h.01M8 6h.01M4.5 9.5h.01M11 3.5h.01M9 10h.01M12.5 7h.01M3.5 14h.01"/>'),
  'two-suns': glyph('<circle cx="8.5" cy="12" r="3.4"/><circle cx="16" cy="12" r="2.4"/><ellipse cx="12" cy="12" rx="10" ry="7.5" stroke-dasharray="1.5 3"/>'),
  'sun-gone': glyph('<circle cx="12" cy="12" r="4.5" stroke-dasharray="2 2.8"/><circle cx="19" cy="5" r="1.4"/><circle cx="5" cy="19" r="1.4"/><path d="m16.8 7.2-1.4 1.4M7.2 16.8l1.4-1.4"/>'),
};

export class ScenarioMenu {
  private menu = document.getElementById('scenario-menu')!;
  private button = document.getElementById('scenarios') as HTMLButtonElement;

  constructor(pick: (s: Scenario) => void) {
    this.menu.setAttribute('aria-label', t('scenarios'));
    for (const s of SCENARIOS) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'scene';
      card.setAttribute('role', 'menuitem');
      card.dataset.scenario = s.id;
      card.dataset.tooltip = t('sceneTip');
      card.innerHTML = GLYPHS[s.id];
      const text = document.createElement('span');
      const name = document.createElement('b');
      name.textContent = s.name[lang];
      const blurb = document.createElement('small');
      blurb.textContent = s.blurb[lang];
      text.append(name, blurb);
      card.append(text);
      card.addEventListener('click', () => {
        this.close();
        pick(s);
      });
      this.menu.append(card);
    }
    this.button.addEventListener('click', () => this.toggle(!this.open));
    // a left click elsewhere only closes the list; it does not act on the scene
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.open || this.menu.contains(e.target as Node) || this.button.contains(e.target as Node)) return;
        this.close();
        if (e.button === 0 && (e.target as HTMLElement).closest('#view, #labels')) e.stopPropagation();
      },
      true,
    );
  }

  get open(): boolean {
    return !this.menu.hidden;
  }

  close(): void {
    this.toggle(false);
  }

  private toggle(on: boolean): void {
    this.menu.hidden = !on;
    this.button.setAttribute('aria-expanded', String(on));
    document.body.classList.toggle('menu-open', on);
  }
}
