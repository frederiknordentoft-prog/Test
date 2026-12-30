import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { PAL, box, circle, clay, dropSprites, fill, line, oval, path, poly, shadow, sprite, type Face } from '../art/kit';
import { flame } from '../art/things';
import { sprite2 } from '../scenes/title';
import { say, sfx, sigSom, type Line } from '../engine/audio';
import { clamp, dark, dist, ease, light, pick, rand, sample, shuffle } from '../engine/util';
import { har } from '../gaver';
import { nyt } from '../store';
import * as L from '../liv';
import { frisk, opgave, type Typer } from '../kage/valg';
import { GAESTER, gaest, mundhoejde, stemme, type Gaest } from '../kage/gaester';
import { stue, type Stue } from '../kage/stue';
import * as K from '../kage/kunst';

type Type = 'lys' | 'tael' | 'flest' | 'opskrift' | 'del' | 'raekke' | 'mere' | 'mangler' | 'laeg' | 'kasse';
const TYPER: Typer<Type> = { lys: [1, 7], tael: [1, 6], flest: [1, 8], opskrift: [2, 8], del: [3, 8], raekke: [2, 8], mere: [4, 8], mangler: [4, 8], laeg: [5, 8], kasse: [6, 8] };
/** Væg, pynt og dug. */
const TEMA = { himmel: ['#bfe6fb', '#ff9fbf', '#ff9fbf'], skov: ['#cdeccb', '#ffb35c', '#7ccf94'], fe: ['#e2d3fa', '#9b6bdf', '#b79be8'], sol: ['#ffeab8', '#ff8a5e', '#ffb45e'], hav: ['#bdeee9', '#3f9cf0', '#6bb8ee'] } as const;
type Tema = keyof typeof TEMA;
const BUND = ['#f7cf93', '#8a5a3b', '#ff9db5', '#a9d98a', '#ffd86b', '#7fc6ee', '#c3a3f0'];
const N = (n: number) => `n.${clamp(n, 1, 10)}` as Line;
/** Pynt, der ligger på kagen, med sin plads. */
interface Paa { n: Node; k: K.PyntId; plads: number; talt: number }
interface Fig { id: Gaest; n: Node; glad: number; gab: number; x: number; y: number; s: number }

/** Fødselsdagen: tal 1–10 som ting, prikker og tal. Kagen bliver flottere for hver opgave og bliver til sidst spist. */
export class Kage extends Game {
  id = 'kage' as const;
  private sp!: K.Kagespec; private tema!: Tema;
  private barn!: Fig; private rum!: Stue;
  private kn!: Node; private pynt = 0; private rest = K.STK;
  private paa: Paa[] = []; private ting: Node[] = [];
  private tavle!: Node; private tegnTavle: (g: G) => void = () => {}; private skjult = 0; private maaGemme = false;
  private klok!: Node; private sving = 0; private ring: (() => void) | null = null;
  private bakke!: Node; private bw = 0;
  private sidst = 0; private optaget = false;
  /** Næste rigtige handling. Både hjælpehånden og robotten bruger den. */
  private naeste: (() => BotMove | null) | null = null;

  private get cx() { return Math.max(this.w * 0.53, 555); }
  private get bord() { return this.h - 300; }
  private get topY() { return this.h - 227 - K.KH; }
  bot() { return this.optaget ? null : this.naeste?.() ?? null; }

  kulisse() { this.rum = stue(this, this.bord, (sek) => { this.barn.glad = Math.max(this.barn.glad, sek); this.agnes.react('cheer', sek); }); }
  setup() {
    const former: K.Form[] = ['rund', 'hjerte', 'blomst', 'firkant', ...(har('kage.stjerne') ? ['stjerne' as const] : [])], bund = har('kage.regnbue') ? ['almindelig', 'regnbue'] as const : ['almindelig'] as const;
    this.tema = nyt('kage.tema', Object.keys(TEMA) as Tema[]); const farve = nyt('kage.farve', ['#ff8fba', '#ff7a6e', '#8f7ae8', '#5fc4ee', '#ffcb3a', '#8a5a3b', '#7ccf7a']), lag = shuffle(BUND);
    this.sp = { form: frisk('kage.form', former), lag: frisk('kage.bund', bund) === 'regnbue' ? ['#9b6bdf', '#3f9cf0', '#4fbf63', '#ffcb3a', '#ff9a3d', '#ff6258'] : lag.slice(0, 2 + Math.floor(Math.random() * 2)), creme: pick(['#fff6e6', '#ffe3ef', '#e9e0fc', '#dff3fb', '#fff3cf']), glasur: farve, moenster: nyt('kage.moenster', ['prikker', 'hjerter', 'stjerner', 'striber', 'zigzag'] as K.Moenster[]), pynt: pick([PAL.yellow, PAL.red, PAL.purple, PAL.blue, PAL.green, PAL.orange].filter((c) => c !== farve)), bar: Math.random() < 0.4 };
    if (this.sp.lag.length > 3) this.sp.bar = true;
    this.pynt = this.done; dropSprites('kage-hel');
    this.add((g) => sprite2(g, 'kage-dug' + this.tema, this.w, this.h, (q) => K.dug(q, this.w, this.h, this.bord, TEMA[this.tema][2])), { z: 2.8 });
    this.barn = this.figur(frisk('kage.barn', GAESTER.filter((k) => k !== 'rumvaesen' || har('kage.rumvaesen'))), this.w - 122, this.bord + 26, 1.12);
    this.kn = this.add((g) => {
      sprite(g, 'kage-fad', 560, 150, (q) => { q.translate(0, 20); K.fad(q); }); if (!this.rest) return; g.translate(0, -112);
      sprite(g, `kage-hel${this.rest}-${Math.min(5, this.pynt)}`, 480, 270, (q) => { q.translate(0, 70); K.kage(q, this.sp, this.rest, Math.min(5, this.pynt)); });
    }, { x: this.cx, y: this.h - 185, z: 5, hitW: 430, hitH: 200, hitY: -85, tag: 'kagen' });
    this.kn.bag = true; this.kn.onDown = () => this.trykKage();
    this.tavle = this.add((g) => this.skilt(g), { x: 116, y: 322, z: 6, scale: 0, hitW: 190, hitH: 190 });
    this.tavle.onDown = () => { sfx.tap(); if (this.maaGemme) this.vis(3); this.repeat(); };
    this.bw = this.w - 232; this.bakke = this.add((g) => sprite(g, 'kage-bakke' + Math.round(this.bw), this.bw + 40, 190, (q) => K.bakke(q, this.bw, 146)), { x: 212 + this.bw / 2, y: this.h + 120, z: 4 });
    this.klok = this.add((g) => K.klokke(g, this.t, this.sving), { x: this.w - 92, y: this.h - 38, z: 12, scale: 0, hitW: 140, hitH: 150, hitY: -50, tag: 'klokke' });
    this.klok.update = (dt) => { this.sving = Math.max(0, this.sving - dt * 1.2); if (this.ring && !this.sving && this.paa.length + this.ting.length && this.idle > 5 && Math.sin(this.t * 1.4) > 0.995) this.klok.poke(5); };
    this.klok.onDown = () => { sfx.dingdong(); this.sving = 1; if (!this.optaget) this.ring?.(); };
    this.hint = null;
  }
  drawBack(g: G) { sprite2(g, 'kage-stue' + this.tema, this.w, this.h, (q) => K.stue(q, this.w, this.bord + 4, this.bord, TEMA[this.tema][0], TEMA[this.tema][1])); }

