export type ZoneId = 'Z1' | 'Z2' | 'Z3' | 'Z4';
export type TimeOfDay = 'golden_hour' | 'night';
export type QualityPreset = 'high' | 'low';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type CameraMode = 'chase' | 'cockpit';
export type ScreenState = 'loading' | 'menu' | 'garage' | 'setup' | 'grid_intro' | 'countdown' | 'racing' | 'paused' | 'results';

export interface TrackControlPoint {
  x: number;
  y: number;
  z: number;
  width: number;
  bankDeg: number;
  zone: ZoneId;
  s: number;
}

export interface TrackCheckpoint {
  index: number;
  s: number;
  x: number;
  y: number;
  z: number;
}

export interface TrackJson {
  name: string;
  seed: number;
  totalLength: number;
  seaLevel: number;
  startFinishS: number;
  zones: Record<ZoneId, { name: string; startS: number; endS: number }>;
  bridge: { startS: number; endS: number; archCount: number; ravineBottomY: number };
  landmarks: {
    plazaS: number;
    lighthouse: { x: number; y: number; z: number };
    churchS: number;
  };
  controlPoints: TrackControlPoint[];
  checkpoints: TrackCheckpoint[];
}

export interface LiverySpec {
  id: string;
  name: string;
  number: string;
  primary: string;
  secondary: string;
  accent: string;
  caliper: string;
  rimColor: string;
}

export interface CarSpec {
  id: 'veloce_gt' | 'solara_rs';
  name: string;
  subtitle: string;
  length: number;
  width: number;
  height: number;
  wheelbase: number;
  trackWidthF: number;
  trackWidthR: number;
  wheelRadiusF: number;
  wheelRadiusR: number;
  wheelWidthF: number;
  wheelWidthR: number;
  mass: number;
  cgHeight: number;
  maxEngineForce: number;
  maxBrakeForce: number;
  topSpeedKmh: number;
  nitroTopSpeedBonusKmh: number;
  nitroAccelMult: number;
  gripMu: number;
  gearRatios: number[];
  finalDrive: number;
  redlineRpm: number;
  idleRpm: number;
  audioTimbre: 'gt' | 'turbo';
  cockpitEye: [number, number, number];
  statSpeed: number;
  statAccel: number;
  statHandling: number;
}

export interface GameSettings {
  laps: 3 | 6;
  difficulty: Difficulty;
  timeOfDay: TimeOfDay;
  quality: QualityPreset;
  carId: CarSpec['id'];
  liveryIndex: number;
  masterVol: number;
  sfxVol: number;
  musicVol: number;
}

export interface ValidationIssue {
  code: string;
  severity: 'error' | 'warning';
  message: string;
  s?: number;
  x?: number;
  z?: number;
}

export interface ValidationReport {
  ok: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  summary: {
    roadLengthM: number;
    maxTerrainPokeM: number;
    maxEdgeGapM: number;
    exclusionViolations: number;
    floatingOrBuriedCount: number;
    buildingOverlaps: number;
    maxBankDeg: number;
    maxGradePct: number;
    minCornerRadiusM: number;
    checkpointErrors: number;
    villageUnits: number;
    villageArchetypes: number;
    treeSpecies: number;
    propsPer100m: number;
  };
}

export interface ObstacleRecord {
  kind: 'building' | 'tree' | 'boulder' | 'pole' | 'wall';
  x: number;
  z: number;
  y: number;
  radius: number;
  halfW?: number;
  halfD?: number;
  yaw?: number;
  height: number;
  s: number;
  absLat: number;
}
