# Costa Azzurra Racing — Final Verification Report

Date: 2026-11-27  
Status: **PASS for the automated P1–P6 and media evidence gates**. Hardware-specific frame-rate performance is not certified by the SwiftShader measurements below.

## 1. Reproduction and final verdict

The final result came from one uninterrupted invocation:

```sh
npm run verify
```

The command exited 0 and ended with `All verification stages completed.` Its persistent console record is `logs/unified-console.log`.

| Stage | Final result |
| --- | ---: |
| Node test suite | 75/75 passed, 0 failed |
| Production build | Passed |
| P1 — skeleton and handling | 5/5 passed |
| P2 — pipeline and hero cars | 5/5 passed |
| P3 — waterfront | 7/7 passed |
| P4 — cliffside, village, woods and Night | 6/6 passed |
| P5 — race, AI, audio and HUD | 17/17 passed |
| P6 — final captures, sweep and runtime metrics | 15/15 passed |
| Full-lap WebM and master-bus WAV | 4/4 passed |

The build produced the static offline `dist/` application. The verifier did not skip earlier gates, substitute old partial-run output for a unified PASS, disable assertions, or relax world-validation tolerances.

Primary evidence:

- `logs/p1.json` through `logs/p6.json` and `logs/media.json` — structured assertions and telemetry.
- `logs/unified-console.log` — complete final invocation, including the build and all stages.
- `scene-stats.json` — live scene, renderer, pipeline, vehicle, material, zone, audio, host and performance audit.
- `s1-reta-orla.png` through `s15-cockpit.png` — final 1920×1080 mandatory captures.
- `compare/s1.png` through `compare/s8.png` — game/reference comparison sheets.
- `sweep/` and `sweep-sheet.png` — complete High/Low circuit sweep and contact sheet.
- `volta.webm` and `audio-volta.wav` — full-lap canvas/Opus recording and independent post-limiter PCM.
- `GATES.md` — gated vertical-slice history and final P6 entry.

## 2. World, assets and live scene

### Shared world invariants

`track.json` remains the sole circuit definition. Road geometry, terrain, collision samples, checkpoints, AI and reproducible cameras use its shared arc-length spline.

| Final `validateWorld()` metric | Value |
| --- | ---: |
| Valid / errors | `true` / none |
| Closed-circuit length | 3019.164 m |
| Shared road/collider samples | 2416 |
| Maximum terrain poke | 0 m |
| Maximum road-edge terrain gap | 0.0836 m |
| Maximum banking | 3.734° |
| Maximum grade | 11.532% |
| Minimum corner radius | 73.637 m |
| Registered rigid obstacles | 952 |
| Village buildings | 106 |
| Sequential checkpoints | 12 |

### Local assets and authored content

All vehicle, architecture, flora, furniture, UI and shader geometry is project-authored; no downloaded 3D models or runtime CDN resources are used. External HDRIs, PBR images and recorded audio are local CC0 assets documented in `ASSET-LICENSES.md`.

The final live material audit contains 14 primary PBR sets. Every audited set has file-backed albedo and normal images of at least 1024², at least 8× anisotropy, and no generated Canvas/DataTexture substitute. Asphalt uses 2048² albedo/normal images at 16× anisotropy.

### Live graph and pipeline

The final scene audit reports:

- 1813 meshes, including 29 instanced meshes; 1801 visible meshes at extraction.
- 3,290,152 scene triangles and 210 unique materials.
- 1819 renderer geometries, 107 textures and 168 shader programs.
- Aurelia GT: 64,626 LOD0 triangles, 20 distinct materials, four chassis-parented wheel hubs, cockpit and rotating steering wheel.
- Vento R: 61,560 LOD0 triangles, 20 distinct materials and the same required wheel/cockpit structure.
- Six functional Night vehicle rigs, each with two projected headlights and two tail lights; all 32 village lamps enabled.

