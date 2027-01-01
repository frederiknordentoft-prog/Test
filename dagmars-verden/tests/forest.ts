import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { PAGE_ORDER } from '../src/core/palette';
import type { PageId } from '../src/core/types';
import { PAGES } from '../src/pages';
import { playPage } from '../src/sim/bot';
import { CAST, kindOf, type Kind } from './cast';
import { GOLDEN, living, type InkUse, type Living } from './golden';
import { playHuman } from './human';

/** Whoever has failed this often has failed. */
const TRIES = 10;
type Cell = { solved: boolean; exited: boolean; seconds: number; attempts: number; tag: string; x: number };
export type Forest = {
  page: PageId;
  /** Inks the player has when the page is met for the first time. */
  unlocked: InkUse[];
  /** More to put in the table: seen when the page is visited again, or only in a part of the body. */
  also: InkUse[];
  /** Sensible answers, and the attempts nine of ten players need at most. */
  comfort: [string, InkUse, number][];
  /** Where the table goes, and uses that are an answer already and may open the page to everybody. */
  dir?: 'forest' | 'night'; answers?: InkUse[];
};

const bodies = new Map<string, Living>();
export const body = (name: string, ink: InkUse = 'ink'): Living => {
  const key = `${name}/${ink}`;
  let l = bodies.get(key);
  if (!l) bodies.set(key, (l = living(name, ink)));
  return l;
};
const cells = new Map<string, Cell>();
export function play(page: PageId, name: string, ink: InkUse = 'ink'): Cell {
  const key = `${page}/${name}/${ink}`;
  let c = cells.get(key);
  if (!c) {
    const l = body(name, ink), r = playPage(PAGES[page], l.rig, l.a, { seconds: 100, tries: TRIES });
    cells.set(key, (c = { solved: r.solved, exited: r.run.exited, seconds: r.seconds, attempts: r.attempts, tag: r.run.solution ?? '', x: r.run.body.x }));
  }
  return c;
}
export const kind = (name: string): Kind => kindOf(body(name));

const NAMES: Record<InkUse, string> = { ink: 'blæk', feather: 'fjerkridt', graphite: 'grafit', amber: 'rav', 'feather wings': 'fjer i vinger', 'amber feet': 'rav på fødder', glow: 'glød', 'glow part': 'blæk, lidt glød', 'glow part, graphite': 'grafit, lidt glød', 'much glow, graphite': 'grafit, meget glød' };
/** What every page of the forest must keep: enough ways through, none that opens everything, and nobody left hanging. */
export function forest({ page, unlocked, also, comfort, dir = 'forest', answers = [] }: Forest): void {
  const inks = [...unlocked, ...also, ...answers], solvers = (ink: InkUse, names: readonly string[]) => names.filter((n) => play(page, n, ink).solved);

  test('the table', () => {
    const cell = (c: Cell) => (c.solved ? `**${c.tag}** ${c.seconds.toFixed(0)} s${c.attempts ? `, ${c.attempts}. forsøg` : ''}` : '–');
    const table = (names: readonly string[]) => [
      `| tegning | krop | ${inks.map((i) => NAMES[i]).join(' | ')} |`, `|${'---|'.repeat(inks.length + 2)}`,
      ...names.map((n) => `| ${n} | ${kind(n)} | ${inks.map((i) => cell(play(page, n, i))).join(' | ')} |`),
      `| **i alt** | | ${inks.map((i) => `${solvers(i, names).length}/${names.length}`).join(' | ')} |`,
    ];
    const md = [`# Side ${PAGE_ORDER.indexOf(page) + 1}: hvem kan komme igennem`, '', `Skrevet af \`npm run test:solutions\`. Højst 100 s og ${TRIES} forsøg; – betyder ikke igennem. De første ${unlocked.length} blæk er låst op, når siden mødes.`, '', '## De tolv', '', ...table(CAST), '', '## Alle golden-tegninger', '', ...table(GOLDEN), ''];
    mkdirSync(new URL(`./${dir}/`, import.meta.url), { recursive: true });
    writeFileSync(new URL(`./${dir}/${page}.md`, import.meta.url), md.join('\n'));
    // Plays everybody in every ink: on a busy machine that takes its time.
  }, 180000);
  test('at least three kinds of body get through in the inks there are', () => {
    const kinds = new Set([...unlocked, ...answers].flatMap((i) => solvers(i, GOLDEN).map(kind)));
    expect(kinds.size, [...kinds].join(', ')).toBeGreaterThanOrEqual(3);
  });
  test.each([...unlocked, ...also])('no more than 10 of 12 get through in %s', (ink) => {
    expect(solvers(ink, CAST).length).toBeLessThanOrEqual(10);
    // The heaviest of them may not be the answer to one page after the other.
    expect(solvers(ink, GOLDEN).length).toBeLessThanOrEqual(GOLDEN.length * (ink === 'graphite' && dir === 'forest' ? 0.6 : 10 / 12));
  });
  test('whoever fails keeps failing visibly', () => {
    for (const i of inks) for (const n of GOLDEN) { const c = play(page, n, i); if (!c.solved) expect(c.attempts, `${n} in ${i}, last at ${c.x.toFixed(1)}`).toBeGreaterThanOrEqual(dir === 'night' ? 2 : 3); }
  });
  test('whoever restores the page can also leave it', () => {
    for (const i of inks) for (const n of GOLDEN) { const c = play(page, n, i); if (c.solved) expect(c.exited, `${n} in ${i}`).toBe(true); }
  });
  test.each(comfort)('%s in %s is comfortable for a human finger', (name, ink, most) => {
    const l = body(name, ink), tries: number[] = [], PLAYERS = 20;
    for (let seed = 1; seed <= PLAYERS; seed++) { const r = playHuman(PAGES[page], l.rig, l.a, seed, 60); tries.push(r.solved ? r.attempts : 99); }
    tries.sort((a, b) => a - b);
    expect(tries[Math.ceil(PLAYERS * 0.9) - 1], tries.join(' ')).toBeLessThanOrEqual(most);
  });
}
