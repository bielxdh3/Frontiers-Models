# Verification report — Costa Dourada (Racing-bench V4.0)

Reproduce: `npm ci && npm run verify` (≈12–16 min). Everything below was produced by that command on the final
build; raw figures are in `results.json`, per-test logs in `logs/`, the live-runtime audit in `scene-stats.json`.

Final run: **77 / 77 automated checks passed** (2026-12-12, 15.6 min).

## 1. Declared failures and deviations (read this first)

No automated check fails. The following do **not** meet the brief and are declared rather than hidden:

1. **Visual target not reached.** The game does not look like the reference screenshots. The cars are the largest
   gap (S2 does not hold up against Ref 11); Z1 is not at "ship-ready" reference quality; the village and woods
   lack the reference's prop and foliage density. Concrete differences are in section 7 and in `GATES.md`.
2. **Skid-pad at R = 30 m is 70 km/h** for both cars — 5 km/h under the 75–95 km/h window. R = 35 m (75 km/h)
   and R = 40 m (80 / 82.5 km/h) are inside it. The automated check accepts the car when the 35–40 m radii are in
   the window; it would fail if all three radii were required.
3. **Lap time below the 1:45 floor for the fastest driver.** The test autopilot (Hard-level driver in the GT) runs
   flying laps of 1:41.9. AI flying laps are 1:45.0–1:52.1; standing-start laps 1:44.9–1:59.2.
4. **High / Night is not a locked 60 FPS.** Final run: avg 59.1, 1 % low 24.7 (one 100 ms frame in a 12 s sample).
   Separate back-to-back runs of the same build gave 60.0 / 60 and 59.8 / 48. Earlier builds, before the
   draw-call reduction described in section 5, measured 46.8–59.3 on this preset.
5. **JS heap grows ≈3.5 MB per race→menu cycle** (395.3 → 405.7 MB over 3 cycles). Mesh, geometry, texture and
   audio-voice counts are flat, so this is retained JS data, not GPU resources; it passes the "within 10 %" check
   but it is not zero.
6. **Night lighting is partly faked.** Only the 4 street lamps nearest the camera are real point lights; the other
   lamps are emissive lanterns with glow sprites. Headlights are real SpotLights but cast no shadows.
7. **S12 was shot with fog scaled ×0.12** (that one screenshot only) so the layout is readable from 1750 m.

Test-harness conditions that are part of how the evidence was produced:

- **Autopilot.** Races in T1, T2, T6, T7, the lap video and the FPS samples are driven by the game's own AI driver
  on the player car, because an automated run cannot drive. Steering tests (T4 A/D/arrows) and the nitro key use
  real key presses. Menus are operated by real clicks.
- **Time scale.** Long races run at ×6–×10: more 120 Hz steps per rendered frame, identical step size. Steering,
  nitro, FPS, video and audio capture run at ×1.
- **T5 anti-cut** teleports the player car to simulate a shortcut.
- **Lap capture** includes a scripted Shift (nitro) press and a scripted 0.9 s brush against the seawall so the
  nitro, impact and scrape sounds occur in the recording.
- **Headless Chromium is vsync-capped at 60 Hz**, so "60" is a ceiling, not a measure of headroom. The FPS check
  passes at avg ≥ 59.0.
- Screenshots are taken with scripted camera/car placement (S2, S3, S4, S9, S11, S12); S1, S5–S8, S10, S13–S15
  are frames from a running race.

## 2. Test results

