import type { RGB } from '../core/palette';
import type { LayerBuilder } from './builder';
import type { Pose } from './wisp';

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
  /** The bank under the eye: its heights are measured from the lower edge of the picture. The camera height above which it sinks out of sight. Above 0: it hangs in from the upper edge. */
  sill?: number;
  /** While the page is faded: how light its darkest and its lightest paint is. By default the further away, the paler. */
  tone?: [number, number];
  /** At night: how much of the dark never gets to it, 0..1. The moon, and mist that it shines on. */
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
  /** What paper looks like where no wash was laid, and what it was laid on. White by day. */
  bare?: RGB;
};
/** A page at night: whatever is drawn is multiplied by what light there is. Paint it as under a bright moon, never black. */
export type NightSky = {
  /** What is left of white paper where no light falls. */
  dark: RGB;
  /** The same while the page is faded, nearly grey and with a tinge of its own; and how much of its light the faded sky has. */
  dusk?: RGB; sky?: number;
  /** How much of that dark there is on the faded page, and once it has its colour back, 0..1. */
  deep: number; calm?: number;
  /** How much colour the faded sky has kept, 0..1: 0.25 if nothing is said. What is spared the dark keeps its share of it. */
  hue?: number;
  /** Below this height it gets darker still, by so much per tern. */
  from?: number; perTern?: number;
};
export type Wisp = {
  /** Feet, and size of one unit of the figure, which stands about nine high. */
  x: number; y: number; size: number; par: number;
  /** The far layer it stands in front of. */
  after: number;
  pose: Pose;
  /** Bare paper and pencil once the page has its colour, how firmly it was drawn, and between which heights it dissolves. */
  paper: RGB; graphite: RGB; lead: number; fade: [number, number];
  /** At night, when the sky goes through it: how much of its paper there is, 0..1. */
  lift?: number;
  /** Where it walks to when it leaves, and the strip of white there. */
  leave?: { to: number; y0: number; y1: number };
};
export type Bird = { x: number; y: number; size: number; /** Flying path radius, or 0 for one that sits on the ground until someone comes. */ fly: number; par: number };
/**
 * A piece of paper in the plane of play that moves by itself; it is painted as it lies at rest.
 * 'lever': turns around pivot with things.tilt. 'breath': swells around pivot by `amount` (parts of its size) as things.breath goes from -1 to 1.
 * 'nose': the same, but with what goes through the nose of the sleeper, the snort included.
 * 'sniff', 'snort': a layer of `stream`s that run by the breath, in (amount 1) or out (-1), or once, when it has been woken.
 * 'afloat': carried by the current from one bank to the other. Every piece says with `follow` where its middle is.
 * 'shade': a stone that is only there while light falls on it: number `amount` of page.shades, pivot in the middle of its top. Its paper must be unsortable, LayerBuilder(line, false).
 * 'lid': an eyelid, shut at rest, drawn back towards pivot when things.awake >= 0, and trembling a little with things.stir.
 */
export type Mover = LayerDef & { how: 'lever' | 'breath' | 'nose' | 'sniff' | 'snort' | 'afloat' | 'lid' | 'shade'; pivot: { x: number; y: number }; amount?: number; /** Drawn over whoever walks there. */ front?: boolean };
/** How the water of a 'water' zone looks. The world draws it: a back sheet behind whoever is in it, a thin veil and the bright surface line in front. */
export type Water = { surface: RGB; deep: RGB; glint: RGB; /** How much the veil hides at the bottom, 0..1. */ veil: number; /** By night: what it gives off itself, most of it down by the bottom. */ own?: RGB; /** So many of the last far layers stand in the water, in front of its back sheet. */ inside?: number };
/** Resin running down a 'resin' zone, and the drops that let go. */
export type Resin = { color: RGB; light: RGB };
export type Scene = {
  /** The camera for which far layers were composed. */
  anchor: { x: number; y: number };
  sky: Sky;
  /** From far to near. Layers before `ground` stand behind the path; the shadows on the sand are drawn right after it. */
  far: LayerDef[]; ground: LayerDef; near: LayerDef[]; front: LayerDef[];
  movers?: Mover[]; water?: Water; resin?: Resin;
  /** Same plane, but drawn over whoever walks there: the near edge of the well. */
  over: LayerDef;
  wisp: Wisp; birds: Bird[];
  air: RGB; shade: RGB;
  /** Sun on screen: offset from the screen centre in tern, and reach 0..1. */
  sun: [number, number, number];
  /** Skew and flattening of shadows on the sand, and darkness. */
  cast: [number, number, number];
  sand: RGB; dust: [number, number];
  /** Which way the wind blows; to the right when missing. */
  wind?: 1 | -1;
  night?: NightSky;
  /** Only on a page with a giant, which has all hours and all weathers: where the land meets the sky, as it was laid and how far off; and where glow-worms dance at night. */
  hours?: { skyline: { y: number; par: number }; worms?: { x: number; y: number }[] };
};
