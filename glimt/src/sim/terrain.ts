import { AIR, STEEL } from './constants';

// Pixel terrain with an undo log. Every change records (index, previous value) so
// the simulation can roll the terrain back to any earlier moment for rewind.
export class Terrain {
  readonly w: number;
  readonly h: number;
  readonly mask: Uint8Array;
  private logIdx: Int32Array = new Int32Array(1 << 14);
  private logOld: Uint8Array = new Uint8Array(1 << 14);
  logLen = 0;
  // Dirty rectangle for the renderer (inclusive). x0 > x1 means clean.
  dx0 = 0;
  dy0 = 0;
  dx1 = -1;
  dy1 = -1;

  constructor(w: number, h: number, mask?: Uint8Array) {
    this.w = w;
    this.h = h;
    this.mask = mask ?? new Uint8Array(w * h);
  }

  get(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return AIR;
    return this.mask[y * this.w + x];
  }

  solid(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    return this.mask[y * this.w + x] !== AIR;
  }

  set(x: number, y: number, v: number): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    const old = this.mask[i];
    if (old === v) return;
    if (this.logLen === this.logIdx.length) this.grow();
    this.logIdx[this.logLen] = i;
    this.logOld[this.logLen] = old;
    this.logLen++;
    this.mask[i] = v;
    this.markDirty(x, y, x, y);
  }

  /** True if any pixel of the rectangle (inclusive) is steel. */
  hasSteel(x0: number, y0: number, x1: number, y1: number): boolean {
    for (let y = Math.max(0, y0); y <= Math.min(this.h - 1, y1); y++) {
      const row = y * this.w;
      for (let x = Math.max(0, x0); x <= Math.min(this.w - 1, x1); x++) {
        if (this.mask[row + x] === STEEL) return true;
      }
    }
    return false;
  }

  /** True if any pixel of the rectangle is diggable (not air, not steel). */
  hasSoft(x0: number, y0: number, x1: number, y1: number): boolean {
    for (let y = Math.max(0, y0); y <= Math.min(this.h - 1, y1); y++) {
      const row = y * this.w;
      for (let x = Math.max(0, x0); x <= Math.min(this.w - 1, x1); x++) {
        const m = this.mask[row + x];
        if (m !== AIR && m !== STEEL) return true;
      }
    }
    return false;
  }

  /** Clears every diggable pixel in the rectangle. Returns how many were removed. */
  clearRect(x0: number, y0: number, x1: number, y1: number): number {
    let n = 0;
    for (let y = Math.max(0, y0); y <= Math.min(this.h - 1, y1); y++) {
      const row = y * this.w;
      for (let x = Math.max(0, x0); x <= Math.min(this.w - 1, x1); x++) {
        const m = this.mask[row + x];
        if (m !== AIR && m !== STEEL) {
          this.set(x, y, AIR);
          n++;
        }
      }
    }
    return n;
  }

  /** Fills air pixels in the rectangle with v. Returns how many were filled. */
  fillRect(x0: number, y0: number, x1: number, y1: number, v: number): number {
    let n = 0;
    for (let y = Math.max(0, y0); y <= Math.min(this.h - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(this.w - 1, x1); x++) {
        if (this.mask[y * this.w + x] === AIR) {
          this.set(x, y, v);
          n++;
        }
      }
    }
    return n;
  }

  /** Rolls back every change made after the log had length `len`. */
  undoTo(len: number): void {
    while (this.logLen > len) {
      this.logLen--;
      const i = this.logIdx[this.logLen];
      this.mask[i] = this.logOld[this.logLen];
      const x = i % this.w;
      const y = (i - x) / this.w;
      this.markDirty(x, y, x, y);
    }
  }

  markDirty(x0: number, y0: number, x1: number, y1: number): void {
    if (this.dx0 > this.dx1) {
      this.dx0 = x0;
      this.dy0 = y0;
      this.dx1 = x1;
      this.dy1 = y1;
      return;
    }
    if (x0 < this.dx0) this.dx0 = x0;
    if (y0 < this.dy0) this.dy0 = y0;
    if (x1 > this.dx1) this.dx1 = x1;
    if (y1 > this.dy1) this.dy1 = y1;
  }

  clearDirty(): void {
    this.dx0 = 0;
    this.dy0 = 0;
    this.dx1 = -1;
    this.dy1 = -1;
  }

  private grow(): void {
    const n = this.logIdx.length * 2;
    const a = new Int32Array(n);
    a.set(this.logIdx);
    const b = new Uint8Array(n);
    b.set(this.logOld);
    this.logIdx = a;
    this.logOld = b;
  }
}
