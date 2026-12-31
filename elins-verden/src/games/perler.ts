import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx, heartPath, starPath } from '../engine/particles';
import { bell, say, sfx, type Line } from '../engine/audio';
import { DrypTur } from './dryptur';
import { brings, nod, quiet } from './rim';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, poly, shadow, sprite } from '../art/kit';
import { PONIES, SADDLE, pony, seat, type PonyId } from '../art/pony';
import type { Life } from '../art/critters';
import { TAU, clamp, dark, ease, lerp, light, pick, rand, sample, shuffle } from '../engine/util';
import { treatOf } from './tal';
import { motif } from '../art/made';
import { opgave } from '../store';
import { FARVER, afkod, fnugPerle, fuglPerle, kode, sten } from '../art/perler';

/** Perlerne: hver sin farve, form og tone, så mønsteret kan ses, mærkes på formen og høres. */
const BEADS = [
  { c: PAL.orange, f: 523 }, { c: '#ffd02f', f: 587 }, { c: '#ff7fb2', f: 659 }, { c: PAL.blue, f: 784 }, { c: '#a877e6', f: 880 }, { c: PAL.green, f: 1047 }, { c: '#f2514b', f: 1175 },
] as const;
const KINDS = BEADS.map((_, i) => i);
/** Tone og farve for en perle. Ædelsten (100+) synger efter farve og lidt lysere for hver form. */
const tone_ = (k: number) => (k < 100 ? BEADS[k].f : [523, 659, 784, 988][afkod(k).c] * [1, 1.122, 1.26, 1.335][afkod(k).s]), kul = (k: number) => (k < 100 ? BEADS[k].c : FARVER[afkod(k).c]);
/** naeste/mangler/faerdig = mønster, der gentager sig, igen = i egne farver, vokser = en mere for hver gang, fejl = find den forkerte, spejl = ens fra begge ender, to = farve og form hver for sig. */
export const TYPER = { naeste: [1, 3], mangler: [1, 6], fejl: [2, 8], faerdig: [3, 6], igen: [4, 8], vokser: [4, 8], spejl: [5, 8], to: [5, 8] } as const;
export type Type = keyof typeof TYPER;
/** En perle, r = 40, med guldhætter, hvor snoren går igennem. */
export function bead(g: G, k: number) {
  if (k >= 1000) return fuglPerle(g, k); if (k >= 900) return fnugPerle(g, k); // sommerfugle og snefnug fra spejlspillet
  if (k >= 100) { g.save(); g.scale(0.86, 0.86); sten(g, afkod(k)); g.restore(); return; } // ædelsten fra Skattekammeret
  sprite(g, 'per-' + k, 116, 116, (q) => {
    const { c } = BEADS[k], cap = (x: number) => { clay(q, box(x - 6, -10, 12, 20, 5), '#ffd873', -10, 10, 2); };
    cap(-43); cap(43);
    if (k === 0) { const p = circle(0, 0, 40); clay(q, p, c, -40, 40, 7); q.save(); q.clip(p); for (const x of [-26, 0, 26]) line(q, 'rgba(255,250,240,.75)', 8, (v) => { v.moveTo(x - 10, -44); v.quadraticCurveTo(x + 16, 0, x - 10, 44); }); q.restore(); }
    else if (k === 1) { const p = path((v) => { for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5 - Math.PI / 2, b = a + TAU / 10; const [x, y] = [Math.cos(a) * 45, Math.sin(a) * 45 + 3], [u, w] = [Math.cos(b) * 27, Math.sin(b) * 27 + 3]; if (!i) v.moveTo(x * 0.8 - 5, y * 0.8); v.lineTo(x * 0.86 - Math.cos(b) * 4, y * 0.86); v.quadraticCurveTo(x, y, x * 0.86 + Math.cos(b) * 5, y * 0.86); v.lineTo(u, w); } v.closePath(); }); q.lineJoin = 'round'; q.lineWidth = 9; q.strokeStyle = dark(c, 0.06); q.stroke(p); clay(q, p, c, -45, 40, 5); fill(q, circle(0, 3, 8), '#fff3b8'); }
    else if (k === 2) { q.translate(0, 3); clay(q, path((v) => heartPath(v, 41)), c, -36, 40, 7); }
    else if (k === 3) { clay(q, box(-37, -37, 74, 74, 17), c, -37, 37, 7); for (const [x, y] of [[-16, -16], [16, -16], [0, 0], [-16, 16], [16, 16]]) fill(q, circle(x, y, 6), 'rgba(255,250,240,.85)'); }
    else if (k === 4) { for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; clay(q, circle(Math.cos(a) * 25, Math.sin(a) * 25, 17), c, Math.sin(a) * 25 - 17, Math.sin(a) * 25 + 17, 3); } clay(q, circle(0, 0, 14), '#ffd348', -14, 14, 3); }
    else if (k === 5) { clay(q, path((v) => { v.moveTo(0, -44); v.bezierCurveTo(10, -20, 37, -8, 36, 14); v.bezierCurveTo(35, 50, -35, 50, -36, 14); v.bezierCurveTo(-37, -8, -10, -20, 0, -44); }), c, -44, 41, 7); }
    else { const p = path((v) => { v.moveTo(0, -42); v.quadraticCurveTo(4, -42, 9, -36); v.lineTo(39, -6); v.quadraticCurveTo(44, 0, 39, 6); v.lineTo(8, 37); v.quadraticCurveTo(0, 44, -8, 37); v.lineTo(-39, 6); v.quadraticCurveTo(-44, 0, -39, -6); v.lineTo(-9, -36); v.quadraticCurveTo(-4, -42, 0, -42); }); clay(q, p, c, -42, 42, 6); fill(q, poly(0, -20, 20, 0, 0, 20, -20, 0), light(c, 0.3)); fill(q, poly(0, -20, 20, 0, 0, 0, -20, 0), 'rgba(255,255,255,.35)'); }
    gloss(q, k === 4 ? -28 : -15, k === 5 ? 2 : -22, 9, 5, -0.6, 0.6);
  });
}

