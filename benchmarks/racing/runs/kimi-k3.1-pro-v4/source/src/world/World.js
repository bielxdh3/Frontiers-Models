import * as THREE from 'three';
import { Track } from './Track.js';
import { Terrain } from './Terrain.js';
import { buildRoad } from './Road.js';
import { validateWorld } from './validateWorld.js';
import { buildWaterfront } from './Waterfront.js';
import { buildCliffside } from './Cliffside.js';
import { buildVillage } from './Village.js';
import { buildWoods } from './Woods.js';
import { buildBridge } from './Bridge.js';

export class World {
  constructor(scene, trackData, materials) {
    this.scene = scene;
    this.track = new Track(trackData);
    this.events = [];
    this.obstacles = [];
    this.buildings = [];
    this.checkpoints = [];
    this.materials = materials;
    this.road = buildRoad(this.track, materials);
    scene.add(this.road.group);
    materials.terrain.vertexColors = true;
    this.terrain = new Terrain(this.track, materials.terrain, materials.forestFloor, { Z2: materials.gravel, Z3: materials.gravel });
    scene.add(this.terrain.mesh);
    this.waterfront = buildWaterfront(this, materials);
    scene.add(this.waterfront.group);
    this.cliffside = buildCliffside(this, materials);
    this.village = buildVillage(this, materials);
    this.bridge = buildBridge(this, materials);
    this.woods = buildWoods(this, materials);
    this.zones = { Z1: this.waterfront, Z2: this.cliffside, Z3: this.village, Z4: this.woods };
    for (const zone of [this.cliffside, this.village, this.bridge, this.woods]) scene.add(zone.group);
    for (let i = 0; i < 12; i++) {
      const s = i * this.track.length / 12;
      const point = this.track.pointAt(s);
      this.checkpoints.push({ sequence: i, s, position: point.position.clone(), radius: 13 });
    }
    this.road.group.updateMatrixWorld(true);
    this.validation = validateWorld(this);
    if (!this.validation.valid) console.error('World validation failed', this.validation.errors);
    else console.info('World validation passed', this.validation.metrics);
  }

  spawnOnRoad(s, lane = 0) {
    const { frame, position } = this.track.pointAt(s, lane, 0);
    const raycaster = new THREE.Raycaster(new THREE.Vector3(position.x, position.y + 80, position.z), new THREE.Vector3(0, -1, 0), 0, 200);
    const hit = raycaster.intersectObject(this.road.asphalt, false)[0];
    if (hit) position.y = hit.point.y;
    return { frame, position };
  }

  update(time, night = false) {
    this.waterfront.update(time, night);
    this.cliffside.update(time, night);
    this.village.update(time, night);
    this.bridge.update(time, night);
  }

  setQuality(quality) {
    this.woods.setQuality(quality);
  }

  zoneAudit() {
    return {
      Z1: this.waterfront.audit(), Z2: this.cliffside.audit(), Z3: this.village.audit(),
      Z4: { ...this.woods.audit(), bridge: this.bridge.audit() },
    };
  }

  validate() {
    this.validation = validateWorld(this);
    return this.validation;
  }
}
