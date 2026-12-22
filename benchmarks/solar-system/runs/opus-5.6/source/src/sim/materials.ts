// Material constants, in solver units (Mm, km/s, ks, 1e24 kg): density 1e6 kg/m3, modulus TPa, energy MJ/kg.
export const G = 66.743;

export enum Mat { Rock = 0, Iron = 1, Ice = 2, Gas = 3, Lava = 4 }

export interface MaterialDef {
  id: Mat;
  rho0: number; // zero-pressure density
  K: number; // bulk modulus
  gamma: number; // Grueneisen coefficient
  Ev: number; // cohesion energy
  cv: number; // heat capacity per 1000 K
  Tm: number; // melting point in 1000 K
}

export const MATERIALS: Record<number, MaterialDef> = {
  [Mat.Rock]: { id: Mat.Rock, rho0: 3.6e-3, K: 0.135, gamma: 1.0, Ev: 11, cv: 1.1, Tm: 1.65 },
  [Mat.Iron]: { id: Mat.Iron, rho0: 7.6e-3, K: 0.165, gamma: 1.5, Ev: 8, cv: 0.6, Tm: 1.85 },
  [Mat.Ice]: { id: Mat.Ice, rho0: 1.0e-3, K: 0.0095, gamma: 0.9, Ev: 2.8, cv: 2.4, Tm: 0.273 },
  [Mat.Gas]: { id: Mat.Gas, rho0: 1.0e-3, K: 0.01, gamma: 0.5, Ev: 0, cv: 11, Tm: 0 },
  [Mat.Lava]: { id: Mat.Lava, rho0: 3.4e-3, K: 0.12, gamma: 1.0, Ev: 11, cv: 1.1, Tm: 1.35 },
};
