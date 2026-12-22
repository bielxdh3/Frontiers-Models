// What each menu screen says and does. The flow itself lives in game.js.
import { LIVERIES } from '../cars/liveries.js';
import { CARS } from '../cars/specs.js';
import { formatTime, svgText } from '../ui/type.js';
import { OPTIONS, saveSettings } from './settings.js';

const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const DIFFICULTY = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const TIME = { golden: 'Golden Hour', night: 'Night' };
const QUALITY = { high: 'High', low: 'Low' };
const ENGINE = { aurora: 'V8', falco: 'Inline four' };
const ORDINAL = ['', '1st', '2nd', '3rd', '4th', '5th', '6th'];

const step = (list, value, by) => list[(list.indexOf(value) + by + list.length) % list.length];

const choice = (game, label, key, names, after) => ({
  type: 'choice', label,
  text: () => names[game.settings[key]] ?? String(game.settings[key]),
  change: (by) => {
    game.settings[key] = step(OPTIONS[key], game.settings[key], by);
    saveSettings(game.settings);
    after?.();
  }
});

const button = (label, action, primary = false) => ({ type: 'button', label, action, primary });

export function mainScreen(game) {
  return {
    id: 'main', kicker: 'Coastal circuit racing', title: ['COSTA', 'DOURADA'], titleSize: 76,
    foot: game.audio.ctx ? null : 'Click or press any key to enable sound     ARROWS / WASD  choose     ENTER  select',
    rows: [
      button('Start race', () => game.garage(), true),
      button('Settings', () => game.menus.show(settingsScreen(game, () => game.menus.show(mainScreen(game), 1)))),
      button('Controls', () => game.menus.show(controlsScreen(() => game.menus.show(mainScreen(game), 2))))
    ]
  };
}

export function garageScreen(game) {
  return {
    id: 'garage', kicker: 'Choose your machine', title: ['GARAGE'],
    back: () => game.menu(),
    rows: [
      choice(game, 'Car', 'car', { aurora: CARS.aurora.name, falco: CARS.falco.name }, () => game.display()),
      {
        type: 'swatches', label: 'Livery',
        options: LIVERIES.map((l) => ({ a: hex(l.base), b: hex(l.accent) })),
        get: () => game.settings.livery,
        set: (k) => { game.settings.livery = k; saveSettings(game.settings); game.display(); },
        change: (by) => { game.settings.livery = step(OPTIONS.livery, game.settings.livery, by); saveSettings(game.settings); game.display(); },
        text: () => `No. ${LIVERIES[game.settings.livery].number}  ${LIVERIES[game.settings.livery].name}`
      },
      button('Continue', () => game.setup(), true),
      button('Back', () => game.menu())
    ],
    panel: () => {
      const car = CARS[game.settings.car];
      const bars = [['Top speed', car.stats.speed], ['Acceleration', car.stats.accel], ['Grip', car.stats.grip], ['Nitro', car.stats.boost]];
      return `<h2>${svgText(car.name, { height: 26 })}</h2>
        <p class="sub">${car.tagline}</p>
        <dl class="stats">${bars.map(([name, v]) => `<dt>${name}</dt><dd><i style="width:${Math.round(v * 100)}%"></i></dd>`).join('')}</dl>
        <p class="spec">${ENGINE[car.id]} &middot; ${car.drive.toUpperCase()} &middot; ${Math.round(car.power / 1000)} kW &middot; ${car.mass} kg</p>`;
    }
  };
}

