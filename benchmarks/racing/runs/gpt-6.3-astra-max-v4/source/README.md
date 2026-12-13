# Porto Lume

A single-player 3D coastal road race for desktop Chrome and Edge. The two cars are the Orsa GT fastback and the shorter, high-roof Vela RS. Both share the same 120 Hz front-steering bicycle simulation as the five competitors.

## Play

Run `npm start` at the project root and open [the local circuit](http://127.0.0.1:4173/). The compiled game needs no internet connection. You can also point any local HTTP server at the static build directory. Opening index.html as a file bypasses the server and prevents the browser from loading local resources.

Choose Drive, a car and number, then Race setup. Pick 3 or 6 laps, Easy, Normal or Hard, Golden hour or Night and High or Low. The sun setting is fixed for the race. Audio unlocks on the first menu action. Gamepad driving uses the standard browser mapping.

| Action | Keyboard | Controller |
| --- | --- | --- |
| Accelerate | W or up | RT |
| Brake / reverse | S or down | LT |
| Turn | A / D or left / right | Left stick |
| Mini-nitro | Either Shift | A, X on a PlayStation pad, or RB |
| Toggle cockpit | C | Y / Triangle |
| Pause | Escape | Start |

Charge returns with speed on a clean line and faster in a controlled slide. The tachometer changes color near the shift point. The cyan segmented strip below it shows remaining boost. A missed gate or driving beyond the road allowance invalidates the lap. The approximation symbol in the results indicates a projected time for a car still racing.

## Build and verification

Use Node.js 24 and npm, a WebGL2-capable desktop browser with hardware acceleration, and the supplied reference directory at `brief/racing-v4/refs/`. On a development machine run `npm ci`, then `npm run verify`. The harness launches a loopback server and a clean Playwright browser context. It prefers installed Chrome, then Edge, then Playwright Chromium. On a system without a browser, install Playwright Chromium with `npx playwright install chromium`. Initial tool installation may need a network connection. The installed test suite reads its media locally. The full lap is recorded in real time. The remainder of the races advances in fixed simulation steps between sampled renders.

Run `npm run build` to rebundle the game. The only external runtime library is Three.js. Assets are in `assets/`, the source modules are in `src/` and test programs are in `tools/`. See [asset provenance](ASSET-LICENSES.md), [gate notes](verification/GATES.md) and [verification results](verification/REPORT.md).

## Scope of the evidence

The circuit follows the closed cubic spline in track.json. Road triangles, terrain strips, arc lengths and vertical surface tests are shared. Chassis pitch, roll and wheel travel are visual responses to the wheel contacts. The model constrains the vehicle to the ground and uses a lateral barrier envelope. It does not simulate rollover. The graphics use photographed materials and authored geometry. Environment reflections use static HDR panoramas, and ocean reflections approximate the shoreline. The six engine layers share a recorded source with pre-shifted pitches. Two other loop recordings supply load and overrun. Music is optional in the brief and no music track is included.

<!-- results -->
## Measured locally

ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Ti (0x00002482) Direct3D11 vs_5_0 ps_5_0, D3D11) · AMD Ryzen 7 5700G with Radeon Graphics          · Chromium 150.0.7871.127 · 1920 × 1080

| Quality | Light | Internal | Frames | Average FPS | 1% low FPS |
| --- | --- | --- | ---: | ---: | ---: |
| High | Golden hour | 1920 × 1080 | 352 | 66.29 | 49.69 |
| High | Night | 1920 × 1080 | 339 | 63.85 | 33.36 |
| Low | Golden hour | 1382 × 778 | 386 | 72.69 | 49.75 |
| Low | Night | 1382 × 778 | 381 | 71.62 | 49.75 |

The figures cover this PC with hardware accelerated WebGL2. Neither a 3060 nor integrated graphics was tested. Static web payload is 52.84 MB.
