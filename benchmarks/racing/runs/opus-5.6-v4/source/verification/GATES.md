# Gate log

Each gate records what was run, what failed on the way, and what was fixed before moving on. P1 and P2 were written when they were passed. P3 to P6 were built and reviewed in this order too, but their entries were written up afterwards from the working notes; the pictures they name are the final ones.

## P1 — Skeleton & Handling — PASSED

Evidence: `gates/p1.json` (browser run with real key events), `gates/p1-map.png`, `gates/p1-road.jpg`.

| Check | Result |
| --- | --- |
| `validateWorld()` | 0 errors; terrain ≥ 0.27 m below the carriageway, largest step beside the road 0.128 m (stone kerb), bank 5.3°, grade 7.6 %, min radius 30.1 m, length 3462 m |
| Steering, 86 km/h, 0.6 s | `D` → +3.57 m to the right, 24.7° clockwise; `A` → exact mirror image |
| Nitro | +17.1 % acceleration over 2.5 s, meter 1.00 → 0.41 |
| Lap | 101.5 s for the test driver at 95 % of the grip-limited pace |
| Skidpad (flat, headless) | 30 m: 73–75 km/h, 35 m: 79–80 km/h, 40 m: 84–85 km/h |
| Invariants | 0 safety resets, 0 automatic resets, chassis never closer than 0.44 m (centre of mass) to the ground |

Defects found and fixed in this gate:
1. First layout lapped in 1:26, below the 1:45 floor: gentle bends were straightened by the 11 m road. The layout tool now works from corner vertices with explicit radii (30–40 m in the village and hairpins).
2. Beach height profile leaked 300 m inland and flattened the village plateau: confined to the shore strip.
3. Terrain poked 15 cm through the bridge abutment: clamped under the deck.
4. A 2 m banding pattern on the asphalt came from the lighting gradient inside the scan (albedo and normal): both are high-pass filtered against their own mip level.
5. Straight-edged false shadow over the south-east: the static shadow map was rendered before the first world-matrix update.

## P2 — Pipeline, Hero Cars & Cockpit — PASSED

Evidence: `gates/p2-s2.jpg`, `gates/p2-s15.jpg`.

Running on High: HDRI sky + PMREM for both modes, own CSM (3 dynamic cascades at 2048² plus one static), half-resolution GTAO applied to the indirect share only, AgX, 4× MSAA HDR target followed by SMAA, bloom, sun shafts, background-only motion blur, live reflection cube.

| Car | LOD0 triangles (body + cabin + driver + wheels) | Panels / parts | Notes |
| --- | --- | --- | --- |
| Vento GT | ~215,000 | 54 | long bonnet, fastback, ducktail, quad exhausts |
| Rana RS | ~230,000 | 64 | upright hatch, bolt-on flares with visible bolts, two-plane roof wing |

The final build has 205,840 and 218,044 triangles at LOD0 (`scene-stats.json`).

Defects found and fixed in this gate:
1. The cabin volume had no lower bound and swallowed sills and tail.
2. Vertical striping on the rear bumper was shadow acne under grazing sun: shadows are now cast by a coarse shell 3 cm inside the paint.
3. Moulded box flares had wobbling edges (step steeper than the mesh): rebuilt as swept bolt-on parts.
4. Lathe and tube primitives were wound backwards, so the near half of each tyre was culled: winding is now checked against the normals for every triangle.
5. Instrument cluster was hidden behind the dash hood; footwell had a gap to the road; wiper tips and dash corners pierced the body.
6. First frame sampled the shadow atlas before it existed (39 WebGL errors): reflection pass moved behind the shadow pass.

Against Ref 11, still weaker: contrast in the blacks, no fine surface dirt, plainer background (nothing built around the grid yet).

## P3 — Waterfront Vertical Slice (Z1) — PASSED

