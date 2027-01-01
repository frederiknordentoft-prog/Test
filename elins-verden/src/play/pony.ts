import { Play } from '../scenes/play';
import type { G, Node } from '../engine/scene';
import { fx, heartPath, starPath } from '../engine/particles';
import { INK, PAL, box, circle, clay, fill, gloss, line, oval, path, quality, sprite, live } from '../art/kit';
import { pony } from '../art/pony';
import { icon } from '../art/icons';
import { bell, hiss, say, sfx, type Line } from '../engine/audio';
import { TAU, clamp, dark, dist, ease, lerp, light, pick, rand } from '../engine/util';
import { save, store, type PonySpec } from '../store';
import { disc } from './rapkunst';
import { envRow } from './vaelg';

const BODY = ['#ffb8d6', '#fff4e6', '#a9dcfb', '#c9b2f5', '#ffe08a', '#a6e4b6', '#ffb893', '#ff8f86', '#b98560', '#6f6a8f'];
const MANE = ['#ff5fa2', '#9b6bdf', '#3f9cf0', '#35c3b4', '#5fcf6a', '#ffcb3a', '#ff8f3d', '#ff5b50', '#fff1dc', '#4b3f66'];
const STYLES = ['boelge', 'lang', 'fletning', 'kort'] as const, PATTERNS = ['ingen', 'pletter', 'stjerner', 'hjerter', 'striber'] as const, DECO = ['horn', 'wings', 'crown', 'bow', 'cape', 'sparkle'] as const;
type Deco = (typeof DECO)[number];
const TABS = ['krop', 'manke', 'frisure', 'moenster', 'pynt'] as const;
type Tab = (typeof TABS)[number];
/** Ponyens eget felt i ponykoordinater: her males farverne på. */
const BX = -146, BY = -236, BW = 292, BH = 262;
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

const blank = (): PonySpec => ({ body: '#fff4e6', mane: '#e9dfd6', mane2: '#d9cbd8', style: 'boelge', pattern: 'ingen' });
/** Ponyen på drejeskiven står der stadig, hvis barnet går en tur. */
let work: PonySpec = store.draft ?? blank();

/** Gemmer ponyen. Er stalden fuld, flytter den ældste ud, der ikke står i et rum, og numrene i rummene flytter med. */
export function keepPony(s: PonySpec) {
  const rooms = Object.values(store.rooms), out = store.ponies.length < 40 ? -1 : store.ponies.findIndex((_, i) => !rooms.some((r) => r!.items.some((p) => p.ref === 'pony:' + i) || r!.ind?.includes('pony:' + i)) && !store.made.some((m) => m.k === 'puslespil' && m.motiv === 'pony:' + i) && store.pusle?.motiv !== 'pony:' + i);
  if (out >= 0) {
    store.ponies.splice(out, 1);
    const nyt = (ref: string) => { const m = /^pony:(\d+)$/.exec(ref); return m && +m[1] > out ? `pony:${+m[1] - 1}` : ref; };
    for (const r of rooms) { r!.items = r!.items.map((i) => ({ ...i, ref: nyt(i.ref) })); r!.ind = r!.ind?.map(nyt); }
    for (const m of store.made) if (m.k === 'puslespil') m.motiv = nyt(m.motiv);
    if (store.pusle) store.pusle.motiv = nyt(store.pusle.motiv);
  }
  store.ponies.push({ ...s }); save(); return store.ponies.length - 1;
}

interface Wipe { from: PonySpec; mask: HTMLCanvasElement; cells: Set<number>; left: Set<number>; auto: boolean }
interface Carry { id: number; kind: 'farve' | 'pynt' | 'boerste' | 'gulerod'; n: Node; x: number; y: number; sx: number; sy: number; far: boolean; home: { x: number; y: number; s: number }; go: () => PonySpec; deco?: Deco; done?: boolean; last: number }

/** Ponysalonen: mal, frisér og pynt din egen pony, og tag den med ud i verden. */
export class Salon extends Play {
  id = 'pony' as const;
  private spec!: PonySpec; private tab: Tab = 'krop'; private lok: 0 | 1 = 0;
  private px = 0; private py = 0; private S = 2.2; face = 1; private pn!: Node;
  private wipe: Wipe | null = null; private layer!: HTMLCanvasElement; private carry: Carry | null = null; private lastId = 0;
  private opts: Node[] = []; private trays: Node[] = []; private thumbs: { c: HTMLCanvasElement; s: () => PonySpec; k: number; key: string; mid: number }[] = [];
  private glad = 0; private chew = 0; private open = 0; private look = { x: 0, y: 0 }; private walk = 0; private shine = 0; private combed = 0; private hop = 0;
  private bowC = 0; private capeC = 3; private told = new Set<Line>(); private finale: { t: number; next: number; row: boolean } | null = null; private flashes: { x: number; y: number; t: number; s: number }[] = [];
  private get panel() { const { w } = this, mw = Math.min(520, w * 0.44); return Math.min(320, w / 2 - mw / 2 - 26 - 26); }

