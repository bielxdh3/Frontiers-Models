import * as THREE from 'three';
import type { CarSpec, ObstacleRecord } from '../types';
import type { Track } from '../world/track';
import type { Terrain } from '../world/terrain';
import type { ControlInput } from '../core/input';
import { clamp, lerp } from '../core/rng';

export interface CarState {
  id: string;
  isPlayer: boolean;
  spec: CarSpec;
  position: THREE.Vector3;
  yaw: number;        // 0 faces -Z; +yaw = CCW (LEFT); -yaw = CW (RIGHT)!
  pitch: number;      // body suspension pitch (visual)
  roll: number;       // body suspension roll (visual)
  vx: number;         // world velocity X
  vy: number;         // world velocity Y
  vz: number;         // world velocity Z
  yawRate: number;    // rad/s around +Y
  steerAngle: number; // current front-axle wheel steer angle (rad, + = RIGHT? NO: keep wheelAngle right-handed: + = LEFT/CCW!)
  steerInputSmoothed: number; // -1 (left) .. +1 (right)
  wheelSpin: number;  // cumulative spin rad
  suspOffsets: [number, number, number, number]; // FL, FR, RL, RR vertical travel (m)
  rpm: number;
  gear: number;       // 1..6 (0 = reverse)
  shiftTimer: number;
  nitro: number;      // 0..100
  nitroActive: boolean;
  speedMs: number;
  speedKmh: number;
  slipRatio: number;  // 0..1+ for audio & tire smoke
  grounded: boolean;
  surface: 'asphalt' | 'curb' | 'sand' | 'grass';
  braking: boolean;
  throttle: number;
  onBridge: boolean;
  // Progress & race state
  s: number;
  lateral: number;
  lap: number;
  nextCheckpoint: number;
  totalProgress: number;
  lastValidS: number;
  lastValidPos: THREE.Vector3;
  lastValidYaw: number;
  offTrackTimer: number;
  resetCount: number;
  // Events for audio/particles
  lastImpactSpeed: number;
  scraping: boolean;
  justShifted: boolean;
  revLimiterHit: boolean;
}

/**
 * Simcade Front-Axle Vehicle Physics (120 Hz fixed timestep).
 *
 * Explicitly follows bicycle/Ackermann front-axle dynamics:
 *   - Forward vector:  f = (-sin(yaw), 0, -cos(yaw))
 *   - Right vector:    r = ( cos(yaw), 0, -sin(yaw))
 *   - Pressing D / Right => input.steer = +1 => front wheels steer RIGHT (yawRate < 0, clockwise from above)
 *   - Lateral force generated separately at front axle (from alpha_f) and rear axle (from alpha_r)
 *   - Yaw torque = F_yf * L_f - F_yr * L_r  (NO center-pivot 2D sprite rotation!)
 *   - Speed-sensitive steering damping + gentle self-stabilizing counter-steer damping
 *   - 30-40 m corners cleanly drivable at 75-95 km/h on the racing line!
 */
export function createCarState(id: string, isPlayer: boolean, spec: CarSpec, pos: THREE.Vector3, yaw: number, s: number): CarState {
  return {
    id,
    isPlayer,
    spec,
    position: pos.clone(),
    yaw,
    pitch: 0,
    roll: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yawRate: 0,
    steerAngle: 0,
    steerInputSmoothed: 0,
    wheelSpin: 0,
    suspOffsets: [0, 0, 0, 0],
    rpm: spec.idleRpm,
    gear: 1,
    shiftTimer: 0,
    nitro: 100,
    nitroActive: false,
    speedMs: 0,
    speedKmh: 0,
    slipRatio: 0,
    grounded: true,
    surface: 'asphalt',
    braking: false,
    throttle: 0,
    onBridge: false,
    s,
    lateral: 0,
    lap: 1,
    nextCheckpoint: 1,
    totalProgress: s,
    lastValidS: s,
    lastValidPos: pos.clone(),
    lastValidYaw: yaw,
    offTrackTimer: 0,
    resetCount: 0,
    lastImpactSpeed: 0,
    scraping: false,
    justShifted: false,
    revLimiterHit: false,
  };
}

