// Single record of every external (CC0) asset used by the game.
// fetch-assets.mjs downloads from here, encode-textures.mjs compresses from here,
// make-licenses.mjs writes ASSET-LICENSES.md from here.
//
// tile = physical size in metres covered by one repeat of the scan (published by the source).

/** Poly Haven PBR sets -> material textures (map + normalMap + ARM). */
export const PBR = {
  // --- road -----------------------------------------------------------------
  asphalt:        { ph: 'asphalt_pit_lane',      res: 2048, tile: 2.0, use: 'Road: base aggregate' },
  asphaltCrack:   { ph: 'asphalt_02',            res: 2048, tile: 3.0, use: 'Road: cracked / repaired patches' },
  asphaltMacro:   { ph: 'aerial_asphalt_01',     res: 2048, tile: 30,  use: 'Road: 30 m macro breakup (tyre marks, stains)' },
  // --- cliff / rock ---------------------------------------------------------
  cliffA:         { ph: 'marble_cliff_06',       res: 2048, tile: 8.14, use: 'Cliff faces (triplanar)' },
  cliffB:         { ph: 'marble_cliff_03',       res: 2048, tile: 5.75, use: 'Cliff faces, second layer (triplanar)' },
  boulder:        { ph: 'rock_face_03',          res: 1024, tile: 2.7, use: 'Coastal rocks and boulders' },
  // --- architecture ---------------------------------------------------------
  plasterA:       { ph: 'painted_plaster_wall',  res: 1024, tile: 2.0, use: 'Painted plaster walls (tinted)' },
  plasterB:       { ph: 'white_plaster_02',      res: 1024, tile: 1.0, use: 'Weathered plaster walls (tinted)' },
  plasterC:       { ph: 'rough_plaster_broken',  res: 1024, tile: 1.5, use: 'Broken ochre plaster' },
  plasterStone:   { ph: 'plaster_stone_wall_01', res: 1024, tile: 2.3, use: 'Plaster with exposed stone' },
  stoneCream:     { ph: 'rock_wall_11',          res: 2048, tile: 1.91, use: 'Cream masonry houses' },
  stoneBlock:     { ph: 'sandstone_blocks_05',   res: 1024, tile: 3.0, use: 'Church / public building ashlar' },
  stoneDry:       { ph: 'stone_wall',            res: 2048, tile: 2.0, use: 'Dry-stone parapets, seawall, retaining walls' },
  roofTile:       { ph: 'clay_roof_tiles_02',    res: 2048, tile: 2.5, use: 'Terracotta barrel-tile roofs' },
  paving:         { ph: 'large_grey_tiles',      res: 1024, tile: 3.0, use: 'Stone sidewalks and curbs' },
  cobble:         { ph: 'cobblestone_floor_08',  res: 1024, tile: 2.0, use: 'Plaza and alleys' },
  concrete:       { ph: 'concrete_wall_008',     res: 1024, tile: 2.71, use: 'Bridge, kerb and guardrail footings' },
  woodPaint:      { ph: 'distressed_painted_planks', res: 1024, tile: 1.6, use: 'Painted shutters and doors (tinted)' },
  woodRaw:        { ph: 'weathered_planks',      res: 1024, tile: 2.0, use: 'Beams, benches, fences, boats' },
  metalPaint:     { ph: 'green_metal_rust',      res: 1024, tile: 1.0, use: 'Painted metal: lampposts, railings (tinted)' },
  fabric:         { ph: 'rough_linen',           res: 1024, tile: 0.4, use: 'Awnings, umbrellas, flags (tinted)' },
  // --- bark -----------------------------------------------------------------
  barkPine:       { ph: 'pine_bark',             res: 1024, tile: 2.0, use: 'Stone pine trunks' },
  barkOlive:      { ph: 'tree_bark_03',          res: 1024, tile: 1.0, use: 'Olive and oak trunks' },
  barkPalm:       { ph: 'palm_bark',             res: 1024, tile: 1.86, use: 'Palm trunks' },
  barkCypress:    { ph: 'bark_willow',           res: 1024, tile: 1.0, use: 'Cypress trunks and shrub stems' },
  // --- car interior ---------------------------------------------------------
  leather:        { ph: 'leather_white',         res: 1024, tile: 0.3, use: 'Cockpit leather (tinted)' },
  suede:          { ph: 'scuba_suede',           res: 1024, tile: 0.29, use: 'Steering wheel / seat suede (tinted)' },
};

/** Terrain layers, packed into two 1024² texture arrays: RGB albedo + A height, RG normal + B roughness + A AO. */
export const TERRAIN_LAYERS = [
  { name: 'sandDry',     ph: 'dense_sand',                     tile: 1.8, use: 'Beach, dry sand' },
  { name: 'sandWet',     ph: 'damp_beach_sand',                tile: 2.0, use: 'Beach, wet sand at the shoreline' },
  { name: 'sandRipple',  ph: 'aerial_beach_01',                tile: 30,  use: 'Beach, wind ripples (macro layer)' },
  { name: 'gravel',      ph: 'stadium_limestone_gravel_floor', tile: 2.0, use: 'Road verges' },
  { name: 'scree',       ph: 'rocky_trail',                    tile: 2.0, use: 'Scree at cliff bases' },
  { name: 'grassDry',    ph: 'forrest_ground_01',              tile: 2.0, use: 'Grass and twigs' },
  { name: 'grassSoil',   ph: 'grass_path_2',                   tile: 1.0, use: 'Dry soil with sparse grass' },
  { name: 'forestFloor', ph: 'brown_mud_leaves_01',            tile: 1.3, use: 'Woods floor' },
];

/** ambientCG scanned alpha-cutout atlases, used as the pixel source of the foliage cards (tools/bake-foliage.mjs). */
export const FOLIAGE = {
  conifer:  { acg: 'LeafSet019',     use: 'Conifer sprays: stone pine, cypress' },
  needles:  { acg: 'PineNeedles001', use: 'Pine needles' },
  narrow:   { acg: 'LeafSet013',     use: 'Narrow leaves: olive' },
  twig:     { acg: 'LeafSet002',     use: 'Leafy twigs: maquis shrubs' },
  laurel:   { acg: 'LeafSet022',     use: 'Laurel leaves: oleander, arbutus' },
  oak:      { acg: 'LeafSet016',     use: 'Oak leaves' },
  ivy:      { acg: 'LeafSet029',     use: 'Ivy / bougainvillea leaves' },
  blades:   { acg: 'Foliage001',     use: 'Long grass blades, palm leaflets' },
  seedA:    { acg: 'Foliage002',     use: 'Seed-head coastal grass' },
  seedB:    { acg: 'Foliage003',     use: 'Seed-head coastal grass' },
  bladesB:  { acg: 'Foliage006',     use: 'Grass blades' },
  strap:    { acg: 'Foliage008',     use: 'Strap leaves: agave, palm fronds' },
  flowers:  { acg: 'FlowerSet001',   use: 'Wild flowers' },
};

/** Poly Haven HDRIs. */
export const HDRI = {
  golden: { ph: 'wasteland_clouds_puresky',   use: 'Golden Hour sky and image-based light' },
  night:  { ph: 'qwantani_moonrise_puresky',  use: 'Night sky (moon and stars) and image-based light' },
};
