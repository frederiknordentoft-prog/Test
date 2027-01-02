import { clamp, dist, ease, lerp, type Ease } from './util';
import { sfx } from './audio';

export type G = CanvasRenderingContext2D;

/** Alt på skærmen er en Node. Ingen hierarki: scenerne er små nok til en flad liste. */
export class Node {
  x = 0; y = 0; scale = 1; rot = 0; alpha = 1; z = 0;
  /** Squash (>0 = bred og lav). Fjedrer selv tilbage til 0. */
  squash = 0; private squashV = 0;
  /** Trykfelt i designenheder, centreret om (0, hitY). */
  hitW = 0; hitH = 0; hitY = 0;
  enabled = true; dead = false;
  /** Kulisse, der kan trykkes på: må aldrig tage et tryk fra spillets egne ting. */
  bag = false;
  tag = '';
  onDown?: () => void;
  /** Først når fingeren slippes – til navigation. */
  onTap?: () => void;
  drag?: DragSpec;
  update?: (dt: number) => void;
  constructor(public draw: (g: G, n: Node) => void, init: Partial<Node> = {}) { Object.assign(this, init); }
  hits(x: number, y: number, pad = 0) {
    return this.hitW > 0 && Math.abs(x - this.x) < this.hitW / 2 * this.scale + pad && Math.abs(y - this.y - this.hitY * this.scale) < this.hitH / 2 * this.scale + pad;
  }
  poke(v = 7) { this.squashV += v; }
  step(dt: number) {
    // Små skridt, ellers bliver fjederen ustabil ved lav billedhastighed og i hurtige tests
    for (let left = dt; left > 0; left -= 1 / 60) {
      const d = Math.min(left, 1 / 60);
      this.squashV += (-this.squash * 320 - this.squashV * 14) * d;
      this.squash = clamp(this.squash + this.squashV * d, -0.45, 0.45);
    }
    this.update?.(dt);
  }
}

export interface Target {
  x: number; y: number; r: number;
  node?: Node;
  /** Er noget på vej hertil? (monstre åbner munden) */
  near?: boolean;
  open?: () => boolean;
}
export interface DragSpec {
  home: { x: number; y: number; scale?: number };
  targets: () => Target[];
  accepts: (t: Target) => boolean;
  onPick?: () => void;
  onAccept: (t: Target) => void;
  onReject?: (t: Target) => void;
}

interface Drag { node: Node; px: number; py: number; ox: number; oy: number; sx: number; sy: number; t: number; far: boolean; near?: Target; /** Trykket på før. */ again: boolean; idle: number }
interface Tween { target: any; from: Record<string, number>; to: Record<string, number>; t: number; dur: number; delay: number; ease: Ease; done?: () => void }

export class Scene {
  name = '';
  /** Vandret kamera til scener, der er bredere end skærmen. Alle koordinater er verdenskoordinater. */
  camX = 0;
  nodes: Node[] = [];
  t = 0;
  alive = true;
  /** Scenen viser en anden dag end i dag og skal bygges om, når appen tages frem igen. */
  get foraeldet() { return false; }
  /** Kaldes, før scenen bygges om efter en fejl, så barnet ikke mister det, hun har nået. */
  bevar() {}
  /** Sekunder siden sidste berøring – styrer hjælpen. */
  idle = 0;
  /** Seneste finger, som øjne følger. */
  finger: { x: number; y: number; t: number } | null = null;
  drags = new Map<number, Drag>();
  private presses = new Map<number, Node>();
  protected tweens: Tween[] = [];
  protected selected: Node | null = null;
  /** Et tryk mere på en valgt ting sender den til målet, når der kun er ét (spillene). */
  tapTwice = false;
  private floating = new Map<Node, number>();
  constructor(public w: number, public h: number) {}

  enter() {}
  leave() {}
  update(_dt: number) {}
  drawBack(_g: G) {}
  drawFront(_g: G) {}
  /** Rå berøring, fx til tegning. Returnér true, hvis den er brugt. */
  rawDown(_id: number, _x: number, _y: number) { return false; }
  rawMove(_id: number, _x: number, _y: number) {}
  rawUp(_id: number) {}

  add(draw: (g: G, n: Node) => void, init: Partial<Node> = {}) {
    const n = new Node(draw, init);
    this.nodes.push(n);
    return n;
  }

