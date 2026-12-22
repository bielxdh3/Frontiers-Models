# Orbitarium

A desktop Solar System and gravitational sandbox written in JavaScript and WGSL. The scene and the deformable matter both use WebGPU. The interface follows the browser language, with Brazilian Portuguese for Portuguese locales and English otherwise.

The delivery archive has a ready-to-open `index.html` at its top level, a `verification` folder, and the complete project inside `source`. The commands below start in the project directory.

## Run the release

In a source checkout, build once with the commands below and open **[dist/index.html](dist/index.html)** in a current desktop Chrome or Edge with WebGPU and hardware acceleration. The HTML contains the maps, font, shader programs and application code. You can open the file directly in Chrome on Windows, or serve the contents of `dist/` from any static server using HTTPS or localhost.

For example, from this folder with Python 3 installed, run

```powershell
python -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Then open [localhost:4173](http://127.0.0.1:4173/). There is no server component, account or external data feed. A card at startup explains when the browser cannot provide WebGPU.

## Develop

Node.js 24 and npm were used for the build. The prepared textures are already in `public/`. No downloads of planetary data are needed to rebuild the release.

```powershell
npm ci
npm run dev
npm test
npm run build
```

Vite writes a multi-file intermediate to `output/static/`. The packaging script inlines the assets in `dist/index.html` and copies the credits. See [ASSET-LICENSES.md](ASSET-LICENSES.md) for data sources and the verification notes alongside the offline file for test conditions and limitations.

## Explore

| Action | Control |
|---|---|
| Skip sunrise | Click or press a key |
| Fly to a body | Click the body or its name. Another selection redirects the flight. |
| Orbit, zoom | Drag and use the wheel. Right drag is available with every tool. |
| Fly freely | W/S forward and back, A/D sideways, Q/E down and up. Hold Shift for faster travel. Drag to look. |
| Stop a flight | Esc |
| See the whole scene | Home or **Overview** |
| Pause or resume | Space or the round play button |
| Change simulated time | Move the speed slider or use − and + |
| Hide controls and labels | H |
| Switch scale | **Exploration** magnifies distant worlds. **Proportional** keeps true distances and radii. |

A close view eases toward ten simulated minutes per second. Slower rates help among the rings. Choose a rate to override the automatic travel speed. The time display follows the simulated interval actually advanced.

For Saturn, fly to its label and scroll inward through the ring plane. For an individual moon, use its name in the overview or the parent planet’s view. Rotate Earth to the dark side for city lights. On Mars, use the wheel to examine the canyon near the terminator.

## Break a world

**Enter sandbox** makes a separate copy of the system at that instant. **Restart** restores that copy. **Leave** returns to the untouched observation. **Clear all** removes the stars too. The question mark reopens the short throw lesson.

Left drag operates the selected tool. Right drag and the wheel always operate the camera. **Esc** returns to the Hand. With the Hand, a click selects, a double-click flies, and dragging space orbits. A name always starts a flight. Press **P** to inspect simulated sites by source and see the count and frame rate. **Replay** revisits recent states in slow motion. Move the camera during playback and click **Back to live** or press Esc to return.

| Tools | How to use them |
|---|---|
| **Hand** | Grab a world and release in motion. Stop before releasing to place it. Shift moves vertically. Pull the small handle away from a selected body to aim. The highlighted target, speed and impact angle update during the gesture. |
| **Launch** | Pick a projectile, impact speed and angle, then click a target. The lowest speed is the mutual escape speed at normal gravity. |
| **Pull** · **Spin** | Hold and move the tractor point. Shift pushes. Drag around a world to add angular velocity. |
| **Bodies** | Choose a planet, moon, asteroid, comet or star and place it. Drag to launch it. Use the orbit switch for a tangential start, or replace the scene with the Solar System. |
| **Swarm** · **Ring** | Paint a stream of rocks, or pull outward from a world to add a ring of ice or rock. |
| **Sculpt** | Draw several strokes while time waits. Press Space or **Release matter** to let the particles attract one another. |
| **Laser** · **Slice** | Sweep a beam or dwell to drill. Draw a line across a body to separate it on a plane. The separation control changes the initial push. |
| **Bomb** · **Black hole** | Choose the depth, hold to charge, and release. With Black hole, click to add one or click an existing one to remove it. |
| **Mass** · **Heat** | Select a body before adjusting size and mass. Hold Heat on the surface, or hold Shift to cool it. |
| **Material** · **Clone** | Choose a composition, then click a body. To duplicate matter, drag out a copy. |
| **Gravity** · **Supernova** | Gravity changes the whole sandbox. Click a star to trigger collapse. In a starless scene, the first click adds a star. |
| **Antimatter** · **X-ray** | Place an annihilating mass on or near a body. X-ray opens a view through it. Rotate the inspection plane with the slider. |

When a world breaks apart, aim at a distinct clump to change just that piece. For example, use Slice, pause once the halves separate, choose Material, select Ice and click one half. P still uses the colour of its original world.

**Scenarios** offers twelve initial conditions. You can intervene with all of the same tools. Special-object restrictions are reflected in the toolbar. The system uses simplified material physics, an illustrative starting arrangement and approximate lighting. It is intended for exploration and experimentation.

## Source map

- `src/catalog.js`, `chart.js` and `camera.js` define body data, display scale and travel.
- `src/physics/` contains double-precision orbital integration, launch prediction, particle preparation, compute shaders, material edits, debris, aggregation and replay.
- `src/render/` contains the WebGPU render passes, lighting, surface reconstruction and postprocessing.
- `src/interface/` contains the bilingual controls, gestures, tutorial and initial conditions.
- `tests/` contains numerical checks and browser exercises. The latter use headed Google Chrome and Playwright. Run `npm run dev` before the development browser exercises.
- `tools/` contains the packager and optional processing utilities for the original licensed maps. The optional `prepare.mjs` expects the original data in `output/raw/` and the supplied open images 27, 28 and 31 under `brief/refs/open/`. The app and its build use only the prepared local assets.

## Reproduce the checks

Run `npm test` for the numerical cases, including a year of orbital motion, contact speeds and angles, transfer aiming and fragment selection. With Chrome installed and `npm run build` complete, the following browser checks open their own windows.

```powershell
node tests/offline.cjs
$env:RELEASE = '1'
node tests/layout.cjs
node tests/longshot.cjs
node tests/edit-pieces.cjs
```

For the isolated WebGPU diagnostic, run `npm run dev` on localhost port 5173, then `node tests/settling.cjs` in a second terminal. Measurements go to `output/playwright/outcomes.json`.

The video exercises use Playwright's real-time recorder. With the matching encoder installed via `npx playwright install ffmpeg`, run `node tests/record.cjs free-throw` and `node tests/record.cjs toolbox`. The movie paths are printed on completion. The camera scripts drive the visible interface, so exact frames and throws can vary with frame pacing. Run the recordings separately and keep Chrome visible.

Run `node tools/check-delivery.mjs` from a checkout containing `verification/` and `dist/`. From an extracted archive, use `node tools/check-delivery.mjs ../verification ..` within `source/`.
