import { Play } from '../scenes/play';
import type { G, Node } from '../engine/scene';
import { fx, heartPath, starPath } from '../engine/particles';
import { INK, PAL, box, circle, clay, fill, gloss, line, oval, path, quality, shadow, sprite } from '../art/kit';
import { bell, hiss, say, sfx } from '../engine/audio';
import { TAU, clamp, dark, dist, ease, lerp, light, mix, pick, rand } from '../engine/util';
import { drawings, getSketch, setSketch } from '../store';
import { envRow } from './vaelg';

const COLORS = ['#ff5b50', '#ff9636', '#ffcb2e', '#46bb5c', '#35a0f2', '#8f5fdb', '#ff86b6', '#a5683f', '#ffcda6', '#3b2f4a'];
const RAINBOW = ['#ff5b50', '#ff9636', '#ffcb2e', '#46bb5c', '#35a0f2', '#8f5fdb', '#ff86b6'], GLIT = ['#ffd23f', '#ffffff', '#ff9ccb', '#7fe0ff', '#fff3a6'];
type Tool = 'tusch' | 'kridt' | 'spand' | 'viske' | 'stempel';
const STAMPS = ['oejne', 'mund', 'hjerte', 'stjerne'] as const;
type Stamp = (typeof STAMPS)[number];
const WIDTH: Record<'tusch' | 'kridt' | 'viske', number[]> = { tusch: [10, 24, 48], kridt: [16, 32, 58], viske: [34, 62, 104] };
interface Stroke { x: number; y: number; mx: number; my: number; len: number; hue: number; drawn: boolean; t: number; sx: number; sy: number; /** Redskabet, da stregen begyndte: en anden finger kan skifte imens. */ tool: Tool }
interface Twinkle { x: number; y: number; r: number; c: string; op: number }
interface Eyes { x: number; y: number; s: number; op: number }
interface Patch { c: HTMLCanvasElement; x: number; y: number; op: number; gone?: { glit: Twinkle[]; eyes: Eyes[] } }
/** Arket ligger der stadig, når barnet kommer tilbage. */
interface Sheet { paper: HTMLCanvasElement; before: HTMLCanvasElement; undo: Patch[]; glit: Twinkle[]; eyes: Eyes[]; op: number; pw: number; ph: number; q: number; /** Hentet frem fra sidst. */ full?: boolean }
let kept: Sheet | null = null, restored = false;
interface Life { c: HTMLCanvasElement; w: number; h: number; eyes: (Eyes & { c: string })[]; key?: number }

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const ctx2 = (c: HTMLCanvasElement) => c.getContext('2d')!;

/** Farvekridt: korn i papiret. Hullerne ligger fast, så lag på lag ligner rigtigt kridt. */
const grains = new Map<string, HTMLCanvasElement>();
function grain(color: string, thin: boolean) {
  const k = color + thin; let c = grains.get(k); if (c) return c;
  const n = 128, a = new Float32Array(n * n); let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n * n; i++) a[i] = r();
  const at = (x: number, y: number) => a[((y + n) % n) * n + ((x + n) % n)]; c = canvas(n, n); const g = ctx2(c), d = g.createImageData(n, n), v = parseInt(color.slice(1), 16);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const s = (at(x, y) * 2 + at(x + 1, y) + at(x, y + 1) + at(x - 1, y) + at(x, y - 1)) / 6, o = (y * n + x) * 4, l = (at(x + 3, y + 5) - 0.5) * 26;
    d.data[o] = clamp((v >> 16) + l, 0, 255); d.data[o + 1] = clamp(((v >> 8) & 255) + l, 0, 255); d.data[o + 2] = clamp((v & 255) + l, 0, 255); d.data[o + 3] = s > (thin ? 0.55 : 0.4) ? 255 : 0;
  }
  g.putImageData(d, 0, 0); if (grains.size > 60) grains.clear(); grains.set(k, c); return c;
}

/** Afstand til nærmeste udfyldte punkt (Felzenszwalb), i pixels. */
function distances(on: (i: number) => boolean, w: number, h: number) {
  const D = new Float32Array(w * h), m = Math.max(w, h), f = new Float32Array(m), v = new Int32Array(m), z = new Float32Array(m + 1), BIG = 1e10;
  for (let i = 0; i < D.length; i++) D[i] = on(i) ? 0 : BIG;
  const pass = (n: number, get: (i: number) => number) => {
    for (let i = 0; i < n; i++) f[i] = D[get(i)];
    let k = 0; v[0] = 0; z[0] = -BIG; z[1] = BIG;
    for (let q = 1; q < n; q++) { let s = 0; do { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = BIG; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const p = v[k]; D[get(q)] = Math.min(BIG, (q - p) ** 2 + f[p]); }
  };
  for (let x = 0; x < w; x++) pass(h, (i) => i * w + x);
  for (let y = 0; y < h; y++) pass(w, (i) => y * w + i);
  for (let i = 0; i < D.length; i++) D[i] = Math.sqrt(D[i]);
  return D;
}
/** Alt, der hænger sammen med startpunkterne. */
function flood(w: number, h: number, free: (i: number) => boolean, seeds: number[]) {
  const m = new Uint8Array(w * h), st: number[] = [];
  for (const s of seeds) if (!m[s] && free(s)) { m[s] = 1; st.push(s); }
  while (st.length) { const i = st.pop()!, x = i % w; const go = (j: number) => { if (!m[j] && free(j)) { m[j] = 1; st.push(j); } }; if (x) go(i - 1); if (x < w - 1) go(i + 1); if (i >= w) go(i - w); if (i < w * (h - 1)) go(i + w); }
  return m;
}
const edges = (w: number, h: number) => { const e: number[] = []; for (let x = 0; x < w; x++) e.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) e.push(y * w, y * w + w - 1); return e; };

export function stampArt(g: G, k: Stamp, c: string) {
  if (k === 'oejne') for (const s of [-1, 1]) { fill(g, oval(s * 23, 0, 22, 26), '#d9d2e6'); fill(g, oval(s * 23, -1, 19.5, 23.5), '#ffffff'); fill(g, circle(s * 21, 3, 12), INK); fill(g, circle(s * 21 - 4, -2, 4.6), '#fff'); fill(g, circle(s * 21 + 4, 8, 2.2), 'rgba(255,255,255,.8)'); }
  else if (k === 'mund') { const p = path((q) => { q.moveTo(-34, -13); q.quadraticCurveTo(0, 1, 34, -13); q.bezierCurveTo(32, 28, -32, 28, -34, -13); }); fill(g, p, '#8c2f45'); g.save(); g.clip(p); fill(g, oval(2, 18, 18, 12), '#ff7f8f'); fill(g, box(-13, -14, 26, 11, 4), '#fffaf0'); g.restore(); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = INK; g.stroke(p); }
  else { g.beginPath(); if (k === 'hjerte') heartPath(g, 31); else starPath(g, 33, 0.52); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = g.fillStyle = c; g.stroke(); g.fill(); gloss(g, k === 'hjerte' ? -14 : -9, k === 'hjerte' ? -14 : -11, 7, 4, -0.6, 0.5); }
}

