import { describe, expect, it } from 'vitest';
import { Governor } from '../src/core/quality';

/** A display that asks for a picture every `cap` seconds, and a picture that takes `cost` at full quality. */
function watch(g: Governor, seconds: number, frame: () => number) { for (let t = 0; t < seconds;) { const dt = frame(); g.frame(dt); t += dt; } }
const governor = (cap: number) => { let changes = 0; const g = new Governor(() => { changes++; }, (done) => done(cap)); return { g, changes: () => changes }; };

describe('Governor', () => {
  it('leaves a picture alone that keeps up, at 60 and at 120 a second', () => {
    for (const cap of [1 / 60, 1 / 120]) { const { g, changes } = governor(cap); watch(g, 30, () => cap); expect([g.quality, changes()]).toEqual([2, 0]); }
  });
  it('steps down one at a time while pictures come late, and stops at the plainest', () => {
    const { g } = governor(1 / 60), seen: number[] = [];
    for (let i = 0; i < 8; i++) { watch(g, 3.1, () => 1 / 30); seen.push(g.quality); }
    expect(seen.slice(0, 2)).toEqual([1, 0]); expect(seen.at(-1)).toBe(0);
  });
  it('notices very slow pictures too', () => { const { g } = governor(1 / 60); watch(g, 30, () => 0.1); expect(g.quality).toBeLessThan(2); });
  it('costs no beauty in low power mode', () => { const { g, changes } = governor(1 / 30); watch(g, 60, () => 1 / 30); expect([g.quality, changes()]).toEqual([2, 0]); });
  it('still steps down when it is slow even for low power mode', () => { const { g } = governor(1 / 30); watch(g, 20, () => 1 / 15); expect(g.quality).toBeLessThan(2); });
  it('aims for 60 again when low power mode ends', () => {
    let cap = 1 / 30;
    const g = new Governor(() => {}, (done) => done(cap));
    watch(g, 10, () => cap);
    cap = 1 / 60;
    watch(g, 2, () => cap);
    expect(g.quality).toBe(2);
    watch(g, 5, () => 1 / 30);
    expect(g.quality).toBeLessThan(2);
  });
  it('forgives a hitch', () => { let i = 0; const { g } = governor(1 / 60); watch(g, 20, () => (i++ % 50 ? 1 / 60 : 0.1)); expect(g.quality).toBe(2); });
});
