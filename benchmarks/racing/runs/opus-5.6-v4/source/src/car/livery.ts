// Six liveries. Colours are linear albedo; patterns are evaluated in car space so they flow across panel gaps.
export interface Livery { id: number; name: string; number: number; base: [number, number, number]; second: [number, number, number]; accent: [number, number, number]; pattern: number; metal: number; rim: [number, number, number]; caliper: [number, number, number]; css: string; css2: string }
export const LIVERIES: Livery[] = [
  { id: 0, name: 'Rosso Scirocco', number: 27, base: [0.300, 0.010, 0.008], second: [0.70, 0.67, 0.60], accent: [0.02, 0.02, 0.022], pattern: 0, metal: 0.55, rim: [0.10, 0.10, 0.105], caliper: [0.55, 0.38, 0.02], css: '#c8241c', css2: '#efe9dc' },
  { id: 1, name: 'Maestrale Blue', number: 8, base: [0.010, 0.060, 0.230], second: [0.80, 0.36, 0.03], accent: [0.75, 0.74, 0.70], pattern: 1, metal: 0.60, rim: [0.34, 0.27, 0.16], caliper: [0.40, 0.02, 0.01], css: '#1d5fb4', css2: '#f29a2e' },
  { id: 2, name: 'Bianco Calce', number: 14, base: [0.62, 0.61, 0.57], second: [0.012, 0.085, 0.060], accent: [0.42, 0.03, 0.02], pattern: 2, metal: 0.0, rim: [0.56, 0.56, 0.54], caliper: [0.30, 0.012, 0.01], css: '#eceae2', css2: '#1d6a55' },
  { id: 3, name: 'Limone', number: 41, base: [0.64, 0.40, 0.015], second: [0.018, 0.018, 0.020], accent: [0.72, 0.70, 0.64], pattern: 3, metal: 0.10, rim: [0.030, 0.030, 0.032], caliper: [0.42, 0.02, 0.01], css: '#f1b81f', css2: '#1a1a1c' },
  { id: 4, name: 'Macchia Green', number: 63, base: [0.014, 0.090, 0.048], second: [0.70, 0.52, 0.18], accent: [0.72, 0.70, 0.62], pattern: 4, metal: 0.55, rim: [0.42, 0.31, 0.14], caliper: [0.60, 0.58, 0.52], css: '#1f7a4c', css2: '#e2bd63' },
  { id: 5, name: 'Notte Violet', number: 5, base: [0.045, 0.022, 0.085], second: [0.78, 0.20, 0.10], accent: [0.86, 0.50, 0.12], pattern: 5, metal: 0.65, rim: [0.16, 0.16, 0.17], caliper: [0.62, 0.20, 0.04], css: '#4b3a86', css2: '#ff7a4d' },
];
