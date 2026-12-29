import * as THREE from 'three';
import type { CarState } from './physics';

interface Particle {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  life: number; maxLife: number;
  size: number;
  color: THREE.Color;
}

/** Lightweight pooled InstancedMesh particle system for tire smoke, sand/dust, and nitro sparks */
export class ParticleSystem {
  public readonly mesh: THREE.InstancedMesh;
  private readonly maxCount = 480;
  private readonly particles: Particle[] = [];
  private cursor = 0;
  private readonly dummy = new THREE.Object3D();

  constructor() {
    const geom = new THREE.SphereGeometry(0.28, 10, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.20,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(geom, mat, this.maxCount);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'car_particles';
    for (let i = 0; i < this.maxCount; i++) {
      this.particles.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, size: 0.001, color: new THREE.Color('#ddd') });
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, new THREE.Color('#ddd'));
    }
  }

  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, colorHex: string): void {
    const p = this.particles[this.cursor];
    this.cursor = (this.cursor + 1) % this.maxCount;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.size = size; p.life = life; p.maxLife = life;
    p.color.set(colorHex);
  }

  emitFromCar(car: CarState): void {
    const sinY = Math.sin(car.yaw);
    const cosY = Math.cos(car.yaw);
    const rightX = cosY;
    const rightZ = -sinY;
    const rearOff = car.spec.wheelbase * 0.5;
    const rx = car.position.x + sinY * rearOff;
    const rz = car.position.z + cosY * rearOff;
    const hw = car.spec.trackWidthR * 0.48;

    // Tire smoke on heavy slip
    if (car.slipRatio > 0.25 && car.speedKmh > 25 && car.grounded) {
      for (const sgn of [-1, 1]) {
        if (Math.random() < car.slipRatio * 0.7) {
          this.emit(
            rx + rightX * sgn * hw,
            car.position.y + 0.16,
            rz + rightZ * sgn * hw,
            (Math.random() - 0.5) * 1.6,
            0.8 + Math.random() * 1.2,
            (Math.random() - 0.5) * 1.6,
            0.55 + Math.random() * 0.55,
            0.75 + Math.random() * 0.45,
            car.surface === 'sand' ? '#d8c096' : '#e4e7ec'
          );
        }
      }
    }

    // Off-road sand/dust plume
    if ((car.surface === 'sand' || car.surface === 'grass') && car.speedKmh > 20 && car.grounded) {
      for (const sgn of [-1, 1]) {
        if (Math.random() < 0.65) {
          this.emit(
            rx + rightX * sgn * hw,
            car.position.y + 0.22,
            rz + rightZ * sgn * hw,
            -car.vx * 0.12 + (Math.random() - 0.5) * 2.0,
            1.1 + Math.random() * 1.5,
            -car.vz * 0.12 + (Math.random() - 0.5) * 2.0,
            0.85 + Math.random() * 0.75,
            0.9 + Math.random() * 0.4,
            car.surface === 'sand' ? '#d6b687' : '#9c8664'
          );
        }
      }
    }
  }

  update(dt: number): void {
    for (let i = 0; i < this.maxCount; i++) {
      const p = this.particles[i];
      if (p.life <= 0) {
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy += 0.6 * dt;
      const frac = 1 - p.life / p.maxLife;
      const s = p.size * (0.65 + frac * 1.65) * Math.max(0.01, 1 - frac * 0.6);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.scale.setScalar(s);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, p.color);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
