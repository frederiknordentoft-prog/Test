import type { G, Node } from '../engine/scene';
import type { BotMove } from '../scenes/game';
import { fx } from '../engine/particles';
import { bell, sfx, tone, type Line } from '../engine/audio';
import { TAU, clamp, dark, ease, lerp, light, pick, rand, sample, seeded, shuffle } from '../engine/util';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, poly, shadow } from '../art/kit';
import { icon } from '../art/icons';
import type { DyrId } from '../art/dyr';
import { Liv, dyret, flok, liv } from '../liv';
import { har } from '../gaver';
import { fund } from '../hemmeligheder';
import type { Last, Tog } from '../games/tog';
import { LAND, tegnLand, type LandId } from './land';
import { BEBOERE, komet } from './ting';
import { GAESTER } from './opgaver';
import { roeg } from './stamme';
import { LOK, aabning, bjerg, diskovogn, gaestevogn, lokomotiv, still } from './tegn';

/**
 * Køreturen. Toget står næsten stille på skærmen, og verden ruller forbi. Hun holder for fart, trækker i snoren og trykker på alt langs banen.
 * Slipper hun, triller toget roligt videre af sig selv: man kan hverken tabe eller sidde fast.
 */
interface Bil { b: number; bag: number; y: number; vy: number; rot: number; luft: boolean; tegn: Last['tegn'] }
interface Oeje { x: number; y: number; k: DyrId; lys: number; fundet: boolean; n: Node }
const K = 0.64, G0 = 1500, ROLIG = 215, FULD = 520;
/** Fem små melodier til den nye fløjte. */
const MELODI = [[0, 4, 7, 12], [7, 4, 7, 0, 7], [0, 0, 7, 7, 12], [12, 9, 5, 9, 12], [4, 5, 7, 5, 4, 0]];

export class Tur {
  private X = 0; private v = 0; private a = 0; private kant: number; private T: number; private lx: number; private lang = 0;
  private bakker: { x: number; b: number; h: number }[] = []; private tunneler: [number, number][] = []; private broer: [number, number][] = []; private haendelser: { x: number; f: () => void }[] = [];
  private biler: Bil[] = []; private ting: { n: Node; k: number }[] = []; private oejne: Oeje[] = []; private balloner: { x: number; y: number; c: string; vaek: boolean }[] = [];
  private stop: number | null = null; private lok!: Node; private speeder!: Node; private snor!: Node; private traek = { v: 0 }; private noder: Node[] = [];
  private ombord: { k: DyrId; hop: number }[] = []; private pust = 0; private roegNr = 0; private inde = 0; private dyt3 = 0; private paaSporet: { n: Node; vaek: boolean } | null = null; private rum = false; private glad = 0; private slut: (() => void) | null = null; private mel = 0; private feltNr = 0; private stille = 0; private delfin = false; private perroner: number[] = [];
  constructor(private s: Tog, private lande: LandId[]) { this.T = Math.round(s.h * 0.72); this.lx = s.w * 0.6; this.kant = s.w; this.byg(); }

