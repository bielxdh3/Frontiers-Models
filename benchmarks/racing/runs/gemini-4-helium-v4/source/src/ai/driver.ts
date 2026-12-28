import type { ControlInput } from '../core/input';
import type { CarState } from '../car/physics';
import type { Track } from '../world/track';
import type { Difficulty } from '../types';
import { clamp, lerp } from '../core/rng';

export class AiDriver {
  public targetLane = 0;
  private laneTimer = 0;
  private readonly skillBias: number;
  private readonly overtakeAggression: number;

  constructor(private readonly slotIndex: number, difficulty: Difficulty) {
    const basePace = difficulty === 'easy' ? 0.80 : difficulty === 'normal' ? 0.90 : 0.98;
    // Slight varied natural skill across the 5 AI drivers so pack races side-by-side!
    this.skillBias = basePace + (slotIndex - 2) * 0.024;
    this.overtakeAggression = difficulty === 'easy' ? 0.3 : difficulty === 'normal' ? 0.65 : 0.95;
    this.targetLane = (slotIndex % 2 === 0 ? -1 : 1) * 1.4;
  }

  computeInput(car: CarState, allCars: CarState[], track: Track, dt: number, isPlayerAutopilot = false): ControlInput {
    this.laneTimer -= dt;
    const fNow = track.getFrameAtS(car.s);
    const lookAheadDist = clamp(16 + car.speedMs * 0.65, 16, 48);
    const fAhead = track.getFrameAtS(car.s + lookAheadDist);
    const fFar = track.getFrameAtS(car.s + lookAheadDist + 32);

    // Detect cars directly ahead to switch lane & overtake cleanly!
    let blockAhead = false;
    let blockLat = 0;
    for (const other of allCars) {
      if (other.id === car.id) continue;
      const ds = track.signedDeltaS(car.s, other.s);
      if (ds > 2 && ds < 22) {
        const dLat = other.lateral - car.lateral;
        if (Math.abs(dLat) < 2.9) {
          blockAhead = true;
          blockLat = other.lateral;
          break;
        }
      }
    }

    if (blockAhead && this.laneTimer <= 0) {
      const halfW = fNow.width * 0.5 - 2.1;
      this.targetLane = blockLat > 0 ? Math.max(-halfW, blockLat - 3.6) : Math.min(halfW, blockLat + 3.6);
      this.laneTimer = 1.6 / Math.max(0.4, this.overtakeAggression);
    } else if (this.laneTimer <= 0 && !blockAhead) {
      // Racing line cuts subtly toward inside of upcoming corners
      const apexBias = clamp(-fAhead.curvature * 145, -2.4, 2.4);
      this.targetLane = lerp(this.targetLane, apexBias, 0.25);
      this.laneTimer = 0.35;
    }

    const halfSafe = fAhead.width * 0.5 - 1.9;
    const clampedLane = clamp(this.targetLane, -halfSafe, halfSafe);
    const aimPoint = fAhead.position.clone().addScaledVector(fAhead.right, clampedLane);

    // Compute signed heading angle to aimPoint in body frame
    const toX = aimPoint.x - car.position.x;
    const toZ = aimPoint.z - car.position.z;
    const sinY = Math.sin(car.yaw);
    const cosY = Math.cos(car.yaw);
    const fwdX = -sinY;
    const fwdZ = -cosY;
    const rightX = cosY;
    const rightZ = -sinY;
    const localFwd = toX * fwdX + toZ * fwdZ;
    const localRight = toX * rightX + toZ * rightZ;
    // Right-handed steering: localRight > 0 => target is RIGHT => steer > 0 (D)!
    const angleErr = Math.atan2(localRight, Math.max(1.0, localFwd));
    const steer = clamp(angleErr * 2.25, -1, 1);

    // Curvature-based target speed (30-40m corners => ~80-95 km/h cleanly!)
    const maxCurv = Math.max(Math.abs(fNow.curvature), Math.abs(fAhead.curvature), Math.abs(fFar.curvature));
    const effectiveMu = car.spec.gripMu * 0.92;
    const vCornerMs = maxCurv > 0.002 ? Math.sqrt((effectiveMu * 9.81) / maxCurv) : car.spec.topSpeedKmh / 3.6;
    const skillMult = isPlayerAutopilot ? 0.96 : this.skillBias;
    const targetMs = Math.min((car.spec.topSpeedKmh / 3.6) * skillMult, Math.max(18, vCornerMs * skillMult));

    let throttle = 0;
    let brake = 0;
    if (car.speedMs < targetMs - 1.2) {
      throttle = clamp((targetMs - car.speedMs) / 6.0, 0.35, 1.0);
    } else if (car.speedMs > targetMs + 2.5) {
      brake = clamp((car.speedMs - targetMs) / 9.0, 0.15, 0.92);
    } else {
      throttle = 0.55;
    }

    // Use nitro on long straightaways when safe
    const useNitro = (maxCurv < 0.004 && car.speedKmh > 120 && car.nitro > 45 && !blockAhead && (isPlayerAutopilot || this.overtakeAggression > 0.6));

    return { throttle, brake, steer, nitro: useNitro, handbrake: false };
  }
}
