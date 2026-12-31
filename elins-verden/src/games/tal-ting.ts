/** Fælles for talstedernes nye spil (Dryps butik, Vippen, Killingebussen og Lige mange til alle): svarbrikker, tælling og regnestykker. */
import type { BotMove, Game, Pt } from '../scenes/game';
import type { Node } from '../engine/scene';
import { bell, say } from '../engine/audio';
import { INK, PAL, box, circle, clay, fill, line, sprite } from '../art/kit';
import { clamp, dark, ease, shuffle } from '../engine/util';
import { nyt } from '../store';
import { num } from '../words';
import { BEAT, badge, digits, fives, plate } from './tal';

/** Et tal i [a, b], der ikke lige har været der, heller ikke ved sidste besøg. */
export const frisk = (navn: string, a: number, b: number) => +nyt(navn, Array.from({ length: Math.max(1, b - a + 1) }, (_, i) => String(a + i)));
/** Fire eller tre forskellige svar: det rigtige og nogle, man kunne komme til at tro på. */
export function bud(ret: number, lokker: number[], antal = 4, hoejst = 20, mindst = 1) {
  const l = [ret]; for (const v of [...lokker, ...shuffle([ret + 1, ret - 1, ret + 2, ret - 2]), ret + 3, ret - 3, ret + 4]) if (l.length < antal && v >= mindst && v <= hoejst && !l.includes(v)) l.push(v);
  return l;
}
const FARVER = [PAL.pink, PAL.blue, PAL.green, PAL.orange];

export interface Svar { x: number; y: number; dx?: number; s?: number; prik?: boolean; /** Hænger i en snor oppefra. */ snor?: boolean; /** Viser, hvordan det er. Kaldes ved første fejl, og senere fejl venter på den. */ vis?: (v: number) => Promise<unknown>; /** Siges ved første fejl. */ fejl?: (v: number) => Parameters<typeof say> }
/** Talbrikker at svare med. En forkert brik blegner, og anden gang vipper den rigtige. */
export class Brikker {
  l: { n: Node; v: number }[] = []; private ret = 0; private aaben = false;
  constructor(private s: Game) {}
  async spoerg(ret: number, valg: number[], o: Svar) {
    const { s } = this, cs = shuffle(FARVER), dx = o.dx ?? 164, k = o.s ?? 1; this.ret = ret; let vist: Promise<unknown> | null = null, nr = 0;
    s.idle = 0; this.aaben = true;
    await new Promise<void>((klar) => {
      this.l = shuffle(valg).map((v, i, a) => {
        const n = s.add((g) => { if (o.snor) { line(g, '#c98a55', 4, (q) => { q.moveTo(-34, -66); q.lineTo(0, -106); q.lineTo(34, -66); }); fill(g, circle(0, -107, 6.5), '#ffcb3a'); g.translate(0, -106); g.rotate(Math.sin(s.t * 1.4 + i * 1.7) * 0.022); g.translate(0, 106); } plate(g, v, cs[i % 4], o.prik !== false); }, { x: o.x + (i - (a.length - 1) / 2) * dx, y: o.snor ? -140 : o.y, z: 60, scale: o.snor ? k : 0, hitW: 140, hitH: 156, tag: 'svar:' + v });
        void s.tween(n, o.snor ? { y: o.y } : { scale: k }, 0.45, ease.back, i * 0.06);
        n.onDown = () => {
          if (!this.aaben) return;
          if (v === ret) { this.aaben = false; s.right(n.x, n.y - 20); n.poke(9); for (const t of this.l) { t.n.enabled = false; if (t.n !== n) void s.tween(t.n, { scale: 0 }, 0.25); } klar(); return; }
          n.enabled = false; n.poke(-6); void s.tween(n, { alpha: 0.35, scale: 0.86 * k }, 0.3);
          if (!nr++) { s.wrong(...(o.fejl?.(v) ?? ['killing.var'])); vist = (async () => { await stille(s); await o.vis?.(v); })(); return; }
          s.wrong(num(ret)); const t = this.l.find((q) => q.v === ret)!.n; t.update = () => { t.rot = Math.sin(s.t * 8) * 0.06; };
        };
        return { n, v };
      });
    });
    if (vist) await vist;
    return nr;
  }
  vaek() { for (const { n } of this.l) { n.enabled = false; void this.s.tween(n, { scale: 0 }, 0.25, ease.in).then(() => { n.dead = true; }); } this.l = []; }
  bot(): BotMove | null {
    if (!this.aaben) return null; const p = (t?: { n: Node }) => t && { x: t.n.x, y: t.n.y }, a = this.l.find((t) => t.v === this.ret); if (!a || a.n.scale < 0.7 || a.n.y < 20) return null;
    const b = p(this.l.find((t) => t.v !== this.ret && t.n.enabled)); return { tap: p(a)!, wrong: b && { tap: b } };
  }
}
/** Vent, til der ikke tales. */
export { quiet as stille } from './tal';
import { quiet as stille } from './tal';

