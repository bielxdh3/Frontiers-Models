// What the sandbox and the renderer share about simulated bodies.

import type { TemplateBinding } from '../physics/binding';
import type { Template } from '../physics/templates';
import type { CompositionName } from '../physics/compositions';
import type { BodyDef } from '../world/catalog';
import type { Body } from '../world/world';
import type { V3 } from '../core/math';

/** One body turned into particles: a fixed index range for its whole life. */
export interface Piece {
  key: string;            // template key
  template: Template;
  binding: TemplateBinding;
  def: BodyDef;           // appearance
  uid: number;            // body of origin
  colour: number;         // its colour in the particle view
  slot: number;           // material slot
  start: number;
  count: number;
  radius: number;         // metres at build time
  mass: number;
  flattening: number;
  /** Used for lighting and textures: follows the matter, never simulated. */
  proxy: Body;
  /** Share of the surface that has been disturbed, 0 to 1. */
  damage: number;
  /** False for sculpted matter, which has no surface skin. */
  skinned?: boolean;
  /** Set when the matter was changed into something else than its template. */
  composition?: CompositionName;
  /** X-ray: the half facing `normal` is cut away. Mode 1 layers, 2 temperature. */
  clip?: { normal: V3; mode: 1 | 2 } | null;
}

export interface MatterView {
  pieces: Piece[];
  /** Pose table as uploaded to the GPU (see gfx/shaders/matter). */
  poses: Float32Array<ArrayBuffer>;
  /** True while any matter is being simulated (skins need updating). */
  live: boolean;
  /** Show only solver particles, coloured by body of origin. */
  particlesOnly: boolean;
  /** How many times the skins are refined this frame (more after a jump in time). */
  followPasses?: number;
  /** A replay works out the skins of matter that was held still, too. */
  followFrozen?: boolean;
}

export type BodyLike = Body;
