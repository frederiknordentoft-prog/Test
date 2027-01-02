import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Drawing, Stroke } from '../src/core/types';
import { readFace, type Face } from '../src/rig/face';

type P = [number, number];
const line = (pts: P[], tool: Stroke['tool'] = 'pen'): Stroke => ({ tool, ink: 'ink', pigment: tool === 'wash' ? 'coral' : null, pts: pts.map(([x, y], i) => ({ x, y, p: 0.5, t: i * 10 })) });
const ring = (x: number, y: number, rx: number, ry = rx, a = 0, b = 6.4) => line(Array.from({ length: 30 }, (_, i): P => [x + Math.cos(a + ((b - a) * i) / 29) * rx, y + Math.sin(a + ((b - a) * i) / 29) * ry]));
const blot = (x: number, y: number, r: number) => line(Array.from({ length: 40 }, (_, i): P => [x + Math.cos(i * 0.8) * r * (1 - i / 42), y + Math.sin(i * 0.8) * r * (1 - i / 42)]));
const dot = (x: number, y: number) => line([[x, y]]);
const smile = (x = 8, y = 8) => ring(x, y, 2, 1, 0.3, 2.8);
const sane = (f: Face) => {
  const ns = [...Object.values(f.box), ...f.eyes.flatMap((e) => [e.x, e.y, e.rx, e.ry, e.pupil.x, e.pupil.y, e.pupil.r]), ...(f.mouth ? Object.values(f.mouth) : [])];
  expect(ns.every(Number.isFinite)).toBe(true);
  for (const e of f.eyes) { expect(Math.min(e.rx, e.ry, e.pupil.r)).toBeGreaterThan(0); expect(e.of.length).toBeGreaterThan(0); }
  expect(new Set(f.eyes.flatMap((e) => e.of)).size).toBe(f.eyes.flatMap((e) => e.of).length);
  expect(f.eyes.length).toBeLessThanOrEqual(8);
};
/** Where the eyes ought to be, from the left. */
const sees = (strokes: Stroke[], at: P[]) => { const f = readFace(strokes); sane(f); expect(f.eyes.map((e): P => [Math.round(e.x), Math.round(e.y)]).sort((a, b) => a[0] - b[0])).toEqual(at); return f; };

