// A line of text whose words can be touched: split in the parts one spells, and said aloud when she has tried herself.
import SPLIT from '../../data/stavelser.json';
import { el, icon } from './dom';
import { say } from './voice';
const map = SPLIT as Record<string, string[]>;
/** The parts of a word as it is written here, capitals and all. */
export function parts(w: string): string[] { const p = map[w.toLowerCase()]; if (!p) return [w]; let i = 0; return p.map((s) => w.slice(i, (i += s.length))); }
export function line(text: string): HTMLParagraphElement {
  const p = el('p', text.startsWith('–') ? 'replik' : '');
  for (const t of text.split(/(\p{L}+)/u)) { if (!t) continue; if (!/\p{L}/u.test(t)) { p.append(t); continue; } const w = el('span', 'ord'); w.dataset.ord = t; parts(t).forEach((s, i) => w.append(el('span', i % 2 ? 's b' : 's', s))); p.append(w); }
  return p;
}
let slip: HTMLElement | null = null, from: HTMLElement | null = null;
export function putBack() { slip?.remove(); from?.classList.remove('valgt'); slip = from = null; }
/** Lift a word out of the line: large, in pieces, with an arc under each. Touch it again to hear it. */
export function lift(w: HTMLElement, root: HTMLElement, onSound: () => void) {
  if (from === w) { putBack(); return; } putBack();
  const t = w.dataset.ord!, all = parts(t), s = el('button', 'seddel', el('span', 'stykker', ...all.map((q) => el('span', 'stykke', q))), icon('hoer'));
  s.type = 'button'; s.setAttribute('aria-label', `Hør ordet ${t}`); root.append(s); from = w; slip = s; w.classList.add('valgt');
  const a = w.getBoundingClientRect(), r = root.getBoundingClientRect(), b = s.getBoundingClientRect(), x = Math.min(Math.max(a.left + a.width / 2 - b.width / 2, 12), r.width - b.width - 12), above = a.top - b.height - 12 > 8;
  s.style.left = `${x}px`; s.style.top = `${above ? a.top - b.height - 12 : a.bottom + 12}px`; s.style.setProperty('--pil', `${a.left + a.width / 2 - x}px`); s.classList.add(above ? 'over' : 'under');
  s.addEventListener('click', (e) => { e.stopPropagation(); s.classList.add('lyd'); void say(t).then(() => s.classList.remove('lyd')); }); onSound();
}
