import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { bell, hiss, say, sfx, speaker, speaking, type Line } from '../engine/audio';
import { PAL, circle, fill, live, shadow } from '../art/kit';
import { FIGS, type FigId } from '../art/figures';
import { sprite2 } from '../art/places';
import { BUTIK, MOENT, VARER, VINDUE, bakke, boble, butikBag, disk, kasse, moent, pose, pris, vare, vareKasse, type Vare } from '../art/tal';
import { clamp, ease, pick, rand, sample, shuffle } from '../engine/util';
import { nyt, opgave, type Typer } from '../store';
import { num, type WordId } from '../words';
import { Hopper, digits, fives, quiet, treatOf } from './tal';
import { Brikker, Taeller, bud, frisk, stykke, vaek } from './tal-ting';
import { DrypTur } from './dryptur';

// ---- Opgaverne: ren regning uden skærm, så de kan prøves af i tusindvis ----
export type Slags = 'laeg' | 'betal' | 'sammen' | 'liste' | 'raad' | 'moent' | 'tilbage' | 'par' | 'huller';
export const TYPER: Typer<Slags> = { laeg: [1, 3], betal: [1, 2], sammen: [1, 6], liste: [3, 8], raad: [3, 5], moent: [3, 6], tilbage: [4, 8], par: [5, 8], huller: [6, 8] };
export type Opg =
  | { k: 'laeg' | 'liste'; varer: Vare[]; n: number[]; andre: Vare[] }        // læg så mange på bakken
  | { k: 'betal' | 'moent' | 'huller'; pris: number; pung: number[]; huller?: number }
  | { k: 'sammen'; priser: number[] }
  | { k: 'raad' | 'par'; penge: number[]; priser: number[] }                    // én ting, der er råd til / to ting, der koster det hele
  | { k: 'tilbage'; betaler: number; priser: number[] };
export const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
/** Alle måder at betale p på med mønter fra pungen, som [antal enere, toere, femmere, tiere]. */
export function maader(pung: number[], p: number): number[][] {
  const v = [1, 2, 5, 10], har = v.map((k) => pung.filter((c) => c === k).length), ud: number[][] = [];
  const f = (i: number, rest: number, l: number[]) => { if (i === 4) { if (!rest) ud.push(l); return; } for (let n = 0; n <= har[i] && n * v[i] <= rest; n++) f(i + 1, rest - n * v[i], [...l, n]); };
  f(0, p, []); return ud;
}
const heltal = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
export function lav(k: Slags, lv: number): Opg {
  if (k === 'laeg') { const v = nyt('butik.vare', VARER), a = [[2, 5], [3, 7], [6, 10]][lv - 1] ?? [6, 10]; return { k, varer: [v], n: [frisk('butik.laeg', a[0], a[1])], andre: lv > 1 ? sample(VARER.filter((o) => o !== v), 1) : [] }; }
  if (k === 'liste') {
    const tre = lv > 5, varer = sample(VARER, tre ? 3 : 2), n = varer.map(() => heltal(1, tre ? 4 : lv > 3 ? 5 : 4)); if (new Set(n).size < 2) n[0] = n[0] > 2 ? n[0] - 1 : n[0] + 1; while (sum(n) > 10) n[n.indexOf(Math.max(...n))]--;
    return { k, varer, n, andre: tre ? [] : sample(VARER.filter((o) => !varer.includes(o)), 1) };
  }
  if (k === 'betal') { const p = frisk('butik.betal', lv < 2 ? 2 : 4, lv < 2 ? 5 : 8); return { k, pris: p, pung: Array(p + 2).fill(1) }; }
  if (k === 'moent') { const [a, b] = lv < 4 ? [3, 7] : lv < 5 ? [5, 10] : [8, 15], p = frisk('butik.moent', a, b); for (;;) { const pung = [5, ...(p > 8 ? [5] : []), 2, 2, 1, 1, ...shuffle([1, 2, 2, 1]).slice(0, lv > 4 ? 1 : 2)]; if (sum(pung) > p && maader(pung, p).length > 1) return { k, pris: p, pung: shuffle(pung) }; } }
  if (k === 'huller') {
    // Netop så mange mønter, som der er huller. Fra niveau 8 er det ikke bare de største mønter først
    for (;;) {
      const p = frisk('butik.huller', lv < 7 ? 6 : 8, lv < 7 ? 12 : lv < 8 ? 15 : 18), pung = [5, 5, 2, 2, 2, 1, 1, ...(lv > 7 ? [10] : [1])], m = maader(pung, p), antal = m.map(sum), faerrest = Math.min(...antal);
      const kan = [...new Set(antal)].filter((h) => h > 1 && h < 7 && (lv < 8 || h > faerrest)); if (new Set(antal).size > 1 && kan.length) return { k, pris: p, pung: shuffle(pung), huller: pick(kan) };
    }
  }
  if (k === 'sammen') {
    if (lv > 5) { const c = [heltal(1, 5), heltal(2, 5), heltal(1, 4)]; return { k, priser: c }; }
    const s = frisk('butik.sammen', lv < 2 ? 3 : lv + 2, [5, 6, 8, 10, 12][lv - 1]), a = heltal(Math.max(1, s - 9), Math.min(s - 1, 9)); return { k, priser: [a, s - a] };
  }
  if (k === 'raad') { const m = frisk('butik.raad', lv < 4 ? 3 : 5, lv < 4 ? 6 : 10), dyr = shuffle([1, 2, 3, 4, 5]).slice(0, 2).map((d) => m + d); return { k, penge: mynt(m, lv > 3), priser: shuffle([Math.max(1, m - heltal(0, 2)), ...dyr]) }; }
  if (k === 'par') {
    for (;;) {
      const m = frisk('butik.par', lv < 6 ? 5 : lv < 7 ? 7 : 9, lv < 6 ? 8 : lv < 7 ? 10 : 15), n = lv < 6 ? 3 : 4, p = sample(Array.from({ length: Math.min(12, m - 1) }, (_, i) => i + 1), n); if (p.length < n) continue;
      let hits = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (p[i] + p[j] === m) hits++; if (hits === 1) return { k, penge: mynt(m, true), priser: p };
    }
  }
  const betaler = lv < 5 ? 5 : lv < 8 ? 10 : 20; let priser: number[];
  if (lv > 6 && (lv < 8 || Math.random() < 0.4)) { const s = lv < 8 ? frisk('butik.tilbage', 4, 9) : heltal(11, 17), a = heltal(Math.max(2, s - 9), Math.min(s - 2, 9)); priser = [a, s - a]; }
  else priser = [lv < 5 ? frisk('butik.tilbage', 1, 4) : lv < 6 ? frisk('butik.tilbage', 5, 9) : lv < 8 ? frisk('butik.tilbage', 2, 9) : frisk('butik.tilbage', 11, 18)];
  return { k: 'tilbage', betaler, priser };
}
/** Et beløb i mønter: enere, eller blandet med de største først. */
export function mynt(m: number, blandet: boolean) { const l: number[] = []; for (const v of blandet ? [5, 2, 1] : [1]) while (m >= v && (v < 5 || l.filter((c) => c === 5).length < 2)) { l.push(v); m -= v; } return l; }

