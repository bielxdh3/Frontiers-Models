# Costa Azzurra Racing

An offline Three.js coastal racing game with two agent-modeled cars, six-car races, Golden Hour and Night lighting, recorded CC0 engine audio, and a complete menu/garage/setup/results flow.

## Run

Requires Node.js 22 or later and a desktop WebGL2 browser.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a production build:

```sh
npm run build
npm run preview
```

The `dist/` directory is a static offline build and can be served by any local static file server. It does not include the visual reference images.

## Controls

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Throttle | W / Up | RT |
| Brake / reverse | S / Down | LT |
| Steer | A/D / Left/Right | Left stick |
| Mini-nitro | Shift | A / X / RB |
| Chase / cockpit camera | C | Y |
| Pause / resume | Escape | Start |

Menus use pointer gestures. Audio unlocks from the real Start Race gesture. Race Setup selects 3/6 laps, difficulty, Golden Hour/Night, and Low/High quality.

## Reproduce all verification

```sh
npm ci
npm run verify
```

The verifier installs Playwright Chromium into the project-local `.playwright/` cache if needed, launches its own local servers, and runs the complete Node suite, production build, P1–P6 gameplay/render checks, S1–S15 captures, reference comparisons, High+Low 25 m sweep, runtime metrics, full-lap WebM, and post-limiter PCM WAV. Any failed assertion returns a nonzero exit code.

Individual gates are available as `npm run verify:p1` through `npm run verify:p6`. P6 includes the media recording. Evidence is written to:

- `verification/logs/` — automated test and browser logs
- `verification/scene-stats.json` — live scene graph, renderer, hardware, pipeline, asset, and audio audits
- `verification/volta.webm` and `verification/audio-volta.wav` — full-lap canvas/live-audio recording and actual master-bus PCM
- `verification/sweep/` and `verification/sweep-sheet.png` — paired High/Low thumbnails every 25 m
- `verification/GATES.md` and `verification/REPORT.md` — gate evidence and final visual/performance critique

## Implementation notes

`track.json` is the sole circuit definition. Road geometry, terrain, collision samples, checkpoints, AI, zones, and reproducible camera placements consume its shared arc-length spline. `validateWorld()` checks structural and placement invariants without relaxed tolerances.

All vehicle, architecture, flora, furniture, UI, and shader geometry is authored in this project. External HDRIs, PBR texture maps, and audio are local CC0 assets documented in `ASSET-LICENSES.md`; no downloaded 3D models or runtime CDN resources are used.

## Tested hardware and known limitations

The automated evidence environment uses headless Chromium with SwiftShader software WebGL. Its measured frame rates are reported honestly in `verification/scene-stats.json` and `verification/REPORT.md`; they are **not** represented as RTX 3060 or integrated-GPU benchmark results. A hardware GPU is recommended for normal play.

The procedural hero cars and environment remain less intricate than the photographic references in panel detailing, architectural variety, foliage morphology, and shoreline turbulence. Exact per-shot differences and any remaining capture limitations are listed in `verification/REPORT.md`.
