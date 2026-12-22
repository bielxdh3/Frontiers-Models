# Assets and licences

Everything the app shows is bundled; at run time it makes no network request. This file lists every asset that comes from
outside. It is copied into the build as well. All processing is in `tools/build-assets.py`; the raw files can be fetched
again with `tools/fetch-maps.sh`.

## Maps by Solar System Scope: CC BY 4.0

© Solar System Scope (INOVE), <https://www.solarsystemscope.com/textures/>, licensed under
[Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Based on NASA elevation and imagery data.

| File in `tex/` | Original | Changes |
| --- | --- | --- |
| `earth_day.webp` | `8k_earth_daymap.jpg` | saturation of the land reduced |
| `earth_sea.webp` | `8k_earth_specular_map.tif` | used as the mask between sea and land |
| `earth_clouds.webp` | `8k_earth_clouds.jpg` | recompressed |
| `mercury.webp` | `8k_mercury.jpg` | recoloured from its brightness |
| `venus.webp` | `4k_venus_atmosphere.jpg` | recompressed |
| `jupiter.webp` | `8k_jupiter.jpg` | recompressed |
| `saturn.webp` | `8k_saturn.jpg` | reduced to 4K |
| `saturn_ring.png` | `8k_saturn_ring_alpha.png` | two rows kept; its colour cast is removed while drawing |
| `neptune.webp` | `2k_neptune.jpg` | recompressed; the colour is corrected towards the real, paler blue while drawing |

## NASA, USGS and NOAA data: public domain (credit requested)

| File in `tex/` or `data/` | Source | Credit |
| --- | --- | --- |
| `earth_night.webp` | [Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/), 3 km, greyscale | NASA Earth Observatory, Joshua Stevens; Suomi NPP VIIRS data by Miguel Román, NASA GSFC |
| `earth_h.png` | [ETOPO 2022](https://www.ncei.noaa.gov/products/etopo-global-relief-model), 60 arc-second surface, doi:10.25921/fd45-gt74 | NOAA National Centers for Environmental Information |
| `moon.webp`, `moon_h.png` | [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) (LROC colour with poles, LOLA elevation) | NASA's Scientific Visualization Studio; LRO/LROC, LOLA |
| `mars.webp` | [Viking colour mosaic, 925 m](https://astrogeology.usgs.gov/search/map/mars_viking_global_color_mosaic_925m) | NASA, JPL, USGS Astrogeology |
| `mars_h.png` | [MOLA MEGDR](https://pds-geosciences.wustl.edu/missions/mgs/mola.html), 16 px/degree (`megt90n000eb`) | NASA PDS; MOLA Science Team |
| `valles.webp`, `valles_h.png` | the same mosaic; MOLA MEGDR, 128 px/degree (`megt00n270hb`) | as above |
| `mercury_h.png` | [MESSENGER global DEM, 665 m](https://astrogeology.usgs.gov/search/map/mercury_messenger_global_dem_665m) | NASA, JHU/APL, Carnegie Institution of Washington, USGS |
| `io.webp` | Galileo SSI and Voyager colour merge, 1 km | NASA, JPL, University of Arizona, USGS |
| `europa.webp` | Voyager and Galileo SSI mosaic, 500 m | NASA, JPL, USGS |
| `ganymede.webp` | Voyager and Galileo SSI colour mosaic, 1435 m | NASA, JPL, USGS |
| `callisto.webp` | Voyager and Galileo SSI mosaic, 1 km | NASA, JPL, USGS |
| `enceladus.webp` | Cassini ISS mosaic, 110 m | NASA, JPL-Caltech, Space Science Institute, DLR, USGS |
| `triton.webp` | Voyager 2 colour mosaic with global fill, 600 m | NASA, JPL, USGS |
| `pluto.webp`, `charon.webp` | New Horizons mosaics, 300 m, July 2017 | NASA, JHU/APL, Southwest Research Institute, LPI, USGS |
| `vesta.webp`, `vesta_h.png` | Dawn FC HAMO mosaic (74 px/degree) and DTM (48 px/degree) | NASA, JPL-Caltech, UCLA, MPS, DLR, IDA |
| `ceres_h.png` | Dawn FC HAMO DTM, 60 px/degree | NASA, JPL-Caltech, UCLA, MPS, DLR, IDA |
| `milkyway.webp` | [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/), Milky Way layer without stars | NASA/Goddard Space Flight Center Scientific Visualization Studio; Gaia DR2: ESA/Gaia/DPAC |

The planetary mosaics come from [USGS Astrogeology](https://astrogeology.usgs.gov/search).

**Filled in by me.** No spacecraft has photographed some places in useful light: the far south of Pluto and Charon, the north of
Triton, and small polar gaps on Europa, Ganymede and Callisto. There, broad tones are extrapolated from the surroundings and fine
texture is borrowed from another part of the same body. The maps of Europa, Ganymede, Callisto, Enceladus, Pluto, Charon and Vesta
are coloured from greyscale mosaics with tone ramps after published natural-colour photographs; Mars is recoloured from the Viking mosaic.

## Star positions

`data/stars.bin` is made from the *Bright Star Catalogue, 5th Revised Ed.* (Hoffleit and Warren, 1991; freely available from the
[Harvard-Smithsonian CfA Telescope Data Center](http://tdc-www.harvard.edu/catalogs/bsc5.html)): places, brightness and colour index of the naked-eye stars.

## Font

**Jost\***, © 2020 The Jost Project Authors (<https://github.com/indestructible-type/Jost>), SIL Open Font License 1.1.
The licence is in `OFL.txt` (source: `src/ui/fonts/OFL.txt`). Packaged by Fontsource (`@fontsource-variable/jost`).

## Numbers

Facts, not works, but worth naming: orbits, sizes, masses and rotation from
[JPL Solar System Dynamics](https://ssd.jpl.nasa.gov/) (approximate positions of the planets, physical parameters, satellite mean
elements) and the IAU Working Group on Cartographic Coordinates and Rotational Elements. Places of Io's plumes from published Voyager, Galileo and New Horizons lists.

## Made for this project

Uranus, the Sun, rings other than Saturn's, comets, all small moons and asteroids without a map, every shader, the icons and the
favicon are made in code. The settled particle arrangements in `data/ball-*.bin` and `data/gas-*.bin` were computed with this
project's own solver. The catalogue portraits (`thumbs.webp`) were photographed inside the app.

Nothing from `refs/` of the brief is used in the app or its build.

## Development tools (not shipped)

TypeScript (Apache-2.0), Vite (MIT), Playwright (Apache-2.0), `@webgpu/types` (BSD-3-Clause).
