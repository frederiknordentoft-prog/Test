import type { G } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { sprite } from '../art/kit';
import { bell, hiss, sfx, tone } from '../engine/audio';
import { TAU, clamp, dist, light, pick, rand } from '../engine/util';
import type { Page } from '../art/pages';
import { Ark, afstande, flyt, kasser, klip, laerred, oversvoem, pen, spejlinger, type Matrix, type Op } from './ark';
import { BREDDE, FARVER, REGNBUE, SPOR, STOEV, fodspor, glimmer, groed, neonskaer, regnbue, type Vaerktoej } from './pensler';
import { STEMPLER, KLISTRE, type Billede } from './stempler';

/** Det, hun har valgt lige nu. farve '' er regnbuen. */
export interface Valg { vt: Vaerktoej; farve: string; str: number; stempel: string; klister: string }
interface Streg { x: number; y: number; mx: number; my: number; sx: number; sy: number; len: number; naest: number; hue: number; del: number; flyttet: boolean; v: Valg; side: number; art: number; op: Op; t: number; /** Neonstregens sidste stykker: kernen tegnes igen, så den nye glød ikke dækker den. */ hale: { p: [number, number, number, number, number, number]; l: number }[] }
/** Noget, der spirer frem på papiret, før det bliver en del af tegningen. */
interface Spire { x: number; y: number; r: number; s: number; nr: number; c: string; t: number; m: Matrix; del: number; op: Op }
interface Korn { x: number; y: number; r: number; c: string; vy: number; fase: number; del: number; op: Op }
interface Fyld { op: Op; x: number; y: number; r: number; t: number; varer: number; slut: number; del: number; farve: string; glimmer: boolean; stort?: HTMLCanvasElement; tomt?: boolean; boks: [number, number, number, number] }
export interface Glimt { x: number; y: number; r: number; c: string; op: Op }
export interface Oejne { x: number; y: number; s: number; op: Op }
const CELLE = 5;
const toner = (k: number) => 523 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][k] / 12);

/** Alt, der sætter farve på arket. Koordinater er arkets egne med (0, 0) i midten. */
export class Tegner {
  side: Page | null = null; spejl = 0; private M: Matrix[] = spejlinger(0);
  glimt: Glimt[] = []; oejne: Oejne[] = []; maengde = 0; /** De farver, der er brugt på dette ark. */ farver = new Set<string>();
  private streger = new Map<number, Streg>(); private spirer: Spire[] = []; private korn: Korn[] = []; private fyld: Fyld[] = [];
  private bunke = new Map<number, Op>(); private nx: number; private delkort = new Map<number, number>(); private t = 0;
  /** ox, oy: arkets midte på skærmen, til drys og gnister. sk: motivets størrelse på arket. */
  constructor(public ark: Ark, private ox: number, private oy: number, public sk: number) { this.nx = Math.ceil(ark.w / CELLE) + 2; }

