// Twelve situations, one click each. A scenario only places bodies and gives
// them their first push; from then on it is the ordinary live simulation. The
// expected outcomes are never scripted: the same gravity and the same matter
// solve every one of them.
//
// Collisions are worked back from the moment of contact: the speed at contact
// (in multiples of the mutual escape speed) and the angle to the line of centres
// fix a two-body path, and the bodies start a few planet-widths back along it.

import { type V3, add, sub, mul, len, norm, cross, dot, addScaled, qRotate, clamp } from '../core/math';
import { G, poleFrame } from '../world/ephemeris';
import { AU, BODY_BY_ID, type BodyDef } from '../world/catalog';
import { MATERIALS } from '../physics/compositions';
import type { Body } from '../world/world';
import type { Lang } from '../ui/i18n';
import { blackHole, EARTH_MASS, RED_DWARF, SCULPTURE, SUN_MASS } from './catalogue';
import type { Sandbox } from './sandbox';

/** Where the camera starts, and how the scene is kept framed. */
export interface Setup {
  /** Null looks at the whole system around its stars. */
  target: Body | null;
  /** From the target towards the camera. */
  dir: V3;
  dist: number;
  /** Speed once nothing else asks for another. */
  rate: number;
  /** Keeps the action in view until the viewer takes the camera. */
  frame?: () => Framing;
  /** Show true distances, for what only shows at true scale (straight lines). */
  proportional?: boolean;
  /** Keep the overview looking at this point rather than the centre of mass. */
  pin?: V3;
}

export interface Framing {
  dist: number;
  /** Where to look, from the target. */
  lead: V3;
  /** A new body to follow, when the action moves to another. */
  target?: Body;
}

export interface Scenario {
  id: string;
  name: Record<Lang, string>;
  blurb: Record<Lang, string>;
  set(sb: Sandbox): Setup;
}

/** A distant Sun for light, and a place one astronomical unit from it, moving as Earth does. */
function site(sb: Sandbox): { pos: V3; vel: V3 } {
  sb.insert(BODY_BY_ID.sun, [0, 0, 0], [0, 0, 0]);
  return { pos: [AU, 0, 0], vel: [0, Math.sqrt((G * SUN_MASS) / AU), 0] };
}

/** State on a conic about a mass parameter: periapsis `rp`, eccentricity `e`, inbound at distance `r`. */
function conic(mu: number, rp: number, e: number, r: number, P: V3, Q: V3): { pos: V3; vel: V3 } {
  const p = rp * (1 + e);
  const nu = -Math.acos(clamp((p / r - 1) / e, -1, 1));
  const k = Math.sqrt(mu / p);
  return {
    pos: mul(add(mul(P, Math.cos(nu)), mul(Q, Math.sin(nu))), r),
    vel: mul(add(mul(P, -Math.sin(nu)), mul(Q, e + Math.cos(nu))), k),
  };
}

/**
 * Two worlds that will touch at `speed` times their mutual escape speed, the
 * line of centres at `angle` degrees to the motion, starting `gap` metres apart.
 */
function meeting(sb: Sandbox, big: BodyDef, small: BodyDef, speed: number, angle: number, gap: number): [Body, Body] {
  const at = site(sb);
  const M = big.mass, m = small.mass;
  const mu = G * (M + m);
  const touch = big.radius + small.radius;
  const vc = speed * Math.sqrt((2 * mu) / touch);
  const v0 = Math.sqrt(Math.max(vc * vc - (2 * mu) / touch + (2 * mu) / gap, 0));
  const th = (angle * Math.PI) / 180;
  const across = (touch * vc * Math.sin(th)) / gap;
  const inward = -Math.sqrt(Math.max(v0 * v0 - across * across, 0));
  // it comes in from the side of the sunlight, so both show a lit face
  const u = norm([0.18, -1, 0]);
  const w = norm(cross([0, 0, 1], u));
  const rel = mul(u, gap);
  const relv = add(mul(u, inward), mul(w, across));
  const a = sb.insert(big, addScaled(at.pos, rel, -m / (M + m)), addScaled(at.vel, relv, -m / (M + m)));
  const b = sb.insert(small, addScaled(at.pos, rel, M / (M + m)), addScaled(at.vel, relv, M / (M + m)));
  return [a, b];
}

