import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { box, circle, clay, fill, gloss, line, live, path, shadow, sprite } from '../art/kit';
import { crown, glow, lin } from '../art/envs';
import { sprite2 } from '../art/places';
import { FIGURER, prikker, stykke, tegnFigur, type Punkt, type Stjernefigur } from '../art/skriv';
import { bell, say, sfx, type Line } from '../engine/audio';
import { TAU, alpha, clamp, dist, ease, lerp, pick, rand, seeded, shuffle } from '../engine/util';
import { nyt, opgave, store, type Typer } from '../store';
import { letter, num } from '../words';
import { quiet } from './rim';

// ---- Opgaverne (ren regning, prøvet af i tests) ----
export type Slags = 'prikker' | 'tal' | 'abc' | 'to' | 'fra' | 'bag' | 'spring' | 'bland' | 'gaet';
export const TYPER: Typer<Slags> = { prikker: [1, 2], tal: [1, 3], abc: [1, 5], to: [2, 8], fra: [3, 6], bag: [4, 7], spring: [5, 8], bland: [6, 8], gaet: [7, 8] };
export const ABC = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ'];
/** En række: det, der står på stjernerne, i den rækkefølge de skal forbindes. vist = så mange har Dryp allerede forbundet. */
export interface Raekke { ord: string[]; vist: number; bag?: boolean; trin?: number; pip?: boolean }
export interface Opgave { slags: Slags; raekker: Raekke[]; /** Stjerner, der ikke er med. */ lok: string[] }
const tal = (a: number, b: number, trin = 1) => { const r: string[] = []; for (let n = a; trin > 0 ? n <= b : n >= b; n += trin) r.push('' + n); return r; };
const midt = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const bogst = (fra: number, n: number) => ABC.slice(fra, fra + n);
export function lav(slags: Slags, lv: number): Opgave {
  const R = (ord: string[], o: Partial<Raekke> = {}): Raekke => ({ ord, vist: 0, ...o }), lok = (r: string[], n: number, max = 20) => shuffle(tal(1, max).filter((v) => !r.includes(v))).slice(0, n);
  switch (slags) {
    case 'prikker': return { slags, raekker: [R(tal(1, 5 + (lv > 1 ? 1 : 0)), { pip: true })], lok: [] };
    case 'tal': return { slags, raekker: [R(tal(1, [6, 9, 12][lv - 1] ?? 12))], lok: [] };
    case 'abc': return { slags, raekker: [R(lv < 4 ? bogst(0, [5, 7, 9][lv - 1]) : bogst(pick(lv < 5 ? [0, 0, 3, 6] : [4, 8, 11, 19]), lv < 5 ? 11 : 10))], lok: [] };
    case 'fra': { const a = [midt(3, 5), midt(5, 8), midt(7, 9), midt(8, 10)][clamp(lv - 3, 0, 3)]; return { slags, raekker: [R(tal(a, a + [8, 9, 10, 10][clamp(lv - 3, 0, 3)]))], lok: lv > 4 ? [a - 1, a - 2].map(String) : [] }; }
    case 'bag': { const a = [8, 10, 12, midt(16, 20)][clamp(lv - 4, 0, 3)]; return { slags, raekker: [R(tal(a, Math.max(1, a - 11), -1), { bag: true, trin: -1 })], lok: [] }; }
    case 'spring': { const [a, t, z] = lv < 6 ? [2, 2, 16] : lv < 7 ? pick([[2, 2, 20], [1, 2, 17]]) : pick([[1, 2, 19], [3, 3, 18], [4, 2, 20], [2, 3, 20]]), r = tal(a, z, t); return { slags, raekker: [R(r, { trin: t })], lok: lok(r, lv < 6 ? 3 : 5, z) }; }
    case 'bland': { const n = lv < 7 ? 5 : 6, f = lv < 8 ? 0 : midt(2, 6); return { slags, raekker: [R(Array.from({ length: n }, (_, i) => ['' + (f + i + 1), ABC[f + i]]).flat())], lok: [] }; }
    case 'gaet': { const r = lv < 8 ? pick([tal(midt(1, 2), 17, 2), tal(midt(1, 3), 20, 3), tal(20, 4, -2)]) : pick([tal(midt(18, 20), 1, -3), ['1', '2', '4', '5', '7', '8', '10', '11', '13'], ['1', '3', '4', '6', '7', '9', '10', '12', '13'], ['2', '3', '5', '6', '8', '9', '11', '12', '14'], tal(2, 20, 3)]); return { slags, raekker: [R(r, { vist: r[1] === '2' || r[2] === '4' && r[1] === '3' || r[1] === '3' && r[0] === '2' ? 4 : 3 })], lok: lok(r, 4) }; }
    case 'to': {
      const n = [4, 5, 6, 6, 7, 7, 7][clamp(lv - 2, 0, 6)], a = R(tal(1, n)), b = lv < 5 ? R(tal(1, n - (lv > 2 ? 1 : 0))) : lv < 7 ? R(bogst(0, n - 1)) : lv < 8 ? R(tal(n, 1, -1), { bag: true, trin: -1 }) : R(tal(2, 14, 2), { trin: 2 });
      return { slags, raekker: lv === 6 ? [R(tal(4, 4 + n - 1)), b] : lv > 7 ? [R(tal(12, 6, -1), { bag: true, trin: -1 }), b] : [a, b], lok: [] };
    }
  }
}
/** Hvor mange prikker figuren har plads til, så de aldrig ligger for tæt til en lille finger. */
const PLADS: Record<string, number> = { raket: 11, ugle: 12, giraf: 16, svane: 17, fisk: 17 };
const FARVE = ['#ffd24a', '#7fd6ff'], BLOED = ['#fff3b0', '#d6f3ff'];

