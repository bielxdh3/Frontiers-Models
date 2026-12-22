// The fifteen mandatory screenshots, each a pose defined in code. `run` executes
// in the game page with the helpers of lib/pose-page.js (window.__pose).
export const POSES = [
  {
    name: 's1-reta-orla', ref: ['01', '02'], title: 'Golden Hour waterfront straight at speed, low sun ahead',
    run: () => {
      const P = window.__pose;
      P.race({ player: { s: 118, d: -0.6, speed: 44, lap: 2 }, rivals: [{ ds: 15, d: -2.4, speed: 43 }, { ds: 34, d: 2.2, speed: 43 }], clock: 131.4, lapClock: 21.8, best: 108.41 });
      P.run(1.1);
    }
  },
  {
    name: 's2-grid-3-4', ref: ['11'], title: 'Hero car on the grid, low front three-quarter, no HUD',
    run: () => {
      const P = window.__pose, G = window.__game;
      G.state.manual = true;
      G.state.autopilot = false;
      G.settings.time = 'golden';
      G.game.startRace({ intro: false });
      P.run(0.5);
      const car = G.race.player.car;
      const toCentre = car.d > 0 ? -1 : 1;
      P.camera(P.beside(car, 4.6, toCentre * 2.9, 0.72), P.beside(car, 0.35, toCentre * 0.2, 0.55), 38, { still: true });
      P.run(0.1);
      P.hideHud();
    }
  },
  {
    name: 's3-praia-espuma', ref: ['02', '04'], title: 'Low shoreline: wet sand, foam and rocks',
    run: () => {
      const P = window.__pose;
      // from the shallows, looking back up the beach: rocks, foam and wet sand, the pack on the promenade
      P.race({ player: { s: 372, d: 0, speed: 30 }, rivals: [{ ds: -14, d: -2 }, { ds: 9, d: 1.8 }] });
      P.camera(P.point(443, -48, 1.3), P.point(426, -38, 0.4), 55);
      P.run(1.0);
    }
  },
  {
    name: 's4-falesia-mirante', ref: ['02'], title: 'Cliffside overlook with the sea below',
    run: () => {
      const P = window.__pose;
      // from the mirador: the pack climbing the cliff road, the Z1 shore below
      P.race({ player: { s: 1322, d: 0.8, speed: 27 }, rivals: [{ ds: 11, d: -1.8 }, { ds: -13, d: 1.6 }] });
      P.camera(P.point(1400, -4.6, 5.2), P.point(1150, -8, -8), 55);
      P.run(0.9);
    }
  },
  {
    name: 's5-vila-rua', ref: ['05', '06', '07'], title: 'Village street: rooftops in depth, props and the bell tower',
    run: () => {
      const P = window.__pose;
      P.race({ player: { s: 1716, d: 0.4, speed: 17 }, rivals: [{ ds: 13, d: -1.6 }, { ds: 26, d: 1.5 }] });
      P.run(1.0);
    }
  },
  {
    name: 's6-bosque-luz', ref: ['08', '10'], title: 'Coastal woods in grazing light',
    run: () => {
      const P = window.__pose;
      P.race({ player: { s: 2775, d: 0, speed: 30 }, rivals: [{ ds: 19, d: 1.6 }] });
      P.run(0.9);
    }
  },
  {
    name: 's7-ponte-ou-tunel', ref: ['14'], title: 'Bridge anchored into the terrain',
    run: () => {
      const P = window.__pose;
      P.race({ player: { s: 3040, d: -0.3, speed: 24 }, rivals: [{ ds: 14, d: 1.4 }, { ds: -11, d: -1.2 }] });
      P.camera(P.point(3100, 30, 13), P.point(3055, 0, 0.5), 55);
      P.run(0.8);
    }
  },
  {
    name: 's8-disputa', ref: ['09', '13'], title: 'Wheel-to-wheel pack battle',
    run: () => {
      const P = window.__pose;
      P.race({ player: { s: 1962, d: 0.4, speed: 36, lap: 2 }, rivals: [{ ds: 1.4, d: -2.1 }, { ds: 3.2, d: 2.8 }, { ds: 10, d: 0.1 }, { ds: 16, d: -1.5 }] });
      P.run(0.35);
    }
  },
  {
    name: 's9-close-pista', ref: [], title: 'Asphalt, curb, shoulder and guardrail up close',
    run: () => {
      const P = window.__pose;
      P.race({ player: { s: 2868, d: 0, speed: 20 }, rivals: [] });
      P.camera(P.point(2900, -2.6, 0.62), P.point(2909, -6.4, 0.12), 55);
      P.run(0.7);
    }
  },
  { name: 's10-baixa-vila', ref: [], title: 'The S5 pose on the Low preset', quality: 'low', sameAs: 's5-vila-rua' },
  {
    name: 's11-escala', ref: [], title: 'Car beside a village building and its door',
    run: () => { window.__pose.scale(); window.__pose.run(0.1); window.__pose.hideHud(); }
  },
  {
    name: 's12-mapa', ref: [], title: 'The whole circuit from above',
    run: () => { window.__pose.map(); window.__pose.hideHud(); }
  },
  {
    name: 's13-night-coast', ref: [], title: 'Night: waterfront at speed, headlights and moonlit sea',
    run: () => {
      const P = window.__pose;
      P.race({ time: 'night', player: { s: 150, d: -0.5, speed: 40, lap: 2 }, rivals: [{ ds: 18, d: -2.0, speed: 39 }, { ds: 37, d: 2.0, speed: 39 }] });
      P.run(1.0);
    }
  },
  {
    name: 's14-night-village', ref: [], title: 'Night: village street, streetlamps and lit windows',
    run: () => {
      const P = window.__pose;
      P.race({ time: 'night', player: { s: 1716, d: 0.4, speed: 17 }, rivals: [{ ds: 11, d: -1.6 }, { ds: 24, d: 1.5 }] });
      P.run(1.0);
    }
  },
  {
    name: 's15-cockpit', ref: [], title: 'Cockpit mid-corner with the wheel turned',
    run: () => {
      const P = window.__pose;
      P.race({ player: { s: 1062, d: 0, speed: 19 }, rivals: [{ ds: 16, d: 1.0 }] });
      P.cockpit();
      P.run(1.3);
    }
  }
];
