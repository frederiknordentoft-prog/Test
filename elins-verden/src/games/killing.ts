import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { bell, hiss, say, sfx, tone, type Line } from '../engine/audio';
import { INK, PAL, blinkAt, box, cheeks, circle, clay, eyes, fill, line, mouth, oval, path, poly, shadow, sprite } from '../art/kit';
import { clamp, dark, ease, light, pick, rand, sample, shuffle } from '../engine/util';
import { num } from '../words';
import { BEAT, Hopper, digits, fives, plate, quiet, treatOf } from './tal';
import { DrypTur } from './dryptur';
import { motif } from '../art/made';

// ---- Killingen ----
/** c = pels, s = striber, p = pletter, m = maske og ører, h = halsbånd */
interface Fur { c: string; s?: string; p?: [string, string]; m?: string; w?: boolean; h: string }
const FUR: Fur[] = [
  { c: '#ffab5c', s: '#e8813a', w: true, h: PAL.blue }, { c: '#aab6d0', s: '#7f8db0', w: true, h: PAL.red }, { c: '#fff4e6', p: ['#f7a35c', '#7a6a86'], h: PAL.green }, { c: '#6f6088', w: true, h: PAL.yellow },
  { c: '#f6e0c4', m: '#a57f6d', h: PAL.purple }, { c: '#b98058', s: '#935d3a', h: PAL.pink }, { c: '#fffaf3', h: PAL.red }, { c: '#ffd27a', s: '#eda93f', w: true, h: PAL.purple },
  { c: '#cdbcf0', w: true, h: PAL.orange }, { c: '#8d99b5', m: '#5f6a88', h: PAL.yellow }, { c: '#ffc3a0', w: true, s: '#f0966c', h: PAL.green }, { c: '#e9e4f2', p: ['#a99cc4', '#a99cc4'], h: PAL.blue },
];
interface Look { t: number; seed?: number; look?: Pt; open?: number; happy?: boolean; air?: boolean; asleep?: boolean }
/** Hovedet, origo midt i ansigtet. */
function head(g: G, f: number, l: Look) {
  const F = FUR[f];
  sprite(g, 'kil-hoved' + f, 170, 150, (q) => {
    for (const s of [-1, 1]) {
      clay(q, path((p) => { p.moveTo(s * 8, -34); p.quadraticCurveTo(s * 24, -56, s * 40, -64); p.quadraticCurveTo(s * 47, -66, s * 48, -58); p.quadraticCurveTo(s * 55, -34, s * 50, -8); p.closePath(); }), F.m ?? (F.p && s > 0 ? F.p[1] : F.c), -66, -8, 4);
      fill(q, path((p) => { p.moveTo(s * 22, -38); p.quadraticCurveTo(s * 32, -50, s * 41, -54); p.quadraticCurveTo(s * 46, -36, s * 43, -20); p.closePath(); }), '#ffa9b9');
    }
    const h = oval(0, 0, 56, 45); clay(q, h, F.c, -45, 45, 6);
    q.save(); q.clip(h);
    if (F.p) { fill(q, oval(38, -30, 34, 30, 0.4), F.p[1]); fill(q, oval(-48, -20, 24, 26, 0.3), F.p[0]); }
    if (F.m) fill(q, oval(0, 22, 30, 28), F.m);
    if (F.w) { fill(q, oval(0, 26, 32, 24), '#fffaf0'); fill(q, path((p) => { p.moveTo(-9, 10); p.quadraticCurveTo(-3, -26, 0, -40); p.quadraticCurveTo(3, -26, 9, 10); }), '#fffaf0'); }
    if (F.s) { for (const x of [-15, 0, 15]) line(q, F.s, 6, (c) => { c.moveTo(x, -46); c.lineTo(x * 0.75, -29 + Math.abs(x) * 0.2); }); for (const s of [-1, 1]) for (const y of [4, 15]) line(q, F.s, 5, (c) => { c.moveTo(s * 58, y); c.lineTo(s * 45, y + 1); }); }
    q.restore();
    cheeks(q, 0, 15, 78, 13);
    if (!F.w && !F.m) for (const s of [-1, 1]) fill(q, oval(s * 8.5, 18, 11, 8.5), 'rgba(255,250,240,.75)');
    for (const s of [-1, 1]) for (const y of [0, 9]) line(q, F.m || F.c === '#6f6088' ? 'rgba(255,250,240,.75)' : 'rgba(59,47,74,.28)', 2.2, (c) => { c.moveTo(s * 31, 12 + y); c.quadraticCurveTo(s * 50, 9 + y * 1.2, s * 66, 9 + y * 1.7); });
    clay(q, path((p) => { p.moveTo(-7, 7); p.quadraticCurveTo(0, 4, 7, 7); p.quadraticCurveTo(6, 14, 0, 15); p.quadraticCurveTo(-6, 14, -7, 7); }), '#ff7f95', 5, 15, 1.5);
  });
  const blink = l.asleep ? 1 : blinkAt(l.t, l.seed);
  // Mørk pels: en lys ring bag øjet, så blikket kan ses
  if (F.c === '#6f6088') for (const s of [-1, 1]) fill(g, oval(s * 27, -3, 15, 16), 'rgba(255,250,240,.9)');
  eyes(g, 0, -3, 54, 12.5, { look: l.look, blink, happy: l.happy && !l.asleep });
  if ((l.open ?? 0) > 0.08) mouth(g, 0, 18, 19, l.open!); else line(g, F.m ? '#4b3a4a' : INK, 2.8, (c) => { c.moveTo(-10, 18); c.quadraticCurveTo(-5, 24, 0, 17); c.quadraticCurveTo(5, 24, 10, 18); });
}
const paw = (g: G, f: number, x: number, y: number, r: number, rot = 0) => { const F = FUR[f]; g.save(); g.translate(x, y); g.rotate(rot); clay(g, oval(0, 0, r, r * 1.3), F.w ? '#fffaf0' : F.m ?? light(F.c, 0.3), -r * 1.3, r * 1.3, 2); g.restore(); };
/** Halen, fra (0,0) og op. */
function tail(g: G, f: number, sway: number, len = 1) {
  const F = FUR[f], d = (c: G) => { c.moveTo(0, 0); c.bezierCurveTo(30 * len, 2, 34 * len + sway * 16, -44 * len, 12 * len + sway * 30, -72 * len); };
  line(g, dark(F.c, 0.13), 17, d); line(g, F.c, 13, d); g.save(); g.translate(12 * len + sway * 30, -72 * len); fill(g, circle(0, 0, 8.5), F.w ? '#fffaf0' : F.m ?? F.s ?? F.p?.[0] ?? F.c); g.restore();
}
/** Siddende killing forfra. Origo ved poterne, ca. 165 høj. */
export function kitten(g: G, f: number, l: Look) {
  const s = l.seed ?? 0, b = Math.sin(l.t * 2.4 + s * 2) * 1.6, sway = Math.sin(l.t * (l.happy ? 9 : 2.1) + s * 3), F = FUR[f];
  g.save(); g.translate(30, -14); tail(g, f, sway); g.restore();
  if (l.air) for (const k of [-1, 1]) paw(g, f, k * 22, -2, 11, k * -0.5);
  g.save(); g.translate(0, -50); sprite(g, 'kil-krop' + f + !!l.air, 130, 110, (q) => {
    q.translate(0, 50);
    const p = path((c) => { c.moveTo(-28, -84); c.bezierCurveTo(-58, -24, -48, 0, 0, 0); c.bezierCurveTo(48, 0, 58, -24, 28, -84); }); clay(q, p, F.c, -84, 0, 5);
    q.save(); q.clip(p); if (F.w) fill(q, oval(0, -40, 21, 32), '#fffaf0'); if (F.p) { fill(q, oval(40, -20, 24, 22), F.p[0]); fill(q, oval(-40, -50, 16, 20), F.p[1]); } if (F.s) for (const k of [-1, 1]) for (const y of [-44, -28]) line(q, F.s, 5, (c) => { c.moveTo(k * 52, y); c.lineTo(k * 34, y + 2); }); q.restore();
    if (!l.air) for (const k of [-1, 1]) { const c = F.w ? '#fffaf0' : F.m ?? light(F.c, 0.3); clay(q, oval(k * 16, -6, 15, 9), c, -15, 3, 2); for (const d of [-5, 0, 5]) line(q, 'rgba(59,47,74,.18)', 1.8, (z) => { z.moveTo(k * 16 + d, -4); z.lineTo(k * 16 + d, 1); }); }
    clay(q, box(-30, -76, 60, 13, 6), F.h, -76, -63, 2); clay(q, circle(0, -60, 7.5), '#ffcb3a', -68, -52, 1.5);
  }); g.restore();
  if (l.air) for (const k of [-1, 1]) paw(g, f, k * 42, -76, 11, k * 0.7);
  g.save(); g.translate(0, -106 + b); g.rotate(Math.sin(l.t * 1.3 + s * 5) * 0.05); head(g, f, l); g.restore();
}
motif.kitten = kitten;
const mjav = (p = 1, v = 0.2, at = 0) => { tone(560 * p, { to: 900 * p, type: 'triangle', dur: 0.13, vol: v, at }); tone(900 * p, { to: 480 * p, type: 'triangle', dur: 0.26, vol: v, at: at + 0.11 }); };