interface Stj { x: number; y: number; ord: string; fig: number; i: number; /** Stregen frem til prikken. */ k: number; hop: number; on: boolean; ny: number }
interface Billede { f: Stjernefigur; K: Punkt[]; idx: number[]; dots: Stj[]; naest: number; x: number; y: number; s: number; flip: number; r: Raekke; luk: number; vaagen: number; pip: number; c: number }
interface Pen { x: number; y: number; fig: number; over: Stj | null; dw: number; sagt: boolean }

/** Stjernebilleder: træk fra stjerne til stjerne i den rigtige rækkefølge, og figuren vågner på himlen. */
export class Prik extends Game {
  id = 'skriv' as const; rounds = 4; maxLevel = 8; need = 2;
  private b: Billede[] = []; private lok: Stj[] = []; private job!: Opgave; private pens = new Map<number, Pen>(); private aktiv = 0;
  private klar = false; private faerdig: (() => void) | null = null; private daemp = 0; private fejl: Stj | null = null; private galleri: Node[] = []; private ramt = 0; private skud: { x: number; y: number; t: number } | null = null; private skudAt = 6;
  private get felt() { return { x0: 214, x1: this.w - 146, y0: 84, y1: this.h - 122 }; }

  setup() { this.add((g) => this.himmel(g), { z: 10 }); this.add((g) => this.raekken(g), { z: 12 }); }