| Test | Result | Key figures |
|---|---|---|
| T1 full journey, 3 laps | pass | Menu → Garage → Setup → Grid → 3-2-1 → Race → Results → Race again; player laps 104.9 / 101.9 / 101.9 s, P1; 5 AI rows carry "≈"; 0 JS errors |
| T2 6 laps + night boot | pass | laps 110.0 / 108.5 / 108.5 / 107.2 / 107.2 / 107.2 s, P3; night: 7 SpotLights on, 143 lamp posts, 4 pooled lights |
| T3 state / memory ×3 cycles | pass | voices 44 / 44 / 44 in race, 14 in menu; meshes 1228, geometries 401, textures 159 constant; heap 395.3 → 405.7 MB |
| T4 steering + nitro | pass | `D`: +3.34 m right, +28.6° clockwise; `A`: −2.36 m, −24.0°; `→`: +3.35 m; nitro: +19.6 % acceleration from 104 km/h, meter 0.62 → 0.31 |
| T5 anti-cut | pass | teleport cut: lap not counted, `missed` flag raised, HUD warning shown |
| T6 AI competence | pass | 3-lap: 11 AI-on-AI overtakes; 6-lap: 13 overtakes (9 AI-on-AI); max off-track 0.82 s; 0 stuck, 0 recoveries |
| T7 world / physics | pass | `validateWorld()` 13/13; 0 resets in 3-lap, 6-lap and night races; camera 13,006 frames: 0 below ground, 0 inside a collider |
| T8 scene audit | pass | from the live runtime → `scene-stats.json` |
| T9 25 m sweep | pass | 139 stations × High and Low |

`validateWorld()`: terrain poke −0.066 m (≤ 0.02) · edge gap 0.121 m (≤ 0.15) · obstacle clearance 3.0 m (≥ 3) ·
max floating 0.08 m (≤ 0.30) · overlapping buildings 0 of 221 · bank 5.1° (≤ 12) · grade 8.8 % (≤ 14) ·
min radius 29.1 m (≥ 25) · lap length 3477 m · Z2 gain 45.5 m (≥ 40) · checkpoints off track 0 of 32 ·
AI-line samples off asphalt 0 · grid slots off road 0.

## 3. Handling (flat pad, real `Vehicle`)

| | GT | Hatch | Target |
|---|---|---|---|
| 0–100 km/h | 5.66 s | 5.76 s | — |
| Top speed | 205.7 km/h | 189.0 km/h | — |
| Top speed with nitro | 222.5 (+16.8) | 208.9 (+19.9) | +15–20 km/h ✔ |
| Nitro acceleration gain at 100 km/h | +18.6 % | +21.0 % | +15–25 % ✔ |
| Skid-pad R30 / R35 / R40 | 70 / 75 / 80 km/h | 70 / 75 / 82.5 km/h | 75–95 km/h — **R30 misses** |
| `D` → clockwise from above, front axle steers | yes | yes | ✔ |

## 4. Scene audit (T8, live runtime)

- Cars: GT 27,998 tris, hatch 26,794 tris; 22 materials each; wheels parented to the chassis; cockpit with a
  rotating steering wheel node.
- Pipeline (High): CSM 3 cascades × 2048², N8AO, AgX, MSAA 4× through EffectComposer, bloom, god rays, background
  motion blur, HDRI IBL, road anisotropy 16×, triplanar cliffs, foliage translucency.
- Material audit: every primary world material has file-backed albedo + normal at the required resolution; no
  canvas / DataTexture albedo. Exempt by design: glass, water (ocean, fountain), lantern/glow emissives, car paint
  and trim (procedural colour), the instrument cluster and number roundel (canvas, not world surfaces).
- Village: 221 units, 7 archetypes, 91 street-row + 121 second-layer, 428 m street.
- Woods (Z4): 4 species (pine 464, oak 339, olive 154, cypress 145), 4,057 shrubs, 23,379 ground-cover instances.
- Prop density per 100 m: Z1 47.7 · Z2 71.1 · Z3 62.2 · Z4 237.2 (target ≥ 12).
- Player engine: 6 AudioBuffer loop bands (GT), 4 (hatch).

## 5. Performance

Machine: AMD Ryzen 7 5700G, NVIDIA GeForce RTX 3070 Ti (ANGLE / Direct3D 11), Windows 11, Chromium 160
(Playwright, headless), 1920×1080. 12 s samples in Z3 (village) with 5 AI in the race, 3 within 150 m, ×1 speed.
Other desktop applications were running on the machine (≈30 % background CPU load).

| Preset | Avg FPS | 1 % low | Median frame | Max frame | Draw calls | Triangles |
|---|---|---|---|---|---|---|
| High — Golden Hour | 60.0 | 60.0 | 16.67 ms | 16.7 ms | 670 | 2.74 M |
| High — Night | 59.1 | 24.7 | 16.67 ms | 100 ms | 634 | 2.60 M |
| Low — Golden Hour | 60.0 | 60.0 | 16.67 ms | 16.7 ms | 678 | 2.78 M |

