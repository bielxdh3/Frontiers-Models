// Collect the development measurements without altering or re-rendering any capture.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const get=name=>JSON.parse(readFileSync('output/playwright/'+name+'.json','utf8'))
const overview=get('overview-fps')
const fast=get('fast-fps')
const layout=get('layout')
const physics=get('outcomes')
const platform=get('platform')
assert.equal(layout.length,6)
assert.ok(layout.every(item=>!item.issues.length && item.panels===20))
assert.equal(physics.slow.at(-1).reawakened,true)
const data={
 platform,
 frames:{unit:'Animation callbacks per second at 1920 by 1080. p95 and max are milliseconds between callbacks.',overview,fast},
 layout,
 solver:{
  protocol:'Isolated GPU trial. Starts at 2.95 times the sum of the radii. Sample times are independent of the screen recordings.',
  keys:{
    t:'Simulated seconds since initial placement',
    count:'Live particle count',
    total:'Sum of particle GM divided by the initial combined GM',
    near:'Mass fraction within 1.36 Earth radii of the Earth-source centroid',
    distant:'Mass fraction beyond 1.36 Earth radii',
    bound:'Subset of distant mass below the two-body escape threshold with h squared divided by GM larger than Earth radius',
    unbound:'Fraction with squared speed >= 2 GM / max(radius, distance), relative to the Earth-source mean velocity',
    max:'Greatest distance from the Earth-source centroid in kilometres',
    separation:'Distance between the two source centroids in kilometres, zero for a single sleeping aggregate',
    asleep:'Solver has measured coherent rigid motion and is retaining the full site buffers',
    reawakened:'The sleeping aggregate successfully resumed integration with the same number of sites'
  },
  caveat:'The speed and angular momentum tests use the initial combined GM as a point mass. These instantaneous estimates do not certify a permanent orbit or escape. No aggregate centre is tracked after complete disruption.',
  samples:physics
 }
}
mkdirSync('verification',{recursive:true})
writeFileSync('verification/measurements.json',JSON.stringify(data,null,2)+'\n')