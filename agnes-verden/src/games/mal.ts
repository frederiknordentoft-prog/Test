import { Game } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx, starPath, heartPath } from '../engine/particles';
import { PAL, box, circle, clay, fill, sprite, quality } from '../art/kit';
import { PAGES, type Page } from '../art/pages';
import { animal, type Animal } from '../art/critters';
import { flower } from '../art/things';
import { bell, say, sfx, type Line } from '../engine/audio';
import { clamp, dark, dist, ease, light, pick } from '../engine/util';
import { addDrawing, save, store } from '../store';
import { last } from '../scenes/hub';

const CRAYONS: [string, string][] = [['red', PAL.red], ['orange', PAL.orange], ['yellow', PAL.yellow], ['green', PAL.green], ['blue', PAL.blue], ['purple', PAL.purple], ['pink', PAL.pink], ['brown', PAL.brown]];
type Tool = 'pen' | 'rainbow' | 'stamp' | 'eraser';
interface Stroke { x: number; y: number; mx: number; my: number; part: number; moved: boolean; len: number; hue: number; sx: number; sy: number }

/** Tegn og mal. Stregen bliver inden for det område, den starter i, så alle kan male "pænt". Et tryk fylder hele området. */
export class Mal extends Game {
  id = 'mal' as const;
  rounds = 0;
  private paper!: HTMLCanvasElement; private pg!: G;
  private x0 = 0; private y0 = 0; private pw = 0; private ph = 0; private pq = 2;
  private tool: Tool = 'pen'; private color: string = PAL.red;
  private page: Page | null = null;
  private strokes = new Map<number, Stroke>();
  private amount = 0;
  private menu: Node[] = [];
  private stampAt = 0;
  private tray: { n: Node; key: string; lift: number }[] = [];
  private scaleP = 1;

  setup() {
    this.agnesNode.y = this.h - 18; this.agnesNode.x = 88; this.agnesNode.scale = 0.62;
    this.x0 = 176; this.y0 = 40; this.pw = this.w - 176 - 268; this.ph = this.h - 80; this.pq = Math.min(2, quality);
    this.paper = document.createElement('canvas'); this.paper.width = Math.round(this.pw * this.pq); this.paper.height = Math.round(this.ph * this.pq);
    this.pg = this.paper.getContext('2d')!;
    this.scaleP = Math.min(this.pw / 720, this.ph / 580);
    this.clear();
    this.button('pages', PAL.blue, 72, 200, () => this.openMenu());
    this.button('new', PAL.green, 72, 328, () => void this.fresh(this.page));
    // Bakke: 2 × 6 store farver og værktøjer
    const items: [string, string][] = [...CRAYONS, ['rainbow', ''], ['stamp', ''], ['eraser', '']], cx = this.w - 134, step = (this.h - 60) / 6;
    items.forEach(([k, c], i) => {
      const it = { n: null! as Node, key: k, lift: 0 };
      it.n = this.add((g) => this.drawTool(g, k, c, it.lift), { x: cx + (i % 2 ? 60 : -60), y: 30 + step * (Math.floor(i / 2) + 0.5), z: 20, hitW: 118, hitH: step, tag: 'tool:' + k });
      if (i === items.length - 1) it.n.x = cx;
      it.n.update = (dt) => { it.lift += ((this.active(k, c) ? 1 : 0) - it.lift) * (1 - Math.exp(-14 * dt)); };
      it.n.onDown = () => { sfx.count(1 + (i % 5)); it.n.poke(4); if (k === 'rainbow' || k === 'stamp' || k === 'eraser') this.tool = k; else { this.tool = 'pen'; this.color = c; } void say(`paint.${k}` as Line); };
      this.tray.push(it);
    });
  }
  private active(k: string, c: string) { return this.tool === 'pen' ? c === this.color : this.tool === k; }
  private drawTool(g: G, k: string, c: string, on: number) {
    g.scale(1 + on * 0.13, 1 + on * 0.13);
    if (on > 0.02) { g.save(); g.globalAlpha *= on; fill(g, circle(0, 0, 57), '#fffaf0'); g.restore(); }
    sprite(g, 'tool' + k, 130, 130, (q) => {
      if (c) { clay(q, circle(0, 0, 45), c, -45, 45, 8); q.fillStyle = 'rgba(255,255,255,.5)'; q.beginPath(); q.ellipse(-15, -21, 13, 7, -0.6, 0, 7); q.fill(); }
      else if (k === 'rainbow') { CRAYONS.slice(0, 7).forEach(([, col], i) => fill(q, circle(0, 0, 46 - i * 6.4), col)); }
      else if (k === 'stamp') { clay(q, circle(0, 0, 45), '#fff6e6', -45, 45, 7); q.beginPath(); starPath(q, 29); q.fillStyle = PAL.yellow; q.fill(); q.save(); q.translate(18, 17); q.beginPath(); heartPath(q, 15); q.fillStyle = PAL.pink; q.fill(); q.restore(); }
      else { q.rotate(-0.5); clay(q, box(-42, -25, 84, 50, 13), '#ff9db8', -25, 25, 6); fill(q, box(-4, -25, 46, 50, [0, 13, 13, 0]), '#7fb5f2'); }
    }, 1.13);
  }
  async round() {}
  async run() { await this.wait(0.4); await this.ask('mal.intro'); }

