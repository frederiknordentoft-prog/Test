// Viskeren, sitting by the path of the last page: huge, bare paper, no face until somebody draws one.
import type { Frame } from '../core/frame';
import type { GL } from '../core/gl';
import type { Stroke } from '../core/types';
import type { InkRenderer } from '../ink/renderer';
import type { PageDef } from '../sim/page';

/** Carved in the worker by sculptGiant(), plain numbers. */
export type GiantCut = { verts: Float32Array; idx: Uint32Array };

export class GiantView {
  /** Seconds since its face began to live, or -1 while it has none that does. */
  awake = -1;
  constructor(readonly gl: GL, readonly page: PageDef, _cut?: GiantCut) {}
  /** Its face in sheet coordinates, or null for a blank one. alive: as if it had been awake for long. */
  setFace(_face: readonly Stroke[] | null, _ink: InkRenderer, alive: boolean): void { this.awake = alive ? 99 : -1; }
  /** What was just drawn on it opens its eyes. */
  wake(): void { this.awake = 0; }
  /** Where the sheet lies when it is unfolded over its face: top left corner in the world, and world terns to one square of the sheet. */
  get sheet(): { x: number; y: number; scale: number } { const { face } = this.page.giant!; return { x: face.x - 8, y: face.y - 6, scale: 1 }; }
  /** The outline of its face on that sheet, to draw in. */
  get oval(): readonly { x: number; y: number }[] { return []; }
  /** It turns its face there; without an argument to whoever holds the book. */
  lookAt(_x?: number, _y?: number): void {}
  /** Is the point on its head, or on its hand? */
  hit(_x: number, _y: number): 'face' | 'hand' | null { return null; }
  /** Who stands on the palm is carried by sim: page.things.palm. */
  update(_f: Frame): void { if (this.awake >= 0) this.awake += _f.dt; }
  /** Behind whoever walks there, and what of it lies in front of them: the fingers round the palm. night 0..1. */
  drawBack(_f: Frame, _night: number): void {}
  drawFront(_f: Frame, _night: number): void {}
  readonly tris: number = 0;
  dispose(): void {}
}
