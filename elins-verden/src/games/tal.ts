import { Game, type BotMove, type Pt } from '../scenes/game';
import { Node, type G, type Scene } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { bell, hiss, say, sfx, speaking, tone, type Line } from '../engine/audio';
import { INK, PAL, box, circle, clay, fill, line, oval, path, poly, shadow, sprite, live } from '../art/kit';
import { Elin, drawElin } from '../art/elin';
import { drawDryp } from '../art/dryp';
import { TAU, alpha, clamp, dark, ease, lerp, light, mix, pick, rand, sample, shuffle } from '../engine/util';
import { nyt, store } from '../store';
import { sprite2 } from '../art/places';
import { stiBack } from '../art/tal';
import { num, type WordId } from '../words';
import { DrypTur } from './dryptur';

// ---- Fælles for talspillene (bruges også af killingerne) ----
export const digits = (g: G, s: string | number, x: number, y: number, size: number, c = INK) => { g.fillStyle = c; g.font = `700 ${size}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(s), x, y + size * 0.04); };
/** Første ord på listen, som ikke allerede er klistermærke. */
export const treatOf = (l: WordId[]) => shuffle(l).find((w) => !store.stickers.includes(w)) ?? pick(l);
/** Prikker i rækker à fem, så femmeren kan ses med det samme. */
export function fives(g: G, n: number, x: number, y: number, r: number, c: string) {
  const rows = Math.ceil(n / 5);
  for (let i = 0; i < n; i++) fill(g, circle(x + ((i % 5) - (Math.min(5, n - Math.floor(i / 5) * 5) - 1) / 2) * r * 2.5, y + (Math.floor(i / 5) - (rows - 1) / 2) * r * 2.6, r), c);
}
/** Talbrik, 128 × 140, centreret. */
export function plate(g: G, n: number, c: string, dots: boolean) {
  sprite(g, `tal-brik${n}${c}${dots}`, 160, 180, (q) => {
    shadow(q, 0, 72, 70, 0.22); clay(q, box(-64, -70, 128, 140, 32), c, -70, 70, 8); fill(q, box(-51, -58, 102, 114, 24), 'rgba(255,250,240,.93)');
    digits(q, n, 0, dots ? -18 : 0, dots ? 66 : 84); if (dots) fives(q, n, 0, 32, n > 10 ? 4.3 : n > 5 ? 6 : 7.5, dark(c, 0.12));
  });
}
/** Tallet over det, der bliver talt. */
export const badge = (g: G, n: number) => sprite(g, 'kil-no' + n, 90, 100, (c) => { fill(c, poly(-10, 22, 10, 22, 0, 42), '#ffcb3a'); clay(c, circle(0, 0, 30), '#ffcb3a', -30, 30, 4); fill(c, circle(0, 0, 23), '#fffaf0'); digits(c, n, 0, 1, n > 9 ? 29 : 35); });
/** Vent, til der ikke tales, så spillet ikke klipper sig selv over. */
export const quiet = async (s: Scene) => { while (speaking) await s.wait(0.05); };
/** Sekunder pr. tal, når der tælles højt. Langsomt nok til, at barnet kan pege med. */
export const BEAT = 0.78;
/** En figur, der hopper i buer. Et nyt hop tager over midt i det gamle, så hurtige fingre ikke skal vente. */
export class Hopper extends Node {
  lift = 0; private job = 0;
  /** over = nå frem over målet, før der falder ned (fx ned i en kasse). */
  leap(s: Scene, x: number, y: number, dur = 0.28, h = 70, over = false) {
    const me = ++this.job, o = { p: 0 }, l0 = this.lift, x0 = this.x, y0 = this.y + l0;
    this.update = () => { if (me !== this.job) return; const p = o.p; this.lift = l0 * (1 - p) + 4 * h * p * (1 - p); this.x = lerp(x0, x, over ? 1 - (1 - p) ** 2.4 : p); this.y = lerp(y0, y, p) - this.lift; };
    return s.tween(o, { p: 1 }, dur, ease.lin).then(() => { if (me !== this.job) return; this.update = undefined; this.lift = 0; this.x = x; this.y = y; this.poke(8); });
  }
}

// ---- Terningen: en rigtig 3D-terning. x mod højre, y op, z mod barnet ----
type M = number[];
const mul = (a: M, b: M): M => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]));
const turn = (axis: 'x' | 'y' | 'z', a: number): M => { const c = Math.cos(a), s = Math.sin(a); return axis === 'x' ? [1, 0, 0, 0, c, -s, 0, s, c] : axis === 'y' ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, -s, 0, s, c, 0, 0, 0, 1]; };
/** Normal, to akser i fladen og antal øjne. Modstående sider giver syv. */
const SIDES: [M, M, M, number][] = [[[0, 1, 0], [1, 0, 0], [0, 0, 1], 1], [[0, -1, 0], [1, 0, 0], [0, 0, -1], 6], [[1, 0, 0], [0, 0, -1], [0, -1, 0], 2], [[-1, 0, 0], [0, 0, 1], [0, -1, 0], 5], [[0, 0, 1], [1, 0, 0], [0, -1, 0], 3], [[0, 0, -1], [-1, 0, 0], [0, -1, 0], 4]];
const PIP: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const at = (m: M, v: M): M => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

class Die {
  m: M = turn('x', 0); pitch = 0.62; yaw = -0.5; lift = 0; value = 1; used = 0; busy = false; held = false; ready = false; shown = false; /** Pil over terningen: 1 = frem, −1 = tilbage. */ pil = 0;
  node: Node; homeX: number; private restX: number;
  constructor(private s: Tal, x: number, y: number, public r: number, public body: string, public ink: string, private low: boolean, tag: string) {
    this.homeX = this.restX = x;
    this.node = s.add((g) => this.draw(g), { x, y, z: 60, hitW: r * 2 + 56, hitH: r * 2 + 70, hitY: -r * 0.9, tag });
    this.node.update = () => {
      if (this.held) { this.lift = lerp(this.lift, 70, 0.25); this.yaw = -0.5 + Math.sin(s.t * 46) * 0.22; this.pitch = 0.62 + Math.cos(s.t * 39) * 0.2; if (Math.random() < 0.16) sfx.tick(); }
      else if (this.ready) { const b = (s.t * 0.9 + (x > this.r * 9 ? 0.12 : 0)) % 1; this.lift = b < 0.36 ? Math.sin((b / 0.36) * Math.PI) * 26 : 0; this.yaw = -0.5 + Math.sin(s.t * 2.2) * 0.12; }
    };
  }
  /** Level 1 har kun 1, 2 og 3 – hver to gange. */
  private eyes(v: number) { return this.low ? ((v - 1) % 3) + 1 : v; }
  private top(m: M) { let b = 0, k = 0; SIDES.forEach(([n], i) => { const y = at(m, n)[1]; if (y > b) { b = y; k = i; } }); return k; }
  invite(on = true) { this.ready = on; if (on) { this.shown = false; this.used = 0; void this.s.tween(this as Die, { pitch: 0.62, yaw: -0.5 }, 0.3); this.slide(); } else this.lift = 0; }
  /** Skub terningen hen, hvor der er plads. Uden x: hjem. */
  slide(x = this.homeX, scale = 1) { this.restX = x; void this.s.tween(this.node, { x, scale }, 0.35, ease.inOut); }
  /** Kastet: tre hop, og i hvert hop drejer terningen et helt antal kvarte omgange, så den altid lander på en flade. */
  async roll(want: number, dx = 0, quick = false) {
    this.busy = true; this.ready = this.held = this.shown = false; this.used = 0; this.value = want;
    const s = this.s, n = this.node, dir = dx < -8 ? 1 : -1, q = Math.PI / 2;
    const segs = quick ? [[0.3, 90], [0.19, 30]] : [[0.4, 130], [0.27, 52], [0.17, 16]];
    let plan: ['x' | 'z', number][] = [];
    for (let t = 0; t < 400; t++) {
      plan = segs.map((_, i) => { const x = i && Math.random() < 0.4; return [x ? 'x' : 'z', (x ? pick([-1, 1]) : dir * pick(i ? [1, 2] : [1, 2, 3])) * q]; });
      if (this.eyes(SIDES[this.top(plan.reduce((m, [a, v]) => mul(turn(a, v), m), this.m))][3]) === want) break;
    }
    this.yaw = -0.5; this.pitch = 0.62; hiss(500, { to: 1500, dur: 0.25, vol: 0.12 });
    void s.tween(n, { x: this.restX + clamp(dx * 0.4, -60, 60) + rand(12, -12) }, segs.reduce((a, b) => a + b[0], 0), ease.out);
    for (let i = 0; i < segs.length; i++) {
      const [dur, h] = segs[i], [a, v] = plan[i], m0 = this.m, l0 = this.lift, o = { p: 0 }, upd = n.update;
      n.update = () => { this.lift = l0 * (1 - o.p) + 4 * h * o.p * (1 - o.p); this.m = mul(turn(a, v * o.p), m0); };
      await s.tween(o, { p: 1 }, dur, ease.lin);
      n.update = upd; this.lift = 0; this.m = mul(turn(a, v), m0).map(Math.round); n.poke(7 - i * 2); this.knock(0.5 - i * 0.13);
      fx.puff(n.x, n.y, '#fff6e6', 3);
    }
    // Vend den øverste side helt mod barnet, så kun ét antal øjne kan ses.
    this.shown = true; void s.tween(n, { scale: 1.12 }, 0.25, ease.back);
    await s.tween(this as Die, { pitch: Math.PI / 2, yaw: 0 }, 0.22, ease.inOut);
    this.busy = false;
  }
  private knock(v: number) { tone(rand(300, 250), { to: 130, dur: 0.07, vol: v }); hiss(1300, { dur: 0.04, vol: v * 0.5, q: 2 }); }
  private draw(g: G) {
    const { r, body, ink } = this, R = mul(turn('x', this.pitch), mul(turn('y', this.yaw), this.m)), k = clamp(1 - this.lift / 260, 0.35);
    shadow(g, 0, 2, r * 1.5 * k, 0.32 * k);
    const up = this.top(this.m), rho = r * 0.34, vis = SIDES.map((f, i) => ({ f, i, n: at(R, f[0]) })).filter((v) => v.n[2] > 0.02);
    g.save(); g.translate(0, -r * lerp(1.12, 1, this.pitch / 1.57) - this.lift);
    // Den runde krop: fladernes hjørner trukket ind og en tyk, rund streg udenpå
    g.lineJoin = 'round'; g.lineWidth = rho * 2; g.strokeStyle = g.fillStyle = dark(body, 0.1);
    for (const { f } of vis) { g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = at(R, [0, 1, 2].map((j) => (f[0][j] + f[1][j] * a + f[2][j] * b) * (r - rho))); g.lineTo(p[0], -p[1]); } g.closePath(); g.fill(); g.stroke(); }
    for (const { f, i, n } of vis) {
      const u = at(R, f[1]), v = at(R, f[2]), lum = clamp(n[0] * -0.35 + n[1] * 0.75 + n[2] * 0.55), s = r * 0.93;
      g.save(); g.transform(u[0], -u[1], v[0], -v[1], n[0] * r, -n[1] * r);
      fill(g, box(-s, -s, s * 2, s * 2, r * 0.36), mix(dark(body, 0.08), light(body, 0.45), lum));
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = r * 0.05; g.stroke(box(-s * 0.95, -s * 0.95, s * 1.9, s * 1.9, r * 0.33));
      const e = this.eyes(f[3]), pr = r * (e > 3 ? 0.17 : 0.2);
      PIP[e].forEach(([x, y], j) => {
        const gone = this.shown && i === up && j < this.used, px = x * r * 0.5, py = y * r * 0.5;
        fill(g, circle(px, py, pr), gone ? alpha(ink, 0.16) : ink);
        if (!gone) fill(g, oval(px - pr * 0.3, py - pr * 0.35, pr * 0.34, pr * 0.24, -0.6), 'rgba(255,255,255,.5)');
      });
      g.restore();
    }
    g.restore();
    if (this.pil) { g.save(); g.translate(0, -r * 2.75 + Math.sin(this.s.t * 4) * 3); g.scale(this.pil, 1); clay(g, poly(-30, -11, 2, -11, 2, -27, 36, 0, 2, 27, 2, 11, -30, 11), this.pil > 0 ? PAL.pink : PAL.blue, -27, 27, 5); g.restore(); }
  }
}

// ---- Brættet ----
type Kraft = 'bue' | 'pyt' | 'stjerne';
interface Field { n: number; x: number; y: number; node: Node; lit: number; gap: boolean; kind: '' | Kraft; /** Nogen har peget her. */ mark?: string }
interface Runner { who: 'elin' | 'dryp'; pos: number; n: Hopper; happy: number }
/** Hvad terningerne betyder: én; to lagt sammen; vælg én af to; dobbelt op; én frem og én tilbage. */
export type Slag = 'en' | 'to' | 'vaelg' | 'dobbelt' | 'minus';
/** Løbets form skifter fra løb til løb. hop = barnet hopper selv, ellers peger det først. huller: 1 = fire tal er væk, 2 = næsten alle. */
interface Form { hop?: boolean; slag: Slag[]; huller?: number }
const RULES: { N: number; max: number; former: Form[] }[] = [
  { N: 10, max: 3, former: [{ hop: true, slag: ['en'] }, { slag: ['en'] }] },
  { N: 10, max: 6, former: [{ hop: true, slag: ['en'] }, { slag: ['en'] }] },
  { N: 20, max: 6, former: [{ slag: ['en'] }, { slag: ['vaelg'] }] },
  { N: 20, max: 6, former: [{ slag: ['to'] }, { slag: ['vaelg'] }] },
  { N: 20, max: 6, former: [{ slag: ['to'], huller: 1 }, { slag: ['dobbelt'], huller: 1 }] },
  { N: 20, max: 6, former: [{ slag: ['dobbelt', 'vaelg'] }, { slag: ['vaelg', 'to'], huller: 1 }] },
  { N: 20, max: 6, former: [{ slag: ['minus', 'dobbelt'] }, { slag: ['vaelg', 'minus'] }] },
  { N: 20, max: 6, former: [{ slag: ['to', 'minus'], huller: 2 }, { slag: ['vaelg', 'dobbelt'], huller: 2 }] },
];
/** Én tone pr. femmer, så strukturen 5-10-15-20 kan ses. */
const TONES = ['#ffd6a3', '#b9e6bb', '#b7dbff', '#e2ccfa'];
const RAIN = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue];

/**
 * Dryps øjne. Barnets terning er ærlig; Dryps vælges, så løbet er tæt, og barnet vinder cirka seks af ti gange.
 * me/her = felter, N = målet, win = om barnet helst skal vinde.
 */
export function drypLuck(me: number, her: number, N: number, lo: number, hi: number, win: boolean) {
  const all = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), rest = N - me;
  if (!win && rest <= hi && N - her <= hi) return Math.max(lo, rest);
  const calm = all.filter((v) => me + v < N), ok = calm.length ? calm : all;
  const goal = her + rand(win ? 2 : 4, win ? -1.5 : 0);
  return [...ok].sort((a, b) => Math.abs(me + a - goal) - Math.abs(me + b - goal))[0];
}

/** Hoppestien: et lineært talbræt. Barnet hopper selv felt for felt, eller peger først på det felt, det tror, brikken lander på. */
export class Tal extends Game {
  id = 'tal' as const;
  rounds = 3; maxLevel = 8; canTurn = true;
  private lv = 1; private form: Form = RULES[0].former[0]; private slag: Slag = 'en'; private tilbage = 0; private igen = false; private tema = 'eng'; private N = 10; private P = 100; private H = 90;
  private fields: Field[] = []; private props: Node[] = [];
  private run_: Runner[] = [];
  private mine: Die[] = []; private his: Die[] = [];
  private phase: 'ro' | 'slå' | 'hop' | 'gæt' | 'vælg' | 'terning' | 'dryp' = 'ro';
  private valgt: Die | null = null; private turns = 0; private lost = 0;
  /** Brikken, der flyttes, feltet, den lander på, og feltet, barnet har peget på. */
  private mover!: Runner; private target = 0; private guess = 0; private jump = false;
  /** Skæve gæt i træk, og løbets regnskab: ture, ture med fejl og ture med hånden. */
  private skew = 0; private score = { n: 0, bad: 0, help: 0 };
  /** Næste felt blinker kun som hjælp. */
  private nudge = false; private landed = 0; private counting = 0; private gaps = 0;
  private want = 0; private chip: Node | null = null; private tur: DrypTur | null = null;
  /** Siges sammen med barnets næste besked, så det ikke bliver klippet over. */
  private tail: Line[] = []; private told: Partial<Record<Line, number>> = {};
  private now: Line[] = ['tal.velkommen'];
  private wake: (() => void) | null = null;
  private tokens: { n: Node; v: number }[] = [];
  private elin = new Elin(); private big!: Node;
  private grip: { id: number; x: number } | null = null; private touch = 0;
  private skip: (() => void) | null = null;

  setup() {
    // Fra andet besøg er tredje runde Dryps tur (se drypRound)
    this.tema = nyt('tal.tema', ['eng', 'strand', 'sne', 'aften']);
    this.rounds = this.level < 3 || (store.plays.tal ?? 0) > 1 ? 3 : 2;
    this.big = this.add((g) => { g.translate(0, -165); live(g, 'tal-elin', 380, 440, (q) => { q.translate(0, 165); this.elin.draw(q); }, 0.75); }, { x: this.w - 92, y: this.h - 26, z: 50, scale: 0.68, hitW: 150, hitH: 310, hitY: -150, tag: 'elin' });
    this.big.onDown = () => { this.elin.react('wave', 1.2); sfx.giggle(); };
    this.run_ = (['dryp', 'elin'] as const).map((who, i) => {
      const r: Runner = { who, pos: 0, happy: 0, n: null! };
      r.n = new Hopper((g) => {
        const up = r.n.lift / r.n.scale; shadow(g, 0, up + 4, 62, 0.28); g.save(); g.translate(0, -6);
        sprite(g, 'tal-fod' + who, 120, 50, (q) => { clay(q, oval(0, 2, 50, 17), who === 'elin' ? PAL.pink : '#7fb8f5', -15, 19, 4); fill(q, oval(0, -4, 42, 11), 'rgba(255,255,255,.3)'); });
        (who === 'elin' ? drawElin : drawDryp)(g, { t: this.t, seed: i * 2, happy: r.happy > 0, open: r.happy > 0 ? 0.7 : r.n.lift > 12 ? 0.5 : 0, look: { x: 0.8, y: 0.1 } }); g.restore();
      }, { x: -90, y: this.h * 0.5, z: 16 + i });
      this.nodes.push(r.n); return r;
    });
  }
  drawBack(g: G) { if (this.tema === 'eng') super.drawBack(g); else sprite2(g, 'bg-sti-' + this.tema, this.w, this.h, (q) => stiBack(q, this.w, this.h, this.tema)); }
  private get me() { return this.run_[1]; }
  private get foe() { return this.run_[0]; }
  async intro() { this.tell(['tal.velkommen']); }
  repeat() { void say(...this.now); }
  /** Siger l nu. Gentages opgaven, siges kun `again`. */
  private tell(l: Line[], again = l) { this.now = again; if (l.length) void this.ask(...l); }
  /** En replik, der kun skal høres de første gange. */
  private few(l: Line, n = 2): Line[] { return (this.told[l] = (this.told[l] ?? 0) + 1) <= n ? [l] : []; }

  private tal20 = Array.from({ length: 19 }, (_, i) => i + 1);
  private build() {
    const lv = this.lv = this.level, R = RULES[lv - 1], F = (this.form = R.former[+nyt('tal.form' + lv, ['0', '1'])]), to = F.slag.some((k) => k !== 'en'), two = R.N > 10, m = this;
    for (const f of this.fields) f.node.dead = true; for (const p of this.props) p.dead = true; for (const d of [...this.mine, ...this.his]) d.node.dead = true;
    this.N = R.N; this.H = two ? 78 : 96;
    const start = 98, P = this.P = Math.min(116, (this.w - start - 26) / 10), x0 = (this.w - start - P * 10) / 2 + start, y0 = two ? this.h * 0.325 : this.h * 0.485, gap = two ? 212 : 0;
    this.host.scale = two ? 0.68 : 0.78;
    // Regnbuer (to felter frem), vandpytter (ét tilbage) og stjerner (en tur til), aldrig så de fører til hinanden
    const kinds = new Map<number, Kraft>();
    for (const o of two ? [0, 10] : [0]) {
      const l = lv < 2 ? (Math.random() < 0.6 ? ['stjerne'] : []) : sample(['bue', 'pyt', 'stjerne'], 2), a = o + pick([2, 3, 4]); if (l.includes('bue')) kinds.set(a, 'bue');
      const fri = [6, 7, 8].map((v) => o + v).filter((v) => !kinds.has(a) || (v !== a + 2 && v !== a + 3)); if (l.includes('pyt')) kinds.set(pick(fri), 'pyt'); if (l.includes('stjerne')) kinds.set(pick(l.includes('pyt') ? [2, 3, 4].map((v) => o + v) : fri), 'stjerne');
    }
    const gaps = !F.huller ? [] : F.huller > 1 ? this.tal20.filter((v) => v % 5 && !kinds.has(v)) : sample([4, 5, 6, 7, 9, 11, 13, 14, 15, 16, 18].filter((v) => !kinds.has(v)), 4);
    this.props = [this.add((g) => sprite(g, `tal-sti${two}${this.w}`, this.w + 40, two ? 420 : 220, (q) => {
      for (const r of two ? [0, 1] : [0]) { q.save(); q.translate(0, two ? -106 + r * 212 : 0); const a = r ? x0 - this.w / 2 - 14 : 14 - this.w / 2, b = x0 + P * 10 - this.w / 2 + 12; fill(q, box(a + 6, 14, b - a - 12, m.H + 14, 50), 'rgba(46,31,71,.13)'); clay(q, box(a, -2, b - a, m.H + 18, [40, 40, 50, 50]), '#f3d6a0', -2, m.H + 16, 8); line(q, 'rgba(255,250,240,.5)', 4, (c) => { c.moveTo(a + 40, 5); c.lineTo(b - 40, 5); }); q.restore(); }
      if (two) { q.setLineDash([1, 19]); line(q, '#fffaf0', 9, (c) => { const a = x0 + P * 10 - this.w / 2 + 2, b = x0 - this.w / 2 - 6, y = -106 + m.H + 28; c.moveTo(a - P * 0.45, y); c.lineTo(b + P * 0.45, y); }); q.setLineDash([]); }
    }), { x: this.w / 2, y: y0 + gap / 2, z: 4 })];
    this.fields = Array.from({ length: R.N }, (_, i) => {
      const n = i + 1, row = i > 9 ? 1 : 0, x = x0 + (i % 10) * P + P / 2, y = y0 + row * gap, c = TONES[Math.floor(i / 5)], f: Field = { n, x, y, lit: 0, gap: gaps.includes(n), kind: kinds.get(n) ?? '', node: null! };
      f.node = this.add((g) => this.tile(g, f, c), { x, y, z: 10 + row * 20, scale: 0, hitW: P, hitH: two ? 200 : 260, hitY: two ? -12 : -30, tag: 'felt:' + n });
      f.node.update = (dt) => { f.lit = Math.max(0, f.lit - dt * 1.4); };
      f.node.onDown = () => this.tap(f); void this.tween(f.node, { scale: 1 }, 0.4, ease.back, i * 0.03);
      if (f.kind === 'bue') this.props.push(this.add((g) => sprite(g, 'tal-bue' + P, P * 2 + 60, 170, (q) => { q.translate(0, 82); q.scale(1, 0.72); RAIN.forEach((k, j) => line(q, k, 9.5, (v) => v.arc(0, 0, P + 8 - j * 9, Math.PI, 0))); line(q, 'rgba(255,255,255,.4)', 3, (v) => v.arc(0, 0, P + 9, Math.PI * 1.1, Math.PI * 1.6)); }), { x: x + P, y: y - 74, z: 9 + row * 20, alpha: 0 }));
      if (f.kind === 'bue') void this.tween(this.props[this.props.length - 1], { alpha: 1 }, 0.3, ease.out, 0.35 + i * 0.03);
      return f;
    });
    const g0 = this.fields[R.N - 1];
    this.props.push(this.add((g) => this.flag(g), { x: g0.x + P * 0.36, y: g0.y - 4, z: g0.node.z + 1 }));
    // Terninger: barnets store midt for, Dryps små ved siden af ham
    const y = this.h - (two ? 44 : 62), r = two ? 58 : 70, low = R.max === 3, cx = this.w * 0.56;
    this.props.push(this.add((g) => { const on = this.phase === 'slå' || this.phase === 'hop', p = on ? 0.5 + Math.sin(this.t * 4) * 0.5 : 0; g.save(); g.scale(1, 0.24); fill(g, circle(6, 26, 216), 'rgba(46,31,71,.12)'); fill(g, circle(0, 0, 214 + p * 9), on ? mix('#ffc3d9', '#ff8fba', 0.4 + p * 0.6) : '#ffd5e4'); fill(g, circle(0, 0, 190), '#fff6ea'); fill(g, circle(0, 0, 168), '#ffe9f0'); g.restore(); }, { x: cx, y, z: 5 }));
    this.mine = (to ? [-92, 92] : [0]).map((d) => new Die(this, cx + d, y, r, '#fff3e0', '#b04fa3', low, 'terning'));
    const hans = F.slag.includes('to'); this.his = (hans ? [242, 338] : [276]).map((x) => new Die(this, x, this.h - 34, hans ? 33 : 42, '#a9d4fb', '#2f5fa8', low, 'terning-dryp'));
    for (const d of this.mine) d.node.onDown = () => { if (this.phase === 'terning') { this.valgt = d; this.wake?.(); } else this.grab(); };
    for (const d of this.his) d.node.onDown = () => this.skip?.();
  }
  private tile(g: G, f: Field, c: string) {
    const { P, H } = this, W = P - 7, goal = f.n === this.N;
    const make = (col: string, key: string) => sprite(g, `tal-felt${f.n}${f.gap}${f.kind}${key}${P}${H}${goal}`, P + 30, H + 90, (q) => {
      q.translate(0, -H / 2 + 6);
      clay(q, box(-W / 2, -6, W, H + 6, [16, 16, 24, 24]), col, -6, H, 6);
      clay(q, box(-W / 2, -26, W, 42, 21), light(col, 0.4), -26, 16, 3);
      if (f.kind === 'bue') { q.save(); q.clip(box(-W / 2 + 5, -22, W - 10, 33, 16)); RAIN.forEach((k, i) => fill(q, box(-W / 2, -22 + i * 6.8, W, 7.5, 0), k)); q.restore(); }
      if (f.kind === 'pyt') { fill(q, path((p) => { p.ellipse(0, -5, W * 0.42, 13, 0, 0, TAU); p.roundRect(-W * 0.3, -4, 15, 28, 8); p.roundRect(W * 0.16, -4, 12, 20, 6); }), '#5db8f2'); fill(q, oval(-8, -8, W * 0.24, 5), 'rgba(255,255,255,.55)'); }
      if (f.kind === 'stjerne') { fill(q, box(-W / 2 + 5, -22, W - 10, 33, 16), '#fff3b0'); for (const [x, z] of [[-W * 0.3, 0.7], [0, 1], [W * 0.3, 0.7]]) { q.save(); q.translate(x, -6); q.scale(z, z); q.beginPath(); starPath(q, 15); q.fillStyle = '#f5a623'; q.fill(); q.restore(); } }
      if (f.gap) { q.setLineDash([9, 9]); q.strokeStyle = alpha(INK, 0.32); q.lineWidth = 4; q.stroke(box(-W / 2 + 13, 25, W - 26, H - 36, 14)); q.setLineDash([]); }
      else digits(q, f.n, 0, (H + 18) / 2 + 1, H * (f.n > 9 ? 0.64 : 0.74));
    });
    if (f.mark) { g.strokeStyle = f.mark; g.lineWidth = 9; g.stroke(box(-W / 2 - 2, -28, W + 4, H + 30, 25)); }
    const next = this.phase === 'hop' && f.n === this.mover.pos + 1 && (this.nudge || this.idle > 6);
    if (next) { const p = 0.5 + Math.sin(this.t * 5) * 0.5; g.strokeStyle = `rgba(255,255,255,${0.35 + p * 0.45})`; g.lineWidth = 7; g.stroke(box(-W / 2 - 3, -29, W + 6, H + 32, 26)); }
    g.translate(0, H / 2 - 6); make(c, 'a');
    if (f.lit > 0) { g.globalAlpha *= clamp(f.lit * 5); make('#ffc93c', 'b'); }
  }
  /** Målflaget vajer over det sidste felt. */
  private flag(g: G) {
    const h = this.N > 10 ? 104 : 200; clay(g, box(-5, -h, 10, h, 5), '#fffaf0', -h, 0, 2); clay(g, circle(0, -h - 4, 10), PAL.yellow, -h - 14, -h + 6, 2);
    const wave = (x: number) => Math.sin(this.t * 4.5 + x * 0.06) * 5 * (x / 74), s = 18.5;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = -5 - i * s, y = -h + 12 + j * 17; g.fillStyle = (i + j) % 2 ? '#fffaf0' : PAL.red; g.beginPath(); g.moveTo(x, y + wave(i * s)); g.lineTo(x - s - 0.5, y + wave((i + 1) * s)); g.lineTo(x - s - 0.5, y + 17.5 + wave((i + 1) * s)); g.lineTo(x, y + 17.5 + wave(i * s)); g.fill(); }
  }

  // ---- Fingre: terningen holdes, rasles og slippes ----
  down(id: number, x: number, y: number) { this.touch = id; super.down(id, x, y); if (this.grip?.id === id) this.grip.x = x; }
  up(id: number, x: number, y: number, c = false) { super.up(id, x, y, c); if (this.grip?.id === id) { const dx = c ? 0 : x - this.grip.x; this.grip = null; this.throw_(dx); } }
  private grab() { if (this.phase !== 'slå' || this.grip) return; this.grip = { id: this.touch, x: 0 }; sfx.pick(); for (const d of this.mine) { d.ready = false; d.held = true; } }
  private dx = 0;
  private throw_(dx: number) { if (this.phase !== 'slå') return; this.dx = dx; this.wake?.(); }

  // ---- Turene ----
  private pos(k: number, r: Runner): Pt {
    const f0 = this.fields[0], o = this.run_.find((q) => q !== r)!, both = o.pos === k ? (r.who === 'elin' ? 1 : -1) * this.P * 0.19 : 0, lift = r.who === 'dryp' && both ? -7 : 0;
    if (!k) return { x: f0.x - this.P * 0.5 - 40 + both * 0.8, y: f0.y + 4 + lift };
    const f = this.fields[k - 1]; return { x: f.x + both - (k === this.N ? 6 : 0), y: f.y + 2 + lift };
  }
  /** Ét hop. Brikken lander, feltet lyser op og siger sit tal. */
  private async hop(r: Runner, k: number, dur = 0.27, talk = true) {
    const from = r.pos; r.pos = k; const f = this.fields[k - 1], p = this.pos(k, r), far = Math.abs(p.x - r.n.x) > this.P * 3;
    r.n.z = 16 + (k > 10 ? 20 : 0) + (r.who === 'elin' ? 1 : 0);
    const o = this.run_.find((q) => q !== r)!; if (o.pos === from && from !== k) void o.n.leap(this, this.pos(from, o).x, this.pos(from, o).y, 0.16, 6);
    if (o.pos === k) void o.n.leap(this, this.pos(k, o).x, this.pos(k, o).y, 0.16, 10);
    if (talk) void say(num(k));
    if (far) sfx.whoosh();
    await r.n.leap(this, p.x, p.y, far ? dur * 1.9 : dur, far ? 120 : this.N > 10 ? 46 : 64);
    this.landed = this.t; f.lit = 1; f.node.poke(5); bell(330 * 2 ** (([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][(k - 1) % 10] + (k > 10 ? 5 : 0)) / 12), 0.22, 0, 0.5); tone(150, { to: 90, dur: 0.07, vol: 0.25 });
  }
  /** Feltets særlige kraft gælder kun dér, hvor turen ender. */
  private async special(r: Runner) {
    const f = this.fields[r.pos - 1]; if (!f?.kind) return;
    const elin = r.who === 'elin'; await this.wait(0.12);
    if (f.kind === 'stjerne') { sfx.magic(); void say('tal.stjerne'); r.happy = 1.4; fx.sparkle(f.x, f.y - 60, '#ffcb3a', 16, 280); this.igen = true; void r.n.leap(this, r.n.x, r.n.y + r.n.lift, 0.4, 90); await this.wait(0.45); f.kind = ''; f.node.poke(8); }
    else if (f.kind === 'bue') { sfx.grow(); if (elin || Math.random() < 0.5) void say('tal.stige'); r.happy = 1.2; fx.sparkle(f.x, f.y - 60, '#ff8fba', 12, 260); r.pos = f.n + 1; await this.hop(r, f.n + 2, 0.6, false); fx.sparkle(r.n.x, r.n.y - 50, '#ffd75e', 10, 220); }
    else { sfx.splash(); if (elin || Math.random() < 0.5) void say('tal.vandpyt'); for (let i = 0; i < 14; i++) fx.emit({ x: f.x + rand(24, -24), y: f.y - 8, vx: rand(170, -170), vy: rand(-160, -380), g: 900, life: 0.7, size: rand(20, 10), color: pick(['#5db8f2', '#a9dcfb']), kind: 'drop' }); r.n.poke(12); await this.wait(0.45); await this.hop(r, f.n - 1, 0.34, false); }
    await quiet(this);
  }
  private split(v: number) { if (this.his.length < 2) return [v]; const a = clamp(Math.round(v / 2 + rand(1.6, -1.6)), Math.max(1, v - 6), Math.min(6, v - 1)); return [a, v - a]; }
  private press() { return new Promise<void>((r) => { this.wake = () => { this.wake = null; r(); }; }); }

  private async elinTurn() {
    const R = RULES[this.lv - 1], me = this.mover = this.me; this.turns++; this.mistakes = this.gaps = 0;
    const talk: Line[] = [...this.tail, ...(this.turns > 1 && this.turns < 4 ? ['tal.dig' as const] : [])]; this.tail = [];
    // Frem og tilbage kræver plads til flaget
    const l = this.form.slag; this.slag = l[(this.turns + this.skift) % l.length]; if (this.slag === 'minus' && me.pos > this.N - 7) this.slag = l.find((k) => k !== 'minus') ?? 'vaelg'; this.igen = false;
    this.mine.forEach((d, i) => { d.pil = this.slag === 'minus' ? (i ? -1 : 1) : 0; d.body = this.slag === 'minus' && i ? '#d5e8ff' : '#fff3e0'; d.ink = this.slag === 'minus' && i ? '#2f5fa8' : '#b04fa3'; d.node.alpha = 1; });
    this.phase = 'slå'; this.idle = 0; for (const d of this.mine) d.invite();
    this.tell(talk, ['tal.dig']); if (!talk.length && this.turns > 1) bell(784, 0.2);
    await this.press();
    this.phase = 'ro'; this.elin.react('point', 0.9);
    const one = () => Math.ceil(rand(R.max)), behind = this.foe.pos - me.pos > R.max / 2;
    // Bagud? Så er det bedste af to slag, der tæller. Det holder løbet spændende.
    const slag = this.slag, god = () => (behind ? Math.max(one(), one()) : one()); let vs = this.mine.map(god);
    if (slag === 'dobbelt') vs = [vs[0], vs[0]]; else if (slag === 'vaelg') { while (vs[0] === vs[1]) vs[1] = one(); } else if (slag === 'minus') { vs[0] = 3 + Math.ceil(rand(3)); vs[1] = Math.ceil(rand(Math.min(3, vs[0] - 1))); }
    await Promise.all(this.mine.map((d, i) => this.wait(i * 0.09 + 0.001).then(() => d.roll(vs[i], this.dx))));
    this.hints = 0; this.tilbage = 0; let sum = vs.reduce((a, b) => a + b, 0), said: Line[] = [num(sum)], sp: Line = 'tal.hvor';
    if (slag === 'to') { await this.addUp(vs[0], vs[1]); said = [num(vs[0]), 'tal.og', num(vs[1]), 'tal.er', num(sum)]; }
    else if (slag === 'dobbelt') { said = [num(vs[0]), 'tal.og', num(vs[1])]; sp = 'tal.dobbelt'; }
    else if (slag === 'minus') { sum = vs[0]; this.tilbage = vs[1]; said = []; sp = 'tal.minus'; }
    else if (slag === 'vaelg') { sum = await this.vaelgTerning(); said = [num(sum)]; }
    this.target = Math.min(me.pos + sum, this.N) - this.tilbage;
    // To skæve gæt i træk? Så hopper barnet selv felt for felt i næste tur og får fornemmelsen igen.
    if (!this.tilbage && (this.form.hop || this.skew > 1)) { this.tell([...said, ...(this.skew > 1 ? ['tal.hop' as const] : this.few('tal.hop', 1))], ['tal.hop']); this.skew = 0; await this.hopSelf(me); }
    else this.skew = (await this.predict(me, [...said, ...this.few(sp, sp === 'tal.hvor' ? 2 : 3)], [sp], PAL.pink)) ? 0 : this.skew + 1;
    this.score.n++; if (this.mistakes) this.score.bad++; else if (this.hints > 1) this.score.help++;
    await this.wait(0.15); fx.sparkle(me.n.x, me.n.y - 70, '#ffd75e', 7, 190); me.happy = 0.8;
    if (me.pos < this.N) await this.special(me);
    if (me.pos < this.N || !this.making) this.making = { k: 'sten', n: me.pos };
    for (const d of this.mine) d.slide(d.homeX, 0.82);
    return me.pos >= this.N;
  }
  private skift = 0;
  /** Hvor ender turen, når feltets kraft er regnet med? Stjernen er en hel tur værd. */
  private vaerd(k: number) { const t = Math.min(this.me.pos + k, this.N), f = this.fields[t - 1].kind; return t + (f === 'bue' ? 2 : f === 'pyt' ? -1 : f === 'stjerne' ? 3.5 : 0); }
  /** To terninger, og barnet bestemmer selv, hvilken der gælder. Begge er tilladt, men den ene kan være klogere. */
  private async vaelgTerning() {
    this.phase = 'terning'; this.idle = 0; this.valgt = null; this.tell(this.few('tal.vaelg', 3), ['tal.vaelg']); while (!this.valgt) await this.press(); this.phase = 'ro'; const d = this.valgt as Die, andre = this.mine.filter((q) => q !== d);
    sfx.pick(); d.node.poke(9); if (andre.every((q) => this.vaerd(d.value) >= this.vaerd(q.value))) { fx.sparkle(d.node.x, d.node.y - 60, '#ffd75e', 9, 200); bell(1046, 0.22); } for (const q of andre) { q.used = q.value; void this.tween(q.node, { alpha: 0.35, scale: 0.7 }, 0.3); } return d.value;
  }
  /** Barnet hopper selv og bestemmer farten. Peger det direkte på landingsfeltet, tæller brikken derhen. */
  private async hopSelf(r: Runner) {
    this.phase = 'hop'; this.nudge = this.jump = false; this.idle = 0;
    while (r.pos < this.target) { await this.press(); if (this.jump) { this.phase = 'ro'; this.jump = false; await this.countTo(r); } }
    this.phase = 'ro'; await this.wait(0.3);
  }
  /** Barnet peger først. Så tælles der højt, og alle kan se, om det passede. */
  private async predict(r: Runner, talk: Line[], again: Line[], c: string) {
    this.guess = 0; this.phase = 'gæt'; this.idle = 0; this.tell(talk, again);
    while (!this.guess) await this.press();
    this.phase = 'ro'; const f = this.fields[this.guess - 1], ok = f.n === this.target, flag = this.plant(f, c); await this.wait(0.35);
    await this.countTo(r);
    if (ok) { this.right(f.x, f.y - 60); void this.tween(flag, { y: flag.y - 34 }, 0.2).then(() => this.tween(flag, { y: f.y + 2 }, 0.35, ease.bounce)); await this.wait(0.5); }
    else { void this.tween(flag, { rot: 1 }, 0.4, ease.bounce); r.n.poke(9); this.wrong(...(r === this.me && this.slag !== 'minus' ? this.few('tal.her') : []), num(this.target)); await quiet(this); }
    this.pull(f, flag); return ok;
  }
  /** Et lille flag på det felt, nogen har peget på. */
  private plant(f: Field, c: string) {
    f.mark = c; sfx.snap(); f.node.poke(8);
    const n = this.add((g) => { const w = Math.sin(this.t * 6) * 4; clay(g, box(-3.5, -92, 7, 96, 3.5), '#fffaf0', -92, 4, 1.5); clay(g, path((p) => { p.moveTo(2, -92); p.quadraticCurveTo(26, -98 + w, 50, -74 + w); p.quadraticCurveTo(24, -62 + w, 2, -54); p.closePath(); }), c, -94, -54, 4); clay(g, circle(0, -94, 6.5), PAL.yellow, -100, -88, 1.5); }, { x: f.x - this.P * 0.38, y: f.y + 2, z: f.node.z + 1, scale: 0, tag: 'gæt' });
    void this.tween(n, { scale: 1 }, 0.4, ease.back); return n;
  }
  private pull(f: Field, flag: Node) { f.mark = undefined; void this.tween(flag, { scale: 0 }, 0.25, ease.in).then(() => (flag.dead = true)); }
  /** Brikken går til landingsfeltet og siger hvert felt højt, i et tempo, hvor barnet kan pege og tælle med. */
  private async countTo(r: Runner) {
    if (this.chip) { const c = this.chip; this.chip = null; void this.tween(c, { scale: 0 }, 0.2).then(() => (c.dead = true)); }
    const top = this.target + this.tilbage, blind = this.form.huller === 2;
    while (r.pos < top) {
      const k = r.pos + 1, f = this.fields[k - 1];
      // Kun ét forsvundet tal pr. tur. Resten kommer tilbage, når brikken tæller forbi. Er næsten alle væk, spørges der til landingsfeltet
      if (f.gap && (blind ? k !== this.target || this.tilbage : this.gaps++)) { f.gap = false; f.node.poke(8); } else if (f.gap) await this.missing(f);
      this.spend(); await Promise.all([this.hop(r, k, 0.32, false), this.after(say(num(k))), this.wait(BEAT)]);
    }
    if (this.tilbage) { await this.wait(0.25); sfx.slide(false); r.n.poke(9); while (r.pos > this.target) { this.spend(); await Promise.all([this.hop(r, r.pos - 1, 0.36, false), this.after(say(num(r.pos - 1))), this.wait(BEAT)]); } this.tilbage = 0; }
  }
  /** Et øje på terningen er brugt. */
  private spend() { const d = this.mine.find((o) => o.used < o.value); if (d) { d.used++; d.node.poke(3); } }
  private step_() { this.spend(); void this.hop(this.mover, this.mover.pos + 1); this.wake?.(); }
  private tap(f: Field) {
    const r = this.mover, next = r.pos + 1;
    if (this.phase === 'slå') { f.lit = 0.7; void say(num(f.n)); return; }
    if (this.phase === 'gæt') {
      if (f.n > r.pos) { this.guess = f.n; this.wake?.(); return; }
      // Det går fremad: felterne foran brikken melder sig
      sfx.tick(); r.n.poke(7); for (let i = 0; i < 4; i++) { const q = this.fields[r.pos + i]; if (q) void this.wait(0.1 + i * 0.09).then(() => q.node.poke(6)); } return;
    }
    if (this.phase !== 'hop') return;
    if (f.n === next) { if (f.gap) { this.phase = 'ro'; void this.missing(f).then(() => { this.phase = 'hop'; this.step_(); }); } else this.step_(); return; }
    if (f.n === this.target) { this.jump = true; this.wake?.(); return; }
    if (f.n === r.pos && this.t - this.landed < 0.8) return; // fingeren hoppede to gange
    // Et andet felt: først blinker det næste, så spørges der til tallet
    this.nudge = true; const nx = this.fields[next - 1]; nx.node.poke(9); nx.lit = 0.55;
    if (!this.mistakes || this.mistakes > 3) { this.mistakes++; sfx.no(); this.idle = Math.max(this.idle, this.mistakes > 3 ? 6 : 0); } else this.wrong(...(this.mistakes === 1 && r.pos ? ['tal.foer' as const, num(r.pos)] : ['tal.hop' as const]));
  }

  // ---- Talbrikker: summen af to terninger og tal, der er blevet væk ----
  /** Tre brikker. En forkert falder væk, og help giver ny hjælp for hver fejl. */
  private pickNo(want: number, lures: number[], help: (nth: number) => void) {
    this.want = want; this.phase = 'vælg'; this.idle = 0; let bad = 0; const cs = shuffle([PAL.pink, PAL.blue, PAL.green, PAL.orange]);
    for (const d of this.his) void this.tween(d.node, { scale: 0 }, 0.2);
    this.mine.forEach((d, i) => d.slide(this.w * 0.24 + i * 128));
    return new Promise<Node>((res) => {
      this.tokens = shuffle([want, ...lures.slice(0, 2)]).map((v, i) => {
        const n = this.add((g) => plate(g, v, cs[i], false), { x: this.w - 252 - (2 - i) * 138, y: this.h - 104, z: 70, scale: 0, hitW: 134, hitH: 156, tag: 'brik:' + v });
        void this.tween(n, { scale: 1 }, 0.35, ease.back, 0.1 + i * 0.07);
        n.onDown = () => {
          if (this.phase !== 'vælg') return;
          if (v !== want) { n.poke(-6); n.enabled = false; void this.tween(n, { alpha: 0.3, scale: 0.8 }, 0.3); help(++bad); if (bad > 1) { const t = this.tokens.find((q) => q.v === want)!.n; t.update = () => { t.rot = Math.sin(this.t * 8) * 0.07; }; } return; }
          this.phase = 'ro'; this.counting++; for (const t of this.tokens) { t.n.enabled = false; if (t.n !== n) void this.tween(t.n, { scale: 0 }, 0.25).then(() => (t.n.dead = true)); }
          n.update = undefined; n.rot = 0; n.poke(9); this.tokens = []; this.right(n.x, n.y - 40); res(n);
        };
        return { n, v };
      });
    });
  }
  /** To terninger: først skal barnet vide, hvor mange det er til sammen. */
  private async addUp(a: number, b: number) {
    const k = a + b; this.tell(this.few('tal.to'), ['tal.to']);
    this.chip = await this.pickNo(k, shuffle([k - 1, k + 1, k - 2, k + 2]).filter((v) => v > 1 && v < 13), (nth) => {
      if (nth > 1) { this.counting++; for (const d of this.mine) d.used = 0; this.wrong(num(a), 'tal.og', num(b), 'tal.er'); return; }
      this.wrong('killing.var'); void this.countPips(k);
    });
    for (const d of this.mine) d.used = 0; await this.wait(0.35);
  }
  /** Øjnene tælles ét for ét. Barnet må gerne svare imens. */
  private async countPips(k: number) {
    const me = ++this.counting; await quiet(this);
    for (let i = 1; i <= k; i++) { if (me !== this.counting) return; this.spend(); bell(392 * 2 ** ((i % 8) / 12), 0.15); await Promise.all([this.after(say(num(i))), this.wait(BEAT)]); }
    await this.wait(0.5); if (me === this.counting) for (const d of this.mine) d.used = 0;
  }
  /** Feltet har mistet sit tal. */
  private async missing(f: Field) {
    this.tell(['tal.mangler']); f.node.poke(6); f.lit = 0.6;
    const n = await this.pickNo(f.n, shuffle([f.n - 1, f.n + 1, f.n + 2, f.n > 10 ? f.n - 10 : f.n + 10].filter((v) => v > 0 && v <= 20)), (nth) => {
      // Først tallet lige før. Så tælles der op til det, og kun den rigtige brik er tilbage.
      const from = nth > 1 ? Math.max(1, f.n - 3) : f.n - 1, l = Array.from({ length: f.n - from }, (_, i) => from + i); this.wrong(...(nth > 1 ? [] : ['tal.foer' as const]), ...l.map(num));
      l.forEach((k, i) => void this.wait(nth > 1 ? i * 0.7 + 0.01 : 1.7).then(() => { const q = this.fields[k - 1]; q.lit = 1; q.node.poke(6); }));
    });
    await this.tween(n, { x: f.x, y: f.y + this.H * 0.5, scale: 0.6 }, 0.3, ease.inOut); n.dead = true; f.gap = false; f.node.poke(9); sfx.snap();
  }

  // ---- Dryp ----
  private async drypTurn(win: boolean) {
    const R = RULES[this.lv - 1], d = this.foe, two = this.his.length > 1; this.phase = 'dryp';
    for (const q of this.his) q.invite();
    this.dryp.react('dance', 1.6); if (!speaking && (this.turns < 3 || Math.random() < 0.3)) void say('tal.mig');
    // Han slår selv om lidt – eller med det samme, hvis en anden trykker på terningen
    await Promise.race([this.wait(0.75), new Promise<void>((r) => { this.skip = r; })]); this.skip = null;
    const v = drypLuck(d.pos, this.me.pos, this.N, two ? 2 : 1, R.max * this.his.length, win), vs = this.split(v);
    await Promise.all(this.his.map((q, i) => q.roll(vs[i], 0, true)));
    for (let k = Math.min(v, this.N - d.pos); k > 0; k--) { const q = this.his.find((o) => o.used < o.value); if (q) q.used++; await this.hop(d, d.pos + 1, v > 6 ? 0.16 : 0.2, false); }
    await quiet(this); this.tail = [num(d.pos)];
    if (d.pos < this.N && this.fields[d.pos - 1].kind) { await this.after(say(num(d.pos))); await this.special(d); this.tail = [num(d.pos)]; }
    for (const q of this.his) void this.tween(q.node, { scale: 0.86 }, 0.3);
    return d.pos >= this.N;
  }
  /** Dryps tur: han slår og sætter sit flag, hvor han tror, han lander. Barnet dømmer og viser ham det rigtige. */
  private async drypRound() {
    const d = this.mover = this.foe, one = () => Math.ceil(rand(RULES[this.lv - 1].max)); let vs = this.mine.map(one); for (const q of this.mine) { q.pil = 0; q.node.alpha = 1; } this.slag = 'en'; this.tilbage = 0; while (vs[0] < 2 && vs.length < 2) vs = [one()];
    const v = vs.reduce((a, b) => a + b, 0), from = 1 + Math.floor(rand(Math.min(this.N - v - 1, this.N > 10 ? 9 : 4))), land = this.target = from + v; this.phase = 'dryp'; this.now = ['tur.nu'];
    for (const f of this.fields) f.gap = false; for (const q of this.his) q.node.enabled = false;
    void say('tur.nu'); this.dryp.react('dance', 2); await this.wait(0.7); d.pos = from; const p = this.pos(from, d); void d.n.leap(this, p.x, p.y, 0.6, 110);
    for (const q of this.his) void this.tween(q.node, { scale: 0 }, 0.2); this.mine.forEach((q, i) => q.slide(this.w * 0.24 + (this.mine.length > 1 ? i * 128 : 70)));
    await this.wait(0.7); await quiet(this);
    await Promise.all(this.mine.map((q, i) => q.roll(vs[i])));
    await this.after(say(...(vs.length > 1 ? [num(vs[0]), 'tal.og' as const, num(vs[1])] : [num(v)])));
    // Han tæller sit eget felt med, tæller ét for langt – eller drømmer sig helt hen til flaget
    const ok = Math.random() < 0.34, g = ok ? land : pick([land - 1, land - 1, ...(land < this.N ? [land + 1, this.N, this.N] : [])]), f = this.fields[g - 1], flag = this.plant(f, PAL.blue); this.dryp.react('point', 1.6);
    await this.after(say(num(g))); await this.wait(0.3);
    this.now = ['tur.rigtigt']; this.idle = 0; this.tur = new DrypTur(this, ok); await this.tur.judge(this.w - 390, this.h - 104); this.tur = null;
    if (ok) { await this.countTo(d); this.right(f.x, f.y - 60); this.pull(f, flag); }
    else { void this.tween(flag, { rot: 1 }, 0.4, ease.bounce).then(() => this.pull(f, flag)); await this.predict(d, [], ['tur.fejl'], PAL.pink); }
    this.dryp.react('cheer', 2); d.happy = this.me.happy = 2; fx.hearts(d.n.x, d.n.y - 120, 5); for (let k = 0; k < 2; k++) await Promise.all(this.run_.map((r, j) => r.n.leap(this, r.n.x, r.n.y + r.n.lift, 0.3, 50 + j * 14)));
  }

  async round(i: number) {
    this.treat = treatOf(['krone', 'bro', 'sko', 'stjerne', 'tog', 'sol']); this.turns = i ? 3 : 0; this.skew = 0; this.score = { n: 0, bad: 0, help: 0 };
    for (const r of this.run_) r.pos = 0; this.mover = this.me;
    this.build();
    for (const r of this.run_) { const p = this.pos(0, r); r.n.z = 16 + (r.who === 'elin' ? 1 : 0); void this.tween(r.n, { scale: this.N > 10 ? 0.5 : 0.66 }, 0.4); void r.n.leap(this, p.x, p.y, 0.6, 90); }
    this.hint = () => { const m = this.next(); return m ? { from: m } : null; };
    if (this.turn) return this.drypRound();
    if (i) this.tail = ['tal.velkommen'];
    // Første løb vinder barnet helst, og aldrig to nederlag i træk med vilje
    const win = !this.lost && (i > 0 || (store.plays.tal ?? 1) > 1) ? Math.random() < 0.3 : true;
    let won = false; this.skift = Math.floor(rand(2));
    ude: for (;;) { if (await this.elinTurn()) { won = true; break; } if (this.igen) continue; do { this.igen = false; if (await this.drypTurn(win)) { won = false; break ude; } } while (this.igen); }
    this.phase = 'ro'; this.lost = won ? 0 : 1; this.tail = [];
    // Et løb er mange opgaver: en enkelt skæv tur ud af fem er i orden, men er over halvdelen skæve, er det for svært
    const { n, bad, help } = this.score; this.mistakes = bad <= n * 0.2 ? 0 : bad > 1 && bad > n / 2 ? 3 : 1; this.hints = help > n / 3 ? 2 : 0;
    const a = won ? this.me : this.foe, b = won ? this.foe : this.me, close = this.N - b.pos <= 2;
    a.happy = b.happy = 5; let talk: Promise<void>;
    if (won) { this.right(a.n.x, a.n.y - 60); fx.confetti(this.w, 70); this.elin.react('cheer', 3); talk = this.after(say('tal.vandt', ...(close ? ['tal.uafgjort' as const] : []))); }
    else { this.dryp.react('dance', 3); this.elin.react('wave', 2); bell(523, 0.3); bell(659, 0.3, 0.12); bell(784, 0.3, 0.24); talk = this.after(say('tal.tabte')); }
    // Den anden kommer også i mål, og de fejrer det sammen
    const cheer = (async () => { while (b.pos < this.N) await this.hop(b, b.pos + 1, 0.11, false); fx.hearts(a.n.x - 20, a.n.y - 130, 7); for (let k = 0; k < 2; k++) await Promise.all(this.run_.map((r, j) => r.n.leap(this, r.n.x, r.n.y + r.n.lift, 0.3, 50 + j * 14))); })();
    await cheer; await talk;
    for (const r of this.run_) r.happy = 0;
  }

  private next(): Pt | null {
    if (this.grip) return null;
    const at = (k: number) => { const f = this.fields[k - 1]; return { x: f.x, y: f.y + 30 }; };
    if (this.tur) { const m = this.tur.bot(); return m && 'tap' in m ? m.tap : null; }
    if (this.phase === 'slå') { const n = this.mine[0].node; return { x: n.x, y: n.y - this.mine[0].r }; }
    if (this.phase === 'terning') { const d = [...this.mine].sort((a, b) => this.vaerd(b.value) - this.vaerd(a.value))[0]; return { x: d.node.x, y: d.node.y - d.r }; }
    if (this.phase === 'hop' && this.mover.pos < this.target) return at(this.mover.pos + 1);
    if (this.phase === 'gæt') return at(this.target);
    if (this.phase === 'vælg') { const t = this.tokens.find((q) => q.v === this.want); return t && t.n.scale > 0.8 ? { x: t.n.x, y: t.n.y } : null; }
    return null;
  }
  bot(): BotMove | null {
    if (this.tur) return this.tur.bot();
    const p = this.next(); if (!p) return null;
    const field = (k: number) => { const f = this.fields[k - 1]; return f && { tap: { x: f.x, y: f.y + 30 } }; };
    if (this.phase === 'hop') { const k = [this.mover.pos + 2, this.mover.pos + 3].find((q) => q !== this.target); return { tap: p, wrong: field(k!) }; }
    if (this.phase === 'gæt') return { tap: p, wrong: field(this.target - 1 > this.mover.pos ? this.target - 1 : this.target < this.N ? this.target + 1 : this.target - 1) };
    if (this.phase === 'vælg') { const t = this.tokens.find((q) => q.n.enabled && q.v !== this.want); return { tap: p, wrong: t && { tap: { x: t.n.x, y: t.n.y } } }; }
    return { tap: p };
  }
  update(dt: number) { this.elin.step(dt); for (const r of this.run_) r.happy = Math.max(0, r.happy - dt); const f = this.me?.n; if (f) this.elin.lookAt(f.x - this.big.x, f.y - this.big.y + 180); }
}
