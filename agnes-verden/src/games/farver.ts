import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import * as L from '../liv';
import { fx, starPath } from '../engine/particles';
import { PAL, box, circle, clay, eyes, fill, line, live, mouth, oval, path, shadow, sprite } from '../art/kit';
import { sprite2 } from '../scenes/title';
import { hiss, say, sfx, sigSom, speaking, tone, type Line } from '../engine/audio';
import { TAU, clamp, dark, ease, light, pick, rand, shuffle } from '../engine/util';
import { har } from '../gaver';
import { fund } from '../hemmeligheder';
import { nyt } from '../store';
import { gaest, stemme, type Gaest } from '../kage/gaester';
import { frisk, opgave, proev, type Typer } from '../kage/valg';
import { DELE, MAAL, af, antal, afstand, ens, farve, kendt, plus, rgb, tom, type Blanding, type Del, type Maal, type MaalId } from '../farver/blanding';
import * as K from '../farver/kunst';
import { REGN, taarnet, type Taarn } from '../farver/taarn';
import { BILLEDER, mal, type Maler } from '../farver/maleri';

type Type = 'bland' | 'lag' | 'find' | 'gaet' | 'lys' | 'dele' | 'larve' | 'mangler' | 'trappe' | 'husk';
const TYPER: Typer<Type> = { bland: [1, 8], lag: [1, 6], find: [2, 8], gaet: [3, 8], lys: [4, 7], dele: [4, 8], larve: [4, 8], mangler: [5, 8], trappe: [5, 8], husk: [5, 8] };
type Kunde = Gaest | 'kamaeleon';
const KUNDER: Kunde[] = ['monster', 'drage', 'prinsesse', 'kamaeleon', 'froe', 'pingvin', 'robot', 'ridder', 'spoegelse', 'kanin', 'konge', 'raev'];
type Effekt = 'kaempe' | 'lille' | 'svaever' | 'usynlig' | 'dans' | 'regnbue';
interface Flaske { d: Del; n: Node; x: number; tilt: number; holdt: boolean; auto: boolean; tid: number; givet: number }

/** Troldmandens værksted: bland maling i gryden, giv kunderne den rigtige farve, og mal med den bagefter. */
export class Farver extends Game implements Maler {
  id = 'farver' as const;
  // Gryden: det, der er hældt i, og det, der kan ses lige nu
  private ind = tom(); private grund = tom(); private vis = { c: [250, 250, 250] as [number, number, number], n: 0 }; private strenge: K.Streng[] = []; private boelge = 0; private glimmer = false; private laag = { v: 0 }; private roligt = 0; private sagt = '';
  private gr!: Node; private bord!: Node; private kolbe!: Node; private bob!: Node; private slurp!: Node; private dut?: Node; private fl: Flaske[] = []; private T: Target = { x: 0, y: 0, r: 175 }; private KT: Target = { x: 0, y: 0, r: 150 };
  private sl = { suger: 0, mave: [] as string[], glad: 0 };
  private ku = { k: 'monster' as Kunde, x: 0, gaar: 0, glad: 0, gab: 0, farve: '', v: 0, slags: 0, str: 1, op: 0, alfa: 1, tunge: 0, glimmer: false, regn: 0 }; private kn!: Node;
  /** Det høje glas, når der hældes i lag i stedet for at blande. */ private glas: { y: () => number } | null = null;
  private taarn!: Taarn; private tegnBoble: (g: G) => void = () => {}; private taler = ''; private loes: Node[] = []; private lavet: string[] = [];
  /** Kaldes, når en del er landet i gryden. */ private landet: ((d: Del) => void) | null = null; private maaHaelde = false; private ret: ((b: Blanding) => boolean) | null = null; private fejl: () => Line[] = () => [];
  private optaget = true; private naeste: (() => BotMove | null) | null = null;

  private get px() { return this.w * 0.47; }
  private get py() { return this.h - 194; }
  private get fy() { return this.h - 292; }
  get jordY() { return this.h - 176; }
  bot() { return this.optaget ? null : this.naeste?.() ?? null; }
  drawBack(g: G) { sprite2(g, 'farver-bag', this.w, this.h, (q) => K.vaerksted(q, this.w, this.h, this.fy)); }
  kulisse() { this.taarn = taarnet(this, this.fy, () => (antal(this.ind) ? farve(this.ind) : null)); }