/** Tæller ting højt, én ad gangen, med tallet oven på hver. v = hvad tingen er værd (en mønt på fem tæller fem). */
export class Taeller {
  private l: Node[] = []; private job = 0;
  constructor(private s: Game) {}
  async op(ting: { p: () => Pt; v?: number; ved?: () => void }[], o: { fra?: number; hurtig?: boolean; z?: number; s?: number; stumt?: boolean } = {}) {
    this.ryd(); const me = this.job, { s } = this; let n = o.fra ?? 0;
    for (const [i, t] of ting.entries()) {
      const k = (n += t.v ?? 1), q = t.p(), b = s.add((g) => badge(g, k), { x: q.x, y: q.y, z: o.z ?? 90, scale: 0 }); b.update = () => { const r = t.p(); b.x = r.x; b.y = r.y; }; this.l.push(b);
      void s.tween(b, { scale: o.s ?? 1 }, 0.25, ease.back); bell(392 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][Math.min(9, i)] / 12), 0.2, 0, 0.4); t.ved?.();
      await (o.hurtig ? s.wait(0.13) : Promise.all([s.after(o.stumt ? Promise.resolve() : say(num(k))), s.wait(BEAT)])); if (me !== this.job) return false;
    }
    await s.wait(0.25); return me === this.job;
  }
  ryd() { this.job++; for (const b of this.l) void this.s.tween(b, { scale: 0 }, 0.18).then(() => { b.dead = true; }); this.l = []; }
}

/** Regnestykket på en seddel: hvert tal står både som ciffer og som prikker i femmere, og de popper op ét for ét. */
export function stykke(s: Game, dele: (number | string)[], x: number, y: number, o: { z?: number; k?: number; straks?: boolean } = {}) {
  const b = dele.map((d) => (typeof d === 'number' ? 96 : 58)), W = b.reduce((a, c) => a + c, 0) + 44, cs = [PAL.blue, PAL.pink, PAL.green, PAL.purple, PAL.orange], t0 = o.straks ? -9 : s.t; let nr = 0; const farve = dele.map((d) => (typeof d === 'number' ? cs[nr++ % 5] : INK));
  const n = s.add((g) => {
    sprite(g, 'stykke' + W, W + 40, 170, (q) => { fill(q, box(-W / 2, -54, W, 124, 36), 'rgba(46,31,71,.12)'); clay(q, box(-W / 2, -62, W, 124, 36), '#fffaf0', -62, 62, 6); });
    let u = -W / 2 + 22; dele.forEach((d, i) => {
      const e = ease.back(clamp((s.t - t0 - 0.12 - i * 0.22) / 0.25)); u += b[i]; if (e <= 0) return; g.save(); g.translate(u - b[i] / 2, 0); g.scale(e, e);
      if (typeof d === 'number') { digits(g, d, 0, -16, 60, dark(farve[i], 0.12)); fives(g, d, 0, 34, d > 10 ? 4 : 5.6, farve[i]); } else if (d === '?') { digits(g, '?', 0, -2, 70, PAL.orange); } else digits(g, d, 0, -10, 50, 'rgba(59,47,74,.6)'); g.restore();
    });
  }, { x, y, z: o.z ?? 70, scale: 0 });
  void s.tween(n, { scale: o.k ?? 1 }, 0.3, ease.back); if (!o.straks) dele.forEach((_, i) => bell(523 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][i % 9] / 12), 0.18, 0.12 + i * 0.22, 0.5));
  return n;
}
export const vaek = (s: Game, n: Node | null | undefined, dur = 0.25) => { if (!n) return; n.enabled = false; void s.tween(n, { scale: 0 }, dur, ease.in).then(() => { n.dead = true; }); };
