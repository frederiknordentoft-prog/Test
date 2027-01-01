// The rules of the book that need neither a picture nor a clock: what a page gives, who is who, and what a saved book must contain.
import { PAGE_ORDER, PAGE_PIGMENT } from './core/palette';
import type { Book, Drawing, InkId, PageId, SolutionTag, Stroke } from './core/types';

/** Each new ink is there when the page that asks for it is opened. */
const PAGE_INK: Partial<Record<PageId, InkId>> = { crevice: 'feather', gale: 'graphite', lever: 'amber', sleeper: 'glow' };

/** From this page on creatures work together: a touch on another one, and it is the one you lead. */
export const flocks = (id: PageId): boolean => PAGE_ORDER.indexOf(id) >= PAGE_ORDER.indexOf('lever');
/** So many can be on such a page at once, the one you lead included. */
export const FLOCK = 3;

/** Where the player was, whom she led, and who else stood there. at: the last safe place it passed. hooked: the trunk is up, and who pressed it there alone, or nobody. */
export type Place = { page: PageId; hero: string | null; others?: string[]; at?: number; hooked?: string };
/** Lines that nobody has woken yet: on the sheet, and on the sheets of those who were left standing. */
export type Draft = { page: PageId; strokes: Stroke[]; others?: Record<string, Stroke[]> };
/** How many solutions the field book had to tell about when each page was last read. */
export type Read = Partial<Record<PageId, number>>;

/** The page on that side, or null at either end of the book. ring: the book has ended, and its last page leads on to the first. */
export const beside = (id: PageId, side: -1 | 1, ring = false): PageId | null => PAGE_ORDER[PAGE_ORDER.indexOf(id) + side] ?? (ring ? PAGE_ORDER.at(side < 0 ? -1 : 0)! : null);

export const newBook = (id: string, name: string, coverStrokes: Stroke[], createdAt: string): Book => ({
  id, name, coverStrokes, pages: PAGE_ORDER.map((pageId) => ({ pageId, restored: false, found: [], attempts: 0 })),
  inks: ['ink'], pigments: [], finished: false, version: 1, createdAt,
});

/** A page was solved, for the first time or once more. */
export function solve(b: Book, id: PageId, tag: SolutionTag): void {
  const st = b.pages.find((p) => p.pageId === id)!;
  if (!st.found.includes(tag)) st.found.push(tag);
  st.restored = true;
  reward(b);
}
/** Colours, inks and the ending follow from the pages, so they can never disagree with them. */
function reward(b: Book): void {
  for (const p of b.pages) {
    if (!p.restored) continue;
    const pigment = PAGE_PIGMENT[p.pageId];
    if (pigment && !b.pigments.includes(pigment)) b.pigments.push(pigment);
    const ink = PAGE_INK[p.pageId];
    if (ink && !b.inks.includes(ink)) b.inks.push(ink);
  }
  b.finished = b.pages.every((p) => p.restored);
}

/** The last page before the first grey one. */
export const doorstep = (b: Book): PageId => b.pages[Math.max(0, b.pages.findIndex((p) => !p.restored) - 1)]!.pageId;
/** Was finished when there were fewer pages. Ask before mend(), which makes it unfinished again. */
export const hasGrown = (b: Book): boolean => b.finished === true && PAGE_ORDER.some((id) => !(Array.isArray(b.pages) && b.pages.some((p) => p?.pageId === id && p.restored)));

/** A book from a file or an older game: whatever is missing is put back, whatever is unknown is left out. */
export function mend(b: Book): Book {
  const old = Array.isArray(b.pages) ? b.pages : [], list = <T>(a: T[] | undefined) => (Array.isArray(a) ? a : []);
  b.pages = PAGE_ORDER.map((pageId) => {
    const p = old.find((q) => q?.pageId === pageId);
    return { pageId, restored: p?.restored === true, found: list(p?.found), attempts: Number(p?.attempts) || 0 };
  });
  b.name = String(b.name ?? ''); b.coverStrokes = lines(b.coverStrokes); b.createdAt = String(b.createdAt ?? '');
  if (b.face) { b.face = lines(b.face); if (!b.face.length) delete b.face; }
  if (!b.face || typeof b.ended !== 'string') delete b.ended;
  b.inks = [...new Set(['ink' as const, ...list(b.inks)])]; b.pigments = list(b.pigments);
  reward(b);
  return b;
}
export const lines = (s: unknown): Stroke[] => (Array.isArray(s) ? (s as Stroke[]).filter((q) => Array.isArray(q?.pts) && q.pts.length > 0) : []);
export const usable = (all: readonly Drawing[]): Drawing[] => all.map((d) => ({ ...d, strokes: lines(d.strokes) })).filter((d) => d.strokes.length > 0);

const alike = (a: Stroke, b: Stroke) => {
  const n = a.pts.length, p = a.pts[0]!, q = b.pts[0]!, r = a.pts[n - 1]!, s = b.pts[n - 1];
  return a.tool === b.tool && a.ink === b.ink && a.pigment === b.pigment && n === b.pts.length && p.x === q.x && p.y === q.y && r.x === s!.x && r.y === s!.y;
};
/** Who else is on a page, oldest first: those drawn there, and last those who were left standing. */
export function company(all: readonly Drawing[], id: PageId, hero: string | undefined, was: Place): Drawing[] {
  const stood = (d: Drawing) => was.page === id && was.others?.includes(d.id) === true;
  return [...all.filter((d) => d.pageId === id && !stood(d)), ...all.filter(stood)].filter((d) => d.id !== hero).slice(-3);
}

/** Lines read back from storage are copies. Swap in the creature's own where they are the same, so that it is still recognised. */
export const adopt = (draft: readonly Stroke[], own: readonly Stroke[]): Stroke[] => draft.map((s) => own.find((o) => alike(s, o)) ?? s);
/** The same creature as long as one of its lines is left; otherwise somebody new. */
export const isStill = (d: Drawing | undefined, strokes: readonly Stroke[]): boolean => d !== undefined && strokes.some((s) => d.strokes.includes(s));
