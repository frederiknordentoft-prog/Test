import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { bell, hiss, say, sfx, speaking, spoken, tone, type Line } from '../engine/audio';
import { TAU, alpha, clamp, dark, ease, lerp, light, pick, rand, seeded, shuffle } from '../engine/util';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, shadow, sprite } from '../art/kit';
import { PONIES, pony } from '../art/pony';
import { cloud, flower } from '../art/things';
import { opgave, store } from '../store';
import { DrypTur } from './dryptur';
import { quiet } from './tal';

/** 0 op, 1 højre, 2 ned, 3 venstre. Retningerne er faste (ikke "drej"), så pilen altid betyder det samme. */
type Dir = 0 | 1 | 2 | 3;
interface Cmd { d: Dir; n: 1 | 2 }
/** Hvor enhjørningen står, og hvilke stjerner den har (bitmaske). */
interface State { at: number; mask: number }
type Block = 'busk' | 'baer' | 'sten' | 'vand';
interface Board {
  cols: number; rows: number; start: number; goal: number; block: Map<number, Block>; stars: number[]; plan: Cmd[]; slots: number; twice: boolean;
  /** Nøglen og lågen, den passer til (-1 = ingen). */ key: number; gate: number;
  /** Hvor mange gange brikkerne bliver gået (1 = ingen løkke), og alle de rækker, der så fører hjem. */ gange: number; loes: Cmd[][];
  /** gaet: regnbuerne at vælge imellem. */ maal: number[]; /** fejl: Dryps plan med én forkert brik. */ lagt: Cmd[];
}
interface Tile { cmd: Cmd; node: Node; lit: number }
type Slot = Target & { i: number };

const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], DIRS: Dir[] = [0, 1, 2, 3];
const HUE = [PAL.blue, PAL.pink, PAL.orange, PAL.purple], X2 = '#ffcb3a';

// ---- Banerne ----
/** plain = kort vej, hegn = uden om noget, stjerner = saml på vejen, to = "gange to", noegle = hent nøglen til lågen, gentag = brikker i ring, fejl = ret Dryps plan, gaet = hvor ender den? */
export const TYPER = { plain: [1, 2], gaet: [1, 8], hegn: [2, 5], fejl: [3, 8], stjerner: [4, 7], to: [5, 8], noegle: [5, 8], gentag: [6, 8] } as const;
export type Type = keyof typeof TYPER;
const KEY = 8;
/** Feltet i en retning, eller null, hvis der er hæk, en låst låge eller noget i vejen. */
function next(b: Board, s: State, d: Dir) {
  const x = (s.at % b.cols) + DX[d], y = Math.floor(s.at / b.cols) + DY[d], to = y * b.cols + x;
  return x < 0 || y < 0 || x >= b.cols || y >= b.rows || b.block.has(to) || (to === b.gate && !(s.mask & KEY)) ? null : to;
}
const full = (b: Board) => (1 << b.stars.length) - 1, home = (b: Board, s: State) => s.at === b.goal && (s.mask & full(b)) === full(b);
/** Det, der bliver samlet op på et felt. */
const saml = (b: Board, at: number, mask: number) => { const k = b.stars.indexOf(at); return mask | (k < 0 ? 0 : 1 << k) | (at === b.key ? KEY : 0); };
/** Udfør én brik. null = bump, eller i mål uden alle stjerner. */
function apply(b: Board, s: State, c: Cmd): State | null {
  for (let i = 0; i < c.n && !home(b, s); i++) {
    const at = next(b, s, c.d); if (at === null) return null;
    s = { at, mask: saml(b, at, s.mask) }; if (at === b.goal && !home(b, s)) return null;
  }
  return s;
}
/** Gå en hel række brikker (i ring, hvis banen er sådan). null = den gik mod noget. */
export function koer(b: Board, p: Cmd[]): State | null {
  let s: State | null = { at: b.start, mask: 0 }; for (let o = 0; o < b.gange; o++) for (const c of p) { if (home(b, s)) return s; s = apply(b, s, c); if (!s) return null; } return s;
}
export const hjemme = (b: Board, p: Cmd[]) => { const s = koer(b, p); return !!s && home(b, s); };
const cmds = (b: Board): Cmd[] => DIRS.flatMap((d) => (b.twice ? [{ d, n: 1 as const }, { d, n: 2 as const }] : [{ d, n: 1 as const }])), same = (a: Cmd, b: Cmd) => a.d === b.d && a.n === b.n;
/** Korteste række brikker til målet (bredde først), eller null, hvis den er længere end `left`. */
function solve(b: Board, from: State, left: number): Cmd[] | null {
  const seen = new Set<number>(), key = (s: State) => s.at * 16 + s.mask; let ring: { s: State; way: Cmd[] }[] = [{ s: from, way: [] }]; seen.add(key(from));
  for (let n = 0; n <= left; n++) {
    const more: typeof ring = [];
    for (const r of ring) {
      if (home(b, r.s)) return r.way;
      for (const c of shuffle(cmds(b))) { const s = apply(b, r.s, c); if (s && !seen.has(key(s))) { seen.add(key(s)); more.push({ s, way: [...r.way, c] }); } }
    }
    ring = more;
  }
  return null;
}
/** Hvor mange forskellige rækker på præcis n brikker, der fører hjem. Bruges til at kassere for nemme baner. */
function ways(b: Board, s: State, n: number): number { return home(b, s) ? 1 : n === 0 ? 0 : cmds(b).reduce((a, c) => { const t = apply(b, s, c); return a + (t ? ways(b, t, n - 1) : 0); }, 0); }
const steps = (p: Cmd[]) => p.reduce((a, c) => a + c.n, 0), turns = (p: Cmd[]) => p.filter((c, i) => i && c.d !== p[i - 1].d).length;
/** Alle rækker på n brikker, der fører hjem. */
function alle(b: Board, n: number) { const ud: Cmd[][] = [], C = cmds(b), gaa = (p: Cmd[]) => { if (p.length === n) { if (hjemme(b, p)) ud.push(p); return; } for (const c of C) gaa([...p, c]); }; gaa([]); return ud; }
/** Felterne, en række brikker kommer hen over (start først). null = ud over kanten. */
function felter(b: Board, p: Cmd[]) { let s: State = { at: b.start, mask: 0 }; const ud = [s.at]; for (let o = 0; o < b.gange; o++) for (const c of p) for (let i = 0; i < c.n; i++) { const at = next(b, s, c.d); if (at === null) return null; s = { at, mask: 0 }; ud.push(at); } return ud; }

