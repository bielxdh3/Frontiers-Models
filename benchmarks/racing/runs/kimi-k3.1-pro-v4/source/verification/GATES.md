# Vertical-slice gate record

P1–P5 entries preserve their gate-time evidence and regression counts. Where later remediation changed a capture pose or live audit count, the final P6 entry and `REPORT.md` are authoritative for the delivered state.

## P1 — Skeleton & Handling — PASS

Evidence: `logs/p1.json`, `logs/p1-console.log`, `s12-mapa.png`.

- `validateWorld()` passed with a 3019.164 m closed circuit, 2416 shared road/collider samples, zero terrain poke, 0.084 m maximum road-edge terrain gap, 3.734° maximum banking, 11.532% maximum grade, and 73.637 m minimum corner radius.
- Automated `D` test: +2.539 m right displacement and +0.737 rad yaw. Automated `A` test: −2.853 m right displacement and −0.737 rad yaw.
- Nitro increased the three-second speed result from 77.266 km/h to 88.830 km/h and drained the meter from 1.000 to 0.518.
- The same front-axle physics completed a deterministic autopilot lap in 105.375 s with zero safety resets.

Visual inspection of S12: the entire closed loop is framed and the Z1 straight, climbing eastern loop, northern village arc, and western descent are readable. At this skeleton gate the terrain is deliberately untextured, the temporary car is a primitive placeholder, and no shoreline or zone dressing is present; these are explicitly later-gate items, not accepted final visuals. The initial overhead capture was rejected because perspective rendering overwrote it and fog obscured the map; the camera override was fixed, fog was disabled for the reproducible overhead pose, and the shot was recaptured.

## P2 — Pipeline, Hero Cars & Cockpit — PASS

Evidence: `logs/p2.json`, `logs/p2-console.log`, `s2-grid-3-4.png`, `s15-cockpit.png`, `compare/s2.png`.

- Aurelia GT: 64,530 LOD0 triangles; Vento R: 61,464. Both expose 19 materials, four chassis-parented wheel hubs, cockpit interiors and rotating steering wheels.
- High pipeline audit confirms three 2048² CSM cascades, SSAO, ACES Filmic, 4× MSAA, SMAA and bloom. Browser log contains zero shader/runtime errors.
- S2 visual review: panel breaks and wheel arches are crisp; no tire/fender intersection or asymmetric body deformation is visible. S15 shows the road, dashboard and a visibly turned wheel without roof or pillar blockage.

Reference differences retained as honest craft limitations: the GT's front fascia and lamps are less intricate than Ref 11; the procedural tire sidewalls lack embossed lettering; the HDRI reflection field is less varied than the reference's tree-lined venue. The first capture was rejected for stale car transforms and the first cockpit for poor eye placement. Those were fixed before this gate was accepted.

## P3 — Waterfront Vertical Slice — PASS

Evidence: `logs/p3.json`, `logs/p3-console.log`, `s1-reta-orla.png`, `s3-praia-espuma.png`, `shots/s1-low.png`, `shots/s3-low.png`, `compare/s1.png`, `compare/s3.png`.

- `validateWorld()` remains clean after Z1 dressing: 3019.164 m, zero terrain poke, 0.084 m maximum road-edge gap, 3.734° maximum banking, and zero rigid-obstacle violations across 20 registered rocks/palms.
- Z1 contains 142 integrated non-flora props (25.084 per 100 m), eight procedural rocks, twelve authored branching palms, depth-shaded animated water, shoreline and rock-edge foam, wet sand, conforming sand drifts, grid paint, and the start gantry. All ten Node tests pass; the browser audit reports real file-backed PBR maps, 2048² asphalt at 16× anisotropy, and zero runtime/shader errors.
- S1 and S3 were inspected on High and Low. S1 shows the coastal straight, sunset direction, road surface, wall, foam line and sea rocks. S3 now shows the dry-to-wet sand transition, shoreline foam and coastal rocks in one grounded close-up. Low retains the scanned surfaces and shoreline silhouettes.
- Final regression review rejected an intermittent inverted/tiny-car S1 despite green automated audits. All four captures now use an explicit frozen frame; an image-orientation regression and a live camera assertion prevent recurrence. The camera defect was a stale negative first-frame delta causing exponential FOV extrapolation, not a transform error. Clamping frame delta to 0–50 ms gives a reviewed upright S1 at 64.889° FOV and 6.908 m chase distance. The complete Node suite passes 53/53 and the production build succeeds.

