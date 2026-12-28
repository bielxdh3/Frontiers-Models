import * as THREE from 'three';
import type { CarState } from '../car/physics';
import type { CameraMode, ObstacleRecord } from '../types';
import type { Track } from '../world/track';
import type { Terrain } from '../world/terrain';
import { clamp, lerp } from '../core/rng';

export class CameraController {
  private readonly currentPos = new THREE.Vector3(0, 6, 120);
  private readonly currentLook = new THREE.Vector3(0, 4, 90);
  private currentFov = 62;
  private initialized = false;
  public overridePose: { pos: [number, number, number]; look: [number, number, number]; fov?: number } | null = null;
  public clipCount = 0;

  reset(car: CarState): void {
    const fwd = new THREE.Vector3(-Math.sin(car.yaw), 0, -Math.cos(car.yaw));
    this.currentPos.copy(car.position).addScaledVector(fwd, -6.2).add(new THREE.Vector3(0, 2.05, 0));
    this.currentLook.copy(car.position).addScaledVector(fwd, 12).add(new THREE.Vector3(0, 0.9, 0));
    this.initialized = true;
  }

  update(
    camera: THREE.PerspectiveCamera,
    car: CarState,
    mode: CameraMode,
    dt: number,
    track: Track,
    terrain: Terrain,
    obstacles: ObstacleRecord[],
    isGarage = false,
    garageAngle = 0,
    isGridIntro = false,
    introProgress = 0,
    isMenuOrbit = false,
    menuTime = 0
  ): void {
    if (this.overridePose) {
      camera.position.set(...this.overridePose.pos);
      camera.lookAt(...this.overridePose.look);
      camera.fov = this.overridePose.fov ?? 56;
      camera.updateProjectionMatrix();
      return;
    }

    if (isMenuOrbit) {
      // Live scenic Mediterranean waterfront sweep!
      const s = track.wrapS(track.data.startFinishS + Math.sin(menuTime * 0.08) * 140 + 40);
      const fr = track.getFrameAtS(s);
      camera.position.copy(fr.position).addScaledVector(fr.right, -12 + Math.sin(menuTime * 0.14) * 5).add(new THREE.Vector3(0, 4.8 + Math.sin(menuTime * 0.2) * 1.1, 0));
      const ahead = track.getFrameAtS(s + 45);
      camera.lookAt(ahead.position.x, ahead.position.y + 1.8, ahead.position.z);
      camera.fov = 58;
      camera.updateProjectionMatrix();
      return;
    }

    if (isGarage) {
      const dist = 5.4;
      camera.position.set(
        car.position.x + Math.sin(garageAngle) * dist,
        car.position.y + 1.55,
        car.position.z + Math.cos(garageAngle) * dist
      );
      camera.lookAt(car.position.x, car.position.y + 0.72, car.position.z);
      camera.fov = 44;
      camera.updateProjectionMatrix();
      return;
    }

    if (isGridIntro) {
      // ~5 s sweeping grid flyby right onto chase view!
      const t = clamp(introProgress, 0, 1);
      const st = t * t * (3 - 2 * t);
      const fwd = new THREE.Vector3(-Math.sin(car.yaw), 0, -Math.cos(car.yaw));
      const right = new THREE.Vector3(Math.cos(car.yaw), 0, -Math.sin(car.yaw));
      const pStart = car.position.clone().addScaledVector(fwd, 14).addScaledVector(right, -9).add(new THREE.Vector3(0, 4.2, 0));
      const pEnd = car.position.clone().addScaledVector(fwd, -6.2).add(new THREE.Vector3(0, 2.05, 0));
      camera.position.lerpVectors(pStart, pEnd, st);
      const look = car.position.clone().addScaledVector(fwd, lerp(0, 14, st)).add(new THREE.Vector3(0, 0.9, 0));
      camera.lookAt(look);
      camera.fov = lerp(48, 62, st);
      camera.updateProjectionMatrix();
      return;
    }

    if (!this.initialized) this.reset(car);

    const sinY = Math.sin(car.yaw);
    const cosY = Math.cos(car.yaw);
    const fwd = new THREE.Vector3(-sinY, 0, -cosY);
    const right = new THREE.Vector3(cosY, 0, -sinY);

    if (mode === 'cockpit') {
      // First-person inside cabin looking over hood, dashboard, and rotating steering wheel!
      const [ex, ey, ez] = car.spec.cockpitEye;
      const swayX = clamp(-car.yawRate * 0.04, -0.04, 0.04);
      const eyeLocal = new THREE.Vector3(ex + swayX, ey + car.pitch * -0.18, ez);
      eyeLocal.applyAxisAngle(new THREE.Vector3(0, 0, 1), car.roll);
      eyeLocal.applyAxisAngle(new THREE.Vector3(1, 0, 0), car.pitch);
      eyeLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), car.yaw);
      camera.position.copy(car.position).add(eyeLocal);

