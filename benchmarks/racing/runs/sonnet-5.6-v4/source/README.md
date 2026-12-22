# Costa Dourada — coastal circuit racing

A desktop-browser 3D racing game: you against five AI drivers on one 3.49 km coastal
circuit, at golden hour or at night. Built with Three.js and plain ES modules; there is
no bundler and nothing is loaded from the network at run time.

## Run

```
npm ci
npm run serve        # http://127.0.0.1:8173/
```

`npm run build` writes the static build to `dist/` (`index.html` at its root). Serve that
folder with any static web server; browsers do not load ES modules from `file://`.

## Controls

| Action | Keyboard | Gamepad |
|---|---|---|
| Throttle / brake, reverse | `W` `S` or `↑` `↓` | RT / LT |
| Steer | `A` `D` or `←` `→` | left stick |
| Nitro | `Shift` | A, X or RB |
| Camera (chase / cockpit) | `C` | Y |
| Pause | `Esc` | Start |
| Menus | arrows or WASD, `Enter`, `Backspace` | D-pad or stick, A, B |

Sound starts after the first key press or click, as browsers require.

## The game

Main menu → garage (two cars, six liveries) → race setup (3 or 6 laps, Easy / Normal /
Hard, Golden Hour or Night, High or Low quality) → grid fly-by → 3-2-1 → race →
results → again or menu.

* **Cars:** *Aurora GT* (mid-engined V8, rear-wheel drive) and *Falco RS* (four-cylinder
  widebody hatch, all-wheel drive). Both are modelled in code, with their own cockpits.
* **Circuit:** waterfront start, cliff road with a sea overlook, village street, then
  woods and a bridge on the way down.
* **Nitro** drains while held and recharges through clean, fast driving and drifting.
* **AI** drives the same physics as the player, with no rubber-banding.

Low quality lowers the render resolution and shadow detail, drops ambient occlusion and
motion blur, and thins distant vegetation. It applies when the next race loads.

## Layout

| Path | Contents |
|---|---|
| `src/core` | maths, seeded random numbers, stroke-font glyphs |
| `src/world` | track, terrain, barriers, placement, validation (no DOM, no Three.js) |
| `src/physics` | vehicle model, fixed 120 Hz step, collisions |
| `src/ai` | racing line and drivers |
| `src/race` | laps, checkpoints, positions, resets |
| `src/render` | ground, road, water, vegetation, architecture, lighting, post-processing |
| `src/cars` | procedural bodywork, wheels, interiors, liveries |
| `src/audio` | engine, effects, ambience and music mixing |
| `src/game`, `src/ui` | screens, cameras, input, HUD |
| `tools` | asset download and processing, build, simulation and verification |
| `track.json` | the circuit definition |

The world is generated from `track.json` and a fixed seed, so every load is identical.

## Verification

```
npm run verify
```

runs the checks and captures into `verification/` (see `verification/REPORT.md` and
`verification/GATES.md`). It needs a Chromium-family browser for Playwright and a GPU.
The side-by-side comparisons need the reference images: set `REFS_DIR`, or keep
`racing-v4.zip` in the project root. Reference images are never part of the game.

## Tested hardware and frame rate

Windows 11, NVIDIA RTX 3070 Ti, AMD Ryzen 7 5700G, Playwright's Chromium 161
(headless) at 1920×1080, five AI cars around the player, vsync off. Each figure is
the slower of two 15-second passes.

| Setting and place | Average FPS | 1% low |
| --- | --- | --- |
| High, Golden Hour, village | 103 | 30 |
| High, Night, village | 97 | 60 |
| High, Golden Hour, woods | 98 | 13 |
| Low, Golden Hour, village | 119 | 45 |

These were measured while another benchmark was using the same GPU, so they are
likely lower than on an idle machine, and the 1% lows are not reliable. With vsync
on (60 Hz) for 40 seconds in the village, 3 of 2397 frames took longer than 25 ms in
Golden Hour and 71 of 2329 at Night; none took longer than 50 ms.

`npm run verify` measures these again and writes them to `verification/REPORT.md`.

## Known limitations

- Frame rate has been measured on one machine only; an RTX 3060-class card and integrated
  graphics are untested.
- No volumetric sun shafts, dust or water spray; car paint reflects the sky, not the scenery.
- Foliage is made of flat leaf cards, with little low growth beside the road.
- The village has no people or parked cars.
- Textures are not GPU-compressed, so video memory use and loading time (several seconds)
  are higher than they need to be.
- Gamepad controls were tested with a virtual pad, not a physical controller.
- AI cars occasionally brush a barrier.

`verification/REPORT.md` compares each screenshot with its reference image in detail.

## Assets

All external assets are CC0; see [ASSET-LICENSES.md](ASSET-LICENSES.md). To fetch and
process them again:

```
npm run assets          # textures, HDRIs, leaf scans
npm run fetch-audio     # source recordings
npm run build-foliage   # leaf atlas
npm run build-audio     # game-ready loops and shots
```