motif.bead = bead;
/** sym = bogstavet i mønsteret. */
interface Bead { k: number; hop: number; want: number; sym: string }
/** En snor med perler. dy = på vej ind, pluck = snoren svirper, fly = på vej til ponyen. */
interface Row { b: Bead[]; y: number; pitch: number; dy: number; pluck: number; fly: number; n: Node }
/** cuts = hvor hvert led begynder; own = samme mønster i barnets egne farver. */
export interface Job { type: Type; full: string; gaps: number[]; cuts: number[]; line: Line; /** Perlerne selv, når de ikke bare er ét bogstav = én slags. */ koder?: number[]; bakke?: number[]; /** fejl: pladsen, og hvad der sidder der. */ skidt?: { i: number; sym: string; k?: number }; own?: boolean }
interface Pony { n: Node; id: PonyId; walk: number; happy: number; open: number; gem: number[]; way: number }
/** Hvor smykket sidder i ponyens egne mål: om halsen eller som seletøj langs siden. */
const WAYS: [Pt, Pt, Pt, Pt][] = [[{ x: 52, y: -82 }, { x: 50, y: -34 }, { x: 4, y: -26 }, { x: -16, y: -72 }], [{ x: 53, y: -80 }, { x: 34, y: -28 }, { x: -40, y: -22 }, { x: -62, y: -76 }]];
const along = (w: number, u: number): Pt => { const [a, b, c, d] = WAYS[w], v = 1 - u, k = (z: 'x' | 'y') => v ** 3 * a[z] + 3 * v * v * u * b[z] + 3 * v * u * u * c[z] + u ** 3 * d[z]; return { x: k('x'), y: k('y') }; };
const gemScale = (w: number, n: number) => clamp((w ? 178 : 132) / n / 88, 0.14, 0.27);

