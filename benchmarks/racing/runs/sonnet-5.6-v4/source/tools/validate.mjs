// Runs validateWorld() headlessly: node tools/validate.mjs
import fs from 'node:fs';
import { buildScenery } from '../src/world/scenery.js';
import { validateWorld } from '../src/world/validate.js';
import { World } from '../src/world/world.js';

const def = JSON.parse(fs.readFileSync(new URL('../track.json', import.meta.url)));
const world = new World(def);
console.time('scenery');
const scenery = buildScenery(world);
console.timeEnd('scenery');
const count = (list) => list.length;
console.log('placed', JSON.stringify(Object.fromEntries(Object.entries(scenery).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, count(v)]))));
const archetypes = {};
for (const b of scenery.buildings) archetypes[b.type] = (archetypes[b.type] || 0) + 1;
console.log('buildings by type', JSON.stringify(archetypes));
const report = validateWorld(world);
console.log(JSON.stringify(report.stats));
console.log('ok:', report.ok, 'errors:', report.errorCount, JSON.stringify(report.counts));
for (const e of report.errors.slice(0, 20)) console.log(' ', e.code, e.message);
process.exitCode = report.ok ? 0 : 1;
