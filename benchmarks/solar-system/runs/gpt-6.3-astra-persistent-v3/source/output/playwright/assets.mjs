const urls=["https://astrogeology.usgs.gov/search/map/io_galileo_ssi_global_color_merge_mosaic_1km","https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_global_image_mosaic_map","https://astrogeology.usgs.gov/search/map/callisto_galileo_voyager_global_mosaic_1km","https://astrogeology.usgs.gov/search/map/ganymede_voyager_galileo_ssi_global_mosaic_1km","https://astrogeology.usgs.gov/search/map/enceladus_cassini_global_mosaic_110m","https://science.nasa.gov/resource/pluto-global-color-map/","https://science.nasa.gov/resource/map-of-triton/"];
await Promise.all(urls.map(async (url,i)=>{
 try{
 const r=await fetch(url), data=await r.text()
 const links=[...data.matchAll(/(?:href|src|data-src)=["']([^"']+)["']/g)].map(m=>m[1]).filter(x=>/\.(tif|jpg|jpeg|png|jp2|zip|img|webp)|download|astropedia/i.test(x)&&!/favicon|logo/.test(x))
 console.log(i,r.status,JSON.stringify([...new Set(links)].slice(0,10)))
 }catch(e){console.log(i,e.message,e.cause?.message)}
}))