  // ---- Banen ----
  private byg() {
    if (this.lande.length < 2) this.lande.push('skov'); const L = this.lande, tredje = (Object.keys(LAND) as LandId[]).filter((k) => k !== 'rum' && k !== 'vand' && !L.includes(k)); L.push(har('tog.vand') && !L.includes('vand') && Math.random() < 0.6 ? 'vand' : pick(tredje));
    let x = 700; const led = (navne: string[]) => { for (const n of navne) x = this.led(n, x); };
    led(['bakke', 'station']); this.tunnel(x, 0); x += 1950; led(shuffle(['sporet', 'bro', 'bakke'])); this.tunnel(x, 1); x += 1950; led(shuffle(['station', 'stor']).concat(Math.random() < 0.5 ? ['bakke'] : [])); this.lang = x + 500;
  }
  private led(n: string, x: number) {
    if (n === 'bakke' || n === 'stor') { const m = n === 'stor' ? 3 : 2, H = n === 'stor' ? 150 : 100; this.haendelser.push({ x: x - 420, f: () => this.sig('tog.tur.bakke') }); for (let i = 0; i < m; i++) { const b = { x: x + i * 520, b: 470, h: H * (1 - i * 0.12) }; this.bakker.push(b); for (let j = 0; j < 3; j++) this.balloner.push({ x: b.x + 330 + j * 62, y: -b.h - 190 - Math.sin((j / 2) * Math.PI) * 34, c: [PAL.red, PAL.yellow, PAL.blue, PAL.green, PAL.pink, PAL.purple][(i * 3 + j) % 6], vaek: false }); } return x + m * 520 + 300; }
    if (n === 'bro') { this.broer.push([x, x + 1000]); this.haendelser.push({ x: x - 300, f: () => this.sig('tog.tur.bro') }); return x + 1350; }
    if (n === 'station') { this.perroner.push(x); this.haendelser.push({ x: x - 850, f: () => this.station(x) }); return x + 700; }
    this.perroner.push(x); this.haendelser.push({ x: x - 800, f: () => this.sporet(x) }); return x + 700;
  }
  private tunnel(x: number, nr: number) {
    const a = x, b = x + 1250; this.tunneler.push([a, b]); const s = this.s; this.haendelser.push({ x: a - 240, f: () => this.sig('tog.tur.tunnel') });
    this.haendelser.push({ x: a + 420, f: () => { this.dyt3 = 0; const D = sample(['spoegelse', 'sneugle', 'rumvaesen', 'raev', 'drage', 'superkat', 'froe'] as DyrId[], 4); this.oejne = D.map((k, i) => { const o: Oeje = { x: a + 420 + i * 235 + this.kant * 0.1, y: this.T - 250 - (i % 2) * 130, k, lys: 0, fundet: false, n: null! }; o.n = s.add(() => {}, { x: -999, y: o.y, z: 20, hitW: 150, hitH: 150, bag: true, tag: 'oejne' }); o.n.onDown = () => { if (this.inde < 0.4) return; o.lys = 2.2; const ny = !o.fundet; o.fundet = true; sfx.giggle(); if (k === 'sneugle') sfx.hoot(); fx.sparkle(o.n.x, o.n.y, '#fff3b0', 8, 180); if (ny && this.oejne.every((q) => q.fundet)) void s.wait(0.7).then(() => this.spoegelsestog()); }; return o; }); } });
    // Midt i mørket skifter landet. Tre fløjt derinde åbner vejen til rummet
    this.haendelser.push({ x: a + 900, f: () => { if (this.dyt3 >= 3 || Math.random() < 0.05) this.lande[nr + 1] = 'rum'; this.feltNr = nr + 1; for (const t of this.ting) t.n.dead = true; this.ting = []; if (this.land === 'rum') this.rum = true; } });
    this.haendelser.push({ x: b + 200, f: () => { if (this.land === 'rum') { this.sig('tog.tur.rum'); sfx.magic(); komet(s); fund(s, 'tog.rum', s.w / 2, 200); } } });
  }
  private get land() { return this.lande[this.feltNr]; }
  /** Banens højde over det flade i verdenspunktet x (negativ er opad). Bakken stiger blødt og falder brat, så man letter. */
  private hoejde(x: number) { let y = 0; for (const b of this.bakker) { const u = (x - b.x) / b.b; if (u <= 0 || u >= 1) continue; const f = u < 0.68 ? u / 0.68 : (1 - u) / 0.32; y -= b.h * f * f * (3 - 2 * f); } return y; }
  private sx(x: number) { return x - this.X + this.lx; }
  private sig(...l: Line[]) { void this.s.sig(...l); }
  private paaBro(x: number) { return this.broer.some(([a, b]) => x > a && x < b); }
  private iTunnel(x: number, luft = 0) { return this.tunneler.some(([a, b]) => x > a - luft && x < b + luft); }

