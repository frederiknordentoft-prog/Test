import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import * as L from '../liv';
import { fx } from '../engine/particles';
import { PAL, box, circle, clay, fill, line, live, poly, path, shadow, sprite, type Face } from '../art/kit';
import { icon } from '../art/icons';
import { sprite2 } from '../scenes/title';
import { bell, say, sfx, sigSom, speaking, type Line } from '../engine/audio';
import { clamp, ease, pick, rand, sample, shuffle } from '../engine/util';
import { har } from '../gaver';
import { fund } from '../hemmeligheder';
import { nyt } from '../store';
import { frisk, opgave, proev, type Typer } from '../kage/valg';
import { femmere, klokke } from '../kage/kunst';
import { FAMILIE, STEMME, STR, VAEGT, ansigtet, bamse, tingen, zzz, type Hvem, type Moenster, type Paa, type Stil, type Ting } from '../bjorne/bamser';
import { hytte, hyttens, lappe, type Hytte } from '../bjorne/hytte';
import { HISTORIER, type Fortael } from '../bjorne/historier';

type Type = 'pas' | 'to' | 'raekke' | 'vippe' | 'tungest' | 'taarn' | 'groed' | 'mellemst' | 'moenster' | 'husk';
const TYPER: Typer<Type> = { pas: [1, 6], to: [4, 8], raekke: [2, 8], vippe: [3, 8], tungest: [5, 8], taarn: [3, 8], groed: [4, 8], mellemst: [1, 8], moenster: [3, 8], husk: [4, 8] };
const FARVE = [PAL.blue, PAL.red, PAL.yellow, PAL.green, PAL.purple, PAL.orange], MOENSTER: Moenster[] = ['ens', 'prikker', 'striber'];
export interface Bj { k: Hvem; n: Node; x: number; glad: number; gab: number; aab: number; sover: number; gaar: number; loeft: number; /** Forskudt til siden, mens den fjoller. */ skub: number; paa: Paa[]; t: Target; ude: boolean; z: number; /** Kasse under fødderne. */ kasse: number; vaegt: boolean; groed: boolean; /** Uden kasket, så den ikke forveksles med en hue. */ bar: boolean; /** Sidder på vippen: −1 eller 1. */ side: number }
type Spor = { ok: (b: Bj) => boolean; line: Line; tegn: (g: G) => void; nej: boolean };

/** Bjørnefamilien i hytten: størrelse, orden, vægt, udelukkelse og mønstre. Bagefter en lille historie. */
export class Bjorne extends Game implements Fortael {
  id = 'bjorne' as const;
  bj = {} as Record<Hvem, Bj>;
  hyt!: Hytte; private lap!: Node; private klok!: Node; private sving = 0; private ring: (() => void) | null = null;
  private tavle!: Node; private tegnTavle: (g: G) => void = () => {};
  private tryk: ((b: Bj) => void) | null = null; private loes: Node[] = [];
  zoom = { v: 1 }; private trappe = 0;
  optaget = true; private naeste: (() => BotMove | null) | null = null;

  get gulv() { return this.h - 172; }
  private get fy() { return this.h - 326; }
  private get bw() { return this.w - 236; }
  private get lx() { return 214 + this.bw / 2; }
  bot() { return this.optaget ? null : this.naeste?.() ?? null; }
  kulisse() { this.hyt = hyttens(this, this.fy); }
  drawBack(g: G) { sprite2(g, 'bjorne-bag', this.w, this.h, (q) => hytte(q, this.w, this.h, this.fy)); }
  setup() {
    FAMILIE.forEach((k, i) => { this.bj[k] = this.bjoern(k, i); });
    this.lap = this.add((g) => sprite(g, 'bjorne-lap' + Math.round(this.bw), this.bw + 40, 190, (q) => lappe(q, this.bw, 140)), { x: this.lx, y: this.h + 120, z: 15 });
    this.klok = this.add((g) => klokke(g, this.t, this.sving), { x: this.w - 92, y: this.h - 34, z: 24, scale: 0, hitW: 140, hitH: 150, hitY: -50, tag: 'klokke' });
    this.klok.update = (dt) => { this.sving = Math.max(0, this.sving - dt * 1.2); }; this.klok.onDown = () => { sfx.dingdong(); this.sving = 1; if (!this.optaget) this.ring?.(); };
    this.tavle = this.add((g) => { line(g, '#c96a3a', 5, (q) => { q.moveTo(-62, -92); q.lineTo(0, -146); q.lineTo(62, -92); }); fill(g, circle(0, -148, 9), PAL.yellow); sprite(g, 'bjorne-skilt', 230, 230, (q) => { shadow(q, 0, 104, 90, 0.2); clay(q, box(-98, -98, 196, 200, 26), '#c98a55', -98, 102, 7); fill(q, box(-84, -85, 168, 173, 20), '#fffaf0'); }); this.tegnTavle(g); }, { x: 112, y: 322, z: 6, scale: 0, hitW: 190, hitH: 190 });
    this.tavle.onDown = () => { sfx.tap(); this.repeat(); };
  }

  // ---- Bjørnene ----
  private bjoern(k: Hvem, i: number): Bj {
    const s = STR[k], b: Bj = { k, n: null!, x: this.w + 160, glad: 0, gab: 0, aab: 0, sover: 0, gaar: 0, loeft: 0, skub: 0, paa: [], t: { x: 0, y: 0, r: 0 }, ude: true, z: 8 + (4 - i) * 0.2, kasse: 0, vaegt: false, groed: false, bar: false, side: 0 };
    b.n = this.add((g) => {
      if (b.kasse > 1) { const h = b.kasse / s; g.save(); g.translate(0, 72); clay(g, box(-74, 0, 148, h, 8), '#d9a066', 0, h, 6); for (let y = 24; y < h - 6; y += 34) line(g, 'rgba(110,60,30,.25)', 4, (c) => { c.moveTo(-70, y); c.lineTo(70, y); }); g.restore(); }
      g.save(); g.translate(0, -56); const st = b.paa.some((p) => (p.k ?? 1) > 1.1); live(g, 'bjorne-b' + k + (st ? 's' : ''), st ? 640 : 330, st ? 800 : 400, (q) => { q.translate(0, 128); bamse(q, k, { t: this.t, seed: i * 1.7, happy: b.glad > 0, open: b.aab > 0 ? 0.8 : b.glad > 0 ? 0.55 : 0, look: this.blik(b.n.x, b.n.y - 60 * s), sover: b.sover, gab: clamp(b.gab), gaar: b.gaar, bar: b.bar }, b.paa, b.groed ? (c) => { for (const [x, y, r] of [[-20, -140, 8], [14, -136, 9], [26, -150, 6], [-4, -130, 6]]) fill(c, circle(x, y, r), '#f6d9a0'); } : undefined); }, s * this.zoom.v > 0.9 ? 1.1 : 0.8); g.restore();
      if (b.vaegt) sprite(g, 'bjorne-v' + k, 120, 90, (q) => { clay(q, box(-44, -21, 88, 42, 21), '#fffaf0', -21, 21, 4); femmere(q, VAEGT[k], 0, 0, 6.6, PAL.purple); });
      if (b.sover > 0.5) { g.save(); g.translate(56, -170); zzz(g, this.t); g.restore(); }
    }, { x: b.x, y: 0, z: b.z, scale: s, hitW: Math.max(150, 104 / s), hitH: 250, hitY: -50, tag: 'bj:' + k });
    b.t.node = b.n; b.n.onDown = () => { if (this.tryk && !this.optaget) this.tryk(b); else this.leg(b); };
    b.n.update = (dt) => {
      b.glad -= dt; b.aab -= dt; b.gab = Math.max(0, b.gab - dt * 0.7); const S = s * this.zoom.v; b.n.hitW = Math.max(150, 112 / S); b.n.hitH = Math.max(250, 118 / S);
      if (!b.n.drag) { b.n.scale = S; if (!b.side) { b.n.x = b.x + b.skub; b.n.y = this.gulv - 72 * S - b.loeft - b.kasse * this.zoom.v; } }
      b.t.x = b.n.x; b.t.y = b.n.y - 40 * S; b.n.enabled = !b.ude;
      if (k === 'bulder' && !b.ude && !b.glad && !this.tryk && b.sover === 0 && this.idle > 7 && b.gab === 0 && Math.random() < dt * 0.05) { b.gab = 1; } // gaber af sig selv
    };
    return b;
  }
  private blik(x: number, y: number): Face['look'] { const f = this.finger; if (!f || this.t - f.t > 2) return { x: 0, y: 0 }; const dx = f.x - x, dy = f.y - y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; }
  /** Hver bjørn har sin egen måde at være på. */
  private leg(b: Bj) {
    const n = b.n, X = n.x, Y = n.y - 90 * n.scale; n.poke(9); const tal = (l: Line) => { if (!speaking && Math.random() < 0.45) void sigSom(STEMME[b.k], l); };
    // Den svære hemmelighed: fra den mindste til den største
    const nr = FAMILIE.indexOf(b.k); this.trappe = nr === this.trappe ? nr + 1 : nr ? 0 : 1; bell([1046, 880, 698, 587, 440][nr], 0.28); if (this.trappe === 5) { this.trappe = 0; fund(this, 'bjorne.trappe', X, Y); FAMILIE.forEach((k, i) => void this.hop(this.bj[k], 60 + i * 14, i * 0.12)); return; }
    const u = Math.floor(rand(3));
    if (b.k === 'bulder') { if (b.sover) { b.sover = 0; b.gab = 1.6; sfx.hoot(); tal('bjorne.bulder1'); return; } if (u === 0) { void this.tween(b, { sover: 1 }, 0.5); sfx.purr(); void this.wait(4).then(() => { b.sover = 0; }); } else if (u === 1) { b.gab = 1.8; sfx.coo(); for (const k of FAMILIE) if (k !== 'bulder') void this.wait(0.5 + rand(0.6)).then(() => { this.bj[k].gab = 1.3; }); } else { b.glad = 1.2; sfx.giggle(); tal('bjorne.bulder2'); } }
    else if (b.k === 'brumme') { if (u === 0) { sfx.burp(); b.aab = 0.8; for (let i = 0; i < 5; i++) fx.emit({ x: X, y: Y, vx: rand(60, -20), vy: rand(-40, -110), life: 1, size: 18, color: '#ffe2a0', kind: 'smoke' }); tal('bjorne.brumme1'); } else if (u === 1) { sfx.munch(); b.glad = 1; L.flok(this, X, Y - 40, 'bi', 2, 20); tal('bjorne.brumme2'); } else { b.glad = 1.4; fx.hearts(X, Y - 60, 5); sfx.purr(); } }
    else if (b.k === 'bella') { b.glad = 1.4; if (u === 0) { sfx.magic(); void this.tween(n, { rot: Math.PI * 2 }, 0.7, ease.inOut).then(() => { n.rot = 0; }); tal('bjorne.bella1'); } else if (u === 1) { [1, 3, 5].forEach((v, i) => void this.wait(i * 0.18).then(() => sfx.count(v))); void this.hop(b, 70); tal('bjorne.bella2'); } else { sfx.giggle(); L.flok(this, X, Y - 60, 'sommerfugl', 2, 20); } }
    else if (b.k === 'bo') { if (u === 0) { sfx.slide(); void this.tween(n, { rot: -Math.PI * 2 }, 0.55, ease.inOut).then(() => { n.rot = 0; }); void this.hop(b, 90); tal('bjorne.bo1'); } else if (u === 1) { sfx.prut(); sfx.giggle(); b.glad = 1.2; fx.puff(X + 40, n.y + 20, '#d9f0b0', 6); } else { b.glad = 1.2; sfx.boing(); void this.tween(b, { skub: 34 }, 0.15).then(() => this.tween(b, { skub: -34 }, 0.2)).then(() => this.tween(b, { skub: 0 }, 0.2)); tal('bjorne.bo2'); } }
    else if (u === 0) { sfx.squeak(); void this.hop(b, 130); tal('bjorne.bitte1'); } else if (u === 1) { sfx.coo(); b.glad = 1.5; fx.hearts(X, Y - 40, 4); tal('bjorne.bitte2'); } else { let k = 0; const hik = () => { b.aab = 0.2; sfx.plop(); void this.hop(b, 36); if (++k < 3) void this.wait(0.7).then(hik); }; hik(); }
  }
  hop(b: Bj, hoejt = 60, om = 0) { return this.tween(b, { loeft: hoejt }, 0.16, ease.out, om).then(() => this.tween(b, { loeft: 0 }, 0.34, ease.bounce)); }
  /** Stiller netop disse bjørne op i den rækkefølge. Resten går ud af hytten. */
  private async stil(ks: Hvem[], o: { a?: number; b?: number; zoom?: number } = {}) {
    const xs = this.pladser(ks, o.a, o.b); void this.tween(this.zoom, { v: o.zoom ?? 1 }, 0.4); let mest = 0;
    for (const k of FAMILIE) { const b = this.bj[k], i = ks.indexOf(k), X = i < 0 ? this.w + 170 : xs[i]; b.sover = 0; b.kasse = 0; b.side = 0; b.vaegt = b.groed = b.bar = false; b.paa = []; b.n.drag = undefined; b.n.z = b.z; b.t.open = undefined; if (b.ude && i < 0) continue; if (b.ude) b.x = this.w + 170 + i * 30; b.ude = false; const d = Math.min(1.1, 0.25 + Math.abs(X - b.x) / 900); mest = Math.max(mest, d); b.gaar = 1; void this.tween(b, { x: X }, d, ease.inOut).then(() => { b.gaar = 0; if (i < 0) b.ude = true; }); }
    await this.wait(mest + 0.05); return ks.map((k) => this.bj[k]);
  }
  private pladser(ks: Hvem[], a = 224, b = this.w - 26) { const ws = ks.map((k) => 0.3 + STR[k]), sum = ws.reduce((x, y) => x + y); let acc = 0; return ks.map((_, i) => { acc += ws[i]; return a + (b - a) * ((acc - ws[i] / 2) / sum); }); }

