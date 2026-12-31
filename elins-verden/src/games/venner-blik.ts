import type { G, Node } from '../engine/scene';
import type { BotMove } from '../scenes/game';
import { fx } from '../engine/particles';
import { bell, say, sfx, tone, type Line } from '../engine/audio';
import { TAU, dark, ease, lerp, light, pick, sample, shuffle } from '../engine/util';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, shadow, sprite } from '../art/kit';
import { bearThing } from '../art/things';
import { icon } from '../art/icons';
import type { DyrId } from '../art/dyr';
import type { Mood } from '../art/venner';
import { nyt, type Typer } from '../store';
import type { WordId } from '../words';
import { quiet } from './tal';
import { busk } from './venner-nye';
import { ball, shoutLines, type Act, type Venner } from './venner';

/** At se det fra en andens side: hvem har brug for hjælp, hvordan har de det hver især, hvad kan ræven se, og hvad tror kaninen? */
export type BType = 'hvem' | 'hver' | 'ser' | 'tror' | 'gemt';
export const BLIK: Typer<BType> = { hvem: [1, 5], hver: [4, 8], ser: [5, 8], tror: [6, 8], gemt: [6, 8] };
export type HverId = 'loeb' | 'ballon' | 'boeh' | 'vand' | 'gave';
/** To figurer, én hændelse, to følelser. foerst er den, der spørges til først. */
export const HVER: Record<HverId, { foerst: DyrId; foel: Mood[]; anden: DyrId; foel2: Mood[] }> = {
  loeb: { foerst: 'kanin', foel: ['glad'], anden: 'hund', foel2: ['ked', 'vred'] }, ballon: { foerst: 'killing', foel: ['ked', 'vred'], anden: 'gris', foel2: ['glad'] }, boeh: { foerst: 'pindsvin', foel: ['bange', 'vred'], anden: 'raev', foel2: ['glad'] },
  vand: { foerst: 'killing', foel: ['vred', 'ked'], anden: 'egern', foel2: ['glad'] }, gave: { foerst: 'raev', foel: ['ked', 'vred'], anden: 'kanin', foel2: ['glad'] },
};
const FLOK: DyrId[] = ['killing', 'kanin', 'hund', 'raev', 'egern', 'gris', 'pindsvin'], TING = ['aeble', 'lampe', 'krukke', 'hat', 'bog', 'blomst', 'krone', 'dukke', 'sko'] as const satisfies readonly WordId[];
export interface Hvem { type: 'hvem'; foel: Mood; flok: { who: DyrId; mood: Mood }[]; svar: number }
export interface Hver { type: 'hver'; id: HverId }
/** Reolen: rum nr. i ligger i kolonne i % kol. Et skjult rum har bagklædning, så det kun kan ses forfra. */
export interface Ser { type: 'ser'; kol: number; spg: 'ikke' | 'stor' | 'lille'; rum: { ting: WordId | 'bold'; str: number; skjult: boolean }[]; svar: number[] }
/** Bolden ligger først i kassen start, og bliver så flyttet. set: kaninen kiggede på imens. */
export interface Tror { type: 'tror'; n: number; start: number; flyt: { til: number; set: boolean }[]; svar: number }
export interface Gemt { type: 'gemt'; billede: WordId; indhold: WordId | 'froe'; valg: (WordId | 'froe')[]; svar: number }
export type BPlan = Hvem | Hver | Ser | Tror | Gemt;

