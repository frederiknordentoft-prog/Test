import type { RGB } from '../core/palette';
import type { LayerBuilder } from './builder';

/** Direction towards the one low light, y down, and its colour. */
export type Light = { x: number; y: number; color: RGB };
export type LayerDef = {
  paper: LayerBuilder;
  /** Parallax: 1 is the plane of play. */
  par: number;
  /** Visible paper thickness in tern, edge blur in pixels, share of haze. */
  thick: number; soft?: number; haze?: number;
  /** Plants here part for whoever walks by. */
  push?: boolean;
  /** The frame nearest the eye: keeps to the sides of the screen. */
  duck?: boolean;
};
export type Sky = {
  top: RGB; mid: RGB; low: RGB; band: RGB; sun: RGB;
  /** Height of the horizon in the picture, 0 top .. 1 bottom. */
  horizon: number;
  /** Centre and size of the brightness, in the picture (-0.6..0.6, -0.5..0.5). */
  sunAt: [number, number, number, number];
  /** Share of bare paper, streakiness (small = long streaks), offset, darkness of undersides. */
  cloud: [number, number, number, number];
};
export type Wisp = { x: number; y: number; size: number; veil: RGB; fold: RGB; /** Where it walks to when it leaves, and the strip of white there. */ leave?: { to: number; y0: number; y1: number } };
export type Bird = { x: number; y: number; size: number; /** Flying path radius, or 0 for one that sits on the ground until someone comes. */ fly: number; par: number };
export type Scene = {
  /** The camera for which far layers were composed. */
  anchor: { x: number; y: number };
  sky: Sky;
  /** From far to near. Layers before `ground` stand behind the path; the shadows on the sand are drawn right after it. */
  far: LayerDef[]; ground: LayerDef; near: LayerDef[]; front: LayerDef[];
  wisp: Wisp; birds: Bird[];
  air: RGB; shade: RGB;
  /** Sun on screen: offset from the screen centre in tern, and reach 0..1. */
  sun: [number, number, number];
  /** Skew and flattening of shadows on the sand, and darkness. */
  cast: [number, number, number];
  sand: RGB; dust: [number, number];
  /** Which way the wind blows; to the right when missing. */
  wind?: 1 | -1;
};
