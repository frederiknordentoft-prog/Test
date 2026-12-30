import { Node, type G } from '../engine/scene';
import type { Koekken } from '../games/koekken';
import { hiss, say, sfx, sigSom, speaker, speaking, tone, bell, type Line } from '../engine/audio';
import { fx } from '../engine/particles';
import { TAU, clamp, ease, lerp, pick, rand } from '../engine/util';
import { blinkAt, circle, clay, fill, gloss, line, live, oval, path } from '../art/kit';
import { mimik, glid, type Mimik, type Oeje, type Udtryk } from './ansigt';
import { LOOK, stand, tegnGaest, type GaestId, type Prik, type Stand } from './gaester';
import { blandet, krumme, type Ret } from './mad';
import { smag, type Dom, type Grad, type Saer } from './smag';

/** Kropsholdningen, som gæsten glider hen imod. Bevægelser skubber til den hvert øjeblik. */
type Pose = Pick<Stand, 'dx' | 'dy' | 'rot' | 'sx' | 'sy' | 'hx' | 'hy' | 'hrot' | 'hs' | 'armL' | 'armR' | 'mundL' | 'mundR' | 'egen' | 'regnbue'>;
type Bev = (p: Pose, t: number) => void;
const S = Math.sin, A = Math.abs;
const BEV = {
  tyg: (p, t) => { p.sy = 1 + S(t * 15) * 0.022; p.hy = A(S(t * 7.5)) * 5; p.hrot = S(t * 4) * 0.05; },
  hop: (p, t) => { const u = A(S(t * 7)); p.dy = -u * 46; p.sy = 1.04 - (1 - u) * 0.1; p.sx = 0.98 + (1 - u) * 0.06; p.armL = p.armR = 1; },
  dans: (p, t) => { p.rot = S(t * 6.5) * 0.11; p.dx = S(t * 6.5) * 22; p.dy = -A(S(t * 6.5)) * 18; p.hrot = -S(t * 6.5) * 0.12; p.armL = S(t * 6.5) > 0 ? 1 : 0.15; p.armR = S(t * 6.5) > 0 ? 0.15 : 1; },
  kram: (p, t) => { p.rot = S(t * 3.4) * 0.07; p.sx = 1.05 + S(t * 3.4) * 0.02; p.mundL = p.mundR = 0.55; p.hrot = S(t * 3.4) * 0.12; p.hy = 6; },
  nik: (p, t) => { p.hy = A(S(t * 6)) * 13; p.hrot = S(t * 3) * 0.03; },
  mave: (p, t) => { p.mundR = 0; p.rot = S(t * 5) * 0.03; p.sx = 1.03 + S(t * 10) * 0.012; p.hrot = 0.07; },
  skraa: (p) => { p.hrot = 0.2; p.hx = 8; }, skraa2: (p) => { p.hrot = -0.2; p.hx = -8; p.armL = 0.35; p.armR = 0.35; },
  stirre: (p, t) => { p.hs = 1.06 + S(t * 20) * 0.003; p.hy = -4; },
  ryst: (p, t) => { p.dx = S(t * 34) * 7; p.hrot = S(t * 30) * 0.06; p.sy = 0.97; },
  kold: (p, t) => { p.dx = S(t * 46) * 4; p.hrot = S(t * 40) * 0.03; p.mundL = p.mundR = 0.5; p.sy = 0.95; },
  puf: (p, t) => { p.hs = 1 + Math.min(0.12, t * 0.12); p.dx = S(t * 26) * Math.min(5, t * 5); p.sy = 1.02; },
  spyt: (p) => { p.hy = 14; p.hs = 1.1; p.rot = 0; p.sy = 0.94; p.sx = 1.05; },
  aad: (p, t) => { p.hrot = -0.12 + S(t * 9) * 0.05; p.hy = 8; p.mundR = 1; p.dy = 4; },
  besvim: (p, t) => { const u = clamp(t / 0.7); p.mundR = 1 - clamp(t * 2 - 1); p.rot = u * u * 0.5; p.dy = t < 0.5 ? -8 : Math.min(330, (t - 0.5) ** 2 * 900); },
  kig: (p, t) => { p.dy = 175 - clamp(t * 2.5) * 60; p.hrot = S(t * 3) * 0.05; },
  hoved: (p, t) => { p.hrot = S(t * 13) * 0.16; p.hx = S(t * 13) * 9; },
  // Hver sin kærlighedserklæring
  slik: (p, t) => { p.hrot = S(t * 5) * 0.16; p.hx = S(t * 5) * 12; p.sy = 1 + S(t * 10) * 0.03; p.armL = 0.3 + 0.3 * S(t * 12); p.armR = 0.3 - 0.3 * S(t * 12); p.egen = 1; },
  snur: (p, t) => { p.sx = Math.cos(t * 7) || 0.01; p.egen = clamp(S(t * 2.4)); p.dy = -A(S(t * 3.5)) * 20; p.armL = p.armR = 0.8; },
  horn: (p, t) => { p.egen = 1; p.dy = -34 - S(t * 6) * 14; p.rot = S(t * 3) * 0.07; p.hrot = S(t * 6) * 0.09; p.armL = 0.6 + S(t * 14) * 0.3; p.armR = 0.6 - S(t * 14) * 0.3; },
  bank: (p, t) => { p.armL = clamp(S(t * 11) * 1.6); p.armR = clamp(-S(t * 11) * 1.6); p.dy = -A(S(t * 11)) * 10; p.hy = A(S(t * 11)) * 8; p.egen = A(S(t * 5)); },
  hat: (p, t) => { p.egen = clamp(S(t * 3)); p.hrot = t < 1.3 ? ease.inOut(clamp(t / 1.3)) * TAU : 0; p.armL = p.armR = 0.7; p.dy = -A(S(t * 6)) * 16; },
  spaen: (p, t) => { p.dx = S(t * 8) * 74; p.rot = Math.cos(t * 8) * 0.12; p.dy = -A(S(t * 16)) * 14; p.egen = 1; p.armL = p.armR = 0.4; },
  flyv: (p, t) => { p.egen = 1; p.dy = -58 * clamp(t * 2) - S(t * 7) * 12; p.rot = S(t * 3.5) * 0.08; p.armL = p.armR = 0.45; },
  disko: (p, t) => { const k = Math.floor(t * 5) % 4; p.egen = 1; p.hx = [-16, 0, 16, 0][k]; p.hy = [0, 10, 0, -6][k]; p.hrot = [-0.12, 0, 0.12, 0][k]; p.armL = k % 2; p.armR = 1 - (k % 2); },
  lap: (p, t) => { p.egen = clamp(S(t * 3) * 1.5); p.rot = S(t * 7) * 0.08; p.dy = -A(S(t * 7)) * 26; p.armL = 0.9; p.armR = 0.2; },
  svaev: (p, t) => { p.dy = -46 - S(t * 2.4) * 16; p.rot = S(t * 1.8) * 0.09; p.armL = p.armR = 0.5; p.egen = 0.6; },
  vink: (p, t) => { p.armR = 0.85 + S(t * 11) * 0.15; p.hrot = 0.07; },
  graed: (p, t) => { p.hy = 6 + S(t * 9) * 3; p.mundL = p.mundR = clamp(S(t * 3)) * 0.4; },
  prut: (p, t) => { p.dy = -Math.max(0, S(Math.min(Math.PI, t * 6))) * 52; p.sx = 1 + S(t * 30) * 0.03; p.rot = -0.12 * clamp(1 - t); },
} satisfies Record<string, Bev>;
export type BevId = keyof typeof BEV;