  // ---- Fælles for opgaverne ----
  private vink(f: () => BotMove | null) { this.naeste = f; this.optaget = false; this.hint = () => { const m = this.bot(); return !m || 'path' in m ? null : 'tap' in m ? { from: m.tap } : { from: m.drag[0], to: m.drag[1] }; }; }
  private slut() { this.naeste = null; this.hint = null; this.ring = null; this.tryk = null; this.optaget = true; }
  private frem(tegn: (g: G) => void, lap = true, klok = false) { this.tegnTavle = tegn; void this.tween(this.tavle, { scale: 1 }, 0.45, ease.back); void this.tween(this.lap, { y: lap ? this.h - 82 : this.h + 120 }, 0.4, ease.out); void this.tween(this.klok, { scale: klok ? 1 : 0 }, 0.4, ease.back); }
  private xs(n: number, max = 170, hoejre = 24) { const a = 232, b = this.w - hoejre - 14, g = Math.min(max, (b - a) / n); return Array.from({ length: n }, (_, i) => (a + b) / 2 + (i - (n - 1) / 2) * g); }
  private familie(n: number) { return n >= 5 ? [...FAMILIE] : n === 4 ? FAMILIE.filter((_, i) => i !== 1 + Math.floor(this.slump * 3)) : n === 3 ? pick<Hvem[]>([['bitte', 'bella', 'bulder'], ['bo', 'bella', 'bulder'], ['bitte', 'bella', 'brumme'], ['bitte', 'bo', 'brumme']]) : pick<Hvem[]>([['bitte', 'brumme'], ['bo', 'bulder']]); }
  private slump = Math.random();
  private jubel(bs: Bj[]) { bs.forEach((b, i) => { b.glad = 1.8; void this.hop(b, 50, i * 0.08); }); sfx.boing(); }
  private ansigter(g: G, l: [Hvem, number, number, number, number?][]) { for (const [k, x, y, s, a] of l) { g.save(); g.globalAlpha *= a ?? 1; g.translate(x, y); g.scale(s, s); ansigtet(g, k); g.restore(); } }

  async round(i: number) {
    const l = this.level, type = opgave('bjorne', TYPER, l); this.slump = Math.random(); if (!i) { await this.stil([...FAMILIE]); void this.after(say('bjorne.velkommen')); for (const [j, k] of FAMILIE.entries()) void this.hop(this.bj[k], 40, j * 0.15); await this.wait(1.2); }
    await this[type](l); this.slut();
    for (const n of this.loes) { n.enabled = false; void this.tween(n, { scale: 0 }, 0.25, ease.in).then(() => { n.dead = true; }); } this.loes = [];
    void this.tween(this.tavle, { scale: 0 }, 0.3, ease.in); void this.tween(this.klok, { scale: 0 }, 0.3, ease.in); void this.tween(this.lap, { y: this.h + 120 }, 0.35, ease.in); void this.tween(this.zoom, { v: 1 }, 0.3); await this.wait(0.3);
  }
  /** Ting på tæppet, der skal hen til den rigtige bjørn. */
  private async giv(ting: { k: Hvem; t: Ting; s: Stil; ok: (b: Bj) => boolean; grund: (b: Bj) => Line[]; falsk?: boolean }[], bs: Bj[], en = false) {
    let mangler = ting.filter((q) => !q.falsk).length; const xs = en ? [this.lx] : this.xs(ting.length), koe = [...ting]; for (const b of bs) { b.t.open = () => !b.paa.some((p) => p.t === ting[0].t); b.t.r = 70 + 70 * STR[b.k]; }
    await new Promise<void>((ok) => {
      const frem = (q: typeof ting[0], x: number, j: number) => {
        const s = STR[q.k] * 1.06, y = this.h - 82 + (q.t === 'ballon' ? -16 * s : q.t === 'paraply' ? -18 * s : q.t === 'toerklaede' ? -14 * s : 0), n = this.add((g) => tingen(g, q.t, q.s), { x, y, z: 25 + j, scale: 0, hitW: Math.max(108, 112 / s), hitH: Math.max(118, 124 / s), tag: 'ting:' + q.k }); this.loes.push(n); void this.tween(n, { scale: s }, 0.4, ease.back, 0.1 + j * 0.08); n.hitW = 112 / s; n.hitH = 130 / s;
        n.drag = { home: { x, y, scale: s }, targets: () => bs.map((b) => b.t), accepts: (t) => q.ok(bs.find((b) => b.t === t)!), onReject: (t) => { const b = bs.find((c) => c.t === t)!; b.n.poke(-6); this.wrong(...q.grund(b)); }, onAccept: (t) => {
          const b = bs.find((c) => c.t === t)!; this.loes.splice(this.loes.indexOf(n), 1); n.dead = true; b.paa.push({ t: q.t, s: q.s }); b.glad = 1.4; b.n.poke(8); this.right(b.n.x, b.n.y - 60 * STR[b.k], '#ffd75e', ting.length - mangler); if (b.k === 'bitte') sfx.squeak(); mangler--;
          if (!mangler) { this.slut(); ok(); } else if (en) { koe.shift(); frem(koe[0], x, 0); }
        } };
      };
      if (en) frem(koe[0], xs[0], 0); else ting.forEach((q, j) => frem(q, xs[j], j));
      this.vink(() => { if (this.drags.size) return null; for (const q of en ? [koe[0]] : ting) { if (q.falsk) continue; const n = this.loes.find((m) => m.tag === 'ting:' + q.k && (en || m.x === xs[ting.indexOf(q)])), b = bs.find((c) => q.ok(c) && c.t.open!()); if (n?.enabled && n.scale > STR[q.k] && b) { const f = bs.find((c) => c !== b && c.t.open!() && !q.ok(c)); return { drag: [n, b.t], ...(f && { wrong: { drag: [n, f.t] as [Pt, Pt] } }) }; } } return null; });
    });
  }

