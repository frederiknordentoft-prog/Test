import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx, heartPath, starPath } from '../engine/particles';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, sprite } from '../art/kit';
import { icon } from '../art/icons';
import { FIGS } from '../art/figures';
import { drawElin } from '../art/elin';
import { flower } from '../art/things';
import { bell, say, sfx, speaking, tone, type Line } from '../engine/audio';
import { TAU, alpha, clamp, dist, ease, lerp, light, pick, rand, sample, seeded, shuffle } from '../engine/util';
import { nyt, opgave, store, type Typer } from '../store';
import { WORDS, letter, spell, word, type WordId } from '../words';
import { lines } from '../lines';
import { DrypTur } from './dryptur';
import { nod, quiet } from './rim';

// ---- Bogstavernes streger ----
// Kasse: 100 høj, w bred. Rækkefølge og retning som i dansk skolestil: oppefra og ned, venstre mod højre, runde former mod uret.
const L = (...n: number[]): Pt[] => { const r: Pt[] = []; for (let i = 0; i < n.length; i += 2) r.push({ x: n[i], y: n[i + 1] }); return r; };
/** Bue i grader: 0 = højre, 90 = ned. */
const A = (cx: number, cy: number, rx: number, ry: number, a: number, b: number): Pt[] => { const n = Math.ceil(Math.abs(b - a) / 5); return Array.from({ length: n + 1 }, (_, i) => { const v = (lerp(a, b, i / n) * Math.PI) / 180; return { x: cx + Math.cos(v) * rx, y: cy + Math.sin(v) * ry }; }); };
const stem = L(6, 0, 6, 100);
export const GLYPHS: Record<string, { w: number; s: Pt[][] }> = {
  A: { w: 84, s: [L(42, 0, 4, 100), L(42, 0, 80, 100), L(18, 65, 66, 65)] },
  B: { w: 64, s: [stem, [...L(6, 0), ...A(30, 24, 25, 24, -90, 90), ...L(6, 48), ...A(32, 74, 28, 26, -90, 90), ...L(6, 100)]] },
  C: { w: 82, s: [A(47, 50, 43, 50, -42, -318)] },
  D: { w: 76, s: [stem, [...L(6, 0), ...A(26, 50, 46, 50, -90, 90), ...L(6, 100)]] },
  E: { w: 58, s: [stem, L(6, 0, 54, 0), L(6, 49, 48, 49), L(6, 100, 54, 100)] },
  F: { w: 58, s: [stem, L(6, 0, 54, 0), L(6, 48, 46, 48)] },
  G: { w: 90, s: [[...A(46, 50, 42, 50, -42, -360), ...L(54, 51)]] },
  H: { w: 74, s: [stem, L(68, 0, 68, 100), L(6, 49, 68, 49)] },
  I: { w: 12, s: [stem] },
  J: { w: 50, s: [[...L(44, 0), ...A(24, 72, 20, 28, 0, 165)]] },
  K: { w: 70, s: [stem, L(62, 0, 7, 56), L(25, 40, 66, 100)] },
  L: { w: 58, s: [L(6, 0, 6, 100, 54, 100)] },
  M: { w: 92, s: [stem, L(6, 0, 46, 68, 86, 0, 86, 100)] },
  N: { w: 76, s: [stem, L(6, 0, 70, 100, 70, 0)] },
  O: { w: 92, s: [A(46, 50, 42, 50, -90, -450)] },
  P: { w: 64, s: [stem, [...L(6, 0), ...A(31, 27, 28, 27, -90, 90), ...L(6, 54)]] },
  Q: { w: 94, s: [A(46, 50, 42, 50, -90, -450), L(58, 68, 88, 102)] },
  R: { w: 68, s: [stem, [...L(6, 0), ...A(31, 26, 27, 26, -90, 90), ...L(6, 52)], L(28, 52, 64, 100)] },
  S: { w: 66, s: [[...A(34, 25, 27, 25, -32, -270), ...A(33, 75, 28, 25, -90, 148)]] },
  T: { w: 76, s: [L(38, 0, 38, 100), L(4, 0, 72, 0)] },
  U: { w: 74, s: [[...L(6, 0), ...A(37, 66, 31, 34, 180, 0), ...L(68, 0)]] },
  V: { w: 82, s: [L(4, 0, 41, 100, 78, 0)] },
  W: { w: 112, s: [L(4, 0, 30, 100, 56, 12, 82, 100, 108, 0)] },
  X: { w: 74, s: [L(6, 0, 68, 100), L(68, 0, 6, 100)] },
  Y: { w: 76, s: [L(4, 0, 38, 52), L(72, 0, 38, 52, 38, 100)] },
  Z: { w: 72, s: [L(6, 0, 66, 0, 6, 100, 66, 100)] },
  Æ: { w: 118, s: [L(60, 0, 4, 100), L(60, 0, 60, 100), L(60, 0, 114, 0), L(24, 60, 104, 60), L(60, 100, 114, 100)] },
  Ø: { w: 92, s: [A(46, 50, 42, 50, -90, -450), L(84, 4, 8, 96)] },
  Å: { w: 84, s: [L(42, 34, 6, 100), L(42, 34, 78, 100), L(18, 78, 66, 78), A(42, 12, 14, 14, -90, -450)] },
};
/** 'ae' → 'Æ'. */
export const upper = (l: string) => ({ ae: 'Æ', oe: 'Ø', aa: 'Å' } as Record<string, string>)[l] ?? l.toUpperCase();
const name = (ch: string) => { const k = `b.${({ Æ: 'ae', Ø: 'oe', Å: 'aa' } as Record<string, string>)[ch] ?? ch.toLowerCase()}`; return k in lines ? letter(k.slice(2)) : null; };
/** Jævnt fordelte punkter langs en streg. */
export function walk(p: Pt[], step: number): Pt[] {
  const r = [p[0]]; let left = step;
  for (let i = 1; i < p.length; i++) {
    let a = p[i - 1]; const b = p[i]; let d = dist(a.x, a.y, b.x, b.y);
    while (d >= left && d > 0) { a = { x: lerp(a.x, b.x, left / d), y: lerp(a.y, b.y, left / d) }; r.push(a); d = dist(a.x, a.y, b.x, b.y); left = step; }
    left -= d;
  }
  r.push(p[p.length - 1]); return r;
}
/** Knæk, ender og et par punkter på de runde streger. */
function stars(s: Pt[], many: boolean): Pt[] {
  const r = s.filter((p, i) => { if (!i || i === s.length - 1) return true; const a = s[i - 1], b = s[i + 1], d = Math.abs(Math.atan2(p.y - a.y, p.x - a.x) - Math.atan2(b.y - p.y, b.x - p.x)); return Math.min(d, TAU - d) > 0.6; });
  if (s.length > 12) { const w = walk(s, 2); for (const f of many ? [0.25, 0.5, 0.75] : [0.5]) r.push(w[Math.round(f * (w.length - 1))]); }
  return r.filter((p, i) => r.findIndex((q) => dist(p.x, p.y, q.x, q.y) < 9) === i);
}
const trace = (q: Path2D, p: Pt[], n = p.length) => { q.moveTo(p[0].x, p[0].y); for (let i = 1; i < n; i++) q.lineTo(p[i].x, p[i].y); if (n < 2) q.lineTo(p[0].x + 0.1, p[0].y); };
const glyphs = new Map<string, Path2D>();
export const glyph = (ch: string) => { let p = glyphs.get(ch); if (!p) glyphs.set(ch, (p = path((q) => { for (const s of GLYPHS[ch].s) trace(q, s); }))); return p; };
/** Glitrende blæk: glød, farve og en lys kerne. w er stregens bredde. */
function ink(g: G, p: Path2D, c: string, w: number) {
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = alpha(c, 0.22); g.lineWidth = w * 1.75; g.stroke(p); g.strokeStyle = c; g.lineWidth = w; g.stroke(p);
  g.save(); g.translate(-w * 0.1, -w * 0.13); g.strokeStyle = light(c, 0.6); g.lineWidth = w * 0.34; g.stroke(p); g.restore();
}