Evidence: `s1-reta-orla.png`, `s3-praia-espuma.png`, `compare/s1.png`, `compare/s3.png`, sweep 0–800 m.

| Check | Result |
| --- | --- |
| `validateWorld()` | 0 errors |
| Road surface | two scans at 2048², 16× anisotropy, cracks, rubbered line, seams, worn paint, sand drifts and gravel inside the road shader |
| Shore | dry sand → wet sand → foam → depth-tinted sea, rocks with foam rings |

Defects found and fixed in this gate:
1. Street furniture and the pavement apron left a 0.18 m step beside the road, above the 0.15 m limit: the apron now only exists along built-up edges.
2. A pale strip on the horizon and a pit below sea level inside the bay: the inside/outside test of the coast line failed far from the shore. Replaced by an even-odd test on an outline closed 9 km out.
3. Backlit shrubs and dry grass turned white: the light passing through leaves was limited per colour channel, which removes the hue. It is limited by brightness now, and single blades pass less light than crowns.
4. Letters with overlapping strokes lost their inner bars at HUD size (8 looked like 0): overlaps are removed when the font is built.

Against Refs 01, 02 and 04, still weaker: dust in the air, variety of the foam, stones under the water. Details in `REPORT.md`.

## P4 — Zones 2–4 & Night Mode — PASSED

Evidence: `s4` to `s7`, `s11`, `s13`, `s14`, `compare/s4.png` to `compare/s7.png`, `scene-stats.json`.

| Check | Result |
| --- | --- |
| `validateWorld()` | 0 errors, 314 buildings without overlap |
| Village | 313 units in 11 archetypes, three rows deep, 16 alleys, plaza, church |
| Woods | 6 tree species, shrubs, ground cover; four-arch viaduct |
| Night | up to 4 SpotLight headlights, 152 street lamps, lit shop fronts and windows, floodlit gantry and church |

Defects found and fixed in this gate:
1. The bridge footway was 0.153 m high, over the limit: 0.10 m now.
2. Plaster repeated visibly, shaded walls went navy blue, hills looked like dunes and kerb faces were stretched: second rotated sample, warm bounce light, new relief, corrected coordinates.
3. The night sky had a vertical seam: one value of the source image exceeded half-float range and rescaled a strip. Values are capped before encoding.
4. The moon glowed like a sun over a grey horizon, close to day-for-night: compact moon, darker sky, stars, moon track on the sea.
5. A second row of retaining walls below the overlook read as an unfinished fortress: removed, the slope is natural.
6. Up to 2,160 draw calls: building scans share one array material, terrain tiles are merged. 17.9 → 9.5 ms per frame.
7. The audit found stretches without a single prop in Z2 and Z4: marker posts, hectometre stones, bales, fences, log piles, marshal posts and bridge hoardings. The poorest 100 m now have 19.

Against Refs 02, 05–08, 10 and 14, still weaker: no people, no separate light shafts between trunks, smooth lower cliffs.

## P5 — Race, AI, Audio & HUD — PASSED

Evidence: `logs/1` to `logs/7`, `audio-volta.wav`, `volta.webm`, `s8-disputa.png`, `s15-cockpit.png`.