export function lavBlik(type: BType, lv: number, vaelg: <T extends string>(navn: string, l: readonly T[]) => T = (_n, l) => pick(l)): BPlan {
  if (type === 'hvem') { const foel = vaelg('foel', lv < 2 ? ['ked', 'bange', 'vred'] as const : ['ked', 'bange', 'vred', 'glad'] as const), n = lv < 4 ? 3 : 4, andre: Mood[] = lv < 2 ? ['glad', 'glad'] : shuffle((['glad', 'ked', 'vred', 'bange'] as Mood[]).filter((m) => m !== foel)).slice(0, n - 1), M = shuffle([foel, ...andre]); return { type, foel, flok: sample(FLOK, n).map((who, i) => ({ who, mood: M[i] })), svar: M.indexOf(foel) }; }
  if (type === 'hver') return { type, id: vaelg('hver', Object.keys(HVER) as HverId[]) };
  if (type === 'ser') {
    const kol = lv < 6 ? 2 : 3, n = kol * 2, spg = lv < 7 ? 'ikke' : vaelg('ser', ['stor', 'lille', 'ikke'] as const); if (spg === 'ikke') { const k = lv < 6 ? 1 : lv < 8 ? 2 : 3, rum = shuffle(sample(TING, n).map((ting, i) => ({ ting: ting as WordId, str: 2, skjult: i < k }))); return { type, kol, spg, rum, svar: rum.flatMap((r, i) => (r.skjult ? [i] : [])) }; }
    // Den største (mindste) af alle ligger i et lukket rum. På trin 8 er den næste det også
    const bolde = lv < 8 ? 3 : 4, gemte = lv < 8 ? 1 : 2, S = lv < 8 ? [1, 2, 3] : [1, 2, 3, 4], ud = spg === 'stor' ? [...S].reverse() : S, rum = shuffle([...ud.map((str, i) => ({ ting: 'bold' as const, str, skjult: i < gemte })), ...sample(TING, n - bolde).map((ting, i) => ({ ting: ting as WordId, str: 2, skjult: i === 0 && Math.random() < 0.5 }))]);
    return { type, kol, spg, rum, svar: [rum.findIndex((r) => r.ting === 'bold' && r.str === ud[gemte])] };
  }
  if (type === 'tror') {
    const n = lv < 7 ? 2 : 3, start = Math.floor(Math.random() * n), flyt: Tror['flyt'] = []; let her = start, tror = start; const set = lv < 7 ? [false] : lv < 8 ? [Math.random() < 0.45] : pick([[true, false], [false, true], [false, false], [true, true]]);
    for (const s of set) { const til = pick([...Array(n).keys()].filter((i) => i !== her && (flyt.length === 0 || i !== start || n < 3))); flyt.push({ til, set: s }); her = til; if (s) tror = til; } return { type, n, start, flyt, svar: tror };
  }
  const billede = vaelg('gemt', ['is', 'krone', 'bog', 'aeble', 'ballon'] as const) as WordId, indhold = vaelg('inde', ['froe', 'sok', 'slange', 'banan'] as const) as WordId | 'froe', valg = shuffle([billede, indhold, pick((['hat', 'bus', 'fisk'] as WordId[]))]); return { type: 'gemt', billede, indhold, valg, svar: valg.indexOf(billede) };
}

interface Svar { n: Node; ok: boolean; klaret: boolean }
const KASSE = [PAL.red, PAL.blue, PAL.yellow];

/** Spiller én af opgaverne på Venneskovens scene. */
export class Blik {
  klar = false; private svar: Svar[] = []; private faerdig: (() => void) | null = null;
  constructor(private v: Venner) {}
  async spil(type: BType, lv: number) {
    const p = lavBlik(type, lv, (n, l) => nyt('venner.' + n, l));
    if (p.type === 'hvem') await this.hvem(p); else if (p.type === 'hver') await this.hver(p); else if (p.type === 'ser') await this.ser(p); else if (p.type === 'tror') await this.tror(p); else await this.gemt(p);
  }
  bot(strict = false): BotMove | null { const f = (ok: boolean) => this.svar.find((s) => s.ok === ok && !s.klaret && s.n.enabled)?.n, n = f(true), w = f(false), at = (q: Node) => ({ x: q.x, y: q.y + q.hitY * q.scale }); return n ? { tap: at(n), wrong: strict || !w ? undefined : { tap: at(w) } } : null; }
  /** Venter, til alle rigtige er fundet. nej: det, der vises og siges, når hun vælger noget andet. */
  private async find(l: { n: Node; ok: boolean }[], sp: Line[], nej: (n: Node) => Promise<void>) {
    const v = this.v; this.svar = l.map((s) => ({ ...s, klaret: false })); v.spoerg(sp); let miss = 0;
    for (const s of this.svar) { s.n.enabled = true; s.n.onDown = async () => {
      if (v.busy || !this.klar || s.klaret) return; s.n.poke(6);
      if (s.ok) { s.klaret = true; v.right(s.n.x, s.n.y + s.n.hitY * s.n.scale); if (this.svar.every((q) => !q.ok || q.klaret)) { this.klar = false; v.busy = true; this.faerdig?.(); } return; }
      v.busy = true; miss++; await nej(s.n); if (miss > 1) s.n.enabled = false; v.busy = false;
    }; }
    this.klar = true; v.busy = false; await new Promise<void>((r) => (this.faerdig = r)); this.faerdig = null; for (const s of this.svar) s.n.enabled = false; this.svar = [];
  }

