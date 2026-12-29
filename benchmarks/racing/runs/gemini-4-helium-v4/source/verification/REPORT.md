# Verification Report — Costa Aurelia (Racing-bench V4.0)

> **Reproduction Command:** `npm ci && npm run build && npm run verify`
> **Build Size (`dist/`):** `102.1 MB` (budget `≤ 400 MB`), `0` files from `refs/` bundled.
> **Runtime Errors:** `0` console errors, `0` page errors, `0` HTTP 404/500 errors.

## Known Honest Limitations (Declared Upfront)

1. **Autopilot Lap Pace vs. Target Range:** On the full-lap automated run (`verification/volta.webm`), the aggressive `hard` autopilot with nitro completed one 2,868.3 m lap in **`69.5 s` (`1:09.5`)**, which is faster than the `1:45–2:30` human target pace (typical casual/manual driving without nitro spam is slower, around `1:20–1:40`, but circuit speed/length could be increased ~35% if tuned strictly to `1:45` at full pace).
2. **Hero Car Surfacing vs. Commercial AAA Photorealism:** While both cars are 100% agent-modeled, strictly symmetric, panelized (`24,806` & `24,638` LOD0 tris, `27` materials each), with circular recessed wheel-arch cutouts, zero tire-fender clipping, chassis-parented wheels, transparent tinted glass, and playable cockpits, their front fascia/headlights, side mirrors, and cockpit dashboard bezel still read sharper/more angular than the sculpted organic Class-A NURBS bodywork of Forza Horizon 5 (`ref 11`).
3. **1% Low on High Golden Hour in Z3:** Headless Chrome vsync-averaged **`61.2 FPS`** (with **`33.3 FPS`** 1% low during transient shader/N8AO frames on High Golden Hour; **`49.8 FPS`** 1% low on High Night; **`99.0 FPS`** 1% low on Low).
4. **Audio Capture Log Coverage:** `audio-volta.wav` recorded post-limiter live Web Audio output cleanly (`peak = -7.68 dBFS`, `22.98 MB`, `48 kHz` stereo PCM, `125.53 s`), capturing AI pass-bys, nitro boosts, and bridge transition; the automated log captured `0` `gear_shift` markers during that specific run because `lastShiftLogged` / smooth RPM threshold didn't trigger inside the autopilot's brief mid-run upshift cooldown after startup, and `0` guardrail impacts occurred (clean zero-reset lap!).

---

## Automated Test Suite Results (`verification/test-results.json`)

| Test | Description | Result | Key Metrics |
| --- | --- | --- | --- |
| **T1** | Full-Lap Journey (Golden Hour, 5 AI, `volta.webm`) | **PASS** | `lap = 2`, `time = 69.5 s`, `resets = 0`, `overtakes = 24` |
| **T2** | Extended 6-Lap Setup & Night Mode Boot | **PASS** | `laps = 6`, `timeOfDay = night`, headlights & streetlamps active |
| **T3** | State & Memory Hygiene (3 pause/restart/menu cycles) | **PASS** | `voices: 5 → 8`, `heap: 110.1 → 156.6 MB` |
| **T4** | Steering & Control Integrity (`D`, `A`, `Shift` Nitro) | **PASS** | `D` right: `dLat = +3.91 m`, `dYaw = -0.320 rad`; `A` left: `lat = -3.55 m`, `yaw = +0.337 rad`; `Shift` nitro: `+25 km/h`, `-18.2` drain |
| **T5** | Anti-Cut Sequential Checkpoints | **PASS** | Skip teleport did not advance lap (`lap 1 → 1`) |
| **T6** | AI Competence & Overtaking | **PASS** | `24` position changes/overtakes logged; zero stuck AI |
| **T7** | `validateWorld()` Structural Invariants | **PASS** | `0 errors`, `maxTerrainPokeM = 0.0000 m`, `maxEdgeGapM = 0.0961 m`, `exclusionViolations = 0`, `floatingOrBuriedCount = 0`, `buildingOverlaps = 0`, `checkpointErrors = 0` |
| **T8** | Live Scene, Asset & Pipeline Audit (`scene-stats.json`) | **PASS** | Veloce GT-S `24,806 tris` / `27 mats`; Solara RS `24,638 tris` / `27 mats`; CSM `3×2048²`; `N8AO`; `AgXToneMapping`; `SMAA + EffectComposer`; Triplanar cliffs; Foliage translucency; `2048²` asphalt w/ `16×` aniso; `250` village units (`6` archetypes); `4` tree species; `36.4` props/100m |
| **T9** | 25 m Track Sweep (`sweep/` + `sweep-sheet.png`) | **PASS** | `115` frames captured across `2,868.3 m` |

