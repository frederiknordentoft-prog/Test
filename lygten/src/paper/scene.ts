import type { RGB } from '../core/palette';
import type { LayerBuilder } from './builder';
import type { Dark } from './night';

/** Direction towards the one low light, y down, and its colour. */
export type Light = { x: number; y: number; color: RGB };
export type Grade = { warm: RGB; cool: RGB; /** Where the warmth sits in the picture, 0..1. */ sun: [number, number] };
export type LayerDef = {
  paper: LayerBuilder;
  /** Parallax: 1 is the plane of play. Every layer is laid in its own coordinates: what stands at x is in the middle of the picture when the camera is at x / par. Use `deep(par)` to place things. */
  par: number;
  /** Visible paper thickness in tern, edge blur in pixels, share of haze. */
  thick: number; soft?: number; haze?: number;
  /** Plants here part for whoever walks by. */
  push?: boolean;
  /** The frame nearest the eye: heights are measured from the lower edge of the picture (sill < 0), or from the upper edge (sill > 0). */
  sill?: number;
  /** While the page is pencil: how light its darkest and its lightest paint is. By default the further away, the paler. */
  tone?: [number, number];
  /** How much of the dark never gets to it, 0..1. The moon, and mist that it shines on. */
  free?: number;
};
export type Sky = {
  top: RGB; mid: RGB; low: RGB; band: RGB; sun: RGB;
  /** Height of the horizon in the picture, 0 top .. 1 bottom. */
  horizon: number;
  /** Centre and size of the brightness, in the picture (-0.6..0.6, -0.5..0.5). */
  sunAt: [number, number, number, number];
  /** Share of bare paper, streakiness (small = long streaks), offset, darkness of undersides. */
  cloud: [number, number, number, number];
  /** What paper looks like where no wash was laid. White by day. */
  bare?: RGB;
};
export type Scene = {
  sky: Sky;
  /** From far to near, behind the ground. Then the ground itself, what stands on it (behind the figures), and what hides their feet or lies nearer the eye. */
  far: LayerDef[]; ground: LayerDef; near: LayerDef[]; front: LayerDef[];
  air: RGB; shade: RGB;
  /** Sun on screen: offset from the middle in tern, and reach 0..1. */
  sun: [number, number, number];
  /** Skew and flattening of shadows on the ground, and darkness. */
  cast: [number, number, number];
  light: Light; grade: Grade;
  night?: Dark;
  /** Tern/s, sign is direction. */
  wind?: number;
};