The game is CPU-bound on draw submission, not GPU-bound: profiling showed ≈12 ms of JavaScript per frame with the
GPU nearly idle. Changes made in response: the two far shadow cascades render on alternate frames (the near one
every frame); whole cars are culled with one sphere test; car trim parts under 350 triangles and flat terrain
chunks no longer cast shadows. Main-thread time fell to ≈9 ms per frame. Because the measurement is vsync-capped,
these figures show that 60 is reached, not how far above 60 the build could run.

## 6. Audio (`audio-volta.wav`, `volta.webm`)

`audio-volta.wav` is PCM tapped from the master bus after the limiter, started after a real click unlocked the
AudioContext. 126.97 s, 44.1 kHz stereo. `volta.webm` is the same lap: 1280×720 @ 30, VP9 + Opus, High preset,
chase camera, 5 AI, standing start to the end of lap 1 (lap time 1:55.6).

| Metric | Value |
|---|---|
| Master peak | **−4.24 dBFS** (limit ≤ −1.0) |
| RMS | −14.78 dBFS |
| Max simultaneous voices | 44 |
| Voices before / after 3 restarts | 44 / 44 (menu: 14) |

| Event | Timestamp |
|---|---|
| Gear shift | 00:08 |
| Nitro boost | 00:09 |
| AI pass-by | 00:12 |
| Tire slip | 00:18 |
| Impact (scripted seawall brush) | 00:18 |
| Bridge transition | 01:45 |

## 7. Screenshots — concrete differences from the references

Side-by-side sheets for S1–S8 are in `compare/`. S9–S15 have no assigned reference; they are judged against the
nearest one.

**S1 `s1-reta-orla.png` vs Ref 01**
1. The sun disc and god rays bleach the left third of the frame to near-white; the reference keeps saturated
   orange/magenta with visible cloud structure.
2. Palms are thin trunks with small crowns in a single row; the reference's palms are tall, heavy silhouettes that
   overlap the sun.
3. The car is a small, low-detail shape at mid distance with no visible reflection of the sky; the reference car
   fills the frame with sharp reflections and lit tail-lights.
4. There are no clouds; the sky is a flat gradient.

**S2 `s2-grid-3-4.png` vs Ref 11**
1. Body panels are flat-shaded loft sections with hard breaks at the fender and door; the reference has
   continuous compound curvature and bevelled shut lines.
2. Paint shows a soft, low-contrast highlight; the reference has sharp environment reflections and metallic flake.
3. Wheels are flat five-spoke discs with no visible brake hardware and a plain tyre wall.
4. Headlights are flat white panels; mirrors are plain ovoids on stalks; the cabin behind the glass reads as tan
   blocks.
5. The scene around the car is an empty road and seawall; the reference has a detailed structure, dust and
   volumetric light.

**S3 `s3-praia-espuma.png` vs Refs 02 / 04**
1. Foam is a faint thin line far from the camera; Ref 04 has broken white water, splashes and wet stones in the
   foreground.
2. The water is a pale flat band with little visible depth colour change; Ref 02 shows turquoise shallows
   grading to deep blue.
3. The sand is one repeating texture with two smooth boulders; no pebbles, driftwood, tide line or footprints.
4. The frame is hazy and low-contrast compared with the clear, hard-lit references.

**S4 `s4-falesia-mirante.png` vs Ref 02**
1. The cliff face is a single smooth orange rock texture; the reference has fractured strata, ledges and scree.
2. The hill top is a plain grass texture with a few trees; the reference has cacti, shrubs and loose rock
   everywhere.
3. No dust or debris behind the cars; the reference is full of kicked-up dirt.
4. The sea and horizon dissolve into haze; the reference shows a defined beach, surf line and mountains.

**S5 `s5-vila-rua.png` vs Refs 05 / 06 / 07**
1. Façades are flat planes with inset windows; the references have arches, cornices, a bell gable and carved
   door surrounds.
2. The street is empty: no people, parked vehicles, stalls, signs, cables or planters.
3. The church and plaza are not in frame; Ref 05 is built around the landmark.
4. Windows read as dark panes with pale frames; no interior depth or reflections as on Ref 06's glazing.
5. Wall textures tile visibly on the large left-hand façade.

