const paths = {
  home: 'M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4 M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M4.4 14.8Q12 13.6 19.6 9.2',
  explore: 'M4 13a8 8 0 1 0 13-7 M7 6a8 8 0 0 0-2 3 M9 15l2-5 5-2-2 5z M9 4h3',
  true: 'M3 6v12m18-12v12M3 12h18m-13-2v4m4-5v6m4-5v4',
  play: 'M8 5.4 19 12 8 18.6Z',
  pause: 'M8 5.5v13m8-13v13',
  sandbox: 'M12 3 21 8v9l-9 5-9-5V8l9-5ZM3.3 8 12 13l8.7-5 M12 13v9M7.5 5.5l9 5',
  help: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9 9a3 3 0 1 1 4.6 2.5c-1 .58-1.6 1.1-1.6 2.25m0 3v.1',
  close: 'M6 6l12 12M18 6 6 18',
  leave: 'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',
  clear: 'M4 6h16M9 3h6M6 7l1 14h10l1-14m-8 3 .4 7M14 10l-.4 7',
  restart: 'M3 5v5h5M3.5 10a8.5 8.5 0 1 1 1 7',
  replay: 'M4 11a8 8 0 1 1 2.5 7M4 6v5h5M12 8v5l3 2',
  scenarios: 'M3 4h7v6H3zm11 0h7v6h-7zM3 14h7v6H3zm11 0h7v6h-7z',
  hand: 'M6.5 12V6a1.5 1.5 0 1 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a6.5 6.5 0 0 1-6.5 6.5c-3.5 0-5.2-2-6.5-4l-3-5a1.8 1.8 0 0 1 2.8-1.8l2 2',
  launch: 'M12 7.7A4.4 4.4 0 1 0 20.8 7.7A4.4 4.4 0 1 0 12 7.7M3.5 14.5l5-5m-4 10L11 13m-.4 7 4.5-4.5',
  pull: 'M3 6h6M6 3l3 3-3 3m15-3h-6m3-3-3 3 3 3M12 10V2m-5 14a5 5 0 1 0 10 0 5 5 0 1 0-10 0',
  spin: 'M6.6 12a5.4 5.4 0 1 0 10.8 0 5.4 5.4 0 1 0-10.8 0 M3 10a9 9 0 0 1 14-5l-.4-3M17 5h-3m7 9a9 9 0 0 1-14 5l.4 3M7 19h3',
  bodies:
    'M5 11a7.5 7.5 0 1 0 14.8 2M5 11a7.5 7.5 0 0 1 8-6M16.5 6.3a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0 M3 16l15-6',
  swarm:
    'M3 11a2.3 2.3 0 1 0 4.6 0 2.3 2.3 0 0 0-4.6 0M9 5a2.3 2.3 0 1 0 4.6 0 2.3 2.3 0 0 0-4.6 0M10 16a3 3 0 1 0 6 0 3 3 0 1 0-6 0m7-7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 19h.1M19 17h.1M11 10h.1',
  ring: 'M6 12a6 6 0 1 1 12 0 6 6 0 0 1-12 0M5 13c-9 8 5 3 11-1s8-7 2-5',
  sculpt: 'M7 14 17 3a2 2 0 0 1 3 3L10 17m-3-3c-4 0-2 5-5 6 6 1 9-1 8-3Z',
  laser: 'M3 21l11-11m-7 11 8-8M3 17l8-8M16 2v4m6 2h-3m1-5-2 2m3 8-3-2m-8-8 2 2',
  slice: 'M4 15A8.3 8.3 0 0 1 15 4m5 5A8.3 8.3 0 0 1 9 20m-6 1L21 3',
  bomb: 'M3 14a7 7 0 1 0 14 0A7 7 0 0 0 3 14M13 8l2-3 3 3-2 2m2-5 2-2m-5 0V2m6 5h1',
  hole: 'M6 12a6 6 0 1 1 12 0m-.6 3a6 6 0 0 1-10.8 0M2 12C3 15 21 15 22 12 M3 10c0-3 3-5 6-6',
  mass: 'M5 8h14l2 13H3ZM9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M8 12h8',
  heat: 'M12 2c.5 5-5.5 7-5 11-2-2-1-4-1-4-6 8 1 13 6 13s12-5 5-15c0 1 0 3-1 4 1-4-2-7-4-9Zm0 19c-4 0-4-4 0-7 0 2 3 2 2 5',
  material: 'M12 2 21 7v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10M8 10v4l-5-3m9 4 9-5',
  clone: 'M9 15a6 6 0 1 0 12 0 6 6 0 1 0-12 0M6 14A6 6 0 1 1 14 6m-2 9h6m-3-3v6',
  gravity: 'M3 19h18M12 3v12m-5-5 5 5 5-5',
  supernova:
    'M7 12a5 5 0 1 1 10 0 5 5 0 1 1-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M18 18l1.5 1.5M5 19l1.5-1.5M18 6l1.5-1.5',
  anti: 'M12 12c-17-14-11 9 0 0s11 9 0 0S0 22 12 12s-12-10 0 0 22 0 0 0M11 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
  xray: 'M11 3a9 9 0 1 0 10 10H11ZM14 3v7h7a9 9 0 0 0-7-7M8 15a4 4 0 0 0 4 2',
  arrow: 'M5 12h14m-5-5 5 5-5 5',
  chevron: 'M6 9l6 6 6-6',
  check: 'M4 12l5 5 11-11',
  aim: 'M5 12h14M12 5v14',
}
export function icon(name) {
  if (name === 'anti')
    return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="12" cy="12" rx="10.3" ry="4.1" transform="rotate(28 12 12)"/><ellipse cx="12" cy="12" rx="10.3" ry="4.1" transform="rotate(-28 12 12)"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>'
  const stroke = name === 'pause' ? 3.6 : name === 'play' ? 2.35 : 1.65
  return (
    '<svg class="ico" viewBox="0 0 24 24" fill="' +
    (name === 'play' ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="' +
    stroke +
    '" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' +
    paths[name] +
    '"/></svg>'
  )
}
