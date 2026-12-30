import { expect, test } from 'vitest';
import { Gestures, type OnScreen } from '../src/sim/gesture';

const creature: OnScreen = { x: 500, y: 600, halfW: 40, height: 100, airborne: false };
const start = () => { const g = new Gestures(); g.read(0, creature); return g; };
/** Drags in 8 ms samples. */
const drag = (g: Gestures, id: number, a: [number, number], b: [number, number], t0: number, ms: number) => {
  for (let t = 8; t <= ms; t += 8) g.move(id, a[0] + ((b[0] - a[0]) * t) / ms, a[1] + ((b[1] - a[1]) * t) / ms, t0 + t);
};

test('a finger ahead walks, faster further away, either way', () => {
  const g = start();
  g.down(1, 600, 500, 10);
  const near = g.read(20, creature).move;
  g.move(1, 700, 500, 30);
  const far = g.read(40, creature).move;
  expect(near).toBeGreaterThan(0.2);
  expect(far).toBeGreaterThan(near);
  g.move(1, 100, 500, 50);
  expect(g.read(60, creature)).toMatchObject({ move: -1, hold: true, jump: false });
  g.up(1, 70);
  expect(g.read(80, creature)).toMatchObject({ move: 0, hold: false });
});

test('right above the creature is quiet', () => {
  const g = start();
  g.down(1, 512, 300, 10);
  expect(g.read(20, creature).move).toBe(0);
});

test('a flick out of a hold jumps once and keeps walking', () => {
  const g = start();
  g.down(1, 800, 500, 10);
  g.read(300, creature);
  drag(g, 1, [800, 500], [810, 420], 300, 80);
  const i = g.read(384, creature);
  expect(i.jump).toBe(true);
  expect(i.move).toBe(1);
  expect(g.read(400, creature).jump).toBe(false);
  drag(g, 1, [810, 420], [815, 380], 400, 60);
  expect(g.read(470, creature).jump).toBe(false);
  g.move(1, 815, 382, 700);
  drag(g, 1, [815, 382], [815, 320], 700, 64);
  expect(g.read(770, creature).jump).toBe(true);
});

test('a free flick throws in its direction until the creature lands', () => {
  const g = start(), air = { ...creature, airborne: true };
  g.down(1, 700, 500, 10);
  drag(g, 1, [700, 500], [760, 400], 10, 64);
  g.up(1, 80);
  expect(g.read(84, creature)).toMatchObject({ jump: true, hold: false });
  expect(g.read(100, air).move).toBeGreaterThan(0.5);
  expect(g.read(900, air).move).toBeGreaterThan(0.5);
  expect(g.read(1000, creature).move).toBe(0);
});

test('slow movement upwards is not a flick', () => {
  const g = start();
  g.down(1, 800, 500, 0);
  drag(g, 1, [800, 500], [800, 400], 0, 900);
  expect(g.read(910, creature).jump).toBe(false);
});

test('a second finger jumps while the first keeps steering', () => {
  const g = start();
  g.down(1, 800, 500, 10);
  g.down(2, 200, 300, 200);
  expect(g.read(210, creature)).toMatchObject({ move: 1, jump: true, hold: true });
  g.up(2, 260);
  expect(g.read(270, creature)).toMatchObject({ move: 1, jump: false });
});

test('tap and long press on the creature are told apart, and neither walks', () => {
  const g = start();
  g.down(1, 520, 550, 10);
  expect(g.read(50, creature).move).toBe(0);
  g.up(1, 120);
  expect(g.poll()).toBe('tap');
  g.down(1, 540, 550, 1000);
  g.read(1400, creature);
  expect(g.poll()).toBeUndefined();
  g.read(1501, creature);
  g.read(1600, creature);
  expect(g.poll()).toBe('hold');
  g.up(1, 1700);
  expect(g.poll()).toBeUndefined();
  g.down(1, 900, 550, 2000);
  g.up(1, 2050);
  expect(g.poll()).toBeUndefined();
});

test('a creature on its way goes all the way to the finger, and rests there', () => {
  const g = start(), at = { ...creature };
  g.down(1, 700, 500, 10);
  let t = 20;
  for (; t < 6000; t += 16) at.x += g.read(t, at).move * 3;
  expect(Math.abs(at.x - 700)).toBeLessThan(15);
  expect(g.read(t, at).move).toBe(0);
  // A trembling finger does not set it off again.
  g.move(1, 720, 500, t);
  expect(g.read(t + 16, at).move).toBe(0);
});
