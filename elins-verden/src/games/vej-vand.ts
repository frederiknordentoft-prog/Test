import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { hiss, say, sfx, tone, type Line } from '../engine/audio';
import { TAU, clamp, ease, lerp, pick, rand, sample, seeded, shuffle } from '../engine/util';
import { box, circle, clay, fill, line, oval, path, shadow, sprite } from '../art/kit';
import { blobs, bloom, glow, lin, lump, rock, sprinkle, toadstool, tufts, wash } from '../art/envs';
import { sprite2 } from '../art/places';
import { VAND, maalet, rende, type Maalslags } from '../art/vej';
import { DrypTur } from './dryptur';
import { nod } from './rim';
import { nyt, opgave } from '../store';

// ---- Rørene ----
/** 0 op, 1 højre, 2 ned, 3 venstre. En maske har en bit pr. side, der er åben. */
type Side = 0 | 1 | 2 | 3;
export type Form = 'I' | 'L' | 'T' | 'X';
const GRUND: Record<Form, number[]> = { I: [5], L: [3], T: [7], X: [5, 10] }, SIDER: Side[] = [0, 1, 2, 3], DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
const rul = (m: number, r: number) => ((m << r) | (m >> (4 - r))) & 15, over = (s: number) => ((s + 2) % 4) as Side;
export interface Roer { form: Form; drej: number; /** Kan hverken drejes eller flyttes. */ fast: boolean }
export const grupper = (r: Roer) => GRUND[r.form].map((m) => rul(m, ((r.drej % 4) + 4) % 4));
interface Ende { celle: number; side: Side; farve: 0 | 1 }
export interface Bane {
  cols: number; rows: number; roer: (Roer | null)[]; sten: Set<number>; kilder: Ende[]; maal: (Ende & { slags: Maalslags })[];
  /** Løsningen: drejningen pr. celle, i den rækkefølge vandet løber. */ loes: [celle: number, r: Roer][];
  /** Kun når man selv lægger: tomme pladser, og stykkerne i bakken. */ huller: number[]; bakke: Roer[];
  /** Kun når man gætter: kilden, vandet kommer fra. */ svar: number;
}
export const nabo = (b: { cols: number; rows: number }, c: number, s: Side) => { const x = (c % b.cols) + DX[s], y = Math.floor(c / b.cols) + DY[s]; return x < 0 || y < 0 || x >= b.cols || y >= b.rows ? -1 : y * b.cols + x; };
interface Stroem { nr: number; celle: number; g: number; maske: number; ind: Side; farve: 0 | 1; fra: number; trin: number }
/** Hvor vandet løber hen lige nu, hvor det løber ud, og hvilke mål det når (med hvilken farve). */
export function loeb(b: Bane, kilder = b.kilder, uden?: Set<number>) {
  const s: Stroem[] = [], set = new Map<number, number>(), huller: { celle: number; side: Side; fra: number; farve: 0 | 1 }[] = [], naaet = new Map<number, { farve: 0 | 1; fra: number }>();
  const ind = (celle: number, side: Side, farve: 0 | 1, fra: number, ude: () => void) => {
    const r = celle < 0 || uden?.has(celle) ? null : b.roer[celle], gs = r ? grupper(r) : [], g = gs.findIndex((m) => m & (1 << side)); if (g < 0) return ude();
    const nr = celle * 2 + g; if (set.has(nr)) return; set.set(nr, s.length); s.push({ nr, celle, g, maske: gs[g], ind: side, farve, fra, trin: fra < 0 ? 0 : s[fra].trin + 1 });
  };
  for (const k of kilder) ind(k.celle, k.side, k.farve, -1, () => huller.push({ celle: k.celle, side: over(k.side), fra: -1, farve: k.farve }));
  for (let i = 0; i < s.length; i++) for (const o of SIDER) if (o !== s[i].ind && s[i].maske & (1 << o)) {
    const m = b.maal.findIndex((q) => q.celle === s[i].celle && q.side === o); if (m >= 0) { if (!naaet.has(m)) naaet.set(m, { farve: s[i].farve, fra: i }); continue; }
    ind(nabo(b, s[i].celle, o), over(o), s[i].farve, i, () => huller.push({ celle: s[i].celle, side: o, fra: i, farve: s[i].farve }));
  }
  return { s, huller, naaet };
}
export const loest = (b: Bane) => { const n = loeb(b).naaet; return b.maal.every((m, i) => n.get(i)?.farve === m.farve); };

