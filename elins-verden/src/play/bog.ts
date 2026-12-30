import { Play } from '../scenes/play';
import type { G, Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, box, circle, clay, fill, line, oval, path, quality, shadow, sprite } from '../art/kit';
import { landmark, sprite2 } from '../art/places';
import { envBack, envLife } from '../art/envs';
import { FIGS, FIG_IDS, figName, type FigId } from '../art/figures';
import { say, sfx } from '../engine/audio';
import { TAU, clamp, dist, ease, lerp, rand } from '../engine/util';
import { ENVS, drawings, save, store, type Env } from '../store';
import { word, type WordId } from '../words';
import { silhouette } from '../scenes/game';
import { go } from '../app';
import { memory, nav } from '../nav';
import { Live, Ting, bodyHeight, cutout, dieCut, mini, sticker, type Paper } from './rum';

type Page = { k: 'env'; env: Env } | { k: 'maerker'; from: number } | { k: 'egne'; from: number };
/** En plads på et opslag. x/y i bogens egne enheder, med fødderne i (x, y). */
interface Slot { ref: string; x: number; y: number; size: number; found: boolean; fig?: FigId; a?: Ting; live?: Live; hop: number; happy: number; look: { x: number; y: number }; seed: number }
const SPOT: Record<number, [number, number][]> = { 4: [[0.27, 0.5], [0.72, 0.5], [0.3, 0.91], [0.73, 0.91]], 5: [[0.19, 0.485], [0.5, 0.485], [0.81, 0.485], [0.32, 0.91], [0.69, 0.91]] };
const TINT: Record<Env, string> = { gaard: '#ff8a7a', slot: '#ff8fba', is: '#6cc4ef', skov: '#4fbf63', by: '#9b6bdf' };
/** Bogen åbner, hvor den sidst blev lukket. */
let opened = 0;
const STARS = 40;

export class Bog extends Play {
  id = 'bog' as const;
  private pages: Page[] = [];
  cur = 0;
  private slots: Slot[] = []; private papers = new Map<string, Paper>(); private tegn: string[] = [];
  private marks: Node[] = []; private sel: Slot | null = null; private play_!: Node; private prev!: Node; private next!: Node;
  private X = 0; private Y = 104; private W = 0; private H = 0;
  /** Siden, der vendes: p går fra 0 til 1. */
  turning: { to: number; dir: 1 | -1; p: number; a: HTMLCanvasElement; b: HTMLCanvasElement; free: boolean } | null = null;
  private touch: { id: number; x: number; y: number; lx: number; v: number; t: number } | null = null;
  private seen = 0; private glint = new Set<string>(); private turn = 0; private warm = 0; private going = false;
  private queue: number | null = null;

  setup() {
    const { w, h } = this; this.W = Math.min(w - 118, 1160); this.X = (w - this.W) / 2; this.H = h - this.Y - 34;
    this.layout();
    const f = store.fresh.at(-1); this.cur = clamp(f ? ENVS.indexOf(FIGS[f].env) : opened, 0, this.pages.length - 1);
    this.prev = this.button('left', PAL.orange, this.X + 4, h - 74, () => this.flip(-1), 1.05); this.next = this.button('right', PAL.orange, this.X + this.W - 4, h - 74, () => this.flip(1), 1.05);
    this.play_ = this.add((g) => this.goButton(g), { z: 700, scale: 0, hitW: 120, hitH: 124, enabled: false, tag: 'btn-leg' }); this.play_.onDown = () => sfx.tap(); this.play_.onTap = () => { const s = this.sel; if (s) go(nav.room(this.home(s), s.ref), this.play_.x, this.play_.y); };
    this.tabs(); this.show(); this.add((g) => this.book(g), { z: 50 });
    void drawings.all().then(async (all) => {
      for (const { key, v } of all) { const p = await cutout(v); if (p) { this.papers.set('' + key, p); this.tegn.push('' + key); } }
      if (!this.alive || !this.tegn.length) return; const n = this.pages.length; this.layout(); if (this.pages[this.cur]?.k === 'egne') this.show(); if (this.pages.length !== n) this.tabs();
    });
  }
  leave() { opened = this.cur; this.free(); this.stopTurn(); for (const p of this.papers.values()) p.c.width = p.c.height = 0; this.papers.clear(); }
  private free() { for (const s of this.slots) s.live?.free(); for (const n of this.marks) n.dead = true; this.marks = []; }
  private layout() {
    const m = Math.max(1, Math.ceil(store.stickers.length / STARS)), e = Math.max(1, Math.ceil((store.ponies.length + 1) / 6), Math.ceil((this.tegn.length + 1) / 6));
    this.pages = [...ENVS.map((env): Page => ({ k: 'env', env })), ...Array.from({ length: m }, (_, i): Page => ({ k: 'maerker', from: i * STARS })), ...Array.from({ length: e }, (_, i): Page => ({ k: 'egne', from: i * 6 }))];
  }
  private home(s: Slot): Env { return s.fig ? FIGS[s.fig].env : 'gaard'; }