Defects found and fixed in this gate:
1. Rivals clipped kerbside bollards and ran wide when side by side: bollards moved back, corner speed follows the lane a car really drives.
2. Races were processions: pace now only affects corners and braking, power is equal on the straights.
3. A car could end on its roof against a wall: righting moment beyond 21° of tilt.
4. The gearbox hunted between two gears and nitro stuttered near empty: demand filter and minimum time between shifts.
5. **Found by the automated run:** the first key press created the audio context but not yet its buses; the click sound threw and the menu did not react.
6. **Found by the audio capture:** the echo on the bridge had a resonance inside its feedback loop, grew without limit and silenced the game after the first crossing. The resonance sits behind the loop now, and the limiter drops samples that are not finite.
7. The cockpit was nearly black, a spoke covered the speed, digits had different heights: more light, speed in the centre, new digits. The bonnet number was upside down for a viewer in front of the car.
8. **A check that could not fail.** "Zero tunnelling" read a counter that nothing ever increased. Now every physics step tests whether the middle of a car got across a barrier that stands in its way (and resets the car if so), and a stress test rams the barriers every 20 m around the circuit at 270 km/h with nitro. The first run found a car slipping past the open end of a garden wall: cars are tested with their four corners, and the wall end sat between two of them. Open ends and sharp corners now have a round core.
9. The same work uncovered **sticky walls**: where two houses adjoin, their hidden side walls stopped cars that scraped along the fronts. Of 4,164 test runs, 63 ended up more than 0.9 m deep in a house wall, now none. A lamp post clipped with the corner of the bumper cost 83 % of the speed (median), now 22 %.
10. The guardrail before the bridge bent outwards behind the parapet and steered sliding cars into the end of the stone wall: it is tied to the parapet now. Rounding had also turned some rail ends towards the road.
11. On the Rana RS the nitro flames came out of the middle of the bumper, not out of the tailpipes: model and flames read the same positions now.

The barrier stress test (8) and the memory check of P6 (8) were first run against deliberately broken code to make sure that they do fail.

## P6 — Polish & Optimization — PASSED

Evidence: `REPORT.md` (tests, frame rates), `sweep-sheet.png`, `s10-baixa-vila.png`.

| Village, RTX 3070 Ti, 1080p | Before | After |
| --- | --- | --- |
| High, processor time per frame | 12.8 ms | 7.2 ms |
| High, graphics time per frame (Golden Hour / Night) | 7.5 / 9.0 ms | 4.0 / 5.3 ms |
| Low, graphics time per frame (Golden Hour / Night) | 2.5–3.0 / 4.5 ms | 1.3 / 1.6 ms |

The graphics times were measured with nothing else using the card, before the last changes to leaves, beach and ravine; `REPORT.md` has the later, disturbed measurements.

What was done: crack-free terrain levels per tile, plants culled by cell, one shadow caster per plant, boulders in instance lists, separate shadow materials for instanced meshes, leaner shaders and two headlights on Low, build data released after upload (live memory in a race 1,060 → 690 MB), 38 % less garbage per frame (962 → 594 KB).

Defects found and fixed in this gate:
1. The leaner rock shader of Low did not compile, so terrain, cliffs and boulders were missing there. The audit now checks every shader program on both presets, day and night.
2. From 16 m on, rivals had no mirrors, wing, box flares or light bar: these parts stay at every distance now.
3. The invisible shadow shell of the cars had a shader that never linked.
4. The lap video could not be searched: durations, sizes and an index are written after recording.
5. **Leaves lit from behind were white, not green.** Looking towards the sun one sees the sunlit side of a leaf from behind; there the mirror term of the shading model rose to 100 %. Light that comes through a leaf has no gloss: crowns, shrubs and grass now glow yellow-green, twigs stay dark.
6. Sparks looked like flying wooden sticks and hung in the air in front of the camera: they keep most of the speed of the car now, are one to three pixels wide and stay orange.
7. The ravine under the bridge was covered with road gravel because the ground shader only knew the distance to the road, not that it lies 17 m above the ground there. It has scree, boulders and a brook now; the beach got shingle in several colours and a line of washed-up sea grass.
8. The memory test compared object counts with a guessed limit and failed on a clean run. It now lists what is on the graphics card and is used by nothing any more, which exposed a small leak (the flame shapes of every race).
9. A frame-rate run was spoiled by another program measuring at the same time. The runner now measures how many processor cores other programs use, waits for a calm moment, repeats disturbed runs and lets the three runs with the least outside load count.
10. The field of view of the chase camera kept a trace of whatever was shown before: S5 and S10 differed by 0.1°, and the picture widened after leaving the cockpit. It is set at once now.

