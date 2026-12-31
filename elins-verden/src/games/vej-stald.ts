import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { hiss, say, sfx, tone, type Line } from '../engine/audio';
import { clamp, ease, pick, sample, seeded, shuffle } from '../engine/util';
import { PAL, box, circle, clay, fill, line, live, oval, path, shadow, sprite } from '../art/kit';
import { PONIES, pony, type PonyId } from '../art/pony';
import { dyr } from '../art/dyr';
import { bloom, glow, softTree, tufts, wash } from '../art/envs';
import { sprite2 } from '../art/places';
import { klods, gulerod, type Slags } from '../art/vej';
import { opgave, store } from '../store';

// ---- Banerne: skubbebrikker på et gitter ----
/** len felter lang. lod = står på højkant og kører op og ned; fix = rækken (eller søjlen), den altid bliver i. */
export interface Brik { kind: Slags | 'pony' | 'kat'; len: number; lod: boolean; fix: number; who?: PonyId }
/** Placeringen pr. brik (UDE = gået ud ad lågen), og til sidst om guleroden er taget. */
type Stil = number[];
export interface Bane { cols: number; rows: number; brik: Brik[]; start: Stil; gul: number; /** Antal skub til målet fra hver stilling. */ afstand: Map<number, number> }
type Net = Omit<Bane, 'start' | 'afstand'>;
const UDE = 7, noegle = (s: Stil) => { let a = 0; for (let i = s.length - 1; i >= 0; i--) a = a * 8 + s[i]; return a; };
const felt = (b: Net, k: Brik, p: number, j = 0) => (k.lod ? (p + j) * b.cols + k.fix : k.fix * b.cols + p + j);
const optaget = (b: Net, s: Stil) => { const o = new Int8Array(b.cols * b.rows).fill(-1); b.brik.forEach((k, i) => { if (s[i] !== UDE) for (let j = 0; j < k.len; j++) o[felt(b, k, s[i], j)] = i; }); return o; };
/** Hvor langt brik i kan køre hver vej. */
export function spor(b: Net, s: Stil, i: number, o = optaget(b, s)): [number, number] {
  const k = b.brik[i], max = (k.lod ? b.rows : b.cols) - k.len; let lo = s[i], hi = s[i]; if (k.kind === 'kat') return [lo, hi];
  while (lo > 0 && o[felt(b, k, lo - 1)] < 0) lo--; while (hi < max && o[felt(b, k, hi, k.len)] < 0) hi++; return [lo, hi];
}
/** Stillingen, når brik i er skubbet til p. En pony tager guleroden med på vejen, og ved lågen går den ud. */
export function skub(b: Net, s: Stil, i: number, p: number): Stil {
  const n = [...s], k = b.brik[i], z = s.length - 1; n[i] = p;
  if (i === 0 && b.gul >= 0 && b.gul >= Math.min(s[i], p) && b.gul <= Math.max(s[i], p) + k.len - 1) n[z] = 1;
  if (k.kind === 'pony' && p === b.cols - k.len && (i > 0 || b.gul < 0 || n[z])) n[i] = UDE;
  return n;
}
const hjemme = (b: Net, s: Stil) => b.brik.every((k, i) => k.kind !== 'pony' || s[i] === UDE);
/** Alle stillinger, man kan nå, og hvor langt der er til målet fra hver. null = for mange, eller ingen vej ud. */
export function udforsk(b: Net, fra: Stil, loft = 5000): { alle: Stil[]; afstand: Map<number, number> } | null {
  const alle = [fra], nr = new Map([[noegle(fra), 0]]), bag: number[][] = [[]], ud: number[] = [];
  for (let q = 0; q < alle.length; q++) {
    const s = alle[q]; if (hjemme(b, s)) { ud.push(q); continue; } const o = optaget(b, s);
    for (let i = 0; i < b.brik.length; i++) if (s[i] !== UDE) { const [lo, hi] = spor(b, s, i, o); for (let p = lo; p <= hi; p++) if (p !== s[i]) { const n = skub(b, s, i, p), k = noegle(n); let j = nr.get(k); if (j === undefined) { j = alle.length; if (j >= loft) return null; nr.set(k, j); alle.push(n); bag.push([]); } bag[j].push(q); } }
  }
  const d = new Int16Array(alle.length).fill(-1); for (const q of ud) d[q] = 0;
  for (let q = 0; q < ud.length; q++) for (const j of bag[ud[q]]) if (d[j] < 0) { d[j] = d[ud[q]] + 1; ud.push(j); }
  return ud.length ? { alle, afstand: new Map(alle.map((s, i) => [noegle(s), d[i]])) } : null;
}
/** Næste skub ad den korteste vej: [brik, til]. */
export function bedste(b: Bane, s: Stil): [number, number] | null {
  const d = b.afstand.get(noegle(s)); if (!d) return null;
  for (let i = 0; i < b.brik.length; i++) if (s[i] !== UDE) { const [lo, hi] = spor(b, s, i); for (let p = lo; p <= hi; p++) if (p !== s[i] && b.afstand.get(noegle(skub(b, s, i, p))) === d - 1) return [i, p]; }
  return null;
}
export const TYPER = { ud: [1, 8], gulerod: [2, 8], kat: [3, 8], to: [4, 8] } as const;
type Type = keyof typeof TYPER;
/** Bræt, antal ting og antal skub pr. niveau. */
const TRIN: [number, number, number, number, number, number][] = [[4, 4, 2, 4, 2, 3], [5, 4, 3, 5, 3, 4], [5, 5, 4, 6, 4, 5], [5, 5, 5, 7, 5, 6], [6, 5, 6, 8, 6, 7], [6, 6, 7, 9, 7, 8], [6, 6, 8, 11, 8, 10], [6, 6, 8, 11, 9, 12]];
export function lavBane(type: Type, lv: number, who: PonyId[] = ['enhjoerning', 'pony']): Bane {
  const [cols, rows, a, z, d0, d1] = TRIN[lv - 1]; let nood: Bane | null = null, bedst = -1;
  for (let k = 0; k < 700; k++) {
    const o = new Set<number>(), brik: Brik[] = [], s: Stil = [], b: Net = { cols, rows, brik, gul: -1 };
    const saet = (n: Brik, p: number) => { const f = Array.from({ length: n.len }, (_, j) => felt(b, n, p, j)); if (f.some((c) => o.has(c))) return false; for (const c of f) o.add(c); brik.push(n); s.push(p); return true; };
    const raek = shuffle(Array.from({ length: Math.min(rows - 1, 4) - 1 }, (_, i) => i + 1)), r0 = raek[0], r1 = raek.find((r) => Math.abs(r - r0) > 1);
    if (type === 'to' && r1 === undefined) continue;
    saet({ kind: 'pony', len: 2, lod: false, fix: r0, who: who[0] }, type === 'gulerod' ? pick([1, 2]) : pick([0, 0, 1])); if (type === 'to') saet({ kind: 'pony', len: 2, lod: false, fix: r1!, who: who[1] }, pick([0, 1]));
    if (type === 'gulerod') b.gul = 0;
    if (type === 'kat') { const c = Math.floor(Math.random() * cols), r = pick(Array.from({ length: rows }, (_, i) => i).filter((r) => r !== r0)); saet({ kind: 'kat', len: 1, lod: false, fix: r }, c); }
    const n = a + Math.floor(Math.random() * (z - a + 1)) + brik.length; let slags = shuffle(KORT_), lange = shuffle(LANGE);
    for (let j = 0; j < 60 && brik.length < n; j++) {
      const len = cols > 4 && Math.random() < 0.34 ? 3 : 2, lod = Math.random() < 0.6, fix = Math.floor(Math.random() * (lod ? cols : rows)), p = Math.floor(Math.random() * ((lod ? rows : cols) - len + 1));
      if (!lod && brik.some((q) => q.kind === 'pony' && q.fix === fix)) continue; // vandrette ting i ponyens række kan aldrig komme af vejen
      if (saet({ kind: 'halm', len, lod, fix }, p)) { const l = len > 2 ? lange : slags; brik[brik.length - 1].kind = l[brik.length % l.length]; }
    }
    if (brik.length < n - 1) continue; s.push(0);
    const u = udforsk(b, s); if (!u) continue;
    const ny = u.alle.filter((q) => !q[q.length - 1] && brik.every((t, i) => t.kind !== 'pony' || q[i] !== UDE) && (b.gul < 0 || (q[0] > 0 && (lv > 4 || optaget(b, q)[r0 * cols] < 0)))), langt = (q: Stil) => u.afstand.get(noegle(q))!;
    const god = ny.filter((q) => langt(q) >= d0 && langt(q) <= d1); if (god.length) return { ...b, start: pick(god), afstand: u.afstand };
    for (const q of ny) if (langt(q) > bedst && langt(q) < d0) { bedst = langt(q); nood = { ...b, start: q, afstand: u.afstand }; }
  }
  return nood ?? lavBane('ud', Math.max(1, lv - 1), who);
}
const KORT_: Slags[] = ['halm', 'aebler', 'toender', 'halm', 'roer'], LANGE: Slags[] = ['vogn', 'trug', 'vogn'];