  // ---- Indhold ----
  private slotsFor(i: number): Slot[] {
    const pg = this.pages[i], W = this.W / 2, H = this.H, out: Slot[] = [], add = (ref: string, x: number, y: number, size: number, found = true, fig?: FigId) => out.push({ ref, x, y, size, found, fig, hop: 0, happy: 0, look: { x: 0, y: 0 }, seed: (x * 7 + y * 3) % 50 });
    if (pg.k === 'env') {
      const all = FIG_IDS.filter((f) => FIGS[f].env === pg.env), left = Math.ceil(all.length / 2);
      all.forEach((f, k) => { const side = k < left ? 0 : 1, n = side ? all.length - left : left, [sx, sy] = SPOT[n][side ? k - left : k]; add('fig:' + f, W * (side + 0.045 + sx * 0.91), H * sy - (k % 2 ? 6 : 0), n > 4 ? 168 : 184, store.figs.includes(f), f); });
    } else if (pg.k === 'maerker') {
      const l = [...store.stickers].reverse().slice(pg.from, pg.from + STARS);
      for (let k = 0; k < STARS; k++) { const side = k < 20 ? 0 : 1, c = k % 20, w = l[k]; add(w ? 'ord:' + w : '', W * (side + 0.125 + (c % 5) * 0.187), H * (0.17 + Math.floor(c / 5) * 0.215), 92, !!w); }
    } else {
      const P = store.ponies.map((_, k) => 'pony:' + k).reverse(), T = this.tegn.map((k) => 'tegn:' + k), cell = (k: number, side: number): [number, number] => [W * (side + 0.2 + (k % 3) * 0.3), H * (0.47 + Math.floor(k / 3) * 0.43)];
      [['ny:pony', ...P], ['ny:papir', ...T]].forEach((l, side) => l.slice(pg.from, pg.from + 6).forEach((ref, k) => { const [x, y] = cell(k, side); add(ref, x, y, ref.startsWith('ny') ? 150 : 158); }));
    }
    return out;
  }
  /** Gør opslaget levende. */
  private show() {
    this.free(); this.sel = null; this.seen = 0; this.glint.clear(); this.slots = this.slotsFor(this.cur);
    for (const s of this.slots) {
      if (s.found && /^(fig|pony)/.test(s.ref)) { s.a = new Ting(s.ref); const h = s.a.h; s.live = new Live(s.a.pony ? 350 : 310, h + 120, h + 84); }
      if (s.fig && store.fresh.includes(s.fig)) this.glint.add(s.ref);
      if (s.ref) this.marks.push(this.add(() => {}, { x: this.X + s.x, y: this.Y + s.y, hitW: Math.max(100, s.size * 0.8), hitH: s.size, hitY: s.ref.startsWith('ord') ? 0 : -s.size / 2, tag: (s.found ? '' : 'mangler:') + s.ref }));
    }
    this.prev.enabled = this.cur > 0; this.next.enabled = this.cur < this.pages.length - 1;
  }
  private tabs() {
    for (const n of this.nodes) if (n.tag.startsWith('fane')) n.dead = true;
    const first = this.pages.findIndex((p) => p.k === 'maerker'), own = this.pages.findIndex((p) => p.k === 'egne'), x0 = Math.max(this.X + 90, 206), d = Math.min(134, (this.X + this.W - 60 - x0) / 6);
    [...ENVS.map((_, i) => i), first, own].forEach((i, k) => {
      const pg = this.pages[i], c = pg.k === 'env' ? TINT[pg.env] : pg.k === 'maerker' ? PAL.yellow : PAL.orange, last = k === 6 ? this.pages.length : k === 5 ? own : i + 1;
      const n = this.add((g) => {
        const on = this.cur >= i && this.cur < last; g.translate(0, on ? -8 : 6);
        sprite(g, 'bogfane' + k, 130, 150, (q) => { clay(q, box(-52, -60, 104, 130, 20), c, -60, 70, 6); q.save(); if (pg.k === 'env') { q.translate(0, 14); q.scale(0.36, 0.36); landmark(q, pg.env, 1); } else if (pg.k === 'maerker') { q.translate(-12, -22); q.scale(0.42, 0.42); sticker(q, 'hjerte'); q.translate(62, 12); sticker(q, 'stjerne'); } else { q.translate(-14, 10); mini(q, 'fig:pony', 58); q.translate(38, 0); q.rotate(0.5); pencil(q); } q.restore(); });
      }, { x: x0 + k * d, y: this.Y - 22, z: 5, hitW: Math.min(116, d), hitH: 104, tag: 'fane' + k });
      n.onDown = () => sfx.tap(); n.onTap = () => { if (i !== this.cur && !(this.cur >= i && this.cur < last)) this.flipTo(i); };
    });
  }