// ---- Ordene ----
export type Slags = 'ord' | 'foerste' | 'mangler' | 'byg' | 'laes';
/** ord: skriv det hele. foerste: skriv kun forbogstavet. mangler: find bogstavet, der er væk, og skriv det. byg: tag bogstaverne i rækkefølge. laes: skriv, og læs så selv, hvad der står. */
export const TYPER: Typer<Slags> = { ord: [1, 8], foerste: [1, 4], mangler: [2, 8], byg: [3, 8], laes: [4, 8] };
const TRE: WordId[] = ['sol', 'mus', 'kat', 'hus', 'hat', 'tog', 'bus', 'sko', 'bog', 'sok', 'bro'], FIRE: WordId[] = ['fisk', 'hest', 'loeve', 'hane', 'ugle', 'gris', 'stol', 'ring', 'gave', 'skaal'].filter((w) => spell(w as WordId).length === 4) as WordId[], FEM: WordId[] = ['krone', 'kugle', 'lampe', 'drage', 'robot', 'banan', 'svane', 'svampe', 'slange', 'aeble', 'dukke', 'blomst', 'ballon', 'hjerte'];
/** Ordene til hver slags. Hele ord på højst fire bogstaver (fem fra syvende niveau) skrives efter hukommelsen. */
export const ORD: Record<Slags, (lv: number) => WordId[]> = {
  ord: (lv) => ([[], ['is', 'ko', 'fe', 'sol', 'tog', 'bus', 'mus'], ['sol', 'mus', 'kat', 'hus', 'hat', 'tog', 'bus', 'sko'], ['mus', 'kat', 'hus', 'fisk', 'bog', 'gris', 'sok', 'bro', 'ring'], ['fisk', 'hest', 'bog', 'maane', 'loeve', 'raev', 'sok', 'hane'], ['ugle', 'gris', 'stol', 'ring', 'skaal', 'broed', 'gave', 'hest', 'fisk'], ['ugle', 'stol', 'gave', 'hane', 'loeve', 'hest', 'gris', 'broed'], ['krone', 'kugle', 'lampe', 'drage', 'robot', 'banan', 'ugle', 'stol'], ['krone', 'kugle', 'lampe', 'drage', 'robot', 'svane', 'aeble', 'dukke']] as WordId[][])[lv],
  foerste: (lv) => (lv < 3 ? [...TRE, 'fisk', 'ko', 'is', 'gave', 'ring', 'robot', 'lampe', 'banan'] : [...FIRE, ...FEM]),
  mangler: (lv) => (lv < 4 ? TRE : lv < 6 ? [...TRE.slice(4), ...FIRE] : [...FIRE, ...FEM]), byg: (lv) => (lv < 5 ? TRE : lv < 7 ? FIRE : [...FIRE, ...FEM.filter((w) => spell(w).length === 5)]), laes: (lv) => (lv < 5 ? TRE : lv < 7 ? [...TRE, ...FIRE] : [...FIRE, ...FEM]),
};
const VOKAL = 'AEIOUYÆØÅ', LIGNER: Record<string, string> = { A: 'EO', B: 'DR', D: 'BO', E: 'IO', F: 'ET', G: 'CO', H: 'NK', I: 'AO', J: 'IL', K: 'HN', L: 'IT', M: 'NW', N: 'MH', O: 'IE', P: 'RF', R: 'LP', S: 'MF', T: 'FL', U: 'AE', V: 'AN', Y: 'AI', Æ: 'OU', Ø: 'AI', Å: 'EI' };
/* De to andre ligner på papiret, men aldrig i lyden: ellers er K og G i sok eller P og B i lampe et gæt. */
/** Bogstavet, der mangler, og de to andre at vælge imellem. Kun ét af de tre giver et ord, vi kender på billedet. */
export function hul(ord: string, lv: number): { i: number; valg: string[] } { const v = [...ord].map((c, i) => [c, i] as const), i = lv < 4 ? 0 : lv < 6 ? pick(v.filter(([c]) => VOKAL.includes(c)))[1] : pick(v)[1], ch = ord[i]; const ny = (c: string) => c !== ch && !WORDS.some((w) => spell(w).toUpperCase() === ord.slice(0, i) + c + ord.slice(i + 1)), lette = [...'BDFGHKLMNRSTV'].filter((c) => ny(c) && !LIGNER[ch]?.includes(c)), svaer = [...LIGNER[ch] ?? ''].filter(ny); return { i, valg: shuffle([ch, ...(lv < 4 ? sample(lette, 2) : [...svaer, ...sample(lette, 2)].slice(0, 2))]) }; }
/** Bogstaverne at bygge af: ordets egne og fra sjette niveau en eller to for mange. */
export function bunke(ord: string, lv: number): string[] { const eks = lv < 6 ? 0 : lv < 8 ? 1 : 2, l = shuffle([...ord, ...sample([...'ABDEFGHKLMNORSTUV'].filter((c) => !ord.includes(c)), eks)]); return l.slice(0, ord.length).join('') === ord ? l.reverse() : l; }
/** To andre billeder, der ligner i skrift: samme begyndelse, samme længde eller fælles bogstaver. */
export function andre(w: WordId): WordId[] { const a = spell(w), P = (b: string) => (a[0] === b[0] ? 3 : 0) + (a.length === b.length ? 1 : 0) + (a.at(-1) === b.at(-1) ? 1 : 0) + [...a].filter((c) => b.includes(c)).length * 0.4 + Math.random() * 1.4; return WORDS.filter((o) => o !== w && !spell(o).startsWith(a) && !a.startsWith(spell(o))).map((o) => [P(spell(o)), o] as const).sort((x, y) => y[0] - x[0]).slice(0, 2).map((q) => q[1]); }
interface Klods { id: string; node: Node }
interface Task { text: string[]; w: WordId | null; me: boolean }
const task = (t: string): Task | null => { const text = [...t.toUpperCase()].filter((c) => GLYPHS[c]); return text.length ? { text, me: t.toUpperCase() === 'ELIN', w: WORDS.find((w) => spell(w).toUpperCase() === text.join('')) ?? null } : null; };
/** Hvad ordet gør, når det bliver levende. */
type Act = 'hop' | 'lys' | 'fald' | 'loeb' | 'spring' | 'flyv' | 'voks';
const ACT: Partial<Record<WordId, Act>> = { is: 'fald', hat: 'fald', sko: 'fald', sok: 'fald', banan: 'fald', kugle: 'fald', sol: 'lys', maane: 'lys', lampe: 'lys', krone: 'lys', ring: 'lys', hjerte: 'lys', mus: 'loeb', tog: 'loeb', bus: 'loeb', kanin: 'loeb', raev: 'loeb', fisk: 'spring', fe: 'flyv', ugle: 'flyv', drage: 'flyv', ballon: 'flyv', ko: 'hop', kat: 'hop', gris: 'hop', hest: 'hop', hane: 'hop', loeve: 'hop', robot: 'hop' };
const VOICE: Partial<Record<WordId, () => void>> = { ko: sfx.moo, kat: sfx.meow, gris: sfx.oink, hest: () => { sfx.neigh(); sfx.clop(); }, hane: sfx.crow, tog: sfx.toot, bus: sfx.toot, fisk: sfx.splash, ugle: sfx.hoot, is: sfx.ice, sol: sfx.grow, maane: sfx.night, mus: () => { for (const at of [0, 0.14, 0.34]) tone(1900, { to: 2500, dur: 0.07, vol: 0.16, at }); }, drage: sfx.blow, fe: sfx.magic, kanin: sfx.boing, loeve: () => tone(130, { to: 85, type: 'sawtooth', dur: 0.8, vol: 0.14, attack: 0.08 }) };
const INKS = ['#ffd24a', '#ff8fc4', '#6fe0f2', '#9be86b', '#c9a4ff', '#ffa65c'];
const STEP = 6, TOL = 56, NEAR = 14, REACH = 20;   // punktafstand, hvor skævt fingeren må gå, og hvor mange punkter frem der ledes, når fingeren sættes ned, og når den er i gang
/** Bogstaver, der ser anderledes ud spejlvendt, og hvad Dryp kan finde på at skrive i stedet for andre. */
const TURNS = 'BCDEFGJKLNPRSZ', MIXED: Record<string, string> = { A: 'V', B: 'R', C: 'G', D: 'O', E: 'F', F: 'E', G: 'C', H: 'N', I: 'T', J: 'U', K: 'H', L: 'I', M: 'N', N: 'M', O: 'D', P: 'R', R: 'P', S: 'C', T: 'I', U: 'V', V: 'U', W: 'M', X: 'K', Y: 'V', Z: 'N', Æ: 'E', Ø: 'O', Å: 'A' };

interface Cur { ch: string; pts: Pt[][]; /** Stregens retning i hvert punkt. */ dir: Pt[][]; /** Er der allerede talt en fejl? */ miss?: boolean; p: number[]; si: number; c: string; k: number; x: number; y: number; /** Er vejen vist færdig? */ shown: boolean; stars: Pt[]; done: () => void }
/** got = er i gang med at skrive, carry = har gjort en streg færdig uden at løfte, run/back = hvor langt den er gået den rigtige og den forkerte vej. */
interface Pen { x: number; y: number; lost: number; run: number; back: number; got?: boolean; carry?: boolean; told?: boolean }
interface Slot { ch: string; x: number; k: number; c: string }

