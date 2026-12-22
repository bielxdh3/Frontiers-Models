# Orbitarium · asset credits

The artwork and fonts travel with the application. The build stores the same texture bytes as local scripts with a `.js` suffix to support the browser's file scheme. The launcher thumbnails are reduced copies of these maps. The icon paths, logomark, shaders, simulation, interface and generated geometry were drawn or written for this project.

## Solar System Scope

Credit to [Solar System Scope / INOVE](https://www.solarsystemscope.com/textures/). These maps are provided under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The application resamples some maps on upload, generates mipmaps, and applies its own lighting, colour balance, cloud, emission and relief calculations. The source maps include reconstructed areas.

- [8k_earth_daymap.jpg](https://www.solarsystemscope.com/textures/download/8k_earth_daymap.jpg)
- [8k_earth_nightmap.jpg](https://www.solarsystemscope.com/textures/download/8k_earth_nightmap.jpg)
- [8k_earth_clouds.jpg](https://www.solarsystemscope.com/textures/download/8k_earth_clouds.jpg)
- [2k_sun.jpg](https://www.solarsystemscope.com/textures/download/2k_sun.jpg)
- [8k_moon.jpg](https://www.solarsystemscope.com/textures/download/8k_moon.jpg)
- [8k_mars.jpg](https://www.solarsystemscope.com/textures/download/8k_mars.jpg)
- [2k_mercury.jpg](https://www.solarsystemscope.com/textures/download/2k_mercury.jpg)
- [4k_venus_atmosphere.jpg](https://www.solarsystemscope.com/textures/download/4k_venus_atmosphere.jpg)
- [8k_jupiter.jpg](https://www.solarsystemscope.com/textures/download/8k_jupiter.jpg)
- [2k_saturn.jpg](https://www.solarsystemscope.com/textures/download/2k_saturn.jpg)
- [2k_saturn_ring_alpha.png](https://www.solarsystemscope.com/textures/download/2k_saturn_ring_alpha.png)
- [2k_uranus.jpg](https://www.solarsystemscope.com/textures/download/2k_uranus.jpg)
- [2k_neptune.jpg](https://www.solarsystemscope.com/textures/download/2k_neptune.jpg)

## Science data and mission imagery

USGS-produced data are in the US public domain under the [USGS credit policy](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits). Credit to the US Geological Survey Astrogeology Science Center and the NASA Galileo, Voyager and Cassini mission teams. Source mosaics were resampled and encoded as local JPEGs. The shader adds colour to monochrome mosaics. See [NASA image use](https://www.nasa.gov/nasa-brand-center/images-and-media/) and [JPL image use](https://www.jpl.nasa.gov/jpl-image-use-policy/) for conditions on mission imagery and third-party rights. No agency endorsement is implied.

| File | Data product and source | Credit and use |
| --- | --- | --- |
| `io.jpg` | [Io global colour merge, 1 km](https://astrogeology.usgs.gov/search/map/io_galileo_ssi_global_color_merge_mosaic_1km) | USGS, NASA Galileo SSI. US public-domain data |
| `europa.jpg` | [Europa global mosaic, 500 m](https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m) | USGS, NASA Voyager and Galileo SSI. US public-domain data |
| `callisto.jpg` | [Callisto global mosaic, 1 km](https://astrogeology.usgs.gov/search/map/callisto_galileo_voyager_global_mosaic_1km) | USGS, NASA Galileo and Voyager. US public-domain data |
| `ganymede.jpg` | [Ganymede global mosaic, 1 km](https://astrogeology.usgs.gov/search/map/ganymede_voyager_galileo_ssi_global_mosaic_1km) | USGS, NASA Galileo SSI and Voyager. US public-domain data |
| `enceladus.jpg` | [Enceladus global mosaic, 110 m](https://astrogeology.usgs.gov/search/map/enceladus_cassini_global_mosaic_110m) | USGS, NASA Cassini. US public-domain data |
| `pluto.jpg` | [Pluto global colour map](https://science.nasa.gov/resource/pluto-global-color-map/) | NASA/JHUAPL/SwRI, New Horizons. NASA media use with credit |
| `triton.jpg` | [Map of Triton, PIA18668](https://science.nasa.gov/resource/map-of-triton/) | NASA/JPL-Caltech/Lunar and Planetary Institute, Paul Schenk. JPL media use with credit |
| `charon.jpg` | [Charon global map, PIA19866](https://science.nasa.gov/photojournal/global-map-of-plutos-moon-charon/) | NASA/JHUAPL/SwRI, New Horizons. NASA media use with credit. Unmapped polar terrain and reddish pole colour are approximations |
| `vesta.jpg` | [Dawn FC HAMO global mosaic of Vesta](https://astrogeology.usgs.gov/search/map/vesta_dawn_fc_hamo_global_mosaic_60m) | NASA/JPL-Caltech/UCLA/MPS/DLR/IDA via USGS. Mission imagery, educational use with credit |
| `ceres.jpg` | [Dawn FC global mosaic of Ceres](https://astrogeology.usgs.gov/search/map/ceres_dawn_fc_global_mosaic_400m) | NASA/JPL-Caltech/UCLA/MPS/DLR/IDA via USGS. Mission imagery, educational use with credit |
| `mola.png` | [MGS MOLA MEGDR 16 pixels/degree topography](https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg016/megt90n000eb.img) | NASA PDS Geosciences Node, MGS MOLA Science Team. US public data. Converted from signed 16-bit metres to an 8-bit height texture at 88 m per level, clipped at the extremes |

Pallas, Halley and the generic projectiles use lunar or Mercury terrain, Titan uses cloud patterns from Venus, and the other stars reuse the solar map. These are artistic approximations. The projection, mountains, surface shading and material edits are computed locally.

## Sky, type and reference material

- `sky.jpg` is [ESO / S. Brunier, The Milky Way panorama](https://commons.wikimedia.org/wiki/File:ESO_-_Milky_Way.jpg), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The supplied open reference `31-milky-way.jpg` is rendered at reduced brightness. Foreground stars are generated.
- `manrope.woff2` is the Latin variable subset of [Manrope](https://github.com/googlefonts/manrope), © 2019 The Manrope Project Authors, distributed via [Fontsource](https://fontsource.org/fonts/manrope). [SIL Open Font License 1.1](https://openfontlicense.org/), reproduced in [assets/OFL.txt](assets/OFL.txt).
- Other supplied references were inspected for composition, colour and behaviour. No pixels from the inspiration images or the two UI layouts are in the application or its verification captures.

## Data references and tooling

[Planetary parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html), [planetary elements](https://ssd.jpl.nasa.gov/planets/approx_pos.html), [satellite parameters](https://ssd.jpl.nasa.gov/sats/phys_par/) and [satellite elements](https://ssd.jpl.nasa.gov/sats/elem/) are from NASA/JPL Solar System Dynamics, with rounded inputs, illustrative satellite phases and simplified axes. See [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html) for small-body elements. Orbitarium is an illustrative dynamical model.

Development dependencies are pinned in `package-lock.json`. The build uses esbuild (MIT) and sharp (Apache-2.0). Playwright (Apache-2.0) operates the test browser. FFmpeg is a local recording/inspection tool. None of these tools is shipped as an application runtime.
