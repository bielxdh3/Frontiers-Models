// The game's flow: main menu, garage, race setup, grid intro, race, pause and
// results, all played out over the one built world.
import { CARS } from '../cars/specs.js';
import { Vehicle } from '../physics/vehicle.js';
import { lineUp } from '../race/field.js';
import { PHYSICS_DT, Race } from '../race/race.js';
import { Mirror } from '../render/mirror.js';
import { Director, INTRO_SECONDS } from './director.js';
import { garageScreen, mainScreen, pauseScreen, resultsScreen, setupScreen } from './screens.js';
import { saveSettings } from './settings.js';

const RESULTS_DELAY = 4.5;

export class Game {
  constructor({ renderer, world, line, stage, fleet, chase, audio, input, hud, menus, settings, quality, state }) {
    Object.assign(this, { renderer, world, line, stage, fleet, chase, audio, input, hud, menus, settings, quality, state });
    this.director = new Director(stage.camera, world);
    this.mirror = new Mirror();
    this.screen = 'loading';
    this.race = null;
    this.showcase = null; // the parked car of the garage and setup screens
    this.time = 0;
    audio.setVolumes({ master: settings.master, sfx: settings.sfx, music: settings.music });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); });
  }

  // ------------------------------------------------------------ line-ups
  #field() {
    return lineUp(this.settings.car, this.settings.livery);
  }

  #enterRace(race) {
    this.race = race;
    this.fleet.setEntries(race.entries);
    this.hud.reset();
    this.finishClock = 0;
  }

  light() {
    if (this.stage.mode !== this.settings.time) this.stage.setMode(this.settings.time);
    this.stage.post.cut();
  }

  // ------------------------------------------------------------ screens
  /** Main menu over a race already under way. */
  menu() {
    this.light();
    const demo = new Race(this.world, this.line, { laps: 99, difficulty: 'hard', entries: this.#field(), seed: 7 });
    demo.useAutopilot = true;
    demo.phase = 'racing';
    for (const e of demo.entries) { e.driver?.restart(); e.autopilot?.restart(); }
    for (let i = 0; i < 9 / PHYSICS_DT; i++) demo.step(PHYSICS_DT); // open with cars at speed
    demo.drain();
    this.#enterRace(demo);
    this.screen = 'menu';
    this.director.reset();
    this.menus.show(mainScreen(this));
  }

  garage() {
    const parked = this.screen === 'setup';
    this.screen = 'garage';
    if (!parked) this.display(true);
    this.menus.show(garageScreen(this), parked ? 2 : 0);
  }

  setup() {
    this.screen = 'setup';
    this.menus.show(setupScreen(this));
  }

  /** (Re)build the showcase car after a car or livery change. */
  display(arriving = false) {
    const { car, livery } = this.settings;
    const vehicle = new Vehicle(CARS[car], this.world, 0);
    vehicle.place(this.world.track.wrapS(this.world.track.startS - 3), 0, 0);
    vehicle.delta = 0.34; // front wheels turned for the photograph
    vehicle.steer = 0.32;
    const changedCar = this.showcase?.car.spec.id !== car;
    this.showcase = { id: 0, car: vehicle, livery, player: true, name: 'You' };
    this.fleet.setEntries([this.showcase]);
    this.rev = changedCar || arriving ? 1.5 : 0.001; // a blip to hear the engine
    if (arriving) {
      const sun = this.stage.atmosphere.sunDir;
      this.director.orbit(0, vehicle, Math.atan2(sun.x, -sun.z) + 0.75);
      this.stage.post.cut();
    }
  }

  startRace({ intro = true } = {}) {
    saveSettings(this.settings);
    if (this.settings.quality !== this.quality) { this.reload('race'); return; }
    this.light();
    const { laps, difficulty } = this.settings;
    this.#enterRace(new Race(this.world, this.line, { laps, difficulty, entries: this.#field(), seed: 1 }));
    this.menus.close();
    this.input.drain();
    this.chase.snap = true;
    if (intro) {
      this.screen = 'intro';
      this.introClock = 0;
    } else this.#grid();
  }

  #grid() {
    this.screen = 'race';
    this.chase.snap = true;
    this.stage.post.cut();
    this.race.start();
  }

  pause() {
    if (this.screen !== 'race' || this.race.phase === 'finished') return;
    this.screen = 'paused';
    this.hud.clear();
    this.menus.show(pauseScreen(this));
  }

  resume() {
    this.screen = 'race';
    this.menus.close();
  }

  #results() {
    this.screen = 'results';
    this.director.reset();
    this.hud.clear();
    this.menus.show(resultsScreen(this));
  }

  /** The renderer is built for one quality level: load the other and carry on. */
  reload(then) {
    saveSettings(this.settings);
    const url = new URL(location.href);
    for (const name of ['time', 'laps', 'difficulty', 'car', 'livery', 'start']) url.searchParams.delete(name);
    url.searchParams.set('quality', this.settings.quality);
    sessionStorage.setItem('costa-dourada.then', then);
    location.assign(url);
  }

  // ------------------------------------------------------------ per frame
  #action(action) {
    if (this.menus.open) this.menus.handle(action);
    else if (this.screen === 'intro') {
      if (action === 'confirm' || action === 'pause' || action === 'back') this.#grid();
    } else if (this.screen === 'race') {
      if (action === 'pause') this.pause();
      else if (action === 'camera') this.chase.toggle();
    }
  }

  update(dt) {
    const controls = this.input.poll(dt);
    for (const action of this.input.drain()) this.#action(action);
    const { stage, fleet, director, state } = this;
    const parked = this.screen === 'garage' || this.screen === 'setup';
    const frozen = state.frozen || this.screen === 'paused';
    const step = frozen ? 0 : dt;
    this.time += step;

    let race = this.race;
    let refit = false;
    if (parked) {
      this.#rev(step);
      if (!state.freeCamera) refit = director.orbit(step, this.showcase.car);
    } else if (!frozen) {
      race.useAutopilot = state.autopilot || this.screen === 'menu' || this.screen === 'results';
      race.update(dt, controls);
      if (this.screen === 'intro') {
        this.introClock += dt;
        if (this.introClock >= INTRO_SECONDS) this.#grid();
      }
      if (this.screen === 'race' && race.phase === 'finished') {
        this.finishClock += dt;
        if (this.finishClock > RESULTS_DELAY) this.#results();
      }
    }
    race = this.race;
    const entries = parked ? [this.showcase] : race.entries;
    const screen = this.screen;
    const cockpit = this.chase.mode === 'cockpit' && (screen === 'race' || screen === 'paused');

    const events = race.drain();
    fleet.update(entries, step, this.time, stage.camera, cockpit);
    stage.environment.lights?.update(parked ? 'off' : race.phase, race.countdown, race.time);

    const me = race.player;
    let hero = parked ? fleet.rigs[0] : null;
    let speed = 0, nitro = false;
    if (!state.freeCamera && !parked) {
      if (screen === 'menu' || screen === 'results') {
        refit = director.broadcast(step, race.cars, screen === 'results' ? me.car : null);
      } else if (screen === 'intro') {
        refit = director.intro(this.introClock, me.car);
      } else {
        hero = fleet.rigs[me.id];
        speed = frozen ? 0 : me.car.speed;
        nitro = me.car.nitroActive;
        refit = this.chase.update(step || 0.0001, me.car, hero, { nitro, time: this.time, others: race.cars });
      }
    }
    if (director.cut) { stage.post.cut(); director.cut = false; }
    if (refit) stage.atmosphere.refit();

    if (!state.skipRender) {
      this.renderer.info.reset();
      if (!parked) {
        const rig = fleet.rigs[me.id];
        if (cockpit) this.mirror.render(this.renderer, stage.scene, me.car, rig);
        rig.setMirrors(cockpit ? this.mirror.material : null);
      }
      stage.render(dt, { hero: hero?.group ?? null, speed, nitro, cockpit });
    }

    if (screen === 'race') {
      for (const event of events) this.hud.event(event, race);
      this.hud.draw(step, race);
    } else if (screen !== 'paused' && this.hud.dirty) this.hud.clear();

    const audioRace = parked ? { entries, player: this.showcase, time: this.time } : race;
    const audioScreen = parked ? 'garage' : screen === 'intro' ? 'race' : screen;
    this.audio.update(dt, { screen: audioScreen, race: audioRace, events, camera: stage.camera, cockpit, night: stage.mode === 'night' });
    this.events = events;
  }

  /** The showcase engine answers a selection with one blip of the throttle. */
  #rev(dt) {
    const car = this.showcase.car;
    this.rev = Math.max(0, (this.rev || 0) - dt);
    car.throttle = this.rev > 0.95 && this.rev < 1.35 ? 1 : 0;
    const target = car.spec.idle + car.throttle * car.spec.redline * 0.72;
    car.rpm += (target - car.rpm) * Math.min(1, dt * (car.throttle ? 5.5 : 3));
  }
}
