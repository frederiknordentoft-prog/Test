import { mkdirSync, writeFileSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import { playPage } from '../src/sim/bot';
import { CAST } from './cast';
import { chased, masher, without, type Chased } from './chase-run';
import { body, kind } from './forest';
import { GOLDEN } from './golden';
import { playHuman } from './human';

/** How it went for the one who was led when the hand came after it. */
const SECONDS = 150, SEEDS = [1, 2, 3, 4, 5, 6];
const runs = new Map<string, Chased>();
const go = (name: string, less: number, by: 'bot' | 'finger' | 'masher', seed = 1) => {
  const key = `${name}/${less}/${by}/${seed}`;
  let c = runs.get(key);
  if (!c) runs.set(key, (c = chased(without(body(name), less), by === 'masher' ? masher(seed, SECONDS) : (p, r, a) => (by === 'bot' ? playPage(p, r, a, { seconds: SECONDS, seed }) : playHuman(p, r, a, seed, SECONDS)))));
  return c;
};
const home = (names: readonly string[], less: number) => names.filter((n) => go(n, less, 'bot').solved);

describe('the hand', () => {
  beforeAll(() => {
    const cell = (c: Chased) => (c.solved ? `**${c.run.solution}** ${c.seconds.toFixed(0)} s${c.rubbed ? `, −${c.rubbed}` : ''}${c.gone ? `, ${c.gone}× blæk` : ''}${c.falls ? `, ${c.falls} fald` : ''}` : '–');
    const mid = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1]!;
    const mashed = (n: string) => { const all = SEEDS.map((s) => go(n, 0, 'masher', s)); return `${mid(all.map((c) => c.seconds)).toFixed(0)} s, −${mid(all.map((c) => c.rubbed))}, ${mid(all.map((c) => c.gone))}× blæk`; };
    const table = (names: readonly string[]) => [
      '| tegning | krop | hel | uden 2 lemmer | uden 5 | kun kroppen |', '|---|---|---|---|---|---|',
      ...names.map((n) => `| ${n} | ${kind(n)} | ${[0, 2, 5, 12].map((k) => cell(go(n, k, 'bot'))).join(' | ')} |`),
      `| **i alt** | | ${[0, 2, 5, 12].map((k) => `${home(names, k).length}/${names.length}`).join(' | ')} |`,
    ];
    const md = ['# Side 12: hvem kan komme hjem', '', 'Skrevet af `tests/solutions-hand.test.ts`. En bot løber uden at stoppe, i almindeligt blæk; − er lemmer, hånden fik undervejs. Side 12 er til for alle.', '', '## De tolv', '', ...table(CAST), '',
      '## En finger, og én der standser, vender om og lister', '', 'Midterste af seks forsøg i sidste kolonne.', '', '| tegning | finger | standser tit |', '|---|---|---|', ...CAST.map((n) => `| ${n} | ${cell(go(n, 0, 'finger'))} | ${mashed(n)} |`), '', '## Alle golden-tegninger', '', ...table(GOLDEN), ''];
    mkdirSync(new URL('./night/', import.meta.url), { recursive: true });
    writeFileSync(new URL('./night/hand.md', import.meta.url), md.join('\n'));
  }, 240000);

  test('everybody gets home, and can leave', () => {
    expect(home(CAST, 0)).toEqual(CAST);
    expect(home(GOLDEN, 0).length).toBeGreaterThanOrEqual(0.9 * GOLDEN.length);
    for (const n of GOLDEN) { const c = go(n, 0, 'bot'); if (c.solved) expect(c.run.exited, n).toBe(true); }
  });
  test('and so does what is left of them', () => {
    expect(home(CAST, 2).length).toBeGreaterThanOrEqual(8);
    expect(home(GOLDEN, 2).length).toBeGreaterThanOrEqual(0.9 * GOLDEN.length);
    expect(home(GOLDEN, 12).length, 'only the trunk').toBeGreaterThanOrEqual(0.9 * GOLDEN.length);
  });
  test('whoever runs without stopping is never touched, but feels it behind', () => {
    for (const n of GOLDEN) for (const k of [0, 2, 5, 12]) { const c = go(n, k, 'bot'); if (c.falls === 0) { expect([c.rubbed, c.gone], `${n} without ${k}`).toEqual([0, 0]); expect(c.near, n).toBeLessThan(11); } }
    for (const n of CAST) { const c = go(n, 0, 'finger'); expect([c.rubbed, c.gone], n).toEqual([0, 0]); }
  });
  test('whoever stops and turns is caught now and then, and always gets home', () => {
    for (const n of CAST) {
      const all = SEEDS.map((s) => go(n, 0, 'masher', s)), caught = all.reduce((v, c) => v + c.rubbed + c.gone, 0) / all.length;
      for (const c of all) { expect(c.solved, n).toBe(true); expect(c.seconds, n).toBeLessThan(100); }
      expect(caught, n).toBeGreaterThan(0.5);
      expect(caught, n).toBeLessThan(5);
    }
  });
  test('it is a run of half a minute', () => {
    const s = CAST.map((n) => go(n, 0, 'finger').seconds).sort((a, b) => a - b);
    expect(s[6]).toBeGreaterThan(26); expect(s[6]).toBeLessThan(50);
  });
});
