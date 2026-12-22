#!/bin/sh
# Downloads the raw public maps (about 4.5 GB) that tools/build-assets.py turns into public/tex. Only needed to rebuild the
# textures; the finished ones are part of the source. Usage: sh tools/fetch-maps.sh   (files that are already there are kept)
# Sources and licences: ASSET-LICENSES.md
set -e; cd "$(dirname "$0")/.."; mkdir -p .cache/raw; cd .cache/raw
get() { [ -s "$2" ] && return 0; echo "$2"; curl -fsSL --retry 3 -o "$2.part" "$1" && mv "$2.part" "$2"; }
SSS=https://www.solarsystemscope.com/textures/download
USGS=https://planetarymaps.usgs.gov/mosaic
PDS=https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x
NASA=https://assets.science.nasa.gov/content/dam/science
for f in 8k_earth_daymap.jpg 8k_earth_clouds.jpg 8k_earth_specular_map.tif 8k_mercury.jpg 4k_venus_atmosphere.jpg 8k_jupiter.jpg 8k_saturn.jpg 8k_saturn_ring_alpha.png 2k_neptune.jpg; do get $SSS/$f $f; done
get $NASA/esd/eo/images/imagerecords/144000/144897/BlackMarble_2016_3km_gray.jpg blackmarble_gray.jpg
get https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/60s_surface_elev_gtif/ETOPO_2022_v1_60s_N90W180_surface.tif etopo60.tif
get $NASA/cds/svs/a000000/a004700/a004720/lroc_color_poles_8k.tif lroc_color_poles_8k.tif
get $NASA/cds/svs/a000000/a004700/a004720/ldem_16_uint.tif ldem_16_uint.tif
get https://svs.gsfc.nasa.gov/vis/a000000/a004800/a004851/milkyway_2020_4k.exr milkyway_2020_4k.exr
get http://tdc-www.harvard.edu/catalogs/bsc5.dat.gz bsc5.dat.gz
get $PDS/meg016/megt90n000eb.img mola16.img
get $PDS/meg128/megt00n270hb.img mola128_valles.img
get $USGS/Mars_Viking_ClrMosaic_global_925m.tif mars_viking.tif
get $USGS/Mercury_Messenger_USGS_DEM_Global_665m_v2.tif mercury_dem.tif
get $USGS/Io_GalileoSSI-Voyager_Global_Mosaic_ClrMerge_1km.tif io.tif
get $USGS/Europa_Voyager_GalileoSSI_global_mosaic_500m.tif europa.tif
get $USGS/Ganymede_Voyager_GalileoSSI_Global_ClrMosaic_1435m.tif ganymede.tif
get $USGS/Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif callisto.tif
get $USGS/Enceladus_Cassini_mosaic_global_110m.tif enceladus.tif
get $USGS/Triton_Voyager2_ClrMosaic_GlobalFill_600m.tif triton.tif
get $USGS/Pluto_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif pluto.tif
get $USGS/Charon_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif charon.tif
get $USGS/Vesta_Dawn_HAMO_DTM_DLR_Global_48ppd.tif vesta_dem.tif
get $USGS/Vesta_Dawn_FC_HAMO_Mosaic_Global_74ppd.tif vesta.tif
get $USGS/Ceres_Dawn_FC_HAMO_DTM_DLR_Global_60ppd_Oct2016.tif ceres_dem.tif
echo "all raw maps are here"
