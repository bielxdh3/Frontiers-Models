// Interior structure: pressure, density and temperature of a calm body with a given real mass and radius.
import { G, Mat, MATERIALS } from './materials.ts';

export interface Layer { mat: Mat; /** outer radius as a fraction of the body radius */ to: number }

export interface Profile {
  mass: number; radius: number;
  /** tabulated against r/R, length TAB+1 */
  rho: Float64Array; eta: Float64Array; P: Float64Array; T: Float64Array;
  layers: Layer[];
  Kscale: number;
  /** mutual yardstick: gravitational binding energy, 1e30 J */
  binding: number;
}
export const TAB = 200;

export interface ThermalSpec { surface: number; mantle: number; core: number }

export function layerAt(layers: Layer[], f: number): Layer {
  for (const l of layers) if (f <= l.to) return l;
  return layers[layers.length - 1];
}

/** Temperature in 1000 K at fraction f of the radius: a cold crust, then a mantle that warms steadily inwards. */
function temperature(t: ThermalSpec, f: number): number {
  const deep = t.mantle + (t.core - t.mantle) * Math.pow(1 - f, 1.3);
  const crust = Math.min(1, Math.max(0, (1 - f) / 0.05));
  return t.surface + (deep - t.surface) * crust * crust * (3 - 2 * crust);
}

/** How much softer than real a small world may be computed: its centre is then squeezed by a few per cent instead of a few thousandths. */
export function softness(mass: number, radius: number, layers: Layer[]): number {
  if (layers.every((l) => l.mat === Mat.Gas)) return 1;
  const rho = mass / ((4 / 3) * Math.PI * radius ** 3), Pc = ((2 * Math.PI) / 3) * G * rho * rho * radius * radius, K = Math.min(...layers.map((l) => MATERIALS[l.mat].K)); return Math.min(1, Math.max(0.01, (15 * Pc) / K));
}

export function solveProfile(mass: number, radius: number, layers: Layer[], thermal: ThermalSpec, soft = softness(mass, radius, layers)): Profile {
  const n = TAB, dr = radius / n;
  const rho = new Float64Array(n + 1), eta = new Float64Array(n + 1).fill(1), P = new Float64Array(n + 1), T = new Float64Array(n + 1);
  const mean = mass / ((4 / 3) * Math.PI * radius ** 3);
  const gas = layers.every((l) => l.mat === Mat.Gas);
  for (let i = 0; i <= n; i++) T[i] = gas ? thermal.surface + (thermal.core - thermal.surface) * Math.pow(1 - i / n, 1.6) : temperature(thermal, i / n); // gas is cool on top and warms steadily all the way down

  if (gas) {
    // n = 1 polytrope, P = K/2 eta^2 with eta = rho / rho_c: a good description of the giants
    const rc = (mean * Math.PI * Math.PI) / 3;
    for (let i = 0; i <= n; i++) { const x = (Math.PI * i) / n; eta[i] = i === 0 ? 1 : Math.max(2e-3, Math.sin(x) / x); rho[i] = rc * eta[i]; }
    const K = (4 * G * rc * rc * radius * radius) / Math.PI;
    for (let i = 0; i <= n; i++) P[i] = 0.5 * K * eta[i] * eta[i];
    return finish(rho, eta, P, T, K);
  }

  let s = 1, Ks = soft; const warm = T.slice();
  const m = new Float64Array(n + 1);
  for (let outer = 0; outer < 60; outer++) {
    for (let inner = 0; inner < 12; inner++) {
      for (let i = 0; i <= n; i++) rho[i] = MATERIALS[layerAt(layers, i / n).mat].rho0 * s * eta[i];
      m[0] = 0;
      for (let i = 1; i <= n; i++) { const r = (i - 0.5) * dr; m[i] = m[i - 1] + 4 * Math.PI * r * r * dr * 0.5 * (rho[i] + rho[i - 1]); }
      P[n] = 0;
      for (let i = n - 1; i >= 0; i--) { const r = (i + 0.5) * dr; P[i] = P[i + 1] + ((G * 0.5 * (m[i] + m[i + 1])) / (r * r)) * 0.5 * (rho[i] + rho[i + 1]) * dr; }
      for (let i = 0; i <= n; i++) {
        const M = MATERIALS[layerAt(layers, i / n).mat];
        const cold = P[i] - M.gamma * Math.min(1, Ks) * rho[i] * M.cv * T[i];
        const e = Math.pow(Math.max(0.3, 1 + (4 * cold) / (M.K * Ks)), 0.25);
        eta[i] += 0.6 * (e - eta[i]);
        // a calm world is solid through and through: nowhere warmer than three quarters of the way to melting under its pressure
        if (M.Tm > 0 && M.id !== Mat.Lava) T[i] = Math.min(warm[i], 0.70 * M.Tm * (1 + 4.5 * Math.max(0, eta[i] - 1)));
      }
    }
    if (eta[0] > 1.72) Ks *= Math.pow(eta[0] / 1.7, 3);
    const err = mass / m[n];
    s *= Math.pow(err, 0.8);
    if (Math.abs(err - 1) < 1e-4 && eta[0] <= 1.73) break;
  }
  return finish(rho, eta, P, T, Ks);

  function finish(rho: Float64Array, eta: Float64Array, P: Float64Array, T: Float64Array, Kscale: number): Profile {
    let mm = 0, U = 0;
    for (let i = 1; i <= n; i++) { const r = (i - 0.5) * dr, dm = 4 * Math.PI * r * r * dr * 0.5 * (rho[i] + rho[i - 1]); U += (G * mm * dm) / r; mm += dm; }
    return { mass, radius, rho, eta, P, T, layers, Kscale, binding: U };
  }
}

export function sample(tab: Float64Array, f: number): number {
  const x = Math.min(TAB, Math.max(0, f * TAB)), i = Math.min(TAB - 1, Math.floor(x));
  return tab[i] + (tab[i + 1] - tab[i]) * (x - i);
}