/** Et nyt stykke papir. Tegn, hvad du vil, og tryk på tryllestaven: så bliver tegningen levende. */
export class Papir extends Play {
  id = 'papir' as const;
  private s!: Sheet; private pg!: G;
  private x0 = 158; private y0 = 26; private pw = 0; private ph = 0;
  private tool: Tool = 'tusch'; private ink = 0; private size = 1; private stamp: Stamp = 'oejne';
  private strokes = new Map<number, Stroke>(); private filling = 0;
  private bb: [number, number, number, number] | null = null;
  private popup: Node[] = [];
  slide = 0; private ball: { c: HTMLCanvasElement; t: number } | null = null;
  private hole: { c: HTMLCanvasElement; x: number; y: number; w: number; h: number } | null = null;
  private alive_: { n: Node; life: Life; row: Node[]; veil: Node } | null = null;
  private busy_ = false; private wand!: Node; private told = false; private drawn = 0; private quiet = 0;

  setup() {
    this.pw = this.w - this.x0 - 244; this.ph = this.h - this.y0 - 150;
    const q = Math.min(2, quality), W = Math.round(this.pw * q), H = Math.round(this.ph * q);
    if (!kept || Math.abs(kept.pw - this.pw) > 1 || Math.abs(kept.ph - this.ph) > 1) {
      const old = kept; kept = { paper: canvas(W, H), before: canvas(W, H), undo: [], glit: [], eyes: [], op: 1, pw: this.pw, ph: this.ph, q };
      if (old) { const k = Math.min(W / old.paper.width, H / old.paper.height); for (const c of [kept.paper, kept.before]) ctx2(c).drawImage(old.paper, 0, 0, old.paper.width * k, old.paper.height * k); }
    }
    this.s = kept; this.s.q = kept.paper.width / this.pw; this.pg = ctx2(kept.paper);
    this.button('undo', PAL.blue, 72, 204, () => this.undo());
    this.button('new', PAL.green, 72, 336, () => void this.fresh());
    this.wand = this.button('magic', PAL.purple, 76, 500, () => void this.magic(), 1.36);
    this.wand.update = () => { const on = !this.empty() && !this.busy_ && !this.alive_; this.wand.alpha += ((this.alive_ ? 0.3 : 1) - this.wand.alpha) * 0.15; this.wand.rot = on ? Math.sin(this.t * 2.6) * 0.06 : 0; if (on && Math.random() < 0.035) fx.emit({ x: this.wand.x + rand(50, -50), y: this.wand.y + rand(50, -50), vy: -30, life: 0.8, size: 16, color: '#ffd75e', kind: 'star' }); };
    // Bakken forneden: fem ting at tegne med og tre tykkelser
    const step = (this.w - 244 - 18) / 8, y = this.h - 66;
    (['tusch', 'kridt', 'spand', 'viske', 'stempel'] as Tool[]).forEach((k, i) => this.tray((g, on) => this.toolArt(g, k, on), 18 + step * (i + 0.5), y, step, 126, 'tool:' + k, () => this.tool === k, () => { const again = this.tool === k; this.tool = k; if (k === 'stempel') { if (this.popup.length) this.close(); else this.open(); } else if (again) sfx.tap(); }, 26));
    [0, 1, 2].forEach((i) => this.tray((g, on) => { const c = this.tool === 'viske' ? '#ffb3c6' : COLORS[this.ink] ?? '#b89cf0', r = [9, 18, 30][i]; fill(g, circle(0, 0, 44), on > 0.5 ? '#fffaf0' : 'rgba(255,250,240,.35)'); clay(g, circle(0, 0, r), c, -r, r, r * 0.16); }, 18 + step * (i + 5.5), y, step, 126, 'size:' + i, () => this.size === i, () => (this.size = i)));
    // Farverne til højre
    const cy = (this.h - 40) / 6;
    for (let i = 0; i < 12; i++) this.tray((g, on) => this.pot(g, i, on), this.w - 117 + (i % 2 ? 54 : -54), 20 + cy * (Math.floor(i / 2) + 0.5), 108, cy, 'color:' + (['roed', 'orange', 'gul', 'groen', 'blaa', 'lilla', 'pink', 'brun', 'hud', 'sort', 'regnbue', 'glimmer'][i]), () => this.ink === i && this.tool !== 'viske', () => { this.ink = i; if (this.tool === 'viske') this.tool = 'tusch'; });
    document.addEventListener('visibilitychange', this.hide);
    if (!restored) { restored = true; if (this.empty()) void this.restore(); }
    void this.hils('papir.start');
  }
  protected nudge() { return this.busy_ || this.alive_ || this.filling ? null : this.drawn > 900 ? { say: 'papir.levende' as const, n: this.wand } : { say: 'papir.start' as const }; }
  /** iPad'en kan lukke en app i baggrunden. Tegningen gemmes derfor, hver gang appen lægges væk, og når barnet går. */
  private hide = () => { if (document.hidden) { this.commit(); this.sketch(); } };
  private sketch() {
    const { paper, glit, eyes, pw, ph } = this.s, v = { glit: structuredClone(glit), eyes: structuredClone(eyes), pw, ph };
    if (this.blank()) return void setSketch({ png: null, ...v });
    paper.toBlob((b) => { if (b) void b.arrayBuffer().then((png) => setSketch({ png, ...v })); }, 'image/png');
  }
  private async restore() {
    const v = await getSketch(); if (!v?.png || !this.alive || !this.empty()) return;
    const url = URL.createObjectURL(new Blob([v.png], { type: 'image/png' })), im = new Image(); im.src = url; try { await im.decode(); } catch { return; } finally { URL.revokeObjectURL(url); }
    if (!this.alive || !this.empty()) return; const { paper, before } = this.s, k = Math.min(this.pw / v.pw, this.ph / v.ph), q = this.s.q * k;
    for (const c of [paper, before]) ctx2(c).drawImage(im, 0, 0, v.pw * q, v.ph * q);
    this.s.glit = (v.glit as Twinkle[]).map((o) => ({ ...o, x: o.x * k, y: o.y * k, op: 0 })); this.s.eyes = (v.eyes as Eyes[]).map((o) => ({ ...o, x: o.x * k, y: o.y * k, op: 0 })); this.s.op = 1; this.s.full = true;
  }
  private tray(draw: (g: G, on: number) => void, x: number, y: number, w: number, h: number, tag: string, active: () => boolean, f: () => void, lift = 0) {
    let on = active() ? 1 : 0;
    const n = this.add((g) => { g.translate(0, -on * lift); g.scale(1 + on * 0.12, 1 + on * 0.12); draw(g, on); }, { x, y, z: 20, hitW: w, hitH: h, tag });
    n.update = (dt) => { on += ((active() ? 1 : 0) - on) * (1 - Math.exp(-15 * dt)); };
    n.onDown = () => { if (this.popup.length && tag !== 'tool:stempel') this.close(); f(); sfx.pop(); };
    return n;
  }
  private pot(g: G, i: number, on: number) {
    if (on > 0.02) { g.save(); g.globalAlpha *= on; fill(g, circle(0, 0, 53), '#fffaf0'); g.restore(); }
    sprite(g, 'pap-pot' + i, 116, 116, (q) => {
      if (i < 10) { fill(q, circle(0, 3, 45), 'rgba(110,64,28,.22)'); clay(q, circle(0, 0, 41), COLORS[i], -41, 41, 7); gloss(q, -14, -21, 13, 6.5, -0.5, i === 9 ? 0.25 : 0.55); }
      else if (i === 10) { fill(q, circle(0, 3, 45), 'rgba(110,64,28,.22)'); clay(q, circle(0, 0, 41), RAINBOW[0], -41, 41, 0); RAINBOW.forEach((c, k) => fill(q, circle(0, 0, 41 - k * 5.9), c)); gloss(q, -15, -23, 12, 5, -0.5, 0.45); }
      else { fill(q, circle(0, 3, 45), 'rgba(110,64,28,.22)'); clay(q, circle(0, 0, 41), '#b89cf0', -41, 41, 7); q.save(); q.clip(circle(0, 0, 40)); for (let k = 0; k < 30; k++) { const a = k * 2.4, r = Math.sqrt(k / 30) * 38; q.save(); q.translate(Math.cos(a) * r, Math.sin(a) * r); q.rotate(k); q.fillStyle = GLIT[k % 5]; if (k % 3) { q.beginPath(); q.arc(0, 0, 2 + (k % 3), 0, TAU); } else starPath(q, 7.5); q.fill(); q.restore(); } q.restore(); gloss(q, -14, -21, 13, 6, -0.5, 0.5); }
    }, 1.12);
    if (i === 11) for (let k = 0; k < 3; k++) { const a = Math.max(0, Math.sin(this.t * 3 + k * 2.1)); g.save(); g.translate([-18, 16, 4][k], [8, -14, 22][k]); g.scale(a, a); g.beginPath(); starPath(g, 11, 0.3, 4); g.fillStyle = '#fff'; g.fill(); g.restore(); }
  }
  private tint(i = this.ink) { return i < 10 ? COLORS[i] : i === 10 ? '#ff86b6' : '#b89cf0'; }
  private toolArt(g: G, k: Tool, on: number) {
    const c = this.tint(), key = `pap-${k}${this.ink}${k === 'stempel' ? this.stamp : ''}`;
    if (on > 0.02) { g.save(); g.globalAlpha *= on * 0.9; fill(g, oval(0, 58, 42, 9), 'rgba(46,31,71,.16)'); g.restore(); }
    sprite(g, key, 130, 160, (q) => {
      q.translate(0, -5); q.scale(0.9, 0.9);
      if (k === 'tusch') {
        q.rotate(0.12); clay(q, path((p) => { p.moveTo(-10, -50); p.quadraticCurveTo(0, -74, 10, -50); p.closePath(); }), c, -70, -48, 1); clay(q, box(-14, -54, 28, 18, 5), '#fffaf0', -54, -36, 2);
        clay(q, box(-21, -38, 42, 100, 13), '#fffaf0', -38, 62, 5); fill(q, box(-21, -8, 42, 44, 0), c); if (this.ink >= 10) RAINBOW.forEach((v, i) => fill(q, box(-21, -8 + i * 6.3, 42, 6.6, 0), this.ink === 10 ? v : GLIT[i % 5])); clay(q, box(-21, 44, 42, 18, [3, 3, 13, 13]), c, 44, 62, 3); gloss(q, -10, 10, 4, 34, 0, 0.35);
      } else if (k === 'kridt') {
        q.rotate(-0.1); clay(q, path((p) => { p.moveTo(-9, -62); p.quadraticCurveTo(0, -68, 9, -62); p.lineTo(20, -30); p.lineTo(-20, -30); p.closePath(); }), c, -66, -30, 3); clay(q, box(-22, -32, 44, 94, 8), c, -32, 62, 5);
        fill(q, box(-22, -18, 44, 64, 3), light(c, 0.55)); line(q, dark(c, 0.15), 4, (p) => { p.moveTo(-22, -10); p.lineTo(22, -10); p.moveTo(-22, 38); p.lineTo(22, 38); }); line(q, c, 5, (p) => { p.moveTo(-12, 8); p.bezierCurveTo(-4, -4, 4, 26, 12, 14); });
      } else if (k === 'spand') {
        line(q, '#a9a3bd', 6, (p) => p.arc(0, -16, 36, Math.PI * 1.02, Math.PI * 1.98)); clay(q, path((p) => { p.moveTo(-40, -18); p.lineTo(40, -18); p.lineTo(31, 56); p.quadraticCurveTo(0, 66, -31, 56); p.closePath(); }), '#dcd7ea', -18, 62, 6);
        clay(q, oval(0, -18, 41, 13), '#c4bdd6', -31, -5, 2); fill(q, oval(0, -17, 35, 9.5), c); fill(q, path((p) => { p.moveTo(-34, -15); p.bezierCurveTo(-34, 22, -20, 26, -18, 4); p.bezierCurveTo(-16, -6, -8, -6, -6, 6); p.bezierCurveTo(-4, 34, 12, 34, 12, 4); p.lineTo(14, -10); p.closePath(); }), c); gloss(q, -26, 0, 3, 11, 0.1, 0.5);
      } else if (k === 'viske') { q.rotate(-0.5); clay(q, box(-46, -26, 92, 54, 14), '#ff9db8', -26, 28, 7); fill(q, box(-6, -26, 40, 54, 0), '#6fb0f4'); fill(q, box(-10, -26, 5, 54, 0), '#fffaf0'); clay(q, box(22, -26, 24, 54, [0, 14, 14, 0]), '#5a9fe8', -26, 28, 5); gloss(q, -28, -14, 12, 5, 0, 0.5); }
      else { clay(q, path((p) => { p.moveTo(-13, -4); p.bezierCurveTo(-6, -22, -26, -34, -20, -52); p.bezierCurveTo(-14, -70, 14, -70, 20, -52); p.bezierCurveTo(26, -34, 6, -22, 13, -4); p.closePath(); }), '#e08a4c', -66, -4, 5); clay(q, box(-44, -8, 88, 70, 14), '#f3c48c', -8, 62, 6); fill(q, box(-36, 0, 72, 54, 10), '#fffaf0'); q.save(); q.translate(0, 27); q.scale(0.62, 0.62); stampArt(q, this.stamp, c); q.restore(); }
    }, 1.12);
  }