  setup() {
    const W = this.w - 226, blik = (x: number, y: number) => { const f = this.finger; if (!f || this.t - f.t > 2) return { x: 0, y: 0 }; const a = f.x - x, b = f.y - y, d = Math.hypot(a, b) || 1; return { x: a / d, y: b / d }; };
    this.bord = this.add((g) => sprite(g, 'farver-disk' + Math.round(W), W + 30, 190, (q) => K.disk(q, W, 150)), { x: 214 + W / 2, y: this.h - 66, z: 17 });
    this.add((g) => this.straaler(g), { z: 9.8 });
    this.gr = this.add((g) => { K.gryde(g, { n: this.vis.n, c: this.skjul === 'farve' ? '#c3b2ee' : this.nu(), t: this.t, boelge: this.boelge, strenge: this.skjul === 'farve' ? [{ c: '#dccff8', k: 0.6, f: 0 }] : this.strenge, laag: this.laag.v, glimmer: this.glimmer, varm: this.vis.n > 0.1 ? 1 : 0 }); if (this.skjul === 'farve') { g.fillStyle = '#ffffff'; g.font = '700 84px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, -52); } const b = this.skjul === 'brikker' ? [] : DELE.flatMap((d) => Array<Del>(this.ind[d]).fill(d)); b.forEach((d, i) => K.brik(g, d, (i - (b.length - 1) / 2) * 29, 25, 13)); }, { x: this.px, y: this.py, z: 10, hitW: 230, hitH: 190, hitY: -80, tag: 'gryde' });
    this.gr.onDown = () => { this.boelge = 1; sfx.gulp(); if (this.vis.n > 0.5) { fx.puff(this.px + rand(50, -50), this.py - 170, light(this.nu(), 0.3), 5); L.flok(this, this.px, this.py - 170, 'boble', 2, 40); } }; this.gr.update = (dt) => this.kog(dt);
    this.slurp = this.add((g) => { g.scale(0.9, 0.9); K.slurp(g, { t: this.t, suger: this.sl.suger, til: [(this.px - 70 - this.slurp.x) / 0.9, (this.py - 130 - this.slurp.y) / 0.9], mave: this.sl.mave, glad: this.sl.glad, look: blik(this.slurp.x, this.slurp.y - 80) }); }, { x: Math.max(262, this.w * 0.268), y: this.jordY - 6, z: 11, hitW: 130, hitH: 150, hitY: -64, tag: 'slurp' });
    this.slurp.onDown = () => void this.drik(); this.slurp.update = (dt) => { this.sl.glad -= dt; };
    this.kolbe = this.add((g) => K.kolbe(g, this.nu(), this.t, this.glimmer), { x: this.px + 196, y: this.py - 30, z: 16, scale: 0, hitW: 124, hitH: 150, tag: 'kolbe' });
    this.kolbe.drag = { home: { x: this.px + 196, y: this.py - 30 }, targets: () => [this.KT], accepts: () => !!this.ret?.(this.ind), onReject: () => { this.ku.gab = 0.6; void this.nys(); const f = this.fejl(); this.wrong(...f); }, onAccept: () => { const f = this.aflever; this.aflever = null; f?.(); } };
    this.kolbe.update = () => { const vil = !!this.ret && !this.optaget && this.ku.v === 0 && antal(this.ind) > 0; if (this.kolbeVist !== vil) { this.kolbeVist = vil; void this.tween(this.kolbe, { scale: vil ? 1 : 0 }, 0.3, vil ? ease.back : ease.in); } this.kolbe.enabled = vil && this.aflever !== null; };
    this.kn = this.add((g) => this.kunde(g), { x: this.w + 200, y: this.jordY, z: 8, hitW: 190, hitH: 210, hitY: -100, tag: 'kunde' }); this.KT.node = this.kn; this.kn.onDown = () => this.kilder();
    this.kn.update = (dt) => { const k = this.ku; k.glad -= dt; k.gab = Math.max(0, k.gab - dt); this.kn.x = k.x; this.kn.y = this.jordY - k.op; this.kn.scale = k.str; this.kn.alpha = k.alfa; this.KT.x = k.x; this.KT.y = this.kn.y - 105; }; this.ku.x = this.w + 200;
    this.bob = this.add((g) => { K.boble(g, 0.98); g.translate(0, -20); this.tegnBoble(g); }, { x: this.w - 176, y: Math.max(236, this.jordY - 404), z: 7.5, scale: 0, hitW: 230, hitH: 210 }); this.bob.onDown = () => { sfx.tap(); if (!this.paaBoble) this.repeat(); else this.paaBoble(); };
    if (har('farver.glimmer')) { this.dut = this.add((g) => drys(g), { x: this.w - 62, y: this.h - 96, z: 26, scale: 0, hitW: 92, hitH: 130, tag: 'glimmer' }); this.dut.onDown = () => void this.stroe(); }
  }
  private kolbeVist = false; private drysser = false; private aflever: (() => void) | null = null; private paaBoble: (() => void) | null = null;
  private nu() { return '#' + this.vis.c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join(''); }
  /** Farven glider over i den nye, mens strengene snor sig ud. */
  private kog(dt: number) {
    const n = antal(this.ind), m = rgb(this.ind), k = Math.min(1, dt * 2.1); if (this.vis.n < 0.05 && n) this.vis.c = [...m]; else if (n) for (let i = 0; i < 3; i++) this.vis.c[i] += (m[i] - this.vis.c[i]) * k;
    this.vis.n += (n - this.vis.n) * Math.min(1, dt * 4); if (!n && this.vis.n < 0.04) this.vis.n = 0; for (const s of this.strenge) s.k -= dt * 0.75; this.strenge = this.strenge.filter((s) => s.k > 0); this.boelge = Math.max(0, this.boelge - dt * 0.8); this.roligt += dt;
    // Når malingen er blandet, siges det, hvad det blev til
    if (n > 1 && this.roligt > 1.25 && this.roligt - dt <= 1.25 && !this.skjul && !this.optaget) { const q = kendt(this.ind); if (q && q.id !== this.sagt && !speaking) { this.sagt = q.id; void say(q.navn); if (q.id === 'brun') { this.taarn.nys(); sfx.burp(); L.flok(this, this.px, this.py - 170, 'boble', 4, 40); } } }
  }
  private straaler(g: G) {
    for (const f of this.fl) { if (f.tilt < 0.8 || !f.tid) continue; const s = f.n.x < this.px ? 1 : -1, a = s * 2.05 * f.tilt, x = f.n.x + Math.sin(a) * 60 * f.n.scale, y = f.n.y - Math.cos(a) * 60 * f.n.scale, X = clamp(x, this.px - 74, this.px + 74), Y = this.glas ? this.glas.y() : this.py + K.STAND(this.vis.n), c = K.DELF[f.d]; g.save(); clay(g, path((p) => { p.moveTo(x - 9, y); p.quadraticCurveTo(X - 7, y + 20, X - 6 + Math.sin(this.t * 20) * 1.5, Y); p.lineTo(X + 6 + Math.sin(this.t * 23) * 1.5, Y); p.quadraticCurveTo(X + 8, y + 16, x + 9, y); p.closePath(); }), c, y, Y, 2); g.restore(); if (Math.random() < 0.3) fx.emit({ x: X, y: Y, vx: rand(90, -90), vy: rand(-40, -150), g: 700, life: 0.4, size: rand(9, 4), color: c }); }
  }

  // ---- Flaskerne: tryk = én del, holdt over gryden = én del ad gangen, så længe hun vil ----
  private async stilFlasker(ds: Del[]) {
    for (const f of this.fl) { f.n.enabled = false; void this.tween(f.n, { scale: 0 }, 0.2, ease.in).then(() => { f.n.dead = true; }); } const a = 232, b = this.w - (this.dut ? 112 : 26), g = Math.min(178, (b - a) / ds.length);
    this.fl = ds.map((d, i) => {
      const x = (a + b) / 2 + (i - (ds.length - 1) / 2) * g, y = this.h - 94, f: Flaske = { d, x, tilt: 0, holdt: false, auto: false, tid: 0, givet: 0, n: null! };
      f.n = this.add((q) => { const s = f.n.x < this.px ? 1 : -1; q.rotate(s * 2.05 * f.tilt); K.flaske(q, d); }, { x, y, z: 25 + i, scale: 0, hitW: 118, hitH: 150, tag: 'flaske:' + d }); void this.tween(f.n, { scale: 0.96 }, 0.35, ease.back, 0.1 + i * 0.07);
      f.n.drag = { home: { x, y, scale: 0.96 }, targets: () => (f.holdt && this.maaHaelde ? [this.T] : []), accepts: () => true, onPick: () => { f.holdt = true; f.givet = 0; f.tid = 0; }, onAccept: () => void this.enGang(f) };
      f.n.update = (dt) => { this.T.x = this.px; this.T.y = this.py - 190; const over = f.auto || (f.holdt && this.maaHaelde && Math.abs(f.n.x - this.px) < 170 && f.n.y < this.py - 110); f.tilt += ((over ? 1 : 0) - f.tilt) * Math.min(1, dt * 9); if (!over || f.tilt < 0.85) { f.tid = 0; return; } f.tid += dt; if (!f.auto && f.tid > 0.35 + f.givet * 0.95 && !(this.glas && f.givet)) this.del(f); };
      return f;
    });
  }
  up(id: number, x: number, y: number, afbrudt = false) {
    const d = this.drags.get(id), f = d && this.fl.find((q) => q.n === d.node); super.up(id, x, y, afbrudt); if (!f) return;
    if (!d.far && !afbrudt && this.maaHaelde && !f.auto) void this.enGang(f); f.holdt = false;
  }
  /** Flasken hælder netop én del (hvis der ikke allerede er hældt) og går hjem. */
  private async enGang(f: Flaske, laast = false) {
    f.n.enabled = false; if (!f.givet) { f.auto = true; const s = f.n.x < this.px ? -1 : 1; f.n.z += 200; await this.tween(f.n, { x: this.px + s * 72, y: this.py - 262, scale: 0.96, rot: 0 }, 0.3, ease.out); await this.wait(0.22); if (this.maaHaelde) this.del(f); await this.wait(0.34); f.auto = false; f.n.z -= 200; }
    f.n.enabled = !laast; void this.sendHome(f.n);
  }
  private del(f: Flaske) {
    f.givet++; if (this.glas) { this.landet?.(f.d); return; } if (antal(this.ind) >= 9) { sfx.burp(); this.boelge = 1; if (!speaking) void say('farver.fuld'); return; }
    this.ind[f.d]++; this.strenge.push({ c: K.DELF[f.d], k: 1, f: rand(6) }); this.boelge = 1; this.roligt = 0; const n = antal(this.ind); for (let i = 0; i < 3; i++) tone(190 + n * 34 + i * 60, { to: 330 + n * 40 + i * 70, dur: 0.09, vol: 0.28, at: i * 0.07 }); hiss(1300, { to: 700, dur: 0.2, vol: 0.18 });
    const y = this.py + K.STAND(n); for (let i = 0; i < 9; i++) fx.emit({ x: this.px + rand(40, -40), y, vx: rand(170, -170), vy: rand(-120, -340), g: 900, life: 0.65, size: rand(13, 5), color: K.DELF[f.d] }); this.taarn.skaeg.c = light(farve(this.ind), 0.12); this.hemmeligt(); this.landet?.(f.d);
  }
  /** Forsøg er aldrig forkerte, og nogle af dem er noget helt særligt. */
  private hemmeligt() {
    if (DELE.every((d) => this.ind[d])) void this.mudderet(); else if (this.ind.w >= 5 && this.ind.w === antal(this.ind)) void this.spoegelset();
  }
  private async dukOp(id: string, draw: (g: G, t: number) => void, sek: number) { const st = { v: 0 }, n = this.add((g) => { g.save(); g.beginPath(); g.rect(-170, -330, 340, 180); g.clip(); g.translate(0, 40 - st.v * 190); draw(g, this.t); g.restore(); }, { x: this.px, y: this.py, z: 9.7 }); await this.tween(st, { v: 1 }, 0.5, ease.back); fund(this, id, this.px, this.py - 230); await this.wait(sek); await this.tween(st, { v: 0 }, 0.35, ease.in); n.dead = true; }
  private async mudderet() { await this.wait(0.5); this.boelge = 1; sfx.burp(); this.taarn.nys(); await this.dukOp('farver.mudder', mudder, 3); sfx.plop(); }
  private async spoegelset() { await this.wait(0.5); sfx.hoot(); await this.dukOp('farver.spoegelse', (g, t) => { g.scale(0.72, 0.72); L.dyret(g, 'farver-spoeg', 'spoegelse', { t, happy: true, open: 0.5 }); }, 2.6); sfx.giggle(); }
  /** Slurp drikker gryden tom. Tre forskellige farver i maven giver en regnbuebøvs. */
  private async drik() {
    const s = this.sl; if (s.suger > 0) return; if (!antal(this.ind) || this.glas || this.laag.v || (this.optaget && !!this.ret)) { s.glad = 1; pick([sfx.giggle, sfx.squeak, sfx.burp])(); this.slurp.poke(10); if (Math.random() < 0.4) L.flok(this, this.slurp.x + 60, this.slurp.y - 120, 'boble', 3, 20); return; }
    const c = farve(this.ind); this.maaHaelde = false; await this.tween(s, { suger: 1 }, 0.25, ease.out); for (let i = 0; i < 6; i++) tone(260 + i * 50, { to: 420 + i * 60, dur: 0.08, vol: 0.2, at: i * 0.09 }); this.ind = tom(); this.glimmer = false; this.sagt = ''; await this.wait(0.55); s.mave.push(c); s.mave = s.mave.slice(-3); await this.tween(s, { suger: 0 }, 0.22); s.glad = 1.3; sfx.burp(); this.slurp.poke(12); const X = this.slurp.x + 70, Y = this.slurp.y - 110;
    if (s.mave.length === 3 && s.mave.every((a, i) => s.mave.indexOf(a) === i)) { s.mave = []; for (let k = 0; k < 6; k++) void this.wait(k * 0.1).then(() => { for (let i = 0; i < 5; i++) fx.emit({ x: X, y: Y, vx: rand(300, 60), vy: rand(-80, -330), g: 160, life: 1.6, size: rand(26, 12), color: REGN[k], drag: 0.3 }); }); fund(this, 'farver.slurp', X, Y); } else fx.puff(X, Y, c, 6);
    if (antal(this.grund)) { await this.wait(0.3); this.fyldGrund(); } this.maaHaelde = true;
  }
  /** Troldmanden tryller det i gryden, som opgaven begynder med. */
  private fyldGrund() { this.taarn.tryl(); this.ind = { ...this.grund }; this.vis.c = [...rgb(this.ind)]; this.boelge = 1; this.roligt = 9; fx.sparkle(this.px, this.py - 170, farve(this.ind), 18, 300); }
  private async stroe() { const n = this.dut!; if (this.optaget || !this.ret || this.drysser) return; this.drysser = true; await this.tween(n, { x: this.px, y: this.py - 260, rot: Math.PI * 0.86 }, 0.4, ease.inOut); for (let i = 0; i < 5; i++) { sfx.ice(); void this.tween(n, { y: this.py - 260 + (i % 2 ? 0 : 22) }, 0.1); for (let k = 0; k < 5; k++) fx.emit({ x: this.px + rand(40, -40), y: this.py - 215, vy: 240, vx: rand(40, -40), life: 0.5, size: 12, kind: 'star', color: pick(['#fff3a8', '#ffffff', '#ffc0e0']) }); await this.wait(0.12); } this.glimmer = true; await this.tween(n, { x: this.w - 62, y: this.h - 96, rot: 0 }, 0.4, ease.inOut); this.drysser = false; }

  // ---- Kunden ----
  private kunde(g: G) {
    const k = this.ku, l = { t: this.t, happy: k.glad > 0, open: k.gab > 0 ? 0.9 : k.glad > 0 ? 0.5 : 0, walk: k.gaar }, regn = k.regn > 0 ? REGN[Math.floor(this.t * 7) % 6] : '';
    g.translate(0, -130); live(g, 'farver-kunde', 320, 330, (q) => {
      q.translate(0, 130); if (k.k === 'kamaeleon') K.kamaeleon(q, regn || (k.v > 0.5 ? k.farve : '#b9d98a'), { t: this.t, glad: k.glad, tunge: k.tunge }); else gaest(q, 'farver-k', k.k, l, 0.9);
      if (k.v > 0 && k.k !== 'kamaeleon') { q.save(); q.globalCompositeOperation = 'source-atop'; const c = regn || k.farve; q.globalAlpha = 0.9; if (k.slags === 0) for (let i = 0; i < 34; i++) { const x = ((i * 67) % 230) - 115, y = -((i * 41 + 9) % 228) + 6, r = (9 + ((i * 7) % 9)) * clamp(k.v * 2.4 - (i % 7) * 0.2); if (r > 0) fill(q, circle(x, y, r), c); } else if (k.slags === 1) for (let i = 0; i < 8; i++) { if (k.v * 9 < i) continue; line(q, c, 12, (p) => { const y = 8 - i * 30; p.moveTo(-140, y); p.quadraticCurveTo(0, y + 22, 140, y); }); } else { q.globalAlpha = 0.62; fill(q, box(-150, 12 - k.v * 240, 300, k.v * 240, 0), c); } if (k.glimmer) for (let i = 0; i < 16; i++) { q.save(); q.globalAlpha = 0.5 + 0.5 * Math.sin(this.t * 5 + i); q.translate(((i * 59) % 190) - 95, -((i * 43) % 200)); starPath(q, 9); q.fillStyle = '#ffffff'; q.fill(); q.restore(); } q.restore(); }
    }, k.str > 1.2 ? 1.2 : 0.9);
  }
  private stem() { return this.ku.k === 'kamaeleon' ? 'nisse' : stemme(this.ku.k); }
  private async nyKunde(k?: Kunde) {
    const q = this.ku; if (q.x < this.w) { q.gaar = 1; await this.tween(q, { x: this.w + 200 }, 0.45, ease.in); } Object.assign(q, { k: k ?? frisk('farver.kunde', [...KUNDER, ...(har('farver.enhjoerning') ? ['enhjoerning' as const] : [])] as Kunde[]), v: 0, farve: '', slags: Math.floor(rand(3)), str: 1, op: 0, alfa: 1, tunge: 0, glimmer: false, regn: 0, gaar: 1 }); if (q.slags === 2 && Math.random() < 0.6) q.slags = 0; void this.tween(q, { x: this.w - 122 }, 0.7, ease.out).then(() => { q.gaar = 0; });
  }
  private kilder() { const k = this.ku, X = k.x; k.glad = 1; if (k.str > 1.3) { sfx.boing(); this.kn.poke(16); return; } if (k.k === 'drage' && k.v) { sfx.whoosh(); for (let i = 0; i < 14; i++) fx.emit({ x: X - 50, y: this.kn.y - 90, vx: rand(-140, -380), vy: rand(60, -60), life: 0.7, size: rand(24, 10), color: k.farve }); return; } pick([() => { sfx.giggle(); this.kn.poke(10); }, () => { sfx.boing(); void this.tween(k, { op: 60 }, 0.16, ease.out).then(() => this.tween(k, { op: 0 }, 0.3, ease.bounce)); }, () => { sfx.coo(); fx.hearts(X, this.kn.y - 180, 4); }])(); }
  private async nys() { await this.wait(0.2); this.kn.poke(-9); const c = this.nu(); for (let i = 0; i < 9; i++) fx.emit({ x: this.ku.x - 40, y: this.kn.y - 110, vx: rand(-60, -260), vy: rand(60, -160), g: 300, life: 0.7, size: rand(14, 6), color: c }); }
  /** Agnes stiller opgaven, eller kunden beder selv om det. */
  private spoerg(som: string, ...l: Line[]) { this.taler = som; if (!som) return this.ask(...l); this.prompt = l; return this.after(sigSom(som, ...l)); }
  repeat() { if (this.taler && this.prompt.length) void sigSom(this.taler, ...this.prompt); else super.repeat(); }
  private visBoble(f: ((g: G) => void) | null) { if (f) { this.tegnBoble = f; void this.tween(this.bob, { scale: 1 }, 0.4, ease.back); } else void this.tween(this.bob, { scale: 0 }, 0.25, ease.in); }

  // ---- Fælles for opgaverne ----
  private vink(f: () => BotMove | null, vis?: () => { from: Pt; to?: Pt } | null) {
    this.naeste = f; this.optaget = false;
    this.hint = vis ?? (() => { const m = this.bot(); if (!m || 'path' in m) return null; if ('drag' in m) return { from: m.drag[0], to: m.drag[1] }; const q = this.fl.find((k) => k.n.x === m.tap.x && k.n.y === m.tap.y); return q ? { from: m.tap, to: { x: this.px, y: this.py - 170 } } : { from: m.tap }; });
  }
  private slut() { this.naeste = null; this.hint = null; this.ret = null; this.landet = null; this.aflever = null; this.paaBoble = null; this.maaHaelde = false; this.optaget = true; }
  private flaske(d: Del): BotMove | null { const f = this.fl.find((q) => q.d === d); return f && f.n.enabled && !f.auto && f.tilt < 0.1 && Math.abs(f.n.x - f.x) < 2 && f.n.scale > 0.9 && !this.drags.size ? { tap: f.n } : null; }
  /** Hvad skal der nu ske for at nå målet? Også til den hjælpende hånd. */
  private vejen(m: Blanding): BotMove | null {
    if (this.sl.suger > 0 || !this.maaHaelde) return null; if (this.ret?.(this.ind)) return this.kolbe.scale > 0.95 && !this.drags.size ? { drag: [this.kolbe, this.KT] } : null;
    if (DELE.some((d) => this.ind[d] > m[d])) return { tap: { x: this.slurp.x, y: this.slurp.y - 60 } }; const d = DELE.find((k) => this.ind[k] < m[k]); const b = d && this.flaske(d); return b && antal(this.ind) > antal(this.grund) && this.kolbe.scale > 0.95 ? { tap: (b as { tap: Pt }).tap, wrong: { drag: [this.kolbe, this.KT] } } : b || null;
  }
  private forklar(m: Blanding): Line[] { const i = this.ind; for (const d of DELE) if (m[d] && !i[d]) return [`farver.mere.${d}` as Line]; for (const d of DELE) if (!m[d] && i[d]) return ['farver.formeget']; let v: Del = 'r', b = 99; for (const d of DELE) if (m[d] && i[d] / m[d] < b) { b = i[d] / m[d]; v = d; } return [`farver.mere.${v}` as Line]; }
  /** Fra bestilling til aflevering: hun blander frit, og først kolben tæller. */
  private async bestilling(m: Blanding, o: { ds: Del[]; grund?: Blanding; ok?: (b: Blanding) => boolean; fejl?: () => Line[] }) {
    this.ind = tom(); this.grund = o.grund ?? tom(); this.glimmer = false; this.sagt = ''; if (o.grund) { await this.wait(0.4); this.fyldGrund(); } await this.stilFlasker(o.ds); if (this.dut) void this.tween(this.dut, { scale: 1 }, 0.35, ease.back); this.ret = o.ok ?? ((b) => ens(b, m)); this.fejl = o.fejl ?? (() => this.forklar(m)); this.maaHaelde = true;
    await new Promise<void>((ok) => { this.aflever = ok; this.vink(() => this.vejen(m)); }); await this.drikker(this.nu(), true);
  }
  /** Kunden drikker eller bliver malet, og så virker det! */
  private async drikker(c: string, kolbe = false) {
    const k = this.ku; this.slut(); this.right(k.x, this.kn.y - 110, c); if (!this.lavet.includes(c)) this.lavet.push(c); k.gab = 1.2; k.glimmer = this.glimmer; void this.visBoble(null); this.kolbeVist = false; if (kolbe) { const n = this.kolbe; n.z = 30; await this.tween(n, { x: k.x - 64, y: this.kn.y - 150, rot: 1.9, scale: 0.8 }, 0.3, ease.out); sfx.gulp(); await this.wait(0.22); sfx.gulp(); await this.tween(n, { scale: 0 }, 0.2, ease.in); Object.assign(n, { x: this.px + 196, y: this.py - 30, rot: 0, z: 16 }); } this.ind = tom(); this.grund = tom();
    k.farve = c; void this.tween(k, { v: 1 }, 0.7, ease.out); sfx.magic(); this.taarn.glad(); fx.sparkle(k.x, this.kn.y - 100, c, 22, 360); k.glad = 1.4; await this.wait(0.75);
    const e: Effekt[] = ['kaempe', 'lille', 'svaever', 'usynlig', 'dans', ...(har('farver.regnbue') ? ['regnbue' as const] : [])]; await this.virker(proev('effekt') as Effekt ?? frisk('farver.effekt', e)); await this.cheer();
  }
  private async virker(e: Effekt) {
    const k = this.ku, sig = (l: Line) => { if (!speaking) void sigSom(this.stem(), l); }; k.glad = 3;
    if (k.k === 'kamaeleon' && e === 'dans') { const f = this.add((g) => L.bi(g, this.t), { x: k.x - 260, y: this.kn.y - 150, z: 8.2 }); sfx.buzz(); await this.wait(0.7); sfx.slide(); await this.tween(k, { tunge: 1 }, 0.14); f.dead = true; await this.tween(k, { tunge: 0 }, 0.18); sfx.munch(); await this.wait(0.7); return; }
    if (e === 'kaempe') { sfx.grow(); await this.tween(k, { str: 1.75, x: this.w - 210 }, 0.9, ease.back); sig('farver.e.kaempe'); for (let i = 0; i < 2; i++) { await this.tween(k, { op: 40 }, 0.16, ease.out); await this.tween(k, { op: 0 }, 0.16, ease.in); tone(90, { to: 45, dur: 0.25, vol: 0.6 }); fx.puff(k.x, this.jordY, '#d9c6b0', 8); for (const n of this.nodes) if (n.tag.startsWith('liv:') || this.fl.some((f) => f.n === n)) n.poke(12); await this.wait(0.2); } await this.wait(0.5); await this.tween(k, { str: 1, x: this.w - 122 }, 0.4, ease.back); sfx.slide(false); }
    else if (e === 'lille') { sfx.slide(false); await this.tween(k, { str: 0.34 }, 0.6, ease.back); sfx.squeak(); void sigSom('mus', 'farver.e.lille'); for (const d of [-150, 40, -60, 0]) { k.gaar = 1; await this.tween(k, { x: this.w - 122 + d }, 0.35, ease.inOut); sfx.tick(); } k.gaar = 0; sfx.pop(); await this.tween(k, { str: 1 }, 0.35, ease.back); }
    else if (e === 'svaever') { sfx.slide(); sig('farver.e.svaever'); await this.tween(k, { op: 210 }, 1, ease.inOut); void this.tween(this.kn, { rot: TAU }, 1.1, ease.inOut).then(() => { this.kn.rot = 0; }); L.flok(this, k.x, this.kn.y - 40, 'boble', 5, 60); await this.tween(k, { op: 170 }, 1.1, ease.inOut); await this.tween(k, { op: 0 }, 0.5, ease.bounce); sfx.boing(); }
    else if (e === 'usynlig') { sfx.magic(); await this.tween(k, { alfa: 0.07 }, 0.6); sig('farver.e.usynlig'); const n = this.add((g) => eyes(g, 0, 0, 40, 9, { blink: Math.sin(this.t * 3) > 0.94 ? 1 : 0 }, true), { x: k.x, y: this.kn.y - 130, z: 9 }); for (const d of [-190, -90, 0]) { await this.tween(k, { x: this.w - 122 + d }, 0.4, ease.inOut); n.x = k.x; fx.puff(k.x, this.jordY, '#e6dcf6', 3); sfx.tick(); } n.update = () => { n.x = k.x; }; await this.wait(0.3); n.dead = true; sfx.pop(); await this.tween(k, { alfa: 1 }, 0.3); }
    else if (e === 'regnbue') { k.regn = 1; sig('farver.e.regnbue'); for (let i = 0; i < 16; i++) { for (let j = 0; j < 3; j++) fx.emit({ x: k.x + rand(60, -60), y: this.kn.y - rand(180, 20), vx: rand(120, -200), vy: rand(-60, -260), life: 1.1, size: rand(18, 8), kind: j ? 'dot' : 'star', color: REGN[(i + j) % 6] }); if (i % 3 === 0) sfx.count(1 + (i / 3) % 5); await this.wait(0.13); } k.regn = 0; }
    else { sig('farver.e.dans'); for (let i = 0; i < 6; i++) { sfx.count([1, 3, 5, 3, 4, 5][i]); void this.tween(this.kn, { rot: i % 2 ? 0.16 : -0.16 }, 0.2); await this.tween(k, { op: 46 }, 0.13, ease.out); await this.tween(k, { op: 0 }, 0.14, ease.in); } void this.tween(this.kn, { rot: 0 }, 0.15); }
  }
  private rydGryde(vis: boolean) { void this.tween(this.gr, { scale: vis ? 1 : 0 }, 0.35, vis ? ease.back : ease.in); this.gr.enabled = vis; void this.tween(this.slurp, { scale: vis ? 1 : 0 }, 0.35, vis ? ease.back : ease.in); this.slurp.enabled = vis; }

  async round(i: number) {
    const l = this.level, type = opgave('farver', TYPER, l); if (!i) { void this.after(say('farver.velkommen')); this.taarn.tryl(); await this.wait(0.8); }
    this.skjul = ''; this.rydGryde(type !== 'lag' && type !== 'find' && type !== 'trappe'); void this.tween(this.bord, { y: this.h + (type === 'find' ? 130 : -66) }, 0.35, ease.inOut); this.ind = tom(); this.grund = tom(); await this[type](l); this.slut(); this.visBoble(null);
    for (const n of this.loes) { n.enabled = false; void this.tween(n, { scale: 0 }, 0.25, ease.in).then(() => { n.dead = true; }); } this.loes = []; this.glas = null; for (const f of this.fl) { f.n.enabled = false; void this.tween(f.n, { scale: 0 }, 0.2, ease.in).then(() => { f.n.dead = true; }); } this.fl = []; if (this.dut) void this.tween(this.dut, { scale: 0 }, 0.2); void this.tween(this.laag, { v: 0 }, 0.3); await this.wait(0.25);
  }
  private motivet(m: Maal, o: { dele?: Del[]; hul?: number } = {}) { return (g: G) => { const b = o.dele ?? [], vis = this.mistakes && !b.length && !o.hul ? DELE.flatMap((d) => Array<Del>((m.d as Blanding)[d] ?? 0).fill(d)) : b, N = o.hul ?? vis.length; g.save(); g.translate(0, N ? -26 : 0); const s = N ? 0.94 : 1.16; g.scale(s, s); K.motiv(g, m.motiv, farve(af(m.d)), 1.2); g.restore(); if (N) for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * Math.min(44, 160 / N); if (vis[i]) K.brik(g, vis[i], x, 56, 18); else { fill(g, circle(x, 56, 17), '#efeaf8'); g.setLineDash([6, 5]); line(g, '#a99fc9', 3, (q) => q.arc(x, 56, 16, 0, TAU)); g.setLineDash([]); } } }; }

  // ---- Opgaverne ----
  /** Bland en farve efter et billede. Opskriften vises kun på de første trin, eller når det drillede. */
  private async bland(l: number) {
    const F: MaalId[] = l < 4 ? ['orange', 'groen', 'lilla'] : l < 5 ? ['lyseroed', 'lyseblaa', 'orange', 'groen', 'lilla'] : l < 6 ? ['moerkeblaa', 'moerkeroed', 'graa', 'lyseroed', 'lyseblaa'] : l < 7 ? ['lysegroen', 'moerkegroen', 'lyselilla', 'fersken', 'brun', 'graa'] : ['gulgroen', 'turkis', 'hindbaer', 'blaabaer', 'ildroed', 'gylden', 'moerkegroen', 'lyselilla'], m: Maal = MAAL[nyt('farver.bland' + F.length, F)], b = af(m.d), brug = DELE.filter((d) => b[d]);
    await this.nyKunde(); await this.wait(0.55); this.visBoble(this.motivet(m, l < 3 ? { dele: brug } : l >= 7 ? { hul: antal(b) } : {})); void this.spoerg(this.stem(), m.vil); await this.bestilling(b, { ds: l < 2 ? brug : l < 4 ? ['r', 'y', 'b'] : l < 5 ? ['r', 'y', 'b', 'w'] : DELE });
  }
  /** Farven er næsten rigtig: gør den lysere eller mørkere. */
  private async lys(l: number) {
    const ned = this.slump(0.45), v = l < 6 ? 1 : 2, base = af(pick<Partial<Blanding>>([{ r: 2 }, { b: 2 }, { y: 1, b: 1 }, { r: 1, b: 1 }, { r: 1, y: 1 }])), e: Del = ned ? 'k' : 'w', m = plus(base, { [e]: v }), a = farve(base), c = farve(m);
    await this.nyKunde(); await this.wait(0.5); this.visBoble((g) => { K.klat(g, a, 27, 1); g.save(); g.translate(-52, 26); K.klat(g, a, 25, 1); g.restore(); fill(g, circle(0, 0, 34), '#ffffff'); g.save(); g.translate(30, -18); K.klat(g, c, 44, 2); g.restore(); line(g, '#8d86a8', 6, (q) => { q.moveTo(-34, -14); q.quadraticCurveTo(-26, -30, -12, -30); q.moveTo(-24, -38); q.lineTo(-11, -30); q.lineTo(-22, -20); }); }); void this.spoerg(this.stem(), v > 1 ? (ned ? 'farver.megetmoerkere' : 'farver.megetlysere') : ned ? 'farver.moerkere' : 'farver.lysere');
    await this.bestilling(m, { ds: DELE, grund: base, ok: (b) => b[e] >= v && DELE.every((d) => d === e || b[d] === base[d]), fejl: () => (DELE.some((d) => d !== e && this.ind[d] > base[d]) ? ['farver.formeget'] : [`farver.mere.${e}` as Line]) });
  }
  /** Så og så mange dele af hver. Fra trin 6 står der tal på sedlen. */
  private async dele(l: number) {
    const O: Partial<Blanding>[] = l < 6 ? [{ y: 2, b: 1 }, { b: 2, y: 1 }, { r: 2, b: 1 }, { b: 2, r: 1 }, { y: 2, r: 1 }, { r: 1, w: 2 }, { b: 1, w: 2 }] : l < 8 ? [{ y: 3, b: 1 }, { b: 3, y: 1 }, { r: 3, w: 2 }, { b: 3, w: 2 }, { y: 2, b: 2, w: 1 }, { r: 2, b: 1, w: 2 }] : [{ y: 3, b: 1, w: 2 }, { b: 3, y: 1, w: 1 }, { r: 3, b: 1, w: 2 }, { r: 2, y: 3, w: 1 }, { b: 3, r: 1, k: 1 }], b = af(O[+nyt('farver.dele' + O.length, O.map((_, i) => String(i)))]), ds = shuffle(DELE.filter((d) => b[d])), c = farve(b);
    await this.nyKunde(); await this.wait(0.5); this.visBoble((g) => { ds.forEach((d, i) => { const y = (i - (ds.length - 1) / 2) * 46 - 4; if (l < 6) for (let k = 0; k < b[d]; k++) K.brik(g, d, -72 + k * 40, y, 18); else { g.fillStyle = '#5a4a8a'; g.font = '700 46px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(b[d]), l < 8 ? -84 : -64, y + 3); if (l < 8) for (let k = 0; k < b[d]; k++) K.brik(g, d, -48 + k * 29, y, 13); else K.brik(g, d, -18, y, 20); } }); line(g, '#a99fc9', 5, (q) => { q.moveTo(33, -46); q.lineTo(33, 40); }); g.save(); g.translate(70, -4); K.klat(g, c, 27, 2); g.restore(); }); void this.spoerg('', 'farver.dele'); await this.bestilling(b, { ds: DELE.filter((d) => d !== 'k' || b.k || l > 6) });
  }
  /** Én farve mangler i gryden. Hvilken? */
  private async mangler(l: number) {
    const O: [MaalId, Del][] = l < 6 ? [['groen', 'y'], ['groen', 'b'], ['orange', 'r'], ['orange', 'y'], ['lilla', 'r'], ['lilla', 'b']] : l < 7 ? [['lyseblaa', 'w'], ['moerkeblaa', 'k'], ['lyseroed', 'w'], ['moerkeroed', 'k'], ['graa', 'w'], ['brun', 'r'], ['brun', 'b']] : [['brun', 'r'], ['brun', 'y'], ['brun', 'b'], ['lysegroen', 'w'], ['moerkegroen', 'k'], ['lyselilla', 'w'], ['lysegroen', 'b'], ['lyselilla', 'r'], ['fersken', 'y'], ['moerkegroen', 'y']], [id, d] = O[+nyt('farver.mgl' + O.length, O.map((_, i) => String(i)))], m = MAAL[id], hel = af(m.d), base = plus(hel, { [d]: -1 }), a = farve(base);
    await this.nyKunde(); await this.wait(0.4); this.grund = base; this.fyldGrund(); this.visBoble((g) => { g.save(); g.translate(-62, -44); K.klat(g, a, 25, 1); g.restore(); g.fillStyle = '#5a4a8a'; g.font = '700 48px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+', -14, -43); fill(g, circle(40, -44, 28), '#efeaf8'); g.setLineDash([8, 6]); line(g, '#a99fc9', 4, (q) => q.arc(40, -44, 27, 0, TAU)); g.setLineDash([]); g.fillStyle = PAL.pink; g.fillText('?', 40, -42); line(g, '#a99fc9', 6, (q) => { q.moveTo(-70, 4); q.lineTo(-44, 32); q.moveTo(-46, 14); q.lineTo(-42, 34); q.lineTo(-62, 32); }); g.save(); g.translate(28, 38); g.scale(0.72, 0.72); K.motiv(g, m.motiv, farve(hel), 1.2); g.restore(); }); void this.spoerg('', 'farver.mangler'); await this.stilFlasker(l < 6 ? ['r', 'y', 'b'] : DELE); this.maaHaelde = true;
    await new Promise<void>((ok) => {
      this.landet = async (e) => { this.maaHaelde = false; this.optaget = true; await this.wait(1.15); if (e === d) { ok(); return; } this.wrong('farver.manglernej'); this.boelge = 1; await this.wait(0.9); this.fyldGrund(); this.maaHaelde = true; this.optaget = false; };
      this.vink(() => { const f = this.flaske(d), w = this.fl.find((q) => q.d !== d)!; return f && this.maaHaelde ? { tap: (f as { tap: Pt }).tap, wrong: { tap: w.n } } : null; });
    }); this.slut(); await this.wait(0.2); await this.drikker(farve(hel), true);
  }
  /** Opskriften forsvinder. Den kan ses igen med et tryk på boblen. */
  private async husk(l: number) {
    const O: Partial<Blanding>[] = l < 6 ? [{ r: 1, y: 1 }, { y: 1, b: 1, w: 1 }, { r: 1, b: 1, w: 1 }, { b: 1, k: 1, w: 1 }, { r: 1, y: 1, w: 1 }] : l < 7 ? [{ y: 2, b: 1 }, { r: 2, b: 1 }, { b: 2, y: 1 }, { r: 2, w: 1 }, { b: 2, k: 1 }] : [{ y: 2, b: 1, w: 1 }, { r: 2, b: 1, w: 1 }, { b: 2, r: 1, k: 1 }, { b: 2, y: 1, w: 2 }, { r: 2, y: 1, w: 2 }], b = af(O[+nyt('farver.husk' + (l < 6 ? 1 : l < 7 ? 2 : 3), O.map((_, i) => String(i)))]), alle = shuffle(DELE.flatMap((d) => Array<Del>(b[d]).fill(d))); let nr = -1, klar = false;
    await this.nyKunde(); await this.wait(0.5); this.visBoble((g) => { if (nr >= 0 && nr < alle.length) { g.save(); g.scale(1.9, 1.9); K.brik(g, alle[nr], 0, 0, 28); g.restore(); } else { g.fillStyle = PAL.purple; g.font = '700 108px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 6); alle.forEach((_, i) => fill(g, circle((i - (alle.length - 1) / 2) * 24, 72, 7), '#cfc4ea')); } }); await this.spoerg('', 'farver.husk');
    const film = async () => { this.maaHaelde = false; this.optaget = true; for (nr = 0; nr < alle.length; nr++) { sfx.count(nr + 1); this.bob.poke(9); await this.wait(l < 7 ? 1.05 : 0.9); } nr = -1; sfx.pop(); this.maaHaelde = klar; this.optaget = !klar; }; await film(); klar = true; void this.spoerg('', 'farver.husknu'); const p = this.bestilling(b, { ds: DELE }); await this.wait(0.1); this.paaBoble = () => { if (nr < 0 && this.maaHaelde && !this.sl.suger) void film(); }; await p;
  }
  /** Kålormen har et mønster af farver, og ét led er blankt. Højere oppe glider farverne over i hinanden. */
  private async larve(l: number) {
    const D = (d: Partial<Blanding>) => af(d), X: Record<string, Partial<Blanding>> = { r: { r: 1 }, y: { y: 1 }, b: { b: 1 }, o: { r: 1, y: 1 }, g: { y: 1, b: 1 }, p: { r: 1, b: 1 }, l: { r: 1, w: 1 }, h: { b: 1, w: 1 } };
    let led: Blanding[], hul: number; if (l < 6) { const m = pick(l < 5 ? ['yg', 'bo', 'rg', 'yp'] : ['ybg', 'rpy', 'oob', 'ggr', 'lbb']), n = l < 5 ? 6 : 6; led = Array.from({ length: n }, (_, i) => D(X[m[i % m.length]])); hul = pick(led.map((_, i) => i).filter((i) => i >= 2 && antal(led[i]) > 1)); }
    else { const O: Partial<Blanding>[][] = l < 7 ? [[{ y: 1 }, { y: 2, b: 1 }, { y: 1, b: 1 }, { y: 1, b: 2 }, { b: 1 }], [{ r: 1 }, { r: 2, b: 1 }, { r: 1, b: 1 }, { r: 1, b: 2 }, { b: 1 }], [{ r: 1 }, { r: 2, y: 1 }, { r: 1, y: 1 }, { r: 1, y: 2 }, { y: 1 }]] : [[{ b: 2, k: 1 }, { b: 2 }, { b: 2, w: 1 }, { b: 2, w: 3 }], [{ r: 2, k: 1 }, { r: 2 }, { r: 2, w: 1 }, { r: 2, w: 3 }], [{ y: 1 }, { y: 2, b: 1 }, { y: 1, b: 1 }, { y: 1, b: 2 }, { b: 1 }], [{ r: 1 }, { r: 2, b: 1 }, { r: 1, b: 1 }, { r: 1, b: 2 }, { b: 1 }]]; const r = pick(O); led = (this.slump(0.5) ? [...r].reverse() : r).map(D); hul = l < 7 ? 2 : pick(r.length > 4 ? [1, 3] : [1, 2]); }
    const m = led[hul], st = { x: this.w + 320, glad: 0 }, d = 56, s = Math.min(1, (this.w - 40 - (this.px + 150)) / (led.length * d + 90)), hj = this.w - 30 - ((led.length * d) / 2 + 40) * s; let sat = false; if (this.ku.x < this.w) void this.tween(this.ku, { x: this.w + 200 }, 0.4, ease.in);
    const n = this.add((g) => K.larve(g, led.map((q, i) => (i === hul && !sat ? null : farve(q))), { t: this.t, glad: st.glad > 0 ? 1 : 0 }, d), { x: st.x, y: this.jordY, z: 8.5, scale: s, hitW: led.length * d + 70, hitH: 130, hitY: -50, tag: 'larve' }); this.loes.push(n); n.onDown = () => { st.glad = 0.8; sfx.squeak(); }; n.update = (dt) => { st.glad -= dt; this.KT.x = n.x + ((hul + 1 - led.length / 2) * d + 10) * s; this.KT.y = this.jordY - 44 * s; }; void this.tween(n, { x: hj }, 0.9, ease.out); sfx.squeak(); this.KT.node = n; void this.spoerg('', l < 6 ? 'farver.larve' : 'farver.larve2');
    this.ku.v = 0; this.sagt = ''; this.glimmer = false; await this.stilFlasker(l < 5 ? ['r', 'y', 'b'] : DELE); this.ret = (b) => antal(b) > 0 && afstand(rgb(b), rgb(m)) < 0.036; this.fejl = () => this.forklar(m); this.maaHaelde = true; await new Promise<void>((ok) => { this.aflever = ok; this.vink(() => this.vejen(m)); }); const c = this.nu(); this.slut(); this.kolbeVist = false; this.KT.node = this.kn; if (!this.lavet.includes(c)) this.lavet.push(c); this.kolbe.z = 30; await this.tween(this.kolbe, { x: this.KT.x, y: this.jordY - 110, rot: 2.2, scale: 0.7 }, 0.25, ease.out); sfx.splash(); sat = true; this.right(this.KT.x, this.jordY - 50, c); await this.tween(this.kolbe, { scale: 0 }, 0.2); Object.assign(this.kolbe, { x: this.px + 196, y: this.py - 30, rot: 0, z: 16 });
    // Så forpupper den sig og flyver af sted som sommerfugl
    st.glad = 3; for (let i = 0; i < led.length; i++) { sfx.count(1 + (i % 5)); n.poke(5); await this.wait(0.13); } void this.cheer(); await this.wait(0.4); await this.tween(n, { scale: 0 }, 0.3, ease.in); sfx.magic(); fx.sparkle(n.x, this.jordY - 60, c, 26, 380); const F = led.map((q) => farve(q)), v = this.add((g) => sommerfugl(g, this.t, F), { x: n.x, y: this.jordY - 90, z: 8.6, scale: 0 }); await this.tween(v, { scale: 1.2 }, 0.4, ease.back); sfx.giggle(); await this.tween(v, { x: this.px + 60, y: 210 }, 1, ease.inOut); await this.tween(v, { x: this.w + 160, y: 60 }, 0.8, ease.in); v.dead = true;
  }
  /** Et højt glas, hvor farverne ligger i lag. Den nederste skal i først. */
  private async lag(l: number) {
    const ds: Del[] = l < 2 ? ['r', 'y', 'b'] : l < 4 ? ['r', 'y', 'b', 'w'] : DELE, n = l < 2 ? 2 : l < 4 ? 3 : l < 5 ? 4 : 5, m: Del[] = []; while (m.length < n) { const d = pick(ds); if (d !== m.at(-1) && (n > 3 || !m.includes(d))) m.push(d); } const F = m.map((d) => K.DELF[d]), i: Del[] = [], st = { op: 0 }, H = 196, hoej = (H - 26) / n;
    const n1 = this.add((g) => { g.scale(1.12, 1.12); const lag = i.map((d) => K.DELF[d]); K.lagglas(g, lag, n); if (this.maaHaelde && i.length < n) { g.setLineDash([9, 8]); line(g, 'rgba(107,97,132,.55)', 4, (q) => { q.moveTo(-52, -6 - (i.length + 1) * hoej); q.lineTo(52, -6 - (i.length + 1) * hoej); }); g.setLineDash([]); } }, { x: this.px, y: this.py + 30, z: 10, scale: 0, hitW: 160, hitH: 200, hitY: -100 }); this.loes.push(n1); void this.tween(n1, { scale: 1 }, 0.35, ease.back); n1.onDown = () => { sfx.ding(); n1.poke(7); };
    await this.nyKunde(); await this.wait(0.5); this.visBoble((g) => { g.save(); g.translate(0, 74); g.scale(0.76, 0.76); K.lagglas(g, F, n, 190, 66); g.restore(); }); void this.spoerg('', 'farver.lag'); await this.stilFlasker(ds); this.glas = { y: () => this.py + 30 - (10 + i.length * hoej) * 1.12 }; this.maaHaelde = true;
    await new Promise<void>((ok) => {
      this.landet = (d) => { const y = this.glas!.y(); for (let k = 0; k < 7; k++) fx.emit({ x: this.px + rand(30, -30), y, vx: rand(120, -120), vy: rand(-90, -260), g: 900, life: 0.6, size: rand(11, 5), color: K.DELF[d] }); if (d !== m[i.length]) { sfx.splash(); n1.poke(-10); this.wrong('farver.lagnej'); return; } i.push(d); sfx.count(i.length); sfx.gulp(); n1.poke(5); if (i.length === n) { this.maaHaelde = false; this.optaget = true; ok(); } };
      this.vink(() => { const f = this.maaHaelde && this.flaske(m[i.length]), w = this.fl.find((q) => q.d !== m[i.length])!; return f ? { tap: (f as { tap: Pt }).tap, wrong: { tap: w.n } } : null; });
    });
    // Kunden drikker lagene ét for ét gennem et langt sugerør
    this.right(this.px, this.py - 120); void st; await this.wait(0.5); const X = this.ku.x - 50, Y = this.kn.y - 96, r = this.add((g) => { line(g, '#e2557f', 13, (q) => { q.moveTo(this.px + 10, this.py + 10); q.lineTo(this.px + 60, this.py - 230); q.quadraticCurveTo(this.px + 90, this.py - 270, X, Y); }); line(g, '#ffb0cb', 6, (q) => { q.moveTo(this.px + 10, this.py + 10); q.lineTo(this.px + 60, this.py - 230); q.quadraticCurveTo(this.px + 90, this.py - 270, X, Y); }); }, { z: 9.9 }); this.loes.push(r); while (i.length) { sfx.gulp(); this.ku.gab = 0.3; await this.wait(0.2); i.pop(); } sfx.burp(); r.dead = true; await this.drikker(pick(F.filter((c) => c !== K.DELF.w)), false);
  }
  private async find(l: number) {
    const n = l < 3 ? 4 : l < 5 ? 6 : l < 7 ? 8 : 9, k = [0, 0.34, 0.34, 0.3, 0.26, 0.21, 0.17, 0.13, 0.1][l], c = pick(['#3aac50', '#3f8fe6', '#e8584e', '#8f5cc8', '#f08a2e']), ned = this.slump(0.5), anden = ned ? dark(c, k * 1.05) : light(c, k), ret = Math.floor(rand(n)), R = n < 5 ? 2 : n < 7 ? 3 : n < 9 ? 4 : 5, a = 226, b = this.w - 20, D = (b - a) / R, s = Math.min(1, D / 232), ns: Node[] = []; let glad = -1; if (this.ku.x < this.w) void this.tween(this.ku, { x: this.w + 200 }, 0.4, ease.in);
    // To grene foran et lyst tæppe, så tårnets ting ikke forstyrrer øjet
    const T = Math.min(this.h - 250 - 176 * s, this.h - 390), bag = this.add((g) => sprite(g, 'farver-tæppe' + R + (n > R), b - a + 24, this.h - T + 20, (q) => { q.translate(-(a + b) / 2, -(T + this.h) / 2); clay(q, box(a - 8, T, b - a + 16, this.h - T - 10, 34), '#eaf6e2', T, this.h - 10, 8); for (const y of [this.h - 246, this.h - 40]) { line(q, '#a9714b', 13, (p) => { p.moveTo(a + 12, y + 4); p.quadraticCurveTo((a + b) / 2, y - 6, b - 12, y + 4); }); for (let x = a + 40; x < b - 20; x += 97) fill(q, oval(x, y + 14, 17, 8, 0.5), x % 2 < 1 ? '#7cc86f' : '#5cb865'); } }), { x: (a + b) / 2, y: this.h + (this.h - T), z: 11.9 }); this.loes.push(bag); void this.tween(bag, { y: (T + this.h) / 2 }, 0.45, ease.out);
    void this.spoerg('', 'farver.find'); let faerdig: () => void = () => {}; const f = new Promise<void>((ok) => { faerdig = ok; });
    for (let i = 0; i < n; i++) { const raek = Math.floor(i / R), iRk = raek ? n - R : R, q = this.add((g) => K.kamaeleon(g, i === ret && glad < 0 ? anden : c, { t: this.t, seed: i * 1.3, glad: glad === i || glad === 99 ? 1 : 0, tunge: 0 }), { x: a + D * ((i % R) + 0.5 + (R - iRk) / 2), y: this.h - 250 + raek * 206 - (n < 5 ? 0 : 0), z: 12 + raek + i * 0.01, scale: 0, hitW: Math.min(200, D / s - 6), hitH: 168 / Math.max(0.8, s), hitY: -64, tag: 'kam:' + i }); ns.push(q); this.loes.push(q); void this.tween(q, { scale: s }, 0.35, ease.back, i * 0.06); q.onDown = () => { if (this.optaget) { sfx.giggle(); return; } if (i === ret) { this.slut(); faerdig(); return; } this.wrong('farver.findnej'); glad = i; void this.wait(0.7).then(() => { if (glad === i) glad = -1; }); }; }
    this.vink(() => { const q = ns[ret], w = ns[(ret + 1) % n]; return q.scale > s * 0.95 ? { tap: { x: q.x, y: q.y - 60 * s }, wrong: { tap: { x: w.x, y: w.y - 60 * s } } } : null; }); await f; this.right(ns[ret].x, ns[ret].y - 70); if (!this.lavet.includes(c)) this.lavet.push(c); await this.wait(0.3); glad = 99;
    // Hele flokken skifter farve i en bølge
    for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { ns[i].poke(9); sfx.count(1 + (i % 5)); await this.wait(0.07); } await this.cheer();
  }
  /** Fra lys til mørk eller omvendt: de hopper op på hylden én for én. */
  private async trappe(l: number) {
    const n = l < 6 ? 4 : l < 8 ? 5 : 6, om = l >= 7 && this.slump(0.6), base = pick<Partial<Blanding>>([{ r: 4 }, { b: 4 }, { y: 2, b: 2 }, { r: 2, b: 2 }, { r: 2, y: 2 }]), T: Partial<Blanding>[] = [{ w: 7 }, { w: 3 }, { w: 1 }, {}, { k: 1.4 }, { k: 4 }], v = (n === 4 ? [0, 1, 3, 5] : n === 5 ? [0, 1, 2, 3, 5] : [0, 1, 2, 3, 4, 5]).map((i) => farve(plus(af(base), T[i]))), maal = om ? [...v].reverse() : v, r = shuffle(v), a = 232, b = this.w - 26, D = (b - a) / n, X = (i: number) => this.w * 0.5 + (i - (n - 1) / 2) * Math.min(104, (this.w - 330) / n), Y = this.py - 40; let nr = 0; const oppe = new Set<Node>(); if (this.ku.x < this.w) void this.tween(this.ku, { x: this.w + 200 }, 0.4, ease.in);
    const st = this.add((g) => { const W = Math.min(104, (this.w - 330) / n); for (let i = 0; i < n; i++) { const h = 24 + i * 20; clay(g, box((i - n / 2) * W, 62 - h, W - 4, h + 8, 8), light('#a9714b', 0.25), 62 - h, 70, 4); } }, { x: this.w * 0.5, y: Y, z: 9, scale: 0 }); this.loes.push(st); void this.tween(st, { scale: 1 }, 0.35, ease.back); void this.spoerg('', om ? 'farver.trappemoerk' : 'farver.trappelys'); let ok: () => void = () => {}; const f = new Promise<void>((q) => { ok = q; });
    const ns = r.map((c, i) => { const q = this.add((g) => K.kolbe(g, c, this.t + i), { x: a + D * (i + 0.5), y: this.h - 88, z: 25 + i, scale: 0, hitW: Math.min(130, D), hitH: 150, tag: 'farve' }); this.loes.push(q); void this.tween(q, { scale: 0.95 }, 0.35, ease.back, i * 0.06); q.onDown = () => { if (this.optaget || oppe.has(q)) { sfx.tick(); return; } if (c !== maal[nr]) { q.poke(-8); this.wrong(om ? 'farver.trappenej2' : 'farver.trappenej'); return; } const k = nr++; oppe.add(q); sfx.boing(); this.right(X(k), Y - 60 - k * 20, c, k); if (nr === n) this.optaget = true; void this.tween(q, { x: X(k), y: Y - 100 - k * 20 }, 0.22, ease.out).then(() => this.tween(q, { y: Y + 4 - k * 20, scale: 0.8 }, 0.2, ease.in)).then(() => { sfx.snap(); if (nr === n && k === n - 1) ok(); }); }; return q; });
    this.vink(() => { const q = ns[r.indexOf(maal[nr])], w = ns.find((z) => !oppe.has(z) && z !== q); return q && q.scale > 0.9 && !oppe.has(q) ? { tap: q, ...(w && { wrong: { tap: w } }) } : null; }); await f; this.slut(); await this.wait(0.3); for (let i = 0; i < n; i++) { const q = ns[r.indexOf(maal[i])]; sfx.count(Math.min(5, i + 1)); void this.tween(q, { y: q.y - 34 }, 0.12, ease.out).then(() => this.tween(q, { y: q.y + 34 }, 0.2, ease.bounce)); await this.wait(0.12); } await this.cheer();
  }
  /** Låget på! Hvad bliver det til? Eller omvendt: hvad er farven lavet af? */
  private async gaet(l: number) {
    const P: [Partial<Blanding>, Del[]][] = l < 4 ? [[{ r: 1, y: 1 }, ['r', 'y']], [{ y: 1, b: 1 }, ['y', 'b']], [{ r: 1, b: 1 }, ['r', 'b']]] : [[{ r: 1, y: 1 }, ['r', 'y']], [{ y: 1, b: 1 }, ['y', 'b']], [{ r: 1, b: 1 }, ['r', 'b']], [{ r: 1, w: 1 }, ['r', 'w']], [{ b: 1, w: 1 }, ['b', 'w']], [{ r: 1, k: 1 }, ['r', 'k']], [{ b: 1, k: 1 }, ['b', 'k']], [{ w: 1, k: 1 }, ['w', 'k']], ...(l >= 6 ? [[{ r: 1, y: 1, b: 1 }, ['r', 'y', 'b']], [{ y: 1, b: 1, w: 1 }, ['y', 'b', 'w']], [{ y: 1, b: 1, k: 1 }, ['y', 'b', 'k']], [{ r: 1, b: 1, w: 1 }, ['r', 'b', 'w']]] as [Partial<Blanding>, Del[]][] : [])], bag = l >= 5 && this.slump(0.5), i0 = +nyt('farver.gaet' + P.length, P.map((_, i) => String(i))), [b0, ds] = P[i0], b = af(b0), c = farve(b);
    // De forkerte svar ligner: de deler en farve med det rigtige, så hun må tænke over begge flasker
    const N = l < 4 ? 3 : 4, andre = shuffle(P.filter((_, i) => i !== i0)).sort((p, q) => q[1].filter((d) => ds.includes(d)).length - p[1].filter((d) => ds.includes(d)).length), valg = shuffle([P[i0], ...(l < 4 ? P.filter((_, i) => i !== i0) : andre.slice(0, N - 1))]); if (this.ku.x < this.w) void this.tween(this.ku, { x: this.w + 200 }, 0.4, ease.in);
    this.glimmer = false;
    if (bag) { this.skjul = 'brikker'; this.grund = b; await this.wait(0.3); this.fyldGrund(); void this.spoerg('', 'farver.gaetbag'); await this.wait(0.4); }
    else { this.skjul = 'farve'; void this.spoerg('', 'farver.gaet'); await this.stilFlasker(ds); for (const f of this.fl) f.n.enabled = false; await this.wait(0.7); this.maaHaelde = true; for (const f of this.fl) { await this.enGang(f, true); await this.wait(0.5); } this.maaHaelde = false; void this.tween(this.laag, { v: 1 }, 0.25, ease.bounce); sfx.snap(); this.taarn.tryl(); this.fl.forEach((f, i) => { f.n.z = 12; void this.tween(f.n, { x: this.px + 196 + i * 68, y: this.py - 12, scale: 0.62 }, 0.4, ease.inOut); }); await this.wait(0.35); }
    let ok: () => void = () => {}; const f = new Promise<void>((q) => { ok = q; }), a = 232, e = this.w - 26, D = Math.min(210, (e - a) / N), ns = valg.map((p, i) => { const pc = farve(af(p[0])), q = this.add((g) => { if (!bag) { K.kolbe(g, pc, this.t + i); return; } sprite(g, 'farver-svar', 200, 140, (o) => { shadow(o, 0, 54, 80, 0.2); clay(o, box(-80, -52, 160, 104, 22), '#fffaf0', -52, 52, 5); }); p[1].forEach((d, j) => K.brik(g, d, (j - (p[1].length - 1) / 2) * (p[1].length > 2 ? 48 : 64), 0, p[1].length > 2 ? 22 : 27)); }, { x: (a + e) / 2 + (i - (N - 1) / 2) * D, y: this.h - 88, z: 25 + i, scale: 0, hitW: Math.min(170, D - 4), hitH: 146, tag: 'svar' }); this.loes.push(q); void this.tween(q, { scale: bag ? Math.min(1, (D - 10) / 165) : 1 }, 0.35, ease.back, i * 0.07); q.onDown = () => { if (this.optaget) return; if (p === P[i0]) { this.slut(); ok(); this.right(q.x, q.y - 20, pc); return; } this.wrong(bag ? 'farver.gaetbagnej' : 'farver.gaetnej'); q.enabled = false; void this.tween(q, { alpha: 0.35 }, 0.3); }; return q; });
    this.vink(() => { const q = ns[valg.indexOf(P[i0])], w = ns.find((z) => z !== q && z.enabled); return q.scale > 0.7 ? { tap: q, ...(w && { wrong: { tap: w } }) } : null; }); await f; this.skjul = ''; void this.tween(this.laag, { v: 0 }, 0.4, ease.out); sfx.pop(); this.boelge = 1; if (!this.lavet.includes(c)) this.lavet.push(c); fx.sparkle(this.px, this.py - 190, c, 30, 460); L.flok(this, this.px, this.py - 190, pick(['sommerfugl', 'boble', 'fugl'] as const), 5, 60); this.taarn.glad(2); await this.wait(0.5); const k = kendt(b); if (k) await this.after(say(k.navn)); await this.cheer();
  }
  /** Hvad gryden ikke røber: farven (tåge) eller hvad der er hældt i. */ private skjul: '' | 'farve' | 'brikker' = ''; private slump(p: number) { return Math.random() < p; }

  // ---- Til sidst: mal med dine egne farver ----
  gaaVidere(f: () => BotMove | null) { this.taler = ''; this.vink(f, () => { const m = f(); return m && 'tap' in m ? { from: m.tap } : null; }); }
  async party() { this.slut(); this.visBoble(null); if (this.ku.x < this.w) void this.tween(this.ku, { x: this.w + 200 }, 0.4, ease.in); const F = [...this.lavet.slice(-5)]; for (const c of shuffle(['#ff6258', '#ffcb3a', '#3f9cf0', '#4fbf63', '#ff8fba', '#9b6bdf'])) if (F.length < 5) F.push(c); void this.tween(this.bord, { y: this.h - 66 }, 0.3); await mal(this, proev('billede') ?? frisk('farver.billede', Object.keys(BILLEDER).filter((k) => k !== 'slot' || har('farver.slot'))), F); this.slut(); return super.party(); }
}
/** Glimmerdåsen (en gave). */
export const drys = (g: G) => sprite(g, 'farver-glimmer', 110, 150, (q) => { shadow(q, 0, 52, 36, 0.2); clay(q, box(-32, -30, 64, 82, 14), '#ffb0d0', -30, 52, 5); clay(q, box(-34, -48, 68, 22, 9), '#fffaf0', -48, -26, 3); for (const x of [-16, 0, 16]) fill(q, circle(x, -40, 3.5), '#b8aed6'); for (const [x, y, r] of [[0, 12, 17], [-19, -10, 7], [19, 36, 7]]) { q.save(); q.translate(x, y); starPath(q, r); q.fillStyle = '#fff3a8'; q.fill(); q.restore(); } });
/** Muddermonstret, der gemmer sig i alle fem farver på én gang. */
export function mudder(g: G, t: number) { const c = '#8a6048', b = Math.sin(t * 5) * 4; clay(g, path((p) => { p.moveTo(-78, 10); p.bezierCurveTo(-88, -60 + b, -58, -118, 0, -120 + b); p.bezierCurveTo(58, -118, 88, -60 - b, 78, 10); p.closePath(); }), c, -120, 10, 8); for (const [x, y, k] of [[-46, -96, '#f0423a'], [44, -92, '#2c7ce8'], [-58, -44, '#ffd22e'], [56, -46, '#fefbf6'], [2, -112, '#3aac50']] as const) fill(g, circle(x, y + b * 0.5, 9), k); eyes(g, 0, -72, 46, 12, { happy: Math.sin(t * 2.4) > 0.6 }, true); mouth(g, 0, -44, 36, 0.6 + Math.sin(t * 6) * 0.3); for (const s of [-1, 1]) { g.save(); g.translate(s * 74, -40); g.rotate(s * (0.9 + Math.sin(t * 8) * 0.35)); clay(g, oval(0, -22, 13, 30), c, -52, 8, 4); g.restore(); } }
/** Sommerfuglen får kålormens egne farver på vingerne. */
function sommerfugl(g: G, t: number, F: string[]) { const f = 0.35 + Math.abs(Math.sin(t * 9)) * 0.65; for (const s of [-1, 1]) { g.save(); g.scale(s * f, 1); clay(g, path((p) => { p.moveTo(4, 0); p.bezierCurveTo(20, -76, 100, -84, 92, -26); p.bezierCurveTo(88, 2, 40, 10, 4, 4); }), F[0], -78, 8, 5); clay(g, path((p) => { p.moveTo(4, 4); p.bezierCurveTo(40, 6, 78, 20, 66, 50); p.bezierCurveTo(50, 78, 12, 50, 4, 8); }), F[1 % F.length], 4, 68, 4); fill(g, circle(62, -40, 15), F[2 % F.length]); fill(g, circle(38, -20, 8), F[3 % F.length]); fill(g, circle(44, 38, 9), F[4 % F.length]); g.restore(); } clay(g, oval(0, 0, 9, 38), '#6b5a4a', -38, 38, 3); for (const s of [-1, 1]) line(g, '#6b5a4a', 4, (q) => { q.moveTo(0, -34); q.quadraticCurveTo(s * 8, -56, s * 20, -60); }); eyes(g, 0, -26, 11, 3.4, { happy: true }); }