  // ---- Af sted ----
  async koer(): Promise<void> {
    const s = this.s, ag = s.agnesNode; s.hint = null; await s.tween(ag, { x: s.w * 0.35, y: s.T + 40, scale: 0.4, alpha: 0 }, 0.6, ease.in); ag.enabled = false;
    // Toget: det, hun har læsset, plus en vogn til nye gæster og måske diskovognen. Højst fem vogne
    const last = s.last.length > 3 ? [0, 1, 2].map((i) => s.last[Math.floor((i * s.last.length) / 3)]) : s.last, gaester: Last = { b: 236, tegn: (g, a, t, glad) => gaestevogn(g, '#4fc2b4', a, (q) => this.ombord.slice(0, 3).forEach((o, i) => { q.save(); q.translate((i - 1) * 68, -90 - Math.abs(Math.sin(clamp(o.hop) * Math.PI)) * 60); q.scale(0.62, 0.62); dyret(q, 'tog.o' + o.k, o.k, { t: t + i, sit: true, happy: glad || o.hop > 0, open: glad ? 0.7 : 0 }, 0.5); q.restore(); }), { b: 236 }) };
    const disko: Last[] = har('tog.disko') && s.last.length ? [{ b: 196, tegn: (g, a, t) => diskovogn(g, a, t, (q) => { q.save(); q.translate(0, -90 - Math.abs(Math.sin(t * 7)) * 12); q.rotate(Math.sin(t * 7) * 0.12); q.scale(0.8, 0.8); dyret(q, 'tog.dj', 'robot', { t, happy: true, sit: true }, 0.5); q.restore(); }) }] : [];
    let bag = LOK / 2 + 8; for (const l of [gaester, ...last, ...disko]) { this.biler.push({ b: l.b, bag: (bag + l.b / 2 + 14) * K, y: 0, vy: 0, rot: 0, luft: false, tegn: l.tegn }); bag += l.b + 20; } this.biler.unshift({ b: LOK, bag: 0, y: 0, vy: 0, rot: 0, luft: false, tegn: () => {} });
    s.ryd(); this.opstil(); const L = this.lx; this.lx = -200; await s.tween(this as unknown as { lx: number }, { lx: L }, 1.5, ease.out); this.dyt(false); this.v = 40; this.sig('tog.tur'); void s.wait(9).then(() => { if (!this.slut) return; this.sig('tog.tur.snor'); });
    await new Promise<void>((ok) => { this.slut = ok; }); this.slut = null; this.rydOp();
  }
  private opstil() {
    const { s } = this, w = s.w, h = s.h, add = (n: Node) => { this.noder.push(n); return n; };
    add(s.add((g) => this.jorden(g), { z: 8 }));
    this.biler.forEach((b, i) => { const n = add(s.add((g) => { g.scale(K, K); if (i) b.tegn(g, this.a, s.t, this.glad > 0); else lokomotiv(g, { a: this.a, glad: this.glad > 0, t: s.t, agnes: s.agnes, drage: har('tog.dragelok'), ild: this.traek.v }); }, { z: 11 - i * 0.05, hitW: b.b * K, hitH: 150, hitY: -80, tag: i ? 'vogn' : 'lok' })); n.onTap = () => {}; n.onDown = () => { n.poke(5); if (i) { sfx.giggle(); this.glad = Math.max(this.glad, 0.8); fx.hearts(n.x, n.y - 120, 2); } }; if (!i) this.lok = n; });
    add(s.add((g) => this.bjerge(g), { z: 14 })); add(s.add((g) => this.forgrund(g), { z: 18 })); add(s.add((g) => this.foran(g), { z: 19.5 }));
    // Speederen og snoren
    const sp = (this.speeder = add(s.add((g) => { const ned = s.held(sp); still(g, 'speeder' + ned, 220, 220, (q) => { shadow(q, 0, 62, 80, 0.3); clay(q, circle(0, 0, 80), '#fffaf0', -80, 80, 6); clay(q, circle(0, ned ? 4 : -2, 65), ned ? '#3fae5a' : PAL.green, -65, 65, 8); for (const x of [-24, 10]) fill(q, path((p) => { p.moveTo(x - 8, -26); p.quadraticCurveTo(x - 8, -32, x - 2, -29); p.lineTo(x + 25, -4); p.quadraticCurveTo(x + 29, 0, x + 25, 4); p.lineTo(x - 2, 29); p.quadraticCurveTo(x - 8, 32, x - 8, 26); p.closePath(); }), '#fffaf0'); gloss(q, -26, -38, 16, 7); }, 110); }, { x: w - 112, y: h + 160, z: 40, hitW: 170, hitH: 170, tag: 'speeder' })));
    sp.onDown = () => { sfx.tap(); }; sp.onTap = () => {}; sp.update = () => { sp.scale = 1 + (s.held(sp) ? -0.05 : Math.sin(s.t * 3.4) * 0.03); }; void s.tween(sp, { y: h - 104 }, 0.8, ease.back, 0.8);
    const sn = (this.snor = add(s.add((g) => { const y = 118 + this.traek.v * 74; line(g, '#e7d3a8', 9, (q) => { q.moveTo(0, -20); q.quadraticCurveTo(Math.sin(s.t * 1.8) * 9, y * 0.5, 0, y); }); line(g, '#c2a36a', 3, (q) => { q.moveTo(-2, -20); q.quadraticCurveTo(Math.sin(s.t * 1.8) * 9 - 2, y * 0.5, -2, y); }); g.save(); g.translate(0, y); still(g, 'snor', 90, 110, (q) => { clay(q, circle(0, 0, 13), PAL.yellow, -13, 13, 2); clay(q, path((p) => { p.moveTo(-15, 8); p.quadraticCurveTo(-32, 62, -26, 66); p.quadraticCurveTo(0, 78, 26, 66); p.quadraticCurveTo(32, 62, 15, 8); p.closePath(); }), PAL.red, 8, 74, 4); for (const x of [-13, 0, 13]) line(q, 'rgba(255,255,255,.4)', 3, (c) => { c.moveTo(x * 0.5, 22); c.lineTo(x, 62); }); }, 84); g.restore(); }, { x: w - 112, y: -200, z: 40, hitW: 130, hitH: 230, hitY: 90, tag: 'snor' })));
    sn.onDown = () => this.dyt(); void s.tween(sn, { y: 0 }, 0.9, ease.back, 1);
  }
  private rydOp() { for (const n of this.noder) if (n !== this.lok) n.enabled = false; const ag = this.s.agnesNode; ag.x = this.lok.x - 30; ag.y = this.lok.y; ag.scale = 0.4; ag.alpha = 1; ag.enabled = true; void this.s.tween(this.speeder, { y: this.s.h + 200 }, 0.4, ease.in); void this.s.tween(this.snor, { y: -260 }, 0.4, ease.in); }

