import fs from 'node:fs'
const get=p=>JSON.parse(fs.readFileSync(p,'utf8'))
const photos=get('scripts/photography.json'),audio=get('scripts/samples.json')
const usage={cape_hill:'Golden-hour reflection source and sky',moonlit_golf:'Night reflection source and sky',hide:'Interior hide, coated paint microstructure and coated accents',rubber:'Tire compound and rubber inserts',alloy:'Wheel and brake metal',road:'Tarmac, worn markings and aggregate',beach:'Sand wash, dunes and road drifts',limestone:'Coastal rock, cliff projections and scree',stone:'Seawall, earthworks and bridge masonry',verge:'Aggregate source study, development only',planks:'Timber, doors and fences',palm:'Trunk and palm stem detail',curb:'Kerbs, precast concrete and trim',soil:'Inland terrain',stucco:'Plaster and colored facades',roof:'Ceramic tiles and planters',cobble:'Setts and square paving',facade:'Old masonry, foundations and tower',pine:'Conifer and olive bark',loam:'Forest floor'}
let s=`# Art and audio sources

All vehicles, panels, interiors, wheels, buildings, plants, terrain, water, road furniture and track geometry are authored in this project. There are no downloaded meshes, game templates, external fonts or runtime content services. The commercial comparison images are only used by the verification tools. None is in the web build.

## Photographic materials and lighting

The [Poly Haven license](https://polyhaven.com/license) covers the following files under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The names link to the original asset pages. Map suffixes c, n and a respectively denote base color, OpenGL normal and packed occlusion, roughness and metalness. The forest floor also carries roughness in the alpha channel of loam-ca.png. Texture files live in assets/maps and both Radiance environments live in assets/sky.

| File base | Image set | Size | Use |
| --- | --- | --- | --- |
`
for(let [k,v] of Object.entries(photos))s+='| '+k+' | ['+v.source.split('/').at(-1)+']('+v.source+') | '+v.res.toUpperCase()+' | '+usage[k]+' |\n'
s+=`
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
`
for(let [name,v] of Object.entries(audio)){
 s+='| '+name+' | ['+decodeURIComponent(v.recording).replaceAll('[','(').replaceAll(']',')')+']('+v.source+') | '+v.at.toFixed(2)+' | '+v.seconds.toFixed(2)+' | '+(v.loop?'yes':'no')+' |\n'
}
s+='\n## Software\n\nThe web bundle uses Three.js for rendering, Delaunator for triangulation and robust-predicates for geometric predicates. Their distribution notices are in THIRD-PARTY.txt. Playwright, esbuild, Sharp and FFmpeg are local development tools.\n'
fs.writeFileSync('ASSET-LICENSES.md',s)
fs.writeFileSync('THIRD-PARTY.txt',['three','delaunator','robust-predicates'].map(k=>k+' '+get('node_modules/'+k+'/package.json').version+'\n\n'+fs.readFileSync('node_modules/'+k+'/LICENSE','utf8')).join('\n\n'))