  /** Løfter resolver aldrig, når scenen er forladt. Så stopper al spillogik af sig selv. */
  tween<T extends object>(target: T, to: Partial<Record<keyof T, number>>, dur: number, e: Ease = ease.out, delay = 0): Promise<void> {
    const keys = Object.keys(to);
    this.tweens = this.tweens.filter((w) => {
      if (w.target !== target) return true;
      for (const k of keys) delete w.to[k];
      return Object.keys(w.to).length > 0 || !!w.done;
    });
    return new Promise((done) => this.tweens.push({ target, from: {}, to: { ...to } as Record<string, number>, t: 0, dur, delay, ease: e, done }));
  }
  wait(s: number): Promise<void> { return this.tween({}, {}, 0.0001, ease.lin, s); }
  /** Vent på et ydre løfte (fx tale), men dø stille med scenen. */
  after<T>(p: Promise<T>): Promise<T> { return new Promise((res) => p.then((v) => this.alive && res(v))); }

  step(dt: number) {
    this.t += dt; this.idle += dt;
    for (const w of [...this.tweens]) {
      if (w.delay > 0) { w.delay -= dt; if (w.delay > 0) continue; }
      if (w.t === 0) for (const k in w.to) w.from[k] = w.target[k];
      w.t += dt;
      const p = clamp(w.t / w.dur), v = w.ease(p);
      for (const k in w.to) w.target[k] = lerp(w.from[k], w.to[k], p >= 1 ? 1 : v);
      if (p >= 1) { this.tweens.splice(this.tweens.indexOf(w), 1); w.done?.(); }
    }
    for (const n of this.nodes) n.step(dt);
    this.stepDrags(dt);
    this.update(dt);
    if (this.nodes.some((n) => n.dead)) this.nodes = this.nodes.filter((n) => !n.dead);
    this.nodes.sort((a, b) => a.z - b.z);
  }

  render(g: G) {
    g.save(); g.translate(-this.camX, 0);
    this.drawBack(g);
    for (const n of this.nodes) {
      if (n.alpha <= 0.001 || n.scale === 0 || (this.camX && (n.x < this.camX - 320 || n.x > this.camX + this.w + 320))) continue;
      g.save();
      g.globalAlpha *= n.alpha;
      g.translate(n.x, n.y);
      g.rotate(n.rot);
      g.scale(n.scale * (1 + n.squash), n.scale * (1 - n.squash));
      n.draw(g, n);
      g.restore();
    }
    this.drawFront(g);
    g.restore();
  }