interface Greb { id: number; i: number; lo: number; hi: number; off: number; x: number; y: number; far: boolean; skaev: boolean }

/** Ud af stalden: skub tingene til side, så ponyen kan komme ud på engen. */
export class Stald extends Game {
  id = 'vej' as const; maxLevel = 8; need = 2;
  private b!: Bane; private s: Stil = []; private hist: Stil[] = [];
  private n: Node[] = []; private p: number[] = []; private mine: Node[] = [];
  private busy = true; private greb: Greb | null = null; private k = 100; private ox = 0; private oy = 0;
  private skubbet = 0; private hjulpet = 0; private vis: { i: number; p: number; t: number } | null = null;
  private laage: number[] = []; private aaben: number[] = []; private glad: number[] = []; private gaar: number[] = []; private vip: number[] = []; private vaagen = 0;
  private solved: (() => void) | null = null; private sagt = new Set<Line>(); private hvem: PonyId[] = []; private undo!: Node; private forfra!: Node; private stjerner = 0;

  setup() {
    this.rounds = this.level > 5 ? 4 : 5; this.hvem = shuffle(Object.keys(PONIES) as PonyId[]);
    this.undo = this.button('undo', PAL.blue, this.w - 74, this.h - 190, () => this.tilbage()); this.forfra = this.button('again', PAL.orange, this.w - 74, this.h - 76, () => this.om());
    this.host.onDown = () => { this.dryp.react('wave', 1.2); this.repeat(); if (!this.busy) this.peg(); };
  }
  drawBack(g: G) { sprite2(g, 'stald-bag', this.w, this.h, (q) => lade(q, this.w, this.h)); }