  setup() {
    const { w, h } = this; this.spec = work; this.px = w / 2; this.py = h * 0.898; this.S = Math.min(2.25, (h * 0.6) / 215);
    const q = Math.min(1.5, quality); this.layer = canvas(BW * this.S * q, BH * this.S * q);
    const tray = (x: number, y: number, tw: number, th: number, out: number) => { const n = this.add((g) => sprite(g, `pon-bakke${tw}x${th}`, tw + 50, th + 50, (k) => { k.shadowColor = 'rgba(140,60,100,.28)'; k.shadowBlur = 16; k.shadowOffsetY = 7; fill(k, box(-tw / 2, -th / 2, tw, th, 40), '#fff6f8'); k.shadowColor = 'transparent'; clay(k, box(-tw / 2, -th / 2, tw, th, 40), '#fff0f4', -th / 2, th / 2, 7); fill(k, box(-tw / 2 + 10, -th / 2 + 10, tw - 20, th - 24, 32), 'rgba(255,170,200,.2)'); }), { x: x + tw / 2, y: y + th / 2, z: 8 }); (n as Node & { out: number }).out = out; this.trays.push(n); };
    const P = this.panel, bottom = h - 168; tray(10, 142, 126, h - 156, -200); tray(146, 142, 118, 396, -300); tray(w - P - 12, 14, P, bottom - 14, P + 60);
    const st = Math.min(124, (h - 184) / 5);
    TABS.forEach((t, i) => { const n = this.add((g) => { const on = this.tab === t; if (on) { fill(g, circle(0, 0, 57), PAL.yellow); g.scale(1.05, 1.05); } this.tabArt(g, t); }, { x: 73, y: 142 + (h - 156) / 2 + (i - 2) * st, z: 20, hitW: 120, hitH: st, tag: 'fane:' + t }); n.onDown = () => { sfx.tap(); this.show(t); }; this.trays.push(n); (n as Node & { out: number }).out = -200; });
    const tool = (y: number, tag: string, draw: (g: G) => void) => { const n = this.add(draw, { x: 205, y, z: 30, hitW: 116, hitH: 124, tag }); (n as Node & { out: number }).out = -300; this.trays.push(n); return n; };
    const d = tool(212, 'terning', (g) => sprite(g, 'pon-terning', 160, 160, (k) => { k.rotate(-0.1); clay(k, box(-41, -41, 82, 82, 21), PAL.purple, -41, 41, 7); for (const [x, y] of [[-20, -20], [20, 20], [0, 0], [20, -20], [-20, 20]]) fill(k, circle(x, y, 8), '#fffaf0'); })); d.onDown = () => { sfx.pick(); d.rot = 0; void this.tween(d, { rot: TAU * 2 }, 0.7, ease.out); this.random(); };
    const b = tool(340, 'boerste', (g) => sprite(g, 'pon-boerste', 150, 150, brushArt)); b.onDown = () => this.take('boerste', b, () => this.spec);
    const c = tool(466, 'gulerod', (g) => sprite(g, 'pon-gulerod', 150, 150, carrotArt)); c.onDown = () => this.take('gulerod', c, () => this.spec);
    const ok = this.button('check', PAL.green, w - P / 2 - 12, h - 84, () => void this.finish(), 1.45); (ok as Node & { out: number }).out = 400; this.trays.push(ok); ok.update = () => { ok.rot = Math.sin(this.t * 2.2) * 0.04; };
    // Selve ponyen og skiven under den
    const disk = this.add(() => {}, { x: this.px, y: h * 0.9, z: 1, hitW: w * 0.44, hitH: h * 0.13, tag: 'skive' }); disk.onDown = () => this.spin();
    this.pn = this.add((g) => this.drawPony(g), { x: this.px, y: this.py, z: 10, hitW: 180 * this.S, hitH: 200 * this.S, hitY: -100 * this.S, tag: 'pony' });
    this.pn.onDown = () => { if (this.finale?.row) { this.glad = 1.2; sfx.neigh(); return; } this.hop = 1; this.pn.poke(3); if (Math.random() < 0.45) { sfx.neigh(); this.glad = 0.9; } else sfx.giggle(); fx.hearts(this.finger!.x, this.finger!.y - 20, 3); };
    const back = this.button('undo', PAL.blue, 205, 72, () => this.undo()); back.enabled = false; back.alpha = 0; back.update = () => { const on = this.past.length > 0 && !this.finale; back.enabled = on; back.alpha = lerp(back.alpha, on ? 1 : 0, 0.2); };
    this.show('krop', true); this.ok = ok; void this.hils('pony.start');
  }
  private ok: Node | null = null;
  protected nudge() { return this.finale || this.carry ? null : this.past.length ? { say: 'pony.pynt' as const, n: this.ok! } : { say: 'pony.start' as const, n: this.opts[0] }; }
  private once(k: Line) { if (this.told.has(k)) return; this.told.add(k); void say(k); }