  // ---- Figurer ----
  private figur(id: Gaest, x: number, y: number, s: number, z = 2.2): Fig {
    const f: Fig = { id, x, y, s, glad: 0, gab: 0, n: null! }, seed = rand(9);
    const n = L.liv(this, 'gaest', (g) => gaest(g, 'kage-f' + Math.round(x) + '-', id, { t: this.t, seed, happy: f.glad > 0 && f.gab < 0.3, open: f.gab > 0 ? 0.9 : f.glad > 0 ? 0.6 : 0, look: this.blik(x, y - 130) }), { x, y: y + 260, z, s, w: 160, h: 150, hy: -130 }, [
      () => { sfx.giggle(); fx.hearts(f.x, y - 190, 3); }, () => { sfx.boing(); n.poke(12); fx.sparkle(f.x, y - 180, '#ffd75e', 10, 240); },
      () => { sfx.blow(); for (let i = 0; i < 10; i++) fx.emit({ x: f.x, y: y - 120, vx: rand(160, -160), vy: rand(-80, -260), g: 260, life: 1.2, size: 12, kind: 'confetti', color: pick([PAL.pink, PAL.yellow, PAL.blue, PAL.green]) }); },
      (_, s) => { sfx.slide(); L.flok(s, f.x, y - 190, 'node', 3, 30); },
    ]), op = n.update!; f.n = n; n.update = (dt) => { op(dt); f.glad = n.glad > 0.95 ? 1.4 : f.glad - dt; f.gab -= dt; n.x = f.x + (f.glad > 0 ? Math.sin(this.t * 7) * 5 : 0); };
    void this.tween(f.n, { y }, 0.6, ease.back, 0.1); return f;
  }
  private blik(x: number, y: number): Face['look'] { const f = this.finger; if (!f || this.t - f.t > 2) return undefined; const dx = f.x - x, dy = f.y - y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; }

  // ---- Skiltet over Agnes ----
  private skilt(g: G) {
    line(g, '#fffaf0', 5, (q) => { q.moveTo(-62, -92); q.lineTo(0, -146); q.lineTo(62, -92); }); fill(g, circle(0, -148, 9), PAL.pink);
    sprite(g, 'kage-skilt', 230, 230, (q) => { shadow(q, 0, 104, 90, 0.2); clay(q, box(-98, -98, 196, 200, 30), '#c98a55', -98, 102, 7); fill(q, box(-84, -85, 168, 173, 22), '#fffaf0'); });
    if (this.skjult < 0.5) { g.save(); g.scale(Math.max(0.02, 1 - this.skjult * 2), 1); this.tegnTavle(g); g.restore(); return; }
    g.save(); g.scale(Math.min(1, this.skjult * 2 - 1), 1); clay(g, box(-76, -76, 152, 154, 20), light(TEMA[this.tema][1], 0.3), -76, 78, 4); K.ciffer(g, '?', 0, 0, 110, '#fffaf0'); g.restore();
  }
  /** Kortet vender sig om, men kan altid kigges igen med et tryk. */
  private vis(sek: number) { const o = this as unknown as { skjult: number }; void this.tween(o, { skjult: 0 }, 0.3).then(() => this.wait(sek)).then(() => { if (this.maaGemme) { sfx.slide(false); void this.tween(o, { skjult: 1 }, 0.4); } }); }
  private taltavle(n: number, on: () => number = () => n, ekstra?: (g: G) => void) { this.tegnTavle = (g) => { K.ciffer(g, n, ekstra ? -26 : 0, -28, 108, dark(K.talfarve(n), 0.1)); K.femmere(g, n, 0, 52, n > 5 ? 10 : 12, K.talfarve(n), on()); ekstra?.(g); }; }

  // ---- Pladser på kagen: to rækker à fem, så mængden kan ses ----
  private plads(i: number): Pt { const bag = i < 5, smal = this.sp.form === 'hjerte' && !bag, d = smal ? 50 : 66, c = i % 5; return { x: this.cx + (c - 2) * d + (bag ? -9 : 9), y: this.topY + (bag ? -13 : 27) }; }
  private maal: Target = { x: 0, y: 0, r: 0 };
  private fri() { return Array.from({ length: 10 }, (_, i) => i).filter((i) => !this.paa.some((p) => p.plads === i)); }
  private antal(k: K.PyntId) { return this.paa.filter((p) => p.k === k).length; }
  /** En ting på bakken. Der kommer straks en ny, så hun selv skal holde op i tide. */
  private forsyn(k: K.PyntId, v: number, x: number, naar: (n: number) => void, forsink = 0) {
    const y = this.h - (k === 'lys' ? 32 : 52), s = k === 'lys' ? 1.02 : 1.3;
    const n = this.add((g) => K.pynt(g, k, v), { x, y, z: 20, scale: 0, hitW: 92, hitH: k === 'lys' ? 128 : 96, hitY: k === 'lys' ? -52 : -28, tag: 'bakke:' + k });
    this.ting.push(n); void this.tween(n, { scale: s }, 0.35, ease.back, forsink);
    n.drag = { home: { x, y, scale: s }, targets: () => [this.maal], accepts: () => this.maal.open?.() !== false, onAccept: () => {
      this.ting.splice(this.ting.indexOf(n), 1); this.forsyn(k, v + 3, x, naar, 0.1); this.saet(n, k, true); naar(this.antal(k));
    } };
    return n;
  }
  /** Tingen lander på kagen. flyt: den kan tages af igen. */
  private saet(n: Node, k: K.PyntId, flyt: boolean, fart = 0.18) {
    const fri = this.fri(), i = k === 'lys' ? fri[0] : fri.reduce((a, b) => (dist(n.x, n.y, this.plads(b).x, this.plads(b).y) < dist(n.x, n.y, this.plads(a).x, this.plads(a).y) ? b : a)), p = this.plads(i), y = p.y, o: Paa = { n, k, plads: i, talt: 0 };
    this.paa.push(o); n.z = 6 + i * 0.1; n.enabled = false; n.tag = 'paa:' + k; n.hitW = 88; n.hitH = k === 'lys' ? 126 : 88; n.hitY = k === 'lys' ? -52 : -28;
    void this.tween(n, { x: p.x, y, rot: 0, scale: k === 'lys' ? 1 : 0.98 }, fart, ease.out).then(() => { sfx.snap(); this.kn.poke(2.5); fx.sparkle(p.x, y, '#ffd75e', 6, 160); n.enabled = flyt; });
    if (flyt) n.drag = { home: { x: p.x, y, scale: k === 'lys' ? 1 : 0.98 }, targets: () => [0.2, 0.5, 0.8].map((u) => ({ x: 212 + this.bw * u, y: this.h - 84, r: 190 })), accepts: () => true, onAccept: () => { this.paa.splice(this.paa.indexOf(o), 1); sfx.pop(); void this.tween(n, { y: n.y + 90, scale: 0 }, 0.25, ease.in).then(() => { n.dead = true; }); } };
    else n.drag = undefined;
    return o;
  }
  /** Et tryk på en ting tæller den med: den lyser op, og tallet siges højt. */
  private taelbar(l: { n: Node; talt: number }[]) {
    const lys = this.add((g) => { for (const o of l) if (o.talt && !o.n.dead) { g.save(); g.translate(o.n.x, o.n.y + (o.n.hitY || -28) * o.n.scale); g.globalAlpha = 0.8; fill(g, circle(0, 0, 40), 'rgba(255,240,150,.55)'); g.restore(); } }, { z: 5.9 });
    for (const o of l) { o.n.enabled = true; o.n.drag = undefined; o.n.onDown = () => { if (o.talt) { if (l.every((q) => q.talt)) for (const q of l) q.talt = 0; else { sfx.tick(); return; } } o.talt = Math.max(0, ...l.map((q) => q.talt)) + 1; sfx.count(o.talt); o.n.poke(8); void say(N(o.talt)); }; }
    return lys;
  }
  /** Tæl højt, mens tingene hopper én for én. */
  private async taelHoejt(l: Node[], fra = 0, sig = true) { for (const [i, n] of l.entries()) { n.poke(10); sfx.count(Math.min(5, i + 1 + fra)); fx.sparkle(n.x, n.y - 30, '#ffd75e', 5, 150); if (sig) await this.after(say(N(i + 1 + fra))); else await this.wait(0.13); } }
  private trykKage() {
    if (this.spis) { this.spis(); return; } if (this.optaget) return;
    if (this.paa.length > 1 && this.ring) { this.optaget = true; void this.taelHoejt([...this.paa].sort((a, b) => a.plads - b.plads).map((p) => p.n)).then(() => { this.optaget = false; }); return; } // kagen tæller med
    const u = Math.random(); this.kn.poke(10); if (u < 0.4) { sfx.boing(); fx.puff(this.finger?.x ?? this.cx, this.finger?.y ?? this.topY, this.sp.creme, 6); } else if (u < 0.7) { sfx.munch(); this.agnes.react('cheer', 0.8); fx.hearts(this.cx, this.topY, 3); } else { sfx.plop(); fx.sparkle(this.finger?.x ?? this.cx, this.finger?.y ?? this.topY, this.sp.pynt, 12, 240); }
  }