const ELSKER: Record<GaestId, [Udtryk, Oeje, BevId][]> = {
  monster: [['drille', 'norm', 'slik'], ['elsker', 'hjerte', 'hop'], ['griner', 'norm', 'bank'], ['elsker', 'stjerne', 'dans']],
  prinsesse: [['elsker', 'hjerte', 'snur'], ['griner', 'norm', 'kram'], ['elsker', 'stjerne', 'hop'], ['elsker', 'hjerte', 'dans']],
  enhjoerning: [['elsker', 'stjerne', 'horn'], ['griner', 'norm', 'dans'], ['elsker', 'hjerte', 'hop'], ['drille', 'norm', 'kram']],
  trold: [['griner', 'norm', 'bank'], ['elsker', 'hjerte', 'dans'], ['drille', 'norm', 'mave'], ['elsker', 'stjerne', 'hop']],
  snemand: [['elsker', 'stjerne', 'hat'], ['griner', 'norm', 'dans'], ['elsker', 'hjerte', 'hop']],
  mus: [['griner', 'norm', 'spaen'], ['elsker', 'hjerte', 'kram'], ['elsker', 'stjerne', 'hop']],
  drage: [['elsker', 'hjerte', 'flyv'], ['griner', 'norm', 'bank'], ['elsker', 'stjerne', 'dans']],
  robot: [['elsker', 'hjerte', 'disko'], ['griner', 'stjerne', 'hop'], ['elsker', 'stjerne', 'dans']],
  pirat: [['elsker', 'hjerte', 'lap'], ['griner', 'norm', 'dans'], ['drille', 'norm', 'bank']],
};
type Braek = 'spyt' | 'aad' | 'besvim' | 'ryst' | 'prust' | 'fejl' | 'kast';
const BRAEK: Record<GaestId, Braek[]> = { monster: ['spyt', 'ryst', 'aad', 'kast'], prinsesse: ['aad', 'besvim', 'spyt', 'ryst'], enhjoerning: ['prust', 'spyt', 'aad', 'besvim'], trold: ['kast', 'aad', 'spyt'], snemand: ['ryst', 'spyt', 'besvim'], mus: ['kast', 'aad', 'besvim'], drage: ['spyt', 'prust', 'aad'], robot: ['fejl', 'spyt', 'ryst'], pirat: ['kast', 'prust', 'aad'] };
const GOD: [Udtryk, BevId][] = [['glad', 'nik'], ['drille', 'mave'], ['nyder', 'hoved'], ['glad', 'vink']], SJOV: [Udtryk, BevId][] = [['tvivl', 'skraa'], ['overrasket', 'stirre'], ['hm', 'skraa2'], ['tvivl', 'hoved']];
/** Lyden, når de bliver aet: spind, fnis og suk. */
const KAEL: Record<GaestId, (n: number) => void> = {
  monster: (n) => { sfx.purr(); if (n > 1) tone(110, { to: 160, dur: 0.5, vol: 0.2, type: 'triangle', attack: 0.1 }); }, prinsesse: (n) => (n < 2 ? sfx.giggle() : sfx.coo()), enhjoerning: (n) => { if (n === 1) sfx.neigh(); else sfx.coo(); if (n > 1) sfx.ice(); },
  trold: (n) => { for (let i = 0; i < 6; i++) tone(i % 2 ? 92 : 116, { type: 'triangle', dur: 0.12, vol: 0.28, at: i * 0.11 }); if (n > 1) hiss(300, { dur: 0.8, vol: 0.14 }); }, snemand: (n) => { sfx.ice(); if (n > 1) sfx.coo(); }, mus: (n) => (n < 2 ? sfx.squeak() : [0, 1, 2, 3].forEach((i) => tone(1300 + i * 90, { to: 1700, dur: 0.09, vol: 0.1, at: i * 0.12 }))),
  drage: (n) => { sfx.purr(); if (n > 0) hiss(500, { to: 200, dur: 0.6, vol: 0.2 }); }, robot: (n) => [0, 1, 2, 3, 4].forEach((i) => tone(n > 1 ? 660 + i * 110 : 520 + (i % 2) * 260, { type: 'square', dur: 0.07, vol: 0.045, at: i * 0.09 })), pirat: (n) => { sfx.giggle(); if (n > 1) sfx.purr(); },
};
export const STEMME: Record<GaestId, string> = { monster: 'monster', prinsesse: 'prinsesse', enhjoerning: 'enhjoerning', trold: 'trold', snemand: 'nisse', mus: 'mus', drage: 'drage', robot: 'robot', pirat: 'pirat' };
const NEJ = (id: GaestId) => (['monster', 'prinsesse', 'enhjoerning'].includes(id) ? [1, 2, 3] : [1, 2]);
const SAERLINE: Partial<Record<Saer, Line>> = { ild: 'koekken.ild', taarer: 'koekken.taarer', sur: 'koekken.sur', boevs: 'koekken.boevs', prut: 'koekken.prut', frys: 'koekken.frys', regnbue: 'koekken.regnbue', boble: 'koekken.boble', slim: 'koekken.slim', popcorn: 'koekken.popcorn', sod: 'koekken.sod', stjerner: 'koekken.stjerner' };