  // ---- Papir ----
  private clear() { const p = this.pg; p.setTransform(1, 0, 0, 1, 0, 0); p.fillStyle = '#fffdf8'; p.fillRect(0, 0, this.paper.width, this.paper.height); }
  private async fresh(page: Page | null) {
    void this.keep(); // kopien tages straks; selve gemningen må ikke blokere næste streg
    this.page = page; this.clear(); this.amount = 0; sfx.whoosh(); this.slide = 1; void this.tween(this as { slide: number }, { slide: 0 }, 0.45, ease.out);
    void this.ask(page ? 'mal.color' : 'mal.new');
  }
  slide = 0;
  private openMenu() {
    if (this.menu.length) return this.closeMenu();
    const all: (Page | null)[] = [null, ...PAGES], cols = 4, W = Math.min(236, this.pw / cols), mid = this.x0 + this.pw / 2;
    const bg = this.add((g) => { clay(g, box(-this.pw / 2 + 6, -285, this.pw - 12, 570, 36), '#ffe9c7', -285, 285, 8); }, { x: mid, y: this.h / 2, z: 600, hitW: this.pw, hitH: 570 }); bg.onDown = () => {};
    this.menu = [bg, ...all.map((p, i) => {
      const n = this.add((g) => sprite(g, 'pg' + (p?.id ?? 'blank'), 220, 230, (q) => {
        const w = W - 26; clay(q, box(-w / 2, -105, w, 210, 16), '#fffdf8', -105, 105, 5);
        if (p) { q.save(); q.beginPath(); q.rect(-w / 2 + 6, -98, w - 12, 196); q.clip(); q.scale(0.245, 0.245); this.ink(q, p, 11); q.restore(); }
        else { q.lineCap = 'round'; q.lineWidth = 15; CRAYONS.slice(0, 5).forEach(([, c], k) => { q.strokeStyle = c; q.beginPath(); q.moveTo(-46, -46 + k * 23); q.bezierCurveTo(-15, -74 + k * 23, 15, -18 + k * 23, 46, -46 + k * 23); q.stroke(); }); }
      }), { x: mid + ((i % cols) - (cols - 1) / 2) * W * 0.97 + (i >= cols ? W / 2 : 0), y: this.h / 2 + (i < cols ? -132 : 132), z: 610, hitW: W - 14, hitH: 228, tag: 'page:' + (p?.id ?? 'blank') });
      n.onDown = () => sfx.tap(); n.onTap = () => { this.closeMenu(); void this.fresh(p); };
      return n;
    })];
    for (const n of this.menu) { n.scale = 0; void this.tween(n, { scale: 1 }, 0.35, ease.back); }
  }
  private closeMenu() { for (const n of this.menu) { n.enabled = false; void this.tween(n, { scale: 0 }, 0.2, ease.in).then(() => (n.dead = true)); } this.menu = []; }
  private ink(g: G, p: Page, w: number) { g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#4a3f5c'; g.lineWidth = w; p.parts.forEach((q, i) => { g.save(); this.clipAbove(g, p, i); g.stroke(q); g.restore(); }); g.lineWidth = w * 0.8; for (const q of p.ink) g.stroke(q); }
  /** Klip alt væk, der ligger over område i. */
  private clipAbove(g: G, p: Page, i: number) { for (let j = i + 1; j < p.parts.length; j++) { const o = new Path2D(); o.rect(-2000, -2000, 4000, 4000); o.addPath(p.parts[j]); g.clip(o, 'evenodd'); } }

  private local(x: number, y: number) { return { x: (x - this.x0 - this.pw / 2) / this.scaleP, y: (y - this.y0 - this.ph / 2) / this.scaleP }; }
  private partAt(x: number, y: number) {
    if (!this.page) return -1; const p = this.local(x, y), g = this.pg; g.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = this.page.parts.length - 1; i >= 0; i--) if (g.isPointInPath(this.page.parts[i], p.x, p.y)) return i;
    return -1;
  }
  private on(part: number, f: (g: G) => void) {
    const g = this.pg; g.save(); g.setTransform(this.pq, 0, 0, this.pq, 0, 0);
    if (this.page) { g.translate(this.pw / 2, this.ph / 2); g.scale(this.scaleP, this.scaleP); if (part >= 0) g.clip(this.page.parts[part]); this.clipAbove(g, this.page, part); g.scale(1 / this.scaleP, 1 / this.scaleP); g.translate(-this.pw / 2, -this.ph / 2); }
    g.translate(-this.x0, -this.y0); f(g); g.restore();
  }
  private inside(x: number, y: number, m = 0) { return x > this.x0 - m && x < this.x0 + this.pw + m && y > this.y0 - m && y < this.y0 + this.ph + m; }