  // ---- Stempelkort ----
  private open() {
    const y = this.h - 206;
    STAMPS.forEach((k, i) => {
      const n = this.add((g) => { const on = this.stamp === k; clay(g, box(-60, -60, 120, 120, 28), on ? '#ffe08a' : '#fffaf0', -60, 60, 6); g.save(); g.scale(1.15, 1.15); stampArt(g, k, this.tint()); g.restore(); }, { x: this.node('tool:stempel').x + (i - 2.1) * 130, y: y + 60, z: 700, scale: 0, hitW: 126, hitH: 124, tag: 'stamp:' + k });
      void this.tween(n, { scale: 1, y }, 0.32, ease.back, i * 0.04);
      n.onDown = () => { this.stamp = k; this.tool = 'stempel'; sfx.pop(); this.close(); };
      this.popup.push(n);
    });
  }
  private close() { for (const n of this.popup) { n.enabled = false; void this.tween(n, { scale: 0, y: n.y + 50 }, 0.18, ease.in).then(() => (n.dead = true)); } this.popup = []; }
  private node(tag: string) { return this.nodes.find((n) => n.tag === tag)!; }

  // ---- Streger ----
  private inside(x: number, y: number, m = 0) { return x > this.x0 - m && x < this.x0 + this.pw + m && y > this.y0 - m && y < this.y0 + this.ph + m; }
  private on(f: (g: G) => void) { const g = this.pg, q = this.s.q; g.save(); g.setTransform(q, 0, 0, q, -this.x0 * q, -this.y0 * q); f(g); g.restore(); }
  private touch(x: number, y: number, r: number) { const b = (this.bb ??= [1e9, 1e9, -1e9, -1e9]); b[0] = Math.min(b[0], x - r); b[1] = Math.min(b[1], y - r); b[2] = Math.max(b[2], x + r); b[3] = Math.max(b[3], y + r); }
  rawDown(id: number, x: number, y: number) {
    if (this.popup.length) { this.close(); return true; }
    if (this.busy_ || this.alive_ || !this.inside(x, y, 16)) return false;
    if (this.tool === 'spand') { this.pour(x, y); return true; }
    const s: Stroke = { x, y, mx: x, my: y, sx: x, sy: y, len: 0, hue: rand(360), drawn: false, t: this.t, tool: this.tool };
    // Hviler håndfladen på arket, mens en anden finger tegner, må den ikke lave klatter
    const alone = !this.strokes.size; this.strokes.set(id, s);
    if (this.tool === 'stempel') this.press(x, y, s); else if (alone) this.dab(s);
    return true;
  }
  private dab(s: Stroke) { s.drawn = true; this.seg(s, s.x, s.y, s.x + 0.01, s.y, s.x, s.y); }
  rawMove(id: number, x: number, y: number) {
    const s = this.strokes.get(id); if (!s) return;
    const d = dist(x, y, s.x, s.y); if (d < 1.2) return;
    if (s.tool === 'stempel') { s.len += d; s.x = x; s.y = y; if (s.len > [70, 100, 150][this.size]) { s.len = 0; this.press(x, y, s); } return; }
    if (!s.drawn) { if (dist(x, y, s.sx, s.sy) < 9) return; s.drawn = true; }
    const mx = (s.x + x) / 2, my = (s.y + y) / 2, before = s.len; s.len += d;
    this.seg(s, s.mx, s.my, mx, my, s.x, s.y);
    if (Math.floor(s.len / 120) !== Math.floor(before / 120)) { if (s.tool === 'tusch') bell(523 * 2 ** ([0, 2, 4, 7, 9, 12][Math.floor(clamp(1 - (y - this.y0) / this.ph) * 5.99)] / 12), 0.09, 0, 0.35); else hiss(s.tool === 'kridt' ? 2600 : 1200, { dur: 0.12, vol: 0.07, q: 0.6 }); }
    s.x = x; s.y = y; s.mx = mx; s.my = my;
  }
  rawUp(id: number) {
    const s = this.strokes.get(id); if (!s) return; this.strokes.delete(id);
    if (s.tool !== 'stempel') { if (s.drawn) this.seg(s, s.mx, s.my, s.x, s.y, (s.mx + s.x) / 2, (s.my + s.y) / 2); else if (this.t - s.t < 0.35) this.dab(s); }
    this.commit();
  }
  /** Ét stykke af en streg: fra midtpunkt til midtpunkt med det gamle punkt som styrepunkt. Det giver runde sving uden hak. */
  private seg(s: Stroke, ax: number, ay: number, bx: number, by: number, cx: number, cy: number) {
    const t = s.tool as keyof typeof WIDTH, w = WIDTH[t][this.size], len = dist(ax, ay, bx, by), at = (u: number, a: number, m: number, b: number) => (1 - u) ** 2 * a + 2 * u * (1 - u) * m + u * u * b;
    // Regnbuen skifter farve undervejs, så lange stykker deles op
    const cuts = this.ink === 10 && t !== 'viske' ? Math.max(1, Math.ceil(len / 7)) : 1;
    this.touch(ax, ay, w); this.touch(bx, by, w); this.touch(cx, cy, w); this.drawn += t === 'viske' ? 0 : len + 2;
    this.on((g) => {
      g.lineCap = g.lineJoin = 'round'; const go = (width: number, style: string | CanvasPattern, i = 0) => { g.lineWidth = width; g.strokeStyle = style; g.beginPath(); if (cuts > 1) { g.moveTo(at(i / cuts, ax, cx, bx), at(i / cuts, ay, cy, by)); g.lineTo(at((i + 1) / cuts, ax, cx, bx), at((i + 1) / cuts, ay, cy, by)); } else { g.moveTo(ax, ay); g.quadraticCurveTo(cx, cy, bx, by); } g.stroke(); };
      if (t === 'viske') { g.globalCompositeOperation = 'destination-out'; go(w, '#000'); return; }
      for (let i = 0; i < cuts; i++) { const c = this.ink === 10 ? hue(s.hue + (s.len + (len * i) / cuts) * 0.5) : this.tint(); if (t === 'kridt') { go(w, g.createPattern(grain(c, true), 'repeat')!, i); go(w * 0.72, g.createPattern(grain(c, false), 'repeat')!, i); } else go(w, c, i); }
      if (this.ink === 11) { const n = 0.3 + len * 0.14 * (0.5 + w / 26), k = w * 0.5 - 4; for (let i = 0; i < Math.min(14, n); i++) if (i + 1 <= n || Math.random() < n - i) { const a = rand(TAU), r = Math.sqrt(Math.random()) * Math.max(1, k), u = Math.random(); this.glitter(g, at(u, ax, cx, bx) + Math.cos(a) * r, at(u, ay, cy, by) + Math.sin(a) * r); } }
    });
    if (t === 'viske') { const near = (p: { x: number; y: number }) => dist(p.x, p.y, bx, by) > w * 0.5; this.s.glit = this.s.glit.filter(near); this.s.eyes = this.s.eyes.filter(near); }
  }
  private glitter(g: G, x: number, y: number) {
    const c = pick(GLIT), r = Math.random() < 0.25 ? rand(5.2, 4) : rand(3.4, 1.4); g.save(); g.translate(x, y); g.rotate(rand(TAU)); g.fillStyle = c; if (r > 4) { starPath(g, r * 1.3); } else { g.beginPath(); g.arc(0, 0, r * 0.7, 0, TAU); } g.fill(); g.restore();
    if (Math.random() < 0.16) { this.s.glit.push({ x, y, r: rand(11, 6), c, op: this.s.op }); if (this.s.glit.length > 260) this.s.glit.shift(); }
  }
  private press(x: number, y: number, s: Stroke) {
    s.drawn = true; const k = [0.62, 1, 1.75][this.size]; this.touch(x, y, 62 * k); this.drawn += 120;
    this.on((g) => { g.translate(x, y); if (this.stamp !== 'oejne' && this.stamp !== 'mund') g.rotate(rand(0.3, -0.3)); g.scale(k, k); stampArt(g, this.stamp, this.ink === 10 ? hue(rand(360)) : this.tint()); });
    if (this.stamp === 'oejne') this.s.eyes.push({ x, y, s: k, op: this.s.op });
    sfx.snap(); bell(523 * 2 ** (pick([0, 2, 4, 7, 9]) / 12), 0.16); fx.sparkle(x, y, '#ffd75e', 6, 150);
  }
  /** Hele handlingen (alle fingre) bliver ét fortryd: kun det berørte udsnit gemmes. */
  private commit() {
    if (this.strokes.size || this.filling || !this.bb) return;
    const { q, paper, before } = this.s, b = this.bb; this.bb = null;
    const x = clamp(Math.floor((b[0] - this.x0) * q) - 2, 0, paper.width), y = clamp(Math.floor((b[1] - this.y0) * q) - 2, 0, paper.height), w = Math.min(paper.width, Math.ceil((b[2] - this.x0) * q) + 2) - x, h = Math.min(paper.height, Math.ceil((b[3] - this.y0) * q) + 2) - y;
    if (w < 1 || h < 1) return;
    this.remember(x, y, w, h);
    const g = ctx2(before); g.clearRect(x, y, w, h); g.drawImage(paper, x, y, w, h, x, y, w, h);
  }
  private remember(x: number, y: number, w: number, h: number, gone?: Patch['gone']) {
    const c = canvas(w, h); ctx2(c).drawImage(this.s.before, x, y, w, h, 0, 0, w, h);
    this.s.undo.push({ c, x, y, op: this.s.op++, gone });
    // Højst ca. 36 MB fortrydelse, så en ældre iPad ikke løber tør
    let sum = 0; for (let i = this.s.undo.length - 1; i >= 0; i--) { const p = this.s.undo[i]; sum += p.c.width * p.c.height; if ((sum > 9e6 && i < this.s.undo.length - 1) || this.s.undo.length - i > 30) { for (const d of this.s.undo.splice(0, i + 1)) d.c.width = 0; break; } }
  }
  private undo() {
    if (this.busy_) return;
    if (this.alive_) this.dismiss();
    this.commit(); const p = this.s.undo.pop(); this.hole = null;
    if (!p) { sfx.no(); return; }
    for (const c of [this.s.paper, this.s.before]) { const g = ctx2(c); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(p.x, p.y, p.c.width, p.c.height); g.drawImage(p.c, p.x, p.y); }
    this.s.glit = p.gone?.glit ?? this.s.glit.filter((t) => t.op < p.op); this.s.eyes = p.gone?.eyes ?? this.s.eyes.filter((t) => t.op < p.op);
    p.c.width = 0; sfx.whoosh();
  }