/** En gæst på en plads ved disken. Én ad gangen kan spise; kæl og nysgerrighed kører altid ved siden af. */
export class Gaest {
  s: Stand; node: Node; k = 1;
  private bev: Bev | null = null; private bevT = 0; private udtryk: Udtryk | null = null; private udtrykTil = 0; private oeje: Oeje = 'norm';
  /** Tygger eller reagerer: tager ikke imod mere mad. */ optaget = false; private nr = 0;
  /** Hvor mange retter i dette besøg. */ spist = 0; sidst = -99; ind = 0;
  /** Velvære 0–1.2 og seneste strøg. */ velv = 0; aeT = -9; private trin = 0; salig = 0; private sagt = -99;
  /** Mad på vej hertil: afstand og dommen, så næsen kan rynke på forhånd. */ mad: { x: number; y: number; d: number; dom: Dom } | null = null;
  private kinder = 0; private haand: Ret | null = null; private naeste = rand(6, 2); private kig = { x: 0, y: 0 }; private flue = 0; vaek = false;
  private brugt: Record<string, number> = {}; private nys = 0; boble = 0;
  constructor(public koek: Koekken, public id: GaestId, public plads: number, x: number, y: number, k: number) {
    this.k = k; this.s = stand(rand(9)); this.s.dy = 420; this.ind = koek.t;
    this.node = koek.add((g) => this.tegn(g), { x, y, z: 10, scale: k, hitW: 250, hitH: 330, hitY: -165, tag: 'gaest:' + id });
    this.node.update = (dt) => this.step(dt); this.node.onDown = () => {};
  }
  get mund() { const m = LOOK[this.id].fjaes.mund, s = this.s; return { x: this.node.x + (m.x + s.dx + s.hx) * this.k, y: this.node.y + (m.y + s.dy + s.hy) * this.k }; }
  get hovede() { return { x: this.node.x + this.s.dx * this.k, y: this.node.y + (-200 + this.s.dy) * this.k }; }
  /** Rammer (x, y) selve kroppen? */
  rammer(x: number, y: number, pad = 0) { return Math.abs(x - this.node.x) < 128 * this.k + pad && y < this.node.y + 14 && y > this.node.y - 325 * this.k - pad || this.paaTing(x, y); }
  /** Hornet, kronen og hatten rager op over kroppen, også ind foran billederne på væggen. */
  paaTing(x: number, y: number) { const lx = (x - this.node.x) / this.k - this.s.dx, ly = (y - this.node.y) / this.k - this.s.dy; return !this.vaek && LOOK[this.id].prik.some((q) => Math.hypot(lx - q.x, ly - q.y) < q.r); }
  siger(l: Line, vent = false) { if (vent && speaking) return Promise.resolve(); return sigSom(STEMME[this.id], l); }
  /** Udtryk i et stykke tid, evt. med en bevægelse. */
  vis(u: Udtryk, sek: number, bev?: BevId | null, oeje: Oeje = 'norm') { this.udtryk = u; this.udtrykTil = this.koek.t + sek; this.oeje = oeje; if (bev !== undefined) { this.bev = bev ? BEV[bev] : null; this.bevT = 0; } }
  private slip() { this.udtryk = null; this.bev = null; this.oeje = 'norm'; }
  /** Vælger den udgave, der er brugt mindst for nylig. */
  private skift<T>(navn: string, l: readonly T[]): T { const n = this.brugt[navn] ?? 0; this.brugt[navn] = n + 1; return l[n % l.length]; }

  private tegn(g: G) {
    g.save(); g.translate(0, -190); live(g, 'koekgaest' + this.plads, 480, 480, (q) => { q.translate(0, 190); tegnGaest(q, this.id, this.s); if (this.haand) this.iMunden(q); }, 1); g.restore();
    if (this.id === 'monster' && !this.vaek) { const t = this.s.t, x = Math.sin(t * 1.9) * 74 + Math.sin(t * 5.3) * 14, y = -318 + Math.sin(t * 3.1) * 26 + this.s.dy; if (this.flue <= 0 && y < -200) { g.save(); g.translate(x + 30, y); g.globalAlpha *= 0.65; for (const d of [-1, 1]) fill(g, oval(d * 5, -6, 6, 3.4, d * (0.5 + Math.sin(t * 60) * 0.5)), '#e8f4ff'); g.globalAlpha /= 0.65; fill(g, oval(0, 0, 7, 5.5), '#4a4258'); g.restore(); } }
  }
  /** Orm, slim og tyggegummi hænger ud af munden, mens der spises. */
  private hale = 0; private haleC = ''; private haleS: 'orm' | 'slim' | 'boble' = 'orm';
  private iMunden(g: G) {
    const f = LOOK[this.id].fjaes.mund, x = f.x + this.s.dx + this.s.hx, y = f.y + this.s.dy + this.s.hy, t = this.s.t, l = this.hale; if (l <= 0.01) return;
    if (this.haleS === 'boble') { const r = l * 74; g.save(); g.translate(x, y + r * 0.35); g.globalAlpha *= 0.9; clay(g, circle(0, 0, r), '#ff8fc4', -r, r, 5); g.globalAlpha = 1; gloss(g, -r * 0.4, -r * 0.45, r * 0.2, r * 0.12, -0.6, 0.85); g.restore(); return; }
    if (this.haleS === 'orm') { const L = l * 110; line(g, '#c7656f', 21, (q) => { q.moveTo(x, y); for (let i = 1; i <= 8; i++) q.lineTo(x + Math.sin(t * 13 + i * 0.9) * i * 2.6, y + (L * i) / 8); }); line(g, '#ee8f96', 17, (q) => { q.moveTo(x, y); for (let i = 1; i <= 8; i++) q.lineTo(x + Math.sin(t * 13 + i * 0.9) * i * 2.6, y + (L * i) / 8); }); return; }
    const d = l * 120; for (const s of [-1, 1]) fill(g, path((p) => { p.moveTo(x + s * 14, y - 7); p.quadraticCurveTo(x + s * (16 + d * 0.2), y + d * 0.16 + 4, x + s * (22 + d * 0.44), y + d * 0.7); p.lineTo(x + s * (36 + d * 0.44), y + d * 0.74); p.quadraticCurveTo(x + s * (34 + d * 0.2), y + d * 0.1, x + s * 26, y - 7); p.closePath(); }), this.haleC);
  }

