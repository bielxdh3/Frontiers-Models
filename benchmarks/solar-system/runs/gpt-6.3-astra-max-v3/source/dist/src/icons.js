// Orbitarium line icons on a shared 24-unit grid.
const icons = {
  home: 'M8 5 2 12l6 7M3 12h17M14 6a7 7 0 1 1 0 12',
  explore: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M15 8l-2 5-5 3 2-5Z',
  scale: 'M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3M6 12h12M12 9v6',
  sandbox: 'M12 2 22 8 12 14 2 8ZM2 12l10 6 10-6M2 16l10 6 10-6',
  replay: 'M3 10a9 9 0 1 1 1 7M3 4v6h6M11 8l5 4-5 4Z',
  scenarios: 'M3 4h7v7H3ZM14 4h7v7h-7ZM3 15h7v6H3ZM14 15h7v6h-7Z',
  moon: 'M18 4A9 9 0 1 0 20 17 9 9 0 0 1 18 4Z',
  exit: 'M11 4H4v16h7M9 12h13m-5-5 5 5-5 5',
  restart: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  help: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.1',
  clear: 'M4 7h16M10 4h4M6 7l1 14h10l1-14m-8 4v6m4-6v6',
  hand: 'M8 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7c0 9-10 9-13 4L3 13c-1-2 1-3 3-2l2 2',
  launch: 'M3 20l8-8M4 14l4-4m2 10 4-4M13 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  pull: 'M4 4v10a8 8 0 1 0 16 0V4h-5v10a3 3 0 0 1-6 0V4ZM4 8h5m6 0h5',
  spin: 'M6 17c-7 0-3-7 5-10s15-1 9 4M8 4a9 9 0 1 0 12 11M8 4 4 3m4 1L7 8M6 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0',
  bodies: 'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M5 12c-9 8 1 7 9 3s10-10 4-8',
  swarm: 'M2 9l2-5 5 2 1 5-5 1ZM14 6l3-3 4 4-1 3h-5ZM10 16l4-3 4 5-4 3-5-1ZM3 18l2-2m15-3 1 1',
  ring: 'M3 16c-3-6 16-14 18-8S5 22 3 16ZM7 14c-1-2 8-6 10-4s-9 7-10 4Z',
  sculpt: 'M3 20c4-1 0-6 7-6l1 3c0 4-4 4-8 3ZM9 13 18 3c2-2 5 1 3 3L12 16Zm6-6 3 3',
  laser: 'M3 21 15 9M11 6h3m4 4v3m-3-6 3-3 2 2-3 3ZM4 16V9m4 11h7',
  slice: 'M3 9a9 9 0 0 1 12-6L3 15Zm18 0a9 9 0 0 1-12 12ZM3 21 21 3',
  bomb: 'M3 14a8 8 0 1 0 16 0 8 8 0 1 0-16 0M7 13l2-2m4-5 2-3 3 2-2 3m3-5 2-2m0 5h1',
  hole: 'M3 12a9 7 0 1 0 18 0 9 7 0 1 0-18 0M1 15l22-6M8 13a4 4 0 1 1 8-2',
  mass: 'M7 8h10l4 13H3ZM9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M10 14h4m-2-2v4',
  heat: 'M12 22c-9 0-10-10-5-14 0 3 2 4 3 3 2-2 4-6 2-9 6 3 8 9 7 14-1 4-4 6-7 6Zm0 0c-4-1-3-4 0-7 3 3 4 6 0 7Z',
  material: 'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10',
  clone: 'M12 7a7 7 0 1 1 0 14 7 7 0 1 1 0-14ZM3 14a7 7 0 0 1 11-10M9 14h6m-3-3v6',
  gravity: 'M12 2v12m-5-5 5 5 5-5M3 16q9 8 18 0M5 21h14',
  nova: 'M2 12h6l-3-6 6 3 1-7 1 7 6-3-3 6h6l-6 1 3 6-6-3-1 6-1-6-6 3 3-6Z',
  anti: 'M12 10v4m-2-2h4M5 5c5-5 19 9 14 14S0 10 5 5Zm14 0C14 0 0 14 5 19S24 10 19 5Z',
  xray: 'M5 19A10 10 0 1 1 19 5ZM19 9a7 7 0 0 1-10 10ZM2 22 22 2',
  aim: 'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M12 2v6m0 8v6m-4-10H2m14 0h6',
}
export const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
  (k === 'pause'
    ? '<path fill="currentColor" d="M6 5h3v14H6zm9 0h3v14h-3z"/>'
    : k === 'play'
      ? '<path d="M6 4 20 12 6 20Z" fill="currentColor"/>'
      : '<path d="' + icons[k] + '"/>') +
  '</svg>'
