# Costa Verde — Gran Premio del Litoral

A 3D coastal-circuit racing game built for the **Racing-bench V4.0** pure-craft benchmark:
race 5 AI opponents over 3 or 6 laps on a 2,998 m Mediterranean circuit through waterfront,
cliffside, village and coastal-woods zones — at **Golden Hour** or **Night**, from chase or
first-person **cockpit** camera, with rechargeable **mini-nitro**.

Every 3D mesh (2 cars with playable cockpits, 200+ village buildings, 4 tree species, bridge,
gantry, props) is modeled in code. Textures/HDRIs are real CC0 scans from Poly Haven, bundled
locally. The build runs 100% offline.

## Run

```bash
npm ci
npm run build        # produces dist/ (static build, index.html at root of dist/)
npx serve dist       # or: python -m http.server -d dist 8000
# then open http://localhost:8000
```

For quick local play without building, serving the project root works too
(`python -m http.server 8000` in the repo root, then open the page).

## Verify (one command)

```bash
npm ci && npm run verify
```

This builds `dist/`, launches headless Chromium (installing it via Playwright if missing),
and writes everything into `verification/`: `scene-stats.json`, `test-results.json`,
S1–S15 screenshots at 1920×1080, side-by-side `compare/` sheets, a 25 m track sweep
(`sweep/` + `sweep-sheet.png`), `audio-volta.wav` (real PCM tapped from the master bus),
`volta.webm` (one full lap on High), `REPORT.md` and `GATES.md`.

## Controls

| Action | Keyboard | Gamepad |
|---|---|---|
| Accelerate | `W` / `↑` | RT |
| Brake / Reverse | `S` / `↓` | LT |
| Steer | `A` `D` / `←` `→` | Left stick |
| Mini-Nitro | `Shift` | A / X / RB |
| Camera (Chase/Cockpit) | `C` | Y |
| Pause | `Esc` | Start |

Steering is front-axle bicycle-model physics (no center-pivot rotation): `D` always turns
right, `A` always left — this is checked automatically in `npm run verify`.

## Project layout

- `index.html` — UI (menu/garage/setup/pause/results), HUD (SVG tach, nitro gauge, minimap)
- `src/trackdef.js` + `track.json` — single source of truth for the circuit spline
  (`npm run gen-track` regenerates `track.json`)
- `src/track.js` — arc-length samples, terrain heightfield carved to the spline,
  `validateWorld()` invariants (terrain-above-road, edge steps, grade/banking/radius, exclusion zones)
- `src/world.js` — road/terrain/water ribbons, cliff rock cladding, village (5 archetypes,
  terraced multi-row depth, church landmark), flora (pine/olive/cypress/palm + shrubs/grass),
  lamps/gantry/bridge/props
- `src/cars.js` — panelized cars: extruded lower body with real wheel-arch cutouts, separate
  hood/doors/fenders/spoiler panels, glasshouse with pillars, chassis-parented wheels
  (steer + spin + suspension updated in the same render step), full cockpit with rotating wheel
- `src/game.js` — bicycle-model car physics, gears/nitro, spline AI with overtaking
- `src/audio.js` — constant-RPM engine AudioBuffer bands (load/decel) crossfaded by
  playbackRate (never restarted on shifts), tire/wind/nitro loops, zone ambience,
  positional AI voices through a limiter bus
- `src/main.js` — renderer (ACES, MSAA canvas + SMAA/bloom/SSAO composer on High),
  Golden Hour/Night lighting, cameras, race flow, HUD, verification API (`window.__race`)
- `vendor/` — Three.js 0.170.0 + addons, vendored for offline use
- `assets/` — CC0 PBR sets (asphalt 2048², others 1024²) + 2 HDRIs; see `ASSET-LICENSES.md`
- `scripts/verify.mjs` — the full verification pipeline described above

## Performance notes

High preset targets 60 fps at 1080p on an RTX 3060-class GPU (see `verification/REPORT.md`
for measured numbers on the machine used here — headless runs there used a software
rasterizer, so figures are labelled as such). Low preset keeps textures/silhouettes and
scales pixel ratio, shadow resolution and post-processing down.

## Known limitations

Declared openly in `verification/REPORT.md` §Limitations, including: single-cascade shadow
instead of full CSM; SSAO auto-disabled on software renderers; engine audio synthesized
in-page rather than CC0 recordings; foliage translucency approximated by emissive wrap +
wind sway. Nothing is faked in `scene-stats.json` — it is read from the live scene.