  // ---- Hvert øjeblik ----
  private step(dt: number) {
    const s = this.s, K = this.koek; s.t += dt; this.bevT += dt; this.flue -= dt; if (this.udtryk && K.t > this.udtrykTil) this.slip();
    const p: Pose = { dx: 0, dy: this.vaek ? 430 : 0, rot: S(s.t * 1.1 + this.plads) * 0.012, sx: 1, sy: 1 + S(s.t * 2.2 + this.plads) * 0.008, hx: 0, hy: S(s.t * 2.2 + this.plads + 0.5) * 2, hrot: S(s.t * 0.8 + this.plads * 2) * 0.025, hs: 1, armL: 0, armR: 0, mundL: 0, mundR: 0, egen: 0, regnbue: K.t < this.regn ? 1 : 0 };
    let u: Udtryk = 'ro', ekstra: Partial<Mimik> = {};
    // Kæl: hver berøring hæver velværet, og det falder langsomt igen
    const aer = K.t - this.aeT < 0.45; if (!aer) this.velv = Math.max(0, this.velv - dt * (this.salig > 0 ? 0.05 : 0.12)); this.salig = Math.max(0, this.salig - dt);
    if (this.salig > 0) { u = 'salig'; p.sy = 0.955 + S(s.t * 1.6) * 0.015; p.hrot = S(s.t * 1.2) * 0.1; p.hy = 9; if (Math.random() < dt * 2.4) fx.hearts(this.node.x + rand(50, -50), this.node.y - 270 * this.k, 1); }
    else if (this.velv > 0.08) { u = this.velv < 0.3 ? 'glad' : this.velv < 0.65 ? 'griner' : 'nyder'; ekstra = this.velv < 0.3 ? { smil: 0.4, mund: 0.1 } : {}; const f = K.finger; if (aer && f) { const d = clamp((f.x - this.node.x) / (110 * this.k), -1, 1); p.hrot += d * 0.13; p.hx += d * 10; p.hy += this.velv * 6; } if (this.velv >= 0.3 && this.velv < 0.65) { p.dx = S(s.t * 26) * 2.4; p.hrot += S(s.t * 16) * 0.03; } }
    // Mad i nærheden: øjnene følger, munden åbner, eller næsen rynker
    if (this.mad && !this.optaget) {
      const m = this.mad, n = clamp(1 - m.d / 330), d = clamp((m.x - this.node.x) / 160, -1, 1);
      if (n > 0.02) { const nej = m.dom.grad === 'braek'; if (nej) { u = n > 0.72 ? 'vil' : 'snus'; p.hrot = -d * 0.1; p.hy = -8 * n; p.hx = -d * 12 * n; ekstra = n > 0.72 ? { mund: 0.6, savl: 0, haeld: 0.7, rynk: 1, bryn: 0 } : {}; } else { u = 'vil'; ekstra = { mund: 0.25 + n * 0.8, savl: m.dom.grad === 'elsker' ? n : 0 }; p.hx = d * 16 * n; p.hy = 8 * n; p.hrot = d * 0.08 * n; p.hs = 1 + n * 0.03; } }
    }
    if (this.udtryk) { u = this.udtryk; ekstra = {}; }
    if (this.bev) this.bev(p, this.bevT);
    const til = { ...mimik(u), ...ekstra }; if (this.kinder > 0) til.kind = Math.max(til.kind, this.kinder); if (K.t < this.sodTil) til.sod = 1; if (this.graedTil > K.t) til.taarer = 1;
    glid(s.m, til, dt, this.udtryk ? 13 : 9);
    const k = 1 - Math.exp(-(this.bev ? 20 : 12) * dt); for (const n in p) { const q = n as keyof Pose; s[q] = lerp(s[q], p[q], q === 'dy' && this.vaek ? 1 - Math.exp(-7 * dt) : k); }
    s.slags = this.udtryk ? this.oeje : 'norm'; s.blink = this.salig > 0 ? 0 : blinkAt(s.t, this.plads + 1); s.mave = lerp(s.mave, Math.min(1, this.spist * 0.11), dt * 2);
    s.tale = speaking && speaker === STEMME[this.id] ? 0.25 + 0.75 * A(S(s.t * 13) * S(s.t * 7.3 + 1)) : 0;
    // Blikket: maden, fingeren, eller bare rundt i køkkenet
    let bx = this.kig.x, by = this.kig.y; const f = K.finger, h = this.hovede, se = this.mad ?? (f && K.t - f.t < 2.2 ? f : null);
    if (se) { const dx = se.x - h.x, dy = se.y - h.y, l = Math.hypot(dx, dy) || 1, q = Math.min(1, l / 120); bx = (dx / l) * q; by = (dy / l) * q; }
    else if ((this.naeste -= dt) < 0) { this.naeste = rand(4, 1.4); this.kig = Math.random() < 0.3 ? { x: 0, y: 0 } : { x: rand(1, -1), y: rand(0.8, -0.5) }; if (!this.udtryk && !this.optaget && !this.vaek) this.tomgang(); }
    s.blik.x = lerp(s.blik.x, bx, 1 - Math.exp(-13 * dt)); s.blik.y = lerp(s.blik.y, by, 1 - Math.exp(-13 * dt));
    for (const q of s.klat) q.y += dt * 1.6;
  }
  regn = -1; sodTil = -1; graedTil = -1;
  /** Små ting, når ingen gør noget: de keder sig aldrig helt. */
  private tomgang() {
    const r = Math.random(); if (r > 0.42 || this.velv > 0.05) return;
    if (this.id === 'monster' && r < 0.1) { this.vis('drille', 0.7, 'spyt'); this.flue = 9; sfx.zap(); sfx.gulp(); void this.koek.wait(0.7).then(() => { if (!this.optaget) this.vis('glad', 1); }); return; }
    if (r < 0.16) this.vis('drille', 0.9, 'mave'); else if (r < 0.26) { this.vis('aah', 1.3, 'hoved'); tone(300, { to: 170, dur: 0.7, vol: 0.05, attack: 0.2 }); } else if (r < 0.34) this.vis('glad', 1.2, 'vink'); else this.vis('hm', 1, Math.random() < 0.5 ? 'skraa' : 'skraa2');
  }

