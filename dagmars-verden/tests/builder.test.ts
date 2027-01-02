import { expect, it } from 'vitest';
import { LayerBuilder } from '../src/world/builder';

it('knows how deep and how wide everything lies that has depths of its own, so that it may be left out of the picture', () => {
  const l = new LayerBuilder(), par = (_x: number, y: number) => 0.5 + y / 20;
  l.sheet([[2, 0], [6, 0], [6, 2], [2, 2]], { paint: '#808080' });
  l.par = par; l.sheet([[100, 0], [120, 0], [120, 8], [100, 8]], { paint: '#808080', fill: 1 }); l.par = null;
  const { verts, idx, solid, blend } = l.bake(), deep = [...solid, ...blend].filter((r) => r.p0 <= r.p1);
  expect(deep.length).toBeGreaterThan(2); expect(deep.every((r) => r.x0 > 90)).toBe(true); expect([...solid, ...blend].some((r) => r.p0 > r.p1 && r.x1 < 10)).toBe(true);
  for (const r of deep) for (let i = r.first; i < r.first + r.count; i++) {
    const x = verts[idx[i]! * 12]!, p = Math.min(1, par(x, verts[idx[i]! * 12 + 1]!));
    expect(x).toBeGreaterThanOrEqual(r.x0); expect(x).toBeLessThanOrEqual(r.x1); expect(p).toBeGreaterThan(r.p0 - 1e-3); expect(p).toBeLessThan(r.p1 + 1e-3);
  }
});
