// The page: picture above, words below. First she reads, then she lights the lantern, and what she read comes true.
import { prepare } from '../stage/prepare';
import type { Theatre } from '../stage/theatre';
import { BOOKS, setOf, stationOf, wordsIn, type Book } from './books';
import { button, el } from './dom';
import { sound } from './sound';
import { save, saved } from './store';
import { lift, line, putBack } from './words';
import { fetchVoice, hush, readAloud } from './voice';

export class Reader {
  readonly root = el('div', 'side'); private lines = el('div', 'linjer'); private text: HTMLElement; private top: HTMLElement; private number = el('span', 'tal'); private main: HTMLButtonElement; private back: HTMLButtonElement; private ear: HTMLButtonElement;
  private i = 0; private busy = false; private aloud = false; private set = ''; private gone = false;
  constructor(private th: Theatre, readonly book: Book, start: number, private on: { close: () => void; end: () => void; settings: () => void }) {
    this.main = button('stor lys', 'lygte', 'Tænd', () => this.press(), true); this.back = button('knap', 'tilbage', 'Forrige side', () => void this.turn(this.i - 1)); this.ear = button('knap', 'hoer', 'Læs siden højt', () => this.listen());
    this.text = el('div', 'tekst', this.lines, el('div', 'bund', this.back, this.number, this.ear, el('span', 'luft'), this.main));
    this.root.append(this.top = el('div', 'top', button('knap', 'luk', 'Luk bogen', () => on.close()), button('knap', 'aa', 'Tekst og lyd', () => on.settings())), this.text);
    this.lines.setAttribute('aria-live', 'polite');
    this.root.addEventListener('click', (e) => {
      const t = e.target as HTMLElement, w = t.closest<HTMLElement>('.ord'); if (w) { hush(); lift(w, this.root, () => sound.ui('ord')); return; }
      if (this.root.querySelector('.seddel')) { putBack(); return; }
      if (!t.closest('.tekst')) this.press();
    });
    // A finger drawn across the page turns it.
    let x = 0, y = 0; this.root.addEventListener('pointerdown', (e) => { x = e.clientX; y = e.clientY; });
    this.root.addEventListener('pointerup', (e) => { const dx = e.clientX - x; if (Math.abs(dx) < 90 || Math.abs(e.clientY - y) > 70) return; this.swiped = performance.now(); if (dx > 0) void this.turn(this.i - 1); else if (this.th.done) this.press(); });
    this.root.addEventListener('click', (e) => { if (performance.now() - this.swiped < 300) { e.stopPropagation(); e.preventDefault(); } }, { capture: true });
    void fetchVoice(String(book.nr)); void this.show(start, true);
  }
  private swiped = -1e9;
  get page() { return this.i; }
  /** Put up page i. walk: she comes walking from the page before. */
  private async show(i: number, fresh: boolean) {
    this.busy = true; this.i = i; hush(); putBack(); this.aloud = false; this.ear.replaceChildren(...button('', 'hoer', '', () => {}).childNodes);
    const b = this.book, p = b.sider[i]!, id = setOf(b, i), same = this.set === id;
    saved.mark[b.nr] = i; save();
    this.lines.className = 'linjer ny' + (saved.settings.split ? ' delt' : ''); this.lines.replaceChildren(...p.linjer.map((t, k) => { const q = line(t); q.style.setProperty('--i', String(k)); return q; }));
    this.number.textContent = `${i + 1} / ${b.sider.length}`; this.back.classList.toggle('slaebt', i === 0); this.label(false); this.layout(); sound.reading(true);
    if (same && this.th.world) { const st = stationOf(this.th.stations, i); this.th.go(st); }
    else {
      if (this.th.world) { const left = this.th.leave(); void prepare(id); await left; } if (this.gone) return;
      const r = await prepare(id); if (this.gone) return; this.set = id; this.th.open(r.def, r.baked, stationOf(r.def.stations, i), false, true);
      sound.scene({ beds: r.def.sound ?? [], music: r.def.music ?? null });
    }
    void fresh; this.busy = false;
    for (let k = i + 1; k < b.sider.length; k++) if (setOf(b, k) !== id) { const next = setOf(b, k); setTimeout(() => { if (!this.gone && this.set === id) void prepare(next); }, 2500); break; }
  }
  private label(done: boolean) {
    const last = this.i === this.book.sider.length - 1, [n, t] = done ? ['frem', last ? 'Slut' : 'Videre'] : ['lygte', 'Tænd'];
    this.main.className = done ? 'stor' : 'stor lys'; this.main.replaceChildren(...button('', n!, t!, () => {}, true).childNodes);
  }
  /** The one big thing one can do: light the lantern, and afterwards go on. */
  press() {
    const th = this.th; if (this.busy || this.gone || !th.station) return; putBack();
    if (th.walking) return;
    if (th.t < 0) { this.stopAloud(); th.happen(); this.main.classList.add('venter'); sound.ui('taend'); sound.reading(false); this.count(); return; }
    if (!th.done) return;
    sound.ui('blad'); if (this.i === this.book.sider.length - 1) { this.on.end(); return; } void this.show(this.i + 1, false);
  }
  private async turn(i: number) { if (this.busy || i < 0 || i >= this.book.sider.length) return; sound.ui('blad'); await this.show(i, false); }
  private count() { const n = this.book.nr; saved.words += wordsIn(this.book.sider[this.i]!.linjer); saved.pages[n] = Math.max(saved.pages[n] ?? 0, this.i + 1); save(); }
  private listen() { if (this.aloud) { this.stopAloud(); return; } this.aloud = true; sound.duck(1); putBack(); this.ear.replaceChildren(...button('', 'stop', '', () => {}).childNodes);
    void readAloud(`${this.book.nr}-${this.i + 1}`, this.book.sider[this.i]!.linjer, (k) => { [...this.lines.children].forEach((p, j) => p.classList.toggle('nu', j === k)); this.lines.classList.toggle('hoejt', k >= 0); if (k < 0) this.stopAloud(); }); }
  private stopAloud() { if (!this.aloud) return; this.aloud = false; hush(); sound.duck(0); this.lines.classList.remove('hoejt'); this.ear.replaceChildren(...button('', 'hoer', '', () => {}).childNodes); }
  /** Every picture: has it happened yet? */
  tick() { if (this.main.classList.contains('venter') && this.th.done) this.label(true); }
  /** Where the picture ends and the words begin. */
  layout() {
    const W = innerWidth, H = innerHeight, cs = getComputedStyle(document.documentElement), px = (v: string) => parseFloat(cs.getPropertyValue(v)) || 0, safe = { t: px('--st'), r: px('--sr'), b: px('--sb'), l: px('--sl') }, wide = W > H * 1.25 && H < 560, s = this.text.style, th = this.th;
    this.top.style.right = wide ? `${Math.round(W * 0.48) + 20}px` : ''; if (wide) { const w = Math.round(W * 0.52); th.view = { x: 0, y: 0, w, h: H, bleed: [90, 0, 90, 90] }; s.cssText = `left:${w + 18}px;top:${14}px;right:${16 + safe.r}px;bottom:${6 + safe.b}px`; }
    else { const h = Math.round(W > H ? H * 0.625 : Math.min(H * 0.58, W * 1.02)), m = Math.max(20, (W - 900) / 2, W * 0.045); th.view = { x: 0, y: 0, w: W, h, bleed: [90, 90, 90, 0] }; s.cssText = `left:${m + safe.l}px;right:${m + safe.r}px;top:${h + 8}px;bottom:${10 + safe.b}px`; }
    // As large as she likes it, or as large as there is room for.
    const top = (wide ? [23, 27, 31] : W < 620 ? [23, 27, 31] : W > H ? [31, 37, 44] : [37, 45, 54])[saved.settings.size]!, box = this.lines, fits = () => box.scrollHeight <= box.clientHeight + 1 && box.scrollWidth <= box.clientWidth + 1;
    // One sentence on one line, if that only costs a little size.
    const whole = () => [...box.children].every((p) => p.clientHeight < 2 * 1.46 * f); let f = top;
    for (; f > top * 0.72; f--) { box.style.fontSize = `${f}px`; if (fits() && whole()) break; }
    if (!fits() || !whole()) for (f = top; f > 15; f--) { box.style.fontSize = `${f}px`; if (fits()) break; }
    this.root.style.setProperty('--seddelstr', `${Math.round(Math.max(38, f * 1.65))}px`); this.lines.classList.toggle('delt', saved.settings.split);
  }
  close() { this.gone = true; this.stopAloud(); hush(); putBack(); this.root.remove(); }
}
export const nextBook = (b: Book) => BOOKS.find((q) => q.nr === b.nr + 1) ?? null;
