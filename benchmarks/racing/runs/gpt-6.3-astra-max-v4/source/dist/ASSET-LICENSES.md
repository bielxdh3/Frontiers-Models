# Porto Lume asset register

All scene geometry is authored locally. No reference images enter the web bundle. The application uses Three.js under its MIT license, included in THREE-LICENSE.txt. npm development tools are separate from the game.

## Environment and surfaces

[Poly Haven license](https://polyhaven.com/license) and [ambientCG license](https://docs.ambientcg.com/license/) cover the downloaded assets under CC0. The Poly Haven files are original HDR panoramas and JPG color, OpenGL normal and packed occlusion/roughness/metalness maps. The two ambientCG 1K JPG atlases supply photographic color, opacity, normal and roughness. For these two atlases the -arm suffix denotes the original grayscale roughness file. The material ignores its AO channel. The tire uses scanned rubber and modeled tread grooves. No painted canvas is a surface map. Instrument, plate, race number and gantry lettering are original graphics.

## Audio

The OpenGameArt sources linked below are CC0. Domasx2's six stationary pitch variants share one public-domain recording. The pitch bands do not correspond to six separate engine recordings. GGBotNet's two recorded loop files add throttle and coast texture. No acceleration sweeps are used. Qubodup's surf, collision and air rush files provide the remaining layers. Filtered versions of the licensed material also supply the rail, skid, bridge and ground sounds. The UI and quiet zone cues use synthesis. There is no music track.

## Local files and provenance

The last column holds the first 16 hex characters of each local SHA-256 hash. Audio is normalized to mono PCM with a short loop seam crossfade.

| File | Source | Original file or pack member | SHA-256 prefix |
| --- | --- | --- | --- |
| bark-arm.jpg | [Poly Haven · palm_tree_bark](https://polyhaven.com/a/palm_tree_bark) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/palm_tree_bark/palm_tree_bark_arm_1k.jpg) | 382a67953ce3cf3d |
| bark-n.jpg | [Poly Haven · palm_tree_bark](https://polyhaven.com/a/palm_tree_bark) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/palm_tree_bark/palm_tree_bark_nor_gl_1k.jpg) | 37fb300d7db0b3c6 |
| bark.jpg | [Poly Haven · palm_tree_bark](https://polyhaven.com/a/palm_tree_bark) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/palm_tree_bark/palm_tree_bark_diff_1k.jpg) | 38da1d987ea88af1 |
| blade-a.jpg | [ambientCG · Foliage008](https://ambientcg.com/a/Foliage008) | Foliage008_1K-JPG_Opacity.jpg | 492f49c028e4bc41 |
| blade-arm.jpg | [ambientCG · Foliage008](https://ambientcg.com/a/Foliage008) | Foliage008_1K-JPG_Roughness.jpg | 53f46626e6760f8c |
| blade-n.jpg | [ambientCG · Foliage008](https://ambientcg.com/a/Foliage008) | Foliage008_1K-JPG_NormalGL.jpg | 3fc4bba96d3279f1 |
| blade.jpg | [ambientCG · Foliage008](https://ambientcg.com/a/Foliage008) | Foliage008_1K-JPG_Color.jpg | 32dc6b033dcfaac4 |
| boost.wav | [OpenGameArt · wind-hit-time-morph](https://opengameart.org/content/wind-hit-time-morph) | [qubodup-megaswosh1.wav](https://opengameart.org/sites/default/files/qubodup-timehitwind.zip) | ca0f884ec002fc5f |
| brick-arm.jpg | [Poly Haven · old_stone_wall](https://polyhaven.com/a/old_stone_wall) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/old_stone_wall/old_stone_wall_arm_1k.jpg) | 2527086a39862804 |
| brick-n.jpg | [Poly Haven · old_stone_wall](https://polyhaven.com/a/old_stone_wall) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/old_stone_wall/old_stone_wall_nor_gl_1k.jpg) | f847656c8f8e62dd |
| brick.jpg | [Poly Haven · old_stone_wall](https://polyhaven.com/a/old_stone_wall) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/old_stone_wall/old_stone_wall_diff_1k.jpg) | 76210155ce0a17f0 |
| cliff-arm.jpg | [Poly Haven · marble_cliff_03](https://polyhaven.com/a/marble_cliff_03) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/marble_cliff_03/marble_cliff_03_arm_1k.jpg) | 1d68345409829b31 |
| cliff-n.jpg | [Poly Haven · marble_cliff_03](https://polyhaven.com/a/marble_cliff_03) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/marble_cliff_03/marble_cliff_03_nor_gl_1k.jpg) | 6f5e489d5a0f970b |
| cliff.jpg | [Poly Haven · marble_cliff_03](https://polyhaven.com/a/marble_cliff_03) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/marble_cliff_03/marble_cliff_03_diff_1k.jpg) | af005bfb00bef4d4 |
| coast.wav | [OpenGameArt · car-sound-effects-pack-low-quality](https://opengameart.org/content/car-sound-effects-pack-low-quality) | [Car_Engine_Loop_2.ogg](https://opengameart.org/sites/default/files/car_sound_effects_pack.zip) | 3310eed8ca436cc4 |
| curb-arm.jpg | [Poly Haven · concrete_floor_02](https://polyhaven.com/a/concrete_floor_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_floor_02/concrete_floor_02_arm_1k.jpg) | 01d80e4cb4eb4605 |
| curb-n.jpg | [Poly Haven · concrete_floor_02](https://polyhaven.com/a/concrete_floor_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_floor_02/concrete_floor_02_nor_gl_1k.jpg) | fcda391b57a816d6 |
| curb.jpg | [Poly Haven · concrete_floor_02](https://polyhaven.com/a/concrete_floor_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_floor_02/concrete_floor_02_diff_1k.jpg) | 6db84a6d87dc5050 |
| day.hdr | [Poly Haven · qwantani_sunset_puresky](https://polyhaven.com/a/qwantani_sunset_puresky) | [original](https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/qwantani_sunset_puresky_2k.hdr) | d66e08231e9c09ca |
| dirt-arm.jpg | [Poly Haven · grass_path_3](https://polyhaven.com/a/grass_path_3) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/grass_path_3/grass_path_3_arm_1k.jpg) | a8637f7d9f6537d9 |
| dirt-n.jpg | [Poly Haven · grass_path_3](https://polyhaven.com/a/grass_path_3) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/grass_path_3/grass_path_3_nor_gl_1k.jpg) | 473bf439c266ffe3 |
| dirt.jpg | [Poly Haven · grass_path_3](https://polyhaven.com/a/grass_path_3) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/grass_path_3/grass_path_3_diff_1k.jpg) | 71b0a514bbb65a0e |
| hide-arm.jpg | [Poly Haven · fabric_leather_01](https://polyhaven.com/a/fabric_leather_01) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/fabric_leather_01/fabric_leather_01_arm_1k.jpg) | e6d061a8cad78924 |
| hide-n.jpg | [Poly Haven · fabric_leather_01](https://polyhaven.com/a/fabric_leather_01) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/fabric_leather_01/fabric_leather_01_nor_gl_1k.jpg) | a6ce4658c551d6c1 |
| hide.jpg | [Poly Haven · fabric_leather_01](https://polyhaven.com/a/fabric_leather_01) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/fabric_leather_01/fabric_leather_01_diff_1k.jpg) | 19d8935e5f9ece35 |
| hit.wav | [OpenGameArt · crash-collision](https://opengameart.org/content/crash-collision) | [qubodup-crash.ogg](https://opengameart.org/sites/default/files/qubodup-crash.ogg) | e62b8497421e2aa7 |
| leaf-a.jpg | [ambientCG · LeafSet024](https://ambientcg.com/a/LeafSet024) | LeafSet024_1K-JPG_Opacity.jpg | 1b8e15edfc3b28f7 |
| leaf-arm.jpg | [ambientCG · LeafSet024](https://ambientcg.com/a/LeafSet024) | LeafSet024_1K-JPG_Roughness.jpg | b68cb9e409bfeffe |
| leaf-n.jpg | [ambientCG · LeafSet024](https://ambientcg.com/a/LeafSet024) | LeafSet024_1K-JPG_NormalGL.jpg | b184bc151c22381c |
| leaf.jpg | [ambientCG · LeafSet024](https://ambientcg.com/a/LeafSet024) | LeafSet024_1K-JPG_Color.jpg | f5c6cbf36de217af |
| load.wav | [OpenGameArt · car-sound-effects-pack-low-quality](https://opengameart.org/content/car-sound-effects-pack-low-quality) | [Car_Engine_Loop.ogg](https://opengameart.org/sites/default/files/car_sound_effects_pack.zip) | bb2fe633e4782101 |
| metal-arm.jpg | [Poly Haven · metal_plate_02](https://polyhaven.com/a/metal_plate_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate_02/metal_plate_02_arm_1k.jpg) | e099a8385d53f4a5 |
| metal-n.jpg | [Poly Haven · metal_plate_02](https://polyhaven.com/a/metal_plate_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate_02/metal_plate_02_nor_gl_1k.jpg) | 58736fbb8aa4fc66 |
| metal.jpg | [Poly Haven · metal_plate_02](https://polyhaven.com/a/metal_plate_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate_02/metal_plate_02_diff_1k.jpg) | 6e80877d0e9d5973 |
| night.hdr | [Poly Haven · qwantani_moon_noon_puresky](https://polyhaven.com/a/qwantani_moon_noon_puresky) | [original](https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/qwantani_moon_noon_puresky_2k.hdr) | 05e53b6a04836127 |
| plaster-arm.jpg | [Poly Haven · grey_plaster_02](https://polyhaven.com/a/grey_plaster_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/grey_plaster_02/grey_plaster_02_arm_1k.jpg) | 0feeee077170b08b |
| plaster-n.jpg | [Poly Haven · grey_plaster_02](https://polyhaven.com/a/grey_plaster_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/grey_plaster_02/grey_plaster_02_nor_gl_1k.jpg) | f827876a78beebdb |
| plaster.jpg | [Poly Haven · grey_plaster_02](https://polyhaven.com/a/grey_plaster_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/grey_plaster_02/grey_plaster_02_diff_1k.jpg) | c455b6513a379084 |
| road-arm.jpg | [Poly Haven · asphalt_02](https://polyhaven.com/a/asphalt_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/asphalt_02/asphalt_02_arm_2k.jpg) | ed70e88640e4ed51 |
| road-n.jpg | [Poly Haven · asphalt_02](https://polyhaven.com/a/asphalt_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/asphalt_02/asphalt_02_nor_gl_2k.jpg) | ffe49db71a0fd34c |
| road.jpg | [Poly Haven · asphalt_02](https://polyhaven.com/a/asphalt_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/asphalt_02/asphalt_02_diff_2k.jpg) | 28f5ba8690553f19 |
| roof-arm.jpg | [Poly Haven · clay_roof_tiles_02](https://polyhaven.com/a/clay_roof_tiles_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/clay_roof_tiles_02/clay_roof_tiles_02_arm_1k.jpg) | da94d4ce78607c4c |
| roof-n.jpg | [Poly Haven · clay_roof_tiles_02](https://polyhaven.com/a/clay_roof_tiles_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/clay_roof_tiles_02/clay_roof_tiles_02_nor_gl_1k.jpg) | 1548d3ebce335a45 |
| roof.jpg | [Poly Haven · clay_roof_tiles_02](https://polyhaven.com/a/clay_roof_tiles_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/clay_roof_tiles_02/clay_roof_tiles_02_diff_1k.jpg) | 227a062b38b170e0 |
| rpm0.wav | [OpenGameArt · racing-car-engine-sound-loops](https://opengameart.org/content/racing-car-engine-sound-loops) | [loop_0.wav](https://opengameart.org/sites/default/files/loop_0.wav) | 006f68a94a145620 |
| rpm1.wav | [OpenGameArt · racing-car-engine-sound-loops](https://opengameart.org/content/racing-car-engine-sound-loops) | [loop_1_0.wav](https://opengameart.org/sites/default/files/loop_1_0.wav) | 39a3d15f03912b6e |
| rpm2.wav | [OpenGameArt · racing-car-engine-sound-loops](https://opengameart.org/content/racing-car-engine-sound-loops) | [loop_2_0.wav](https://opengameart.org/sites/default/files/loop_2_0.wav) | eae59abdd83019de |
| rpm3.wav | [OpenGameArt · racing-car-engine-sound-loops](https://opengameart.org/content/racing-car-engine-sound-loops) | [loop_3_0.wav](https://opengameart.org/sites/default/files/loop_3_0.wav) | 333790043de5434c |
| rpm4.wav | [OpenGameArt · racing-car-engine-sound-loops](https://opengameart.org/content/racing-car-engine-sound-loops) | [loop_4_0.wav](https://opengameart.org/sites/default/files/loop_4_0.wav) | f47be67094f0c9e0 |
| rpm5.wav | [OpenGameArt · racing-car-engine-sound-loops](https://opengameart.org/content/racing-car-engine-sound-loops) | [loop_5_0.wav](https://opengameart.org/sites/default/files/loop_5_0.wav) | 5b69c1d31c7fbc2e |
| sand-arm.jpg | [Poly Haven · coast_sand_01](https://polyhaven.com/a/coast_sand_01) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/coast_sand_01/coast_sand_01_arm_1k.jpg) | eeb552fb26de45ae |
| sand-n.jpg | [Poly Haven · coast_sand_01](https://polyhaven.com/a/coast_sand_01) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/coast_sand_01/coast_sand_01_nor_gl_1k.jpg) | fe4d045aec99e71e |
| sand.jpg | [Poly Haven · coast_sand_01](https://polyhaven.com/a/coast_sand_01) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/coast_sand_01/coast_sand_01_diff_1k.jpg) | 58af2e40100f7f40 |
| scrape.wav | [OpenGameArt · car-sound-effects-pack-low-quality](https://opengameart.org/content/car-sound-effects-pack-low-quality) | [Car_Parking_Brake.ogg](https://opengameart.org/sites/default/files/car_sound_effects_pack.zip) | e1e92dc0b3214070 |
| stone-arm.jpg | [Poly Haven · stone_wall_02](https://polyhaven.com/a/stone_wall_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/stone_wall_02/stone_wall_02_arm_1k.jpg) | 7ea36ef84b82847f |
| stone-n.jpg | [Poly Haven · stone_wall_02](https://polyhaven.com/a/stone_wall_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/stone_wall_02/stone_wall_02_nor_gl_1k.jpg) | 47c4ee16834a755d |
| stone.jpg | [Poly Haven · stone_wall_02](https://polyhaven.com/a/stone_wall_02) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/stone_wall_02/stone_wall_02_diff_1k.jpg) | 546c51130575b57d |
| surf.wav | [OpenGameArt · beach-ocean-waves](https://opengameart.org/content/beach-ocean-waves) | [wave_01_cc0-18363__jasinski__alkaibeach.flac](https://opengameart.org/sites/default/files/wave_01_cc0-18363__jasinski__alkaibeach.flac) | fbd3cd930e7720c6 |
| tire-arm.jpg | [Poly Haven · rubber_tiles](https://polyhaven.com/a/rubber_tiles) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rubber_tiles/rubber_tiles_arm_1k.jpg) | b4fdb4b7c569a114 |
| tire-n.jpg | [Poly Haven · rubber_tiles](https://polyhaven.com/a/rubber_tiles) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rubber_tiles/rubber_tiles_nor_gl_1k.jpg) | 9d030b6b52c039af |
| tire.jpg | [Poly Haven · rubber_tiles](https://polyhaven.com/a/rubber_tiles) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rubber_tiles/rubber_tiles_diff_1k.jpg) | 07c66caf17f14b1e |
| wood-arm.jpg | [Poly Haven · wood_table_worn](https://polyhaven.com/a/wood_table_worn) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/wood_table_worn/wood_table_worn_arm_1k.jpg) | b4f07c36a701bfd8 |
| wood-n.jpg | [Poly Haven · wood_table_worn](https://polyhaven.com/a/wood_table_worn) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/wood_table_worn/wood_table_worn_nor_gl_1k.jpg) | 0d494f3fe08320a0 |
| wood.jpg | [Poly Haven · wood_table_worn](https://polyhaven.com/a/wood_table_worn) | [original](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/wood_table_worn/wood_table_worn_diff_1k.jpg) | 092ab3465a6a24b2 |
