import type { Fn3, Shell } from './solid.ts';
export interface Part { mat: string; shell: Shell }
export interface BodyModel { parts: Part[]; f: Fn3; za: [number, number]; arch: [number, number]; info: Record<string, any> }