// ---- Kunderne ----
interface Kunde { id: FigId; s: number; navn?: 'rim' | 'sol' | 'fe' | 'guli' | 'drage' | 'robot'; /** Sådan bliver kunden glad. */ glad: 'spis' | 'dans' | 'snur' | 'kast'; flyv?: boolean }
const KUNDER: Kunde[] = [
  { id: 'rim', s: 1.2, navn: 'rim', glad: 'snur' }, { id: 'sol', s: 1.2, navn: 'sol', glad: 'kast' }, { id: 'blomsterfe', s: 1.24, navn: 'fe', glad: 'snur', flyv: true }, { id: 'guli', s: 1.5, navn: 'guli', glad: 'dans' }, { id: 'drage', s: 1.5, navn: 'drage', glad: 'spis', flyv: true }, { id: 'robot', s: 1.5, navn: 'robot', glad: 'dans' },
  { id: 'konge', s: 1.2, glad: 'kast' }, { id: 'pingvin', s: 1.5, glad: 'dans' }, { id: 'raev', s: 1.5, glad: 'spis' }, { id: 'pindsvin', s: 1.75, glad: 'spis' }, { id: 'froe', s: 1.6, glad: 'spis' }, { id: 'superkat', s: 1.5, glad: 'kast', flyv: true }, { id: 'prinsesse', s: 1.2, glad: 'snur' }, { id: 'ridder', s: 1.2, glad: 'kast' }, { id: 'kanin', s: 1.45, glad: 'spis' }, { id: 'rumvaesen', s: 1.5, glad: 'snur', flyv: true }, { id: 'gris', s: 1.45, glad: 'spis' }, { id: 'isbjoern', s: 1.5, glad: 'dans' },
];
/** Det, der kan købes, når det handler om penge. */
const TING: WordId[] = ['hat', 'is', 'bog', 'sko', 'ballon', 'dukke', 'lampe', 'krone', 'kugle', 'sok', 'broed', 'gave', 'krukke', 'svampe', 'lanterne', 'spande', 'ring', 'blomst'];

/** Bakkens ti pladser: to rækker à fem. */
const TI = Array.from({ length: 10 }, (_, i) => [((i % 5) - 2) * 75, i < 5 ? -31 : 35, 27] as [number, number, number]);
/** En vare eller en mønt, der kan flyttes. v = kroner (0 = en vare). */
class Ting extends Hopper { v = 0; slags = ''; inde = false; hjem: Pt = { x: 0, y: 0 }; hs = 1; travl = false }

/** Dryps butik: barnet passer disken. Tallene er til at tage og føle på: varer på bakken, mønter med prikker, og alt tælles efter. */
export class Butik extends Game {
  id = 'tal' as const; rounds = 5; maxLevel = 8; canTurn = true;
  private o!: Opg; private lv = 1; private kunde: Kunde = KUNDER[0]; private kn!: Node; private K = { gaar: 0, glad: 0, mund: 0, flip: false, snur: 0, frem: 0 };
  private ting: Ting[] = []; private lager: Node[] = []; private bak: Node | null = null; private bob: Node | null = null; private bobAaben = true; private knap: Node | null = null;
  private pyt: Node[] = []; private taeller = new Taeller(this); private brik = new Brikker(this); private tur: DrypTur | null = null; private tilstand: 'ro' | 'pak' | 'peg' = 'ro'; private wake: (() => void) | null = null;
  private vis: number | null = null; private ud = { k: 0 }; private forbi: { id: FigId; t: number } | null = null; private posen: Hopper | null = null; private setKunder = new Set<FigId>();
  private get B() { return { x: this.w * 0.657, y: this.h * 0.642 }; }
  private get bund() { return this.h * 0.875; }

  setup() {
    const { h } = this; this.rounds = this.level > 5 ? 4 : 5;
    // Kunden står bag disken
    this.kn = this.add((g) => this.tegnKunde(g), { x: this.w + 200, y: h * BUTIK.disk + 44, z: 5, hitW: 230, hitH: 260, hitY: -150, tag: 'kunde' });
    this.kn.onDown = () => { if (this.kn.x > this.w) return; this.K.glad = this.t + 0.8; void this.hopKunde(26); if (this.kunde.navn && speaking) return; if (this.bob && !this.bobAaben) { this.visBoble(3.2); return; } if (!speaking) FIGS[this.kunde.id].tap(); };
    this.add((g) => sprite2(g, 'bg-butikdisk', this.w, h, (q) => disk(q, this.w, h)), { z: 10 });
    const k = this.add((g) => kasse(g, this.vis, this.ud.k, this.t), { x: 236, y: h * BUTIK.disk + 26, z: 11, hitW: 150, hitH: 170, hitY: -80, tag: 'kasse' });
    k.onDown = () => { sfx.ding(); void this.skuffe(0.5); };
  }
  drawBack(g: G) {
    sprite2(g, 'bg-butik', this.w, this.h, (q) => butikBag(q, this.w, this.h)); const f = this.forbi; if (!f) return;
    // Den sidste kunde går hjem forbi vinduet med sin pose
    const [x, y, vw, vh] = VINDUE(this.w, this.h); g.save(); g.beginPath(); g.roundRect(x, y, vw, vh, 12); g.clip(); g.translate(x + vw + 50 - (this.t - f.t) * 74, y + vh - 8); g.scale(0.46, 0.46); g.save(); g.scale(-1, 1); FIGS[f.id].draw(g, { t: this.t, walk: 1, happy: true }); g.restore(); g.translate(56, -12 + Math.sin(this.t * 9) * 5); g.scale(0.55, 0.55); pose(g); g.restore();
    if (this.t - f.t > 4) this.forbi = null;
  }
  private tegnKunde(g: G) {
    const K = this.K, { id, s, navn } = this.kunde, F = FIGS[id], taler = !!navn && speaking && speaker === navn, f = this.finger && this.t - this.finger.t < 2 ? this.finger : { x: this.B.x, y: this.B.y };
    g.scale(K.flip ? -s : s, s); g.rotate(K.snur * Math.PI * 0.04); g.scale(Math.cos(K.snur * Math.PI * 2) || 0.01, 1);
    g.translate(0, -120); live(g, 'butik-kunde', 330, 330, (q) => { q.translate(0, 120); F.draw(q, { t: this.t, seed: 1, walk: K.gaar, happy: this.t < K.glad, open: taler ? 0.35 + Math.sin(this.t * 17) * 0.35 : this.t < K.mund ? 0.5 + Math.sin(this.t * 14) * 0.5 : 0, air: !!this.kunde.flyv && K.gaar > 0.5, look: { x: clamp((f.x - this.kn.x) / 260, -1, 1) * (K.flip ? -1 : 1), y: clamp((f.y - this.kn.y + 200) / 260, -1, 1) } }); }, 1.4);
  }
  private async hopKunde(h = 40) { const n = this.kn, y = this.h * BUTIK.disk + 44; await this.tween(n, { y: y - h }, 0.14, ease.out); await this.tween(n, { y }, 0.18, ease.in); n.poke(6); }