Zone audits remain live rather than documentation-only: Z1 has 142 integrated non-flora props, animated depth water, shoreline/rock foam and wet sand; Z2 has a triplanar three-corner climb with 62.013 m elevation gain; Z3 has 106 units across six archetypes and two depth tiers; Z4 has four branched alpha-cutout species, 336 trees, 560 shrubs, 1700 groundcover tufts and an anchored 82 m bridge with twelve piers.

## 3. High/Low pipeline and shader evidence

High preserves three 2048² CSM cascades with 20/80/250 m splits, SSAO, ACES Filmic tone mapping, 4× MSAA, SMAA and bloom. Golden Hour uses separate pure-sky background and reflection HDRIs; Night uses its own local HDRI and functional vehicle/village lighting.

Low measurably reduces rendering cost:

- Pixel ratio 0.75 at a 1920×1080 viewport.
- One active 1024² CSM cascade instead of three 2048² cascades.
- SSAO, bloom and MSAA disabled; SMAA and ACES retained.
- Near-track canopy instance counts unchanged at 60/60/60/60.
- Distant woodland reduced from 24 to 12 instances in each audited mesh, without removing the far silhouette layer.

Startup precompilation covers direct and composed High/Low Golden Hour/Night variants at a temporary 0.25 startup pixel ratio, then restores renderer state. It compiled 116 programs in 41.368 s. All zone and camera captures brought the final count to 168, below the bounded ceiling of 200. P6 and media report zero runtime, audio or shader errors.

The CSM resize path calls the supported `updateFrustums()` API. The final Node suite includes coverage for resize, precompile state restoration and High/Low feature restoration.

## 4. Performance — measured, not extrapolated

Measurements were taken live in Z3 with six cars, five active AI voices and twelve frame samples per configuration. The viewport was 1920×1080. This host used headless Chromium 141 with ANGLE/Vulkan **SwiftShader**, not a hardware GPU.

| Configuration | Pixel ratio | Average FPS | 1% low FPS | Average frame | Worst sampled frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| High / Golden Hour | 1.00 | 0.0237 | 0.0154 | 42,127.5 ms | 64,797.4 ms |
| High / Night | 1.00 | 0.0229 | 0.0150 | 43,648.3 ms | 66,663.9 ms |
| Low / Golden Hour | 0.75 | 0.0541 | 0.0464 | 18,471.5 ms | 21,565.9 ms |

Low is approximately 2.28× faster than High Golden Hour by average FPS in this software-rendered sample, but neither preset is real-time playable on SwiftShader. These numbers are **not** RTX 3060 or integrated-GPU benchmark results and must not be presented as such. No hardware-GPU frame-rate claim is made; a hardware GPU is required for meaningful interactive performance evaluation.

Host record: Windows, AMD Ryzen 7 5700G, 16 logical CPUs and approximately 31.85 GiB RAM. The renderer string is `ANGLE (... SwiftShader Device (Subzero) ..., SwiftShader driver)`.

## 5. Mandatory capture review

All S1–S15 files passed the exact 1920×1080 dimension assertion. Every image was visually reviewed in batches containing no more than three images. S1–S8 were reviewed against their generated reference-comparison sheets; S9–S15 were reviewed directly. This is a composition/craft comparison, not a claim of photographic or pixel equivalence.