      const lookTarget = car.position.clone()
        .addScaledVector(fwd, 32)
        .addScaledVector(right, clamp(car.steerInputSmoothed * 2.2, -3.5, 3.5))
        .add(new THREE.Vector3(0, ey - 0.16 + car.pitch * 3.0, 0));
      camera.lookAt(lookTarget);
      const targetFov = 68 + clamp((car.speedKmh / 260) * 8, 0, 8) + (car.nitroActive ? 4 : 0);
      this.currentFov = lerp(this.currentFov, targetFov, Math.min(1, dt * 7));
      camera.fov = this.currentFov;
      camera.updateProjectionMatrix();
      return;
    }

    // Chase Camera (~6m behind, ~1.95m above, horizon in upper third, speed/nitro FOV 60-75 deg!)
    const chaseDist = 6.05 + clamp(car.speedKmh / 280, 0, 1) * 0.85 + (car.nitroActive ? 0.35 : 0);
    const chaseHeight = 1.92;
    const velYawOffset = clamp(car.yawRate * 0.10, -0.16, 0.16);
    const desiredPos = car.position.clone()
      .addScaledVector(fwd, -chaseDist)
      .addScaledVector(right, -velYawOffset * 2.4)
      .add(new THREE.Vector3(0, chaseHeight, 0));

    // Collision pullback against terrain heightfield & trackside walls/buildings!
    const groundAtCam = terrain.sampleHeight(desiredPos.x, desiredPos.z);
    if (desiredPos.y < groundAtCam + 0.85) {
      desiredPos.y = groundAtCam + 0.85;
    }
    const camNear = track.nearestXZ(desiredPos.x, desiredPos.z, car.s);
    const roadAtCam = camNear.frame.position.y + camNear.lateral * Math.sin(camNear.frame.bankRad);
    if (desiredPos.y < roadAtCam + 0.65) {
      desiredPos.y = roadAtCam + 0.65;
    }
    // Check solid buildings for smooth pullback
    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      if (ob.kind !== 'building') continue;
      if (Math.abs(ob.x - desiredPos.x) > ob.radius + 2 || Math.abs(ob.z - desiredPos.z) > ob.radius + 2) continue;
      const d = Math.hypot(desiredPos.x - ob.x, desiredPos.z - ob.z);
      if (d < ob.radius + 0.8 && desiredPos.y < ob.y + ob.height) {
        const pull = (ob.radius + 0.8 - d) / Math.max(0.5, chaseDist);
        desiredPos.lerp(car.position.clone().add(new THREE.Vector3(0, 1.8, 0)), clamp(pull, 0, 0.75));
      }
    }

    const desiredLook = car.position.clone()
      .addScaledVector(fwd, 16)
      .add(new THREE.Vector3(0, 0.72, 0));

    const posAlpha = Math.min(1, dt * 8.5);
    this.currentPos.lerp(desiredPos, posAlpha);
    this.currentLook.lerp(desiredLook, Math.min(1, dt * 11));

    // Final terrain safety clamp so camera NEVER clips beneath terrain
    const thNow = terrain.sampleHeight(this.currentPos.x, this.currentPos.z);
    if (this.currentPos.y < thNow + 0.5) {
      this.currentPos.y = thNow + 0.5;
      this.clipCount++;
    }

    camera.position.copy(this.currentPos);
    camera.lookAt(this.currentLook);

    const targetFov = 60 + clamp((car.speedKmh / 250) * 11, 0, 11) + (car.nitroActive ? 4.5 : 0);
    this.currentFov = lerp(this.currentFov, targetFov, Math.min(1, dt * 6));
    camera.fov = this.currentFov;
    camera.updateProjectionMatrix();
  }
}
