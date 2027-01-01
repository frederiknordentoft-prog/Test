import { expect, test } from 'vitest';
import type { AudioApi, Voice } from '../src/audio/api';
import { makeFrame } from '../src/core/frame';
import { Animator } from '../src/creature/animator';
import { Awakening } from '../src/creature/awaken';
import type { CreatureView } from '../src/creature/view';
import { derivePersonality } from '../src/creature/personality';
import { STRIDE } from '../src/creature/skeleton';
import { Wander } from '../src/creature/wander';
import { createBody, stepBody } from '../src/sim/body';
import type { PageDef } from '../src/sim/page';
import { GOLDEN, living } from './golden';

const DT = 1 / 60;
const PAGE: PageDef = {
  id: 'shore', width: 400, ground: [[0, 0], [400, 0]], ceilings: [], ledges: [], zones: [], spawn: { x: 90, y: 0 }, goal: { x: 390, y: 0 }, exitX: 399,
  obstacle: { rect: { x0: 0, y0: 0, x1: 1, y1: 1 }, measure: null }, checkpoints: [{ x: 96, y: 0 }], tag: () => 'over',
};

function scene(name: string) {
  const l = living(name), p = derivePersonality(l.rig, l.a, l.drawing), animator = new Animator(l.rig, l.a, p), body = createBody(l.rig, l.a, 90, 0), heard: { what: string; at: number }[] = [];
  const view = { puff: () => {} } as unknown as CreatureView, voice = {} as Voice, f = Object.assign(makeFrame(), { resX: 1180, resY: 820, ppt: 37, camX: 90, camY: -5 });
  const note = (what: string) => heard.push({ what, at: wake.t });
  const audio = { play: note, footstep: () => note('step'), speak: (_: Voice, what: string) => note(what) } as unknown as AudioApi;
  const wake: Awakening = new Awakening({ animator, view, voice, dispose: () => {} }, body, () => 0, { ox: 0, oy: 0, ppt: 46, w: 1180, h: 820 }, audio, { page: PAGE });
  return { l, animator, view, body, heard, wake, step: () => { stepBody(body, wake.input, PAGE); animator.tick(); wake.update(DT, f); } };
}

test('begins exactly where it was drawn', () => {
  for (const name of GOLDEN) {
    const { l, animator, step } = scene(name), { pos } = l.rig.mesh;
    step();
    let off = 0;
    for (let v = 0; v < animator.count; v++) {
      const x = (animator.verts[v * STRIDE]! - 90) * 37 + 590, y = (animator.verts[v * STRIDE + 1]! + 5) * 37 + 410;
      off = Math.max(off, Math.hypot(x - pos[2 * v]! * 46, y - pos[2 * v + 1]! * 46));
    }
    expect(off, name).toBeLessThan(0.2);
  }
});

test('is heard in the right order, one step per leg', () => {
  const { animator, heard, wake, step } = scene('cat');
  while (!wake.done) step();
  expect(animator.place, 'it knows where it woke').toBe(PAGE);
  const table = [['breath', 0.35], ['blink', 0.85], ['blink', 1], ['peel', 1.07], ['shake', 1.5], ['wake', 2]] as const, cues = heard.filter((h) => h.what !== 'step');
  expect(cues.map((h) => h.what)).toEqual(table.map(([what]) => what));
  cues.forEach((h, i) => expect(Math.abs(h.at - table[i]![1])).toBeLessThan(0.05));
  expect(heard.filter((h) => h.what === 'step' && h.at < 2).length).toBe(4);
});

test('nobody jerks on the way, and everybody ends up in their own body', () => {
  const bad: string[] = [];
  for (const name of GOLDEN) {
    const { animator, body, wake, step } = scene(name);
    let worst = 0, when = 0;
    step();
    let last = animator.verts.slice();
    for (let i = 0; i < 150; i++) {
      step();
      for (let v = 0; v < animator.verts.length; v += STRIDE) {
        const d = Math.hypot(animator.verts[v]! - last[v]!, animator.verts[v + 1]! - last[v + 1]!);
        if (!(d <= worst)) { worst = d; when = wake.t; }
      }
      last = animator.verts.slice();
    }
    if (!(worst < 1.6)) bad.push(`${name} moves ${worst.toFixed(2)} at ${when.toFixed(2)}`);
    if (!wake.done || Math.abs(body.x - 90) > 3) bad.push(`${name} is not where it should be`);
  }
  expect(bad).toEqual([]);
});

test('can be skipped at any time', () => {
  for (const at of [0, 40, 80, 100]) {
    const { view, heard, wake, step } = scene('bird');
    for (let i = 0; i <= at; i++) step();
    wake.skip();
    for (let i = 0; i < 20; i++) step();
    expect(wake).toMatchObject({ done: true, closeSheet: true, camera: 1, layer: 'world' });
    expect(view).toMatchObject({ awake: true, paper: 1, sweep: 1, volume: 1, shadow: 1 });
    expect(heard.filter((h) => h.what === 'wake').length).toBe(1);
  }
});

test('those who live on a page stay on their stretch and do walk', () => {
  const { l, body } = scene('cat'), wander = new Wander(derivePersonality(l.rig, l.a, l.drawing), 86, 96);
  let low = body.x, high = body.x;
  for (let i = 0; i < 7200; i++) { stepBody(body, wander.step(body), PAGE); low = Math.min(low, body.x); high = Math.max(high, body.x); }
  expect(low).toBeGreaterThan(85);
  expect(high).toBeLessThan(97);
  expect(high - low).toBeGreaterThan(3);
});