const seenBoards: string[] = [];
export function lavBane(type: Type, lv: number): Board {
  let spare: Board | null = null;
  for (let k = 0; k < 6000; k++) {
    const b = proev(type, lv, k); if (!b) continue; spare = b; const sig = type + b.plan.map((c) => c.d * 2 + c.n).join(''); if (seenBoards.includes(sig) && k < 5000) continue;
    seenBoards.push(sig); if (seenBoards.length > 9) seenBoards.shift(); return b;
  }
  return spare ?? lavBane('plain', 2);
}
/** Ét forsøg på en tilfældig bane. null = den duer ikke. */
function proev(type: Type, lv: number, k: number): Board | null {
  const kinds: Block[] = ['busk', 'baer', 'sten', 'vand'], dim = (...l: [number, number][]) => pick(l), nyb = ([cols, rows]: [number, number], twice = false) => {
    const cells = shuffle(Array.from({ length: cols * rows }, (_, i) => i)), b: Board = { cols, rows, start: cells.pop()!, goal: cells.pop()!, block: new Map(), stars: [], plan: [], slots: 0, twice, key: -1, gate: -1, gange: 1, loes: [], maal: [], lagt: [] };
    return { b, cells, noget: (m: number) => { for (let i = 0; i < m; i++) b.block.set(cells.pop()!, kinds[(i + k) % 4]); } };
  };
  if (type === 'gaet' || type === 'gentag') {
    // Først en tilfældig række brikker, så banen rundt om den
    const g = type === 'gaet', [L, N, two] = g ? [[pick([2, 3]), 1, 0], [pick([3, 4]), 1, 0], [pick([4, 5]), 1, 0], [5, 1, 0], [4, 1, 1], [5, 1, 1], pick([[2, 3, 0], [3, 2, 0]]), pick([[2, 3, 1], [3, 2, 1], [4, 2, 0]])][lv - 1] : pick([[[2, 3, 0], [2, 3, 0], [3, 2, 0]], [[3, 2, 0], [2, 4, 0], [2, 2, 1]], [[4, 2, 0], [3, 2, 1], [3, 2, 1]]][lv - 6]);
    const { b, cells } = nyb(g ? (lv < 2 ? [3, 3] : lv < 4 ? [4, 3] : lv < 7 ? dim([5, 4], [6, 4]) : dim([7, 5], [7, 4], [6, 5])) : lv < 7 ? dim([5, 4], [5, 5], [4, 4]) : [5, 5], !!two); b.gange = N; b.goal = -1; b.slots = L; const plan: Cmd[] = Array.from({ length: L }, () => ({ d: pick(DIRS), n: two && Math.random() < 0.5 ? 2 : 1 })), sti = felter(b, plan);
    if (!sti || new Set(sti).size < sti.length || (lv > 1 && !turns(plan)) || (g && lv > 3 && turns(plan) < 2 && N < 2) || (two && !plan.some((c) => c.n > 1))) return null; b.plan = plan; b.goal = sti[sti.length - 1];
    if (g) {
      // De forkerte regnbuer står der, hvor man ender, når man misser eller bytter om på en brik
      const ender = new Set<number>(), skaev = (p: Cmd[]) => { const f = felter({ ...b, goal: -1 }, p); if (f) ender.add(f[f.length - 1]); }; plan.forEach((c, i) => { skaev(plan.filter((_, j) => j !== i)); for (const d of DIRS) skaev(plan.map((q, j) => (j === i ? { ...c, d } : q))); if (b.twice) skaev(plan.map((q, j) => (j === i ? { d: q.d, n: (3 - q.n) as 1 | 2 } : q))); }); if (N > 1) for (const m of [N - 1, N + 1]) { const f = felter({ ...b, gange: m }, plan); if (f) ender.add(f[f.length - 1]); }
      const kan = shuffle([...ender].filter((c) => !sti.includes(c))), n = lv < 4 ? 2 : 3; if (kan.length < n) return null; b.maal = shuffle([b.goal, ...kan.slice(0, n)]); return b;
    }
    const fri = cells.filter((c) => !sti.includes(c)), m = Math.min(fri.length - 2, 4 + (k % 5)); for (let i = 0; i < m; i++) b.block.set(fri[i], kinds[(i + k) % 4]); b.loes = alle(b, L); return b.loes.length > (lv === 7 ? 1 : 2) ? null : b;
  }
  const vane: Type = type === 'fejl' ? (lv < 4 ? 'plain' : lv < 5 ? 'hegn' : lv < 6 ? pick(['hegn', 'stjerner'] as const) : pick(['to', 'stjerner', 'noegle'] as const)) : type, x = type === 'fejl' && lv > 5 ? lv - 1 : lv, two = vane === 'to' || (vane === 'noegle' && x > 6) || (vane === 'stjerner' && x > 6);
  const { b, cells, noget } = nyb(vane === 'plain' ? (lv < 2 ? [3, 3] : [4, 3]) : vane === 'hegn' ? (x < 3 ? [4, 3] : x < 4 ? dim([4, 3], [4, 4]) : x < 5 ? [4, 4] : dim([5, 4], [4, 4])) : dim([5, 4], [4, 4]), two), s0: State = { at: b.start, mask: 0 };
  noget(vane === 'plain' ? 0 : vane === 'hegn' ? [0, 2, 4, 5, 6, 6, 6, 6][x - 1] : vane === 'stjerner' ? (x < 5 ? 3 : 4) : vane === 'noegle' ? 5 + (k % 3) : 5); if (vane === 'stjerner') b.stars = cells.splice(0, x < 5 ? pick([1, 2, 2]) : x < 6 ? 2 : 3); if (vane === 'to' && x > 6) b.stars = cells.splice(0, x - 6); if (vane === 'noegle') { b.key = cells.pop()!; b.gate = cells.pop()!; if (x > 7) b.stars = cells.splice(0, 1); }
  const plan = solve(b, s0, vane === 'to' ? 5 : 6); if (!plan) return null; const len = plan.length, mv = steps(plan), tn = turns(plan);
  if (vane === 'plain' && (lv < 2 ? len < 2 || len > 3 || tn > 1 : len < 3 || len > 4 + +(type === 'fejl') || !tn)) return null;
  // Forhindringerne skal betyde noget: uden dem var der flere veje.
  if (vane === 'hegn' && (x < 3 ? len < 3 || len > 4 || !tn || ways(b, s0, len) > 2 : x < 4 ? len < 4 || len > 5 || tn < 2 || ways(b, s0, len) > 2 : len < x + 1 || tn < 2 || ways(b, s0, len) > 2)) return null;
  // Stjernerne skal koste en tanke: den lige vej hjem må ikke tage dem med af sig selv.
  if (vane === 'stjerner') { const plain = { ...b, stars: [] }, short = solve(plain, s0, 6)!; if (len < 5 || (short.length === len && ways(plain, s0, len) < 4) || (x > 6 && mv < 8)) return null; }
  if (vane === 'to' && (len < (x < 6 ? 3 : x < 8 ? 4 : 5) || mv < len + 2 || tn < 2)) return null;
  // Nøglen er en omvej, og lågen kan ikke undgås
  if (vane === 'noegle' && (len < 5 || tn < 2 || (two && mv < 8) || solve({ ...b, key: -1 }, s0, 9))) return null;
  b.plan = plan; b.slots = type === 'fejl' || vane === 'plain' || vane === 'to' || x < 3 ? len : vane === 'hegn' ? Math.min(6, len + 1) : 6;
  if (type === 'fejl') { const j = 1 + Math.floor(Math.random() * (len - 1)), d = pick(DIRS.filter((o) => o !== plan[j].d)); b.lagt = plan.map((c, i) => (i === j ? { ...c, d } : c)); if (hjemme(b, b.lagt)) return null; }
  return b;
}

/** Enhjørningens vej: læg pile i rækkefølge, se dem blive udført, og ret den brik, der var forkert. */
export class Vej extends Game {
  id = 'vej' as const; canTurn = true; maxLevel = 8;
  private type: Type = 'plain'; private hoert = new Set<Line>(); private padN!: Node; private buer: { c: number; n: Node }[] = []; private noegle: Node | null = null; private laage = { v: 0 };
  /** fejl: den første prøvetur koster ikke noget. omgang: hvor langt vi er i ringen. */ private proevet = false; private omgang = 0;
  private b!: Board;
  private prog: (Tile | null)[] = [];
  private slots: Slot[] = [];
  private palette: Node[] = [];
  private playBtn!: Node;
  private uni!: Node; private face = 1; private walk = 0; private jump = { y: 0 }; private glad = false;
  private s: State = { at: 0, mask: 0 };
  private busy = true; private stars: Node[] = []; private things = new Map<number, Node>();
  /** Efter en tur, der ikke lykkedes: brikken, der vipper, eller pladsen, der mangler en brik. */
  private fault = -1; private gap = -1; private ran = false;
  /** Hjælpen efter gentagne fejl: vejen hjem fra den brik, der driller (at), vist et skridt eller helt frem. tip: pilen, der hopper i tavlen. */
  private aid: { way: Cmd[]; at: number; all: boolean } | null = null; private tip = -1; private tur: DrypTur | null = null;
  private marks: { x: number; y: number; a: number; r: number }[] = [];
  private bow: { k: number; a: number; p: [Pt, Pt, Pt] } | null = null;
  private onBow = -1; private said: Line = 'vej.laeg'; private opg: Line = 'vej.laeg'; private told = false; private solved: (() => void) | null = null;
  // Mål, regnet ud fra skærmen
  private cw = 120; private ch = 120; private ox = 0; private oy = 0; private pad!: Pt; private gapX = 110; private rowY = 0; private mine: Node[] = [];

  setup() {
    this.pad = { x: this.w - 169, y: this.h * 0.4 }; this.rowY = this.h - 80; this.gapX = Math.min(112, (this.w - 368) / 6);
    this.padN = this.add((g) => this.drawPad(g), { x: this.pad.x, y: this.pad.y, z: 4 });
    this.add((g) => this.drawRow(g), { z: 3 });
    this.add((g) => this.drawBow(g), { z: 700 });
    this.playBtn = this.button('play', PAL.green, this.w - 78, this.rowY, () => void this.play(), 1.15);
    this.playBtn.update = () => { const ready = !this.busy && this.slots.length > 0 && this.prog.every(Boolean); this.playBtn.alpha = lerp(this.playBtn.alpha, this.type === 'gaet' ? 0 : this.busy ? 0.55 : 1, 0.15); this.playBtn.scale = 1.15 + (ready ? Math.sin(this.t * 5) * 0.05 : 0); };
    for (const d of [...DIRS, 4]) this.source(d);
  }
  /** En brik i tavlen. Der kommer straks en ny, når den er brugt. d = 4 er "gange to". */
  private source(d: number) {
    const at = d === 4 ? this.pad : { x: this.pad.x + DX[d] * 106, y: this.pad.y + DY[d] * 106 };
    const n = this.add((g) => (d === 4 ? drawTwo(g, this.t) : drawTile(g, { d: d as Dir, n: 1 }, 0)), { ...at, z: 60, hitW: 106, hitH: 106, tag: d === 4 ? 'gange2' : 'pil:' + d });
    n.drag = {
      home: at, accepts: () => true,
      targets: () => (d === 4 ? this.slots.filter((s) => this.prog[s.i]?.cmd.n === 1) : this.slots),
      onAccept: (t) => { this.put((t as Slot).i, d, { x: n.x, y: n.y }); Object.assign(n, { ...at, rot: 0, scale: 0, enabled: !this.busy }); void this.tween(n, { scale: 1 }, 0.3, ease.back); },
    };
    // Mens Dryp fortæller om "gange to", hopper brikken, så barnet ved, hvilken han mener
    if (d === 4) { n.enabled = false; n.scale = 0; }
    n.update = () => { if (n.enabled && (this.tip === d || (d === 4 && speaking && spoken[spoken.length - 1] === 'vej.gentag'))) n.squash = Math.sin(this.t * 9) * 0.09; };
    this.palette.push(n);
  }