/** Tryllestaven: skriv store bogstaver ad en glitrende bane, og se ordet blive levende. */
export class Skriv extends Game {
  id = 'skriv' as const;
  rounds = 4; need = 3; maxLevel = 8;
  private box = { x: 0, y: 0, w: 0, h: 0 };
  private cur: Cur | null = null;
  private slots: Slot[] = [];
  private job!: Task;
  /** lane: banens synlighed, dot: startprikken, demo: stjernen skriver selv (0–1), row: rækken → det store ord. */
  private v = { lane: 1, dot: 1, demo: 0, row: 0, wink: 0, rest: 0 };
  private fairy!: Node; private fay = { happy: 0, cast: 0 };
  private pens = new Map<number, Pen>();
  /** Ordets niveau, om det skrives efter hukommelsen, og hvornår Dryp sidst sagde, hvor man begynder. */
  private lv = 1; private mem = false; private toldAt = -9;
  canTurn = true; private tur: DrypTur | null = null;
  /** Dryps bogstav: k = hvor meget der er skrevet, flip = -1 er spejlvendt. */
  private his: { ch: string; c: string; S: number; x: number; y: number; pts: Pt[]; ends: number[]; k: number; flip: number; a: number } | null = null;
  private wand = { x: 0, y: 0, on: 0 };
  private still = 0; private helped = false; private told = false; private said = false;
  private used: string[] = [];
  private rowIcon!: Node;
  private bubbles: { w: WordId | null; me: boolean; k: number }[] = [];
  private act: { w: WordId | null; me: boolean; kind: Act; t: number; x: number; y: number; k: number } | null = null;
  private falls: { x: number; y: number; vy: number; r: number; vr: number; s: number; f: (g: G) => void; n: number; wait: number }[] = [];
  /** Skrivefladen: tavlen uden feens hjørne. */
  private get ww() { return this.w - 218 - 190; }
  private get cx() { return this.box.x + this.ww / 2; }

  setup() {
    if (this.level >= 4 && (store.plays.skriv ?? 1) < 2) this.rounds = 2; // to ord er nok efter hukommelsen; den tredje runde er ellers Dryps, og der skrives kun ét bogstav
    this.box = { x: 218, y: 82, w: this.w - 218 - 46, h: this.h - 82 - 26 };
    this.fairy = this.add((g, n) => { const t = this.t; g.translate(0, Math.sin(t * 1.9) * 9); g.rotate(-this.fay.cast * 0.16); FIGS.blomsterfe.draw(g, { t, air: true, happy: this.fay.happy > 0 || this.fay.cast > 0.2, open: this.talk && speaking ? 0.35 + Math.abs(Math.sin(t * 13)) * 0.6 : 0, look: this.look(n) }); }, { x: this.w - 122, y: this.h * 0.45, z: 20, scale: 0.92, hitW: 170, hitH: 220, hitY: -110, tag: 'fe' });
    this.fairy.onDown = () => { this.fay.happy = 1; void this.tell('skriv.pust'); fx.sparkle(this.fairy.x - 60, this.fairy.y - 120, '#ff8fc4', 10, 200); };
    this.add((g) => this.top(g), { z: 100 });
    this.rowIcon = this.add((g) => { if (this.job?.w) { g.globalAlpha *= 0.55; sprite(g, 'skico' + this.job.w, 130, 130, (q) => icon(q, this.job.w!)); } }, { x: 0, y: this.rowY, z: 5, scale: 0, hitW: 130, hitH: 130, tag: 'ord' });
    this.rowIcon.onDown = () => { if (this.job.w) void say(word(this.job.w)); };
  }
  private look(n: Node) { const f = this.pens.size ? this.wand : { x: this.cx, y: this.h * 0.5 }; return { x: clamp((f.x - n.x) / 260, -1, 1), y: clamp((f.y - n.y + 150) / 260, -1, 1) }; }
  private talk = false;
  private async tell(...l: Line[]) { this.talk = true; await this.after(say(...l)); this.talk = false; }
  private get rowY() { return this.box.y + 66; }

  private slags: Slags = 'ord'; private klodser: Klods[] = []; private valgt: ((k: Klods) => void) | null = null; private rigtig: (id: string) => boolean = () => false; private fejl: () => Line[] = () => [];
  private choose(i: number): Task {
    this.slags = 'ord';
    const n = store.plays.skriv ?? 1, lv = this.level, fresh = (t: Task | null): t is Task => !!t && !this.used.includes(t.text.join(''));
    if (i === 0 && (n === 1 || n % 4 === 0)) return task('ELIN')!;
    // Hvert spil har plads til ét af familiens egne ord
    if (i === 1) { const own = store.ownWords.map(task).filter(fresh).filter((t) => t.text.length <= 8); if (own.length) return pick(own); }
    if (!this.turn) this.slags = opgave('skriv', TYPER, lv);
    const f = ORD[this.slags](lv).filter((w) => fresh(task(spell(w)))); return task(spell(nyt('skriv.ord', f)))!;
  }

