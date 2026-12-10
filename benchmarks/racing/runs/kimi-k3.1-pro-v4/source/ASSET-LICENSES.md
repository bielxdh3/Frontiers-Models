# External asset manifest

All external assets are bundled locally. No 3D models, game code, reference-image pixels, or remote runtime resources are used.

## HDRIs — Poly Haven (CC0)

| Local file | Source asset | Author / license | Source URL |
| --- | --- | --- | --- |
| `assets/hdri/venice_sunset_1k.hdr` | Venice Sunset | Greg Zaal / CC0 | https://polyhaven.com/a/venice_sunset |
| `assets/hdri/kloppenheim_06_puresky_1k.hdr` | Kloppenheim 06 Pure Sky | Poly Haven / CC0 | https://polyhaven.com/a/kloppenheim_06_puresky |
| `assets/hdri/qwantani_night_puresky_1k.hdr` | Qwantani Night Pure Sky | Poly Haven / CC0 | https://polyhaven.com/a/qwantani_night_puresky |

## PBR textures — Poly Haven (CC0)

Each set bundles local JPG albedo, OpenGL normal, roughness and AO images where published. No source geometry was downloaded. Exact local paths and resolutions are machine-audited from `assets/textures/manifest.json` and the live material library.

| Set | Poly Haven asset | Road/terrain use | Source URL |
| --- | --- | --- | --- |
| `asphalt` | Asphalt 02 — Rob Tuytel | 2K road albedo/normal/roughness/AO, 16× anisotropy | https://polyhaven.com/a/asphalt_02 |
| `sand` | Aerial Beach 01 — Rob Tuytel | Dry and wet beach, terrain | https://polyhaven.com/a/aerial_beach_01 |
| `driftSand` | Aerial Sand — Rob Tuytel | Conforming road-edge sand drifts | https://polyhaven.com/a/aerial_sand |
| `rock` | Rock Face 03 | Coastal rocks and cliff cladding | https://polyhaven.com/a/rock_face_03 |
| `stone` | Stone Wall 02 | Seaside walls, parapets, sidewalks | https://polyhaven.com/a/stone_wall_02 |
| `plaster` | Plastered Wall 04 | Village walls | https://polyhaven.com/a/plastered_wall_04 |
| `plasterWarm` | Beige Wall 001 | Warm village walls | https://polyhaven.com/a/beige_wall_001 |
| `roof` | Roof Tiles 14 | Terracotta roofs | https://polyhaven.com/a/roof_tiles_14 |
| `gravel` | Aerial Ground Rock — Rob Tuytel | Shoulders and cliff verges | https://polyhaven.com/a/aerial_ground_rock |
| `forestFloor` | Forest Floor | Woods groundcover base | https://polyhaven.com/a/forest_floor |
| `bark` | Bark Brown 02 — Rob Tuytel | Authored branching trunks | https://polyhaven.com/a/bark_brown_02 |
| `wood` | Wood Planks | Benches, fences, architectural trim | https://polyhaven.com/a/wood_planks |

| `leafBroad` | Leaf Set 009 — ambientCG / CC0 | Scanned broad-leaf color, normal, roughness and opacity atlas | https://ambientcg.com/a/LeafSet009 |
| `leafFine` | Leaf Set 010 — ambientCG / CC0 | Scanned fine-leaf color, normal, roughness and opacity atlas | https://ambientcg.com/a/LeafSet010 |

Poly Haven license: https://polyhaven.com/license (CC0). ambientCG license: https://docs.ambientcg.com/license/ (CC0). Only permitted JPG texture maps from the ambientCG atlas packages are retained; source model/archive files are not included.

## Audio — Freesound (CC0)

Engine loops are locally trimmed constant-RPM plateaus from real stationary recordings, with 50 ms loop crossfades and a 5 ms endpoint correction. No acceleration sweep is used as a loop. Exact source timestamps, measured RMS and seam metadata are recorded in `verification/audio-research/loops.json`; preparation scripts are in the same directory.