/** Plan view of the circuit with its four zones. */
export function circuitMap(world, size = 300) {
  const { track } = world;
  const points = [];
  for (let s = 0; s < track.length; s += 12) {
    const f = track.at(s);
    points.push([f.x, f.z, s]);
  }
  const xs = points.map((p) => p[0]), zs = points.map((p) => p[1]);
  const x0 = Math.min(...xs), z0 = Math.min(...zs);
  const span = Math.max(Math.max(...xs) - x0, Math.max(...zs) - z0);
  const k = (size - 24) / span;
  const at = (x, z) => `${(12 + (x - x0) * k).toFixed(1)},${(12 + (z - z0) * k).toFixed(1)}`;
  const height = Math.round((Math.max(...zs) - z0) * k + 24);
  const colours = ['#38d6d0', '#ffb547', '#ff7a5c', '#8fd16a'];
  const legs = track.zones.map((zone, i) => {
    const own = points.filter((p) => track.inRange(p[2], zone.s0, zone.s1)).sort((a, b) => track.deltaS(zone.s0, a[2]) - track.deltaS(zone.s0, b[2]));
    return `<polyline points="${own.map((p) => at(p[0], p[1])).join(' ')}" fill="none" stroke="${colours[i % 4]}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('');
  const f = track.at(track.startS);
  return `<svg class="circuit" width="${size}" height="${height}" viewBox="0 0 ${size} ${height}">${legs}<circle cx="${at(f.x, f.z).split(',')[0]}" cy="${at(f.x, f.z).split(',')[1]}" r="6" fill="#f7f3ea" stroke="#0b0e14" stroke-width="2"/></svg>`;
}

export function setupScreen(game) {
  return {
    id: 'setup', kicker: 'Six cars, one coast', title: ['RACE SETUP'],
    back: () => game.garage(),
    rows: [
      choice(game, 'Laps', 'laps', { 3: '3', 6: '6' }),
      choice(game, 'Difficulty', 'difficulty', DIFFICULTY),
      choice(game, 'Time of day', 'time', TIME, () => game.light()),
      choice(game, 'Quality', 'quality', QUALITY),
      button('Start race', () => game.startRace(), true),
      button('Back', () => game.garage())
    ],
    panel: () => `<h2>${svgText('COSTA DOURADA', { height: 20 })}</h2>
      <p class="sub">${(game.world.track.length / 1000).toFixed(2)} km &middot; ${game.settings.laps} laps &middot; waterfront, cliffs, village, woods</p>
      ${circuitMap(game.world, 230)}
      ${game.settings.quality === game.quality ? '' : '<p class="spec">The new quality setting reloads the track when the race starts.</p>'}`
  };
}

export function settingsScreen(game, back) {
  const volume = (label, key) => ({
    type: 'slider', label,
    get: () => game.settings[key],
    change: (by) => {
      game.settings[key] = Math.round(Math.min(1, Math.max(0, game.settings[key] + by * 0.1)) * 10) / 10;
      game.audio.setVolumes({ [key]: game.settings[key] });
      saveSettings(game.settings);
    }
  });
  return {
    id: 'settings', kicker: 'Sound and picture', title: ['SETTINGS'], back,
    rows: [volume('Master volume', 'master'), volume('Effects', 'sfx'), volume('Music', 'music'), choice(game, 'Quality', 'quality', QUALITY), button('Back', back)],
    panel: () => `<p class="sub">Low quality lowers the render scale, shadows, ambient occlusion and distant vegetation.</p>
      ${game.settings.quality === game.quality ? '' : '<p class="spec">Applies when the next race loads.</p>'}`
  };
}

export function controlsScreen(back) {
  const rows = [
    ['Accelerate', ['W', '&uarr;'], 'RT'],
    ['Brake / reverse', ['S', '&darr;'], 'LT'],
    ['Steer', ['A', 'D', '&larr;', '&rarr;'], 'Left stick'],
    ['Nitro', ['Shift'], 'A / X / RB'],
    ['Camera', ['C'], 'Y'],
    ['Pause', ['Esc'], 'Start']
  ];
  return {
    id: 'controls', kicker: 'Keyboard and gamepad', title: ['CONTROLS'], back,
    rows: [button('Back', back)],
    panel: () => `<table class="keys"><tr><th></th><th>Keyboard</th><th>Gamepad</th></tr>${rows.map(([what, keys, pad]) => `<tr><td>${what}</td><td>${keys.map((key) => `<kbd>${key}</kbd>`).join('')}</td><td><kbd>${pad}</kbd></td></tr>`).join('')}</table>`
  };
}

export function pauseScreen(game) {
  const here = (index) => () => game.menus.show(pauseScreen(game), index);
  return {
    id: 'pause', kicker: `Lap ${Math.min(game.race.laps, Math.max(1, game.race.player.lap))} of ${game.race.laps}`, title: ['PAUSED'],
    back: () => game.resume(),
    rows: [
      button('Resume', () => game.resume(), true),
      button('Restart race', () => game.startRace({ intro: false })),
      button('Settings', () => game.menus.show(settingsScreen(game, here(2)))),
      button('Controls', () => game.menus.show(controlsScreen(here(3)))),
      button('Main menu', () => game.menu())
    ]
  };
}

export function resultsScreen(game) {
  const race = game.race;
  const mine = race.results.find((r) => r.player);
  return {
    id: 'results', layout: 'wide',
    kicker: `${race.laps} laps · ${DIFFICULTY[race.difficulty]}`,
    title: [mine.position === 1 ? 'VICTORY' : `${ORDINAL[mine.position].toUpperCase()} PLACE`],
    rows: [button('Race again', () => game.startRace({ intro: false }), true), button('Main menu', () => game.menu())],
    panel: () => `<table class="results"><tr><th>Pos</th><th>Driver</th><th>Car</th><th>Time</th><th>Best lap</th></tr>${race.results.map((r) => {
      const entry = race.entries[r.id], livery = LIVERIES[entry.livery];
      const gap = r.position === 1 ? formatTime(r.time) : formatTime(r.time - race.results[0].time, { sign: true });
      return `<tr class="${r.player ? 'me' : ''}"><td>${r.position}</td><td>${r.name}</td><td><i class="chip" style="--a:${hex(livery.base)};--b:${hex(livery.accent)}"></i>${entry.car.spec.name}</td><td>${r.projected ? '<span class="approx">≈</span>' : ''}${gap}</td><td>${formatTime(r.best)}</td></tr>`;
    }).join('')}</table>
    ${race.results.some((r) => r.projected) ? '<p class="spec">≈ estimated finish from each car\'s pace when you took the flag.</p>' : ''}`
  };
}
