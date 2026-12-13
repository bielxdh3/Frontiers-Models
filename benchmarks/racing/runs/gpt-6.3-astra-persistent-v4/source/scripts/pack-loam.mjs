import sharp from 'sharp'
const alpha=await sharp('assets/maps/loam-a.jpg').extractChannel(1).raw().toBuffer()
await sharp('assets/maps/loam-c.jpg').joinChannel(alpha,{raw:{width:1024,height:1024,channels:1}}).png().toFile('assets/maps/loam-ca.png')