  // ---- Kæl og prik ----
  /** Et strøg på l enheder. Returnerer true, når gæsten netop er blevet helt salig. */
  ae(l: number) {
    if (this.vaek) return false; this.aeT = this.koek.t; if (this.optaget) return false; const foer = this.velv; this.velv = Math.min(1.2, this.velv + l / 1500); if (this.s.klat.length && Math.random() < l / 260) { const q = this.s.klat.pop()!; fx.puff(this.node.x + q.x * this.k, this.node.y + q.y * this.k, q.c, 4); sfx.plop(); }
    const n = this.velv >= 1 ? 3 : this.velv >= 0.65 ? 2 : this.velv >= 0.3 ? 1 : this.velv >= 0.08 ? 0 : -1;
    if (n >= 0 && (this.koek.t - this.sagt > 1.15 || (n > this.trin && foer < 1))) { this.sagt = this.koek.t; KAEL[this.id](Math.min(2, n)); if (n > 0) fx.hearts(this.node.x + rand(60, -60), this.node.y - 240 * this.k, n + 1); if (n === 2 && this.trin < 2 && !speaking) void say(`koekken.${this.id}.ae` as Line); }
    this.trin = Math.max(-1, n); if (this.velv < 1 || foer >= 1) { if (this.velv >= 1) this.salig = 7; return false; }
    this.salig = 9; fx.hearts(this.node.x, this.node.y - 250 * this.k, 12); [0, 4, 7, 12].forEach((q, i) => bell(440 * 2 ** (q / 12), 0.12, i * 0.12, 1.4)); return true;
  }
  /** Et prik: næsen, maven, hornet, kronen … hver ting har sit svar. */
  prik(x: number, y: number) {
    if (this.optaget || this.vaek) { this.node.poke(4); return; }
    const lx = (x - this.node.x) / this.k - this.s.dx, ly = (y - this.node.y) / this.k - this.s.dy, z = LOOK[this.id].prik.filter((q) => Math.hypot(lx - q.x, ly - q.y) < q.r + 8).sort((a, b) => Math.hypot(lx - a.x, ly - a.y) / a.r - Math.hypot(lx - b.x, ly - b.y) / b.r)[0] as Prik | undefined, K = this.koek; fx.sparkle(x, y, '#fff3c4', 5, 140);
    this.velv = Math.min(0.6, this.velv + 0.04);
    switch (z?.navn) {
      case 'naese': if (++this.nys % 3 === 0) { this.vis('puf', 0.7, 'puf'); sfx.slide(); void K.wait(0.7).then(() => { this.vis('braek', 0.4, 'spyt'); this.s.m.groen = 0; sfx.blow(); hiss(1400, { to: 300, dur: 0.3, vol: 0.5 }); for (let i = 0; i < 12; i++) fx.emit({ x: this.mund.x, y: this.mund.y - 14, vx: rand(260, -260), vy: rand(60, -160), g: 500, size: 13, life: 0.7, kind: 'drop', color: '#bfe8ff' }); K.pust(this.node.x); }); } else { this.vis('sur', 0.5, 'nik'); tone(520, { to: 260, dur: 0.12, vol: 0.3, type: 'triangle' }); tone(780, { dur: 0.08, vol: 0.18, at: 0.12 }); void K.wait(0.5).then(() => { if (!this.optaget) this.vis('griner', 0.8); }); } break;
      case 'mave': this.vis('griner', 1, 'mave'); this.node.poke(9); if (this.spist > 3 && this.nys++ % 2) { sfx.burp(); this.vis('overrasket', 0.9); } else sfx.giggle(); break;
      case 'horn': this.vis('griner', 1.4, this.id === 'enhjoerning' ? 'horn' : 'ryst'); if (this.id === 'enhjoerning') { const h = this.node.y - 350 * this.k; for (let i = 0; i < 5; i++) bell(523 * 2 ** ([0, 2, 4, 7, 9][(this.nys + i) % 5] / 12) * (1 + (i > 2 ? 1 : 0)), 0.22, i * 0.09); this.nys++; fx.sparkle(this.node.x, h, '#ffd75e', 14, 300); } else { sfx.whoosh(); for (let i = 0; i < 5; i++) fx.puff(this.node.x + rand(20, -20), this.mund.y - 40, i % 2 ? '#ffb45e' : '#d8d2dc', 2); } break;
      case 'krone': this.vis('overrasket', 1.2, null); sfx.ding(); sfx.boing(); this.bev = (p, t) => { p.egen = clamp(S(t * 3.2)); p.hy = 6; }; this.bevT = 0; break;
      case 'hat': this.vis('overrasket', 1.1, null); sfx.boing(); this.bev = (p, t) => { p.egen = clamp(S(t * 3)); }; this.bevT = 0; if (this.nys++ % 2) fx.sparkle(this.node.x, this.node.y - 300 * this.k, '#ffd75e', 10, 240); break;
      case 'klap': this.vis('griner', 1.4, null); sfx.slide(); this.bev = (p) => { p.egen = 1; }; this.bevT = 0; break;
      case 'stilk': this.vis('overrasket', 1.2, 'hoved'); sfx.boing(); this.flue = 4; break;
      case 'antenne': this.vis('griner', 1.2, 'disko', 'stjerne'); sfx.zap(); K.radio(); break;
      case 'svamp': this.vis('overrasket', 1.1, 'nik'); sfx.pop(); fx.puff(this.node.x + 44 * this.k, this.node.y - 296 * this.k, '#ffe8c8', 8); break;
      case 'oere': this.vis('griner', 1, null); sfx.squeak(); this.bev = (p) => { p.egen = 1; }; this.bevT = 0; break;
      default: this.vis('glad', 0.9, pick(['vink', 'nik', 'hoved'] as const)); sfx.tap();
    }
  }
  vink() { this.vis('griner', 1.6, 'vink'); }
  /** En klat i ansigtet. Den kan aes væk, eller de slikker den selv af. */
  klat(c: string, n = 1, sted?: { x: number; y: number }) {
    const f = LOOK[this.id].fjaes; for (let i = 0; i < n && this.s.klat.length < 6; i++) this.s.klat.push({ x: sted?.x ?? f.mund.x + rand(70, -70), y: sted?.y ?? rand(f.mund.y - 20, f.oejne[0].y - 40), r: rand(17, 10), c });
    if (!this.optaget) this.vis('overrasket', 0.9, 'stirre'); void this.koek.wait(rand(9, 6)).then(() => { if (this.s.klat.length && !this.vaek) { this.s.klat.splice(0, n); if (!this.optaget) this.vis('drille', 1, 'slik'); sfx.gulp(); } });
  }