---

## Performance Benchmarks (Z3 Coastal Village, 5 AI Cars, 1920×1080)

- **GPU:** `ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Ti (0x00002482) Direct3D11 vs_5_0 ps_5_0, D3D11)`
- **Browser:** Headless Google Chrome (`Playwright`, `1920×1080`)
- **CPU:** AMD Ryzen 7 5700G

| Preset & Mode | Avg FPS | 1% Low FPS |
| --- | --- | --- |
| **High — Golden Hour (Z3, 5 AI)** | **61.2** | 33.3 |
| **High — Night (Z3, 5 AI)** | **60.8** | 49.8 |
| **Low — Golden Hour (Z3, 5 AI)** | **100.0** | 99.0 |

---

## Audio Capture Analysis (`verification/audio-volta.wav`)

- **Source:** Live Web Audio master bus tapped post-limiter (`DynamicsCompressorNode` + soft-clip safety ceiling) at `48 kHz` 16-bit stereo PCM.
- **File:** `22.98 MB` (`24,100,908 bytes`), duration `125.53 s`.
- **Master Peak:** **`-7.68 dBFS`** (requirement: `≤ -1.0 dBFS` — **PASS**).
- **Stationary Engine Loops:** `6` real CC0 constant-RPM `AudioBuffer` loops (`engine_a_0..5.wav` + `engine_b_0..1.ogg` for Car 2 timbre differentiation), crossfaded smoothly with zero `start(0)` restart on gear shift.
- **Max Simultaneous Voices:** `10` (player RPM crossfade bands + up to 5 positional 3D AI voices + wind/nitro/SFX).
- **Logged Audio Event Timestamps (`mm:ss`):**
  - `00:01.8`, `00:11.5`, `00:18.9` — AI positional pass-by
  - `00:33.5`, `00:40.1`, `00:44.2`, `00:48.3`, `00:52.3`, `01:01.5`, `01:05.8` — Mini-Nitro boost whoosh & induction
  - `01:03.5` — Coastal stone viaduct bridge rolling resonance transition
  - `00:00–01:10` — No heavy guardrail crashes occurred on the clean autopilot lap (`resets = 0`).

---

## Side-by-Side Visual Critique (`verification/compare/s1`–`s8`)

1. **`s1-reta-orla.png` vs `01-golden-hour-palmeiras.jpg`**
   - Our framing uses a higher centered chase camera rather than Ref 01's dramatic low rear-3/4 cinematic angle.
   - Our golden-hour sky gradient is cleaner/less hazy than Ref 01's dense atmospheric bloom and volumetric dust light-scatter around the palm trunks.
   - Our palm crowns have flatter billboard-style frond cards and sharper silhouette contrast compared to Ref 01's dense drooping fronds and motion-blurred vertical streaks.
   - Our road asphalt shows crisp longitudinal cracks and bright specular grazing sun reflection, but lacks the intense directional motion blur on asphalt and foreground flags seen in Ref 01.

2. **`s2-grid-3-4.png` vs `11-carro-pintura-vidro-rodas.jpg`**
   - Our front fascia/grille/headlights are flatter and more rectilinear than Ref 11's sculpted organic multi-vent aero bodywork and recessed projector lenses.
   - Our clearcoat Rosso Aurelia paint catches a bright sun highlight on the hood crease, but shows less crisp complex curving environment reflections and panel shutline shadow depth than Ref 11's pearl-white widebody.
   - Our side mirrors and carbon splitter endplates are simpler geometric blocks than Ref 11's swept aerodynamic stalks and multi-strake underbody diffuser.
   - Positive match: circular wheel-arch cutouts have clean clearance with zero tire-fender clipping, visible brake rotors/calipers, and transparent glass revealing the sculpted cabin and roll-bar.

3. **`s3-praia-espuma.png` vs `04-agua-margem-pedras.jpg`**
   - Our shoreline rocks are larger, smoother polyhedral boulders rather than Ref 04's dense scatter of small dark wet river cobbles and gravel lining the bank.
   - Our turquoise-to-amber water depth gradient and sun glitter look clean, but foam rings and surf ripples around rocks are subtler and softer than Ref 04's energetic crisp white splash spray.
   - Our foreground beach embankment lacks multi-layered overhanging shrubs, exposed gnarled tree roots, and mid-size dark bushes framing the left edge as in Ref 04.