// ---- Mønstrene ----
const fyld = (u: string, n: number) => u.repeat(Math.ceil(n / u.length)).slice(0, n);
/** De mønstre med en fast rytme (højst halvt så lang som kæden), som passer på alt det, der kan ses. Tomme pladser er null. */
export function rytmer<T>(vis: (T | null)[]): T[][] {
  const n = vis.length, ud: T[][] = []; for (let p = 1; p <= n / 2; p++) { const u: (T | null)[] = Array(p).fill(null); if (vis.every((v, i) => v === null || (u[i % p] === null ? ((u[i % p] = v), true) : u[i % p] === v)) && u.every((v) => v !== null)) { const f = vis.map((_, i) => u[i % p]!); if (!ud.some((o) => o.join() === f.join())) ud.push(f); } } return ud;
}
/** Kan perlerne på snoren kun fortsætte på én måde? */
const entydig = (full: string, gaps: number[]) => { const l = rytmer([...full].map((c, i) => (gaps.includes(i) ? null : c))); return l.length === 1 && l[0].join('') === full; };
/** De steder, hvor én ny perle gør rytmen hel igen. */
export const retninger = (r: string[]) => r.flatMap((_, i) => rytmer(r.map((c, j) => (j === i ? null : c))).filter((f) => f[i] !== r[i]).map((f) => ({ i, sym: f[i] })));
export function lavKaede(type: Type, lv: number): Job {
  const U = (...a: string[]) => pick(a), slut = (n: number, m: number) => Array.from({ length: m }, (_, i) => n - m + i);
  for (;;) {
    const j = (full: string, gaps: number[], u: number | number[], line: Line): Job => ({ type, full, gaps, line, cuts: Array.isArray(u) ? u : Array.from({ length: 12 }, (_, i) => i * u) });
    const u = lv < 2 ? 'AB' : lv < 3 ? U('AAB', 'ABB', 'AB') : lv < 4 ? U('ABC', 'AABB', 'ABB', 'AAB') : lv < 5 ? U('ABC', 'AABB', 'ABB', 'ABAC', 'ABA') : U('ABAC', 'AABC', 'ABBC', 'ABCB', 'AABB', 'ABCC'), n = lv < 2 ? pick([6, 7]) : u.length > 3 ? 9 : pick([7, 8, 9]); let m: Job;
    if (type === 'naeste') m = j(fyld(u, n), [n - 1], u.length, 'perler.naeste');
    else if (type === 'mangler') { const a = 2 + Math.floor(Math.random() * (n - 3)), b = a + pick([2, 3]); m = lv > 4 && b < n ? j(fyld(u, n), [a, b], u.length, 'perler.faerdig') : j(fyld(u, n), [a], u.length, 'perler.mangler'); }
    else if (type === 'faerdig') m = j(fyld(u, n), slut(n, lv > 4 ? 3 : 2), u.length, 'perler.faerdig');
    // Kun den første perle er givet: barnet skal oversætte resten og vælger selv de andre farver
    else if (type === 'igen') { const v = lv < 6 ? U('AAB', 'ABB', 'ABC', 'AABB', 'ABA') : U('ABAC', 'AABC', 'ABCB', 'ABBC', 'ABAAC'), l = v.length * (v.length > 4 ? 1 : 2); return { ...j(fyld(v, l), Array.from({ length: l - 1 }, (_, i) => i + 1), v.length, 'perler.igen'), own: true }; }
    else if (type === 'vokser') {
      // Mindst tre hele skridt kan ses, så kun ét kan være det næste
      const [full, g, cuts] = pick<[string, number, number[]]>([['AAAABBBAAB', 2, [0, 4, 7, 9]], ['ABBCCCDDDD', 2, [0, 1, 3, 6]], ['ABABBABBBABBBB', 2, [0, 2, 5, 9]], ['ABAABAAABAAAAB', 2, [0, 2, 5, 9]], ...(lv > 5 ? [['ABAABBAAABBB', 3, [0, 2, 6]], ['ABCABBCABBBC', 3, [0, 3, 7]], ['AAAABBBAAB', 3, [0, 4, 7, 9]]] as [string, number, number[]][] : [])]);
      return j(full, slut(full.length, g), cuts, 'perler.vokser');
    } else if (type === 'spejl') {
      const h = lv < 6 ? 3 : 4, a = Array.from({ length: h }, () => U('A', 'B', 'C', ...(lv > 6 ? ['D'] : []))).join(''), midt = Math.random() < 0.5 || lv > 7 ? U('A', 'B', 'C') : '', full = a + midt + [...a].reverse().join(''); if (new Set(a).size < 3 || a.at(-1) === midt) continue; const l = full.length;
      return j(full, Array.from({ length: h }, (_, i) => l - h + i).filter((i) => lv > 6 || i < l - 1), [], 'perler.spejlet');
    } else if (type === 'to' || lv > 6) {
      // Farven har sin rytme, og formen har sin egen
      const [a, b] = lv < 6 ? pick([['AB', 'AAB'], ['AB', 'ABB'], ['ABC', 'AB'], ['AB', 'ABC']]) : pick([['ABC', 'AB'], ['AB', 'ABC'], ['ABC', 'AABB'], ['AAB', 'AB'], ['AABB', 'ABC'], ['AB', 'AABB']]), l = Math.max(a.length, b.length) > 3 ? 9 : 8, cs = shuffle([0, 1, 2, 3]), ss = shuffle([0, 1, 2, 3]), c = [...fyld(a, l)].map((x) => cs[x.charCodeAt(0) - 65]), f = [...fyld(b, l)].map((x) => ss[x.charCodeAt(0) - 65]), sten_ = (x: number, y: number) => kode({ c: x, s: y, z: 1, m: 0 }), koder = c.map((x, i) => sten_(x, f[i])), full = koder.map((k) => String.fromCharCode(k)).join('');
      if (type === 'to') {
        const g = slut(l, lv < 7 ? 2 : 3), vc = rytmer(c.map((x, i) => (g.includes(i) ? null : x))), vf = rytmer(f.map((x, i) => (g.includes(i) ? null : x))); if (vc.length !== 1 || vf.length !== 1) continue; if (vc[0].join() !== c.join() || vf[0].join() !== f.join()) continue;
        const ja = [...new Set(g.map((i) => koder[i]))], nej = shuffle([...new Set(g.flatMap((i) => [0, 1, 2, 3].flatMap((x) => [sten_(x, f[i]), sten_(c[i], x)])))].filter((k) => !ja.includes(k))).sort((x, y) => +koder.includes(y) - +koder.includes(x)); return { ...j(full, g, [], 'perler.to'), koder, bakke: [...ja, ...nej].slice(0, lv < 7 ? 5 : 6) };
      }
      // Den forkerte har kun forkert farve eller kun forkert form
      const i = 1 + Math.floor(Math.random() * (l - 1)), nyC = Math.random() < 0.5, x = pick([0, 1, 2, 3].filter((q) => (nyC ? c.includes(q) && q !== c[i] : f.includes(q) && q !== f[i]))), c2 = c.map((q, k) => (k === i && nyC ? x : q)), f2 = f.map((q, k) => (k === i && !nyC ? x : q)), S = (q: number[]) => q.map(String), rc = nyC ? retninger(S(c2)) : [], rf = nyC ? [] : retninger(S(f2));
      if (rytmer(S(nyC ? f2 : c2)).length !== 1 || rytmer(S(nyC ? c2 : f2)).length || (nyC ? rc : rf).length !== 1) continue; const k = nyC ? sten_(x, f[i]) : sten_(c[i], x), nej = shuffle([...new Set([0, 1, 2, 3].flatMap((q) => [sten_(q, f[i]), sten_(c[i], q)]))].filter((q) => q !== koder[i] && q !== k));
      return { ...j(full, [], [], 'perler.fejl'), koder, bakke: [koder[i], k, ...nej].slice(0, 4), skidt: { i, sym: '?', k } };
    } else {
      const l = u.length > 3 ? 9 : pick([8, 9]), full = fyld(u, l), i = 1 + Math.floor(Math.random() * (l - 2)), sym = pick([...new Set(u)].filter((c) => c !== full[i])), ret = retninger([...full].map((c, k) => (k === i ? sym : c))); if (ret.length !== 1 || ret[0].i !== i || rytmer([...full].map((c, k) => (k === i ? sym : c))).length) continue; return { ...j(full, [], u.length, 'perler.fejl'), skidt: { i, sym } };
    }
    if (entydig(m.full, m.gaps)) return m;
  }
}

/** Smykkeskrinet: mønstre. Ponyen skal til fest, og mønsteret kan både ses og høres. */
export class Perler extends Game {
  id = 'perler' as const;
  rounds = 6; maxLevel = 8; /** Den forkerte perle, barnet skal pege på først. */ private forkert = -1;
  private row!: Row; private model: Row | null = null;
  private horse: Pony | null = null; private ids: PonyId[] = [];
  private tray: { k: number; n: Node }[] = []; private box_!: Node;
  private free = false; private busy = true; private job = 0; private check: Node | null = null;
  private wake: (() => void) | null = null; private last = '';
  canTurn = true; private tur: DrypTur | null = null; private miss = 0; private m!: Job; private his: Bead | null = null;
  /** Oversættelsen til andre farver: hvilken perle barnet bruger for hvert bogstav i mønsteret. */
  private map: Record<string, number> | null = null;