| Shot | Final visual evidence | Honest remaining differences |
| --- | --- | --- |
| S1 — Reta/orla | Upright close chase view; bright sky above the road, sunset direction, coastal wall, beach, foam, sea rocks and readable HUD. Final P3 regression: 67.760° FOV at 6.908 m. | Vehicles and landward promenade dressing are simpler and sparser than the references. |
| S2 — Grid 3/4 | Procedural bodywork, panel breaks, wheel arches and four grounded wheels are readable; no visible tire/fender intersection or asymmetric body deformation. | Fascia/lamp intricacy, tire-sidewall lettering and reflection-field variety remain below Ref 11. |
| S3 — Praia/espuma | Dry-to-wet sand transition, waterline foam and coastal rocks share one grounded close view. | Beach topography is narrower/simpler; foam is a thinner, more regular ribbon than the turbulent reference water. |
| S4 — Falésia/mirante | The overlook, cliff texture, parapet, lower switchback and sea are jointly visible with grounded scrub/scree. | Geological forms and vegetation are more regular and less naturally varied than the reference. |
| S5 — Vila/rua | Church/bell-tower landmark, street depth, multiple facade tiers, café furniture, umbrellas and pedestrians are visible without one facade consuming the whole frame. | Architecture is more repetitive and less weathered; foliage and street detail are simplified. |
| S6 — Bosque/luz | Distinct near and far tree rows, continuous shrubs/low groundcover and raking light survive the final render. | Botanical-card structure is visible; canopy morphology and forest density do not match the photographic references. |
| S7 — Ponte | Deck, triplanar ravine lining and grounded piers remain readable, with restrained Golden Hour bounce. | Rock formation and structural detailing are simpler than Ref 14. |
| S8 — Disputa | A visible AI pack surrounds the player in an upright chase view; position/lap/times, minimap, nitro and tachometer HUD are readable. | Car-body and foliage microdetail remain below the production references. |
| S9 — Close pista | Near-track 1.15 m camera shows the road/shoulder PBR response, nearby race cars, shadows and HUD. | Close foliage cards, simple body panels and regular verge forms are apparent at this distance. |
| S10 — Baixa vila (Low) | Low retains the village landmark, depth, grounded props, race pack and readable HUD while using the reduced render pipeline. | Reduced shadows/post-processing are visible; architecture and open-ground dressing remain sparse/repetitive. |
| S11 — Escala | A 1.6 m eye-height view provides car/door scale, shutters, timber/eaves and readable paving/stone surfaces. | Close geometry is deliberately simple, with noticeable repetition and less fine trim/weathering than a photographed street. |
| S12 — Mapa | The entire closed circuit, coastline and major route regions are framed and readable. | Overhead view exposes coarse zone-material boundaries and repeating terrain texture pattern; it is a diagnostic map, not a photoreal aerial shot. |
| S13 — Night coast | Close upright chase framing, projected vehicle lights, red tail-light response, moonlit sea/rocks and readable road/HUD. | White cars and distant headlights are bright, but road/highlight detail remains; environment and lighting variety are simpler than a production night scene. |
| S14 — Night village | Warm varied windows, village lamps, landmark, pedestrians/props and vehicle pack remain legible. | Facade variety and light falloff are less nuanced; emissive windows and vegetation remain visibly procedural. |
| S15 — Cockpit | Dashboard, turned steering wheel, mirrors, nearby cars and the road are visible without roof or pillar blockage. | Cockpit/mirror detailing is simplified, and the nearby pack occupies much of the forward view in this race-start pose. |

The comparison review does not hide the largest craft gaps: procedural vehicle design, geological/architectural complexity, foliage morphology, shoreline turbulence and natural dressing density remain below the supplied photographic/game references. These limitations do not replace or waive any functional, composition or pixel assertion.

## 6. Complete 25 m High/Low sweep

The unified P6 sweep began at position zero and covered 121 samples spaced 25 m apart over the 3019.164 m circuit.

| Audit | Result |
| --- | ---: |
| Circuit positions | 121 |
| High/Low image files | 242 |
| Pixel-audited files | 242/242 |
| Invalid or flat frames | 0 |
| Capture retries | 0 |
| WebGL context restarts | 0 |
| Browser chunk size | 12 positions |

The contact sheet was reviewed for continuous route/zone coverage and paired High/Low output. Direct canvas readback avoids the screenshot-path failure that previously obscured capture diagnosis. The audit rejects flat frames, retries only transient flat output, and can restart an isolated browser chunk on actual WebGL context loss. Node regressions cover those behaviors. The separate standalone sweep log also passes; the final P6 log is the fresh full sweep used for this verdict.

