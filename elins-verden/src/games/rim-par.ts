import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { box, circle, clay, fill, line, live, oval, path, poly, sprite } from '../art/kit';
import { crystal, glow, mound, snowPine, star, wash } from '../art/envs';
import { dyr } from '../art/dyr';
import { icon } from '../art/icons';
import { sprite2 } from '../art/places';
import { bell, hiss, say, sfx, speaking, tone, type Line } from '../engine/audio';
import { TAU, clamp, ease, light, pick, rand, sample, seeded, shuffle } from '../engine/util';
import { nyt, opgave, store, type Typer } from '../store';
import { WORDS, word, type WordId } from '../words';
import { FAMS, clash, fam, quiet } from './rim';

/** aaben = alle ligger med billedet opad. par = rigtigt vendespil. sig = husk pladserne, og vend den, der rimer på det, Dryp siger. tre = tre, der rimer. byt = to flager bytter plads, mens man ser på. */
export const TYPER = { aaben: [1, 2], par: [1, 8], sig: [2, 8], tre: [4, 8], byt: [5, 8] } satisfies Typer<string>;
export type Slags = keyof typeof TYPER;
/** Flagerne og, ved sig og byt, ordene Dryp siger. Ren, så tests/opgaver.mjs kan prøve tusinder. */
export function lavIs(type: Slags, lv: number, vaelg: (l: string[]) => string = pick): { ord: WordId[]; hver: number; kald: WordId[] } {
  const hver = type === 'tre' ? 3 : type === 'sig' || type === 'byt' ? 1 : 2;
  const n = type === 'aaben' ? Math.min(lv, 2) + 2 : type === 'par' ? [3, 4, 4, 4, 4, 5, 5, 5][lv - 1] : type === 'tre' ? (lv < 6 ? 2 : 3) : [4, 4, 4, 5, 5, 6, 6, 8][lv - 1], alene = type === 'par' ? [0, 0, 0, 1, 1, 0, 2, 2][lv - 1] : type === 'tre' && lv > 6 ? 1 : 0;
  for (;;) {
    const f = [vaelg(Object.keys(FAMS).filter((k) => FAMS[k].length >= Math.max(2, hver)))]; for (const k of shuffle(Object.keys(FAMS))) if (f.length < n && FAMS[k].length >= Math.max(2, hver) && !f.some((x) => clash(FAMS[x][0], FAMS[k][0]))) f.push(k);
    if (f.length < n) continue; const valgt = f.map((k) => sample(FAMS[k], Math.max(2, hver))), ord = valgt.flatMap((l) => l.slice(0, hver)), x: WordId[] = [];
    for (const w of shuffle(WORDS)) if (x.length < alene && !ord.some((o) => clash(o, w)) && !x.some((o) => clash(o, w))) x.push(w); if (x.length < alene) continue;
    return { ord: shuffle([...ord, ...x]), hver, kald: hver === 1 ? shuffle(valgt).slice(0, type === 'byt' ? 2 : lv < 4 ? 2 : 3).map((l) => l[1]) : [] };
  }
}

/** En isflage. vend: 0 = sneen opad, 1 = billedet opad. */
interface Flage { w: WordId; n: Node; vend: number; aaben: boolean; fundet: boolean; set: boolean; i: number; glans: number }

/** Vendespil på isen: billederne gemmer sig under flagerne. Man kan ikke tabe, kun huske bedre. */
export class RimPar extends Game {
  id = 'rim' as const;
  maxLevel = 8; rounds = 4; need = 2;
  private flager: Flage[] = []; private hver = 2; private vendte: Flage[] = []; private retur: Flage[] = []; private returT = 0; private type: Slags = 'par';
  private busy = true; private loest: () => void = () => {}; private kald: WordId | null = null; private miss = 0; private v = { boble: 0 }; private glad = 0; private pingvin!: Node; private ringe: { x: number; y: number; t: number }[] = []; private chat = 0; private slaps = 0;