  // ---- Runden ----
  async round(i: number) {
    const lv = this.level, type = opgave('vej.stald', TYPER as never, lv) as Type, who = [this.hvem[i % 6], this.hvem[(i + 3) % 6]], b = this.b = lavBane(type, lv, who);
    this.treat = (['hest', 'stjerne', 'blomst', 'aeble', 'sol'] as const)[i % 5];
    this.busy = true; this.s = [...b.start]; this.p = [...b.start]; this.hist = []; this.skubbet = this.hjulpet = 0; this.vis = null; this.greb = null; this.gaar = []; this.glad = []; this.vip = [];
    this.k = Math.min(132, (this.h - 176) / b.rows, (this.w - 236 - 190) / b.cols); const W = this.k * b.cols, H = this.k * b.rows;
    this.ox = 236 + Math.max(0, (this.w - 236 - 190 - W) * 0.45); this.oy = 98 + (this.h - 132 - H) / 2;
    this.laage = b.brik.flatMap((q) => (q.kind === 'pony' ? [q.fix] : [])); this.aaben = this.laage.map(() => 0);
    this.byg(); const linje: Line = type === 'gulerod' ? 'stald.gulerod' : type === 'to' ? 'stald.to' : type === 'kat' ? 'stald.kat' : 'stald.ud';
    const ny = !this.sagt.has(linje); this.sagt.add(linje); this.prompt = ['stald.ud'];
    if (!i) void this.ask('stald.velkommen', ...((store.plays['vej.stald'] ?? 0) > 2 ? [linje] : linje === 'stald.ud' ? [linje] : ['stald.ud' as const, linje])); else if (ny) void this.ask(linje); else { this.prompt = [linje]; sfx.neigh(); }
    await this.wait(0.55); this.busy = false;
    this.hint = () => { const m = !this.busy && !this.greb && bedste(this.b, this.s); return m ? this.traek(m) : null; };
    await new Promise<void>((r) => (this.solved = r)); this.hint = null;
    const hj = this.hjulpet + Math.max(0, this.hints - 1), opt = b.afstand.get(noegle(b.start))!; this.mistakes = hj > 3 ? 3 : this.skubbet > opt * 2.5 + 6 ? 1 : 0;
    this.stjerner += 1 + (b.gul >= 0 ? 1 : 0) + (type === 'to' ? 1 : 0); this.making = { k: 'glas', stars: this.stjerner };
    await this.after(say(pick(['stald.fri', 'stald.eng', 'yes5', 'yes3'] as const))); for (const n of this.mine) { n.enabled = false; void this.tween(n, { alpha: 0 }, 0.25).then(() => (n.dead = true)); } this.mine = []; this.n = []; await this.wait(0.25);
  }
  private midt(i: number, p = this.p[i]): Pt { const q = this.b.brik[i], a = (p + q.len / 2) * this.k, f = (q.fix + 0.5) * this.k; return q.lod ? { x: this.ox + f, y: this.oy + a } : { x: this.ox + a, y: this.oy + f }; }
  private byg() {
    const b = this.b, k = this.k, W = k * b.cols, H = k * b.rows, cx = this.ox + W / 2, cy = this.oy + H / 2, own = (n: Node) => { this.mine.push(n); return n; };
    const bund = own(this.add((g) => sprite(g, `stald-bane${b.cols}x${b.rows}x${Math.round(k)}l${this.laage}`, W + 160, H + 160, (q) => gulv(q, b.cols, b.rows, k, this.laage)), { x: cx, y: cy, z: 4, scale: 0.94, alpha: 0 })); void this.tween(bund, { scale: 1, alpha: 1 }, 0.35, ease.back);
    this.laage.forEach((r, j) => own(this.add((g) => port(g, k, this.aaben[j], this.t), { x: this.ox + W + 20, y: this.oy + (r + 0.5) * k, z: 5 })));
    if (b.gul >= 0) { const c = this.midt(0, b.gul - 0.5), n = own(this.add((g) => { const r = Math.sin(this.t * 2.4) * 0.1; if (this.s[this.s.length - 1]) return; const q = 0.5 + Math.sin(this.t * 3) * 0.5, skjult = optaget(b, this.s)[b.brik[0].fix * b.cols + b.gul] > 0; n.z = skjult ? 90 : 6; if (skjult) { g.globalAlpha *= 0.62; g.setLineDash([10, 9]); line(g, '#fffaf0', 5, (o) => o.arc(0, 0, 41, 0, 6.3)); g.setLineDash([]); g.scale(0.72, 0.72); } glow(g, 0, 0, 58, '#fff3a8', 0.5 + q * 0.3); g.rotate(r - 0.5); g.scale(k / 118, k / 118); gulerod(g); }, { x: c.x, y: c.y, z: 6, scale: 0 })); void this.tween(n, { scale: 1 }, 0.4, ease.back, 0.5); }
    // Sporet, hvor en ting skal hen, når Dryp hjælper
    own(this.add((g) => { const v = this.vis; if (!v) return; const q = b.brik[v.i], m = this.midt(v.i, v.p), a = Math.min(1, v.t * 2) * (0.6 + Math.sin(this.t * 8) * 0.25), w = (q.lod ? 1 : q.len) * k - 10, h = (q.lod ? q.len : 1) * k - 10; g.globalAlpha *= a; g.setLineDash([16, 13]); g.lineDashOffset = -this.t * 26; line(g, '#ffd23f', 9, (c) => c.roundRect(m.x - w / 2, m.y - h / 2, w, h, 24)); g.setLineDash([]); }, { z: 7 }));
    this.n = b.brik.map((q, i) => {
      const m = this.midt(i), n = own(this.add((g) => this.tegn(g, q, i), { x: m.x, y: m.y, scale: 0, tag: 'ting:' + i }));
      n.update = () => { const c = this.midt(i); if (this.s[i] !== UDE) { n.x = c.x; n.y = c.y; } n.z = 20 + (c.y + (q.lod ? q.len * k : k) / 2) * 0.1 + (q.kind === 'pony' ? 4 : 0); this.vip[i] = Math.max(0, (this.vip[i] ?? 0) - 0.033); n.rot = this.vis?.i === i || this.vip[i] ? Math.sin(this.t * 22) * 0.02 * (this.vip[i] || 0.6) * 2 : 0; };
      void this.tween(n, { scale: 1 }, 0.4, ease.back, 0.1 + i * 0.035); return n;
    });
  }
  private tegn(g: G, q: Brik, i: number) {
    const k = this.k, w = (q.lod ? 1 : q.len) * k, h = (q.lod ? q.len : 1) * k, tag = this.greb?.i === i;
    if (q.kind === 'pony') {
      const ude = this.s[i] === UDE, S = k / 128; if (!ude) { const a = 0.35 + Math.sin(this.t * 3 + i) * 0.12; g.save(); g.globalAlpha *= a; fill(g, box(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 26), '#fff2b0'); g.restore(); }
      const l = { t: this.t + i, walk: this.gaar[i] ?? 0, happy: (this.glad[i] ?? 0) > 0, open: (this.glad[i] ?? 0) > 0 ? 0.7 : 0, look: { x: 0.8, y: 0 } };
      g.translate(0, k * 0.36 - (tag ? 5 : 0)); g.save(); g.translate(0, -92 * S); live(g, 'staldpony' + i, 290 * S, 270 * S, (c) => { c.translate(-6 * S, 92 * S); c.scale(S, S); pony(c, l, PONIES[q.who!]); }); g.restore();
      if (this.b.gul >= 0 && i === 0 && !this.s[this.s.length - 1] && !(this.gaar[0] || tag)) { const u = 1 + Math.sin(this.t * 2.2) * 0.03; g.save(); g.scale(k / 118, k / 118); fill(g, circle(-34, -118, 7), '#fffaf0'); fill(g, circle(-48, -138, 11), '#fffaf0'); g.translate(-78, -178); g.scale(u, u); sprite(g, 'stald-tanke', 110, 100, (c) => { fill(c, oval(0, 0, 50, 42), '#fffaf0'); c.rotate(-0.5); c.scale(0.62, 0.62); gulerod(c); }); g.restore(); }
      if (this.b.gul >= 0 && i === 0 && this.s[this.s.length - 1]) { g.translate(k * 0.62, -k * 0.62); g.rotate(-0.25); g.scale(0.52, 0.52); gulerod(g); } return;
    }
    if (q.kind === 'kat') { shadow(g, 0, k * 0.3, k * 0.42, 0.25); clay(g, oval(0, k * 0.24, k * 0.44, k * 0.2), '#e0697f', k * 0.05, k * 0.44, 6); clay(g, oval(0, k * 0.2, k * 0.35, k * 0.13), '#ffb3c4', 0, k * 0.33, 3); g.translate(0, k * 0.3); const S = k / 190; g.scale(S, S); dyr(g, 'killing', { t: this.t, asleep: this.vaagen <= 0, seed: 2, look: { x: 0, y: 0 } }); if (this.vaagen <= 0) for (let j = 0; j < 2; j++) { const u = (this.t * 0.4 + j * 0.5) % 1; g.save(); g.globalAlpha *= Math.sin(u * Math.PI) * 0.8; g.fillStyle = '#7b6aa8'; g.font = `700 ${34 + u * 20}px Fredoka, sans-serif`; g.fillText('z', 52 + u * 36, -120 - u * 70); g.restore(); } return; }
    if (tag) g.translate(0, -4);
    sprite(g, `stald${q.kind}${q.len}${q.lod}${Math.round(k)}`, w + 40, h + 50, (c) => klods(c, q.kind as Slags, w - 10, h - 10, q.lod));
    // Pilene for enden viser, hvilken vej den kører
    const s = tag ? 0.95 : 0.55, d = (q.lod ? h : w) / 2 - 17; g.globalAlpha *= s; for (const e of [-1, 1]) line(g, '#fffaf0', 6, (c) => { if (q.lod) { c.moveTo(-10, e * (d - 8) - 5); c.lineTo(0, e * d - 5); c.lineTo(10, e * (d - 8) - 5); } else { c.moveTo(e * (d - 8), -15); c.lineTo(e * d, -5); c.lineTo(e * (d - 8), 5); } });
  }