  // ---- Runden ----
  private vink(f: () => BotMove | null) {
    this.naeste = f; this.optaget = false;
    this.hint = () => { const m = this.bot(); return !m || 'path' in m ? null : 'tap' in m ? { from: m.tap } : { from: m.drag[0], to: m.drag[1] }; };
  }
  private slut() { this.naeste = null; this.hint = null; this.optaget = true; this.ring = null; this.maal.open = () => false; for (const n of this.ting) n.enabled = false; }
  private async frem(bakke: boolean, klok: boolean) {
    this.maal = { x: this.cx, y: this.topY + 10, r: 230, node: this.kn, open: () => this.paa.length < 10 };
    void this.tween(this.tavle, { scale: 1 }, 0.45, ease.back);
    void this.tween(this.bakke, { y: bakke ? this.h - 84 : this.h + 120 }, 0.4, ease.out); void this.tween(this.klok, { scale: klok ? 1 : 0 }, 0.4, ease.back);
  }
  /** Bakkens pladser, så klokken har plads til højre. */
  private xs(n: number, klok = true) { const a = 236, b = this.w - (klok ? 176 : 34), g = Math.min(150, (b - a) / n); return Array.from({ length: n }, (_, i) => (a + b) / 2 + (i - (n - 1) / 2) * g); }
  private kagevaek(v: boolean) { this.kn.enabled = !v; return this.tween(this.kn, { scale: v ? 0 : 1 }, 0.35, v ? ease.in : ease.back); }
  async round(i: number) {
    const l = this.level, type = opgave('kage', TYPER, l);
    if (!i) { await this.after(say('kage.hvem' + this.barn.id as Line)); this.barn.glad = 1.5; }
    this.skjult = 0; this.maaGemme = false; this.optaget = false;
    await this[type](l);
    // Ryd op, og gør kagen lidt flottere end før
    this.slut(); this.maaGemme = false; this.barn.glad = 1.6;
    for (const p of this.paa) { p.n.enabled = false; void this.tween(p.n, { y: p.n.y - 120, alpha: 0, rot: rand(1, -1) }, 0.45, ease.in, rand(0.25)).then(() => { p.n.dead = true; }); } this.paa = [];
    for (const n of this.ting) { n.enabled = false; void this.tween(n, { y: this.h + 130 }, 0.35, ease.in).then(() => { n.dead = true; }); } this.ting = [];
    void this.tween(this.tavle, { scale: 0 }, 0.3, ease.in); void this.tween(this.klok, { scale: 0 }, 0.3, ease.in); void this.tween(this.bakke, { y: this.h + 120 }, 0.35, ease.in);
    if (this.kn.scale < 1) await this.kagevaek(false); else await this.wait(0.35);
    this.pynt = i + 1; this.kn.poke(14); sfx.magic(); for (const d of [-150, -50, 50, 150]) fx.sparkle(this.cx + d, this.topY + 40, this.sp.pynt, 7, 220); await this.wait(0.55);
  }
  /** Klokken: når hun mener, den er færdig. tjek giver null, når det passer, ellers grunden. */
  private async afgoer(tjek: () => Line[] | null, naeste: () => BotMove | null) {
    await new Promise<void>((ok) => {
      this.vink(() => { if (this.ting.some((n) => !n.enabled || n.scale < 0.6) || this.drags.size) return null; const m = naeste(); return m ?? { tap: { x: this.klok.x, y: this.klok.y - 50 } }; });
      this.ring = () => { const f = tjek(); if (!f) { this.slut(); ok(); return; } this.barn.n.poke(-5); this.wrong(...f); };
    });
  }
  /** Svarkort med tal og prikker. */
  private async kort(ret: number, extra: () => void = () => {}, hoejst = 10) {
    const antal = this.level < 4 ? 3 : 4, near = shuffle([ret - 1, ret + 1]).concat(shuffle([ret - 2, ret + 2, ret + 3, ret - 3])).filter((v) => v >= 1 && v <= hoejst).slice(0, antal - 1), valg = shuffle([ret, ...near]), xs = this.xs(valg.length, false), kort: Node[] = [];
    await new Promise<void>((ok) => {
      valg.forEach((v, i) => {
        const n = this.add((g) => K.talkort(g, v), { x: xs[i], y: this.h - 80, z: 20, scale: 0, hitW: 140, hitH: 156, tag: v === ret ? 'svar' : 'andet' }); kort.push(n); void this.tween(n, { scale: 0.96 }, 0.4, ease.back, 0.1 + i * 0.08);
        n.onDown = () => {
          if (this.optaget) return; if (v === ret) { this.slut(); for (const q of kort) q.enabled = false; this.right(n.x, n.y); void this.after(say(N(v))).then(ok); return; }
          n.enabled = false; void this.tween(n, { alpha: 0.35 }, 0.3); this.wrong(N(v), v < ret ? 'kage.flereend' : 'kage.faerreend'); if (this.mistakes >= 2) extra();
        };
      });
      this.vink(() => { const a = kort.find((q) => q.tag === 'svar'), b = kort.find((q) => q.tag === 'andet' && q.enabled); return a && a.enabled && a.scale > 0.9 ? { tap: a, ...(b && { wrong: { tap: b } }) } : null; });
    });
    for (const q of kort) void this.tween(q, { scale: 0 }, 0.3, ease.in).then(() => { q.dead = true; });
  }
  private nytTal(a: number, b: number) { const v = +nyt('kage.tal', Array.from({ length: b - a + 1 }, (_, i) => String(a + i)).filter((s) => +s !== this.sidst || a === b)); this.sidst = v; return v; }
  /** Ting springer selv op på kagen. */
  private async drys(k: K.PyntId, n: number, fart = 0.12) { const ud: Paa[] = []; for (let i = 0; i < n; i++) { const q = this.add((g) => K.pynt(g, k, i + ud.length), { x: this.cx + rand(260, -260), y: 120, z: 6, scale: 0.9 }); ud.push(this.saet(q, k, false, 0.3)); await this.wait(fart); } await this.wait(0.3); return ud; }
  private slags(n: number) { return sample(K.PYNT.filter((k) => k !== 'vingummi' || har('kage.vingummi')), n); }

