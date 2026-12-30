import { Scene, type G, type Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { bell, hiss, say, sfx, speaking, tone, type Line } from '../engine/audio';
import { TAU, clamp, ease, lerp, pick, rand, sample, shuffle, type Ease } from '../engine/util';
import { PAL, shadow, sprite } from '../art/kit';
import { Stamp, button, landmark, sprite2, type Icon } from '../art/places';
import { Dryp } from '../art/dryp';
import { FIGS, FINDS, figName, type Fig, type FigId } from '../art/figures';
import { pony } from '../art/pony';
import type { Life } from '../art/critters';
import { MADE, drawMade } from '../art/made';
import { GAVE, PAPIR, SAL, fortaeppe, gave as aeske, glimt, laaget, moerke, podie, salen, spot, straaler } from '../art/sal';
import { fylde, skygge } from '../art/skygge';
import { ENVS, addFig, addMade, flytInd, store, type Env, type GameId, type Made, type Making, type PonySpec } from '../store';
import { keepPony } from '../play/pony';
import { go, timeUp } from '../app';
import { nav } from '../nav';

/** Det, der er i gaven: en ven, hun mangler, eller en pony, der kun findes én af. */
interface Prize { key: string; env: Env; h: number; mode: Fig['mode']; draw: (g: G, l: Life) => void; tap: () => void; name: Line[]; keep: () => string; still?: Life; tone?: [string, string] }
/** Forestillingen. Ligger uden for scenen, så intet går tabt eller gives to gange, når iPad'en drejes undervejs. */
export interface Show { id: GameId; making: Making | null; gifts: boolean; env: Env; again: () => Scene; talk?: Promise<void>; made?: Made; step: number; prize?: Prize; ref?: string; three?: Prize[] }
/** Mærkatens skygge. En pony står i den stilling, hvor horn og vinger kan ses. */
export const maerke = (g: G, p: Prize, size: number) => skygge(g, p.key + 'm', p.h, (q, l) => p.draw(q, p.still ?? l), size, p.tone ?? '#4b3a78', true);
export const TINT: Record<Env, string> = { gaard: '#a9dfa0', slot: '#f3c1dc', is: '#bfe6fb', skov: '#7fcf95', by: '#b9a3f0' };
/** Dryps plads. Opgaven stiller ham samme sted, før der skiftes, så han ikke flytter sig. */
export const VAERT = (w: number, h: number) => ({ x: w * 0.1, y: h - 30, scale: 0.9 });

const ofFig = (f: FigId): Prize => ({ key: f, env: FIGS[f].env, h: FIGS[f].h, mode: FIGS[f].mode, draw: FIGS[f].draw, tap: () => FIGS[f].tap(), name: [figName(f), 'nyven'], keep: () => { addFig(f); return 'fig:' + f; } });
/** Krop, manke, stribe i manken og mønster, der klæder hinanden, og mærkatens to farver: ponyer ligner hinanden som skygger, så her vælger hun på farven. */
const COATS = [
  ['#6a66b5', '#8fe0ff', '#ffe08a', 'stjerner', '#4f4aa8', '#6cc4ef'], ['#ff9ab8', '#ff4f7b', '#fff1dc', 'pletter', '#f0386a', '#ff9ab8'], ['#8fdfd6', '#3f9cf0', '#c9b2f5', 'striber', '#2f86e0', '#4fcdbf'], ['#ffc48f', '#ff5fa2', '#ffcb3a', 'hjerter', '#ff4f98', '#ffa83a'],
  ['#b6efc9', '#35c3b4', '#ff8fba', 'pletter', '#1fae9f', '#ff7fb0'], ['#cdb8fa', '#7b4fd6', '#ffd1ea', 'stjerner', '#7040cf', '#c19bf5'], ['#e0ab74', '#fff1dc', '#b9653a', 'pletter', '#a5552c', '#e0a060'], ['#a9dcfb', '#fffaf0', '#ffcb3a', 'stjerner', '#3f9cf0', '#ffc021'], ['#fff4f0', '#ff5fa2', '#9b6bdf', 'hjerter', '#ff5fa2', '#8a55d6'], ['#ffe98a', '#ff8f3d', '#5fcf6a', 'striber', '#ff7d25', '#4fbf5b'],
] as const;
const LOOKS: Partial<PonySpec>[] = [{ horn: true }, { wings: true }, { cape: '#ff5b50', crown: true }, { horn: true, wings: true }, { crown: true, bow: '#ff5fa2' }, { horn: true, cape: '#7b4fd6' }];
/** Tre ponyer, som ser forskellige ud allerede som skygger. */
export function foals(n: number): Prize[] {
  const look = sample(LOOKS, n), style = shuffle(['boelge', 'lang', 'fletning', 'kort'] as const);
  return sample(COATS, n).map(([body, mane, mane2, pattern, a, b], i) => {
    const s: PonySpec = { body, mane, mane2, pattern, style: style[i], sparkle: true, ...look[i] };
    return { key: `foel${i}${JSON.stringify(s)}`, env: 'gaard', h: 200, mode: s.wings ? 'flyv' : 'gaa', draw: (g, l) => pony(g, l, s), tap: () => sfx.neigh(), name: ['gave.pony'], keep: () => 'pony:' + keepPony(s), still: { t: 0.5, happy: true, air: !!s.wings }, tone: [a, b] };
  });
}
function prizes(env: Env): Prize[] {
  const left = FINDS.filter((f) => !store.figs.includes(f)), near = shuffle(left.filter((f) => FIGS[f].env === env)), far = shuffle(left.filter((f) => !near.includes(f)));
  let three = [...near, ...far].slice(0, 3); const w = store.wish;
  if (w && left.includes(w) && !three.includes(w)) three = [w, ...three].slice(0, 3);
  return shuffle([...three.map(ofFig), ...foals(3 - three.length)]);
}

const note = (n: number) => 523.25 * 2 ** (n / 12), KUGLE = 0.66;
interface Friend { n: Node; lift: number; face: number; walk: number; air: boolean }
interface Box { n: Node; p: Prize; paper: number; lid: number; tip: number; peek: number; fall: number; open: boolean; busy: boolean }

/** Gavesalen: det, hun lavede, flytter ind i Legelandet, og hver anden gang er der tre gaver at vælge imellem. */
export class Gave extends Scene {
  finished: boolean = true;
  private dryp = new Dryp(); private host!: Node; private home!: Node; private stand!: Node;
  private v = { closed: 1, dark: 0.55, spot: 1, rays: 0, flash: 0, on: 0, drum: 0 };
  private balls: Node[] = []; private stamps: Stamp[] = []; private tick = 0; private lit: Env | null = null;
  /** Dem, der er flyttet ind i en kugle i denne forestilling. */
  private guests: Partial<Record<Env, { h: number; draw: (g: G, t: number) => void }[]>> = {};
  private known = [...store.figs];
  private boxes: Box[] = []; private nextTease = 0; private beatT = 0; private line: Line[] = [];
  private skip: (() => void) | null = null; private since = 0;
  constructor(w: number, h: number, private show: Show) { super(w, h); }
  bot() { return null; }

  enter() {
    this.name = 'gave'; const { w, h } = this, s = this.show;
    if (s.making && !s.made) { s.made = addMade(s.making); flytInd(MADE[s.made.k].env, 'lavet:' + s.made.id); } // også hvis hun går hjem nu
    this.host = this.add((g) => this.dryp.draw(g), { ...VAERT(w, h), z: 820, hitW: 180, hitH: 300, hitY: -140, tag: 'host' });
    this.host.onDown = () => { this.dryp.react('wave', 1.2); if (this.boxes.length && this.line.length) void say(...this.line); };
    this.balls = ENVS.map((e, i) => {
      this.stamps.push(new Stamp(270, 270, 40, KUGLE * 1.1, () => 7, (g) => this.quiet(this.known, () => landmark(g, e, this.t))));
      return this.add((g) => this.ball(g, e, i), { x: SAL.niche(i, w), y: h * SAL.bag + 4, z: 5, scale: KUGLE, hitW: 190, hitH: 210, hitY: -100, tag: 'kugle:' + e });
    });
    this.add((g) => moerke(g, w, h, this.v.dark, 140), { z: 8 }); this.add((g) => spot(g, w, h, this.v.spot, this.t), { z: 9 });
    this.stand = this.add(podie, { x: w / 2, y: h * SAL.gulv, z: 20 });
    this.add((g) => straaler(g, this.t, this.v.rays), { x: w / 2, y: h * 0.5, z: 11 });
    this.add((g) => glimt(g, this.v.flash), { x: w / 2, y: h * 0.52, z: 90 });
    this.add((g) => { fortaeppe(g, w, h, this.v.closed, this.t, this.v.dark); }, { z: 800 });
    this.home = this.button('home', PAL.purple, 72, 72, () => go(nav.hub, this.home.x, this.home.y)); this.home.scale = 0; void this.tween(this.home, { scale: 0.9 }, 0.4, ease.back, 0.8);
    this.dryp.react('cheer', 2); void this.run();
  }
  leave() { for (const s of this.stamps) s.free(); }
  private button(icon: Icon, color: string, x: number, y: number, f: () => void, s = 1) {
    const n = this.add((g) => sprite(g, 'btn' + icon + color, 140, 140, (q) => button(q, icon, color), 1.5), { x, y, z: 900, scale: s, hitW: 116, hitH: 116, tag: 'btn-' + icon });
    n.onDown = () => sfx.tap(); n.onTap = f; return n;
  }

  // ---- Tempo: højtideligt, men et tryk hvor som helst skynder på ----
  down(id: number, x: number, y: number) { super.down(id, x, y); if (this.skip && this.t - this.since > 0.2) { this.since = this.t; this.skip(); } }
  private beat(s: number, p?: Promise<unknown>) {
    return new Promise<void>((res) => { const f = () => { if (this.skip === f) this.skip = null; res(); }; this.skip = f; this.since = this.t; void this.wait(s).then(f); if (p) void this.after(p).then(f); });
  }
  private tell(...l: Line[]) { this.line = l; return say(...l); }
  /** Kører f med 0 → 1. */
  private drive(f: (k: number) => void, dur: number, e: Ease = ease.lin) { return this.tween({ get k() { return 0; }, set k(v: number) { f(v); } }, { k: 1 }, dur, e); }
  /** Et hop i en bue: jævnt til siden, op og ned lodret. */
  private leap(n: Node, x: number, y: number, dur: number, high: number, scale = n.scale) {
    const a = { x: n.x, y: n.y, s: n.scale };
    return this.drive((k) => { n.x = lerp(a.x, x, k); n.y = lerp(a.y, y, k) - Math.sin(k * Math.PI) * high; n.scale = lerp(a.s, scale, k); }, dur);
  }

  async run() {
    const s = this.show, at = { x: this.w / 2, y: this.h * SAL.gulv - SAL.top };
    if (s.step > 1) { this.v.closed = 0; this.moveIn(); return this.finale(); }
    if (s.step) { this.v.closed = 0; this.moveIn(); return this.gifts(); }
    const m = s.made, thing = m && this.thing(m, at.x, at.y);
    await this.beat(2.6, s.talk);
    sfx.whoosh(); bell(note(-5), 0.2); bell(note(0), 0.2, 0.14); bell(note(4), 0.2, 0.28);
    void this.tween(this.v, { closed: 0 }, 0.95, ease.inOut);
    if (m && thing) {
      await this.wait(0.4); this.dryp.react('point', 2); fx.sparkle(at.x, at.y - 130, '#ffd75e', 18, 420); void this.tell('gave.lavet');
      await this.beat(2.2); const t0 = this.t; while (this.v.on > 0 && this.t - t0 < 2.5) await this.wait(0.05);
      if (!s.gifts) return this.finale(thing);
      await this.fly(thing, m); void this.tell('gave.med'); await this.beat(1.3);
    }
    s.step = 1; await this.gifts();
  }

  // ---- Det, hun har lavet ----
  private thing(m: Made, x: number, y: number) {
    const k = MADE[m.k], s = m.k === 'signal' ? 1.4 : Math.min(300 / k.h, 340 / k.w, 2.2);
    const n: Node = this.add((g) => drawMade(g, m, { t: this.t, nat: n.enabled, on: this.v.on > 0, straale: 168 }), { x, y, z: 40, scale: s, hitW: k.w + 30, hitH: k.h + 20, hitY: -k.h / 2, tag: 'lavet' });
    n.onDown = () => { if (this.v.closed > 0.5) return; this.v.on = 1.2; sfx.yes(Math.floor(rand(5))); fx.sparkle(n.x, n.y - k.h * n.scale * 0.6, '#ffd75e', 10, 300); };
    return n;
  }
  /** Tingen letter og flyver ind i kuglen med sin egen verden. */
  private async fly(n: Node, m: Made) {
    const e = MADE[m.k].env, b = this.balls[ENVS.indexOf(e)]; n.enabled = false; n.z = 60; this.light(e); void this.tween(this.v, { dark: 0.35 }, 0.4);
    n.poke(-6); await this.tween(n, { y: n.y - 34 }, 0.2, ease.back); sfx.whoosh(); sfx.magic(); n.update = () => fx.emit({ x: n.x + rand(24, -24), y: n.y - MADE[m.k].h * n.scale * 0.5 + rand(24, -24), vy: 40, life: 0.7, size: rand(17, 8), color: pick(['#ffd75e', '#ff8fba', '#8fe0ff']), kind: 'star' });
    // Skaleres om midten: tingens bund skal ende lidt under kuglens midte
    await this.leap(n, b.x, b.y - 66 * b.scale, 0.7, 150, Math.min(104 / MADE[m.k].h, 120 / MADE[m.k].w) * b.scale);
    n.dead = true; this.settle(m); this.plop(b);
  }
  private settle(m: Made) { const k = MADE[m.k]; (this.guests[k.env] ??= []).push({ h: Math.max(k.h, k.w * 0.85), draw: (g, t) => drawMade(g, m, { t, nat: false, on: false }) }); }
  private plop(b: Node) { b.poke(10); sfx.pop(); [0, 4, 7, 12].forEach((k, i) => bell(note(k + 5), 0.22, 0.05 + i * 0.07)); fx.sparkle(b.x, b.y - 112 * b.scale, '#fff3b0', 16, 280); }
  /** Er scenen bygget op igen undervejs, bor de nye der allerede. */
  private moveIn() { const s = this.show; if (s.made) this.settle(s.made); if (s.prize) this.welcome(s.prize); }
  private welcome(p: Prize) { (this.guests[p.env] ??= []).push({ h: p.h, draw: (g, t) => p.draw(g, { t, happy: Math.sin(t * 0.9) > -0.4, open: 0.4, look: { x: 0, y: 0 } }) }); }

  // ---- Glaskuglerne ----
  private quiet(figs: FigId[], f: () => void) { const a = store.figs, b = store.fresh; store.figs = figs; store.fresh = []; try { f(); } finally { store.figs = a; store.fresh = b; } }
  private light(e: Env | null) { this.lit = e; this.balls.forEach((b, i) => { b.z = ENVS[i] === e ? 12 : 5; }); }
  private ball(g: G, e: Env, i: number) {
    const inn = this.guests[e], CY = -112;
    if (this.lit === e) { const r = 190 + Math.sin(this.t * 3) * 8, q = g.createRadialGradient(0, CY, 60, 0, CY, r); q.addColorStop(0, 'rgba(255,244,190,.85)'); q.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, CY, r, 0, TAU); g.fill(); }
    if (!inn) return this.stamps[i].draw(g, this.tick);
    // De nye bor her alene et øjeblik, så barnet ser dem tydeligt
    this.quiet([], () => landmark(g, e, this.t)); g.save(); g.beginPath(); g.arc(0, CY, 85, 0, TAU); g.clip(); const two = inn.length > 1;
    inn.forEach((o, k) => { const s = (two ? 80 : 108) / o.h, y = Math.abs(Math.sin(this.t * 3.4 + k * 1.4)) * 7; g.save(); g.translate(two ? (k ? 32 : -36) : 0, CY + (two ? 62 : 66)); shadow(g, 0, 0, 34 - y, 0.25); g.translate(0, -y); g.scale(s, s); o.draw(g, this.t); g.restore(); });
    g.restore(); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 8; g.beginPath(); g.arc(0, CY, 73, Math.PI * 1.12, Math.PI * 1.34); g.stroke();
  }

  // ---- Tre gaver ----
  private async gifts() {
    const s = this.show, { w, h } = this, cx = w / 2, dx = Math.min(300, w * 0.25), top = h * SAL.gulv - SAL.top; this.light(null);
    void this.tween(this.v, { dark: 0.5, spot: 0.6 }, 0.4); void this.tween(this.host, { x: w * 0.068 }, 0.5, ease.inOut); s.three ??= prizes(s.env);
    const paper = sample(PAPIR.map((_, i) => i), 3);
    this.boxes = s.three.map((p, i) => {
      const y = i === 1 ? top : h * 0.885, b: Box = { n: null!, p, paper: paper[i], lid: 0, tip: 0, peek: 0, fall: 1, open: false, busy: true };
      b.n = this.add((g) => this.drawBox(g, b), { x: cx + (i - 1) * dx, y, z: i === 1 ? 42 : 46, scale: i === 1 ? 1.02 : 1.14, hitW: GAVE.w + 14, hitH: GAVE.h, hitY: -GAVE.h / 2, tag: 'gift:' + (p.key.startsWith('foel') ? p.key.slice(0, 5) : p.key) });
      void this.tween(b, { fall: 0 }, 0.42, ease.in, i * 0.17).then(() => { b.n.poke(9); tone(150, { to: 70, dur: 0.13, vol: 0.45 }); bell(note([0, 4, 7][i]), 0.25); fx.puff(b.n.x, y - 4, '#ffd9ea', 7); b.busy = false; });
      return b;
    });
    this.dryp.react('cheer', 1.4); void this.tell('gift'); this.nextTease = this.t + 1.5; this.idle = 0; const klar = this.t + 1.6; // alle tre skal stå der og være set, før et tryk vælger
    const b = await new Promise<Box>((res) => { for (const o of this.boxes) { o.n.onDown = () => sfx.pick(); o.n.onTap = () => { if (this.t < klar) { o.n.poke(5); return; } for (const q of this.boxes) q.n.enabled = false; res(o); }; } });
    await this.unwrap(b);
  }
  private drawBox(g: G, b: Box) {
    aeske(g, b.paper, { t: this.t, laag: b.lid, vip: b.tip, kig: b.peek, look: clamp(((this.finger && this.t - this.finger.t < 3 ? this.finger.x : this.w / 2) - b.n.x) / 200, -1, 1), fald: b.fall && (b.fall * (b.n.y + 60)) / b.n.scale, aaben: b.open, key: b.p.key, maerkat: (q) => maerke(q, b.p, 94) });
  }
  /** Gaven driller: hopper, kigger ud, eller noget puster indefra. */
  private async tease(b: Box, how = pick(['hop', 'kig', 'pust'] as const)) {
    if (b.busy) return; b.busy = true; const n = b.n;
    if (how === 'hop') { n.poke(5); await this.wait(0.1); sfx.boing(); const y = n.y; await this.leap(n, n.x, y, 0.36, 44); n.poke(7); tone(150, { to: 80, dur: 0.09, vol: 0.3 }); }
    else if (how === 'kig') { tone(500, { to: 760, dur: 0.12, vol: 0.12 }); await this.tween(b, { lid: 34, peek: 1, tip: rand(0.05, -0.05) }, 0.2, ease.back); await this.wait(0.75); await this.tween(b, { lid: 0, peek: 0, tip: 0 }, 0.13, ease.in); tone(260, { to: 150, dur: 0.07, vol: 0.25 }); }
    else { hiss(900, { to: 2400, dur: 0.3, vol: 0.16 }); void this.tween(b, { lid: 12, tip: 0.07 }, 0.1); for (let i = 0; i < 7; i++) fx.emit({ x: n.x + rand(95, -95) * n.scale, y: n.y - 154 * n.scale, vx: rand(110, -110), vy: rand(-40, -130), life: rand(0.8, 0.5), size: rand(26, 13), color: pick(['#fff3d0', '#ffd9ea', '#d9ecff']), kind: i % 3 ? 'smoke' : 'star', drag: 0.2 }); for (const r of [0.06, -0.06, 0.05, -0.04, 0]) await this.tween(n, { rot: r }, 0.055, ease.inOut); await this.tween(b, { lid: 0, tip: 0 }, 0.12); }
    b.busy = false;
  }

  // ---- Åbningen: trommerne stiger, alt bliver stille, og så! ----
  private async unwrap(b: Box) {
    const s = this.show, n = b.n, cx = this.w / 2, top = this.h * SAL.gulv - SAL.top, p = b.p;
    // Gemmes straks: går iPad'en i sort nu, har hun den stadig
    s.prize = p; s.ref = p.keep(); flytInd(p.env, s.ref); s.step = 2; n.tag = ''; b.busy = true;
    for (const o of this.boxes) if (o !== b) { const side = o.n.x < n.x || (o.n.x < cx && n.x >= cx) ? -1 : 1; o.n.z = 30; void this.leap(o.n, side < 0 ? -170 : this.w + 170, this.h * 0.86, 0.55, 90).then(() => { o.n.dead = true; }); }
    this.boxes = [b]; void this.tween(this.v, { dark: 1, spot: 1 }, 0.5); void this.tell('gift2'); this.dryp.react('think', 2.5);
    b.lid = b.peek = b.tip = b.fall = 0; n.rot = 0; n.z = 44; await this.leap(n, cx, top, 0.42, n.x === cx ? 60 : 150, 1.06); n.poke(9); tone(130, { to: 62, dur: 0.16, vol: 0.5 }); b.busy = false;
    let knock = 0; const t0 = this.t, plan = ['kig', 'pust', 'hop'] as const; let i = 0; this.v.drum = 0.05; void this.tween(this.v, { drum: 1 }, 2.2, ease.lin);
    this.since = this.t; this.skip = () => { knock++; n.poke(8); for (const at of [0, 0.09]) tone(240, { to: 130, dur: 0.06, vol: 0.4, at }); if (!b.busy) void this.tease(b, 'pust'); };
    while (this.t - t0 < 2.4 && knock < 3) { if (!b.busy && this.t - t0 > 0.15 + i * 1.1) void this.tease(b, plan[i++ % 3]); await this.wait(0.05); }
    this.skip = null; while (b.busy) await this.wait(0.03);
    // Orkesterpausen
    void this.tween(this.v, { drum: 0 }, 0.01); n.enabled = false; void this.tween(n, { scale: 1.12 }, 0.4, ease.out); await this.wait(0.45);
    await this.burst(b); await this.meet(p);
  }
  private friend: Friend | null = null;
  private async burst(b: Box) {
    const n = b.n, p = b.p, cx = this.w / 2, r = fylde(p.key, p.h, p.draw), s = Math.min(300 / (r.y1 - r.y0), 360 / (r.x1 - r.x0)), top = n.y, floor = this.h * 0.905;
    n.scale = 1.06; b.open = true; n.poke(12); sfx.pop(); tone(65, { dur: 0.7, vol: 0.5 }); hiss(5200, { to: 9000, dur: 1.4, vol: 0.2 });
    [0, 4, 7, 12, 16, 19, 24].forEach((k, i) => { bell(note(k), 0.3, i * 0.035, 1.8); tone(note(k - 12), { type: 'triangle', dur: 1.3, vol: 0.07, at: 0.02, attack: 0.03 }); });
    const lid = this.add((g) => laaget(g, b.paper), { x: cx, y: top - 150 * n.scale, z: 80, scale: n.scale }); void this.tween(lid, { rot: rand(7, 5) }, 1.1, ease.lin); void this.leap(lid, cx + pick([-1, 1]) * this.w * 0.42, this.h + 160, 1.1, this.h * 0.95).then(() => { lid.dead = true; });
    this.v.flash = 0.01; void this.tween(this.v, { flash: 1 }, 0.55, ease.lin); this.v.rays = 1; void this.tween(this.v, { rays: 0.6, dark: 0.55 }, 1.2);
    fx.sparkle(cx, top - 170, '#ffd75e', 34, 620); fx.confetti(this.w, 90); for (let i = 0; i < 26; i++) fx.emit({ x: cx + rand(70, -70), y: top - 150, vx: rand(420, -420), vy: rand(-420, -900), g: 1100, life: rand(1.7, 1), size: rand(17, 10), color: pick(['#ff6b5e', '#ffc93c', '#3e9bef', '#4dbb5f', '#9b6bdf', '#ff8fb8']), kind: 'confetti', drag: 0.4 });
    this.dryp.react('cheer', 2.6);
    const f: Friend = this.friend = { n: null!, lift: 0, face: 1, walk: 0, air: true };
    f.n = this.add((g) => {
      if (f.n.z > 45) shadow(g, 0, 0, clamp((r.x1 - r.x0) * 0.4, 40, 130) * (1 - Math.min(0.6, f.lift / 500)), 0.42);
      g.translate(0, -f.lift / f.n.scale); g.scale(f.face, 1); p.draw(g, { t: this.t, happy: true, open: 0.55, walk: f.walk, air: f.air, look: { x: 0, y: 0 } });
    }, { x: cx, y: top, z: 43, scale: s * 0.4, hitW: r.x1 - r.x0 + 30, hitH: p.h, hitY: -p.h / 2, tag: 'ven' });
    f.n.onDown = () => p.tap();
    void this.tween(f.n, { scale: s }, 0.36, ease.back); await this.tween(f, { lift: clamp(top - 104 - s * (r.y1 - r.y0), 90, 260) }, 0.34, ease.out);
    f.n.z = 62; void this.tween(f.n, { y: floor }, 0.34, ease.in); await this.tween(f, { lift: 0 }, 0.34, ease.in);
    f.air = false; f.n.poke(11); tone(120, { to: 60, dur: 0.18, vol: 0.45 }); fx.puff(cx - 70, floor, '#ffd9ea', 6); fx.puff(cx + 70, floor, '#ffd9ea', 6);
    void this.tween(n, { scale: 0, y: top + 6 }, 0.25, ease.in).then(() => { n.dead = true; }); this.boxes = [];
  }

  // ---- Den nye ven siger goddag og flytter ind ----
  private async meet(p: Prize) {
    const f = this.friend!, n = f.n;
    // Først præsenteres vennen, så siger den selv noget. Et tryk skynder på
    const talk = this.tell(...p.name).then(async () => { if (speaking || !n.enabled || !this.alive) return; p.tap(); await this.wait(0.3); while (speaking) await this.wait(0.1); });
    let done = false; const shown = this.beat(9, talk).then(() => { done = true; }); void this.trick(p.mode, f, () => done); await shown;
    // Hjem til sin egen kugle: løb, flyv eller spring over scenen, og op
    this.tricks++; const e = p.env, b = this.balls[ENVS.indexOf(e)]; this.light(e); void this.tween(this.v, { rays: 0, dark: 0.45, spot: 0.35 }, 0.5); n.enabled = false; n.z = 60; f.face = b.x < this.w / 2 - 5 ? -1 : 1; f.walk = 1; f.air = p.mode === 'flyv'; n.rot = 0; void this.tween(f, { lift: 0 }, 0.12);
    const from = { x: n.x, y: n.y, s: n.scale }, small = 104 / p.h * KUGLE; let step = 0;
    await this.drive((k) => { n.x = lerp(from.x, b.x, k); n.y = lerp(from.y, b.y + 26, k); n.scale = lerp(from.s, small * 1.25, k); f.lift = p.mode === 'flyv' ? Math.sin(k * Math.PI) * 130 : Math.abs(Math.sin(k * Math.PI * 4)) * 34 * (1 - k * 0.5); const q = Math.floor(k * 4); if (q > step && q < 4) { step = q; tone(300 + q * 60, { to: 170, dur: 0.06, vol: 0.25 }); } }, 0.85, ease.inOut);
    sfx.boing(); f.air = true; await this.leap(n, b.x, b.y - 58 * KUGLE, 0.34, 120, small); n.dead = true; this.friend = null;
    this.welcome(p); this.plop(b); await this.beat(0.35); await this.finale();
  }
  /** Tæller op, når kunsten skal stoppe, fordi barnet har trykket videre. */
  private tricks = 0;
  private async trick(mode: Fig['mode'], f: Friend, done: () => boolean) {
    const n = f.n, cx = this.w / 2, me = this.tricks, on = () => me === this.tricks && !done();
    const run = (x: number, dur: number, high: number, hops: number, tilt = 0) => { const a = n.x; f.face = x < a ? -1 : 1; f.walk = 1; return this.drive((k) => { if (me !== this.tricks) return; n.x = lerp(a, x, k); f.lift = Math.abs(Math.sin(k * Math.PI * hops)) * high; n.rot = -Math.cos(k * Math.PI) * tilt * f.face; }, dur); };
    const land = () => { if (me !== this.tricks) return; f.walk = 0; f.air = false; f.lift = 0; f.face = 1; n.rot = 0; n.poke(8); };
    await this.wait(0.55); if (!on()) return;
    if (mode === 'flyv') { f.air = true; sfx.whoosh(); await this.drive((k) => { if (me !== this.tricks) return; const a = k * TAU; n.x = cx + Math.sin(a) * 210; f.lift = (1 - Math.cos(a)) * 120; f.face = Math.cos(a) < 0 ? -1 : 1; n.rot = Math.sin(a) * 0.3; }, 1.4, ease.inOut); }
    else if (mode === 'svoem') { const sp = () => { sfx.splash(); for (let i = 0; i < 12; i++) fx.emit({ x: n.x + rand(50, -50), y: n.y - 8, vx: rand(190, -190), vy: rand(-160, -380), g: 900, life: 0.7, size: rand(20, 10), color: pick(['#5db8f2', '#a9dcfb']), kind: 'drop' }); }; for (const [x, d] of [[cx + 190, 0.42], [cx - 190, 0.62], [cx, 0.42]]) { if (!on()) break; sp(); await run(x, d, 110, 1, 0.45); } if (me === this.tricks) sp(); }
    else { for (const [x, d, k] of [[cx + 180, 0.4, 2], [cx - 180, 0.62, 3], [cx, 0.4, 2]]) { if (!on()) break; await run(x, d, 40, k); } if (on()) { f.walk = 0; sfx.boing(); void this.wait(0.16).then(() => { if (me === this.tricks) f.face = -1; }); void this.wait(0.3).then(() => { if (me === this.tricks) f.face = 1; }); const x = n.x; await run(x, 0.44, 120, 1); } }
    land(); fx.hearts(n.x, n.y - 250, 5);
  }

  // ---- Bagefter: kuglen kommer frem, og hun kan gå lige ind i den ----
  private async finale(thing?: Node) {
    const s = this.show, { w, h } = this, m = s.made, e = s.prize?.env ?? MADE[m!.k].env, ref = s.ref ?? 'lavet:' + m!.id, b = this.balls[ENVS.indexOf(e)], S = 1.86, Y = h * 0.745, cy = Y - 112 * S; s.step = Math.max(s.step, thing ? 0 : 2);
    this.skip = null; this.light(e); b.z = 70; b.tag = 'kugle'; void this.tween(this.stand, { y: h, scale: 0.7, alpha: 0 }, 0.3, ease.in); void this.tween(this.v, { dark: 0.62, spot: 0.7, rays: 0.4 }, 0.5); sfx.grow();
    if (thing) { thing.enabled = false; thing.z = 72; void this.tween(thing, { y: cy - 88 * S - 4, scale: 118 / MADE[m!.k].h }, 0.5, ease.out); }
    await this.tween(b, { x: w / 2, y: Y, scale: S }, 0.6, ease.back);
    if (thing && m) { const k = MADE[m.k]; sfx.whoosh(); await this.tween(thing, { y: cy + 66 * S, scale: (108 / Math.max(k.h, k.w * 0.85)) * S }, 0.34, ease.in); thing.dead = true; this.settle(m); this.plop(b); fx.confetti(w, 60); s.step = 2; }
    this.dryp.react(thing ? 'cheer' : 'point', 2); void this.tell(s.prize ? 'leg' : 'gave.ind');
    if (timeUp()) { await this.beat(1.8); return go(nav.hub); }
    const y = h * 0.885, mid = w / 2, inn = () => go(nav.room(e, ref), mid, cy, TINT[e], 88 * S);
    b.onDown = () => { sfx.pick(); if (s.prize) s.prize.tap(); }; b.onTap = inn; b.hitW = 200; b.hitH = 170; b.hitY = -118;
    const play = this.button('play', PAL.green, mid, y, inn, 0), again = this.button('again', PAL.yellow, mid + 220, y, () => { store.plays[s.id]!--; go(s.again, again.x, again.y); }, 0);
    this.home.tag = ''; this.home.dead = true; const home = this.home = this.button('home', PAL.purple, mid - 220, y, () => go(nav.hub, home.x, home.y), 0);
    void this.tween(play, { scale: 1.5 }, 0.5, ease.back); void this.tween(home, { scale: 1.1 }, 0.5, ease.back, 0.1); void this.tween(again, { scale: 1.1 }, 0.5, ease.back, 0.15);
    play.update = () => { play.rot = Math.sin(this.t * 2.6) * 0.04; };
  }

  update(dt: number) {
    this.tick++; this.dryp.step(dt); this.v.on = Math.max(0, this.v.on - dt);
    const f = this.finger, p = f && this.t - f.t < 2 ? f : this.friend ? { x: this.friend.n.x, y: this.friend.n.y - 200 } : { x: this.w / 2, y: this.h * 0.5 }; this.dryp.lookAt(p.x - this.host.x, p.y - this.host.y + 190);
    // Trommehvirvlen: tættere og kraftigere mod slutningen
    const d = this.v.drum; if (d > 0.02 && this.t > this.beatT) { this.beatT = this.t + lerp(0.13, 0.05, d); tone(rand(108, 96), { to: 70, dur: 0.07, vol: 0.06 + d * 0.2 }); hiss(1800, { dur: 0.04, vol: 0.02 + d * 0.07 }); }
    if (this.boxes.length === 3 && this.t > this.nextTease && this.boxes[0].n.enabled) {
      if (this.idle > 7) { this.idle = 0; void say(...this.line); this.boxes.forEach((b, i) => void this.wait(i * 0.16).then(() => { if (b.n.enabled) void this.tease(b, 'hop'); })); this.nextTease = this.t + 2.4; }
      else { const rest = this.boxes.filter((b) => !b.busy); if (rest.length) void this.tease(pick(rest)); this.nextTease = this.t + rand(1.7, 1.1); }
    }
  }
  drawBack(g: G) { sprite2(g, 'gavesal', this.w, this.h, (q) => salen(q, this.w, this.h)); }
}