  async round(i: number) {
    const t = (this.job = this.choose(i)); const sl = this.slags; this.mem = this.level >= 4 && (sl === 'ord' ? t.text.length <= (this.level > 6 ? 5 : 4) : sl !== 'laes'); const lv = (this.lv = this.mem ? this.level : Math.min(3, this.level)); this.used.push(t.text.join('')); this.treat = t.w; this.v.row = 0; this.act = null;
    const sz = Math.min(0.74, (this.ww - 230) / t.text.reduce((s, c) => s + GLYPHS[c].w + 22, 0)), W = t.text.reduce((s, c) => s + (GLYPHS[c].w + 22) * sz, 0);
    let x = this.cx - W / 2 + (t.w ? 62 : 0); this.rowS = sz;
    this.rowIcon.x = x - 74; this.rowIcon.scale = 0; this.rowIcon.enabled = !!t.w && sl !== 'laes'; if (this.rowIcon.enabled) void this.tween(this.rowIcon, { scale: 0.74 }, 0.45, ease.back);
    const cs = sample(INKS, INKS.length);
    this.slots = t.text.map((ch, k) => { const w = (GLYPHS[ch].w + 22) * sz, s = { ch, x: x + w / 2, k: 0, c: cs[k % cs.length] }; x += w; return s; });
    const what: Line[] = t.me ? ['skriv.dit'] : t.w ? ['skriv.ordet', word(t.w)] : [];
    if (this.turn) { await this.dryps(t, lv); return this.magic(i); }
    if (sl !== 'ord' && t.w) { await this.proeve(sl, t.w, lv, i); return this.magic(i); }
    for (let k = 0; k < t.text.length; k++) {
      const first = !k && !i, hello: Line[] = first && (store.plays.skriv ?? 1) <= 2 ? ['skriv.velkommen'] : [];
      if (!k) { const l: Line[] = [...what, ...(lv < 4 ? (i ? [] : ['skriv.foelg'] as Line[]) : [])]; const o: Line[] = l.length ? l : ['skriv.foelg']; void this.ask(...hello, ...o); this.prompt = o; }
      await this.write(k, lv);
    }
    await this.magic(i);
  }
  private rowS = 0.7;
  // ---- Find, byg og læs ----
  private async proeve(sl: Slags, w: WordId, lv: number, i: number) {
    const S = this.slots, ord = S.map((s) => s.ch).join(''), giv = async (f: (k: number) => boolean) => { await this.wait(0.35); for (const [k, s] of S.entries()) if (f(k)) { s.k = 1; this.hop[k] = 1; bell(523 * 2 ** (k / 5), 0.18); await this.wait(0.13); } };
    if (!i && (store.plays.skriv ?? 1) <= 2) await this.tell('skriv.velkommen');
    if (sl === 'foerste') { await giv((k) => k > 0); this.prompt = ['skriv.foerste', word(w)]; void this.ask(...this.prompt); await this.write(0, lv); }
    else if (sl === 'mangler') {
      const h = hul(ord, this.level); await giv((k) => k !== h.i); this.laeg(h.valg); void this.ask(word(w), 'skriv.mangler'); this.prompt = [word(w), 'skriv.mangler'];
      const k = await this.tag((id) => id === ord[h.i], () => ['skriv.lyt', word(w)]); await this.flyv(k, h.i); S[h.i].k = 0; this.ryd(); void this.ask('skriv.skrivdet'); await this.write(h.i, lv);
    } else if (sl === 'byg') {
      this.laeg(bunke(ord, this.level)); void this.ask('skriv.byg', word(w)); this.prompt = ['skriv.byg', word(w)];
      for (const [k, s] of S.entries()) { const q = await this.tag((id) => id === s.ch, () => ['skriv.lyt', ...(this.mistakes > 1 && name(s.ch) ? [name(s.ch)!] : [word(w)])]); sfx.yes(k * 2); const nm = name(s.ch); if (nm) void say(nm); await this.flyv(q, k); }
      this.ryd(); await this.after(say(word(w))); await this.wait(0.3);
      // Et bogstav flyver væk igen og skal skrives efter hukommelsen
      const vk = sample(S.map((_, k) => k), this.level > 6 ? 2 : 1).sort((a, b) => a - b); for (const k of vk) { S[k].k = 0; fx.sparkle(S[k].x, this.rowY, S[k].c, 14, 260); } sfx.whoosh(); void this.ask('skriv.vaek'); for (const k of vk) await this.write(k, lv);
    } else {
      const n = Math.min(this.level < 5 ? 1 : 2, S.length - 1), vk = sample(S.map((_, k) => k), n).sort((a, b) => a - b); await giv((k) => !vk.includes(k)); void this.ask('skriv.laes'); for (const k of vk) await this.write(k, lv);
      this.laeg(shuffle([w, ...andre(w)]), true); void this.ask('skriv.hvad'); this.prompt = ['skriv.hvad']; const k = await this.tag((id) => id === w, () => ['skriv.nej']); fx.sparkle(k.node.x, k.node.y, '#fff3b0', 16, 300); await this.tween(k.node, { scale: 1.25 }, 0.25, ease.back); this.ryd();
    }
  }
  /** Lægger klodser på tavlen: bogstaver eller billeder. */
  private laeg(ids: string[], billeder = false) {
    this.ryd(); const to = ids.length > 5, A = to ? Math.ceil(ids.length / 2) : ids.length, dx = billeder ? Math.min(206, this.ww / 3) : Math.min(152, this.ww / A), y = this.box.y + this.box.h * (to ? 0.45 : 0.56);
    this.klodser = ids.map((id, i) => { const r = to && i >= A ? 1 : 0, c = r ? ids.length - A : A, j = r ? i - A : i, q: Klods = { id, node: null! }, x = this.cx + (j - (c - 1) / 2) * dx, y0 = y + r * 156;
      q.node = this.add((g) => klods(g, id, billeder), { x, y: y0, z: 110, scale: 0, hitW: billeder ? 170 : 132, hitH: billeder ? 170 : 132, tag: 'klods:' + id + i }); q.node.update = () => { if (!q.node.enabled) return; q.node.y = y0 + Math.sin(this.t * 1.8 + i * 1.3) * 5; q.node.rot = Math.sin(this.t * 1.4 + i * 2) * 0.03; }; q.node.onDown = () => this.trykKlods(q); void this.tween(q.node, { scale: 1 }, 0.4, ease.back, i * 0.07); return q; });
  }
  private tag(ok: (id: string) => boolean, fejl: () => Line[]) { this.rigtig = ok; this.fejl = fejl; this.hint = () => { const k = this.klodser.find((q) => q.node.enabled && ok(q.id)); return k ? { from: k.node } : null; }; return new Promise<Klods>((f) => (this.valgt = f)); }
  private trykKlods(k: Klods) {
    if (!this.valgt) return; const nm = k.id.length === 1 ? name(k.id) : null;
    if (this.rigtig(k.id)) { const f = this.valgt; this.valgt = this.hint = null; k.node.enabled = false; f(k); return; }
    void (async () => { for (const r of [0.14, -0.12, 0.07, 0]) await this.tween(k.node, { rot: r }, 0.08); })(); this.wrong(...(nm && this.mistakes < 2 ? [nm] : []), ...this.fejl());
    if (this.slags !== 'byg') { k.node.enabled = false; void this.tween(k.node, { alpha: 0.3 }, 0.3); } if (this.mistakes > 1) this.klodser.find((q) => q.node.enabled && this.rigtig(q.id))?.node.poke(9); if (this.mistakes > 2) this.idle = 9;
  }
  private async flyv(k: Klods, i: number) { const s = this.slots[i]; k.node.z = 130; await this.tween(k.node, { x: s.x, y: this.rowY, scale: this.rowS * 0.8, rot: 0 }, 0.36, ease.inOut); k.node.dead = true; this.klodser = this.klodser.filter((q) => q !== k); s.k = 1; this.hop[i] = 0.7; fx.sparkle(s.x, this.rowY, s.c, 8, 160); }
  private ryd() { for (const k of this.klodser) { k.node.enabled = false; void this.tween(k.node, { scale: 0 }, 0.2, ease.in).then(() => { k.node.dead = true; }); } this.klodser = []; }
  /** Dryp skriver ét bogstav i ordet, tit spejlvendt eller et helt andet. Barnet dømmer og skriver det rigtige. */
  private async dryps(t: Task, lv: number) {
    const ok = Math.random() < 0.34, odd = t.text.flatMap((c, k) => (TURNS.includes(c) ? [k] : [])), mir = !ok && odd.length > 0 && Math.random() < 0.65, k = odd.length ? pick(odd) : Math.floor(Math.random() * t.text.length), me = this.slots[k], ch = ok || mir ? me.ch : MIXED[me.ch], nm = name(me.ch);
    this.host.enabled = false; void this.after(say('tur.nu')); await this.wait(0.8);
    for (const [j, s] of this.slots.entries()) if (j !== k) { s.k = 1; this.hop[j] = 1; bell(523 * 2 ** (j / 4), 0.2); await this.wait(0.3); }
    await quiet(this, 5); await this.after(say(...(t.me ? ['skriv.dit'] : ['skriv.ordet', word(t.w!)]) as Line[]));
    const gl = GLYPHS[ch], S = 2.75, x = this.cx - (gl.w * S) / 2, y = this.box.y + 146, ss = gl.s.map((s) => walk(s.map((p, j) => ({ x: x + p.x * S + Math.sin(j * 0.42 + 1) * 5, y: y + p.y * S })), STEP)), h = (this.his = { ch, c: me.c, S, x, y, pts: ss.flat(), ends: ss.map((_, j) => ss.slice(0, j + 1).reduce((n, q) => n + q.length, 0)), k: 0, flip: mir ? -1 : 1, a: 1 });
    this.dryp.react('point', 3); if (nm) void say(nm); const notes = async () => { for (let j = 0; h.k < 1; j++) { tone(392 * 2 ** ([0, 2, 4, 7, 9, 12][j % 6] / 12), { dur: 0.2, vol: 0.12 }); await this.wait(0.13); } }; void notes();
    await this.tween(h, { k: 1 }, 0.5 + gl.s.length * 0.5, ease.inOut); sfx.snap(); this.host.enabled = true;
    const d = (this.tur = new DrypTur(this, ok)); this.hint = nod(d); const dom = d.judge(this.cx, this.box.y + this.box.h - 98); void this.ask(...(nm ? [nm] : []), 'tur.rigtigt');
    const good = await dom; this.tur = this.hint = null;
    if (ok) { this.his = null; this.from = { ch, k: S, x, y } as Cur; me.k = 0.001; await this.tween(me, { k: 1 }, 0.55, ease.inOut); return; }
    // Vis forskellen: det spejlvendte vender sig om, og det forkerte bogstav falder af
    sfx.whoosh(); if (mir) { await this.tween(h, { flip: 1 }, 0.7, ease.inOut); await this.wait(good ? 0.1 : 0.6); } void this.tween(h, { a: 0, y: h.y + (mir ? 0 : 200) }, 0.4, ease.in).then(() => (this.his = null)); await this.wait(0.3);
    void this.ask(...(nm ? [nm] : []), ...(lv < 4 ? ['skriv.foelg'] as Line[] : [])); await this.write(k, lv);
  }

  /** Ét bogstav. Er færdigt, når alle streger er skrevet. */
  private write(k: number, lv: number): Promise<void> {
    const ch = this.slots[k].ch, gl = GLYPHS[ch], top = this.box.y + 142, S = Math.min(4.25, (this.box.y + this.box.h - 48 - top) / 100), x = this.cx - (gl.w * S) / 2, y = top + ((this.box.y + this.box.h - 48 - top) - 100 * S) / 2;
    this.helped = false; this.still = 0; const mem = this.mem;
    return new Promise((done) => {
      const pts = gl.s.map((s) => walk(s.map((p) => ({ x: x + p.x * S, y: y + p.y * S })), STEP)), dir = pts.map((a) => a.map((_, i) => { const p = a[Math.max(0, i - 2)], q = a[Math.min(a.length - 1, i + 2)], d = dist(p.x, p.y, q.x, q.y); return d > 1 ? { x: (q.x - p.x) / d, y: (q.y - p.y) / d } : { x: 0, y: 0 }; }));
      const cur: Cur = { ch, pts, dir, p: gl.s.map(() => 0), si: 0, c: this.slots[k].c, k: S, x, y, shown: !mem, stars: mem ? gl.s.flatMap((s) => stars(s, lv === 4)).map((p) => ({ x: x + p.x * S, y: y + p.y * S })) : [], done };
      this.cur = cur; Object.assign(this.v, { lane: 0, dot: 0, demo: 0 });
      const s0 = cur.pts[0][0]; if (!this.wand.on) Object.assign(this.wand, s0);
      void this.tween(this.v, { lane: 1 }, 0.25);
      if (!mem) void this.tween(this.v, { dot: 1 }, 0.3);
      else {
        // Vis vejen én gang, og lad den så forsvinde. Begynder barnet før tid, springes resten over.
        void this.tween(this.v, { demo: 1 }, 0.5 + 0.32 * gl.s.length, ease.inOut, 0.15).then(() => { if (this.cur !== cur || cur.shown) return; cur.shown = true; void this.fade(lv); if (!this.told) { this.told = true; void quiet(this, 9).then(() => { if (this.cur === cur && !this.pens.size && !cur.p.some((p) => p > 3)) void this.ask('skriv.selv'); }); } });
      }
      this.hint = () => { const c = this.cur; if (!c || !c.shown) return null; const a = c.pts[c.si], p = c.p[c.si]; return { from: a[p], to: a[Math.min(a.length - 1, p + 45)] }; };
    });
  }
  private fade(lv: number) { this.v.demo = 0; this.still = 0; void this.tween(this.v, { dot: lv === 4 ? 1 : 0 }, 0.3); return this.tween(this.v, { lane: 0 }, 0.45); }
  /** Går hukommelsen i stå, dukker vejen op igen. */
  private help() { if (this.helped || !this.cur) return; this.helped = true; this.mistakes++; sfx.tick(); this.dryp.react('point', 1.4); void this.tween(this.v, { lane: 1, dot: 1 }, 0.5); }