  private figur(n: number, brugt: string[]) { const L = FIGURER.filter((f) => (PLADS[f.id] ?? 20) >= n && !brugt.includes(f.id)).map((f) => f.id); const v = nyt('skriv.prik.figur', L); return FIGURER.find((f) => f.id === v)!; }
  async round(i: number) {
    const lv = this.level, slags = opgave('skriv.prik', TYPER, lv); this.job = lav(slags, lv); this.pens.clear(); this.daemp = 0; this.fejl = null; this.ramt = 0; this.aktiv = 0;
    this.stil(); const { f } = this.b[0]; this.treat = this.b.map((q) => q.f.gave).find((v) => v && !store.stickers.includes(v)) ?? f.gave ?? null; this.making = { k: 'skilt', text: f.ord };
    const alle = [...this.b.flatMap((q) => q.dots), ...this.lok]; for (const [j, d] of shuffle(alle).entries()) void this.tween(d, { ny: 1 }, 0.45, ease.back, 0.05 + j * 0.035).then(() => { if (j % 3 === 0) bell(1568 + j * 30, 0.05); });
    await this.wait(0.4 + alle.length * 0.035);
    // Dryp begynder selv, når reglen skal gættes
    for (const [k, q] of this.b.entries()) for (let j = 0; j < q.r.vist; j++) { if (!j) { void say('skriv.p.gaet'); this.dryp.react('point', 2); } await this.wait(j ? 0.5 : 0.7); this.taend(k, false); }
    this.hint = () => { const q = this.b[this.aktiv].naest < this.b[this.aktiv].dots.length ? this.b[this.aktiv] : this.b.find((v) => v.naest < v.dots.length); if (!q) return null; const til = q.dots[q.naest], fra = q.dots[q.naest - 1]; return fra ? { from: fra, to: til } : { from: til }; };
    const done = new Promise<void>((r) => (this.faerdig = r)); this.klar = true; void this.ask(...this.sig(i)); await done; this.hint = null;
    await this.vaagn(); if (i === this.rounds - 1) await this.finale();
  }
  /** Figur, plads og stjerner. To figurer må gerne flettes ind i hinanden, men aldrig så to stjerner ligger tæt. */
  private stil() {
    const F = this.felt, W = F.x1 - F.x0, H = F.y1 - F.y0, cx = (F.x0 + F.x1) / 2, cy = (F.y0 + F.y1) / 2, to = this.job.raekker.length > 1, brugt: string[] = [];
    const raa = this.job.raekker.map((r) => { const f = this.figur(r.ord.length + (to ? 4 : 0), brugt); brugt.push(f.id); const flip = Math.random() < 0.5 ? -1 : 1, o = f.o.map((p) => ({ ...p, x: p.x * flip })), xs = o.map((p) => p.x), ys = o.map((p) => p.y), q = prikker(o, r.ord.length, Math.random() < 0.5 ? 1 : -1, Math.random()), bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys); return { f, r, flip, q, bw, bh, mx: (Math.max(...xs) + Math.min(...xs)) / 2, my: (Math.max(...ys) + Math.min(...ys)) / 2 }; });
    let bedst: { x: number; y: number; s: number }[] = [], bv = -1;
    for (let n = 0; n < (to ? 90 : 1); n++) {
      const p = raa.map((v, k) => { const s = Math.min(1.36, (W - 70) / v.bw * (to ? 0.68 : 1), (H - 70) / v.bh * (to ? 0.78 : 1)), rx = (W - 60 - v.bw * s) / 2, ry = Math.max(0, (H - 60 - v.bh * s) / 2); return { s, x: cx + (to ? (k ? 1 : -1) * rx * rand(1, 0.62) : 0) - v.mx * s, y: cy + (to ? rand(ry, -ry) : 0) - v.my * s }; });
      const pts = raa.flatMap((v, k) => v.q.idx.map((j) => ({ x: p[k].x + v.q.kurve[j].x * p[k].s, y: p[k].y + v.q.kurve[j].y * p[k].s }))); let m = Infinity; for (let a = 0; a < pts.length; a++) for (let c = a + 1; c < pts.length; c++) m = Math.min(m, dist(pts[a].x, pts[a].y, pts[c].x, pts[c].y));
      if (m > bv) { bv = m; bedst = p; } if (bv > 96 && n > 12) break;
    }
    const cs = Math.random() < 0.5 ? [0, 1] : [1, 0];
    this.b = raa.map((v, k) => { const p = bedst[k], K = v.q.kurve.map((o) => ({ x: p.x + o.x * p.s, y: p.y + o.y * p.s })); return { f: v.f, K, idx: v.q.idx, r: v.r, naest: 0, ...p, flip: v.flip, luk: 0, vaagen: 0, pip: 0, c: to ? cs[k] : 0, dots: v.q.idx.map((j, i) => ({ ...K[j], ord: v.r.ord[i], fig: k, i, k: 0, hop: 0, on: false, ny: 0 })) }; });
    // De stjerner, der ikke er med, får de ledige pladser
    this.lok = []; const optaget: Pt[] = this.b.flatMap((q) => q.dots), linjer = this.b.flatMap((q) => q.K.filter((_, i) => i % 3 === 0)); for (const ord of this.job.lok) { let b: Pt | null = null, m = 0; for (let n = 0; n < 160; n++) { const p = { x: rand(F.x1 - 30, F.x0 + 30), y: rand(F.y1 - 30, F.y0 + 30) }, d = Math.min(...optaget.map((q) => dist(p.x, p.y, q.x, q.y)), 34 + Math.min(...linjer.map((q) => dist(p.x, p.y, q.x, q.y)))); if (d > m) { m = d; b = p; } if (m > 130) break; } if (b && m > 88) { optaget.push(b); this.lok.push({ ...b, ord, fig: -1, i: -1, k: 0, hop: 0, on: false, ny: 0 }); } }
  }
  /** Bogstav eller tal som tale. */
  private navn(ord: string): Line { return /\d/.test(ord) ? num(+ord) : letter(({ Æ: 'ae', Ø: 'oe', Å: 'aa' } as Record<string, string>)[ord] ?? ord.toLowerCase()); }
  private sig(i: number): Line[] {
    const q = this.b[0].r, a = this.navn(q.ord[0]), hej: Line[] = !i && (store.plays['skriv.prik'] ?? 1) <= 2 ? ['skriv.p.hej'] : [];
    switch (this.job.slags) { case 'to': return [...hej, 'skriv.p.to']; case 'abc': return [...hej, 'skriv.p.abc', a]; case 'bag': return ['skriv.p.bag', a]; case 'spring': return ['skriv.p.spring', ...q.ord.slice(0, 3).map((o) => this.navn(o))]; case 'bland': return ['skriv.p.bland', ...q.ord.slice(0, 4).map((o) => this.navn(o))]; case 'gaet': return ['skriv.p.gaet']; case 'prikker': return [...hej, 'skriv.p.prikker', a]; default: return [...hej, 'skriv.p.traek', a]; }
  }

  // ---- Fingeren ----
  /** Stjernen under fingeren. Er den næste rigtige lige så tæt på, er det den, hun mener. */
  private under(x: number, y: number, r: number): Stj | null {
    let b: Stj | null = null, m = r; for (const d of [...this.b.flatMap((q) => q.dots), ...this.lok]) { const v = dist(x, y, d.x, d.y) - (!d.on && d.fig >= 0 && this.b[d.fig].naest === d.i ? 14 : 0) + (d.on ? 12 : 0); if (v < m) { m = v; b = d; } } return b;
  }
  rawDown(id: number, x: number, y: number) {
    if (!this.klar) { this.kild(x, y); return true; }
    const p: Pen = { x, y, fig: -1, over: null, dw: 0, sagt: false }, d = this.under(x, y, 66); this.pens.set(id, p); if (!d) return true;
    if (d.on) { p.fig = d.fig; this.aktiv = d.fig; d.hop = 1; sfx.tick(); if (this.b[d.fig].naest - 1 !== d.i) void say(this.navn(d.ord)); return true; }
    if (d.fig >= 0 && this.b[d.fig].naest === d.i) { p.fig = d.fig; this.taend(d.fig); } else p.over = d;
    return true;
  }
  rawMove(id: number, x: number, y: number) {
    const p = this.pens.get(id); if (!p || !this.klar) return; const d0 = dist(x, y, p.x, p.y), n = Math.max(1, Math.ceil(d0 / 26)), x0 = p.x, y0 = p.y;
    for (let i = 1; i <= n && this.klar; i++) {
      p.x = lerp(x0, x, i / n); p.y = lerp(y0, y, i / n); const d = this.under(p.x, p.y, 46); if (!d || d.on) { p.over = null; p.sagt = false; continue; }
      if (d.fig >= 0 && this.b[d.fig].naest === d.i && (p.fig < 0 || p.fig === d.fig)) { p.fig = d.fig; p.over = null; this.taend(d.fig); } else if (d !== p.over) { p.over = d; p.dw = 0; p.sagt = false; d.hop = 0.5; }
    }
    if (Math.random() < 0.5) fx.emit({ x, y, vx: rand(30, -30), vy: rand(30, -30), life: 0.5, size: rand(13, 6), color: BLOED[this.b[Math.max(0, p.fig)]?.c ?? 0], kind: 'star' });
  }
  rawUp(id: number) { const p = this.pens.get(id); this.pens.delete(id); if (p?.over && !p.sagt && this.klar && !p.over.on) this.nej(p.over, p); }

  /** Næste stjerne i figur k bliver tændt. */
  private taend(k: number, stemme = true) {
    const q = this.b[k], d = q.dots[q.naest++]; d.on = true; d.hop = 1; this.aktiv = k; this.ramt = 0; this.daemp = 0; this.idle = 0; if (d.i) void this.tween(d, { k: 1 }, 0.32, ease.out); else d.k = 1;
    const st = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; bell(523.25 * 2 ** ((st[Math.round((d.i / Math.max(1, q.dots.length - 1)) * 10)] - (k ? 5 : 0)) / 12), 0.34); fx.sparkle(d.x, d.y, FARVE[q.c], 7, 170); this.dryp.react('point', 0.5);
    if (stemme) void say(this.navn(d.ord));
    if (q.naest === q.dots.length) { void this.tween(q, { luk: 1 }, 0.4, ease.out, 0.2); if (this.b.every((v) => v.naest === v.dots.length)) { this.klar = false; this.pens.clear(); if (this.b.reduce((n, v) => n + v.dots.length, 0) > 8) this.mistakes = Math.max(0, this.mistakes - 1); /* ét smut i en lang række er ingen fejl */ this.faerdig?.(); } else { this.aktiv = this.b.findIndex((v) => v.naest < v.dots.length); sfx.yes(); } }
  }
  private nej(d: Stj, p?: Pen) {
    if (p) p.sagt = true; this.fejl = d; d.hop = 1; const q = this.b[p && p.fig >= 0 ? p.fig : d.fig >= 0 && this.b[d.fig].naest < this.b[d.fig].dots.length ? d.fig : this.aktiv], sidst = q.dots[q.naest - 1], foerste = this.ramt++ === 0;
    // Den samme stjerne giver kun én fejl, uanset hvor mange gange der prøves
    if (!foerste) this.mistakes--;
    const farve = p && p.fig >= 0 && d.fig >= 0 && d.fig !== p.fig, m = this.ramt; if (m > 1) this.daemp = Math.max(this.daemp, m > 2 ? 2 : 1);
    this.wrong(...((m > 2 ? ['skriv.p.se'] : farve ? ['skriv.p.farve'] : !sidst ? ['skriv.p.begynd', this.navn(q.dots[0].ord)] : q.r.bag ? ['skriv.p.foer', this.navn(sidst.ord)] : this.job.slags === 'gaet' ? ['skriv.p.kig', ...q.dots.slice(Math.max(0, q.naest - 3), q.naest).map((v) => this.navn(v.ord))] : q.r.trin ? ['skriv.p.over', this.navn(sidst.ord)] : ['skriv.p.efter', this.navn(sidst.ord)]) as Line[])); if (m > 2) this.idle = 9;
  }
  /** En figur, der er vågen, kan kildes. */
  private kild(x: number, y: number) { for (const q of this.b) if (q.vaagen > 0.9 && dist(x, y, q.x, q.y) < 250 * q.s) { q.pip = 1; q.f.lyd(); fx.hearts(x, y, 4); return; } }

  private async vaagn() {
    await quiet(this, 1.2); this.right(this.b[0].x, this.b[0].y, FARVE[this.b[0].c]); sfx.magic(); for (const q of this.b) for (let i = 0; i < q.K.length; i += 9) fx.emit({ x: q.K[i].x, y: q.K[i].y, vx: (q.x - q.K[i].x) * 0.5, vy: (q.y - q.K[i].y) * 0.5, life: rand(1, 0.5), size: rand(20, 10), color: pick(['#fff', FARVE[q.c], BLOED[q.c]]), kind: 'star' });
    await this.wait(0.25);
    for (const q of this.b) { void this.tween(q, { vaagen: 1 }, 0.95, ease.out); q.pip = 1; void this.wait(0.3).then(() => q.f.lyd()); await this.wait(0.35); const t = this.after(say(q.f.navn)); await Promise.all([t, this.wait(1.5)]); }
    if (this.b.length > 1) { fx.hearts((this.b[0].x + this.b[1].x) / 2, this.h * 0.35, 8); sfx.giggle(); await this.wait(0.7); }
    // Figuren flytter op i kanten af himlen og bliver der resten af besøget
    sfx.whoosh(); for (const q of this.b) { const n = this.galleri.length, til = { x: this.w - 64, y: 140 + n * 92 }, s0 = q.s; const node = this.add((g) => { g.scale(q.flip, 1); live(g, 'prgal' + n, 700, 560, (v) => tegnFigur(v, q.f, this.t + n), 0.3); }, { x: q.x, y: q.y, z: 20 + n, scale: s0, hitW: 560, hitH: 420, tag: 'stjerne:' + q.f.id }); node.onDown = () => { q.f.lyd(); void say(q.f.navn); fx.sparkle(node.x, node.y, '#fff3b0', 8, 160); }; this.galleri.push(node); void this.tween(node, { ...til, scale: 0.17 }, 0.75, ease.inOut); }
    this.b = []; this.lok = []; await this.wait(0.7);
  }
  /** Til sidst danser hele aftenens himmel. */
  private async finale() {
    const n = this.galleri.length, F = this.felt, pr = n > 4 ? Math.ceil(n / 2) : n; this.dryp.react('dance', 4); void say('skriv.p.himmel'); sfx.grow();
    this.galleri.forEach((v, i) => { const r = Math.floor(i / pr), c = i % pr, m = Math.min(pr, n - r * pr), s = Math.min(0.42, (F.x1 - F.x0) / m / 640); v.enabled = false; const x = lerp(F.x0, this.w - 30, (c + 0.5) / m), y = lerp(150, this.h - 230, n > pr ? 0.12 + r * 0.66 : 0.42) + (c % 2 ? 40 : -10); void this.tween(v, { x, y, scale: s }, 0.8, ease.back, i * 0.08); v.update = () => { v.rot = Math.sin(this.t * 3 + i) * 0.09; }; });
    for (let i = 0; i < 5; i++) { await this.wait(0.55); fx.sparkle(rand(F.x1, F.x0), rand(this.h * 0.5, 100), pick(['#ffd24a', '#7fd6ff', '#ff8fc4']), 14, 300); bell(784 * 2 ** ([0, 4, 7, 12, 16][i] / 12), 0.16); }
  }

  update(dt: number) {
    for (const p of this.pens.values()) if (p.over && !p.sagt && !p.over.on) { p.dw += dt; if (p.dw > 0.6) this.nej(p.over, p); }
    for (const d of [...this.b.flatMap((q) => q.dots), ...this.lok]) d.hop = Math.max(0, d.hop - dt * 2.6); for (const q of this.b) q.pip = Math.max(0, q.pip - dt * 1.4);
    if (this.t > this.skudAt) { this.skudAt = this.t + rand(12, 7); this.skud = { x: rand(this.w * 0.9, this.w * 0.4), y: rand(190, 80), t: 0 }; } if (this.skud && (this.skud.t += dt * 1.3) > 1) this.skud = null;
  }

  // ---- Tegning ----
  drawBack(g: G) {
    const { w, h, t } = this; sprite2(g, 'prbag', w, h, (q) => nat(q, w, h));
    for (let i = 0; i < 22; i++) { const a = Math.max(0, Math.sin(t * 1.2 + i * 2.3)); if (a < 0.05) continue; g.save(); g.globalAlpha = a * 0.7; g.translate(((i * 0.618) % 1) * w, 30 + ((i * 0.377) % 1) * h * 0.72); starPath(g, 6 + (i % 3) * 2, 0.24, 4); g.fillStyle = '#fff'; g.fill(); g.restore(); }
    if (this.skud) { const s = this.skud, k = s.t, x = s.x - k * 320, y = s.y + k * 120, gr = g.createLinearGradient(x, y, x + 130, y - 49); gr.addColorStop(0, `rgba(255,255,255,${Math.sin(k * 3.14) * 0.9})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); line(g, '#fff', 4, (q) => { q.strokeStyle = gr; q.moveTo(x, y); q.lineTo(x + 130, y - 49); }); }
  }
  private streg(g: G, p: Pt[], c: string, a = 1) { g.lineCap = g.lineJoin = 'round'; for (const [w, f] of [[22, alpha(c, 0.2 * a)], [10, alpha(c, a)], [4, alpha('#ffffff', 0.85 * a)]] as const) { g.lineWidth = w; g.strokeStyle = f; g.beginPath(); p.forEach((q) => g.lineTo(q.x, q.y)); g.stroke(); } }
  private himmel(g: G) {
    for (const q of this.b) {
      const c = FARVE[q.c], a = 1 - clamp(q.vaagen * 1.6);
      if (q.vaagen > 0) { const h = Math.sin(q.pip * Math.PI); g.save(); g.translate(q.x, q.y - h * 34); glow(g, 0, 0, 380 * q.s, '#fff3c0', 0.34 * q.vaagen); g.scale(q.s * q.flip * (1 + h * 0.07), q.s * (1 + h * 0.07)); tegnFigur(g, q.f, this.t, q.vaagen); g.restore(); }
      if (a <= 0) continue; g.save(); g.globalAlpha = a;
      for (const d of q.dots) if (d.on && d.i && d.k > 0) { const p = stykke(q.K, q.idx[d.i - 1], q.idx[d.i]); this.streg(g, p.slice(0, Math.max(2, Math.ceil(p.length * d.k))), c); }
      if (q.luk > 0) { const p = stykke(q.K, q.idx[q.idx.length - 1], q.idx[0]); this.streg(g, p.slice(0, Math.max(2, Math.ceil(p.length * q.luk))), c); } g.restore();
    }
    // Stregen, der følger fingeren
    if (this.klar) for (const p of this.pens.values()) { const q = this.b[p.fig], d = q?.dots[q.naest - 1]; if (d && q.naest < q.dots.length) this.streg(g, [d, p], FARVE[q.c], 0.75); }
    for (const d of this.lok) this.stjerne(g, d, null); for (const q of this.b) if (q.vaagen < 0.5) for (const d of q.dots) this.stjerne(g, d, q);
  }
  private stjerne(g: G, d: Stj, q: Billede | null) {
    const naest = !!q && q.naest === d.i && this.klar, c = q?.c ?? (this.b[0]?.c ?? 0), hop = Math.sin(d.hop * Math.PI), vis = naest && (this.daemp > 1 || (q.naest === 0 && this.level < 4) || this.idle > 7), puls = vis ? 1 + Math.sin(this.t * 6) * 0.13 : 1;
    const nej = this.fejl === d && d.hop > 0 ? Math.sin(d.hop * 30) * 7 * d.hop : 0; g.save(); g.translate(d.x + nej, d.y); const s = d.ny * puls * (1 + hop * (d.on ? 0.5 : 0.16)); if (s < 0.01) { g.restore(); return; } g.scale(s, s);
    // Hjælp: stjerner, der ikke kommer på tale lige nu, træder tilbage
    if (this.daemp && !d.on && !naest && (d.i + d.ord.length + Math.round(d.x)) % (this.daemp > 1 ? 1 : 2) === 0) g.globalAlpha *= 0.28;
    if (vis) { g.strokeStyle = alpha(BLOED[c], 0.9 - ((this.t * 0.9) % 1) * 0.9); g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 34 + ((this.t * 0.9) % 1) * 30, 0, TAU); g.stroke(); }
    if (d.on) { g.rotate(Math.sin(this.t * 1.5 + d.i) * 0.2); sprite(g, 'pron' + c, 90, 90, (v) => { glow(v, 0, 0, 40, FARVE[c], 0.8); v.lineJoin = 'round'; starPath(v, 17, 0.5); v.strokeStyle = v.fillStyle = '#fffdf2'; v.lineWidth = 6; v.stroke(); v.fill(); }); g.restore(); return; }
    stjerneplade(g, d.ord, c, !!q?.r.pip); g.restore();
  }
  /** Rækken forneden: hele rækken til at begynde med, senere kun begyndelsen, så hovedet skal klare resten. */
  private raekken(g: G) {
    const vis = this.b.filter((q) => q.vaagen <= 0); if (!vis.length) return; const y = this.h - 54, lv = this.level, brikker = vis.map((q) => { const helt = lv < 3 && q.dots.length < 8, n = helt ? q.dots.length : this.job.slags === 'bland' ? 4 : this.job.slags === 'gaet' ? q.r.vist : 3; return { q, n, mere: n < q.dots.length }; });
    const D = 56, W = brikker.map((b) => b.n * D + (b.mere ? D : 0) + 34), tot = W.reduce((a, b) => a + b, 0) + (W.length - 1) * 24; let x = (this.felt.x0 + this.felt.x1) / 2 - tot / 2;
    brikker.forEach(({ q, n, mere }, k) => {
      fill(g, box(x, y - 35, W[k], 70, 35), 'rgba(20,16,60,.55)'); g.strokeStyle = alpha(FARVE[q.c], this.aktiv === k || vis.length < 2 ? 0.85 : 0.4); g.lineWidth = 4; g.stroke(box(x, y - 35, W[k], 70, 35));
      for (let i = 0; i < n; i++) { const d = q.dots[i], on = d.on; g.save(); g.translate(x + 17 + D * (i + 0.5), y); g.scale(0.72 + (on ? Math.sin(d.hop * 3.14) * 0.2 : 0), 0.72 + (on ? Math.sin(d.hop * 3.14) * 0.2 : 0)); if (on) glow(g, 0, 0, 52, FARVE[q.c], 0.8); else g.globalAlpha *= 0.62; stjerneplade(g, d.ord, q.c, !!q.r.pip); g.restore(); }
      if (mere) for (let i = 0; i < 3; i++) fill(g, circle(x + 17 + D * n + 14 + i * 14, y, 4 + Math.max(0, Math.sin(this.t * 4 - i)) * 2), BLOED[q.c]); x += W[k] + 24;
    });
  }

  bot(): BotMove | null {
    if (!this.klar || this.finished) return null; const q = this.b[this.aktiv]?.naest < this.b[this.aktiv]?.dots.length ? this.b[this.aktiv] : this.b.find((v) => v.naest < v.dots.length); if (!q) return null;
    const til = q.dots[q.naest], fra = q.dots[q.naest - 1], S = (d: Pt) => ({ x: d.x, y: d.y }), gal = [...q.dots, ...this.lok].find((d) => !d.on && d !== til); if (til.ny < 1) return null; const wrong = gal && { tap: S(gal) };
    return fra && q.naest % 3 ? { drag: [S(fra), S(til)], wrong } : { tap: S(til), wrong };
  }
}

/** Stjernen med sit tal, bogstav eller prikker. De to figurers stjerner har både hver sin farve og hver sin form. */
function stjerneplade(g: G, ord: string, c: number, pip: boolean) {
  sprite(g, `prs${c}${pip ? 'p' : ''}${ord}`, 130, 130, (v) => {
    glow(v, 0, 0, 62, FARVE[c], 0.55); v.lineJoin = 'round';
    if (c) clay(v, circle(0, 0, 33), FARVE[c], -33, 33, 5); else { const p = path((o) => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 29 : 42; o.lineTo(Math.cos(a) * r, Math.sin(a) * r); } o.closePath(); }); v.strokeStyle = FARVE[0]; v.lineWidth = 9; v.stroke(p); clay(v, p, FARVE[0], -44, 38, 5); }
    if (pip) { const n = +ord, P: [number, number][] = [[], [[0, 0]], [[-10, -8], [10, 8]], [[-13, -9], [0, 0], [13, 9]], [[-10, -9], [10, -9], [-10, 10], [10, 10]], [[-13, -10], [13, -10], [0, 0], [-13, 11], [13, 11]], [[-12, -13], [12, -13], [-12, 1], [12, 1], [-12, 15], [12, 15]]][n] as [number, number][]; for (const [x, y] of P) fill(v, circle(x, y + 1, 6), '#3b2f4a'); return; }
    v.font = `700 ${ord.length > 1 ? 33 : 38}px Fredoka`; v.textAlign = 'center'; v.textBaseline = 'middle'; v.fillStyle = '#3b2f4a'; v.fillText(ord, 0, 3);
  });
}

/** Nattehimlen over bakkerne: mælkevej, en lun hytte og en stjernekikkert. */
function nat(g: G, w: number, h: number) {
  g.fillStyle = lin(g, 0, h, '#15133f', '#2b2a70', '#5a4c9e', '#a878b8'); g.fillRect(0, 0, w, h); const r = seeded(8);
  for (const [x, y, R, c, a] of [[0.3, 0.3, 0.5, '#7a5cd6', 0.4], [0.85, 0.2, 0.42, '#3f8fd0', 0.34], [0.6, 0.62, 0.5, '#d870b8', 0.22]] as const) glow(g, w * x, h * y, w * R, c, a, 0.7);
  g.save(); g.translate(w * 0.5, h * 0.4); g.rotate(-0.42); for (let i = 0; i < 15; i++) glow(g, lerp(-w * 0.6, w * 0.6, i / 14), Math.sin(i * 1.9) * 26, 130 + r() * 60, i % 3 ? '#cbb8ff' : '#ffd0ee', 0.13, 0.62); for (let i = 0; i < 260; i++) { const u = (r() + r() + r() - 1.5) * 150; g.globalAlpha = 0.2 + r() * 0.6; fill(g, circle((r() - 0.5) * w * 1.3, u, 0.7 + r() * 1.3), '#fff'); } g.restore();
  for (let i = 0; i < 130; i++) { g.globalAlpha = 0.25 + r() * 0.6; fill(g, circle(r() * w, r() * h * 0.86, 0.8 + r() * 1.7), r() > 0.8 ? '#ffe9b8' : '#ffffff'); } g.globalAlpha = 1;
  const bakke = (y: number, a: number, n: number, f: number, c: string, d: string) => { g.fillStyle = lin(g, y - a, h, c, d); g.fill(path((p) => { p.moveTo(-4, h + 4); for (let x = -4; x <= w + 12; x += 12) p.lineTo(x, y + Math.sin((x / w) * Math.PI * n + f) * a); p.lineTo(w + 12, h + 4); p.closePath(); })); };
  bakke(h * 0.905, 16, 2.4, 0.6, '#4a4790', '#38356f'); for (const [x, s] of [[0.235, 0.6], [0.3, 0.44], [0.62, 0.5], [0.9, 0.62], [0.965, 0.8]] as const) { const X = w * x, Y = h * 0.93; for (let i = 0; i < 3; i++) clay(g, path((p) => { const a = Y - 34 * s * 2 * i - 10, b = 46 * s * (1.5 - i * 0.34); p.moveTo(X - b, a); p.quadraticCurveTo(X, a + 12 * s, X + b, a); p.lineTo(X, a - 74 * s); p.closePath(); }), '#3c4a86', Y - 220 * s, Y, 2); }
  bakke(h * 0.955, 13, 1.7, 2.3, '#4d7a8a', '#2c4f68'); for (let i = 0; i < 90; i++) { const x = r() * w, y = h * 0.965 + r() * h * 0.035; line(g, r() > 0.5 ? 'rgba(130,190,180,.4)' : 'rgba(30,60,90,.4)', 3, (q) => { q.moveTo(x, y + 6); q.quadraticCurveTo(x + 2, y, x + 5 - r() * 10, y - 9); }); }
  crown(g, w - 20, h + 8, 90, 50, '#4a7f86', 5, 4); shadow(g, 104, h - 22, 120, 0.4); gloss(g, 104, h - 26, 88, 9, 0, 0.12);
}