/** Keeps both in frame on the way in; then stays wide enough for what flies off. */
function pairFrame(sb: Sandbox, a: Body, b: Body): () => Framing {
  let touched = false;
  return () => {
    const R = a.radius;
    const rel: V3 = b.alive ? sub(b.pos, a.pos) : [0, 0, 0];
    const sep = len(rel);
    if (!b.alive || sep < 1.15 * (a.radius + b.radius)) touched = true;
    if (!touched) return { dist: Math.max(1.15 * sep + 4 * R, 5.2 * R), lead: mul(rel, 0.45) };
    const spread = sb.matter.clusterOf(a)?.spread ?? 0;
    const near = clamp(1.1 * sep + 5 * R, 7.5 * R, 18 * R);
    return { dist: Math.max(near, Math.min(6 * spread, 60 * R)), lead: mul(rel, sep < 14 * R && spread < 3 * R ? 0.3 : 0) };
  };
}

/** Above the plane of approach, a little towards the Sun. */
const ABOVE: V3 = norm([-0.55, -0.05, 0.83]);

const PI = Math.PI;

/** A world the mass and size of Mars, the Moon's likely parent body. */
const theia: BodyDef = { ...BODY_BY_ID.mars, id: 'theia', name: { en: 'Theia', pt: 'Teia' } };

