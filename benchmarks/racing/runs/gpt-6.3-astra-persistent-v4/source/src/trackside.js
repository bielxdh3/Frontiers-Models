import {makePavement} from './pavement.js'
import {ocean} from './sea.js'
import {Grove,createCoastalSpecies,beachGarden} from './green.js'
import {coastProps} from './props.js'
import {trees,descent} from './woods.js'
import {rockyCoast,bridgeAndFences} from './viaduct.js'
import {village} from './village.js'
import {furniture} from './street.js'
import {installNight} from './light.js'
import {validateWorld} from './ground.js'
export async function scenery(pipe,update){
 makePavement(pipe)
 ocean(pipe)
 await update(.62,'Shaping the waterfront')
 coastProps(pipe)
 const grove=new Grove(pipe)
 createCoastalSpecies(grove)
 beachGarden(grove)
 trees(grove)
 rockyCoast(pipe,grove)
 bridgeAndFences(pipe)
 await update(.69,'Tiling the roofs')
 village(pipe,grove)
 furniture(pipe,grove)
 await update(.75,'Planting the woods')
 descent(grove)
 grove.finish()
 pipe.grove=grove
 installNight(pipe)
 pipe.validation=validateWorld(pipe.w)
}