  // ---- Malerspanden ----
  private pour(x: number, y: number) {
    if (!this.inside(x, y)) return;
    const f = 0.5, w = Math.round(this.pw * f), h = Math.round(this.ph * f), lo = canvas(w, h), lg = ctx2(lo); lg.drawImage(this.s.paper, 0, 0, w, h);
    const d = lg.getImageData(0, 0, w, h).data, si = clamp(Math.floor((y - this.y0) * f), 0, h - 1) * w + clamp(Math.floor((x - this.x0) * f), 0, w - 1), o = si * 4, empty = d[o + 3] < 70;
    let m: Uint8Array, grow = 1.5;
    if (empty) {
      // Små huller i omridset lukkes, så farven ikke løber ud
      const D = distances((i) => d[i * 4 + 3] > 110, w, h), r = Math.min(3, D[si] - 1); m = flood(w, h, (i) => (r > 0.5 ? D[i] > r : d[i * 4 + 3] <= 110), [si]); grow = Math.max(0, r) + 2;
    } else m = flood(w, h, (i) => { const j = i * 4; return d[j + 3] > 100 && Math.abs(d[j] - d[o]) + Math.abs(d[j + 1] - d[o + 1]) + Math.abs(d[j + 2] - d[o + 2]) < 80; }, [si]);
    const E = distances((i) => !!m[i], w, h), im = lg.createImageData(w, h); let x0 = w, y0 = h, x1 = 0, y1 = 0; const spots: number[] = [];
    for (let i = 0; i < w * h; i++) { const a = clamp(grow - E[i] + 0.5); if (a > 0) { im.data[i * 4 + 3] = a * 255; const px = i % w, py = (i / w) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; if (m[i] && Math.random() < 0.02) spots.push(i); } }
    lg.putImageData(im, 0, 0);
    const X = (v: number) => this.x0 + v / f, Y = (v: number) => this.y0 + v / f, big = canvas(this.s.paper.width, this.s.paper.height), bg = ctx2(big), q = this.s.q;
    bg.setTransform(q, 0, 0, q, -this.x0 * q, -this.y0 * q); bg.drawImage(lo, this.x0, this.y0, this.pw, this.ph); bg.globalCompositeOperation = 'source-in';
    if (this.ink === 10) { const gr = bg.createLinearGradient(X(x0), Y(y0), X(x0) + (Y(y1) - Y(y0)) * 0.2, Y(y1)); RAINBOW.forEach((c, i) => gr.addColorStop(i / 6, c)); bg.fillStyle = gr; } else bg.fillStyle = this.tint();
    bg.fillRect(this.x0, this.y0, this.pw, this.ph);
    const op = this.s.op, ink = this.ink, end = Math.hypot(Math.max(x - X(x0), X(x1) - x), Math.max(y - Y(y0), Y(y1) - y)) + 10, o2 = { r: 8 };
    this.touch(X(x0), Y(y0), 8); this.touch(X(x1), Y(y1), 8); this.drawn += 200; this.filling++; sfx.splash(); fx.sparkle(x, y, this.tint(), 10, 220);
    const brush = this.add(() => this.on((g) => { g.beginPath(); g.arc(x, y, o2.r, 0, TAU); g.clip(); if (empty) g.globalCompositeOperation = 'destination-over'; g.drawImage(big, this.x0, this.y0, this.pw, this.ph); }));
    void this.tween(o2, { r: end }, clamp(end / 1300, 0.18, 0.5), ease.inOut).then(() => this.wait(0.03)).then(() => {
      brush.dead = true; big.width = 0; lo.width = 0;
      if (ink === 11) this.on((g) => { const keep = this.s.op; this.s.op = op; for (const i of spots.slice(0, 400)) this.glitter(g, X(i % w), Y(Math.floor(i / w))); this.s.op = keep; });
      this.filling--; this.commit(); bell(523 * 2 ** (pick([0, 4, 7, 9]) / 12), 0.3);
    });
  }