  setup() {
    this.ids = shuffle(Object.keys(PONIES) as PonyId[]);
    this.box_ = this.add((g) => this.casket(g), { x: this.w * 0.425, y: this.h - 122, z: 20 });
  }
  /** Smykkeskrinet: åbent låg med spejl og en bund af fløjl. */
  private casket(g: G) {
    g.translate(0, -60); sprite(g, 'per-skrin', 520, 420, (q) => {
      q.translate(0, 60); shadow(q, 0, 104, 250, 0.3); const c = '#b48bea', gold = '#ffd15c';
      clay(q, path((p) => { p.moveTo(-196, -92); p.lineTo(-184, -196); p.quadraticCurveTo(-180, -226, -148, -226); p.lineTo(148, -226); p.quadraticCurveTo(180, -226, 184, -196); p.lineTo(196, -92); p.closePath(); }), c, -226, -92, 7);
      fill(q, path((p) => { p.moveTo(-172, -100); p.lineTo(-163, -190); p.quadraticCurveTo(-161, -206, -143, -206); p.lineTo(143, -206); p.quadraticCurveTo(161, -206, 163, -190); p.lineTo(172, -100); p.closePath(); }), '#f3c3da');
      q.save(); q.translate(0, -152); clay(q, oval(0, 0, 66, 44), gold, -44, 44, 4); const m = oval(0, 0, 55, 34), s = q.createLinearGradient(-50, -30, 50, 30); s.addColorStop(0, '#e4f5ff'); s.addColorStop(0.5, '#bfe3f7'); s.addColorStop(1, '#e9e2ff'); q.fillStyle = s; q.fill(m); q.clip(m); line(q, 'rgba(255,255,255,.75)', 11, (v) => { v.moveTo(-34, 30); v.lineTo(6, -34); }); line(q, 'rgba(255,255,255,.6)', 5, (v) => { v.moveTo(-10, 32); v.lineTo(28, -34); }); q.restore();
      for (const x of [-112, 112]) { q.save(); q.translate(x, -152); q.beginPath(); starPath(q, 15); q.fillStyle = '#fffaf0'; q.fill(); q.restore(); }
      clay(q, box(-232, -98, 464, 206, 34), c, -98, 108, 9);
      const v = q.createLinearGradient(0, -84, 0, 84); v.addColorStop(0, '#d987b1'); v.addColorStop(0.16, '#f4b4d0'); v.addColorStop(1, '#fbd0e2'); q.fillStyle = v; q.fill(box(-213, -82, 426, 160, 25)); q.strokeStyle = gold; q.lineWidth = 5; q.stroke(box(-213, -82, 426, 160, 25));
      clay(q, box(-22, 76, 44, 36, 10), gold, 76, 112, 3); fill(q, circle(0, 90, 5.5), dark(gold, 0.45)); fill(q, box(-2.5, 90, 5, 12, 2), dark(gold, 0.45));
    });
  }