  // ---- Hvem er ked af det? ----
  private async hvem(p: Hvem) {
    const v = this.v, y = v.gy, x0 = 216, W = v.w - x0 - 10, n = p.flok.length, dx = W / n, s = Math.min(1.42, dx / 158);
    const F = p.flok.map((f, i) => { const a = v.actor(f.who, x0 + dx * (i + 0.5), { mood: f.mood === 'glad' ? undefined : f.mood, s: s * (f.who === 'pindsvin' ? 1.15 : 1), y: y + 84 }); if (f.mood === 'glad') a.l.happy = true; a.node.hitW = 150; a.node.hitH = 200; a.node.hitY = -92; a.node.enabled = false; a.node.tag = 'ven:' + i; return a; }); v.lightUp(0.35); v.treat = 'hjerte';
    await this.find(F.map((a, i) => ({ n: a.node, ok: i === p.svar })), [`venner.hvem.${p.foel}`], async (n) => { v.wrong(`venner.${p.flok[F.findIndex((a) => a.node === n)].mood}`, `venner.hvem.${p.foel}`); await v.wait(1); });
    const a = F[p.svar], e = v.actor('elin', -140, { y: y + 88, z: 26 }); v.making = { k: 'foto', who: a.who };
    for (const q of F) if (q !== a) void v.tween(q.node, { alpha: 0.25 }, 0.4); await v.tween(a.node, { x: Math.max(a.node.x, 420) }, 0.3);
    if (p.foel === 'glad') { await v.walk(e, a.node.x - 170, 1); e.e!.react('cheer', 9); sfx.giggle(); for (let i = 0; i < 2; i++) { void v.hop(e, e.node.x, y + 88, 0.36, 50); await v.hop(a, a.node.x, y + 84, 0.36, 50); } } else await v.embrace(e, a, 1); await v.wait(0.5);
  }

