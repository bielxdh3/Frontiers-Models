// The replay's controls: back to now, play or hold, a scrubber over the last
// seconds and the playback speed.

import { ICONS } from './icons';
import { t, agoLabel } from './i18n';
import type { Replay } from '../sandbox/replay';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export class ReplayBar {
  private bar = $('replaybar');
  private hint = $('replay-hint');
  private play = $<HTMLButtonElement>('replay-play');
  private scrub = $<HTMLInputElement>('replay-scrub');
  private ago = $('replay-ago');
  private speeds = [...document.querySelectorAll<HTMLButtonElement>('#replaybar [data-speed]')];
  private replay: Replay | null = null;
  /** While the scrubber is held: whether to play on afterwards. */
  private resume: boolean | null = null;
  private shownPlaying: boolean | null = null;

  constructor(close: () => void) {
    $('replay-close').addEventListener('click', close);
    this.play.addEventListener('click', () => this.toggle());
    this.scrub.addEventListener('pointerdown', () => {
      if (!this.replay) return;
      this.resume = this.replay.playing;
      this.replay.playing = false;
    });
    this.scrub.addEventListener('input', () => this.replay?.seek(Number(this.scrub.value) / 1000));
    const let_go = () => {
      if (this.replay && this.resume !== null) this.replay.playing = this.resume;
      this.resume = null;
    };
    this.scrub.addEventListener('pointerup', let_go);
    this.scrub.addEventListener('pointercancel', let_go);
    for (const b of this.speeds) {
      b.addEventListener('click', () => {
        if (this.replay) this.replay.speed = Number(b.dataset.speed);
        this.pressed(b.dataset.speed!);
      });
    }
  }

  private pressed(speed: string): void {
    for (const b of this.speeds) b.setAttribute('aria-pressed', String(b.dataset.speed === speed));
  }

  toggle(): void {
    const r = this.replay;
    if (!r) return;
    // at the end, playing again starts over
    if (!r.playing && r.progress >= 0.999) r.seek(0);
    r.playing = !r.playing;
  }

  open(replay: Replay): void {
    this.replay = replay;
    this.resume = null;
    this.shownPlaying = null;
    this.pressed(String(replay.speed));
    this.bar.hidden = this.hint.hidden = false;
    this.update();
  }

  close(): void {
    this.replay = null;
    this.bar.hidden = this.hint.hidden = true;
  }

  update(): void {
    const r = this.replay;
    if (!r) return;
    if (r.playing !== this.shownPlaying) {
      this.shownPlaying = r.playing;
      this.play.innerHTML = r.playing ? ICONS.pause : ICONS.play;
      this.play.dataset.tooltip = t(r.playing ? 'pause' : 'play');
      this.play.setAttribute('aria-label', this.play.dataset.tooltip);
    }
    if (this.resume === null) this.scrub.value = String(Math.round(r.progress * 1000));
    this.scrub.style.setProperty('--fill', `${Number(this.scrub.value) / 10}%`);
    const ago = agoLabel(r.ago);
    if (this.ago.textContent !== ago) this.ago.textContent = ago;
  }
}