  // ---- Hændelser ----
  dyt(tael = true) {
    const { s } = this; void s.tween(this.traek, { v: 1 }, 0.1).then(() => s.tween(this.traek, { v: 0 }, 0.4, ease.elastic)); this.glad = Math.max(this.glad, 1.2); s.agnes.react('cheer', 1);
    if (har('tog.floejte')) { const m = MELODI[this.mel++ % 5]; m.forEach((k, i) => { tone(392 * 2 ** (k / 12), { type: 'triangle', dur: 0.2, vol: 0.2, at: i * 0.17 }); tone(588 * 2 ** (k / 12), { dur: 0.16, vol: 0.09, at: i * 0.17 }); }); } else sfx.toot(); if (har('tog.dragelok')) sfx.whoosh();
    for (let i = 0; i < 5; i++) roeg(this.lok.x + 78 * K, this.lok.y - 230 * K, 0, i, K); if (!tael) return;
    if (this.inde > 0.4) { this.dyt3++; for (const f of [392, 494, 587]) tone(f, { type: 'triangle', dur: 0.4, vol: 0.05, at: 0.75 }); for (const o of this.oejne) if (o.lys <= 0) o.lys = 0.5; if (this.dyt3 === 3) sfx.magic(); }
    // Alle langs banen svarer på et fløjt
    for (const t of this.ting) if (t.n instanceof Liv && t.n.x > 0 && t.n.x < s.w) { t.n.glad = 1; t.n.poke(7); }
    const p = this.paaSporet; if (p && !p.vaek) p.n.onDown?.();
  }
  /** To dyr venter på en lille perron og vil med. */
  private station(x: number) {
    const s = this.s, k = sample(GAESTER.filter((q) => !this.ombord.some((o) => o.k === q)), this.ombord.length ? 1 : 2); let ventet = 0, spurgt = false; this.stop = x - 290;
    const pl = this.med(s.add((g) => { g.translate(0, 44); still(g, 'lilleperron', 360, 260, (q) => { clay(q, box(-150, -46, 300, 60, 10), '#d9a873', -46, 14, 5); clay(q, box(-158, -56, 316, 18, 8), '#fff6e6', -56, -38, 3); for (const d of [-136, 136]) clay(q, box(d - 6, -190, 12, 140, 4), '#8d86a8', -190, -50, 2); for (let i = 0; i < 7; i++) clay(q, poly(-136 + i * 38.8, -186, -136 + (i + 1) * 38.8, -186, -136 + (i + 0.5) * 38.8, -154), [PAL.red, PAL.yellow, PAL.blue, PAL.green][i % 4], -186, -154, 1.5); line(q, '#fffaf0', 4, (c) => { c.moveTo(-136, -187); c.lineTo(136, -187); }); }, 24); }, { x: this.sx(x), y: this.T, z: 6 }), 1);
    k.forEach((id, i) => {
      const n = this.med(s.add((g) => { g.scale(0.62, 0.62); dyret(g, 'tog.v' + id, id, { t: s.t + i, happy: n.squash > 0.03 || this.stop === null, open: this.v < 30 ? 0.3 + Math.sin(s.t * 6 + i) * 0.3 : 0 }, 0.6); }, { x: this.sx(x + (k.length > 1 ? i * 134 - 67 : 0)), y: this.T - 8, z: 7, hitW: 160, hitH: 160, hitY: -62, tag: 'medpassager' }), 1);
      const op = () => { if (!n.enabled) return; n.enabled = false; sfx.boing(); const g = this.lok.x - this.biler[1].bag; this.ting = this.ting.filter((t) => t.n !== n); void s.tween(n, { x: g + (this.ombord.length - 1) * 42, y: this.T - 150 }, 0.45, ease.out).then(() => { n.dead = true; this.ombord.push({ k: id, hop: 1 }); const o = this.ombord.at(-1)!; void s.tween(o, { hop: 0 }, 0.5); sfx.snap(); fx.hearts(n.x, n.y, 4); if (k.every((q) => this.ombord.some((p) => p.k === q))) { this.glad = 2; void s.wait(0.5).then(() => { sfx.toot(); this.stop = null; }); } }); };
      n.onDown = op; n.update = (dt) => { if (this.v < 25 && this.stop !== null) { if (!spurgt) { spurgt = true; this.sig('tog.tur.med'); } ventet += dt; if (ventet > 5.5 + i * 1.6) op(); } };
    }); void pl;
  }
  /** Nogen sidder på skinnerne. Fløjt, så går de hjem. Ellers opdager de selv toget lidt efter. */
  private sporet(x: number) {
    const s = this.s, k = pick([['ko', 0.8, 1], ['pindsvin', 0.55, 3], ['froe', 0.55, 2], ['faar', 0.72, 2]] as [DyrId, number, number][]); this.stop = x - 330; let sov = true, vent = 0;
    const n = this.med(s.add((g) => { for (let i = 0; i < k[2]; i++) { g.save(); g.translate((i - (k[2] - 1) / 2) * 92 * k[1] * 1.3, 0); g.scale(k[1] - (i ? 0.12 : 0), k[1] - (i ? 0.12 : 0)); dyret(g, 'tog.sp' + k[0] + (i ? 1 : 0), k[0], { t: s.t + i, asleep: sov, happy: !sov, walk: sov ? 0 : 1, open: sov ? 0 : 0.6 }, 0.6); g.restore(); } }, { x: this.sx(x + 40), y: this.T + 8, z: 12, hitW: 190, hitH: 170, hitY: -70, tag: 'sporet' }), 1);
    this.paaSporet = { n, vaek: false }; n.onDown = () => { if (this.paaSporet!.vaek) return; this.paaSporet!.vaek = true; sov = false; n.poke(9); ({ ko: sfx.moo, faar: sfx.baa, froe: () => sfx.quack() } as Partial<Record<DyrId, () => void>>)[k[0]]?.() ?? sfx.squeak(); this.ting = this.ting.filter((t) => t.n !== n); void s.tween(n, { y: this.T - 34 }, 0.6).then(() => { n.z = 6; this.stop = null; this.ting.push({ n, k: 1 }); }); };
    n.update = (dt) => { if (this.v < 40 && sov) { if (vent === 0) this.sig('tog.tur.sporet'); vent += dt; if (vent > 7) n.onDown!(); } };
  }
  /** Alle øjne fundet: et lille gennemsigtigt tog svæver forbi. */
  private spoegelsestog() { const s = this.s; sfx.night(); const n = s.add((g) => { g.globalAlpha *= 0.62; for (let i = 0; i < 3; i++) { g.save(); g.translate(-i * 104, Math.sin(s.t * 3 + i) * 9); g.scale(0.55, 0.55); dyret(g, 'tog.sg' + i, 'spoegelse', { t: s.t + i, happy: true, open: 0.6 }, 0.5); clay(g, box(-70, -40, 140, 46, 16), i ? '#d9d0ff' : '#c3b6ff', -40, 6, 4); for (const d of [-36, 36]) fill(g, circle(d, 8, 15), '#b1a2f0'); g.restore(); } }, { x: -80, y: this.T - 210, z: 25 }); this.noder.push(n); void s.tween(n, { x: s.w + 380 }, 4.2, ease.lin).then(() => { n.dead = true; }); void s.wait(1.2).then(() => fund(s, 'tog.spoegelse', s.w / 2, s.h * 0.4)); }
  /** Sætter noget fast i verden: det ruller med. k = 1 følger banen, mindre er længere væk. */
  private med(n: Node, k: number) { this.ting.push({ n, k }); return n; }

