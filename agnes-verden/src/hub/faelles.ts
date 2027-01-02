import type { G, Node } from '../engine/scene';
import type { Hub } from '../scenes/hub';
import { quality, sprite } from '../art/kit';
import { icon } from '../art/icons';
import type { WordId } from '../words';
import { liv, type Liv, type Svar } from '../liv';
import { say, speaking, type Line } from '../engine/audio';
import { store } from '../store';
import { dyb } from './land';

/** Det, verdenen husker, så længe spillet er åbent: bønnestagen bliver stående, mens hun er ude at lege. */
export const husk = { boenne: 0, sne: 0, sneX: 0, sneV: 0, aebler: 0, faar: 0, fisk: 0, flaske: false, krone: false, drage: false, stoej: 0, /** Dagen for den seneste hilsen. */ hilst: 0, sagt: new Set<string>(), aeg: [] as number[], juletrae: 0 };
/** Tilstand, der gemmes på iPad'en. */
export const gemt = <T,>(k: string, v: T): T => (store.eget['hub.' + k] as T) ?? v;
export const gem = (k: string, v: unknown) => { store.eget['hub.' + k] = v; };

/** Det, der står længere nede, står foran. Alt på jorden ligger mellem 1,2 og 2. */
export const Z = (y: number, h: number) => 1.2 + (0.8 * y) / h;
export interface Plads { u: number; v: number; k?: number; w: number; h: number; hy?: number; z?: number }
/** Mindste trykfelt: 1,8 cm på en iPad mini, når Hub.down lægger sit slør på 14 til hver side. Tegningen må gerne være mindre. */
export const FINGER = 97;
/** En levende ting på verdenskortet. Origo er ved jorden. */
export function ting(s: Hub, id: string, o: Plads, draw: (g: G, n: Liv) => void, svar: Svar[], sjaelden?: Svar): Liv {
  const y = o.v * s.h, k = (o.k ?? 1) * dyb(o.v); return liv(s, id, draw, { x: o.u * s.w, y, s: k, z: o.z ?? Z(y, s.h), w: Math.max(o.w, FINGER / k), h: Math.max(o.h, FINGER / k), hy: o.hy }, svar, sjaelden);
}
/** Lægger mere til en tings egen opdatering. */
export function mere(n: Node, f: (dt: number) => void) { const u = n.update; n.update = (dt) => { u?.(dt); f(dt); }; return n; }
/** Et stillestående billede med origo ved jorden: b bred, op over jorden og ned under. */
export function still(g: G, key: string, b: number, op: number, ned: number, f: (q: G) => void, zoom = 1) { g.save(); g.translate(0, (ned - op) / 2); sprite(g, 'hub.' + key, b, op + ned, (q) => { q.translate(0, (op - ned) / 2); f(q); }, zoom); g.restore(); }
export const ikon = (g: G, w: WordId, k = 1) => sprite(g, 'hub.i' + w, 150, 150, (q) => icon(q, w), k);
/** Varmt lys om aftenen. */
export function gloed(g: G, x: number, y: number, r: number, a: number) {
  if (a <= 0.01) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= Math.min(1, a); g.translate(x, y); g.scale(r / 60, r / 60);
  sprite(g, 'hub.gloed', 120, 120, (q) => { const c = q.createRadialGradient(0, 0, 0, 0, 0, 60); c.addColorStop(0, 'rgba(255,214,120,.95)'); c.addColorStop(0.4, 'rgba(255,184,90,.38)'); c.addColorStop(1, 'rgba(255,170,80,0)'); q.fillStyle = c; q.fillRect(-60, -60, 120, 120); }, 0.5); g.restore();
}
/** Siger noget én gang, siden spillet blev åbnet. */
export const engang = (l: Line) => { if (speaking || husk.sagt.has(l)) return; husk.sagt.add(l); void say(l); };

/** Tegninger med mange streger har deres eget lærred, som fornyes på skift, og kun når de kan ses. */
export class Stempel {
  private c: HTMLCanvasElement | null = null; private at = -99;
  constructor(private b: number, private op: number, private ned: number, private hver: () => number, private f: (g: G) => void, private zoom = 1) {}
  tegn(g: G, takt: number) {
    const q = quality * this.zoom, H = this.op + this.ned, w = Math.ceil(this.b * q), h = Math.ceil(H * q); this.c ??= document.createElement('canvas');
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; this.at = -99; }
    const n = this.hver(); if (takt - this.at >= n) { this.at = this.at < 0 ? takt - Math.floor(Math.random() * n) : takt; const m = this.c.getContext('2d')!; m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, w, h); m.setTransform(q, 0, 0, q, (this.b / 2) * q, this.op * q); m.save(); this.f(m); m.restore(); }
    g.drawImage(this.c, -this.b / 2, -this.op, this.b, H);
  }
  /** Lærredet slippes, når tingen er ude af syne. */
  slip() { if (this.c?.width) { this.c.width = this.c.height = 0; } }
}