/** Tallet over hovedet på den, der bliver talt. */
const badge = (g: G, n: number) => sprite(g, 'kil-no' + n, 90, 100, (c) => { fill(c, poly(-10, 22, 10, 22, 0, 42), '#ffcb3a'); clay(c, circle(0, 0, 30), '#ffcb3a', -30, 30, 4); fill(c, circle(0, 0, 23), '#fffaf0'); digits(c, n, 0, 1, n > 9 ? 29 : 35); });
class Kis extends Hopper { f = 0; seed = 0; no = 0; noT = 0; happy = 0; open = 0; asleep = false; side = 0; seat: Pt = { x: 0, y: 0 }; inside = false }
interface Peek { kind: 'hoved' | 'hale' | 'pote' | 'øjne'; f: number; t: number; x: number }
type Task = 'taelt' | 'gemt' | 'kommer' | 'gaar' | 'lav';
const BW = 316, BH = 188;

/** Killingerne gemmer sig: tallenes dele, plus og minus med noget, der kan ses. Efter hvert svar tælles der efter. */
export class Killing extends Game {
  id = 'killing' as const;
  rounds = 6; canTurn = true;
  private lv = 1; private cats: Kis[] = []; private last = '';
  private boxAt: Pt & { tip: number; shake: number } | null = null; private boxNodes: Node[] = [];
  private peek: Peek | null = null; private peekIn = 1.5;
  private tokens: { n: Node; v: number }[] = []; private right_ = 0;
  private state: 'ro' | 'tæl' | 'svar' | 'kurv' = 'ro';
  private counting = 0; private counted = 0; private wake: (() => void) | null = null;
  private goal = 0; private check: Node | null = null; private extras: Node[] = [];

  /** Skiltet over tæppet, pladserne, der mangler i kurven, velkomsten (siges sammen med første opgave) og Dryps tur. */
  private spread = false; private sign: Node | null = null; private ghosts = false; private hello: Line[] = []; private tur: DrypTur | null = null;

  async intro() { this.hello = ['killing.velkommen']; }
  /** Stiller opgaven. Kun selve opgaven gentages, ikke velkomsten. */
  private task(...l: Line[]) { this.repeatLines = l; void this.ask(...this.hello, ...l); this.hello = []; }

