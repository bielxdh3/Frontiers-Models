// Assembles the static world scene for one quality level and owns the
// per-mode (golden hour / night) switch for everything in it.
import * as THREE from 'three';
import { Atmosphere } from './atmosphere.js';
import { buildBarriers, createBarrierMaterials } from './barriers.js';
import { buildEnvironment } from './environment.js';
import { createNightUniforms } from './glsl.js';
import { buildTerrain, createGroundMaterial } from './ground.js';
import { Post } from './post.js';
import { buildRoad } from './road.js';
import { createWater } from './water.js';

export class Stage {
  constructor(renderer, assets, world, line, quality, scenery) {
    this.renderer = renderer;
    this.assets = assets;
    this.world = world;
    this.quality = quality;
    const low = quality === 'low';
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.35, 9000);
    this.atmosphere = new Atmosphere(renderer, this.scene, this.camera, assets, quality);
    this.night = createNightUniforms();

    this.groundMaterial = createGroundMaterial(assets, this.atmosphere, this.night);
    this.terrain = buildTerrain(world, this.groundMaterial, { low });
    const road = buildRoad(world, line, { assets, atmosphere: this.atmosphere, night: this.night, ground: this.groundMaterial });
    this.road = road.group;
    this.roadMaterials = road.materials;
    this.barrierMaterials = createBarrierMaterials(assets, this.atmosphere, this.night);
    this.barriers = buildBarriers(world, this.barrierMaterials);
    this.water = createWater(world, this.atmosphere, this.night, { low });
    this.scene.add(this.terrain, this.road, this.barriers, this.water.mesh);
    this.environment = buildEnvironment(world, scenery, {
      assets, atmosphere: this.atmosphere, night: this.night, ground: this.groundMaterial, water: this.water, quality
    });
    this.scene.add(this.environment.group);

    // The world never moves: compute its matrices once and skip it afterwards,
    // or every render pass would walk thousands of still objects.
    this.scene.updateMatrixWorld(true);
    for (const root of [this.terrain, this.road, this.barriers, this.environment.group]) root.updateMatrixWorld = () => {};

    this.post = new Post(renderer, this.scene, this.camera, quality);
    this.mode = null;
    this.hooks = [(mode) => this.environment.setMode(mode)];
  }

  /** Extra content (environment, props) registers its per-mode switch here. */
  onMode(fn) {
    this.hooks.push(fn);
    if (this.mode) fn(this.mode);
  }

  setMode(mode) {
    this.mode = mode;
    this.night.night.value = mode === 'night' ? 1 : 0;
    this.atmosphere.setMode(mode);
    this.water.setMode(mode, this.atmosphere);
    this.post.setMode(mode);
    for (const fn of this.hooks) fn(mode);
  }

  setSize(width, height, scale) {
    this.renderer.setPixelRatio(scale);
    this.renderer.setSize(width, height, false);
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.post.setSize(size.x, size.y);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.atmosphere.refit();
  }

  render(dt, options) {
    this.night.time.value += dt;
    this.atmosphere.update();
    this.post.render(dt, { sunDir: this.atmosphere.sunDir, ...options });
  }
}