  update() { if (this.busy && !this.tur) this.idle = 0; }

  // ---- Fingre: et tryk er nok, men man må også trække ----
  up(id: number, x: number, y: number, cancelled = false) {
    const d = this.drags.get(id), n = d?.node, i = n ? this.prog.findIndex((p) => p?.node === n) : -1;
    if (d && n && !d.far) {
      this.drags.delete(id); n.z -= 1000; this.idle = 0;
      if (cancelled || this.busy) void this.sendHome(n); else if (i >= 0) this.take(i); else if (this.palette.includes(n)) { void this.sendHome(n, 0.15); this.tapped(this.palette.indexOf(n)); } // ellers en brik, der blev taget væk under fingeren
      return;
    }
    // En brik, der trækkes ud på engen, bliver taget væk
    if (d && i >= 0 && !cancelled && !this.closest(n!, x, y) && !this.closest(n!, n!.x, n!.y)) { this.drags.delete(id); this.take(i); return; }
    super.up(id, x, y, cancelled);
  }
  private tapped(d: number) {
    const free = this.prog.findIndex((p) => !p), last = this.prog.map((p) => p?.cmd.n === 1).lastIndexOf(true), i = d === 4 ? last : free;
    if (i >= 0) return this.put(i, d, this.palette[d]);
    for (const p of this.prog) p?.node.poke(4);
    if (d === 4) this.palette[4].poke(6); else if (!this.told) { this.told = true; void say('vej.kort'); }
  }
  private put(i: number, d: number, from: Pt) {
    const old = this.prog[i]; this.changed();
    if (d === 4) { if (old) { old.cmd = { ...old.cmd, n: 2 }; old.node.poke(9); sfx.snap(); bell(880, 0.25); bell(880, 0.25, 0.12); } return; }
    if (old) old.node.dead = true;
    const cmd: Cmd = { d: d as Dir, n: 1 }, s = this.slots[i], t: Tile = { cmd, lit: 0, node: null! };
    const n = t.node = this.add((g) => drawTile(g, t.cmd, t.lit), { x: from.x, y: from.y, z: 70, hitW: 106, hitH: 106 });
    n.update = () => { const k = this.prog.indexOf(t); n.tag = 'brik:' + k; if (k === this.fault && !this.drags.size) n.rot = Math.sin(this.t * 10) * 0.13; else if (this.fault < 0 && this.drags.size === 0 && Math.abs(n.rot) > 0.001) n.rot *= 0.8; };
    n.drag = { home: { x: s.x, y: s.y }, accepts: () => true, targets: () => this.slots, onAccept: (g) => this.shift(t, (g as Slot).i) };
    this.prog[i] = t; sfx.snap(); tone([660, 587, 440, 523][d], { dur: 0.12, vol: 0.2 });
    void this.tween(n, { x: s.x, y: s.y }, 0.22, ease.out).then(() => n.poke(5));
  }
  /** Flyt en lagt brik til en anden plads; ligger der en, bytter de. */
  private shift(t: Tile, j: number) {
    const i = this.prog.indexOf(t), o = this.prog[j]; this.prog[i] = o; this.prog[j] = t; if (i !== j) this.changed(); sfx.snap(); t.node.enabled = true;
    for (const [q, k] of [[t, j], [o, i]] as const) if (q) { q.node.drag!.home = { x: this.slots[k].x, y: this.slots[k].y }; void this.sendHome(q.node, 0.25); }
  }
  private take(i: number) {
    const t = this.prog[i]; if (!t) return; this.prog[i] = null; this.changed(); sfx.pop(); t.node.enabled = false; t.node.tag = '';
    void this.tween(t.node, { scale: 0, y: t.node.y - 40 }, 0.18).then(() => { t.node.dead = true; });
  }
  /** Barnet har rettet noget: enhjørningen går hjem til start og er klar igen. */
  private changed() { this.fault = this.gap = this.tip = -1; this.ran = false; if (this.s.at !== this.b.start && !this.busy) void this.toStart(); }

  // ---- Runden ----
  async round(i: number) {
    const lv = this.level, type = (this.type = this.turn ? (lv < 3 ? 'plain' : lv < 4 ? 'hegn' : lv < 5 ? 'stjerner' : 'to') : opgave('vej', TYPER as never, lv) as Type), gaet = type === 'gaet', b = this.b = lavBane(type, lv); this.busy = true; this.proevet = false; this.omgang = 0; this.laage.v = 0; this.told = false; this.fault = this.gap = -1; this.ran = false; this.marks = []; this.glad = false; this.onBow = -1; this.bow = null; this.aid = null; this.tip = -1;
    this.treat = (['stjerne', 'hest', 'blomst', 'sol', 'bro'] as const)[i % 5];
    const left = 172, right = gaet ? this.w - 50 : this.pad.x - (this.turn ? 213 : 169), top = 92, bottom = this.rowY - 82;
    this.cw = Math.min(150, (right - left - 82) / b.cols); this.ch = Math.min(this.cw, (bottom - top - 60) / b.rows);
    this.ox = (left + right) / 2 - (this.cw * b.cols) / 2; this.oy = (top + bottom) / 2 - (this.ch * b.rows) / 2 + 4;
    const cx = (208 + this.w - 146) / 2;
    this.slots = Array.from({ length: b.slots }, (_, k) => ({ i: k, x: cx + (k - (b.slots - 1) / 2) * this.gapX, y: this.rowY, r: 82 })); this.prog = this.slots.map(() => null);
    this.build();
    const x2 = this.palette[4]; this.playBtn.enabled = !gaet; void this.tween(this.padN, { alpha: gaet ? 0 : 1 }, 0.25); this.palette.forEach((n, d) => { n.enabled = !gaet && (d < 4 || b.twice); void this.tween(n, { scale: n.enabled ? 1 : 0 }, 0.4, n.enabled ? ease.back : ease.out, d < 4 ? 0 : 0.4); });
    this.hint = () => { const m = this.tur ? this.tur.bot() : this.next(true); return m && ('tap' in m ? { from: m.tap } : 'drag' in m ? { from: m.drag[0], to: m.drag[1] } : null); };
    this.said = type === 'gaet' ? 'vej.gaet' : type === 'fejl' ? 'vej.fejl' : type === 'gentag' ? 'vej.loekke' : type === 'noegle' ? 'vej.noegle' : type === 'to' ? 'vej.gentag' : b.stars.length ? 'vej.stjerner' : 'vej.laeg'; this.opg = this.said;
    if (this.turn) { await this.drypLays(); }
    else {
      // Hver slags opgave bliver forklaret én gang pr. besøg. Ellers vrinsker enhjørningen bare: den vil hjem.
      const ny = !this.hoert.has(this.said), sig: Line[] = (store.plays.vej ?? 0) < 2 && !gaet && type !== 'fejl' && !this.hoert.has('vej.laeg') && this.said !== 'vej.laeg' ? ['vej.laeg', this.said] : [this.said]; for (const l of sig) this.hoert.add(l);
      if (!i) void this.ask('vej.velkommen', ...sig); else if (ny) void this.ask(...sig); else void this.call();
      if (b.twice && !gaet) x2.poke(8);
      if (b.lagt.length || gaet) { await this.wait(0.7); for (const [k, c] of (gaet ? b.plan : b.lagt).entries()) { this.put(k, c.d, { x: 110, y: this.h - 190 }); const t = this.prog[k]!; t.cmd = { ...c }; if (gaet) t.node.enabled = false; await this.wait(0.22); } }
      await this.wait(0.35); this.busy = false;
    }
    await new Promise<void>((r) => (this.solved = r));
    await this.wait(0.1);
  }
  /** Et lille vrinsk og et hop mod regnbuen. */
  private async call() {
    await this.wait(0.5); sfx.neigh();
    for (let k = 0; k < 2; k++) { await this.tween(this.jump, { y: 34 }, 0.14, ease.out); await this.tween(this.jump, { y: 0 }, 0.14, ease.in); }
  }
  /** Dryps tur: han lægger pilene, tit med én forkert. Barnet følger vejen med øjnene og dømmer. */
  private async drypLays() {
    const b = this.b, plan = b.plan.map((c) => ({ ...c })), run = (p: Cmd[]) => hjemme(b, p);
    if (Math.random() > 0.34) for (const k of shuffle(plan.map((_, j) => j))) { const d = shuffle(DIRS.filter((o) => o !== plan[k].d)).find((o) => !run(plan.map((c, j) => (j === k ? { ...c, d: o } : c)))); if (d !== undefined) { plan[k].d = d; break; } }
    const ok = run(plan), shown = (v: boolean) => { for (const [d, n] of this.palette.entries()) { const on = v && (d < 4 || b.twice); n.enabled = on; void this.tween(n, { scale: on ? 1 : 0 }, 0.25, on ? ease.back : ease.in); } };
    for (const n of this.palette) n.enabled = false;
    void this.ask('tur.nu'); this.dryp.react('dance', 2); await this.wait(0.8); await quiet(this); this.dryp.react('point', 3);
    for (const [k, c] of plan.entries()) { this.put(k, c.d, this.palette[c.d]); this.prog[k]!.node.enabled = false; await this.wait(0.5); if (c.n === 2) { this.put(k, 4, this.palette[4]); await this.wait(0.4); } }
    shown(false); await this.wait(0.2);
    this.tur = new DrypTur(this, ok); const seen = await this.tur.judge(this.w - 200, this.pad.y); this.tur = null;
    shown(true); for (const t of this.prog) if (t) t.node.enabled = true;
    this.busy = false; if (ok || !seen) void this.play(); // havde barnet ikke set fejlen, prøver enhjørningen vejen af
  }
  repeat() { if (this.tur) return super.repeat(); void say(...(this.fault >= 0 || this.gap >= 0 ? [this.said] : ['noegle', 'to', 'stjerner'].includes(this.type) ? [this.opg, 'vej.laeg' as const] : [this.opg])); }
  private pos(c: number): Pt { return { x: this.ox + ((c % this.b.cols) + 0.5) * this.cw, y: this.oy + (Math.floor(c / this.b.cols) + 0.5) * this.ch }; }
  private foot(c: number): Pt { const p = this.pos(c); return { x: p.x, y: p.y + this.ch * 0.32 }; }