  // ---- Opgaverne ----
  /** Sæt n lys. Fra trin 3 er der altid lys nok, så hun selv skal vide, hvornår der ikke skal flere på. */
  private async lys(l: number) {
    const n = l < 2 ? this.nytTal(1, 2) : l < 3 ? this.nytTal(2, 3) : l < 4 ? this.nytTal(3, 5) : l < 5 ? this.nytTal(4, 7) : l < 6 ? this.nytTal(5, 9) : this.nytTal(7, 10), selv = l < 3;
    this.taltavle(n, () => (l < 4 ? this.antal('lys') : 0)); await this.frem(true, !selv); void this.ask(`kage.lys${n}` as Line, ...(selv ? [] : ['kage.ring' as Line]));
    if (selv) await new Promise<void>((ok) => { this.maal.open = () => this.paa.length < n; this.xs(n + 1, false).forEach((x, i) => this.forsyn('lys', i, x, (c) => { void this.after(say(N(c))).then(() => { if (c === n) ok(); }); if (c === n) this.slut(); }, i * 0.06)); this.vink(() => { const t = this.ting.find((q) => q.enabled && q.scale > 0.9); return t ? { drag: [t, this.maal] } : null; }); });
    else {
      this.xs(5).forEach((x, i) => this.forsyn('lys', i, x, (c) => void say(N(c)), i * 0.06));
      await this.afgoer(() => { const c = this.antal('lys'); return c === n ? null : c ? [N(c), c < n ? 'kage.formange0' : 'kage.formange'] : ['kage.tom']; }, () => this.flyt('lys', n));
    }
    this.right(this.cx, this.topY - 60); await this.taend(); await this.cheer();
  }
  /** Robottens og hjælpehåndens vej: læg på eller tag af, til antallet passer. */
  private flyt(k: K.PyntId, n: number): BotMove | null {
    const c = this.antal(k); if (c === n) return null;
    const a = c < n ? this.ting.find((q) => q.tag === 'bakke:' + k) : this.paa.find((p) => p.k === k && p.n.enabled)?.n; if (!a) return null;
    const fra = { x: a.x, y: a.y + a.hitY * a.scale }; return { drag: [fra, c < n ? this.maal : { x: 212 + this.bw / 2, y: this.h - 84 }], ...(this.paa.length && { wrong: { tap: { x: this.klok.x, y: this.klok.y - 50 } } }) };
  }
  private flammer: Set<Node> = new Set(); private vind = 0;
  private flammelag() { return this.add((g) => { for (const n of this.flammer) { if (n.dead) { this.flammer.delete(n); continue; } g.save(); g.globalAlpha *= n.alpha; g.translate(n.x, n.y - 108 * n.scale); g.transform(1, 0, this.vind * -0.5, 1, 0, 0); flame(g, this.t + n.x); g.restore(); } }, { z: 8 }); }
  private lag: Node | null = null;
  private async taend(fart = 0.13) { this.lag ??= this.flammelag(); for (const p of [...this.paa].sort((a, b) => a.plads - b.plads)) if (p.k === 'lys') { p.n.enabled = false; sfx.strike(); this.flammer.add(p.n); await this.wait(fart); } }