  // ---- Kunden kommer og går ----
  private async ind() {
    const K = this.K, kan = KUNDER.filter((c) => !this.setKunder.has(c.id)), id = nyt('butik.kunde', kan.map((c) => c.id)); this.kunde = KUNDER.find((c) => c.id === id)!; this.setKunder.add(id);
    bell(1318, 0.24); bell(1760, 0.2, 0.12); K.gaar = 1; K.flip = false; K.snur = 0; this.kn.x = this.w + 170; await this.tween(this.kn, { x: this.w * 0.385 }, 1.15, ease.out); K.gaar = 0; void this.hopKunde(18);
  }
  /** Kunden får posen, bliver glad på sin egen måde og går hjem. */
  private async farvel(v: Vare | WordId | null) {
    const K = this.K, n = this.kn, { id, navn, glad } = this.kunde; K.glad = this.t + 9; const talt = this.after(say(...(navn ? [`butik.${navn}.tak` as Line] : ['butik.naeste' as const]))); if (!navn) FIGS[id].tap();
    const p = this.posen; if (p) { p.z = 6; void p.leap(this, n.x + 96, this.h * BUTIK.disk + 34, 0.5, 120); }
    await this.wait(0.35);
    if (glad === 'spis' && v) { const m = this.add((g) => vare(g, v, 0.8), { x: n.x + 90, y: n.y - 60, z: 7, scale: 0.62 }); await this.tween(m, { x: n.x, y: n.y - 130 * this.kunde.s * 0.66, scale: 0.4 }, 0.35, ease.out); m.dead = true; K.mund = this.t + 0.8; sfx.munch(); for (let i = 0; i < 7; i++) fx.emit({ x: n.x, y: n.y - 120, vx: rand(120, -120), vy: rand(-40, -160), g: 700, life: 0.6, size: rand(9, 5), color: pick(['#ffd98a', '#fff3df', '#ff9a8a']) }); await this.wait(0.55); }
    else if (glad === 'dans') { sfx.giggle(); for (let i = 0; i < 4; i++) { await this.tween(n, { rot: i % 2 ? 0.11 : -0.11, x: n.x + (i % 2 ? 16 : -16) }, 0.15, ease.inOut); } n.rot = 0; }
    else if (glad === 'snur') { sfx.whoosh(); K.snur = 0; await this.tween(K, { snur: 2 }, 0.8, ease.inOut); K.snur = 0; fx.hearts(n.x, n.y - 200, 4); }
    else { sfx.boing(); await this.hopKunde(64); if (p) { void p.leap(this, p.x, p.y, 0.5, 130); } await this.wait(0.35); }
    await talt; K.flip = true; K.gaar = 1; void (p && this.tween(p, { x: -60 }, 1.0, ease.in)); await this.tween(n, { x: -150 }, 1.0, ease.in); K.gaar = 0; K.glad = 0; if (p) p.dead = true; this.posen = null; n.x = this.w + 200; this.forbi = { id, t: this.t };
  }

  // ---- Boblen, bakken og knappen ----
  private bobW = 300; private bobP(): Pt { const W = this.bobW; return { x: Math.min(this.w - 14 - W / 2, Math.max(this.w * 0.715, this.w * 0.385 + 122 + W / 2)), y: this.h * 0.282 }; }
  private visBoble(lukEfter = 0) {
    this.bobAaben = true; const n = this.bob; if (!n) return; void this.tween(n, { scale: 1 }, 0.3, ease.back); sfx.pop();
    if (lukEfter) void this.wait(lukEfter).then(() => { if (this.bob === n && this.bobAaben) { this.bobAaben = false; void this.tween(n, { scale: 0 }, 0.25, ease.in); } });
  }
  private lavBoble(W: number, H: number, f: (g: G) => void) { this.bobW = W; const p = this.bobP(); this.bob = this.add((g) => { boble(g, W, H, -W / 2 - 62, H / 2 + 26); f(g); }, { x: p.x, y: p.y, z: 20, scale: 0 }); this.visBoble(); }
  private lavBakke(huller: [number, number, number][] = TI, W = 420, H = 156, filt = '#7fb6e8') { const { x, y } = this.B; this.bak = this.add((g) => bakke(g, W, H, huller, filt), { x: this.w + 300, y, z: 12 }); void this.tween(this.bak, { x }, 0.45, ease.back); }
  private lavKnap() { const x = Math.min(this.w - 66, this.B.x + 300), n = (this.knap = this.button('check', PAL.green, x, this.B.y, () => this.wake?.(), 1.12)); n.z = 30; n.scale = 0; n.hitW = n.hitH = 118; void this.tween(n, { scale: 1.12 }, 0.35, ease.back); }
  private async skuffe(sek: number) { sfx.chop(); await this.tween(this.ud, { k: 1 }, 0.16); await this.wait(sek); await this.tween(this.ud, { k: 0 }, 0.22); }

