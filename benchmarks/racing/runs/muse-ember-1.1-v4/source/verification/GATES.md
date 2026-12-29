# Gate log (Racing-bench V4 §12)

Workflow followed: skeleton → cars/pipeline → zones → race/AI/audio/HUD → polish.
Each gate: `validateWorld()`, screenshots vs references, defects fixed before advancing.
Final numbers below are from the delivered build; full evidence in `REPORT.md` /
`test-results.json` / `scene-stats.json` from `npm run verify`.

## P1 — Skeleton & handling
- `track.json` single-source spline (26 control points, Catmull-Rom, arc-length resampled):
  length **2,998 m**, min corner radius **29 m**, max grade **11.8 %**, max banking **6°**,
  elevation gain Z2 ≈ +48 m. `validateWorld()` clean (terrain-above-road, edge step,
  exclusion-zone and overlap checks).
- Road ribbons + carved terrain from the same samples; bicycle-model car physics at 120 Hz;
  chase camera. Steering direction verified with real keyboard input in automated tests
  (`D` → positive rightward lateral displacement + clockwise yaw; `A` → opposite).
- Defects found & fixed: spline initially 1.74 km (rescaled/redesigned to 2.99 km);
  hairpin radius 19 m < 25 m (arc widened, now 29 m); braking-pass sign error in
  target-speed profile (fixed; ideal lap ≈ 92 s at AI pace).

## P2 — Pipeline, hero cars & cockpit
- Two panelized cars (lower-body extrusion with real wheel-arch cutouts + liners, separate
  hood/door/fender/beltline panels, glasshouse with pillars, splitter/diffuser/spoiler):
  **≥15,000 triangles each** (see scene-stats), ≥6 PBR materials each, clearcoat paint,
  reflective glass, emissive lights.
- Wheels are chassis children; steer/spin/suspension updated in the same render step as the
  chassis (no polling lag). Tire-fender clearance checked in S2/S9 close-ups.
- Cockpit: dash, cluster with live needles, console, seats, mirrors, steering wheel rotating
  with input. Defect found: body extrusion lid crossed the cabin (pink panel in cockpit view);
  profile stepped down in the cabin + carpet/bulkheads added. Dash moved behind windshield plane.
- Pipeline (High): ACES tone mapping, MSAA canvas + SMAA, UnrealBloom, SSAO pass (auto-disabled
  on software rasterizers — declared), single tight-follow shadow cascade (CSM declared as
  limitation), 16× anisotropy on road (rider-capped), 2048² asphalt + 1024² near textures,
  rock-cladding ribbons on the cliff (no stretched UVs).

## P3 — Waterfront vertical slice (Z1)
- Depth-shaded animated sea (custom shader: waves, fresnel, sun glitter, shallow→deep),
  wet-sand band, animated foam ribbons + foam rings around shore rocks, sand-drift shoulder
  blend, seaside wall + flags, start gantry + grid markings.
- S1/S3 reviewed against Refs 01/02/04; water colours darkened after first pass
  (initial turquoise was near-flat).

## P4 — Zones 2–4 & Night
- Z2: triplanar-avoiding rock cladding ribbons + instanced boulders at cliff base, guardrail
  on the sea side with collision clamp + scrape audio, overlook pad.
- Z3: village with **>200 buildings** (5 archetypes), front row + two terraced rear layers
  (rooftops visible over front row), church with bell tower, plaza + fountain, sidewalks/
  curbs, lamps, bollards, benches. Foundations extend to the lowest footprint corner
  (fixed floating-on-slope defect found at S11).
- Z4: pine/olive/cypress/palm + shrub/grass strata, stone bridge (deck, parapets, piers,
  arch, abutments) over a carved gorge. Defect found: arch tube poked through deck (fixed).
- Night: moonlit HDRI (never black), player + nearest-AI SpotLight headlights with beam
  cones, emissive tail/brake lights, warm streetlamp pools (soft radial decals), lit windows,
  illuminated gantry. S13/S14 reviewed.

## P5 — Race, AI, audio & HUD
- AI: same bicycle physics, spline racing line with braking profiles, lane-change overtaking,
  difficulty pace scaling. Sequential checkpoint gates (anti-cut verified by test teleport).
- Audio: constant-RPM engine AudioBuffer bands (6 RPM bands × load/decel × 2 timbres)
  crossfaded via playbackRate — never restarted on shifts; nitro whoosh, tire slip, wind,
  impacts/scrapes, zone ambience, positional AI voices, master limiter. Real PCM captured
  to `audio-volta.wav` in verification.
- HUD: SVG tachometer with ticks, gear/RPM readout, nitro gauge, lap/position/times,
  canvas minimap with live markers. Menu → Garage → Setup → Grid Intro → 3-2-1 → Race →
  Results flow implemented.

## P6 — Polish & verification
- Low preset (pixel ratio, shadow size, composer off), shader pre-compilation via first-render
  warm-up frames in poses, `npm run verify` one-command reproduction.
- Full evidence: `test-results.json` (every check), `scene-stats.json` (live scene audit),
  S1–S15, `compare/`, `sweep/` + `sweep-sheet.png`, `volta.webm`, `audio-volta.wav`.
