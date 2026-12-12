# ALBA STRADA · Cala d’Oro

A single 3.456 km coastal road race for desktop browsers. Choose the Veloce GT or the Rivale RS, a race color and number, three or six laps, difficulty, Golden Hour or Night, and High or Low graphics. Five other cars run the same fixed-step vehicle model.

## Play

The ready-to-serve folder is **dist**. Serve that folder with any local static HTTP server. The web build contains its own code, textures, skies and audio. It needs no account or runtime network connection. Use a recent WebGL2 browser with hardware acceleration.

With Node.js installed, run this command from the project root.

```sh
npm start
```

Open [the game](http://127.0.0.1:5173/) on the same machine. A second option is to serve just the extracted web build with Python from inside the directory containing index.html.

```sh
python -m http.server 5173 --bind 127.0.0.1
```

Wait for shader preparation, click **Start race**, pick the car and select **Race setup**. **To the grid** begins a short flyby and countdown. Sound starts with a user gesture. Press Esc for pause, restart, settings or main menu. Settings include the graphics preset, bindings and separate master, effects and music levels. Music is a short sampled menu and results motif.

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Accelerate | W or ↑ | Right trigger |
| Brake and reverse | S or ↓ | Left trigger |
| Steer | A / D or ← / → | Left stick |
| Hold mini-nitro | Either Shift | A, X or right bumper |
| Chase or cockpit | C | Y / Triangle |
| Pause or resume | Esc | Start |
| Navigate, select, back | Arrows, Enter, Esc | D-pad, A, B |

Brake before the tight left on the climb. The car responds to short steering inputs at speed. Clean fast driving and controlled slip refill the nitro gauge. Race position follows the centerline through the 55 sequential checkpoints. An approximate sign in results marks projected finish times.

## Reproduce

Use Node.js 22.12 or later and npm. The verification machine needs network access for a fresh npm install and the initial Playwright Chromium download. The locally served game is checked for remote requests. Allow space for a 1080p recording, a stereo WAV, screenshots and comparison sheets. The script expects the original reference pack in racing-v4/refs alongside the source. No comparison image is included in dist.

```sh
npm ci && npm run verify
```

In Windows PowerShell 5.1, run the two commands on separate lines, proceeding after a successful install. The command builds the static site, starts a temporary loopback server, launches Chromium, plays the race journeys, records one lap at real speed, and saves measurements to verification. The other laps use accelerated fixed ticks. The menu is operated through Playwright and the test driver supplies ordinary steering, pedal and boost inputs. The race implementation has no playable autopilot mode.

- `npm run build` bundles the modules, writes game.js and refreshes dist.
- `npm test` runs the handling, nitro and track geometry checks.
- [Verification report](verification/REPORT.md) and [gate log](verification/GATES.md) document the results.
- [Gallery](verification/gallery.png), [full lap](verification/volta.webm), [audio](verification/audio-volta.wav) and [two-preset sweep](verification/sweep-sheet.png) are local evidence.
- [Source licenses](ASSET-LICENSES.md) and [software notices](THIRD-PARTY.txt) cover the bundled assets and libraries.

## Tested performance

AMD Ryzen 7 5700G with Radeon Graphics · ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Ti (0x00002482) Direct3D11 vs_5_0 ps_5_0, D3D11) · Chromium 141.0.7390.37

The viewport is 1920 × 1080. Low renders at 68% internal resolution on each axis. Measurements use uncapped Chromium animation frames in the village with five opponents.

| Preset | Lighting | Internal pixels | Frames | Average FPS | 1% low FPS |
| --- | --- | ---: | ---: | ---: | ---: |
| High | Golden hour | 1920 × 1080 | 718 | 89.59 | 44.47 |
| High | Night | 1920 × 1080 | 571 | 71.37 | 34.23 |
| Low | Golden hour | 1306 × 734 | 688 | 85.92 | 23.47 |

The named reference GPU and an integrated graphics device were not available for separate measurements. The controller tests used standard-layout input samples. An actual controller was not tested. Exact frame timing depends on the browser and GPU load. The foliage uses photographic cutouts on modeled branches. Reflections use environment lighting and a shoreline height survey. Nearby pools of light are prioritized over distant ones. Vehicle contact uses a planar hull resolved against the banked surface with vertical suspension travel. The tire noise is edited friction audio.

## Project layout

The control points, widths, banking, grid, bridge and zone boundaries are in [track.json](track.json). [Route sampling](src/route.js) feeds the [shared mesh and height queries](src/ground.js). [Vehicle integration](src/drive.js) and [race logic](src/competition.js) are independent of render rate. The [art pipeline](src/render.js), [trackside](src/trackside.js), [cars](src/car.js), [instruments](src/hud.js) and [mixer](src/sound.js) are local modules. All web assets are already bundled. The optional source preparation tools in scripts are not required to play, build or verify.