  // ---- Fremad ----
  step(dt: number) {
    if (!this.lok) return; const s = this.s, foer = this.X, lx = this.lx, hold = s.held(this.speeder) || s.held(this.lok);
    if (this.slut) {
      const haeld = (this.hoejde(this.X + 30) - this.hoejde(this.X - 30)) / 60; let maal = Math.max(110, (hold ? FULD : ROLIG) + haeld * 260); if (this.stop !== null) maal = Math.min(maal, Math.max(0, (this.stop - this.X) * 1.7)); maal = Math.min(maal, Math.max(0, (this.lang - this.X) * 1.5));
      this.v = lerp(this.v, maal, 1 - Math.exp(-dt * (maal < this.v ? 3.4 : 1.6))); this.X += this.v * dt; if (this.lang - this.X < 6 && this.slut) { const f = this.slut; this.slut = null; void this.ankomst().then(f); }
    }
    // Holder toget for nogen, glider udsigten lidt frem, så man kan se dem. Og intet kan holde det tilbage for evigt
    if (this.slut) { const m = this.stop !== null && this.stop - this.X < 500 ? 0.44 : 0.6; this.lx = lerp(this.lx, s.w * m, 1 - Math.exp(-dt * 1.7)); if (this.stop !== null && this.v < 8) { if ((this.stille += dt) > 15) this.stop = null; } else this.stille = 0; }
    const d = this.X - foer; this.a += d / (28 * K) + (this.slut ? 0 : dt * 5 * (this.lx < s.w * 0.6 ? 1 : 0)); this.glad = Math.max(0, this.glad - dt);
    while (this.haendelser.length) { const i = this.haendelser.findIndex((q) => q.x <= this.X); if (i < 0) break; this.haendelser.splice(i, 1)[0].f(); }
    // Vognene følger banen, men letter, når den falder hurtigere, end tyngden kan følge med
    this.biler.forEach((b, i) => {
      const x = this.X - b.bag, g = this.hoejde(x), h = (this.hoejde(x + 26) - this.hoejde(x - 26)) / 52, vg = h * this.v;
      b.vy += G0 * dt; b.y += b.vy * dt; if (b.y >= g) { if (b.luft && b.vy > 130) { sfx.snap(); fx.puff(this.sx(x), this.T + g + 6, '#fff6e6', 4); this.node(i).poke(6); } b.y = g; b.vy = Math.min(b.vy, vg); b.luft = false; if (b.vy > vg) b.vy = vg; b.vy = vg; } else if (g - b.y > 12) { if (!b.luft && !i) { sfx.slide(); s.agnes.react('cheer', 1.2); } b.luft = true; this.glad = Math.max(this.glad, 0.8); }
      b.rot = lerp(b.rot, b.luft ? 0 : Math.atan(h), 1 - Math.exp(-dt * 14)); const n = this.node(i); n.x = this.sx(x); n.y = this.T + b.y; n.rot = b.rot;
    });
    if (this.v > 30 && (this.pust -= dt * (0.5 + this.v / 400)) < 0) { this.pust = 0.17; sfx.chug(); roeg(this.lok.x + 78 * K, this.lok.y - 226 * K, -this.v * 0.5, this.roegNr++, K); }
    // Mørket i tunnelen
    this.inde = 0; for (const [a, b] of this.tunneler) this.inde = Math.max(this.inde, clamp((this.X - a - 20) / 130) * clamp((b + 20 - this.X) / 130));
    for (const t of this.ting) { t.n.x += (this.lx - lx) - d * t.k; if (t.n.x < -700) t.n.dead = true; } this.ting = this.ting.filter((t) => !t.n.dead); for (const o of this.oejne) { o.lys = Math.max(0, o.lys - dt); o.n.x = this.sx(o.x); o.n.y = o.y; if (o.n.x < -200) { o.n.dead = true; } } this.oejne = this.oejne.filter((o) => !o.n.dead);
    for (const b of this.balloner) if (!b.vaek) { const x = this.sx(b.x), y = this.T + b.y + Math.sin(s.t * 2 + b.x) * 8; if (x < s.w && Math.hypot(x - this.lok.x - 40, y - this.lok.y + 100) < 96) { b.vaek = true; sfx.pop(); bell(523 * 2 ** (pick([0, 2, 4, 7, 9]) / 12), 0.25); for (let i = 0; i < 12; i++) fx.emit({ x, y, vx: rand(240, -240), vy: rand(60, -300), g: 500, life: 1.1, size: 13, color: i % 2 ? b.c : '#fff6d8', kind: 'confetti' }); } }
    this.fyld(); void foer;
  }
  private node(i: number) { return this.noder[i + 1]; }
  private naeste = 380;
  /** Beboerne dukker op i kanten, efterhånden som landet ruller ind. */
  private fyld() {
    const s = this.s; while (this.naeste < this.X + s.w * 0.6 + 420) { const x = this.naeste; this.naeste += 360; if (this.iTunnel(x, 380) || this.paaBro(x) || this.perroner.some((p) => Math.abs(p - x) < 330) || x > this.lang - 520) continue; const L = BEBOERE[this.land], f = L[Math.round(x / 360) % L.length], foer = new Set(s.nodes); f(s, this.sx(x), this.T); for (const n of s.nodes) if (!foer.has(n)) { if (n.z > 6) n.z = 6; this.med(n, n.z < 0.7 ? 0.5 : 1); } }
    for (const [a, b] of this.broer) if (a < this.X + s.w * 0.6 && b > this.X && !this.delfin) { this.delfin = true; for (const [i, x] of [a + 330, a + 700].entries()) this.med(this.springer(this.sx(x), i), 1); }
  }
  /** Delfinen under broen. */
  private springer(x: number, i: number): Node {
    const s = this.s, st = { v: 0, r: 0 }; let vent = 0.8 + i; const y = this.T + 118, hop = (h: number) => { if (st.v > 0.01) return; sfx.splash(); void s.tween(st, { v: h, r: 1 }, 0.55, ease.out).then(() => s.tween(st, { v: 0, r: 2 }, 0.55, ease.in)).then(() => { st.r = 0; sfx.splash(); }); };
    const n = liv(s, 'delfin', (g) => { g.beginPath(); g.rect(-160, -420, 320, 430); g.clip(); g.translate(0, 74 - st.v * 190); g.rotate((st.r - 1) * 0.7 * (st.v > 0.02 ? 1 : 0)); if (st.v > 0.01) icon(g, 'delfin'); else fill(g, oval(0, -66, 60, 8), 'rgba(255,255,255,.4)'); }, { x, y, z: 8.5, w: 170, h: 130, hy: -40 }, [() => hop(1.4), () => { hop(1); flok(s, n.x, y - 30, 'boble', 4, 30); }, () => { hop(1.8); sfx.giggle(); }]);
    const up = n.update!; n.update = (dt) => { up(dt); if ((vent -= dt) < 0) { vent = 3; hop(1); } }; return n;
  }
  private async ankomst() {
    const s = this.s; this.v = 0; this.dyt(false); this.glad = 9; this.sig('tog.tur.slut'); fx.confetti(s.w, 70); sfx.fanfare();
    const D = this.ombord.map((o) => o.k); this.ombord = []; for (const [i, k] of D.entries()) { sfx.boing(); const n = s.add((g) => { g.scale(0.7, 0.7); dyret(g, 'tog.f' + k, k, { t: s.t + i, happy: true, open: 0.6 }, 0.6); }, { x: this.lok.x - this.biler[1].bag, y: this.T - 120, z: 19, hitW: 120, hitH: 150, hitY: -60, bag: true }); this.noder.push(n); n.onDown = () => { sfx.giggle(); fx.hearts(n.x, n.y - 100, 4); n.poke(9); }; void s.tween(n, { x: s.w * (0.24 + i * 0.13), y: this.T + 74 }, 0.7, ease.bounce); await s.wait(0.35); }
    await s.wait(2.2);
  }
  bot(): BotMove | null {
    if (!this.slut || this.speeder.y > this.s.h) return null; const n = this.ting.find((t) => t.n.tag === 'medpassager' && t.n.enabled && this.v < 25); if (n) return { tap: { x: n.n.x, y: n.n.y - 62 } }; if (this.paaSporet && !this.paaSporet.vaek && this.v < 60) return { tap: { x: this.snor.x, y: 110 } };
    const p = { x: this.speeder.x, y: this.speeder.y }; return { path: Array.from({ length: 50 }, (_, i) => ({ x: p.x + Math.sin(i) * 4, y: p.y })) };
  }

