// Turns a written name into the coverage maps that the cover and the spine are stamped with.
import { Target, type GL } from '../core/gl';
import { lerp } from '../core/math';
import type { Stroke } from '../core/types';
import type { InkRenderer } from '../ink/renderer';
import type { StrokeBuilder } from '../ink/strokes';
import { PAGE_H, PAGE_W } from './space';
import type { Typesetter } from './text';
import { bookTitle, genitive, layoutTitle } from './title';

const PPT = 64, W = PAGE_W * PPT, H = PAGE_H * PPT;
const SPINE_W = 1024, SPINE_H = 192;
const INK = [1, 1, 1] as [number, number, number];

export class TitlePlate {
  readonly cover: Target; readonly spine: Target;
  constructor(private gl: GL, private ink: InkRenderer, private type: Typesetter) {
    this.cover = new Target(gl, W, H, { mips: true }); this.spine = new Target(gl, SPINE_W, SPINE_H, { mips: true });
    this.spine.bind([0, 0, 0, 0]); this.cover.bind([0, 0, 0, 0]);
    this.finish();
  }

  /** settle 0: exactly as written. 1: in its place as the title. ending 0..1 brings in the rest of the words. */
  write(strokes: readonly Stroke[], name: string, settle = 1, ending = 1, live: StrokeBuilder | null = null) {
    const l = layoutTitle(strokes), k = lerp(1, l.k, settle), dx = l.dx * settle, dy = l.dy * settle;
    this.cover.bind([0, 0, 0, 0]);
    const view = { ox: -dx / k, oy: -dy / k, ppt: PPT * k, w: W, h: H };
    this.ink.draw(strokes, view, { swell: lerp(1, l.swell, settle) });
    if (live) this.ink.drawLive(live, view, live.lastAt);
    if (ending > 0) {
      const res = { resX: W, resY: H, dpr: 1 }, first = Math.min(1, ending * 4), rest = Math.max(0, (ending - 0.2) / 0.8);
      this.gl.viewport(0, 0, W, H);
      if (strokes.length) this.type.draw(this.type.set(genitive(name), 'title', Math.round(l.end.size * PPT)), l.end.x * PPT, l.end.y * PPT, INK, res, { show: first });
      else { const word = this.fit(`${name}${genitive(name)}`, l.end.size * PPT, W * 0.72); this.type.draw(word, l.end.x * PPT - (word.w / 2 - word.pad), l.end.y * PPT, INK, res, { show: first }); }
      const word = this.type.set('verden', 'title', Math.round(l.world.size * PPT));
      this.type.draw(word, l.world.x * PPT - (word.w / 2 - word.pad), l.world.y * PPT, INK, res, { show: rest });
    }
    this.finish();
  }

  private fit(text: string, px: number, maxW: number) {
    const l = this.type.set(text, 'title', Math.round(px)), w = l.w - 2 * l.pad;
    return w > maxW ? this.type.set(text, 'title', Math.floor(px * maxW / w)) : l;
  }

  /** The name again, small, along the back of the book. */
  back(strokes: readonly Stroke[], name: string) {
    this.spine.bind([0, 0, 0, 0]);
    const all = strokes.flatMap((s) => s.pts);
    if (all.length) {
      const x0 = Math.min(...all.map((p) => p.x)), x1 = Math.max(...all.map((p) => p.x)), y0 = Math.min(...all.map((p) => p.y)), y1 = Math.max(...all.map((p) => p.y));
      const ppt = Math.min(SPINE_H * 0.46 / Math.max(1, y1 - y0), SPINE_W * 0.26 / Math.max(1, x1 - x0));
      const size = Math.round(SPINE_H * 0.36), word = this.type.set(`${genitive(name)} verden`, 'title', size), width = (x1 - x0) * ppt + word.w - 2 * word.pad;
      const left = (SPINE_W - width) / 2;
      this.ink.draw(strokes, { ox: x0 - left / ppt, oy: (y0 + y1) / 2 - SPINE_H / 2 / ppt, ppt, w: SPINE_W, h: SPINE_H }, { swell: 0.85 * SPINE_H * 0.05 / (ppt * 0.3) });
      this.gl.viewport(0, 0, SPINE_W, SPINE_H);
      this.type.draw(word, left + (x1 - x0) * ppt + 6, SPINE_H / 2 + size * 0.24, INK, { resX: SPINE_W, resY: SPINE_H, dpr: 1 });
    }
    else { const word = this.fit(bookTitle(name), SPINE_H * 0.42, SPINE_W * 0.8); this.type.draw(word, SPINE_W / 2 - (word.w / 2 - word.pad), SPINE_H * 0.6, INK, { resX: SPINE_W, resY: SPINE_H, dpr: 1 }); }
    this.finish();
  }

  private finish() { this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null); this.cover.tex.genMips(); this.spine.tex.genMips(); }
  dispose() { this.cover.dispose(); this.spine.dispose(); }
}
