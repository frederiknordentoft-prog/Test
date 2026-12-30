import { describe, expect, it } from 'vitest';
import { Ribbon, STRIDE } from '../src/ink/ribbon';
import { eraseAt, pathLength, penStyle, penWidth, StrokeBuilder, washStyle } from '../src/ink/strokes';
import type { Stroke } from '../src/core/types';

/** A straight line at constant speed (tern/s), sampled at 120 Hz. */
function line(len: number, speed: number, pen = false, pressure = 0.5) {
  const b = new StrokeBuilder(penStyle('ink')), ms = (len / speed) * 1000;
  for (let t = 0; t <= ms; t += 8.33) b.add(1 + (t / ms) * len, 2, pressure, 1000 + t, pen);
  return b;
}
const straight = (x0 = 0, x1 = 6): Stroke => ({ ...penStyle('ink'), pts: Array.from({ length: 31 }, (_, i) => ({ x: x0 + (x1 - x0) * i / 30, y: 3, p: 0.5, t: i * 20 })) });
const meanP = (s: Stroke) => s.pts.reduce((a, p) => a + p.p, 0) / s.pts.length;

describe('StrokeBuilder', () => {
  it('keeps a compact stroke that ends where the hand ended', () => {
    const s = line(8, 10).finish(), last = s.pts[s.pts.length - 1]!;
    expect(s.pts.length).toBeLessThan(75);
    expect(last.x).toBeCloseTo(9, 1);
    expect(s.pts[0]).toMatchObject({ x: 1, y: 2, t: 0 });
    expect(last.t).toBeGreaterThan(700);
  });
  it('draws slow fingers thick and fast fingers thin', () => {
    expect(meanP(line(6, 3).finish())).toBeGreaterThan(meanP(line(12, 30).finish()) + 0.3);
  });
  it('follows real pressure for the pen, whatever the speed', () => {
    expect(meanP(line(8, 30, true, 0.8).finish())).toBeGreaterThan(meanP(line(8, 3, true, 0.15).finish()) + 0.3);
  });
  it('turns a tap into one dot, bigger the longer it rests', () => {
    const dot = (ms: number) => { const b = new StrokeBuilder(penStyle('ink')); b.add(3, 3, 0.5, 0, false); b.add(3.01, 3, 0.5, ms, false); return b.finish(); };
    expect(dot(30).pts).toHaveLength(1);
    expect(dot(900).pts[0]!.p).toBeGreaterThan(dot(30).pts[0]!.p);
  });
  it('never stores the predicted tip', () => {
    const b = line(8, 25), shown = b.points(20), ahead = shown[shown.length - 1]!.x;
    const s = b.finish();
    expect(ahead).toBeGreaterThan(s.pts[s.pts.length - 1]!.x + 0.1);
  });
  it('survives samples that share a timestamp', () => {
    const b = new StrokeBuilder(washStyle('sea'));
    for (let i = 0; i < 40; i++) b.add(i * 0.1, 0, 0.5, Math.floor(i / 8) * 16, false);
    for (const p of b.finish().pts) expect(Number.isFinite(p.x + p.y + p.p + p.t)).toBe(true);
  });
  it('has the width the rig expects', () => { expect(penWidth(0)).toBeCloseTo(0.12); expect(penWidth(1)).toBeCloseTo(0.5); });
});

describe('eraseAt', () => {
  it('returns null when nothing is hit', () => expect(eraseAt([straight()], 3, 8, 0.5)).toBeNull());
  it('splits a line in two clean halves and leaves other strokes untouched', () => {
    const other = { ...straight(), pts: straight().pts.map((p) => ({ ...p, y: 9 })) };
    const out = eraseAt([straight(), other], 3, 3, 0.5)!;
    expect(out).toHaveLength(3);
    expect(out[2]).toBe(other);
    expect(out[0]!.pts.at(-1)!.x).toBeCloseTo(3 - 0.56, 2);
    expect(out[1]!.pts[0]!.x).toBeCloseTo(3 + 0.56, 2);
    expect(out[1]!.pts[0]!.t).toBe(0);
  });
  it('cuts between two far apart points', () => {
    const s: Stroke = { ...penStyle('ink'), pts: [{ x: 0, y: 0, p: 0.5, t: 0 }, { x: 10, y: 0, p: 0.5, t: 100 }] };
    expect(eraseAt([s], 5, 0, 0.5)).toHaveLength(2);
  });
  it('drops crumbs and dots', () => {
    expect(eraseAt([straight(0, 0.8)], 0.4, 3, 0.3)).toEqual([]);
    expect(eraseAt([{ ...penStyle('ink'), pts: [{ x: 1, y: 1, p: 0.5, t: 0 }] }], 1.2, 1, 0.4)).toEqual([]);
  });
});

describe('Ribbon', () => {
  it('passes through the points, tapers and measures itself', () => {
    const s = straight(), r = new Ribbon().build('pen', s.pts), at = (i: number, k: number) => r.data[i * STRIDE + k]!;
    expect(r.length).toBeCloseTo(pathLength(s.pts), 3);
    const mid = Math.floor(r.n / 2);
    expect(at(0, 2)).toBeLessThan(at(mid, 2));
    expect(at(r.n - 1, 2)).toBeLessThan(at(mid, 2));
    expect(r.bounds.x0).toBeLessThanOrEqual(0);
    expect(r.bounds.x1).toBeGreaterThanOrEqual(6);
  });
  it('is finite for degenerate input', () => {
    const p = { x: 1, y: 1, p: 0.5, t: 0 };
    for (const pts of [[], [p], [p, p], [p, p, p], [p, { ...p, x: 1.0001 }]]) {
      const r = new Ribbon().build('pen', pts);
      for (let i = 0; i < r.n * STRIDE; i++) expect(Number.isFinite(r.data[i]!)).toBe(true);
    }
  });
  it('keeps the untouched part of a cut stroke where it was', () => {
    const s = straight(), cut = eraseAt([s], 5.5, 3, 0.3)![0]!;
    const a = new Ribbon().build('pen', s.pts), b = new Ribbon().build('pen', cut.pts);
    const width = (r: Ribbon) => { for (let i = 0; i < r.n; i++) if (Math.abs(r.data[i * STRIDE]! - 2) < 0.01) return r.data[i * STRIDE + 2]!; return NaN; };
    expect(width(b)).toBeCloseTo(width(a), 3);
  });
});
