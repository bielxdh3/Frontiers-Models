# Costa Dourada — coastal circuit racing (Racing-bench V4.0)

A 3D browser racing game: one race mode against 5 AI drivers on a 3.48 km coastal circuit with four zones
(waterfront, cliffside, village, woods), Golden Hour by default and a selectable Night mode. Two cars with cockpit
interiors, six liveries, chase and cockpit cameras, mini-nitro. All geometry is built in code; textures, HDRIs and
audio are CC0 scans/recordings (see `ASSET-LICENSES.md`).

## Run

Requires Node 18+ and a desktop Chromium-based browser with WebGL 2.

```
npm ci
npm start          # serves the folder at http://localhost:5173
```

Open `http://localhost:5173`. The build is static and makes no network requests: `index.html` at the root, ES
modules in `src/`, libraries vendored in `vendor/`, assets in `assets/`. Any static file server works
(`python -m http.server` in this folder, for example). Opening `index.html` directly from disk (`file://`) does
**not** work, because browsers block ES-module imports from `file://`.

Add `?q=low` or `?q=high` to the URL to force a graphics preset; it can also be changed in Settings.

## Controls

| Action | Keyboard | Gamepad |
|---|---|---|
| Steer | `A` / `D` or `←` / `→` | Left stick |
| Throttle | `W` or `↑` | Right trigger |
| Brake / reverse | `S` or `↓` | Left trigger |
| Nitro | `Shift` | A or X |
| Camera (chase ↔ cockpit) | `C` | Y |
| Pause | `Esc` | Start |
| Skip grid intro | `Enter` / `Space` / throttle | Right trigger |

Flow: Menu → Garage (car, livery) → Race Setup (laps 3 / 6, difficulty Easy / Normal / Hard, Golden Hour / Night)
→ Grid intro → 3-2-1 → Race → Results. Volume sliders (master, engine, effects, ambience) and the graphics preset
are in Settings / Pause.

## Verify

```
npm ci && npm run verify
```

Runs the whole verification in headless Chromium (Playwright) and writes everything into `verification/`:
test logs, `results.json`, `scene-stats.json`, screenshots `s1`–`s15`, `compare/`, `sweep/` + contact sheets,
`volta.webm`, `audio-volta.wav`. Takes 12–16 minutes. Sections can be run alone:
`node tools/verify.mjs --only=tests|shots|perf|lap|sweep`.

- First use needs the Playwright browser: `npx playwright install chromium`.
- The side-by-side sheets in `compare/` need the brief's reference images. Point `REFS_DIR` at that folder; without
  it the sheets are skipped and everything else still runs. No reference image is part of the game build.
- `verification/REPORT.md` holds the results and the declared failures; `verification/GATES.md` the P1–P6 record.

## Tested hardware and frame rate

AMD Ryzen 7 5700G · NVIDIA GeForce RTX 3070 Ti · Windows 11 · Chromium 160 (headless, ANGLE / Direct3D 11) ·
1920×1080 · sampled for 12 s in the village with 5 AI.

| Preset | Avg FPS | 1 % low |
|---|---|---|
| High — Golden Hour | 60.0 | 60.0 |
| High — Night | 59.1 | 24.7 |
| Low — Golden Hour | 60.0 | 60.0 |

The browser was vsync-capped at 60 Hz, so 60 is the ceiling of the measurement. It has not been tested on other
GPUs, on integrated graphics, in Firefox or in Safari.

## Known limitations

- **It does not look like the reference screenshots.** The cars are simple lofted shapes, the village façades are
  flat, foliage is card-based, and the waterfront is washed out when driving into the low sun. Details in
  `verification/REPORT.md` section 7.
- High / Night drops frames occasionally (1 % low 24.7 FPS in the final run).
- A 30 m radius corner is taken at 70 km/h, 5 km/h under the brief's 75–95 km/h window.
- The fastest driver laps in about 1:42, under the brief's 1:45 lower bound; typical laps are 1:45–1:59.
- At night only the four street lamps nearest the camera cast real light; headlights cast no shadows.
- Tree and ground-cover LOD changes are visible in the woods at roughly 80–105 m.
- Needs a local static server; it will not run from `file://`.
- Out of scope by the brief and not implemented: replay, photo mode, damage, weather, multiplayer, car tuning.

## Layout

```
index.html, css/, src/      game (plain ES modules, no bundler)
vendor/                     three 0.171.0, postprocessing 6.39.6, n8ao 1.10.3
assets/                     tex/ (PBR sets), hdri/, foliage/, audio/
track.json                  the circuit spline — single source of truth for road, terrain, AI line, checkpoints
tools/verify.mjs            the verification runner; other files in tools/ are development helpers
verification/               evidence produced by `npm run verify`
```

Package size without `node_modules/`: about 378 MB. `dev-src/` (raw audio downloads) and `_brief/` (the task
brief and its reference images) are working folders, not part of the build; delete them before distributing.