  // ---- Bakken til højre ----
  private show(t: Tab, first = false) {
    if (this.finale) return; if (this.tab === t && !first) return; this.tab = t; for (const n of this.opts) { n.enabled = false; void this.tween(n, { scale: 0 }, 0.16, ease.in).then(() => (n.dead = true)); } this.opts = []; for (const q of this.thumbs) q.c.width = 0; this.thumbs = [];
    const { w, h } = this, P = this.panel, x0 = w - P - 12, y0 = 24, H = h - 168 - 24 - 14, mx = x0 + P / 2;
    const put = (draw: (g: G, n: Node) => void, x: number, y: number, hw: number, hh: number, tag: string, i: number) => { const n = this.add(draw, { x, y, z: 25, scale: 0, hitW: hw, hitH: hh, tag }); void this.tween(n, { scale: 1 }, 0.34, ease.back, 0.05 + i * 0.022); this.opts.push(n); return n; };
    if (t === 'krop' || t === 'manke') {
      const cs = t === 'krop' ? BODY : MANE, top = t === 'manke' ? 1 : 0, rh = H / (5 + top), cw = Math.min(P / 2, 130);
      if (top) [0, 1].forEach((k) => { const n = put((g) => { const on = this.lok === k; if (on) fill(g, box(-cw / 2 + 5, -rh / 2 + 4, cw - 10, rh - 8, 26), PAL.yellow); lockArt(g, k ? this.spec.mane2 ?? this.spec.mane : this.spec.mane, k === 1); }, mx + (k - 0.5) * cw, y0 + rh / 2, cw, rh, 'lok:' + k, k); n.onDown = () => { sfx.tap(); this.lok = k as 0 | 1; }; });
      cs.forEach((c, i) => {
        const r = Math.min(43, rh / 2 - 8), n = put((g) => { const on = t === 'krop' ? this.spec.body === c : (this.lok ? this.spec.mane2 : this.spec.mane) === c; if (on) fill(g, circle(0, 0, r + 8), PAL.yellow); potArt(g, c, r); }, mx + ((i % 2) - 0.5) * cw, y0 + rh * (top + Math.floor(i / 2) + 0.5), cw, rh, 'farve:' + i, i + top * 2);
        n.onDown = () => { n.poke(5); const key = t === 'krop' ? 'body' : this.lok ? 'mane2' : 'mane'; if (t === 'manke') this.lok = this.lok ? 0 : 1; const ghost = this.add((g) => spongeArt(g, c), { x: n.x, y: n.y, z: 600, scale: 0.4 }); void this.tween(ghost, { scale: 1 }, 0.2, ease.back); this.take('farve', ghost, () => ({ ...this.spec, [key]: c })); };
      });
      if (t === 'manke') this.once('pony.man');
    } else if (t === 'frisure' || t === 'moenster') {
      const L = t === 'frisure' ? STYLES : PATTERNS, two = t === 'moenster', rows = two ? 3 : 4, rh = H / rows, cw = two ? P / 2 - 6 : P - 26;
      L.forEach((v, i) => {
        const make = (): PonySpec => ({ ...this.spec, [two ? 'pattern' : 'style']: v }), k = two ? Math.min((cw - 12) / 158, (rh - 24) / 222) : (rh - 14) / 146, th = this.thumb(make, k, cw - 12, rh - 14, two ? 106 : 142), last = two && i === 4;
        const n = put((g) => { const on = (two ? this.spec.pattern ?? 'ingen' : this.spec.style ?? 'boelge') === v; clay(g, box(-cw / 2 + 4, -rh / 2 + 5, cw - 8, rh - 10, 26), on ? '#ffe08a' : '#fffaf4', -rh / 2, rh / 2, 5); if (th.c.width) g.drawImage(th.c, -(cw - 12) / 2, -(rh - 14) / 2, cw - 12, rh - 14); }, last ? mx : two ? mx + ((i % 2) - 0.5) * (P / 2 - 4) : mx, y0 + rh * ((two ? Math.floor(i / 2) : i) + 0.5), cw, rh, (two ? 'moenster:' : 'frisure:') + v, i);
        n.onDown = () => { sfx.pop(); this.change(make(), 'ring'); };
      });
    } else {
      const rh = H / 3; DECO.forEach((k, i) => {
        const n = put((g) => { const on = !!this.spec[k], held = this.carry?.deco === k; clay(g, box(-P / 4 + 6, -rh / 2 + 6, P / 2 - 12, rh - 12, 28), on ? '#ffe08a' : '#fffaf4', -rh / 2, rh / 2, 5); g.save(); if (on || held) g.globalAlpha *= 0.22; const s = Math.min(1, (P / 2 - 24) / 120); g.scale(s, s); decoArt(g, k, this.colorOf(k), this.t); g.restore(); if (on) { g.save(); g.translate(P / 4 - 26, rh / 2 - 30); clay(g, circle(0, 0, 17), PAL.green, -17, 17, 3); line(g, '#fffaf0', 6, (q) => { q.moveTo(-8, 0); q.lineTo(-2, 6); q.lineTo(8, -6); }); g.restore(); } }, mx + ((i % 2) - 0.5) * (P / 2 - 4), y0 + rh * (Math.floor(i / 2) + 0.5), P / 2, rh, 'pynt:' + k, i);
        n.onDown = () => {
          if (this.spec[k]) { sfx.pop(); const s = { ...this.spec }; delete s[k]; this.change(s, 'ring'); if (k === 'bow') this.bowC++; if (k === 'cape') this.capeC++; return; }
          const c = this.colorOf(k), g0 = this.add((g) => decoArt(g, k, c, this.t), { x: n.x, y: n.y, z: 600, scale: 0.9 }); void this.tween(g0, { scale: 1.25 }, 0.2, ease.back);
          this.take('pynt', g0, () => ({ ...this.spec, [k]: k === 'bow' || k === 'cape' ? c : true })); this.carry!.deco = k;
        };
      });
      this.once('pony.pynt');
    }
  }
  private colorOf(k: Deco) { const cs = [PAL.red, PAL.blue, PAL.yellow, PAL.purple, PAL.green, PAL.pink]; return cs[(k === 'cape' ? this.capeC : this.bowC) % 6]; }
  /** Små ponyer på kortene. Tegnes kun, når ponyen har ændret sig, og én ad gangen. */
  private thumb(s: () => PonySpec, k: number, w: number, h: number, mid: number) { const q = Math.min(2, quality), t = { c: canvas(w * q, h * q), s, k: k * q, key: '', mid }; this.thumbs.push(t); return t; }