  setup() {
    this.pingvin = this.add((g) => { g.translate(0, -90); live(g, 'par-pingvin', 240, 260, (q) => { q.translate(0, 90); q.scale(0.9, 0.9); dyr(q, 'pingvin', { t: this.t, happy: this.glad > 0, open: this.glad > 0.6 ? 0.7 : 0, look: this.blik(), seed: 3 }); }); }, { x: 112, y: this.h * 0.55, z: 6, hitW: 130, hitH: 160, hitY: -76, tag: 'pingvin' });
    this.pingvin.onDown = () => { this.glad = 1.2; sfx.quack(); void this.tween(this.pingvin, { y: this.h * 0.55 - 44 }, 0.18).then(() => this.tween(this.pingvin, { y: this.h * 0.55 }, 0.3, ease.bounce)); if (this.kald) void say(word(this.kald)); };
    this.add((g) => this.tale(g), { x: 122, y: this.h * 0.55 - 232, z: 7, hitW: 130, hitH: 120, tag: 'boble' }).onDown = () => { if (this.kald) void say('isen.sig', word(this.kald)); };
  }
  private blik() { const f = this.finger, on = f && this.t - f.t < 2.5; return on ? { x: clamp((f.x - 112) / 300, -1, 1), y: clamp((f.y - this.h * 0.4) / 300, -1, 1) } : { x: 0.7, y: 0.1 }; }

