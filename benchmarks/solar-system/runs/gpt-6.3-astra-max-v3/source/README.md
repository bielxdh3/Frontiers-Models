# Orbitarium

A desktop WebGPU observatory and a gravity sandbox. The first view is an orbital sunrise. Click or press a key to skip to the system. English and Brazilian Portuguese follow the browser locale.

## Run locally

The ready-to-serve app is in [dist/](dist/) and in the standalone Orbitarium-WebGPU.zip. When starting from the source archive, run `npm run build` once to create dist/. Use a recent desktop browser with hardware acceleration and WebGPU. Run the following from the project folder with Node.js 22 or later.

```sh
npm start
```

Open [the local site](http://127.0.0.1:5173/). Running the server and the app needs no dependency installation or internet connection. The server listens only on loopback. Stop it with Ctrl+C before starting another server on the same port.

For another static server, serve the contents of `dist/` at any path on localhost or HTTPS. The app uses native ES modules, local files, and WebGPU. Opening the HTML directly with a file URL will interfere with module and shader loading.

## Controls

| Action | Input |
| --- | --- |
| Fly to a world | Click a body or name. In the sandbox, double-click with Hand or click a name. The planet info panel also has moon links. |
| Orbit and zoom | Drag in observation, or right-drag in either mode. Scroll to change distance. |
| Free flight | W and S move forward and back. A and D strafe. Q and E descend and rise. Shift accelerates. Drag to look. |
| Return to the system | Home or Overview |
| Time | Space toggles pause. Drag the speed slider to hold a rate. The label reports achieved speed while running. |
| Hide interface | H |
| Cancel | Esc interrupts travel and returns to Hand in the sandbox. |
| Inspect matter | P switches between the shaded scene and one point per simulated grain. The readout includes particle count and frame rate. |

## Your first impact

1. Enter the sandbox. Clear all, select Bodies, and click a little left of center to place Earth.
2. Choose Mars in the catalogue and click to the right of Earth. Pick Hand.
3. Press on Mars and drag it toward Earth. A highlighted target and an impact estimate appear. Release while moving to throw. You can also pull the small crosshair back to aim.
4. Right-drag to see the impact from another angle. Try P, X-ray, or Replay. Click Replay again to return to the present.

A click with Hand selects. Release a drag while stationary to place the body. Movement normally stays in the orbital plane. Hold Shift for movement in the camera plane.

| Group | Tools |
| --- | --- |
| Move | **Hand** grabs or aims. **Launch** selects the impactor, speed, and angle. **Pull** attracts nearby material and Shift reverses it. **Spin** adds rotation as you drag around a body. |
| Create | **Bodies** places or throws catalogue objects. **Swarm** launches rocks along a stroke. **Ring** sets a belt by dragging outwards. **Sculpt** pauses time while you paint. Press Release or Space to let gravity act. |
| Destroy | Sweep **Laser** across a surface. Draw a **Slice** across the body and adjust separation. Hold **Bomb** to charge a surface or core blast. Click with **Black hole** to place one and click it again to remove it. |
| Transform | **Mass** changes mass and radius. **Heat** warms matter and Shift cools it. **Material** changes composition. Drag with **Clone** to copy a world or a detached clump. |
| Universe | **Gravity** sets the global multiplier. **Supernova** detonates a star. **Antimatter** consumes matter where it lands. **X-ray** rotates a viewing plane through the interior. |

Restart restores the entry copy. Leave restores the original observation state. Clear all, Restart, loading a scenario, and entering the sandbox reset gravity to 1×. The question mark reopens the first-throw hint.

## Two black-hole encounters

Open Scenarios and choose Planet and black hole for the parabolic flyby. The separate spiral shot uses a bound orbit that you can build with the tools.

1. Clear all, choose Black hole and set the mass to about 150 Earth masses. Place it a little left of the center.
2. Choose Bodies, Earth, and In orbit. Place Earth about 22,000 km away, roughly 22% of the screen width to the right at the initial empty-space zoom on a 16∶9 screen.
3. Right-drag down to tilt the orbital plane into view. Scroll back a little. The inside edge orbits faster than the outside edge, drawing the disruption into a spiral. P shows the simulated samples.

## Source and tests

The simulation uses kilometres, seconds, and gravitational parameters. `src/math.js` advances body centers. `src/targeting.js` fits a release velocity for a moving destination. `src/matter.js` and `src/matter.wgsl` settle and advance local particle clouds. `src/renderer.js`, `src/scene.wgsl`, and `src/post.wgsl` draw the scene in WebGPU. Texture vertices follow weighted offsets from nearby simulated particles. `src/fragments.js` identifies gravitationally bound components, measures their spin, and reconstructs their surfaces. Disconnected debris remains in the gravity solve. `src/orbits.wgsl` advances the sandbox asteroid population. `src/stellar.js` handles the transfer of stellar gas near a black hole.

```sh
npm run build
npm test
```

Both commands use Node built-ins. Development tools for the browser checks require `npm ci` and installed Chrome. Run `npm run dev` to serve the whole source folder, including the built copy under `/dist/`. In another terminal, run `node scripts/verify.mjs` for the Portuguese offline check, or `node scripts/solver-check.mjs` for the separate numerical collision exercise. The latter uses a diagnostic plot of positions read back from WebGPU. It is outside the app. Run `node scripts/measure.mjs` for energy and orbital diagnostics, or `node scripts/recovery.mjs` to simulate loss of an individual GPU device during a paused encounter.

The capture scripts use headed Playwright. `scripts/observe.mjs`, `scripts/sandbox.mjs`, and `scripts/detail.mjs` write the screenshots. `scripts/matrix.mjs` exercises the tool controls. To record again, install Playwright's recording binary with `npx playwright install ffmpeg` and run `node scripts/record.mjs free-throw` or `node scripts/record.mjs toolbox`. The targeted shots of Earth and Mars are captured by `scripts/closeups.mjs` and the laser and heart by `scripts/surface.mjs`. `scripts/late.mjs` follows the late return and repeated shots. These commands overwrite the corresponding evidence. Timing and outcomes depend on the machine.

All converted assets ship with the source. The optional `scripts/maps.mjs` import step expects the original Solar System Scope downloads in `output/maps/` and the supplied NASA photos in `refs/open/`. The optional `scripts/terrain.mjs` step uses the two additional NASA files listed in the credits, saved as `output/maps/mola.img` and `output/maps/PIA11145.jpg`. No raw downloads are needed for the build.

Open the [capture gallery](verification/index.html) to play both recordings and browse the original images. See [asset credits](ASSET-LICENSES.md), [verification and limitations](verification/NOTES.md), and [reference comparisons](verification/compare.html). The comparison page reads the original benchmark references from the adjacent `refs/` folder.
