// Convert science rasters to sizes/formats appropriate for GPU texture upload.
import { stat } from 'node:fs/promises'
import sharp from 'sharp'
const base = 'https://planetarymaps.usgs.gov/mosaic/'
const nasa = 'https://assets.science.nasa.gov/content/dam/science/psd/solar/2023/09/'
const files = {
  charon:
    'https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia19/pia19866/PIA19866.jpg',
  vesta:
    'https://astrogeology.usgs.gov/ckan/dataset/ec63e420-a8bd-4a90-9341-a5754b551574/resource/9306febf-0c7a-49ee-b7b0-a1f043297bf7/download/vesta_dawn_fc_hamo_mosaic_global_1024.jpg',
  ceres: base + 'Ceres_Dawn_FC_DLR_global_20ppd_Oct2015.tif',
  io: base + 'Io_Galileo_SSI_Global_Mosaic_ClrMerge_1km.tif',
  europa: base + 'Europa_Voyager_GalileoSSI_global_mosaic_500m.tif',
  callisto: base + 'Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif',
  ganymede: base + 'Ganymede_Voyager_GalileoSSI_global_mosaic_1km.tif',
  enceladus: base + 'Enceladus_Cassini_mosaic_global_110m.tif',
  pluto: nasa + 'p/l/pluto_color_mapmosaic.jpg',
  triton: nasa + '2/238_PIA18668-2.jpg',
  mola: 'https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg016/megt90n000eb.img',
}
const queue = Object.entries(files)
async function worker() {
  while (queue.length) {
    const [id, src] = queue.shift()
    const path = 'assets/' + id + (id === 'mola' ? '.png' : '.jpg')
    if (await stat(path).catch(() => false)) continue
    try {
      const r = await fetch(src)
      if (!r.ok) throw Error('HTTP ' + r.status)
      const data = Buffer.from(await r.arrayBuffer())
      if (id === 'mola') {
        if (data.length !== 5760 * 2880 * 2) throw Error('Unexpected MOLA size ' + data.length)
        const raster = Buffer.alloc(data.length / 2)
        for (let i = 0; i < raster.length; i++)
          raster[i] = Math.max(0, Math.min(255, Math.round(95 + data.readInt16BE(i * 2) / 88)))
        await sharp(raster, { raw: { width: 5760, height: 2880, channels: 1 } })
          .toColourspace('b-w')
          .png()
          .toFile(path)
      } else {
        const input = sharp(data, { limitInputPixels: 400000000 })
        const info = await input.metadata()
        console.log(id, info.width, info.height, info.space)
        await input
          .resize({ width: id === 'io' || id === 'europa' ? 4096 : 2048, withoutEnlargement: true })
          .jpeg({ quality: 94 })
          .toFile(path)
      }
      console.log(id, 'saved', data.length)
    } catch (e) {
      console.warn(id, e.message, e.cause?.message)
    }
  }
}
await Promise.all([worker(), worker(), worker()])