  // ---- Killinger ----
  private cat(f: number, seat: Pt, s: number, from: Pt, delay = 0) {
    const k = new Kis((g) => this.drawCat(g, k), { x: from.x, y: from.y, scale: s, z: 10 + seat.y / 50, hitW: 118, hitH: 170, hitY: -82, tag: 'killing' });
    k.f = f; k.seed = Math.random() * 9; k.seat = seat; this.nodes.push(k); this.cats.push(k);
    k.onDown = () => this.pet(k); void this.travel(k, seat, delay); return k;
  }
  /** Hopper i små spring til pladsen. */
  private async travel(k: Kis, to: Pt, delay = 0, h = 54) {
    const x0 = k.x, y0 = k.y + k.lift, n = clamp(Math.round(Math.hypot(to.x - x0, to.y - y0) / 190), 1, 5);
    if (delay) await this.wait(delay);
    for (let i = 1; i <= n; i++) { await k.leap(this, x0 + ((to.x - x0) * i) / n, y0 + ((to.y - y0) * i) / n, 0.24, h * k.scale); if (Math.random() < 0.5) tone(rand(240, 190), { to: 120, dur: 0.05, vol: 0.12 }); }
    if (!k.inside) k.z = 10 + to.y / 50;
  }
  private look(k: Kis): Pt { const f = this.finger; return f && this.t - f.t < 2.5 ? { x: clamp((f.x - k.x) / 160, -1, 1), y: clamp((f.y - k.y + 90) / 160, -1, 1) } : { x: Math.sin(this.t * 0.7 + k.seed) * 0.6, y: 0.1 }; }
  private drawCat(g: G, k: Kis) {
    if (!k.inside) shadow(g, 0, k.lift / k.scale + 2, 60, 0.26);
    kitten(g, k.f, { t: this.t, seed: k.seed, look: this.look(k), open: k.open, happy: k.happy > 0, air: k.lift > 14, asleep: k.asleep });
    if (k.no) { const q = ease.back(clamp((this.t - k.noT) / 0.25)) * (k.inside ? 0.72 : 1) / k.scale; g.save(); g.translate(0, -186); g.scale(q, q); badge(g, k.no); g.restore(); }
  }
  private setNo(k: Kis, n: number) { k.no = n; k.noT = this.t; k.happy = 0.7; k.open = 0.8; k.poke(9); }
  private pet(k: Kis) {
    k.open = 0.9; k.poke(7);
    if (this.state === 'tæl' && !k.no) { this.counted++; this.setNo(k, this.counted); mjav(0.9 + this.counted * 0.07); void say(num(this.counted)); fx.sparkle(k.x, k.y - 150 * k.scale, '#ffcb3a', 6, 170); this.idle = 0; if (this.counted === this.cats.length) this.wake?.(); return; }
    if (k.inside && this.state === 'kurv') { this.moveCat(k, false); return; }
    k.happy = 0.8; mjav(rand(1.3, 0.85), 0.16); if (Math.random() < 0.4) fx.hearts(k.x, k.y - 130 * k.scale, 2);
  }
  /** Pladser til n killinger: én række op til tre, ellers to rækker. */
  private seats(n: number, x0: number, x1: number, wavy = false): Pt[] {
    const back = n <= 3 ? 0 : Math.floor(n / 2), front = n - back, cx = (x0 + x1) / 2, step = Math.min(wavy ? 170 : 112, (x1 - x0) / Math.max(front, 1)), yb = this.h * 0.79, yf = this.h * (n <= 3 ? 0.88 : 0.935);
    this.spread = wavy; if (wavy) return Array.from({ length: n }, (_, i) => ({ x: cx + (i - (n - 1) / 2) * step, y: this.h * (i % 2 ? 0.805 : 0.925) }));
    return [...Array.from({ length: back }, (_, i) => ({ x: cx + (i - (back - 1) / 2) * step + (back === front ? step * 0.24 : 0), y: yb })), ...Array.from({ length: front }, (_, i) => ({ x: cx + (i - (front - 1) / 2) * step - (back === front ? step * 0.24 : 0), y: yf }))];
  }
  private clear() {
    this.counting++; this.state = 'ro'; const old = this.cats, inn = this.inBasket; this.cats = [];
    if (old.length) this.making = { k: 'kurv', furs: (inn.length ? inn : old).map((k) => k.f) };
    old.forEach((k, i) => { const y = k.inside ? this.h * 0.9 : k.seat.y; k.enabled = false; k.no = 0; k.tag = ''; k.inside = false; void this.travel(k, { x: this.w + 130 + i * 30, y }, i * 0.03).then(() => (k.dead = true)); });
    for (const n of [...this.boxNodes, ...this.extras]) void this.tween(n, { x: n.x + this.w * 0.6 }, 0.5, ease.in).then(() => (n.dead = true)); this.boxNodes = []; this.extras = []; this.boxAt = null; this.peek = null; this.ghosts = false; this.unhang();
    if (this.check) { const c = this.check; this.check = null; c.enabled = false; void this.tween(c, { scale: 0 }, 0.2).then(() => (c.dead = true)); }
  }

  // ---- Skiltet: hvor mange killinger der er i alt ----
  /** faces: hver killing har sit eget billede, så man kan se, hvem der mangler. Ellers prikker i femmere. */
  private hang(n: number, faces: number[] | null) {
    const W = faces ? 116 + n * 54 : 292, x = Math.max(196 + W / 2, this.w * 0.36);
    const b = this.sign = this.add((g) => {
      g.translate(0, -84); g.rotate(Math.sin(this.t * 1.1) * 0.012); g.translate(0, 84); line(g, '#c98a55', 4, (q) => { q.moveTo(-52, -52); q.lineTo(0, -84); q.lineTo(52, -52); }); fill(g, circle(0, -85, 6.5), '#ffcb3a');
      sprite(g, `kil-skilt${n}${faces?.join() ?? ''}`, W + 30, 150, (q) => {
        clay(q, box(-W / 2, -56, W, 112, 34), '#d99a5f', -56, 56, 7); fill(q, box(-W / 2 + 11, -45, W - 22, 86, 25), '#fff6e6');
        clay(q, circle(-W / 2 + 57, -2, 35), PAL.purple, -37, 33, 4); fill(q, circle(-W / 2 + 57, -2, 28), '#fffaf0'); digits(q, n, -W / 2 + 57, -1, n > 9 ? 36 : 44);
        if (faces) faces.forEach((f, i) => { q.save(); q.translate(-W / 2 + 125 + i * 54, 2); q.scale(0.44, 0.44); head(q, f, { t: 1 }); q.restore(); }); else fives(q, n, 44, -2, 12, '#f08a4b');
      });
    }, { x, y: -160, z: 40, tag: 'skilt' });
    void this.tween(b, { y: 152 }, 0.6, ease.back, 0.15);
  }
  private unhang() { const b = this.sign; if (!b) return; this.sign = null; void this.tween(b, { y: -160 }, 0.35, ease.in).then(() => (b.dead = true)); }