  // ---- Hvordan har de det hver især? ----
  private async hver(p: Hver) {
    const v = this.v, H = HVER[p.id], x = v.cx, y = v.gy, A = v.air; v.treat = 'stjerne'; let a: Act, b: Act;
    if (p.id === 'loeb') {
      v.prop((g) => skammel(g, 1), { x: x - 110, y: y + 14, z: 20 }); v.prop((g) => skammel(g, 3), { x: x + 170, y: y + 14, z: 20 }); a = v.actor('kanin', x - 110, { y: y - 82, s: 1.25 }); b = v.actor('hund', x + 170, { y: y - 46, s: 1.3 }); v.prop((g) => { g.rotate(Math.sin(v.t * 2) * 0.05); pokal(g); }, { x: x - 235, y: y - 6, z: 26 });
    } else if (p.id === 'ballon') {
      a = v.actor('killing', x - 150); b = v.actor('gris', x + 170, { s: 1.4 }); v.prop((g) => { g.rotate(Math.sin(v.t * 1.6) * 0.08); snor(g, 130); g.scale(1.25, 1.25); bearThing(g, 'ballon', PAL.blue); }, { x: x + 300, y: y - 280, z: 23 });
      const f = v.prop((g) => { g.rotate(Math.sin(v.t * 2) * 0.16); snor(g, 90); g.scale(1.1, 1.1); bearThing(g, 'ballon', PAL.red); }, { x: x - 60, y: y - 160, z: 23 }); f.update = (dt) => { f.y -= dt * 70; f.x += Math.sin(v.t * 2) * 0.6; if (f.y < 80) f.alpha = Math.max(0, f.alpha - dt * 1.4); if (f.alpha <= 0) { f.y = y - 160; f.x = x - 60; f.alpha = 1; } };
    } else if (p.id === 'boeh') {
      a = v.actor('pindsvin', x - 160, { s: 1.7 }); b = v.actor('raev', x + 130, { face: -1 }); v.prop((g) => busk(g), { x: x + 215, y: y + 26, z: 27 }); v.prop((g) => { g.scale(-1, 1); shoutLines(g, v.t, 1); }, { x: x + 40, y: y - 170, z: 28 }); const n = b.node; n.update = ((old) => (dt: number) => { old?.(dt); if (!b.l.happy) n.y = y - Math.max(0, Math.sin(v.t * 3)) * 26; })(n.update);
    } else if (p.id === 'vand') {
      a = v.actor('killing', x - 150); b = v.actor('egern', x + 170, { face: -1 }); v.prop((g) => { g.scale(1.4, 1.4); g.rotate(-1.1); spand(g); }, { x: x + 62, y: y - 110, z: 27 });
      v.prop((g) => { for (let i = 0; i < 16; i++) { const k = (v.t * 1.1 + i / 16) % 1; fill(g, circle(lerp(x + 40, x - 150 + (i % 5) * 22 - 44, k), y - 120 - Math.sin(k * Math.PI) * (90 + (i % 3) * 26) - k * 60, 7 + (i % 3) * 2.5), `rgba(108,190,245,${1 - k * 0.5})`); } fill(g, oval(x - 150, y + 6, 110, 16), 'rgba(120,195,245,.7)'); }, { z: 26 });
    } else { a = v.actor('raev', x - 190); b = v.actor('kanin', x + 60); v.actor('elin', x + 270, { face: -1 }).e!.react('point', 99); v.prop((g) => gave(g), { x: x + 165, y: y + 8, z: 27 }); }
    v.lightUp(0.4); v.peg = a; await v.feeling(H.foel, `venner.hver.${p.id}`); v.busy = true; const F = (q: Act, m: Mood) => { if (m === 'glad') v.feelGood(q); else { q.mood = m; q.node.poke(6); } }; F(a, H.foel[0]); A.u = 1; await v.wait(0.5);
    v.peg = b; await v.feeling(H.foel2, 'venner.hver.anden'); v.busy = true; F(b, H.foel2[0]); v.making = { k: 'foto', who: a.who }; v.peg = null; await v.wait(0.4); await v.after(say('venner.hver.slut')); fx.hearts(x, y - 220, 6); await v.wait(0.3);
  }

