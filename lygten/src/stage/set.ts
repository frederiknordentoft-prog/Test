// What an illustrator writes: a landscape with stations, the figures in it, and what happens at each station.
import type { RGB } from '../core/palette';
import { clamp, easeBack, easeInOut, easeOut } from '../core/math';
import type { Baked } from '../paper/builder';
import type { Profile } from '../paper/ground';
import type { LayerDef, Scene } from '../paper/scene';
import { bakePuppet, puppetBuffers, type BakedPuppet, type Plane, type Puppet, type PuppetDef } from './puppet';
import type { Burst, Weather } from './bits';

/** Height of the camera: the ground at 0 lies at three quarters of the picture, which is TALL tern high. */
export const CAM_Y = -3.5, TALL = 13.5;
/** How Sif stands. See cast/sif.ts. */
export type Pose = 'staa' | 'gaa' | 'loeb' | 'loeft' | 'raek' | 'snig' | 'op' | 'bange' | 'sid' | 'knael' | 'skub' | 'traek' | 'lyt' | 'baer' | 'kast';
export type CatPose = 'staa' | 'gaa' | 'sid' | 'hvaes' | 'lig' | 'snig' | 'hop' | 'baaret';
export type Spot = { x: number; pose?: Pose; flip?: 1 | -1; y?: number };
export type Station = {
  /** Number in the story, 1 and up, as in data/historier. */
  side: number;
  /** Middle of the picture. Everything that matters lies within 7 tern of it on both sides. */
  x: number;
  /** How far the camera is lifted from its usual height (negative: up), and how close it is (1: 13.5 tern high, 1.3: closer). */
  y?: number; zoom?: number;
  /** Sif while the page is being read, and where she is when it has happened (default: the same place). null: she is not there. */
  sif: Spot | null; sifEnd?: Spot;
  nat?: (Omit<Spot, 'pose'> & { pose?: CatPose }) | null; natEnd?: Omit<Spot, 'pose'> & { pose?: CatPose };
  /** Seconds more for the walk to here, when something has to be done on the way. */
  gang?: number;
  /** Seconds it takes to happen. */
  dur: number;
  /** Where the colour starts from, when not from the lantern. And when it starts, seconds (0). */
  fra?: { x: number; y: number }; farve?: number;
  /**
   * Called every frame, and for every station in the landscape: s.t < 0 while it waits, 0..dur while it happens, and dur ever after.
   * It must be a pure function of s.t (and s.now for breathing): the same t always gives the same picture.
   */
  play?: (s: Show) => void;
};
export type Cast = Record<string, { def: PuppetDef; plane?: Plane; order?: number }>;
export type SetDef = {
  /** '1a': story 1, landscape a. */
  id: string;
  ground: Profile;
  scene: () => Scene;
  cast: Cast;
  stations: Station[];
  weather?: Weather[];
  /** Lamps that always burn. */
  lamps?: { x: number; y: number; r: number; k: number; c: RGB }[];
  /** How far the lantern reaches (6.5), and how strong it is (1). */
  lygte?: { r: number; k: number };
  sound?: { bed: string; level?: number }[]; step?: string;
  music?: string;
};

