// The cockpit mirrors: one narrow rear view, drawn every other frame from the
// tail of the player's car and shared by the three mirror faces.
import * as THREE from 'three';

export class Mirror {
  constructor() {
    this.target = new THREE.WebGLRenderTarget(640, 160, { type: THREE.HalfFloatType, samples: 4 });
    this.target.texture.name = 'rear-view';
    this.camera = new THREE.PerspectiveCamera(15, 4, 0.5, 420);
    this.material = new THREE.MeshBasicMaterial({ map: this.target.texture, color: 0xc4ccd6 });
    this.material.name = 'mirror-view';
    this.frame = 0;
  }

  /** `car` is the physics state, `rig` its visual, hidden while the view is drawn. */
  render(renderer, scene, car, rig) {
    if (this.frame++ % 2) return;
    const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
    this.camera.position.set(car.x - fx * 1.7, car.y + 1.2, car.z - fz * 1.7);
    this.camera.lookAt(car.x - fx * 30, car.y + 0.4, car.z - fz * 30);
    const previous = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false; // reuse the frame's shadow maps
    rig.group.visible = false;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, this.camera);
    renderer.setRenderTarget(previous);
    rig.group.visible = true;
    renderer.shadowMap.autoUpdate = shadows;
  }
}