  // ---- Bære rundt ----
  down(id: number, x: number, y: number) { this.lastId = id; super.down(id, x, y); }
  private take(kind: Carry['kind'], n: Node, go: Carry['go']) {
    if (this.carry) this.drop(this.carry); if (kind === 'boerste' || kind === 'gulerod') this.wiggle(n); sfx.pick();
    const f = this.finger!; this.carry = { id: this.lastId, kind, n, x: f.x, y: f.y, sx: f.x, sy: f.y, far: false, home: { x: n.x, y: n.y, s: 1 }, go, last: 0 }; if (kind === 'boerste' || kind === 'gulerod') n.z = 600;
  }
  private wiggle(n: Node) { n.poke(6); }
  rawMove(id: number, x: number, y: number) { const c = this.carry; if (!c || c.id !== id) return; if (dist(x, y, c.sx, c.sy) > 16) c.far = true; c.x = x; c.y = y; }
  rawUp(id: number) { const c = this.carry; if (c && c.id === id) this.drop(c); }
  /** Skærmpunkt → ponyens egne koordinater. */
  private local(x: number, y: number) { return { x: ((x - this.pn.x) / this.S) * Math.sign(this.face || 1), y: (y - this.pn.y) / this.S }; }
  private over(x: number, y: number, m = 0) { const p = this.local(x, y); return p.x > -118 - m && p.x < 104 + m && p.y > -222 - m && p.y < 10 + m; }
  private mouth() { const f = Math.sign(this.face || 1); return { x: this.pn.x + f * 62 * this.S, y: this.pn.y - 112 * this.S }; }
  private drop(c: Carry) {
    this.carry = null; const { n } = c, near = this.over(c.x, c.y - 20, 22);
    if (c.kind === 'boerste' || c.kind === 'gulerod') {
      const m = this.mouth(), eat = c.kind === 'gulerod' && (!c.far || dist(c.x, c.y - 30, m.x, m.y) < 150 || near);
      const back = () => { void this.tween(n, { x: c.home.x, y: c.home.y, scale: 1, rot: 0 }, 0.45, ease.back).then(() => (n.z = 30)); };
      if (eat) void this.tween(n, { x: m.x + 16 * this.face, y: m.y + 6, rot: -0.3 }, c.far ? 0.14 : 0.45, ease.inOut).then(() => { this.chew = 1.25; sfx.munch(); let i = 0; const bite = () => { for (let k = 0; k < 5; k++) fx.emit({ x: m.x, y: m.y + 12, vx: rand(130, -60), vy: rand(-40, -170), g: 700, life: 0.6, size: rand(13, 7), color: pick(['#ff9a3d', '#ffb869', '#5cb85f']), kind: 'dot' }); void this.tween(n, { scale: 0.75 - i * 0.25, x: m.x + 4 * this.face }, 0.12); if (++i < 4) void this.wait(0.24).then(bite); else { n.scale = 0; fx.hearts(m.x, m.y - 120, 7); this.glad = 1.1; void this.wait(0.35).then(() => sfx.neigh()); void this.wait(1.1).then(() => { n.x = c.home.x; n.y = c.home.y; n.rot = 0; n.z = 30; n.alpha = 1; void this.tween(n, { scale: 1 }, 0.35, ease.back); }); } }; bite(); });
      else if (c.kind === 'boerste' && !c.far) { const p = { a: 0 }, w = this.pn; n.update = () => { n.x = w.x + this.face * (-46 + Math.sin(p.a * 9) * 18) * this.S; n.y = w.y - (190 - p.a * 100) * this.S; this.comb(n.x, n.y, 0.03); }; void this.tween(p, { a: 1 }, 1.3, ease.lin).then(() => { n.update = undefined; back(); }); }
      else back();
      return;
    }
    const gone = () => { void this.tween(n, { scale: 0, alpha: 0 }, 0.2, ease.in).then(() => (n.dead = true)); };
    if (c.kind === 'farve') {
      if (!c.far) { // Tryk: svampen flyver op over ponyen og klemmes
        const go = c.go(); void this.tween(n, { x: this.pn.x, y: this.pn.y - 232 * this.S * 0.94, scale: 1.3 }, 0.3, ease.inOut).then(() => { n.poke(10); sfx.splash(); this.drip(go.body !== this.spec.body ? go.body : this.lok ? go.mane : go.mane2 ?? go.mane); this.change(go, 'haeld'); void this.wait(0.35).then(gone); });
      } else { gone(); if (this.wipe && !this.wipe.auto) this.fillUp(c.x, c.y); else if (near) this.change(c.go(), 'ring', c.x, c.y); }
      return;
    }
    if (!c.far || near) { const k = c.deco!, [ax, ay] = SPOT[k], f = Math.sign(this.face || 1); void this.tween(n, { x: this.pn.x + f * ax * this.S, y: this.pn.y + ay * this.S, scale: 1.3 }, c.far ? 0.15 : 0.4, ease.inOut).then(() => { n.dead = true; const s = c.go(); this.change(s, 'straks'); sfx.snap(); sfx.magic(); fx.sparkle(n.x, n.y, '#ffd75e', 22, 380); this.pn.poke(5); this.glad = 1; if (k === 'horn') this.once('pony.horn'); if (k === 'wings') { this.hop = 1.6; this.once('pony.flyv'); } }); }
    else void this.tween(n, { x: c.home.x, y: c.home.y, scale: 0.9 }, 0.35, ease.inOut).then(() => (n.dead = true));
  }
  private drip(c: string) { for (let i = 0; i < 34; i++) fx.emit({ x: this.pn.x + rand(80, -80) * this.S, y: this.pn.y - rand(225, 190) * this.S, vx: rand(30, -30), vy: rand(160, 20), g: 900, life: rand(0.9, 0.5), size: rand(22, 10), color: i % 4 ? c : light(c, 0.4), kind: 'drop', drag: 0.9 }); }
  private comb(x: number, y: number, v: number) {
    this.combed += v; this.shine = Math.min(1, this.shine + v * 0.9); if (Math.random() < 0.45) fx.emit({ x: x + rand(40, -40), y: y + rand(40, -40), vy: rand(-20, -70), life: rand(0.9, 0.5), size: rand(19, 9), color: pick(['#fff6c9', '#ffffff', light(this.spec.mane, 0.5)]), kind: 'star', drag: 0.4 });
    if (this.combed > 1) { this.combed = 0; fx.hearts(this.pn.x + this.face * 20 * this.S, this.pn.y - 215 * this.S, 5); this.glad = 0.9; sfx.neigh(); }
  }
  private spin() { sfx.whoosh(); const to = this.face > 0 ? -1 : 1; void this.tween(this as Salon, { face: to }, 0.5, ease.inOut); this.hop = 0.6; }

