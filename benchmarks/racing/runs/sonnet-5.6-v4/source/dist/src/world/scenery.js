// Builds every placed thing from the world and its seed, in an order that lets
// later passes avoid earlier ones. Records the solid footprints on the world so
// validateWorld() checks exactly what gets rendered. DOM-free.
import { buildCliffs } from './cliffs.js';
import { placeCountryside } from './countryside.js';
import { placeFlora } from './flora.js';
import { placeLandmarks } from './landmarks.js';
import { placeRoadside } from './roadside.js';
import { placeRocks } from './rocks.js';
import { Site } from './site.js';
import { placeVillage } from './village.js';
import { placeWaterfront } from './waterfront.js';

export function buildScenery(world) {
  const site = new Site(world);
  const out = {
    buildings: [], streets: [], church: null, plaza: null,
    gantry: null, lighthouse: null, bridge: null, overlook: null, jetties: [],
    props: [], walls: [], strings: [], laundry: [], flags: [], banners: [], reflectors: [], lamps: [],
    trees: [], shrubs: [], grass: [], plants: [], farTrees: [],
    cliffs: buildCliffs(world), rocks: []
  };
  placeLandmarks(site, out);
  placeVillage(site, out);
  placeWaterfront(site, out);
  placeCountryside(site, out);
  placeRoadside(site, out);
  placeRocks(site, out);
  // garden and field walls are footprints too
  for (const w of out.walls) {
    const x = (w.a[0] + w.b[0]) / 2, z = (w.a[1] + w.b[1]) / 2;
    const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1];
    const length = Math.hypot(dx, dz);
    if (length < 0.2) continue;
    const [lo, hi] = site.groundRange([w.a, [x, z], w.b]);
    w.y = lo - 0.05;
    w.top = hi + w.h;
    site.objects.push({ kind: 'wall', x, y: w.y, z, w: length, d: 0.32, h: w.top - w.y, rot: Math.atan2(-dz, dx), sunk: hi - lo + 0.1 });
    site.reserve({ x, z, w: length, d: 0.4, rot: Math.atan2(-dz, dx) });
  }
  placeFlora(site, out);
  world.objects = site.objects;
  return out;
}