Concrete reference differences: the beach is narrower and less topographically varied than Ref 02; the foam is a thinner, more regular ribbon than the turbulent aerated water in Ref 04; the landward planting and promenade furniture are less dense than the production environment in Ref 01. The initial S3 was rejected because a fixed-distance camera was inadvertently offshore and hid the beach, and the earlier shoreline failed a contact test (only 52/904 foam vertices near the waterline). Both bands are now derived from the actual terrain/water intersection, the capture pose is spline/shoreline-derived, and the revised High/Low images were recaptured and reviewed before accepting this gate.

## P4 — Cliffside, Village, Woods & Night — PASS

Evidence: `logs/p4.json`, `logs/p4-console.log`, `s4-falesia-mirante.png`, `s5-vila-rua.png`, `s6-bosque-luz.png`, `s7-ponte-ou-tunel.png`, `s13-night-coast.png`, `s14-night-village.png`, and the P1–P3 regression logs above.

- Fresh P1, P2 and P3 regressions pass after the zone work. The deterministic autopilot lap remains 105.375 s with zero resets; both hero-car/pipeline audits pass; P3's corrected High S1 is upright at 64.889° FOV and 6.908 m chase distance. The complete Node suite passes 53/53 and the production build succeeds.
- `validateWorld()` remains clean: 3019.164 m, 2416 samples, zero terrain poke, 0.084 m maximum road-edge terrain gap, 3.734° maximum banking, 11.532% maximum grade, 73.637 m minimum corner radius, 952 rigid obstacles, 106 buildings and 12 checkpoints.
- Z2 provides a triplanar three-corner climb with 62.013 m elevation gain, 188 guardrails, 490 scree pieces and 760 grounded scrub clusters. Z3 contains 106 units across six archetypes and two depth tiers, the church/bell-tower landmark, 32 lamps and grounded café/plaza activity. Z4 contains four branched alpha-cutout species in two rows (336 trees), 560 shrubs, 1700 low groundcover tufts, and an 82 m bridge with twelve anchored piers.
- Both vehicle rigs expose two functional projected headlights and two tail lights; Night enables 520-intensity headlights, 2.8-intensity tail lights and all 32 village lamps. The fresh browser run reports zero runtime or shader errors.
- All six fresh captures were visually reviewed in two three-image batches. S4 has grounded gravel/scrub, scree, cliff texture and the lower switchback; S5 retains café furniture, umbrellas, pedestrians and landmark/street depth; S6 has two canopy depths with continuous shrubs and groundcover; S7 shows triplanar rock lining, a readable deck and grounded piers; S13 has close upright chase framing, projected headlights, moonlit sea and restrained highlights; S14 retains warm windows, lamps and village/vehicle readability.

These are preliminary P4 lighting/zone captures without the final race HUD and AI pack. S13/S14 and all other mandatory live-gameplay shots must be recaptured after P5; this gate does not waive that final evidence requirement. Four visual-remediation rounds and the P3 capture/FOV corrections were completed before this entry; no world-validator tolerance was loosened.

## P5 — Race, AI, Audio & HUD — PASS

Evidence: `logs/p5.json`, `logs/p5-console.log`, `s8-disputa.png`; focused `node --test tests/ai.test.mjs tests/race.test.mjs` passes 9/9 and the preceding complete Node suite passes 65/65.

- Real menu → garage → setup → grid → race → results → Race Again passes. The Golden Hour three-lap player finishes in 314.492 s with six equal-physics cars and genuine logged overtakes. The Night six-lap player finishes in 627.925 s. Unfinished projections are later than the finish that ended each race; accumulated distance is bounded by actual sequential-checkpoint geometry rather than absolute grid spline position.
- Both full races report zero maximum off-track time, zero stuck time and zero safety/out-of-world resets. Night boots six functional dual-headlight/tail-light rigs and all 32 village lamps. Pause/resume, mid-race restart and menu are clean over three cycles: 24 engine sources and 34 persistent loops each time, zero active one-shots, and stable reported JS heap.
- Steering, nitro and off-track anti-cut checks pass. Four recorded RPM bands, five AI voices and 20 decoded buffers remain active as required. The post-limiter AudioWorklet smoke captures 32,256 non-silent stereo frames at 48 kHz with 0.1930 PCM peak; the full-race analyser peak is 0.8456 (−1.457 dBFS), below the −1 dBFS ceiling.
- S8 was re-reviewed after the final run: five nearby AI form a visible pack, the selected runtime model is GT, chase FOV is 65.428°, and the graphical position/lap/times/minimap/nitro/tachometer HUD is readable without camera or HUD clipping. P6 will recapture this and all other mandatory final shots with their reference comparisons.

