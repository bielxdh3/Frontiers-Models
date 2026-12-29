# Costa Aurelia — 3D Coastal Racing Game

A desktop browser 3D racing game built with **Three.js (WebGL2)**, **TypeScript**, and **Vite** against 5 physics-driven AI opponents on a fictional **2.87 km Mediterranean coastal circuit** playable at **Golden Hour** or **Night**.

All 3D models (2 distinct cars with playable cockpits, 250+ village buildings across 6 archetypes, church campanile, lighthouse, 4-arch stone viaduct bridge, 4 tree species, shrubs, grasses, boats, props) are **100% procedurally generated in code** — zero downloaded 3D models. Primary textures, HDRIs, alpha-cutout foliage atlases, and audio loops are **CC0** assets bundled locally in `public/assets/` for **100% offline execution** (see [ASSET-LICENSES.md](./ASSET-LICENSES.md)).

## Quick Start

```bash
npm ci
npm run build
npm run preview
```

Then open `http://localhost:4173/`. To serve the standalone static build from any HTTP server, serve `dist/` (which has `index.html` and `track.json` at its root, `102.1 MB`, zero external CDN calls).

## Full Reproducible Verification

```bash
npm ci && npm run build && npm run verify
```

Runs headless Chromium (WebGL2 GPU), validates `track.json` / world invariants (`validateWorld()`), checks scene/asset/pipeline audits (`verification/scene-stats.json`), executes automated tests T1–T9 (including `A/D` steering & `Shift` nitro integrity, anti-cut, 6-lap & Night boot, pause/restart/menu hygiene), captures `s1`–`s15` (1920×1080), builds side-by-side reference comparisons (`verification/compare/`), generates the 115-frame 25 m sweep (`verification/sweep-sheet.png`), records full-lap video (`verification/volta.webm`), and taps live master PCM audio (`verification/audio-volta.wav`).

## Controls

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Accelerate | `W` or `ArrowUp` | `RT` |
| Brake / Reverse | `S` or `ArrowDown` | `LT` |
| Steer Left | `A` or `ArrowLeft` | Left Stick Left |
| Steer Right | `D` or `ArrowRight` | Left Stick Right |
| Mini-Nitro | `Shift` | `A` / `X` / `RB` |
| Toggle Camera (Chase / Cockpit) | `C` | `Y` / `Triangle` |
| Pause | `Esc` | `Start` |

## Tested Hardware & Measured FPS (Z3 Coastal Village, 5 AI, 1920×1080)

- **GPU:** NVIDIA GeForce RTX 3070 Ti (ANGLE D3D11 WebGL2)
- **CPU:** AMD Ryzen 7 5700G
- **Browser:** Google Chrome (Playwright headless)
- **High — Golden Hour:** `61.2 FPS` avg (`33.3 FPS` 1% low)
- **High — Night:** `60.8 FPS` avg (`49.8 FPS` 1% low)
- **Low — Golden Hour:** `100.0 FPS` avg (`99.0 FPS` 1% low)

## Known Limitations

- Hard-difficulty autopilot with continuous nitro completes the 2,868.3 m lap in ~`69.5 s`, faster than the `1:45–2:30` human target pace.
- Car panel geometry (fascia, mirrors, cockpit dash bezel) is cleaner/more angular than AAA sculpted bodywork, and there are no visible animated driver avatars inside the cabin.
- Golden-hour sky lacks high-altitude volumetric cumulus clouds and diagonal crepuscular god-ray shafts.
- Automated `audio-volta.wav` run recorded live post-limiter audio cleanly (`-7.68 dBFS` peak, `48 kHz` stereo), with zero guardrail crashes during the clean lap.
