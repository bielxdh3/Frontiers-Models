// The five start lamps under the gantry: they light up one after the other during the countdown and turn green for the start.
import * as THREE from 'three';
import { lit } from './shared.ts';
export class StartLights {
  private lamps: THREE.MeshStandardMaterial[] = []; group = new THREE.Group();
  constructor(scene: THREE.Scene, at: { x: number; y: number; z: number; rot: number }) {
    this.group.position.set(at.x, at.y, at.z); this.group.rotation.y = -at.rot; this.group.name = 'startLights'; const g = new THREE.CylinderGeometry(0.17, 0.17, 0.05, 28).rotateX(Math.PI / 2);
    for (let i = 0; i < 5; i++) { const m = lit(new THREE.MeshStandardMaterial({ color: 0x120303, roughness: 0.25, emissive: 0xffffff, emissiveIntensity: 0 }), { key: 'startlamp' }); m.name = 'startLamp'; this.lamps.push(m); const o = new THREE.Mesh(g, m); o.position.set(-1.12 + i * 0.56, 0, 0.115); this.group.add(o); } scene.add(this.group); this.set(0, false, false);
  }
  /** n lamps lit; green = go. */
  set(n: number, green: boolean, night: boolean) { this.lamps.forEach((m, i) => { const on = green || i < n, k = night ? 1.6 : 13; m.emissive.setRGB(green ? 0.04 : 1, green ? 1 : 0.035, green ? 0.22 : 0.015); m.emissiveIntensity = on ? k : 0; m.color.setRGB(on ? 0.1 : 0.035, on && green ? 0.1 : 0.012, 0.012); }); }
}
