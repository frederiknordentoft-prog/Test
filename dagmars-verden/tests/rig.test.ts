import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { rng } from '../src/core/rng';
import { SHEET_H, SHEET_W, type Drawing, type Rig, type Stroke } from '../src/core/types';
import { MAX_BONES, buildRig } from '../src/rig/build';

type Expected = { loco: string[]; legs: [number, number]; wings: [number, number]; eyes?: [number, number]; arms?: [number, number]; tails?: [number, number]; facing?: number };
const dir = new URL('../fixtures/golden/', import.meta.url);
const expected = JSON.parse(readFileSync(new URL('expected.json', dir), 'utf8')) as Record<string, Expected>;
const names = readdirSync(dir).map((f) => f.replace('.json', '')).filter((n) => n !== 'expected').sort();
const golden = names.map((name) => ({ name, d: JSON.parse(readFileSync(new URL(`${name}.json`, dir), 'utf8')) as Drawing }));
const count = (r: Rig, kind: string) => r.limbs.filter((l) => l.kind === kind).length;
const within = (n: number, r?: [number, number]) => !r || (n >= r[0] && n <= r[1]);

const drawing = (strokes: Stroke[]): Drawing => ({ id: 'x', bookId: 'b', createdAt: '', pageId: 'shore', strokes, version: 1 });

/** Everything a consumer relies on without checking. */
function sound(r: Rig): string[] {
  const bad: string[] = [], { pos, uv, idx, boneIdx, boneW } = r.mesh, n = pos.length / 2;
  const say = (ok: boolean, what: string) => { if (!ok) bad.push(what); };
  const finite = (v: unknown): boolean => (typeof v === 'number' ? Number.isFinite(v) : ArrayBuffer.isView(v) ? (v as Float32Array).every(Number.isFinite) : v === null || typeof v !== 'object' || Object.values(v).every(finite));
  say(finite(r), 'not finite');
  say(['legs', 'roll', 'slither', 'hop'].includes(r.locomotion), 'locomotion');
  say(r.bones.length > 0 && r.bones.length <= MAX_BONES, 'bone count');
  say(r.bones.every((b, k) => b.id === k && b.parent < k && (k === 0) === (b.parent === -1)), 'bone order');
  say(r.limbs.every((l) => l.bones.length > 0 && l.bones.every((b) => b > 0 && b < r.bones.length) && l.length > 0 && l.area >= 0), 'limbs');
  say(n >= 3 && n < 1500 && idx.length >= 3 && idx.every((i) => i < n), 'mesh size');
  say(uv.length === 2 * n && boneIdx.length === 4 * n && boneW.length === 4 * n, 'attribute size');
  say(boneIdx.every((b) => b < r.bones.length), 'bone index');
  for (let v = 0; v < n; v++) { const s = boneW[4 * v]! + boneW[4 * v + 1]! + boneW[4 * v + 2]! + boneW[4 * v + 3]!; if (Math.abs(s - 1) > 1e-4) { bad.push('weights'); break; } }
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t]! * 2, idx[t + 1]! * 2, idx[t + 2]! * 2];
    if ((pos[b]! - pos[a]!) * (pos[c + 1]! - pos[a + 1]!) - (pos[b + 1]! - pos[a + 1]!) * (pos[c]! - pos[a]!) <= 0) { bad.push('flipped triangle'); break; }
  }
  say(r.contacts.length > 0 && r.contacts.every((c, k) => !k || c >= r.contacts[k - 1]!), 'contacts');
  say(r.contacts[0]! <= 1e-4 && r.contacts[r.contacts.length - 1]! >= -1e-4, 'does not stand over its feet');
  say(r.origin.x >= 0 && r.origin.x <= SHEET_W && r.origin.y >= 0 && r.origin.y <= SHEET_H, 'origin');
  say(r.bounds.w > 0 && r.bounds.h > 0 && r.area > 0 && r.sdf.data.length === r.sdf.w * r.sdf.h, 'extent');
  return bad;
}

/** Share of visible ink pixels that the mesh covers. */
function coverage(r: Rig): number {
  const { pos, idx } = r.mesh, { w, h, data } = r.sdf, hit = new Uint8Array(w * h), k = w / SHEET_W;
  for (let t = 0; t < idx.length; t += 3) {
    const [ax, ay, bx, by, cx, cy] = [0, 1, 2].flatMap((q) => [pos[2 * idx[t + q]!]! * k - 0.5, pos[2 * idx[t + q]! + 1]! * k - 0.5]) as [number, number, number, number, number, number];
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(h - 1, Math.max(ay, by, cy)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(w - 1, Math.max(ax, bx, cx)); x++)
      if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) >= -1e-3 && (cx - bx) * (y - by) - (cy - by) * (x - bx) >= -1e-3 && (ax - cx) * (y - cy) - (ay - cy) * (x - cx) >= -1e-3) hit[y * w + x] = 1;
  }
  let all = 0, got = 0;
  for (let i = 0; i < data.length; i++) if (data[i]! > 0) { all++; got += hit[i]!; }
  return got / all;
}