  // ---- Kassen ----
  private makeBox() {
    const B = (this.boxAt = { x: this.w * 0.8, y: this.h * 0.925, tip: 0, shake: 0 });
    const place = (g: G) => { g.translate(BW / 2, 0); g.rotate(B.tip * 1.5 + Math.sin(this.t * 38) * 0.035 * B.shake); g.translate(-BW / 2, 0); };
    const back = this.add((g) => {
      shadow(g, B.tip * 90, 2, 210, 0.3); place(g);
      g.save(); g.translate(0, -BH / 2 - 10); sprite(g, 'kil-kasse-bag', BW + 140, BH + 200, (q) => { q.translate(0, BH / 2 + 10); clay(q, path((p) => { p.moveTo(-BW / 2 + 8, -BH + 4); p.lineTo(BW / 2 - 8, -BH + 4); p.lineTo(BW / 2 + 16, -BH - 62); p.quadraticCurveTo(0, -BH - 76, -BW / 2 - 16, -BH - 62); p.closePath(); }), '#cf9c66', -BH - 74, -BH, 4); fill(q, box(-BW / 2 + 6, -BH - 4, BW - 12, BH, 8), '#9c6b42'); }); g.restore();
      const p = this.peek; if (!p) return; const e = Math.min(1, Math.sin(clamp(p.t / 1.7) * Math.PI) * 1.7);
      if (p.kind === 'hale') { g.save(); g.translate(p.x, -BH + 60 - e * 78); tail(g, p.f, Math.sin(this.t * 7), 1.25); g.restore(); }
      if (p.kind === 'hoved') { g.save(); g.translate(p.x, -BH + 52 - e * 70); g.scale(0.95, 0.95); head(g, p.f, { t: this.t, look: { x: Math.sin(this.t * 3), y: 0.3 } }); g.restore(); }
    }, { x: B.x + this.w * 0.5, y: B.y, z: 10 + (B.y - 30) / 50 });
    const front = this.add((g) => {
      place(g);
      g.save(); g.translate(0, -BH / 2); sprite(g, 'kil-kasse', BW + 160, BH + 120, (q) => {
        q.translate(0, BH / 2);
        for (const s of [-1, 1]) clay(q, path((p) => { p.moveTo(s * (BW / 2 - 4), -BH + 3); p.lineTo(s * (BW / 2 + 60), -BH + 42); p.quadraticCurveTo(s * (BW / 2 + 64), -BH + 62, s * (BW / 2 + 48), -BH + 62); p.lineTo(s * (BW / 2 - 4), -BH + 26); p.closePath(); }), '#cf9c66', -BH, -BH + 64, 3);
        clay(q, box(-BW / 2, -BH, BW, BH, [6, 6, 16, 16]), '#e3b57f', -BH, 0, 7);
        fill(q, box(-20, -BH, 40, BH, 0), 'rgba(255,250,240,.28)'); fill(q, oval(0, -BH + 42, 44, 20), '#7a5232'); line(q, 'rgba(255,255,255,.35)', 4, (c) => c.ellipse(0, -BH + 44, 45, 20, 0, 0.3, 2.8));
        for (const [x, y, r] of [[-108, -48, -0.3], [112, -120, 0.35], [104, -36, 0.1]]) { q.save(); q.translate(x, y); q.rotate(r); q.globalAlpha = 0.34; fill(q, oval(0, 5, 12, 10), '#a9714b'); for (const [a, b] of [[-13, -6], [-5, -14], [5, -14], [13, -6]]) fill(q, circle(a, b, 4.6), '#a9714b'); q.restore(); }
      }); g.restore();
      const p = this.peek; if (!p) return; const e = Math.min(1, Math.sin(clamp(p.t / 1.7) * Math.PI) * 1.7);
      if (p.kind === 'pote') { const w = Math.sin(this.t * 9) * 0.22 * e; g.save(); g.beginPath(); g.rect(-BW, -BH - 200, BW * 2, 200 + 4); g.clip(); g.translate(p.x, -BH + 40); g.rotate(w); line(g, FUR[p.f].c, 24, (c) => { c.moveTo(0, 20); c.lineTo(0, -22 - e * 40); }); paw(g, p.f, 0, -26 - e * 42, 15); g.restore(); }
      if (p.kind === 'hoved') for (const s of [-1, 1]) paw(g, p.f, p.x + s * 34, -BH + 18 - e * 14, 13);
      if (p.kind === 'øjne') { g.save(); g.clip(oval(0, -BH + 42, 44, 20)); g.globalAlpha *= e; for (const s of [-1, 1]) fill(g, oval(s * 15, -BH + 42, 11, 12), '#fff3b0'); eyes(g, 0, -BH + 42, 30, 7.5, { look: { x: Math.sin(this.t * 4), y: 0 }, blink: blinkAt(this.t * 2.2) }); g.restore(); }
    }, { x: back.x, y: B.y, z: 10 + (B.y + 24) / 50, hitW: BW, hitH: BH + 40, hitY: -BH / 2, tag: 'kasse' });
    front.onDown = () => { if (B.tip) return; this.rattle(); if (!this.peek && this.cats.some((k) => k.inside)) this.startPeek(); };
    this.boxNodes = [back, front]; for (const n of this.boxNodes) void this.tween(n, { x: B.x }, 0.55, ease.back);
    sfx.whoosh();
  }
  private rattle() { const B = this.boxAt; if (!B) return; B.shake = 1; for (const n of this.boxNodes) n.poke(4); for (let i = 0; i < 4; i++) { tone(rand(190, 140), { to: 90, dur: 0.05, vol: 0.2, at: i * 0.07 }); hiss(900, { dur: 0.04, vol: 0.14, at: i * 0.07 }); } }
  private startPeek() { const k = pick(this.cats.filter((c) => c.inside)); if (!k) return; const kind = pick((['hoved', 'hale', 'pote', 'øjne'] as const).filter((q) => q !== this.peek?.kind)); this.peek = { kind, f: k.f, t: 0, x: kind === 'hoved' ? rand(70, -70) : pick([-1, 1]) * rand(105, 50) }; mjav(1.35, 0.09); }
  private async jumpIn(k: Kis, delay: number, quick = false) {
    const B = this.boxAt!, x = B.x + rand(80, -80); await this.wait(delay + 0.001);
    // Først op over kanten, så ned bag forsiden
    if (!quick) mjav(rand(1.3, 1), 0.12); k.z = 10 + (B.y - 8) / 50; await k.leap(this, x, B.y - 14, quick ? 0.42 : 0.5, 262, true);
    k.inside = true; k.enabled = false; k.scale *= 0.92; this.rattle();
  }
  /** Kassen vælter, og killingerne vrimler ud på deres pladser. */
  private async tipOut() {
    const B = this.boxAt!, out = this.cats.filter((k) => k.inside); this.peek = null; this.rattle(); await this.wait(0.12);
    void this.tween(B, { tip: 1, x: B.x + 40 }, 0.5, ease.bounce); for (const n of this.boxNodes) { n.enabled = false; n.z = 9; void this.tween(n, { alpha: 0.0, x: B.x + 260 }, 0.35, ease.in, 0.5); }
    hiss(500, { dur: 0.25, vol: 0.4 }); fx.puff(B.x, B.y, '#ffe9cf', 10);
    const seats = this.seats(out.length, this.w * 0.63, this.w - 34);
    await Promise.all(out.map(async (k, i) => { k.inside = false; k.scale /= 0.92; k.seat = seats[i]; await this.travel(k, seats[i], 0.1 + i * 0.05, 70); k.enabled = true; k.happy = 0.6; }));
  }

