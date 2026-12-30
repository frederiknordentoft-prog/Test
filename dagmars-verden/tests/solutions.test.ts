import { writeFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { PAGE_ORDER } from '../src/core/palette';
import type { PageId } from '../src/core/types';
import { PAGES } from '../src/pages';
import { canGlide } from '../src/sim/body';
import { playPage } from '../src/sim/bot';
import { PageRun } from '../src/sim/run';
import { GOLDEN, living, type InkUse, type Living, type Redraw } from './golden';

const INKS: InkUse[] = ['ink', 'feather', 'feather wings'];
/** Twelve drawings as unlike each other as possible. The limits hold for them and for all goldens. */
const CAST = ['stickman', 'stick-dog', 'cat', 'giraffe', 'spider', 'bird', 'dragon', 'snake', 'ball', 'blob', 'giant', 'tiny-bug'];
const HARD: PageId[] = ['chasm', 'crevice', 'gale'];

type Kind = 'wings' | 'snake' | 'ball' | 'blob' | 'small' | 'giant' | 'many legs' | 'long legs' | 'short legs';
/** What a player would call this body, from the rig alone. */
function kindOf({ rig, a }: Living): Kind {
  const legs = rig.limbs.filter((l) => l.kind === 'leg'), size = Math.max(rig.bounds.w, rig.bounds.h);
  if (canGlide(a)) return 'wings';
  if (rig.locomotion === 'slither') return 'snake';
  if (rig.locomotion === 'roll') return 'ball';
  if (rig.locomotion === 'hop') return 'blob';
  if (size < 3.5) return 'small';
  if (a.mass > 45) return 'giant';
  if (legs.length >= 6) return 'many legs';
  return legs.reduce((s, l) => s + l.length, 0) / legs.length > 3.2 ? 'long legs' : 'short legs';
}

type Cell = { solved: boolean; exited: boolean; seconds: number; attempts: number; tag: string; x: number; kind: Kind };
const cache = new Map<string, Cell>(), creatures = new Map<string, Living>();
function play(name: string, page: PageId, ink: InkUse = 'ink', to?: Redraw): Cell {
  const who = `${name}/${ink}/${JSON.stringify(to)}`, key = `${who}/${page}`;
  let c = cache.get(key);
  if (!c) {
    let l = creatures.get(who);
    if (!l) creatures.set(who, (l = living(name, ink, to)));
    const r = playPage(PAGES[page], l.rig, l.a, { seconds: 120 });
    cache.set(key, (c = { solved: r.solved, exited: r.run.exited, seconds: r.seconds, attempts: r.attempts, tag: r.run.solution ?? '', x: r.run.body.x, kind: kindOf(l) }));
  }
  return c;
}
const solvers = (page: PageId, ink: InkUse, names = GOLDEN) => names.filter((n) => play(n, page, ink).solved);

/** Redrawn after measuring: the answer to a page is a change to your own drawing, not another subject. */
const REDRAWN: [string, PageId, Redraw, InkUse, string][] = [
  ['cat', 'crevice', { h: 2.8 }, 'ink', 'lavere end 3'], ['stickman', 'crevice', { h: 2.8 }, 'ink', 'lavere end 3'], ['bird', 'crevice', { h: 2.8 }, 'ink', 'lavere end 3'],
  ['dragon', 'crevice', { h: 2.8 }, 'ink', 'lavere end 3'], ['caterpillar', 'crevice', { h: 2.8 }, 'ink', 'lavere end 3'],
  ['filled-cat', 'chasm', { w: 15, h: 9 }, 'ink', 'fødder 7 fra hinanden'], ['horse', 'chasm', { w: 15, h: 6 }, 'ink', 'fødder 7 fra hinanden'], ['giraffe', 'chasm', { w: 15, h: 6 }, 'ink', 'fødder 7 fra hinanden'],
  ['fish', 'chasm', { w: 9, h: 4 }, 'ink', 'bredere end 7'], ['house', 'chasm', { w: 9, h: 4 }, 'ink', 'bredere end 7'],
  ['snake', 'gale', { w: 14 }, 'ink', 'længere end 13'], ['line', 'gale', { w: 14 }, 'ink', 'længere end 13'],
  ['dragon', 'gale', { w: 14 }, 'ink', 'større vinger'], ['dragon', 'gale', {}, 'feather wings', 'fjerkridt i vingerne'], ['fly', 'gale', {}, 'feather wings', 'fjerkridt i vingerne'],
];

function report(): string {
  const cell = (c: Cell) => (c.solved ? `**${c.tag}** ${c.seconds.toFixed(0)} s${c.attempts ? `, ${c.attempts}. forsøg` : ''}` : `–`);
  const cols: [string, PageId, InkUse][] = [['side 1', 'shore', 'ink'], ['side 2', 'chasm', 'ink'], ['side 3', 'crevice', 'ink'], ['side 4', 'gale', 'ink'], ['side 2 fjer', 'chasm', 'feather'], ['side 3 fjer', 'crevice', 'feather'], ['side 4 fjer', 'gale', 'feather'], ['side 4 fjer i vinger', 'gale', 'feather wings']];
  const table = (names: string[]) => [
    `| tegning | krop | ${cols.map((c) => c[0]).join(' | ')} |`, `|${'---|'.repeat(cols.length + 2)}`,
    ...names.map((n) => `| ${n} | ${play(n, 'shore').kind} | ${cols.map(([, p, i]) => cell(play(n, p, i))).join(' | ')} |`),
    `| **i alt** | | ${cols.map(([, p, i]) => `${solvers(p, i, names).length}/${names.length}`).join(' | ')} |`,
  ];
  return [
    '# Hvem kan komme igennem hvad', '', 'Skrevet af `npm run test:solutions`: en bot med de samme tre input som en finger, golden-tegninger gennem den rigtige rig og simulation, højst 120 s pr. side. – betyder ikke igennem.', '',
    '## De tolv', '', ...table(CAST), '', '## Alle golden-tegninger', '', ...table(GOLDEN), '',
    '## Samme motiv, tegnet om efter målet', '', '| tegning | side | ændring | før | efter |', '|---|---|---|---|---|',
    ...REDRAWN.map(([n, p, to, ink, why]) => `| ${n} | ${PAGE_ORDER.indexOf(p) + 1} | ${why} | ${cell(play(n, p))} | ${cell(play(n, p, ink, to))} |`), '',
  ].join('\n');
}

test('the matrix', () => {
  const md = report();
  writeFileSync(new URL('./solutions-matrix.md', import.meta.url), md);
  console.log(md);
});

test('page 1 lets everything through, in any ink', () => {
  for (const ink of INKS) expect(solvers('shore', ink)).toEqual(GOLDEN);
});

describe.each(HARD)('%s', (page) => {
  test('is solved by at least three kinds of body, in plain ink alone', () => {
    const kinds = new Set(solvers(page, 'ink').map((n) => play(n, page).kind));
    expect(kinds.size, [...kinds].join(', ')).toBeGreaterThanOrEqual(3);
  });
  test.each(INKS)('no more than 10 of 12 get through in %s', (ink) => {
    expect(solvers(page, ink, CAST).length).toBeLessThanOrEqual(10);
    expect(solvers(page, ink).length).toBeLessThanOrEqual((GOLDEN.length * 10) / 12);
  });
  test('whoever fails keeps failing visibly, and never far apart', () => {
    // At least one fall, bump, slide or gust per 40 seconds: nobody hangs somewhere with nothing happening.
    for (const ink of INKS) for (const n of GOLDEN) { const r = play(n, page, ink); if (!r.solved) expect(r.attempts, `${n} in ${ink}, last at ${r.x.toFixed(1)}`).toBeGreaterThanOrEqual(3); }
  });
});

test('whoever restores a page can also leave it', () => {
  for (const p of PAGE_ORDER) for (const ink of INKS) for (const n of GOLDEN) { const r = play(n, p, ink); if (r.solved) expect(r.exited, `${n} on ${p} in ${ink}`).toBe(true); }
});

test('the counter-demands bite', () => {
  // Long legs clear the hole, but so tall on so narrow a stance they tip over behind it.
  expect(play('stickman', 'chasm').solved).toBe(true);
  expect(play('giraffe', 'chasm').solved).toBe(false);
  // Low enough is not able enough.
  expect(play('dot', 'crevice').solved).toBe(false);
  // The low snake that fits everywhere is too short for the last wall.
  for (const n of ['snake', 'line', 'caterpillar', 'text']) expect(play(n, 'gale').solved, n).toBe(false);
  // Nor by simply holding on, which the bot does not try.
  for (const w of [9, 11.2, 12.5]) {
    const l = living('snake', 'ink', { w }), run = new PageRun(PAGES.gale, l.rig, l.a);
    for (let i = 0; i < 1200; i++) run.step({ move: 1, jump: false, hold: false });
    expect(run.body.x, `${w}`).toBeLessThan(32.4);
  }
  // Feather in the wings lifts a heavy flyer; feather everywhere blows the light ones away.
  expect(play('dragon', 'gale').solved).toBe(false);
  expect(play('dragon', 'gale', 'feather wings').solved).toBe(true);
  expect(play('loose-wings', 'gale').solved).toBe(true);
  expect(play('loose-wings', 'gale', 'feather').solved).toBe(false);
});

test('measuring and redrawing the same creature is an answer', () => {
  for (const [n, page, to, ink] of REDRAWN) {
    expect(play(n, page, ink, to).solved, `${n} ${JSON.stringify(to)} on ${page}`).toBe(true);
    expect(play(n, page).solved, `${n} as first drawn on ${page}`).toBe(false);
  }
});