  async round(i: number) {
    const lv = this.level, plays = store.plays['rim.par'] ?? 1; this.type = !i && plays <= 1 && lv < 5 ? 'aaben' : opgave('rim.par', TYPER, lv);
    const o = lavIs(this.type, lv, (l) => nyt('rim.par.fam', l)), T = this.type; this.hver = o.hver; this.vendte = []; this.retur = []; this.kald = null; this.miss = 0; this.busy = true; this.v.boble = 0; this.slaps = 0;
    this.treat = o.ord.find((w) => !store.stickers.includes(w)) ?? o.ord[0]; this.laeg(o.ord); await this.wait(0.75);
    if (T === 'aaben') { for (const f of this.flager) void this.vip(f, true, 0.05 * f.i); this.aaben(); void this.ask(...(plays <= 1 ? ['isen.velkommen' as const] : []), 'rim.par'); }
    else if (T === 'par' || T === 'tre') {
      this.prompt = [T === 'tre' ? 'isen.tre' : 'isen.par']; if (lv < 4) await this.kig(false);
      this.aaben(); void this.ask(T === 'tre' ? 'isen.tre' : 'isen.par', ...(o.ord.length % o.hver ? ['isen.alene' as const] : []));
    } else {
      await this.kig(true); if (T === 'byt') { void this.after(say('isen.byt')); for (let k = 0; k < (lv > 6 ? 3 : 2); k++) await this.bytPlads(); }
      for (const w of o.kald) { this.kald = w; this.miss = 0; this.v.boble = 0; void this.tween(this.v, { boble: 1 }, 0.4, ease.back); sfx.pop(); const f = new Promise<void>((r) => (this.loest = r)); this.aaben(); void this.ask('isen.sig', word(w)); await f; this.busy = true; await this.wait(0.35); this.v.boble = 0; }
    }
    if (T === 'aaben' || T === 'par' || T === 'tre') await new Promise<void>((r) => (this.loest = r));
    this.busy = true; this.hint = null; this.kald = null; await quiet(this, 2.5); await this.jubel(); for (const f of this.flager) { f.n.enabled = false; void this.tween(f.n, { y: this.h + 180, rot: rand(0.3, -0.3) }, 0.6, ease.in, f.i * 0.03).then(() => (f.n.dead = true)); } this.flager = []; await this.wait(0.55);
  }
  private aaben() { this.busy = false; this.hint = () => { const n = this.next(); return n && { from: { x: n.n.x, y: n.n.y } }; }; }
  /** Alle flager op og ned igen. Med ord bliver hvert billede nævnt, så både øjne og ører husker. */
  private async kig(ord: boolean) {
    void this.after(say('isen.kig')); for (const f of this.flager) void this.vip(f, true, f.i * 0.07); await this.wait(0.9); await quiet(this, 3.5);
    if (ord) for (const f of this.flager) { f.n.poke(5); await this.after(say(word(f.w))); } else await this.wait(0.8 + this.flager.length * 0.22);
    for (const f of this.flager) { f.set = true; void this.vip(f, false, f.i * 0.05); } await this.wait(0.75);
  }
  private async bytPlads() {
    const [a, b] = sample(this.flager, 2), p = { x: a.n.x, y: a.n.y }, q = { x: b.n.x, y: b.n.y }; a.n.z = 40; hiss(1500, { to: 600, dur: 0.5, vol: 0.16 }); this.glad = 1;
    // Den ene går over, den anden under, så øjet kan følge dem begge
    void this.tween(a.n, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 - 70 }, 0.5, ease.lin).then(() => this.tween(a.n, q, 0.5, ease.lin)); await this.tween(b.n, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 + 70 }, 0.5, ease.lin); await this.tween(b.n, p, 0.5, ease.lin); a.n.z = 10; this.ring(q.x, q.y); this.ring(p.x, p.y); await this.wait(0.25);
  }

  /** Flagerne i rækker, let forskudt, så det ligner is og ikke et skema. */
  private laeg(ord: WordId[]) {
    const n = ord.length, cols = n <= 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : n === 9 ? 3 : 4, rows = Math.ceil(n / cols), x0 = 214, W = this.w - x0 - 12, y0 = 94, H = this.h - y0 - 10, cw = Math.min(250, W / cols), ch = Math.min(236, H / rows), s = Math.min(cw, ch) - 14;
    this.flager = ord.map((w, i) => {
      const r = Math.floor(i / cols), iRow = Math.min(cols, n - r * cols), c = i % cols, x = x0 + W / 2 + (c - (iRow - 1) / 2) * cw + (r % 2 ? 7 : -7), y = y0 + H / 2 + (r - (rows - 1) / 2) * ch + (c % 2 ? 6 : -6);
      const f: Flage = { w, i, vend: 0, aaben: false, fundet: false, set: false, glans: 0, n: this.add((g) => this.tegn(g, f, s), { x, y: this.h + 170, z: 10, hitW: s, hitH: s, tag: `flage:${i}:${w}` }) };
      f.n.onDown = () => this.tryk(f); void this.tween(f.n, { y }, 0.7, ease.out, i * 0.04).then(() => sfx.tick()); return f;
    });
  }
  private vip(f: Flage, op: boolean, d = 0) {
    f.aaben = op; return this.wait(d).then(() => { hiss(op ? 2400 : 1500, { to: op ? 900 : 2300, dur: 0.16, vol: 0.13 }); this.ring(f.n.x, f.n.y); return this.tween(f, { vend: op ? 1 : 0 }, 0.34, ease.inOut); });
  }
  private ring(x: number, y: number) { this.ringe.push({ x, y, t: 0 }); if (this.ringe.length > 24) this.ringe.shift(); }
  rawDown(_: number, x: number, y: number) { if (y > this.h * 0.16) { this.ring(x, y); tone(rand(420, 340), { to: 620, dur: 0.08, vol: 0.12 }); } return false; }

  // ---- Et tryk på isen ----
  private tryk(f: Flage) {
    if (this.busy) { sfx.tap(); return; }
    if (f.fundet) { void say(word(f.w)); f.glans = 1; return; }
    if (this.kald) { this.svar(f); return; }
    // Hun behøver ikke vente på, at de to forkerte vender sig
    if (this.retur.length) { const igen = this.retur.includes(f); this.vendTilbage(); if (igen) return; }
    if (this.vendte.includes(f)) { void say(word(f.w)); if (this.type === 'aaben') { this.vendte = this.vendte.filter((q) => q !== f); f.glans = 0; } return; }
    const me = ++this.chat, foerste = this.vendte[0]; this.vendte.push(f); f.glans = 1; if (this.type !== 'aaben') void this.vip(f, true); else sfx.pick();
    if (foerste && fam(foerste.w) !== fam(f.w)) { this.forkert(f, foerste, me); return; }
    f.set = true; if (this.vendte.length < this.hver) { void this.after(say(word(f.w))); return; }
    this.fund(me);
  }
  private forkert(f: Flage, foerste: Flage, me: number) {
    // Kun det, hun kunne have husket, tæller: en flage, hun aldrig har set, er et gæt og ikke en fejl
    const mage = this.flager.some((q) => q !== foerste && !q.fundet && !this.vendte.includes(q) && q.set && fam(q.w) === fam(foerste.w)), tael = this.type === 'aaben' || (f.set && mage); f.set = true; this.retur = this.vendte; this.vendte = []; this.returT = 99;
    if (tael) { this.mistakes++; this.miss++; if (this.mistakes >= 2) { this.hints = Math.max(this.hints, 1); this.idle = Math.max(this.idle, 4); } } this.slaps++;
    const l: Line[] = this.type === 'aaben' || this.slaps === 1 ? [word(f.w), 'isen.ikke'] : mage && tael ? [word(f.w), 'isen.husk'] : [word(f.w)]; tone(300, { to: 230, dur: 0.16, vol: 0.18, type: 'triangle' });
    void this.after(say(...l)).then(() => { if (me === this.chat) this.returT = 0.55; });
  }
  private vendTilbage() { for (const f of this.retur) { f.glans = 0; if (this.type !== 'aaben') void this.vip(f, false); } this.retur = []; this.chat++; }
  private fund(me: number) {
    const l = this.vendte; this.vendte = []; for (const f of l) { f.fundet = true; f.glans = 1; }
    const rest = this.flager.filter((f) => !f.fundet), slut = !rest.some((f) => rest.some((q) => q !== f && fam(q.w) === fam(f.w))); if (slut) this.busy = true; this.miss = 0;
    this.making = { k: 'is', words: l.map((f) => f.w) }; this.glad = 1.6; this.dryp.react('cheer', 1); void this.wait(this.type === 'aaben' ? 0.05 : 0.35).then(() => { sfx.yes(slut ? 0 : 5); for (const f of l) { fx.sparkle(f.n.x, f.n.y, '#ffe38a', 12, 300); void this.dans(f); } });
    void this.after(say(...l.map((f) => word(f.w)), 'rim.passer')).then(() => { if (slut) this.loest(); }); if (slut) void this.wait(6).then(() => me === this.chat && this.loest());
  }
  private async dans(f: Flage) { const y = f.n.y; for (let k = 0; k < 2; k++) { await this.tween(f.n, { y: y - 26 }, 0.15); await this.tween(f.n, { y }, 0.2, ease.bounce); this.ring(f.n.x, y); } }
  /** Dryp har sagt et ord: er det denne, der rimer? */
  private svar(f: Flage) {
    const a = this.kald!, ok = fam(f.w) === fam(a); this.busy = true; void this.vip(f, true); this.chat++;
    if (ok) { f.fundet = true; f.glans = 1; this.glad = 1.6; this.making = { k: 'is', words: [a, f.w] }; void this.wait(0.3).then(() => { this.right(f.n.x, f.n.y, '#ffe38a'); void this.dans(f); }); void this.after(say(word(a), word(f.w), 'rim.passer')).then(() => this.loest()); return; }
    this.miss++; f.glans = 0; void this.wait(0.4).then(async () => {
      this.wrong(word(f.w), 'rim.ikke'); await quiet(this, 4); await this.vip(f, false);
      if (this.miss > 1) { const l = this.flager.filter((q) => !q.fundet); void say('isen.igen', word(a)); for (const q of l) void this.vip(q, true, q.i * 0.05); await this.wait(2.4); await quiet(this, 2); if (this.miss > 2) { const g = l.find((q) => fam(q.w) === fam(a))!; g.glans = 1; await this.dans(g); g.glans = 0; } for (const q of l) void this.vip(q, false, q.i * 0.05); await this.wait(0.6); }
      this.busy = false; this.idle = 0;
    });
  }
  private async jubel() { const l = this.flager.filter((f) => f.fundet); for (const f of this.flager) if (!f.aaben) void this.vip(f, true); this.glad = 3; for (const [i, f] of l.entries()) { bell(523 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][i % 10] / 12), 0.3); void this.dans(f); fx.sparkle(f.n.x, f.n.y - 20, '#bfeaff', 6, 200); await this.wait(0.13); } if (this.type !== 'aaben') await this.after(say(pick(['isen.alle', 'yes2', 'yes3'] as const))); else await this.wait(0.4); }

  private next(): Flage | null {
    if (this.busy) return null; const fri = this.flager.filter((f) => !f.fundet && !this.vendte.includes(f)); if (this.kald) return fri.find((f) => fam(f.w) === fam(this.kald!)) ?? null;
    if (this.retur.length) return null; const a = this.vendte[0]; return a ? fri.find((f) => fam(f.w) === fam(a.w)) ?? null : fri.find((f) => fri.some((q) => q !== f && fam(q.w) === fam(f.w))) ?? null;
  }
  bot(): BotMove | null {
    const f = this.next(); if (!f || this.finished || this.flager.some((q) => q.n.y > this.h)) return null; const p = (n: Node): Pt => ({ x: n.x, y: n.y }), a = this.kald ?? this.vendte[0]?.w, bad = a && this.flager.find((q) => !q.fundet && !this.vendte.includes(q) && fam(q.w) !== fam(a));
    return { tap: p(f.n), ...(bad && { wrong: { tap: p(bad.n) } }) };
  }
  update(dt: number) {
    this.glad = Math.max(0, this.glad - dt); for (const r of this.ringe) r.t += dt; this.ringe = this.ringe.filter((r) => r.t < 1.3);
    if (this.retur.length && !this.busy) { if (this.returT < 90 || !speaking) this.returT = Math.min(this.returT, 0.55) - dt; if (this.returT <= 0) this.vendTilbage(); }
  }

  // ---- Tegning ----
  drawBack(g: G) {
    const { w, h, t } = this; sprite2(g, 'par-bag', w, h, (q) => soe(q, w, h));
    for (let i = 0; i < 16; i++) { const x = ((i * 191 + t * 9) % (w + 120)) - 60, y = h * 0.2 + ((i * 137) % (h * 0.78)), a = Math.sin(t * 1.4 + i * 2); if (a > 0) { g.globalAlpha = a * 0.42; line(g, '#ffffff', 4, (q) => { q.moveTo(x - 22, y); q.quadraticCurveTo(x, y - 6, x + 22, y); }); } } g.globalAlpha = 1;
    for (const r of this.ringe) { const k = r.t / 1.3; g.globalAlpha = (1 - k) * 0.6; g.strokeStyle = '#ffffff'; g.lineWidth = 5 * (1 - k) + 1; g.beginPath(); g.ellipse(r.x, r.y + 30, 60 + k * 90, 40 + k * 62, 0, 0, TAU); g.stroke(); } g.globalAlpha = 1;
    g.save(); g.translate(112, h * 0.55 + Math.sin(t * 1.5) * 2); sprite(g, 'par-skær', 250, 130, (q) => { fill(q, oval(0, 22, 116, 34), 'rgba(30,90,160,.25)'); clay(q, oval(0, 14, 108, 34), '#8cc9ee', -20, 48, 5); clay(q, oval(0, 2, 104, 30), '#f3faff', -28, 32, 4); }); g.restore();
  }
  /** Ordet, Dryp siger, i pingvinens taleboble. */
  private tale(g: G) {
    const k = this.v.boble; if (!this.kald || k < 0.02) return; g.translate(0, Math.sin(this.t * 2) * 3); g.scale(k, k); sprite(g, 'par-boble', 190, 180, (q) => { const p = path((z) => { z.roundRect(-74, -66, 148, 128, 44); z.moveTo(10, 58); z.quadraticCurveTo(-2, 76, -30, 80); z.quadraticCurveTo(-22, 70, -26, 56); z.closePath(); }); q.save(); q.globalAlpha = 0.16; q.translate(3, 8); fill(q, p, '#1f3f7a'); q.restore(); fill(q, box(-74, -66, 148, 128, 44), '#fffdf8'); fill(q, p, '#fffdf8'); });
    sprite(g, 'par-ord' + this.kald, 134, 134, (z) => icon(z, this.kald!), 1.2);
  }
  private tegn(g: G, f: Flage, s: number) {
    const t = this.t + f.i * 1.7, v = f.vend, op = v > 0.5, c = Math.abs(Math.cos(v * Math.PI)), loeft = Math.sin(v * Math.PI) * 34; g.translate(0, Math.sin(t * 1.5) * 3); g.rotate(Math.sin(t * 1.1) * 0.016);
    sprite(g, `par-skygge${Math.round(s)}`, s + 50, s + 60, (q) => { fill(q, flage(s * 0.53, f.i), 'rgba(24,86,160,.28)'); });
    g.translate(0, -loeft); g.scale(Math.max(0.03, c), 1 + loeft * 0.002); const key = Math.round(s);
    if (f.glans > 0 && op) { g.save(); const p = 1 + Math.sin(this.t * 5) * 0.012; g.scale(p, p); sprite(g, `par-glans${f.i % 4}${key}${f.fundet}`, s + 40, s + 40, (q) => fill(q, flage(s * 0.53, f.i), f.fundet ? '#ffcb3a' : '#ffffff')); g.restore(); }
    sprite(g, `par-flage${f.i % 4}${key}${op}`, s + 20, s + 30, (q) => { const r = s * 0.48; q.save(); q.translate(0, 9); clay(q, flage(r, f.i), op ? '#9fb9e8' : '#7dbce8', -r, r + 6, 4); q.restore(); clay(q, flage(r, f.i), op ? '#c7dcfb' : '#dff1ff', -r, r, 5); q.save(); q.scale(0.86, 0.86); clay(q, flage(r, f.i), op ? '#fffdf8' : '#f4fbff', -r, r, 3); q.restore(); if (!op) moenster(q, r, f.i); });
    if (op) { const k = (s / 134) * 0.8; g.save(); if (f.fundet) g.rotate(Math.sin(this.t * 4 + f.i) * 0.07); g.scale(k, k); sprite(g, 'par-ord' + f.w, 134, 134, (z) => icon(z, f.w), 1.2); g.restore(); }
  }
}
/** Omridset af en flage: rundet, lidt skæv, fire slags. */
const flage = (r: number, i: number) => { const s = seeded((i % 4) + 3), n = 7, P = Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU + s() * 0.25, d = r * (0.98 + s() * 0.1); return [clamp(Math.cos(a) * d * 1.08, -r, r), clamp(Math.sin(a) * d * 1.08, -r, r)]; }); return path((p) => { for (let k = 0; k <= n; k++) { const [x, y] = P[k % n], [a, b] = P[(k + 1) % n]; if (!k) p.moveTo((x + P[n - 1][0]) / 2, (y + P[n - 1][1]) / 2); if (k < n) p.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2); } p.closePath(); }); };
/** Sneen på bagsiden: en stor iskrystal og lidt drys. */
function moenster(g: G, r: number, i: number) {
  const c = ['#9fd3f5', '#b9b2f2', '#a5dfe8', '#e4b5e2'][i % 4], k = r * 0.52; for (let j = 0; j < 6; j++) { g.save(); g.rotate((j / 6) * TAU); line(g, c, r * 0.085, (q) => { q.moveTo(0, -r * 0.1); q.lineTo(0, -k); q.moveTo(-k * 0.3, -k * 0.86); q.lineTo(0, -k * 0.6); q.lineTo(k * 0.3, -k * 0.86); }); g.restore(); } clay(g, circle(0, 0, r * 0.15), light(c, 0.45), -r * 0.15, r * 0.15, 2);
  for (let j = 0; j < 7; j++) { const a = j * 0.9 + i, d = r * (0.66 + (j % 2) * 0.08); fill(g, circle(Math.cos(a) * d, Math.sin(a) * d, r * 0.03), c); }
}
/** Fjorden i aftenlys. */
function soe(g: G, w: number, h: number) {
  const y = h * 0.165; wash(g, w, 0, y + 10, '#8a7fdc', '#e2a9dc', '#ffd6c0'); glow(g, w * 0.62, y - 4, 210, '#fff0c4', 0.9); fill(g, circle(w * 0.62, y - 6, 30), '#fff6d8');
  for (const [x, a, b] of [[0.03, 190, 96], [0.24, 230, 118], [0.46, 160, 64], [0.8, 260, 112], [0.99, 200, 88]] as const) { fill(g, poly(x * w - a, y + 6, x * w, y - b, x * w + a, y + 6), '#b6a9ec'); fill(g, poly(x * w - a * 0.34, y - b * 0.66, x * w, y - b, x * w + a * 0.34, y - b * 0.66, x * w + a * 0.12, y - b * 0.52, x * w - a * 0.08, y - b * 0.6), '#fff7ff'); }
  wash(g, w, y, h, '#a7d9f5', '#5db4ea', '#3a8fd8'); for (let i = 0; i < 7; i++) { g.globalAlpha = 0.22 - i * 0.025; fill(g, oval(w * 0.62, y + 8 + i * 17, 130 - i * 13, 5), '#fff6d8'); } g.globalAlpha = 1; clay(g, box(-10, y - 6, w + 20, 12, 6), '#f3f8ff', y - 6, y + 6, 2);
  // Bredden i højre og venstre hjørne
  mound(g, w - 10, y + 16, 120, 40); snowPine(g, w - 64, y + 6, 0.56); snowPine(g, w - 18, y + 14, 0.7, '#5fb0a4'); mound(g, 190, y + 12, 70, 20); crystal(g, w - 118, y + 10, 18, 48, '#bdb4f4', -0.1);
  for (let i = 0; i < 14; i++) { const r = seeded(i + 5), x = r() * w, yy = y + 40 + r() * (h - y - 60); g.save(); g.globalAlpha = 0.3; clay(g, oval(x, yy, 16 + r() * 20, 7 + r() * 7), '#e6f5ff', yy - 12, yy + 12, 2); g.restore(); }
  star(g, w * 0.3, 40, 5, '#fff3c9'); star(g, w * 0.12, 30, 4, '#fff3c9'); star(g, w * 0.88, 26, 4, '#fff3c9');
}
/** Kortet i vælgeren: to flager vender sig, og de rimer. */
export function kortPar(g: G, t: number) {
  const u = t % 6, V = (d: number) => clamp((u - d) / 0.4) - clamp((u - 5.2) / 0.4), par = u > 2.3 && u < 5.2; const gr = g.createLinearGradient(0, -140, 0, 140); gr.addColorStop(0, '#a7d9f5'); gr.addColorStop(1, '#3a8fd8'); g.fillStyle = gr; g.fillRect(-140, -140, 280, 280);
  const L: [number, number, number, WordId][] = [[-62, -60, V(0.8), 'mus'], [62, -56, 0, 'sol'], [-60, 62, 0, 'ko'], [64, 62, V(1.7), 'hus']];
  L.forEach(([x, y, v, w], i) => { const op = v > 0.5, c = Math.abs(Math.cos(v * Math.PI)), s = 122; g.save(); g.translate(x, y + Math.sin(t * 1.6 + i) * 2 - Math.sin(v * Math.PI) * 16 - (par && op ? Math.abs(Math.sin(t * 6)) * 9 : 0)); g.scale(Math.max(0.03, c), 1); if (par && op) fill(g, flage(s * 0.53, i), '#ffcb3a'); sprite(g, `par-k${i}${op}`, s + 20, s + 30, (q) => { const r = s * 0.48; q.save(); q.translate(0, 7); clay(q, flage(r, i), op ? '#9fb9e8' : '#7dbce8', -r, r, 3); q.restore(); clay(q, flage(r, i), op ? '#fffdf8' : '#f0f9ff', -r, r, 4); if (op) { q.scale(0.72, 0.72); icon(q, w); } else moenster(q, r, i); }); g.restore(); });
  g.save(); g.globalAlpha = par ? 1 : 0; g.translate(2, 2); g.rotate(t); starPath(g, 16); g.fillStyle = '#fff3b0'; g.fill(); g.restore();
}