// ---- Banerne ----
type Net = Map<number, number[]>;
/** En vej, der slynger sig fra a til b uden om det, der allerede ligger. kryds = den må gå under en lige rende (en bro). */
function sti(b: { cols: number; rows: number }, net: Net, a: Ende, z: Ende, min: number, max: number, kryds: number): [number, number][] | null {
  let kraft = 500; const vej: [number, number][] = [], egne = new Set<number>();
  const gaa = (c: number, ind: Side, broer: number): boolean => {
    if (kraft-- < 0 || vej.length >= max || net.has(c) || egne.has(c)) return false; egne.add(c); vej.push([c, 0]); const i = vej.length - 1;
    if (c === z.celle && z.side !== ind && vej.length >= min && broer >= kryds) { vej[i][1] = (1 << ind) | (1 << z.side); return true; }
    for (const o of shuffle(SIDER.filter((s) => s !== ind))) {
      const n = nabo(b, c, o); if (n < 0) continue; vej[i][1] = (1 << ind) | (1 << o); const der = net.get(n);
      if (!der) { if (gaa(n, over(o), broer)) return true; continue; }
      const lige = o % 2 ? 10 : 5, n2 = nabo(b, n, o); if (kryds && der.length === 1 && der[0] === 15 - lige && n2 >= 0 && !egne.has(n) && !net.has(n2)) { egne.add(n); vej.push([n, lige]); if (gaa(n2, over(o), broer + 1)) return true; vej.length = i + 1; egne.delete(n); }
    }
    vej.pop(); egne.delete(c); return false;
  };
  return gaa(a.celle, a.side, 0) ? vej : null;
}
const laeg = (net: Net, v: [number, number][]) => { for (const [c, m] of v) net.set(c, [...(net.get(c) ?? []), m]); };
const antal = (m: number) => SIDER.filter((s) => m & (1 << s)).length;
function somRoer(ms: number[], fast: boolean): Roer { const form: Form = ms.length > 1 ? 'X' : antal(ms[0]) === 3 ? 'T' : ms[0] === 5 || ms[0] === 10 ? 'I' : 'L'; return { form, fast, drej: form === 'X' ? 0 : [0, 1, 2, 3].find((r) => rul(GRUND[form][0], r) === ms[0])! }; }
const ens = (a: Roer, b: Roer) => a.form === b.form && (a.form === 'X' || grupper(a)[0] === grupper(b)[0]);
/** Drejninger med uret, før den ligger rigtigt. */
const mangler = (r: Roer, m: Roer) => { for (let k = 0; k < 4; k++) if (ens({ ...r, drej: r.drej + k }, m)) return k; return 0; };
export const TYPER = { gaet: [1, 7], drej: [1, 8], laeg: [2, 8], to: [3, 8], farve: [5, 8] } as const;
type Type = keyof typeof TYPER;
/** Bræt, vejens længde, hvor mange der ligger forkert, og løse stykker, der ikke skal bruges. */
const TRIN = [[3, 3, 4, 5, 2, 0], [4, 3, 5, 7, 3, 1], [4, 4, 6, 9, 5, 2], [5, 4, 8, 11, 7, 3], [5, 4, 9, 13, 9, 4], [5, 5, 10, 15, 12, 5], [5, 5, 12, 17, 15, 7], [5, 5, 14, 20, 20, 9]] as const;
const SLAGS: Maalslags[] = ['moelle', 'blomster', 'dam', 'gris'];
export function lavBane(type: Type, lv: number): Bane {
  for (let k = 0; ; k++) {
    const t = TRIN[lv - 1], [cols, rows] = type === 'gaet' ? ([[3, 3], [4, 3], [4, 5], [5, 5], [5, 5], [5, 5], [5, 5]] as const)[lv - 1] : type === 'farve' && lv > 6 ? [5, 5] : t, b = { cols, rows }, net: Net = new Map(), l = k > 300 ? 0.75 : 1;
    const venstre = (r: number, farve: 0 | 1 = 0): Ende => ({ celle: r * cols, side: 3, farve }), hoejre = (r: number, farve: 0 | 1 = 0): Ende => ({ celle: r * cols + cols - 1, side: 1, farve }), R = Array.from({ length: rows }, (_, i) => i);
    /** n rækker med luft imellem, så målene kan være der. */
    const spredt = (n: number) => { for (;;) { const q = sample(R, n).sort((x, y) => x - y); if (q.every((v, i) => !i || v - q[i - 1] > 1)) return q; } };
    let kilder: Ende[], maal: Ende[], svar = 0, raekke: number[] = [];
    if (type === 'gaet' || type === 'farve') {
      const n = type === 'farve' ? 2 : lv < 3 ? 2 : 3, a = spredt(n), z = spredt(n), bro = type === 'farve' ? (lv > 6 ? 1 : 0) : lv > 4 ? 1 : 0, perm = bro ? shuffle(a.map((_, i) => i)) : a.map((_, i) => i); if (bro && type === 'farve') perm.reverse(); if (bro && perm.every((v, i) => v === i)) continue;
      const f = shuffle([0, 1] as const); kilder = a.map((r, i) => venstre(r, type === 'farve' ? f[i] : 0)); maal = a.map((_, i) => hoejre(z[perm[i]], kilder[i].farve)); let ok = true;
      for (let i = 0; i < n && ok; i++) { const kr = perm.slice(0, i).some((v) => v > perm[i]) ? 1 : 0, v = sti(b, net, kilder[i], maal[i], Math.floor(cols * (n > 2 ? 1 : 1.2)) + (lv > 5 ? 1 : 0), cols * rows, kr); if (!v) ok = false; else { laeg(net, v); raekke.push(...v.map(([c]) => c)); } } if (!ok) continue;
      if (type === 'gaet') { svar = Math.floor(Math.random() * n); if (lv === 1 && [...net.values()].every((m) => m[0] === 10)) continue; }
    } else {
      const n = type !== 'to' ? (type === 'laeg' && lv > 7 ? 2 : 1) : lv > 6 && rows > 4 ? pick([2, 3]) : 2; kilder = [venstre(pick(R))]; maal = spredt(n).map((r) => hoejre(r)); const orden = shuffle(maal), kort = n > 1 ? 0.55 : type === 'laeg' ? 0.7 : 1;
      const v = sti(b, net, kilder[0], orden[0], Math.floor(t[2] * kort * l), t[3], 0); if (!v) continue; laeg(net, v); raekke = v.map(([c]) => c); let ok = true;
      for (const m of orden.slice(1)) {
        ok = false; for (const c of shuffle(raekke)) { const ms = net.get(c)!; if (antal(ms[0]) !== 2) continue; const o = shuffle(SIDER.filter((s) => !(ms[0] & (1 << s)))).find((s) => { if (c === m.celle && s === m.side) return true; const q = nabo(b, c, s); return q >= 0 && !net.has(q); }); if (o === undefined) continue; if (c === m.celle && o === m.side) { ms[0] |= 1 << o; ok = true; break; } const g = sti(b, net, { celle: nabo(b, c, o), side: over(o), farve: 0 }, m, 1, 12, 0); if (!g) continue; ms[0] |= 1 << o; laeg(net, g); raekke.push(...g.map(([q]) => q)); ok = true; break; }
        if (!ok) break;
      }
      if (!ok || (type === 'to' && net.size < t[2] * l)) continue;
    }
    raekke = [...new Set(raekke)]; const loes = raekke.map((c): [number, Roer] => [c, somRoer(net.get(c)!, false)]), roer: Bane['roer'] = Array(cols * rows).fill(null), sten = new Set<number>(), frie = shuffle(R.flatMap((y) => Array.from({ length: cols }, (_, x) => y * cols + x)).filter((c) => !net.has(c)));
    const slags = type === 'farve' ? maal.map(() => 'blomster' as const) : sample(SLAGS, maal.length), ud: Bane = { cols, rows, roer, sten, kilder, maal: maal.map((m, i) => ({ ...m, slags: slags[i] })), loes, huller: [], bakke: [], svar };
    for (const [c, r] of loes) roer[c] = { ...r, fast: type === 'gaet' || r.form === 'X' };
    if (type === 'gaet') { for (const c of frie) if (Math.random() < 0.45) sten.add(c); return ud; }
    if (type === 'laeg') {
      const frit = lv > 4, n = [0, 2, 3, 4, 4, 5, 6, 6][lv - 1], ind = loes.map(([c]) => c).filter((c) => roer[c]!.form !== 'T' || lv > 7), tages = frit ? sample(ind, Math.min(n, ind.length - 1)) : sample(ind, Math.min(n, ind.length - 1)); if (tages.length < 2) continue;
      for (const [c, r] of loes) if (tages.includes(c)) { ud.bakke.push({ ...r }); roer[c] = null; } else roer[c]!.fast = true;
      // Et stykke for meget, der ikke passer nogen steder: så skal man vælge og ikke bare lægge
      if (!frit && lv > 2) { const x = shuffle((['I', 'L'] as Form[]).flatMap((form) => [0, 1, 2, 3].map((drej): Roer => ({ form, drej, fast: false })))).find((r) => !ud.bakke.some((q) => ens(q, r))); if (x) ud.bakke.push(x); }
      ud.bakke = shuffle(ud.bakke); const mange = lv > 5 ? 0.4 : 0.55; for (const c of frie) if (!frit || Math.random() < mange) sten.add(c); ud.huller = frit ? roer.flatMap((r, c) => (r || sten.has(c) ? [] : [c])) : tages; if (!loest({ ...ud, roer })) return ud; continue;
    }
    // Drej: højst ti ligger forkert, for det er tanken og ikke antallet af tryk, der skal være svær; på de første to trin er resten slået fast
    const kan = shuffle(loes.map(([c]) => c).filter((c) => roer[c]!.form !== 'X')), fejl = new Set(kan.slice(0, Math.min(t[4], 10, Math.ceil(kan.length * 0.9)))); if (fejl.size < 2) continue;
    for (const [c, r] of loes) if (fejl.has(c)) do roer[c]!.drej = Math.floor(Math.random() * 4); while (ens(roer[c]!, r)); else if (lv < 3) roer[c]!.fast = true;
    frie.forEach((c, i) => { if (i < t[5]) roer[c] = { form: pick(['I', 'L', 'L', lv > 5 ? 'T' : 'I'] as Form[]), drej: Math.floor(Math.random() * 4), fast: false }; else if (Math.random() < 0.6) sten.add(c); });
    if (!loest(ud)) return ud;
  }
}