  // ---- Fingeren ----
  rawDown(id: number, x: number, y: number) { this.pens.set(id, { x, y, lost: 0, run: 0, back: 0 }); if (!this.wand.on) { this.wand.x = x; this.wand.y = y; } this.pen(id, x, y); return true; }
  rawMove(id: number, x: number, y: number) { if (this.pens.has(id)) this.pen(id, x, y); }
  rawUp(id: number) {
    const f = this.pens.get(id), c = this.cur; if (!f) return; this.pens.delete(id); if (!c) return;
    if (f.got && c.pts[c.si].length - 1 - c.p[c.si] <= 9) { this.stroke(); return; } // næsten i mål er i mål
    if (f.told || f.lost < (f.got ? 170 : 100)) return;
    if (this.mem) this.help(); else if (!f.got) { if (!f.carry) this.show(c); } else if (!this.said && !speaking) { this.said = true; void say('skriv.roligt'); }
  }
  private pen(id: number, x: number, y: number) {
    const f = this.pens.get(id)!, c = this.cur, d = dist(x, y, f.x, f.y); this.wand.x = x; this.wand.y = y; this.wand.on = 0.25;
    if (!c) return;
    if (!c.shown) { c.shown = true; void this.tween(this.v, { demo: 0 }, 0.01); void this.fade(this.lv); }
    if (d < 7) return; // små rystelser har ingen retning
    // Store spring deles op, så også en hurtig finger følger stregen rundt om hjørnerne
    const n = Math.ceil(d / 14), x0 = f.x, y0 = f.y; f.x = x; f.y = y;
    for (let i = 1; i <= n && this.cur === c; i++) this.feel(f, c, lerp(x0, x, i / n), lerp(y0, y, i / n), (x - x0) / d, (y - y0) / d, d / n);
  }
  /** Nærmeste punkt på streg k mellem a og b, hvor fingeren går samme vej som stregen (way = 1) eller imod den (-1). */
  private seek(c: Cur, k: number, a: number, b: number, x: number, y: number, ux: number, uy: number, way: 1 | -1, min: number) {
    let i = -1, d = Infinity, dot = 0; for (let j = Math.max(0, a); j <= Math.min(b, c.pts[k].length - 1); j++) { const v = c.dir[k][j], q = c.pts[k][j], z = (v.x * ux + v.y * uy) * way; if (z < min) continue; const e = dist(x, y, q.x, q.y); if (e < d) { d = e; i = j; dot = z; } }
    return { i, d, dot };
  }
  /** Fingeren er rykket et lille stykke i retningen (ux, uy). Stregen fyldes kun, når den går samme vej. */
  private feel(f: Pen, c: Cur, x: number, y: number, ux: number, uy: number, step: number) {
    const far = f.got ? REACH : NEAR, todo = c.pts.map((_, k) => k).filter((k) => c.p[k] < c.pts[k].length - 1); let m = this.seek(c, c.si, c.p[c.si] + 1, c.p[c.si] + far, x, y, ux, uy, 1, 0.2);
    // Barnet må gerne tage en anden streg først
    for (const k of todo) if (k !== c.si) { const q = this.seek(c, k, c.p[k] + 1, c.p[k] + NEAR, x, y, ux, uy, 1, 0.5); if (q.d < 34 && q.d < m.d - 14 && q.dot > m.dot) { c.si = k; m = q; } }
    if (m.d <= TOL) { f.run += step; if (!f.got && f.run < 20) return; f.lost = f.back = 0; f.got = true; this.still = 0; this.fillTo(c, m.i); if (m.i >= c.pts[c.si].length - 4) { this.stroke(); f.got = false; f.carry = true; } return; }
    f.lost += step; f.run = Math.max(0, f.run - step * 2); if (Math.random() < 0.3) this.glitter(x, y, '#fffaf0', 1);
    if (f.carry || f.told) return;
    // Baglæns: fingeren følger en streg, der mangler, men den forkerte vej, og ikke bare hen over noget, der er skrevet
    let bad = Infinity, at = c.si, near = Infinity;
    for (const k of todo) { const q = this.seek(c, k, c.p[k], 999, x, y, ux, uy, -1, 0.5); if (q.d < bad) { bad = q.d; at = k; } near = Math.min(near, this.seek(c, k, c.p[k], 999, x, y, ux, uy, 1, 0.2).d); }
    for (const [k, p] of c.p.entries()) if (p > 3) for (let j = 0; j <= p; j += 2) near = Math.min(near, dist(x, y, c.pts[k][j].x, c.pts[k][j].y));
    f.back = bad < 48 && bad < near - 4 ? f.back + step : Math.max(0, f.back - step); if (f.back > 30) f.got = false;
    if (f.back > Math.min(70, c.pts[at].length * STEP * 0.35)) { f.told = true; if (c.p[c.si] < 3) c.si = at; if (!c.miss) { c.miss = true; this.mistakes++; } this.show(c); }
  }
  /** Prikken vinker, og Dryp siger, hvor man begynder. */
  private show(c: Cur) {
    this.v.wink = 1; void this.tween(this.v, { wink: 0 }, 1.6, ease.lin); void this.tween(this.v, { dot: 1 }, 0.2); this.dryp.react('point', 1.4); this.still = 0; bell(784, 0.16); bell(988, 0.14, 0.12);
    if (speaking || this.t - this.toldAt < 5) return; this.toldAt = this.t; void say(c.pts[c.si][c.p[c.si]].y < c.y + 30 * c.k ? 'skriv.oppe' : 'skriv.prik');
  }
  /** Fylder stregen til punkt n. Melodien stiger med, så det at skrive lyder af noget. */
  private fillTo(c: Cur, n: number) {
    const a = c.pts[c.si], was = c.p[c.si]; c.p[c.si] = n;
    for (let i = was + 1; i <= n; i++) if (i % 5 === 0) { const st = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; tone(392 * 2 ** (st[Math.floor((i / a.length) * 10.9)] / 12), { dur: 0.22, vol: 0.13 }); }
    this.glitter(a[n].x, a[n].y, c.c, 2);
  }
  private glitter(x: number, y: number, c: string, n: number) { for (let i = 0; i < n; i++) fx.emit({ x: x + rand(16, -16), y: y + rand(16, -16), vx: rand(60, -60), vy: rand(20, -70), g: 190, life: rand(0.9, 0.4), size: rand(18, 8), color: i % 2 ? '#fffaf0' : c, kind: i % 2 ? 'dot' : 'star', drag: 0.3 }); }
  private stroke() {
    const c = this.cur!, a = c.pts[c.si], e = a[a.length - 1]; c.p[c.si] = a.length - 1; fx.sparkle(e.x, e.y, c.c, 8, 200); bell(784, 0.22, 0, 0.6);
    const left = c.p.findIndex((p, k) => p < c.pts[k].length - 1);
    if (left >= 0) { c.si = left; if (this.v.lane > 0.5) this.v.dot = 0, void this.tween(this.v, { dot: 1 }, 0.25); return; }
    // Hele bogstavet
    this.cur = null; this.hint = null; const s = this.slots.find((q) => !q.k && q.ch === c.ch)!, last = this.slots.filter((q) => !q.k).length === 1, nm = name(c.ch);
    for (let i = 0; i < c.pts.length; i++) for (let j = 0; j < c.pts[i].length; j += 14) this.glitter(c.pts[i][j].x, c.pts[i][j].y, c.c, 1);
    bell(1047, 0.25, 0.08); bell(1319, 0.2, 0.16); this.dryp.react('cheer', 0.7); this.fay.happy = 0.9; this.from = c;
    void this.after(say(...(nm ? [nm] : []), ...(!this.next && !last ? (this.next = true, ['skriv.naeste'] as Line[]) : [])));
    s.k = 0.001; void this.tween(s, { k: 1 }, 0.55, ease.inOut).then(() => { bell(1568, 0.14); });
    void this.wait(last ? 0.6 : 0.3).then(() => (last ? quiet(this, 2) : undefined)).then(() => c.done());
  }
  private next = false; private own = false;
  /** Hvor det færdige bogstav flyver fra. */
  private from: Cur | null = null;