  // ---- Ting, der kan flyttes ----
  private paaBakken() { return this.ting.filter((t) => t.inde && !t.dead); }
  private lavTing(slags: string, v: number, p: Pt, hs: number, delay = 0) {
    const t: Ting = new Ting((g) => { if (v) moent(g, v); else { if (t.lift > 4) shadow(g, 0, 50 + t.lift, 40, 0.2); vare(g, slags as Vare, 0.85); } }, { x: p.x, y: p.y, z: 40, scale: 0, hitW: v ? Math.max(88, MOENT[v].r * 2 + 8) : 118, hitH: v ? 88 : 112, tag: v ? 'moent:' + v : 'vare:' + slags });
    t.v = v; t.slags = slags; t.hjem = p; t.hs = hs; this.nodes.push(t); this.ting.push(t); void this.tween(t as Node, { scale: hs }, 0.3, ease.back, delay); this.fri(t); return t;
  }
  /** Ligger hjemme: kan trækkes på bakken, eller trykkes derhen. */
  private fri(t: Ting) {
    t.inde = false; t.onDown = undefined; const B = this.B;
    t.drag = { home: { ...t.hjem, scale: t.hs }, targets: () => (this.bak ? [{ x: B.x, y: B.y, r: 175, node: this.bak }] : []), accepts: () => this.tilstand === 'pak' && this.paaBakken().length < this.plads, onAccept: () => this.op(t) };
  }
  private plads = 10; private uendelig = false;
  /** Hvor ting nummer i ligger på bakken. */
  private felt(t: Ting): Pt {
    const { x, y } = this.B, o = this.o, inde = this.paaBakken();
    if (o.k === 'laeg' || o.k === 'liste') {
      const s = [...o.varer, ...o.andre], j = o.varer.length < 2 ? 0 : s.indexOf(t.slags as Vare), l = inde.filter((q) => o.varer.length < 2 || q.slags === t.slags), i = l.indexOf(t);
      // To slags: en række til hver, så længe der er plads. Ellers fyldes pladserne forfra, slags for slags
      const orden = [...inde].sort((a, b) => s.indexOf(a.slags as Vare) - s.indexOf(b.slags as Vare)), nr = o.varer.length === 2 && j < 2 && inde.every((q) => o.varer.includes(q.slags as Vare)) && o.varer.every((v) => inde.filter((q) => q.slags === v).length < 6) ? j * 5 + i : orden.indexOf(t);
      return { x: x + ((nr % 5) - 2) * 75, y: y - 34 + Math.floor(nr / 5) * 66 };
    }
    const i = inde.indexOf(t), n = this.huller; if (n) return { x: x + (i - (n - 1) / 2) * 74, y: y - 1 };
    return { x: x + ((i % 5) - 2) * 75, y: y - 33 + Math.floor(i / 5) * 66 };
  }
  private huller = 0;
  private op(t: Ting) {
    if (t.travl) return; t.travl = true; t.inde = true; t.drag = undefined; t.z = 42; t.enabled = true; sfx.snap(); this.vis = null;
    if (this.uendelig) void this.wait(0.12).then(() => { if (this.tilstand !== 'ro' || this.uendelig) this.lavTing(t.slags, t.v, t.hjem, t.hs); });
    this.ordne(); void this.wait(0.2).then(() => { t.travl = false; t.onDown = () => this.ned(t); });
  }
  private ned(t: Ting) {
    if (this.tilstand !== 'pak' || t.travl) return; t.travl = true; t.onDown = undefined; t.inde = false; t.enabled = false; sfx.pop(); this.ordne(); this.vis = null;
    void this.tween(t as Node, { x: t.hjem.x, y: t.hjem.y, scale: this.uendelig ? 0.1 : t.hs, rot: 0 }, 0.28, ease.inOut).then(() => { t.travl = false; if (this.uendelig) { t.dead = true; this.ting = this.ting.filter((q) => q !== t); } else { t.enabled = true; this.fri(t); } });
  }
  /** Rækkerne på bakken lukker sig, når noget tages væk. */
  private ordne() { for (const t of this.paaBakken()) { const p = this.felt(t); void this.tween(t as Node, { ...p, scale: t.v ? 0.78 : 0.56, rot: 0 }, 0.18, ease.out); t.hitW = t.hitH = t.v ? 88 : 116; } }
  up(id: number, x: number, y: number, c = false) { // et tryk er nok: tingen hopper selv på bakken
    const d = this.drags.get(id), n = d && !d.far && !c ? (d.node as Ting) : null; super.up(id, x, y, c); if (!n?.drag || !n.enabled) return; if (this.tilstand === 'peg') { this.selected = null; this.trykVare?.(n); return; }
    if (this.tilstand === 'pak' && this.ting.includes(n) && this.paaBakken().length < this.plads) { this.selected = null; this.op(n); }
  }
  /** Barnet lægger på bakken og trykker på knappen, til det passer. diff: under nul = for lidt, over = for meget, null = forkert på en anden måde. */
  private async pak(diff: () => number | null, fejl: (d: number | null) => Line[], hjaelp: (d: number | null) => Promise<unknown>) {
    this.lavKnap();
    for (;;) {
      this.tilstand = 'pak'; this.idle = 0; await new Promise<void>((r) => { this.wake = r; }); this.wake = null; if (this.tilstand !== 'pak') continue; this.tilstand = 'ro'; await this.wait(0.22);
      if (this.paaBakken().some((t) => t.travl)) await this.wait(0.25); const d = diff(), k = this.knap!; k.poke(6);
      if (d === 0) { k.enabled = false; this.right(k.x, k.y); void this.tween(k, { scale: 0 }, 0.3, ease.in, 0.3).then(() => { k.dead = true; }); this.knap = null; return; }
      if (!this.paaBakken().length) { sfx.no(); this.repeat(); this.dryp.react('point', 1.4); continue; }
      this.wrong(...fejl(d)); await quiet(this); await hjaelp(d); await quiet(this); this.taeller.ryd();
    }
  }
  /** Tæller det, der ligger på bakken: varer én for én, mønter med det, de er værd. */
  private taelBakke(hurtig = false, kun?: string) {
    const l = this.paaBakken().filter((t) => !kun || t.slags === kun).sort((a, b) => b.v - a.v); if (l.some((t) => t.v)) this.vis = 0; let n = 0;
    return this.taeller.op(l.map((t) => ({ v: t.v || 1, p: () => ({ x: t.x, y: t.y - 44 }), ved: () => { t.poke(7); if (t.v) this.vis = n += t.v; } })), { hurtig, s: 0.8 });
  }
  /** Alt fra bakken hopper i posen (varer) eller i kassen (mønter). */
  private async tilPosen() {
    const p = (this.posen = new Hopper((g) => pose(g, 1), { x: this.B.x + 40, y: this.h + 260, z: 45, scale: 0.95 })), mod = this.B.y + 64; this.nodes.push(p); await this.tween(p as Node, { y: mod }, 0.4, ease.back); const l = this.paaBakken();
    for (const [i, t] of l.entries()) { t.enabled = false; t.z = 44; void t.leap(this, p.x, mod - 90, 0.34, 150, true).then(() => { t.dead = true; sfx.plop(); p.poke(5); }); await this.wait(0.09 - Math.min(0.05, i * 0.006)); }
    await this.wait(0.38); vaek(this, this.bak); this.bak = null; await p.leap(this, this.kn.x + 150, this.h * BUTIK.disk + 70, 0.4, 60);
  }
  private async tilKassen(l: Ting[]) {
    void this.skuffe(0.5 + l.length * 0.06); for (const t of l) { t.enabled = false; t.z = 60; void t.leap(this, 236, this.h * BUTIK.disk, 0.42, 130).then(() => { t.dead = true; }); await this.wait(0.05); }
    await this.wait(0.4); hiss(5200, { dur: 0.18, vol: 0.2 }); bell(1568, 0.34); bell(2093, 0.3, 0.09); fx.sparkle(236, this.h * BUTIK.disk - 90, '#ffd75e', 10, 230);
  }
  /** En købt ting pakkes ind og flyver til kunden. */
  private async solgt(vs: WordId[], fra: Pt[]) {
    const p = (this.posen = new Hopper((g) => pose(g), { x: this.kn.x + 150, y: this.h + 200, z: 45, scale: 0.95 })); this.nodes.push(p); await p.leap(this, this.kn.x + 150, this.h * BUTIK.disk + 70, 0.4, 60);
    for (const [i, v] of vs.entries()) { const t = new Hopper((g) => vare(g, v), { x: fra[i].x, y: fra[i].y, z: 44, scale: 0.8 }); this.nodes.push(t); await t.leap(this, p.x, p.y - 90, 0.42, 140, true); t.dead = true; sfx.plop(); p.poke(6); }
  }
  private ryd() {
    this.tilstand = 'ro'; this.taeller.ryd(); this.brik.vaek(); this.vis = null; this.huller = 0; this.uendelig = false; this.plads = 10; for (const n of [this.bak, this.bob, this.knap, ...this.lager, ...this.pyt, ...this.ting.filter((t) => !t.dead)]) vaek(this, n); this.bak = this.bob = this.knap = null; this.lager = []; this.pyt = []; this.ting = []; this.gaet = null;
  }