  private build() {
    const b = this.b, k = this.cw / 120, own = (n: Node) => { this.mine.push(n); return n; };
    this.things.clear(); this.stars = [];
    const board = own(this.add((g) => sprite(g, `vejeng${b.cols}x${b.rows}x${Math.round(this.cw)}`, this.cw * b.cols + 130, this.ch * b.rows + 200, (q) => drawField(q, b.cols, b.rows, this.cw, this.ch)), { x: this.ox + (this.cw * b.cols) / 2, y: this.oy + (this.ch * b.rows) / 2, z: 5, scale: 0.9, alpha: 0 }));
    void this.tween(board, { scale: 1, alpha: 1 }, 0.35, ease.back);
    own(this.add((g) => this.drawTrail(g), { z: 6 }));
    let i = 0; const pop = (n: Node, s = 1) => { n.scale = 0; void this.tween(n, { scale: s }, 0.4, ease.back, 0.12 + i++ * 0.05); return own(n); };
    for (const [c, kind] of b.block) { const p = this.foot(c), v = c % 3; this.things.set(c, pop(this.add((g) => { g.translate(0, -50); sprite(g, 'vej' + kind + v, 170, 170, (q) => { q.translate(0, 50); drawBlock(q, kind, v); }); }, { x: p.x, y: kind === 'vand' ? p.y - this.ch * 0.14 : p.y - this.ch * 0.02 , z: kind === 'vand' ? 7 : 100 + p.y * 0.1 }), k)); }
    b.stars.forEach((c, j) => { const p = this.pos(c); this.stars.push(pop(this.add((g) => drawStar(g, this.t + j), { x: p.x, y: p.y - 4, z: 100 + p.y * 0.1, tag: 'stjerne' }), k)); });
    this.noegle = null; if (b.key >= 0) { const p = this.pos(b.key); this.noegle = pop(this.add((g) => noeglen(g, this.t), { x: p.x, y: p.y - 4, z: 100 + p.y * 0.1, tag: 'noegle' }), k); }
    if (b.gate >= 0) { const p = this.foot(b.gate); this.things.set(b.gate, pop(this.add((g) => laagen(g, this.laage.v), { x: p.x, y: p.y, z: 100 + p.y * 0.1, tag: 'laage' }), k)); }
    this.buer = (b.maal.length ? b.maal : [b.goal]).map((c) => { const q = this.foot(c), n = pop(this.add((g) => { if (!this.bow || c !== b.goal) drawGoal(g, this.t + (b.maal.length ? c : 0)); }, { x: q.x, y: q.y, z: 99 + q.y * 0.1, tag: 'maal' }), k); if (b.maal.length) { n.hitW = n.hitH = 116 / k * Math.min(1, this.cw / 110); n.hitY = -this.ch * 0.3 / k; n.onDown = () => this.peger(c); } return { c, n }; });
    const s = this.foot(b.start); this.s = { at: b.start, mask: 0 }; this.face = b.maal.length ? 1 : (b.goal % b.cols) >= (b.start % b.cols) ? 1 : -1;
    this.uni = pop(this.add((g) => this.drawUni(g), { x: s.x, y: s.y, z: 100, tag: 'enhjoerning' }), (this.cw * 0.92) / 200);
    this.uni.update = () => { if (this.onBow < 0) this.uni.z = 100.5 + this.uni.y * 0.1; };
  }
  private clear() { for (const n of [...this.mine, ...this.prog.flatMap((t) => (t ? [t.node] : []))]) { n.enabled = false; void this.tween(n, { alpha: 0 }, 0.25).then(() => { n.dead = true; }); } this.mine = []; this.prog = this.prog.map(() => null); }