  // ---- Magien ----
  private async magic(i: number) {
    const t = this.job, w = t.w, x = this.cx, y = this.box.y + this.box.h * 0.36;
    void this.tween(this.rowIcon, { scale: 0 }, 0.3); void this.tween(this.v, { row: 1 }, 0.6, ease.inOut);
    void this.tween(this.fay, { cast: 1 }, 0.3);
    if (i !== 1) await this.tell('skriv.pust'); else await this.wait(0.55);
    for (let k = 0; k < 14; k++) fx.emit({ x: lerp(this.fairy.x - 60, x, k / 14), y: lerp(this.fairy.y - 110, y, k / 14) - Math.sin((k / 14) * 3) * 60, vy: -20, g: 90, life: 0.4 + k * 0.05, size: 18, color: pick(INKS), kind: 'star' });
    this.right(x, y); sfx.magic(); fx.sparkle(x, y, '#fff3b0', 26, 520);
    if (!w || !this.own) this.making = { k: 'skilt', text: t.text.join('') }; this.own ||= !w; // Eget navn og familiens ord vinder
    this.act = { w, me: t.me, kind: w ? ACT[w] ?? 'voks' : 'lys', t: 0, x, y, k: 0 }; void this.tween(this.act, { k: 1 }, 0.7, ease.elastic); void this.tween(this.fay, { cast: 0 }, 0.6); this.fay.happy = 3;
    if (w) VOICE[w]?.();
    if (t.me) { sfx.neigh(); this.rain(); } else if (!w) { fx.hearts(x, y, 16); this.shower(22, (g) => { g.fillStyle = '#ff8fc4'; g.beginPath(); heartPath(g, 20); g.fill(); }, 1); }
    else if (this.act.kind === 'fald') this.shower(12, (g) => sprite(g, 'skico' + w, 130, 130, (q) => icon(q, w)), 0.62);
    else if (this.act.kind === 'voks') { sfx.boing(); fx.puff(x, y + 90, '#ffffff', 12); }
    this.slots.forEach((s, k) => { s.k = 1; void this.wait(0.5 + k * 0.12).then(() => { this.hop[k] = 1; bell(523 * 2 ** ([0, 4, 7, 12, 16, 19, 24, 28][k % 8] / 12), 0.2); }); });
    const talk = this.after(say(...(t.me ? ['skriv.elin'] : w ? ['skriv.der', word(w)] : [pick(['yes3', 'yes2'] as const)]) as Line[]));
    await Promise.all([talk, this.wait(t.me ? 3 : 2.2)]);
    // Ordet bliver hos feen resten af spillet
    const b = { w, me: t.me, k: 0 }; this.bubbles.push(b); void this.tween(this.act, { k: 0 }, 0.3); void this.tween(this.v, { row: 2 }, 0.3); this.falls = this.falls.filter((f) => f.n > 0); sfx.pop();
    void this.tween(b, { k: 1 }, 0.6, ease.back); await this.wait(0.25); this.slots = [];
  }
  private hop: number[] = [];
  private shower(n: number, f: (g: G) => void, s: number) { for (let i = 0; i < n; i++) this.falls.push({ x: this.box.x + 40 + ((i * 0.618) % 1) * (this.box.w - 80), y: -80, vy: 60, r: rand(0.5, -0.5), vr: rand(2, -2), s: s * rand(1.1, 0.75), f, n: 0, wait: i * 0.09 }); }
  /** ELIN: det regner med ponyer og hjerter. */
  private rain() {
    const kinds = ['pony', 'enhjoerning', 'festpony', 'ispony'] as const;
    for (let i = 0; i < 11; i++) { const k = kinds[i % 4]; this.falls.push({ x: 60 + ((i * 0.618 + 0.1) % 1) * (this.w - 120), y: -120, vy: 40, r: rand(0.4, -0.4), vr: rand(1.4, -1.4), s: rand(0.62, 0.46), f: (g) => sprite(g, 'skpony' + k, 260, 280, (q) => { q.translate(0, 120); FIGS[k].draw(q, { t: 1, happy: true, open: 0.5, walk: 1 }); }), n: 0, wait: i * 0.13 }); }
    for (let i = 0; i < 5; i++) void this.wait(i * 0.4).then(() => fx.hearts(rand(this.w - 120, 120), rand(this.h * 0.6, this.h * 0.3), 5));
  }

  update(dt: number) {
    const v = this.wand, c = this.cur; v.on -= this.pens.size ? 0 : dt; this.fay.happy = Math.max(0, this.fay.happy - dt); if (this.act) this.act.t += dt;
    this.hop = this.hop.map((h) => Math.max(0, (h ?? 0) - dt * 2.2));
    if (c && v.on <= 0) { v.on = 0; const a = c.pts[c.si][c.p[c.si]], k = 1 - Math.exp(-7 * dt); v.x = lerp(v.x, a.x + 54, k); v.y = lerp(v.y, a.y + 50, k); }
    if (this.fay.cast > 0.3 && !this.act) for (let i = 0; i < 2; i++) { const a = this.t * 7 + i * Math.PI, R = 150 * (0.4 + 0.6 * Math.abs(Math.sin(this.t * 2.2))); fx.emit({ x: this.cx + Math.cos(a) * R, y: this.box.y + this.box.h * 0.36 + Math.sin(a) * R * 0.8, vx: -Math.cos(a) * 90, vy: -Math.sin(a) * 90, life: 0.8, size: rand(20, 10), color: pick(INKS), kind: 'star' }); }
    if (c?.stars.length && c.shown && !this.helped) { this.still += dt; if (this.still > (this.lv === 4 ? 4.5 : 6)) this.help(); }
    const busy = [...this.pens.values()].some((p) => p.got && p.lost < 40); this.v.rest = clamp(this.v.rest + (busy ? -dt * 6 : dt * 2.5));
    for (const f of this.falls) {
      if ((f.wait -= dt) > 0) continue;
      f.vy += 900 * dt; f.y += f.vy * dt; f.r += f.vr * dt; const gr = this.h - 40;
      if (f.y > gr && f.vy > 0) { f.n++; if (f.n < 3) { f.y = gr; f.vy *= -0.5; f.vr *= -0.6; if (f.n === 1) { sfx.tick(); if (f.s > 0.4) f.x > this.w / 2 ? fx.puff(f.x, gr, '#ffffff', 2) : 0; } } }
    }
    this.falls = this.falls.filter((f) => f.y < this.h + 200);
  }

