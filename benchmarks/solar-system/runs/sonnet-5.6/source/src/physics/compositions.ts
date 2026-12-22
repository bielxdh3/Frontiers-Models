// Materials and layered compositions. Stiffness is expressed in units of G·M²/R⁴
// of the body being built (a self-similar calibration), densities relative to the
// mantle, and thermal thresholds in real J/kg.

export interface MaterialSpec {
  name: 'rock' | 'iron' | 'ice' | 'gas' | 'lava';
  kappa: number; // bulk modulus at rest, units G M^2 / R^4
  density: number; // rest density relative to rock
  n: number; // Murnaghan exponent
  gamma: number; // thermal pressure factor
  uMelt: number;
  uVap: number;
}

export const MATERIALS: Record<MaterialSpec['name'], MaterialSpec> = {
  rock: { name: 'rock', kappa: 0.42, density: 1.0, n: 4, gamma: 0.8, uMelt: 2.0e6, uVap: 9.0e6 },
  iron: { name: 'iron', kappa: 0.75, density: 2.2, n: 4, gamma: 1.0, uMelt: 1.3e6, uVap: 8.0e6 },
  ice: { name: 'ice', kappa: 0.24, density: 0.36, n: 4, gamma: 0.55, uMelt: 4.0e5, uVap: 2.6e6 },
  gas: { name: 'gas', kappa: 0.5, density: 0.3, n: 2, gamma: 0.45, uMelt: 1.0e5, uVap: 1.2e6 },
  lava: { name: 'lava', kappa: 0.3, density: 0.95, n: 4, gamma: 0.8, uMelt: 1.2e6, uVap: 8.0e6 },
};

export type CompositionName = 'rocky' | 'dense' | 'silicate' | 'icy' | 'gas' | 'icegiant' | 'iron' | 'rock' | 'ice' | 'lava';

export interface Composition {
  name: CompositionName;
  core: MaterialSpec['name'];
  mantle: MaterialSpec['name'];
  coreFraction: number; // of total mass
}

export const COMPOSITIONS: Record<CompositionName, Composition> = {
  rocky: { name: 'rocky', core: 'iron', mantle: 'rock', coreFraction: 0.3 },
  dense: { name: 'dense', core: 'iron', mantle: 'rock', coreFraction: 0.65 },
  silicate: { name: 'silicate', core: 'iron', mantle: 'rock', coreFraction: 0.04 },
  icy: { name: 'icy', core: 'rock', mantle: 'ice', coreFraction: 0.5 },
  gas: { name: 'gas', core: 'rock', mantle: 'gas', coreFraction: 0.06 },
  icegiant: { name: 'icegiant', core: 'rock', mantle: 'ice', coreFraction: 0.22 },
  iron: { name: 'iron', core: 'iron', mantle: 'iron', coreFraction: 0.5 },
  rock: { name: 'rock', core: 'rock', mantle: 'rock', coreFraction: 0.3 },
  ice: { name: 'ice', core: 'ice', mantle: 'ice', coreFraction: 0.3 },
  lava: { name: 'lava', core: 'iron', mantle: 'lava', coreFraction: 0.2 },
};