  // ---- Hvad kan ræven se? ----
  private async ser(p: Ser) {
    const v = this.v, rk = 2, B = 250, c = Math.min(156, (v.w - 230 - B - 60) / p.kol, (v.h - 380) / rk), RW = p.kol * c, x = 236 + RW / 2, bund = v.gy + 112, top = bund - rk * c, cel = (i: number) => ({ x: x - RW / 2 + (i % p.kol + 0.5) * c, y: top + (Math.floor(i / p.kol) + 0.5) * c }), vis = { k: 0 }; v.treat = 'raev';
    const r = v.actor('raev', x, { y: top + 122, s: 1.7, z: 19 }); r.l.look = { x: 0, y: 1 };
    v.prop((g) => reol(g, p, c, v.t, false), { x, y: top + rk * c / 2, z: 24 });
    const N = p.rum.map((q, i) => { const o = cel(i); return v.prop((g) => { g.scale(c / 136, c / 136); ting(g, q.ting, q.str); }, { ...o, z: 25, hitW: c - 4, hitH: c - 4, tag: 'rum:' + i, enabled: false }); });
    // Boblen viser reolen, som ræven ser den bagfra: de lukkede rum er bare brædder, og alt er spejlvendt
    v.prop((g) => { if (vis.k <= 0.01) return; g.scale(vis.k, vis.k); const p0 = path((q) => { q.roundRect(-138, -120, 276, 240, 50); q.moveTo(-100, 0); q.lineTo(-136, 6); q.quadraticCurveTo(-160, 18, -184, 4); q.quadraticCurveTo(-168, 48, -100, 52); q.closePath(); }); g.save(); g.translate(0, 7); fill(g, p0, 'rgba(46,31,71,.2)'); g.restore(); fill(g, p0, '#ffffff'); const z = Math.min(236 / RW, 196 / (rk * c)); g.save(); g.scale(z, z); reol(g, p, c, v.t, true); p.rum.forEach((q, i) => { if (q.skjult) return; const o = cel(i); g.save(); g.translate(-(o.x - x), o.y - (top + rk * c / 2)); g.scale(c / 136, c / 136); ting(g, q.ting, q.str); g.restore(); }); g.restore(); }, { x: v.w - 160, y: Math.min(300, v.h * 0.4), z: 30 });
    v.lightUp(0.4); await v.wait(0.3); const blik = async (s: number) => { await v.tween(vis, { k: 1 }, 0.35, ease.back); await v.wait(s); await v.tween(vis, { k: 0 }, 0.25, ease.in); };
    await this.find(N.map((n, i) => ({ n, ok: p.svar.includes(i) })), [`venner.ser.${p.spg}`], async (n) => { const q = p.rum[N.indexOf(n)]; v.wrong(p.spg === 'ikke' ? 'venner.ser.kan' : q.skjult ? 'venner.ser.lukket' : 'try2'); await blik(2.6); });
    r.l.look = undefined; v.making = { k: 'foto', who: 'raev' };
    if (p.spg === 'ikke') { sfx.pop(); await blik(1.6); v.feelGood(r); sfx.giggle(); await v.wait(0.6); } else { const n = N[p.svar[0]]; n.z = 31; await v.tween(n, { x: r.node.x + 10, y: top - 70, scale: 1.15 }, 0.55, ease.inOut); sfx.coo(); v.feelGood(r); n.y = top - 70; fx.hearts(r.node.x, top - 130, 7); await v.wait(1); }
  }