  // ---- Tegning ----
  drawBack(g: G) {
    super.drawBack(g); const b = this.box, t = this.t;
    g.save(); g.translate(b.x + b.w / 2, b.y + b.h / 2); sprite(g, 'sktavle' + b.w + b.h, b.w + 110, b.h + 110, (q) => slate(q, b.w, b.h)); g.restore();
    for (let i = 0; i < 9; i++) { const x = b.x + 40 + ((i * 0.618) % 1) * (b.w - 80), y = b.y + 60 + ((i * 0.37) % 1) * (b.h - 120), a = Math.max(0, Math.sin(t * 1.3 + i * 2.1)); if (a > 0.02) { g.save(); g.globalAlpha = a * 0.5; g.translate(x, y); starPath(g, 6, 0.3, 4); g.fillStyle = '#fff'; g.fill(); g.restore(); } }
    this.bubbles.forEach((q, i) => { g.save(); g.translate(this.w - 118, this.h - 92 - i * 114 + Math.sin(t * 1.7 + i) * 3); g.scale(q.k, q.k); bubble(g, () => { if (q.w) { g.scale(0.66, 0.66); sprite(g, 'skico' + q.w, 130, 130, (z) => icon(z, q.w!)); } else if (q.me) { g.translate(0, 38); g.scale(0.32, 0.32); drawElin(g, { t, happy: true }); } else { g.fillStyle = PAL.pink; g.beginPath(); heartPath(g, 26); g.fill(); } }); g.restore(); });
  }
  private top(g: G) {
    const c = this.cur, v = this.v, t = this.t;
    if (this.act?.kind === 'lys' || this.act?.me) this.rays(g);
    if (c) this.letter(g, c);
    if (this.his) { // Dryps bogstav
      const h = this.his, n = Math.floor(h.k * h.pts.length); g.save(); g.globalAlpha = h.a; g.translate(this.cx, h.y - this.box.y - 146); g.scale(h.flip, 1); g.translate(-this.cx, 0);
      ink(g, path((q) => { let from = 0; for (const e of h.ends) { if (n > from) trace(q, h.pts.slice(from, Math.min(e, n))); from = e; } }), h.c, 12 * h.S); if (h.k < 1 && n) this.wandAt(g, h.pts[n - 1].x, h.pts[n - 1].y); g.restore();
    }
    this.row(g);
    if (this.act) this.actor(g);
    for (const f of this.falls) if (f.wait <= 0) { g.save(); g.translate(f.x, f.y - 40 * f.s); g.rotate(f.r); g.scale(f.s, f.s); f.f(g); g.restore(); }
    if (c && v.demo <= 0) this.wandAt(g, this.wand.x, this.wand.y + (this.wand.on > 0 ? 0 : Math.sin(t * 3) * 3));
  }
  private letter(g: G, c: Cur) {
    const v = this.v, t = this.t, W = 12 * c.k, lv = this.lv, all = path((q) => { for (const s of c.pts) trace(q, s); }); g.lineCap = g.lineJoin = 'round';
    const lane = v.lane * (lv >= 3 && !this.helped && lv < 4 ? 0.42 : 1);
    if (lane > 0.01) {
      g.save(); g.globalAlpha = lane; g.strokeStyle = '#8d80d6'; g.lineWidth = W * 1.62; g.stroke(all); g.strokeStyle = '#5b4fa8'; g.lineWidth = W * 1.4; g.stroke(all);
      if (lv < 3 || lv > 3 || this.helped) { g.strokeStyle = 'rgba(255,250,240,.6)'; g.lineWidth = 5; g.setLineDash([1, 22]); g.stroke(all); g.setLineDash([]); }
      g.restore();
    }
    if (v.demo > 0) { // Stjernen skriver selv, streg for streg
      const n = c.pts.reduce((s, p) => s + p.length, 0); let left = v.demo * n; g.save(); g.globalAlpha = 0.8;
      for (const p of c.pts) { const k = Math.min(p.length, Math.floor(left)); if (k > 0) { ink(g, path((q) => trace(q, p, k)), light(c.c, 0.3), W * 0.6); if (k < p.length) this.wandAt(g, p[k].x, p[k].y); } left -= p.length; if (left <= 0) break; }
      g.restore(); return;
    }
    // Efter hukommelsen: kun et stjernebillede står tilbage, så barnet ved, hvor bogstavet er
    if (c.shown) c.stars.forEach((s, i) => { g.save(); g.globalAlpha = (1 - v.lane) * (0.75 + Math.sin(t * 3 + i * 2) * 0.25); g.translate(s.x, s.y); g.rotate(Math.sin(t + i) * 0.2); starPath(g, 17, 0.34, 4); g.fillStyle = '#fffaf0'; g.fill(); g.restore(); });
    c.pts.forEach((p, k) => { if (c.p[k] > 0) { ink(g, path((q) => trace(q, p, c.p[k] + 1)), c.c, W); this.twinkle(g, p, c.p[k], k); } });
    const a = c.pts[c.si], p = c.p[c.si];
    // Stjernen løber foran og viser retningen
    if (v.lane > 0.3 && (lv < 3 || this.helped || this.idle > 2.2)) {
      const go = this.pens.size > 0 && this.wand.on > 0, far = a.length - 1 - p, u = (t % 1.7) / 1.25, i = go ? Math.min(a.length - 1, p + 14 + Math.round(Math.sin(t * 7) * 2)) : p + Math.round(Math.min(far, 70) * ease.inOut(clamp(u)));
      for (let k = 5; k >= 0; k--) { const j = Math.max(p, i - k * 4), z = a[Math.min(j, a.length - 1)]; if (z) { g.save(); g.globalAlpha = (go ? 0.9 : clamp(Math.min(u * 6, (1.36 - u) * 6))) * (k ? 0.32 - k * 0.05 : 1); g.translate(z.x, z.y); g.rotate(t * 2); starPath(g, k ? 13 - k : 21); g.fillStyle = k ? '#fff3b0' : '#fffaf0'; g.fill(); g.restore(); } }
    }
    // Den grønne prik er der, hvor fingeren skal sættes: ved begyndelsen, og hvor man slap
    const dot = v.dot * (p < 3 ? 1 : v.rest); if (dot > 0.01) { const s = a[p], w = v.wink * Math.abs(Math.sin(v.wink * 13)), r = (25 + Math.sin(t * 5) * 3) * (p < 3 ? 1 : 0.8) * (1 + w * 0.5); g.save(); g.globalAlpha = dot; g.translate(s.x, s.y - w * 14); fill(g, circle(0, 0, r + 13 + Math.sin(t * 5) * 5 + w * 16), 'rgba(110,230,120,.3)'); clay(g, circle(0, 0, r), PAL.green, -r, r, 4); gloss(g, -8, -10, 7, 4); g.restore(); }
  }
  /** Små blink i blækket. */
  private twinkle(g: G, p: Pt[], n: number, seed: number) { for (let i = 4; i < n; i += 9) { const a = Math.sin(this.t * 4 + i * 1.7 + seed * 3); if (a < 0.25) continue; g.save(); g.globalAlpha = a; g.translate(p[i].x + Math.sin(i * 5) * 12, p[i].y + Math.cos(i * 3) * 12); starPath(g, 9, 0.28, 4); g.fillStyle = '#fff'; g.fill(); g.restore(); } }
  /** Ordet i toppen; til sidst samles det stort under billedet. */
  private row(g: G) {
    const v = this.v, S = this.rowS, mem = (this.mem || this.slags === 'mangler' || this.slags === 'byg') && !this.act, n = this.slots.length; if (!n || v.row > 1.98) return;
    const tot = this.slots.reduce((s, q) => s + GLYPHS[q.ch].w + 24, 0), Z = Math.min(1.75, (this.ww - 90) / tot), k = clamp(v.row); let bx = this.cx - (tot * Z) / 2;
    g.save(); if (v.row > 1) g.globalAlpha = 2 - v.row;
    this.slots.forEach((s, i) => {
      const gl = GLYPHS[s.ch], half = ((gl.w + 24) * Z) / 2, px = lerp(s.x, bx + half, k), py = lerp(this.rowY, this.box.y + this.box.h - 150, k) - Math.sin(clamp(this.hop[i] ?? 0) * Math.PI) * 46, sc = lerp(S, Z, k); bx += half * 2;
      g.save(); g.translate(px, py); g.scale(sc, sc); g.translate(-gl.w / 2, -50);
      if (s.k < 1) {
        const now = (this.cur || this.klodser.length) && this.slots.find((q) => !q.k) === s; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = now ? 'rgba(255,250,240,.6)' : 'rgba(255,250,240,.24)'; g.lineWidth = 11;
        if (mem) line(g, now ? 'rgba(255,250,240,.75)' : 'rgba(255,250,240,.3)', 8, (q) => { q.moveTo(2, 108); q.lineTo(gl.w - 2, 108); }); else g.stroke(glyph(s.ch));
      }
      if (s.k >= 1) ink(g, glyph(s.ch), s.c, 13);
      g.restore();
      if (s.k > 0 && s.k < 1 && this.from) { const f = this.from, q = s.k, z = lerp(f.k, S, q); g.save(); g.translate(lerp(f.x + (gl.w * f.k) / 2, s.x, q), lerp(f.y + 50 * f.k, this.rowY, q) - Math.sin(q * Math.PI) * 40); g.rotate(Math.sin(q * Math.PI) * 0.12); g.scale(z, z); g.translate(-gl.w / 2, -50); ink(g, glyph(s.ch), s.c, lerp(12, 13, q)); g.restore(); }
    });
    g.restore();
  }
  private rays(g: G) {
    const a = this.act!; g.save(); g.translate(a.x, a.y); g.globalAlpha = 0.55 * clamp(a.k); const R = 620, gr = g.createRadialGradient(0, 0, 20, 0, 0, R); gr.addColorStop(0, 'rgba(255,236,150,.95)'); gr.addColorStop(0.4, 'rgba(255,214,102,.4)'); gr.addColorStop(1, 'rgba(255,214,102,0)'); g.fillStyle = gr; g.rotate(a.t * 0.4);
    for (let i = 0; i < 14; i++) { g.rotate(TAU / 14); g.beginPath(); g.moveTo(0, 0); g.lineTo(-70, -R); g.lineTo(70, -R); g.fill(); } g.beginPath(); g.arc(0, 0, 230, 0, TAU); g.fill(); g.restore();
  }
  /** Billedet springer levende ud og gør det, tingen nu gør. */
  private actor(g: G) {
    const a = this.act!, t = a.t, k = a.kind; let x = a.x, y = a.y, r = 0, sx = 1, sy = 1;
    if (k === 'hop') { const u = Math.abs(Math.sin(t * 5)); y -= u * 62; sx = 1.12 - u * 0.17; sy = 0.88 + u * 0.18; r = Math.sin(t * 2.5) * 0.09; }
    else if (k === 'loeb' && t > 0.55) { const L0 = this.w + 340, d = ((t - 0.55) * 1000 + a.x + 170) % L0; x = t > 0.55 + L0 / 1000 ? a.x : d - 170; y -= Math.abs(Math.sin(t * 15)) * 20; r = Math.sin(t * 15) * 0.08; if (Math.random() < 0.3) fx.puff(x - 60, y + 80, '#ffffff', 1); }
    else if (k === 'spring') { const u = (t * 0.75) % 1; x += (u - 0.5) * 420 * (Math.floor(t * 0.75) % 2 ? -1 : 1); y += 80 - Math.sin(u * Math.PI) * 190; r = (u - 0.5) * 1.5 * (Math.floor(t * 0.75) % 2 ? -1 : 1); if (Math.random() < 0.5) fx.emit({ x, y: y + 40, vx: rand(120, -120), vy: rand(-60, -220), g: 700, life: 0.7, size: 20, color: '#8fd9ff', kind: 'drop' }); }
    else if (k === 'flyv') { x += Math.sin(t * 2.1) * 150; y += Math.sin(t * 4.2) * 46 - 20; r = Math.cos(t * 2.1) * 0.2; }
    else if (k === 'lys') { r = Math.sin(t * 2) * 0.1; sx = sy = 1 + Math.sin(t * 5) * 0.06; }
    else if (k === 'fald') { r = Math.sin(t * 7) * 0.13; }
    else { sy = 1 + Math.sin(t * 9) * 0.12 * Math.exp(-t * 1.2); sx = 2 - sy; }
    g.save(); g.translate(x, y); g.rotate(r); g.scale(a.k * sx, a.k * sy);
    if (a.me) { g.translate(0, 128 - Math.abs(Math.sin(t * 5)) * 46); g.scale(1.12, 1.12); drawElin(g, { t, happy: true, open: 0.7 }); }
    else if (a.w) { g.scale(2.15, 2.15); sprite(g, 'skstor' + a.w, 130, 130, (q) => icon(q, a.w!), 2.1); }
    else { g.fillStyle = PAL.pink; g.beginPath(); heartPath(g, 96); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-42, -42, 24, 15, -0.7, 0, TAU); g.fill(); }
    g.restore();
  }
  /** Tryllestaven: stjernen er spidsen. */
  private wandAt(g: G, x: number, y: number) {
    g.save(); g.translate(x, y); const t = this.t, gl = g.createRadialGradient(0, 0, 4, 0, 0, 62); gl.addColorStop(0, 'rgba(255,246,190,.85)'); gl.addColorStop(1, 'rgba(255,246,190,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 62, 0, TAU); g.fill();
    g.rotate(-0.62); clay(g, box(-7, 10, 14, 138, 7), '#ff8fc4', 10, 148, 3); for (let i = 0; i < 4; i++) line(g, 'rgba(255,250,240,.75)', 4, (q) => { q.moveTo(-6, 52 + i * 25); q.lineTo(6, 44 + i * 25); }); g.rotate(0.62 + Math.sin(t * 3) * 0.1);
    starPath(g, 30, 0.52); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = g.fillStyle = '#ffd24a'; g.stroke(); g.fill(); starPath(g, 17, 0.52); g.fillStyle = '#fff6d0'; g.fill(); g.restore();
  }

  bot(): BotMove | null {
    if (this.tur) return this.tur.bot();
    if (this.valgt) { const a = this.klodser.find((k) => k.node.enabled && this.rigtig(k.id))?.node, b = this.klodser.find((k) => k.node.enabled && !this.rigtig(k.id))?.node, at = (n: Node) => ({ x: n.x, y: n.y }); return a && a.scale > 0.9 ? { tap: at(a), ...(b && { wrong: { tap: at(b) } }) } : null; }
    const c = this.cur; if (!c || this.finished || !c.shown) return null;
    const a = c.pts[c.si].slice(c.p[c.si]), r = a.filter((_, i) => i % 4 === 0); r.push(a[a.length - 1]); return { path: r };
  }
}

