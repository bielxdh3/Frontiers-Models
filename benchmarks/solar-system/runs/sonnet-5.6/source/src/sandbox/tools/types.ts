// What every sandbox tool looks like to the input router and to the panel.

import type { Overlay } from '../../ui/overlay';
import type { SimField } from '../../physics/sim';

export type ToolId =
  | 'hand' | 'launch' | 'pull' | 'spin'
  | 'bodies' | 'swarm' | 'ring' | 'sculpt'
  | 'laser' | 'slice' | 'bomb' | 'blackhole'
  | 'mass' | 'heat' | 'material' | 'clone'
  | 'gravity' | 'supernova' | 'antimatter' | 'xray';

/** The hotbar: five groups of four. */
export const TOOL_GROUPS: ToolId[][] = [
  ['hand', 'launch', 'pull', 'spin'],
  ['bodies', 'swarm', 'ring', 'sculpt'],
  ['laser', 'slice', 'bomb', 'blackhole'],
  ['mass', 'heat', 'material', 'clone'],
  ['gravity', 'supernova', 'antimatter', 'xray'],
];

export interface Option {
  id: string;
  label: string;
  /** Swatch name (a texture or a star colour) for grid choices. */
  swatch?: string;
}

export type Setting =
  | { kind: 'choice'; id: string; label: string; grid?: boolean; options: Option[]; value: string; set(v: string): void }
  | { kind: 'range'; id: string; label: string; min: number; max: number; step: number; value: number; text(v: number): string; set(v: number): void }
  | { kind: 'toggle'; id: string; label: string; value: boolean; set(v: boolean): void }
  | { kind: 'button'; id: string; label: string; disabled?: boolean; run(): void };

export interface Pointer {
  x: number;
  y: number;
  shift: boolean;
  /** Milliseconds (performance clock). */
  time: number;
  /** The pointer has moved past the drag threshold since the press. */
  dragged: boolean;
}

export interface Tool {
  readonly id: ToolId;
  settings(): Setting[];
  /** A live readout under the hint. */
  status?(): string | null;
  activate?(): void;
  deactivate?(): void;
  hover?(p: Pointer): void;
  /** Left button pressed on the scene. Return true to take the drag; false lets the camera have it. */
  down?(p: Pointer): boolean;
  move?(p: Pointer): void;
  up?(p: Pointer): void;
  /** Released without dragging after the camera had the press. */
  click?(p: Pointer): void;
  dblclick?(p: Pointer): void;
  cancel?(): void;
  /** Every frame while active; returns the force fields to apply to the particles. */
  frame?(dt: number): SimField[] | void;
  draw?(o: Overlay): void;
  /** Simulated seconds per second while the tool is working, or null. */
  pace?(): number | null;
  /** Space pressed; return true when the tool used it. */
  space?(): boolean;
}