  rawDown(id: number, x: number, y: number) {
    if (this.menu.length) { this.closeMenu(); return true; }
    if (!this.inside(x, y, 14)) return false;
    const s: Stroke = { x, y, mx: x, my: y, sx: x, sy: y, part: this.partAt(x, y), moved: false, len: 0, hue: Math.random() * 360 };
    this.strokes.set(id, s);
    if (this.tool === 'stamp') this.stamp(x, y);
    else if (!this.page || this.tool === 'eraser') this.dab(s, x, y);
    return true;
  }
  rawMove(id: number, x: number, y: number) {
    const s = this.strokes.get(id); if (!s) return;
    const d = dist(x, y, s.x, s.y); if (d < 1.5) return;
    if (!s.moved && dist(x, y, s.sx, s.sy) > 12) s.moved = true;
    if (this.tool === 'stamp') { s.len += d; s.x = x; s.y = y; if (s.len > 95) { s.len = 0; this.stamp(x, y); } return; }
    if (this.page && this.tool !== 'eraser' && !s.moved) return;
    const mx = (s.x + x) / 2, my = (s.y + y) / 2; s.len += d; this.amount += d;
    this.on(s.part, (g) => { g.lineCap = g.lineJoin = 'round'; g.lineWidth = this.tool === 'eraser' ? 64 : 30; g.strokeStyle = this.ink2(s); g.beginPath(); g.moveTo(s.mx, s.my); g.quadraticCurveTo(s.x, s.y, mx, my); g.stroke(); });
    if (Math.floor(s.len / 130) !== Math.floor((s.len - d) / 130) && this.tool !== 'eraser') bell(523 * 2 ** ([0, 2, 4, 7, 9][Math.floor(clamp((y - this.y0) / this.ph) * 4.99)] / 12), 0.1, 0, 0.4);
    s.x = x; s.y = y; s.mx = mx; s.my = my;
  }
  rawUp(id: number) {
    const s = this.strokes.get(id); if (!s) return; this.strokes.delete(id);
    if (s.moved || this.tool === 'stamp' || this.tool === 'eraser' || !this.page) return;
    void this.flood(s);
  }
  private ink2(s: Stroke) { return this.tool === 'eraser' ? '#fffdf8' : this.tool === 'rainbow' ? `hsl(${(s.hue + s.len * 0.55) % 360} 88% 63%)` : this.color; }
  private dab(s: Stroke, x: number, y: number) { this.amount += 20; this.on(s.part, (g) => { g.fillStyle = this.ink2(s); g.beginPath(); g.arc(x, y, this.tool === 'eraser' ? 32 : 15, 0, 7); g.fill(); }); }
  /** Farven breder sig fra fingeren og fylder området. */
  private async flood(s: Stroke) {
    this.amount += 400; const c = this.ink2(s), o = { r: 10 }; sfx.gulp(); fx.sparkle(s.sx, s.sy, this.tool === 'rainbow' ? '#ffd75e' : light(this.color, 0.2), 8, 200);
    const page = this.page, tool = this.tool, tick = this.add(() => { if (this.page === page) this.on(s.part, (g) => { if (tool === 'rainbow') { const gr = g.createLinearGradient(this.x0, this.y0 + 100, this.x0 + this.pw, this.y0 + this.ph - 100); CRAYONS.slice(0, 7).forEach(([, q], i) => gr.addColorStop(i / 6, q)); g.fillStyle = gr; } else g.fillStyle = c; g.beginPath(); g.arc(s.sx, s.sy, o.r, 0, 7); g.fill(); }); });
    await this.tween(o, { r: 1150 }, 0.75, ease.in); await this.wait(0.05); tick.dead = true; sfx.count(pick([1, 2, 3, 4, 5]));
  }
  private stamp(x: number, y: number) {
    const k = this.stampAt++ % 6; this.amount += 200; sfx.snap(); sfx.count(1 + (k % 5)); fx.sparkle(x, y, '#ffd75e', 6, 150);
    this.on(-1 as number, (g) => { g.restore(); g.save(); g.setTransform(this.pq, 0, 0, this.pq, -this.x0 * this.pq, -this.y0 * this.pq); g.translate(x, y); g.rotate((Math.random() - 0.5) * 0.5);
      if (k === 0 || k === 3) { const c = k ? this.color : PAL.yellow; g.beginPath(); starPath(g, 46, 0.52); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = g.fillStyle = c; g.stroke(); g.fill(); }
      else if (k === 1) { g.beginPath(); heartPath(g, 42); g.fillStyle = PAL.pink; g.fill(); }
      else if (k === 4) { g.translate(0, 52); flower(g, 0, PAL.purple, 2.1); }
      else { g.scale(0.62, 0.62); g.translate(0, 95); animal(g, (k === 2 ? ['kat', 'gris', 'and'] : ['hund', 'fro', 'ko'])[Math.floor(this.stampAt / 6) % 3] as Animal, { t: 1, open: 0.5 }); } });
  }