  // ---- Runderne ----
  async intro() { void this.ask('butik.velkommen'); }
  async round(i: number) {
    this.lv = this.level; this.treat = treatOf(['aeble', 'banan', 'fisk', 'blomst', 'broed', 'is', 'hat', 'bog', 'krone', 'gave']); this.hint = () => { const m = this.bot(); return !m ? null : 'tap' in m ? { from: m.tap } : 'drag' in m ? { from: m.drag[0], to: m.drag[1] } : null; };
    if (i) this.prompt = []; await this.ind(); const slags = this.turn ? 'laeg' : opgave('tal.butik', TYPER, this.lv), o = (this.o = lav(slags, this.turn ? Math.min(2, this.lv) : this.lv)); let vundet: Vare | WordId | null = null;
    if (this.kunde.navn) { await quiet(this); if (!this.turn) await this.after(say(`butik.${this.kunde.navn}` as Line)); }
    if (o.k === 'laeg' || o.k === 'liste') vundet = await this.varer(o); else if (o.k === 'betal' || o.k === 'moent' || o.k === 'huller') vundet = await this.betal(o); else if (o.k === 'sammen') vundet = await this.sammen(o.priser); else if (o.k === 'tilbage') vundet = await this.tilbage(o.betaler, o.priser); else vundet = await this.koeb(o as Extract<Opg, { k: 'raad' | 'par' }>);
    vaek(this, this.bob); this.bob = null; await quiet(this); await this.farvel(vundet); this.ryd(); await quiet(this);
  }
  private seddel(g: G, v: Vare | WordId, n: number, x: number, y: number, k: number) { g.save(); g.translate(x, y); g.scale(k, k); g.save(); g.translate(-88, 0); g.scale(0.92, 0.92); vare(g, v); g.restore(); digits(g, n, 34, -14, 88); fives(g, n, 34, n > 5 ? 48 : 46, 7.5, PAL.orange); g.restore(); }