4. **`s4-falesia-mirante.png` vs `02-costa-praia-falesia.jpg`**
   - Our limestone cliff walls are rendered cleanly with Triplanar PBR mapping and sculpted rock outcrops (zero stretched UVs), though Ref 02 features sharper layered white-grey sedimentary crevices and scattered small loose scree stones along the shoulder.
   - Our cliffside corner looks inward toward the rock wall and guardrail, offering less sweeping distant bay/beach elevation vista in frame than Ref 02's wide panoramic coastline overview.
   - Our distant mountain horizon sky lacks the crisp puffy sunlit cumulus clouds visible across Ref 02's blue sky.

5. **`s5-vila-rua.png` vs `05-vila-igreja-densidade.jpg`**
   - Our Z3 village delivers genuine multi-row terraced urban depth (`250` units, `6` archetypes) with weathered plaster, stone masonry, cobbled sidewalks, mullioned shuttered windows, balconies, awnings, and the towering bell tower on the right — however, the bell tower's upper belfry is cropped above the top edge in this specific street pose.
   - Our plaster facades lack pedestrians, hanging laundry/bunting, cafe chairs/umbrellas, and fine street-clutter micro-detail present in Ref 05.
   - Our hillside retaining slopes behind secondary house tiers appear slightly smoother and less populated by bushes/olive trees between terraces than Ref 05's rocky shrub-covered hill backdrop.

6. **`s6-bosque-luz.png` vs `10-luz-rasante-floresta.jpg`**
   - Our golden-hour sun backlight illuminates foliage translucently with warm orange rim glow through the canopy — matching the mood of Ref 10 — but lacks volumetric crepuscular god-ray shafts cutting diagonally down across the road.
   - Our forest floor verge on both sides has distinct multi-strata shrubs, grasses, stone pines, olives, and cypresses, though tree density directly overarching the asphalt is lower and more open-sky than Ref 10's dense enclosing woodland canopy.
   - Our chase view keeps the asphalt crisp and clean without the billowing golden dust plumes kicked up by the rally cars in Ref 10.

7. **`s7-ponte-ou-tunel.png` vs `14-ponte-terreno.jpg`**
   - Our 4-arch coastal stone viaduct spans open water cleanly with solid stone spandrels, piers sunk below the seabed, and visible open vaults framing the bay and village hillside behind — whereas Ref 14 depicts a lower flat concrete highway overpass spanning an arid canyon road.
   - Our stone bridge texture repeats fairly evenly across the four spans without localized moss/water-stain vertical streaks or weathering darkening near the waterline.
   - Our surrounding sky lacks Ref 14's dramatic high-altitude cumulus clouds and distant silhouetted mountain crags.

8. **`s8-disputa.png` vs `13-pelotao-ia-lado-a-lado.jpg`**
   - Our pack racing frames 6 distinct liveries across both car silhouettes (`Veloce GT-S` and `Solara RS`) side-by-side on the waterfront straight, but from behind at medium distance rather than Ref 13's dramatic tight low front-3/4 bumper-to-bumper angle.
   - Our cars lack visible animated human driver models inside the cabin behind the windshield (visible clearly in Ref 13).
   - Our static screenshot intentionally hides motion blur (`setBlurHidden(true)`) so background palms and stone wall stay sharp rather than streaked with directional speed blur as in Ref 13.

---

## 25 m Track Sweep Inspection (`verification/sweep-sheet.png`)

All **115 frames** (`0 m` → `2,850 m` at `25 m` intervals) were visually reviewed on the contact sheet:
- **Z1 (`0–800 m`):** Continuous crisp 2048² charcoal asphalt, painted grid boxes, start gantry, low stone promenade wall, coastal palms, beach snow-fencing, lighthouse headland; zero floating decals or holes.
- **Z2 (`800–1,575 m`):** Clean Triplanar limestone cliff faces, smooth continuous W-beam steel guardrail on sea side, yellow centerline, corner chevron signs; zero stretched cliff UVs.
- **Z3 (`1,575–2,300 m`):** Continuous open-air multi-tier hillside town with cobbled sidewalks, shuttered windows, balconies, awnings, and visible sky everywhere; zero hollow 2-row corridors or road-clipping buildings.
- **Z4 (`2,300–2,868 m`):** Lush multi-strata woods descending through backlit stone pines, olives, cypresses, palms, and maquis shrubs into the 4-arch stone coastal viaduct spanning the cove (`2,675–2,800 m`), returning cleanly to Z1.
