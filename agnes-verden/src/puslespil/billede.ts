import type { G, Scene } from '../engine/scene';
import { fx } from '../engine/particles';
import { sfx } from '../engine/audio';
import { dropSprites, live, quality, sprite } from '../art/kit';
import { dyr, type DyrId } from '../art/dyr';
import { folk, type FolkId } from '../art/folk';
import { PONIES, pony, type PonyId } from '../art/pony';
import { icon } from '../art/icons';
import type { WordId } from '../words';
import { TAU, ease, rand, type Ease } from '../engine/util';

/** Et motiv er 720 × 600 med (0, 0) øverst til venstre: en stillestående baggrund og ting, der kan leve. */
export const MW = 720, MH = 600;
/** En tings tilstand. glad 1 → 0 efter et tryk. on tændes af 'on' og glider: brug mod (0–1) til at tegne efter. */
export interface Fig { t: number; glad: number; on: number; mod: number; n: number; dx: number; dy: number; rot: number; k: number; a: number }
/** Det, tingene kan gøre ved hinanden. Alle mål er motivets egne. */
export interface Leg {
  drys(x: number, y: number, c?: string, n?: number): void; puf(x: number, y: number, c?: string, n?: number): void; hjerter(x: number, y: number, n?: number): void;
  kast(x: number, y: number, tegn: (g: G) => void, o?: { vx?: number; vy?: number; g?: number; liv?: number }): void;
  glid(o: Fig, til: Partial<Fig>, sek: number, e?: Ease): Promise<void>; vent(s: number): Promise<void>; f(id: string): Fig;
  /** Får en anden ting til at reagere, som om den blev trykket på. */ prik(id: string): void;
}
export type Goer = 'hop' | 'snur' | 'ryst' | 'voks' | 'flyv' | 'on' | ((f: Fig, l: Leg, x: number, y: number) => void);
export interface Ting {
  id: string; x: number; y: number; s?: number;
  /** Trykfelt om (x, y + hy). Uden w er tingen kun til pynt (bølger, sne). */ w?: number; h?: number; hy?: number;
  /** Dyre figurer tegnes på eget lærred: bredde, højde og midte. */ flade?: [number, number, number];
  tegn: (g: G, f: Fig) => void; goer?: Goer[]; lyd?: () => void; /** Kan forsvinde i "hvad mangler"-opgaven. */ kendt?: boolean;
}
export interface Motiv { id: string; bag: (g: G) => void; ting: Ting[] }

const STEMME: Partial<Record<DyrId, () => void>> = { ko: sfx.moo, gris: sfx.oink, faar: sfx.baa, hane: sfx.crow, killing: sfx.meow, hund: sfx.woof, sneugle: sfx.hoot, froe: () => sfx.quack(), drage: sfx.whoosh, robot: sfx.zap, rumvaesen: sfx.zap, spoegelse: () => sfx.slide(), superkat: sfx.meow, kanin: sfx.squeak, pindsvin: sfx.squeak, egern: sfx.squeak, svane: sfx.quack };
/** Et frø, hvor figuren ikke blinker, når motivet står stille (t = 1). */
const froe = (x: number) => { let s = x % 7; while ((1 + s * 1.37) % 3.7 < 0.4) s += 0.4; return s; };
export const D = (id: DyrId, x: number, y: number, s: number, o: Partial<Ting> & { ryg?: boolean; liv?: object } = {}): Ting => ({ id, x, y, s, w: 150, h: 190, hy: -95, flade: [270, 320, -125], kendt: true, lyd: STEMME[id] ?? sfx.giggle, goer: ['hop', 'snur', 'voks'], tegn: (g, f) => { if (o.ryg) g.scale(-1, 1); dyr(g, id, { t: f.t, happy: f.glad > 0.2, open: f.glad * 0.7, seed: froe(x), ...o.liv }); }, ...o });
export const Fo = (id: FolkId, x: number, y: number, s: number, o: Partial<Ting> & { liv?: object } = {}): Ting => ({ id, x, y, s, w: 130, h: 250, hy: -125, flade: [300, 370, -155], kendt: true, lyd: sfx.giggle, goer: ['hop', 'snur', 'voks'], tegn: (g, f) => folk(g, id, { t: f.t, happy: f.glad > 0.2, open: f.glad * 0.7, seed: froe(x), ...o.liv }), ...o });
export const Po = (id: PonyId, x: number, y: number, s: number, o: Partial<Ting> & { ryg?: boolean; liv?: object } = {}): Ting => ({ id, x, y, s, w: 210, h: 210, hy: -100, flade: [330, 320, -115], kendt: true, lyd: sfx.neigh, goer: ['hop', 'snur', 'voks'], tegn: (g, f) => { if (o.ryg) g.scale(-1, 1); pony(g, { t: f.t, happy: f.glad > 0.2, open: f.glad * 0.6, seed: froe(x), ...o.liv }, PONIES[id]); }, ...o });
export const I = (w: WordId, x: number, y: number, s: number, o: Partial<Ting> = {}): Ting => ({ id: w, x, y, s, w: 120, h: 120, hy: 0, flade: [160, 160, 0], kendt: true, lyd: sfx.boing, goer: ['hop', 'snur', 'ryst'], tegn: (g) => icon(g, w), ...o });
/** Noget eget: størrelse w × h med foden i (x, y). */
export const E = (id: string, x: number, y: number, s: number, w: number, h: number, tegn: (g: G, f: Fig) => void, o: Partial<Ting> = {}): Ting => ({ id, x, y, s, w, h, hy: -h / 2, kendt: true, lyd: sfx.boing, goer: ['hop', 'snur', 'voks'], tegn, ...o });
/** Pynt, der bevæger sig, men ikke kan trykkes på. */
export const P = (id: string, x: number, y: number, tegn: (g: G, f: Fig) => void): Ting => ({ id, x, y, tegn });