  drawBack(g: G) {
    super.drawBack(g);
    g.save(); g.translate(0, -this.slide * this.h);
    sprite2(g, this.x0 + this.pw / 2, this.y0 + this.ph / 2, () => sprite(g, 'sheet', this.pw + 60, this.ph + 60, (q) => { q.shadowColor = 'rgba(94,58,30,.32)'; q.shadowBlur = 22; q.shadowOffsetY = 9; fill(q, box(-this.pw / 2, -this.ph / 2, this.pw, this.ph, 10), '#fffdf8'); }));
    g.drawImage(this.paper, this.x0, this.y0, this.pw, this.ph);
    if (this.page) { const p = this.page; sprite2(g, this.x0 + this.pw / 2, this.y0 + this.ph / 2, () => sprite(g, 'ink' + p.id, this.pw, this.ph, (q) => { q.beginPath(); q.rect(-this.pw / 2, -this.ph / 2, this.pw, this.ph); q.clip(); q.scale(this.scaleP, this.scaleP); this.ink(q, p, 8); })); }
    g.restore();
    sprite2(g, this.w - 134, this.h / 2, () => sprite(g, 'tray', 256, this.h, (q) => clay(q, box(-122, -this.h / 2 + 20, 244, this.h - 40, 40), dark('#e8b27a', 0.02), -this.h / 2 + 20, this.h / 2 - 20, 9)));
  }

  private saving: Promise<void> | null = null;
  private async keep() {
    if (this.amount < 250) return;
    if (!store.plays.mal || !this.rewarded) { this.rewarded = true; store.flowers++; last.bloom = true; save(); }
    this.amount = 0;
    const c = document.createElement('canvas'); c.width = 1080; c.height = Math.round((1080 * this.ph) / this.pw); const g = c.getContext('2d')!;
    g.drawImage(this.paper, 0, 0, c.width, c.height);
    if (this.page) { const s = c.width / this.pw; g.translate(c.width / 2, c.height / 2); g.scale(s * this.scaleP, s * this.scaleP); this.ink(g, this.page, 8); }
    await new Promise<void>((r) => c.toBlob(async (b) => { if (b) await addDrawing(await b.arrayBuffer()); r(); }, 'image/jpeg', 0.86));
  }
  private rewarded = false;
  exit() {
    if (this.saving) return;
    if (this.amount < 250) return super.exit();
    this.agnes.react('cheer', 2); fx.hearts(this.agnesNode.x, this.agnesNode.y - 200, 6); sfx.yes();
    const said = this.after(say('mal.nice')); this.saving = this.keep();
    // Tegningen skal nå at blive gemt, før verdenen hænger den på staffeliet
    void Promise.all([this.saving, said]).then(() => super.exit());
  }
  leave() { void this.keep(); }
}
function sprite2(g: G, x: number, y: number, f: () => void) { g.save(); g.translate(x, y); f(); g.restore(); }