function pair(speed: number, angle: number, small: BodyDef = BODY_BY_ID.mars): (sb: Sandbox) => Setup {
  return (sb) => {
    const [earth, other] = meeting(sb, BODY_BY_ID.earth, small, speed, angle, 5.5e7);
    return { target: earth, dir: ABOVE, dist: 9e7, rate: 600, frame: pairFrame(sb, earth, other) };
  };
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'slow',
    name: { en: 'Slow encounter', pt: 'Encontro lento' },
    blurb: { en: 'A Mars-sized world meets Earth head-on, as gently as gravity allows.', pt: 'Um mundo como Marte bate de frente na Terra, bem devagar.' },
    set: pair(1.0, 0),
  },
  {
    id: 'grazing',
    name: { en: 'Grazing blow', pt: 'Golpe de raspão' },
    blurb: { en: 'Twice the escape speed, off to one side: will it stay or leave?', pt: 'O dobro da velocidade de escape, de lado: fica ou vai embora?' },
    set: pair(2.0, 55),
  },
  {
    id: 'fast',
    name: { en: 'Fast head-on', pt: 'Frontal veloz' },
    blurb: { en: 'Five times the escape speed, dead centre.', pt: 'Cinco vezes a velocidade de escape, bem no centro.' },
    set: pair(5.0, 0),
  },
  {
    id: 'moon-birth',
    name: { en: 'Birth of the Moon', pt: 'Nascimento da Lua' },
    blurb: { en: 'A glancing blow at 45°, the likely origin of our Moon.', pt: 'Um golpe oblíquo a 45°, a origem provável da nossa Lua.' },
    set: pair(1.0, 45, theia),
  },
  {
    id: 'black-hole',
    name: { en: 'Planet and black hole', pt: 'Planeta e buraco negro' },
    blurb: { en: 'Earth swings past a black hole of one solar mass, far too close.', pt: 'A Terra passa perto demais de um buraco negro de uma massa solar.' },
    set(sb) {
      const at = site(sb);
      const sun = sb.world.get('sun')!;
      const mu = G * SUN_MASS;
      // the Sun and the hole circle one another; nothing drifts off
      const v = Math.sqrt((2 * mu) / AU) / 2;
      sun.vel = [0, -v, 0];
      const hole = sb.insert(blackHole(SUN_MASS), at.pos, [0, v, 0]);
      const earth = BODY_BY_ID.earth;
      const s = conic(G * (SUN_MASS + earth.mass), 2.65e8, 1, 1.1e9, [1, 0, 0], [0, 1, 0]);
      const planet = sb.insert(earth, add(at.pos, s.pos), add(hole.vel, s.vel));
      let passed = false;
      return {
        target: hole, dir: norm([-0.8, -0.15, 0.58]), dist: 1.4e9, rate: 600,
        frame: () => {
          const rel: V3 = planet.alive ? sub(planet.pos, hole.pos) : [0, 0, 0];
          const d = len(rel);
          if (d < 4e8) passed = true;
          if (!passed) return { dist: clamp(1.3 * d, 6e8, 1.4e9), lead: mul(rel, 0.45) };
          // once it has swung past, widen with the stream: the hole stays in view
          if (d > 7e8) return { dist: clamp(1.02 * d, 7e8, 4.6e9), lead: mul(rel, 0.55) };
          return { dist: 6.5e8, lead: mul(rel, 0.4) };
        },
      };
    },
  },
  {
    id: 'moon-falls',
    name: { en: 'The Moon falls', pt: 'A Lua cai' },
    blurb: { en: 'The Moon stops in its orbit. Gravity does the rest.', pt: 'A Lua para na órbita. A gravidade faz o resto.' },
    set(sb) {
      const at = site(sb);
      const earth = sb.insert(BODY_BY_ID.earth, at.pos, at.vel);
      const moon = sb.insert(BODY_BY_ID.moon, add(at.pos, mul(norm([0.15, -1, 0]), 3.844e8)), [...at.vel]);
      // about five days of falling, watched at half a day a second
      return { target: earth, dir: norm([-0.5, -0.05, 0.87]), dist: 4.7e8, rate: 43200, frame: pairFrame(sb, earth, moon) };
    },
  },
  {
    id: 'intruder',
    name: { en: 'The intruder', pt: 'O intruso' },
    blurb: { en: 'A rogue planet crosses the rings of Saturn.', pt: 'Um planeta errante atravessa os anéis de Saturno.' },
    set(sb) {
      const at = site(sb);
      const saturn = sb.insert(BODY_BY_ID.saturn, at.pos, at.vel);
      const pole = norm(qRotate(saturn.orientation, [0, 0, 1]));
      const toSun = norm(sub([0, 0, 0], at.pos));
      // periapsis in the ring plane, on the sunlit side; the path dips through it
      const P = norm(addScaled(toSun, pole, -dot(toSun, pole)));
      const Q = norm(add(mul(cross(pole, P), Math.cos(0.7)), mul(pole, Math.sin(0.7))));
      const rogue: BodyDef = {
        ...BODY_BY_ID.mars,
        id: 'rogue',
        name: { en: 'Rogue planet', pt: 'Planeta errante' },
        mass: 2 * EARTH_MASS,
        radius: 7.7e6,
        appearance: { ...BODY_BY_ID.mercury.appearance, tint: [0.62, 0.66, 0.8, 0.7] },
      };
      const mu = G * (saturn.mass + rogue.mass);
      const rp = 1.05e8, vinf = 9000;
      const s = conic(mu, rp, 1 + (rp * vinf * vinf) / mu, 3.2e8, P, Q);
      const intruder = sb.insert(rogue, add(at.pos, s.pos), add(at.vel, s.vel));
      const dir = norm(add(add(mul(pole, 0.55), mul(toSun, 0.7)), mul(cross(pole, toSun), 0.45)));
      let nearest = Infinity;
      let passed = false;
      return {
        target: saturn, dir, dist: 5.4e8, rate: 1800,
        frame: () => {
          const rel: V3 = intruder.alive ? sub(intruder.pos, saturn.pos) : [0, 0, 0];
          const d = len(rel);
          nearest = Math.min(nearest, d);
          if (!intruder.alive || (nearest < 1.6e8 && d > 2.2e8)) passed = true;
          return passed ? { dist: 4.6e8, lead: [0, 0, 0] } : { dist: clamp(d + 4 * saturn.radius, 4.5 * saturn.radius, 6e8), lead: mul(rel, 0.35) };
        },
      };
    },
  },
  {
    id: 'doughnut',
    name: { en: 'Doughnut world', pt: 'Mundo rosquinha' },
    blurb: { en: "A planet's worth of rock in a ring shape, let go.", pt: 'Um planeta inteiro de rocha em forma de anel, solto no espaço.' },
    set(sb) {
      const at = site(sb);
      const R = 1.25e7, r = 3.0e6;
      const volume = 2 * PI * PI * R * r * r;
      const spacing = Math.cbrt(volume / 26000);
      const points: number[] = [];
      const n = Math.ceil((R + r) / spacing);
      const m = Math.ceil(r / spacing);
      // a jittered lattice cut to the torus, so it has no seams or clumps
      for (let i = -n; i <= n; i++) {
        for (let j = -n; j <= n; j++) {
          for (let k = -m; k <= m; k++) {
            const x = i * spacing, y = j * spacing, z = k * spacing;
            const q = Math.hypot(x, y) - R;
            if (q * q + z * z > r * r) continue;
            const jitter = () => (Math.random() - 0.5) * spacing * 0.3;
            points.push(x + jitter(), y + jitter(), z + jitter());
          }
        }
      }
      const count = points.length / 3;
      const v = count * spacing ** 3;
      const def: BodyDef = { ...SCULPTURE, name: { en: 'Doughnut world', pt: 'Mundo rosquinha' } };
      const body = sb.insert(def, at.pos, at.vel, { mass: 3000 * v, radius: Math.cbrt((3 * v) / (4 * PI)), omega: [0, 0, 0], orientation: [0, 0, 0, 1] });
      body.drawn = body.radius;
      sb.matter.addShape(sb.world, body, new Float32Array(points), spacing, MATERIALS.rock.uMelt * 0.18, sb.gravity);
      sb.linger(`shape:${body.uid}`, 3600, 500);
      return { target: body, dir: norm([-0.45, -0.25, 0.86]), dist: 6.4e7, rate: 600 };
    },
  },
  {
    id: 'jupiter',
    name: { en: 'Earth meets Jupiter', pt: 'A Terra encontra Júpiter' },
    blurb: { en: 'A small world falls into a giant.', pt: 'Um mundo pequeno cai num gigante.' },
    set(sb) {
      const [giant, earth] = meeting(sb, BODY_BY_ID.jupiter, BODY_BY_ID.earth, 1.0, 25, 3.4e8);
      // seen from the side the small world comes in on
      return { target: giant, dir: norm([-0.6, 0.45, 0.66]), dist: 6.7e8, rate: 900, frame: pairFrame(sb, giant, earth) };
    },
  },
  {
    id: 'storm',
    name: { en: 'Asteroid storm', pt: 'Chuva de asteroides' },
    blurb: { en: 'A dense swarm is on its way to Earth.', pt: 'Um enxame denso está a caminho da Terra.' },
    set(sb) {
      const at = site(sb);
      const earth = sb.insert(BODY_BY_ID.earth, at.pos, at.vel);
      const from = norm([-0.35, -1, 0.15]);
      const centre = addScaled(at.pos, from, 9.5e7);
      const rand = () => Math.random() * 2 - 1;
      const ball = (): V3 => {
        let o: V3;
        do o = [rand(), rand(), rand()];
        while (len(o) > 1);
        return o;
      };
      for (let i = 0; i < 1800; i++) {
        const p = add(centre, mul(ball(), 2.2e7));
        const aim = add(at.pos, mul(ball(), earth.radius * 1.4));
        const speed = 15000 * (0.92 + 0.16 * Math.random());
        const size = 1.6e4 + Math.random() ** 3 * 8e4;
        sb.extras.addRock(p, addScaled(at.vel, norm(sub(aim, p)), speed), size, Math.random() < 0.15);
      }
      let arrived = false;
      return {
        target: earth, dir: norm([-0.85, 0.3, 0.42]), dist: 1.6e8, rate: 900,
        frame: () => {
          const rocks = sb.extras.rocks;
          let c: V3 = [0, 0, 0];
          for (const r of rocks) c = add(c, r.p);
          const rel: V3 = rocks.length ? sub(mul(c, 1 / rocks.length), earth.pos) : [0, 0, 0];
          const d = len(rel);
          if (rocks.length < 900 || d < 3.5e7) arrived = true;
          return arrived ? { dist: 4.2e7, lead: [0, 0, 0] } : { dist: clamp(1.3 * d + 4 * earth.radius, 6e7, 1.6e8), lead: mul(rel, 0.4) };
        },
      };
    },
  },
  {
    id: 'two-suns',
    name: { en: 'Two suns', pt: 'Dois sóis' },
    blurb: { en: 'A planet trying to live around a pair of stars.', pt: 'Um planeta tentando viver em torno de um par de estrelas.' },
    set(sb) {
      const a = 0.2 * AU;
      const second: BodyDef = {
        ...RED_DWARF,
        id: 'orangedwarf',
        name: { en: 'Orange dwarf', pt: 'Anã laranja' },
        mass: 0.55 * SUN_MASS,
        radius: 4.2e8,
        appearance: { ...RED_DWARF.appearance, color: [1.0, 0.7, 0.42], tint: [1.0, 0.6, 0.28, 0.9] },
      };
      const M = SUN_MASS + second.mass;
      const v = Math.sqrt((G * M) / a);
      sb.insert(BODY_BY_ID.sun, [-(a * second.mass) / M, 0, 0], [0, -(v * second.mass) / M, 0]);
      sb.insert(second, [(a * SUN_MASS) / M, 0, 0], [0, (v * SUN_MASS) / M, 0]);
      const r = 0.66 * AU;
      const earth = BODY_BY_ID.earth;
      const vc = Math.sqrt((G * (M + earth.mass)) / r);
      sb.insert(earth, [0, -r, 0], [vc, 0, 0], { orientation: poleFrame(earth.rotation[0], earth.rotation[1]) });
      return { target: null, dir: norm([0.1, -0.6, 0.8]), dist: 7.5e10, rate: 432000 };
    },
  },
  {
    id: 'sun-gone',
    name: { en: 'The Sun is gone', pt: 'O Sol sumiu' },
    blurb: { en: 'Every planet carries on in a straight line into the dark.', pt: 'Cada planeta segue em linha reta para o escuro.' },
    set(sb) {
      // the one scenario that starts from the whole Solar System
      sb.restart();
      const sun = sb.world.get('sun');
      if (sun) sb.remove(sun);
      // straight lines only look straight at true distances, seen from where the Sun was
      return { target: null, dir: norm([0.12, -0.42, 0.9]), dist: 1.3e12, rate: 864000, proportional: true, pin: [0, 0, 0] };
    },
  },
];