  /** Læg det på bakken, som kunden beder om. */
  private async varer(o: Extract<Opg, { k: 'laeg' | 'liste' }>) {
    const m = o.varer.length, huske = o.k === 'liste' && this.lv > 3, s = shuffle([...o.varer, ...o.andre]), x0 = 250, dx = Math.min(270, (this.w - x0 - 40) / s.length); this.uendelig = true;
    this.lavBoble(m > 2 ? 520 : m > 1 ? 480 : 360, 220, (g) => { if (m < 2) this.seddel(g, o.varer[0], o.n[0], 14, 0, 1.12); else if (m < 3) o.varer.forEach((v, j) => this.seddel(g, v, o.n[j], j * 230 - 108, 0, 0.92)); else o.varer.forEach((v, j) => { g.save(); g.translate((j - 1) * 160, 0); g.save(); g.translate(-32, -30); vare(g, v, 0.9); g.restore(); digits(g, o.n[j], 42, -28, 74); fives(g, o.n[j], 0, 58, 8, PAL.orange); g.restore(); }); });
    this.lavBakke(); const cx = x0 + (this.w - x0 - 40) / 2;
    s.forEach((v, j) => { const p = { x: cx + (j - (s.length - 1) / 2) * dx, y: this.bund }, k = this.add((g) => vareKasse(g, v), { x: p.x, y: this.h + 160, z: 20 }); this.lager.push(k); void this.tween(k, { y: p.y - 4 }, 0.45, ease.back, j * 0.08); });
    const linjer: Line[] = o.varer.flatMap((v, j) => [...(j ? ['tal.og' as const] : []), `butik.${v}` as Line, num(o.n[j])]);
    if (this.turn) await this.after(say('tur.nu')); else void this.ask(...linjer, 'butik.bakke');
    await this.wait(0.4); s.forEach((v, j) => this.lavTing(v, 0, { x: cx + (j - (s.length - 1) / 2) * dx, y: this.bund - 44 }, 0.86, j * 0.06)); await this.wait(0.3);
    const har = (v: string) => this.paaBakken().filter((t) => t.slags === v).length, diff = () => { const d = o.varer.map((v, j) => har(v) - o.n[j]), fremmed = o.andre.some((v) => har(v)); return fremmed || (d.some((q) => q > 0) && d.some((q) => q < 0)) ? null : sum(d); };
    if (this.turn) await this.drypPakker(o.varer[0], o.n[0]);
    else if (huske) { this.tilstand = 'pak'; void (async () => { const b = this.bob; await quiet(this); await this.wait(1.2); if (this.bob === b && b && !this.paaBakken().length) { this.bobAaben = false; void this.tween(b, { scale: 0 }, 0.3, ease.in); } })(); }
    await this.pak(diff, (d) => [d === null ? 'butik.andet' : d < 0 ? 'butik.mere' : 'butik.mindre'], async () => {
      // Først vises sedlen igen. Så tælles der efter, og til sidst peger hånden
      if (huske) this.visBoble(this.mistakes > 1 ? 0 : 5); if (!huske || this.mistakes > 1) for (const v of o.varer) await this.taelBakke(false, v);
    });
    for (const v of o.varer) await this.taelBakke(m > 1 || this.mistakes > 0, v); this.taeller.ryd(); this.making = { k: 'sten', n: clamp(sum(o.n), 1, 20) }; this.uendelig = false; for (const t of this.ting) if (!t.inde) vaek(this, t); for (const k of this.lager) void this.tween(k, { y: this.h + 200 }, 0.35, ease.in); await this.tilPosen(); return o.varer[0];
  }
  /** Dryps tur: han pakker, tæller højt og springer måske én over. */
  private async drypPakker(v: Vare, n: number) {
    const ret = Math.random() < 0.34, k = ret ? n : clamp(n + pick([-1, 1, 1]), 1, 9) || n + 1; this.prompt = ['tur.nu']; this.dryp.react('dance', 2); this.tilstand = 'pak';
    for (let i = 0; i < k; i++) { const t = this.ting.find((q) => !q.inde && q.slags === v && !q.dead && q.enabled); if (t) { t.enabled = false; this.op(t); } bell(392 * 2 ** (i / 12), 0.16); await this.wait(0.42); }
    this.tilstand = 'ro'; await this.after(say(`butik.${v}` as Line, num(n))); this.tur = new DrypTur(this, ret || k === n); for (const q of this.ting) if (!q.inde) q.enabled = false; for (const q of this.lager) void this.tween(q, { alpha: 0.25 }, 0.2); for (const q of this.ting) if (!q.inde) q.alpha = 0;
    await this.tur.judge(this.B.x, this.bund - 14); this.tur = null; for (const q of this.lager) void this.tween(q, { alpha: 1 }, 0.2); for (const q of this.ting) { q.enabled = true; q.alpha = 1; }
    this.prompt = [`butik.${v}` as Line, num(n), 'butik.bakke'];
  }
  /** Tingen, der skal betales, med prisen på. */
  private vareMedPris(g: G, v: WordId, p: number, x: number, k = 1) { g.save(); g.translate(x, -6); g.scale(k, k); g.save(); g.translate(0, -28); vare(g, v); g.restore(); g.translate(28, 56); g.rotate(-0.06 + Math.sin(this.t * 1.7 + x) * 0.04); pris(g, p); g.restore(); }
  private lavMoenter(pung: number[]) {
    const x0 = 236, x1 = this.w - 36, per = pung.length > 8 ? Math.ceil(pung.length / 2) : pung.length, r = Math.ceil(pung.length / per), dx = Math.min(104, (x1 - x0) / per), cx = (x0 + x1) / 2; this.uendelig = false;
    [...pung].sort((a, b) => b - a).forEach((v, i) => { const q = Math.floor(i / per), k = Math.min(per, pung.length - q * per); this.lavTing('moent', v, { x: cx + ((i % per) - (k - 1) / 2) * dx, y: this.bund - 6 + (q - (r - 1) / 2) * 96 }, 1, i * 0.04); });
  }
  private async betal(o: Extract<Opg, { k: 'betal' | 'moent' | 'huller' }>) {
    const v = nyt('butik.ting', TING), H = o.huller ?? 0; this.huller = H; this.lavBoble(270, 230, (g) => this.vareMedPris(g, v, o.pris, 0, 1.25));
    this.lavBakke(H ? Array.from({ length: H }, (_, i) => [(i - (H - 1) / 2) * 74, 2, 34]) : TI, H ? Math.max(260, H * 74 + 52) : 420, H ? 124 : 156, '#8fd6a8'); if (H) this.plads = H;
    void this.ask('butik.koster', num(o.pris), H ? 'butik.huller' : 'butik.penge'); this.lavMoenter(o.pung); await this.wait(0.5);
    const lagt = () => sum(this.paaBakken().map((t) => t.v));
    await this.pak(() => { const d = lagt() - o.pris; return !d && H && this.paaBakken().length !== H ? null : d; }, (d) => (d === null ? ['butik.huller'] : [d < 0 ? 'butik.mere' : 'butik.mindre']), async (d) => { if (d !== null) await this.taelBakke(); });
    await this.taelBakke(this.mistakes > 0); this.making = { k: 'sten', n: o.pris }; this.taeller.ryd(); await this.tilKassen(this.paaBakken()); vaek(this, this.bak); this.bak = null; const b = this.bobP(); vaek(this, this.bob); this.bob = null; await this.solgt([v], [b]); return v;
  }
  private async sammen(p: number[]) {
    const vs = this.toTing(p.length), T = sum(p), W = p.length > 2 ? 500 : 420; this.lavBoble(W, 230, (g) => p.forEach((q, i) => this.vareMedPris(g, vs[i], q, (i - (p.length - 1) / 2) * (p.length > 2 ? 158 : 190), p.length > 2 ? 1 : 1.12)));
    // De små tal ligger som mønter på bakken, så de kan tælles. Senere skal prisen læses på skiltet
    const let_ = this.lv < 3; this.lavBakke(TI, 420, 156, '#8fd6a8'); const laeg = (hs = 0.62) => p.forEach((q, i) => { const f = i ? sum(p.slice(0, i)) : 0; for (let j = 0; j < q; j++) this.tael(this.taelP(f + j, T), hs, i); }); if (let_) { await this.wait(0.35); laeg(); }
    void this.ask('butik.sammen', ...p.flatMap((q, i) => [...(i ? ['tal.og' as const] : []), num(q)]));
    await this.brik.spoerg(T, bud(T, [p[0] + 1, Math.max(...p), T + 1, T - 1], this.lv < 3 ? 3 : 4), { x: (this.w + 200) / 2, y: this.bund - 14, vis: async () => { if (!this.pyt.length) laeg(); await this.wait(0.3); await this.taelPyt(false); } });
    if (!this.pyt.length) laeg(); await this.wait(0.35); if (!this.mistakes) await this.taelPyt(true); this.brik.vaek(); const s = stykke(this, [...p.flatMap((q, i) => (i ? ['+', q] : [q])), '=', T], this.B.x - 6, this.h * 0.875); this.lager.push(s); await this.after(say(...p.flatMap((q, i) => [...(i ? ['tal.og' as const] : []), num(q)]), 'tal.er', num(T))); await this.wait(0.3);
    this.making = { k: 'sten', n: T }; this.taeller.ryd(); await this.tilKassen(this.pyt as Ting[]); vaek(this, this.bak); this.bak = null; const b = this.bobP(); vaek(this, this.bob); this.bob = null; await this.solgt(vs, vs.map(() => b)); return vs[0];
  }
  /** Løse enere på bakken, som ikke kan flyttes: de viser bare, hvor mange. */
  private taelP(i: number, T: number): Pt { const [x, y] = TI[Math.min(9, i)]; return T > 10 ? { x: this.B.x + ((i % 7) - 3) * 54, y: this.B.y - 33 + Math.floor(i / 7) * 66 } : { x: this.B.x + x, y: this.B.y + y - 2 }; }
  private tael(p: Pt, hs: number, hold: number) { const n = new Ting((g) => { moent(g, 1); if (hold) { g.strokeStyle = hold > 1 ? '#4fbf63' : '#3f9cf0'; g.lineWidth = 6; g.stroke(circle(0, 0, 39)); } }, { x: p.x, y: p.y, z: 40, scale: 0 }); n.v = 1; this.nodes.push(n); this.pyt.push(n); void this.tween(n as Node, { scale: hs }, 0.25, ease.back, this.pyt.length * 0.035); return n; }
  private taelPyt(hurtig: boolean) { return this.taeller.op(this.pyt.map((n) => ({ p: () => ({ x: n.x, y: n.y - 34 }), ved: () => n.poke(7) })), { hurtig, s: 0.7 }); }
  private toTing(n: number) { const a = nyt('butik.ting', TING); return [a, ...sample(TING.filter((t) => t !== a), n - 1)]; }