  /** Tæl det, der ligger på kagen, og vælg tallet. Senere er der to slags, og kun den ene tæller. */
  private async tael(l: number) {
    const to = l >= 4, n = l < 3 ? this.nytTal(1, 3) : l < 4 ? this.nytTal(3, 5) : this.nytTal(4, 6), [a, b] = to ? sample(['jordbaer', 'kirsebaer', 'stjerne'] as K.PyntId[], 2) : this.slags(1);
    this.tegnTavle = (g) => { g.save(); g.translate(-34, 44); g.scale(1.5, 1.5); K.pynt(g, a); g.restore(); K.ciffer(g, '?', 42, 0, 92, PAL.pink); }; await this.frem(false, false);
    const L = await this.drys(a, n); if (to) await this.drys(b, Math.min(10 - n, 2 + Math.floor(rand(3)))); const lag = this.taelbar(L); for (const p of this.paa) if (p.k !== a) { p.n.enabled = true; p.n.onDown = () => { sfx.tick(); p.n.poke(5); }; }
    void this.ask(to ? `kage.kun.${a}` as Line : 'kage.tael'); await this.kort(n, () => { this.optaget = true; void this.wait(2.4).then(() => this.taelHoejt(L.map((p) => p.n))).then(() => { this.optaget = false; }); }); lag.dead = true;
    await this.taelHoejt(L.map((p) => p.n), 0, l < 4); await this.cheer();
  }
  /** To eller tre små kager: hvor er der flest, og senere hvor er der færrest. */
  private async flest(l: number) {
    const k = l < 5 ? 2 : 3, faerrest = l >= 4 && Math.random() < 0.5, spr = l < 4 ? 3 : l < 6 ? 2 : 1, midt = l < 3 ? 3 : l < 6 ? 4 : 6, tal = shuffle(Array.from({ length: k }, (_, i) => clamp(midt + (i - (k - 1) / 2) * spr + 0.5, 1, 10) | 0)), ret = tal.indexOf(faerrest ? Math.min(...tal) : Math.max(...tal)), sl = this.slags(k), blok = l >= 6, vis: (() => void)[] = [];
    /** Bagefter vises tallet på hver kage, så hun kan se, at det passer. */
    const visTal = async () => { for (const [i, v] of vis.entries()) { v(); sfx.count(Math.min(5, tal[i])); await this.after(say(N(tal[i]))); } };
    this.tegnTavle = (g) => { for (const [x, n, on] of [[-40, 5, !faerrest], [42, 2, faerrest]] as const) { g.save(); g.globalAlpha = on ? 1 : 0.3; clay(g, oval(x, 44, 38, 11), '#cfe6f7', 33, 55, 2); for (let i = 0; i < n; i++) clay(g, circle(x + ((i % 2) - 0.5) * 24 * (n > 1 ? 1 : 0), 30 - Math.floor(i / 2) * 22, 11), PAL.pink, 19 - Math.floor(i / 2) * 22, 41 - Math.floor(i / 2) * 22, 2); g.restore(); if (on) fill(g, poly(x - 15, -58, x + 15, -58, x, -36), PAL.green); } };
    await this.frem(false, false); await this.kagevaek(true); const span = this.w - 240, s = k === 2 ? 0.74 : 0.55, kn: Node[] = [];
    await new Promise<void>((ok) => {
      tal.forEach((n, i) => {
        const sp = { ...this.sp, glasur: ['#ff8fba', '#ffcb3a', '#7fd0f7'][i], bar: false }, form: K.Form = 'rund', store = blok && n !== Math.max(...tal) ? 1.5 : 1.12; // færre, men større ting: hun skal tælle, ikke bare se efter
        const q = this.add((g) => {
          sprite(g, 'kage-fad', 560, 150, (c) => { c.translate(0, 20); K.fad(c); }, 0.8); g.save(); g.translate(0, -112); sprite(g, `kage-hel-l${i}`, 480, 270, (c) => { c.translate(0, 70); K.kage(c, { ...sp, form }, 8, 2); }, 0.8); g.restore();
          for (let j = 0; j < n; j++) { const c5 = Math.min(5, j < 5 ? n : n - 5), c = j % 5; g.save(); g.translate((c - (c5 - 1) / 2) * 68, -22 - K.KH + (j < 5 ? -14 : 28)); g.scale(store, store); K.pynt(g, sl[i]); g.restore(); }
          if (vist) K.talkort(g, n);
        }, { x: 218 + span * ((i + 0.5) / k), y: this.h - 130, z: 10, scale: 0, hitW: 480 * (k === 2 ? 0.9 : 1), hitH: 330, hitY: -90, tag: i === ret ? 'svar' : 'andet' }); let vist = false;
        kn.push(q); void this.tween(q, { scale: s }, 0.45, ease.back, i * 0.12);
        q.onDown = () => { if (this.optaget) return; if (i !== ret) { this.wrong(faerrest ? 'kage.ikkefaerrest' : 'kage.ikkeflest'); return; } this.slut(); for (const c of kn) c.enabled = false; this.right(q.x, q.y - 120); void visTal().then(ok); };
        vis.push(() => { vist = true; q.poke(8); });
      });
      this.vink(() => { const a = kn[ret]; return a.enabled && a.scale > s * 0.95 ? { tap: { x: a.x, y: a.y - 80 * s }, wrong: { tap: { x: kn[(ret + 1) % k].x, y: a.y - 80 * s } } } : null; }); void this.ask(faerrest ? 'kage.faerrest' : 'kage.flest');
    });
    await this.cheer(); for (const c of kn) void this.tween(c, { scale: 0 }, 0.3, ease.in).then(() => { c.dead = true; }); await this.wait(0.3);
  }
  /** To-tre slags pynt efter opskriften. Fra trin 6 vender kortet sig om, og hun må huske den (eller kigge igen). */
  private async opskrift(l: number) {
    const ns = l < 5 ? 2 : 3, mx = l < 4 ? 3 : 4, sl = this.slags(ns + (l < 4 ? 0 : 1)), brug = sl.slice(0, ns), tal = brug.map(() => 1 + Math.floor(rand(mx))); if (tal.every((t) => t === tal[0])) tal[0] = (tal[0] % mx) + 1; while (tal.reduce((a, b) => a + b) > 9) tal[tal.indexOf(Math.max(...tal))]--;
    this.tegnTavle = (g) => brug.forEach((k, i) => { const d = ns < 3 ? 78 : 54, y = (i - (ns - 1) / 2) * d, s = ns < 3 ? 1 : 0.8; K.ciffer(g, tal[i], -54, y, 58 * s, dark(K.talfarve(tal[i]), 0.1)); for (let j = 0; j < tal[i]; j++) { const e = tal[i] > 3 ? 27 : 32; g.save(); g.translate(-14 + j * e * 0.86, y + 18 * s); g.scale(0.62 * s, 0.62 * s); K.pynt(g, k); g.restore(); } });
    await this.frem(true, true); const gem = l >= 6; void this.ask(gem ? 'kage.husk' : 'kage.opskrift', 'kage.ring').then(() => { if (gem && this.ring) { this.maaGemme = true; this.vis(1.5); } });
    const kryds = shuffle(sl), xs = this.xs(sl.length); kryds.forEach((k, i) => { this.skaal(xs[i]); this.forsyn(k, 0, xs[i], (c) => void say(N(c)), i * 0.08); });
    const ekstra = () => this.paa.find((p) => !brug.includes(p.k) && p.n.enabled), formange = () => brug.findIndex((k, i) => this.antal(k) > tal[i]); // er kagen fuld, skal der først noget af
    await this.afgoer(() => { if (this.paa.length >= 10) { const i = formange(), x = ekstra(); if (i >= 0) return [`kage.p.${brug[i]}` as Line, 'kage.lidtfaerre']; if (x) return [`kage.p.${x.k}` as Line, 'kage.ikkepaa']; } for (const [i, k] of brug.entries()) { const c = this.antal(k); if (c !== tal[i]) { if (gem) this.vis(3); return this.paa.length ? [`kage.p.${k}` as Line, c < tal[i] ? 'kage.lidtflere' : 'kage.lidtfaerre'] : ['kage.tom']; } } const x = this.paa.find((p) => !brug.includes(p.k)); return x ? [`kage.p.${x.k}` as Line, 'kage.ikkepaa'] : null; },
      () => { const f = formange(), x = ekstra(); if (f >= 0) return this.flyt(brug[f], tal[f]); if (!x) for (const [i, k] of brug.entries()) { const m = this.flyt(k, tal[i]); if (m) return m; } return x ? { drag: [{ x: x.n.x, y: x.n.y - 28 }, { x: 212 + this.bw / 2, y: this.h - 84 }] } : null; });
    this.maaGemme = false; void this.tween(this as unknown as { skjult: number }, { skjult: 0 }, 0.3); this.right(this.cx, this.topY - 30); this.barn.glad = 2; void sigSom(stemme(this.barn.id), pick(['kage.mums1', 'kage.mums2'] as const)); await this.taelHoejt(this.paa.map((p) => p.n), 0, false); await this.wait(0.6);
  }
  /** En lille skål under hver slags pynt. */
  private skaal(x: number) { const n = this.add((g) => sprite(g, 'kage-skaal', 130, 60, (q) => { clay(q, oval(0, 0, 54, 17), '#fffaf0', -17, 17, 4); fill(q, oval(0, -2, 40, 10), '#f0dcc4'); }), { x, y: this.h - 48, z: 19, scale: 0 }); void this.tween(n, { scale: 1 }, 0.3, ease.back); n.update = () => { if (!this.ring && this.optaget) n.dead = true; }; }
  /** Del lige: to til fire gæster. På trin 8 bliver der én til overs. */
  private async del(l: number) {
    const g = l < 4 ? 2 : l < 6 ? 2 + Math.floor(rand(2)) : l < 7 ? 3 : 3 + Math.floor(rand(2)), hver = g === 4 ? 2 : l < 5 ? 2 : l < 6 && g === 3 ? 2 : 3, rest = l >= 8 && g * hver < 9 ? 1 : 0, n = g * hver + rest, k = this.slags(1)[0], hvem = [this.barn.id, ...sample(GAESTER.filter((q) => q !== this.barn.id && q !== 'rumvaesen'), g - 1)];
    this.tegnTavle = (q) => { for (const s of [-1, 1]) { clay(q, oval(s * 40, 42, 36, 11), '#cfe6f7', 31, 53, 2); for (let i = 0; i < 2; i++) { q.save(); q.translate(s * 40 + (i - 0.5) * 30, 40); q.scale(0.72, 0.72); K.pynt(q, k); q.restore(); } } for (const y of [-34, -16]) fill(q, box(-26, y, 52, 10, 5), PAL.green); };
    await this.frem(true, true); await this.kagevaek(true); void this.tween(this.barn.n, { alpha: 0 }, 0.2); this.rum.skjulGaver(true);
    const a = 300, span = this.w - 60 - a, G = hvem.map((id, i) => this.figur(id, a + span * ((i + 0.5) / g) - 10, this.bord + 40, 1.02)), T: Target[] = G.map((f) => ({ x: f.x, y: this.bord + 74, r: Math.min(150, span / g / 2 + 10) })), paa = new Map<Node, number>();
    const tal = G.map((f, i) => this.add((q) => K.tallerken(q, [PAL.pink, PAL.blue, PAL.yellow, PAL.green][i]), { x: f.x, y: this.bord + 74, z: 9, scale: 0 })); for (const t of tal) void this.tween(t, { scale: 1.1 }, 0.35, ease.back);
    const hos = (i: number) => [...paa].filter(([, v]) => v === i).map(([q]) => q), ret = (i: number) => hos(i).forEach((q, j) => { const m = hos(i).length, p = { x: T[i].x + ((j % 3) - (Math.min(3, m - Math.floor(j / 3) * 3) - 1) / 2) * 48, y: T[i].y + 6 - Math.floor(j / 3) * 26 }; q.drag!.home = { ...p, scale: 0.95 }; q.z = 10 + (6 - Math.floor(j / 3)) * 0.1; void this.tween(q, { ...p, scale: 0.95, rot: 0 }, 0.2); });
    const pr = n > 5 ? Math.ceil(n / 2) : n, xs = this.xs(pr), L: Node[] = [];
    for (let i = 0; i < n; i++) {
      const hx = xs[i % pr], hy = n > 5 ? this.h - (i < pr ? 92 : 34) : this.h - 54, q = this.add((c) => K.pynt(c, k, i), { x: hx, y: hy, z: 20 + (i >= pr ? 1 : 0), scale: 0, hitW: 90, hitH: 74, hitY: -28, tag: 'mad' }); L.push(q); this.ting.push(q); void this.tween(q, { scale: 1.1 }, 0.3, ease.back, i * 0.05);
      const bakke: Target = { x: 212 + this.bw / 2, y: this.h - 70, r: 170 };
      q.drag = { home: { x: hx, y: hy, scale: 1.1 }, targets: () => (paa.has(q) ? [...T, bakke] : T), accepts: () => true, onAccept: (t) => {
        const fra = paa.get(q), i2 = T.indexOf(t); if (i2 < 0) { paa.delete(q); q.drag!.home = { x: hx, y: hy, scale: 1.1 }; void this.sendHome(q); } else { paa.set(q, i2); ret(i2); G[i2].glad = 0.8; sfx.plop(); void say(N(hos(i2).length)); } if (fra !== undefined && fra !== i2) ret(fra); q.enabled = true;
      } };
    }
    void this.ask(rest ? 'kage.delrest' : 'kage.del', 'kage.ring');
    await this.afgoer(() => { const c = G.map((_, i) => hos(i).length), fri = n - paa.size; if (Math.min(...c) !== Math.max(...c)) { const f = c.indexOf(Math.min(...c)); G[f].n.poke(9); return ['kage.ulige']; } return fri >= g || !paa.size ? ['kage.delmere'] : null; },
      () => { const c = G.map((_, i) => hos(i).length), over = c.findIndex((v) => v > hver); if (over >= 0) { const q = hos(over)[0]; return { drag: [{ x: q.x, y: q.y - 28 }, T[c.findIndex((v) => v < hver)]] }; } const i = c.findIndex((v) => v < hver), q = L.find((m) => !paa.has(m)); return i < 0 || !q ? null : { drag: [{ x: q.x, y: q.y - 28 }, T[i]], ...(paa.size && c.some((v) => v !== c[0]) && { wrong: { tap: { x: this.klok.x, y: this.klok.y - 50 } } }) }; });
    this.right(this.cx, this.bord); for (const q of L) q.enabled = false; await this.after(say(N(hver), 'kage.hver')); for (const f of G) f.glad = 1;
    const over = L.find((q) => !paa.has(q)); if (over) { void this.tween(over, { x: 104, y: this.h - 170, scale: 0.4 }, 0.5, ease.inOut).then(() => { over.dead = true; sfx.munch(); this.agnes.react('cheer', 1.5); }); await this.wait(0.7); }
    for (let r = 0; r < hver; r++) { G.forEach((f, i) => { const q = hos(i)[0]; paa.delete(q); f.gab = 0.45; q.z = 30; void this.tween(q, { x: f.x, y: f.y - mundhoejde(f.id) * f.s, scale: 0.35 }, 0.35, ease.in).then(() => { q.dead = true; f.glad = 1; }); }); await this.wait(0.36); sfx.munch(); await this.wait(0.4); }
    this.ting = this.ting.filter((q) => !q.dead); for (const f of G) void this.tween(f.n, { y: f.y + 260 }, 0.4, ease.in).then(() => { f.n.dead = true; }); for (const t of tal) void this.tween(t, { scale: 0 }, 0.3).then(() => { t.dead = true; }); void this.tween(this.barn.n, { alpha: 1 }, 0.4); this.rum.skjulGaver(false); await this.cheer();
  }
  /** Talrækken: sæt kiksene på plads. Højere oppe tælles der ned, eller kun hvert andet tal. */
  private async raekke(l: number) {
    const m = l < 3 ? 4 : l < 4 ? 5 : l < 5 ? 7 : 10, ned = l >= 6 && Math.random() < 0.4, to = l >= 7 && !ned && Math.random() < 0.6, start = !to && l >= 4 && l < 6 ? 1 + Math.floor(rand(11 - m)) : 1; let r = to ? (Math.random() < 0.5 ? [2, 4, 6, 8, 10] : [1, 3, 5, 7, 9]) : Array.from({ length: m }, (_, i) => start + i); if (ned) r = r.reverse();
    const hul = sample([...r.keys()].filter((i) => l > 3 || i > 0), l < 4 ? (l < 3 ? 1 : 2) : to ? 3 : l < 6 ? 3 : 4), M = r.length, a = 222, b = this.w - 30, d = Math.min(112, (b - a) / M), X = (i: number) => (a + b) / 2 + (i - (M - 1) / 2) * d, Y = this.h - 300, s = Math.min(1.16, d / 86), kn: Node[] = [];
    this.tegnTavle = (g) => { [0, 1, 2].forEach((i) => { g.save(); g.translate((i - 1) * 50, (i - 1) * (ned ? 26 : -26)); g.scale(0.62, 0.62); if (i === 1) { g.setLineDash([10, 9]); line(g, PAL.pink, 7, (q) => q.arc(0, 0, 38, 0, 7)); g.setLineDash([]); K.ciffer(g, '?', 0, 0, 50, PAL.pink); } else K.talkiks(g, r[i]); g.restore(); }); };
    await this.frem(true, false); await this.kagevaek(true);
    const rul = this.add((g) => sprite(g, `kage-rul${M}${Math.round(d)}`, M * d + 90, 150, (q) => { const L = M * d + 22; shadow(q, 0, 48, L * 0.54, 0.26); clay(q, box(-L / 2 - 14, 26, L + 28, 22, 11), '#d8edfa', 26, 48, 4); clay(q, box(-L / 2, -34, L, 68, 34), '#a9714b', -34, 34, 8); clay(q, path((p) => { p.moveTo(-L / 2 + 6, -12); p.quadraticCurveTo(-L / 2 + 10, -38, -L / 2 + 38, -38); p.lineTo(L / 2 - 38, -38); p.quadraticCurveTo(L / 2 - 10, -38, L / 2 - 6, -12); const k = Math.round(L / 46), e = (L - 12) / k; for (let i = 0; i < k; i++) p.quadraticCurveTo(L / 2 - 6 - (i + 0.5) * e, i % 2 ? 22 : 6, L / 2 - 6 - (i + 1) * e, -12); p.closePath(); }), this.sp.glasur, -38, 10, 5); }), { x: (a + b) / 2, y: Y + 72, z: 5, scale: 0 }); void this.tween(rul, { scale: 1 }, 0.45, ease.back);
    r.forEach((v, i) => { const tom = hul.includes(i), n = this.add((g) => { if (n.tag !== 'hul') { K.talkiks(g, v); return; } g.setLineDash([11, 9]); g.lineDashOffset = -this.t * 14; line(g, '#fffaf0', 6, (q) => q.ellipse(0, 0, 37, 42, 0, 0, 7)); g.setLineDash([]); g.globalAlpha *= 0.35; fill(g, oval(0, 0, 36, 41), '#fffaf0'); }, { x: X(i), y: Y, z: 6, scale: 0, hitW: 84, hitH: 100, tag: tom ? 'hul' : 'kiks' }); n.bag = true; n.onDown = () => { if (n.tag === 'hul') { sfx.tick(); return; } sfx.count(Math.min(5, Math.ceil(v / 2))); void say(N(v)); }; kn.push(n); void this.tween(n, { scale: s }, 0.3, ease.back, 0.1 + i * 0.05); });
    const fri = new Set(hul), falsk = l < 5 ? 0 : l < 7 ? 1 : 2, valg = shuffle([...hul.map((i) => r[i]), ...sample([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((v) => !r.includes(v) || to), 9).filter((v) => !hul.some((i) => r[i] === v)).slice(0, falsk)]), xs = this.xs(valg.length, false);
    await new Promise<void>((ok) => {
      valg.forEach((v, j) => {
        const q = this.add((g) => K.talkiks(g, v), { x: xs[j], y: this.h - 86, z: 20 + j, scale: 0, hitW: 100, hitH: 112, tag: 'kiks:' + v }); this.ting.push(q); void this.tween(q, { scale: 1.16 }, 0.35, ease.back, 0.2 + j * 0.07);
        q.drag = { home: { x: xs[j], y: this.h - 86, scale: 1.16 }, targets: () => [...fri].map((i) => ({ x: X(i), y: Y, r: Math.max(62, d * 0.62), node: kn[i] })), accepts: (t) => r[[...fri].find((i) => X(i) === t.x) ?? -1] === v, onPick: () => void say(N(v)), onReject: () => this.wrong(N(v), ned ? 'kage.raekkened' : to ? 'kage.raekketo' : 'kage.raekkenej'), onAccept: (t) => {
          const i = [...fri].find((k) => X(k) === t.x)!; fri.delete(i); this.ting.splice(this.ting.indexOf(q), 1); void this.tween(q, { x: X(i), y: Y, scale: s, rot: 0 }, 0.15).then(() => { q.dead = true; kn[i].tag = 'kiks'; kn[i].poke(9); this.right(X(i), Y, '#ffd75e', hul.length - fri.size); if (!fri.size) { this.slut(); ok(); } });
        } };
      });
      this.vink(() => { const i = [...fri][0]; if (i === undefined) return null; const q = this.ting.find((k) => k.tag === 'kiks:' + r[i]), f = [...fri].find((k) => k !== i); return q?.enabled && q.scale > 1.1 && !this.drags.size ? { drag: [q, { x: X(i), y: Y }], ...(f !== undefined && { wrong: { drag: [q, { x: X(f), y: Y }] as [Pt, Pt] } }) } : null; });
      void this.ask(ned ? 'kage.raekke2' : to ? 'kage.raekke3' : 'kage.raekke1');
    });
    if (M <= 5) await this.taelRaekke(kn, r); else for (const n of kn) { n.poke(12); void this.tween(n, { y: Y - 34 }, 0.12).then(() => this.tween(n, { y: Y }, 0.2, ease.bounce)); sfx.count(1 + (kn.indexOf(n) % 5)); fx.sparkle(n.x, Y - 30, '#ffd75e', 4, 140); await this.wait(0.12); }
    await this.cheer(); for (const n of [...kn, rul]) void this.tween(n, { scale: 0 }, 0.3, ease.in).then(() => { n.dead = true; });
  }
  private async taelRaekke(kn: Node[], r: number[]) { for (const [i, n] of kn.entries()) { n.poke(12); sfx.count(Math.min(5, i + 1)); fx.sparkle(n.x, n.y - 30, '#ffd75e', 5, 150); await this.after(say(N(r[i]))); } }
  /** Kagen fra sidste år: ét lys mere, ét mindre eller to mere. */
  private async mere(l: number) {
    const d = l < 5 ? 1 : l < 7 ? pick([1, -1]) : pick([-1, 2, 2]), a = l < 6 ? this.nytTal(2, 6) : this.nytTal(4, 8), v = a + d;
    this.tegnTavle = (g) => { K.ciffer(g, d > 0 ? '+' : '–', -44, 0, 104, d > 0 ? PAL.green : PAL.blue); for (let i = 0; i < Math.abs(d); i++) { g.save(); g.translate(28 + i * 34 - (Math.abs(d) - 1) * 8, 54); K.pynt(g, 'lys', i); g.restore(); } };
    await this.frem(false, false); const L = await this.drys('lys', a), lag = this.taelbar(L); void this.ask('kage.sidsteaar', d === 1 ? 'kage.enmere' : d === 2 ? 'kage.tomere' : 'kage.enmindre'); await this.kort(v); lag.dead = true;
    if (d > 0) { const ny = await this.drys('lys', d, 0.35); for (const [i, p] of ny.entries()) { p.n.poke(9); if (i < ny.length - 1) sfx.count(5); } } else { const p = this.paa.reduce((x, y) => (y.plads > x.plads ? y : x)); this.paa.splice(this.paa.indexOf(p), 1); sfx.slide(); void this.tween(p.n, { y: p.n.y - 300, x: p.n.x + 120, alpha: 0, rot: 2 }, 0.6, ease.in).then(() => { p.n.dead = true; }); await this.wait(0.5); }
    await this.taend(0.08); await this.cheer();
  }
  /** Der er for få lys. Hvor mange mangler? Efter trin 5 må hun selv tænke sig til de tomme pladser. */
  private async mangler(l: number) {
    const n = l < 5 ? this.nytTal(4, 6) : l < 7 ? this.nytTal(5, 8) : this.nytTal(7, 10), m = 1 + Math.floor(rand(Math.min(l < 5 ? 3 : 5, n - 1))), a = n - m; this.taltavle(n, () => a); await this.frem(false, false); const L = await this.drys('lys', a), lag = this.taelbar(L);
    const huller = l < 6 ? this.add((g) => { g.setLineDash([8, 8]); for (let i = a; i < n; i++) { const p = this.plads(i); line(g, '#ffffff', 5, (q) => q.roundRect(p.x - 17, p.y - 68, 34, 72, 11)); } g.setLineDash([]); }, { z: 6.5 }) : null;
    void this.ask(`kage.lys${n}` as Line, 'kage.mangler'); await this.kort(m); lag.dead = true; if (huller) huller.dead = true;
    const ny = await this.drys('lys', m, 0.1); await this.taelHoejt(ny.map((p) => p.n), a); await this.taend(0.08); await this.cheer();
  }
  /** Læg sammen: to portioner under låg. Fra trin 7 lukker lågene, så tallene skal huskes. */
  private async laeg(l: number) {
    const mx = l < 6 ? 6 : l < 7 ? 8 : 10, sum = this.nytTal(4, mx), a = clamp(1 + Math.floor(rand(sum - 1)), Math.max(1, sum - 5), 5), b = sum - a, gem = l >= 7, sl = this.slags(2), aab = [{ v: 0 }, { v: 0 }]; this.tegnTavle = (g) => { [sl[0], sl[1]].forEach((k, i) => { g.save(); g.translate(i ? 48 : -48, 22); K.pynt(g, k); g.restore(); }); K.ciffer(g, '+', 0, -6, 60, PAL.green); K.ciffer(g, '?', 0, 50, 54, PAL.pink); };
    await this.frem(false, false); await this.kagevaek(true); const kn = [a, b].map((n, i) => { const x = this.cx + (i ? 185 : -165), q = this.add((g) => { g.save(); g.scale(1.32, 1.3); K.tallerken(g, i ? PAL.blue : PAL.pink); g.restore(); for (let j = 0; j < n; j++) { const r0 = Math.min(3, n), bag = j < r0 && n > 3, c = n > 3 ? (bag ? r0 : n - r0) : n, e = n > 3 && !bag ? j - r0 : j; g.save(); g.translate((e - (c - 1) / 2) * 54, n > 3 ? (bag ? -12 : 20) : 8); g.scale(0.98, 0.98); K.pynt(g, sl[i]); g.restore(); } if (aab[i].v < 0.98) { g.save(); g.translate(aab[i].v * (i ? 120 : -120), -aab[i].v * 170); g.rotate(aab[i].v * (i ? 0.7 : -0.7)); g.globalAlpha *= 1 - aab[i].v; g.scale(1.3, 1.24); K.laag(g); g.restore(); } }, { x, y: this.h - 232, z: 8, scale: 0, hitW: 260, hitH: 190, hitY: -50 }); void this.tween(q, { scale: 1 }, 0.4, ease.back, i * 0.1); return q; });
    const plus = this.add((g) => K.ciffer(g, '+', 0, 0, 110, '#fffaf0'), { x: this.cx + 10, y: this.h - 262, z: 9 }), luk = [0, 0], aabn = async (i: number, sek: number) => { const nr = ++luk[i]; sfx.creak(); await this.tween(aab[i], { v: 1 }, 0.35, ease.out); await this.wait(sek); if (gem && nr === luk[i]) { sfx.plop(); await this.tween(aab[i], { v: 0 }, 0.3, ease.out); } };
    kn.forEach((q, i) => { q.onDown = () => { if (this.optaget || aab[i].v > 0.05) { sfx.boing(); return; } void aabn(i, 2.2); }; }); void this.ask('kage.laeg', ...(gem ? ['kage.laag' as Line] : [])); this.optaget = true; await this.wait(0.4); await aabn(0, gem ? 2.2 : 0.5); await aabn(1, gem ? 2.2 : 0.3); this.optaget = false;
    await this.kort(sum); for (const i of [0, 1]) { luk[i]++; void this.tween(aab[i], { v: 1 }, 0.25); } await this.wait(0.3); for (const q of [...kn, plus]) void this.tween(q, { scale: 0 }, 0.3, ease.in, 0.15).then(() => { q.dead = true; });
    await this.kagevaek(false); const A = await this.drys(sl[0], a, 0.07), B = await this.drys(sl[1], b, 0.07); await this.taelHoejt([...A, ...B].map((p) => p.n)); await this.cheer();
  }
  /** Lys falder ned i en kasse, man ikke kan se ned i. Hun må holde tal i hovedet. Kassen viser det gerne igen. */
  private async kasse(l: number) {
    const bidder = l < 7 ? [2 + Math.floor(rand(2)), 1 + Math.floor(rand(2))] : l < 8 ? [2 + Math.floor(rand(3)), 2 + Math.floor(rand(2))] : [3 + Math.floor(rand(3)), 2, -1 - Math.floor(rand(2))], sum = bidder.reduce((x, y) => x + y), y = this.h - 262; this.tegnTavle = (g) => { g.save(); g.translate(0, 22); g.scale(0.5, 0.5); K.kasse(g, false); g.translate(0, 80); K.kasse(g, true); g.restore(); g.save(); g.translate(0, 0); g.scale(0.72, 0.72); K.pynt(g, 'lys', 1); g.restore(); };
    await this.frem(false, false); await this.kagevaek(true); const bag = this.add((g) => K.kasse(g, false), { x: this.cx, y: y - 40, z: 8, scale: 0 }), for_ = this.add((g) => K.kasse(g, true), { x: this.cx, y: y + 40, z: 9, scale: 0, hitW: 260, hitH: 220 }); for (const q of [bag, for_]) void this.tween(q, { scale: 1 }, 0.4, ease.back);
    const film = async () => {
      this.optaget = true; let v = 0; for (const b of bidder) { for (let i = 0; i < Math.abs(b); i++) { const c = v++, ud = b < 0, q = this.add((g) => K.pynt(g, 'lys', c), { x: this.cx + (ud ? 0 : -60 + (c % 4) * 40), y: ud ? y - 10 : 120, z: 8.5, scale: ud ? 0.9 : 1 }); if (ud) { sfx.boing(); for_.poke(7); void this.tween(q, { y: 150, x: this.cx + 60 }, 0.4, ease.out).then(() => { this.barn.glad = 1; return this.tween(q, { x: this.w - 128, y: this.bord - 80, scale: 0.5, rot: 1.5 }, 0.45, ease.inOut); }).then(() => { q.dead = true; sfx.giggle(); }); } else void this.tween(q, { y: y + 20 }, 0.55, ease.in).then(() => { q.dead = true; sfx.plop(); for_.poke(6); }); await this.wait(ud ? 1.1 : 0.75); } await this.wait(0.75); } this.optaget = false;
    };
    await this.ask('kage.kasse'); await film(); void this.ask(bidder.length > 2 ? 'kage.kasseud' : 'kage.kassespm'); for_.onDown = () => { if (this.optaget || !this.naeste) return; sfx.creak(); void film(); }; await this.kort(sum);
    const op: Node[] = []; sfx.pop(); for (let i = 0; i < sum; i++) { const q = this.add((g) => K.pynt(g, 'lys', i), { x: this.cx, y: y, z: 10, scale: 0.6 }); op.push(q); void this.tween(q, { x: this.cx + (i - (sum - 1) / 2) * 58, y: y - 150, scale: 1 }, 0.45, ease.back, i * 0.05); } await this.wait(0.6); await this.taelHoejt(op); await this.cheer();
    for (const q of [...op, bag, for_]) void this.tween(q, { scale: 0 }, 0.3, ease.in).then(() => { q.dead = true; });
  }

  // ---- Festen: lysene tændes, pustes ud, og kagen spises stykke for stykke ----
  private spis: (() => void) | null = null; private pust: ((x: number, y: number) => void) | null = null;
  rawDown(id: number, x: number, y: number) { if (this.pust) { this.pust(x, y); return true; } return super.rawDown(id, x, y); }
  rawMove(_i: number, x: number, y: number) { this.pust?.(x, y); }
  async party() {
    await this.fest(); return super.party();
  }
  private async fest() {
    const alder = clamp(this.level + 1 + Math.floor(rand(2)), 3, 10), moerke = { v: 0 }, D = this.add((g) => { if (moerke.v < 0.01) return; g.globalAlpha = moerke.v; const q = g.createRadialGradient(this.cx, this.topY, 60, this.cx, this.topY + 60, this.w * 0.55); q.addColorStop(0, 'rgba(255,190,90,.35)'); q.addColorStop(0.35, 'rgba(90,40,90,.45)'); q.addColorStop(1, '#2a1c50'); g.fillStyle = q; g.fillRect(-20, -20, this.w + 40, this.h + 40); }, { z: 5.95 }); this.optaget = true; this.agnesNode.enabled = false;
    void this.ask('kage.taend'); await this.drys('lys', alder, 0.1); void this.tween(moerke, { v: 0.72 }, 0.8); await this.taend(0.17); this.barn.glad = 1; await this.wait(0.3); this.kn.enabled = false; const tid = this.t;
    await new Promise<void>((ok) => {
      const taendt = () => this.paa.filter((p) => this.flammer.has(p.n)); this.pust = (x, y) => { this.vind = 1; for (const p of taendt()) if (Math.abs(p.n.x - x) < 44 && y > p.n.y - 220 && y < p.n.y + 110) { this.flammer.delete(p.n); sfx.blow(); for (let i = 0; i < 6; i++) fx.emit({ x: p.n.x, y: p.n.y - 116, vx: rand(60, -20), vy: rand(-50, -120), life: rand(1, 0.6), size: rand(18, 9), color: '#e8e4f0', kind: 'smoke', drag: 0.4 }); if (!taendt().length) { this.pust = null; ok(); } } };
      this.vink(() => { const p = taendt()[0]; return p ? { tap: { x: p.n.x, y: p.n.y - 90 } } : null; }); void this.ask('kage.blow');
      D.update = (dt) => { this.vind = Math.max(0, this.vind - dt * 3); if (har('kage.stjernekaster') && this.pust) for (const s of [-1, 1]) if (Math.random() < 0.7) fx.emit({ x: this.cx + s * 236, y: this.bord - 60, vx: rand(170, -170), vy: rand(-60, -300), g: 420, life: rand(0.8, 0.3), size: rand(13, 6), kind: 'star', color: pick(['#ffe27a', '#ffffff', '#ffb35c']) }); if (this.pust && this.idle > 14 && this.t - tid > 16) { const p = taendt()[0]; if (p) { this.barn.gab = 0.4; this.pust(p.n.x, p.n.y); this.idle = 13.6; } } }; // pustede hun ikke selv, gør fødselsdagsbarnet det
    });
    this.slut(); void this.tween(moerke, { v: 0 }, 0.6); fx.confetti(this.w, 70); sfx.fanfare(); this.barn.glad = 3; this.agnes.react('cheer', 2.5); void this.ask('kage.hurra'); for (const p of this.paa) void this.tween(p.n, { y: p.n.y - 160, alpha: 0, rot: rand(1.5, -1.5) }, 0.6, ease.in, 0.8).then(() => { p.n.dead = true; }); this.paa = [];
    await this.wait(1.2); this.rum.skjulGaver(true); const G = [this.barn, this.figur(pick(GAESTER.filter((k) => k !== this.barn.id && k !== 'rumvaesen')), 268, this.bord + 56, 0.92, 2.1)]; await this.wait(0.5);
    // Skær: hvert tryk er et stykke til den næste i køen
    this.kn.enabled = true; this.kn.bag = false; this.kn.tag = 'kage'; let k = 0, igang = 0; const spiser = [...G, null];
    await new Promise<void>((ok) => {
      this.spis = () => {
        if (!this.rest || igang > 2) return; igang++; this.rest--; const f = spiser[k++ % spiser.length]; sfx.chop(); this.kn.poke(-7); const q = this.add((g) => K.stykke(g, this.sp), { x: this.cx + (this.rest > 3 ? 40 : -60), y: this.topY + 110, z: 14, scale: 0.7 }), m = f ? { x: f.x, y: f.y - mundhoejde(f.id) * f.s } : { x: 112, y: this.h - 178 };
        for (let i = 0; i < 6; i++) fx.emit({ x: q.x, y: q.y, vx: rand(120, -120), vy: rand(-60, -200), g: 700, life: 0.6, size: rand(12, 6), color: this.sp.lag[0] });
        void this.tween(q, { x: (q.x + m.x) / 2, y: Math.min(q.y, m.y) - 120, scale: 1, rot: 0.2 }, 0.32, ease.out).then(() => { if (f) f.gab = 0.6; return this.tween(q, { x: m.x, y: m.y, scale: 0.22, rot: 0.8 }, 0.32, ease.in); }).then(() => { q.dead = true; igang--; sfx.munch(); if (f) { f.glad = 1.6; f.n.poke(8); } else this.agnes.react('cheer', 0.9); fx.hearts(m.x, m.y - 40, 2); if (!this.rest && !igang) { this.spis = null; ok(); } });
      };
      this.kn.onDown = () => this.spis?.(); this.vink(() => (this.rest && igang < 2 ? { tap: { x: this.cx, y: this.bord + 50 } } : null)); void this.ask('kage.skaer');
      D.update = () => { if (this.spis && this.idle > 6.5) { this.spis(); this.idle = 5.6; } };
    });
    this.slut(); this.naeste = null; D.dead = true; sfx.burp(); this.barn.glad = 3; await this.after(sigSom(stemme(this.barn.id), pick(['kage.tak1', 'kage.tak2', 'kage.tak3'] as const))); this.agnesNode.enabled = true; void this.tween(this.kn, { alpha: 0 }, 0.3);
  }
}