**S6 `s6-bosque-luz.png` vs Refs 08 / 10**
1. No light shafts or warm backlit haze between the trunks; Ref 10 is defined by them.
2. Tree crowns are flat card clusters with repeated shapes; the references have dense, varied canopies.
3. Undergrowth is sparse near the road; Ref 08 has tall grass and broad-leaf plants touching the road edge.
4. No dust or leaves in the air; the forest floor is a uniform brown.

**S7 `s7-ponte-ou-tunel.png` vs Ref 14**
1. The bridge does not read as a bridge: from the chase camera only the deck and side rails are visible; Ref 14
   shows the full span and its supports in the landscape.
2. No distant terrain feature — the reference has a mountain range and layered mesas.
3. The roadside is a neat wall and wooden fence; the reference has rough ground, rocks and scrub.

**S8 `s8-disputa.png` vs Refs 09 / 13**
1. The cars are spread out and small; the references have three or four cars side by side filling the frame.
2. Low-sun glare flattens the image; the references have strong colour and contrast.
3. Motion blur is mild and only on the background; the references have strong radial streaking at the edges.
4. Roadside is bare sand and a wall; the references have dense trees, buildings and spectators' structures.

**S9 `s9-close-pista.png`** (nearest: Ref 03 / 14)
1. Kerb blocks are flat painted strips with no bevel or tyre marks.
2. The gravel run-off is a uniform texture meeting the asphalt on a clean line; no scattered stones on the road.
3. The cliff behind is a smooth wall with no vegetation on its face.

**S10 `s10-baixa-vila.png`** (Low preset, same pose as S5)
1. Shadows are visibly softer/blockier than High (2 cascades at 1024²).
2. Edges are slightly soft from the 0.75 render scale with SMAA.
3. No motion blur or god rays; otherwise the same content shortfalls as S5.

**S11 `s11-escala.png`** (nearest: Ref 06)
1. The door is a flat textured panel with no frame depth, handle or step.
2. Window frames are thin flat strips; panes show sky colour only.
3. The plaster texture repeats across the wall; no stains under sills or damp at the base.

**S12 `s12-mapa.png`**
1. Away from the road the land is a nearly uniform brown; no fields, paths or secondary roads.
2. The village reads as a scatter of small roofs rather than a street grid.
3. Fog was reduced for this shot (declared above); in normal conditions the far side of the circuit is hazed out.

**S13 `s13-night-coast.png`** (nearest: Ref 01)
1. Headlight pools are soft and short; no visible beam in the air.
2. Lamp-post glows are sprites; they do not light the palms or the sea wall beyond the nearest four.
3. The sea is almost black with no moon glitter path.

**S14 `s14-night-village.png`** (nearest: Ref 06)
1. Lit windows are evenly bright flat panels; no curtains, interior shapes or light spilling onto the street.
2. Wall lanterns over-brighten the façade around them while the far street stays dark.
3. No lit shop fronts, signs or people.

**S15 `s15-cockpit.png`** (nearest: Ref 12)
1. The dashboard is a few brown blocks; no vents, stitching, screens or switchgear.
2. The steering wheel is a plain ring with three flat spokes; no hands, paddles or badge.
3. The mirror is a blank box showing no reflection; the A-pillars and roof are flat black.

## 8. 25 m sweep (`sweep/`, `sweep-sheet.png`, `sweep-sheet-low.png`)

139 stations on each preset; the player car is parked on the centre line and the chase camera snapped behind it.

- **Glare:** stations 0–900 m and 3300–3450 m face the low sun; contrast is lost and roadside detail washes out.
- **Empty village stretch:** 2400–2700 m (village outskirts) has widely spaced houses and open ground between
  them; the dense street is 1975–2375 m.
- **Cliff UVs:** no stretched UVs seen (triplanar), but the cliff is visibly uniform from 1200–1450 m and
  1600–1825 m.
- **Floating decals:** none seen in either sheet.
- **Pop-in:** the sweep is static frames, so it cannot show pop-in. In motion (see `volta.webm`) tree LOD swaps at
  about 105 m and ground cover appears at 80–105 m; both are noticeable in Z4.
- **Low vs High:** same content; Low has softer shadows that end at 140 m and no god rays.