const RING = '#ffd23f';
interface Vaad { nr: number; k: number; s: Stroem }

/** Bækken: led vandet fra kilden og hen til dem, der mangler det. Vandet løber hele tiden, så man kan se, hvor der er hul. */
export class Vand extends Game {
  id = 'vej' as const; maxLevel = 8; canTurn = true;
  private b!: Bane; private type: Type = 'drej'; private net!: ReturnType<typeof loeb>; private vaad = new Map<number, Vaad>(); private toer: { s: Stroem; a: number }[] = [];
  private k = 110; private ox = 0; private oy = 0; private busy = true; private mine: Node[] = []; private celle: (Node | null)[] = []; private vinkel: number[] = []; private drejer = new Map<number, number>();
  private fyldt: number[] = []; private sur: number[] = []; private maalN: Node[] = []; private brikker: { n: Node; r: Roer; plads: number }[] = []; private maaltavler: (Target & { c: number })[] = [];
  /** Så langt må vandet løbe (når man gætter, er slusen lukket først). */ private stop = 99; private aaben = 1; private slut = false;
  private solved: (() => void) | null = null; private tryk = 0; private hjulpet = 0; private vis: { m: BotMove; t: number } | null = null; private sagt = new Set<Line>(); private glade = 0; private tur: DrypTur | null = null; private ude = 0; private hul = 0; private peger = -1;

  setup() {
    this.rounds = this.level > 5 ? 4 : 5;
    this.host.onDown = () => { this.dryp.react('wave', 1.2); this.repeat(); const m = !this.busy && this.naeste(); if (m) { this.vis = { m, t: 2.6 }; this.hjulpet++; this.dryp.react('point', 2); } };
  }
  drawBack(g: G) { sprite2(g, 'vand-bag', this.w, this.h, (q) => skoven(q, this.w, this.h)); }

  async round(i: number) {
    const lv = this.level, type = this.type = this.turn && lv < 8 ? 'gaet' : (opgave('vej.vand', TYPER as never, lv) as Type), b = this.b = lavBane(type, lv); if (type !== 'gaet') this.turn = false;
    if (type !== 'farve') { const f = shuffle(b.maal.map((_, j) => j)); for (const j of f) { let s = nyt('vej.vand.maal', SLAGS, 2); while (b.maal.some((m, q) => f.indexOf(q) < f.indexOf(j) && m.slags === s)) s = pick(SLAGS); b.maal[j].slags = s; } }
    this.treat = b.maal.some((m) => m.slags === 'dam') ? 'and' : b.maal.some((m) => m.slags === 'gris') ? 'gris' : b.maal.some((m) => m.slags === 'blomster') ? 'blomst' : 'vand';
    this.busy = true; this.slut = false; this.vaad.clear(); this.toer = []; this.drejer.clear(); this.tryk = this.hjulpet = this.ude = this.hul = 0; this.vis = null; this.stop = type === 'gaet' ? 0 : 99; this.aaben = type === 'gaet' ? 0 : 1; this.fyldt = b.maal.map(() => 0); this.sur = b.maal.map(() => 0); this.peger = -1;
    const bund = type === 'laeg' ? 168 : 44; this.k = Math.min(148, (this.h - 92 - bund) / b.rows, (this.w - 330 - 196) / b.cols); this.ox = 330 + (this.w - 330 - 196 - this.k * b.cols) * 0.5; this.oy = 86 + (this.h - 92 - bund - this.k * b.rows) / 2; this.byg(); this.regn();
    const linje = ({ gaet: 'vand.gaet', drej: 'vand.drej', laeg: 'vand.laeg', to: 'vand.to', farve: 'vand.farve' } as const)[type], ny = !this.sagt.has(linje); this.sagt.add(linje);
    if (this.turn) await this.dryps(linje);
    else {
      if (!i) void this.ask('vand.velkommen', linje); else if (ny || Math.random() < 0.4) void this.ask(linje); else this.prompt = [linje];
      await this.wait(0.55); this.busy = false;
    }
    this.hint = () => { const m = !this.busy && this.naeste(); return m ? ('tap' in m ? { from: m.tap } : 'drag' in m ? { from: m.drag[0], to: m.drag[1] } : null) : null; };
    await new Promise<void>((r) => (this.solved = r)); this.hint = null;
    if (type !== 'gaet') { const hj = this.hjulpet + Math.max(0, this.hints - 1), opt = b.loes.length; this.mistakes = hj > 3 ? 3 : this.tryk > opt * 3 + 8 ? 1 : 0; }
    this.glade += b.maal.length > 1 && type !== 'gaet' ? 2 : 1; this.making = { k: 'glas', stars: this.glade };
    const hvem = type === 'gaet' ? this.b.maal[b.svar] : pick(b.maal); await this.after(say(type === 'farve' ? 'vand.flot' : (`vand.${hvem.slags}` as Line))); await this.wait(0.5);
    for (const n of this.mine) { n.enabled = false; void this.tween(n, { alpha: 0 }, 0.3).then(() => (n.dead = true)); } this.mine = []; this.vaad.clear(); await this.wait(0.3);
  }
  /** Dryps tur: han peger på et mål, og barnet følger renderne med øjnene og dømmer. */
  private async dryps(l: Line) {
    const b = this.b, ok = Math.random() < 0.4, j = ok ? b.svar : pick(b.maal.map((_, q) => q).filter((q) => q !== b.svar)); await this.wait(0.5); void this.ask('tur.nu', l); await this.wait(0.6); this.dryp.react('think', 1.4); await this.wait(1.6); this.dryp.react('point', 3); this.peger = j; sfx.pick(); this.maalN[j].poke(8);
    const d = (this.tur = new DrypTur(this, ok)); this.hint = nod(d); const p = this.midt(Math.floor(b.rows / 2) * b.cols); await d.judge(p.x + this.k * (b.cols / 2 - 0.5), this.h - 96); this.tur = null; this.peger = -1;
    if (ok) { this.aabn(); this.busy = false; return; } this.busy = false; void this.ask(l);
  }
  private aabn() { this.stop = 99; sfx.creak(); void this.tween(this as unknown as { aaben: number }, { aaben: 1 }, 0.5, ease.out); }