  // ---- Spise ----
  /** Maden er landet i munden. Tygger, mærker efter og svarer. */
  async spis(r: Ret, oensket: boolean) {
    const K = this.koek, nr = ++this.nr, D = smag(this.id, r), her = () => nr === this.nr && !this.vaek; this.optaget = true; this.spist++; this.sidst = K.t; this.mad = null; this.velv = 0; this.salig = 0; this.haand = r;
    const farver = r.dele.map(krumme), krum = (n: number) => { for (let i = 0; i < n; i++) fx.emit({ x: this.mund.x + rand(20, -20), y: this.mund.y + 6, vx: rand(150, -150), vy: rand(-60, -200), g: 800, size: rand(13, 7), life: 0.6, color: pick(farver.length ? farver : ['#fff']) }); };
    this.vis('tyg', 9, 'tyg'); this.kinder = 1; this.s.tyg = 1; const glas = r.i !== '';
    if (D.saer[0] === 'orm') { this.haleS = 'orm'; this.hale = 1; sfx.slide(); void K.tween(this as unknown as { hale: number }, { hale: 0 }, 1, ease.in); }
    if (glas) { for (let i = 0; i < 5; i++) hiss(500 + i * 90, { to: 900 + i * 120, dur: 0.14, vol: 0.28, at: i * 0.19, q: 3 }); } else { sfx.munch(); void K.wait(0.55).then(() => { if (her()) sfx.munch(); }); }
    for (let i = 0; i < 4; i++) void K.wait(0.1 + i * 0.27).then(() => { if (her()) krum(glas ? 1 : 4); });
    await K.wait(1.15); if (!her()) return; this.kinder = 0; this.s.tyg = 0; sfx.gulp(); this.vis('hm', 0.5, null); await K.wait(0.42); if (!her()) return;
    let sagt = false; for (const q of D.saer) { const l = SAERLINE[q]; if (l && !sagt && (this.brugt['s' + q] ?? 0) % 2 === 0 && !(D.grad === 'elsker' && oensket)) { sagt = true; void K.wait(q === 'boevs' || q === 'prut' ? 1.1 : 0.35).then(() => { if (her()) void this.siger(l); }); } this.brugt['s' + q] = (this.brugt['s' + q] ?? 0) + 1; await this.saerlig(q, r, D.grad); if (!her()) return; }
    if (sagt) for (let i = 0; i < 14 && speaking && speaker === STEMME[this.id]; i++) await K.wait(0.1); if (!her()) return;
    this.haand = null; const grad: Grad = oensket ? 'elsker' : D.grad; K.serveret(this, grad);
    await this.dommen(grad, r, oensket); if (!her()) return; this.optaget = false; this.slip();
  }
  private async dommen(grad: Grad, r: Ret, oensket: boolean) {
    const K = this.koek, top = () => fx.hearts(this.node.x, this.node.y - 260 * this.k, 7);
    if (grad === 'elsker') {
      const [u, o, b] = this.skift('elsker', ELSKER[this.id]); this.vis(u, 3, b, o); top(); sfx.yes(this.plads * 2); if (b === 'horn') { sfx.neigh(); void K.wait(0.5).then(() => fx.sparkle(this.node.x, this.node.y - 350 * this.k, '#ffd75e', 18, 420)); } if (b === 'bank') for (let i = 0; i < 8; i++) void K.wait(0.14 + i * 0.285).then(() => { if (this.vaek) return; tone(150 - (i % 2) * 34, { to: 70, dur: 0.12, vol: 0.45 }); K.bump(); }); if (b === 'snur') sfx.magic(); if (b === 'slik') { this.s.m.tunge = 1.2; void K.wait(0.6).then(() => hiss(700, { to: 1300, dur: 0.3, vol: 0.3, q: 3 })); } if (b === 'flyv') for (let i = 0; i < 6; i++) hiss(280, { to: 140, dur: 0.16, vol: 0.3, at: i * 0.3 }); if (b === 'disko') K.radio(); if (b === 'spaen') for (let i = 0; i < 5; i++) void K.wait(i * 0.4).then(sfx.squeak); if (b === 'hat') sfx.slide();
      if (oensket) { fx.confetti(K.w, 60); sfx.fanfare(); } void this.siger(oensket ? 'koekken.oensket' : (`koekken.${this.id}.ja${this.skift('ja', [1, 2, 3])}` as Line)); void K.wait(1.1).then(() => { if (!this.vaek) top(); });
      this.optaget = false; await K.wait(2.7); return;
    }
    if (grad === 'god') { const [u, b] = this.skift('god', GOD); this.vis(u, 1.9, b); sfx.coo(); fx.hearts(this.node.x, this.node.y - 250 * this.k, 2); if ((this.brugt.god ?? 0) % 3 !== 2) void this.siger(this.skift('godl', ['koekken.god1', 'koekken.god2'] as const)); this.optaget = false; await K.wait(1.9); return; }
    if (grad === 'sjov') { const [u, b] = this.skift('sjov', SJOV); this.vis(u, 1.5, b); tone(330, { to: 290, dur: 0.3, vol: 0.16, type: 'triangle' }); tone(300, { to: 410, dur: 0.34, vol: 0.16, type: 'triangle', at: 0.32 }); if ((this.brugt.sjov ?? 0) % 3 !== 2) void this.siger(this.skift('sjovl', ['koekken.sjov1', 'koekken.sjov2'] as const)); await K.wait(1.4); if (this.vaek) return; sfx.gulp(); this.vis('hm', 0.8, 'nik'); this.optaget = false; await K.wait(0.8); return; }
    if (grad === 'blandet') { void this.siger('koekken.blandet'); for (let i = 0; i < 3; i++) { this.vis('elsker', 0.8, 'nik', 'hjerte'); sfx.coo(); await K.wait(0.6); if (this.vaek) return; this.vis('puf', 0.8, 'ryst'); sfx.no(); await K.wait(0.6); if (this.vaek) return; } this.vis('griner', 1.2, 'skraa2'); sfx.giggle(); this.optaget = false; await K.wait(1); return; }
    // Bræk! Altid sjovt, aldrig synd for nogen
    const b = this.skift('braek', BRAEK[this.id]), nej = `koekken.${this.id}.nej${this.skift('nej', NEJ(this.id))}` as Line, naeste = r.dele.length ? r : null; K.agnes.react('think', 1.4);
    this.vis('puf', 0.9, 'puf'); tone(180, { to: 320, dur: 0.8, vol: 0.2, type: 'triangle' }); hiss(260, { to: 420, dur: 0.8, vol: 0.12 }); await K.wait(0.8); if (this.vaek) return;
    void this.siger(nej); const ud = (kraft = 1) => { this.vis('braek', 0.5, 'spyt'); sfx.splash(); tone(240, { to: 90, dur: 0.25, vol: 0.3, type: 'sawtooth' }); for (let i = 0; i < 12; i++) fx.emit({ x: this.mund.x, y: this.mund.y, vx: rand(240, -240) * kraft, vy: rand(20, -220), g: 800, size: rand(16, 8), life: 0.7, kind: i % 2 ? 'drop' : 'dot', color: i % 3 ? blandet(r.dele) : '#cfe88a' }); if (naeste) K.spyttet(this, naeste); };
    if (b === 'spyt') { ud(); await K.wait(0.45); this.vis('braek', 1.5, 'aad'); await K.wait(1.5); }
    else if (b === 'aad') { this.vis('braek', 1.7, 'aad'); for (let i = 0; i < 4; i++) hiss(900, { to: 1500, dur: 0.12, vol: 0.2, at: 0.25 + i * 0.3 }); await K.wait(1); if (naeste) K.spyttet(this, naeste); await K.wait(0.8); }
    else if (b === 'ryst') { this.vis('braek', 0.9, 'ryst'); sfx.creak(); await K.wait(0.8); ud(0.6); await K.wait(0.9); }
    else if (b === 'besvim') { this.vis('overrasket', 1.35, 'besvim', 'snurre'); sfx.slide(false); if (naeste) K.spyttet(this, naeste); await K.wait(0.85); tone(120, { to: 50, dur: 0.25, vol: 0.5 }); K.bump(); await K.wait(0.7); if (this.vaek) return; this.vis('tvivl', 1.4, 'kig'); await K.wait(1.3); this.vis('griner', 0.9, 'hop'); sfx.giggle(); await K.wait(0.7); }
    else if (b === 'prust') { this.vis('braek', 1.2, 'hoved'); for (let i = 0; i < 9; i++) tone(rand(150, 100), { to: 90, type: 'square', dur: 0.05, vol: 0.1, at: i * 0.07 }); for (let j = 0; j < 5; j++) void K.wait(j * 0.13).then(() => { for (let i = 0; i < 4; i++) fx.emit({ x: this.mund.x, y: this.mund.y, vx: rand(330, -330), vy: rand(60, -140), g: 600, size: 14, life: 0.6, kind: 'drop', color: blandet(r.dele) }); }); if (naeste) K.spyttet(this, naeste); await K.wait(1); this.vis('braek', 0.9, 'aad'); await K.wait(0.8); }
    else if (b === 'fejl') { this.vis('braek', 1.5, 'disko', 'kryds'); for (let i = 0; i < 5; i++) tone(i % 2 ? 220 : 330, { type: 'square', dur: 0.14, vol: 0.07, at: i * 0.2 }); await K.wait(1); ud(0.5); await K.wait(1); }
    else { this.vis('braek', 0.6, 'aad'); await K.wait(0.5); this.vis('drille', 0.8, 'vink'); sfx.whoosh(); if (naeste) K.spyttet(this, naeste); await K.wait(0.6); this.vis('braek', 1, 'aad'); await K.wait(0.9); }
  }

