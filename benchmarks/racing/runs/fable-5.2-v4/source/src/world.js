// World assembly: everything is derived from track.json in the order mandated by the brief (§3.1):
// spline -> road mesh/collider -> terrain carved to the road -> exclusion zone -> barriers/checkpoints -> AI line -> buildings/vegetation by ground query.
import * as THREE from 'three';
import { buildTrack } from './track.js';
import { buildHeightfield, makeGround } from './heightfield.js';
import { terrainMaterial, buildTerrain } from './terrain.js';
import { buildRoad } from './road.js';
import { buildRacingLine } from './ai.js';
import { Scatter } from './scatter.js';
import { buildVillage } from './village.js';
import { buildProps, buildWater, NightLights } from './props.js';
import { buildFlora } from './flora.js';

export async function buildWorld(gfx, assets, progress = async () => { }) {
  const json = await (await fetch('track.json')).json();
  const W = { json, stats: {}, lamps: [] };
  await progress('track', 0.05); const T = W.T = buildTrack(json);
  await progress('terrain', 0.12); const H = W.H = buildHeightfield(T); W.groundAt = makeGround(T, H);
  const scene = gfx.scene;
  W.terrainMat = terrainMaterial(assets); W.terrain = buildTerrain(H, W.terrainMat, scene);
  await progress('road', 0.3); W.line = buildRacingLine(T); W.road = buildRoad(T, H, assets, scene, W.line);
  const S = W.scatter = new Scatter(W, scene);
  await progress('village', 0.42); W.village = buildVillage(W, S, assets, scene); W.villageLamps = W.village.lamps;
  await progress('props', 0.55); W.props = buildProps(W, S, assets, scene);
  await progress('vegetation', 0.68); W.flora = buildFlora(W, S, assets);
  await progress('instancing', 0.85); W.stats.scatter = S.build();
  await progress('ocean', 0.92); W.water = buildWater(W, scene);
  W.night = new NightLights(W, scene, 4);
  W.queryColliders = (x, z, r) => S.query(x, z, r);
  W.objects = S.objects; W.colliders = S.colliders;
  W.lodScale = 1;
  W.setMode = (mode, quality) => { W.lodScale = quality === 'low' ? 0.6 : 1; W.night.setMode(mode === 'night', quality); };
  W.update = (dt, cam) => { S.update(cam, W.lodScale); W.night.update(dt, cam); };
  W.stats.village = W.village.stats; W.stats.props = W.props.stats; W.stats.flora = W.flora; W.stats.water = W.water.stats; W.stats.road = W.road.stats;
  await progress('done', 1.0);
  return W;
}