  /** Kunden betaler for meget. Barnet giver tilbage, og der tælles op fra prisen, som en rigtig købmand gør. */
  private async tilbage(gav: number, p: number[]) {
    const vs = this.toTing(p.length), T = sum(p), R = gav - T; this.lavBoble(p.length > 1 ? 540 : 440, 230, (g) => { const u = p.length > 1 ? 156 : 0; p.forEach((q, i) => this.vareMedPris(g, vs[i], q, p.length > 1 ? -180 + i * u : -106, 1.05)); g.save(); g.translate(p.length > 1 ? 168 : 100, -4); g.scale(1.25, 1.25); moent(g, gav); g.restore(); });
    this.lavBakke(TI, 420, 156, '#f5a9c0'); void this.ask('butik.koster', num(T), 'butik.faar', num(gav), 'butik.tilbage'); await this.wait(0.5);
    this.uendelig = true; const cx = (this.w + 200) / 2, mk = [1, 2, ...(R > 4 ? [5] : [])]; mk.forEach((v, i) => { const q = { x: cx + (i - (mk.length - 1) / 2) * 170, y: this.bund - 6 }; for (let j = 2; j > 0; j--) this.lager.push(this.add((g) => moent(g, v), { x: q.x + j * 3, y: q.y + j * 11, z: 30 - j })); this.lavTing('moent', v, q, 1, i * 0.06); });
    // Tierstængerne viser prisen og de tomme pladser op til det, kunden betalte
    let hjaelper: Node | null = null; const vis = () => { if (hjaelper) return; hjaelper = this.add((g) => { const d = 26, per = gav > 10 ? 10 : 5, r = gav / per; g.save(); g.translate(0, 0); for (let i = 0; i < gav; i++) { const x = ((i % per) - (per - 1) / 2) * d, y = (Math.floor(i / per) - (r - 1) / 2) * d; fill(g, circle(x, y, 11), i < T ? '#e2706a' : '#ffffff'); if (i >= T) { g.strokeStyle = '#f29ab4'; g.lineWidth = 3; g.setLineDash([4, 4]); g.stroke(circle(x, y, 10)); g.setLineDash([]); } } g.restore(); }, { x: this.kn.x + 2, y: this.h * BUTIK.disk + 78, z: 14, scale: 0 }); void this.tween(hjaelper, { scale: 1.1 }, 0.3, ease.back); this.lager.push(hjaelper); };
    const opFra = async (hurtig: boolean) => { const l = this.paaBakken().sort((a, b) => b.v - a.v); await this.after(say(num(T))); await this.taeller.op(l.map((t) => ({ v: t.v, p: () => ({ x: t.x, y: t.y - 44 }), ved: () => t.poke(7) })), { fra: T, hurtig, s: 0.8 }); };
    await this.pak(() => sum(this.paaBakken().map((t) => t.v)) - R, (d) => [d! < 0 ? 'butik.mere' : 'butik.mindre'], async () => { await opFra(false); if (this.mistakes > 1) vis(); });
    if (!this.mistakes) await opFra(false); else await this.taelBakke(true); this.taeller.ryd(); this.uendelig = false; const s = stykke(this, [gav, '−', T, '=', R], this.B.x - 6, this.h * 0.875); for (const t of this.ting) if (!t.inde) vaek(this, t); for (const n of this.lager) vaek(this, n); this.lager = [s]; await this.wait(1.5); this.making = { k: 'sten', n: R };
    for (const t of this.paaBakken()) { t.enabled = false; t.z = 60; void t.leap(this, this.kn.x + 40, this.kn.y - 90, 0.4, 90).then(() => { t.dead = true; sfx.pick(); }); await this.wait(0.07); } await this.wait(0.35); vaek(this, this.bak); this.bak = null; vaek(this, this.bob); this.bob = null; const b = this.bobP(); await this.solgt(vs, vs.map(() => b)); return vs[0];
  }