  /** Det, der sker i kroppen. Hver ret kan give op til to. */
  private async saerlig(q: Saer, r: Ret, grad: Grad) {
    const K = this.koek, x = () => this.mund.x, y = () => this.mund.y, top = () => this.node.y - 290 * this.k, ok = () => !this.vaek;
    if (q === 'ild') {
      this.vis('hot', 3, 'puf'); sfx.slide(); for (let i = 0; i < 6; i++) void K.wait(i * 0.13).then(() => { if (ok()) for (const d of [-1, 1]) fx.emit({ x: this.node.x + d * 92 * this.k, y: this.node.y - 220 * this.k, vx: d * rand(160, 90), vy: -60, life: 0.6, size: 20, kind: 'smoke', color: '#ffffff', drag: 0.2 }); }); await K.wait(0.85); if (!ok()) return;
      const d = this.plads === 2 ? -1 : 1, stor = this.id === 'drage'; this.vis('hot', 1.6, 'ryst'); this.s.m.mund = 1; hiss(700, { to: 300, dur: 1.1, vol: 0.5, q: 0.6 }); hiss(2400, { to: 1200, dur: 1, vol: 0.18 });
      for (let i = 0; i < 26; i++) void K.wait(i * 0.04).then(() => { if (ok()) for (let j = 0; j < (stor ? 5 : 3); j++) fx.emit({ x: x(), y: y(), vx: d * rand(stor ? 620 : 460, 260), vy: rand(40, -170), life: rand(0.6, 0.35), size: rand(stor ? 46 : 34, 18), kind: 'smoke', color: pick(['#ffe27a', '#ffb02e', '#ff7a2e', '#ff4a2a']), drag: 0.25 }); });
      if (stor) K.dragesteg(); await K.wait(1.15); if (!ok()) return; this.vis('aah', 0.6, null); fx.puff(x(), y() - 10, '#d8d2dc', 5); hiss(500, { to: 250, dur: 0.4, vol: 0.2 }); await K.wait(0.35);
    } else if (q === 'taarer') { this.vis('graad', 1.9, 'graed'); this.graedTil = K.t + 2.4; for (let i = 0; i < 3; i++) tone(620 - i * 30, { to: 420, dur: 0.3, vol: 0.13, at: i * 0.45, type: 'triangle' }); await K.wait(1.8); }
    else if (q === 'sur') { this.vis('sur', 1.7, 'ryst'); tone(900, { to: 2400, dur: 0.8, vol: 0.09 }); for (let i = 0; i < 6; i++) tone(1500 + (i % 2) * 300, { dur: 0.06, vol: 0.06, at: 0.7 + i * 0.09 }); await K.wait(1.5); if (!ok()) return; this.vis('overrasket', 0.5, 'hop'); sfx.pop(); await K.wait(0.4); }
    else if (q === 'boevs') { this.vis('puf', 1, 'puf'); this.s.m.groen = 0; tone(140, { to: 300, dur: 0.8, vol: 0.2 }); for (let i = 0; i < 4; i++) void K.wait(i * 0.2).then(sfx.plop); await K.wait(0.95); if (!ok()) return; this.vis('aah', 0.9, 'spyt'); this.s.m.mund = 1; sfx.burp(); K.ryk(this.node.x); for (let i = 0; i < 12; i++) fx.emit({ x: x(), y: y(), vx: rand(190, -190), vy: rand(-60, -250), life: rand(1.3, 0.7), size: rand(24, 12), color: i % 2 ? '#ffd9b0' : '#ffffff', kind: 'dot', drag: 0.4 }); K.naboer(this, 'overrasket', 'stirre'); await K.wait(0.8); this.vis('griner', 0.7); sfx.giggle(); await K.wait(0.4); }
    else if (q === 'prut') { this.vis('hm', 0.8, 'stirre'); tone(90, { to: 130, dur: 0.6, vol: 0.2 }); await K.wait(0.75); if (!ok()) return; this.vis('overrasket', 0.8, 'prut'); sfx.prut(); void K.wait(0.3).then(sfx.prut); for (let i = 0; i < 9; i++) fx.emit({ x: this.node.x + rand(50, -50), y: this.node.y - 24, vx: rand(150, -150), vy: rand(-30, -110), life: rand(1.6, 0.9), size: rand(46, 24), kind: 'smoke', color: pick(['#cfe58a', '#dff0a8']), drag: 0.3 }); K.naboer(this, 'snus', 'aad'); await K.wait(0.85); this.vis('griner', 0.9, 'mave'); sfx.giggle(); await K.wait(0.6); }
    else if (q === 'frys') { this.vis('kold', 1.8, 'kold'); sfx.ice(); for (let i = 0; i < 9; i++) tone(1900 + (i % 2) * 260, { dur: 0.035, vol: 0.08, at: 0.2 + i * 0.09, type: 'square' }); for (let i = 0; i < 14; i++) void K.wait(i * 0.09).then(() => ok() && fx.emit({ x: this.node.x + rand(110, -110), y: top() + rand(60), vx: rand(30, -30), vy: 70, life: 1.1, size: rand(16, 8), kind: 'snow', color: '#ffffff', drag: 0.9 })); await K.wait(1.6); }
    else if (q === 'regnbue') { this.vis('elsker', 2, 'svaev', 'stjerne'); this.regn = K.t + 9; sfx.magic(); sfx.grow(); for (let i = 0; i < 6; i++) void K.wait(i * 0.16).then(() => ok() && fx.sparkle(this.node.x + (i - 2.5) * 44, top() + 40, ['#ff6258', '#ff9a3d', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf'][i], 7, 220)); await K.wait(1.7); }
    else if (q === 'boble') { this.haleS = 'boble'; this.hale = 0; this.vis('sur', 3, null); this.s.m.kind = 1; hiss(500, { to: 1100, dur: 1.4, vol: 0.1 }); tone(240, { to: 700, dur: 1.5, vol: 0.12 }); await K.tween(this as unknown as { hale: number }, { hale: 1.25 }, 1.6, ease.inOut); if (!ok()) return; this.hale = 0; sfx.pop(); tone(900, { to: 200, dur: 0.12, vol: 0.4 }); this.klat('#ff8fc4', 3); fx.puff(x(), y(), '#ffb3d6', 8); this.vis('overrasket', 0.8, 'stirre'); await K.wait(0.8); }
    else if (q === 'popcorn') { this.vis('puf', 1.6, 'ryst'); this.s.m.groen = 0; for (let i = 0; i < 12; i++) void K.wait(0.1 + i * 0.11).then(() => { if (!ok()) return; sfx.pop(); fx.emit({ x: this.node.x + pick([-1, 1]) * 96 * this.k, y: this.node.y - 215 * this.k, vx: rand(220, -220), vy: rand(-180, -340), g: 700, life: 1, size: 19, color: i % 2 ? '#fffbe8' : '#ffe9a8', drag: 0.8 }); }); await K.wait(1.5); }
    else if (q === 'sod') { this.sodTil = K.t + 5; this.vis('overrasket', 0.7, 'stirre'); await K.wait(0.45); for (let i = 0; i < 3; i++) { if (!ok()) return; this.vis(grad === 'elsker' ? 'aah' : 'graad', 0.4, 'spyt'); this.s.m.mund = 1; hiss(420, { to: 240, dur: 0.16, vol: 0.4 }); fx.puff(x(), y(), '#6a6470', 5); await K.wait(0.3); } }
    else if (q === 'stjerner') { this.vis('elsker', 2.6, 'svaev', 'stjerne'); sfx.magic(); for (let i = 0; i < 16; i++) void K.wait(i * 0.13).then(() => ok() && fx.emit({ x: this.node.x + rand(120, -120), y: this.node.y - rand(280, 40), vx: 0, vy: -50, life: 1, size: rand(18, 10), kind: 'star', color: i % 2 ? '#ffe27a' : '#ffffff', drag: 0.9 })); await K.wait(2.3); }
    else if (q === 'slim' || q === 'klister') { this.haleS = 'slim'; this.haleC = q === 'slim' ? '#9adf35' : r.sovs.honning ? '#ffb52e' : '#ffcf4a'; this.vis('overrasket', 2, null); this.bev = (p, t) => { p.mundL = p.mundR = 0.45 - clamp(S(t * 4)) * 0.4; p.hrot = S(t * 4) * 0.08; p.hy = -clamp(S(t * 4)) * 10; }; this.bevT = 0; for (let i = 0; i < 2; i++) { tone(260, { to: 520, dur: 0.38, vol: 0.18, at: i * 0.62 }); hiss(600, { to: 1200, dur: 0.3, vol: 0.12, at: i * 0.62, q: 4 }); } await K.tween(this as unknown as { hale: number }, { hale: 1 }, 0.55, ease.out); await K.tween(this as unknown as { hale: number }, { hale: 0.35 }, 0.3); await K.tween(this as unknown as { hale: number }, { hale: 1.15 }, 0.4, ease.out); if (!ok()) return; this.hale = 0; sfx.plop(); hiss(900, { to: 300, dur: 0.15, vol: 0.3 }); if (q === 'slim') this.klat(this.haleC, 1, { x: LOOK[this.id].fjaes.mund.x + 6, y: LOOK[this.id].fjaes.mund.y + 26 }); }
    else if (q === 'skaeg') { const f = LOOK[this.id].fjaes.mund, c = blandet(r.dele); this.s.klat.push(...[-1, 1].map((d) => ({ x: f.x + d * f.w * 0.27, y: f.y - f.w * 0.3, r: f.w * 0.24, c }))); this.vis('nyder', 0.9, 'hoved'); await K.wait(0.8); if (!ok()) return; this.vis('drille', 0.9, 'slik'); hiss(700, { to: 1300, dur: 0.3, vol: 0.25, q: 3 }); await K.wait(0.5); this.s.klat.splice(0, 9); if (Math.random() < 0.4) { this.vis('overrasket', 0.4, 'prut'); tone(400, { to: 900, dur: 0.09, vol: 0.3 }); await K.wait(0.4); } }
    else if (q === 'orm') { this.vis('griner', 0.6, 'mave'); await K.wait(0.4); }
  }
  /** Går ned under disken og er væk. */
  gaa() { this.vaek = true; this.nr++; this.node.enabled = false; this.slip(); sfx.slide(false); void this.koek.wait(0.9).then(() => { this.node.dead = true; }); }
}
