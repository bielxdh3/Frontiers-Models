# Racing V4 completion design

## Intent and approved scope
Complete the closed-scope Costa Azzurra vertical slice defined in `racing-v4.md`: a procedural coastal circuit with two authored cars, five equal-physics AI opponents, Golden Hour/Night, chase/cockpit cameras, mini-nitro, three/six-lap races, real CC0 engine samples, a commercial-style interface, and reproducible evidence. No new modes or features.

## Decisions already made
- Preserve Three.js 0.156.1, three-csm 4.2.1, SSAO, ACES, SMAA/MSAA, and the P1/P2 physics and car models.
- `track.json` remains the only circuit source. Every prop/building/plant is placed by spline arc length/lateral offset and grounded against the shared heightfield.
- Use deterministic procedural geometry only. External files are limited to locally bundled CC0 textures, HDRIs, and audio.
- Execute inline in the existing non-git project; no worktree or commits are possible. Browser captures and logs are the durable progress ledger.

## Approaches considered
1. Continue the established modular Three.js implementation, adding a shared material library and zone builders. This preserves verified work and gives runtime access for the required audits. **Selected.**
2. Replace the runtime with a larger engine or ECS. Rejected: needless migration, new dependencies, and risk to the P1/P2 gates.
3. Bake scenery or use downloaded models. Forbidden by the specification.

## Implementation
- `MaterialLibrary` loads file-backed albedo/normal/roughness sets, records source/dimensions/anisotropy, and owns road shader layers, triplanar rock, and foliage translucency/wind.
- `Waterfront` builds a spline-relative beach/shore, depth-colored animated water, shoreline/rock foam, seaside barriers, gantry, grid and coastal props. `Cliffside`, `Village`, and `Woods` add zone-specific geometry in that order.
- `RaceSession` owns six cars, countdown, checkpoints, position, pause/restart/results and deterministic autopilot. `GameUI` owns menu → garage → setup → intro → race → results plus accessible controls and graphical HUD.
- `AudioSystem` uses continuously playing stationary RPM-band recordings, separate buses, synthesized only UI transients, and a real post-limiter capture tap.
- Debug APIs expose reproducible screenshot poses, state transitions, runtime statistics, quality/lighting controls, and deterministic fast simulation. They do not replace playable controls.

## Verification and acceptance
Each gate must run world validation, inspect its captures against references, and record at least three concrete differences before advancing. Final verification runs from a clean install, exports all S1–S15 shots/comparisons, 25 m sweep, full-lap video/audio, live scene stats, test logs, performance measurements and known limitations. Hardware-specific 60 FPS targets cannot be certified on SwiftShader; report the measured environment honestly.

## Builder latitude
Tune exact camera positions, mesh densities, colors, lamp placement and sound levels from captured results without changing scope. If a licensed source URL is unavailable, select another CC0 asset from the allowed providers and record it; never substitute procedural primary textures.