  // ---- Nyt ark ----
  private empty() { return this.drawn < 12 && !this.s.undo.length && !this.s.full; }
  private async fresh() {
    if (this.busy_) return; if (this.alive_) this.dismiss(); this.close();
    this.strokes.clear(); this.commit(); this.hole = null;
    const { paper, before } = this.s, blank = this.blank();
    sfx.whoosh(); hiss(1500, { to: 4200, dur: 0.35, vol: 0.3 });
    if (!blank) {
      const c = canvas(this.pw * 0.6, this.ph * 0.6), g = ctx2(c); g.fillStyle = '#fffdf8'; g.fillRect(0, 0, c.width, c.height); g.drawImage(paper, 0, 0, c.width, c.height);
      this.remember(0, 0, paper.width, paper.height, { glit: this.s.glit, eyes: this.s.eyes }); this.s.glit = []; this.s.eyes = [];
      for (const k of [paper, before]) ctx2(k).clearRect(0, 0, k.width, k.height);
      this.ball = { c, t: 0 };
    }
    this.drawn = 0; this.s.full = false; this.slide = 1; void this.tween(this as Papir, { slide: 0 }, 0.5, ease.out, blank ? 0 : 0.3);
    void say('papir.nyt');
  }
  private blank() { const c = canvas(60, 50), g = ctx2(c); g.drawImage(this.s.paper, 0, 0, 60, 50); const d = g.getImageData(0, 0, 60, 50).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 6) return false; return true; }

  // ---- Tryllestaven ----
  /** Klipper tegningen ud langs yderkanten med en hvid klistermærkekant. Lukkede (og næsten lukkede) former fyldes med papir. */
  private cut() {
    const f = 0.5, w0 = Math.round(this.pw * f), h0 = Math.round(this.ph * f), lo = canvas(w0, h0), lg = ctx2(lo); lg.drawImage(this.s.paper, 0, 0, w0, h0);
    const d0 = lg.getImageData(0, 0, w0, h0).data; let x0 = w0, y0 = h0, x1 = -1, y1 = -1, n = 0;
    for (let i = 0; i < w0 * h0; i++) if (d0[i * 4 + 3] > 40) { n++; const x = i % w0, y = (i / w0) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (n < 60) return null;
    const edge = 12, gap = 26, bx = x0 / f - gap - 2, by = y0 / f - gap - 2, bw = (x1 - x0 + 1) / f + 2 * gap + 4, bh = (y1 - y0 + 1) / f + 2 * gap + 4, k = Math.min(1.6, 490 / (Math.max(bw, bh) - 2 * (gap - edge)));
    const W = Math.round(bw * k), H = Math.round(bh * k), c = canvas(W, H), g = ctx2(c); g.drawImage(this.s.paper, bx * this.s.q, by * this.s.q, bw * this.s.q, bh * this.s.q, 0, 0, W, H);
    // Udsnittet kan stikke uden for arket. Derfor tegnes det også forskudt, hvis browseren har klippet kilden
    if (bx < 0 || by < 0 || bx + bw > this.pw || by + bh > this.ph) { g.clearRect(0, 0, W, H); g.drawImage(this.s.paper, -bx * k, -by * k, this.pw * k, this.ph * k); }
    const im = g.getImageData(0, 0, W, H), p = im.data, D = distances((i) => p[i * 4 + 3] > 90, W, H), r1 = edge * k, r2 = gap * k;
    // Alt, der er lukket inde af en streg, er papir: et ansigt må ikke få huller mellem øjne, mund og hovedets kant
    const ude = flood(W, H, (i) => D[i] > 1, edges(W, H));
    const out = flood(W, H, (i) => D[i] > r2, edges(W, H)), E = distances((i) => D[i] > r2 && !out[i], W, H);
    const mask = ctx2(canvas(W, H)), mi = mask.createImageData(W, H);
    for (let i = 0; i < W * H; i++) {
      const rim = clamp(r1 - D[i] + 0.5), hole = clamp(r2 - E[i] + 0.5), m = ude[i] ? Math.max(rim, hole) : 1, o = i * 4, a = p[o + 3] / 255;
      const line_ = hole > 0.99 || !ude[i] ? 0 : clamp(D[i] - r1 + 2.6 * k, 0, 1) * 0.16, wr = lerp(255, 120, line_), wg = lerp(253, 100, line_), wb = lerp(250, 150, line_);
      p[o] = p[o] * a + wr * (1 - a); p[o + 1] = p[o + 1] * a + wg * (1 - a); p[o + 2] = p[o + 2] * a + wb * (1 - a); p[o + 3] = m * 255; mi.data[o + 3] = m * 255;
    }
    g.putImageData(im, 0, 0); mask.putImageData(mi, 0, 0);
    // Beskær til klistermærkekanten
    const cut = Math.max(0, Math.floor((gap - edge) * k)), cw = W - 2 * cut, ch = H - 2 * cut, fin = canvas(cw, ch), hole = canvas(cw, ch); ctx2(fin).drawImage(c, -cut, -cut); ctx2(hole).drawImage(mask.canvas, -cut, -cut); c.width = 0; mask.canvas.width = 0;
    const x = this.x0 + bx + cut / k, y = this.y0 + by + cut / k, fd = ctx2(fin);
    const eyes = this.s.eyes.map((e) => { const ex = (e.x - x) * k, ey = (e.y - y) * k, q = fd.getImageData(clamp(ex, 0, cw - 1), clamp(ey - 31 * e.s * k, 0, ch - 1), 1, 1).data; return { ...e, x: ex / cw - 0.5, y: ey / ch - 1, s: e.s / (ch / k), c: `rgb(${q[0]},${q[1]},${q[2]})` }; });
    return { c: fin, hole, x, y, w: cw / k, h: ch / k, eyes };
  }
  private async magic() {
    if (this.busy_ || this.alive_ || this.filling) return; this.close(); this.strokes.clear(); this.commit();
    const cut = this.cut();
    if (!cut) { sfx.boing(); this.wand.poke(8); void say('papir.hov'); return; }
    this.busy_ = true; this.told = true;
    const cx = cut.x + cut.w / 2, cy = cut.y + cut.h / 2, rx = cut.w / 2 + 40, ry = cut.h / 2 + 40;
    // Staven flyver over og kredser om tegningen
    const o = { a: -2.4, glow: 0, pop: 0 }, stick = this.add((g) => sprite(g, 'pap-stav', 190, 190, (q) => { q.rotate(0.75); clay(q, box(-7, -6, 14, 96, 7), '#8f5fdb', -6, 90, 3); clay(q, box(-7, 66, 14, 24, 7), '#fffaf0', 66, 90, 2); q.beginPath(); starPath(q, 44, 0.5); q.lineJoin = 'round'; q.lineWidth = 12; q.strokeStyle = q.fillStyle = '#ffcb3a'; q.stroke(); q.fill(); gloss(q, -11, -15, 8, 5, -0.5, 0.7); }), { x: this.wand.x, y: this.wand.y, z: 1300, scale: 0.6 });
    const halo = canvas(cut.hole.width, cut.hole.height), hg = ctx2(halo); hg.drawImage(cut.hole, 0, 0); hg.globalCompositeOperation = 'source-in'; hg.fillStyle = '#ffd23f'; hg.fillRect(0, 0, halo.width, halo.height);
    const shine = this.add((g) => { g.globalAlpha *= o.glow; const s = 1 + Math.sin(this.t * 14) * 0.006; for (const [d, a] of [[34, 0.25], [20, 0.4], [8, 0.8]]) { g.save(); g.globalAlpha *= a; g.drawImage(halo, (-cut.w / 2 - d / 2) * s, (-cut.h / 2 - d / 2) * s, (cut.w + d) * s, (cut.h + d) * s); g.restore(); } g.drawImage(cut.c, -cut.w / 2, -cut.h / 2, cut.w, cut.h); }, { x: cx, y: cy, z: 1200 });
    sfx.magic();
    await this.tween(stick, { x: cx + Math.cos(o.a) * rx, y: cy + Math.sin(o.a) * ry, scale: 1 }, 0.35, ease.inOut);
    void this.tween(o, { glow: 1 }, 0.9, ease.in);
    stick.update = () => { stick.x = cx + Math.cos(o.a) * rx; stick.y = cy + Math.sin(o.a) * ry; stick.rot = Math.sin(o.a) * 0.3; for (let i = 0; i < 3; i++) fx.emit({ x: stick.x, y: stick.y, vx: rand(80, -80), vy: rand(80, -80), g: 160, life: rand(0.9, 0.4), size: rand(18, 8), color: pick(GLIT), kind: 'star', drag: 0.2 }); };
    await this.tween(o, { a: o.a + TAU }, 0.95, ease.inOut);
    stick.update = undefined; void this.tween(stick, { y: stick.y - 200, alpha: 0, scale: 0.4 }, 0.4, ease.in).then(() => (stick.dead = true));
    // Papiret får et hul, og figuren springer ud. Et fortryd lægger tegningen tilbage
    const { paper, before } = this.s; this.remember(0, 0, paper.width, paper.height, { glit: this.s.glit, eyes: this.s.eyes }); this.s.glit = []; this.s.eyes = [];
    for (const k of [paper, before]) ctx2(k).clearRect(0, 0, k.width, k.height); this.drawn = 0; this.s.full = false;
    this.hole = { c: cut.hole, x: cut.x, y: cut.y, w: cut.w, h: cut.h }; shine.dead = true; halo.width = 0;
    const g2 = ctx2(cut.hole); g2.globalCompositeOperation = 'source-in'; g2.fillStyle = '#b98556'; g2.fillRect(0, 0, cut.hole.width, cut.hole.height);
    sfx.pop(); sfx.boing(); fx.sparkle(cx, cy, '#ffd75e', 34, 520);
    const tall = clamp(this.h * 0.44, 260, 380), k = Math.min(tall / cut.h, (this.w * 0.42) / cut.w), life: Life = { c: cut.c, w: cut.w * k, h: cut.h * k, eyes: cut.eyes };
    const veil = this.add((g) => { g.fillStyle = 'rgba(58,40,88,.5)'; g.fillRect(-9, -9, this.w + 18, this.h + 18); }, { z: 800, alpha: 0, hitW: 1, hitH: 1 }); void this.tween(veil, { alpha: 1 }, 0.5);
    const n = this.add((g, m) => living(g, life, this.t, m.rot), { x: cx, y: cy + cut.h / 2, z: 1250, scale: 1 / k, hitW: Math.max(140, life.w), hitH: Math.max(140, life.h), hitY: -life.h / 2, tag: 'levende' });
    this.alive_ = { n, life, row: [], veil }; const gy = this.h * 0.67;
    n.onDown = () => { sfx.giggle(); this.hop(n, n.x, gy); fx.hearts(n.x, n.y - life.h, 4); };
    const png = new Promise<number | undefined>((res) => cut.c.toBlob(async (b) => res(b ? await drawings.add({ png: await b.arrayBuffer(), w: cut.c.width, h: cut.c.height }) : undefined), 'image/png'));
    void say('papir.lever');
    await this.leap(n, this.w * 0.5, gy, 190, 0.7); sfx.snap(); n.poke(9); fx.puff(n.x, n.y, '#fffaf0', 8);
    this.busy_ = false;
    void this.dance();
    const key = await this.after(png);
    if (this.alive_?.n !== n) return;
    if (key !== undefined) { this.alive_.life.key = key; this.alive_.row = envRow(this, 'tegn:' + key, this.h - 14, 150, this.w - 20); }
    await this.wait(1.2); if (this.alive_?.n === n) void (key === undefined ? say('papir.bor') : say('papir.bor', 'papir.hvor'));
  }
  private leap(n: Node, x: number, y: number, up: number, dur: number) { const o = { p: 0 }, x0 = n.x, y0 = n.y, s0 = n.scale; n.update = () => { const p = o.p; n.x = lerp(x0, x, p); n.y = lerp(y0, y, p) - Math.sin(p * Math.PI) * up; n.scale = lerp(s0, 1, p); }; return this.tween(o, { p: 1 }, dur, ease.lin).then(() => { n.update = undefined; n.x = x; n.y = y; }); }
  private hop(n: Node, x: number, y: number) { n.poke(-6); void this.leap(n, x, y, 90, 0.4).then(() => { n.poke(8); sfx.tick(); }); }
  private async dance() {
    const me = this.alive_; if (!me) return; const gy = me.n.y;
    for (let i = 0; this.alive_ === me && i < 400; i++) { await this.wait(i ? rand(2.4, 1.3) : 0.6); if (this.alive_ !== me) return; if (!me.n.update) this.hop(me.n, clamp(this.w * 0.5 + rand(170, -170), 260, this.w - 200), gy); }
  }
  private dismiss() { const a = this.alive_; if (!a) return; this.alive_ = null; for (const n of [a.n, a.veil, ...a.row]) { n.enabled = false; void this.tween(n, n === a.veil ? { alpha: 0 } : { y: this.h + 320 }, 0.35, ease.in).then(() => (n.dead = true)); } }

  update(dt: number) {
    if (this.ball && (this.ball.t += dt) > 1.15) { this.ball.c.width = 0; this.ball = null; }
    // Ét lille vink om tryllestaven, når der er tegnet noget, og hånden holder pause
    this.quiet = this.strokes.size ? 0 : this.quiet + dt;
    if (!this.told && this.drawn > 900 && this.quiet > 3.5 && !this.busy_) { this.told = true; this.wand.poke(10); void say('papir.levende'); }
  }
  leave() { document.removeEventListener('visibilitychange', this.hide); this.strokes.clear(); this.commit(); this.sketch();
    // Fortrydelserne fylder meget og slippes; selve arket bliver liggende
    const s = this.s; s.full = !this.blank(); for (const u of s.undo) u.c.width = 0; s.undo = []; for (const c of grains.values()) c.width = 0; grains.clear();
  }

  drawBack(g: G) {
    super.drawBack(g);
    const { x0, y0, pw, ph } = this, mx = x0 + pw / 2, my = y0 + ph / 2;
    g.save(); g.translate(0, -this.slide * (this.h + 40));
    g.save(); g.translate(mx, my); sprite(g, 'pap-ark', pw + 80, ph + 80, (q) => {
      q.save(); q.rotate(-0.012); q.shadowColor = 'rgba(80,48,24,.25)'; q.shadowBlur = 26 * quality * 0.5; q.shadowOffsetY = 10; fill(q, box(-pw / 2 + 5, -ph / 2 + 5, pw - 6, ph - 4, 6), '#f3eadb'); q.restore();
      q.shadowColor = 'rgba(80,48,24,.22)'; q.shadowBlur = 16 * quality * 0.5; q.shadowOffsetY = 5; fill(q, box(-pw / 2, -ph / 2, pw, ph, 6), '#fffdf8'); q.shadowColor = 'transparent';
      const gr = q.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(214,190,150,.12)'); q.fillStyle = gr; q.fill(box(-pw / 2, -ph / 2, pw, ph, 6));
    }); g.restore();
    if (this.hole) { const o = this.hole; g.drawImage(o.c, o.x, o.y, o.w, o.h); g.save(); g.globalAlpha = 0.35; g.drawImage(o.c, o.x + 3, o.y + 6, o.w, o.h); g.restore(); }
    g.drawImage(this.s.paper, x0, y0, pw, ph);
    for (const [i, p] of this.s.glit.entries()) { const a = Math.sin(this.t * 2.6 + i * 2.17); if (a < 0.45) continue; const k = (a - 0.45) * 1.8; g.save(); g.translate(p.x, p.y); g.scale(k, k); g.fillStyle = p.c === '#ffffff' ? '#fff6c9' : p.c; g.beginPath(); starPath(g, p.r, 0.28, 4); g.fill(); g.restore(); }
    // Tape, der holder papiret
    for (const [x, y, r, c] of [[x0 + 6, y0 + 8, -0.75, 'rgba(255,203,58,.75)'], [x0 + pw - 6, y0 + 8, 0.75, 'rgba(255,143,186,.75)']] as const) { g.save(); g.translate(x, y); g.rotate(r); fill(g, box(-38, -14, 76, 28, 3), c); g.restore(); }
    g.restore();
    if (this.ball) this.crumple(g, this.ball.c, this.ball.t);
    g.save(); g.translate(this.w / 2, this.h / 2); sprite(g, 'pap-bakker', this.w, this.h, (q) => {
      const X = this.w / 2, Y = this.h / 2, wood = '#e9b67c'; q.save(); q.shadowColor = 'rgba(80,48,24,.28)'; q.shadowBlur = 14; q.shadowOffsetY = 6; fill(q, box(X - 234, -Y + 10, 226, this.h - 20, 40), wood); fill(q, box(-X + 10, Y - 122, this.w - 254, 114, 38), wood); q.restore();
      clay(q, box(X - 234, -Y + 10, 226, this.h - 20, 40), wood, -Y + 10, Y - 10, 8); clay(q, box(-X + 10, Y - 122, this.w - 254, 114, 38), wood, Y - 122, Y - 8, 7);
      fill(q, box(X - 222, -Y + 22, 202, this.h - 44, 32), 'rgba(140,84,40,.16)'); const s = (this.w - 262) / 8; fill(q, box(-X + 22, Y - 110, s * 5 - 6, 90, 28), 'rgba(140,84,40,.16)'); fill(q, box(-X + 22 + s * 5, Y - 110, s * 3 - 10, 90, 28), 'rgba(140,84,40,.16)');
    }); g.restore();
  }
  /** Det gamle ark krølles til en kugle og kastes væk. */
  private crumple(g: G, c: HTMLCanvasElement, t: number) {
    const p = ease.inOut(clamp(t / 0.45)), f = clamp((t - 0.42) / 0.7), { pw, ph } = this, N = 18, pts: [number, number][] = [];
    for (let i = 0; i < N; i++) { const a = (i / N) * TAU, cx = Math.cos(a), cy = Math.sin(a), k = 1 / Math.max(Math.abs(cx) / (pw / 2), Math.abs(cy) / (ph / 2)), r = 66 + ((i * 37) % 23) - 8, late = clamp(p * 1.35 - ((i * 7) % 5) * 0.07); pts.push([cx * lerp(k, r, late), cy * lerp(k, r, late)]); }
    g.save(); g.translate(this.x0 + pw / 2 + f * this.w * 0.62, this.y0 + ph / 2 - Math.sin(f * Math.PI * 0.8) * 330 + f * f * 520); g.rotate(f * 7 + p * 0.3);
    const poly = path((q) => { pts.forEach(([x, y]) => q.lineTo(x, y)); q.closePath(); }), k = lerp(1, 0.36, p);
    g.save(); g.clip(poly); fill(g, poly, '#fffdf8'); g.drawImage(c, (-pw / 2) * k, (-ph / 2) * k, pw * k, ph * k);
    pts.forEach(([x, y], i) => { const [x2, y2] = pts[(i + 1) % N], m = i % 2 ? 0.25 : -0.15; fill(g, path((q) => { q.moveTo(x * m, y2 * m); q.lineTo(x * 1.02, y * 1.02); q.lineTo(x2 * 1.02, y2 * 1.02); q.closePath(); }), i % 3 === 0 ? `rgba(255,255,255,${0.5 * p})` : `rgba(96,80,120,${(0.08 + (i % 4) * 0.05) * p})`); });
    g.restore(); g.restore();
  }
}
/** Regnbuens farver i blød overgang (h = 0–360, i 84 trin, så kridtets mønstre kan genbruges). */
const hue = (h: number) => { const v = (((Math.round(h / 4.2857) % 84) + 84) % 84) / 12, i = Math.floor(v); return mix(RAINBOW[i], RAINBOW[(i + 1) % 7], v - i); };

