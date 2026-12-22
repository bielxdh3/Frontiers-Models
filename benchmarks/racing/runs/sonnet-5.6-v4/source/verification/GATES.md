# Gate log (spec §12)

**How this log was kept.** The work was not built as strict gated slices in the §12 order:
rendering, audio, menus and HUD were built together, and the automated gate checks came
afterwards. This log was compiled at the end from the working history, and each defect
(mostly found by comparing captures with the references) is filed under the gate it
belongs to. That is a deviation from §12, recorded here rather than hidden.

Current evidence for each gate comes from `npm run verify` (see `REPORT.md`, `logs/`).
"Open" lists what still falls short at each gate; the screenshot-by-screenshot
differences are in `REPORT.md`.

## P1: skeleton and handling

Must pass: `validateWorld()` clean, steering direction, a full drivable lap, overhead map.
Evidence: `logs/world.log`, `logs/controls.log`, `s12-mapa.png`.

Found and fixed:
- Handling retuned after test laps: base friction 1.34 → 1.28, extra low-speed grip for tight corners.
- Engine power and gearing trimmed so a lap stays inside 1:45–2:30.
- Nitro first felt weak (raised to 1.3×); measured over 60–140 km/h it then gave about +31 % acceleration, above the spec's 15–25 %. It is now 1.18× (+19 %), with the same +18 km/h top speed. The world suite checks both numbers; its earlier 2 s window had passed 1.3× because gear changes hid the gain.
- Road width set to 12 m.

Open: none failing.

## P2: pipeline, hero cars, cockpit

Must pass: S2 against reference 11 (no hood warping, no tyre clipping), clean S15 with a turning wheel.
Evidence: `s2-grid-3-4.png`, `s15-cockpit.png`, `scene-stats.json` (cars).

Found and fixed:
- Paint read pink with banded shading; headlamps looked flat.
- A shading artefact on the Aurora hood.
- Tail lamps rendered black, then flat red decals; they now have LED cells.
- Cockpit mirrors were blank; they now show a rendered rear view.
- The instrument cluster's unlit LCD segments read as extra digits.
- Paint read satin: the sky scan has no ground, so the lacquer had no horizon to reflect. Cars now reflect the sky over dark ground, with a stronger clearcoat.
- Rims and brake discs vanished into black wheel wells; tyres had no tread normal map; geometric shoulder grooves caused black blotches.
- Nitro flames were white balls; they are now a blue core inside an orange tongue.

Open: paint reflects only sky and ground (no scene reflections); shallow wheel dish; small wing and plain front intake against reference 11.

## P3: waterfront slice (zone 1)

Must pass: S1 and S3 against references 01, 02, 04.
Evidence: `s1-reta-orla.png`, `s3-praia-espuma.png`.

Found and fixed:
- S3 glare and blown-out foam; foam drawn in rings, then as marble swirls. It is now clumped froth with a ragged leading edge.
- The sea looked flat and brown toward the horizon, then showed ruled horizontal lines; it now has wind lanes, teal shallows, swell in broken groups and wave detail that fades with distance.
- The water was a flat plane hovering about 20 cm over the sand (a glass edge through the rocks), and sea rocks hung above the seabed. The shore band of the sea mesh now rides the swash, the beach runs into the water without a step, and rocks have footings down to the bed.
- A guardrail glowed.
- On Low, a tar joint in the road read as a thin dark line across the foreground.

Open: foreground shallows grey-teal; no spray or splash; boulders alike and sand uniform; palms sparser than reference 01.

## P4: zones 2–4 and night

Must pass: S4–S7, S13, S14, `validateWorld()` clean, no floating decals or open seams.
Evidence: `s4`–`s7`, `s13`, `s14`, `sweep-sheet.png`, `logs/world.log`.

Found and fixed:
- Shop windows were flat glass; they now have interior mapping.
- Parasols, awnings and painted walls had no texture detail (found by a material scan).
- Some stretches had fewer than 12 non-plant props per 100 m.
- Guardrail posts stood on bare ground; they now have concrete footings.
- The cliff overlook did not show the zone 1 shore below (S4); the hillside under its sight line is now lowered, with soft edges.
- Flat ledges on the cliff face showed as tan soil cards.
- Single bright pixels bloomed into white orbs: anti-aliasing pushed terrain blend weights negative.
- The cliff face was smooth; it now has jutting rock beds and fissures.
- Night mirrors glowed; headlight pools were reworked (stacked pools on the grid blew the road out to white); headlights got a volumetric glow; the moon's path on the sea was too faint to see.
- The sky was featureless; clouds are now baked into it, so reflections and ambient light see them too.
- Village shade was flat and blue; a warm bounce light fills it.
- Hillsides were one tan tone; scrub, red soil and rock outcrops now break them up.

Open: shallow cliff relief; alpha-card foliage and sparse understory; smooth, low hills; one pine form repeats; no light shafts or dust; no people or parked cars.

## P5: race, AI, audio, HUD

Must pass: the §13.1 and §13.2 tests.
Evidence: `logs/world.log`, `logs/journey.log`, `logs/night.log`, `logs/hygiene.log`, `logs/capture.log`, `audio-volta.wav`.

Found and fixed:
- Engine loops blipped in pitch; two loops clicked at the seam (a high-pass applied after looping put its transient on the loop point).
- No sparks on wall contact, and the scrape sound flickered between physics steps.
- AI cars ran wide into walls; steering lookahead and hard-difficulty grip retuned.
- In the default race (Aurora) no AI car ever passed another: pulling out cost more speed than the passing car had in hand, and the headless test counted the player's passes too. The penalty is gone while passing, passing nitro scales with the difficulty's aggression, AI pace spreads a little wider, and the test now races both of the game's grids and counts only AI-on-AI passes.
- The setup screen's map was too large.
- The hygiene test first reported duplicated voices; they were one-shot sounds, and it now counts looping sources (no leak found).
- Menu and results screenshots were taken mid-fade; captures now wait for animations.

Open: AI cars still touch a barrier now and then (on average 1.5 to 6 contacts per 3-lap race across the five AI, most on Normal), with no stall or safety reset.

## P6: polish and optimisation

Must pass: the full §13 run.

Found and fixed:
- Frame rate near 54 FPS: static matrices frozen, transparent objects left out of the AO pass.
- Loading took about 31 s: shaders now compile in parallel (about 12 s).
- Geometry uploaded mid-race when a level of detail first appeared; every level is now uploaded during loading.
- About 50 shader-program switches a frame (barrier materials shared by plain and instanced meshes) and HUD text rebuilt on every frame: posts are merged and text is drawn in place. Late frames with vsync on were already rare; the performance suite now records them.
- A last pass over the spec found three requirements no test covered. The §3.3 wheel and chassis invariant was not recorded: every physics step now records the worst tyre gap and the clearance under the car, and the race tests check both. Prop density (§5.5) had only been counted by hand: the audit now counts it per zone. Headlamps had no flare toward the camera (§5.7): they now glare when they point at it.

Open: frame rate measured on an RTX 3070 Ti only (RTX 3060 class and integrated GPUs unverified); with vsync off the 1% low swings widely between passes; textures not GPU-compressed; loading is still several seconds.