  // ---- Fingre: tingen følger fingeren i sit eget spor ----
  private ved(x: number, y: number) {
    let best = -1, bd = 34; this.b?.brik.forEach((q, i) => { if (this.s[i] === UDE) return; const m = this.midt(i), dx = Math.max(0, Math.abs(x - m.x) - ((q.lod ? 1 : q.len) * this.k) / 2), dy = Math.max(0, Math.abs(y - m.y) - ((q.lod ? q.len : 1) * this.k) / 2), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = i; } }); return best;
  }
  rawDown(id: number, x: number, y: number) {
    if (this.busy || this.greb) return false; const i = this.ved(x, y); if (i < 0) return false; const q = this.b.brik[i]; this.n[i].poke(-3);
    if (q.kind === 'kat') { this.vaagen = 1.1; sfx.meow(); this.n[i].poke(8); this.sig('stald.sover'); return true; }
    const [lo, hi] = spor(this.b, this.s, i), a = q.lod ? y : x; this.greb = { id, i, lo, hi, off: a / this.k - this.p[i], x, y, far: false, skaev: false }; sfx.pick(); if (q.kind === 'pony') this.glad[i] = 0.4; return true;
  }
  rawMove(id: number, x: number, y: number) {
    const r = this.greb; if (!r || r.id !== id) return; const q = this.b.brik[r.i], a = q.lod ? y : x, v = a / this.k - r.off, tv = q.lod ? x - r.x : y - r.y, lg = q.lod ? y - r.y : x - r.x, was = this.p[r.i];
    const p = v < r.lo ? r.lo - Math.min(0.09, (r.lo - v) * 0.12) : v > r.hi ? r.hi + Math.min(0.09, (v - r.hi) * 0.12) : v; if (Math.hypot(tv, lg) > 14) r.far = true;
    if (Math.round(was) !== Math.round(p)) { hiss(500, { dur: 0.07, vol: 0.18, q: 0.8 }); tone(130, { to: 100, dur: 0.07, vol: 0.18 }); const m = this.midt(r.i); fx.puff(m.x, m.y + this.k * 0.36, '#f3dfb0', 2); }
    if ((was > r.lo + 0.001 && p <= r.lo) || (was < r.hi - 0.001 && p >= r.hi)) { tone(170, { to: 120, dur: 0.08, vol: 0.3 }); const e = p <= r.lo ? r.lo - 1 : r.hi + q.len, m = q.lod ? e >= 0 && e < this.b.rows : e >= 0 && e < this.b.cols, o = m ? optaget(this.b, this.s)[felt(this.b, q, e)] : -1; if (o >= 0) { this.vip[o] = 1; if (this.b.brik[o].kind === 'kat') { this.vaagen = 1; } } }
    this.p[r.i] = p; if (q.kind === 'pony') { this.gaar[r.i] = Math.abs(p - was) > 0.004 ? 1 : 0; }
    // På tværs af sporet: vis, hvilken vej den kan køre
    if (!r.skaev && Math.abs(tv) > this.k * 0.75 && Math.abs(lg) < this.k * 0.3) { r.skaev = true; this.vip[r.i] = 1; sfx.no(); this.sig('stald.vej'); }
    // Ponyen når lågen: den løber selv det sidste stykke
    if (q.kind === 'pony' && r.hi === this.b.cols - q.len && p >= r.hi - 0.06 && (this.s[r.i] !== r.hi)) this.slip(r);
  }
  rawUp(id: number) { const r = this.greb; if (r && r.id === id) this.slip(r); }
  private slip(r: Greb) {
    this.greb = null; const p = clamp(Math.round(this.p[r.i]), r.lo, r.hi), q = this.b.brik[r.i]; this.gaar[r.i] = 0;
    if (p === this.s[r.i]) {
      this.glid(r.i, p); if (r.far && r.lo !== r.hi) return; this.vip[r.i] = 1;
      if (r.lo === r.hi) { sfx.no(); this.sig('stald.fast'); } else if (q.kind === 'pony') { sfx.neigh(); } return;
    }
    this.goer(r.i, p);
  }
  private glid(i: number, p: number) { const o = { v: this.p[i] }; const n = this.n[i]; void this.drive((k) => { if (this.greb?.i !== i && this.n[i] === n) this.p[i] = o.v + (p - o.v) * k; }); }
  private async drive(f: (k: number) => void, dur = 0.14) { const c = { k: 0 }; const u = this.add(() => f(c.k), { z: -1 }); await this.tween(c, { k: 1 }, dur, ease.out); f(1); u.dead = true; }
  private sig(l: Line) { const k = this.t - (this.sidst.get(l) ?? -99); if (k > 12) { this.sidst.set(l, this.t); void say(l); } }
  private sidst = new Map<Line, number>();
  private goer(i: number, p: number) {
    const q = this.b.brik[i], foer = this.s, n = skub(this.b, foer, i, p), z = n.length - 1; this.hist.push(foer); this.skubbet++; this.s = n; this.vis = null; this.idle = 0; sfx.snap(); this.n[i].poke(5);
    if (n[z] && !foer[z]) { const m = this.midt(0, this.b.gul - 0.5); fx.sparkle(m.x, m.y, '#ffb04a', 14, 260); sfx.munch(); this.glad[0] = 1.2; this.dryp.react('cheer', 1); }
    if (n[i] === UDE) return void this.ud(i);
    this.glid(i, p); if (q.kind === 'pony' && p === this.b.cols - q.len) { this.vip[i] = 1; this.sig('stald.glemt'); }
    else if (q.kind !== 'pony' && this.b.brik.some((k, j) => k.kind === 'pony' && n[j] !== UDE && spor(this.b, n, j)[1] === this.b.cols - 2 && spor(this.b, foer, j)[1] < this.b.cols - 2 && (j > 0 || this.b.gul < 0 || n[z]))) { sfx.neigh(); this.b.brik.forEach((k, j) => { if (k.kind === 'pony') this.glad[j] = 1; }); } // der er fri bane: ponyen kan se det
  }
  /** Lågen går op, og ponyen galopperer ud på engen. */
  private async ud(i: number) {
    const j = this.laage.indexOf(this.b.brik[i].fix), n = this.n[i], sidste = hjemme(this.b, this.s); this.busy = true; this.glad[i] = 9; this.gaar[i] = 1; sfx.creak(); sfx.neigh(); if (sidste) this.right(n.x, n.y - 60); else { sfx.yes(); fx.sparkle(n.x, n.y - 40); }
    const c = { v: 0 }; const u = this.add(() => { this.aaben[j] = c.v; }, { z: -1 }); void this.tween(c, { v: 1 }, 0.25, ease.back).then(() => (u.dead = true)); sfx.clop();
    n.z = 60; const y = n.y; n.update = () => { n.z = 60; n.y = y - Math.abs(Math.sin(this.t * 8)) * 26; n.rot = Math.sin(this.t * 8) * 0.06; if (Math.random() < 0.3) fx.emit({ x: n.x - 40, y: y - 10, vx: -40, vy: -50, life: 0.7, size: 13, color: pick(['#ff8fba', '#ffd75e', '#8fd0ff']), kind: 'heart' }); };
    await this.tween(n, { x: this.w + 170 }, 0.95, ease.in); sfx.clop(); n.alpha = 0; this.aaben[j] = 1;
    if (sidste) { fx.hearts(this.w - 120, y - 40, 6); this.solved?.(); this.solved = null; } else { this.busy = false; this.sig('stald.een'); }
  }
  private tilbage() {
    if (this.busy || this.greb) return; const f = this.hist.pop(); if (!f) { this.undo.poke(4); return; } this.gaa(f);
  }
  private om() { if (this.busy || this.greb) return; if (noegle(this.s) === noegle(this.b.start)) { this.forfra.poke(4); return; } this.hist.push(this.s); this.gaa([...this.b.start]); this.sig('stald.forfra'); }
  /** Tilbage til en tidligere stilling. En pony, der var gået ud, kommer traskende ind igen. */
  private gaa(f: Stil) {
    sfx.whoosh(); const foer = this.s; this.s = f; this.vis = null;
    f.forEach((p, i) => { if (i >= this.b.brik.length || p === foer[i]) return; const n = this.n[i]; if (foer[i] === UDE) { this.p[i] = this.b.cols; n.alpha = 1; n.x = this.midt(i).x; this.glad[i] = 0; this.gaar[i] = 0; const j = this.laage.indexOf(this.b.brik[i].fix); this.aaben[j] = 0; this.hjem(i); } this.glid(i, p); });
  }
  private hjem(i: number) { const n = this.n[i], q = this.b.brik[i]; n.update = () => { const c = this.midt(i); if (this.s[i] !== UDE) { n.x = c.x; n.y = c.y; } n.z = 24 + (c.y + (q.lod ? q.len * this.k : this.k) / 2) * 0.1; this.vip[i] = Math.max(0, (this.vip[i] ?? 0) - 0.033); n.rot = this.vip[i] ? Math.sin(this.t * 22) * 0.04 * this.vip[i] : 0; }; }
  /** Et tryk på Dryp: han peger på det næste skub. */
  private peg() { const m = bedste(this.b, this.s); if (!m) return; this.vis = { i: m[0], p: m[1], t: 2.8 }; this.hjulpet++; this.dryp.react('point', 2); }
  update(dt: number) {
    if (this.busy) this.idle = 0; if (this.vis && (this.vis.t -= dt) <= 0) this.vis = null; this.vaagen = Math.max(0, this.vaagen - dt); this.glad = this.glad.map((v) => Math.max(0, (v ?? 0) - dt));
    for (const n of [this.undo, this.forfra]) { const paa = !!this.hist.length && !this.busy; n.enabled = paa; n.alpha = clamp(n.alpha + (paa ? 0.12 : -0.12)); }
  }

  // ---- Hjælp og robot ----
  private traek([i, p]: [number, number]): { from: Pt; to: Pt } { const a = this.midt(i, this.s[i]), z = this.midt(i, p), q = this.b.brik[i]; if (q.kind === 'pony' && p === this.b.cols - q.len) z.x += this.k * 0.3; return { from: a, to: z }; }
  bot(): BotMove | null {
    if (this.busy || this.greb || !this.b) return null; const m = bedste(this.b, this.s); if (!m) return null; const t = this.traek(m), x = sample(this.b.brik.map((_, i) => i).filter((i) => i !== m[0] && this.s[i] !== UDE && this.b.brik[i].kind !== 'kat'), 9).map((i) => [i, ...spor(this.b, this.s, i)] as const).find(([, lo, hi]) => lo !== hi);
    const w = x && this.traek([x[0], x[1] === this.s[x[0]] ? x[2] : x[1]]); return { drag: [t.from, t.to], ...(w && { wrong: { drag: [w.from, w.to] as [Pt, Pt] } }) };
  }
}

