# Art and audio sources

All vehicles, panels, interiors, wheels, buildings, plants, terrain, water, road furniture and track geometry are authored in this project. There are no downloaded meshes, game templates, external fonts or runtime content services. The commercial comparison images are only used by the verification tools. None is in the web build.

## Photographic materials and lighting

The [Poly Haven license](https://polyhaven.com/license) covers the following files under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The names link to the original asset pages. Map suffixes c, n and a respectively denote base color, OpenGL normal and packed occlusion, roughness and metalness. The forest floor also carries roughness in the alpha channel of loam-ca.png. Texture files live in assets/maps and both Radiance environments live in assets/sky.

| File base | Image set | Size | Use |
| --- | --- | --- | --- |
| cape_hill | [cape_hill](https://polyhaven.com/a/cape_hill) | 4K | Golden-hour reflection source and sky |
| moonlit_golf | [moonlit_golf](https://polyhaven.com/a/moonlit_golf) | 4K | Night reflection source and sky |
| hide | [leather_white](https://polyhaven.com/a/leather_white) | 1K | Interior hide, coated paint microstructure and coated accents |
| rubber | [rubber_tiles](https://polyhaven.com/a/rubber_tiles) | 1K | Tire compound and rubber inserts |
| alloy | [metal_plate](https://polyhaven.com/a/metal_plate) | 1K | Wheel and brake metal |
| road | [asphalt_track](https://polyhaven.com/a/asphalt_track) | 2K | Tarmac, worn markings and aggregate |
| beach | [coast_sand_02](https://polyhaven.com/a/coast_sand_02) | 2K | Sand wash, dunes and road drifts |
| limestone | [rock_face_03](https://polyhaven.com/a/rock_face_03) | 2K | Coastal rock, cliff projections and scree |
| stone | [seaworn_sandstone_brick](https://polyhaven.com/a/seaworn_sandstone_brick) | 1K | Seawall, earthworks and bridge masonry |
| verge | [sandy_gravel](https://polyhaven.com/a/sandy_gravel) | 1K | Aggregate source study, development only |
| planks | [rough_wood](https://polyhaven.com/a/rough_wood) | 1K | Timber, doors and fences |
| palm | [palm_tree_bark](https://polyhaven.com/a/palm_tree_bark) | 1K | Trunk and palm stem detail |
| curb | [concrete_pavement_02](https://polyhaven.com/a/concrete_pavement_02) | 1K | Kerbs, precast concrete and trim |
| soil | [sparse_grass](https://polyhaven.com/a/sparse_grass) | 2K | Inland terrain |
| stucco | [plastered_wall_03](https://polyhaven.com/a/plastered_wall_03) | 1K | Plaster and colored facades |
| roof | [clay_roof_tiles_02](https://polyhaven.com/a/clay_roof_tiles_02) | 1K | Ceramic tiles and planters |
| cobble | [cobblestone_pavement](https://polyhaven.com/a/cobblestone_pavement) | 1K | Setts and square paving |
| facade | [rustic_stone_wall_02](https://polyhaven.com/a/rustic_stone_wall_02) | 1K | Old masonry, foundations and tower |
| pine | [pine_bark](https://polyhaven.com/a/pine_bark) | 1K | Conifer and olive bark |
| loam | [forest_ground_04](https://polyhaven.com/a/forest_ground_04) | 1K | Forest floor |

The [ambientCG license](https://docs.ambientcg.com/license/) covers its scanned cutouts under CC0 1.0. Their opacity maps use the suffix o. The 1K clumps use arrangements of the corresponding original image, normal, opacity and roughness layers. Frond ribs and the branching framework are geometry. The game uses the photographic detail as foliage, including the narrow blade cutouts as individual palm leaflets and pine needles.

| Source | Download | Use |
| --- | --- | --- |
| [Foliage008](https://ambientcg.com/view?id=Foliage008) | 2K-JPG | Palm leaflets and source for DuneGrass and Needles |
| [LeafSet024](https://ambientcg.com/view?id=LeafSet024) | 2K-JPG | Source for Spray, plus Maquis in the development kit |
| [Foliage007](https://ambientcg.com/view?id=Foliage007) | 2K-JPG | Blade study in the development kit |
| [LeafSet026](https://ambientcg.com/view?id=LeafSet026) | 2K-JPG | Leaf study in the development kit |

## Audio

All rows below are CC0 1.0, as marked on their respective source pages. Source times are in seconds, before trimming the overlap. Files were resampled to mono 44.1 kHz, filtered, level-matched and, for loops, phase-aligned and crossfaded. Freesound sources use their public high-quality preview encodings. Only short steady passages are used for the motors. Slick tire slip uses two pitched friction takes. The gravel and plant layers use closely cut footsteps. The interface uses short generated cue tones. The menu motif uses the recorded bell.

| Local WAV | Source and recording | Start | Extract | Loop |
| --- | --- | ---: | ---: | --- |
| idle | [779214_6921828-hq.mp3](https://freesound.org/people/YannSauvin/sounds/779214/) | 52.46 | 3.76 | yes |
| low | [401556_5820033-hq.mp3](https://freesound.org/people/GiocoSound/sounds/401556/) | 0.09 | 1.94 | yes |
| cruise | [779214_6921828-hq.mp3](https://freesound.org/people/YannSauvin/sounds/779214/) | 102.75 | 3.99 | yes |
| mid | [779214_6921828-hq.mp3](https://freesound.org/people/YannSauvin/sounds/779214/) | 155.75 | 4.55 | yes |
| load | [669622_5672786-hq.mp3](https://freesound.org/people/TheLittleCrow/sounds/669622/) | 27.62 | 2.29 | yes |
| red | [181161_84709-hq.mp3](https://freesound.org/people/martian/sounds/181161/) | 37.76 | 1.42 | yes |
| idleOff | [779214_6921828-hq.mp3](https://freesound.org/people/YannSauvin/sounds/779214/) | 61.62 | 3.29 | yes |
| rollOff | [779214_6921828-hq.mp3](https://freesound.org/people/YannSauvin/sounds/779214/) | 110.10 | 3.55 | yes |
| highOff | [779214_6921828-hq.mp3](https://freesound.org/people/YannSauvin/sounds/779214/) | 166.26 | 3.04 | yes |
| sportOff | [669622_5672786-hq.mp3](https://freesound.org/people/TheLittleCrow/sounds/669622/) | 17.50 | 2.75 | yes |
| sportIdle | [865228_13610145-hq.mp3](https://freesound.org/people/microman502/sounds/865228/) | 2.10 | 2.76 | yes |
| surf | [wave_01_cc0-18363__jasinski__alkaibeach.flac](https://opengameart.org/content/beach-ocean-waves) | 0.00 | 4.00 | yes |
| gull | [Seagull Ambient 1.wav](https://opengameart.org/content/solo-seagull-sound-effects) | 0.00 | 3.83 | no |
| wind | [wind background noise 2.wav](https://opengameart.org/content/mild-wind-background-noise) | 6.00 | 9.24 | yes |
| rush | [wind woosh loop.ogg](https://opengameart.org/content/wind-whoosh-loop) | 0.00 | 5.90 | yes |
| hiss | [compressed_gas_leak_0.ogg](https://opengameart.org/content/compressed-gas-leak-sfx) | 0.24 | 1.45 | yes |
| induction | [whoosh2_0.wav](https://opengameart.org/content/air-whoosh) | 0.28 | 4.40 | no |
| chime | [bell_ding1.wav](https://opengameart.org/content/bell-dingschimes) | 0.00 | 2.05 | no |
| impact | [thud2.wav](https://opengameart.org/content/metal-impact-sounds) | 0.00 | 0.58 | no |
| thump | [thud3.wav](https://opengameart.org/content/metal-impact-sounds) | 0.00 | 0.42 | no |
| clank | [clank1.wav](https://opengameart.org/content/mechanical-sounds) | 0.00 | 0.65 | no |
| crackle | [rattle1.wav](https://opengameart.org/content/mechanical-sounds) | 0.00 | 0.76 | no |
| birds | [birds-isaiah658_0.ogg](https://opengameart.org/content/ambient-bird-sounds) | 6.00 | 11.45 | yes |
| insect | [crickets_1.mp3](https://opengameart.org/content/crickets-ambient-noise-loopable) | 0.07 | 9.41 | yes |
| stone | [(kdd)DifferentSteps_0.zip / stone01.ogg](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud) | 0.03 | 0.18 | yes |
| gravel | [(kdd)DifferentSteps_0.zip / gravel.ogg](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud) | 0.11 | 0.44 | yes |
| dirt | [(kdd)DifferentSteps_0.zip / leaves02.ogg](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud) | 0.01 | 0.40 | yes |
| slip | [pings_and_scrapes.7z / pings and scrapes/pings and scrapes - Marker #20.wav](https://opengameart.org/content/31-pings-and-metal-filing-sounds) | 0.39 | 2.74 | yes |
| scrub | [pings_and_scrapes.7z / pings and scrapes/pings and scrapes - Marker #28.wav](https://opengameart.org/content/31-pings-and-metal-filing-sounds) | 0.23 | 3.34 | yes |
| metal | [pings_and_scrapes.7z / pings and scrapes/pings and scrapes - Marker #19.wav](https://opengameart.org/content/31-pings-and-metal-filing-sounds) | 0.78 | 3.34 | yes |

## Software

The web bundle uses Three.js for rendering, Delaunator for triangulation and robust-predicates for geometric predicates. Their distribution notices are in THIRD-PARTY.txt. Playwright, esbuild, Sharp and FFmpeg are local development tools.