  // ---- Bladre ----
  private flip(d: 1 | -1) { const to = (this.turning ? this.turning.to : this.cur) + d; if (to >= 0 && to < this.pages.length) this.flipTo(to); }
  private flipTo(to: number) {
    if (this.turning) { this.queue = to; return; } if (to === this.cur) return;
    this.lift(to); const t = this.turning! as NonNullable<Bog['turning']>; t.free = true; sfx.whoosh();
    void this.tween(t, { p: 1 }, 0.72, ease.inOut).then(() => this.land(true));
  }
  private lift(to: number) { this.sel = null; this.turning = { to, dir: to > this.cur ? 1 : -1, p: 0, a: this.snapshot(this.cur), b: this.snapshot(to), free: false }; for (const n of this.marks) n.enabled = false; }
  private land(done: boolean) {
    const t = this.turning; if (!t) return; this.stopTurn(); if (done) { this.cur = t.to; opened = this.cur; sfx.snap(); this.show(); } else for (const n of this.marks) n.enabled = true;
    const q = this.queue; this.queue = null; if (q !== null && q !== this.cur) this.flipTo(q);
  }
  private stopTurn() { const t = this.turning; this.turning = null; if (t) for (const c of [t.a, t.b]) c.width = c.height = 0; }
  /** Et opslag som stillbillede til den side, der er i luften. */
  private snapshot(i: number) {
    const c = document.createElement('canvas'), q = Math.min(quality, 1.6); c.width = Math.ceil(this.W * q); c.height = Math.ceil(this.H * q); const g = c.getContext('2d')!; g.scale(q, q); this.paper(g, i);
    for (const s of i === this.cur ? this.slots : this.slotsFor(i)) this.still(g, s, i === this.cur); return c;
  }
  /** Ét blad i luften: det krummer, bliver større mod øjet, skifter fra forside til bagside og kaster skygge. */
  private leaf(g: G) {
    const t = this.turning!, { W, H } = this, P = W / 2, N = 26, p = t.dir > 0 ? t.p : 1 - t.p, [cur, nxt] = t.dir > 0 ? [t.a, t.b] : [t.b, t.a], q = cur.width / W;
    g.drawImage(cur, 0, 0, P * q, H * q, 0, 0, P, H); g.drawImage(nxt, P * q, 0, P * q, H * q, P, 0, P, H);
    const bend = Math.sin(p * Math.PI), xs = [0], zs = [0]; for (let i = 0; i < N; i++) { const a = clamp(p * Math.PI + bend * 0.75 * ((i + 0.5) / N - 0.4), 0, Math.PI); xs.push(xs[i] + Math.cos(a) / N); zs.push(zs[i] + Math.sin(a) / N); }
    const X = (i: number) => P + xs[i] * P * (1 + zs[i] * 0.16), S = (i: number) => 1 + zs[i] * 0.13, edge = X(N);
    // Skygge på det, der ligger under
    const sh = (x0: number, x1: number, a: number) => { const s = g.createLinearGradient(x0, 0, x1, 0); s.addColorStop(0, `rgba(60,30,60,${a})`); s.addColorStop(1, 'rgba(60,30,60,0)'); g.fillStyle = s; g.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), H); };
    if (edge > P) sh(P, Math.min(W, edge + 90), 0.3 * bend); else sh(P, W, 0.12 * bend); sh(P, Math.max(0, Math.min(P - 60, edge - 70)), 0.26 * bend * clamp(p * 1.6));
    for (let i = 0; i < N; i++) {
      const x0 = X(i), x1 = X(i + 1), s = (S(i) + S(i + 1)) / 2, front = x1 >= x0, u = i / N, w = Math.abs(x1 - x0); if (w < 0.2) continue;
      const img = front ? cur : nxt, sx = front ? (P + u * P) * q : (P - (u + 1 / N) * P) * q; g.drawImage(img, sx, 0, (P / N) * q, H * q, Math.min(x0, x1) - 0.4, (H * (1 - s)) / 2, w + 0.8, H * s);
    }
    // Lys og skygge langs buen
    const lo = Math.min(...Array.from({ length: N + 1 }, (_, i) => X(i))), hi = Math.max(...Array.from({ length: N + 1 }, (_, i) => X(i))); if (hi - lo > 4) {
      const outline = path((c) => { for (let i = 0; i <= N; i++) c.lineTo(X(i), (H * (1 - S(i))) / 2); for (let i = N; i >= 0; i--) c.lineTo(X(i), H - (H * (1 - S(i))) / 2); c.closePath(); }), gr = g.createLinearGradient(P, 0, edge, 0), k = 0.34 * bend; gr.addColorStop(0, `rgba(60,30,60,${k})`); gr.addColorStop(0.45, `rgba(255,255,255,${k * 0.5})`); gr.addColorStop(1, `rgba(60,30,60,${k * 0.55})`); if (Math.abs(edge - P) > 2) { g.fillStyle = gr; g.fill(outline); }
    }
  }
  rawDown(id: number, x: number, y: number) { if (!this.touch && !this.going && !(this.turning?.free)) this.touch = { id, x, y, lx: x, v: 0, t: this.t }; return true; }
  rawMove(id: number, x: number) {
    const f = this.touch; if (f?.id !== id) return; const dx = x - f.x;
    if (!this.turning && Math.abs(dx) > 24) { const to = this.cur + (dx < 0 ? 1 : -1); if (to < 0 || to >= this.pages.length) return; this.lift(to); f.x = x; sfx.tick(); return; }
    const t = this.turning; if (t && !t.free) t.p = clamp((-dx * t.dir) / (this.W * 0.72), 0, 1);
  }
  rawUp(id: number) {
    const f = this.touch; if (f?.id !== id) return; this.touch = null; const t = this.turning;
    if (t && !t.free) { const on = t.p > 0.32 || f.v * -t.dir > 350; t.free = true; if (on) sfx.whoosh(); void this.tween(t, { p: on ? 1 : 0 }, 0.2 + 0.45 * (on ? 1 - t.p : t.p), ease.out).then(() => this.land(on)); return; }
    if (!t && this.t - f.t < 0.7) this.tap(f.x - this.X, f.y - this.Y);
  }

  // ---- Tryk ----
  private tap(x: number, y: number) {
    let best: Slot | null = null, bd = 100; for (const s of this.slots) { if (!s.ref) continue; const d = dist(x, y, s.x, s.y - (s.ref.startsWith('ord') ? 0 : s.size * 0.45)); if (d < bd) { bd = d; best = s; } }
    if (!best) { this.sel = null; return; } const s = best, X = this.X + s.x, Y = this.Y + s.y; s.hop = 1;
    if (s.ref.startsWith('ny:')) { sfx.magic(); this.going = true; const id = s.ref === 'ny:pony' ? 'pony' : 'papir'; void this.wait(0.3).then(() => go(nav.play(id), X, Y - 60)); return; }
    if (s.ref.startsWith('ord:')) { sfx.pop(); void say(word(s.ref.slice(4) as WordId)); return; }
    if (!s.found && s.fig) return this.wish(s, X, Y);
    const again = this.sel === s; this.sel = s; s.happy = 1.8; fx.hearts(X, Y - s.size, 3);
    if (!s.fig) { sfx.neigh(); return; }
    // Første tryk: navnet. Næste tryk: figurens egen lyd eller replik.
    const F = FIGS[s.fig]; if (again) F.tap(); else { sfx.boing(); void say(figName(s.fig)); }
  }
  /** "Den vil jeg have": stjerne om skyggen, og så viser kortet vejen (hubben siger, hvorhen). */
  private wish(s: Slot, X: number, Y: number) {
    if (this.going) return; this.going = true; store.wish = s.fig!; save(); sfx.magic(); fx.sparkle(X, Y - s.size * 0.5, '#ffd75e', 26, 420); void say(figName(s.fig!));
    void this.wait(1.5).then(() => { memory.camX = 0; go(nav.hub, X, Y - s.size * 0.5); });
  }

  // ---- Tegning ----
  private paper(g: G, i: number) {
    const { W, H } = this, pg = this.pages[i], P = W / 2;
    sprite2(g, 'bogark' + (pg.k === 'env' ? pg.env : pg.k), W, H, (q) => {
      fill(q, box(0, 0, W, H, 18), '#fffaf0');
      if (pg.k === 'env') {
        q.save(); const f = path((p) => p.roundRect(16, 16, W - 32, H - 32, 16)); q.clip(f); q.globalAlpha = 0.6; const k = Math.max(W / this.w, H / this.h); q.save(); q.translate((W - this.w * k) / 2, H - this.h * k); q.scale(k, k); envBack(q, pg.env, this.w, this.h, 'dag'); envLife(q, pg.env, this.w, this.h, 1, 'dag'); q.restore(); q.restore();
        const v = q.createLinearGradient(0, 16, 0, H * 0.3); v.addColorStop(0, 'rgba(255,250,240,.85)'); v.addColorStop(1, 'rgba(255,250,240,0)'); q.fillStyle = v; q.fill(path((p) => p.roundRect(14, 14, W - 28, H * 0.3, [18, 18, 0, 0])));
      } else {
        const c = pg.k === 'maerker' ? ['rgba(255,203,58,.20)', 'rgba(255,143,186,.20)'] : ['rgba(155,107,223,.16)', 'rgba(255,154,61,.18)'];
        for (const s of [0, 1]) { q.save(); const f = path((p) => p.roundRect(s * P + 16, 16, P - 32, H - 32, 16)); q.clip(f); fill(q, f, c[s]); if (pg.k === 'maerker') for (let a = 0; a < 90; a++) fill(q, circle(s * P + 20 + (a % 10) * (P / 9.6) + (Math.floor(a / 10) % 2) * 24, 30 + Math.floor(a / 10) * 76, 4), 'rgba(255,255,255,.7)'); else for (let y = 60; y < H; y += 34) line(q, 'rgba(255,255,255,.6)', 3, (r) => { r.moveTo(s * P, y); r.lineTo(s * P + P, y); }); q.restore(); }
      }
      // Fold i midten og bløde kanter
      const m = q.createLinearGradient(P - 62, 0, P + 62, 0); m.addColorStop(0, 'rgba(90,50,60,0)'); m.addColorStop(0.42, 'rgba(90,50,60,.14)'); m.addColorStop(0.5, 'rgba(90,50,60,.34)'); m.addColorStop(0.58, 'rgba(90,50,60,.14)'); m.addColorStop(1, 'rgba(90,50,60,0)'); q.fillStyle = m; q.fillRect(P - 62, 0, 124, H);
      for (const [x, d] of [[P - 150, 90], [P + 62, 90]]) { const l = q.createLinearGradient(x, 0, x + d, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.5, 'rgba(255,255,255,.28)'); l.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = l; q.fillRect(x, 0, d, H); }
    });
    // Så mange er fundet: en lille stjerne for hver
    if (pg.k === 'env') { const all = FIG_IDS.filter((f) => FIGS[f].env === pg.env), n = all.filter((f) => store.figs.includes(f)).length, x0 = P - ((all.length - 1) * 34) / 2; for (let k = 0; k < all.length; k++) { const x = x0 + k * 34 + (k >= Math.ceil(all.length / 2) ? 26 : -26); g.save(); g.translate(x, 46); g.beginPath(); starPath(g, 15); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#fffaf0'; g.stroke(); g.fillStyle = k < n ? '#ffc52e' : 'rgba(120,90,130,.26)'; g.fill(); g.restore(); } }
  }
  /** Stillbillede af en plads. */
  private still(g: G, s: Slot, live: boolean) {
    g.save(); g.translate(s.x, s.y); if (live && s.live) { const k = s.size / Math.max(bodyHeight(s.a!), 165); g.scale(k, k); s.live.show(g); g.restore(); return; }
    if (!s.ref) { g.globalAlpha = 0.5; g.setLineDash([9, 11]); line(g, 'rgba(255,255,255,.95)', 4, (q) => q.arc(0, 0, 38, 0, TAU)); g.setLineDash([]); }
    else if (s.ref.startsWith('ord:')) { const k = s.size / 122; g.scale(k, k); g.rotate((((s.x * 13) % 7) - 3) * 0.028); sticker(g, s.ref.slice(4) as WordId); }
    else if (s.ref.startsWith('ny:')) this.maker(g, s);
    else if (!s.found) this.missing(g, s);
    else mini(g, s.ref, s.size, this.papers);
    g.restore();
  }
  private missing(g: G, s: Slot) {
    const want = store.wish === s.fig, t = this.t; if (want) { g.save(); g.translate(0, -s.size * 0.45); g.rotate(t * 0.5); const p = 1 + Math.sin(t * 3) * 0.04; g.scale(p, p); g.beginPath(); starPath(g, s.size * 0.74, 0.62, 8); g.fillStyle = 'rgba(255,214,90,.85)'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = 'rgba(255,250,240,.95)'; g.stroke(); g.fill(); g.restore(); }
    fill(g, oval(0, 0, s.size * 0.34, s.size * 0.075), 'rgba(70,50,100,.16)'); g.save(); g.translate(0, -s.size * 0.5); sprite(g, `savn${s.fig}${s.size}${want}`, s.size * 1.6, s.size * 1.4, (q) => dieCut(q, 5, (r) => silhouette(r, s.fig!, s.size, want ? '#8a63c9' : '#a79bcb'))); g.restore();
    g.translate(s.size * 0.33, -s.size * 0.82); const b = want ? Math.sin(t * 3 + s.seed) * 3 : 0; g.translate(0, b);
    sprite(g, 'spm' + want, 70, 70, (q) => { if (want) { q.beginPath(); starPath(q, 25, 0.55); q.lineJoin = 'round'; q.lineWidth = 9; q.strokeStyle = '#fffaf0'; q.stroke(); q.fillStyle = '#ffc52e'; q.fill(); } else { clay(q, circle(0, 0, 20), '#fffaf0', -20, 20, 3); q.font = '700 28px Fredoka'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#9b6bdf'; q.fillText('?', 0, 2); } });
  }
  /** Tom plads med invitation: lav en pony eller en tegning mere. */
  private maker(g: G, s: Slot) {
    const p = 1 + Math.sin(this.t * 2.4 + s.x) * 0.025; g.scale(p, p); g.translate(0, -60); sprite(g, 'ny' + s.ref, 190, 230, (q) => { q.translate(0, 60); q.save(); q.setLineDash([14, 12]); fill(q, box(-68, -146, 136, 150, 26), 'rgba(255,255,255,.72)'); q.strokeStyle = s.ref === 'ny:pony' ? PAL.purple : PAL.orange; q.lineWidth = 5; q.stroke(box(-68, -146, 136, 150, 26)); q.restore(); q.save(); q.translate(0, -16); q.scale(0.56, 0.56); landmark(q, s.ref === 'ny:pony' ? 'pony' : 'papir', 1); q.restore(); q.save(); q.translate(56, -136); clay(q, circle(0, 0, 23), PAL.green, -23, 23, 4); line(q, '#fffaf0', 7, (r) => { r.moveTo(-10, 0); r.lineTo(10, 0); r.moveTo(0, -10); r.lineTo(0, 10); }); q.restore(); });
  }
  private goButton(g: G) {
    const s = this.sel ?? this.last; if (!s) return; const e = this.home(s), b = Math.sin(this.t * 4) * 3; g.translate(b, 0);
    sprite(g, 'bogleg' + e, 160, 160, (q) => { shadow(q, 0, 56, 56, 0.24); clay(q, circle(0, 0, 54), PAL.green, -54, 54, 7); fill(q, circle(0, 0, 41), '#fffaf0'); q.save(); q.beginPath(); q.arc(0, 0, 41, 0, TAU); q.clip(); q.translate(0, 28); q.scale(0.37, 0.37); landmark(q, e, 1); q.restore(); q.translate(40, 34); clay(q, circle(0, 0, 21), PAL.green, -21, 21, 3); q.lineJoin = 'round'; q.lineWidth = 6; q.strokeStyle = q.fillStyle = '#fffaf0'; const t = path((p) => { p.moveTo(-5, -8); p.lineTo(9, 0); p.lineTo(-5, 8); p.closePath(); }); q.fill(t); q.stroke(t); });
  }
  private last: Slot | null = null;

  update(dt: number) {
    this.turn++; const f = this.touch; if (f) { const x = this.finger?.x ?? f.lx; f.v = lerp(f.v, (x - f.lx) / Math.max(dt, 0.004), 0.3); f.lx = x; }
    for (const s of this.slots) { s.hop = Math.max(0, s.hop - dt * 1.7); s.happy -= dt; if (s.live) s.live.age++; if (this.glint.has(s.ref) && Math.random() < dt * 5) fx.emit({ x: this.X + s.x + rand(70, -70), y: this.Y + s.y - rand(s.size), vy: -26, life: 0.8, size: rand(17, 9), kind: 'star', color: '#ffe27a' }); }
    // Nye venner er kun nye, til siden er set
    if (!this.turning && (this.seen += dt) > 1.4 && this.glint.size) { const l = store.fresh.filter((x) => !this.glint.has('fig:' + x)); if (l.length !== store.fresh.length) { store.fresh = l; save(); } }
    const s = this.sel, n = this.play_, on = !!s && !this.turning; if (s) { this.last = s; const side = s.x > this.W / 2 ? (s.x > this.W * 0.86 ? -1 : 1) : s.x < this.W * 0.14 ? 1 : s.x > this.W * 0.4 ? -1 : 1; n.x = this.X + s.x + side * (s.size * 0.5 + 34); n.y = this.Y + s.y - s.size * 0.2; }
    n.enabled = on && n.scale > 0.4; n.scale = lerp(n.scale, on ? 1 : 0, 1 - Math.exp(-14 * dt));
    for (const [b, v] of [[this.prev, this.cur > 0], [this.next, this.cur < this.pages.length - 1]] as const) b.alpha = lerp(b.alpha, v ? 1 : 0, 1 - Math.exp(-10 * dt));
    // Tegn naboopslagene på forhånd, mens der er ro, så siden vender uden hak
    if (!this.turning && !f && this.seen > 0.7 && this.warm < 2 && this.turn % 25 === 0) { const i = this.cur + (this.warm++ ? -1 : 1), pg = this.pages[i]; if (pg) { const c = document.createElement('canvas'); c.width = c.height = 1; this.paper(c.getContext('2d')!, i); } } if (this.turning) this.warm = 0;
  }
  private book(g: G) {
    const { X, Y } = this; g.save(); g.translate(X, Y);
    if (this.turning) this.leaf(g); else {
      this.paper(g, this.cur); const hot = this.slots.filter((s) => s.live).sort((a, b) => (b.happy > 0 || b.hop > 0 ? 99 : 0) + b.live!.age - (a.happy > 0 || a.hop > 0 ? 99 : 0) - a.live!.age).slice(0, 4), t = this.t, f = this.finger;
      for (const s of this.slots) {
        const p = 1 - s.hop, up = s.hop > 0 ? Math.abs(Math.sin(p * TAU)) * (1 - p) * 34 : 0;
        if (!s.live) { g.save(); g.translate(0, -up * 0.6); if (s.hop > 0 && !s.found) { g.translate(s.x, s.y); g.rotate(Math.sin(p * 18) * 0.06 * s.hop); g.translate(-s.x, -s.y); } this.still(g, s, false); g.restore(); continue; }
        const a = s.a!, k = s.size / Math.max(bodyHeight(a), 165);
        if (s.live.age > 900 || hot.includes(s)) { const lx = f && t - f.t < 3 ? clamp((f.x - X - s.x) / 200, -1, 1) : Math.sin(t * 0.5 + s.seed) * 0.5, ly = f && t - f.t < 3 ? clamp((f.y - Y - s.y + s.size * 0.7) / 200, -1, 1) : 0; s.look.x = lerp(s.look.x, lx, 0.3); s.look.y = lerp(s.look.y, ly, 0.3); s.live.paint(quality * Math.max(0.6, k), (m) => a.body(m, { t: t + s.seed, seed: s.seed, look: s.look, happy: s.happy > 0 }, { t, on: false, zoom: 1, sne: 0, nat: false, wob: 0 })); }
        g.save(); g.translate(s.x, s.y - up); if (this.sel === s) { g.save(); g.translate(0, up); fill(g, oval(0, -2, s.size * 0.52, s.size * 0.13), 'rgba(255,236,150,.8)'); g.restore(); } g.scale(k, k); s.live.show(g); g.restore();
      }
    }
    g.restore();
  }
  /** Bogens ryg og omslag ligger bag fanerne. */
  drawBack(g: G) {
    super.drawBack(g); const { X, Y, W, H } = this; g.save(); g.translate(X, Y);
    g.translate(W / 2, H / 2);
    sprite(g, 'bogbind', W + 110, H + 110, (q) => { shadow(q, 0, H / 2 + 20, W * 0.54, 0.4); clay(q, box(-W / 2 - 22, -H / 2 - 16, W + 44, H + 38, 30), '#8a63c9', -H / 2 - 16, H / 2 + 22, 10); for (let i = 4; i > 0; i--) fill(q, box(-W / 2 - i * 2.4, -H / 2 + i * 2, W + i * 4.8, H + 2, 18), i % 2 ? '#efe2cf' : '#fffaf0'); });
    g.restore();
  }
}
function pencil(g: G) { clay(g, box(-8, -52, 16, 42, 4), PAL.orange, -52, -10, 2); fill(g, path((p) => { p.moveTo(-8, -10); p.lineTo(8, -10); p.lineTo(0, 8); p.closePath(); }), '#ffe2bd'); fill(g, path((p) => { p.moveTo(-3, 1); p.lineTo(3, 1); p.lineTo(0, 8); p.closePath(); }), '#5a4a63'); clay(g, box(-8, -62, 16, 12, 4), PAL.pink, -62, -50, 2); }