describe('the face Viskeren gets', () => {
  it('finds rings with a pupil, and the pupil in them', () => {
    const f = sees([ring(6, 5, 1), blot(6.2, 5.2, 0.35), ring(10, 5, 1), blot(9.8, 5.2, 0.35), smile()], [[6, 5], [10, 5]]);
    expect(f.eyes.every((e) => e.hollow && e.of.length === 2 && e.pupil.r < 0.6 * e.rx)).toBe(true);
    expect(f.mouth!.y).toBeGreaterThan(7.5);
  });
  it('finds empty rings, filled ones and dots', () => {
    sees([ring(6, 5, 1), ring(10, 5, 1), smile()], [[6, 5], [10, 5]]);
    expect(sees([blot(6, 5, 0.7), blot(10, 5, 0.7), smile()], [[6, 5], [10, 5]]).eyes[0]!.hollow).toBe(false);
    sees([dot(6, 5), dot(10, 5), smile()], [[6, 5], [10, 5]]);
    sees([dot(6, 5)], [[6, 5]]);
    // Nothing but eyes, small or huge.
    for (const r of [0.9, 2.3]) expect(sees([ring(5, 5, r), dot(5, 5), ring(10, 5, r), dot(10, 5)], [[5, 5], [10, 5]]).eyes.every((e) => e.rx > 0.8)).toBe(true);
  });
  it('does not take the outline, a nose, nostrils, cheeks or ears for eyes', () => {
    sees([ring(8, 6, 4.4, 5.4), ring(6, 5, 0.8), dot(6, 5), ring(10, 5, 0.8), dot(10, 5), dot(7.6, 7), dot(8.4, 7), smile(8, 9)], [[6, 5], [10, 5]]);
    sees([dot(6, 4), dot(10, 4), ring(4.6, 7, 0.8), ring(11.4, 7, 0.8), smile(8, 8)], [[6, 4], [10, 4]]);
  });
  it('sees through glasses, and finds one eye or three', () => {
    sees([ring(6, 5, 1.5), ring(6, 5, 0.7), dot(6, 5), ring(10, 5, 1.5), ring(10, 5, 0.7), dot(10, 5), line([[7.5, 5], [8.5, 5]])], [[6, 5], [10, 5]]);
    sees([ring(8, 4, 1.4), blot(8, 4, 0.5), smile()], [[8, 4]]);
    sees([ring(5, 5, 0.9), ring(8, 4, 0.9), ring(11, 5, 0.9), smile()], [[5, 5], [8, 4], [11, 5]]);
  });
  it('finds one giant eye over a small smile, and square ones', () => {
    for (const [r, w] of [[1.4, 1.8], [1.8, 1.5], [2.6, 1]] as const) { const f = sees([ring(8, 5, r), blot(8, 5, 0.5), ring(8, 8.6, w, 0.8, 0.3, 2.8)], [[8, 5]]); expect(f.eyes[0]!.rx).toBeGreaterThan(r); expect(f.eyes[0]!.of).toEqual([0, 1]); expect(f.mouth).not.toBeNull(); }
    const box = (x: number) => line([[x - 1, 4], [x + 1, 4], [x + 1, 6], [x - 1, 6], [x - 1, 4]]);
    expect(sees([box(6), blot(6, 5, 0.3), box(10), blot(10, 5, 0.3), smile()], [[6, 5], [10, 5]]).eyes.every((e) => e.hollow && e.rx > 1)).toBe(true);
    // A small head with two eyes in it is still a head.
    sees([ring(8, 6, 2.6), dot(7.2, 5.4), dot(8.8, 5.4), line([[7.4, 7], [8.6, 7]])], [[7, 5], [9, 5]]);
  });
  it('takes two crosses or two arcs for eyes', () => {
    const cross = (x: number) => [line([[x - 0.6, 4.4], [x + 0.6, 5.6]]), line([[x + 0.6, 4.4], [x - 0.6, 5.6]])];
    expect(sees([...cross(6), ...cross(10), smile()], [[6, 5], [10, 5]]).eyes.map((e) => e.of)).toEqual([[0, 1], [2, 3]]);
    sees([ring(6, 5, 0.8, 0.5, 0.1, 3), ring(10, 5, 0.8, 0.5, 0.1, 3), smile()], [[6, 5], [10, 5]]);
    sees([ring(8, 6, 4.4, 5.4), ...cross(6), ...cross(10), line([[8, 5.5], [7.7, 7]]), smile()], [[6, 5], [10, 5]]);
    const arc = (x: number, y: number) => ring(x, y, 0.8, 0.4, 3.3, 6.1);
    expect(sees([arc(6, 3), arc(10, 3), arc(6, 5), arc(10, 5), smile()], [[6, 5], [10, 5]]).eyes.map((e) => e.of)).toEqual([[2], [3]]);
    // A nose over a smile is a nose.
    expect(readFace([line([[8, 4], [7.6, 6.4], [8.4, 6.6]]), smile()]).eyes).toEqual([]);
  });
  it('takes the colour of an eye along with it, but not the colour of a cheek', () => {
    const iris = line([[5.6, 4.8], [6.4, 5.2], [5.7, 5.3]], 'wash'), cheek = line([[3, 8], [5, 8]], 'wash');
    expect(sees([iris, cheek, ring(6, 5, 1), ring(10, 5, 1)], [[6, 5], [10, 5]]).eyes.find((e) => e.x < 8)!.of).toEqual([0, 2]);
  });
  it('lets a line, a zigzag and letters blink as a whole', () => {
    for (const s of [line([[3, 3], [13, 9]]), line(Array.from({ length: 9 }, (_, i): P => [3 + i, i % 2 ? 3 : 8]))]) { const f = readFace([s]); sane(f); expect(f.eyes).toEqual([]); }
  });
  it('never fails, whatever was drawn', () => {
    for (const s of [[], [line([])], [line([[NaN, 3], [4, 4]])], [line([[NaN, NaN]])], [line([[5, 5], [5, 5], [5, 5]])]]) sane(readFace(s));
    for (const f of readdirSync('fixtures/golden')) if (f !== 'expected.json') sane(readFace((JSON.parse(readFileSync(`fixtures/golden/${f}`, 'utf8')) as Drawing).strokes));
  });
});