  // ---- Turen ----
  private async toStart(quick = false) {
    const p = this.foot(this.b.start), u = this.uni; this.s = { at: this.b.start, mask: 0 };
    this.omgang = 0; if (this.laage.v) void this.tween(this.laage, { v: 0 }, 0.3);
    for (const n of [...this.stars, ...(this.noegle ? [this.noegle] : [])]) void this.tween(n, { scale: this.cw / 120, alpha: 1 }, 0.25, ease.back);
    if (Math.hypot(p.x - u.x, p.y - u.y) < 3) return;
    this.face = p.x >= u.x ? 1 : -1; this.walk = 1; sfx.whoosh();
    void this.tween(this.jump, { y: 46 }, 0.14).then(() => this.tween(this.jump, { y: 0 }, 0.16, ease.in));
    await this.tween(u, { ...p, rot: 0 }, quick ? 0.25 : 0.34, ease.inOut); this.walk = 0; u.poke(4);
    this.face = (this.b.goal % this.b.cols) >= (this.b.start % this.b.cols) ? 1 : -1;
  }
  private async play() {
    if (this.busy || this.drags.size) return;
    const list = this.prog.flatMap((t, i) => (t ? [{ t, i }] : []));
    if (!list.length) { this.gap = 0; this.repeat(); return; }
    this.busy = true; this.fault = this.gap = -1; this.ran = true; this.marks = [];
    for (const n of [...this.palette, ...list.map((l) => l.t.node)]) n.enabled = false;
    if (this.s.at !== this.b.start || this.s.mask) await this.toStart(true);
    let bad = -1, why: Line | null = null;
    run: for (let o = 0; o < this.b.gange; o++) for (const { t, i } of list) {
      if (this.omgang !== o + 1) { this.omgang = o + 1; if (o) { bell(660 + o * 110, 0.3); this.ringen = 1; await this.wait(0.22); } }
      t.lit = 1; t.node.poke(-5);
      for (let k = 0; k < t.cmd.n; k++) {
        const to = next(this.b, this.s, t.cmd.d); if (DX[t.cmd.d]) this.face = DX[t.cmd.d];
        if (to === null) { why = await this.bump(t.cmd.d); bad = i; break run; }
        await this.stepTo(to, k === 1);
        if (to === this.b.goal) { if (home(this.b, this.s)) { t.lit = 0.35; return this.hooray(); } why = 'vej.stjerne'; bad = this.astray(); break run; }
      }
      t.lit = this.b.gange > 1 ? 0 : 0.35;
    }
    // Kom ikke frem: find den første brik, der gjorde vejen umulig, eller pladsen, hvor der mangler en.
    if (!why) { why = 'vej.langt'; bad = this.astray(); if (bad < 0) this.gap = this.prog.findIndex((p) => !p); }
    // Dryps plan må prøves én gang gratis: at se den gå galt er en del af opgaven
    if (this.type === 'fejl' && !this.proevet) { this.proevet = true; this.said = this.opg; void this.ask('vej.saa'); this.klar(list); return; }
    if (this.sigte()) bad = this.astray(); if (bad >= 0) this.gap = -1; else if (this.gap < 0) this.gap = this.prog.findIndex((p) => !p);
    this.fault = bad; this.said = why;
    // Hjælpen vokser: brikken vipper, så vises ét skridt af vejen, så hele vejen, og til sidst hopper den rigtige pil i tavlen
    const m = this.mistakes; if (m) this.guide(m > 1); this.wrong(([why, 'try2', why, 'try3'] as const)[m] ?? (m % 2 ? 'try2' : 'try1'));
    if (m > 2 && this.aid) { const c = this.aid.way[this.aid.at], t = this.prog[this.aid.at]; this.tip = t && t.cmd.d === c.d && c.n === 2 ? 4 : c.d; }
    this.klar(list);
  }
  private klar(list: { t: Tile }[]) { for (const l of list) { l.t.lit = 0; l.t.node.enabled = true; } for (const [d, n] of this.palette.entries()) n.enabled = d < 4 || this.b.twice; this.busy = false; }
  /** Rækken, barnet er tættest på, når der kun er bestemte svar: i en ring, og når Dryps plan mangler én rettelse. */
  private sigte(): Cmd[] | null {
    const b = this.b, p = this.prog; if (b.gange > 1 && b.loes.length) { const point = (m: Cmd[]) => m.reduce((a, c, i) => a + (p[i] && same(p[i]!.cmd, c) ? 2 : p[i]?.cmd.d === c.d ? 1 : 0), 0); return [...b.loes].sort((x, y) => point(y) - point(x))[0]; }
    if (this.type !== 'fejl' || p.filter((t) => !t).length > 1) return null; const nu = p.map((t) => t?.cmd), hul = nu.findIndex((c) => !c);
    for (let i = 0; i < nu.length; i++) if (hul < 0 || hul === i) for (const c of [...(nu[i] ? [nu[i]!] : []), b.plan[i], ...cmds(b)]) { const m = nu.map((q, j) => (j === i ? c : q)) as Cmd[]; if (hjemme(b, m)) return m; } return null;
  }
  // ---- Hvor ender den? ----
  private peger(c: number) {
    if (this.busy || this.type !== 'gaet') return; const e = this.buer.find((q) => q.c === c)!;
    if (c !== this.b.goal) {
      e.n.poke(8); const m = this.mistakes, sti = this.b.gange > 1 ? Array.from({ length: this.b.gange }, () => this.b.plan).flat() : this.b.plan; this.wrong((['vej.foelg', this.b.gange > 1 ? 'vej.ring' : 'try2', 'vej.foelg'] as const)[m % 3]);
      // Først lyser brikkerne op én for én, så ses den halve vej og til sidst hele vejen
      if (m) this.aid = { way: sti.slice(0, m > 1 ? 99 : Math.ceil(sti.length / 2)), at: -1, all: true }; void (async () => { for (const t of this.prog) { if (!t || this.busy) return; t.node.poke(8); await this.wait(0.3); } })(); return;
    }
    this.busy = true; this.aid = null; sfx.snap(); fx.sparkle(e.n.x, e.n.y - 40, '#ffd75e', 10, 220);
    for (const q of this.buer) if (q !== e) { q.n.enabled = false; void this.tween(q.n, { scale: 0 }, 0.3, ease.in); } e.n.enabled = false; void this.wait(0.35).then(() => { this.busy = false; return this.play(); });
  }
  private guide(all: boolean) {
    const at = this.fault >= 0 ? this.fault : this.gap, m = this.sigte(); if (at < 0) return; if (m) { const w = Array.from({ length: this.b.gange }, () => m).flat(); let q: State = { at: this.b.start, mask: 0 }, k = 0; while (k < w.length && !home(this.b, q)) q = apply(this.b, q, w[k++])!; this.aid = { way: w.slice(0, k), at, all }; return; } let s: State = { at: this.b.start, mask: 0 }; const way: Cmd[] = [];
    for (const t of this.prog.slice(0, at)) { const q = t && apply(this.b, s, t.cmd); if (!q) continue; way.push(t.cmd); s = q; }
    const rest = solve(this.b, s, this.slots.length - way.length); if (rest?.length) this.aid = { way: [...way, ...rest], at: way.length, all };
  }
  private async stepTo(c: number, second: boolean) {
    const p = this.foot(c), u = this.uni, a = { x: u.x, y: u.y }; this.walk = 1;
    for (const [k, o] of [[0.3, -1], [0.62, 1]]) this.marks.push({ x: lerp(a.x, p.x, k) + (a.x === p.x ? o * 9 : 0), y: lerp(a.y, p.y, k) + (a.y === p.y ? o * 6 : 0), a: 0, r: Math.atan2(p.y - a.y, p.x - a.x) });
    tone(720, { to: 380, dur: 0.05, vol: 0.3 }); tone(660, { to: 350, dur: 0.05, vol: 0.26, at: 0.12 }); tone(720, { to: 380, dur: 0.05, vol: 0.22, at: 0.22 }); hiss(1900, { dur: 0.03, vol: 0.12, q: 3 }); if (second) bell(880, 0.12);
    void this.tween(this.jump, { y: 20 }, 0.18).then(() => this.tween(this.jump, { y: 0 }, 0.18, ease.in));
    await this.tween(u, p, 0.36, ease.lin); this.walk = 0; u.poke(2.5); if (this.t % 1 < 0.5) fx.puff(p.x, p.y + 4, '#d9f0b8', 2);
    this.s = { ...this.s, at: c }; const k = this.b.stars.indexOf(c), N = this.noegle;
    if (N && c === this.b.key && !(this.s.mask & KEY)) { // nøglen flyver hen til lågen, som går op
      this.s.mask |= KEY; const l = this.things.get(this.b.gate)!, x = N.x, y = N.y; sfx.grow(); fx.sparkle(x, y, '#ffd75e', 12, 240); u.poke(6); await this.tween(N, { x: l.x, y: l.y - 40 }, 0.42, ease.inOut); Object.assign(N, { x, y, alpha: 0 }); sfx.snap(); bell(988, 0.35); l.poke(6); fx.sparkle(l.x, l.y - 40, '#ffd75e', 10, 200); void this.tween(this.laage, { v: 1 }, 0.4, ease.back);
    }
    if (k >= 0 && !(this.s.mask & (1 << k))) {
      this.s.mask |= 1 << k; const n = this.stars[k]; sfx.grow(); fx.sparkle(n.x, n.y, '#ffd75e', 14, 260); u.poke(6);
      void this.tween(n, { scale: n.scale * 1.7, alpha: 0 }, 0.35);
    }
  }
  /** Mod noget: bump, en sød hovedrysten, og noget, der drysser. */
  private async bump(d: Dir): Promise<Line> {
    const u = this.uni, p = this.foot(this.s.at), c = this.s.at, x = (c % this.b.cols) + DX[d], y = Math.floor(c / this.b.cols) + DY[d], inside = x >= 0 && y >= 0 && x < this.b.cols && y < this.b.rows;
    const laast = inside && y * this.b.cols + x === this.b.gate, kind = laast ? 'laage' : inside ? this.b.block.get(y * this.b.cols + x)! : 'busk', hx = p.x + DX[d] * this.cw * 0.52, hy = p.y + DY[d] * this.ch * 0.55; this.walk = 1;
    const far = kind === 'vand' ? 0.62 : 0.3;
    await this.tween(u, { x: p.x + DX[d] * this.cw * far, y: p.y + DY[d] * this.ch * far }, 0.2, ease.in); this.walk = 0; u.poke(10);
    if (inside) this.things.get(y * this.b.cols + x)?.poke(7);
    if (kind === 'vand') { sfx.splash(); for (let i = 0; i < 16; i++) fx.emit({ x: hx + rand(30, -30), y: hy, vx: rand(170, -170), vy: rand(-140, -360), g: 900, life: 0.7, size: rand(20, 10), vr: 0, rot: 0, color: pick(['#8fd8f7', '#c9effc']), kind: 'drop' }); }
    else if (kind === 'laage') { tone(260, { to: 180, dur: 0.1, vol: 0.4 }); tone(240, { to: 170, dur: 0.1, vol: 0.35, at: 0.13 }); this.noegle?.poke(9); }
    else if (kind === 'sten') { tone(190, { to: 110, dur: 0.16, vol: 0.5 }); hiss(900, { dur: 0.05, vol: 0.3 }); for (let i = 0; i < 6; i++) fx.emit({ x: hx, y: hy - 40, vx: rand(160, -160), vy: rand(-60, -220), g: 500, life: 0.6, size: 15, color: '#ffe08a', kind: 'star' }); }
    else { sfx.boing(); hiss(2600, { to: 1400, dur: 0.25, vol: 0.3 }); for (let i = 0; i < 14; i++) fx.emit({ x: hx + rand(20, -20), y: hy - 30 + rand(20, -20), vx: rand(150, -150), vy: rand(-40, -240), g: 380, life: rand(1, 0.6), size: rand(13, 7), color: pick(['#6cc46a', '#8edb7a', '#4fae5b']), kind: 'confetti' }); }
    await this.tween(u, p, 0.24, ease.out);
    void (async () => { for (const r of [0.16, -0.14, 0.1, -0.06, 0]) await this.tween(u, { rot: r }, 0.09, ease.inOut); })();
    await this.wait(0.2);
    return laast ? 'vej.laast' : kind === 'vand' ? 'vej.vand' : kind === 'sten' ? 'vej.sten' : 'vej.bump';
  }
  /** Den første brik, hvorefter målet ikke længere kan nås med de pladser, der er tilbage. -1 = der mangler bare noget. */
  private astray() {
    const m = this.sigte(); if (m) return this.prog.findIndex((t, i) => t && !same(t.cmd, m[i]));
    let s: State = { at: this.b.start, mask: 0 };
    for (const [i, t] of this.prog.entries()) { if (!t) continue; const q = apply(this.b, s, t.cmd); if (!q || !solve(this.b, q, this.slots.length - i - 1)) return i; s = q; }
    return -1;
  }
  private async hooray() {
    const u = this.uni, g = this.foot(this.b.goal), side = g.x < this.w * 0.56 ? 1 : -1, end = { x: clamp(g.x + side * this.w * 0.42, 150, this.w - 110), y: g.y < 280 ? 250 : 150 };
    this.making = { k: 'glas', stars: (this.making?.k === 'glas' ? this.making.stars : 0) + 1 + this.b.stars.length };
    this.hint = null; this.glad = true; u.poke(8); this.right(g.x, g.y - 50); void this.after(say(pick(['vej.naaede', 'vej.naaede', 'yes3', 'yes5'] as const)));
    this.bow = { k: 0, a: 1, p: [{ x: g.x, y: g.y + 6 }, { x: g.x + side * this.w * 0.1, y: Math.max(210 - (g.y + end.y) / 2, g.y - 440) }, end] };
    const bow = this.bow; sfx.magic();
    await this.tween(bow, { k: 1 }, 0.55, ease.inOut);
    // Op ad regnbuen, og ind i skyen
    this.face = side; this.walk = 1.6; this.onBow = 0; u.z = 720; const s = u.scale; let clop = 0;
    const ride = { t: 0 }; u.update = () => {
      const p = curve(bow.p, ride.t), q = curve(bow.p, Math.min(1, ride.t + 0.03)), a = Math.atan2(q.y - p.y, q.x - p.x); u.x = p.x; u.y = p.y - 8; u.rot = side > 0 ? a : a + Math.PI; if (u.rot > Math.PI) u.rot -= TAU; u.scale = s * (1 - ride.t * 0.25);
      if (ride.t < 1 && this.t > clop) { clop = this.t + 0.12; tone(900 + ride.t * 500, { to: 480, dur: 0.05, vol: 0.2 }); fx.emit({ x: u.x - side * 30, y: u.y, vy: -30, life: 0.7, size: 16, color: pick(['#ffd75e', '#ff8fba', '#8fd0ff']), kind: 'star' }); }
    };
    await this.tween(ride, { t: 1 }, 1.05, ease.inOut);
    u.update = undefined; void this.tween(u, { scale: 0, alpha: 0 }, 0.18); fx.puff(end.x, end.y - 10, '#ffffff', 9); fx.sparkle(end.x, end.y - 20, '#ff8fba', 14, 300); sfx.pop();
    void this.tween(bow, { a: 0 }, 0.45, ease.out, 0.2); this.clear();
    this.solved?.();
  }