export const hvile = (t = 1): Fig => ({ t, glad: 0, on: 0, mod: 0, n: 0, dx: 0, dy: 0, rot: 0, k: 1, a: 1 });
/** Hele motivet uden bevægelse, tegnet i 720 × 600. Bruges til brikkerne. uden = ting, der er væk. */
export function tegnStille(g: G, m: Motiv, uden: readonly string[] = [], t = 1) {
  g.save(); g.beginPath(); g.rect(0, 0, MW, MH); g.clip(); g.save(); m.bag(g); g.restore();
  for (const q of m.ting) { if (uden.includes(q.id)) continue; g.save(); g.translate(q.x, q.y); const s = q.s ?? 1; g.scale(s, s); q.tegn(g, hvile(t)); g.restore(); } g.restore();
}
/** Et motiv på sit eget lærred, så brikker og strimler blot klippes ud af det. Kald slip(), når det ikke bruges. */
export class Laerred {
  c = document.createElement('canvas'); q: number;
  constructor(public m: Motiv, public K: number, uden: string[] = [], t = 1) { this.q = Math.min(2, quality) * K; this.c.width = Math.ceil(MW * this.q); this.c.height = Math.ceil(MH * this.q); const g = this.c.getContext('2d')!; g.scale(this.q, this.q); tegnStille(g, m, uden, t); }
  /** Tegner billedet med midten i (0, 0) i brættets mål. */
  tegn(g: G, w = MW * this.K, h = MH * this.K) { if (this.c.width) g.drawImage(this.c, -w / 2, -h / 2, w, h); }
  slip() { this.c.width = this.c.height = 0; }
}

