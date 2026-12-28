import './style.css';
import * as THREE from 'three';
import { loadAssets, type AssetLibrary } from './core/assets';
import { InputManager } from './core/input';
import { RenderPipeline } from './render/pipeline';
import { CameraController } from './render/camera';
import { buildWorld, type BuiltWorld } from './world/worldBuilder';
import { CAR_SPECS, LIVERIES } from './car/specs';
import { buildCarModel, type CarRig } from './car/carModel';
import { createCarState, resolveCarCollisions, stepCarPhysics, type CarState } from './car/physics';
import { ParticleSystem } from './car/particles';
import { AiDriver } from './ai/driver';
import { AudioEngine } from './audio/audioEngine';
import { GameUI, type RaceStanding } from './ui/hud';
import type { CameraMode, GameSettings, ScreenState, TrackJson } from './types';

interface CarEntity {
  state: CarState;
  rig: CarRig;
  ai?: AiDriver;
  name: string;
  number: string;
  color: string;
  finished: boolean;
  finishTime: number;
}

class RacingGame {
  private canvas: HTMLCanvasElement;
  private ui: GameUI;
  private input = new InputManager();
  private audio = new AudioEngine();
  private pipeline!: RenderPipeline;
  private assets!: AssetLibrary;
  private world!: BuiltWorld;
  private camCtrl = new CameraController();
  private particles = new ParticleSystem();
  private carsGroup = new THREE.Group();

  private settings: GameSettings = {
    laps: 3,
    difficulty: 'normal',
    timeOfDay: 'golden_hour',
    quality: 'high',
    carId: 'veloce_gt',
    liveryIndex: 0,
    masterVol: 0.78,
    sfxVol: 0.85,
    musicVol: 0.35,
  };

  private screen: ScreenState = 'loading';
  private cameraMode: CameraMode = 'chase';
  private cars: CarEntity[] = [];
  private playerEntity!: CarEntity;
  private garageShowcase: { entity: CarEntity } | null = null;
  private garageAngle = 0.55;

  private raceTimer = 0;
  private lapStartTime = 0;
  private lastLapNum = 1;
  private bestLapTime = 0;
  private introTimer = 0;
  private countdownTimer = 0;
  private lastCdInt = 4;
  private simTime = 0;
  private physAccum = 0;
  private lastFrameMs = 0;
  private autopilotPlayer = false;
  private hideBlurForStatic = false;
  private overtakeLog: Array<{ timeS: number; carId: string; newPos: number }> = [];
  private prevPositions = new Map<string, number>();

  // Rolling FPS tracking
  private frameTimes: number[] = [];

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.ui = new GameUI(document.getElementById('ui-root')!, {
      onStartRace: () => this.startRace(),
      onOpenGarage: () => this.openGarage(),
      onOpenSetup: () => this.openSetup(),
      onBackToMenu: () => this.backToMenu(),
      onResume: () => this.resumeRace(),
      onRestart: () => this.startRace(),
      onUpdateSettings: (p) => this.updateSettings(p),
      onToggleCamera: () => this.toggleCamera(),
    });

