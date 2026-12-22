# Orbitarium · asset register

All URLs below are attribution and acquisition records. The planet maps and font are embedded in the offline HTML. Asset names below are relative to `public/` in the source. The static build also includes a separate copy of the font licence.

## Planetary maps

[**Solar System Scope** by INOVE](https://www.solarsystemscope.com/textures/) distributes the following equirectangular maps under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The original maps are based in part on NASA data and contain colour adjustments and some reconstructed terrain. Orbitarium resamples them, shades them under a moving light, and combines the Earth masks as indicated.

| Local asset | Original download |
|---|---|
| `maps/sun.jpg` | [Sun](https://www.solarsystemscope.com/textures/download/8k_sun.jpg) |
| `maps/mercury.jpg` | [Mercury](https://www.solarsystemscope.com/textures/download/8k_mercury.jpg) |
| `maps/venus.jpg` | [Venus atmosphere](https://www.solarsystemscope.com/textures/download/4k_venus_atmosphere.jpg) |
| `maps/earth.jpg` | [Earth day](https://www.solarsystemscope.com/textures/download/8k_earth_daymap.jpg) |
| `maps/air.jpg` | Red channel from [clouds](https://www.solarsystemscope.com/textures/download/8k_earth_clouds.jpg), green from [night lights](https://www.solarsystemscope.com/textures/download/8k_earth_nightmap.jpg) with the background level removed, blue from the [ocean specularity mask](https://www.solarsystemscope.com/textures/download/2k_earth_specular_map.tif) |
| `maps/moon.jpg` | [Moon](https://www.solarsystemscope.com/textures/download/8k_moon.jpg) |
| `maps/mars.jpg` | [Mars](https://www.solarsystemscope.com/textures/download/8k_mars.jpg) |
| `maps/jupiter.jpg` | [Jupiter](https://www.solarsystemscope.com/textures/download/8k_jupiter.jpg) |
| `maps/saturn.jpg` | [Saturn](https://www.solarsystemscope.com/textures/download/8k_saturn.jpg) |
| `maps/rings.png` | [Saturn ring opacity and colour](https://www.solarsystemscope.com/textures/download/8k_saturn_ring_alpha.png), reduced to a radial strip |
| `maps/uranus.jpg` | [Uranus](https://www.solarsystemscope.com/textures/download/2k_uranus.jpg) |
| `maps/neptune.jpg` | [Neptune](https://www.solarsystemscope.com/textures/download/2k_neptune.jpg) |

### Survey products and mission imagery

These uses follow the [USGS public domain and attribution notice](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits), [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) and [JPL image use policy](https://www.jpl.nasa.gov/jpl-image-use-policy/). USGS-produced data are in the US public domain. NASA/JPL mission imagery is credited here for use in an educational graphical simulation. Retain the original credits and check the specific image terms before other uses. No affiliation or endorsement is implied.

| Local asset | Credit and source | Adaptation |
|---|---|---|
| `maps/mola.png` | NASA Mars Global Surveyor, MOLA Science Team, PDS Geosciences Node. [MEGDR topography at 16 pixels per degree](https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg016/megt90n000eb.img) | Signed 16-bit big-endian elevation shifted by 180° in longitude, resampled and quantised in 100 m units. |
| `maps/io.jpg` | USGS Astrogeology and NASA/JPL. [Galileo SSI false-colour mosaic](https://astrogeology.usgs.gov/search/map/io_voyager_galileo_ssi_false_color_global_mosaic_1km) | Resampled, colour adjusted in the shader. |
| `maps/europa.jpg` | USGS Astrogeology and NASA/JPL. [Voyager and Galileo SSI 500 m mosaic](https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m) | Resampled, tint inferred from brightness. |
| `maps/ganymede.jpg` | USGS Astrogeology and NASA/JPL. [Voyager and Galileo SSI colour mosaic](https://astrogeology.usgs.gov/search/map/ganymede_voyager_galileo_ssi_color_global_mosaic_1_4km) | Resampled. |
| `maps/callisto.jpg` | USGS Astrogeology and NASA/JPL. [Voyager and Galileo SSI 1 km mosaic](https://astrogeology.usgs.gov/search/map/callisto_galileo_voyager_global_mosaic_1km) | Resampled, missing polar data approximated. |
| `maps/enceladus.jpg` | NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute. [Cassini colour mosaic, PIA18435](https://science.nasa.gov/resource/color-map-of-enceladus-2014/) | Resampled with reduced saturation. |
| `maps/triton.jpg` | NASA/JPL-Caltech/Lunar and Planetary Institute, Paul Schenk. [Voyager 2 map, PIA18668](https://science.nasa.gov/resource/map-of-triton/) | Resampled, uncovered regions approximated from observed terrain. |
| `maps/pluto.jpg` | NASA, [New Horizons, PIA19761](https://images.nasa.gov/details/PIA19761), provided as `open/27` | Inverse projection of the visible hemisphere. The back is reconstructed. |
| `maps/charon.jpg` | NASA, [New Horizons, PIA19966](https://images.nasa.gov/details/PIA19966), provided as `open/28` | Inverse projection of Charon with reconstructed far side. |

### Sky

`maps/sky.jpg` is [The Milky Way panorama](https://commons.wikimedia.org/wiki/File:ESO_-_Milky_Way.jpg) by ESO/S. Brunier, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), supplied as `open/31`. Its brightness and tint are adjusted in the shader, with an additional procedural star field.

### Typeface and graphics

`type/manrope.woff2` is the Latin variable font from [Manrope](https://github.com/googlefonts/manrope), copyright 2019 The Manrope Project Authors, packaged by [Fontsource](https://fontsource.org/fonts/manrope). The SIL Open Font License 1.1 is included as `public/type/LICENSE.txt` in source and `type/LICENSE.txt` in the build.

The symbol, control icons, shaders, geometric effects, brush previews and collision implementation were written for this project. The source archive's UI sketches and restricted inspiration images are excluded from the build. The screenshots and recordings show the running program and the credited material above.

### Numerical sources

The physical catalogue uses rounded values from NASA/JPL Solar System Dynamics [planetary physical parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html), [approximate orbital elements](https://ssd.jpl.nasa.gov/planets/approx_pos.html), [satellite physical parameters](https://ssd.jpl.nasa.gov/sats/phys_par/) and [satellite elements](https://ssd.jpl.nasa.gov/sats/elem/). Starting anomalies and rotational phases were chosen for a legible view. The catalogue has no calendar epoch.