  // ---- Tegning ----
  bag(g: G) {
    const { s, X } = this; tegnLand(g, this.land, s.w, this.T, X); g.fillStyle = LAND[this.land].jord; g.fillRect(0, this.T - 3, s.w, s.h - this.T + 3);
    if (this.inde > 0) { g.save(); g.globalAlpha = this.inde; const gr = g.createLinearGradient(0, 0, 0, this.T); gr.addColorStop(0, '#2b2148'); gr.addColorStop(1, '#4a3d70'); g.fillStyle = gr; g.fillRect(0, 0, s.w, s.h); const o = (X * 0.8) % 260; for (let x = -o - 60; x < s.w + 200; x += 130) { const r = seeded(Math.round((x + X * 0.8) / 130)); const hh = 60 + r() * 120; clay(g, path((p) => { p.moveTo(x - 46, -10); p.quadraticCurveTo(x - 10, hh * 0.5, x, hh); p.quadraticCurveTo(x + 12, hh * 0.5, x + 48, -10); p.closePath(); }), '#5d4f8a', -10, hh, 5); } g.restore(); }
  }
  private jorden(g: G) {
    const { s, X, T } = this, L = LAND[this.land], x0 = X - this.lx - 30, x1 = x0 + s.w + 60, trin = 13, Y = (x: number) => T + this.hoejde(x) + 12, start = Math.floor(x0 / trin) * trin, jord = this.inde > 0.5 ? '#4d4176' : L.jord, bro = this.broer.find(([a, b]) => b > x0 && a < x1);
    // Vandet under broen
    if (bro) { const a = this.sx(bro[0]) - 60, b = this.sx(bro[1]) + 60, gr = g.createLinearGradient(0, T + 60, 0, s.h); gr.addColorStop(0, '#8fdcf4'); gr.addColorStop(1, '#3f9fd8'); g.fillStyle = gr; g.fillRect(a, T + 62, b - a, s.h - T); for (let i = 0; i < 9; i++) line(g, 'rgba(255,255,255,.55)', 4, (q) => { const x = a + ((i * 173 + s.t * 24) % (b - a)), y = T + 96 + (i % 4) * 40; q.moveTo(x, y); q.quadraticCurveTo(x + 17, y - 6, x + 34, y); }); }
    const flade = (a: number, b: number, skraa = 0) => { if (b <= x0 || a >= x1) return; const A = Math.max(a, start), B = Math.min(b, x1 + trin), p = path((q) => { q.moveTo(this.sx(A) - skraa, s.h + 4); q.lineTo(this.sx(A), Y(A)); for (let x = A + trin; x < B; x += trin) q.lineTo(this.sx(x), Y(x)); q.lineTo(this.sx(B), Y(B)); q.lineTo(this.sx(B) + skraa, s.h + 4); q.closePath(); }), gr = g.createLinearGradient(0, T - 60, 0, s.h); gr.addColorStop(0, light(jord, 0.12)); gr.addColorStop(1, dark(jord, 0.14)); g.fillStyle = gr; g.fill(p); line(g, light(jord, 0.4), 4, (q) => { q.moveTo(this.sx(A), Y(A) + 1); for (let x = A + trin; x < B; x += trin) q.lineTo(this.sx(x), Y(x) + 1); }); };
    if (bro) { flade(-1e6, bro[0], 0); flade(bro[1], 1e6, 0); } else flade(-1e6, 1e6);
    // Broen
    if (bro) { for (let x = bro[0] + 100; x < bro[1]; x += 200) { const c = this.sx(x); if (c < -160 || c > s.w + 160) continue; g.save(); g.translate(c, T + 12); still(g, 'brobue', 230, 330, (q) => { clay(q, path((p) => { p.moveTo(-101, 0); p.lineTo(101, 0); p.lineTo(101, 300); p.lineTo(78, 300); p.lineTo(78, 116); p.arc(0, 116, 78, 0, Math.PI, true); p.lineTo(-78, 300); p.lineTo(-101, 300); p.closePath(); }), '#d97a5e', 0, 300, 6); for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; q.save(); q.translate(Math.cos(a) * 88, 116 + Math.sin(a) * 88); q.rotate(a); fill(q, box(-8, -2, 16, 4, 2), 'rgba(90,30,30,.25)'); q.restore(); } }, 310); g.restore(); } }
    // Sveller og skinner
    for (let x = Math.floor(x0 / 44) * 44; x < x1; x += 44) { const h = (this.hoejde(x + 12) - this.hoejde(x - 12)) / 24; g.save(); g.translate(this.sx(x), T + this.hoejde(x) + 7); g.rotate(Math.atan(h)); still(g, 'tsvelle' + (L.svelle ?? ''), 40, 30, (q) => clay(q, box(-12, -7, 24, 15, 4), L.svelle ?? '#a9714b', -7, 8, 2), 15); g.restore(); }
    for (const [c, w, dy] of [['#6f6780', 8, 2], ['#d5d0e0', 3.5, 0]] as const) line(g, c, w, (q) => { for (let x = start; x < x1; x += trin) q.lineTo(this.sx(x), T + this.hoejde(x) + dy); });
    for (const b of this.balloner) if (!b.vaek) { const x = this.sx(b.x); if (x < -60 || x > s.w + 60) continue; const y = T + b.y + Math.sin(s.t * 2 + b.x) * 8; line(g, 'rgba(59,47,74,.4)', 2.5, (q) => { q.moveTo(x, y + 30); q.quadraticCurveTo(x + 8, y + 50, x, y + 68); }); g.save(); g.translate(x, y); still(g, 'tballon' + b.c, 80, 96, (q) => { clay(q, oval(0, 0, 28, 34), b.c, -34, 34, 5); clay(q, poly(-6, 40, 6, 40, 0, 32), b.c, 32, 40, 1); gloss(q, -10, -13, 5, 9, 0.4); }, 54); g.restore(); }
    // Endestationen
    const e = this.sx(this.lang) - 120; if (e < s.w + 700) { g.save(); g.translate(e, T + 6); still(g, 'endestation', 1000, 480, (q) => { clay(q, box(-420, -4, 840, 40, 10), '#d9a873', -4, 36, 4); for (const d of [-400, 400]) { clay(q, box(d - 8, -390, 16, 392, 6), '#8d86a8', -390, 2, 3); clay(q, circle(d, -396, 15), PAL.yellow, -411, -381, 2); } line(q, '#fffaf0', 5, (c) => { c.moveTo(-400, -376); c.quadraticCurveTo(0, -300, 400, -376); }); for (let i = 0; i < 17; i++) { const x = -376 + i * 47, y = -376 + (1 - (x / 400) ** 2) * 38; clay(q, poly(x - 19, y, x + 19, y, x, y + 40), [PAL.red, PAL.yellow, PAL.blue, PAL.pink, PAL.green, PAL.purple][i % 6], y, y + 40, 2); } }, 60); g.restore(); }
  }
  private bjerge(g: G) {
    if (this.inde > 0.97) return; const c = this.inde > 0 || this.rum ? '#6f639f' : LAND[this.land].bjerg; g.save(); g.globalAlpha *= 1 - this.inde;
    for (const [a, b] of this.tunneler) for (const [x, d] of [[a, -1], [b, 1]] as const) { const sx = this.sx(x); if (sx < -700 || sx > this.s.w + 700) continue; g.save(); g.translate(sx - d * 236, this.T + 20); bjerg(g, 700, this.T - 80, c, 'r' + c); g.translate(d * 236, 4); g.scale(0.86, 0.86); aabning(g, 262, d); g.restore(); } g.restore();
  }
  /** Det helt nære, der suser forbi foran toget. */
  private forgrund(g: G) {
    const { s, X } = this, id = this.land, P = 1100, o = (X * 1.35) % P; if (this.inde > 0.6) return;
    for (let x = -o; x < s.w + 10; x += P) { g.save(); g.translate(x + P / 2, s.h); still(g, 'for' + id, P, 150, (q) => { const r = seeded(id.length * 7 + 3), c = LAND[id].jord; for (let i = 0; i < 9; i++) { const a = -P / 2 + 60 + i * 122 + r() * 40, k = 0.8 + r() * 0.7; q.save(); q.translate(a, 14); q.scale(k, k);
      if (id === 'by') { if (i % 3) { clay(q, box(-30, -40, 60, 44, 6), '#a9714b', -40, 4, 3); clay(q, path((p) => { for (const [u, v, w] of [[-18, -48, 18], [6, -58, 20], [22, -46, 15]]) { p.moveTo(u + w, v); p.arc(u, v, w, 0, TAU); } }), '#5cb865', -78, -30, 0); } else { clay(q, box(-14, -56, 28, 60, 10), PAL.red, -56, 4, 4); clay(q, box(-20, -40, 40, 10, 5), PAL.red, -40, -30, 2); } }
      else if (id === 'sne') clay(q, oval(0, 0, 74, 44), '#f8fbff', -44, 10, 5); else if (id === 'rum') clay(q, poly(-20, 6, -8, -62, 4, -78, 14, -50, 24, 6), i % 2 ? '#a58be8' : '#7fd3f0', -78, 6, 4);
      else if (id === 'strand') { for (const d of [-0.7, -0.3, 0.1, 0.5]) line(q, '#9cc77a', 9, (p) => { p.moveTo(0, 4); p.quadraticCurveTo(d * 20, -40, d * 70, -74 + Math.abs(d) * 30); }); } else if (id === 'vand') { for (const d of [-16, 4, 22]) line(q, i % 2 ? '#3fae78' : '#ff8fa8', 13, (p) => { p.moveTo(d, 4); p.bezierCurveTo(d - 20, -30, d + 20, -54, d, -92 + Math.abs(d)); }); }
      else { for (const d of [-0.9, -0.45, 0, 0.45, 0.9]) { q.save(); q.rotate(d); clay(q, path((p) => { p.moveTo(-9, 4); p.quadraticCurveTo(-15, -44, 0, -80); p.quadraticCurveTo(15, -44, 9, 4); p.closePath(); }), dark(c, 0.12 + Math.abs(d) * 0.12), -80, 4, 3); q.restore(); } if (i % 2) { fill(q, circle(0, -78, 15), pick0(i)); fill(q, circle(0, -78, 6), '#fff0a8'); } } q.restore(); } }, 10); g.restore(); }
  }
  private foran(g: G) {
    const { s, inde } = this; if (inde <= 0) return; const x = this.lok.x, y = this.lok.y - 70; g.save();
    // Blødt mørke med et lys omkring toget og en kegle foran
    for (const k of [1, 0.8, 0.6]) { const p = new Path2D(); p.rect(-20, -20, s.w + 40, s.h + 40); p.addPath(path((q) => { q.ellipse(x - 150, y - 6, 420 * k, 190 * k, 0, 0, TAU); q.moveTo(x + 90, y); q.lineTo(x + 90 + 620 * k, y - 170 * k); q.lineTo(x + 90 + 620 * k, y + 170 * k); q.closePath(); })); g.fillStyle = `rgba(22,12,48,${0.36 * inde})`; g.fill(p, 'evenodd'); }
    for (const o of this.oejne) { const ex = this.sx(o.x); if (ex < -120 || ex > s.w + 120) continue; g.save(); g.translate(ex, o.y); if (o.lys > 0) { const l = clamp(o.lys * 2); g.globalAlpha = l * inde; fill(g, circle(0, -4, 92), 'rgba(255,240,170,.5)'); g.translate(0, 66); g.scale(0.68, 0.68); dyret(g, 'tog.oe' + o.k, o.k, { t: s.t, happy: true, open: 0.6 }, 0.5); } else { g.globalAlpha = inde; if ((s.t + o.x) % 3.4 > 0.2) for (const d of [-1, 1]) { fill(g, oval(d * 21, 0, 15, 17), '#ffffff'); fill(g, circle(d * 21 + clamp((x - ex) / 200, -1, 1) * 6, 2, 8), '#3b2f4a'); } } g.restore(); }
    g.restore();
  }
}
const pick0 = (i: number) => [PAL.pink, PAL.yellow, '#ffffff', PAL.red, PAL.purple][i % 5];