Remediation was evidence-led: immediate `World.update()` fixed deterministic Night boot; race-distance initialization/projection and safety-reset preservation went RED→GREEN; and an opening-lap checkpoint miss was traced to sand at 9.65 m lateral after frame-by-frame overtake-target oscillation. Holding one passing target for the active maneuver fixed the root cause without changing checkpoint or world-validator tolerances.

## P6 — Final Captures, Performance & Media — PASS

Evidence: `logs/unified-console.log`, `logs/p6.json`, `logs/media.json`, `logs/sweep.json`, `scene-stats.json`, all fifteen `s*.png` captures, `compare/s1.png` through `compare/s8.png`, `sweep-sheet.png`, `sweep/`, `volta.webm`, `audio-volta.wav`, and `REPORT.md`.

- One uninterrupted `npm run verify` invocation completed with exit code 0 and `All verification stages completed.` The run passed 75/75 Node tests, the production build, P1 5/5, P2 5/5, P3 7/7, P4 6/6, P5 17/17, P6 15/15, and media 4/4. No gate assertion or world-validator tolerance was loosened.
- Final `validateWorld()` remains clean: 3019.164 m, 2416 samples, zero terrain poke, 0.084 m maximum road-edge gap, 3.734° maximum banking, 11.532% maximum grade and 73.637 m minimum corner radius. The live scene audit reports 1813 meshes, 29 instanced meshes, 3,290,152 triangles, 210 materials and 168 shader programs.
- Shader precompile covered direct and composed High/Low Golden Hour/Night variants: 116 programs in 41.368 s. Final captures reached 168 programs against the 200-program ceiling, with zero browser runtime, audio or shader errors. High retains three 2048² CSM cascades, SSAO, ACES, 4× MSAA, SMAA and bloom; Low uses one 1024² cascade, 0.75 pixel ratio, no SSAO/bloom/MSAA, and halves only distant woodland instances while retaining all near-track canopy counts.
- S1–S15 all exist at exactly 1920×1080 and were visually reviewed in batches of no more than three images. S1–S8 also have side-by-side reference sheets. The final images preserve the mandatory cameras, zone content, race pack, HUD, Night lighting and cockpit visibility; concrete reference differences and the coarse overhead material transitions are documented rather than hidden in `REPORT.md`.
- The fresh unified 25 m sweep started at position zero and audited 121 High/Low pairs: 242/242 valid images, zero invalid frames, zero retries and zero context restarts. The contact sheet was reviewed. Direct canvas readback, flat-frame rejection and bounded recovery remain covered by Node regressions.
- Live 1920×1080 SwiftShader measurements with six cars and five AI voices were: High Golden Hour 0.0237 FPS, High Night 0.0229 FPS and Low Golden Hour 0.0541 FPS. These are honest software-renderer measurements, not RTX 3060 or integrated-GPU results; hardware-specific frame-rate performance remains unverified on this host.
- The Low 320×180 recording path produced a 23,389,805-byte VP8/Opus WebM containing one completed 105.7667 s simulated lap with zero resets, plus a 265,713,196-byte stereo 48 kHz/16-bit master-bus PCM WAV. Independent PCM decoding found 66,428,288 frames, a 1383.9227 s wall-clock capture and −3.1885 dBFS peak. Gear shift, nitro, tire slip, impact, bridge transition and AI pass-by timestamps are all present. The long PCM duration is wall-clock recording time under SwiftShader, not simulated race time.
- Final remediation included complete cliff-cladding indices to eliminate NaN lighting normals and the 1250 m black frame, deterministic S1 visual settling (67.760° FOV at 6.908 m in the final P3 log), supported CSM frustum resize, and longer software-capture timeouts. These changes fixed evidence capture/root causes without weakening visual, gameplay or validator assertions.