  // ---- Snoren ----
  private at_(r: Row, i: number): Pt & { s: number } {
    const n = r.b.length, u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, x = this.w * (n > 10 ? 0.51 : 0.53) + (i - (n - 1) / 2) * r.pitch, h = r.b[i]?.hop ?? 0;
    const y = r.y + r.dy + 30 * (1 - u * u) + Math.sin(this.t * 1.5 + u) * 2.5 + r.pluck * Math.sin(this.t * 34) * 11 * (1 - u * u) - Math.sin(h * Math.PI) * 30;
    if (!r.fly || !this.horse) return { x, y, s: 1 };
    const e = ease.inOut(clamp(r.fly * 1.5 - (i / n) * 0.5)), full = r.b.filter((b) => b.k >= 0), j = full.indexOf(r.b[i]), g = this.gemAt(this.horse, Math.max(0, j), full.length);
    return { x: lerp(x, g.x, e), y: lerp(y, g.y, e) - Math.sin(e * Math.PI) * 90, s: lerp(1, g.s, e) };
  }
  private rowOf(b: Bead[], y: number): Row {
    const r: Row = { b, y, pitch: Math.min(98, (this.w - (b.length > 10 ? 190 : 270)) / b.length), dy: -360, pluck: 0, fly: 0, n: null! };
    r.n = this.add((g) => this.drawRow(g, r), { x: 0, y: 0, z: 26, hitW: 110, hitH: 110, tag: 'snor' }); void this.tween(r, { dy: 0 }, 0.6, ease.back).then(() => (r.pluck = 0.5));
    // Et tryk på en perle på snoren spiller dens tone
    r.n.hits = (x, y) => r.dy > -5 && !r.fly && b.some((q, i) => q.k >= 0 && Math.hypot(this.at_(r, i).x - x, this.at_(r, i).y - y) < r.pitch * 0.5);
    r.n.onDown = () => { const f = this.finger!, i = b.findIndex((q, j) => q.k >= 0 && Math.hypot(this.at_(r, j).x - f.x, this.at_(r, j).y - f.y) < r.pitch * 0.5 + 6); if (i < 0) return; if (this.forkert >= 0 && !this.busy) this.peger(i); else this.ding(b[i]); };
    return r;
  }
  private drawRow(g: G, r: Row) {
    const n = r.b.length, a = { ...this.at_(r, 0) }, z = { ...this.at_(r, n - 1) }, k = r.pitch / 90;
    if (r.fly < 0.1) {
      g.globalAlpha *= 1 - r.fly * 10; const top = !this.model || r === this.model, pts = Array.from({ length: n }, (_, i) => { const p = this.at_(r, i); return { x: p.x, y: p.y + Math.sin(r.b[i].hop * Math.PI) * 30 }; }), L = { x: a.x - 66 * k, y: a.y - 22 }, R = { x: z.x + 66 * k, y: z.y - 22 };
      // Den øverste snor hænger i krogene under bjælken
      if (top) for (const [p, x] of [[L, 0.3], [R, 0.72]] as const) line(g, '#e6a6cf', 4, (q) => { q.moveTo(this.w * x, 66); q.quadraticCurveTo((this.w * x + p.x) / 2, (66 + p.y) / 2 + 16, p.x, p.y); });
      for (const [c, w, d] of [['rgba(46,31,71,.12)', 7, 7], ['#c98ad8', 6, 0], ['rgba(255,255,255,.5)', 2, -1.5]] as const) line(g, c, w, (q) => { q.moveTo(L.x, L.y + d); for (const p of pts) q.lineTo(p.x, p.y + d); q.lineTo(R.x, R.y + d); });
      for (const p of [L, R]) { g.save(); g.translate(p.x, p.y); g.rotate(Math.sin(this.t * 1.6 + p.x) * 0.06); sprite(g, 'per-sloejfe', 120, 100, (q) => { for (const s of [-1, 1]) { clay(q, path((v) => { v.moveTo(s * 3, 6); v.lineTo(s * 24, 40); v.lineTo(s * 9, 38); v.closePath(); }), '#f06fa3', 0, 40, 2); clay(q, path((v) => { v.moveTo(0, 0); v.bezierCurveTo(s * 12, -26, s * 42, -28, s * 40, -2); v.bezierCurveTo(s * 42, 20, s * 12, 18, 0, 0); }), PAL.pink, -24, 16, 4); } clay(q, circle(0, 0, 9), light(PAL.pink, 0.25), -9, 9, 2); }); g.restore(); }
      g.globalAlpha = 1;
    }
    // Midten af en kæde, der er ens fra begge ender
    if (!this.free && this.m?.type === 'spejl' && !r.fly) { const x = this.w * (n > 10 ? 0.51 : 0.53), y = r.y + r.dy + 30; g.save(); g.setLineDash([3, 15]); line(g, '#ffb52e', 7, (q) => { q.moveTo(x, y - 82); q.lineTo(x, y + 84); }); g.setLineDash([]); g.restore(); }
    for (let i = 0; i < n; i++) {
      const b = r.b[i], p = this.at_(r, i); g.save(); g.translate(p.x, p.y); g.scale(p.s * k, p.s * k);
      if (b.k >= 0) {
        if (b === this.his) { const s = 1 + Math.sin(this.t * 5) * 0.06; g.save(); g.scale(s, s); fill(g, circle(0, 0, 55), '#fffaf0'); g.strokeStyle = PAL.yellow; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 55, 0, TAU); g.stroke(); g.restore(); }
        if (b.hop > 0) { g.save(); g.globalAlpha *= Math.sin(b.hop * Math.PI) * 0.75; fill(g, circle(0, 0, 54), '#fff6c9'); g.restore(); }
        if (!r.fly) { g.save(); g.globalAlpha *= 0.12; fill(g, circle(0, 8, 39), '#2e1f47'); g.restore(); }
        g.rotate(Math.sin(this.t * 1.7 + i) * 0.03); bead(g, b.k);
      } else if (!r.fly) {
        const near = this.slotOf(r, i)?.near, w = near ? 1.12 : 1 + Math.sin(this.t * 4 + i) * 0.03; g.scale(w, w);
        fill(g, circle(0, 0, 40), near ? 'rgba(255,246,201,.95)' : 'rgba(255,250,240,.78)'); g.setLineDash([11, 9]); g.lineDashOffset = -this.t * 12; g.strokeStyle = near ? PAL.yellow : '#c98ad8'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 39, 0, TAU); g.stroke(); g.setLineDash([]);
        if (!this.free) { g.fillStyle = 'rgba(155,107,223,.75)'; g.font = '700 44px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 3); }
      }
      g.restore();
    }
  }
  private slots = new Map<Bead, Target>();
  private slotOf(r: Row, i: number) { return this.slots.get(r.b[i]); }
  private targets() {
    const r = this.row; if (this.busy) return [];
    // Et tryk mere på den valgte perle: kun den første tomme plads er åben, så perlen selv kan flyve derhen
    const tap = !this.drags.size && this.finger && this.finger.y > this.h * 0.5 ? r.b.findIndex((b) => b.k < 0) : -1;
    return r.b.flatMap((b, i) => { if ((!this.free && b.k >= 0) || (tap >= 0 && i !== tap)) return []; let t = this.slots.get(b); if (!t) this.slots.set(b, (t = { x: 0, y: 0, r: 0 })); const p = this.at_(r, i); t.x = p.x; t.y = p.y; t.r = this.free ? 74 : 88; return [t]; });
  }
  private ding(b: Bead, v = 0.42) { b.hop = 1; if (b.k >= 0) bell(tone_(b.k), v, 0, 0.7); }
  /** Mønsteret som musik. until = stop før denne plads (den, barnet mangler). parts = en pause før hvert led, så man kan høre, hvor det begynder forfra. */
  private async play(r: Row, gap = 0.16, until = r.b.length, parts = false) {
    const me = ++this.job;
    for (let i = 0; i < until; i++) { if (parts && i && this.m.cuts.includes(i)) await this.wait(0.42); if (me !== this.job) return;
      if (r === this.model && this.row.b[i].k >= 0) this.row.b[i].hop = 1;
      if (r.b[i].k >= 0) { this.ding(r.b[i]); if (this.horse && !this.busy) this.horse.n.poke(1); } else sfx.tick(); await this.wait(gap); }
  }

  // ---- Ponyen ----
  private life(p: Pony): Life { return { t: this.t, walk: p.walk, happy: p.happy > 0, open: p.open, look: { x: 0.2, y: -0.5 } }; }
  /** Smykkets plads på ponyen i skærmkoordinater. */
  private gemAt(p: Pony, i: number, n: number) {
    const s = seat(this.life(p)), a = along(p.way, n > 1 ? i / (n - 1) : 0.5), dx = a.x - SADDLE[0], dy = a.y - SADDLE[1], c = Math.cos(s.rot), z = Math.sin(s.rot), S = p.n.scale;
    return { x: p.n.x + (s.x + dx * c - dy * z) * S, y: p.n.y + (s.y + dx * z + dy * c) * S, s: gemScale(p.way, n) * S / (this.row ? this.row.pitch / 90 : 1) };
  }
  private newPony(i: number) {
    const old = this.horse; if (old) { old.n.enabled = false; old.walk = 1; old.happy = 0; void this.tween(old.n, { x: this.w + 260 }, 1.1, ease.in).then(() => (old.n.dead = true)); sfx.clop(); }
    const p: Pony = { n: null!, id: this.ids[i % this.ids.length], walk: 1, happy: 0, open: 0, gem: [], way: i % 2 }; this.horse = p;
    // Traver ind bag skrinet
    p.n = this.add((g) => {
      const l = this.life(p); pony(g, l, PONIES[p.id]); if (!p.gem.length) return;
      const s = seat(l), k = gemScale(p.way, p.gem.length); g.translate(s.x, s.y); g.rotate(s.rot); g.translate(-SADDLE[0], -SADDLE[1]);
      line(g, '#c98ad8', 2.4, (q) => { for (let j = 0; j <= 20; j++) { const a = along(p.way, j / 20); q.lineTo(a.x, a.y); } });
      p.gem.forEach((b, j) => { const n = p.gem.length, a = along(p.way, n > 1 ? j / (n - 1) : 0.5), e = along(p.way, clamp((j + 0.3) / n)), o = along(p.way, clamp((j - 0.3) / n)); g.save(); g.translate(a.x, a.y); g.rotate(Math.atan2(o.y - e.y, o.x - e.x)); g.scale(k, k); bead(g, b); g.restore(); });
    }, { x: -230, y: this.h - 48, z: 14, scale: 1.78, hitW: 180, hitH: 200, hitY: -100, tag: 'pony' });
    p.n.onDown = () => { sfx.neigh(); p.open = 1; if (!this.busy) p.happy = 0.6; };
    void this.tween(p.n, { x: this.w * 0.8 }, i ? 1.25 : 1, ease.out).then(() => { p.walk = 0; p.n.poke(4); }); if (!i) sfx.clop();
  }
  /** Smykket flyver over på ponyen, og den spankulerer og stejler. */
  private async dress(said: Promise<void>) {
    const p = this.horse!, rows = [this.row, this.model].filter(Boolean) as Row[]; sfx.magic();
    if (this.model) { const m = this.model; void this.tween(m, { dy: -420 }, 0.45, ease.in); }
    await this.tween(this.row, { fly: 1 }, 0.62, ease.lin); p.gem = this.row.b.filter((b) => b.k >= 0).map((b) => b.k); if (this.making?.k !== 'kaede' || p.gem.length >= this.making.beads.length) this.making = { k: 'kaede', beads: p.gem }; for (const r of rows) r.n.dead = true; this.model = null;
    const c = this.gemAt(p, 1, 3); fx.sparkle(c.x, c.y, '#ffd75e', 22, 380); fx.hearts(p.n.x + 60, p.n.y - 330, 5); sfx.neigh(); p.happy = 1.3; p.open = 1; const smuk = this.done && !this.free ? Promise.resolve() : said.then(() => this.after(say('perler.smuk'))); // kun første og sidste gang
    void this.tween(p.n, { scale: 2 }, 0.3, ease.back); await this.tween(p.n, { y: this.h - 86 }, 0.22, ease.out); await this.tween(p.n, { y: this.h - 48 }, 0.24, ease.bounce); sfx.clop();
    await Promise.all([smuk, this.wait(this.done && !this.free ? 0.15 : 0.6)]);
  }

  // ---- Opgaver ----
  /** Passer perlen på pladsen? Egne farver er rigtige, bare de er nye og bliver brugt ens hele vejen. */
  private fits(b: Bead, k: number) { if (!this.map) return b.want === k; const m = this.map[b.sym]; return m === undefined ? !Object.values(this.map).includes(k) && !this.model!.b.some((q) => q.k === k) : m === k; }
  private clearTray() { for (const t of this.tray) { t.n.enabled = false; void this.tween(t.n, { scale: 0 }, 0.2).then(() => (t.n.dead = true)); } this.tray = []; }
  private stock(ks: number[]) {
    this.clearTray(); const two = ks.length > 4, per = two ? Math.ceil(ks.length / 2) : ks.length, step = two ? 128 : Math.min(118, 400 / per);
    this.tray = ks.map((k, i) => {
      const x = this.box_.x + ((i % per) - (per - 1) / 2) * step, y = this.box_.y + (two ? (i < per ? -44 : 36) : -4), s = two ? 0.88 : 1.12, home = { x, y, scale: s };
      const n = this.add((g) => { g.save(); g.globalAlpha *= 0.16; fill(g, oval(0, 36, 36, 11), '#2e1f47'); g.restore(); bead(g, k); }, { x, y, z: 30 + i, scale: 0, hitW: two ? 112 : 106, hitH: two ? 92 : 128, tag: 'perle:' + k });
      const back = () => { n.x = x; n.y = y; n.rot = 0; n.scale = 0; void this.tween(n, { scale: s }, 0.3, ease.back, 0.12).then(() => (n.enabled = true)); };
      const index = (t: Target) => this.row.b.findIndex((b) => this.slots.get(b) === t);
      n.drag = {
        home, targets: () => this.targets(), accepts: (t) => { const i = index(t); return i >= 0 && (this.free || this.fits(this.row.b[i], k)); }, onPick: () => bell(tone_(k), 0.3, 0, 0.5),
        onAccept: (t) => { const i = index(t); back(); this.put(i, k); },
        onReject: (t) => void this.nope(Math.max(0, index(t)), k),
      };
      void this.tween(n, { scale: s }, 0.35, ease.back, 0.25 + i * 0.07); return { k, n };
    });
  }
  /** Hjælpen skifter for hver fejl: se forfra, så færre perler og mønsteret i bidder, til sidst synger den rigtige perle selv med. */
  private async nope(i: number, k: number) {
    const b = this.row.b[i], r = this.model ?? this.row, until = this.model ? i + 1 : i, n = ++this.miss; if (this.horse) this.horse.open = 0.2; this.job++;
    if (n < 2) { this.wrong(['vokser', 'to', 'spejl'].includes(this.m.type) ? ({ vokser: 'perler.taelle', to: 'perler.to', spejl: 'perler.spejlet' } as Record<string, Line>)[this.m.type] : 'perler.se'); const me = this.job; await this.wait(0.75); if (me === this.job) void this.play(r, 0.2, until); return; }
    const open = this.row.b.filter((q) => q.k < 0), need = this.tray.filter((q) => open.some((o) => this.fits(o, q.k))), loose = this.tray.filter((q) => !need.includes(q)), out = n > 2 ? loose.slice(need.length > 1 ? 0 : 1) : loose.filter((q) => q.k === k).concat(loose).slice(0, this.tray.length > 2 ? 1 : 0);
    this.tray = this.tray.filter((q) => !out.includes(q)); for (const q of out) { q.n.enabled = false; void this.wait(0.6).then(() => { sfx.whoosh(); return this.tween(q.n, { y: this.h + 90, rot: 1.6 }, 0.45, ease.in); }).then(() => (q.n.dead = true)); }
    this.wrong('perler.hoer'); const me = this.job; await quiet(this, 4); if (me !== this.job || this.busy) return;
    const ok = this.tray.find((q) => this.fits(b, q.k))!; await this.play(r, 0.24, until, true); if (me + 1 !== this.job || this.busy) return;
    if (n > 2 || this.tray.length < 3) { ok.n.poke(9); bell(tone_(ok.k), 0.4); } else for (const q of this.tray) { q.n.poke(6); await this.wait(0.12); }
  }
  /** Find den forkerte: et tryk på en perle. Rammer hun ved siden af, spiller kæden igen, så leddene skilles ad, og til sidst vipper den selv. */
  private peger(i: number) {
    const b = this.row.b[i], p = this.at_(this.row, i); if (b.k < 0) return; this.idle = 0;
    if (i !== this.forkert) {
      this.ding(b); const n = ++this.miss; this.wrong(n % 2 ? 'perler.se' : 'perler.hoer'); const me = ++this.job; void this.wait(0.9).then(async () => { if (me !== this.job || this.busy) return; await this.play(this.row, 0.22, this.row.b.length, n > 1); if (n > 2 && this.forkert >= 0) { this.his = this.row.b[this.forkert]; await this.wait(2.5); this.his = null; } }); return;
    }
    this.forkert = -1; this.job++; this.his = null; const k = b.k, ud = this.add((g) => bead(g, k), { x: p.x, y: p.y, z: 40, scale: this.row.pitch / 90 }); b.k = -1; this.row.pluck = 1; sfx.pop(); fx.sparkle(p.x, p.y, '#ffd75e', 12, 260); void this.tween(ud, { y: this.h + 80, x: p.x + 60, rot: 3 }, 0.7, ease.in).then(() => (ud.dead = true));
    this.dryp.react('cheer', 0.8); this.miss = 0; this.stock(this.bakke); void this.ask('perler.skift');
  }
  private bakke: number[] = [];
  private put(i: number, k: number) {
    const r = this.row, b = r.b[i]; if (!b) return; this.job++; if (this.map) this.map[b.sym] ??= k; b.k = k; r.pluck = 1; this.ding(b); this.idle = 0; if (this.horse) { this.horse.n.poke(3); this.horse.open = 0.7; }
    const p = this.at_(r, i);
    if (this.free) { sfx.snap(); fx.sparkle(p.x, p.y, kul(k), 6, 170); if (r.b.filter((q) => q.k >= 0).length >= 3) this.showCheck(); return; }
    if (r.b.every((q) => q.k >= 0)) { this.right(p.x, p.y); this.wake?.(); } else { sfx.snap(); fx.sparkle(p.x, p.y, '#ffd75e', 9, 220); this.dryp.react('cheer', 0.6); }
  }
  private showCheck() {
    if (this.check) return; const c = (this.check = this.button('check', PAL.green, this.w - 78, this.h * 0.4, () => { if (!this.busy) this.wake?.(); }, 1.25)); c.scale = 0; c.hitW = c.hitH = 120; void this.tween(c, { scale: 1.25 }, 0.4, ease.back);
    c.update = () => { if (this.idle > 3) c.rot = Math.sin(this.t * 6) * 0.07; };
  }
  private next(): { k: number; i: number } | null { const i = this.row.b.findIndex((b) => b.k < 0); return i < 0 ? null : { k: this.free ? -1 : this.tray.find((q) => this.fits(this.row.b[i], q.k))?.k ?? -1, i }; }
  private guide = () => {
    if (this.forkert >= 0) return this.busy || this.row.dy < -5 ? null : { from: this.at_(this.row, this.forkert) };
    if (this.check) return { from: { x: this.check.x, y: this.check.y } }; const n = this.busy ? null : this.next(); if (!n) return null;
    const k = this.free ? this.tray[n.i % 2 ? 1 : 0]?.k : n.k, t = this.tray.find((q) => q.k === k)?.n; return t && t.enabled && t.scale > 0.8 ? { from: { x: t.x, y: t.y }, to: this.at_(this.row, n.i) } : null;
  };
  /** Dryp sætter selv perlen på. En skæv tone kan både ses og høres. */
  private async dryps(m: Job) {
    const ok = Math.random() < 0.34, i = m.gaps[0], b = this.row.b[i], q = ok ? this.tray.find((q) => q.k === b.want)! : pick(this.tray.filter((q) => q.k !== b.want)), n = q.n, { x, y } = n.drag!.home;
    this.busy = true; this.host.enabled = false; await this.wait(0.7); for (const t of this.tray) t.n.enabled = false;
    await this.after(say('tur.nu')); const p = this.at_(this.row, i); await Promise.all([this.after(say(m.line)), this.play(this.row, 0.17, i).then(() => brings(this, n, p))]); Object.assign(n, { x, y, scale: 0 }); void this.tween(n, { scale: n.drag!.home.scale ?? 1 }, 0.3, ease.back, 0.2);
    b.k = q.k; this.his = b; this.row.pluck = 1; this.ding(b); fx.sparkle(p.x, p.y, kul(q.k), 8, 200); await this.wait(0.35); void this.play(this.row, 0.17); this.host.enabled = true;
    const d = (this.tur = new DrypTur(this, ok)); this.hint = nod(d); const dom = d.judge(this.w * 0.47, this.h * 0.455); void this.ask('perler.dryp', 'tur.rigtigt');
    const good = await dom; this.tur = this.hint = this.his = null; this.job++;
    if (ok) { this.right(p.x, p.y); this.wake?.(); return; }
    const loose = this.add((g) => bead(g, q.k), { x: p.x, y: p.y, z: 40, scale: this.row.pitch / 90 }); b.k = -1; this.row.pluck = 1; sfx.pop(); void this.tween(loose, { y: this.h + 80, x: p.x + 60, rot: 3 }, 0.7, ease.in).then(() => (loose.dead = true));
    if (!good) { await this.after(say('perler.se')); await this.play(this.row, 0.2, i, true); }
    for (const t of this.tray) t.n.enabled = true; this.busy = false; this.hint = this.guide; void this.ask(m.line);
  }

  async round(i: number) {
    this.free = i === this.rounds - 1; this.job++; this.slots.clear(); this.busy = false; this.treat = treatOf(['hest', 'ring', 'krone', 'hjerte', 'fest', 'stjerne', 'blomst']);
    this.newPony(i); this.miss = 0; this.map = null;
    const done = new Promise<void>((r) => { this.wake = r; });
    if (this.free) {
      this.turn = true; // et eget mønster kan ikke være rigtigt eller forkert: som i Dryps tur tæller runden ikke
      this.row = this.rowOf(Array.from({ length: 8 }, () => ({ k: -1, hop: 0, want: -1, sym: '' })), this.h * 0.25); this.stock(shuffle(sample(KINDS, 6))); void this.ask('perler.eget');
    } else {
      const lv = this.level, type = (this.turn ? pick(lv < 3 ? ['naeste', 'mangler'] : ['naeste', 'mangler', 'naeste']) : opgave('perler', TYPER as never, lv)) as Type; let m = lavKaede(type, this.turn ? Math.min(3, lv) : lv); for (let t = 0; t < 20 && m.full + m.gaps === this.last; t++) m = lavKaede(type, this.turn ? Math.min(3, lv) : lv); this.last = m.full + m.gaps; this.m = m;
      // Orange kugle og gul stjerne ligner hinanden mest: aldrig i samme mønster
      let ks = shuffle(KINDS); while (ks.slice(0, 4).includes(0) && ks.slice(0, 4).includes(1)) ks = shuffle(KINDS);
      const at = (s: string, o: number) => ks[s.charCodeAt(0) - 65 + o], kinds = new Set(m.full).size, want = [...m.full].map((c, j) => m.koder?.[j] ?? at(c, 0)), x = m.skidt;
      this.model = m.own ? this.rowOf([...m.full].map((c) => ({ k: at(c, 3), hop: 0, want: -1, sym: c })), this.h * 0.165) : null; if (m.own) this.map = { A: ks[0] };
      this.row = this.rowOf([...m.full].map((c, j) => ({ k: m.gaps.includes(j) ? -1 : x?.i === j ? x.k ?? at(x.sym, 0) : want[j], hop: 0, want: want[j], sym: c })), this.h * (this.model ? 0.325 : 0.25));
      this.forkert = x ? x.i : -1; this.bakke = shuffle(m.bakke ?? ks.slice(0, m.own ? 4 : Math.min(4, kinds + 1))); if (x) this.clearTray(); else this.stock(this.bakke); // ved oversættelse lokker en perle fra forlægget (den fjerde)
      if (this.turn) void this.dryps(m);
      else { void (i ? this.ask(m.line) : this.ask('perler.velkommen', m.line)); void this.wait(0.65).then(async () => { if (this.model) await this.play(this.model, 0.15); await this.play(this.row, 0.17, m.gaps[0], type === 'vokser'); }); }
    }
    if (!this.turn || this.free) this.hint = this.guide;
    await done; this.wake = null; this.busy = true; this.hint = null; this.job++;
    if (this.free) {
      this.right(this.check!.x, this.check!.y); const c = this.check!; this.check = null; c.enabled = false; void this.tween(c, { scale: 0 }, 0.25).then(() => (c.dead = true)); this.clearTray();
    } else await this.wait(0.25);
    const ros = this.turn ? Promise.resolve() : this.cheer();
    this.horse!.open = 0.8; await this.play(this.row, this.free ? 0.2 : 0.14); await this.wait(0.12); await this.dress(ros);
    if (this.free) { const p = this.horse!; for (let k = 0; k < 3; k++) { p.walk = 1; await this.tween(p.n, { x: this.w * (k % 2 ? 0.8 : 0.74) }, 0.45, ease.inOut); fx.hearts(p.n.x + rand(60, -60), p.n.y - 280, 2); } p.walk = 0; p.happy = 3; }
  }
  bot(): BotMove | null {
    if (this.tur) return this.tur.bot();
    if (this.busy || !this.row || this.row.dy < -5) return null; if (this.check && this.check.scale > 1.2) return { tap: { x: this.check.x, y: this.check.y } };
    if (this.forkert >= 0) { const a = this.at_(this.row, this.forkert), b = this.at_(this.row, this.forkert ? 0 : 2); return { tap: { x: a.x, y: a.y }, wrong: { tap: { x: b.x, y: b.y } } }; }
    const n = this.next(), t = n && this.tray.find((q) => q.k === (this.free ? this.tray[n.i % 2].k : n.k))?.n; if (!n || !t || !t.enabled || t.scale < 0.8 || this.drags.size) return null;
    const to = this.at_(this.row, n.i), o = this.free ? null : this.tray.find((q) => !this.fits(this.row.b[n.i], q.k) && q.n.enabled)?.n;
    return { drag: [{ x: t.x, y: t.y }, to], wrong: o ? { drag: [{ x: o.x, y: o.y }, to] } : undefined };
  }
  update(dt: number) {
    for (const r of [this.row, this.model]) if (r) { r.pluck = Math.max(0, r.pluck - dt * 2.4); for (const b of r.b) b.hop = Math.max(0, b.hop - dt * 3.4); }
    const p = this.horse; if (p) { p.happy = Math.max(0, p.happy - dt); p.open = Math.max(0, p.open - dt * 1.2); }
  }
}