  // ---- Svar ----
  /** Fra venstre mod højre, og bageste række først. Sidder de spredt, er der kun én række. */
  private order(l: Kis[]) { return [...l].sort((a, b) => a.side - b.side || (!this.spread && Math.abs(a.seat.y - b.seat.y) > 40 ? a.seat.y - b.seat.y : a.seat.x - b.seat.x)); }
  /** Tæller en gruppe højt, én ad gangen, så barnet kan pege med. Stopper, hvis barnet svarer imens. fast: tallene popper bare op, mens der siges noget andet. */
  private async count(list: Kis[], fast = false) {
    const me = ++this.counting; for (const k of this.cats) k.no = 0;
    for (const [i, k] of this.order(list).entries()) {
      if (me !== this.counting) return; this.setNo(k, i + 1); bell(392 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][i] / 12), 0.2, 0, 0.4);
      await (fast ? this.wait(0.13) : Promise.all([this.after(say(num(i + 1))), this.wait(BEAT)]));
    }
    await this.wait(0.2);
  }
  /** Talbrikker. reveal viser svaret, og det sker altid – også efter et forkert. */
  private async answer(k: number, lures: number[], reveal: (wrong: boolean) => Promise<void>, sum?: () => Promise<void>) {
    const vals = [k]; for (const v of [...lures, ...shuffle([k + 1, k - 1, k + 2, k - 2, k + 3])]) if (vals.length < (this.lv < 3 ? 3 : 4) && v > 0 && v <= 10 && !vals.includes(v)) vals.push(v);
    const cs = shuffle([PAL.pink, PAL.blue, PAL.green, PAL.orange]), mixed = shuffle(vals); let shown: Promise<void> | null = null;
    this.right_ = k; this.state = 'svar'; this.idle = 0;
    await new Promise<void>((done) => {
      this.tokens = mixed.map((v, i) => {
        const y = this.h * 0.395, n = this.add((g) => { line(g, '#c98a55', 4, (q) => { q.moveTo(-34, -66); q.lineTo(0, -106); q.lineTo(34, -66); }); fill(g, circle(0, -107, 6.5), '#ffcb3a'); g.translate(0, -106); g.rotate(Math.sin(this.t * 1.4 + i * 1.7) * 0.022); g.translate(0, 106); plate(g, v, cs[i], this.lv < 4); }, { x: this.w * 0.565 + (i - (mixed.length - 1) / 2) * 164, y: y - 460, z: 60, hitW: 150, hitH: 166, tag: 'svar:' + v });
        void this.tween(n, { y }, 0.45, ease.back, i * 0.06);
        n.onDown = () => {
          if (this.state !== 'svar') return;
          if (v === k) { this.state = 'ro'; this.right(n.x, n.y - 20); n.poke(9); for (const t of this.tokens) { t.n.enabled = false; if (t.n !== n) void this.tween(t.n, { scale: 0 }, 0.25); } done(); return; }
          n.enabled = false; n.poke(-6); void this.tween(n, { alpha: 0.35, scale: 0.86 }, 0.3);
          if (!shown) { this.wrong('killing.var'); shown = quiet(this).then(() => reveal(true)); return; }
          // Anden fejl: tallet siges, og den rigtige brik vipper
          this.wrong(num(k)); const t = this.tokens.find((q) => q.v === k)!.n; t.update = () => { t.rot = Math.sin(this.t * 8) * 0.06; };
        };
        return { n, v };
      });
    });
    if (shown) { this.counting++; await shown; } else await reveal(false);
    await sum?.();
    for (const c of this.cats) { c.happy = 1.5; } void this.cheer();
    this.cats.forEach((c, i) => void this.wait(i * 0.05 + 0.001).then(() => c.leap(this, c.x, c.y + c.lift, 0.34, 60)));
    for (const { n } of this.tokens) void this.tween(n, { y: -140 }, 0.35, ease.in, 0.6).then(() => (n.dead = true)); this.tokens = [];
    await this.wait(0.8);
  }
  /** Regnestykket: tallene popper op ét for ét. */
  private async sum(a: number, op: '+' | '−', b: number, c: number) {
    const parts = [a, op, b, '=', c].map(String), cs = [PAL.blue, INK, PAL.pink, INK, PAL.purple], t0 = this.t;
    const n = this.add((g) => {
      sprite(g, 'kil-sum', 500, 150, (q) => { fill(q, box(-222, -44, 444, 100, 40), 'rgba(46,31,71,.12)'); clay(q, box(-222, -52, 444, 100, 40), '#fffaf0', -52, 48, 6); });
      parts.forEach((p, i) => { const e = ease.back(clamp((this.t - t0 - 0.15 - i * 0.24) / 0.25)); if (e <= 0) return; g.save(); g.translate((i - 2) * 82, -2); g.scale(e, e); digits(g, p, 0, 0, i % 2 ? 56 : 70, i % 2 ? 'rgba(59,47,74,.6)' : dark(cs[i], 0.12)); g.restore(); });
    }, { x: this.w * 0.56, y: 138, z: 70, scale: 0 });
    this.unhang(); if (op === '+') void say(num(a), 'tal.og', num(b), 'tal.er', num(c));
    void this.tween(n, { scale: 1 }, 0.3, ease.back); this.extras.push(n); for (let i = 0; i < 5; i++) bell(523 * 2 ** ([0, 2, 4, 7, 12][i] / 12), 0.2, 0.15 + i * 0.24, 0.5);
    await this.wait(1.25); await quiet(this);
  }

  // ---- Opgaverne ----
  private plan(i: number): Task { return (['taelt', 'gemt', i % 2 ? 'gaar' : 'kommer', 'gemt', (['lav', 'gemt', 'lav', 'gaar', 'lav'] as const)[i % 5]] as const)[this.lv - 1]; }
  /** Nye tal, aldrig de samme to gange i træk. */
  private fresh<T>(make: () => T): T { for (let i = 0; i < 40; i++) { const v = make(), k = JSON.stringify(v); if (k !== this.last) { this.last = k; return v; } } return make(); }
  private int(a: number, b: number) { return a + Math.floor(Math.random() * (b - a + 1)); }

  async round(i: number) {
    this.lv = this.level; this.treat = treatOf(i ? ['kat', 'mus', 'sok', 'fisk', 'spande', 'skaal', 'kugle'] : ['kat']); this.counted = 0; this.peek = null; this.repeatLines = null;
    this.hint = () => { const m = this.bot(); return !m ? null : 'tap' in m ? { from: m.tap } : 'drag' in m ? { from: m.drag[0], to: m.drag[1] } : null; };
    const task = this.plan(i), furs = sample(FUR.map((_, k) => k), 12), out = (k: number): Pt => ({ x: k % 2 ? this.w + 90 : this.w + 40, y: this.h * (0.79 + (k % 3) * 0.06) });
    if (this.turn) await this.drypCounts(furs, out);
    else if (task === 'taelt') {
      const n = this.fresh(() => this.int(3, 5)), seats = this.seats(n, 236, this.w - 50, true);
      seats.forEach((s, k) => this.cat(furs[k], s, 0.98, out(k), k * 0.1));
      this.state = 'tæl'; this.task('killing.taelt'); await new Promise<void>((r) => (this.wake = r)); this.wake = null; this.state = 'ro';
      await this.wait(0.7); await quiet(this); for (const k of this.cats) k.no = 0; this.task('killing.ialt');
      await this.answer(n, [], (wrong) => this.count(this.cats, !wrong));
    } else if (task === 'gemt') {
      const hard = this.lv > 3, [n, k] = this.fresh(() => { const n = hard ? this.int(6, 10) : this.int(3, 5); return [n, hard ? this.int(2, Math.min(5, n - 2)) : this.int(1, n - 1)]; });
      this.makeBox(); const S = hard ? 0.78 : 0.92, all = this.seats(n, 246, this.w * 0.62);
      all.forEach((s, j) => this.cat(furs[j], s, S, { x: -90, y: s.y }, j * 0.06));
      // Alle er fremme, når skiltet kommer. Først når barnet har hørt, hvor mange de er, gemmer nogle sig.
      this.hang(n, hard ? null : furs.slice(0, n)); this.task(num(n), 'killing.alle'); await this.wait(1.2); await quiet(this);
      const hide = shuffle(this.cats).slice(0, k), stay = this.cats.filter((c) => !hide.includes(c)); this.task('killing.gemt'); this.repeatLines = [num(n), 'killing.alle', 'killing.gemt'];
      if (hard) { // Alle vrimler på én gang, så man må regne den ud i stedet for at tælle hoppene
        for (const c of this.cats) fx.puff(c.x, c.y - 30, '#fff6e6', 3); const seats = shuffle(this.seats(n - k, 246, this.w * 0.62)); stay.forEach((c, j) => { c.seat = seats[j]; void this.travel(c, seats[j], j * 0.02, 90); });
        await Promise.all(hide.map((c, j) => this.jumpIn(c, j * 0.05, true)));
      } else { for (const c of hide) { await this.jumpIn(c, 0.05); await this.wait(0.12); } }
      this.peekIn = 0.8;
      await this.answer(k, [n - k, n], async (wrong) => { if (!wrong && !hard) void say('killing.ja'); await this.tipOut(); if (!hard) await quiet(this); const l = this.cats.filter((c) => hide.includes(c)); if (hard && !wrong) void this.count(l, true); else await this.count(l); }, hard ? () => this.sum(n - k, '+', k, n) : undefined);
    } else if (task === 'kommer' || task === 'gaar') {
      const plus = task === 'kommer', top = this.lv > 3 ? 10 : 8, [n, b] = this.fresh(() => { const n = this.int(this.lv > 3 ? 7 : 5, top); return [n, this.int(plus ? 1 : 2, Math.min(4, n - 2))]; }), a = n - b;
      if (plus) {
        const s1 = this.seats(a, 246, this.w * 0.6), s2 = this.seats(b, this.w * 0.64, this.w - 34);
        s1.forEach((s, k) => this.cat(furs[k], s, 0.82, { x: -90, y: s.y }, k * 0.06)); await this.wait(1.2); this.task('killing.kommer', 'killing.ialt');
        s2.forEach((s, k) => (this.cat(furs[a + k], s, 0.82, out(k), 0.2 + k * 0.16).side = 1)); await this.wait(0.9);
        await this.answer(n, [a, n - 1, n + 1], async (wrong) => { if (wrong) await this.count(this.cats); else void this.count(this.cats, true); }, () => this.sum(a, '+', b, n));
      } else {
        const s1 = this.seats(n, 250, this.w - 110); s1.forEach((s, k) => this.cat(furs[k], s, 0.86, { x: -90, y: s.y }, k * 0.05)); this.hang(n, null); this.task(num(n), 'killing.alle'); await this.wait(1.5); await quiet(this);
        const go = shuffle(this.cats).slice(0, b); this.task('killing.gaar', 'killing.tilbage'); for (const k of go) k.asleep = true; mjav(0.7, 0.12); await this.wait(0.5);
        this.cats = this.cats.filter((k) => !go.includes(k)); go.forEach((k, j) => { k.enabled = false; k.tag = ''; k.asleep = false; void this.travel(k, { x: this.w + 120, y: k.y }, j * 0.16).then(() => (k.dead = true)); }); await this.wait(0.7);
        await this.answer(a, [n, b, a + 1], async (wrong) => { if (wrong) await this.count(this.cats); else void this.count(this.cats, true); }, () => this.sum(n, '−', b, a));
      }
    } else await this.basket(furs);
    this.clear(); await quiet(this);
  }

  /** Dryps tur: han tæller killingerne og springer én over, tæller én to gange eller tæller sig selv med. Barnet dømmer og tæller så selv. */
  private async drypCounts(furs: number[], out: (k: number) => Pt) {
    const n = this.lv < 3 ? this.int(3, 5) : this.int(6, 8), S = n > 5 ? 0.86 : 0.98, host = this.host;
    this.seats(n, 236, this.w - 50, n < 6).forEach((s, k) => this.cat(furs[k], s, S, out(k), k * 0.1));
    this.repeatLines = ['tur.nu']; void this.ask(...this.hello, 'tur.nu'); this.hello = []; this.dryp.react('dance', 2); await this.wait(0.9 + n * 0.1); await quiet(this);
    const ok = Math.random() < 0.34, how = ok ? '' : pick(['over', 'dobbelt', 'selv'] as const), row: (Kis | null)[] = this.order(this.cats), j = 1 + this.int(0, n - 3);
    const missed = how === 'over' ? row.splice(j, 1)[0] : null; if (how === 'dobbelt') row.splice(j, 0, row[j]); if (how === 'selv') row.push(null);
    this.dryp.react('point', row.length * BEAT); let mine: Node | null = null, no = 0;
    for (const [i, k] of row.entries()) {
      no = i + 1; bell(392 * 2 ** (i / 12), 0.16, 0, 0.4);
      if (k) this.setNo(k, no); else { const q = no; mine = this.add((g) => badge(g, q), { x: host.x + 8, y: host.y - 262, z: 60, scale: 0 }); void this.tween(mine, { scale: 1 }, 0.3, ease.back); this.dryp.react('wave', 1.4); host.poke(6); }
      if (missed && i === j) void this.wait(0.35).then(() => { missed.open = 1; mjav(1.35, 0.2); void missed.leap(this, missed.x, missed.y + missed.lift, 0.3, 46); });
      await Promise.all([this.after(say(num(no))), this.wait(BEAT)]);
    }
    await this.after(say(num(no), 'killing.alle')); this.dryp.react('cheer', 1);
    this.idle = 0; this.tur = new DrypTur(this, ok); await this.tur.judge(this.w * 0.565, this.h * 0.34); this.tur = null;
    if (mine) { const m = mine; void this.tween(m, { scale: 0 }, 0.2).then(() => (m.dead = true)); }
    if (!ok) {
      for (const k of this.cats) k.no = 0; this.repeatLines = ['killing.taelt']; this.state = 'tæl'; this.idle = 0; await new Promise<void>((r) => (this.wake = r)); this.wake = null; this.state = 'ro';
      await this.wait(0.3); await quiet(this); void say(num(n), 'killing.alle'); this.right(this.w * 0.565, this.h * 0.45);
    }
    this.cats.forEach((c, i) => { c.happy = 1.5; void this.wait(i * 0.05 + 0.001).then(() => c.leap(this, c.x, c.y + c.lift, 0.34, 60)); });
    await this.wait(0.8); await quiet(this);
  }

  // ---- Niveau 5: læg lige så mange, som tallet siger ----
  private repeatLines: Line[] | null = null;
  private get inBasket() { return this.cats.filter((k) => k.inside); }
  private slot(i: number): Pt { const B = this.goalAt; return { x: B.x + ((i % 5) - 2) * 63 + (i > 4 ? 16 : -15), y: B.y + (i > 4 ? -32 : 26) }; }
  private goalAt: Pt = { x: 0, y: 0 };
  private async basket(furs: number[]) {
    const [T, a] = this.fresh(() => { const T = this.int(6, 10); return [T, this.int(Math.max(3, T - 4), T - 2)]; }), b = T - a, B = (this.goalAt = { x: this.w * 0.775, y: this.h * 0.845 }); this.goal = T;
    const back = this.add((g) => { shadow(g, 0, 6, 230, 0.3); sprite(g, 'kil-kurv-bag', 460, 240, (q) => { clay(q, oval(0, -34, 196, 62), '#b27a45', -96, 28, 5); fill(q, oval(0, -26, 176, 48), '#8a5a35'); }); }, { x: B.x + 600, y: B.y, z: 10 + (B.y - 100) / 50 });
    const front = this.add((g) => sprite(g, 'kil-kurv' + T, 480, 300, (q) => {
      const p = path((c) => { c.moveTo(-196, -34); c.bezierCurveTo(-150, 16, 150, 16, 196, -34); c.lineTo(168, 66); c.quadraticCurveTo(0, 106, -168, 66); c.closePath(); }); clay(q, p, '#d99e5f', -34, 90, 7);
      q.save(); q.clip(p); for (let r = 0; r < 5; r++) for (let i = -8; i < 9; i++) line(q, (i + r) % 2 ? 'rgba(122,82,50,.28)' : 'rgba(255,240,214,.4)', 7, (c) => { const x = i * 26 + (r % 2) * 13, y = -8 + r * 22 + 30 * (1 - (x / 200) ** 2); c.moveTo(x - 9, y); c.quadraticCurveTo(x, y + 5, x + 9, y); }); q.restore();
      line(q, dark('#d99e5f', 0.16), 19, (c) => { c.moveTo(-192, -36); c.bezierCurveTo(-150, 18, 150, 18, 192, -36); }); line(q, '#eebb80', 12, (c) => { c.moveTo(-192, -38); c.bezierCurveTo(-150, 14, 150, 14, 192, -38); });
      clay(q, circle(0, 50, 50), PAL.purple, 0, 100, 5); fill(q, circle(0, 50, 40), '#fffaf0'); digits(q, T, 0, 51, T > 9 ? 50 : 60);
    }), { x: back.x, y: B.y, z: 10 + (B.y + 40) / 50 });
    // Efter anden fejl kan man se de pladser, der mangler en killing
    const holes = this.add((g) => { if (!this.ghosts) return; const used = this.inBasket.map((k) => k.seat.x + k.seat.y * 2000), free = Array.from({ length: 10 }, (_, i) => this.slot(i)).filter((q) => !used.includes(q.x + q.y * 2000)); for (const q of free.slice(0, Math.max(0, T - used.length))) { g.save(); g.translate(q.x - B.x, q.y - B.y - 64 + Math.sin(this.t * 4 + q.x) * 3); g.scale(0.52, 0.52); fill(g, path((p) => { p.ellipse(0, 0, 56, 45, 0, 0, Math.PI * 2); for (const o of [-1, 1]) { p.moveTo(o * 10, -34); p.lineTo(o * 46, -66); p.lineTo(o * 52, -6); p.closePath(); } }), 'rgba(155,107,223,.34)'); g.setLineDash([12, 10]); line(g, '#fffaf0', 7, (c) => c.ellipse(0, 0, 56, 45, 0, 0, Math.PI * 2)); g.restore(); } }, { x: B.x, y: B.y, z: 10 + (B.y - 60) / 50 });
    this.extras.push(back, front, holes); for (const n of [back, front]) void this.tween(n, { x: B.x }, 0.55, ease.back);
    // Nogle ligger allerede i kurven; resten leger på gulvet
    const loose = this.seats(b + 2, 246, this.w * 0.53);
    for (let k = 0; k < a; k++) { const c = this.cat(furs[k], this.slot(k), 0.6, { x: this.slot(k).x + 600, y: this.slot(k).y }); c.inside = true; c.enabled = false; c.z = this.zIn(c); }
    loose.forEach((s, k) => this.cat(furs[a + k], s, 0.84, { x: -90, y: s.y }, k * 0.08));
    this.task('killing.lav'); await this.wait(1.3);
    for (const k of this.cats) { k.enabled = true; if (k.inside) this.settle(k); else this.floor(k); }
    this.state = 'kurv'; this.idle = 0;
    const c = (this.check = this.button('check', PAL.green, this.w * 0.775, this.h * 0.46, () => this.wake?.(), 1.25)); c.hitW = c.hitH = 124; c.scale = 0; void this.tween(c, { scale: 1.25 }, 0.35, ease.back);
    for (;;) {
      await new Promise<void>((r) => (this.wake = r)); this.wake = null; if (this.state !== 'kurv') continue;
      this.state = 'ro'; const inn = this.inBasket, ok = inn.length === T; for (const k of this.cats) k.enabled = false;
      if (ok) { this.right(c.x, c.y); void this.tween(c, { scale: 0 }, 0.3, ease.in, 0.35); } else { this.wrong(...(this.mistakes ? [] : ['killing.var' as const])); await quiet(this); }
      if (ok) { void this.count(inn, true); break; } await this.count(inn);
      // Først siges opgaven igen. Næste gang vises de tomme pladser, eller også melder den overflødige killing sig
      this.ghosts = this.mistakes > 1; if (this.ghosts) { void say(num(T)); for (const k of inn.slice(T)) { mjav(1.2, 0.16); k.open = 1; k.poke(10); } } else this.repeat();
      for (const k of this.cats) { k.no = 0; k.enabled = true; } this.state = 'kurv'; this.idle = 0;
    }
    await this.sum(a, '+', b, T); for (const k of this.cats) k.happy = 1.4; void this.cheer(); await this.wait(0.9);
  }
  private zIn(k: Kis) { return 10 + (this.goalAt.y + (k.seat.y > this.goalAt.y ? 20 : -20)) / 50; }
  /** I kurven: kun hovedet stikker op, og et tryk får den ud igen. */
  private settle(k: Kis) { k.drag = undefined; k.hitW = 100; k.hitH = 110; k.hitY = -110; }
  private floor(k: Kis) {
    k.hitW = 118; k.hitH = 170; k.hitY = -82; const B = this.goalAt;
    k.drag = { home: { ...k.seat, scale: 0.84 }, targets: () => [{ x: B.x, y: B.y - 40, r: 210 }], accepts: () => this.state === 'kurv' && this.inBasket.length < 10, onPick: () => { k.open = 0.8; mjav(1.1, 0.14); }, onAccept: () => this.moveCat(k, true) };
  }
  private moveCat(k: Kis, inn: boolean) {
    if (this.state !== 'kurv' || (inn && this.inBasket.length >= 10)) { mjav(0.8, 0.1); return; }
    k.enabled = false; void this.tween(k as Node, { x: k.x, y: k.y, rot: 0, scale: inn ? 0.6 : 0.84 }, 0.02);
    const used = this.inBasket.filter((q) => q !== k).map((q) => q.seat.x + q.seat.y * 2000), free = Array.from({ length: 10 }, (_, i) => this.slot(i)).find((s) => !used.includes(s.x + s.y * 2000))!;
    if (inn) k.no = 0; const floor = this.seats(this.cats.length - this.inBasket.length + (k.inside ? 1 : 0), 246, this.w * 0.53), taken = this.cats.filter((q) => q !== k && !q.inside).map((q) => q.seat), spot = [...floor, ...this.seats(8, 246, this.w * 0.53)].find((s) => taken.every((q) => Math.hypot(q.x - s.x, q.y - s.y) > 70)) ?? floor[0];
    k.inside = inn; k.seat = inn ? free : spot; k.z = inn ? this.zIn(k) : 10 + spot.y / 50 + 20;
    sfx.boing(); void k.leap(this, k.seat.x, k.seat.y, 0.4, 190, inn).then(() => { sfx.snap(); k.enabled = true; k.scale = inn ? 0.6 : 0.84; if (inn) this.settle(k); else { k.z = 10 + spot.y / 50; this.floor(k); } });
  }
  up(id: number, x: number, y: number, c = false) {
    // Et tryk er nok: killingen hopper selv i kurven
    const d = this.drags.get(id), n = d && !d.far && !c ? d.node : null; super.up(id, x, y, c); if (n) this.moveCat(n as Kis, true);
  }
  repeat() { if (this.tur) super.repeat(); else if (this.repeatLines) void say(...this.repeatLines); }

  bot(): BotMove | null {
    if (this.tur) return this.tur.bot();
    if (this.state === 'tæl') { const k = this.cats.find((c) => !c.no && !c.lift && Math.abs(c.x - c.seat.x) < 4); return k ? { tap: { x: k.x, y: k.y - 80 } } : null; }
    if (this.state === 'svar') { const p = (t?: { n: Node }) => t && { x: t.n.x, y: t.n.y }, a = p(this.tokens.find((t) => t.v === this.right_ && t.n.y > this.h * 0.38)), b = p(this.tokens.find((t) => t.v !== this.right_ && t.n.enabled)); return a ? { tap: a, wrong: b && { tap: b } } : null; }
    if (this.state === 'kurv' && this.check) {
      const inn = this.inBasket, c = { x: this.check.x, y: this.check.y }; if (this.cats.some((k) => k.lift) || this.check.scale < 1.2) return null;
      if (inn.length === this.goal) return { tap: c }; const k = inn.length < this.goal ? this.cats.find((q) => !q.inside) : inn[inn.length - 1]; if (!k) return null;
      const p = { x: k.x, y: k.y - (k.inside ? 110 * k.scale : 80) }; return k.inside ? { tap: p, wrong: { tap: c } } : { drag: [p, { x: this.goalAt.x, y: this.goalAt.y - 40 }], wrong: { tap: c } };
    }
    return null;
  }
  update(dt: number) {
    for (const k of this.cats) { k.happy = Math.max(0, k.happy - dt); k.open = Math.max(0, k.open - dt * 1.7); }
    const B = this.boxAt; if (B) B.shake = Math.max(0, B.shake - dt * 2.6);
    if (this.peek) { this.peek.t += dt; if (this.peek.t > 1.7) { this.peek = null; this.peekIn = rand(1.4, 0.5); } }
    else if (this.state === 'svar' && B && !B.tip && (this.peekIn -= dt) < 0) { this.rattle(); this.startPeek(); }
    if (Math.random() < dt * 0.35) { const k = pick(this.cats.filter((c) => !c.lift && !c.inside)); if (k && !this.drags.size && this.state !== 'ro') void k.leap(this, k.x, k.y, 0.24, 18); }
  }
}
