// Things the tools can create: every catalogued world, a few kinds of star,
// projectiles, black holes, and the looks a body takes on when its material changes.

import { BODY_BY_ID, type BodyDef } from '../world/catalog';
import type { CompositionName } from '../physics/compositions';

export const SUN_MASS = 1.98892e30;
export const EARTH_MASS = 5.97237e24;

const star = (id: string, en: string, pt: string, mass: number, radius: number, color: [number, number, number], tint: [number, number, number, number]): BodyDef => ({
  id,
  kind: 'star',
  name: { en, pt },
  mass,
  radius,
  composition: 'gas',
  rotation: [286, 64, 0, 14],
  appearance: { map: null, style: 'star', color, tint },
  blurb: { en: '', pt: '' },
  facts: { en: [], pt: [] },
});

export const RED_DWARF = star('reddwarf', 'Red dwarf', 'Anã vermelha', 0.2 * SUN_MASS, 1.53e8, [1.0, 0.5, 0.32], [1.0, 0.34, 0.14, 0.85]);
export const BLUE_GIANT = star('bluegiant', 'Blue giant', 'Gigante azul', 8 * SUN_MASS, 2.8e9, [0.68, 0.8, 1.0], [0.56, 0.72, 1.45, 0.92]);
export const WHITE_DWARF = star('whitedwarf', 'White dwarf', 'Anã branca', 0.9 * SUN_MASS, 6.0e6, [0.85, 0.9, 1.0], [1.05, 1.18, 1.6, 0.95]);

/** Capture and drawing radius of a black hole: roughly a small planet. */
export const captureRadius = (mass: number): number => 3.0e6 * Math.min(2.6, Math.max(0.75, Math.cbrt(mass / 1e30)));

export function blackHole(mass: number): BodyDef {
  return {
    id: 'blackhole',
    kind: 'blackhole',
    name: { en: 'Black hole', pt: 'Buraco negro' },
    mass,
    radius: captureRadius(mass),
    composition: 'rock',
    rotation: [0, 90, 0, 0],
    appearance: { map: null, style: 'rock', color: [0.95, 0.62, 0.3] },
    blurb: { en: '', pt: '' },
    facts: { en: [], pt: [] },
  };
}

/** Surface looks and density of the materials a world can be turned into. */
export const MATERIAL_LOOKS: Record<string, { density: number; composition: CompositionName; from: string; molten?: number; tint?: [number, number, number, number] }> = {
  rock: { density: 3300, composition: 'rock', from: 'moon' },
  iron: { density: 7870, composition: 'iron', from: 'mercury', tint: [1.05, 0.86, 0.68, 0.8] },
  ice: { density: 1000, composition: 'ice', from: 'europa' },
  lava: { density: 3000, composition: 'lava', from: 'io', molten: 1750 },
  gas: { density: 1300, composition: 'gas', from: 'neptune' },
};

/** The same body, remade of another material (size kept, mass follows). */
export function remade(def: BodyDef, material: keyof typeof MATERIAL_LOOKS): { def: BodyDef; density: number } {
  const m = MATERIAL_LOOKS[material];
  const look = BODY_BY_ID[m.from];
  return {
    density: m.density,
    def: {
      ...def,
      composition: m.composition,
      appearance: {
        ...look.appearance,
        flattening: m.composition === 'gas' ? 0.02 : 0,
        rings: undefined,
        plume: undefined,
        height: undefined,
        clouds: undefined,
        molten: m.molten,
        tint: m.tint,
      },
    },
  };
}

const projectileBase = (id: string, en: string, pt: string, mass: number, radius: number, composition: CompositionName, look: string, tint?: [number, number, number, number]): BodyDef => ({
  ...BODY_BY_ID[look],
  id,
  kind: 'asteroid',
  name: { en, pt },
  parent: undefined,
  mass,
  radius,
  composition,
  appearance: { ...BODY_BY_ID[look].appearance, tint },
  blurb: { en: '', pt: '' },
  facts: { en: [], pt: [] },
});

export const ASTEROID = projectileBase('rockball', 'Asteroid', 'Asteroide', 1.0e20, 2.0e5, 'rocky', 'vesta');
export const IRON_BALL = projectileBase('ironball', 'Iron ball', 'Bola de ferro', (7870 * 4 * Math.PI * 4e5 ** 3) / 3, 4.0e5, 'iron', 'mercury', [1.05, 0.86, 0.68, 0.8]);

export const PROJECTILES: Record<string, BodyDef> = {
  asteroid: ASTEROID,
  ironball: IRON_BALL,
  moon: BODY_BY_ID.moon,
  mars: BODY_BY_ID.mars,
  earth: BODY_BY_ID.earth,
  jupiter: BODY_BY_ID.jupiter,
};

export const SCULPTURE: BodyDef = {
  id: 'sculpture',
  kind: 'dwarf',
  name: { en: 'Sculpted world', pt: 'Mundo esculpido' },
  mass: 1e23,
  radius: 2e6,
  composition: 'rock',
  rotation: [0, 90, 0, 0],
  appearance: { map: 'moon', style: 'rock', color: [0.85, 0.55, 0.35] },
  blurb: { en: '', pt: '' },
  facts: { en: [], pt: [] },
};

/** The creation catalogue, in the order it is shown. */
export const CATALOGUE: { def: BodyDef; swatch: string }[] = [
  ...['sun'].map((id) => ({ def: BODY_BY_ID[id], swatch: 'star-sun' })),
  { def: RED_DWARF, swatch: 'star-red' },
  { def: BLUE_GIANT, swatch: 'star-blue' },
  { def: WHITE_DWARF, swatch: 'star-white' },
  ...['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'moon', 'io', 'europa', 'ganymede', 'callisto', 'titan', 'enceladus', 'triton', 'charon', 'ceres', 'vesta', 'pallas', 'hygiea', 'encke'].map((id) => ({
    def: BODY_BY_ID[id],
    swatch: BODY_BY_ID[id].appearance.map!,
  })),
];
