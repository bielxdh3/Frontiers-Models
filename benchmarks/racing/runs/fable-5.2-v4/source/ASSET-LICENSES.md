# Asset licences

Every third-party asset shipped in this build is **CC0 1.0 (public domain dedication)** and was downloaded from
one of the sources allowed by the brief. No generative-AI service was used for any asset. All 3D geometry
(cars, cockpit, buildings, props, trees, terrain, road, water) is modelled procedurally in code in `src/`.

`assets/fetch-manifest.json` lists the exact download URL of every texture / HDRI / atlas file.
`assets/audio/manifest.json` lists how each shipped audio file was cut from its source recording.

## Textures — Poly Haven (https://polyhaven.com, CC0)

Scanned PBR sets (albedo `_diff`, OpenGL normal `_nor`, AO/roughness/metal `_arm`), page: `https://polyhaven.com/a/<id>`

| Use | Poly Haven ids | Resolution |
|---|---|---|
| Road, kerb base, pavement | `asphalt_04`, `asphalt_02`, `concrete_wall_008`, `rubberized_track` | 2048² (asphalt), 1024² |
| Beach, coast, cliffs, terrain | `coast_sand_01`, `coast_sand_rocks_02`, `rock_face_03`, `seaside_rock`, `rocky_terrain_02`, `sparse_grass`, `forest_ground_04`, `gravel_floor_02` | 2048² |
| Village walls | `white_rough_plaster`, `yellow_plaster`, `painted_plaster_wall`, `worn_plaster_wall`, `plastered_stone_wall`, `red_plaster_weathered`, `blue_plaster_weathered`, `clay_plaster` | 1024² |
| Village stone, roofs, paving | `stone_wall_04`, `stone_brick_wall_001`, `clay_roof_tiles_02`, `stone_tiles_02`, `cobblestone_floor_04` | 2048² |
| Wood, doors, shutters, bark | `weathered_planks`, `rough_pine_door`, `wood_shutter`, `pine_bark`, `palm_tree_bark`, `bark_brown_02` | 1024² |
| Metal, cloth | `metal_plate`, `rusty_metal_02`, `leather_white` | 1024² |

## HDRIs — Poly Haven (CC0)

| File | Page |
|---|---|
| `assets/hdri/qwantani_sunset_puresky.hdr` (4k) — Golden Hour sky / IBL | https://polyhaven.com/a/qwantani_sunset_puresky |
| `assets/hdri/qwantani_moonrise_puresky.hdr` (4k) — Night sky / IBL | https://polyhaven.com/a/qwantani_moonrise_puresky |

## Foliage atlases and decals — ambientCG (https://ambientcg.com, CC0)

Photographed alpha-cutout atlases (Color, Opacity, NormalGL, Roughness), page: `https://ambientcg.com/a/<id>`

| Use | ambientCG ids |
|---|---|
| Tree / shrub / palm leaf cards | `LeafSet005`, `LeafSet019`, `LeafSet026` |
| Grass, ground cover | `Foliage001`, `Foliage003` |
| Road cracks / patches | `AsphaltDamageSet001` |

## Audio — OpenGameArt (CC0) and Freesound (CC0 only)

All shipped files in `assets/audio/*.wav` are cuts / seamless loops made by `tools/audio-prep.mjs` from these
recordings (no synthesis of the engine: every engine band is a real recording at a constant RPM).

| Shipped file(s) | Source | Licence |
|---|---|---|
| `engA_0…5.wav` (car 1 engine, 6 RPM bands) | OpenGameArt "racing car engine loops": `https://opengameart.org/sites/default/files/loop_0.wav`, `loop_1_0.wav`, `loop_2_0.wav`, `loop_3_0.wav`, `loop_4_0.wav`, `loop_5_0.wav` | CC0 |
| `engB_0.wav`, `engB_1.wav`, `engB_2.wav` (car 2 V8: idle, fast idle, held revs) | Freesound #535038, #535037, #535041 | CC0 |
| `engB_3.wav` (car 2 high constant RPM) | Freesound #481726 | CC0 |
| `squeal.wav` | Freesound #71738 | CC0 |
| `roll_asphalt.wav` | Freesound #860717 | CC0 |
| `roll_gravel.wav` | Freesound #521272 | CC0 |
| `roll_dirt.wav` | Freesound #685233 | CC0 |
| `wind.wav` | Freesound #439242 | CC0 |
| `impact_a.wav` | Freesound #332058 | CC0 |
| `impact_b.wav` | Freesound #726486 | CC0 |
| `scrape.wav` | Freesound #854649 | CC0 |
| `nitro.wav`, `nitro_start.wav` | Freesound #490166 | CC0 |
| `pop.wav` (shift / overrun pops) | Freesound #797835 | CC0 |
| `click.wav` (UI) | Freesound #546974 | CC0 |
| `amb_ocean.wav` | Freesound #852826 | CC0 |
| `amb_gulls.wav` | Freesound #166710 | CC0 |
| `amb_wind.wav` (clifftop) | Freesound #640562 | CC0 |
| `amb_village.wav` | Freesound #861594 | CC0 |
| `amb_bell.wav` | Freesound #805156 | CC0 |
| `amb_birds.wav` | Freesound #462136 | CC0 |
| `amb_cicadas.wav` | Freesound #320113 | CC0 |
| `amb_crickets.wav` | Freesound #477863 | CC0 |

Freesound pages are `https://freesound.org/s/<id>/`. Each was checked to carry the Creative Commons 0 licence
at download time; sounds under CC-BY or CC-BY-NC were not used.

## Libraries (vendored in `vendor/`, installed from npm by `npm ci`)

| Library | Version | Licence |
|---|---|---|
| three.js (incl. `examples/jsm` CSM, RGBELoader) | 0.171.0 | MIT |
| postprocessing | 6.39.6 | Zlib |
| n8ao | 1.10.3 | ISC (see package) |
| playwright (dev only, verification) | see `package.json` | Apache-2.0 |

## Fonts

No font files are shipped; the UI uses the system font stack.
