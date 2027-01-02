import { describe, expect, it } from 'vitest';
import { makeFrame } from '../src/core/frame';
import { atHour, newHour } from '../src/world/light';
import { Heavens, KINDS, MORNING } from '../src/world/weather';

const frame = () => Object.assign(makeFrame(), { resX: 1180, resY: 820, ppt: 30, revealR: 1e6 });
const run = (h: Heavens, f: ReturnType<typeof frame>, s: number) => { for (let i = 0; i < s * 60; i++) h.update(f); };
const at = (b: { x: number; y: number }) => [590 * (1 + b.x), 410 * (1 + b.y)] as const;

describe('the sky one can reach', () => {
  it('has no seam in any colour, all the way round', () => {
    const a = newHour(), b = newHour();
    for (let h = 0; h < 24; h += 0.01) {
      atHour(h, a); atHour((h + 0.01) % 24, b);
      for (const k of ['tint', 'top', 'mid', 'low', 'light', 'air'] as const) for (const i of [0, 1, 2]) expect(Math.abs(a[k][i]! - b[k][i]!)).toBeLessThan(0.01);
      expect(Math.abs(a.night - b.night)).toBeLessThan(0.01);
    }
  });
  it('is led by the sun, then by the moon, round to the next morning, and stays where one lets go', () => {
    const f = frame(), h = new Heavens(), hours: number[] = [];
    run(h, f, 0.1);
    for (const [body, x] of [['sun', 1090], ['moon', 1090], ['sun', 590]] as const) {
      const [px, py] = at(h[body]);
      expect(h.hit(f, px + 30, py)).toBe('sun');
      for (let q = px; Math.abs(q - x) > 8; q += Math.sign(x - q) * 8) { h.lead(f, q, py); run(h, f, 1 / 60); }
      h.lead(f, x, py); h.let(); run(h, f, 2); hours.push(h.now.hour);
      const was = h.now.hour; run(h, f, 20); expect(h.now.hour).toBeCloseTo(was, 2);
    }
    expect(hours[0]).toBeGreaterThan(20); expect(hours[1]).toBeGreaterThan(5.5); expect(hours[1]).toBeLessThan(7); expect(hours[2]).toBeCloseTo(12.8, 1);
  });
  it('always leaves one of the two above the land', () => {
    const f = frame();
    for (let hour = 0; hour < 24; hour += 0.1) { const h = new Heavens({ ...MORNING, hour }); h.let(); run(h, f, 2); expect(Math.min(h.sun.y, h.moon.y), `${hour}`).toBeLessThan(h.skyline * 2 - 1 - 0.02); }
  });
  it('changes the weather when a cloud is touched, in two to four seconds', () => {
    const f = frame(), h = new Heavens(), seen: string[] = [];
    run(h, f, 0.1);
    for (let i = 0; i < 5; i++) {
      const c = h.clouds.find((q) => q.k > 0.7 && Math.abs(q.x) < 0.8 && Math.hypot((q.x - h.sun.x) * 590, (q.y - h.sun.y) * 410) > 90)!, before = { ...h.now };
      expect(h.hit(f, ...at(c))).toBe('cloud'); h.stir(); run(h, f, 1 / 60);
      for (const k of ['cloud', 'rain', 'snow', 'wind'] as const) expect(Math.abs(h.now[k] - before[k])).toBeLessThan(0.02);
      run(h, f, 4); seen.push(h.weather);
      expect(h.now.rain).toBeCloseTo(h.weather === 'rain' ? 0.85 : 0, 1); expect(h.now.snow).toBeCloseTo(h.weather === 'snow' ? 0.85 : 0, 1);
    }
    expect(seen).toEqual([...KINDS.slice(1), 'clear']);
  });
  it('lets the sun tug at its way in turn with the clouds, until it has been led', () => {
    const f = frame(), h = new Heavens(), x = () => { let a = 1, b = -1; for (let i = 0; i < 18 * 60; i++) { h.update(f); a = Math.min(a, h.sun.x); b = Math.max(b, h.sun.x); } return b - a; };
    const all = Heavens as unknown as { known: boolean; moved: boolean }; all.known = all.moved = false;
    expect(x()).toBeGreaterThan(0.02); expect(h.now.hour).toBe(MORNING.hour);
    h.lead(f, ...at(h.sun)); h.let(); run(h, f, 2); expect(x()).toBeLessThan(1e-4);
  });
  it('comes back as it was left', () => { const h = new Heavens({ hour: 22, cloud: 0.85, rain: 0, snow: 0.85, wind: 0.14 }); expect(h.weather).toBe('snow'); expect(h.lies).toBeGreaterThan(0.5); expect(h.night).toBe(1); });
});