  // ---- Hvor leder kaninen? ----
  private async tror(p: Tror) {
    const v = this.v, y = v.gy + 84, x0 = 330, W = v.w - x0 - 120, bx = (i: number) => x0 + W * ((i + 0.5) / p.n) + 20, laag = Array(p.n).fill(0) as number[]; v.treat = 'kanin';
    const K = Array.from({ length: p.n }, (_, i) => v.prop((g) => { g.scale(1.15, 1.15); kasse(g, KASSE[i], laag[i]); }, { x: bx(i), y: y + 30, z: 27, hitW: 170, hitH: 165, hitY: -58, tag: 'kasse:' + i, enabled: false })), bold = v.prop((g) => { g.scale(0.92, 0.92); ball(g, 0.3); }, { x: -100, y: y - 60, z: 26 });
    v.prop((g) => busk(g), { x: 262, y: y + 6, z: 23 }); const k = v.actor('kanin', 262, { y: y - 10, z: 22, s: 1.3 }), e = v.actor('egern', v.w + 190, { y: y - 12, z: 21, s: 1.3, face: -1 }), aab = (i: number, til: number) => { if (til) sfx.creak(); else sfx.tick(); const o = { k: laag[i] }; void v.tween(o, { k: til }, 0.25, ease.out); const n = K[i]; n.update = () => { laag[i] = o.k; }; return v.wait(0.27); };
    v.lightUp(0.35); bold.x = 330; const foelg = (q: Act) => { bold.update = () => { bold.x = q.node.x + 62 * q.face; bold.y = y - 72; }; }, ned = async (i: number) => { bold.update = undefined; await v.tween(bold, { x: bx(i), y: y - 130 }, 0.22, ease.out); sfx.plop(); await v.tween(bold, { y: y - 30 }, 0.2, ease.in); bold.alpha = 0; await aab(i, 0); };
    // Kaninen lægger bolden og går om bag busken
    foelg(k); void v.ask('venner.tror.a'); await v.walk(k, bx(p.start) - 105, 1); await aab(p.start, 1); await ned(p.start); await v.walk(k, -150, 1.1); let her = p.start;
    for (const m of p.flyt) {
      await quietAt(v); if (m.set) { k.node.x = 262; k.node.scale = 0.85; k.face = 1; k.l.look = { x: 1, y: 0 }; k.node.y = y + 40; await v.tween(k.node, { y: y - 30, scale: 1.15 }, 0.35, ease.back); sfx.pop(); void v.ask('venner.tror.kig'); } else void v.ask('venner.tror.ikke'); await v.wait(0.4);
      await v.walk(e, bx(her) + 105, 1); e.face = -1; await aab(her, 1); bold.alpha = 1; bold.x = bx(her); bold.y = y - 30; await v.tween(bold, { y: y - 130 }, 0.25, ease.out); await aab(her, 0); foelg(e); await v.walk(e, bx(m.til) + 105, 0.8); e.face = -1; await aab(m.til, 1); await ned(m.til); sfx.giggle(); her = m.til; await quietAt(v); await v.walk(e, v.w + 190, 0.8);
      if (m.set) { await v.tween(k.node, { y: y + 40, scale: 0.85 }, 0.2, ease.in); k.node.x = -150; }
    }
    k.l.look = undefined; k.node.y = y - 10; k.node.scale = 1.3; await v.walk(k, 262, 0.7); k.face = 1; k.node.poke(6); await quietAt(v);
    await this.find(K.map((n, i) => ({ n, ok: i === p.svar })), ['venner.tror.c'], async () => { v.wrong('venner.tror.nej', 'venner.tror.c'); k.node.poke(9); await v.wait(1.6); });
    await v.walk(k, bx(p.svar) - 105, 0.8); await aab(p.svar, 1); v.making = { k: 'foto', who: 'kanin' };
    if (p.svar !== her) { tone(520, { to: 300, dur: 0.4, vol: 0.25 }); k.l.look = { x: 0.6, y: 0.9 }; k.node.poke(8); await v.after(say('venner.tror.slut')); await v.walk(e, bx(her) + 105, 0.8); e.face = -1; await aab(her, 1); k.l.look = undefined; k.face = bx(her) > k.node.x ? 1 : -1; }
    bold.update = undefined; bold.alpha = 1; bold.x = bx(her); bold.y = y - 30; await v.tween(bold, { y: y - 150 }, 0.35, ease.back); bell(880, 0.3); v.feelGood(k); e.l.happy = true; fx.sparkle(bold.x, bold.y, '#ffd75e', 12); await v.wait(0.9);
  }

  // ---- Hvad tror kaninen, der er i kassen? ----
  private async gemt(p: Gemt) {
    const v = this.v, x = v.cx + 60, y = v.gy + 14, o = { laag: 0, op: 0 }; v.treat = 'gave';
    v.prop((g) => { g.scale(1.5, 1.5); kasse(g, PAL.purple, o.laag, p.billede); }, { x, y, z: 25, tag: 'gaadekassen' }); v.prop((g) => { if (o.op <= 0) return; g.beginPath(); g.rect(-200, -400, 400, 270); g.clip(); g.translate(0, lerp(-40, -190, o.op) - (o.op > 0.9 ? Math.abs(Math.sin(v.t * 4)) * 12 : 0)); g.scale(1.1, 1.1); inde(g, p.indhold); }, { x, y, z: 24 }); v.lightUp(0.35);
    void v.ask('venner.gemt.a'); await v.wait(1.8); sfx.creak(); await v.tween(o, { laag: 1 }, 0.3); sfx.boing(); await v.tween(o, { op: 1 }, 0.35, ease.back); await v.wait(1.6); await quietAt(v); await v.tween(o, { op: 0 }, 0.25, ease.in); await v.tween(o, { laag: 0 }, 0.2); sfx.tick();
    const k = v.actor('kanin', v.w + 170, { face: -1 }); await v.walk(k, x + 245, 1); k.face = -1; k.l.look = { x: 0.8, y: 0.6 };
    // Tre tankebobler nederst
    const W = (v.w - 236) / 3, s = Math.min(1.1, W / 250), N = p.valg.map((w, i) => { const n = v.prop((g) => tanke(g, w), { x: 222 + W * (i + 0.5), y: v.h - 106, z: 60, scale: 0, hitW: 210, hitH: 172, tag: 'tanke:' + w, enabled: false }); void v.tween(n, { scale: s }, 0.4, ease.back, i * 0.08); return n; });
    await this.find(N.map((n, i) => ({ n, ok: i === p.svar })), ['venner.gemt.b'], async () => { v.wrong('venner.gemt.nej', 'venner.gemt.b'); await v.wait(1.4); });
    for (const n of N) void v.tween(n, { scale: 0 }, 0.25, ease.in); v.making = { k: 'foto', who: 'kanin' }; await v.walk(k, x + 180, 0.4); k.face = -1; sfx.creak(); await v.tween(o, { laag: 1 }, 0.25); sfx.boing(); void v.tween(o, { op: 1 }, 0.3, ease.back); k.node.poke(14); await v.hop(k, x + 225, k.node.y, 0.35, 70); await v.wait(0.4); v.feelGood(k); sfx.giggle(); await v.wait(1);
  }
}
/** Lader en replik blive færdig, før der sker mere. */
const quietAt = async (v: Venner) => { await v.after(quiet(v)); };