describe('golden drawings', () => {
  const rigs = golden.map(({ name, d }) => ({ name, d, r: buildRig(d), e: expected[name]! }));

  it('has at least 36 drawings, each with an expectation', () => { expect(names.length).toBeGreaterThanOrEqual(36); expect(rigs.every((g) => g.e)).toBe(true); });

  it.each(rigs)('$name gives a sound creature', ({ r }) => { expect(sound(r)).toEqual([]); expect(coverage(r)).toBeGreaterThan(0.985); });

  it('reads what the child meant in at least 95 %', () => {
    const wrong = rigs.filter(({ r, e }) => !(e.loco.includes(r.locomotion) && within(count(r, 'leg'), e.legs) && within(count(r, 'wing'), e.wings)))
      .map(({ name, r }) => `${name}: ${r.locomotion}, ${count(r, 'leg')} legs, ${count(r, 'wing')} wings`);
    expect(wrong.length, wrong.join('; ')).toBeLessThanOrEqual(Math.floor(0.05 * rigs.length));
  });
  it('finds eyes, arms, tails and the way it faces in at least 90 %', () => {
    const wrong = rigs.filter(({ r, e }) => !(within(r.eyes.length, e.eyes) && within(count(r, 'arm'), e.arms) && within(count(r, 'tail') ? 1 : 0, e.tails) && (!e.facing || e.facing === r.facing))).map(({ name, r }) => `${name}: ${r.eyes.length} eyes, facing ${r.facing}`);
    expect(wrong.length, wrong.join('; ')).toBeLessThanOrEqual(Math.floor(0.1 * rigs.length));
  });

  it('is bit-identical twice', () => {
    for (const { d, r } of rigs) {
      const again = buildRig(JSON.parse(JSON.stringify(d)) as Drawing);
      expect(again).toEqual(r);
    }
  });

  it('keeps legs independent: bending one never moves the foot of another', () => {
    for (const { name, r } of rigs) {
      const legs = r.limbs.filter((l) => l.kind === 'leg');
      for (const l of legs) {
        const own = new Set(l.bones);
        let near = -1, best = Infinity;
        for (let v = 0; v < r.mesh.pos.length / 2; v++) { const d = Math.hypot(r.mesh.pos[2 * v]! - l.tip.x, r.mesh.pos[2 * v + 1]! - l.tip.y); if (d < best) { best = d; near = v; } }
        let mine = 0;
        for (let k = 0; k < 4; k++) if (own.has(r.mesh.boneIdx[4 * near + k]!)) mine += r.mesh.boneW[4 * near + k]!;
        expect(mine, `${name} foot at ${l.tip.x.toFixed(1)},${l.tip.y.toFixed(1)}`).toBeGreaterThan(0.75);
      }
    }
  });

  it('is fast', () => {
    // The plan's own limits: 150 ms as a rule, 250 ms for 95 in 100. Best of three: other work on the machine should not decide this.
    const once = (d: Drawing) => { const t = performance.now(); buildRig(d); return performance.now() - t; };
    const ms = golden.map(({ d }) => Math.min(once(d), once(d), once(d))).sort((a, b) => a - b);
    console.log(`buildRig median ${ms[ms.length >> 1]!.toFixed(1)} ms, worst ${ms[ms.length - 1]!.toFixed(1)} ms`);
    expect(ms[ms.length >> 1]).toBeLessThan(150);
    expect(ms[Math.floor(ms.length * 0.95)]).toBeLessThan(250);
  });
});

describe('anything at all comes alive', () => {
  it('nothing, a point, junk numbers', () => {
    const p = (x: number, y: number, v = 0.5) => ({ x, y, p: v, t: 0 });
    const pen = (...pts: ReturnType<typeof p>[]): Stroke => ({ tool: 'pen', ink: 'ink', pigment: null, pts });
    const cases = [
      drawing([]), drawing([pen()]), drawing([pen(p(8, 6))]), drawing([pen(p(8, 6), p(8, 6), p(8, 6))]), drawing([pen(p(-5, -5))]), drawing([pen(p(0, 0), p(16, 12))]),
      drawing([pen(p(NaN, 3), p(4, Infinity))]), drawing([pen(p(1e9, -1e9), p(-1e9, 1e9), p(3, 3, 1e6))]), drawing([pen(p(0, 0), p(16, 0), p(16, 12), p(0, 12), p(0, 0))]),
      drawing([{ tool: 'wash', ink: 'ink', pigment: 'coral', pts: [p(3, 3), p(9, 9)] }]),
    ];
    for (const d of cases) expect(sound(buildRig(d))).toEqual([]);
  });

  it('300 random stroke sets', () => {
    const r = rng(20250);
    for (let n = 0; n < 300; n++) {
      const strokes: Stroke[] = [], total = Math.floor(r() ** 2 * 26), spread = 0.4 + r() * 9, ox = r() * 18 - 1, oy = r() * 14 - 1;
      for (let s = 0; s < total; s++) {
        let x = ox + (r() - 0.5) * spread, y = oy + (r() - 0.5) * spread, a = r() * 6.28;
        const bend = (r() - 0.5) * 0.8, step = 0.02 + r() * 0.5, pts = [];
        for (let k = Math.floor(r() * 60) + (r() < 0.95 ? 1 : 0); k > 0; k--) { pts.push({ x, y, p: r(), t: k }); a += bend * r(); x += Math.cos(a) * step; y += Math.sin(a) * step; }
        strokes.push({ tool: r() < 0.88 ? 'pen' : 'wash', ink: r() < 0.7 ? 'ink' : 'feather', pigment: null, pts });
      }
      const rig = buildRig(drawing(strokes));
      expect(sound(rig), `set ${n}`).toEqual([]);
      expect(coverage(rig), `set ${n}`).toBeGreaterThan(0.95);
    }
  });
});