  // ---- Opgaverne ----
  /** Noget til hver, der passer i størrelsen. Højere oppe kommer tingene én ad gangen, så der ikke er andre at sammenligne med. */
  private async pas(l: number) {
    const ks = this.familie(l < 2 ? 2 : l < 4 ? 3 : l < 5 ? 4 : 5), t = frisk('bjorne.ting', ['hue', 'skaal', 'ballon', 'bold', 'toerklaede', 'krus', 'paraply', ...(har('bjorne.krone') ? ['krone' as const] : [])] as Ting[]), s: Stil = { c: pick(FARVE), m: pick([undefined, 'prikker', 'striber'] as const) }, bs = await this.stil(l < 3 ? ks : shuffle(ks));
    this.frem((g) => { for (const [k, x, y] of [['bulder', -34, -26], ['bo', 44, 0]] as const) { this.ansigter(g, [[k, x, y, STR[k] * 0.62]]); g.save(); g.translate(x, 52); g.scale(STR[k] * 0.62, STR[k] * 0.62); tingen(g, t, s); g.restore(); } });
    void this.ask(`bjorne.${t}` as Line); await this.giv(shuffle(ks).map((k) => ({ k, t, s, ok: (b: Bj) => b.k === k, grund: (b: Bj) => [STR[k] > STR[b.k] ? 'bjorne.forstor' : 'bjorne.forlille'] as Line[] })), bs, l >= 5 && this.slump < 0.5);
    this.jubel(bs); await this.brug(t, bs); await this.cheer();
  }
  /** Tingene bliver brugt til noget. */
  private async brug(t: Ting, bs: Bj[]) {
    const lille = bs.reduce((a, b) => (STR[b.k] < STR[a.k] ? b : a));
    if (t === 'ballon') { sfx.slide(); await this.tween(lille, { loeft: 210 }, 1.3, ease.inOut); sfx.giggle(); await this.wait(0.4); await this.tween(lille, { loeft: 0 }, 1, ease.bounce); }
    else if (t === 'skaal' || t === 'krus') { for (let i = 0; i < 2; i++) { for (const b of bs) b.aab = 0.5; if (t === 'krus') sfx.gulp(); else sfx.munch(); await this.wait(0.6); } sfx.burp(); }
    else if (t === 'paraply') { sfx.splash(); const n = this.add(() => {}, {}); n.update = () => { for (let i = 0; i < 3; i++) fx.emit({ x: rand(this.w, 210), y: 40, vy: 520, g: 300, life: 0.8, kind: 'drop', size: 12, color: '#6cc4ef', drag: 1 }); }; await this.wait(1.6); n.dead = true; }
    else if (t === 'bold') { for (let i = 0; i < 3; i++) { for (const [j, b] of bs.entries()) void this.hop(b, 80, j * 0.07); sfx.boing(); await this.wait(0.55); } }
    else { [1, 3, 5, 3].forEach((v, i) => void this.wait(i * 0.22).then(() => { sfx.count(v); for (const b of bs) b.n.poke(i % 2 ? 9 : -9); })); await this.wait(1); }
  }
  /** Både størrelsen og mønstret skal passe. */
  private async to(l: number) {
    const ks = this.familie(l < 6 ? 3 : l < 8 ? 4 : 5), farver = sample(FARVE, l < 5 ? 2 : 3), stil = (): Stil => ({ c: pick(farver), m: l < 5 ? 'ens' : pick(MOENSTER) }), st = new Map<Hvem, Stil>(); ks.forEach((k) => st.set(k, stil())); const bs = await this.stil(shuffle(ks)), ens = (a: Stil, b: Stil) => a.c === b.c && a.m === b.m;
    for (const b of bs) { b.paa = [{ t: 'toerklaede', s: st.get(b.k)! }]; b.n.poke(6); } sfx.pop();
    const rigtige = ks.map((k) => ({ k, s: st.get(k)! })), falske: { k: Hvem; s: Stil }[] = []; for (let i = 0; i < 40 && falske.length < (l < 6 ? 2 : Math.min(3, 7 - ks.length)); i++) { const k = pick(ks), s = stil(); if (![...rigtige, ...falske].some((q) => q.k === k && ens(q.s, s))) falske.push({ k, s }); }
    this.frem((g) => { const s: Stil = { c: farver[0], m: l < 5 ? 'ens' : 'striber' }; for (const [t, y] of [['hue', -34], ['toerklaede', 34]] as const) { g.save(); g.translate(0, y); g.scale(0.9, 0.9); tingen(g, t, s); g.restore(); } }); void this.ask('bjorne.to');
    await this.giv(shuffle([...rigtige.map((q) => ({ ...q, falsk: false })), ...falske.map((q) => ({ ...q, falsk: true }))]).map((q) => ({ ...q, t: 'hue' as Ting, ok: (b: Bj) => b.k === q.k && ens(q.s, st.get(b.k)!), grund: (b: Bj) => [!ens(q.s, st.get(b.k)!) ? 'bjorne.andetmoenster' : STR[q.k] > STR[b.k] ? 'bjorne.forstor' : 'bjorne.forlille'] as Line[] })), bs);
    this.jubel(bs); await this.brug('hue', bs); await this.cheer();
  }
  /** Stil op i rækkefølge ved at bytte plads. Fra trin 7 er det ballonerne, der tæller, og de passer ikke til bjørnene. */
  private async raekke(l: number) {
    const ks = this.familie(l < 4 ? 3 : l < 5 ? 4 : 5), ned = l >= 4 && this.slump < 0.4, bal = l >= 7; let r = shuffle(ks); const str = new Map(ks.map((k) => [k, STR[k]])); if (bal) { const v = shuffle(ks.map((k) => STR[k])); ks.forEach((k, i) => str.set(k, v[i])); }
    const maal = [...ks].sort((a, b) => (str.get(a)! - str.get(b)!) * (ned ? -1 : 1)); while (r.filter((k, i) => k === maal[i]).length > ks.length - 3 + (ks.length > 3 ? 0 : 1)) r = shuffle(ks);
    const a = 224, b = this.w - (bal ? 60 : 26), bs = await this.stil(r, { a, b }), c = pick(FARVE); if (bal) for (const q of bs) q.paa = [{ t: 'ballon', s: { c }, k: (str.get(q.k)! * 0.95) / STR[q.k] }];
    this.frem((g) => { [0.45, 0.75, 1.1].forEach((s0, i) => { const s = ned ? 1.55 - s0 : s0, x = (i - 1) * 54; if (bal) { g.save(); g.translate(x, 20 - s * 30); g.scale(s * 0.62, s * 0.62); tingen(g, 'ballon', { c }); g.restore(); } else this.ansigter(g, [['bella', x, 24 - s * 26, s * 0.5]]); }); line(g, PAL.green, 8, (q) => { q.moveTo(-50, 62); q.lineTo(44, 62); q.moveTo(28, 48); q.lineTo(46, 62); q.lineTo(28, 76); }); }, false, true);
    const flyt = (fart = 0.35) => { const xs = this.pladser(r, a, b); r.forEach((k, i) => { const q = this.bj[k], n = q.n; q.x = xs[i]; if (n.drag) { n.drag.home = { x: xs[i], y: this.gulv - 72 * STR[k], scale: STR[k] }; if (!this.drags.size || ![...this.drags.values()].some((d) => d.node === n)) void this.tween(n, { x: xs[i], y: this.gulv - 72 * STR[k], scale: STR[k], rot: 0 }, fart, ease.back); } }); return xs; };
    for (const q of bs) q.n.drag = { home: { x: q.x, y: q.n.y, scale: STR[q.k] }, targets: () => r.filter((k) => k !== q.k).map((k) => ({ x: this.bj[k].x, y: this.gulv - 80, r: 84, node: this.bj[k].n })), accepts: () => true, onPick: () => { q.glad = 0.5; }, onAccept: (t) => { const i = r.indexOf(q.k), j = r.findIndex((k) => this.bj[k].x === t.x); if (j >= 0) [r[i], r[j]] = [r[j], r[i]]; q.n.enabled = true; sfx.plop(); flyt(); } };
    void this.ask(bal ? (ned ? 'bjorne.ballonned' : 'bjorne.ballonop') : ned ? 'bjorne.raekkened' : 'bjorne.raekkeop', 'bjorne.ring');
    await new Promise<void>((ok) => {
      this.ring = () => { const i = r.findIndex((k, j) => j > 0 && (str.get(k)! - str.get(r[j - 1])!) * (ned ? -1 : 1) < 0); if (i < 0) { this.slut(); ok(); return; } for (const k of [r[i - 1], r[i]]) this.bj[k].n.poke(12); this.wrong(bal ? 'bjorne.byttom2' : 'bjorne.byttom'); };
      this.vink(() => { if (this.drags.size) return null; const i = maal.findIndex((k, j) => r[j] !== k), kl = { x: this.klok.x, y: this.klok.y - 50 }; if (i < 0) return { tap: kl }; const n = this.bj[maal[i]].n, t = { x: this.bj[r[i]].x, y: this.gulv - 80 }; return Math.abs(n.x - this.bj[maal[i]].x) < 4 ? { drag: [{ x: n.x, y: n.y - 30 * n.scale }, t], wrong: { tap: kl } } : null; });
    });
    for (const q of bs) { q.n.drag = undefined; q.n.enabled = true; } this.right(this.w * 0.56, this.gulv - 120); r.forEach((k, i) => { const v = FAMILIE.indexOf(k); void this.wait(i * 0.2).then(() => { bell([1046, 880, 698, 587, 440][v], 0.35); this.bj[k].glad = 1.5; void this.hop(this.bj[k], 80); }); }); await this.wait(r.length * 0.2 + 0.5); await this.cheer();
  }
  private vp = { x: 0, y: 0, L: 230, th: 0, om: 0, V: [0, 0] };
  /** Vippen: en planke med rigtig tyngde. Den tunge side falder, slår i og hopper lidt. */
  private vippen(vaegte: () => [number, number], ned: (side: number) => void) {
    const P = this.vp; Object.assign(P, { x: this.w * 0.555, y: this.gulv - 84, th: 0.0, om: 0 }); let stille = 0;
    const n = this.add((g) => {
      sprite(g, 'bjorne-vfod', 200, 130, (q) => { shadow(q, 0, 50, 84, 0.25); clay(q, poly(0, -44, 56, 50, -56, 50), PAL.orange, -44, 50, 7); clay(q, circle(0, 4, 13), '#fffaf0', -9, 17, 3); });
      g.save(); g.translate(0, -40); g.rotate(P.th); sprite(g, 'bjorne-planke', P.L * 2 + 120, 70, (q) => { clay(q, box(-P.L - 46, -12, P.L * 2 + 92, 26, 13), PAL.blue, -12, 14, 6); for (const d of [-1, 1]) clay(q, box(d * P.L - 52, -19, 104, 15, 7), PAL.yellow, -19, -4, 3); }); clay(g, circle(0, 0, 11), PAL.yellow, -11, 11, 2); g.restore();
    }, { x: P.x, y: P.y + 40, z: 7, scale: 0 }); void this.tween(n, { scale: 1 }, 0.4, ease.back); this.loes.push(n);
    n.update = (dt) => {
      const [a, b] = vaegte(); for (let r = Math.min(dt, 0.1); r > 0; r -= 1 / 120) { const d = Math.min(r, 1 / 120), m = 1.5 + (a + b) * 0.35; P.om += (((b - a) * 7.5) / m - P.om * 1.3 - (a === b ? P.th * 16 + P.om * 1.2 : 0)) * d; P.th += P.om * d; if (Math.abs(P.th) > 0.27) { P.th = Math.sign(P.th) * 0.27; if (Math.abs(P.om) > 0.5) { sfx.snap(); ned(Math.sign(P.th)); fx.puff(P.x + Math.sign(P.th) * P.L, P.y + 62, '#f3dcc0', 4); } P.om *= -0.32; } }
      stille = Math.abs(P.th) < 0.02 && Math.abs(P.om) < 0.05 ? stille + dt : 0;
    };
    return { n, ende: (s: number) => ({ x: P.x + s * P.L * Math.cos(P.th), y: P.y - 18 + s * P.L * Math.sin(P.th) }), stille: () => stille };
  }
  /** Få vippen til at stå lige. Prikkerne på maven er bjørnens vægt. */
  private async vippe(l: number) {
    const M: [Hvem[], Hvem[]][] = l < 4 ? [[['bella'], ['bitte', 'bo', 'brumme']], [['brumme'], ['bitte', 'bo', 'bella']]] : l < 6 ? [[['bulder'], ['bitte', 'bo', 'bella', 'brumme']], [['brumme'], ['bitte', 'bo', 'bella', 'bulder']]] : [[['bulder', 'bitte'], ['bo', 'bella', 'brumme']], [['brumme', 'bella'], ['bitte', 'bo', 'bulder']], [['bulder', 'bo'], ['bitte', 'bella', 'brumme']], [['brumme', 'bo'], ['bitte', 'bella', 'bulder']]];
    const [ven, fri] = M[+nyt('bjorne.vip' + M.length, M.map((_, i) => String(i)), 1)], alle = [...ven, ...shuffle(fri)], sum = ven.reduce((a, k) => a + VAEGT[k], 0), Z = 0.66; const bs = await this.stil(alle, { zoom: Z, a: 250, b: this.w - 30 }), S = (k: Hvem) => STR[k] * Z;
    const side: [Bj[], Bj[]] = [[], []], tyngde = (l: Bj[]) => l.reduce((a, b) => a + VAEGT[b.k], 0), hop = [{ y: 0, v: 0 }, { y: 0, v: 0 }]; let traek = 0; for (const b of bs) { b.vaegt = true; b.n.poke(5); }
    this.frem((g) => { line(g, PAL.blue, 13, (q) => { q.moveTo(-66, 24); q.lineTo(66, 24); }); fill(g, poly(0, 26, 24, 66, -24, 66), PAL.orange); this.ansigter(g, [['bulder', -46, -14, 0.52], ['brumme', 40, -8, 0.42], ['bitte', 52, -50, 0.26]]); }, false);
    const v = this.vippen(() => [tyngde(side[0]), tyngde(side[1])], (s) => { hop[s < 0 ? 1 : 0].v = 190; const anden = side[s < 0 ? 1 : 0]; if (anden.length) sfx.giggle(); }), oppe = { x: 0, y: 0, r: 165, node: v.n } as Target; oppe.node = undefined;
    const styr = v.n.update!; v.n.update = (dt) => { styr(dt); for (const i of [0, 1]) { const e = v.ende(i ? 1 : -1), h = hop[i]; h.v -= 900 * dt; h.y = Math.max(0, h.y + h.v * dt); if (!h.y) h.v = Math.max(0, h.v); let y = e.y - h.y; for (const b of side[i]) { const s = S(b.k); if (![...this.drags.values()].some((d) => d.node === b.n) && b.side) { b.n.x += (e.x - b.n.x) * Math.min(1, dt * 14); b.n.y += (y - 72 * s - b.n.y) * Math.min(1, dt * 18); b.n.rot = this.vp.th * 0.6; b.n.scale = s; } y -= 205 * s; } if (i) { oppe.x = e.x; oppe.y = e.y - 60; } } };
    const op = (b: Bj, i: number) => { b.side = i ? 1 : -1; side[i].push(b); side[i].sort((p, q) => VAEGT[q.k] - VAEGT[p.k]); side[i].forEach((q, j) => { q.n.z = 9 + j * 0.1; }); hop[1 - i].v = 120; sfx.boing(); b.glad = 0.9; };
    for (const b of bs) if (ven.includes(b.k)) op(b, 0); await this.wait(0.3); void this.ask('bjorne.vippe');
    // De andre stiller sig forrest, klar til at blive løftet op
    const fr = bs.filter((b) => fri.includes(b.k)), X = this.pladser(fr.map((b) => b.k), 330, this.w - 60); fr.forEach((b, i) => {
      const s = S(b.k), home = { x: X[i], y: this.h - 38 - 72 * s, scale: s }; b.x = X[i]; b.n.z = 20 + i; void this.tween(b.n, home, 0.4, ease.out);
      b.n.drag = { home, targets: () => (b.side ? [0.3, 0.55, 0.8].map((u) => ({ x: this.w * u, y: this.h - 70, r: 150 })) : [oppe]), accepts: () => true, onAccept: () => { traek++; b.n.enabled = true; if (b.side) { b.side = 0; side[1].splice(side[1].indexOf(b), 1); b.n.z = 20 + i; void this.sendHome(b.n); } else op(b, 1); if (traek > ven.length + 5) this.mistakes = Math.max(this.mistakes, 1); } };
    });
    await new Promise<void>((ok) => {
      const vagt = this.add(() => {}, {}); vagt.update = () => { if (side[1].length && tyngde(side[0]) === tyngde(side[1]) && v.stille() > 0.5 && !this.drags.size) { vagt.dead = true; this.slut(); ok(); } };
      this.vink(() => { if (this.drags.size || (tyngde(side[1]) === sum)) return null; const over = side[1].find((b) => !losning.includes(b.k)); if (over) return { drag: [{ x: over.n.x, y: over.n.y - 30 * over.n.scale }, { x: this.w * 0.55, y: this.h - 70 }] }; const b = fr.find((q) => losning.includes(q.k) && !q.side); return b && Math.abs(b.n.x - b.x) < 3 ? { drag: [{ x: b.n.x, y: b.n.y - 30 * b.n.scale }, oppe] } : null; });
      const del = (i: number, rest: number, v: Hvem[]): Hvem[] | null => (rest === 0 ? v : i >= fri.length || rest < 0 ? null : del(i + 1, rest - VAEGT[fri[i]], [...v, fri[i]]) ?? del(i + 1, rest, v)), losning = del(0, sum, [])!;
    });
    this.right(this.vp.x, this.vp.y - 60); for (const b of [...side[0], ...side[1]]) b.glad = 2; for (let i = 0; i < 3; i++) { this.vp.om = i % 2 ? -1.6 : 1.6; hop[i % 2].v = 170; sfx.boing(); await this.wait(0.4); } await this.cheer(); for (const b of bs) { b.n.drag = undefined; b.side = 0; b.vaegt = false; b.n.enabled = true; b.x = b.n.x; b.n.rot = 0; }
  }
  /** Ens gaver: kun vippen kan sige, hvilken der er tungest. Den største er ikke altid den tungeste. */
  private async tungest(l: number) {
    const n = l < 7 ? 3 : 4, let_ = l >= 6 && this.slump < 0.45, vgt = shuffle([1, 2, 3.4, 5]).slice(0, n), ret = vgt.indexOf(let_ ? Math.min(...vgt) : Math.max(...vgt)), str = shuffle([0.78, 0.9, 1.04, 1.16]).slice(0, n), fv = sample([PAL.red, PAL.green, PAL.purple, PAL.yellow, PAL.pink], n);
    const [hv] = await this.stil(['bulder'], { a: this.w - 200, b: this.w - 20, zoom: 0.8 }); this.frem((g) => { line(g, PAL.blue, 13, (q) => { q.moveTo(-62, 4); q.lineTo(62, 40); }); fill(g, poly(0, 24, 24, 66, -24, 66), PAL.orange); for (const [x, y, on] of [[-46, -28, let_], [46, 0, !let_]] as const) { g.save(); g.globalAlpha = on ? 1 : 0.35; g.translate(x, y); clay(g, box(-24, -20, 48, 42, 8), PAL.pink, -20, 22, 3); clay(g, box(-5, -20, 10, 42, 0), '#fffaf0', -20, 22, 0); if (on) fill(g, poly(-13, -48, 13, -48, 0, -28), PAL.green); g.restore(); } }, true);
    const paa: (number | null)[] = [null, null], v = this.vippen(() => [paa[0] === null ? 0 : vgt[paa[0]], paa[1] === null ? 0 : vgt[paa[1]]], () => {}), E: Target[] = [{ x: 0, y: 0, r: 130 }, { x: 0, y: 0, r: 130 }], xs = this.xs(n, 150, 200), ns: Node[] = []; void this.ask(let_ ? 'bjorne.letteste' : 'bjorne.tungeste');
    const styr = v.n.update!; v.n.update = (dt) => { styr(dt); for (const i of [0, 1]) { const e = v.ende(i ? 1 : -1); E[i].x = e.x; E[i].y = e.y - 40; const j = paa[i], q = j === null ? null : ns[j]; if (q && ![...this.drags.values()].some((d) => d.node === q)) { q.x += (e.x - q.x) * Math.min(1, dt * 14); q.y += (e.y - 38 * str[j!] - q.y) * Math.min(1, dt * 18); q.rot = this.vp.th; } } };
    await new Promise<void>((ok) => {
      vgt.forEach((_, j) => {
        const home = { x: xs[j], y: this.h - 82, scale: str[j] }, q = this.add((g) => sprite(g, 'bjorne-gave' + fv[j], 130, 130, (c) => { clay(c, box(-40, -30, 80, 68, 10), fv[j], -30, 38, 5); clay(c, box(-8, -30, 16, 68, 0), '#fffaf0', -30, 38, 1); clay(c, box(-46, -42, 92, 18, 7), fv[j], -42, -24, 3); clay(c, box(-8, -42, 16, 18, 0), '#fffaf0', -42, -24, 1); for (const d of [-1, 1]) { c.save(); c.translate(0, -44); c.rotate(d * 0.8); clay(c, box(-7, -24, 14, 24, 7), '#fffaf0', -24, 0, 2); c.restore(); } }), { x: home.x, y: home.y, z: 25 + j, scale: 0, hitW: 112, hitH: 118, tag: 'gave:' + j }); ns.push(q); this.loes.push(q); void this.tween(q, { scale: str[j] }, 0.35, ease.back, j * 0.08);
        q.drag = { home, targets: () => [...E.filter((_, i) => paa[i] !== j), { x: hv.n.x, y: hv.n.y - 20, r: 120, node: hv.n }], accepts: (t) => E.includes(t) || j === ret, onReject: () => { hv.n.poke(-6); if (paa.includes(j)) paa[paa.indexOf(j)] = null; this.wrong(let_ ? 'bjorne.ikkeletteste' : 'bjorne.ikketungeste'); }, onAccept: (t) => {
          if (paa.includes(j)) paa[paa.indexOf(j)] = null; const i = E.indexOf(t); if (i >= 0) { const gl = paa[i]; if (gl !== null) void this.sendHome(ns[gl]); paa[i] = j; q.enabled = true; sfx.snap(); return; }
          this.slut(); void this.tween(q, { x: hv.n.x, y: hv.n.y + 30 }, 0.2).then(() => ok());
        } };
      });
      this.vink(() => { if (this.drags.size) return null; const f = (ret + 1) % n, q = ns[ret]; if (!q.enabled || q.scale < str[ret] * 0.95) return null; if (paa[0] === null && paa[1] === null) return { drag: [ns[f], E[0]] }; return { drag: [{ x: q.x, y: q.y }, { x: hv.n.x, y: hv.n.y - 20 }], ...(!paa.includes(f) && { wrong: { drag: [ns[f], { x: hv.n.x, y: hv.n.y - 20 }] as [Pt, Pt] } }) }; });
    });
    const q = ns[ret]; this.right(q.x, q.y); await this.wait(0.3); sfx.pop(); fx.sparkle(q.x, q.y, '#ffd75e', 20, 360); q.dead = true; const ind = let_ ? pick(['ballon', 'blomst'] as const) : pick(['elefant', 'hus'] as const), t = this.add((g) => icon(g, ind), { x: q.x, y: q.y, z: 40, scale: 0 }); this.loes.push(t); void this.tween(t, { scale: 1.3, y: q.y - 130 }, 0.5, ease.back); hv.glad = 2; if (!let_) { await this.wait(0.7); void this.tween(t, { y: this.gulv - 30 }, 0.35, ease.in).then(() => { sfx.snap(); fx.puff(t.x, this.gulv, '#f3dcc0', 10); hv.n.poke(-14); void this.hop(hv, 60); }); } await this.wait(0.8); await this.cheer();
  }
  /** Tårnet: den største nederst, ellers vælter det. Fra trin 6 skal det være præcis højt nok til honningen. */
  private async taarn(l: number) { if (l >= 6 && this.slump < 0.62) return this.hoejde(l);
    const n = l < 4 ? 3 : l < 5 ? 4 : 5, br = n === 3 ? [104, 156, 214] : n === 4 ? [100, 138, 178, 222] : [96, 126, 158, 192, 230], H = 54, X = this.w * 0.56, Y = this.gulv + 6, taarn: number[] = [], fv = shuffle(FARVE), hjem = shuffle(br.map((_, i) => i)); await this.stil(['bo'], { a: 236, b: 330 }); const bo = this.bj.bo;
    this.frem((g) => { [96, 66, 40].forEach((b, i) => clay(g, box(-b / 2, 30 - i * 34, b, 32, 8), fv[i], 30 - i * 34, 62 - i * 34, 3)); this.ansigter(g, [['bo', 0, -58, 0.36]]); }); const ns: Node[] = [], tot = br.reduce((a, b) => a + b * 0.86 + 14, 0), k = Math.min(1, (this.bw - 30) / tot); let acc = 224 + (this.bw - 20 - tot * k) / 2; const hx: number[] = []; for (const i of hjem) { const b = (br[i] * 0.86 + 14) * k; hx[i] = acc + b / 2; acc += b; }
    const top = () => Y - taarn.length * H, T: Target = { x: X, y: 0, r: 165 }; let falder = false; void this.ask('bjorne.taarn'); this.maerke(X, Y, 250);
    await new Promise<void>((ok) => {
      br.forEach((b, i) => {
        const home = { x: hx[i], y: this.h - 82, scale: 0.86 * k }, q = this.add((g) => this.klods(g, b, H, fv[i], i), { x: home.x, y: home.y, z: 25, scale: 0, hitW: Math.max(108, b), hitH: 100, tag: 'klods:' + i }); ns.push(q); this.loes.push(q); void this.tween(q, { scale: home.scale }, 0.35, ease.back, i * 0.06);
        q.drag = { home, targets: () => { T.y = top() - 50; return falder ? [] : [T]; }, accepts: () => true, onAccept: () => {
          const under = taarn.at(-1), gal = under !== undefined && br[under] < b; taarn.push(i); q.z = 10 + taarn.length * 0.1; falder = true;
          void this.tween(q, { x: X, y: top() + H / 2, rot: 0, scale: 1 }, 0.26, ease.in).then(async () => {
            sfx.snap(); fx.puff(X, top() + H, '#f3dcc0', 4); if (!gal) { falder = false; this.right(X, top(), '#ffd75e', taarn.length); if (taarn.length === n) { this.slut(); ok(); } return; }
            // Rokker, vælter og triller hjem igen
            for (let j = 0; j < 4; j++) { for (const [m, c] of taarn.entries()) void this.tween(ns[c], { rot: (j % 2 ? 1 : -1) * 0.03 * (m + 1), x: X + (j % 2 ? 1 : -1) * m * 5 }, 0.12); sfx.creak(); await this.wait(0.13); }
            sfx.slide(false); this.wrong('bjorne.vaelter'); await Promise.all(taarn.map((c, m) => this.falder(ns[c], Y, (m % 2 ? 1 : -1) * rand(260, 120), -m * 40))); sfx.giggle(); for (const c of taarn) { ns[c].enabled = true; void this.sendHome(ns[c]); } taarn.length = 0; falder = false;
          });
        } };
      });
      this.vink(() => { const v = Math.max(...br.map((_, j) => (taarn.includes(j) ? -1 : j))), f = v - 1; if (falder || this.drags.size || v < 0) return null; T.y = top() - 50; return ns[v].enabled && Math.abs(ns[v].x - hx[v]) < 3 && ns[v].scale > 0.8 * k ? { drag: [ns[v], { x: X, y: T.y }], ...(f >= 0 && !taarn.length && { wrong: { drag: [ns[f], { x: X, y: T.y }] as [Pt, Pt] } }) } : null; });
    });
    await this.klatre(bo, X, Y, n * H, H, br); await this.cheer(); await this.ned(bo);
  }
  private klods(g: G, b: number, h: number, c: string, v: number) { sprite(g, `bjorne-kl${b}-${h}${c}`, b + 40, h + 40, (q) => { clay(q, box(-b / 2, -h / 2, b, h, 12), c, -h / 2, h / 2, 6); q.globalAlpha = 0.55; if (v % 3 === 0) for (let x = -b / 2 + 22; x < b / 2 - 8; x += 26) fill(q, circle(x, 0, 7), '#fffaf0'); else if (v % 3 === 1) fill(q, box(-b / 2 + 10, -6, b - 20, 12, 6), '#fffaf0'); else for (let x = -b / 2 + 20; x < b / 2 - 10; x += 24) fill(q, poly(x - 9, 9, x + 9, 9, x, -11), '#fffaf0'); }); }
  private maerke(x: number, y: number, b: number) { const n = this.add((g) => sprite(g, 'bjorne-plads' + b, b + 40, 70, (q) => { clay(q, box(-b / 2, -12, b, 24, 12), '#fffaf0', -12, 12, 4); q.setLineDash([12, 9]); line(q, '#e0a56e', 4, (c) => { c.moveTo(-b / 2 + 18, 0); c.lineTo(b / 2 - 18, 0); }); q.setLineDash([]); }), { x, y: y + 11, z: 6.9 }); this.loes.push(n); }
  /** En klods, der vælter: rigtigt fald med hop og drej, så den bliver liggende et øjeblik. */
  private falder(n: Node, jord: number, vx: number, vy: number) { let v = vy, w = vx / 90, liv = 1.15; const u = n.update; return new Promise<void>((ok) => { n.update = (dt) => { liv -= dt; v += 1500 * dt; n.y += v * dt; n.x += vx * dt; n.rot += w * dt; if (n.y > jord - 26 && v > 0) { n.y = jord - 26; if (v > 160) sfx.tick(); v *= -0.42; vx *= 0.72; w *= 0.6; } if (liv < 0) { n.update = u; ok(); } }; }); }
  private async klatre(b: Bj, X: number, Y: number, hoejde: number, H: number, br: number[]) {
    b.glad = 0.5; await this.tween(b, { x: X - br.at(-1)! / 2 - 40 }, 0.4); b.n.z = 14; const trin = Math.round(hoejde / H); for (let i = 1; i <= trin; i++) { sfx.count(Math.min(5, i)); const bw = br.length > 1 ? br[br.length - i] : br[0]; void this.tween(b, { x: i === trin ? X : X - bw / 2 + 12 }, 0.24, ease.out); await this.tween(b, { loeft: i * H + 24 - (this.gulv - Y) * -1 + 0 }, 0.16, ease.out); await this.tween(b, { loeft: i * H - (Y - this.gulv) }, 0.1, ease.in); sfx.tick(); }
    b.glad = 2.4; sfx.fanfare(); fx.sparkle(X, Y - hoejde - 120, '#ffd75e', 24, 420); await this.wait(0.7);
  }
  private async ned(b: Bj) { sfx.slide(false); await this.tween(b, { loeft: 0 }, 0.5, ease.bounce); b.n.z = b.z; }
  /** Byg præcis så højt, at Bitte kan nå honningen. Striberne på kasserne kan tælles. */
  private async hoejde(l: number) {
    const V = l < 7 ? [1, 2, 3, 3] : l < 8 ? [1, 2, 2, 3, 4] : [1, 2, 3, 3, 4], maal = l < 7 ? pick([4, 5]) : l < 8 ? pick([5, 6, 7]) : pick([6, 7, 8]), U = Math.min(46, (this.gulv - 250) / 8.6), X = this.w * 0.52, Y = this.gulv + 6, taarn: number[] = [], fv = shuffle([PAL.orange, PAL.green, PAL.purple, PAL.blue, PAL.pink]), ns: Node[] = [], bi = this.bj.bitte; await this.stil(['bitte'], { a: 236, b: 320 });
    this.frem((g) => { clay(g, box(-54, -20, 52, 84, 8), fv[0], -20, 64, 4); this.ansigter(g, [['bitte', -28, -48, 0.36]]); line(g, PAL.green, 6, (q) => { q.moveTo(20, 60); q.lineTo(20, -12); q.moveTo(8, 2); q.lineTo(20, -14); q.lineTo(32, 2); }); g.save(); g.translate(54, -34); g.scale(0.62, 0.62); krukke(g); g.restore(); });
    const hy = Y - maal * U, hylde = this.add((g) => { for (let i = 0; i < maal; i++) { fill(g, box(-104, i * U + 3, 12, U - 6, 5), i % 2 ? '#fffaf0' : PAL.yellow); } g.setLineDash([12, 10]); line(g, '#fffaf0', 5, (q) => { q.moveTo(-90, 0); q.lineTo(120, 0); }); g.setLineDash([]); g.save(); g.translate(178, 14); clay(g, box(-54, 0, 108, 16, 8), '#c96a3a', 0, 16, 3); g.translate(0, -2); if (!taget) krukke(g); g.restore(); }, { x: X, y: hy, z: 9, alpha: 0 }); let taget = false; void this.tween(hylde, { alpha: 1 }, 0.4); this.loes.push(hylde); this.maerke(X, Y, 150);
    const vb = 118, hx = this.xs(V.length, 160), sum = () => taarn.reduce((a, i) => a + V[i], 0), T: Target = { x: X, y: 0, r: 160 }; let optag = false; void this.ask('bjorne.hoejde');
    const tyngde = () => { let y = Y; for (const i of taarn) { void this.tween(ns[i], { x: X, y: y - (V[i] * U) / 2, rot: 0, scale: 1 }, 0.25, ease.in); y -= V[i] * U; } };
    await new Promise<void>((ok) => {
      V.forEach((v, i) => {
        const s = Math.min(0.92, 120 / (v * U)), home = { x: hx[i], y: this.h - 82, scale: s }, q = this.add((g) => sprite(g, `bjorne-ho${v}${fv[i]}`, vb + 30, v * U + 30, (c) => { const h = v * U; clay(c, box(-vb / 2, -h / 2 + 1, vb, h - 2, 10), fv[i], -h / 2, h / 2, 6); for (let j = 1; j < v; j++) line(c, 'rgba(255,250,240,.85)', 5, (d) => { d.moveTo(-vb / 2 + 8, -h / 2 + j * U); d.lineTo(vb / 2 - 8, -h / 2 + j * U); }); for (let j = 0; j < v; j++) fill(c, circle(0, -h / 2 + (j + 0.5) * U, 8), '#fffaf0'); }), { x: home.x, y: home.y, z: 25, scale: 0, hitW: 122, hitH: Math.max(v * U, 112), tag: 'kasse:' + v }); ns.push(q); this.loes.push(q); void this.tween(q, { scale: s }, 0.35, ease.back, i * 0.06);
        q.drag = { home, targets: () => { T.y = Y - sum() * U - 40; return optag ? [] : taarn.includes(i) ? [0.3, 0.55, 0.8].map((u) => ({ x: this.w * u, y: this.h - 70, r: 150 })) : [T]; }, accepts: () => true, onAccept: () => {
          q.enabled = true; const j = taarn.indexOf(i); if (j >= 0) { taarn.splice(j, 1); void this.sendHome(q); q.z = 25; tyngde(); return; } taarn.push(i); q.z = 10; optag = true; tyngde();
          void this.wait(0.3).then(async () => { sfx.snap(); fx.puff(X, Y - sum() * U + V[i] * U, '#f3dcc0', 4); if (sum() === maal) { this.slut(); ok(); return; } if (sum() > maal) { this.wrong('bjorne.forhoejt'); hylde.poke(8); taarn.pop(); await this.falder(q, Y, 200, -160); void this.sendHome(q); q.z = 25; } else void say(`n.${sum()}` as Line); optag = false; });
        } };
      });
      const del = (i: number, rest: number, v: number[]): number[] | null => (rest === 0 ? v : i >= V.length || rest < 0 ? null : del(i + 1, rest - V[i], [...v, i]) ?? del(i + 1, rest, v)), los = del(0, maal, [])!;
      this.vink(() => { if (optag || this.drags.size) return null; const gal = taarn.find((i) => !los.includes(i)), t = (): Pt => ({ x: X, y: Y - sum() * U - 40 }); if (gal !== undefined) return { drag: [ns[gal], { x: this.w * 0.55, y: this.h - 70 }] }; const i = los.find((j) => !taarn.includes(j)); return i !== undefined && ns[i].enabled && Math.abs(ns[i].x - hx[i]) < 3 ? { drag: [ns[i], t()] } : null; });
    });
    for (const i of taarn) ns[i].enabled = false; this.right(X, hy); await this.klatre(bi, X, Y, maal * U, U, [vb]); taget = true; bi.paa = []; sfx.gulp(); fx.hearts(X, hy - 100, 6); L.flok(this, X + 170, hy - 40, 'bi', 3, 30); bi.aab = 0.8; await this.wait(0.7); await this.cheer(); await this.ned(bi);
  }
  /** Hvem har spist grøden? Hvert spor udelukker nogen. */
  private async groed(l: number) {
    const n = l < 5 ? 3 : l < 7 ? 4 : 5, antal = l < 6 ? 2 : l < 8 ? 2 : 3, ks = this.familie(n), t: Stil = { c: pick([PAL.red, PAL.blue, PAL.green]) }, h: Stil = { c: pick([PAL.yellow, PAL.purple, PAL.orange]) }, stoerst = ks.at(-1)!, mindst = ks[0];
    const nej = (f: (g: G) => void) => (g: G) => { g.save(); g.globalAlpha = 0.55; f(g); g.restore(); g.lineWidth = 9; g.strokeStyle = '#6b6184'; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.moveTo(-31, 31); g.lineTo(31, -31); g.stroke(); }, tt = (k: Ting, s: Stil) => (g: G) => { g.scale(0.72, 0.72); tingen(g, k, s); }, an = (k: Hvem) => (g: G) => this.ansigter(g, [[k, 0, 0, 0.5]]);
    const hat = (b: Bj) => b.paa.some((p) => p.t === 'hue'), tk = (b: Bj) => b.paa.some((p) => p.t === 'toerklaede');
    const S: Spor[] = [{ ok: hat, line: 'bjorne.spor.hue', tegn: tt('hue', h), nej: false }, { ok: (b) => !hat(b), line: 'bjorne.spor.ikkehue', tegn: nej(tt('hue', h)), nej: true }, { ok: tk, line: 'bjorne.spor.toerk', tegn: tt('toerklaede', t), nej: false }, { ok: (b) => !tk(b), line: 'bjorne.spor.ikketoerk', tegn: nej(tt('toerklaede', t)), nej: true }, { ok: (b) => b.k !== stoerst, line: 'bjorne.spor.ikkestoerst', tegn: nej(an(stoerst)), nej: true }, { ok: (b) => b.k !== mindst, line: 'bjorne.spor.ikkemindst', tegn: nej(an(mindst)), nej: true }];
    const bs = await this.stil(shuffle(ks)); let spor: Spor[] = [], tyv: Bj = bs[0]; for (let i = 0; i < 400; i++) { for (const b of bs) b.paa = [...(Math.random() < 0.5 ? [{ t: 'hue' as Ting, s: h }] : []), ...(Math.random() < 0.5 ? [{ t: 'toerklaede' as Ting, s: t }] : [])]; spor = sample(S, antal); const uden = (j: number) => bs.filter((b) => spor.every((s, k) => k === j || s.ok(b))).length; tyv = bs.find((b) => spor.every((s) => s.ok(b))) ?? bs[0]; if (uden(-1) === 1 && spor.every((_, j) => uden(j) > 1)) break; }
    for (const b of bs) { b.bar = true; b.n.poke(5); } sfx.pop(); let vist = 0;
    this.frem((g) => { spor.forEach((s, i) => { if (i >= vist) return; g.save(); g.translate(antal < 3 ? 0 : i === 2 ? 0 : i ? 42 : -42, antal < 3 ? (i ? 40 : -44) : i === 2 ? 40 : -38); const k = antal < 3 ? 0.84 : 0.76; g.scale(k, k); s.tegn(g); g.restore(); }); }, false);
    const skaal = this.add((g) => { sprite(g, 'bjorne-tomskaal', 200, 110, (q) => { shadow(q, 0, 38, 76, 0.22); clay(q, box(-62, -8, 124, 44, [8, 8, 44, 44]), PAL.blue, -8, 36, 6); fill(q, box(-62, -20, 124, 24, 12), '#2f6fc0'); for (const [x, y] of [[-30, -10], [18, -6], [40, -12]]) fill(q, circle(x, y, 5), '#f6d9a0'); line(q, '#d8d2e4', 8, (c) => { c.moveTo(30, -10); c.lineTo(70, -46); }); }); }, { x: this.lx, y: this.h - 66, z: 16, scale: 0, hitW: 140, hitH: 90 }); this.loes.push(skaal); void this.tween(skaal, { scale: 1.1 }, 0.4, ease.back); skaal.onDown = () => { sfx.ding(); skaal.poke(9); };
    void this.ask('bjorne.groed', ...spor.map((s) => s.line)); for (let i = 0; i < antal; i++) { void this.wait(1.6 + i * 1.8).then(() => { vist = Math.max(vist, i + 1); sfx.pop(); this.tavle.poke(6); }); }
    await new Promise<void>((ok) => {
      this.tryk = (b) => { if (b === tyv) { vist = antal; this.slut(); ok(); return; } vist = antal; const s = spor.find((q) => !q.ok(b))!; b.n.poke(-8); this.wrong('bjorne.ikkemig', s.line); };
      this.vink(() => { const f = bs.find((b) => b !== tyv)!, p = (b: Bj): Pt => ({ x: b.n.x, y: b.n.y - 30 * b.n.scale }); return { tap: p(tyv), wrong: { tap: p(f) } }; });
    });
    this.right(tyv.n.x, tyv.n.y - 60); tyv.groed = true; tyv.aab = 1; sfx.burp(); await this.hop(tyv, 40); await this.after(sigSom(STEMME[tyv.k], pick(['bjorne.undskyld1', 'bjorne.undskyld2'] as const))); this.jubel(bs); await this.wait(0.5);
  }
  /** Størst, mindst, mellemst og næststørst. Fra trin 6 står nogle på kasser, så højden snyder. */
  private async mellemst(l: number) {
    const n = l < 2 ? 2 : l < 4 ? 3 : l < 5 ? 4 : 5, ks = this.familie(n), typ = l < 2 ? pick(['stoerst', 'mindst'] as const) : l < 4 ? nyt('bjorne.q3', ['mellemst', 'mellemst2', 'stoerst', 'mindst'] as const, 1) : l < 5 ? pick(['naeststoerst', 'naestmindst'] as const) : l < 7 ? nyt('bjorne.q5', ['naeststoerst', 'naestmindst', 'mellemst'] as const, 1) : nyt('bjorne.q7', ['imellem1', 'imellem2', 'imellem3', 'naeststoerst', 'naestmindst'] as const, 2);
    const i = typ.startsWith('mellemst') ? (n - 1) / 2 : typ === 'stoerst' ? n - 1 : typ === 'mindst' ? 0 : typ === 'naeststoerst' ? n - 2 : typ === 'naestmindst' ? 1 : +typ.at(-1)!, ret = ks[i], q = (typ === 'mellemst2' ? 'mellemst' : typ), bs = await this.stil(shuffle(ks));
    if (l >= 6) { const top = Math.max(...ks.map((k) => STR[k])) * 250; for (const b of bs) b.kasse = Math.round(clamp((top - STR[b.k] * 250) * rand(1, 0.55), 0, 150)); sfx.pop(); }
    if (q.startsWith('imellem')) this.frem((g) => { const a = FAMILIE[i - 1], c = FAMILIE[i + 1]; this.ansigter(g, [[a, -56, 30, STR[a] * 0.52], [c, 48, 8, STR[c] * 0.52]]); g.fillStyle = PAL.pink; g.font = '700 62px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', -8, -40); line(g, PAL.pink, 6, (p) => { p.moveTo(-8, -8); p.lineTo(-8, 22); }); }, false);
    else this.frem((g) => { ks.forEach((_, j) => { const h = 34 + (j / Math.max(1, n - 1)) * 88, b = 130 / n, x = (j - (n - 1) / 2) * (150 / n); g.globalAlpha = j === i ? 1 : 0.28; clay(g, box(x - b / 2, 66 - h, b, h, b / 2.4), j === i ? PAL.pink : '#8d7268', 66 - h, 66, 3); }); g.globalAlpha = 1; const h = 34 + (i / Math.max(1, n - 1)) * 88, x = (i - (n - 1) / 2) * (150 / n); fill(g, poly(x - 13, 34 - h, x + 13, 34 - h, x, 54 - h), PAL.green); }, false);
    void this.ask(`bjorne.q.${q}` as Line);
    await new Promise<void>((ok) => { this.tryk = (b) => { if (b.k === ret) { this.slut(); ok(); return; } b.n.poke(-8); this.wrong(STR[b.k] > STR[ret] ? 'bjorne.q.forstor' : 'bjorne.q.forlille'); }; this.vink(() => { const b = this.bj[ret], f = bs.find((c) => c !== b)!; return { tap: { x: b.n.x, y: b.n.y - 30 * b.n.scale }, wrong: { tap: { x: f.n.x, y: f.n.y - 30 * f.n.scale } } }; }); });
    const b = this.bj[ret]; this.right(b.n.x, b.n.y - 60); b.glad = 2.2; if (l >= 6) for (const c of bs) void this.tween(c, { kasse: 0 }, 0.35, ease.bounce); await this.hop(b, 110); this.trappeop(ks); await this.wait(0.9); await this.cheer();
  }
  /** Bagefter stiller de sig op efter størrelse, så svaret kan ses. */
  private trappeop(ks: Hvem[]) { const xs = this.pladser(ks); ks.forEach((k, i) => { const b = this.bj[k]; b.gaar = 1; void this.tween(b, { x: xs[i] }, 0.6, ease.inOut).then(() => { b.gaar = 0; }); }); }
  /** Tøjsnoren: stor, lille, lille … Hvad kommer så? Højere oppe skifter størrelse og farve hver for sig. */
  private async moenster(l: number) {
    type Led = { s: number; c: number; m: Moenster }; const S3 = [1.0, 0.56, 0.78], t = pick(['hue', 'ballon', 'toerklaede', 'krus', 'skaal'] as Ting[]), F = sample(FARVE, 3), m = pick(MOENSTER), led = (s: number, c = 0): Led => ({ s: S3[s], c, m });
    const pl = l < 4 ? 6 : l < 7 ? 7 : 8, enh = (l < 4 ? [led(0), led(1)] : l < 5 ? pick([[led(0), led(1), led(1)], [led(0), led(0), led(1)]]) : l < 6 ? pick([[led(0), led(2), led(1)], [led(0), led(1, 1)], [led(1), led(2), led(0)]]) : l < 7 ? pick([[led(0), led(0), led(1, 1), led(1, 1)], [led(0), led(1, 1), led(0), led(1, 2)]]) : []), R: Led[] = Array.from({ length: pl }, (_, i) => (l < 7 ? enh[i % enh.length] : led(i % 2, i % 3))), hul = l < 7 ? [pl - 1] : l < 8 ? [pl - 1, pl - 3] : [pl - 1, pl - 2, 3];
    await this.stil(['bella'], { a: this.w - 170, b: this.w - 20, zoom: 0.8 }); const bella = this.bj.bella, a = 236, b = this.w - 176, d = (b - a) / pl, y0 = this.h - 388, yy = (x: number) => y0 + Math.sin(((x - a) / (b - a)) * Math.PI) * 26, X = (i: number) => a + (i + 0.5) * d, ph = (q: Led) => ({ hue: 68, ballon: 55, toerklaede: 14, krus: 38, skaal: 24 } as Partial<Record<Ting, number>>)[t]! * q.s + 6, kk = Math.min(1, d / 92);
    // Et lagen bag tingene, så døren og pejsen ikke forstyrrer mønstret
    const lag = this.add((g) => sprite(g, 'bjorne-lagen', b - a + 40, 200, (q) => { const p = path((r) => { r.moveTo(a - b - 0 + (b - a) / 2 - 8, -84); r.quadraticCurveTo(0, -36, (b - a) / 2 + 8, -84); r.lineTo((b - a) / 2 + 4, 74); for (let i = 6; i > -6; i--) r.quadraticCurveTo(((i - 0.5) / 6) * ((b - a) / 2 + 4), i % 2 ? 98 : 66, ((i - 1) / 6) * ((b - a) / 2 + 4), 78); r.closePath(); }); clay(q, p, '#fff8ea', -84, 90, 5); }), { x: (a + b) / 2, y: y0 + 80, z: 8.9, scale: 0 }); this.loes.push(lag); void this.tween(lag, { scale: 1 }, 0.35, ease.out);
    const snor = this.add((g) => { line(g, '#fffaf0', 6, (q) => { q.moveTo(208, y0 - 12); for (let x = a; x <= b; x += 16) q.lineTo(x, yy(x)); q.lineTo(this.w - 96, this.gulv - 150); }); }, { z: 9 }); this.loes.push(snor); const ns = R.map((q, i) => { const tom = hul.includes(i), s = { v: tom ? 0 : 1 }, n = this.add((g) => { g.rotate(Math.sin(this.t * 1.6 + i) * 0.05); if (s.v) { clay(g, box(-5, -14, 10, 26, 4), '#ffcb3a', -14, 12, 2); g.translate(0, ph(q) * kk); g.scale(q.s * kk, q.s * kk); tingen(g, t, { c: F[q.c], m: q.m }); } else { g.setLineDash([9, 8]); g.lineDashOffset = -this.t * 14; line(g, PAL.pink, 6, (p) => p.arc(0, 52, Math.min(38, d * 0.42), 0, 7)); g.setLineDash([]); g.fillStyle = PAL.pink; g.font = '700 46px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 55); } }, { x: X(i), y: yy(X(i)), z: 10, scale: 0, hitW: Math.max(84, d - 4), hitH: 110, hitY: 48 }); n.bag = true; n.onDown = () => { if (s.v) { bell([392, 784, 587][S3.indexOf(q.s)], 0.35); n.poke(8); } else sfx.tick(); }; this.loes.push(n); void this.tween(n, { scale: 1 }, 0.3, ease.back, i * 0.07); return { n, s, q }; });
    this.frem((g) => { [0, 1].forEach((i) => { g.save(); g.translate(i ? 4 : -48, -4); const q = R[i]; g.scale(q.s * 0.6, q.s * 0.6); tingen(g, t, { c: F[q.c], m: q.m }); g.restore(); }); g.fillStyle = PAL.pink; g.font = '700 74px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 52, 0); }); void this.ask('bjorne.moenster');
    const ens = (p: Led, q: Led) => p.s === q.s && p.c === q.c, ret = hul.map((i) => R[i]), alle = [0, 1, 2].flatMap((s) => [0, 1, 2].map((c) => led(s, c))).filter((q) => R.some((r) => r.c === q.c) && R.some((r) => r.s === q.s)), valg: Led[] = [...ret]; for (const q of shuffle(alle.length > 2 ? alle : [led(0), led(1), led(2)])) if (valg.length < (l < 5 ? 3 : hul.length + 2) && !valg.some((v) => ens(v, q))) valg.push(q);
    const fri = new Set(hul), B = shuffle(valg), xs = this.xs(B.length, 180);
    await new Promise<void>((ok) => {
      B.forEach((q, j) => {
        const n = this.add((g) => tingen(g, t, { c: F[q.c], m: q.m }), { x: xs[j], y: this.h - 82 - (t === 'ballon' ? 16 : t === 'toerklaede' ? 14 : 0) * q.s, z: 25 + j, scale: 0, hitW: 112 / q.s, hitH: 124 / q.s, tag: 'valg' }), home = { x: n.x, y: n.y, scale: q.s }; this.loes.push(n); void this.tween(n, { scale: q.s }, 0.35, ease.back, 0.3 + j * 0.08);
        n.drag = { home, targets: () => [...fri].map((i) => ({ x: X(i), y: yy(X(i)) + 50, r: Math.max(72, d * 0.62), node: ns[i].n })), accepts: (p) => { const i = [...fri].find((k) => X(k) === p.x); return i !== undefined && ens(R[i], q); }, onReject: () => this.wrong('bjorne.moensternej'), onAccept: (p) => { const i = [...fri].find((k) => X(k) === p.x)!; fri.delete(i); ns[i].s.v = 1; ns[i].n.poke(9); n.dead = true; this.right(X(i), yy(X(i)) + 40); if (!fri.size) { this.slut(); ok(); } } };
      });
      this.vink(() => { const i = [...fri][0]; if (i === undefined || this.drags.size) return null; const f = (q: (v: Led) => boolean) => { const j = B.findIndex((v, k) => q(v) && this.loes.some((n) => n.x === xs[k] && n.tag === 'valg' && !n.dead)); return j < 0 ? null : this.loes.find((n) => n.x === xs[j] && n.tag === 'valg')!; }, n = f((v) => ens(v, R[i])), g = f((v) => !ens(v, R[i])), m = { x: X(i), y: yy(X(i)) + 50 }; return n && n.enabled && n.scale > 0.5 ? { drag: [n, m], ...(g && { wrong: { drag: [g, m] as [Pt, Pt] } }) } : null; });
    });
    for (const e of ns) { bell([392, 784, 587][S3.indexOf(e.q.s)], 0.35); e.n.poke(12); bella.n.poke(e.q.s > 0.9 ? 8 : 3); bella.glad = 0.4; await this.wait(0.2); } bella.glad = 1.5; await this.cheer();
  }
  /** Lyset går ud. Hvem gemte sig, og senere: hvem har byttet hue? */
  private async husk(l: number) {
    const n = l < 5 ? 3 : l < 6 ? 4 : 5, byt = l >= 7 && this.slump < 0.5, ks = this.familie(byt ? 5 : Math.min(4, n)), bs = await this.stil(shuffle(ks)), hue = new Map<Hvem, Stil>(); if (byt) { const f = shuffle(FARVE); bs.forEach((b, i) => { hue.set(b.k, { c: f[i], m: MOENSTER[i % 3] }); b.paa = [{ t: 'hue', s: hue.get(b.k)! }]; b.n.poke(6); }); sfx.pop(); }
    this.frem((g) => { fill(g, box(-70, -72, 140, 146, 16), '#2c2560'); if (byt) { g.save(); g.scale(0.9, 0.9); tingen(g, 'hue', { c: PAL.yellow }); g.restore(); } else { g.globalAlpha = 0.35; this.ansigter(g, [['bella', 0, 6, 0.86]]); g.globalAlpha = 1; } g.fillStyle = '#fffaf0'; g.font = '700 84px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, byt ? 14 : 10); }, false);
    await this.ask(byt ? 'bjorne.huskhue' : 'bjorne.husk'); await this.wait(0.8); const hvem = pick(bs); sfx.tap(); await this.tween(this.hyt.moerke, { v: 1 }, 0.35); sfx.hoot();
    if (byt) hvem.paa = [{ t: 'hue', s: { c: FARVE.find((c) => ![...hue.values()].some((s) => s.c === c))!, m: MOENSTER[(MOENSTER.indexOf(hue.get(hvem.k)!.m!) + 1) % 3] } }]; else { hvem.ude = true; hvem.x = this.w + 170; const rest = bs.filter((b) => b !== hvem), r2 = l >= 6 ? shuffle(rest) : rest, xs = this.pladser(r2.map((b) => b.k)); r2.forEach((b, i) => { b.x = xs[i]; }); }
    await this.wait(1.2); sfx.giggle(); await this.wait(0.5); sfx.tap(); await this.tween(this.hyt.moerke, { v: 0 }, 0.35);
    await new Promise<void>((ok) => {
      const p = (b: Bj): Pt => ({ x: b.n.x, y: b.n.y - 30 * b.n.scale });
      if (byt) { void this.ask('bjorne.hvemhue'); this.tryk = (b) => { if (b === hvem) { this.slut(); ok(); } else { b.n.poke(-8); this.wrong('bjorne.sammehue'); } }; this.vink(() => ({ tap: p(hvem), wrong: { tap: p(bs.find((b) => b !== hvem)!) } })); return; }
      void this.tween(this.lap, { y: this.h - 82 }, 0.4, ease.out); void this.ask('bjorne.hvemvaek'); const kort = shuffle([...FAMILIE]), xs = this.xs(5, 166), ns = kort.map((k, i) => { const q = this.add((g) => { sprite(g, 'bjorne-kort', 150, 150, (c) => { shadow(c, 0, 62, 60, 0.2); clay(c, circle(0, 0, 62), '#fffaf0', -62, 62, 5); }); g.save(); g.scale(0.66, 0.66); ansigtet(g, k); g.restore(); }, { x: xs[i], y: this.h - 84, z: 25, scale: 0, hitW: 132, hitH: 136, tag: 'kort:' + k }); this.loes.push(q); void this.tween(q, { scale: 1 }, 0.35, ease.back, i * 0.07); q.onDown = () => { if (this.optaget) return; if (k === hvem.k) { this.slut(); this.right(q.x, q.y); ok(); return; } this.wrong(bs.some((b) => b.k === k && b !== hvem) ? 'bjorne.derstaarden' : 'bjorne.varikkemed'); q.enabled = false; void this.tween(q, { alpha: 0.35 }, 0.3); }; return q; });
      this.vink(() => { const q = ns[kort.indexOf(hvem.k)], f = ns.find((c) => c !== q && c.enabled); return q.scale > 0.95 ? { tap: q, ...(f && { wrong: { tap: f } }) } : null; });
    });
    if (byt) { this.right(hvem.n.x, hvem.n.y - 60); this.jubel([hvem]); } else { hvem.ude = false; hvem.x = pick([this.w * 0.42, this.w * 0.6]); hvem.loeft = -150; hvem.glad = 2; sfx.slide(); await this.tween(hvem, { loeft: 120 }, 0.25, ease.out); await this.tween(hvem, { loeft: 0 }, 0.35, ease.bounce); if (!speaking) void sigSom(STEMME[hvem.k], 'bjorne.titteboe'); await this.wait(0.8); } await this.cheer();
  }

  // ---- Historien til sidst ----
  gaaVidere(f: () => BotMove | null) { this.vink(f); }
  async party() { this.slut(); void this.stil([...FAMILIE]); const l = Object.keys(HISTORIER).filter((k) => k !== 'trampolin' || har('bjorne.trampolin')); await HISTORIER[proev('historie') ?? frisk('bjorne.historie', l)](this); this.slut(); return super.party(); }
}
const krukke = (g: G) => { g.translate(0, -46); sprite(g, 'bjorne-krukke', 110, 120, (q) => { q.translate(0, 46); clay(q, circle(0, -26, 30), '#c96a3a', -56, 4, 6); clay(q, box(-24, -64, 48, 14, 6), '#e08a50', -64, -50, 2); fill(q, box(-19, -30, 38, 18, 8), '#ffb52e'); clay(q, box(-16, -54, 12, 24, 6), '#ffb52e', -54, -30, 2); }); };
