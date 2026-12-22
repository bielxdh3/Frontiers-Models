// Player choices, kept between visits. URL parameters override them, which is
// how the automated tests ask for a particular race.
const KEY = 'costa-dourada.settings';

export const DEFAULTS = { car: 'aurora', livery: 0, laps: 3, difficulty: 'normal', time: 'golden', quality: 'high', master: 0.8, sfx: 0.9, music: 0.6 };
export const OPTIONS = {
  car: ['aurora', 'falco'],
  livery: [0, 1, 2, 3, 4, 5],
  laps: [3, 6],
  difficulty: ['easy', 'normal', 'hard'],
  time: ['golden', 'night'],
  quality: ['high', 'low']
};
const VOLUMES = ['master', 'sfx', 'music'];

export function loadSettings(params) {
  const settings = { ...DEFAULTS };
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* a damaged entry falls back to the defaults */ }
  for (const source of [stored, Object.fromEntries(params)]) {
    for (const [name, raw] of Object.entries(source)) {
      // only listed values are accepted, whatever the source says
      if (Object.hasOwn(OPTIONS, name)) {
        const match = OPTIONS[name].find((v) => String(v) === String(raw));
        if (match !== undefined) settings[name] = match;
      } else if (VOLUMES.includes(name) && Number.isFinite(+raw)) settings[name] = Math.min(1, Math.max(0, +raw));
    }
  }
  return settings;
}

export function saveSettings(settings) {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private browsing */ }
}
