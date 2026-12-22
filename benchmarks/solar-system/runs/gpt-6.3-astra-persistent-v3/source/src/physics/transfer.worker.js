import {solveShot} from './aim.js'

// Only numerical copies enter this worker. It cannot modify live bodies or
// steer an object after launch.
self.onmessage=({data:{bodies,gravity,shot,serial}})=>{
  const source=bodies[shot.source],target=bodies[shot.target]
  const v=solveShot({bodies,gravity},{...shot,source,target})
  self.postMessage({serial,v})
}