  get tegner() { return this.streger.size > 0; }
  get travl() { return this.streger.size > 0 || this.fyld.length > 0; }
  saet(side: Page | null, spejl: number) { this.side = side; this.spejl = spejl; this.M = spejlinger(spejl); this.delkort.clear(); this.bunke.clear(); if (side) kasser(side); }
  /** Hvilket område ligger punktet i? -1 = uden for alle. */
  del(x: number, y: number) { if (!this.side) return -1; const { g } = this.ark, a = x / this.sk, b = y / this.sk; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); let r = -1; for (let i = this.side.parts.length - 1; i >= 0 && r < 0; i--) if (g.isPointInPath(this.side.parts[i], a, b)) r = i; g.restore(); return r; }
  private inde(g: G, del: number) { if (!this.side) return; g.scale(this.sk, this.sk); klip(g, this.side, del); g.scale(1 / this.sk, 1 / this.sk); }
  /** Tegner f i alle spejlinger, holder sig inden for området og husker, hvad der var der før. del = null: hen over alt. */
  private alle(op: Op, x0: number, y0: number, x1: number, y1: number, del: number | null, f: (g: G, m: Matrix) => void) {
    if (op.doed) return;
    for (const m of this.M) { const p = [flyt(m, x0, y0), flyt(m, x1, y0), flyt(m, x0, y1), flyt(m, x1, y1)], X = p.map((q) => q[0]), Y = p.map((q) => q[1]); this.ark.roer(op, Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)); }
    this.ark.paa((g) => { for (const m of this.M) { g.save(); g.transform(m[0], m[1], m[2], m[3], 0, 0); if (del !== null) this.inde(g, del); f(g, m); g.restore(); } });
  }
  private blaek(s: Streg, k = 0) { return s.v.farve || regnbue(s.hue + (s.len + k) * 0.55); }

  // ---- Fingre ----
  ned(id: number, x: number, y: number, v: Valg) {
    const s: Streg = { x, y, mx: x, my: y, sx: x, sy: y, len: 0, naest: 0, hue: rand(360), del: this.del(x, y), flyttet: false, v: { ...v }, side: 1, art: this.taeller++, op: this.ark.begynd(), t: this.t, hale: [] }; this.streger.set(id, s);
    if (v.vt !== 'eraser' && v.vt !== 'stamp') this.farver.add(v.farve || '*');
    if (v.vt === 'stamp') this.stempl(s, x, y); else if (v.vt === 'spor' || v.vt === 'flowers' || v.vt === 'stoev') this.saa(s, x, y, -Math.PI / 2);
    else if (v.vt !== 'spand' && (!this.side || v.vt === 'eraser')) this.prik(s);
  }
  private taeller = 0;
  flyt(id: number, x: number, y: number) {
    const s = this.streger.get(id); if (!s) return; const d = dist(x, y, s.x, s.y), { vt } = s.v; if (d < 1.4) return;
    if (!s.flyttet && dist(x, y, s.sx, s.sy) > 11) s.flyttet = true;
    if (vt === 'stamp') { s.len += d; s.x = x; s.y = y; if (s.len > 104 * BREDDE.stamp[s.v.str]) { s.len = 0; this.stempl(s, x, y); } return; }
    if (this.side && !s.flyttet && vt !== 'eraser') return;
    const mx = (s.x + x) / 2, my = (s.y + y) / 2, foer = s.len; this.stykke(s, s.mx, s.my, mx, my, s.x, s.y); s.len += d; if (vt !== 'eraser') this.maengde += d;
    if (Math.floor(s.len / 130) !== Math.floor(foer / 130)) this.syng(s, y);
    s.x = x; s.y = y; s.mx = mx; s.my = my;
  }
  op(id: number) {
    const s = this.streger.get(id); if (!s) return; this.streger.delete(id); const { vt } = s.v;
    if (vt !== 'stamp' && vt !== 'eraser' && vt !== 'spor' && vt !== 'flowers' && vt !== 'stoev' && !s.flyttet && (this.side || vt === 'spand')) this.hael(s); else if (s.flyttet && vt !== 'stamp') this.stykke(s, s.mx, s.my, s.x, s.y, (s.mx + s.x) / 2, (s.my + s.y) / 2);
    this.faerdig();
  }
  private faerdig() { if (!this.travl) this.ark.slut(); }
  private syng(s: Streg, y: number) {
    const h = Math.floor(clamp(1 - (y / this.ark.h + 0.5)) * 5.99), { vt } = s.v;
    if (vt === 'neon') tone(toner(h) / 4, { type: 'sawtooth', dur: 0.22, vol: 0.035, attack: 0.04 }); else if (vt === 'eraser') hiss(1200, { dur: 0.12, vol: 0.07, q: 0.6 }); else if (vt === 'spor') tone(210, { to: 150, dur: 0.06, vol: 0.16 }); else if (vt === 'glitter' || vt === 'stoev') { bell(toner(h) * 2, 0.06, 0, 0.5); bell(toner((h + 2) % 8) * 2, 0.045, 0.06, 0.5); } else bell(toner(h), 0.1, 0, 0.4);
  }

  // ---- Pensler ----
  private prik(s: Streg) { this.maengde += s.v.vt === 'eraser' ? 0 : 20; this.stykke(s, s.x, s.y, s.x + 0.01, s.y, s.x, s.y); }
  /** Ét stykke af en streg: fra midtpunkt til midtpunkt med det gamle punkt som styrepunkt. Det giver runde sving uden hak. */
  private stykke(s: Streg, ax: number, ay: number, bx: number, by: number, cx: number, cy: number) {
    const { vt } = s.v, w = BREDDE[vt][s.v.str], len = dist(ax, ay, bx, by), at = (u: number, a: number, m: number, b: number) => (1 - u) ** 2 * a + 2 * u * (1 - u) * m + u * u * b, px = (u: number) => at(u, ax, cx, bx), py = (u: number) => at(u, ay, cy, by);
    if (vt === 'spand') return;
    if (vt === 'flowers' || vt === 'spor' || vt === 'stoev') {
      if (vt === 'flowers') this.alle(s.op, Math.min(ax, bx, cx) - 8, Math.min(ay, by, cy) - 8, Math.max(ax, bx, cx) + 8, Math.max(ay, by, cy) + 8, s.del, (g) => { g.lineCap = 'round'; g.strokeStyle = '#57b565'; g.lineWidth = 5 * w; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(cx, cy, bx, by); g.stroke(); });
      const skridt = vt === 'flowers' ? 27 * w : vt === 'spor' ? 34 * w : 15; for (let l = s.naest; ; l += skridt) { const u = (l - s.len) / Math.max(0.01, len); if (u > 1) { s.naest = l; break; } if (u >= 0) this.saa(s, px(u), py(u), Math.atan2(by - ay, bx - ax)); } return;
    }
    const kant = vt === 'neon' ? w * 3.4 : w * 0.6 + 4, x0 = Math.min(ax, bx, cx) - kant, y0 = Math.min(ay, by, cy) - kant, x1 = Math.max(ax, bx, cx) + kant, y1 = Math.max(ay, by, cy) + kant;
    const nye: Glimt[] = [], stroeg = (g: G, bred: number, farve: (k: number) => string) => {
      g.lineCap = g.lineJoin = 'round'; g.lineWidth = bred; const n = s.v.farve || vt === 'eraser' ? 1 : Math.max(1, Math.ceil(len / 7)); // regnbuen skifter farve undervejs, så lange stykker deles op
      for (let i = 0; i < n; i++) { g.strokeStyle = farve((len * i) / n); g.beginPath(); if (n > 1) { g.moveTo(px(i / n), py(i / n)); g.lineTo(px((i + 1) / n), py((i + 1) / n)); } else { g.moveTo(ax, ay); g.quadraticCurveTo(cx, cy, bx, by); } g.stroke(); }
    };
    this.alle(s.op, x0, y0, x1, y1, s.del, (g, m) => {
      if (vt === 'eraser') { g.globalCompositeOperation = 'destination-out'; stroeg(g, w, () => '#000'); return; }
      if (vt === 'neon') {
        const n = Math.max(1, Math.round(len / 7)); for (let i = 0; i < n; i++) { const u = (i + 1) / n; g.save(); g.translate(px(u), py(u)); neonskaer(g, this.neon(s, len * u), w * 2.9); g.restore(); }
        stroeg(g, w, (k) => this.neon(s, k)); g.lineCap = 'round'; g.lineWidth = w * 0.42; g.strokeStyle = light(this.neon(s, 0), 0.82); for (const { p: h } of s.hale) { g.beginPath(); g.moveTo(h[0], h[1]); g.quadraticCurveTo(h[4], h[5], h[2], h[3]); g.stroke(); } stroeg(g, w * 0.42, (k) => light(this.neon(s, k), 0.82)); return;
      }
      stroeg(g, w, (k) => this.blaek(s, k));
      if (vt === 'glitter') { const n = 0.4 + len * 0.13 * (0.5 + w / 30), r = Math.max(1, w * 0.5 - 4); for (let i = 0; i < Math.min(12, n); i++) if (i + 1 <= n || Math.random() < n - i) { const a = rand(TAU), q = Math.sqrt(Math.random()) * r, u = Math.random(), gx = px(u) + Math.cos(a) * q, gy = py(u) + Math.sin(a) * q, c = glimmer(g, gx, gy); if (c) { const [X, Y] = flyt(m, gx, gy); nye.push({ x: X, y: Y, r: rand(12, 6), c, op: s.op }); } } }
    });
    if (vt === 'neon') { s.hale.push({ p: [ax, ay, bx, by, cx, cy], l: len }); let l = 0, i = s.hale.length; while (i > 0 && l < w) l += s.hale[--i].l; s.hale.splice(0, i); } this.blink(nye);
    if (vt === 'eraser') { const naer = (p: { x: number; y: number }) => this.M.every((m) => { const [X, Y] = flyt(m, bx, by); return dist(p.x, p.y, X, Y) > w * 0.5; }); this.glimt = this.glimt.filter(naer); this.oejne = this.oejne.filter(naer); this.korn = this.korn.filter(naer); this.spirer = this.spirer.filter((p) => dist(p.x, p.y, bx, by) > w * 0.5); }
  }
  private neon(s: Streg, k: number) { const c = this.blaek(s, k); return c === '#3b2f4a' ? '#7fe0ff' : c; }
  private blink(n: Glimt[]) { this.glimt.push(...n); if (this.glimt.length > 260) this.glimt.splice(0, this.glimt.length - 260); }
  /** Blomster, fodspor og stjernestøv: ét ad gangen langs stregen. */
  private saa(s: Streg, x: number, y: number, a: number) {
    const { vt } = s.v, w = BREDDE[vt][s.v.str]; this.maengde += 24;
    if (vt === 'spor') { s.side = -s.side; const sd = s.side, o = 11 * w, X = x + Math.cos(a + Math.PI / 2) * o * sd, Y = y + Math.sin(a + Math.PI / 2) * o * sd, c = this.blaek(s); this.alle(s.op, X - 34 * w, Y - 34 * w, X + 34 * w, Y + 34 * w, s.del, (g) => { g.translate(X, Y); g.rotate(a + Math.PI / 2); g.scale(w * 0.8, w * 0.8); fodspor(g, SPOR[s.art % SPOR.length], sd, c); }); return; }
    if (vt === 'flowers') {
      const n = s.art++, blad = n % 3 !== 0; s.side = -s.side; const v = a + s.side * (blad ? 1.15 : 0), nr = blad ? (n % 3 === 1 ? -1 : -2) : [0, 1, 2, 3, 4][Math.floor(n / 3) % 5], c = blad ? '' : s.v.farve ? [s.v.farve, light(s.v.farve, 0.35)][n % 2] : REGNBUE[Math.floor(n / 3) % 7], S = (blad ? 0.72 : rand(1.08, 0.8)) * w;
      for (const m of this.M) this.ark.roer(s.op, ...this.boks(m, x, y, 46 * w)); for (const m of this.M) this.spirer.push({ x, y, r: blad ? v + Math.PI / 2 : rand(0.5, -0.5), s: S, nr, c, t: 0, m, del: s.del, op: s.op }); return;
    }
    for (const m of this.M) for (let i = 0; i < (this.M.length > 4 ? 1 : 2); i++) { const [X, Y] = flyt(m, x + rand(13, -13) * w, y + rand(11, -11) * w); if (Math.abs(X) > this.ark.w / 2 - 4 || Math.abs(Y) > this.ark.h / 2 - 4) continue; this.ark.roer(s.op, X - 12, Y - 10, X + 12, this.ark.h / 2); this.korn.push({ x: X, y: Y, r: rand(6.4, 3.4) * w, c: s.v.farve && Math.random() < 0.5 ? light(s.v.farve, rand(0.4)) : s.v.farve ? pick(STOEV) : regnbue(s.hue + s.len * 0.5 + rand(40)), vy: rand(-50, -140), fase: rand(TAU), del: this.side ? s.del : -1, op: s.op }); }
    if (this.korn.length > 900) this.korn.splice(0, this.korn.length - 900);
  }
  private boks(m: Matrix, x: number, y: number, r: number): [number, number, number, number] { const [X, Y] = flyt(m, x, y); return [X - r, Y - r, X + r, Y + r]; }

  // ---- Stempler og klistermærker ----
  private billede(op: Op, b: Billede, x: number, y: number, k: number, r: number, farve: string, noegle: string) { this.alle(op, x - 92 * k, y - 92 * k, x + 92 * k, y + 92 * k, null, (g) => { g.translate(x, y); g.rotate(r); g.scale(k, k); sprite(g, noegle, 170, 170, (q) => b.tegn(q, farve), 1.3); }); }
  private stempl(s: Streg, x: number, y: number) {
    const b = STEMPLER.find((q) => q.id === s.v.stempel) ?? STEMPLER[0], k = BREDDE.stamp[s.v.str], ren = STEMPLER.indexOf(b) < 3, c = s.v.farve || REGNBUE[this.taeller++ % 7]; this.maengde += 200;
    this.billede(s.op, b, x, y, k, rand(0.22, -0.22), c, 'mal-st-' + b.id + (ren ? c : '')); sfx.snap(); bell(pick([523, 587, 659, 784, 880]), 0.16); fx.sparkle(this.ox + x, this.oy + y, '#ffd75e', 6, 150);
  }
  /** Sætter et klistermærke. Øjne huskes, så de kan blinke, når tegningen bliver levende. */
  klistr(id: string, x: number, y: number, farve: string, str: number) {
    const b = KLISTRE.find((q) => q.id === id); if (!b) return; const op = this.ark.begynd(), k = BREDDE.klister[str]; this.maengde += 200; this.billede(op, b, x, y, k, 0, farve || REGNBUE[6], 'mal-kl-' + id + farve);
    if (id === 'oejne') for (const m of this.M) { const [X, Y] = flyt(m, x, y); this.oejne.push({ x: X, y: Y, s: k, op }); } sfx.snap(); sfx.plop(); fx.sparkle(this.ox + x, this.oy + y, '#ffffff', 7, 170); this.faerdig();
  }

  // ---- Farve i et helt område ----
  private hael(s: Streg) {
    this.maengde += 400; const { x, y } = s, farve = s.v.farve, gl = s.v.vt === 'glitter'; sfx.gulp(); fx.sparkle(this.ox + x, this.oy + y, farve ? light(farve, 0.2) : '#ffd75e', 8, 200);
    if (this.side) {
      const K = kasser(this.side)[s.del], W = this.ark.w / 2, H = this.ark.h / 2, b: Fyld['boks'] = K ? [Math.max(-W, K[0] * this.sk), Math.max(-H, K[1] * this.sk), Math.min(W, K[2] * this.sk), Math.min(H, K[3] * this.sk)] : [-W, -H, W, H], slut = Math.hypot(Math.max(x - b[0], b[2] - x), Math.max(y - b[1], b[3] - y)) + 10;
      this.ark.roer(s.op, ...b); this.fyld.push({ op: s.op, x, y, r: 10, t: 0, varer: clamp(slut / 900, 0.22, 0.6), slut, del: s.del, farve, glimmer: gl, boks: b }); return;
    }
    this.spand(s, x, y);
  }
  /** Malerspanden på frit papir: alt det tomme (eller samme farve), der hænger sammen. Små huller i stregen lukkes, så farven ikke løber ud. */
  private spand(s: Streg, x: number, y: number) {
    const f = 0.5, w = Math.round(this.ark.w * f), h = Math.round(this.ark.h * f), lo = laerred(w, h), lg = lo.getContext('2d', { willReadFrequently: true })!; lg.drawImage(this.ark.c, 0, 0, w, h);
    const d = lg.getImageData(0, 0, w, h).data, X = (v: number) => v / f - this.ark.w / 2, Y = (v: number) => v / f - this.ark.h / 2, si = clamp(Math.floor((y + this.ark.h / 2) * f), 0, h - 1) * w + clamp(Math.floor((x + this.ark.w / 2) * f), 0, w - 1), o = si * 4, tomt = d[o + 3] < 70; let m: Uint8Array, gro = 1.5;
    if (tomt) { const D = afstande((i) => d[i * 4 + 3] > 110, w, h), r = Math.min(3, D[si] - 1); m = oversvoem(w, h, (i) => (r > 0.5 ? D[i] > r : d[i * 4 + 3] <= 110), [si]); gro = Math.max(0, r) + 2; }
    else m = oversvoem(w, h, (i) => { const j = i * 4; return d[j + 3] > 100 && Math.abs(d[j] - d[o]) + Math.abs(d[j + 1] - d[o + 1]) + Math.abs(d[j + 2] - d[o + 2]) < 80; }, [si]);
    const E = afstande((i) => !!m[i], w, h), im = lg.createImageData(w, h); let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let i = 0; i < w * h; i++) { const a = clamp(gro - E[i] + 0.5); if (a > 0) { im.data[i * 4 + 3] = a * 255; const px = i % w, py = (i / w) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; } }
    lg.putImageData(im, 0, 0); const b: Fyld['boks'] = [X(x0) - 2, Y(y0) - 2, X(x1) + 4, Y(y1) + 4], q = this.ark.q, stort = laerred((b[2] - b[0]) * q, (b[3] - b[1]) * q), bg = pen(stort);
    bg.setTransform(q, 0, 0, q, -b[0] * q, -b[1] * q); bg.drawImage(lo, -this.ark.w / 2, -this.ark.h / 2, this.ark.w, this.ark.h); bg.globalCompositeOperation = 'source-in'; bg.fillStyle = this.maling(bg, s.v.farve, b); bg.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); lo.width = 0;
    const slut = Math.hypot(Math.max(x - b[0], b[2] - x), Math.max(y - b[1], b[3] - y)) + 10; sfx.splash(); this.fyld.push({ op: s.op, x, y, r: 8, t: 0, varer: clamp(slut / 1300, 0.18, 0.5), slut, del: -1, farve: s.v.farve, glimmer: false, stort, tomt, boks: b });
  }
  private maling(g: G, farve: string, b: Fyld['boks']) { if (farve) return farve; const gr = g.createLinearGradient(b[0], b[1], b[0] + (b[3] - b[1]) * 0.3, b[3]); REGNBUE.forEach((c, i) => gr.addColorStop(i / 6, c)); return gr; }
  private fyldmere(v: Fyld, dt: number) {
    v.t += dt; const p = clamp(v.t / v.varer), r = v.r + (v.slut - v.r) * (p * p * (3 - 2 * p)); if (v.op.doed) { this.luk(v); return; }
    this.alle(v.op, ...v.boks, v.stort ? null : v.del, (g) => { g.beginPath(); g.arc(v.x, v.y, r, 0, TAU); if (v.stort) { g.clip(); if (v.tomt) g.globalCompositeOperation = 'destination-over'; g.drawImage(v.stort, v.boks[0], v.boks[1], v.boks[2] - v.boks[0], v.boks[3] - v.boks[1]); } else { g.fillStyle = this.maling(g, v.farve, v.boks); g.fill(); } });
    if (p < 1) return; if (v.glimmer) this.drys(v); this.luk(v); sfx.count(1 + Math.floor(rand(5)));
  }
  private luk(v: Fyld) { if (v.stort) v.stort.width = 0; this.fyld.splice(this.fyld.indexOf(v), 1); this.faerdig(); }
  private drys(v: Fyld) { const [a, b, c, d] = v.boks, n = clamp(((c - a) * (d - b)) / 260, 20, 420), nye: Glimt[] = []; this.alle(v.op, a, b, c, d, v.del, (g) => { for (let i = 0; i < n; i++) { const x = rand(c, a), y = rand(d, b), k = glimmer(g, x, y); if (k && nye.length < 40 && this.del(x, y) === v.del) nye.push({ x, y, r: rand(12, 6), c: k, op: v.op }); } }); this.blink(nye); }

  // ---- Tid ----
  private fri(k: Korn, x: number, y: number) {
    const { w, h } = this.ark; if (Math.abs(x) > w / 2 - 3 || y > h / 2 - 4) return false; const c = this.celle(x, y); if (this.bunke.has(c) || !this.ark.har(k.op, x, y)) return false;
    if (!this.side) return true; let d = this.delkort.get(c); if (d === undefined) { d = this.del(x, y); this.delkort.set(c, d); } return d === k.del;
  }
  private celle(x: number, y: number) { return Math.floor((y + this.ark.h / 2) / CELLE) * this.nx + Math.floor((x + this.ark.w / 2) / CELLE); }
  private lig(k: Korn) { this.bunke.set(this.celle(k.x, k.y), k.op); if (k.op.doed) return; this.ark.roer(k.op, k.x - 8, k.y - 8, k.x + 8, k.y + 8); this.ark.paa((g) => { if (this.side) this.inde(g, k.del); this.kornet(g, k); }); if (Math.random() < 0.1) this.blink([{ x: k.x, y: k.y, r: rand(10, 5), c: '#fff3a6', op: k.op }]); }
  private kornet(g: G, k: Korn) { g.save(); g.translate(k.x, k.y); g.rotate(k.fase); g.fillStyle = k.c; starPath(g, k.r * 1.25, 0.5); g.fill(); g.restore(); }
  private fald(k: Korn, dt: number) {
    k.vy = Math.min(330, k.vy + 520 * dt); k.fase += dt * 3; let vej = k.vy * dt; if (vej < 0) { const y = k.y + vej; if (this.fri(k, k.x, y)) k.y = y; return true; }
    while (vej > 0) { const s = Math.min(4, vej); vej -= s; const x = k.x + Math.sin(k.fase + this.t * 2) * 0.5; if (this.fri(k, x, k.y + s)) { k.x = x; k.y += s; continue; } if (this.fri(k, k.x, k.y + s)) { k.y += s; continue; }
      const v = Math.random() < 0.5 ? 1 : -1; let skred = false; for (const q of [v, -v]) if (this.fri(k, k.x + q * CELLE, k.y + CELLE)) { k.x += q * CELLE; k.y += CELLE; skred = true; break; } if (!skred) { this.lig(k); return false; } }
    return true;
  }
  private plant(p: Spire) { if (p.op.doed) return; this.ark.paa((g) => { g.transform(p.m[0], p.m[1], p.m[2], p.m[3], 0, 0); if (this.side) this.inde(g, p.del); this.spiren(g, p, 1); }); }
  private spiren(g: G, p: Spire, k: number) { g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(p.s * k, p.s * k); groed(g, p.nr, p.c); g.restore(); }
  step(dt: number) {
    this.t += dt; for (const v of [...this.fyld]) this.fyldmere(v, dt);
    if (this.spirer.length) { for (const p of this.spirer) if ((p.t += dt) >= 0.32) this.plant(p); this.spirer = this.spirer.filter((p) => p.t < 0.32 && !p.op.doed); }
    if (this.korn.length) this.korn = this.korn.filter((k) => !k.op.doed && this.fald(k, dt));
  }
  /** Alt, der stadig er på vej, lægges på plads nu (før der gemmes eller klippes ud). */
  roligNu() {
    this.streger.clear(); for (const v of [...this.fyld]) this.fyldmere(v, 9); for (const p of this.spirer) this.plant(p); this.spirer = [];
    for (let i = 0; this.korn.length && i < 400; i++) this.korn = this.korn.filter((k) => !k.op.doed && this.fald(k, 0.05)); this.korn = []; this.ark.slut();
  }
  fortryd() { this.streger.clear(); const o = this.ark.fortryd(); if (!o) return false; for (const v of this.fyld.filter((q) => q.op === o)) this.luk(v); this.glimt = this.glimt.filter((q) => q.op !== o); this.oejne = this.oejne.filter((q) => q.op !== o); for (const [k, v] of this.bunke) if (v === o) this.bunke.delete(k); return true; }
  /** Et nyt ark. Fortryd henter det gamle tilbage. */
  nyt(side: Page | null, spejl: number, tilbage: () => void) {
    this.roligNu(); const gl = this.glimt, oe = this.oejne, s0 = this.side, m0 = this.spejl, f0 = this.farver, o = this.ark.ryd(); this.glimt = []; this.oejne = []; this.farver = new Set(); this.maengde = 0; this.saet(side, spejl);
    o.tilbage = () => { this.saet(s0, m0); this.glimt = gl; this.oejne = oe; this.farver = f0; tilbage(); }; this.ark.slut();
  }

  /** Alt det levende oven på papiret. g har (0, 0) midt på arket. */
  tegn(g: G) {
    for (const p of this.spirer) { g.save(); g.transform(p.m[0], p.m[1], p.m[2], p.m[3], 0, 0); const k = clamp(p.t / 0.32); this.spiren(g, p, k < 0.7 ? (k / 0.7) * 1.16 : 1.16 - ((k - 0.7) / 0.3) * 0.16); g.restore(); }
    for (const k of this.korn) this.kornet(g, k);
    for (const [i, p] of this.glimt.entries()) { const a = Math.sin(this.t * 2.6 + i * 2.17); if (a < 0.45) continue; const k = (a - 0.45) * 1.8; g.save(); g.translate(p.x, p.y); g.scale(k, k); g.fillStyle = p.c === '#ffffff' ? '#fff6c9' : p.c; g.beginPath(); starPath(g, p.r, 0.28, 4); g.fill(); g.restore(); }
  }
  /** De stiplede spejllinjer. */
  linjer(g: G, moerk: boolean) {
    if (!this.spejl) return; g.save(); g.strokeStyle = moerk ? 'rgba(255,255,255,.35)' : 'rgba(120,90,170,.28)'; g.lineWidth = 3; g.setLineDash([3, 13]); g.lineCap = 'round'; const R = Math.hypot(this.ark.w, this.ark.h);
    for (let i = 0; i < this.spejl; i++) { g.save(); g.rotate((i / this.spejl) * Math.PI); g.beginPath(); g.moveTo(0, -R / 2); g.lineTo(0, R / 2); g.stroke(); g.restore(); } g.restore();
  }
}
export const farvekode = (k: string) => FARVER.find(([n]) => n === k)?.[1] ?? '';