export function stepCarPhysics(
  car: CarState,
  input: ControlInput,
  dt: number,
  track: Track,
  terrain: Terrain,
  obstacles: ObstacleRecord[],
  frozen = false
): void {
  const sp = car.spec;
  car.lastImpactSpeed = 0;
  car.scraping = false;
  car.justShifted = false;
  car.revLimiterHit = false;

  // Forward & Right basis in XZ (right-handed Y-up: yaw=0 faces -Z, +yaw=left/CCW, -yaw=right/CW)
  const sinY = Math.sin(car.yaw);
  const cosY = Math.cos(car.yaw);
  const fwdX = -sinY;
  const fwdZ = -cosY;
  const rightX = cosY;
  const rightZ = -sinY;

  if (frozen) {
    car.throttle = input.throttle;
    const targetRpm = lerp(sp.idleRpm, sp.redlineRpm * 0.72, input.throttle);
    car.rpm = lerp(car.rpm, targetRpm, Math.min(1, dt * 8));
    car.braking = input.brake > 0.1;
    car.nitroActive = false;
    // Keep grounded cleanly on road surface
    const road = track.sampleRoadSurface(car.position.x, car.position.z, car.s);
    if (road) {
      car.position.y = road.y;
      car.s = road.s;
      car.lateral = road.lateral;
      car.onBridge = road.frame.onBridge;
    }
    return;
  }

  // Body-frame velocity components: vLong (+ = forward), vLat (+ = moving RIGHT)
  let vLong = car.vx * fwdX + car.vz * fwdZ;
  let vLat = car.vx * rightX + car.vz * rightZ;
  const speedMs = Math.hypot(vLong, vLat);
  const speedKmh = speedMs * 3.6;

  // Smooth steering response with speed-sensitive damping (full authority <60 km/h, damped >120 km/h)
  const speedDamp = lerp(1.0, 0.42, clamp((speedKmh - 55) / 170, 0, 1));
  const maxSteerRad = THREE.MathUtils.degToRad(31) * speedDamp;
  const steerRate = Math.abs(input.steer) > Math.abs(car.steerInputSmoothed) ? 8.5 : 11.5;
  car.steerInputSmoothed = lerp(car.steerInputSmoothed, input.steer, Math.min(1, dt * steerRate));
  // Note: steerAngle in body frame: + = steering RIGHT (+rightX)
  car.steerAngle = car.steerInputSmoothed * maxSteerRad;

  // Mini-Nitro logic
  const wantNitro = input.nitro && car.nitro > 1.0 && input.throttle > 0.1 && vLong > 2;
  if (wantNitro) {
    car.nitroActive = true;
    car.nitro = Math.max(0, car.nitro - dt * 26); // ~3.8s full tank
  } else {
    car.nitroActive = false;
    const cleanSpeedCharge = speedKmh > 65 ? dt * 5.2 : dt * 1.4;
    const driftBonus = car.slipRatio > 0.25 && speedKmh > 45 ? dt * 14.0 : 0;
    car.nitro = Math.min(100, car.nitro + cleanSpeedCharge + driftBonus);
  }

  // Ground & surface detection from Single Source of Truth
  const near = track.nearestXZ(car.position.x, car.position.z, car.s);
  const roadSample = track.sampleRoadSurface(car.position.x, car.position.z, near.frame.s);
  const terrainY = terrain.sampleHeight(car.position.x, car.position.z);
  const groundY = roadSample ? Math.max(roadSample.y, roadSample.frame.onBridge ? roadSample.y : terrainY) : terrainY;
  const groundNormal = roadSample ? roadSample.normal : terrain.sampleNormal(car.position.x, car.position.z);

  if (roadSample) {
    car.surface = roadSample.surface === 'shoulder'
      ? (near.frame.zone === 'Z1' ? 'sand' : 'grass')
      : roadSample.surface;
    car.onBridge = roadSample.frame.onBridge;
  } else {
    car.surface = groundY < 4.5 && near.frame.zone === 'Z1' ? 'sand' : 'grass';
    car.onBridge = false;
  }

  // Surface grip & rolling drag
  const surfaceMu =
    car.surface === 'asphalt' ? 1.0 :
    car.surface === 'curb' ? 0.92 :
    car.surface === 'sand' ? 0.68 : 0.72;
  const surfaceDrag =
    car.surface === 'asphalt' ? 0.0 :
    car.surface === 'curb' ? 0.05 :
    car.surface === 'sand' ? 0.95 : 0.65;

  // Automatic 6-speed gearbox with realistic RPM & smooth torque dip on upshift
  const topMs = (sp.topSpeedKmh + (car.nitroActive ? sp.nitroTopSpeedBonusKmh : 0)) / 3.6;
  const wheelR = sp.wheelRadiusR;
  const prevGear = car.gear;
  if (vLong < -0.5 && input.brake > 0.1) {
    car.gear = 0; // reverse
  } else if (car.gear === 0 && vLong >= -0.2) {
    car.gear = 1;
  }

  if (car.shiftTimer > 0) {
    car.shiftTimer = Math.max(0, car.shiftTimer - dt);
  }

  const effectiveSpeedForRpm = Math.max(0, Math.abs(vLong));
  const currentRatio = car.gear > 0 ? sp.gearRatios[car.gear - 1] * sp.finalDrive : sp.gearRatios[0] * sp.finalDrive;
  const wheelRps = effectiveSpeedForRpm / (2 * Math.PI * wheelR);
  const rawRpm = clamp(wheelRps * currentRatio * 60, sp.idleRpm, sp.redlineRpm * 1.03);

  if (car.gear > 0 && car.shiftTimer <= 0) {
    if (rawRpm > sp.redlineRpm * 0.94 && car.gear < 6 && input.throttle > 0.2) {
      car.gear++;
      car.shiftTimer = 0.14;
      car.justShifted = true;
    } else if (rawRpm < sp.redlineRpm * 0.44 && car.gear > 1) {
      car.gear--;
      car.shiftTimer = 0.08;
      car.justShifted = true;
    }
  }
  const newRatio = car.gear > 0 ? sp.gearRatios[car.gear - 1] * sp.finalDrive : sp.gearRatios[0] * sp.finalDrive;
  const targetRpm = car.gear === 0
    ? clamp(sp.idleRpm + Math.abs(vLong) * 320, sp.idleRpm, sp.redlineRpm * 0.65)
    : clamp(wheelRps * newRatio * 60 + input.throttle * 260, sp.idleRpm, sp.redlineRpm);
  car.rpm = lerp(car.rpm, targetRpm, Math.min(1, dt * (car.justShifted ? 6 : 12)));
  if (car.rpm >= sp.redlineRpm * 0.985 && car.gear === 6) car.revLimiterHit = true;

  // Longitudinal engine / braking / aerodynamic / slope forces
  const shiftCut = car.shiftTimer > 0 ? 0.35 : 1.0;
  const nitroMult = car.nitroActive ? sp.nitroAccelMult : 1.0;
  const rpmFactor = 0.72 + 0.32 * Math.sin(clamp((car.rpm - sp.idleRpm) / (sp.redlineRpm - sp.idleRpm), 0, 1) * Math.PI * 0.85);
  const gearTorqueMult = car.gear > 0 ? clamp(0.55 + sp.gearRatios[car.gear - 1] * 0.32, 0.72, 1.55) : 0.85;
  let fLong = 0;

  car.throttle = input.throttle;
  car.braking = false;

  if (input.throttle > 0.01) {
    const speedFade = clamp(1.0 - Math.pow(Math.max(0, vLong) / topMs, 2.2), 0, 1);
    fLong += input.throttle * sp.maxEngineForce * gearTorqueMult * rpmFactor * shiftCut * nitroMult * speedFade;
  }

  if (input.brake > 0.01) {
    if (vLong > 1.2) {
      fLong -= input.brake * sp.maxBrakeForce;
      car.braking = true;
    } else if (vLong > -16) {
      fLong -= input.brake * sp.maxEngineForce * 0.58;
      car.braking = true;
    }
  }

  // Slope gravity projection along forward axis
  const gradeSin = -groundNormal.x * fwdX - groundNormal.z * fwdZ;
  fLong += gradeSin * sp.mass * 9.81 * 0.75;

  // Aero drag + rolling resistance
  const aeroDrag = 0.42 * vLong * Math.abs(vLong);
  const rollDrag = (190 + surfaceDrag * 1650) * Math.sign(vLong || 0) * Math.min(1, Math.abs(vLong) / 0.8);
  fLong -= aeroDrag + rollDrag;

  // ---- FRONT-AXLE BICYCLE MODEL LATERAL TIRE FORCES (Anti-Center-Pivot!) ----
  const Lf = sp.wheelbase * 0.50;
  const Lr = sp.wheelbase * 0.50;
  const m = sp.mass;
  const Iz = m * (sp.length * sp.length + sp.width * sp.width) * 0.14; // polar yaw inertia

  // Right-handed angular rate around +Y: yawRate > 0 = CCW (left), so in body right-frame
  // lateral velocity at front axle (+Lf along fwd) is vLat - yawRate * Lf
  // lateral velocity at rear axle  (-Lr along fwd) is vLat + yawRate * Lr
  const vLatF = vLat - car.yawRate * Lf;
  const vLatR = vLat + car.yawRate * Lr;
  const absVLong = Math.max(2.2, Math.abs(vLong));

  // Front wheel direction is rotated RIGHT by +steerAngle => lateral slip angle alpha_f:
  const dirSign = vLong >= -0.5 ? 1 : -1;
  const alphaF = Math.atan2(vLatF, absVLong) - car.steerAngle * dirSign;
  const alphaR = Math.atan2(vLatR, absVLong);

  // Dynamic longitudinal load transfer (braking loads front, throttle loads rear)
  const aLongEst = clamp(fLong / m, -14, 14);
  const transfer = (m * aLongEst * sp.cgHeight) / sp.wheelbase;
  const fzF = clamp(m * 9.81 * 0.5 - transfer, m * 1.8, m * 8.2);
  const fzR = clamp(m * 9.81 * 0.5 + transfer, m * 1.8, m * 8.2);

  // Simcade smooth Pacejka-like lateral grip curve (predictable & recoverable!)
  const tirePeakF = fzF * sp.gripMu * surfaceMu * 1.08;
  const tirePeakR = fzR * sp.gripMu * surfaceMu * (input.handbrake ? 0.52 : 1.12);
  const stiffnessF = 9.2;
  const stiffnessR = input.handbrake ? 5.0 : 10.6;

  // Smooth saturation: -peak * tanh(stiffness * alpha)
  const fLatF = -tirePeakF * Math.tanh(alphaF * stiffnessF * 0.42);
  const fLatR = -tirePeakR * Math.tanh(alphaR * stiffnessR * 0.42);

  // Low-speed kinematic damping to avoid jitter at standstill
  let aLat = (fLatF + fLatR) / m;
  let yawAccel = (fLatR * Lr - fLatF * Lf) / Iz; // note sign: +fLatF pushes front RIGHT => yawRate < 0 (CW!)

  // Gentle simcade self-stabilizing counter-steer yaw damping so slides stay fun and recoverable
  yawAccel -= car.yawRate * lerp(2.2, 4.4, clamp(speedMs / 50, 0, 1));

  // Integrate body-frame velocities
  vLong += (fLong / m) * dt;
  vLat += aLat * dt;
  car.yawRate += yawAccel * dt;

  // Gentle stability clamp on excessive drift yaw at high speed
  if (Math.abs(vLong) < 1.5) {
    vLat *= Math.pow(0.02, dt);
    car.yawRate *= Math.pow(0.05, dt);
    if (Math.abs(vLong) < 0.08 && input.throttle < 0.05 && input.brake < 0.05) {
      vLong = 0;
    }
  } else {
    // Low-speed direct steering assist only when moving very slowly (ensures crisp parking/grid launches, still axle-based!)
    car.yawRate = lerp(car.yawRate, (-vLong / sp.wheelbase) * Math.tan(car.steerAngle), clamp((5.0 - speedMs) / 5.0, 0, 0.35) * dt * 8);
  }

  // Hard cap forward speed cleanly
  if (vLong > topMs) vLong = lerp(vLong, topMs, Math.min(1, dt * 6));

  // Slip metric for tire screech audio & smoke particles
  const slipF = Math.abs(alphaF);
  const slipR = Math.abs(alphaR);
  car.slipRatio = clamp((Math.max(slipF, slipR) - 0.14) / 0.38, 0, 1.2) * clamp((speedKmh - 22) / 30, 0, 1);

  // Transform back to world frame & integrate pose
  car.yaw += car.yawRate * dt;
  const nSin = Math.sin(car.yaw);
  const nCos = Math.cos(car.yaw);
  const nFwdX = -nSin;
  const nFwdZ = -nCos;
  const nRightX = nCos;
  const nRightZ = -nSin;

  car.vx = nFwdX * vLong + nRightX * vLat;
  car.vz = nFwdZ * vLong + nRightZ * vLat;

  car.position.x += car.vx * dt;
  car.position.z += car.vz * dt;

  // Vertical integration (keeps tires firmly planted on road/terrain — zero sinking!)
  const newRoad = track.sampleRoadSurface(car.position.x, car.position.z, near.frame.s);
  const newTerrainY = terrain.sampleHeight(car.position.x, car.position.z);
  const targetY = newRoad ? (newRoad.frame.onBridge ? newRoad.y : Math.max(newRoad.y, newTerrainY)) : newTerrainY;

  if (car.position.y > targetY + 0.08) {
    car.vy -= 9.81 * 1.4 * dt;
    car.position.y += car.vy * dt;
    if (car.position.y <= targetY) {
      car.position.y = targetY;
      car.vy = 0;
      car.grounded = true;
    } else {
      car.grounded = false;
    }
  } else {
    car.position.y = targetY;
    car.vy = 0;
    car.grounded = true;
  }

  // Smooth wheel spin & suspension pitch/roll visual response (chassis-parented wheels read these directly!)
  car.wheelSpin -= (vLong / Math.max(0.25, sp.wheelRadiusR)) * dt;
  const targetRoll = clamp(-aLat / 14.0, -0.09, 0.09);
  const targetPitch = clamp(aLongEst / 26.0, -0.055, 0.055);
  car.roll = lerp(car.roll, targetRoll, Math.min(1, dt * 10));
  car.pitch = lerp(car.pitch, targetPitch, Math.min(1, dt * 10));

  // Individual wheel suspension compression from roll + pitch + micro road texture feel
  const rollDisp = car.roll * sp.trackWidthF * 0.48;
  const pitchDisp = car.pitch * sp.wheelbase * 0.36;
  const bump = car.surface === 'curb' ? Math.sin(car.s * 6.5) * 0.018 : car.surface === 'sand' || car.surface === 'grass' ? Math.sin(car.s * 4.1) * 0.024 : 0;
  car.suspOffsets[0] = clamp(-rollDisp - pitchDisp + bump, -0.055, 0.065);
  car.suspOffsets[1] = clamp( rollDisp - pitchDisp - bump, -0.055, 0.065);
  car.suspOffsets[2] = clamp(-rollDisp + pitchDisp + bump, -0.055, 0.065);
  car.suspOffsets[3] = clamp( rollDisp + pitchDisp - bump, -0.055, 0.065);

  // ---- BARRIER / GUARDRAIL / WALL COLLISION (Zero Tunneling!) ----
  const postNear = track.nearestXZ(car.position.x, car.position.z, near.frame.s);
  const hw = postNear.frame.width * 0.5;
  const barrierLimit = postNear.frame.onBridge
    ? hw - 0.55
    : postNear.frame.zone === 'Z3'
      ? hw + 2.15
      : postNear.frame.zone === 'Z2'
        ? hw + 1.15
        : hw + 3.4;

  if (Math.abs(postNear.lateral) > barrierLimit) {
    const sign = Math.sign(postNear.lateral);
    const excess = Math.abs(postNear.lateral) - barrierLimit;
    const rx = postNear.frame.right.x;
    const rz = postNear.frame.right.z;
    car.position.x -= rx * sign * excess;
    car.position.z -= rz * sign * excess;
    const vOut = (car.vx * rx + car.vz * rz) * sign;
    if (vOut > 0) {
      car.lastImpactSpeed = Math.max(car.lastImpactSpeed, vOut);
      car.vx -= rx * sign * vOut * 1.32;
      car.vz -= rz * sign * vOut * 1.32;
      // Friction slide along barrier + scrape flag
      car.vx *= 0.96;
      car.vz *= 0.96;
      car.scraping = true;
    }
    // Nudge yaw softly away from wall to prevent sticky wall locking
    car.yawRate *= 0.5;
  }

  // Rigid obstacle collisions (trees/buildings/boulders near edge)
  const carRad = sp.width * 0.48;
  for (let i = 0; i < obstacles.length; i++) {
    const ob = obstacles[i];
    if (Math.abs(ob.x - car.position.x) > 10 || Math.abs(ob.z - car.position.z) > 10) continue;
    const dx = car.position.x - ob.x;
    const dz = car.position.z - ob.z;
    const minDist = carRad + ob.radius * 0.72;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDist * minDist && dSq > 1e-6) {
      const d = Math.sqrt(dSq);
      const nx = dx / d;
      const nz = dz / d;
      const push = minDist - d;
      car.position.x += nx * push;
      car.position.z += nz * push;
      const vn = car.vx * nx + car.vz * nz;
      if (vn < 0) {
        car.lastImpactSpeed = Math.max(car.lastImpactSpeed, -vn);
        car.vx -= nx * vn * 1.45;
        car.vz -= nz * vn * 1.45;
        car.vx *= 0.88;
        car.vz *= 0.88;
      }
    }
  }

  // Track progress & sequential anti-cut checkpoints
  const prevS = car.s;
  car.s = postNear.frame.s;
  car.lateral = postNear.lateral;
  car.speedMs = Math.hypot(car.vx, car.vz);
  car.speedKmh = car.speedMs * 3.6;

  // Update safety recovery checkpoint when cleanly on asphalt
  if (car.surface === 'asphalt' && car.grounded && car.position.y > track.seaLevel - 0.5) {
    car.lastValidS = car.s;
    car.lastValidPos.copy(car.position);
    car.lastValidYaw = Math.atan2(-postNear.frame.tangent.x, -postNear.frame.tangent.z);
    car.offTrackTimer = 0;
  } else if (Math.abs(car.lateral) > hw + 4.5 || car.position.y < track.seaLevel - 1.2) {
    car.offTrackTimer += dt;
  }

  // Immediate safety reset if under terrain, out of bounds, or off-track > 3s!
  const underTerrain = !car.onBridge && car.position.y < newTerrainY - 0.8;
  const outOfBounds = Math.abs(car.position.x) > 1000 || Math.abs(car.position.z) > 1000 || Number.isNaN(car.position.x);
  if (underTerrain || outOfBounds || car.offTrackTimer > 3.5) {
    const rf = track.getFrameAtS(car.lastValidS);
    car.position.copy(rf.position).addScaledVector(rf.up, 0.1);
    car.yaw = Math.atan2(-rf.tangent.x, -rf.tangent.z);
    car.vx = 0; car.vy = 0; car.vz = 0; car.yawRate = 0;
    car.offTrackTimer = 0;
    car.resetCount++;
    console.warn(`[SAFETY RESET] ${car.id} reset to s=${car.lastValidS.toFixed(1)}m (underTerrain=${underTerrain}, oob=${outOfBounds})`);
  }

  // Sequential checkpoint verification (anti-cut!) anchored relative to startFinishS
  const cps = track.data.checkpoints;
  const startS = track.data.startFinishS;
  const targetCp = cps[car.nextCheckpoint];
  const distToCp = track.signedDeltaS(car.s, targetCp.s);
  if (Math.abs(distToCp) < 42 && Math.abs(car.lateral) <= hw + 3.5) {
    const prevIdx = car.nextCheckpoint;
    car.nextCheckpoint = (car.nextCheckpoint + 1) % cps.length;
    // Lap increments only when crossing checkpoint index 0 (shifted to startFinishS below) after visiting full sequence!
    if (prevIdx === 0 && car.totalProgress > track.totalLength * 0.72) {
      car.lap++;
    }
  }
  const dsStep = track.signedDeltaS(prevS, car.s);
  if (Math.abs(dsStep) < 80) {
    const normStartS = track.wrapS(car.s - startS);
    car.totalProgress = (car.lap - 1) * track.totalLength + normStartS;
  }
}

export function resolveCarCollisions(cars: CarState[]): void {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.position.x - a.position.x;
      const dz = b.position.z - a.position.z;
      const minDist = (a.spec.width + b.spec.width) * 0.56;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist && dSq > 1e-6) {
        const d = Math.sqrt(dSq);
        const nx = dx / d;
        const nz = dz / d;
        const overlap = (minDist - d) * 0.52;
        a.position.x -= nx * overlap;
        a.position.z -= nz * overlap;
        b.position.x += nx * overlap;
        b.position.z += nz * overlap;

        const rvx = b.vx - a.vx;
        const rvz = b.vz - a.vz;
        const vn = rvx * nx + rvz * nz;
        if (vn < 0) {
          const jImp = -vn * 0.68;
          a.vx -= nx * jImp;
          a.vz -= nz * jImp;
          b.vx += nx * jImp;
          b.vz += nz * jImp;
          const impactMag = Math.abs(vn);
          a.lastImpactSpeed = Math.max(a.lastImpactSpeed, impactMag);
          b.lastImpactSpeed = Math.max(b.lastImpactSpeed, impactMag);
        }
      }
    }
  }
}