  private midt(c: number): Pt { return { x: this.ox + ((c % this.b.cols) + 0.5) * this.k, y: this.oy + (Math.floor(c / this.b.cols) + 0.5) * this.k }; }
  private maalPt(j: number): Pt { const p = this.midt(this.b.maal[j].celle); return { x: this.ox + this.k * this.b.cols + 98, y: clamp(p.y, 150, this.h - 110) }; }
  private byg() {
    const b = this.b, k = this.k, own = (n: Node) => { this.mine.push(n); return n; }; this.celle = []; this.maalN = []; this.brikker = []; this.vinkel = b.roer.map((r) => (r ? r.drej : 0));
    const W = b.cols * k, H = b.rows * k, bed = own(this.add((g) => sprite(g, `vand-bed${b.cols}x${b.rows}x${Math.round(k)}`, W + 90, H + 90, (q) => bedet(q, b.cols, b.rows, k)), { x: this.ox + W / 2, y: this.oy + H / 2, z: 3, scale: 0.94, alpha: 0 })); void this.tween(bed, { scale: 1, alpha: 1 }, 0.35, ease.back);
    // Til- og afløb uden for brættet
    own(this.add((g) => { b.kilder.forEach((q, i) => this.tilloeb(g, i, this.midt(q.celle).y)); b.maal.forEach((_, j) => this.afloeb(g, j)); }, { z: 4, alpha: 1 }));
    for (const c of b.sten) { const p = this.midt(c), v = (c * 7 + b.cols) % 4; own(this.add((g) => { g.scale(k / 118, k / 118); sprite(g, 'vand-pynt' + v, 120, 130, (q) => pynt(q, v)); }, { x: p.x, y: p.y, z: 6, scale: 0 })); void this.tween(this.mine[this.mine.length - 1], { scale: 1 }, 0.35, ease.back, 0.1 + Math.random() * 0.3); }
    if (b.huller.length) own(this.add((g) => { for (const c of b.huller) if (!b.roer[c]) { const p = this.midt(c), near = this.maaltavler.find((t) => t.c === c)?.near, u = near ? 1.05 : 1; g.save(); g.translate(p.x, p.y); g.scale(u, u); fill(g, box(-k * 0.4, -k * 0.4, k * 0.8, k * 0.8, 20), near ? 'rgba(255,246,201,.85)' : 'rgba(255,250,240,.34)'); g.setLineDash([12, 10]); line(g, near ? RING : 'rgba(255,250,240,.9)', 5, (q) => q.roundRect(-k * 0.4, -k * 0.4, k * 0.8, k * 0.8, 20)); g.setLineDash([]); g.restore(); } }, { z: 5 }));
    b.roer.forEach((r, c) => {
      if (!r) return void this.celle.push(null); const p = this.midt(c), n = own(this.add((g) => this.tegnRoer(g, r, this.vinkel[c]), { x: p.x, y: p.y, z: 7, scale: 0, hitW: k, hitH: k, tag: r.fast ? '' : 'roer:' + c })); void this.tween(n, { scale: 1 }, 0.35, ease.back, 0.05 + (c % b.cols) * 0.05 + Math.floor(c / b.cols) * 0.03); this.celle.push(n);
      n.onDown = () => this.trykPaa(c);
    });
    own(this.add((g) => this.tegnVand(g), { z: 9 }));
    b.maal.forEach((m, j) => {
      const p = this.maalPt(j), n = own(this.add((g) => { if (this.type === 'gaet' && !this.slut && !this.busy) { const u = 0.5 + Math.sin(this.t * 3 + j * 1.7) * 0.5; glow(g, 0, 0, 108, '#fffbe0', 0.35 + u * 0.3); } if (this.peger === j) { g.setLineDash([18, 13]); g.lineDashOffset = -this.t * 30; line(g, RING, 9, (q) => q.arc(0, 4, 94, 0, TAU)); g.setLineDash([]); } g.scale(Math.min(1, (k * 2 - 8) / 190), Math.min(1, (k * 2 - 8) / 190)); maalet(g, m.slags, this.fyldt[j], this.t + j, m.farve, this.sur[j]); }, { x: p.x, y: p.y, z: 12 + j, scale: 0, hitW: 180, hitH: Math.min(180, k * 2 - 10), tag: 'maal:' + j })); void this.tween(n, { scale: 1 }, 0.45, ease.back, 0.2 + j * 0.08); this.maalN.push(n);
      n.onDown = () => this.gaet(j);
    });
    // Bakken med stykkerne, man selv lægger
    if (b.bakke.length) {
      const m = b.bakke.length, dx = Math.min(k + 16, (this.w - 300) / m), x0 = (228 + this.w - 30) / 2 - ((m - 1) / 2) * dx, y = this.h - 80; own(this.add((g) => sprite(g, `vand-bakke${m}x${Math.round(dx)}`, dx * m + 90, 180, (q) => { const w = dx * m + 26; shadow(q, 0, 66, w * 0.52, 0.25); clay(q, box(-w / 2, -66, w, 132, 34), '#dda066', -66, 66, 8); clay(q, box(-w / 2 + 12, -54, w - 24, 106, 25), '#c07f48', -54, 52, 5); }), { x: (228 + this.w - 30) / 2, y, z: 10 }));
      this.maaltavler = b.huller.map((c) => { const p = this.midt(c); return { x: p.x, y: p.y, r: k * 0.66, c }; });
      b.bakke.forEach((r, i) => {
        const hj = { x: x0 + i * dx, y, scale: Math.min(0.94, 104 / k) }, n = own(this.add((g) => { shadow(g, 0, k * 0.4, k * 0.45, 0.18); this.tegnRoer(g, r, r.drej); }, { x: hj.x, y: hj.y, z: 20 + i, scale: 0, hitW: k * 0.98, hitH: k * 0.98, tag: 'stykke:' + i })), q = { n, r, plads: -1 }; this.brikker.push(q); void this.tween(n, { scale: hj.scale }, 0.35, ease.back, 0.2 + i * 0.06);
        n.drag = { home: hj, targets: () => (this.busy ? [] : this.maaltavler.filter((t) => t.c !== q.plads)), accepts: () => true, onAccept: (t) => this.laegger(q, (t as Target & { c: number }).c, hj) };
      });
    } else this.maaltavler = [];
  }
  private tegnRoer(g: G, r: Roer, v: number) {
    const k = this.k; sprite(g, `vand-plade${r.fast}x${Math.round(k)}`, k + 14, k + 20, (q) => { fill(q, box(-k * 0.455, -k * 0.42, k * 0.91, k * 0.91, 22), 'rgba(60,40,20,.3)'); clay(q, box(-k * 0.455, -k * 0.465, k * 0.91, k * 0.91, 22), r.fast ? '#b9c4b4' : '#f3cf97', -k * 0.46, k * 0.45, 6); if (r.fast) for (const x of [-1, 1]) for (const y of [-1, 1]) clay(q, circle(x * k * 0.36, y * k * 0.37, 5), '#8d9a8c', y * k * 0.37 - 5, y * k * 0.37 + 5, 1.5); });
    g.rotate((v * Math.PI) / 2); sprite(g, `vand-roer${r.form}x${Math.round(k)}`, k + 4, k + 4, (q) => rende(q, r.form, k));
  }