/** En tegning, der er blevet levende: den svajer blødt i strimler, og stempel-øjne blinker. Origo ved fødderne. */
function living(g: G, l: Life, t: number, lean: number) {
  shadow(g, 0, 2, Math.max(50, l.w * 0.42), 0.3);
  const n = 64, H = l.c.height / n, h = l.h / n, sway = (v: number) => (Math.sin(t * 5 + v * 1.8) * 0.045 + Math.sin(t * 10) * 0.012 + lean * 0.2) * (1 - v) * l.h, up = Math.abs(Math.sin(t * 5)) * 0.03;
  g.save(); g.scale(1 - up * 0.5, 1 + up);
  for (let i = 0; i < n; i++) { const v = (i + 0.5) / n; g.drawImage(l.c, 0, i * H, l.c.width, Math.min(H + 1, l.c.height - i * H), -l.w / 2 + sway(v), -l.h + i * h, l.w, h + 0.7); }
  const p = (t % 3.1) / 0.2; if (p < 1) for (const e of l.eyes) { const y = l.h * e.y, s = e.s * l.h, q = Math.sin(p * Math.PI); g.save(); g.translate(l.w * e.x + sway(1 + e.y), y); g.scale(s, s); for (const k of [-1, 1]) { g.save(); g.clip(oval(k * 23, 0, 22.5, 26.5)); fill(g, box(k * 23 - 24, -28, 48, 56 * q, 0), e.c); g.restore(); if (q > 0.6) line(g, INK, 5, (c) => { c.moveTo(k * 23 - 15, 12); c.quadraticCurveTo(k * 23, 20, k * 23 + 15, 12); }); } g.restore(); }
  g.restore();
}