  // ---- Hjælp og robot ----
  /** Næste rigtige handling. strict = ret fejl, før de er prøvet (hjælpehånden); ellers må de prøves først. */
  private next(strict: boolean): BotMove | null {
    if (this.busy || !this.b) return null;
    if (this.type === 'gaet') { const f = (n?: Node) => n && { tap: { x: n.x, y: n.y - this.ch * 0.3 } }, ok = this.buer.find((q) => q.c === this.b.goal)!.n; return ok.scale < 0.5 ? null : { ...f(ok)!, wrong: f(this.buer.find((q) => q.c !== this.b.goal)?.n) }; }
    const play = { tap: { x: this.playBtn.x, y: this.playBtn.y } }; if (hjemme(this.b, this.prog.flatMap((t) => (t ? [t.cmd] : [])))) return play;
    const m = this.sigte(); if (m) {
      const i = this.prog.findIndex((t, k) => !t || !same(t.cmd, m[k])), t = this.prog[i], at = { x: this.slots[i].x, y: this.slots[i].y }, P = (d: number) => ({ x: this.palette[d].x, y: this.palette[d].y });
      return !t ? { drag: [P(m[i].d), at], ...(this.type === 'gentag' && { wrong: { drag: [P((m[i].d + 1) % 4), at] as [Pt, Pt] } }) } : t.cmd.d === m[i].d && m[i].n > 1 ? { drag: [P(4), at] } : !strict && !this.ran ? play : { tap: at };
    }
    let s: State = { at: this.b.start, mask: 0 };
    for (const [i, t] of this.prog.entries()) {
      const left = this.slots.length - i, at = { x: this.slots[i].x, y: this.slots[i].y };
      if (!t) {
        const c = solve(this.b, s, left)?.[0]; if (!c) break;
        const from = { x: this.palette[c.d].x, y: this.palette[c.d].y }, other = this.palette[((c.d + 1 + (i % 3)) % 4) as Dir];
        return strict ? { drag: [from, at] } : i % 2 ? { drag: [from, at], wrong: { drag: [{ x: other.x, y: other.y }, at] } } : { tap: from, wrong: { tap: { x: other.x, y: other.y } } };
      }
      const q = apply(this.b, s, t.cmd);
      if (q && solve(this.b, q, left - 1)) { s = q; continue; }
      if (!strict && !this.ran) return play;
      const two = t.cmd.n === 1 && this.b.twice ? apply(this.b, s, { ...t.cmd, n: 2 }) : null;
      if (two && solve(this.b, two, left - 1)) return { drag: [{ x: this.palette[4].x, y: this.palette[4].y }, at] };
      return { tap: at };
    }
    return play;
  }
  bot() { return this.tur ? this.tur.bot() : this.next(false); }

  // ---- Tegning ----
  private drawUni(g: G) {
    const run = this.walk > 0;
    if (this.onBow < 0) shadow(g, 0, 0, 74, 0.2);
    g.translate(0, -this.jump.y / this.uni.scale * 0.6); g.scale(this.face, 1);
    pony(g, { t: this.t * (this.walk > 1 ? 1.5 : 1), walk: run ? 1 : 0, happy: this.glad, open: this.glad ? 0.6 : 0, look: { x: 0.7, y: 0 } }, PONIES.enhjoerning);
  }
  private drawTrail(g: G) {
    // Niveau 1: et svagt spor viser vejen. Efter gentagne fejl kommer sporet også ellers, og skridtet, der drillede, er af guld.
    const A = this.aid, way = A ? A.way.slice(0, A.all || this.level === 1 ? 99 : A.at + 1) : this.level === 1 && this.type === 'plain' ? this.b.plan : [];
    let s: State = { at: this.b.start, mask: 0 };
    g.save(); const al = g.globalAlpha;
    for (const [i, c] of way.entries()) {
      const q = apply(this.b, s, c), gold = A?.at === i; if (!q) break; const a = this.foot(s.at), z = this.foot(q.at), k0 = gold ? 1.5 + Math.sin(this.t * 6) * 0.2 : 1;
      g.globalAlpha = al * (gold ? 1 : A ? 0.85 : 0.55 + Math.sin(this.t * 2.5) * 0.08); g.fillStyle = gold ? '#ffcb3a' : '#fffaf0';
      for (const k of [0.36, 0.56, 0.76]) { g.beginPath(); g.ellipse(lerp(a.x, z.x, k), lerp(a.y, z.y, k) - 6, 9 * k0, 7.5 * k0, 0, 0, TAU); g.fill(); if (gold) line(g, '#fffaf0', 3, (o) => o.ellipse(lerp(a.x, z.x, k), lerp(a.y, z.y, k) - 6, 9 * k0, 7.5 * k0, 0, 0, TAU)); }
      s = q;
    }
    g.restore();
    for (const m of this.marks) { m.a = Math.min(1, m.a + 0.08); g.save(); g.globalAlpha *= m.a * 0.55; g.translate(m.x, m.y - 4); g.rotate(m.r + Math.PI / 2); hoof(g, 0.8, '#3f8a3c'); g.restore(); }
  }
  private drawPad(g: G) {
    sprite(g, 'vejpad' + (this.b?.twice ?? false), 350, 410, (q) => {
      const p = path((c) => { c.roundRect(-58, -164, 116, 328, 34); c.roundRect(-164, -58, 328, 116, 34); });
      shadow(q, 0, 166, 110, 0.18); q.save(); q.translate(0, 7); fill(q, p, '#c98f5c'); q.restore(); fill(q, p, '#eec48e');
      for (const d of DIRS) fill(q, box(DX[d] * 106 - 49, DY[d] * 106 - 49, 98, 98, 26), 'rgba(140,86,42,.2)');
      if (this.b?.twice) fill(q, circle(0, 0, 46), 'rgba(140,86,42,.2)');
      else { q.save(); q.translate(0, 22); q.scale(1.1, 1.1); flower(q, 0, PAL.pink); q.restore(); }
    });
  }
  private ringen = 0;
  private drawRow(g: G) {
    if (!this.slots.length) return; const n = this.slots.length, a = this.slots[0].x, z = this.slots[n - 1].x, y = this.rowY;
    g.save(); g.translate((a + z) / 2, y);
    sprite(g, `vejrk${n}x${Math.round(this.gapX)}`, z - a + 200, 190, (q) => {
      const w = z - a + 128; shadow(q, 0, 58, w * 0.55, 0.2); clay(q, box(-w / 2, -58, w, 116, 34), '#e2ab72', -58, 58, 8);
      q.save(); q.globalAlpha = 0.16; for (const o of [-30, 4, 34]) line(q, '#8a5a3b', 3, (c) => { c.moveTo(-w / 2 + 26, o); c.quadraticCurveTo(0, o + 7, w / 2 - 26, o - 3); }); q.restore();
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * this.gapX, p = box(x - 48, -48, 96, 96, 25); fill(q, p, '#b87f4c'); q.save(); q.clip(p); const r = new Path2D(); r.rect(-2000, -200, 4000, 400); r.addPath(p, new DOMMatrix([1, 0, 0, 1, 0, 7])); q.fillStyle = 'rgba(80,42,20,.28)'; q.fill(r, 'evenodd'); q.restore();
      }
    });
    g.restore();
    // Ringen: brikkerne bliver gået flere gange. Prikkerne viser hvor mange, og de tændes undervejs
    const N = this.b.gange; if (N > 1) {
      this.ringen = Math.max(0, this.ringen - 0.03); g.save(); g.translate(z + 118, y); const k = 1 + this.ringen * 0.15; g.scale(k, k); g.save(); g.rotate(-this.ringen * TAU); sprite(g, 'vejring', 130, 130, (q) => { shadow(q, 0, 44, 40, 0.2); for (const [c, w, o] of [['#b87a12', 17, 4], ['#ffcb3a', 13, 0]] as const) { line(q, c, w, (v) => v.arc(0, o, 38, -0.95, 3.95)); fill(q, path((v) => { const a = 3.95, x = 38 * Math.cos(a), y = 38 * Math.sin(a) + o, tx = -Math.sin(a), ty = Math.cos(a); v.moveTo(x + tx * 26, y + ty * 26); v.lineTo(x - ty * 21, y + tx * 21); v.lineTo(x + ty * 21, y - tx * 21); v.closePath(); }), c); } }); g.restore(); fill(g, circle(0, 0, 25), '#fffaf0'); g.fillStyle = '#6b4312'; g.font = '700 38px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(N), 0, 3); g.textBaseline = 'alphabetic';
      for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * 21; fill(g, circle(x, 57, 8), '#a8713c'); if (i < this.omgang) fill(g, circle(x, 56, 6.5), '#ffe066'); } g.restore();
    } else if (this.type !== 'gaet') for (let i = 0; i < 3; i++) { const x = z + 78 + i * 16; if (x < this.w - 142) { g.fillStyle = `rgba(255,250,240,${0.35 + 0.45 * Math.max(0, Math.sin(this.t * 4 - i * 0.9))})`; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); } }
    const s = this.slots[this.gap]; if (s && !this.prog[this.gap]) { const k = 0.5 + Math.sin(this.t * 6) * 0.5; line(g, `rgba(255,250,240,${0.45 + k * 0.5})`, 6 + k * 3, (q) => q.roundRect(s.x - 47, s.y - 47, 94, 94, 25)); }
  }
  private drawBow(g: G) {
    const b = this.bow; if (!b || b.a <= 0) return;
    const cs = ['#ff6f6b', '#ffa04d', '#ffd64f', '#6dcf79', '#5fb2f5', '#a884e8'], w = 13, N = 34, m = Math.max(1, Math.round(N * b.k)); g.save(); g.globalAlpha *= b.a; g.lineCap = 'butt'; g.lineJoin = 'round'; g.lineWidth = w + 1;
    const pt = Array.from({ length: m + 1 }, (_, i) => { const t = i / N, p = curve(b.p, t), q = curve(b.p, t + 0.01), l = Math.hypot(q.x - p.x, q.y - p.y); return { x: p.x, y: p.y, nx: (q.y - p.y) / l, ny: -(q.x - p.x) / l }; });
    const s = b.p[2].x > b.p[0].x ? 1 : -1;
    cs.forEach((c, i) => { const o = (2.2 - i) * w * s; g.strokeStyle = c; g.beginPath(); for (const p of pt) g.lineTo(p.x + p.nx * o, p.y + p.ny * o); g.stroke(); });
    g.globalAlpha *= 0.3; g.strokeStyle = '#fffaf0'; g.lineWidth = 5; g.beginPath(); for (const p of pt) g.lineTo(p.x + p.nx * 2.3 * w * s, p.y + p.ny * 2.3 * w * s); g.stroke(); g.globalAlpha /= 0.3;
    for (const [p, k] of [[b.p[0], clamp(b.k * 4)], [b.p[2], clamp(b.k * 6 - 5)]] as const) { g.save(); g.translate(p.x, p.y + 6); cloud(g, 1.05 * ease.back(k), '#ffffff'); g.restore(); }
    g.restore();
  }
}
const curve = ([a, b, c]: [Pt, Pt, Pt], t: number): Pt => ({ x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * b.x + t * t * c.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * b.y + t * t * c.y });