The former High black frame near 1250 m was traced to invalid cliff-cladding triangle indices that left half the frame vertices unused and generated three NaN normals. Indexing every frame vertex fixed the lighting geometry; the remedy did not involve brightening the image, accepting black pixels or weakening the sweep audit.

## 7. Full-lap video and master-bus audio

The media harness starts through the real menu/garage/setup gesture, unlocks audio, records the live canvas and post-limiter audio, and completes a full lap on Low at 320×180. A deterministic 0.25 s steering phase exercises slip before autopilot continues the lap. Simulation timeScale reaches 20 to finish under SwiftShader; this is disclosed acceleration, not a claim of real-time rendering speed.

| Artifact / assertion | Final evidence |
| --- | --- |
| `volta.webm` | 23,389,805 bytes; EBML header; `video/webm;codecs=vp8,opus` |
| Lap telemetry | 1 completed lap; 105.7667 s simulated race time; 0 safety resets |
| `audio-volta.wav` | 265,713,196 bytes; RIFF/WAVE; stereo 48 kHz, signed 16-bit PCM |
| PCM frames / duration | 66,428,288 frames / 1383.9227 s wall-clock capture |
| Independent PCM peak | 0.692749 normalized, −3.1885 dBFS; below the −1 dBFS limiter ceiling |
| Browser/media errors | None |

The independent WAV audit decoded every 16-bit sample, verified the header and data length, found substantial non-silent content, and measured the peak above. The harness's float-domain measurement was −3.1883 dBFS; the small difference is PCM quantization.

The 1383.9227 s PCM duration is wall-clock recording time on the very slow software renderer. It is not the simulated lap time. The six required event timestamps below are race-time telemetry values, not offsets into the long wall-clock PCM file.

| Required audible/telemetry event | Race time |
| --- | ---: |
| AI pass-by | 0.6917 s |
| Nitro | 0.8333 s |
| Gear shift | 1.3333 s |
| Tire slip | 3.2333 s |
| Impact | 32.4333 s |
| Bridge transition | 86.9442 s |

Bridge crossing time is interpolated between telemetry samples at the actual bridge-span boundary rather than assigned an approximate zone timestamp.

## 8. Final capture reliability and regressions

The last remediation round addressed observed failures rather than lowering thresholds:

- Completed cliff-cladding indices to remove NaN normals and the 1250 m black frame.
- Added direct sweep readback, flat-frame auditing, bounded retry and context-loss recovery.
- Made P3 S1 settle through 180 explicit visual steps; the unchanged 60–75° assertion passes at 67.760° with the same close chase distance.
- Kept rendering active through the reviewed S1 screenshot instead of allowing uncontrolled browser-frame settling.
- Used the supported CSM `updateFrustums()` resize API.
- Increased only browser readiness/screenshot timeouts for slow SwiftShader captures; visual, gameplay, audio and validator thresholds were unchanged.

The resulting 75-test suite includes regression coverage for cliff finite normals, sweep auditing/recovery, camera orientation, pipeline restoration, race distance/reset behavior, AI overtake stability and PCM/audio requirements.

## 9. Known limitations and evidence boundaries

- No hardware-GPU performance result is available; SwiftShader frame rates are extremely low and are reported exactly as measured.
- The full-lap media is intentionally Low/320×180 for a completable software-rendered capture. The mandatory stills remain 1920×1080 and include High and Low evidence.
- Procedural visuals are not exact matches for the references. Section 5 records the per-shot differences, including close-up foliage/cockpit simplicity and coarse overhead material transitions.
- `npm ci` reported three dependency vulnerabilities during setup. This is disclosed as a dependency/tooling risk; it was not used to bypass any verification assertion.
- No Git repository exists in the assigned workspace. Completion evidence is therefore the test/capture/log/ledger set listed above, not a commit or pushed branch.
