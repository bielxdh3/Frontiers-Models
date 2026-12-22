# Orbitarium

A desktop WebGPU observatory with a second, editable copy of the Solar System. The view begins at Earth's night limb. Click or press any key to skip the opening.

[Open the application](dist/index.html) · [Browse the recordings and stills](verification/index.html) · [Read test results and limitations](verification/NOTES.md)

## Run

Open **dist/index.html** directly in a current desktop Chrome or Edge with hardware acceleration enabled. If you have the web ZIP, extract the entire ZIP and open **index.html**. Keep the assets folder next to it. In the complete ZIP, opening the root index from disk also takes you to the built application. A local server also works. For hosted use, serve the static directory on HTTPS or localhost. The application can run offline and has no analytics, backend, sign-in or remote asset dependency. It requires WebGPU. A browser without it displays a compatibility message.

For the source checkout use Node.js 22 or newer. Node 24 was used for development.

```sh
npm ci
npm start
```

Open [the development server](http://127.0.0.1:4173/). The production directory has a classic script bundle, a local font and self-contained map resources that also work under the file scheme.

```sh
npm run build
node scripts/serve.js dist
```

The maps are already in the source tree. The optional `scripts/maps.js` and `scripts/ingest.js` are asset preparation tools. They download the source data documented in [ASSET-LICENSES.md](ASSET-LICENSES.md) if an asset is absent. They are unnecessary for building or running.

## Observation

| Control | Action |
| --- | --- |
| Click a world or its name | Fly there. The view follows the body after landing. A second destination redirects the flight. |
| Small arrow labels around a planet | Fly to an off-screen satellite. |
| Drag either mouse button | Orbit the current subject. |
| Wheel | Approach or back away. |
| Click the visible outer band of Saturn's rings after arrival | Descend to the ice. Drag to change viewing angle or use free flight to cross the plane. |
| W, A, S, D | Move forward, left, back or right in free flight. |
| Q, E | Move down or up. Hold Shift while flying to accelerate. |
| Overview or Home | Return to the system. |
| Exploration / Proportional | Switch between enlarged remote worlds and a true-distance view. |
| Space or the centre button | Pause or resume. |
| Speed slider | Set the number of simulation seconds per real second. Until touched, it slows on approach. |
| H | Hide or restore the interface. |
| Esc | Stop a flight. |

The interface follows the browser language. Portuguese browsers receive Brazilian Portuguese. All others receive English.

## Sandbox

**Enter sandbox** copies the current system and camera. **Restart** restores that copy. **Leave** restores observation. **Clear all** leaves an empty sky and selects Bodies. The **?** in the upper left reopens the optional throwing lesson.

Use the left mouse button for tools. Right-drag always orbits. Wheel zoom remains available. Click a name to travel with any tool. With Hand, double-click a planet to visit. Esc returns to Hand.

For a first throw, clear the scene, pause, place Earth on the left, choose Mars in Bodies and place it on the right. Switch to Hand, drag Mars toward Earth and release while moving. A highlighted target and impact estimate indicate an assisted launch. Alternatively click Mars once, then pull back its small gold handle. Resume if you paused. The solver receives only the initial velocity.

| Group | Tool | Gesture |
| --- | --- | --- |
| Move | Hand | Click to select. Drag to pick up. Release still to place in local orbit or moving to throw. Shift-drag moves vertically. |
| | Launch | Pick a projectile, impact speed and angle, then click the target. The default is the mutual escape speed rounded up to 0.1 km/s. |
| | Pull | Hold on matter and move away. Shift reverses the force. |
| | Spin | Sweep an arc around the centre. Reverse direction to slow the spin. |
| Create | Bodies | Choose a body or load a fresh Solar System. Click for local rest or orbit. Drag to launch. |
| | Swarm | Draw a stroke in the flight direction of the rocks. |
| | Ring | Drag outward to choose a ring's span. Select rock or ice. |
| | Sculpt | Paint one or more strokes. Press Space or Release to gravity to begin the collapse. |
| Destroy | Laser | Hold and sweep across a surface. Hold in one spot to drill. |
| | Slice | Draw a line through matter. The slider controls separation speed. |
| | Bomb | Choose surface or core, then hold to charge and release. |
| | Black hole | Click to drop one. Click an existing hole with the same tool to remove it. |
| Transform | Mass | Select a body. Change its mass and radius independently. |
| | Heat | Hold to heat. Hold Shift to cool. |
| | Material | Choose rock, iron, ice, lava or gas and click a body. |
| | Clone | Drag a copy away from a body. |
| Universe | Gravity | Change the global multiplier from 0× to 10×. The reset button restores 1×. |
| | Supernova | Click a star. When no star exists, the first click creates one. |
| | Antimatter | Drop a parcel on or near a surface. |
| | X-ray | Select a body. Turn the section plane with the slider. Switch tools to close the view. |

**P** switches to individual solver particles coloured by origin, with a count and frame rate. **Replay** reopens recent world states in slow motion. Orbit freely while watching. **Live** restores the present. **Scenarios** replaces the editable scene with one of twelve initial conditions. Restart still returns to the original sandbox copy.

## Implementation

- `src/catalog.js`, `src/camera.js` and `src/render.js` handle elements, camera-relative coordinates and the native WebGPU rendering passes. The drawing chart never supplies a mass, physical distance or gravitational acceleration to the solver.
- `src/dynamics.js` integrates rigid objects with bounded, double-precision kick–drift–kick steps. `src/impact.js`, `src/aim.js` and `src/transfer.js` construct initial conditions and predict trajectories.
- `src/matter.js` prepares settled, two-layer interiors. `src/shaders/matter.wgsl` computes softened mutual gravity, compact-support kernel density, pressure, shock viscosity, heating and cooling. Close groups share a local, translating frame. Origin tags survive separation and mixing.
- `src/shaders/volume.wgsl` and `src/shaders/fluid.wgsl` reconstruct a moving surface from those particles. Low-strain neighbourhoods transport the original texture coordinates. Damaged regions use the local density and energy. Display grains are suppressed in particle view.
- `src/grains.js` and `src/shaders/gravity.wgsl` advance ballistic particles. A settled remnant retains its parcel distribution. The clock slows when a pressure solve cannot keep up.
- `src/actions.js`, `src/interactions.js`, `src/sandbox.js`, `src/scenes.js` and `src/sculpt.js` implement the tools, recording, clock control and starting configurations. No simulation outcome or input recording is part of the app.

## Verification

```sh
npm test
npm run test:gpu
node scripts/diagnostics.js
node scripts/offline.js
```

The first command uses Node. The others open installed Chrome and require WebGPU. Build once before running the production tests. Each script starts and closes its own local server if needed. The solver probes use separate test pages. They are excluded from the web release.

| Command | Check |
| --- | --- |
| `node scripts/profile.js` | Record DevTools animation callback intervals during normal rendering. |
| `node scripts/input-check.js` | Switch projectiles, take the camera back and select a manual speed during impact. |
| `node scripts/targets.js` and `node scripts/fragments.js` | Try the tools on the Moon, Earth, Jupiter and loose grains. |
| `node scripts/state-check.js` | Compare paused frames across replay, restart and leave. |
| `node scripts/recovery.js` | Check the missing-WebGPU message and device restoration in isolated browser contexts. |
| `node scripts/shell-check.js` | Measure a supernova passing a cloud of ballistic grains. |
| `node scripts/repeat-impact.js` | Drive three successive lunar impacts into one remnant. |
| `node scripts/build.js --compare` | Rebuild separately and compare every file with the existing distribution. |
| `node scripts/delivery-check.js` | Test the capture gallery, root file and local development entry. |
| `node scripts/validate.js` | Check stills, decode both recordings, check logs and generate the release manifest. |

### Watching the supplied movies

In the [free throw](verification/free-throw.webm), watch the Hand release at about 10 seconds and the glowing seam at 14 seconds. To inspect particle mode in the [toolbox movie](verification/toolbox.webm), pause at the following times. The timestamps refer to the video, which includes loading. The event logs start when the application is ready.

| Ring | Sculpt | Laser | Slice | Bomb | Supernova | Antimatter |
| --- | --- | --- | --- | --- | --- | --- |
| 0:48.4 | 0:56.8 | 1:01.8 | 1:09.3 | 1:15.9 | 2:03.4 | 2:09.1 |

### Reproducing the captures

The following sequence replaces the corresponding files in `verification/`. It drives the visible app. Timings vary with the GPU. The longer tool recording takes over two minutes. Recording requires the Playwright FFmpeg binary. The two supplementary views show the returning Moon-impact stream and the parabolic encounter from the black hole preset.

```sh
npx playwright install ffmpeg
node scripts/capture-observation.js
node scripts/capture-sandbox.js ui grazing fast hole tools
node scripts/reframe.js
node scripts/debris.js lunar
node scripts/black-hole.js
node scripts/film.js free-throw
node scripts/film.js toolbox
node scripts/validate.js
```

See [verification/NOTES.md](verification/NOTES.md) for test conditions, reference comparisons and limitations.