| Local files | Original recording / author | Source timestamps | Source URL |
| --- | --- | --- | --- |
| `assets/audio/gt-rpm-0900.wav`, `gt-rpm-1800.wav`, `gt-rpm-2800.wav`, `gt-rpm-4000.wav` | `3008gtrevving.wav`, Mihacappy / CC0, Freesound 865222 | 6.65 s, 30.25 s, 43.40 s, 13.65 s | https://freesound.org/people/Mihacappy/sounds/865222/ |
| `assets/audio/roadster-rpm-0900.wav`, `roadster-rpm-1800.wav`, `roadster-rpm-2800.wav`, `roadster-rpm-4000.wav` | `Ford Ranger (2000) RPM variations outside 4 mics`, YannSauvin / CC0, Freesound 779214 | 4.75 s, 77.50 s, 108.25 s, 153.00 s | https://freesound.org/people/YannSauvin/sounds/779214/ |
| `assets/audio/effect-wind.wav` | `wind_loop`, CVLTIV8R / CC0, Freesound 862367 | 0.00 s, 4.80 s duration | https://freesound.org/people/CVLTIV8R/sounds/862367/ |
| `assets/audio/effect-tire.wav` | `Chrysler LHS tire squeal 01`, audible-edge / CC0, Freesound 71736 | 2.00 s, 3.00 s duration | https://freesound.org/people/audible-edge/sounds/71736/ |
| `assets/audio/effect-impact.wav` | `crash`, Feed_ / CC0, Freesound 545692 | Complete recording | https://freesound.org/people/Feed_/sounds/545692/ |
| `assets/audio/effect-ocean.wav` | `Surf.`, Luisa_Sanchez / CC0, Freesound 813422 | 0.00 s, 6.00 s duration | https://freesound.org/people/Luisa_Sanchez/sounds/813422/ |
| `assets/audio/effect-bells.wav` | `Rostrenen bells market day`, bruno.auzet / CC0, Freesound 826902 | 2.00 s, 12.00 s duration | https://freesound.org/people/bruno.auzet/sounds/826902/ |
| `assets/audio/effect-asphalt.wav` | `Car rolling on asphalt`, orlandorizo / CC0, Freesound 591079 | 10.00 s, 5.00 s duration | https://freesound.org/people/orlandorizo/sounds/591079/ |
| `assets/audio/effect-gravel.wav` | `gravel road`, seth-m / CC0, Freesound 341069 | 0.50 s, 5.00 s duration | https://freesound.org/people/seth-m/sounds/341069/ |
| `assets/audio/effect-sand.wav` | `footsteps in wet coarse sand`, bruno.auzet / CC0, Freesound 539175 | 5.00 s, 4.00 s duration | https://freesound.org/people/bruno.auzet/sounds/539175/ |
| `assets/audio/effect-dirt.wav` | `Bike tire on dirt road`, SpliceSound / CC0, Freesound 218301 | 3.00 s, 5.00 s duration | https://freesound.org/people/SpliceSound/sounds/218301/ |
| `assets/audio/effect-forest.wav` | `forest-bird (1)`, sama66 / CC0, Freesound 462137 | 2.00 s, 8.00 s duration | https://freesound.org/people/sama66/sounds/462137/ |
| `assets/audio/effect-night.wav` | `swamp at night with crickets and cicadas`, mariethompson / CC0, Freesound 516927 | 2.00 s, 8.00 s duration | https://freesound.org/people/mariethompson/sounds/516927/ |
| `assets/audio/effect-nitro.wav` | `Vehicle_Car_Passby_Exterior_Mono`, Nox_Sound / CC0, Freesound 522222 | Complete recording | https://freesound.org/people/Nox_Sound/sounds/522222/ |

The unedited CC0 preview sources used only by the preparation scripts are retained outside `public/` in `verification/audio-research/`; the game fetches only the derived local PCM loops. Source licenses: CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/.

## Procedural/authored content

All vehicle bodies, wheel assemblies, cockpit interiors, buildings, vegetation geometry, rocks, furniture, track meshes, terrain, UI, and shaders are authored in this project. Three.js, three-csm, and Vite are open-source libraries; their package licenses remain in `node_modules` during development and are not represented as asset licenses.