  // ---- Fingre ----
  private at(x: number, y: number, pad: number, bag = false) {
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const n = this.nodes[i];
      if (n.enabled && !n.dead && n.bag === bag && (n.onDown || n.onTap || n.drag) && n.hits(x, y, pad)) return n;
    }
  }
  /** En opgave kan være slut, mens en ting holdes, falder eller er valgt. Så har den ikke længere noget sted at være på vej hen. */
  private slipLoese() {
    for (const [id, d] of [...this.drags]) if (!d.node.drag || d.node.dead) { this.drags.delete(id); d.node.z -= 1000; if (d.near) d.near.near = false; }
    for (const n of [...this.floating.keys()]) if (!n.drag || n.dead) this.floating.delete(n);
    if (this.selected && (!this.selected.drag || this.selected.dead)) this.selected = null;
  }
  down(id: number, x: number, y: number) {
    this.slipLoese();
    const idle = this.idle; this.idle = 0; this.finger = { x, y, t: this.t };
    // Præcist først, derefter med 22 pt slør: små fingre rammer ved siden af.
    const n = this.at(x, y, 0) ?? this.at(x, y, 22) ?? this.at(x, y, 0, true) ?? this.at(x, y, 14, true);
    if (this.selected && !(n?.drag)) {
      const s = this.selected, tg = this.closest(s, x, y, 40);
      if (tg) { this.selected = null; this.resolve(s, tg, 0.35); return; }
    }
    if (!n) { this.rawDown(id, x, y); return; }
    if (n.drag) {
      for (const d of this.drags.values()) if (d.node === n) return;
      const again = this.selected === n; this.floating.delete(n); this.selected = null;
      this.tweens = this.tweens.filter((w) => w.target !== n);
      this.drags.set(id, { node: n, px: x, py: y, ox: n.x - x, oy: n.y - y, sx: x, sy: y, t: 0, far: false, again, idle });
      n.z += 1000; n.poke(-2.5);
      sfx.pick(); n.drag.onPick?.();
      return;
    }
    n.poke(6);
    n.onDown?.();
    if (n.onTap) this.presses.set(id, n);
  }
  move(id: number, x: number, y: number) {
    this.idle = 0; this.finger = { x, y, t: this.t };
    const d = this.drags.get(id);
    if (d) { d.px = x; d.py = y; if (dist(x, y, d.sx, d.sy) > 16) d.far = true; return; }
    this.rawMove(id, x, y);
  }
  up(id: number, x: number, y: number, cancelled = false) {
    this.idle = 0; this.slipLoese();
    this.rawUp(id);
    const p = this.presses.get(id);
    if (p) { this.presses.delete(id); if (!cancelled && p.enabled && !p.dead && p.hits(x, y, 60)) p.onTap?.(); }
    const d = this.drags.get(id);
    if (!d) return;
    this.drags.delete(id);
    const n = d.node;
    n.z -= 1000;
    if (d.near) d.near.near = false;
    if (n.dead) return; // opgaven blev løst af en anden finger imens
    const tg = d.far ? this.closest(n, x, y) ?? this.closest(n, n.x, n.y) : undefined;
    if (tg) this.resolve(n, tg);
    else if (!d.far) { // et tryk = valgt; et tryk mere på det samme = "den der!", og den flyver selv derhen
      const open = d.again && this.tapTwice && !cancelled ? n.drag!.targets().filter((t) => !t.open || t.open()) : [];
      if (open.length === 1) return this.resolve(n, open[0], 0.4);
      this.idle = d.idle + d.t; this.selected = n; n.poke(8); this.sendHome(n);
    }
    else this.floating.set(n, 1.6);                                            // tabt: vent på fingeren
  }

  /** Holdes noden nede lige nu? */
  held(n: Node) { for (const p of this.presses.values()) if (p === n) return true; return false; }
  closest(n: Node, x: number, y: number, extra = 0): Target | undefined {
    let best: Target | undefined, bd = Infinity;
    for (const t of n.drag?.targets() ?? []) {
      if (t.open && !t.open()) continue;
      const d = dist(x, y, t.x, t.y);
      if (d < t.r + extra && d < bd) { bd = d; best = t; }
    }
    return best;
  }
  protected resolve(n: Node, t: Target, fly = 0) {
    const s = n.drag; if (!s) return;
    if (!s.accepts(t)) { s.onReject?.(t); this.sendHome(n, 0.55); return; }
    n.enabled = false;
    // En anden finger kan nå at svare, mens tingen flyver: passer den ikke længere, vender den om
    if (fly) this.tween(n, { x: t.x, y: t.y }, fly, ease.inOut).then(() => { if (n.dead) return; if ((t.open && !t.open()) || !s.targets().some((o) => o.x === t.x && o.y === t.y) || !s.accepts(t)) { n.enabled = true; this.sendHome(n); } else s.onAccept(t); });
    else s.onAccept(t);
  }
  sendHome(n: Node, dur = 0.45) {
    this.floating.delete(n); const h = n.drag?.home; if (!h) return Promise.resolve();
    return this.tween(n, { x: h.x, y: h.y, rot: 0, scale: h.scale ?? 1 }, dur, ease.back);
  }
  private stepDrags(dt: number) {
    this.slipLoese();
    for (const d of this.drags.values()) {
      const n = d.node; d.t += dt;
      const full = (n.drag!.home.scale ?? 1);
      n.scale = lerp(n.scale, Math.max(1, full) * 1.12, 1 - Math.exp(-14 * dt));
      // Tingen løftes lidt over fingeren, så barnet kan se den.
      let tx = d.px + d.ox * Math.exp(-6 * d.t), ty = d.py - 34 + (d.oy + 34) * Math.exp(-6 * d.t);
      const near = d.far ? this.closest(n, d.px, d.py) ?? this.closest(n, tx, ty) : undefined;
      if (near !== d.near) {
        if (d.near) d.near.near = false;
        if (near) { near.near = true; near.node?.poke(3); sfx.tick(); }
        d.near = near;
      }
      if (near) { tx = lerp(tx, near.x, 0.35); ty = lerp(ty, near.y, 0.35); }
      const k = 1 - Math.exp(-26 * dt), vx = (tx - n.x) * k;
      n.x += vx; n.y += (ty - n.y) * k;
      n.rot = lerp(n.rot, clamp(vx * 0.012, -0.3, 0.3), 1 - Math.exp(-10 * dt));
    }
    for (const [n, left] of this.floating) {
      n.y += Math.sin(this.t * 6) * 12 * dt;
      if (left - dt <= 0) this.sendHome(n); else this.floating.set(n, left - dt);
    }
    if (this.selected?.enabled) {
      this.selected.rot = Math.sin(this.t * 9) * 0.08;
      if (Math.floor(this.t / 0.9) !== Math.floor((this.t - dt) / 0.9)) for (const t of this.selected.drag!.targets()) if (!t.open || t.open()) t.node?.poke(2.5); // herhen!
    }
    else this.selected = null;
  }
}