interface Kast { x: number; y: number; vx: number; vy: number; g: number; liv: number; rot: number; tegn: (g: G) => void }
/** Det levende billede. x, y = midten på scenen, K = størrelse. */
export class Levende implements Leg {
  figs = new Map<string, Fig>(); private kastet: Kast[] = []; x = 0; y = 0; K = 1; tryk = 0; t = 1;
  constructor(public m: Motiv, private s: Scene) { for (const q of m.ting) this.figs.set(q.id, hvile()); }
  f(id: string) { return this.figs.get(id) ?? hvile(); }
  private ud(x: number, y: number): [number, number] { return [this.x + (x - MW / 2) * this.K, this.y + (y - MH / 2) * this.K]; }
  drys(x: number, y: number, c = '#ffd75e', n = 10) { fx.sparkle(...this.ud(x, y), c, n, 240); }
  puf(x: number, y: number, c = '#ffffff', n = 6) { fx.puff(...this.ud(x, y), c, n); }
  hjerter(x: number, y: number, n = 5) { fx.hearts(...this.ud(x, y), n); }
  kast(x: number, y: number, tegn: (g: G) => void, o: { vx?: number; vy?: number; g?: number; liv?: number } = {}) { if (this.kastet.length > 40) this.kastet.shift(); this.kastet.push({ x, y, vx: o.vx ?? rand(120, -120), vy: o.vy ?? -260, g: o.g ?? 500, liv: o.liv ?? 1.6, rot: 0, tegn }); }
  glid(o: Fig, til: Partial<Fig>, sek: number, e: Ease = ease.out) { return this.s.tween(o, til, sek, e); }
  vent(s: number) { return this.s.wait(s); }
  prik(id: string) { const q = this.m.ting.find((k) => k.id === id); if (q) this.svar(q); }
  step(dt: number) {
    this.t += dt; for (const f of this.figs.values()) { f.t += dt; f.glad = Math.max(0, f.glad - dt * 0.8); f.mod += (f.on - f.mod) * (1 - Math.exp(-5 * dt)); }
    for (const k of this.kastet) { k.liv -= dt; k.vy += k.g * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.rot += k.vx * dt * 0.01; } this.kastet = this.kastet.filter((k) => k.liv > 0 && k.y < MH + 80);
  }
  /** Tegner omkring (0, 0) i brættets mål. dyb = tingene på eget lærred (hurtigst); ellers direkte (til levende brikker). */
  tegn(g: G, dyb = true) {
    const { m, K } = this; g.save(); g.scale(K, K); g.beginPath(); g.rect(-MW / 2, -MH / 2, MW, MH); g.clip();
    sprite(g, 'puslespil-bag-' + m.id, MW, MH, (q) => { q.translate(-MW / 2, -MH / 2); q.beginPath(); q.rect(0, 0, MW, MH); q.clip(); m.bag(q); }, K); g.translate(-MW / 2, -MH / 2);
    for (const q of m.ting) {
      const f = this.figs.get(q.id)!; if (f.a <= 0.01) continue; const s = (q.s ?? 1) * f.k; g.save(); g.globalAlpha *= f.a; g.translate(q.x + f.dx, q.y + f.dy); if (f.rot) { const m = (q.hy ?? 0) * s; g.translate(0, m); g.rotate(f.rot); g.translate(0, -m); } g.scale(s, s);
      if (q.flade && dyb) { const [w, h, y] = q.flade; g.translate(0, y); live(g, `puslespil-ting-${m.id}${q.id}`, w, h, (p) => { p.translate(0, -y); q.tegn(p, f); }, Math.min(1.1, (q.s ?? 1) * K)); } else q.tegn(g, f);
      g.restore();
    }
    for (const k of this.kastet) { g.save(); g.globalAlpha *= Math.min(1, k.liv * 3); g.translate(k.x, k.y); g.rotate(k.rot); k.tegn(g); g.restore(); } g.restore();
  }
  /** Hvad ligger under fingeren? Forrest vinder. */
  under(X: number, Y: number): Ting | undefined {
    const x = (X - this.x) / this.K + MW / 2, y = (Y - this.y) / this.K + MH / 2; if (x < 0 || y < 0 || x > MW || y > MH) return;
    for (const pad of [0, 22]) for (let i = this.m.ting.length - 1; i >= 0; i--) { const q = this.m.ting[i], f = this.f(q.id), s = q.s ?? 1; if (q.w && Math.abs(x - q.x - f.dx) < (q.w / 2) * s + pad && Math.abs(y - q.y - f.dy - (q.hy ?? 0) * s) < (q.h! / 2) * s + pad) return q; }
  }
  /** Et tryk ind i billedet. Uden for tingene kommer der stjernestøv. */
  ryk(X: number, Y: number) { const q = this.under(X, Y); if (q) this.svar(q); else { sfx.tick(); fx.sparkle(X, Y, '#fff3c4', 6, 150); } return !!q; }
  private svar(q: Ting) {
    const f = this.f(q.id), l = q.goer ?? ['hop'], w = l[f.n++ % l.length], s = q.s ?? 1, my = q.y + (q.hy ?? 0) * s; f.glad = 1; this.tryk++; (q.lyd ?? sfx.boing)();
    if (typeof w === 'function') w(f, this, q.x + f.dx, my + f.dy);
    else if (w === 'hop') { sfx.boing(); void this.glid(f, { dy: -56 }, 0.24).then(() => this.glid(f, { dy: 0 }, 0.42, ease.bounce)); }
    else if (w === 'snur') { sfx.slide(); void this.glid(f, { rot: f.rot + TAU }, 0.75, ease.inOut).then(() => { f.rot = 0; }); }
    else if (w === 'ryst') { sfx.giggle(); void this.glid(f, { rot: 0.18 }, 0.1).then(() => this.glid(f, { rot: -0.18 }, 0.14)).then(() => this.glid(f, { rot: 0 }, 0.5, ease.elastic)); }
    else if (w === 'voks') { sfx.grow(); void this.glid(f, { k: 1.35 }, 0.35, ease.back).then(() => this.vent(0.6)).then(() => this.glid(f, { k: 1 }, 0.4, ease.back)); this.hjerter(q.x + f.dx, my - 40 * s); }
    else if (w === 'flyv') { sfx.whoosh(); const d = q.x + f.dx < MW / 2 ? 1 : -1; void this.glid(f, { dx: d * (MW / 2 + 260), dy: -60 }, 0.9, ease.in).then(() => { f.dx = -d * (q.x + 200); if (d < 0) f.dx = MW - q.x + 200; return this.glid(f, { dx: 0, dy: 0 }, 1.1); }); }
    else if (w === 'on') { f.on = f.on ? 0 : 1; }
  }
  slip() { dropSprites('puslespil-bag-' + this.m.id); dropSprites('puslespil-ting-' + this.m.id); }
}