  // ---- Vandet ----
  private regn() {
    const b = this.b; this.net = loeb(b, this.type === 'gaet' ? [b.kilder[b.svar]] : b.kilder, new Set(this.drejer.keys())); const nu = new Map(this.net.s.map((s) => [s.nr, s]));
    for (const [nr, v] of [...this.vaad]) { const s = nu.get(nr); if (!s || s.ind !== v.s.ind || s.farve !== v.s.farve || s.maske !== v.s.maske) { this.toer.push({ s: v.s, a: v.k }); this.vaad.delete(nr); } else v.s = s; }
  }
  /** Hvor fyldt strømmen er lige før denne: først når den er helt fuld, løber den videre. */
  private fuld = (i: number) => i < 0 || (this.vaad.get(this.net.s[i].nr)?.k ?? 0) >= 1;
  update(dt: number) {
    if (this.vis && (this.vis.t -= dt) <= 0) this.vis = null; if (!this.b || !this.net) return; if (this.busy && !this.tur) this.idle = 0; const { b } = this;
    if (this.aaben > 0.8) for (const s of this.net.s) { if (!this.fuld(s.fra) || s.trin >= this.stop) continue; const v = this.vaad.get(s.nr); if (!v) { this.vaad.set(s.nr, { nr: s.nr, k: 0.01, s }); if (!this.slut) tone(420 + s.trin * 26 + rand(20), { to: 560 + s.trin * 26, dur: 0.07, vol: 0.09 }); } else v.k = Math.min(1, v.k + dt * 4.6); }
    for (const q of this.toer) q.a -= dt * 4; this.toer = this.toer.filter((q) => q.a > 0);
    // Der, hvor det løber ud, plasker det
    if (this.t > this.ude) { this.ude = this.t + 0.16; let n = 0; for (const h of this.net.huller) if (this.aaben > 0.8 && this.stop > 90 && this.fuld(h.fra)) { const p = this.kant(h.celle, h.fra < 0 ? 3 : h.side); n++; fx.emit({ x: p.x + rand(8, -8), y: p.y + rand(8, -8), vx: DX[h.fra < 0 ? 1 : h.side] * 90 + rand(50, -50), vy: DY[h.fra < 0 ? 1 : h.side] * 60 - rand(120, 30), g: 640, life: 0.45, size: rand(15, 8), rot: 0, vr: 0, color: VAND[h.farve][1], kind: 'drop' }); } if (n && Math.random() < 0.3) hiss(1500, { to: 800, dur: 0.12, vol: 0.05, q: 0.7 }); }
    this.hul = lerp(this.hul, 1, 0.08);
    b.maal.forEach((m, j) => { const r = this.net.naaet.get(j), der = r && this.fuld(r.fra); if (der && r.farve !== m.farve) { if (!this.sur[j]) { sfx.no(); if (!this.slut) this.sig('vand.farvefejl'); } this.sur[j] = 1; } else this.sur[j] = Math.max(0, this.sur[j] - dt * 3); const godt = !!der && r.farve === m.farve, f = this.fyldt[j]; if (godt && f === 0) { sfx.grow(); this.maalN[j]?.poke(6); } this.fyldt[j] = clamp(f + (godt ? dt / 0.75 : -dt * 1.5)); });
    if (!this.slut && !this.busy && this.solved && (this.type === 'gaet' ? this.fyldt[b.svar] >= 1 : this.fyldt.every((f) => f >= 1)) && !this.drags.size) void this.faerdig();
  }
  private async faerdig() {
    this.slut = this.busy = true; const js = this.type === 'gaet' ? [this.b.svar] : this.b.maal.map((_, j) => j); this.maalN.forEach((n) => (n.enabled = false)); for (const q of this.brikker) q.n.drag = undefined; for (const n of this.celle) if (n) n.enabled = false;
    for (const j of js) { const p = this.maalPt(j); this.right(p.x, p.y - 30); this.maalN[j].poke(9); for (let i = 0; i < 12; i++) fx.emit({ x: p.x + rand(60, -60), y: p.y, vx: rand(190, -190), vy: rand(-180, -420), g: 880, life: 0.8, size: rand(19, 9), rot: 0, vr: 0, color: VAND[this.b.maal[j].farve][1], kind: 'drop' }); await this.wait(0.25); }
    await this.wait(0.35); this.solved?.(); this.solved = null;
  }
  private kant(c: number, s: number): Pt { const p = this.midt(c); return { x: p.x + DX[s] * this.k * 0.52, y: p.y + DY[s] * this.k * 0.52 }; }
  /** Vandet i én rende: ind ad den ene side, til midten og ud ad de andre. */
  private streg(g: G, s: Stroem, k: number, a = 1) {
    const p = this.midt(s.celle), R = this.k / 2 + 0.5, ud = SIDER.filter((o) => o !== s.ind && s.maske & (1 << o)), [mork, c, lys] = VAND[s.farve]; g.save(); g.translate(p.x, p.y); g.globalAlpha *= a; const krum = ud.length === 1 && ud[0] !== over(s.ind), bue = krum ? ud[0] : 0;
    const pt = (o: number, u: number): [number, number] => { if (krum) { const t = o < 0 ? u / 2 : 0.5 + u / 2, ax = DX[s.ind] * R, ay = DY[s.ind] * R, zx = DX[bue] * R, zy = DY[bue] * R; return [(1 - t) ** 2 * ax + t * t * zx, (1 - t) ** 2 * ay + t * t * zy]; } return o < 0 ? [DX[s.ind] * R * (1 - u), DY[s.ind] * R * (1 - u)] : [DX[o] * R * u, DY[o] * R * u]; };
    const stykke = (q: G, o: number, u: number) => { for (let i = 0; i <= 7; i++) { const [x, y] = pt(o, (i / 7) * u); if (i) q.lineTo(x, y); else q.moveTo(x, y); } }, ind = clamp(k * 2), videre = clamp(k * 2 - 1), W = this.k * 0.235;
    const alt = (q: G) => { stykke(q, -1, ind); if (videre) for (const o of ud) stykke(q, o, videre); }; g.lineCap = k >= 1 ? 'butt' : 'round'; g.lineJoin = 'round';
    for (const [col, w] of [[mork, W], [c, W - 6]] as const) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); alt(g); g.stroke(); }
    // To striber af lys, der glider med strømmen
    g.strokeStyle = lys; g.lineWidth = 3; g.globalAlpha *= 0.7; for (const [d, f, m] of [[-5, 0, [16, 47]], [5, 30, [10, 53]]] as const) { g.save(); g.translate(d, d); g.setLineDash([...m]); g.lineDashOffset = f - this.t * 112; g.beginPath(); alt(g); g.stroke(); g.restore(); } g.setLineDash([]); g.restore();
  }
  private tegnVand(g: G) {
    if (!this.net) return; for (const q of this.toer) this.streg(g, q.s, 1, q.a * 0.7); const under = [...this.vaad.values()].sort((a, b) => a.s.g - b.s.g);
    for (const v of under) { if (v.s.g === 1 || this.drejer.has(v.s.celle)) continue; this.streg(g, v.s, v.k); }
    // Broerne ligger over det vand, der løber på tværs
    this.b.roer.forEach((r, c) => { if (r?.form === 'X' && this.celle[c]) { const p = this.midt(c), n = this.celle[c]!; g.save(); g.globalAlpha *= n.alpha; g.translate(p.x, p.y); g.scale(n.scale, n.scale); sprite(g, 'vand-bro' + Math.round(this.k), this.k + 6, this.k + 6, (q) => bro(q, this.k)); g.restore(); } }); for (const v of under) if (v.s.g === 1) this.streg(g, v.s, v.k);
    for (const h of this.net.huller) if (this.fuld(h.fra) && this.aaben > 0.8 && this.stop > 90) { const s = h.fra < 0 ? 1 : h.side, p = this.kant(h.celle, h.fra < 0 ? 3 : h.side), u = 1 + Math.sin(this.t * 5) * 0.06; g.save(); g.globalAlpha *= 0.85; g.translate(p.x + DX[s] * 13, p.y + DY[s] * 13); g.scale(u, u); fill(g, oval(0, 5, 31, 19), VAND[h.farve][0]); fill(g, oval(0, 2, 30, 18), VAND[h.farve][1]); line(g, 'rgba(255,255,255,.75)', 3.5, (q) => { q.moveTo(-14, -2); q.quadraticCurveTo(-4, -9, 8, -5); }); g.restore(); }
    const v = this.vis?.m; if (v) { const u = 1 + Math.sin(this.t * 8) * 0.05; for (const p of 'tap' in v ? [v.tap] : 'drag' in v ? v.drag : []) { g.save(); g.translate(p.x, p.y); g.scale(u, u); g.setLineDash([16, 12]); g.lineDashOffset = -this.t * 28; line(g, RING, 9, (q) => q.roundRect(-this.k * 0.47, -this.k * 0.47, this.k * 0.94, this.k * 0.94, 24)); g.setLineDash([]); g.restore(); } }
  }
  /** Slusen ved bækken og renden ind på brættet. */
  private tilloeb(g: G, i: number, y: number) {
    const q = this.b.kilder[i], aktiv = this.type !== 'gaet' || i === this.b.svar, x0 = 262, x1 = this.ox, c = VAND[q.farve], a = aktiv ? this.aaben : 0, k = this.k, L = x1 - x0; if (this.type === 'gaet' && !aktiv) { g.save(); g.translate(x1 - 34, y); sprite(g, 'vand-stub' + Math.round(k), 100, k, (n) => { lige(n, -26, 34, k); clay(n, box(-34, -k * 0.24, 15, k * 0.48, 6), '#8a5a3b', -k * 0.24, k * 0.24, 3); }); g.restore(); return; }
    g.save(); g.translate(x0, y); sprite(g, `vand-ind${Math.round(L)}x${Math.round(k)}`, L * 2 + 40, k + 20, (n) => lige(n, -6, L, k)); g.lineCap = 'butt';
    if (a > 0.8) { for (const [col, w] of [[c[0], k * 0.235], [c[1], k * 0.235 - 6]] as const) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-30, 0); g.lineTo(L + 1, 0); g.stroke(); } g.strokeStyle = c[2]; g.lineWidth = 3; g.setLineDash([16, 47]); g.lineDashOffset = -this.t * 112; g.save(); g.globalAlpha *= 0.7; g.beginPath(); g.moveTo(-26, -5); g.lineTo(L, -5); g.stroke(); g.restore(); g.setLineDash([]); }
    // Farvet vand kommer fra en tønde; ellers er det bækken selv, der løber ind gennem slusen
    if (this.type === 'farve') { g.translate(-16, 0); sprite(g, 'vand-toende' + q.farve, 110, 110, (n) => { shadow(n, 0, 34, 46, 0.3); clay(n, circle(0, 4, 43), '#8a5230', -39, 47, 7); clay(n, circle(0, 0, 41), '#c88650', -41, 41, 6); clay(n, circle(0, 0, 30), c[1], -30, 30, 4); line(n, 'rgba(255,255,255,.7)', 4, (o) => { o.moveTo(-14, -8); o.quadraticCurveTo(-5, -15, 6, -10); }); }); const u = (this.t * 0.8 + i * 0.5) % 1; g.globalAlpha *= 1 - u; line(g, '#fffaf0', 3, (o) => o.ellipse(0, 0, 8 + u * 18, 6 + u * 14, 0, 0, TAU)); }
    else { g.translate(6, 0); sprite(g, 'vand-sluse' + Math.round(k), 60, k + 30, (n) => { for (const s of [-1, 1]) clay(n, box(-11, s * k * 0.27 - 12, 22, 24, 7), '#8a5a3b', s * k * 0.27 - 12, s * k * 0.27 + 12, 4); }); g.translate(0, -a * k * 0.36); g.globalAlpha *= 1 - a * 0.35; clay(g, box(-7, -k * 0.2, 14, k * 0.4, 5), '#e2574c', -k * 0.2, k * 0.2, 3); }
    g.restore();
  }
  private afloeb(g: G, j: number) {
    const m = this.b.maal[j], y = this.midt(m.celle).y, x = this.ox + this.b.cols * this.k, k = this.k, p = this.maalPt(j); g.save(); g.translate(x, y); sprite(g, 'vand-ud' + Math.round(k), 130, k + 20, (n) => lige(n, 0, 46, k)); const r = this.net?.naaet.get(j); void p;
    if (r && this.fuld(r.fra)) { const c = VAND[r.farve]; g.lineCap = 'butt'; for (const [col, w] of [[c[0], k * 0.235], [c[1], k * 0.235 - 6]] as const) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-1, 0); g.lineTo(46, 0); g.stroke(); } } g.restore();
  }

  // ---- Fingre ----
  private trykPaa(c: number) {
    const r = this.b.roer[c]; if (!r || this.busy) return; if (this.type === 'gaet') { sfx.tick(); return; } if (r.fast) { sfx.tick(); this.celle[c]!.poke(5); return; }
    this.tryk++; r.drej++; this.vis = null; sfx.tap(); tone(240, { to: 330, dur: 0.08, vol: 0.2 }); const n = this.celle[c]!, maal = r.drej, o = { v: this.vinkel[c] }, nr = (this.drejer.get(c) ?? 0) + 1; this.drejer.set(c, nr); this.regn();
    const u = this.add(() => { this.vinkel[c] = o.v; }, { z: -1 }); void this.tween(o, { v: maal }, 0.2, ease.back).then(() => { u.dead = true; if (this.b.roer[c] !== r) return; this.vinkel[c] = maal; if (this.drejer.get(c) !== nr) return; this.drejer.delete(c); n.poke(2); sfx.snap(); this.regn(); this.pludder(); });
  }
  /** Når vandet er løbet ud et par gange, siger Dryp, hvad man ser. */
  private pludder() { const h = this.net.huller.length; if (h && this.tryk > 5 && this.tryk % 9 === 0) this.sig('vand.hul'); }
  private sidst = new Map<Line, number>();
  private sig(l: Line) { if (this.t - (this.sidst.get(l) ?? -99) > 16) { this.sidst.set(l, this.t); void say(l); } }
  private laegger(q: { n: Node; r: Roer; plads: number }, c: number, hj: { x: number; y: number; scale: number }) {
    const b = this.b, p = this.midt(c), foer = q.plads, der = this.brikker.find((o) => o !== q && o.plads === c); this.tryk++; this.vis = null; if (foer >= 0) b.roer[foer] = null;
    if (der) { der.plads = foer; const m = foer >= 0 ? this.midt(foer) : null; if (foer >= 0) b.roer[foer] = der.r; der.n.drag!.home = m ? { ...m, scale: 1 } : (der.n as Node & { hj?: typeof hj }).hj ?? hj; void this.sendHome(der.n); }
    (q.n as Node & { hj?: typeof hj }).hj ??= hj; q.plads = c; b.roer[c] = q.r; q.n.drag!.home = { ...p, scale: 1 }; q.n.x = p.x; q.n.y = p.y; q.n.rot = 0; q.n.scale = 1; q.n.enabled = true; q.n.z = 8; q.n.poke(6); sfx.snap(); fx.puff(p.x, p.y + 20, '#e6d2a8', 4); this.regn(); this.pludder();
  }
  /** Man gætter på, hvem der får vandet, og så går slusen op. */
  private gaet(j: number) {
    const b = this.b; if (this.busy || this.slut) return; if (this.type !== 'gaet') { this.maalN[j].poke(6); return; } if (this.aaben > 0) return;
    if (j === b.svar) { sfx.yes(); this.maalN[j].poke(8); this.aabn(); return; }
    // Hjælpen: følg med fingeren; så løber vandet halvvejs; til sidst næsten helt frem
    this.wrong(this.mistakes ? 'vand.lidt' : 'vand.foelg'); this.sur[j] = 1; const l = this.net.s.filter((s) => s.trin >= 0).length; if (this.mistakes > 1) { this.stop = Math.ceil(l * (this.mistakes > 2 ? 0.85 : 0.5)); this.aaben = 0.81; } if (this.mistakes > 2) this.maalN.forEach((n, q) => { if (q !== b.svar && q === j) { n.enabled = false; void this.tween(n, { alpha: 0.35 }, 0.3); } });
  }

  // ---- Hjælp og robot ----
  private naeste(): BotMove | null {
    const b = this.b; if (!b || this.slut) return null;
    if (this.type === 'gaet') { if (this.aaben > 0.9) return null; const p = this.maalN[b.svar], o = this.maalN.find((n, j) => j !== b.svar && n.enabled); return { tap: { x: p.x, y: p.y }, ...(o && { wrong: { tap: { x: o.x, y: o.y } } }) }; }
    if (this.drejer.size || this.drags.size) return null;
    for (const [c, m] of b.loes) {
      const r = b.roer[c]; if (r && ens(r, m)) continue;
      if (this.type === 'laeg') { const q = this.brikker.find((o) => ens(o.r, m) && !b.loes.some(([d, w]) => d === o.plads && ens(w, o.r))); if (!q || !q.n.enabled || q.n.scale < 0.7 || this.tweens.some((t) => t.target === q.n)) return null; const fri = b.huller.find((h) => h !== c && !b.roer[h]), a = { x: q.n.x, y: q.n.y }; return { drag: [a, this.midt(c)], ...(fri !== undefined && { wrong: { drag: [a, this.midt(fri)] as [Pt, Pt] } }) }; }
      if (r && mangler(r, m)) { const p = this.midt(c), x = b.roer.findIndex((o, d) => o && !o.fast && d !== c); return { tap: p, ...(x >= 0 && { wrong: { tap: this.midt(x) } }) }; }
    }
    return null;
  }
  bot(): BotMove | null { return this.tur ? this.tur.bot() : this.busy ? null : this.naeste(); }
}