// ---- Kulissen ----
/** Laden indefra: bræddevæg med vindue og lygte, halm på gulvet og engen udenfor til højre. */
function lade(g: G, w: number, h: number) {
  const x = w * 0.8, r = seeded(21); wash(g, w, 0, h, '#c98d58', '#dba56c');
  for (let i = 0; i * 74 < h; i++) { const y = 74 + i * 74; line(g, 'rgba(110,62,30,.22)', 4, (q) => { q.moveTo(0, y); q.lineTo(w, y); }); line(g, 'rgba(255,240,210,.22)', 3, (q) => { q.moveTo(0, y + 4); q.lineTo(w, y + 4); }); for (let k = 0; k < 4; k++) { const a = r() * w; line(g, 'rgba(110,62,30,.2)', 4, (q) => { q.moveTo(a, y); q.lineTo(a, y + 74); }); } }
  glow(g, w * 0.45, h * 0.45, w * 0.5, '#ffe9b8', 0.7, 0.8);
  // Engen udenfor
  const e = path((p) => { p.moveTo(x + 60, -4); p.bezierCurveTo(x + 30, h * 0.3, x + 74, h * 0.6, x + 40, h + 4); p.lineTo(w + 4, h + 4); p.lineTo(w + 4, -4); p.closePath(); }); g.save(); g.translate(-7, 0); fill(g, e, 'rgba(90,50,25,.28)'); g.restore(); g.save(); g.clip(e); wash(g, w, 0, h, '#bfe89b', '#a4db84'); g.save(); g.translate(x, 0); tufts(g, w - x, 20, h, '#8cc974', 26, 5); g.restore(); for (let i = 0; i < 20; i++) bloom(g, x + 60 + r() * (w - x), r() * h, 6 + r() * 5, ['#ffffff', '#ffb3cc', '#ffe066'][i % 3]); softTree(g, w - 20, 118, 0.85, '#6fc474', 3); g.restore();
  // Væggen øverst
  clay(g, box(-20, -30, x + 84, 104, [0, 0, 26, 0]), '#a9663a', -30, 74, 8); for (let a = 8; a < x + 50; a += 58) line(g, 'rgba(70,36,18,.2)', 3, (q) => { q.moveTo(a, -10); q.lineTo(a, 66); });
  // Halm i krogene og på gulvet
  const straa = (cx: number, cy: number, n: number, s: number) => { for (let i = 0; i < n; i++) { const a = r() * 6.3, d = r() * s, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.5, b = r() * 3.1, l = 10 + r() * 16; line(g, ['#f4d06a', '#e8b94a', '#fbe08f'][i % 3], 4, (q) => { q.moveTo(px - Math.cos(b) * l, py - Math.sin(b) * l * 0.5); q.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l * 0.5); }); } };
  straa(110, h - 24, 90, 150); straa(30, h * 0.42, 60, 90); straa(w * 0.45, h - 8, 60, 260); straa(200, 120, 26, 70);
}
/** Båsen: lyst gulv i felter, planker rundt om og åbninger ud for ponyernes rækker. */
function gulv(g: G, cols: number, rows: number, k: number, laager: number[]) {
  const W = cols * k, H = rows * k, r = seeded(cols * 5 + rows); shadow(g, 0, H / 2 + 34, W * 0.6, 0.3); clay(g, box(-W / 2 - 30, -H / 2 - 30, W + 60, H + 66, 34), '#9c5b33', -H / 2 - 30, H / 2 + 36, 10); const p = box(-W / 2 - 4, -H / 2 - 4, W + 8, H + 8, 16); fill(g, p, '#d9a868'); g.save(); g.clip(p);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const a = -W / 2 + x * k, b = -H / 2 + y * k; clay(g, box(a + 3, b + 3, k - 6, k - 6, 16), (x + y) % 2 ? '#f0cd92' : '#f7dba8', b, b + k, 4); for (let i = 0; i < 3; i++) { const u = a + 16 + r() * (k - 32), v = b + 16 + r() * (k - 32), z = r() * 3, l = 6 + r() * 8; line(g, 'rgba(226,178,72,.75)', 3.5, (q) => { q.moveTo(u - Math.cos(z) * l, v - Math.sin(z) * l); q.lineTo(u + Math.cos(z) * l, v + Math.sin(z) * l); }); } }
  g.restore(); for (const f of [-1, 1]) for (let i = 0; i <= cols; i += 1) clay(g, circle(-W / 2 + i * k, f * (H / 2 + 14) + (f > 0 ? 4 : 0), 7), '#e2ab72', f * (H / 2 + 14) - 7, f * (H / 2 + 14) + 12, 2);
  // Hul i væggen med græs indenfor
  for (const y of laager) { const b = -H / 2 + y * k; fill(g, box(W / 2 - 5, b + 5, 60, k - 10, 4), '#b5e393'); for (const s of [0, 1]) clay(g, box(W / 2 - 4, b + (s ? k - 12 : -6), 44, 19, 9), '#7d4526', b + (s ? k - 12 : -6), b + (s ? k + 7 : 13), 4); bloom(g, W / 2 + 26, b + k * 0.3, 7, '#ffb3cc'); bloom(g, W / 2 + 40, b + k * 0.68, 6, '#ffffff'); }
}
/** Den lille låge, der svinger op. */
function port(g: G, k: number, a: number, t: number) {
  const h = k - 26; g.save(); g.translate(0, -h / 2); g.rotate(-a * 1.75 + (a ? 0 : Math.sin(t * 1.6) * 0.012));
  sprite(g, 'stald-port' + Math.round(k), 60, h * 2 + 30, (q) => { clay(q, box(-9, 0, 18, h, 9), '#ffd45e', 0, h, 4); for (const y of [0.25, 0.5, 0.75]) clay(q, box(-14, h * y - 6, 28, 12, 6), '#ffe59a', h * y - 6, h * y + 6, 2); q.save(); q.translate(0, h * 0.5); q.scale(0.55, 0.55); fill(q, path((p) => { p.moveTo(0, 14); p.bezierCurveTo(-26, -4, -14, -24, 0, -9); p.bezierCurveTo(14, -24, 26, -4, 0, 14); }), '#ff7fa8'); q.restore(); }); g.restore();
}
