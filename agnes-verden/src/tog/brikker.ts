import type { Node, Target } from '../engine/scene';
import type { Pt } from '../scenes/game';
import { sfx, type Line } from '../engine/audio';
import { sprite } from '../art/kit';
import { ease } from '../engine/util';
import type { Tog } from '../games/tog';
import { klods, maal, vender, type Form, type Moenster } from './former';

/** En klods på perronen. drej tæller ottendedele af en omgang; v er den drejning, man ser (den løber efter). */
export interface Brik { form: Form; farve: string; m: Moenster; r: number; drej: number; v: number; node?: Node; /** Egen størrelse til byggeklodser. */ w?: number; h?: number }
export const brik = (form: Form, farve: string, o: Partial<Brik> = {}): Brik => ({ form, farve, m: 'glat', r: 56, drej: 0, v: o.drej ?? 0, ...o });
/** Et sted at lægge en klods. ok: true, eller en venlig grund til, at den ikke passer. */
export interface Plads { x: number; y: number; r: number; fuld: boolean; skala: number; node?: Node; near?: boolean; ok: (b: Brik) => true | Line; fyld: (b: Brik) => void; /** Byggeklodser: forkerte pladser fanger kun helt tæt på. */ snaever?: boolean }
export const DREJ: Line = 'tog.drej.nej';
/** Drejningen skal passe med hullets. */
export const vendt = (b: Brik, drej: number): true | Line => (vender(b.form, b.drej, drej) ? true : DREJ);
export const navn = (f: Form) => `tog.f.${f}` as Line;

/**
 * Kernen i de fleste opgaver: klodser hopper ned på perronen, og hver plads skal have den rigtige.
 * trin: hvor meget et tryk drejer (0 = klodserne kan ikke drejes). Løftet indfries, når alle pladser er fyldt.
 */
export function laeg(s: Tog, brikker: Brik[], pladser: Plads[], o: { trin?: number; tegn?: (g: CanvasRenderingContext2D, b: Brik) => void; spred?: Pt[]; efter?: (p: Plads, b: Brik) => void; navne?: boolean } = {}): Promise<void> {
  const fri = new Set(brikker), P = o.spred ?? s.pladser(brikker.length), aabne = () => pladser.filter((p) => !p.fuld), t = (p: Plads): Target => p as unknown as Target;
  for (const p of pladser) (p as unknown as Target).open = () => !p.fuld;
  return new Promise<void>((done) => {
    brikker.forEach((b, i) => {
      const [w, h] = b.w ? [b.w, b.h!] : maal(b.form, b.r), k = Math.max(w, h), hs = b.w ? Math.min(160, 112 * Math.sqrt(k / 112)) / k : 1, hit = Math.max(120, (k + 14) * hs) / hs, key = `tog.k.${b.form}${b.farve}${b.m}${b.r}`;
      const n = (b.node = s.add((g) => { g.rotate((b.v * Math.PI) / 4); if (o.tegn) o.tegn(g, b); else sprite(g, key, b.r * 2.7, b.r * 2.7, (q) => klods(q, b.form, b.r, b.farve, { m: b.m })); }, { x: P[i].x, y: -100, z: 30 + i, scale: hs, hitW: hit, hitH: hit, tag: 'klods:' + b.form }));
      if (o.trin) s.drejer.set(n, () => { b.drej += o.trin!; sfx.tap(); s.hint && (s.idle = 0); void s.tween(b, { v: b.drej }, 0.22, ease.back); });
      n.drag = {
        home: { ...P[i], scale: hs }, accepts: (q) => (q as unknown as Plads).ok(b) === true,
        // Ligger to pladser oven i hinanden (sneglens hus), vinder den, der passer
        targets: () => aabne().sort((p, q) => +(q.ok(b) === true) - +(p.ok(b) === true)).map((p) => { if (p.snaever) p.r = p.ok(b) === true ? 92 : 40; return t(p); }),
        onPick: () => { if (o.navne) void s.sig(navn(b.form)); },
        onAccept: async (q) => {
          const p = q as unknown as Plads; if (p.fuld) { n.enabled = true; void s.sendHome(n); return; } p.fuld = true; fri.delete(b); s.drejer.delete(n);
          await s.tween(n, { x: p.x, y: p.y, scale: p.skala, rot: 0 }, 0.14); n.dead = true; p.fyld(b); p.node?.poke(5); s.right(p.x, p.y, b.farve, 0); o.efter?.(p, b);
          if (!aabne().length) { for (const x of fri) { x.node!.enabled = false; void s.tween(x.node!, { y: s.h + 160 }, 0.5, ease.in, 0.3).then(() => { x.node!.dead = true; }); } s.hint = null; s.robot = () => null; await s.wait(0.5); done(); }
        },
        onReject: (q) => { const p = q as unknown as Plads, g = p.ok(b); p.node?.poke(-4); s.wrong(g === true ? 'tog.nej' : g); },
      };
      void s.tween(n, { y: P[i].y }, 0.6, ease.bounce, 0.1 + i * 0.09).then(() => s.land_paa(n));
    });
    /** Næste rigtige skridt: drej eller læg. Bruges både af hånden og af robotten. */
    const naeste = (): { b: Brik; p: Plads; drej: boolean } | null => { for (const b of fri) if (b.node!.enabled && !s.drags.size) for (const p of aabne()) { const g = p.ok(b); if (g === true || (g === DREJ && o.trin)) return { b, p, drej: g !== true }; } return null; };
    s.hint = () => { const q = naeste(); return q && (q.drej ? { from: q.b.node! } : { from: q.b.node!, to: q.p }); };
    s.robot = () => {
      const q = naeste(); if (!q || q.b.node!.y < 0 || Math.abs(q.b.node!.y - q.b.node!.drag!.home.y) > 8 || Math.abs(q.b.node!.x - q.b.node!.drag!.home.x) > 8) return null; if (q.drej) return { tap: { x: q.b.node!.x, y: q.b.node!.y } };
      const f = aabne().find((p) => p !== q.p && p.ok(q.b) !== true && Math.hypot(p.x - q.p.x, p.y - q.p.y) > 100), fra = { x: q.b.node!.x, y: q.b.node!.y }; return { drag: [fra, { x: q.p.x, y: q.p.y }], ...(f && { wrong: { drag: [fra, { x: f.x, y: f.y }] as [Pt, Pt] } }) };
    };
  });
}