/** Hovaftryk, spidsen opad. */
const hoof = (g: G, s: number, c: string) => { g.save(); g.scale(s, s); for (const k of [-1, 1]) fill(g, path((p) => { p.moveTo(k * 1.2, 7); p.lineTo(k * 1.2, -4); p.quadraticCurveTo(k * 1.5, -11, k * 6, -9); p.bezierCurveTo(k * 11, -6, k * 11, 6, k * 7, 9); p.quadraticCurveTo(k * 3, 11, k * 1.2, 7); }), c); g.restore(); };

// ---- Brikker ----
function arrow(g: G, s: number, c: string) {
  const p = path((q) => { q.moveTo(0, -31 * s); q.lineTo(27 * s, -3 * s); q.lineTo(11 * s, -3 * s); q.lineTo(11 * s, 28 * s); q.lineTo(-11 * s, 28 * s); q.lineTo(-11 * s, -3 * s); q.lineTo(-27 * s, -3 * s); q.closePath(); });
  g.lineJoin = 'round'; g.lineWidth = 8 * s; g.strokeStyle = g.fillStyle = c; g.fill(p); g.stroke(p);
}
/** En pilebrik, 96 × 96. lit 0..1 = bliver udført nu. */
export function drawTile(g: G, c: Cmd, lit: number) {
  if (lit > 0.9) { g.fillStyle = 'rgba(255,250,220,.95)'; g.beginPath(); g.roundRect(-58, -62, 116, 116, 34); g.fill(); g.translate(0, -7); }
  const a = g.globalAlpha; if (lit > 0 && lit < 0.9) g.globalAlpha = a * 0.72;
  sprite(g, `vejpil${c.d}${c.n}`, 130, 130, (q) => {
    const col = HUE[c.d]; q.save(); q.translate(0, 5); fill(q, box(-47, -47, 94, 94, 25), dark(col, 0.32)); q.restore(); clay(q, box(-47, -48, 94, 94, 25), col, -48, 46, 6);
    q.save(); q.rotate((c.d * Math.PI) / 2);
    if (c.n === 1) { q.save(); q.translate(0, 4); arrow(q, 1, alpha(dark(col, 0.5), 0.3)); q.restore(); arrow(q, 1, '#fffaf0'); }
    else for (const o of [16, -15]) { q.save(); q.translate(0, o); const v = (y: number, k: string) => line(q, k, 15, (t) => { t.moveTo(-22, y + 11); t.lineTo(0, y - 11); t.lineTo(22, y + 11); }); v(3, alpha(dark(col, 0.5), 0.3)); v(0, '#fffaf0'); q.restore(); }
    q.restore();
    if (c.n === 2) { clay(q, circle(38, -38, 21), X2, -59, -17, 3); digit(q, 38, -37, 29); }
    gloss(q, -26, -38, 12, 4, -0.15, 0.4);
  });
  g.globalAlpha = a;
}
const digit = (g: G, x: number, y: number, s: number) => { g.fillStyle = '#6b4312'; g.font = `700 ${s}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('2', x, y + 1); g.textBaseline = 'alphabetic'; };
/** "Gange to": lægges oven på en pil. */
function drawTwo(g: G, t: number) {
  g.rotate(Math.sin(t * 2.2) * 0.04);
  sprite(g, 'vejto', 130, 130, (q) => {
    q.save(); q.translate(0, 5); fill(q, circle(0, 0, 45), dark(X2, 0.3)); q.restore(); clay(q, circle(0, -1, 45), X2, -46, 44, 6); digit(q, 0, 2, 58);
    for (const s of [-1, 1]) line(q, '#fffaf0', 6, (c) => { c.moveTo(s * 29, -8); c.lineTo(s * 35, 0); c.lineTo(s * 29, 8); }); gloss(q, -14, -33, 14, 5, -0.3, 0.5);
  });
}

// ---- Engen ----
/** Græsfelter med hæk rundt om. Origo i midten. */
function drawField(g: G, cols: number, rows: number, cw: number, ch: number) {
  const w = cols * cw, h = rows * ch, r = seeded(cols * 7 + rows); g.translate(-w / 2, -h / 2);
  g.save(); g.translate(w / 2, h + 34); shadow(g, 0, 0, w * 0.6, 0.25); g.restore();
  clay(g, box(-34, -30, w + 68, h + 66, 46), '#5fae58', -30, h + 36, 9);
  const bush = (x: number, y: number, s: number) => { clay(g, circle(x, y, s), r() > 0.5 ? '#57b35f' : '#66c06a', y - s, y + s, s * 0.18); if (r() > 0.72) for (let i = 0; i < 3; i++) fill(g, circle(x + (r() - 0.5) * s, y + (r() - 0.6) * s, 3.4), pick2(r(), ['#fffaf0', '#ff9ec4', '#ffe08a'])); };
  for (let x = -16; x <= w + 18; x += 31) bush(x, -14 + r() * 4, 20 + r() * 4);
  const field = box(-4, -4, w + 8, h + 8, 26); fill(g, field, '#8ed072'); g.save(); g.clip(field);
  for (let i = 0; i < cols * rows; i++) {
    const x = (i % cols) * cw, y = Math.floor(i / cols) * ch, odd = ((i % cols) + Math.floor(i / cols)) % 2;
    clay(g, box(x + 3, y + 3, cw - 6, ch - 6, 20), odd ? '#a5e085' : '#b9ea98', y, y + ch, 4);
    for (let k = 0; k < 3; k++) { const tx = x + 16 + r() * (cw - 32), ty = y + 20 + r() * (ch - 34); if (r() > 0.45) line(g, alpha('#5cab4c', 0.5), 3, (q) => { q.moveTo(tx - 5, ty - 7); q.quadraticCurveTo(tx - 2, ty - 2, tx, ty); q.quadraticCurveTo(tx + 1, ty - 5, tx + 5, ty - 9); }); }
  }
  g.restore();
  for (const x of [-22, w + 22]) for (let y = 8; y <= h; y += 30) bush(x + r() * 4 - 2, y, 19 + r() * 4);
  for (let x = -16; x <= w + 18; x += 31) bush(x, h + 20 + r() * 3, 20 + r() * 4);
}
const pick2 = (v: number, a: string[]) => a[Math.floor(v * a.length) % a.length];
/** Det, der er i vejen. Origo ved jorden, passer til et felt på 120. */
function drawBlock(g: G, k: Block, v: number) {
  if (k === 'vand') {
    shadow(g, 0, 4, 60, 0.12); clay(g, path((p) => { p.moveTo(-50, -2); p.bezierCurveTo(-56, -34, -14, -32, -4, -30); p.bezierCurveTo(24, -42, 56, -24, 50, 0); p.bezierCurveTo(48, 26, 8, 20, -4, 22); p.bezierCurveTo(-26, 28, -48, 20, -50, -2); }), '#a5835e', -36, 26, 3);
    clay(g, path((p) => { p.moveTo(-42, -2); p.bezierCurveTo(-46, -27, -12, -25, -2, -23); p.bezierCurveTo(22, -34, 47, -19, 42, 0); p.bezierCurveTo(40, 19, 8, 13, -4, 15); p.bezierCurveTo(-22, 20, -40, 14, -42, -2); }), '#74c9f2', -30, 20, 4);
    line(g, 'rgba(255,255,255,.75)', 4, (q) => { q.moveTo(-26, -8); q.quadraticCurveTo(-16, -14, -4, -11); q.moveTo(10, 3); q.quadraticCurveTo(20, 5, 28, -1); });
  } else if (k === 'sten') {
    shadow(g, 0, 2, 54, 0.26); clay(g, path((p) => { p.moveTo(-46, -4); p.bezierCurveTo(-54, -36, -30, -66, -2, -66); p.bezierCurveTo(30, -68, 52, -34, 46, -4); p.bezierCurveTo(34, 8, -34, 8, -46, -4); }), v ? '#b3a9c4' : '#a7b3c4', -66, 6, 7);
    clay(g, path((p) => { p.moveTo(18, 2); p.bezierCurveTo(12, -20, 28, -32, 40, -28); p.bezierCurveTo(56, -24, 58, -4, 50, 4); p.bezierCurveTo(40, 8, 24, 8, 18, 2); }), '#c6bdd4', -30, 8, 4);
    fill(g, path((p) => { p.moveTo(-40, -34); p.bezierCurveTo(-30, -66, 10, -72, 22, -56); p.bezierCurveTo(10, -48, 2, -56, -8, -48); p.bezierCurveTo(-18, -40, -26, -46, -40, -34); }), '#8fce77'); gloss(g, -18, -30, 7, 4, -0.4, 0.4);
  } else {
    shadow(g, 0, 2, 58, 0.26); const c = v === 1 ? '#4faa60' : '#5bb766';
    clay(g, circle(-27, -27, 27), c, -54, 0, 5); clay(g, circle(28, -25, 26), c, -51, 1, 5); clay(g, circle(0, -48, 32), light(c, 0.08), -80, -16, 6); clay(g, oval(0, -16, 34, 20), c, -36, 4, 4);
    const r = seeded(v + (k === 'baer' ? 9 : 2)); for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * 32, x = Math.cos(a) * d * 1.3, y = -36 + Math.sin(a) * d; if (k === 'baer') { clay(g, circle(x, y, 6.5), '#f2545b', y - 6, y + 6, 1.5); fill(g, circle(x - 2, y - 2, 1.8), 'rgba(255,255,255,.8)'); } else line(g, alpha(light(c, 0.35), 0.8), 3.5, (q) => q.arc(x, y, 6, 3.5, 5.6)); }
  }
}
function drawStar(g: G, t: number) {
  shadow(g, 0, 32, 34, 0.2); g.translate(0, Math.sin(t * 2.6) * 5 - 6); g.rotate(Math.sin(t * 1.7) * 0.12);
  sprite(g, 'vejstj', 120, 120, (q) => {
    const gl = q.createRadialGradient(0, 0, 8, 0, 0, 56); gl.addColorStop(0, 'rgba(255,240,150,.85)'); gl.addColorStop(1, 'rgba(255,240,150,0)'); q.fillStyle = gl; q.beginPath(); q.arc(0, 0, 56, 0, TAU); q.fill();
    const p = path((c) => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 19 : 35; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); });
    q.lineJoin = 'round'; q.lineWidth = 9; q.strokeStyle = '#f2ae1c'; q.stroke(p); clay(q, p, '#ffcf3f', -36, 32, 4); gloss(q, -9, -9, 6, 4, -0.5, 0.8);
  });
}
/** Regnbuen, der er hjem. */
export function drawGoal(g: G, t: number) {
  shadow(g, 0, 2, 58, 0.2); const k = 1 + Math.sin(t * 2.4) * 0.03; g.scale(k, k); g.translate(0, -45);
  sprite(g, 'vejmaal', 150, 130, (q) => {
    q.translate(0, 45); ['#ff6f6b', '#ffa04d', '#ffd64f', '#6dcf79', '#5fb2f5', '#a884e8'].forEach((c, i) => { q.strokeStyle = c; q.lineWidth = 7.6; q.lineCap = 'butt'; q.beginPath(); q.arc(0, -8, 51 - i * 6.6, Math.PI, 0); q.stroke(); });
    for (const s of [-1, 1]) { q.save(); q.translate(s * 37, -8); cloud(q, 0.3); q.restore(); }
  });
}
/** Nøglen til lågen. */
function noeglen(g: G, t: number) {
  shadow(g, 0, 34, 30, 0.2); g.translate(0, Math.sin(t * 2.4) * 5 - 6); g.rotate(Math.sin(t * 1.6) * 0.14);
  sprite(g, 'vejnoegle', 120, 130, (q) => {
    const gl = q.createRadialGradient(0, 0, 8, 0, 0, 56); gl.addColorStop(0, 'rgba(255,240,150,.85)'); gl.addColorStop(1, 'rgba(255,240,150,0)'); q.fillStyle = gl; q.beginPath(); q.arc(0, 0, 56, 0, TAU); q.fill();
    for (const [c, o] of [['#c98412', 4], ['#ffcf3f', 0]] as const) { line(q, c, 12, (v) => { v.arc(0, -20 + o, 15, 0, TAU); }); line(q, c, 11, (v) => { v.moveTo(0, -4 + o); v.lineTo(0, 36 + o); v.moveTo(0, 34 + o); v.lineTo(15, 34 + o); v.moveTo(0, 19 + o); v.lineTo(12, 19 + o); }); } line(q, 'rgba(255,255,255,.7)', 4, (v) => v.arc(0, -20, 15, 3.4, 4.6));
  });
}
/** Lågen. v: 0 = låst, 1 = åben. Origo ved jorden. */
function laagen(g: G, v: number) {
  g.translate(0, -50);
  sprite(g, 'vejstolper', 170, 190, (q) => { q.translate(0, 50); shadow(q, 0, 2, 58, 0.24); for (const s of [-1, 1]) { clay(q, box(s * 46 - 8, -78, 16, 84, 6), '#a8713c', -78, 6, 3); clay(q, circle(s * 46, -82, 10), '#ffcb3a', -92, -72, 2); } });
  g.save(); g.translate(-38, 0); g.scale(1 - clamp(v) * 0.78, 1); g.translate(38, 0); sprite(g, 'vejlaage', 170, 190, (q) => { q.translate(0, 50); for (let i = 0; i < 4; i++) clay(q, path((p) => { const x = -36 + i * 18.6; p.moveTo(x, 0); p.lineTo(x, -58); p.lineTo(x + 8, -68); p.lineTo(x + 16, -58); p.lineTo(x + 16, 0); p.closePath(); }), '#e2a566', -68, 0, 3); for (const y of [-48, -18]) clay(q, box(-38, y, 76, 11, 4), '#c98548', y, y + 11, 2); }); g.restore();
  if (v < 0.5) sprite(g, 'vejlaas', 100, 190, (q) => { q.translate(0, 50); line(q, '#c9ced9', 6, (p) => p.arc(0, -40, 10, Math.PI, 0)); clay(q, box(-16, -40, 32, 28, 8), '#ffcb3a', -40, -12, 3); fill(q, circle(0, -28, 4), '#6b4312'); fill(q, box(-2, -28, 4, 9, 1), '#6b4312'); });
}