  // ---- Farverne breder sig ----
  /** haeld: løber ned fra oven. ring: breder sig fra et punkt. straks: skiftes med det samme. */
  private change(s: PonySpec, how: 'haeld' | 'ring' | 'straks' | 'pensel', x = this.pn.x, y = this.pn.y - 100 * this.S) {
    if (JSON.stringify(s) === JSON.stringify(this.spec)) { this.wipe = null; return; }
    this.past.push({ ...this.spec }); if (this.past.length > 20) this.past.shift();
    if (how === 'straks') { this.wipe = null; this.set(s); return; }
    const from = { ...this.spec }; this.set(s); const mask = canvas(BW, BH), g = this.layer.getContext('2d')!;
    // Hvilke felter dækker ponyen? Så ved vi, hvornår den er malet færdig
    const cells = new Set<number>(), small = canvas(BW / 10, BH / 10), sg = small.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.layer.width, this.layer.height); this.onLayer(g, s); sg.drawImage(this.layer, 0, 0, small.width, small.height); const d = sg.getImageData(0, 0, small.width, small.height).data; for (let i = 0; i < small.width * small.height; i++) if (d[i * 4 + 3] > 150) cells.add(i);
    const w: Wipe = { from, mask, cells, left: new Set(cells), auto: how !== 'pensel' }; this.wipe = w;
    if (how === 'haeld') { const o = { p: 0 }, m = mask.getContext('2d')!; m.fillStyle = '#fff'; const n = this.add(() => { const y1 = o.p * (BH + 60); m.beginPath(); m.moveTo(0, 0); for (let i = 0; i <= 14; i++) m.lineTo((i / 14) * BW, y1 - 30 + Math.sin(i * 1.9) * 13 + Math.sin(i * 0.8 + 1) * 16); m.lineTo(BW, 0); m.fill(); }); void this.tween(o, { p: 1 }, 0.6, ease.inOut).then(() => { n.dead = true; this.settle(w); }); }
    else if (how === 'ring') this.fillUp(x, y);
  }
  private set(s: PonySpec) { this.spec = work = store.draft = s; save(); }
  /** Alt kan fortrydes, også terningen. */
  private past: PonySpec[] = [];
  private undo() { const s = this.past.pop(); if (!s || this.finale) return; if (this.carry) this.drop(this.carry); this.wipe = null; sfx.whoosh(); this.hop = 1; this.set(s); }
  private fillUp(x: number, y: number) {
    const w = this.wipe; if (!w) return; w.auto = true; const p = this.local(x, y), o = { r: 10 }, m = w.mask.getContext('2d')!; m.fillStyle = '#fff'; const cx = clamp(p.x - BX, 20, BW - 20), cy = clamp(p.y - BY, 20, BH - 20);
    const n = this.add(() => { m.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU, r = o.r * (1 + Math.sin(i * 2.3) * 0.05); m.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } m.fill(); }); hiss(900, { to: 2400, dur: 0.3, vol: 0.12 }); void this.tween(o, { r: 330 }, 0.45, ease.in).then(() => { n.dead = true; this.settle(w); });
  }
  private settle(w: Wipe) { if (this.wipe !== w) return; this.wipe = null; bell(523 * 2 ** (pick([0, 4, 7, 9]) / 12), 0.3); this.glad = Math.max(this.glad, 0.5); fx.sparkle(this.pn.x, this.pn.y - 110 * this.S, '#fff2b0', 14, 420); }
  /** Svampen gnides hen over ponyen. */
  private rub(c: Carry) {
    const y = c.y - 26; if (!this.over(c.x, y, 10)) return; const p = this.local(c.x, y);
    if (!c.done) { c.done = true; const s = c.go(); if (JSON.stringify(s) === JSON.stringify(this.spec)) return; this.change(s, 'pensel'); }
    const w = this.wipe; if (!w || w.auto) return; const m = w.mask.getContext('2d')!, mx = p.x - BX, my = p.y - BY; m.fillStyle = '#fff'; m.beginPath(); m.arc(mx, my, 34, 0, TAU); m.fill();
    const cols = Math.ceil(BW / 10); for (const i of w.left) if (dist((i % cols) * 10 + 5, Math.floor(i / cols) * 10 + 5, mx, my) < 36) w.left.delete(i);
    if (this.t - c.last > 0.12) { c.last = this.t; hiss(rand(1500, 1100), { dur: 0.09, vol: 0.12, q: 0.8 }); const col = c.go(); fx.emit({ x: c.x, y, vx: rand(60, -60), vy: rand(60, 0), g: 700, life: 0.6, size: rand(16, 9), color: this.tab === 'krop' ? col.body : col.mane, kind: 'drop' }); }
    if (w.left.size < w.cells.size * 0.3) this.fillUp(c.x, y);
  }
  private random() {
    const m = pick(MANE), s: PonySpec = { body: pick(BODY), mane: m, mane2: pick(MANE.filter((c) => c !== m)), style: pick(STYLES), pattern: pick(PATTERNS) }; if (Math.random() < 0.4) s.horn = true; if (Math.random() < 0.4) s.wings = true; if (Math.random() < 0.3) s.crown = true; if (Math.random() < 0.35) s.bow = this.colorOf('bow'); if (Math.random() < 0.25) s.cape = this.colorOf('cape'); if (Math.random() < 0.35) s.sparkle = true; this.bowC++; this.capeC++;
    this.wipe = null; sfx.magic(); this.hop = 1; this.change(s, 'ring');
  }

  // ---- Finale ----
  private async finish() {
    if (this.finale) return; if (this.carry) this.drop(this.carry); this.wipe = null; const { w } = this, n = this.pn; this.finale = { t: 0, next: 1.5, row: false }; n.enabled = false;
    for (const t of [...this.trays, ...this.opts]) { t.enabled = false; void this.tween(t, (t as Node & { out?: number }).out! < 0 ? { x: t.x - 330 } : { x: t.x + this.panel + 80 }, 0.45, ease.in).then(() => (t.dead = true)); } this.opts = []; this.trays = [];
    sfx.fanfare(); if (this.face < 0) this.spin(); this.glad = 0.8; await this.wait(0.75);
    // Ud til højre og ind igen på løberen
    this.walk = 1; sfx.clop(); await this.tween(n, { x: w + 330 }, 0.85, ease.in); n.x = -330; void this.trot(1.7); await this.tween(n, { x: this.px }, 1.7, ease.out);
    this.walk = 0; this.glad = 2.2; sfx.neigh(); fx.confetti(w, 100); for (let i = 0; i < 4; i++) this.flash(); n.poke(6);
    const i = keepPony(this.spec); await this.after(say('pony.faerdig'));
    this.finale.row = true; n.enabled = true; void this.tween(n, { y: this.h * 0.77, scale: 0.88 }, 0.5, ease.inOut);
    envRow(this, 'pony:' + i, this.h - 12, 16, w - 16, 1200); void say('papir.hvor');
    const again = this.button('again', PAL.yellow, 72, 214, () => { this.fresh(); void this.restart(); }, 1.1); again.scale = 0; void this.tween(again, { scale: 1.1 }, 0.4, ease.back); this.fresh();
  }
  private fresh() { this.past = []; work = blank(); store.draft = null; save(); }
  private async trot(s: number) { for (let t = 0; t < s; t += 0.6) { sfx.clop(); await this.wait(0.6); } }
  private restart() { for (const n of this.nodes) if (n.tag !== 'btn-home') n.dead = true; this.nodes = this.nodes.filter((n) => !n.dead); this.finale = null; this.flashes = []; this.told.clear(); this.lok = 0; this.tab = 'krop'; this.setup(); this.pn.x = -300; this.walk = 1; sfx.clop(); return this.tween(this.pn, { x: this.px }, 1, ease.out).then(() => { this.walk = 0; }); }
  private flash() { this.flashes.push({ x: rand(this.w * 0.97, this.w * 0.03), y: this.h * rand(0.74, 0.5), t: 0, s: rand(1.3, 0.7) }); if (Math.random() < 0.6) hiss(5200, { to: 2600, dur: 0.07, vol: 0.12 }); }

  update(dt: number) {
    const c = this.carry, k = 1 - Math.exp(-24 * dt);
    if (c) {
      if (c.far || c.kind === 'farve' || c.kind === 'pynt') { c.n.x += (c.x - c.n.x) * k; c.n.y += (c.y - 40 - c.n.y) * k; c.n.scale = lerp(c.n.scale, c.kind === 'pynt' ? 1.35 : 1.2, k); }
      if (c.far && c.kind === 'farve') this.rub(c);
      if (c.far && c.kind === 'boerste') { c.n.rot = Math.sin(this.t * 16) * 0.12; if (this.over(c.x, c.y - 40, 10)) { const v = dist(c.x, c.y, c.sx, c.sy); if (v > 14) { this.comb(c.x, c.y - 40, Math.min(0.08, v / 900)); if (this.t - c.last > 0.16) { c.last = this.t; hiss(rand(3000, 2400), { dur: 0.13, vol: 0.12, q: 0.5 }); } c.sx = c.x; c.sy = c.y; } } }
    }
    const m = this.mouth(), near = c?.kind === 'gulerod' && dist(c.n.x, c.n.y, m.x, m.y) < 260; this.chew = Math.max(0, this.chew - dt); this.glad = Math.max(0, this.glad - dt); this.hop = Math.max(0, this.hop - dt * 2.4); this.shine = Math.max(0, this.shine - dt * 0.12);
    this.open += ((this.chew ? 0.35 + 0.35 * Math.sin(this.t * 24) : near ? 1 : this.glad ? 0.7 : 0) - this.open) * (1 - Math.exp(-20 * dt));
    const f = c ? { x: c.n.x, y: c.n.y } : this.finger && this.t - this.finger.t < 2.5 ? this.finger : null, lx = f ? clamp(((f.x - this.pn.x) / 260) * this.face, -1, 1) : Math.sin(this.t * 0.6) * 0.5, ly = f ? clamp((f.y - (this.pn.y - 150 * this.S)) / 260, -1, 1) : 0;
    this.look.x += (lx - this.look.x) * (1 - Math.exp(-8 * dt)); this.look.y += (ly - this.look.y) * (1 - Math.exp(-8 * dt));
    const v = this.finale; if (v) { v.t += dt; if (v.t > v.next && (!v.row || Math.random() < 0.3)) { v.next = v.t + rand(0.32, 0.1) * (v.row ? 4 : 1); this.flash(); } }
    for (const q of this.flashes) q.t += dt; this.flashes = this.flashes.filter((q) => q.t < 0.45);
    for (const t of this.thumbs) { const s = t.s(), key = JSON.stringify(s); if (key === t.key || this.wipe) continue; t.key = key; const g = t.c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, t.c.width, t.c.height); g.translate(t.c.width / 2 + (t.mid < 120 ? -18 : 8) * t.k, t.c.height / 2 + t.mid * t.k); g.scale(t.k, t.k); pony(g, { t: 1 }, s); break; }
  }

  // ---- Tegning ----
  private life() { return { t: this.t, look: this.look, open: this.open, happy: this.glad > 0 && !this.chew, walk: this.walk, air: this.hop > 0.9 && !!this.spec.wings, seed: 0 }; }
  private onLayer(g: G, s: PonySpec) { const k = this.layer.width / BW; g.save(); g.setTransform(k, 0, 0, k, -BX * k, -BY * k); pony(g, this.life(), s); g.restore(); }
  private drawPony(g: G) {
    const up = Math.abs(Math.sin(Math.min(1, this.hop) * Math.PI)) * 46, f = Math.abs(this.face) < 0.14 ? 0.14 * Math.sign(this.face || 1) : this.face;
    g.save(); g.translate(0, -up); g.scale(this.S * f, this.S); const w = this.wipe;
    pony(g, this.life(), w ? w.from : this.spec);
    if (w) { const l = this.layer.getContext('2d')!; l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, this.layer.width, this.layer.height); this.onLayer(l, this.spec); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'destination-in'; l.drawImage(w.mask, 0, 0, this.layer.width, this.layer.height); l.globalCompositeOperation = 'source-over'; g.drawImage(this.layer, BX, BY, BW, BH); }
    if (this.shine > 0.1) for (let i = 0; i < 6; i++) { const a = Math.sin(this.t * 4 + i * 1.7) * this.shine; if (a < 0.1) continue; g.save(); g.translate([-52, -30, -70, 6, -84, -44][i], [-170, -128, -110, -196, -66, -90][i]); g.scale(a, a); g.beginPath(); starPath(g, 13, 0.24, 4); g.fillStyle = '#fffdf0'; g.fill(); g.restore(); }
    g.restore();
  }
  drawBack(g: G) {
    super.drawBack(g); const { w, h } = this;
    // Spejlet: ponyen set lidt længere væk, bag glasset
    if (!this.finale) {
      const f = h * 0.77, mw = Math.min(520, w * 0.44), mh = f - 128, x = w / 2 - mw / 2, y = f - 26 - mh, r = mw / 2, k = this.S * 0.62;
      g.save(); g.beginPath(); g.moveTo(x, f - 26); g.lineTo(x, y + r); g.arc(x + r, y + r, r, Math.PI, 0); g.lineTo(x + mw, f - 26); g.closePath(); g.clip();
      g.globalAlpha = 0.5; g.translate(this.px + (this.pn.x - this.px) * 0.7 - this.face * mw * 0.21, f - 96 - Math.abs(Math.sin(Math.min(1, this.hop) * Math.PI)) * 30); g.scale(this.face * -1, 1);
      g.translate(0, -118 * k); live(g, 'pon-spejl', 320 * k, 290 * k, (q) => { q.translate(0, 118 * k); q.scale(k, k); pony(q, this.life(), this.spec); }); g.restore();
    }
    const v = this.finale; if (v) { // Rød løber
      const p = ease.inOut(clamp(v.t / 0.8)), y = h * 0.895; g.save(); g.beginPath(); g.rect(0, 0, w * p, h); g.clip(); fill(g, box(-20, y - 40, w + 40, 88, 6), 'rgba(140,40,80,.25)'); clay(g, box(-20, y - 46, w + 40, 86, 4), '#ff5f7e', y - 46, y + 40, 6); for (const d of [-34, 26]) line(g, '#ffd76a', 6, (q) => { q.moveTo(0, y + d); q.lineTo(w, y + d); }); g.restore();
      if (p < 1) { clay(g, oval(w * p, y - 4, 20, 46), '#e24a6a', y - 50, y + 42, 5); }
    }
  }
  drawFront(g: G) {
    for (const q of this.flashes) { const a = 1 - q.t / 0.45, s = q.s * (0.6 + q.t * 2.4); g.save(); g.translate(q.x, q.y); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 190 * s); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.3, `rgba(255,250,225,${a * 0.5})`); gr.addColorStop(1, 'rgba(255,250,225,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 190 * s, 0, TAU); g.fill(); g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); starPath(g, 88 * s, 0.1, 4); g.fill(); g.restore(); }
  }
  private tabArt(g: G, t: Tab) {
    const s = this.spec; disc(g, 'fane' + t + (t === 'krop' ? s.body : t === 'manke' ? s.mane + s.mane2 : ''), { krop: '#7fcfe8', manke: '#ff8fba', frisure: '#b48aec', moenster: '#7ecb8a', pynt: '#ff9a5d' }[t], 48, (q) => {
      if (t === 'krop') { q.save(); q.scale(0.62, 0.62); spongeArt(q, s.body); q.restore(); }
      else if (t === 'manke') { q.save(); q.scale(0.8, 0.8); lockArt(q, s.mane, false); q.restore(); }
      else if (t === 'frisure') { const W = '#fffaf0'; q.save(); q.rotate(0.6); for (const d of [-1, 1]) { line(q, W, 8, (p) => { p.moveTo(d * 11, 9); p.lineTo(d * -8, -33); }); q.strokeStyle = PAL.yellow; q.lineWidth = 7; q.stroke(circle(d * 14, 21, 10)); } fill(q, circle(0, -11, 4), INK); q.restore(); }
      else if (t === 'moenster') { q.save(); q.beginPath(); starPath(q, 20); q.translate(-12, -8); q.beginPath(); starPath(q, 20); q.fillStyle = '#fffaf0'; q.fill(); q.restore(); q.save(); q.translate(16, 12); q.beginPath(); heartPath(q, 14); q.fillStyle = PAL.pink; q.fill(); q.restore(); fill(q, circle(-14, 24, 8), PAL.yellow); fill(q, circle(18, -20, 7), '#fffaf0'); }
      else { q.save(); q.translate(0, -3); q.scale(0.62, 0.62); icon(q, 'krone'); q.restore(); }
    });
  }
}
/** Her lander pynten (ponykoordinater). */
const SPOT: Record<Deco, [number, number]> = { horn: [42, -196], wings: [-36, -96], crown: [16, -204], bow: [-18, -186], cape: [-36, -86], sparkle: [0, -110] };