    this.input.onCameraToggle(() => {
      if (this.screen === 'racing' || this.screen === 'countdown' || this.screen === 'grid_intro') {
        this.toggleCamera();
      }
    });
    this.input.onPauseToggle(() => {
      if (this.screen === 'racing' || this.screen === 'countdown') this.pauseRace();
      else if (this.screen === 'paused') this.resumeRace();
    });
    this.input.onFirstGesture(() => {
      this.audio.unlock();
    });
  }

  async init(): Promise<void> {
    this.ui.renderLoading(4, 'Initializing WebGL2 renderer...');
    // Create temporary WebGL renderer bootstrap inside pipeline after assets
    const tempCanvas = this.canvas;
    const preRenderer = new THREE.WebGLRenderer({ canvas: tempCanvas, antialias: true });
    preRenderer.setSize(window.innerWidth, window.innerHeight, false);

    this.ui.renderLoading(8, 'Loading circuit track.json...');
    const trackJson = (await fetch('./track.json').then(r => r.json())) as TrackJson;

    const audioPromise = this.audio.preload();
    this.assets = await loadAssets(preRenderer, (pct, label) => {
      this.ui.renderLoading(10 + Math.round(pct * 0.72), label);
    });
    preRenderer.dispose();

    this.ui.renderLoading(84, 'Building lighting pipeline (CSM + N8AO + AgX)...');
    this.pipeline = new RenderPipeline(this.canvas, this.assets);

    this.ui.renderLoading(90, 'Generating Mediterranean coastal world...');
    this.world = buildWorld(trackJson, this.assets, this.pipeline);
    this.pipeline.scene.add(this.carsGroup);
    this.pipeline.scene.add(this.particles.mesh);

    await audioPromise;
    this.ui.initMinimap(this.world.track);

    this.ui.renderLoading(96, 'Pre-compiling GPU shaders...');
    this.pipeline.renderer.compile(this.pipeline.scene, this.pipeline.camera);

    window.addEventListener('resize', () => {
      this.pipeline.resize(window.innerWidth, window.innerHeight);
    });

    this.exposeVerificationApi();
    this.backToMenu();

    this.lastFrameMs = performance.now();
    requestAnimationFrame(this.loop);
  }

  private clearCars(): void {
    while (this.carsGroup.children.length > 0) {
      this.carsGroup.remove(this.carsGroup.children[0]);
    }
    this.cars = [];
    this.garageShowcase = null;
  }

  private spawnGrid(): void {
    this.clearCars();
    const grid = this.world.track.getGridPositions();
    // Place player on P6 (slot 5) or P1 (slot 0)? Put player in P4 (slot 3) for instant exciting pack racing & S8!
    const playerSlotIdx = 3;
    const playerLiveryIdx = this.settings.liveryIndex;
    const otherLiveries = LIVERIES.map((_, i) => i).filter(i => i !== playerLiveryIdx);

    let aiPtr = 0;
    for (let i = 0; i < 6; i++) {
      const slot = grid[i];
      const isPlayer = i === playerSlotIdx;
      const specId = isPlayer ? this.settings.carId : (i % 2 === 0 ? 'veloce_gt' : 'solara_rs');
      const spec = CAR_SPECS[specId];
      const liv = isPlayer ? LIVERIES[playerLiveryIdx] : LIVERIES[otherLiveries[aiPtr % otherLiveries.length]];

      // Exact raycast/surface-sampled Y height — NEVER hardcoded!
      const road = this.world.track.sampleRoadSurface(slot.position.x, slot.position.z, slot.s);
      const y = road ? road.y : slot.position.y;
      const spawnPos = new THREE.Vector3(slot.position.x, y, slot.position.z);

      const st = createCarState(isPlayer ? 'player' : `ai_${aiPtr + 1}`, isPlayer, spec, spawnPos, slot.yaw, slot.s);
      st.lap = 1;
      st.nextCheckpoint = 1;
      st.totalProgress = 0;

      const rig = buildCarModel(spec, liv, this.assets, isPlayer);
      rig.syncFromState(st, 0.016, this.settings.timeOfDay === 'night', isPlayer);
      this.carsGroup.add(rig.root);

      const ent: CarEntity = {
        state: st,
        rig,
        ai: isPlayer ? undefined : new AiDriver(aiPtr, this.settings.difficulty),
        name: spec.name,
        number: liv.number,
        color: liv.primary,
        finished: false,
        finishTime: 0,
      };
      this.cars.push(ent);
      if (isPlayer) this.playerEntity = ent;
      else aiPtr++;
    }
    this.prevPositions.clear();
    this.overtakeLog = [];
    this.updateStandingsAndTrackOvertakes(false);
    this.camCtrl.reset(this.playerEntity.state);
  }

  private backToMenu(): void {
    this.audio.stopRaceVoices();
    this.clearCars();
    this.camCtrl.overridePose = null;
    this.screen = 'menu';
    this.pipeline.applyMode(this.settings.timeOfDay, this.assets);
    this.pipeline.applyQuality(this.settings.quality);
    this.ui.renderScreen('menu', this.settings);
  }

  private openGarage(): void {
    this.audio.playUiTone(720, 0.07);
    this.audio.stopRaceVoices();
    this.screen = 'garage';
    this.camCtrl.overridePose = null;
    this.spawnGarageShowcase();
    this.ui.renderScreen('garage', this.settings);
  }

  private spawnGarageShowcase(): void {
    this.clearCars();
    const s = this.world.track.data.startFinishS;
    const fr = this.world.track.getFrameAtS(s);
    const spec = CAR_SPECS[this.settings.carId];
    const liv = LIVERIES[this.settings.liveryIndex];
    const st = createCarState('showcase', true, spec, fr.position.clone(), Math.atan2(-fr.tangent.x, -fr.tangent.z), s);
    const rig = buildCarModel(spec, liv, this.assets, true);
    rig.syncFromState(st, 0.016, this.settings.timeOfDay === 'night', true);
    this.carsGroup.add(rig.root);
    this.garageShowcase = { entity: { state: st, rig, name: spec.name, number: liv.number, color: liv.primary, finished: false, finishTime: 0 } };
  }

  private openSetup(): void {
    this.audio.playUiTone(760, 0.07);
    this.screen = 'setup';
    this.ui.renderScreen('setup', this.settings);
  }

  private updateSettings(partial: Partial<GameSettings>): void {
    this.settings = { ...this.settings, ...partial };
    this.pipeline.applyMode(this.settings.timeOfDay, this.assets);
    this.pipeline.applyQuality(this.settings.quality);
    this.audio.setVolumes(this.settings.masterVol, this.settings.sfxVol, this.settings.musicVol);
    if (this.screen === 'garage') this.spawnGarageShowcase();
    this.ui.renderScreen(this.screen, this.settings);
  }

  private startRace(skipIntro = false): void {
    this.audio.unlock().then(() => {
      this.audio.startRaceVoices(CAR_SPECS[this.settings.carId].audioTimbre, 5);
    });
    this.pipeline.applyMode(this.settings.timeOfDay, this.assets);
    this.pipeline.applyQuality(this.settings.quality);
    this.camCtrl.overridePose = null;
    this.cameraMode = 'chase';
    this.spawnGrid();

    this.raceTimer = 0;
    this.lapStartTime = 0;
    this.lastLapNum = 1;
    this.bestLapTime = 0;
    this.frameTimes = [];

    if (skipIntro) {
      this.screen = 'racing';
      this.ui.renderScreen('racing', this.settings);
    } else {
      this.screen = 'grid_intro';
      this.introTimer = 0;
      this.countdownTimer = 0;
      this.lastCdInt = 4;
      this.ui.renderScreen('grid_intro', this.settings);
    }
  }

  private pauseRace(): void {
    if (this.screen === 'racing' || this.screen === 'countdown') {
      this.screen = 'paused';
      this.ui.renderScreen('paused', this.settings);
    }
  }

  private resumeRace(): void {
    if (this.screen === 'paused') {
      this.screen = 'racing';
      this.ui.renderScreen('racing', this.settings);
    }
  }

  private toggleCamera(): void {
    this.cameraMode = this.cameraMode === 'chase' ? 'cockpit' : 'chase';
    this.audio.playUiTone(600, 0.06);
  }

  private getStandings(): RaceStanding[] {
    const sorted = [...this.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.state.totalProgress - a.state.totalProgress;
    });
    const playerFinish = this.playerEntity?.finishTime || this.raceTimer;
    return sorted.map((e, i) => {
      if (e.finished) {
        return { id: e.state.id, name: e.name, number: e.number, color: e.color, isPlayer: e.state.isPlayer, finished: true, finishTime: e.finishTime, projected: false, position: i + 1 };
      }
      const totalRaceLen = this.settings.laps * this.world.track.totalLength;
      const remM = Math.max(0, totalRaceLen - e.state.totalProgress);
      const proj = playerFinish + remM / Math.max(18, e.state.speedMs || 42);
      return { id: e.state.id, name: e.name, number: e.number, color: e.color, isPlayer: e.state.isPlayer, finished: false, finishTime: proj, projected: true, position: i + 1 };
    });
  }

  private updateStandingsAndTrackOvertakes(log: boolean): number {
    const sorted = [...this.cars].sort((a, b) => b.state.totalProgress - a.state.totalProgress);
    let playerPos = 1;
    sorted.forEach((e, idx) => {
      const pos = idx + 1;
      if (e.state.isPlayer) playerPos = pos;
      const prev = this.prevPositions.get(e.state.id);
      if (log && prev !== undefined && pos < prev && this.raceTimer > 2.0) {
        this.overtakeLog.push({ timeS: Number(this.raceTimer.toFixed(1)), carId: e.state.id, newPos: pos });
      }
      this.prevPositions.set(e.state.id, pos);
    });
    return playerPos;
  }

  private finishRace(): void {
    this.screen = 'results';
    this.audio.playCountdownBeep(true);
    this.ui.renderScreen('results', this.settings, this.getStandings());
  }

  private loop = (nowMs: number) => {
    requestAnimationFrame(this.loop);
    const realDtMs = Math.max(0.5, nowMs - this.lastFrameMs);
    const rawDt = Math.min(0.05, realDtMs / 1000);
    this.lastFrameMs = nowMs;
    this.simTime += rawDt;

    if (this.screen === 'racing') {
      this.frameTimes.push(realDtMs);
      if (this.frameTimes.length > 900) this.frameTimes.shift();
    }

    const isNight = this.settings.timeOfDay === 'night';

    if (this.screen === 'menu' || this.screen === 'setup') {
      this.camCtrl.update(
        this.pipeline.camera,
        this.playerEntity?.state ?? createCarState('m', true, CAR_SPECS.veloce_gt, new THREE.Vector3(), 0, 0),
        'chase', rawDt, this.world.track, this.world.terrain, this.world.obstacles,
        false, 0, false, 0, true, this.simTime
      );
      this.world.update(this.simTime, rawDt, this.settings.timeOfDay, this.pipeline.sunDir, this.pipeline.camera.position);
      this.pipeline.render(0, false, true);
      return;
    }

    if (this.screen === 'garage' && this.garageShowcase) {
      this.garageAngle += rawDt * 0.28;
      this.garageShowcase.entity.rig.syncFromState(this.garageShowcase.entity.state, rawDt, isNight, true);
      this.camCtrl.update(
        this.pipeline.camera, this.garageShowcase.entity.state, 'chase', rawDt,
        this.world.track, this.world.terrain, this.world.obstacles, true, this.garageAngle
      );
      this.world.update(this.simTime, rawDt, this.settings.timeOfDay, this.pipeline.sunDir, this.pipeline.camera.position);
      this.pipeline.render(0, false, true);
      return;
    }

    if (!this.playerEntity) return;

    // Grid intro (~4.5s) -> 3-2-1 Countdown -> Racing!
    if (this.screen === 'grid_intro') {
      this.introTimer += rawDt;
      if (this.introTimer >= 4.2) {
        this.screen = 'countdown';
        this.countdownTimer = 0;
        this.ui.renderScreen('countdown', this.settings, undefined, '3');
      }
      this.camCtrl.update(this.pipeline.camera, this.playerEntity.state, 'chase', rawDt, this.world.track, this.world.terrain, this.world.obstacles, false, 0, true, this.introTimer / 4.2);
    } else if (this.screen === 'countdown') {
      this.countdownTimer += rawDt;
      const rem = 3 - Math.floor(this.countdownTimer);
      if (rem < this.lastCdInt && rem >= 1) {
        this.lastCdInt = rem;
        this.audio.playCountdownBeep(false);
        this.ui.updateHud(this.playerEntity.state, this.cars.map(c => c.state), this.updateStandingsAndTrackOvertakes(false), this.settings.laps, 0, 0, this.world.track.data.zones[this.world.track.zoneAtS(this.playerEntity.state.s)].name, String(rem));
      }
      if (this.countdownTimer >= 3.0) {
        this.audio.playCountdownBeep(true);
        this.screen = 'racing';
        this.ui.renderScreen('racing', this.settings);
      }
      this.camCtrl.update(this.pipeline.camera, this.playerEntity.state, 'chase', rawDt, this.world.track, this.world.terrain, this.world.obstacles);
    }

    // Fixed 120 Hz Physics Step (zero tunneling, consistent simcade dynamics!)
    const paused = this.screen === 'paused';
    const frozen = this.screen === 'grid_intro' || this.screen === 'countdown' || this.screen === 'results';
    if (!paused) {
      const fixedDt = 1 / 120;
      this.physAccum = Math.min(this.physAccum + rawDt, 0.08);
      while (this.physAccum >= fixedDt) {
        const allStates = this.cars.map(c => c.state);
        for (const e of this.cars) {
          const inp = e.state.isPlayer
            ? (this.autopilotPlayer && this.screen === 'racing'
              ? (e.ai ?? (e.ai = new AiDriver(2, 'hard'))).computeInput(e.state, allStates, this.world.track, fixedDt, true)
              : this.input.poll())
            : e.ai!.computeInput(e.state, allStates, this.world.track, fixedDt, false);

          stepCarPhysics(e.state, inp, fixedDt, this.world.track, this.world.terrain, this.world.obstacles, frozen);

          if (this.screen === 'racing' && !e.finished && e.state.lap > this.settings.laps) {
            e.finished = true;
            e.finishTime = this.raceTimer;
            if (e.state.isPlayer) this.finishRace();
          }
        }
        resolveCarCollisions(allStates);
        this.physAccum -= fixedDt;
      }

      if (this.screen === 'racing') {
        this.raceTimer += rawDt;
        if (this.playerEntity.state.lap > this.lastLapNum) {
          const lt = this.raceTimer - this.lapStartTime;
          if (lt > 15 && (this.bestLapTime === 0 || lt < this.bestLapTime)) this.bestLapTime = lt;
          this.lapStartTime = this.raceTimer;
          this.lastLapNum = this.playerEntity.state.lap;
        }
      }

      // Sync ALL chassis-parented rigs in the exact same render step after physics!
      for (const e of this.cars) {
        e.rig.syncFromState(e.state, rawDt, isNight, e.state.isPlayer);
        if (!frozen) this.particles.emitFromCar(e.state);
      }
      this.particles.update(rawDt);
    }

    // Camera & Audio update
    if (this.screen === 'racing' || this.screen === 'paused' || this.screen === 'results') {
      this.camCtrl.update(this.pipeline.camera, this.playerEntity.state, this.cameraMode, rawDt, this.world.track, this.world.terrain, this.world.obstacles);
    }
    const zId = this.world.track.zoneAtS(this.playerEntity.state.s);
    this.audio.update(
      this.playerEntity.state,
      this.cars.filter(c => !c.state.isPlayer).map(c => c.state),
      zId,
      this.settings.timeOfDay,
      rawDt,
      paused || this.screen === 'results'
    );

    if (this.screen === 'racing') {
      const pos = this.updateStandingsAndTrackOvertakes(true);
      this.ui.updateHud(
        this.playerEntity.state,
        this.cars.map(c => c.state),
        pos,
        this.settings.laps,
        this.raceTimer - this.lapStartTime,
        this.bestLapTime,
        this.world.track.data.zones[zId].name
      );
    }

    this.world.update(this.simTime, rawDt, this.settings.timeOfDay, this.pipeline.sunDir, this.pipeline.camera.position);
    this.pipeline.render(this.playerEntity.state.speedKmh, this.cameraMode === 'cockpit', this.hideBlurForStatic);
  };

  /** Clean runtime inspection & automated verification hook (Section 13) */
  private exposeVerificationApi(): void {
    const self = this;
    (window as unknown as Record<string, unknown>).__GAME__ = {
      getState: () => ({
        screen: self.screen,
        settings: self.settings,
        cameraMode: self.cameraMode,
        raceTimer: self.raceTimer,
        overtakes: self.overtakeLog,
        player: self.playerEntity ? {
          x: self.playerEntity.state.position.x,
          y: self.playerEntity.state.position.y,
          z: self.playerEntity.state.position.z,
          s: self.playerEntity.state.s,
          lateral: self.playerEntity.state.lateral,
          yaw: self.playerEntity.state.yaw,
          speedKmh: self.playerEntity.state.speedKmh,
          nitro: self.playerEntity.state.nitro,
          nitroActive: self.playerEntity.state.nitroActive,
          lap: self.playerEntity.state.lap,
          gear: self.playerEntity.state.gear,
          rpm: self.playerEntity.state.rpm,
          resetCount: self.playerEntity.state.resetCount,
          nextCheckpoint: self.playerEntity.state.nextCheckpoint,
        } : null,
        ai: self.cars.filter(c => !c.state.isPlayer).map(c => ({
          id: c.state.id, s: c.state.s, speedKmh: c.state.speedKmh,
          lap: c.state.lap, resetCount: c.state.resetCount, lateral: c.state.lateral,
        })),
        cameraClips: self.camCtrl.clipCount,
        fps: (() => {
          if (self.frameTimes.length < 5) return { avg: 0, p1Low: 0 };
          const avgMs = self.frameTimes.reduce((a, b) => a + b, 0) / self.frameTimes.length;
          const sorted = [...self.frameTimes].sort((a, b) => b - a);
          const p99Ms = sorted[Math.floor(sorted.length * 0.01)] || sorted[0];
          return { avg: Number((1000 / avgMs).toFixed(1)), p1Low: Number((1000 / p99Ms).toFixed(1)) };
        })(),
        validation: self.world.validation,
      }),
      getSceneStats: () => {
        const carAudits = Object.values(CAR_SPECS).map(spec => {
          const rig = buildCarModel(spec, LIVERIES[0], self.assets, true);
          let hasWheelNodes = true;
          let hasSteeringWheel = false;
          rig.chassisGroup.children.forEach(ch => {
            if (ch.name === 'cockpit_interior') {
              ch.traverse(n => { if (n.name === 'cockpit_steering_wheel') hasSteeringWheel = true; });
            }
          });
          for (const wn of ['wheel_hub_FL', 'wheel_hub_FR', 'wheel_hub_RL', 'wheel_hub_RR']) {
            if (!rig.chassisGroup.getObjectByName(wn)) hasWheelNodes = false;
          }
          return {
            id: spec.id,
            name: spec.name,
            lod0Triangles: rig.triangleCount,
            materialCount: rig.materialCount,
            wheelsParentedToChassis: hasWheelNodes,
            hasCockpitSteeringWheel: hasSteeringWheel,
          };
        });
        const gl = self.pipeline.renderer.getContext();
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
        return {
          gpu,
          resolution: `${self.canvas.width}x${self.canvas.height}`,
          rendererInfo: {
            calls: self.pipeline.renderer.info.render.calls,
            triangles: self.pipeline.renderer.info.render.triangles,
            geometries: self.pipeline.renderer.info.memory.geometries,
            textures: self.pipeline.renderer.info.memory.textures,
          },
          cars: carAudits,
          pipeline: self.pipeline.getAudit(),
          triplanarCliffActive: self.world.terrain.usesTriplanar,
          foliageTranslucencyActive: self.world.foliageUniforms.length > 0,
          textures: self.assets.auditEntries,
          world: self.world.validation.summary,
          audio: self.audio.getStats(),
        };
      },
      startRaceNow: (opts?: Partial<GameSettings> & { skipIntro?: boolean; autopilot?: boolean }) => {
        if (opts) {
          self.settings = { ...self.settings, ...opts };
          self.pipeline.applyMode(self.settings.timeOfDay, self.assets);
          self.pipeline.applyQuality(self.settings.quality);
        }
        self.autopilotPlayer = !!opts?.autopilot;
        self.startRace(opts?.skipIntro ?? true);
      },
      setAutopilot: (on: boolean) => { self.autopilotPlayer = on; },
      setCameraMode: (m: CameraMode) => { self.cameraMode = m; },
      setHudHidden: (h: boolean) => { self.ui.setHudHidden(h); },
      setBlurHidden: (h: boolean) => { self.hideBlurForStatic = h; },
      setFogEnabled: (e: boolean) => { self.pipeline.setFogEnabled(e); },
      setCameraPose: (pos: [number, number, number] | null, look?: [number, number, number], fov?: number) => {
        self.camCtrl.overridePose = pos && look ? { pos, look, fov } : null;
      },
      setTimeOfDay: (m: GameSettings['timeOfDay']) => {
        self.settings.timeOfDay = m;
        self.pipeline.applyMode(m, self.assets);
      },
      setQuality: (q: GameSettings['quality']) => {
        self.settings.quality = q;
        self.pipeline.applyQuality(q);
      },
      placePlayerAtS: (s: number, lateral = 0, speedKmh = 0, steerInput = 0, nitro = false) => {
        const fr = self.world.track.getFrameAtS(s);
        const p = self.world.track.getWorldPoint(s, lateral, 0);
        const st = self.playerEntity.state;
        st.position.copy(p);
        st.yaw = Math.atan2(-fr.tangent.x, -fr.tangent.z);
        const spd = speedKmh / 3.6;
        st.vx = fr.tangent.x * spd; st.vz = fr.tangent.z * spd; st.vy = 0;
        st.yawRate = 0;
        st.speedMs = spd; st.speedKmh = speedKmh;
        st.steerInputSmoothed = steerInput;
        st.steerAngle = steerInput * 0.35;
        st.nitroActive = nitro;
        st.s = s; st.lateral = lateral;
        self.playerEntity.rig.syncFromState(st, 0.016, self.settings.timeOfDay === 'night', true);
        self.camCtrl.reset(st);
      },
      placeAiNearPlayer: (offsets: Array<{ ds: number; lat: number; speedKmh: number }>) => {
        const ps = self.playerEntity.state.s;
        const ais = self.cars.filter(c => !c.state.isPlayer);
        offsets.forEach((off, i) => {
          const ae = ais[i];
          if (!ae) return;
          const s = self.world.track.wrapS(ps + off.ds);
          const fr = self.world.track.getFrameAtS(s);
          ae.state.position.copy(self.world.track.getWorldPoint(s, off.lat, 0));
          ae.state.yaw = Math.atan2(-fr.tangent.x, -fr.tangent.z);
          const spd = off.speedKmh / 3.6;
          ae.state.vx = fr.tangent.x * spd; ae.state.vz = fr.tangent.z * spd;
          ae.state.speedKmh = off.speedKmh; ae.state.speedMs = spd;
          ae.rig.syncFromState(ae.state, 0.016, self.settings.timeOfDay === 'night', false);
        });
      },
      getFrameAtS: (s: number) => {
        const f = self.world.track.getFrameAtS(s);
        return {
          s: f.s,
          zone: f.zone,
          width: f.width,
          pos: [f.position.x, f.position.y, f.position.z],
          tan: [f.tangent.x, f.tangent.y, f.tangent.z],
          right: [f.right.x, f.right.y, f.right.z],
        };
      },
      getTrackInfo: () => ({
        totalLength: self.world.track.totalLength,
        startFinishS: self.world.track.data.startFinishS,
        zones: self.world.track.data.zones,
        bridge: self.world.track.data.bridge,
        plazaS: self.world.track.data.landmarks.plazaS,
      }),
      setOverrideInput: (inp: Record<string, unknown> | null) => {
        self.input.overrideInput = inp;
      },
      triggerPause: () => self.pauseRace(),
      triggerResume: () => self.resumeRace(),
      triggerMenu: () => self.backToMenu(),
      audioUnlock: () => self.audio.unlock(),
      audioStartRecording: () => self.audio.startRecording(),
      audioStopRecording: () => self.audio.stopRecordingBase64Wav(),
      getAudioStats: () => self.audio.getStats(),
      resetFrameStats: () => { self.frameTimes = []; },
    };
  }
}

new RacingGame().init().catch(err => {
  console.error('Fatal init error:', err);
  document.body.innerHTML = `<pre style="color:#ff6b6b;padding:32px;font-family:monospace">${String(err)}</pre>`;
});