export type Ease = 'lige' | 'blid' | 'ud' | 'slag';
const EASE: Record<Ease, (t: number) => number> = { lige: (t) => t, blid: easeInOut, ud: easeOut, slag: easeBack };
/** What a station has in its hands. */
export class Show {
  /** Seconds since it began to happen; below 0 while the page is being read. */
  t = -1;
  /** A clock that always runs, for what breathes. */
  now = 0;
  /** This station is the one in the picture (sound, sparks and shaking only then). */
  live = false;
  lamps: { x: number; y: number; r: number; k: number; c: RGB }[] = [];
  bursts: Burst[] = []; quake = 0; cues: { at: number; name: string; gain: number }[] = [];
  /** Her lantern: k how brightly it burns (0: out), r how far it reaches, both in parts of the usual; r 0: she does not have it. */
  lantern = { r: 1, k: 1 };
  /** Sif's feet (front, back): 0 boot, 1 red sock with a hole, 2 striped sock; boots hung around her neck (0..2); how much of her scarf is grey, from its end (0..1). */
  sko: [number, number] = [0, 0]; hals = 0; graa = 0;
  /** Moves the camera on top of the station's own. */
  cam = { x: 0, y: 0, zoom: 1 };
  /** Run after Sif and Nat have taken their pose: to turn a single joint of theirs, or to put something in their hands (`s.sif.point('haand', 0, 0.2)`). */
  after: (() => void)[] = [];
  /** Where they are is set from the station; say otherwise here. Poses: see `pose` and `kat`. */
  sif!: Puppet; nat!: Puppet;
  say!: { pose: Pose; cat: CatPose };
  /** Forget whatever a station that is not in the picture said about Sif, the lantern and the camera. */
  calm() { this.lantern = { r: 1, k: 1 }; this.sko = [0, 0]; this.hals = this.graa = this.quake = 0; this.cam = { x: 0, y: 0, zoom: 1 }; this.after = []; this.bursts = []; this.cues = []; }
  pose(p: Pose) { this.say.pose = p; }
  kat(p: CatPose) { this.say.cat = p; }
  constructor(private all: Map<string, Puppet>) {}
  /** 0 before a, 1 after b, eased in between. */
  k(a: number, b: number, ease: Ease = 'blid') { return EASE[ease](clamp((this.t - a) / Math.max(1e-6, b - a), 0, 1)); }
  /** Up between a and b, and down again between c and d. */
  puls(a: number, b: number, c: number, d: number) { return this.k(a, b) * (1 - this.k(c, d)); }
  /** A figure from the cast. */
  p(name: string): Puppet { const q = this.all.get(name); if (!q) throw new Error(`der er ingen ${name} i landskabet`); return q; }
  lamp(x: number, y: number, r: number, k: number, c: RGB) { if (k > 0) this.lamps.push({ x, y, r, k, c }); }
  burst(b: Burst) { if (this.live) this.bursts.push(b); }
  /** Something heavy falls at `at`: the picture gives a little and comes to rest, within `len` seconds and never more than 0.7. Longer, and it looks like a fault. */
  ryst(at: number, amp = 0.15, len = 0.5) { const q = (this.t - at) / Math.min(len, 0.7); if (this.live && q >= 0 && q < 1) this.quake += Math.min(amp, 0.2) * (1 - q) ** 2 * Math.min(1, q * 8); }
  /** A sound at that moment. */
  lyd(at: number, name: string, gain = 1) { if (this.live) this.cues.push({ at, name, gain }); }
}

export type Sheets = Omit<LayerDef, 'paper'> & { baked: Baked };
export type BakedSet = Omit<Scene, 'far' | 'ground' | 'near' | 'front'> & { far: Sheets[]; ground: Sheets; near: Sheets[]; front: Sheets[]; figures: Record<string, BakedPuppet> };
/** Cut all the paper of a landscape: the heavy part, and free of anything a worker does not have. */
export function bakeSet(d: SetDef): BakedSet {
  const s = d.scene(), cutLayer = ({ paper, ...q }: LayerDef): Sheets => ({ ...q, baked: paper.bake() });
  return { ...s, far: s.far.map(cutLayer), ground: cutLayer(s.ground), near: s.near.map(cutLayer), front: s.front.map(cutLayer), figures: Object.fromEntries(Object.entries(d.cast).map(([k, c]) => [k, bakePuppet(c.def)])) };
}
export const setBuffers = (b: BakedSet) => [...b.far, b.ground, ...b.near, ...b.front].flatMap(({ baked }) => [baked.verts.buffer, baked.idx.buffer]).concat(Object.values(b.figures).flatMap(puppetBuffers));