// ---- Tingene i salonen ----
function potArt(g: G, c: string, r: number) { sprite(g, 'pon-pot' + c + Math.round(r), 120, 120, (q) => { clay(q, circle(0, 0, r), '#fffaf6', -r, r, r * 0.14); clay(q, circle(0, 0, r * 0.82), c, -r * 0.82, r * 0.82, 5); line(q, light(c, 0.35), r * 0.1, (p) => p.arc(r * 0.06, r * 0.1, r * 0.5, 2.6, 4.9)); gloss(q, -r * 0.3, -r * 0.45, r * 0.24, r * 0.11, -0.5, 0.6); }, 1.1); }
function spongeArt(g: G, c: string) {
  sprite(g, 'pon-svamp' + c, 170, 170, (q) => {
    const top = path((p) => { p.moveTo(-50, -4); p.bezierCurveTo(-58, -44, -26, -52, -6, -44); p.bezierCurveTo(14, -56, 56, -46, 50, -4); p.closePath(); }); clay(q, top, '#ffe08a', -50, 0, 5); q.save(); q.clip(top); for (const [x, y, r] of [[-30, -24, 5], [-10, -32, 4], [12, -26, 6], [32, -30, 4], [26, -14, 4], [-20, -12, 3.5], [2, -14, 4]]) fill(q, oval(x, y, r, r * 0.8), 'rgba(176,120,30,.35)'); q.restore();
    clay(q, path((p) => { p.moveTo(-52, -8); p.lineTo(52, -8); p.bezierCurveTo(58, 14, 50, 22, 42, 22); p.bezierCurveTo(38, 22, 38, 40, 30, 40); p.bezierCurveTo(22, 40, 26, 22, 16, 22); p.bezierCurveTo(8, 22, 10, 50, 0, 50); p.bezierCurveTo(-10, 50, -8, 22, -18, 22); p.bezierCurveTo(-26, 22, -24, 34, -32, 34); p.bezierCurveTo(-40, 34, -38, 20, -46, 18); p.bezierCurveTo(-54, 14, -56, 4, -52, -8); }), c, -8, 50, 5); gloss(q, -30, 2, 12, 4, 0, 0.55);
  });
}
function lockArt(g: G, c: string, flip: boolean) { g.save(); if (flip) g.scale(-1, 1); sprite(g, 'pon-lok' + c, 110, 120, (q) => { const p = path((k) => { k.moveTo(-14, -40); k.bezierCurveTo(34, -44, 34, -6, 10, 2); k.bezierCurveTo(-8, 10, 0, 30, 24, 30); k.bezierCurveTo(4, 48, -34, 38, -28, 6); k.bezierCurveTo(-24, -12, -4, -16, -14, -40); }); clay(q, p, c, -42, 42, 6); q.save(); q.clip(p); line(q, light(c, 0.4), 5, (k) => { k.moveTo(-4, -36); k.bezierCurveTo(22, -26, 10, -6, -6, 0); k.bezierCurveTo(-22, 10, -14, 30, 6, 34); }); line(q, dark(c, 0.14), 4, (k) => { k.moveTo(8, -38); k.bezierCurveTo(32, -20, 18, -4, 2, 4); }); q.restore(); }); g.restore(); }
function brushArt(q: G) { q.rotate(0.5); clay(q, box(-11, 6, 22, 58, 11), '#ff8fba', 6, 64, 4); clay(q, path((p) => { p.moveTo(-27, 12); p.bezierCurveTo(-36, -20, -30, -60, 0, -60); p.bezierCurveTo(30, -60, 36, -20, 27, 12); p.quadraticCurveTo(0, 22, -27, 12); }), '#ff8fba', -60, 18, 6); fill(q, path((p) => p.ellipse(0, -22, 20, 29, 0, 0, TAU)), '#fff3dc'); for (let y = -2; y < 3; y++) for (let x = -1; x < 2; x++) if (Math.abs(y) < 2 || !x) line(q, '#b0724f', 5, (p) => { p.moveTo(x * 11, -22 + y * 11); p.lineTo(x * 11 + 0.1, -22 + y * 11); }); q.save(); q.translate(0, 48); q.beginPath(); heartPath(q, 7); q.fillStyle = '#fffaf0'; q.fill(); q.restore(); }
function carrotArt(q: G) { q.rotate(0.7); for (const [r, h, c] of [[-0.45, 34, '#4fae5a'], [0.4, 34, '#4fae5a'], [0, 42, '#66c46d']] as const) { q.save(); q.translate(0, -34); q.rotate(r); clay(q, path((p) => { p.moveTo(-3, 4); p.bezierCurveTo(-16, -12, -9, -h, 0, -h); p.bezierCurveTo(9, -h, 16, -12, 3, 4); p.closePath(); }), c, -h, 4, 3); q.restore(); } clay(q, path((p) => { p.moveTo(-22, -28); p.bezierCurveTo(-18, -42, 18, -42, 22, -28); p.bezierCurveTo(24, 6, 10, 40, 0, 58); p.bezierCurveTo(-10, 40, -24, 6, -22, -28); }), '#ff9a3d', -38, 58, 6); for (const [x, y, l] of [[-19, -14, 14], [18, -2, -13], [-14, 12, 11], [10, 26, -9]]) line(q, '#e07a22', 4, (p) => { p.moveTo(x, y); p.lineTo(x + l, y + 2); }); gloss(q, -9, -22, 4, 10, 0.1, 0.5); }
function decoArt(g: G, k: Deco, c: string, t: number) {
  sprite(g, 'pon-pynt' + k + (k === 'bow' || k === 'cape' ? c : ''), 150, 150, (q) => {
    if (k === 'crown') { q.scale(0.95, 0.95); icon(q, 'krone'); }
    else if (k === 'horn') { q.rotate(0.24); const p = path((m) => { m.moveTo(-20, 42); m.quadraticCurveTo(-13, -8, -5, -48); m.quadraticCurveTo(0, -58, 5, -48); m.quadraticCurveTo(13, -8, 20, 42); m.quadraticCurveTo(0, 52, -20, 42); }); clay(q, p, '#ffd667', -54, 48, 6); q.save(); q.clip(p); for (let i = 0; i < 5; i++) line(q, '#fff3c4', 7, (m) => { m.moveTo(-24, 36 - i * 20); m.lineTo(24, 24 - i * 20); }); q.restore(); }
    else if (k === 'wings') for (const s of [-1, 1]) { q.save(); q.scale(s, 1); for (const [r, l, w, v] of [[0.75, 50, 14, '#d8ecff'], [0.2, 60, 16, '#e9f4ff'], [-0.4, 62, 18, '#ffffff']] as const) { q.save(); q.translate(4, 14); q.rotate(r); clay(q, path((m) => { m.moveTo(0, -w * 0.4); m.bezierCurveTo(l * 0.4, -w * 1.2, l, -w, l, 0); m.bezierCurveTo(l, w, l * 0.4, w * 1.1, 0, w * 0.5); m.closePath(); }), v, -w, w, 4); q.restore(); } q.restore(); }
    else if (k === 'bow') { for (const s of [-1, 1]) { clay(q, path((m) => { m.moveTo(0, 0); m.bezierCurveTo(s * 20, -40, s * 58, -42, s * 55, -4); m.bezierCurveTo(s * 58, 32, s * 20, 30, 0, 0); }), c, -38, 28, 5); clay(q, path((m) => { m.moveTo(s * 2, 8); m.lineTo(s * 30, 46); m.lineTo(s * 14, 44); m.lineTo(s * 8, 54); m.closePath(); }), dark(c, 0.08), 8, 54, 3); } clay(q, circle(0, 0, 14), light(c, 0.12), -14, 14, 4); }
    else if (k === 'cape') { clay(q, path((m) => { m.moveTo(-22, -46); m.quadraticCurveTo(0, -34, 22, -46); m.bezierCurveTo(34, -10, 48, 26, 56, 44); m.quadraticCurveTo(36, 40, 28, 54); m.quadraticCurveTo(12, 42, 0, 54); m.quadraticCurveTo(-12, 42, -28, 54); m.quadraticCurveTo(-36, 40, -56, 44); m.bezierCurveTo(-48, 26, -34, -10, -22, -46); }), c, -46, 54, 7); for (const s of [-1, 1]) line(q, dark(c, 0.13), 4, (m) => { m.moveTo(s * 8, -30); m.quadraticCurveTo(s * 14, 10, s * 22, 38); }); q.save(); q.translate(0, -42); q.beginPath(); starPath(q, 15); q.fillStyle = light(c, 0.55); q.fill(); q.restore(); }
  });
  if (k === 'sparkle') for (const [i, x, y, r] of [[0, -20, -22, 26], [1, 26, -4, 20], [2, -8, 26, 18], [3, 30, -40, 12], [4, -42, 14, 11]] as const) { const a = 0.75 + 0.35 * Math.sin(t * 4 + i * 1.6); g.save(); g.translate(x, y); g.scale(a, a); g.beginPath(); starPath(g, r, 0.3, 4); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = g.fillStyle = ['#ffcb3a', '#ff9ccb', '#7fd3f7', '#ffe08a', '#c9a8ff'][i]; g.stroke(); g.fill(); g.restore(); }
}