// ---- Kulissen ----
/** Et lige stykke rende fra x0 til x1. */
const lige = (g: G, x0: number, x1: number, k: number) => { g.lineCap = 'butt'; for (const [c, w] of [['rgba(60,40,20,.28)', 0.5], ['#8a5a3b', 0.44], ['#c98d55', 0.4], ['#e2ab72', 0.34], ['#6d452b', 0.25]] as const) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(x0, w === 0.5 ? 4 : 0); g.lineTo(x1, w === 0.5 ? 4 : 0); g.stroke(); } };
/** Broen, der løfter den vandrette rende over den lodrette. */
function bro(g: G, k: number) { lige(g, -k * 0.36, k * 0.36, k); for (const s of [-1, 1]) for (const e of [-1, 1]) clay(g, box(s * k * 0.33 - 6, e * k * 0.21 - 7, 12, 14, 5), '#a9714b', e * k * 0.21 - 7, e * k * 0.21 + 7, 3); }
function bedet(g: G, cols: number, rows: number, k: number) {
  const W = cols * k, H = rows * k, r = seeded(cols + rows * 9); shadow(g, 0, H / 2 + 18, W * 0.56, 0.28); clay(g, box(-W / 2 - 16, -H / 2 - 16, W + 32, H + 36, 36), '#5a9b57', -H / 2 - 16, H / 2 + 20, 8);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const a = -W / 2 + x * k, b = -H / 2 + y * k; clay(g, box(a + 3, b + 3, k - 6, k - 6, 22), (x + y) % 2 ? '#79bb6a' : '#86c676', b, b + k, 4); for (let i = 0; i < 3; i++) { const u = a + 18 + r() * (k - 36), v = b + 20 + r() * (k - 36); line(g, 'rgba(60,120,64,.4)', 3, (q) => { q.moveTo(u - 5, v - 7); q.quadraticCurveTo(u - 1, v - 3, u, v); q.quadraticCurveTo(u + 2, v - 4, u + 5, v - 8); }); } }
}
/** Sten, svamp, bregne og blomst på de felter, hvor der ikke kan ligge en rende. */
function pynt(g: G, v: number) {
  if (v === 0) rock(g, 0, 26, 1.25); else if (v === 1) { rock(g, -14, 28, 0.85, '#a9b5c6'); toadstool(g, 24, 30, 0.8, '#f2605a'); }
  else if (v === 2) { shadow(g, 0, 28, 44, 0.22); lump(g, blobs(-22, 6, 24, 20, 8, 23, 0, -12, 27, 0, 14, 24), '#4fa35c', -40, 34, 5); for (const [x, y] of [[-20, -4], [14, -16], [24, 10], [-4, 12]]) bloom(g, x, y, 8, '#ffb3cc'); }
  else { rock(g, 10, 26, 0.95, '#c2b6cf'); for (const [x, y, c] of [[-26, 20, '#ffffff'], [-14, 32, '#ffe066'], [-32, 2, '#ffb3cc']] as const) bloom(g, x, y, 10, c); }
}
/** En lysning med bækken langs venstre side. */
function skoven(g: G, w: number, h: number) {
  const r = seeded(8); wash(g, w, 0, h, '#9ed8a0', '#7cc48c'); for (let i = 0; i < 22; i++) glow(g, r() * w, r() * h, 80 + r() * 140, i % 2 ? '#c4ecb4' : '#5fae7c', 0.45, 0.8); glow(g, w * 0.55, h * 0.46, w * 0.5, '#dff5c4', 0.6, 0.8);
  const kyst = (y: number) => 236 + Math.sin(y / 118) * 9, aa = (d: number) => path((p) => { p.moveTo(kyst(0) - 40 - d, -4); for (let y = 0; y <= h + 20; y += 16) p.lineTo(kyst(y) - 40 - d + Math.sin(y / 70) * 5, y); for (let y = h + 20; y >= -4; y -= 16) p.lineTo(kyst(y) + 32 + d, y); p.closePath(); });
  tufts(g, w, 10, h, '#5dab6c', 80, 4, (x) => x > 170 && x < 300); sprinkle(g, w, 10, h, ['#ffffff', '#ffe066', '#ffb3cc'], 70, 6, (x, y) => (x > 170 && x < w - 40 && y > 70) || (x < 200 && y > h - 330));
  fill(g, aa(13), '#8c7a55'); fill(g, aa(8), '#cdb98a'); g.save(); g.clip(aa(0)); g.fillStyle = lin(g, 0, h, '#57bdf2', '#3f9fe0'); g.fillRect(150, 0, 160, h); for (let i = 0; i < 26; i++) { const y = r() * h, x = kyst(y) - 30 + r() * 52; line(g, 'rgba(255,255,255,.5)', 4, (q) => { q.moveTo(x, y); q.quadraticCurveTo(x + 5, y + 14, x, y + 28); }); } g.restore();
  for (const [y, s, c] of [[120, 0.5, '#b9b4c9'], [h * 0.36, 0.6, '#a9b5c6'], [h * 0.62, 0.45, '#c2b6cf'], [h - 40, 0.55, '#b9b4c9']] as const) rock(g, kyst(y) - 50, y, s, c);
  const top = (x: number, y: number, s: number, c: string) => { fill(g, circle(x + 9 * s, y + 13 * s, 52 * s), 'rgba(30,70,60,.22)'); const q: number[] = []; for (let i = 0; i < 9; i++) q.push(x + Math.cos((i / 9) * TAU) * 34 * s, y + Math.sin((i / 9) * TAU) * 34 * s, 21 * s); q.push(x, y, 38 * s); lump(g, blobs(...q), c, y - 55 * s, y + 55 * s, 5 * s); lump(g, blobs(x - 9 * s, y - 9 * s, 17 * s, x + 11 * s, y - 13 * s, 15 * s, x - s, y + 6 * s, 17 * s), '#7fcf96', y - 30 * s, y + 24 * s, 4 * s); };
  for (const [x, y, s, c] of [[w * 0.27, -22, 0.95, '#3f9c78'], [w * 0.7, -30, 1, '#4aa980'], [w * 0.86, -16, 1.1, '#3f9c78'], [w + 6, h * 0.98, 1.2, '#3f9c78'], [w * 0.62, h + 34, 1, '#4aa980'], [-10, h * 0.34, 1, '#3f9c78'], [20, h * 0.52, 0.7, '#57b58c']] as const) top(x, y, s, c);
}
