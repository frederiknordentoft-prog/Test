import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { PAL, box, clay, fill, line, path, quality, shadow, sprite } from '../art/kit';
import { jig } from '../art/places';
import { sfx, tone } from '../engine/audio';
import { clamp, ease, shuffle } from '../engine/util';
import { nyt } from '../store';
import { har } from '../gaver';
import type { Line } from '../lines';
import { Laerred, Levende, MH, MW, type Motiv } from '../puslespil/billede';
import { GAVEMOTIV, MOTIVER, motiv } from '../puslespil/motiver';
import { SMAA, type Slags } from '../puslespil/smaa';
import { rammen, rummet, tegnRum, type Rum } from '../puslespil/rum';

/** Brikker på trin 1–8. */
const NET: [number, number][] = [[2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [5, 4], [6, 4], [6, 5]];
/** Skyggebilledet under brikkerne. Fra trin 5 ses det kun, mens hun holder på det lille billede. */
const SPOR = [0.4, 0.32, 0.24, 0.15, 0, 0, 0, 0];

interface Brik { n: Node; cx: number; cy: number; t: Target; lagt: boolean; /** Plads i skuffen, -1 = løs. */ plads: number; hold: Brik[]; forkert: number; fri: boolean; s: number }

/** Puslespil: et stort billede i brikker med rigtige tapper, og små opgaver af en anden slags ind imellem. */
export class Puslespil extends Game {
  id = 'puslespil' as const;
  /** Brættet: midten, størrelsen og skuffen til højre. */
  bx = 0; by = 0; K = 1; sk = { x: 0, y: 0, w: 0, h: 0 };
  plan: ('stor' | 'lever' | Slags)[] = [];
  rum!: Rum;
  /** Opgavens egen robot og oprydning. */
  robot: (() => BotMove | null) | null = null;
  private rod: Laerred[] = [];
  private brikker: Brik[] = []; private valgt: Brik | null = null; private forsoeg = 0;
  private lev: { l: Levende; n: Node } | null = null;

  kulisse() {
    this.tapTwice = false; // ellers løser to tryk brikken af sig selv
    const { w, h } = this, V = 134, sw = w < 1120 ? 216 : 236; this.jord = h - 92; this.agnesNode.scale = 0.6; this.agnesNode.x = 68; this.agnesNode.y = h - 14; this.agnesNode.hitW = 160;
    this.K = Math.min((w - V - sw - 62) / MW, (h - 84 - 92 - 40) / MH);
    this.by = 82 + (MH * this.K + 44) / 2; this.sk = { x: w - sw - 8, y: 86, w: sw, h: h - 86 - 98 }; this.rum = rummet(this);
  }
  setup() {
    const l = this.level, slags = (n: number) => { const r: Slags[] = []; const mulig = (Object.keys(SMAA) as Slags[]).filter((k) => SMAA[k].fra <= l); while (r.length < n) { const k = nyt('puslespil.slags', mulig); if (!r.includes(k)) r.push(k); } return r; };
    // Mange brikker = færre opgaver. Hver tredje gang bevæger billedet sig, mens hun lægger det
    const stor = () => (l >= 3 && Math.random() < 0.3 ? 'lever' : 'stor') as 'stor' | 'lever';
    if (l <= 2) { const s = slags(2); this.plan = ['stor', s[0], stor(), s[1], 'stor']; } else if (l <= 4) { const s = slags(2); this.plan = ['stor', s[0], stor(), s[1]]; } else { const s = slags(2); this.plan = [s[0], stor(), s[1]]; }
    this.rounds = this.plan.length;
  }
  leave() { this.ryd(); }
  drawBack(g: G) { tegnRum(g, this.w, this.h, this.h - 92); }
  update(dt: number) {
    this.lev?.l.step(dt);
    for (const d of this.drags.values()) { const b = this.brikker.find((q) => q.n === d.node); if (b) for (const o of b.hold) if (o !== b) { o.n.x = b.n.x + (o.cx - b.cx) * b.s * this.pw; o.n.y = b.n.y + (o.cy - b.cy) * b.s * this.ph; o.n.scale = b.n.scale; o.n.rot = 0; } if (b) { b.s = b.n.scale; if (b.hold.length > 1) b.n.rot = 0; } }
  }
  bot(): BotMove | null { return this.robot?.() ?? null; }
  visHint(f: (() => { from: Pt; to?: Pt } | null) | null) { this.hint = f; }
  hjaelp() { this.hints = Math.max(this.hints, 2); }

  // ---- Fælles for opgaverne ----
  /** Et motiv, hun ikke har set for nylig. Gavemotiver kommer med, når de er pakket ud. */
  motiv(uden: string[] = []): Motiv { return motiv(nyt('puslespil.motiv', MOTIVER.map((m) => m.id).filter((k) => !uden.includes(k) && (!GAVEMOTIV[k] || har(GAVEMOTIV[k]))))); }
  laerred(m: Motiv, K = this.K, uden?: string[]) { const l = new Laerred(m, K, uden); this.rod.push(l); return l; }
  ryd() { for (const l of this.rod) l.slip(); this.rod = []; this.lev?.l.slip(); this.lev = null; this.brikker = []; this.valgt = null; this.robot = null; }
  /** Den store ramme på væggen. indhold tegnes omkring (0, 0). */
  async ramme(indhold: (g: G) => void, w = MW * this.K, h = MH * this.K, x = this.bx) {
    const n = this.add((g) => { rammen(g, w, h); indhold(g); }, { x, y: this.by - 900, z: 3, tag: '' });
    sfx.slide(false); await this.tween(n, { y: this.by }, 0.6, ease.back); sfx.snap(); return n;
  }
  /** Ned bag gulvet og væk. */
  async vaek(...n: Node[]) { await Promise.all(n.map((q) => this.tween(q, { y: this.h + 500 }, 0.45, ease.in).then(() => { q.dead = true; }))); }
  /** Skuffen til højre med plads til n ting: en søjle, to søjler eller siksak, alt efter hvad der giver de største ting. */
  pladser(n: number, w: number, h: number, tapper = false): { p: Pt[]; s: number } {
    const { x, y, w: W, h: H } = this.sk, mx = x + W / 2, r = Math.ceil(n / 2), st = H / (n + 0.4), en = Math.min(1, (W - 18) / w, (H / n - 12) / h), to = Math.min(1, (W / 2 - 14) / w, (H / r - 14) / h), zig = tapper ? Math.min(1, (W * 0.63) / w, (st * 1.9) / h) : 0; // kun brikker med tapper må gå ind over hinanden
    const p = (f: (i: number) => Pt) => Array.from({ length: n }, (_, i) => f(i)); if (en >= zig && en >= to) return { p: p((i) => ({ x: mx, y: y + (H / n) * (i + 0.5) })), s: en };
    if (to > zig) return { p: p((i) => ({ x: mx + (n % 2 && i === n - 1 ? 0 : (i % 2 ? 1 : -1) * (W / 4 - 3)), y: y + (H / r) * (Math.floor(i / 2) + 0.5) })), s: to };
    const d = (W - w * zig) / 2 - 6; return { p: p((i) => ({ x: mx + (i % 2 ? d : -d), y: y + st * (i + 0.7) })), s: zig };
  }

  // ---- Det levende billede ----
  /** Billedet er samlet: det vokser, alt bevæger sig, og hun kan trykke på tingene, så længe hun vil. */
  async leg(m: Motiv, fra: Node | null, sek = 6) {
    const { w, h } = this, V = 134, K = Math.min((w - V - 60) / MW, (h - 84 - 60) / MH), l = new Levende(m, this), cx = V + (w - V) / 2, cy = 66 + (MH * K + 44) / 2, k0 = this.K / K;
    l.K = K; const n = this.add((g) => { rammen(g, MW * K, MH * K); l.tegn(g); }, { x: fra?.x ?? this.bx, y: fra?.y ?? this.by, z: 700, scale: k0, hitW: MW * K + 40, hitH: MH * K + 40, tag: 'levende' });
    n.onDown = () => { n.squash = 0; const f = this.finger; if (f) l.ryk(f.x, f.y); }; n.poke = () => {}; if (fra) fra.dead = true; this.lev = { l, n }; l.x = cx; l.y = cy; this.agnesNode.z = 750;
    for (const [i, q] of m.ting.entries()) { const f = l.f(q.id); if (q.w) { f.dy = 0; void this.wait(0.35 + i * 0.09).then(() => this.tween(f, { dy: -26 }, 0.16)).then(() => this.tween(f, { dy: 0 }, 0.4, ease.bounce)); } }
    sfx.magic(); fx.sparkle(cx, cy, '#ffd75e', 26, 620); void this.tween(n, { x: cx, y: cy, scale: 1 }, 0.55, ease.back); this.agnes.react('cheer', 2);
    await this.wait(0.5); void this.ask(`puslespil.pic.${m.id}` as Line); this.prompt = ['puslespil.lever'];
    const t0 = this.t, frem = { ja: false }; let ok: Node | null = null; this.idle = 0; this.robot = () => (ok ? { tap: { x: ok.x, y: ok.y } } : null);
    await this.wait(1.6); ok = this.button('check', PAL.green, w - 66, h - 62, () => { frem.ja = true; }, 1); ok.scale = 0; void this.tween(ok, { scale: 1.05 }, 0.4, ease.back);
    while (!frem.ja) { await this.wait(0.2); const t = this.t - t0; if (l.tryk ? this.idle > 7 && t > sek : t > sek + 5) break; if (t > 90) break; }
    this.robot = null; ok.dead = true; this.prompt = []; await this.tween(n, { x: w + 700, rot: 0.2 }, 0.4, ease.in); n.dead = true; l.slip(); this.lev = null; this.agnesNode.z = 50;
  }

  // ---- Opgaverne ----
  async round(i: number) {
    const k = this.plan[i]; this.ryd(); this.bx = (k === 'stor' || k === 'lever' || k === 'mangler' || k === 'spejl' || k === 'vaek' || (k === 'drej' && this.level >= 3) ? this.sk.x - 6 : this.w) / 2 + 67; // midt på væggen, hvis der ikke er brug for skuffen
    try { if (k === 'stor' || k === 'lever') await this.pusle(k === 'lever'); else await SMAA[k].spil(this); } finally { this.ryd(); this.hint = null; }
  }

  private pw = 0; private ph = 0;
  /** Puslespillet. Brikkerne kommer lidt ad gangen, må ligge løst alle vegne og klikker sammen med dem, de passer til. */
  private async pusle(lever: boolean) {
    const l = this.level, [nx, ny] = NET[lever ? Math.max(0, l - 3) : l - 1], N = nx * ny, m = this.motiv(), { K, bx, by } = this, W = MW * K, H = MH * K, pw = (this.pw = W / nx), ph = (this.ph = H / ny), k = Math.min(pw, ph) * 0.17;
    const hele = this.laerred(m), spor = { v: 0, hold: 0 }, liv = lever ? new Levende(m, this) : null, fl = lever ? document.createElement('canvas') : null; let billede = 0;
    if (liv && fl) { liv.K = K; fl.width = Math.ceil(W * Math.min(quality, 1.6)); fl.height = Math.ceil(H * Math.min(quality, 1.6)); }
    const mal = () => { if (!liv || !fl?.width || billede++ % 2) return; const c = fl.getContext('2d')!, q = fl.width / W; c.setTransform(q, 0, 0, q, fl.width / 2, fl.height / 2); liv.tegn(c); };
    const V = Array.from({ length: ny }, () => Array.from({ length: nx - 1 }, () => (Math.random() < 0.5 ? 1 : -1))), Z = Array.from({ length: ny - 1 }, () => Array.from({ length: nx }, () => (Math.random() < 0.5 ? 1 : -1)));
    const form = (cx: number, cy: number) => jig(pw, ph, cy ? -Z[cy - 1][cx] : 0, cx < nx - 1 ? V[cy][cx] : 0, cy < ny - 1 ? Z[cy][cx] : 0, cx ? -V[cy][cx - 1] : 0, k);
    const bund = await this.ramme((g) => {
      mal(); const a = Math.max(SPOR[l - 1] * spor.v, spor.hold); if (a > 0.01) { g.save(); g.globalAlpha *= a; hele.tegn(g); g.restore(); }
      if (l <= 4) sprite(g, `puslespil-kant${nx}${ny}${W | 0}`, W + 8, H + 8, (q) => { q.strokeStyle = 'rgba(59,47,74,.13)'; q.lineWidth = 2; q.setLineDash([7, 7]); for (let x = 1; x < nx; x++) { q.beginPath(); q.moveTo(-W / 2 + x * pw, -H / 2); q.lineTo(-W / 2 + x * pw, H / 2); q.stroke(); } for (let y = 1; y < ny; y++) { q.beginPath(); q.moveTo(-W / 2, -H / 2 + y * ph); q.lineTo(W / 2, -H / 2 + y * ph); q.stroke(); } });
    });
    // Låget med billedet på: hold på det, og kig
    const laag = this.add((g) => { g.rotate(-0.05); shadow(g, 0, 56, 66, 0.2); sprite(g, 'puslespil-laag' + m.id, 136, 120, (q) => { clay(q, box(-62, -53, 124, 106, 12), '#ffcb3a', -53, 53, 5); q.save(); q.clip(box(-54, -45, 108, 90, 6)); hele.tegn(q, 108, 90); q.restore(); }); if (l >= 5 && spor.hold < 0.1) { const p = (Math.sin(this.t * 3) + 1) / 2; line(g, `rgba(255,255,255,${0.25 + p * 0.5})`, 4, (q) => q.roundRect(-58, -49, 116, 98, 9)); } }, { x: -90, y: 206, z: 30, hitW: 128, hitH: 118, tag: 'laag' });
    laag.onDown = () => { sfx.tap(); this.hold = laag; }; void this.tween(laag, { x: 68 }, 0.4, ease.back); laag.update = (dt) => { const p = this.hold === laag ? 0.75 : 0; spor.hold += (p - spor.hold) * (1 - Math.exp(-9 * dt)); };
    const brugt = new Set<Target>(), alle: Brik[] = [], skarp = pw + k * 3.6, hoej = ph + k * 3.6;
    // Hjørner og kanter først, som man gør med store puslespil
    const ko = shuffle(Array.from({ length: N }, (_, q) => q)); if (N >= 12) { const vaegt = (q: number) => { const x = q % nx, y = Math.floor(q / nx), a = x === 0 || x === nx - 1, b = y === 0 || y === ny - 1; return (a && b ? 0 : a || b ? 0.55 : 1.1) + Math.random() * 0.8; }, w = new Map(ko.map((q) => [q, vaegt(q)])); ko.sort((a, b) => w.get(a)! - w.get(b)!); }
    const cap = Math.min(N, N <= 4 ? 4 : N <= 9 ? 5 : 6), { p: plads, s: ps } = this.pladser(cap, skarp, hoej, true), optaget: (Brik | null)[] = plads.map(() => null);
    const dun = this.tegnSkuffe(() => ko.length, () => { // træk i skuffen: byt til andre brikker
      const ud = optaget.filter((b): b is Brik => !!b && b.fri); if (!ko.length || !ud.length) { sfx.creak(); return; } sfx.slide(); ko.push(...ud.map((b) => b.cy * nx + b.cx));
      for (const b of ud) { optaget[b.plads] = null; b.fri = false; b.n.enabled = false; alle.splice(alle.indexOf(b), 1); void this.tween(b.n, { x: this.w + 160 }, 0.3, ease.in).then(() => { b.n.dead = true; }); } fyld();
    });
    const paaPlads = (b: Brik) => ({ x: plads[b.plads].x, y: plads[b.plads].y, scale: ps });
    let faerdig!: () => void; const slut = new Promise<void>((r) => (faerdig = r));
    const lav = (q: number, p: number) => {
      const cx = q % nx, cy = Math.floor(q / nx), f = form(cx, cy), ox = W / 2 - (cx + 0.5) * pw, oy = H / 2 - (cy + 0.5) * ph, t: Target = { x: bx - ox, y: by - oy, r: clamp(Math.min(pw, ph) * 0.44, 46, 92), open: () => !brugt.has(t) };
      const kant = (c: G) => { c.lineJoin = 'round'; c.save(); c.clip(f); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 4; c.stroke(f); c.restore(); c.strokeStyle = 'rgba(59,47,74,.4)'; c.lineWidth = 1.5; c.stroke(f); };
      const n = this.add((g) => {
        if (!b.lagt) { g.save(); g.translate(3, 6); fill(g, f, 'rgba(46,31,71,.2)'); g.restore(); }
        if (fl) { if (!fl.width) return; g.save(); g.save(); g.clip(f); g.drawImage(fl, ox - W / 2, oy - H / 2, W, H); g.restore(); kant(g); g.restore(); }
        else sprite(g, `puslespil-s${m.id}${nx}${ny}_${q}`, skarp, hoej, (c) => { c.save(); c.clip(f); c.translate(ox, oy); hele.tegn(c); c.restore(); kant(c); });
      }, { x: this.w + 160, y: plads[p].y, z: 20, scale: ps, hitW: Math.max(pw, 92 / ps), hitH: Math.max(ph, 92 / ps), tag: 'brik' });
      const b: Brik = { n, cx, cy, t, lagt: false, plads: p, hold: [], forkert: 0, fri: false, s: ps }; b.hold = [b]; optaget[p] = b; alle.push(b);
      n.drag = { home: paaPlads(b), targets: () => [t], accepts: () => true, onPick: () => { for (const o of b.hold) if (o !== b) o.n.z = 900; }, onAccept: () => void laeg(b) };
      void this.tween(n, { x: plads[p].x }, 0.45, ease.back, 0.05).then(() => { b.fri = true; });
    };
    const fyld = () => { for (let p = 0; p < plads.length; p++) if (!optaget[p] && ko.length) lav(ko.shift()!, p); dun.poke(3); };
    const laeg = async (b: Brik) => {
      for (const o of b.hold) { o.lagt = true; brugt.add(o.t); if (o.plads >= 0) { optaget[o.plads] = null; o.plads = -1; } o.n.enabled = false; o.n.z = 5; void this.tween(o.n, { x: o.t.x, y: o.t.y, scale: 1, rot: 0 }, 0.14); }
      this.valgt = null; await this.wait(0.14); this.right(b.t.x, b.t.y, '#ffd75e', Math.min(7, Math.floor((brugt.size / N) * 8))); if (brugt.size === N) faerdig(); else fyld();
    };
    this.slipBrik = (b) => {
      const n = b.n, i = this.sk; if (n.x > i.x - 10 && b.hold.length === 1) { if (b.plads < 0) b.plads = Math.max(0, optaget.indexOf(null)); optaget[b.plads] = b; n.drag!.home = paaPlads(b); b.s = ps; void this.sendHome(n, 0.3); return; }
      if (b.plads >= 0) { optaget[b.plads] = null; b.plads = -1; }
      const x = clamp(n.x, 150, this.sk.x - 30), y = clamp(n.y, 120, this.h - 80); let dx = x, dy = y;
      // Klik sammen med en nabo, der ligger løst
      const nabo = alle.find((o) => !o.lagt && o.plads < 0 && !b.hold.includes(o) && b.hold.some((h) => Math.abs(h.cx - o.cx) + Math.abs(h.cy - o.cy) === 1) && Math.hypot(o.n.x - x - (o.cx - b.cx) * pw, o.n.y - y - (o.cy - b.cy) * ph) < Math.min(pw, ph) * 0.3);
      if (nabo) { dx = nabo.n.x - (nabo.cx - b.cx) * pw; dy = nabo.n.y - (nabo.cy - b.cy) * ph; const h = [...new Set([...b.hold, ...nabo.hold])]; for (const o of h) o.hold = h; sfx.snap(); sfx.count(3); fx.sparkle((nabo.n.x + x) / 2, (nabo.n.y + y) / 2, '#ffffff', 9, 200); } else sfx.tick();
      b.s = 1; for (const o of b.hold) { const X = dx + (o.cx - b.cx) * pw, Y = dy + (o.cy - b.cy) * ph; o.n.drag!.home = { x: X, y: Y, scale: 1 }; o.n.z = 22; o.s = 1; void this.sendHome(o.n, 0.16); }
      if (!optaget.some((q) => q)) fyld();
      // Ligger den oven på en forkert plads? Hun må gerne prøve sig frem; først efter flere gange er det en fejl
      if (!nabo && Math.abs(x - bx) < W / 2 && Math.abs(y - by) < H / 2) { b.forkert++; this.forsoeg++; if (this.forsoeg > 2 + N / 4) { this.forsoeg = 0; this.wrong(l >= 4 ? 'puslespil.tapper' : 'puslespil.kig'); } if (b.forkert === 3) { b.forkert = 0; this.glimt(b.t.x, b.t.y, f0(b)); } }
    };
    const f0 = (b: Brik) => form(b.cx, b.cy); this.brikker = alle; this.forsoeg = 0; void this.tween(spor, { v: 1 }, 0.5); fyld();
    void this.ask(...(lever ? ['puslespil.levende'] : N >= 16 ? ['puslespil.stort', 'puslespil.hjoerner'] : [nyt('puslespil.start', ['puslespil.intro', 'puslespil.intro2', 'puslespil.intro3'] as const)]) as Line[], ...(l >= 5 && !lever ? ['puslespil.laag'] as Line[] : []));
    const klar = () => alle.filter((b) => !b.lagt && b.n.enabled && (b.plads < 0 || b.fri) && ![...this.drags.values()].some((d) => d.node === b.n));
    this.hint = () => { const b = klar()[0]; return b ? { from: b.n, to: b.t } : null; };
    this.robot = () => { const b = klar()[0]; if (!b) return null; const o = alle.find((q) => q !== b && !q.lagt && q.t !== b.t); return { drag: [{ x: b.n.x, y: b.n.y }, { x: b.t.x, y: b.t.y }], ...(o ? { wrong: { drag: [{ x: b.n.x, y: b.n.y }, { x: o.t.x, y: o.t.y }] } } : {}) } as BotMove; };
    await slut; this.robot = null; this.hint = null; void this.tween(laag, { x: -120 }, 0.4, ease.in).then(() => { laag.dead = true; }); void this.tween(dun, { x: this.w + 300 }, 0.4, ease.in).then(() => { dun.dead = true; });
    // Samlingerne smelter væk
    const o = { v: 0 }, helt = this.add((g) => { g.globalAlpha *= o.v; hele.tegn(g); }, { x: bx, y: by, z: 6 }); await this.tween(o, { v: 1 }, 0.4); for (const b of alle) b.n.dead = true; helt.dead = true; if (fl) fl.width = fl.height = 0;
    await this.cheer(); void bund; await this.leg(m, bund);
  }
  private slipBrik: (b: Brik) => void = () => {};
  private hold: Node | null = null;
  /** Pladsen lyser kort op: hun har prøvet den samme brik flere gange. */
  glimt(x: number, y: number, f: Path2D) { const o = { v: 1 }; const n = this.add((g) => { g.globalAlpha *= o.v * (0.6 + Math.sin(this.t * 12) * 0.3); fill(g, f, '#fff3a0'); g.strokeStyle = '#ffcb3a'; g.lineWidth = 5; g.stroke(f); }, { x, y, z: 8 }); void this.wait(1.2).then(() => this.tween(o, { v: 0 }, 0.5)).then(() => { n.dead = true; }); tone(880, { dur: 0.2, vol: 0.12 }); this.hjaelp(); }
  /** Skuffen: bundt af brikker, der er tilbage, vises i håndtaget. */
  tegnSkuffe(rest: () => number, byt?: () => void) {
    const { x, y, w, h } = this.sk, cy = this.h - 50, n = this.add((g) => {
      g.save(); g.translate(0, y + h / 2 - cy); sprite(g, `puslespil-skuffe${w | 0}`, w + 30, h + 40, (q) => { clay(q, box(-w / 2, -h / 2, w, h + 6, 24), '#e0a56e', -h / 2, h / 2 + 6, 7); fill(q, box(-w / 2 + 11, -h / 2 + 11, w - 22, h - 16, 16), '#b97a48'); q.save(); q.globalAlpha = 0.16; for (let i = 1; i < 5; i++) line(q, '#5a3b2a', 3, (p) => { p.moveTo(-w / 2 + 16, -h / 2 + (i * h) / 5); p.lineTo(w / 2 - 16, -h / 2 + (i * h) / 5); }); q.restore(); fill(q, box(-w / 2 + 11, -h / 2 + 11, w - 22, 16, 10), 'rgba(60,30,30,.22)'); }); g.restore();
      const r = rest(); sprite(g, `puslespil-greb${w | 0}`, w + 20, 100, (q) => { clay(q, box(-w / 2 - 2, -38, w + 4, 78, 18), '#c98a55', -38, 40, 6); }); if (!byt || r <= 0) { clay(g, box(-34, -8, 68, 17, 8), '#ffcb3a', -8, 9, 3); return; }
      // Så mange brikker er der endnu i skuffen: en stak
      for (let i = 0; i < Math.min(5, Math.ceil(r / 4)); i++) { g.save(); g.translate(-46 + i * 23, 2 + (i % 2) * 5); g.rotate(i * 0.5 - 0.6 + Math.sin(this.t * 2 + i) * 0.04); sprite(g, 'puslespil-mini' + (i % 5), 60, 60, (q) => clay(q, jig(26, 26, 1, -1, i % 2 ? 1 : -1, 1, 5), [PAL.red, PAL.yellow, PAL.blue, PAL.green, PAL.pink][i % 5], -14, 14, 3)); g.restore(); }
      line(g, '#fff6e6', 6, (q) => { q.arc(w / 2 - 34, 1, 13, -0.5, 4.2); }); fill(g, path((p) => { p.moveTo(w / 2 - 34, -20); p.lineTo(w / 2 - 20, -10); p.lineTo(w / 2 - 34, -2); p.closePath(); }), '#fff6e6');
    }, { x: this.w + 300, y: cy, z: 4, hitW: w, hitH: 88, tag: 'skuffe' });
    n.onDown = () => { if (byt) byt(); else sfx.creak(); }; void this.tween(n, { x: x + w / 2 }, 0.45, ease.back); return n;
  }

  // ---- Fingre: brikkerne må ligge løst, hvor hun slipper dem ----
  up(id: number, x: number, y: number, c = false) {
    const d = this.drags.get(id), b = d && this.brikker.find((q) => q.n === d.node), langt = d?.far; super.up(id, x, y, c); if (this.drags.size === 0) this.hold = null;
    if (!b || b.lagt || !b.n.enabled || b.n.dead) return; if (langt) { this.valgt = null; if (this.rum.brikPaaAgnes(b.n.x, b.n.y)) { b.s = ps(b); void this.sendHome(b.n); return; } this.slipBrik(b); } else { this.valgt = b; b.s = ps(b); for (const o of b.hold) if (o !== b) void this.sendHome(o.n, 0.2); }
  }
  rawUp() { this.hold = null; }
  rawDown(id: number, x: number, y: number) {
    // Tryk på en brik og så et sted på brættet: den flyver derhen
    const b = this.valgt; if (b && !b.lagt && x > 140 && x < this.sk.x) { this.valgt = null; b.n.enabled = false; for (const o of b.hold) o.n.z = 30; void this.tween(b.n, { x, y, scale: 1, rot: 0 }, 0.3, ease.inOut).then(() => { b.n.enabled = true; this.slipBrik(b); }); return true; }
    return super.rawDown(id, x, y);
  }
}
const ps = (b: Brik) => b.n.drag!.home.scale ?? 1;