// ---- Tegning ----
const snor = (g: G, l: number) => line(g, 'rgba(90,70,110,.55)', 4, (q) => { q.moveTo(0, 50); q.quadraticCurveTo(14, 50 + l * 0.5, -10, 50 + l); });
function skammel(g: G, n: 1 | 3) { const h = n === 1 ? 96 : 62; clay(g, box(-76, -h, 152, h, 12), n === 1 ? '#ffcb3a' : '#e8a26a', -h, 0, 6); line(g, '#fffaf0', n === 1 ? 11 : 8, (q) => { if (n === 1) { q.moveTo(-9, -h / 2 - 14); q.lineTo(3, -h / 2 - 24); q.lineTo(3, -h / 2 + 22); } else { q.moveTo(-10, -h / 2 - 16); q.bezierCurveTo(14, -h / 2 - 24, 14, -h / 2, -1, -h / 2 - 1); q.bezierCurveTo(18, -h / 2 - 1, 16, -h / 2 + 24, -11, -h / 2 + 15); } }); }
function pokal(g: G) { shadow(g, 0, 2, 40); clay(g, box(-26, -16, 52, 18, 6), '#8a5a3a', -16, 2, 2); clay(g, box(-7, -44, 14, 32, 4), '#f0b740', -44, -12, 2); for (const s of [-1, 1]) line(g, '#f0b740', 8, (q) => q.arc(s * 34, -84, 15, 0, TAU)); clay(g, path((p) => { p.moveTo(-38, -112); p.lineTo(38, -112); p.bezierCurveTo(36, -60, 20, -44, 0, -42); p.bezierCurveTo(-20, -44, -36, -60, -38, -112); }), '#ffcb3a', -112, -42, 5); gloss(g, -18, -90, 6, 14, 0.1, 0.6); }
function spand(g: G) { clay(g, path((p) => { p.moveTo(-26, -28); p.lineTo(26, -28); p.lineTo(20, 28); p.quadraticCurveTo(0, 36, -20, 28); p.closePath(); }), '#5aa9f0', -28, 34, 4); fill(g, oval(0, -28, 26, 8), '#bfe6fb'); }
function gave(g: G) { shadow(g, 0, 2, 48); clay(g, box(-42, -70, 84, 72, 9), PAL.pink, -70, 2, 5); fill(g, box(-9, -70, 18, 72, 0), PAL.yellow); clay(g, box(-49, -84, 98, 22, 8), light(PAL.pink, 0.2), -84, -62, 3); for (const s of [-1, 1]) clay(g, oval(s * 19, -96, 20, 12, s * 0.4), PAL.yellow, -108, -84, 3); }
function ting(g: G, w: WordId | 'bold', str: number) { if (w === 'bold') { const s = [0, 0.42, 0.72, 1.06, 1.4][str]; g.translate(0, 56 - 38 * s); g.scale(s, s); ball(g, 0.35); } else sprite(g, 'vnting' + w, 130, 130, (q) => { q.translate(0, 4); q.scale(0.86, 0.86); icon(q, w); }); }
/** Reolen midt på origo. bag: set bagfra, hvor de lukkede rum er brædder. */
function reol(g: G, p: Ser, c: number, t: number, bag: boolean) {
  const W = p.kol * c, H = 2 * c, T = 13; void t; if (!bag) shadow(g, 0, H / 2 + 6, W * 0.45, 0.2);
  p.rum.forEach((r, i) => { const k = i % p.kol, x = (bag ? p.kol - 1 - k : k) * c - W / 2, y = Math.floor(i / p.kol) * c - H / 2; if (r.skjult) { fill(g, box(x, y, c, c, 0), bag ? '#c98f4f' : '#8f5bd6'); if (bag) { for (const o of [0.25, 0.5, 0.75]) line(g, 'rgba(120,70,20,.45)', 4, (q) => { q.moveTo(x + c * o, y); q.lineTo(x + c * o, y + c); }); } else for (let j = 0; j < 9; j++) fill(g, circle(x + c * (0.2 + (j % 3) * 0.3), y + c * (0.2 + Math.floor(j / 3) * 0.3), 5), 'rgba(255,255,255,.28)'); } else fill(g, box(x, y, c, c, 0), bag ? '#d9f0fb' : 'rgba(255,255,255,.12)'); });
  for (let i = 0; i <= p.kol; i++) clay(g, box(-W / 2 + i * c - T / 2, -H / 2 - T / 2, T, H + T, 6), '#d99a5f', -H / 2, H / 2, 2); for (let j = 0; j <= 2; j++) clay(g, box(-W / 2 - T, -H / 2 + j * c - T / 2, W + T * 2, T, 6), '#e6ab70', -H / 2 + j * c - T / 2, -H / 2 + j * c + T / 2, 2);
}
/** Kassen med låg, der vipper op. billede: tegningen uden på den. */
function kasse(g: G, c: string, aaben: number, billede?: WordId) {
  shadow(g, 0, 2, 76, 0.22); if (aaben > 0) fill(g, oval(0, -94, 60, 14), dark(c, 0.55)); clay(g, box(-66, -94, 132, 96, 12), c, -94, 2, 7); if (billede) { clay(g, box(-40, -82, 80, 74, 12), '#fffaf0', -82, -8, 3); g.save(); g.translate(0, -44); g.scale(0.52, 0.52); icon(g, billede); g.restore(); } else for (const x of [-34, 0, 34]) fill(g, circle(x, -46, 9), 'rgba(255,255,255,.5)');
  g.save(); g.translate(-70, -94); g.rotate(-1.75 * aaben); clay(g, box(-4, -20, 148, 26, 9), light(c, 0.18), -20, 6, 4); g.restore();
}
function inde(g: G, w: WordId | 'froe') {
  if (w !== 'froe') { icon(g, w); return; }
  clay(g, oval(0, 18, 50, 36), '#6cc65f', -18, 54, 6); fill(g, oval(0, 28, 30, 22), '#d9f2b8'); for (const s of [-1, 1]) { clay(g, circle(s * 26, -26, 20), '#6cc65f', -46, -6, 4); fill(g, circle(s * 26, -28, 13), '#fff'); fill(g, circle(s * 25, -27, 7), '#3b2f4a'); clay(g, oval(s * 46, 48, 20, 10), '#57b35f', 38, 58, 2); } line(g, '#2f7a45', 5, (q) => { q.moveTo(-24, 6); q.quadraticCurveTo(0, 22, 24, 6); });
}
function tanke(g: G, w: WordId | 'froe') { sprite(g, 'vntanke' + w, 250, 210, (q) => { const p = path((c) => { for (const [x, y, r] of [[-58, 0, 46], [-20, -26, 52], [34, -22, 50], [64, 8, 40], [0, 22, 54]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } }); q.save(); q.translate(0, 7); fill(q, p, 'rgba(46,31,71,.22)'); q.restore(); fill(q, p, '#ffffff'); q.translate(0, -2); inde(q, w); }); }