/** En klods med et bogstav eller et billede på. */
function klods(g: G, id: string, billede: boolean) {
  const R = billede ? 80 : 62; sprite(g, 'skklods' + id, R * 2 + 40, R * 2 + 44, (q) => { q.save(); q.globalAlpha = 0.35; fill(q, box(-R + 4, -R + 14, R * 2 - 8, R * 2, 34), '#140e32'); q.restore(); clay(q, box(-R, -R, R * 2, R * 2, 34), billede ? '#ffcb3a' : '#ff9fc4', -R, R, 7); fill(q, box(-R + 10, -R + 10, R * 2 - 20, R * 2 - 20, 26), '#fffaf0'); if (billede) { q.scale(1.08, 1.08); icon(q, id as WordId); return; } const gl = GLYPHS[id]; q.scale(0.66, 0.66); q.translate(-gl.w / 2, -50); q.lineCap = q.lineJoin = 'round'; q.strokeStyle = '#5b3fa8'; q.lineWidth = 17; q.stroke(glyph(id)); });
}
function bubble(g: G, f: () => void) {
  sprite(g, 'skboble', 130, 130, (q) => { const gr = q.createRadialGradient(-14, -18, 6, 0, 0, 54); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.75, 'rgba(255,240,250,.85)'); gr.addColorStop(1, 'rgba(214,190,255,.9)'); q.fillStyle = gr; q.beginPath(); q.arc(0, 0, 53, 0, TAU); q.fill(); });
  g.save(); f(); g.restore(); gloss(g, -24, -32, 13, 7, -0.6, 0.8);
}
/** Trylletavlen: nattehimmel i en ramme af grene og blomster. */
function slate(g: G, w: number, h: number) {
  const r = seeded(11), x = -w / 2, y = -h / 2;
  g.save(); g.globalAlpha = 0.16; fill(g, box(x + 4, y + 16, w - 8, h, 60), '#2e1f47'); g.restore();
  clay(g, box(x - 14, y - 14, w + 28, h + 28, 66), '#b98452', y - 14, y + h + 14, 9);
  for (let i = 0; i < 26; i++) { const a = r() < 0.5, u = r(), px = a ? lerp(x + 60, x + w - 60, u) : r() < 0.5 ? x - 5 : x + w + 5, py = a ? (r() < 0.5 ? y - 5 : y + h + 5) : lerp(y + 60, y + h - 60, u); line(g, 'rgba(90,55,40,.25)', 3, (q) => { q.moveTo(px - (a ? 18 : 0), py - (a ? 0 : 18)); q.lineTo(px + (a ? 18 : 0), py + (a ? 0 : 18)); }); }
  const p = box(x, y, w, h, 54), gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#2c2568'); gr.addColorStop(0.6, '#3f3488'); gr.addColorStop(1, '#5a4aa6'); g.fillStyle = gr; g.fill(p);
  g.save(); g.clip(p);
  g.strokeStyle = 'rgba(20,14,50,.35)'; g.lineWidth = 16; g.stroke(p);
  for (let i = 0; i < 90; i++) { g.globalAlpha = 0.2 + r() * 0.5; fill(g, circle(x + r() * w, y + r() * h, 0.8 + r() * 1.8), '#fff'); } g.globalAlpha = 1;
  for (const [cx, cy, R, c] of [[0.15, 0.95, 0.6, '#ff8fc4'], [0.95, 0.2, 0.5, '#6fe0f2'], [0.1, 0.1, 0.4, '#c9a4ff']] as const) { const q = g.createRadialGradient(x + w * cx, y + h * cy, 0, x + w * cx, y + h * cy, w * R); q.addColorStop(0, alpha(c, 0.24)); q.addColorStop(1, alpha(c, 0)); g.fillStyle = q; g.fillRect(x, y, w, h); }
  g.restore();
  // Slyngplanter om rammen
  const vine = (px: number, py: number, dx: number, dy: number, n: number) => { for (let i = 0; i < n; i++) { const k = i / n, X = px + dx * k + (r() - 0.5) * 16, Y = py + dy * k + (r() - 0.5) * 16; clay(g, oval(X, Y, 17 - k * 7, 10 - k * 3, r() * 3), i % 2 ? '#5fb56a' : '#83cf7c', Y - 11, Y + 11, 2); if (i % 4 === 1) { const R = 13 - k * 4, c = ['#ff9fc0', '#fff0f3', '#c9a0ff', '#ffd86b'][(i >> 2) % 4]; for (let j = 0; j < 5; j++) fill(g, circle(X + Math.cos(j * 1.257) * R * 0.62, Y + Math.sin(j * 1.257) * R * 0.62, R * 0.55), c); fill(g, circle(X, Y, R * 0.36), '#ffcb3a'); } } };
  vine(x + 26, y + 6, 250, -14, 17); vine(x + 12, y + 18, -18, 210, 14); vine(x + w - 26, y + 6, -200, -14, 14); vine(x + w - 12, y + 18, 18, 170, 12);
  for (const [cx, cy, s] of [[x + 6, y + h - 4, 1], [x + w - 6, y + h - 4, -1]] as const) { g.save(); g.translate(cx, cy + 22); g.scale(s, 1); flower(g, 0, '#ff8fba', 1.25); g.translate(44, 6); flower(g, 2, '#fff', 1); g.translate(36, 0); flower(g, 1, '#ffcb3a', 0.9); g.restore(); }
}
