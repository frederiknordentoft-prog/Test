// The shelf: six covers that get their colour as they are read.
import { BOOKS, wordsIn, type Book } from './books';
import { button, el } from './dom';
import { sound } from './sound';
import { save, saved } from './store';
import { line } from './words';

export function cover(b: Book): HTMLElement {
  const read = Math.min(1, (saved.pages[b.nr] ?? 0) / b.sider.length), img = (k: string, c: string) => { const i = el('img', c); i.src = `./forsider/${b.nr}${k}.webp`; i.alt = ''; i.draggable = false; return i; };
  const c = el('div', 'omslag', img('g', ''), read > 0 && img('f', 'farve'), el('div', 'titel', b.titel), (saved.mark[b.nr] ?? 0) > 0 && el('div', 'baand')); c.style.setProperty('--laest', read >= 1 ? '120%' : `${read * 100}%`); return c;
}
export function home(pick: (b: Book) => void, settings: () => void): HTMLElement {
  const num = new Intl.NumberFormat('da-DK');
  return el('div', 'hjem', el('header', '', el('h1', '', 'Sif og lygten'), button('knap', 'aa', 'Tekst og lyd', settings)), el('div', '',
    el('div', 'hylde', ...BOOKS.map((b) => { const at = saved.mark[b.nr] ?? 0, k = el('button', 'bog', cover(b), el('small', '', at > 0 ? `Side ${at + 1} af ${b.sider.length}` : `Lix ${b.lix}`)); k.type = 'button'; k.setAttribute('aria-label', `${b.titel}, lix ${b.lix}`); k.addEventListener('click', () => { sound.ui('tryk'); pick(b); }); return k; })),
    el('footer', '', el('span', '', saved.words ? `${num.format(saved.words)} ord læst` : ''))));
}
const sheet = (close: () => void, ...kids: HTMLElement[]) => { const a = el('div', 'ark', ...kids); a.addEventListener('click', (e) => { if (e.target === a) close(); }); return a; };
/** The back of the book: a little to read before one begins. */
export function backCover(b: Book, read: (page: number) => void, close: () => void): HTMLElement {
  const at = saved.mark[b.nr] ?? 0, text = el('div', 'bagside' + (saved.settings.split ? ' delt' : ''), ...b.bagside.split(/(?<=[.?!])\s+/).map(line));
  return sheet(close, el('div', 'blad', button('knap', 'kryds', 'Luk', close), el('div', 'ryg', cover(b), el('div', '', el('h2', '', b.titel), text, el('small', '', `Lix ${b.lix} · ${b.sider.length} sider · ${b.sider.reduce((n, s) => n + wordsIn(s.linjer), 0)} ord`),
    el('div', 'raekke', button('stor', null, at > 0 ? `Læs fra side ${at + 1}` : 'Læs', () => read(at), true), at > 0 && button('stor let', null, 'Forfra', () => read(0), true))))));
}
export function theEnd(b: Book, next: Book | null, go: { again: () => void; home: () => void; next: (b: Book) => void }): HTMLElement {
  const n = b.sider.reduce((m, s) => m + wordsIn(s.linjer), 0), last = next ?? b;
  return sheet(() => {}, el('div', 'blad', el('div', 'ryg', cover(last), el('div', 'slut', el('div', 'stort', 'Slut'), el('p', '', `${b.titel}: ${n} ord.`), el('p', '', `${new Intl.NumberFormat('da-DK').format(saved.words)} ord i alt.`),
    el('div', 'raekke', next && button('stor', null, next.titel, () => go.next(next), true), button('stor let', null, 'Hjem', go.home, true), !next && button('stor let', null, 'Forfra', go.again, true))))));
}
export function settingsSheet(change: () => void, close: () => void): HTMLElement {
  const s = saved.settings, row = <T,>(name: string, all: [string, T][], get: () => T, set: (v: T) => void) => { const box = el('div', 'skift'), draw = () => box.replaceChildren(...all.map(([t, v]) => { const k = button('', null, t, () => { set(v); save(); draw(); change(); sound.ui('tryk'); }, true); k.setAttribute('aria-pressed', String(get() === v)); return k; })); draw(); return el('div', 'linje', el('span', '', name), box); };
  return sheet(close, el('div', 'blad', button('knap', 'kryds', 'Luk', close), el('div', 'valg', el('h2', '', 'Siden'),
    row('Bogstaver', [['Små', 0], ['Mellem', 1], ['Store', 2]], () => s.size, (v) => { s.size = v; }), row('Delte ord', [['Ja', true], ['Nej', false]], () => s.split, (v) => { s.split = v; }),
    row('Papir', [['Lyst', false], ['Mørkt', true]], () => s.evening, (v) => { s.evening = v; }), row('Lyd', [['Til', 1], ['Fra', 0]], () => s.sound, (v) => { s.sound = v; }), el('small', '', 'Stemmen, der læser op, er lavet på en computer: Røst fra Alexandra Instituttet.'))));
}