  // ---- Har kunden råd? ----
  private gaet: { ret: number[]; valgt: number[] } | null = null;
  private async koeb(o: Extract<Opg, { k: 'raad' | 'par' }>) {
    const m = sum(o.penge), par = o.k === 'par', n = o.priser.length, vs = this.toTing(n), ret = par ? [] as number[] : [o.priser.findIndex((p) => p <= m)]; if (par) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (o.priser[i] + o.priser[j] === m) ret.push(i, j);
    // Pungens mønter i boblen, tallet med, når der er mange
    const l = o.penge, d = 84, W = Math.max(300, Math.min(5, l.length) * d + 60); this.lavBoble(W, l.length > 5 ? 230 : 190, (g) => { const r = Math.ceil(l.length / 5); l.forEach((v, i) => { const k = Math.min(5, l.length - Math.floor(i / 5) * 5); g.save(); g.translate(((i % 5) - (k - 1) / 2) * d, (Math.floor(i / 5) - (r - 1) / 2) * 86); g.scale(0.86, 0.86); moent(g, v); g.restore(); }); });
    this.lavBakke(par ? [[-92, 0, 62], [92, 0, 62]] : [[0, 0, 64]], par ? 400 : 240, 156, '#c9b3f2'); void this.ask(par ? 'butik.par' : 'butik.raad'); await this.wait(0.3);
    const x0 = 236, x1 = this.w - 40, dx = Math.min(220, (x1 - x0) / n), G_ = (this.gaet = { ret, valgt: [] as number[] }); const hjem = o.priser.map((_, i) => ({ x: (x0 + x1) / 2 + (i - (n - 1) / 2) * dx, y: this.bund - 10 }));
    let klar: (() => void) | null = null; const B = this.B, plads = (i: number): Pt => (par ? { x: B.x + (G_.valgt.indexOf(i) ? 92 : -92), y: B.y - 8 } : { x: B.x, y: B.y - 8 });
    const tag = (i: number) => { if (this.tilstand !== 'peg' || G_.valgt.includes(i)) return; const t = this.ting[i]; G_.valgt.push(i); t.drag = undefined; t.enabled = true; t.z = 42; sfx.snap(); void this.tween(t as Node, { ...plads(i), rot: 0, scale: 0.8 }, 0.25, ease.back); if (G_.valgt.length === (par ? 2 : 1)) { this.tilstand = 'ro'; void this.wait(0.45).then(() => klar?.()); } else t.onDown = () => slip(i); };
    const slip = (i: number) => { const t = this.ting[i]; if (this.tilstand !== 'peg') return; G_.valgt = G_.valgt.filter((q) => q !== i); hjemad(t, i); sfx.pop(); };
    const hjemad = (t: Ting, i: number) => { t.onDown = undefined; t.enabled = true; t.drag = { home: { ...hjem[i], scale: 1 }, targets: () => (this.bak ? [{ x: B.x, y: B.y, r: 175, node: this.bak }] : []), accepts: () => this.tilstand === 'peg', onAccept: () => tag(i) }; void this.tween(t as Node, { ...hjem[i], scale: 1, rot: 0 }, 0.35, ease.back); };
    o.priser.forEach((p, i) => { const t: Ting = new Ting((g) => { g.save(); g.translate(0, -14); vare(g, vs[i], 1); g.restore(); g.save(); g.translate(34, 48); g.rotate(-0.06); pris(g, p); g.restore(); }, { x: hjem[i].x, y: this.h + 150, z: 40, hitW: 140, hitH: 160, tag: 'pris:' + p }); t.v = p; t.hjem = hjem[i]; this.nodes.push(t); this.ting.push(t); hjemad(t, i); });
    this.trykVare = (t) => tag(this.ting.indexOf(t));
    await this.wait(0.35);
    for (;;) {
      this.tilstand = 'peg'; this.idle = 0; G_.valgt = []; await new Promise<void>((r) => { klar = r; }); klar = null; const T = sum(G_.valgt.map((i) => o.priser[i])), ok = par ? T === m : T <= m; if (ok) break;
      const dyrt = T > m; this.wrong(dyrt ? 'butik.dyrt' : 'butik.rest'); await quiet(this); if (par) { const s = stykke(this, [...G_.valgt.flatMap((i, j) => (j ? ['+', o.priser[i]] : [o.priser[i]])), '=', T], B.x, this.h * 0.53, { z: 80, k: 0.9 }); await this.after(say(num(o.priser[G_.valgt[0]]), 'tal.og', num(o.priser[G_.valgt[1]]), 'tal.er', num(T))); await this.wait(0.5); vaek(this, s); } if (this.mistakes < 3) await this.pengeTal(m);
      for (const i of G_.valgt) hjemad(this.ting[i], i); await this.wait(0.35);
    }
    this.trykVare = null; for (const t of this.ting) { t.drag = undefined; t.onDown = undefined; } this.right(B.x, B.y - 60); const koebt = G_.valgt, T = sum(koebt.map((i) => o.priser[i])); if (!this.mistakes) await this.pengeTal(m);
    const s = stykke(this, par ? [o.priser[koebt[0]], '+', o.priser[koebt[1]], '=', T] : [m, '−', T, '=', m - T], this.B.x - 6, this.h * 0.875); this.lager.push(s); for (const [i, t] of this.ting.entries()) if (!koebt.includes(i)) vaek(this, t); void this.cheer(); await this.wait(1.7); this.making = { k: 'sten', n: m };
    void this.skuffe(0.4); bell(1568, 0.34, 0.2); bell(2093, 0.3, 0.29); const fra = koebt.map((i) => ({ x: this.ting[i].x, y: this.ting[i].y })); for (const i of koebt) this.ting[i].dead = true; vaek(this, this.bak); this.bak = null; vaek(this, this.bob); this.bob = null; await this.solgt(koebt.map((i) => vs[i]), fra); return vs[koebt[0]];
  }
  private trykVare: ((t: Ting) => void) | null = null;
  /** Kundens penge tælles i boblen. */
  private async pengeTal(m: number) { const o = this.o as Extract<Opg, { k: 'raad' | 'par' }>, l = o.penge, p = this.bobP(), r = Math.ceil(l.length / 5); await this.taeller.op(l.map((v, i) => { const k = Math.min(5, l.length - Math.floor(i / 5) * 5); return { v, p: () => ({ x: p.x + ((i % 5) - (k - 1) / 2) * 84, y: p.y + (Math.floor(i / 5) - (r - 1) / 2) * 86 - 48 }) }; }), { hurtig: this.mistakes > 1 && m > 0, s: 0.75 }); this.taeller.ryd(); }

  bot(): BotMove | null {
    if (this.tur) return this.tur.bot(); const b = this.brik.bot(); if (b) return b; const B = this.B, o = this.o, i_luften = this.ting.some((t) => t.travl || (t.drag && !t.dead && Math.hypot(t.x - t.hjem.x, t.y - t.hjem.y) > 4 && !this.drags.size));
    if (this.tilstand === 'peg' && this.gaet) { const G_ = this.gaet, r = G_.ret.find((i) => !G_.valgt.includes(i)), f = this.ting.findIndex((t, i) => !G_.ret.includes(i) && !!t.drag), t = this.ting[r ?? 0]; const galt = G_.valgt.find((i) => !G_.ret.includes(i)); if (galt !== undefined) return this.ting[galt].onDown ? { tap: { x: this.ting[galt].x, y: this.ting[galt].y } } : null; if (r === undefined || !t.drag || i_luften) return null; return { drag: [{ x: t.x, y: t.y }, B], wrong: f >= 0 ? { drag: [{ x: this.ting[f].x, y: this.ting[f].y }, B] } : undefined }; }
    if (this.tilstand !== 'pak' || !this.knap || this.knap.scale < 1 || i_luften) return null; const k = { x: this.knap.x, y: this.knap.y }, inde = this.paaBakken(), ude = this.ting.filter((t) => !t.inde && !t.dead && t.drag && t.enabled && t.scale > 0.7);
    const traek = (t?: Ting): BotMove | null => (t ? { drag: [{ x: t.x, y: t.y }, B], wrong: inde.length ? { tap: k } : undefined } : null), vaek_ = (t?: Ting): BotMove | null => (t?.onDown ? { tap: { x: t.x, y: t.y }, wrong: { tap: k } } : null);
    if (o.k === 'laeg' || o.k === 'liste') { const for_ = inde.find((t) => o.andre.includes(t.slags as Vare) || inde.filter((q) => q.slags === t.slags).length > o.n[o.varer.indexOf(t.slags as Vare)]); if (for_) return vaek_(for_); const mg = o.varer.find((v, j) => inde.filter((q) => q.slags === v).length < o.n[j]); return mg ? traek(ude.find((t) => t.slags === mg)) : { tap: k }; }
    if (o.k === 'tilbage') { const r = o.betaler - sum(o.priser) - sum(inde.map((t) => t.v)); if (r < 0 || (r > 0 && inde.length > 8)) return vaek_(inde[0]); return r ? traek(ude.filter((t) => t.v <= r).sort((a, c) => c.v - a.v)[0]) : { tap: k }; }
    if (o.k === 'betal' || o.k === 'moent' || o.k === 'huller') { const har = [1, 2, 5, 10].map((v) => inde.filter((t) => t.v === v).length), m = maader(o.pung, o.pris).filter((l) => !o.huller || sum(l) === o.huller), god = m.find((l) => l.every((c, i) => c >= har[i])); if (!god) { const l = m[0], i = har.findIndex((c, j) => c > l[j]); return vaek_(inde.find((t) => t.v === [1, 2, 5, 10][i])); } const i = god.findIndex((c, j) => c > har[j]); return i < 0 ? { tap: k } : traek(ude.find((t) => t.v === [1, 2, 5, 10][i])); }
    return null;
  }
  update() { if (this.idle > 5 && Math.random() < 0.004 && this.kn.x < this.w && !this.K.gaar) void this.hopKunde(12); }
}
