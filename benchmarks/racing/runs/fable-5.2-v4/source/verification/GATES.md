# GATES — P1 … P6

How to read this file: each gate lists what was built, the exit evidence (all of it reproducible with
`npm run verify`, figures in `results.json` / `logs/`), and the **visual deficits recorded against the
references** at that gate — including the ones that were *not* closed and are still visible in the final build.

Honesty note on process: the build followed the P1→P6 order, but two things were revisited after their gate:
the car bodies (P2) were retouched during P6 (splitter, glass, seats), and Z1 lighting/foam (P3) was retuned
during P6. The entries below describe the state at the final build, not an idealised history.

---

## P1 — Skeleton & Handling

Built: `track.json` (closed spline, 3477 m, 32 checkpoints) → road mesh + collider → terrain carved to the road
→ rigid exclusion zone → barriers → racing line; `Vehicle` (front-axle steering, 120 Hz fixed step), chase camera.

Exit evidence
- `validateWorld()` clean: 13/13 checks (`logs/t7-world-physics.log`). Terrain poke −0.066 m (limit 0.02),
  edge gap 0.121 m (limit 0.15), min obstacle clearance 3.0 m, max bank 5.1°, max grade 8.8 %, min radius 29.1 m,
  Z2 gain 45.5 m.
- Steering direction: `D` → +3.3 m lateral to the right and clockwise yaw from above; `A` mirrored
  (`logs/t4-steering-controls.log`).
- Full laps drivable; overhead map `s12-mapa.png`.

Defects found and fixed at this gate
- Terrain poked 0.024 m through the village pavement and left a 0.50 m edge gap at the plaza → heightfield lowered
  under sidewalks, plaza blend widened.
- Skid-pad speeds too low / nitro top-speed gain only +10.6 km/h → tyre μ and nitro curve retuned.

Deficits still open
- Skid-pad R30 = 70 km/h for both cars; the brief's window for a 30–40 m corner is 75–95 km/h. R35 = 75 and
  R40 = 80–82.5 km/h are inside it, R30 is 5 km/h under.
- S12: the terrain away from the road reads as a flat brown sheet from above; no field pattern or secondary roads.

## P2 — Pipeline, Hero Cars & Cockpit

Built: HDRI IBL (Golden Hour + Night), CSM 3×2048, N8AO, AgX, MSAA 4× through EffectComposer, bloom, god rays,
background motion blur; two car models (GT 27,998 tris / hatch 26,794 tris, 22 materials each, chassis-parented
wheels, cockpit, rotating steering wheel, live cluster).

Exit evidence: `logs/t8-scene-audit.log`, `scene-stats.json`, `s2-grid-3-4.png`, `s15-cockpit.png`.

Defects found and fixed: oversized front splitter with end plates, bright tan seats reading as "no roof", glass
too transparent.

Deficits still open (S2 does **not** hold up against Ref 11)
- Body surfaces are lofted sections with hard panel breaks; there are no compound-curved fenders, shut-line
  bevels, or modelled intakes like the reference car.
- Paint is a single clear-coat material; no metallic flake, no decals beyond stripe + number roundel.
- Wheels: flat five-spoke discs, no brake caliper/disc detail visible through the spokes, tyre sidewall has no
  lettering or profile.
- Headlights are flat emissive panels, not lensed housings.
- S15: dashboard is a few flat-shaded brown volumes; no stitching, vents, or readable switchgear; the mirror is an
  untextured block; A-pillars are plain black wedges.

## P3 — Waterfront Vertical Slice (Z1)

Built: sea (3 swell trains, fine normals, Fresnel, depth colour from the real seabed, shoreline foam), wet-sand
blend, 2048² scanned asphalt with 16× anisotropy and crack decals, seawall, palms, parasols, loungers, lamp posts,
flags, start gantry, lighthouse, lifeguard tower.

Exit evidence: `s1-reta-orla.png`, `s3-praia-espuma.png`, sweep stations 0–775 m.

Deficits still open (S1/S3 do **not** reach Refs 01/02/04; Z1 was not "ship-ready" by the reference standard)
- Looking west the low sun + god rays wash the frame out; sweep stations 0–900 m and 3300–3450 m lose contrast.
- Foam is a thin band; no breaking wave geometry, no spray, no wet-sand reflection of the sky.
- Palms are sparse single rows of slim trunks; the reference has heavy, layered silhouettes.
- The beach is a single sand material with few rocks; no dune fences, footprints or tide lines.

## P4 — Zones 2–4 & Night

Built: triplanar cliff (Z2, +45.5 m), overlook terrace; village (221 units, 7 archetypes, 91 street-row +
121 second-layer, 428 m street, church landmark, plaza with fountain); woods (4 species, shrubs, ground cover);
bridge; night mode (SpotLight headlights, tail glow, 143 lamp posts with emissive lanterns + 4 pooled point
lights, lit windows, lighthouse beam).

Exit evidence: `s4`…`s7`, `s13`, `s14`, `validateWorld()` clean, sweep 800–3450 m.

Defects found and fixed: gable end walls were back-facing (roofs looked like floating wedges); night lamp glare
over-exposed façades; woods were sparse near the road; a camera position could end inside a building volume.

Deficits still open
- Village façades are flat planes with inset windows; no cornices, drainpipes, signage, cables, planters, parked
  vehicles or people; window glass is a dark flat pane.
- The church/plaza landmark is not visible in the S5 framing; the outer village (2400–2700 m) is low-density.
- Cliff: one rock material projected triplanar; no strata breaks, scree, or cactus/shrub clusters at Ref 02 density.
- Woods: canopy is card-based with visible repetition; no light shafts through trunks as in Ref 10; forest floor
  lacks ferns/fallen logs at reference density.
- S7: the bridge reads as a road with railings; the structure below the deck is not visible from the chase camera.
- Night: only the 4 lamps nearest the camera cast real light (the others are emissive + glow sprites).

## P5 — Race, AI, Audio & HUD

Built: race rules (grid, 3-2-1, checkpoints, anti-cut, results with "≈" projections), 5 AI with three difficulty
levels and side-by-side awareness, engine audio from constant-RPM recordings (6 bands / 4 bands), full SFX and
ambience set, buses + limiter, HUD, menus, pause/settings, gamepad.

Exit evidence: T1–T7 logs; `audio-volta.wav`, `volta.webm`.

Defects found and fixed: AI pushed a neighbour off the road on lap 1; difficulty levels were too close; race
restart could be swallowed while a mode change was pending; a lap cut raised no player-visible warning; per-race
car textures leaked (+13 textures per cycle).

Deficits still open
- The test autopilot's flying lap (≈1:42) is ~3 s under the brief's 1:45 lower bound; AI flying laps are
  1:45–1:52, standing-start laps 1:45–1:59.
- Engine A's six recordings span a narrow pitch range, so the top of the rev range relies on pitch-shift.

## P6 — Polish & Optimisation

Built: Low preset (2 cascades @1024, half-res AO, SMAA, 0.75 render scale, no god rays/motion blur), shader
pre-compile behind a real-progress loading screen, LOD/draw-distance retune, package trimmed below 400 MB.
Profiling showed the frame was CPU-bound on draw submission (≈12 ms JS per frame, GPU idle), so the far shadow
cascades were staggered across frames, whole cars culled by sphere, and small parts / flat terrain chunks stopped
casting shadows (≈1180 → ≈670 draw calls in the village).

Exit evidence: `npm run verify` → all checks pass (count and timing in `REPORT.md`); FPS table in `REPORT.md`.

Deficits still open: see "Declared failures and deviations" at the top of `REPORT.md`.
