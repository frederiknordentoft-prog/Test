import type { Station } from '../stage/set';
export type Page = { linjer: string[]; sted: string };
export type Book = { nr: number; titel: string; lix: number; bagside: string; sider: Page[] };
const files = import.meta.glob<Book>('../../data/historier/*.json', { eager: true, import: 'default' });
export const BOOKS: Book[] = Object.values(files).sort((a, b) => a.nr - b.nr);
export const wordsIn = (lines: readonly string[]) => lines.join(' ').match(/\p{L}+/gu)?.length ?? 0;
/** '1a' for the page that lies at a3 in story 1. */
export const setOf = (b: Book, i: number) => `${b.nr}${b.sider[i]!.sted[0]}`;
export const stationOf = (all: readonly Station[], i: number) => Math.max(0, all.findIndex((s) => s.side === i + 1));
